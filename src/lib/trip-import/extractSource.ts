import "server-only";
import dns from "node:dns/promises";
import net from "node:net";
import path from "node:path";
import zlib from "node:zlib";
import { cacheEmbeddedImageBufferAsWebp } from "@/lib/trip-import/internetImageFetcher";
import {
  inspectPdfBufferPreFlight,
  runPreFlightTextGuardrails,
} from "@/lib/trip-import/preFlightGuardrails";

export type ExtractedSource =
  | {
      kind: "pdf";
      base64: string;
      buffer?: Buffer;
      byteLength?: number;
      filename: string;
      warnings?: string[];
      embeddedImages?: string[];
    }
  | {
      kind: "text";
      text: string;
      label: string;
      warnings?: string[];
      embeddedImages?: string[];
    };

export interface ExtractedBundleResult {
  sources: ExtractedSource[];
  embeddedImages: string[];
  skippedFiles: Array<{ title: string; reason: string }>;
  warnings: string[];
}

export interface LogicalDocumentChunk {
  index: number;
  heading: string;
  text: string;
  charCount: number;
}

export const MAX_SINGLE_FILE_BYTES = 50 * 1024 * 1024; // 50 MB (Gemini Files API PDF max)
export const MAX_ZIP_BUNDLE_BYTES = 200 * 1024 * 1024; // 200 MB for ZIP packs
const MAX_HTML_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_EMBEDDED_IMAGES_PER_DOC = 12;
const MAX_DOCS_PER_ZIP = 40;

interface ZipEntry {
  name: string;
  data: Buffer;
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b !== undefined && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
    if (lower.startsWith("fe80")) return true;
    if (lower.startsWith("::ffff:")) {
      return isPrivateOrLoopbackIp(lower.slice(7));
    }
  }
  return false;
}

/**
 * Pure-Node PKZIP archive reader using End of Central Directory (EOCD) +
 * Central Directory so Google Docs, MS Word, LibreOffice DOCX files AND
 * macOS/Windows ZIP content packs extract reliably with zero extra packages.
 */
export function readZipEntries(
  buffer: Buffer,
  filter?: (entryName: string) => boolean
): ZipEntry[] {
  if (
    buffer.length < 22 ||
    buffer[0] !== 0x50 ||
    buffer[1] !== 0x4b ||
    (buffer[2] !== 0x03 && buffer[2] !== 0x05)
  ) {
    throw new Error("Invalid ZIP/DOCX file (missing PKZIP header).");
  }

  const entries: ZipEntry[] = [];
  const minEocdPos = Math.max(0, buffer.length - 65557);
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= minEocdPos; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset >= 0) {
    const cdSize = buffer.readUInt32LE(eocdOffset + 12);
    const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
    let cursor = cdOffset;
    const cdEnd = Math.min(buffer.length, cdOffset + cdSize);

    while (cursor + 46 <= cdEnd) {
      if (buffer.readUInt32LE(cursor) !== 0x02014b50) break;

      const compression = buffer.readUInt16LE(cursor + 10);
      const compSize = buffer.readUInt32LE(cursor + 20);
      const nameLen = buffer.readUInt16LE(cursor + 28);
      const extraLen = buffer.readUInt16LE(cursor + 30);
      const commentLen = buffer.readUInt16LE(cursor + 32);
      const localHeaderOffset = buffer.readUInt32LE(cursor + 42);

      const entryName = buffer.toString("utf8", cursor + 46, cursor + 46 + nameLen);
      cursor += 46 + nameLen + extraLen + commentLen;

      if (entryName.endsWith("/")) continue;
      if (filter && !filter(entryName)) continue;

      if (
        localHeaderOffset + 30 <= buffer.length &&
        buffer.readUInt32LE(localHeaderOffset) === 0x04034b50
      ) {
        const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
        const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
        if (dataStart + compSize <= buffer.length) {
          const compressed = buffer.subarray(dataStart, dataStart + compSize);
          try {
            const raw =
              compression === 0
                ? Buffer.from(compressed)
                : compression === 8
                  ? zlib.inflateRawSync(compressed)
                  : null;
            if (raw) {
              entries.push({ name: entryName, data: raw });
            }
          } catch {
            // Skip corrupted individual entry gracefully
          }
        }
      }
    }
  }

  // Fallback linear local-header scan if EOCD missing
  if (entries.length === 0) {
    let offset = 0;
    while (offset + 30 <= buffer.length) {
      if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
      const compression = buffer.readUInt16LE(offset + 8);
      const compSize = buffer.readUInt32LE(offset + 18);
      const nameLen = buffer.readUInt16LE(offset + 26);
      const extraLen = buffer.readUInt16LE(offset + 28);
      const nameStart = offset + 30;
      const dataStart = nameStart + nameLen + extraLen;
      if (compSize === 0 || dataStart + compSize > buffer.length) break;

      const entryName = buffer.toString("utf8", nameStart, nameStart + nameLen);
      if (!entryName.endsWith("/") && (!filter || filter(entryName))) {
        const compressed = buffer.subarray(dataStart, dataStart + compSize);
        try {
          const raw =
            compression === 0
              ? Buffer.from(compressed)
              : compression === 8
                ? zlib.inflateRawSync(compressed)
                : null;
          if (raw) entries.push({ name: entryName, data: raw });
        } catch {}
      }
      offset = dataStart + compSize;
    }
  }

  return entries;
}

