import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { getEffectiveBotSecrets } from "@/lib/trip-import/botConfig";

const MAX_REMOTE_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1920;
const ALLOWED_FOLDERS = new Set(["trips", "blog"]);

const EXCLUDED_WIKIMEDIA_TERMS = [
  "map",
  "locator",
  "diagram",
  "chart",
  "flag",
  "coat_of_arms",
  "logo",
  "icon",
  "stamp",
  "route_map",
  "elevation",
  "istock",
  "shutterstock",
  "alamy",
  "getty",
  "dreamstime",
  "123rf",
  "watermark",
];

function sanitizeQuery(raw: string): string {
  return raw
    .replace(/\b\d+\s*days?\b/gi, " ")
    .replace(
      /\b(trek|trekking|tour|tours|expedition|region|area|short|classic|luxury|budget|private|group|from|with|via|and|the|nepal)\b/gi,
      " "
    )
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function slugPart(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
}

/**
 * Optimizes an image extracted directly from an uploaded DOCX (`word/media/*`)
 * or ZIP bundle: filters out small logos/icons (< 480x300), strips EXIF,
 * resizes to max 1920px, converts to WebP, and caches under `/api/uploads/`.
 */
export async function cacheEmbeddedImageBufferAsWebp(params: {
  buffer: Buffer;
  folder: "trips" | "blog";
  labelSlug: string;
}): Promise<string | null> {
  if (!ALLOWED_FOLDERS.has(params.folder)) return null;
  if (
    params.buffer.length < 4096 ||
    params.buffer.length > MAX_REMOTE_IMAGE_BYTES
  ) {
    return null;
  }

  try {
    const img = sharp(params.buffer, { limitInputPixels: 45_000_000 });
    const meta = await img.metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;

    // Skip tiny icons, headers, logos, and ultra-thin banners
    if (width < 480 || height < 300) return null;
    if (width / height > 4.5 || height / width > 3.0) return null;

    const hash = crypto
      .createHash("sha256")
      .update(params.buffer)
      .digest("hex")
      .slice(0, 12);
    const safeStem = slugPart(params.labelSlug) || "doc-photo";
    const filename = `embedded-${safeStem}-${hash}.webp`;
    const targetDir = path.join(process.cwd(), "public", "uploads", params.folder);
    const targetPath = path.join(targetDir, filename);

    if (fs.existsSync(targetPath)) {
      return `/api/uploads/${params.folder}/${filename}`;
    }

    const webpBuffer = await sharp(params.buffer, { limitInputPixels: 45_000_000 })
      .rotate()
      .resize(MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 84 })
      .toBuffer();

    await mkdir(targetDir, { recursive: true });
    await writeFile(targetPath, webpBuffer);
    return `/api/uploads/${params.folder}/${filename}`;
  } catch {
    return null;
  }
}

async function searchUnsplash(query: string, key: string): Promise<string[]> {
  if (!key) return [];
  try {
    const url = new URL("https://api.unsplash.com/search/photos");
    url.searchParams.set("query", query);
    url.searchParams.set("orientation", "landscape");
    url.searchParams.set("per_page", "4");

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Client-ID ${key}` },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{ urls?: { regular?: string; full?: string } }>;
    };
    return (data.results ?? [])
      .map((r) => r.urls?.regular || r.urls?.full || "")
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function searchPexels(query: string, key: string): Promise<string[]> {
  if (!key) return [];
  try {
    const url = new URL("https://api.pexels.com/v1/search");
    url.searchParams.set("query", query);
    url.searchParams.set("orientation", "landscape");
    url.searchParams.set("per_page", "4");

    const res = await fetch(url.toString(), {
      headers: { Authorization: key },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      photos?: Array<{ src?: { large2x?: string; large?: string } }>;
    };
    return (data.photos ?? [])
      .map((p) => p.src?.large2x || p.src?.large || "")
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function searchWikimediaCommons(query: string): Promise<string[]> {
  try {
    const url = new URL("https://commons.wikimedia.org/w/api.php");
    url.searchParams.set("action", "query");
    url.searchParams.set("generator", "search");
    url.searchParams.set("gsrnamespace", "6");
    url.searchParams.set("gsrsearch", `${query} Nepal`);
    url.searchParams.set("gsrlimit", "8");
    url.searchParams.set("prop", "imageinfo");
    url.searchParams.set("iiprop", "url|mime|size");
    url.searchParams.set("iiurlwidth", "1600");
    url.searchParams.set("format", "json");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent":
          "NepalSocietyTreks-BotImporter/4.0 (https://nepalsocietytreks.com)",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{
              url?: string;
              thumburl?: string;
              mime?: string;
              width?: number;
              height?: number;
            }>;
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {});
    const scored: Array<{ url: string; score: number }> = [];
    const allowTibet = /\b(tibet|lhasa|kailash)\b/i.test(query);
    const queryTokens = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    for (const page of pages) {
      const titleLower = (page.title ?? "").toLowerCase();
      if (EXCLUDED_WIKIMEDIA_TERMS.some((term) => titleLower.includes(term))) {
        continue;
      }
      if (!allowTibet && /\b(tibet|lhasa|potala|kailash)\b/.test(titleLower)) {
        continue;
      }
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = (info.mime ?? "").toLowerCase();
      if (
        mime !== "image/jpeg" &&
        mime !== "image/png" &&
        mime !== "image/webp"
      ) {
        continue;
      }
      const w = info.width ?? 0;
      const h = info.height ?? 0;
      if (w < 800 || h < 500 || w < h) continue;

      const picked = info.thumburl || info.url;
      if (!picked) continue;

      const tokenHits = queryTokens.filter((t) => titleLower.includes(t)).length;
      scored.push({ url: picked, score: tokenHits });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.map((s) => s.url);
  } catch {
    return [];
  }
}

async function downloadAndCacheAsWebp(
  imageUrl: string,
  folder: "trips" | "blog",
  labelSlug: string
): Promise<string | null> {
  if (!ALLOWED_FOLDERS.has(folder)) return null;

  const hash = crypto
    .createHash("sha256")
    .update(imageUrl)
    .digest("hex")
    .slice(0, 10);
  const safeStem = slugPart(labelSlug) || "himalaya";
  const filename = `auto-${safeStem}-${hash}.webp`;
  const targetDir = path.join(process.cwd(), "public", "uploads", folder);
  const targetPath = path.join(targetDir, filename);

  if (fs.existsSync(targetPath)) {
    return `/api/uploads/${folder}/${filename}`;
  }

  try {
    const res = await fetch(imageUrl, {
      headers: {
        "User-Agent":
          "NepalSocietyTreks-BotImporter/4.0 (https://nepalsocietytreks.com)",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;

    const ctype = (res.headers.get("content-type") ?? "").toLowerCase();
    if (ctype && !ctype.startsWith("image/")) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_REMOTE_IMAGE_BYTES) {
      return null;
    }

    const webpBuffer = await sharp(Buffer.from(arrayBuf), {
      limitInputPixels: 40_000_000,
    })
      .rotate()
      .resize(MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();

    await mkdir(targetDir, { recursive: true });
    await writeFile(targetPath, webpBuffer);
    return `/api/uploads/${folder}/${filename}`;
  } catch {
    return null;
  }
}

/**
 * Fetches up to `limit` relevant landscape photos from Unsplash/Pexels (if API
 * keys are configured in BotConfig or .env) or Wikimedia Commons (zero API key
 * required), downloads them, strips EXIF, converts to WebP, and caches them.
 */
export async function fetchAndCacheInternetImages(params: {
  query: string;
  folder: "trips" | "blog";
  labelSlug: string;
  limit?: number;
}): Promise<string[]> {
  const cleanQuery = sanitizeQuery(params.query);
  if (!cleanQuery) return [];
  const limit = Math.max(1, Math.min(4, params.limit ?? 2));

  const secrets = await getEffectiveBotSecrets();

  const [unsplashUrls, pexelsUrls, wikiUrls] = await Promise.all([
    searchUnsplash(cleanQuery, secrets.unsplashKey),
    searchPexels(cleanQuery, secrets.pexelsKey),
    searchWikimediaCommons(cleanQuery),
  ]);

  const combined = Array.from(
    new Set([...unsplashUrls, ...pexelsUrls, ...wikiUrls])
  );
  if (combined.length === 0) return [];

  const cached: string[] = [];
  for (const remoteUrl of combined) {
    if (cached.length >= limit) break;
    const localUrl = await downloadAndCacheAsWebp(
      remoteUrl,
      params.folder,
      params.labelSlug
    );
    if (localUrl && !cached.includes(localUrl)) {
      cached.push(localUrl);
    }
  }

  return cached;
}