/**
 * Pure-Node DOCX text extractor preserving heading markers (`## Heading`) so
 * the smart chunker can cleanly split huge 50–150 page Word catalogs.
 */
export function extractDocxText(buffer: Buffer): string {
  const entries = readZipEntries(buffer, (name) => name === "word/document.xml");
  const xmlContent = entries[0]?.data.toString("utf8") ?? "";

  if (!xmlContent) {
    throw new Error("Could not locate word/document.xml inside DOCX file.");
  }

  // Convert Word Heading1/Heading2/Title paragraphs into Markdown heading hints for chunking
  const withHeadingHints = xmlContent.replace(
    /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g,
    (full, inner: string) => {
      const isHeading = /<w:pStyle\b[^>]*w:val="(?:Heading[1-3]|Title|Titre[1-3]?)"/i.test(
        inner
      );
      const plain = inner
        .replace(/<w:tab\/>/g, " ")
        .replace(/<w:br[^>]*\/>/g, "\n")
        .replace(/<[^>]+>/g, "")
        .trim();
      if (!plain) return "\n";
      return isHeading ? `\n## ${plain}\n` : `${full}`;
    }
  );

  return withHeadingHints
    .replace(/<\/w:p>/g, "\n")
    .replace(/<\/w:tr>/g, "\n")
    .replace(/<\/w:tc>/g, " | ")
    .replace(/<w:tab\/>/g, " ")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Extracts high-res photos embedded inside `.docx` (`word/media/*`) into cached WebP URLs. */
export async function extractDocxEmbeddedImages(
  buffer: Buffer,
  labelSlug: string,
  folder: "trips" | "blog" = "trips"
): Promise<string[]> {
  try {
    const mediaEntries = readZipEntries(buffer, (name) =>
      /^word\/media\/.+\.(jpe?g|png|webp)$/i.test(name)
    ).slice(0, MAX_EMBEDDED_IMAGES_PER_DOC);

    const urls: string[] = [];
    for (const entry of mediaEntries) {
      const cached = await cacheEmbeddedImageBufferAsWebp({
        buffer: entry.data,
        folder,
        labelSlug,
      });
      if (cached && !urls.includes(cached)) {
        urls.push(cached);
      }
    }
    return urls;
  } catch {
    return [];
  }
}

/**
 * Splits a huge document (e.g. 50–150 page DOCX/TXT/MD) into logical chunks
 * respecting heading boundaries (`##`, `#`, `===`, `DAY 1`, `TREK`, form feeds)
 * without truncating or dropping content.
 */
export function splitIntoLogicalChunks(
  rawText: string,
  maxCharsPerChunk = 22000
): LogicalDocumentChunk[] {
  const normalized = rawText.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];
  if (normalized.length <= maxCharsPerChunk) {
    const firstLine = normalized.split("\n").find((l) => l.trim().length > 2) || "Document";
    return [
      {
        index: 0,
        heading: firstLine.replace(/^#+\s*/, "").slice(0, 100),
        text: normalized,
        charCount: normalized.length,
      },
    ];
  }

  // Split by major structural headings or page breaks first
  const lines = normalized.split("\n");
  const rawSections: Array<{ heading: string; lines: string[] }> = [];
  let current: { heading: string; lines: string[] } = {
    heading: "Introduction",
    lines: [],
  };

  const isMajorHeading = (line: string): boolean => {
    const t = line.trim();
    if (!t) return false;
    if (/^#{1,2}\s+\S/.test(t)) return true;
    if (t === "\f") return true;
    if (
      t.length >= 6 &&
      t.length <= 90 &&
      /^[A-ZÀ-ÖØ-Þ0-9\s&/–—-]+$/.test(t) &&
      /[A-ZÀ-ÖØ-Þ]{4,}/.test(t)
    ) {
      return true;
    }
    return false;
  };

  for (const line of lines) {
    if (isMajorHeading(line) && current.lines.join("\n").length >= 1200) {
      rawSections.push(current);
      current = {
        heading: line.replace(/^#+\s*/, "").trim().slice(0, 100) || "Section",
        lines: [line],
      };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.length > 0) rawSections.push(current);

  // Pack small adjacent sections together up to maxCharsPerChunk, and split oversized ones cleanly
  const chunks: LogicalDocumentChunk[] = [];
  let accHeading = "";
  let accText = "";

  const flush = () => {
    const trimmed = accText.trim();
    if (!trimmed) return;
    chunks.push({
      index: chunks.length,
      heading: accHeading || `Section ${chunks.length + 1}`,
      text: trimmed,
      charCount: trimmed.length,
    });
    accHeading = "";
    accText = "";
  };

  for (const sec of rawSections) {
    const secText = sec.lines.join("\n").trim();
    if (!secText) continue;

    if (secText.length > maxCharsPerChunk) {
      flush();
      // Split huge single section by paragraph breaks
      const paragraphs = secText.split(/\n{2,}/);
      let part = "";
      let partNum = 1;
      for (const p of paragraphs) {
        if (part.length + p.length + 2 > maxCharsPerChunk && part.length > 0) {
          chunks.push({
            index: chunks.length,
            heading: `${sec.heading} (Part ${partNum++})`,
            text: part.trim(),
            charCount: part.trim().length,
          });
          part = p;
        } else {
          part = part ? `${part}\n\n${p}` : p;
        }
      }
      if (part.trim()) {
        chunks.push({
          index: chunks.length,
          heading: partNum > 1 ? `${sec.heading} (Part ${partNum})` : sec.heading,
          text: part.trim(),
          charCount: part.trim().length,
        });
      }
      continue;
    }

    if (accText.length + secText.length + 2 > maxCharsPerChunk && accText.length > 0) {
      flush();
    }
    if (!accHeading) accHeading = sec.heading;
    accText = accText ? `${accText}\n\n${secText}` : secText;
  }
  flush();

  return chunks;
}

/**
 * Synchronous single-file extractor kept for backward compatibility with V3 endpoint.
 */
export function extractUploadedFileSource(
  buffer: Buffer,
  filename: string
): ExtractedSource {
  if (buffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (buffer.length > MAX_SINGLE_FILE_BYTES) {
    throw new Error("Single file exceeds the 50 MB limit.");
  }

  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf") || buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    const pdfCheck = inspectPdfBufferPreFlight(buffer);
    if (!pdfCheck.ok) {
      throw new Error(pdfCheck.error || "Invalid PDF file.");
    }
    return {
      kind: "pdf",
      base64: buffer.length <= 8 * 1024 * 1024 ? buffer.toString("base64") : "",
      buffer,
      byteLength: buffer.length,
      filename,
      warnings: pdfCheck.warnings,
    };
  }

  if (lower.endsWith(".docx")) {
    const text = extractDocxText(buffer);
    if (!text || text.length < 40) {
      throw new Error("DOCX file contained no readable text.");
    }
    const textCheck = runPreFlightTextGuardrails(text, filename);
    if (!textCheck.ok) {
      throw new Error(textCheck.error || "Document rejected by pre-flight check.");
    }
    return {
      kind: "text",
      text,
      label: filename,
      warnings: textCheck.warnings,
    };
  }

  if (lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".markdown")) {
    const text = buffer.toString("utf8").replace(/\r\n?/g, "\n").trim();
    if (!text || text.length < 40) {
      throw new Error("Text/Markdown file contained no readable content.");
    }
    const textCheck = runPreFlightTextGuardrails(text, filename);
    if (!textCheck.ok) {
      throw new Error(textCheck.error || "Document rejected by pre-flight check.");
    }
    return {
      kind: "text",
      text,
      label: filename,
      warnings: textCheck.warnings,
    };
  }

  throw new Error(
    "Unsupported file type. Upload a .pdf, .docx, .txt, .md, or .zip content bundle."
  );
}

/**
 * Full V4 async extractor supporting single huge files (PDF up to 50 MB, DOCX with
 * embedded image extraction, TXT/MD) AND multi-file ZIP bundles up to 200 MB.
 */
export async function extractUploadedBundle(
  buffer: Buffer,
  filename: string,
  folder: "trips" | "blog" = "trips"
): Promise<ExtractedBundleResult> {
  if (buffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }

  const lower = filename.toLowerCase();

  // ZIP bundle branch (up to 200 MB)
  if (lower.endsWith(".zip")) {
    if (buffer.length > MAX_ZIP_BUNDLE_BYTES) {
      throw new Error("ZIP bundle exceeds the 200 MB limit.");
    }

    const entries = readZipEntries(buffer, (entryName) => {
      const base = path.posix.basename(entryName);
      if (
        entryName.startsWith("__MACOSX/") ||
        base.startsWith(".") ||
        base.startsWith("~$")
      ) {
        return false;
      }
      return true;
    });

    const sources: ExtractedSource[] = [];
    const bundleImages: string[] = [];
    const skippedFiles: Array<{ title: string; reason: string }> = [];
    const warnings: string[] = [];

    // First extract standalone photos inside the ZIP bundle
    for (const entry of entries) {
      if (/\.(jpe?g|png|webp)$/i.test(entry.name)) {
        if (bundleImages.length >= MAX_EMBEDDED_IMAGES_PER_DOC * 2) continue;
        const cached = await cacheEmbeddedImageBufferAsWebp({
          buffer: entry.data,
          folder,
          labelSlug: path.posix.basename(entry.name, path.posix.extname(entry.name)),
        });
        if (cached && !bundleImages.includes(cached)) {
          bundleImages.push(cached);
        }
      }
    }

    // Then extract supported documents inside the ZIP bundle
    for (const entry of entries) {
      if (/\.(jpe?g|png|webp)$/i.test(entry.name)) continue;
      if (sources.length >= MAX_DOCS_PER_ZIP) {
        skippedFiles.push({
          title: entry.name,
          reason: `Exceeded max ${MAX_DOCS_PER_ZIP} documents per ZIP bundle.`,
        });
        continue;
      }
      if (!/\.(pdf|docx|txt|md|markdown)$/i.test(entry.name)) {
        skippedFiles.push({
          title: entry.name,
          reason: "Unsupported file extension inside ZIP archive.",
        });
        continue;
      }

      try {
        const src = extractUploadedFileSource(entry.data, path.posix.basename(entry.name));
        if (entry.name.toLowerCase().endsWith(".docx")) {
          const docImgs = await extractDocxEmbeddedImages(
            entry.data,
            path.posix.basename(entry.name, ".docx"),
            folder
          );
          src.embeddedImages = docImgs;
          for (const img of docImgs) {
            if (!bundleImages.includes(img)) bundleImages.push(img);
          }
        }
        if (src.warnings?.length) warnings.push(...src.warnings);
        sources.push(src);
      } catch (err) {
        skippedFiles.push({
          title: entry.name,
          reason: err instanceof Error ? err.message : "Could not read file.",
        });
      }
    }

    if (sources.length === 0) {
      throw new Error(
        "ZIP archive contained no supported readable documents (.pdf, .docx, .txt, .md)."
      );
    }

    return { sources, embeddedImages: bundleImages, skippedFiles, warnings };
  }

  // Single file branch (up to 50 MB)
  const source = extractUploadedFileSource(buffer, filename);
  let embeddedImages: string[] = [];
  if (lower.endsWith(".docx")) {
    embeddedImages = await extractDocxEmbeddedImages(
      buffer,
      filename.replace(/\.docx$/i, ""),
      folder
    );
    source.embeddedImages = embeddedImages;
  }

  return {
    sources: [source],
    embeddedImages,
    skippedFiles: [],
    warnings: source.warnings ?? [],
  };
}

export async function extractWebUrlSource(rawUrl: string): Promise<ExtractedSource> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Private or local network URLs are not allowed.");
  }

  const resolved = await dns.lookup(hostname, { all: true });
  if (
    resolved.length === 0 ||
    resolved.some((r) => isPrivateOrLoopbackIp(r.address))
  ) {
    throw new Error("Target host resolves to a restricted network address.");
  }

  const res = await fetch(parsed.toString(), {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; NepalSocietyTreks-BotImporter/4.0)",
      Accept: "text/html,application/xhtml+xml,text/plain",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch URL (HTTP ${res.status}).`);
  }

  const html = (await res.text()).slice(0, MAX_HTML_BYTES);
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<form[\s\S]*?<\/form>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (text.length < 100) {
    throw new Error(
      "Could not extract readable content from that URL (site may require JavaScript rendering or block scrapers)."
    );
  }

  const textCheck = runPreFlightTextGuardrails(text, parsed.hostname);
  if (!textCheck.ok) {
    throw new Error(textCheck.error || "URL content rejected by pre-flight check.");
  }

  return {
    kind: "text",
    text,
    label: parsed.hostname,
    warnings: textCheck.warnings,
  };
}
