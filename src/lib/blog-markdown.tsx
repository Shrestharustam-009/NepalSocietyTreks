import type { ReactNode } from "react";

export interface MarkdownHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export function slugifyHeading(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "section";
}

export function stripMarkdownFormatting(content: string): string {
  return content
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/[`*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(content: string): number {
  const plain = stripMarkdownFormatting(content);
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

export function estimateReadingTimeMin(content: string): number {
  const words = countWords(content);
  if (words <= 0) return 1;
  return Math.max(1, Math.min(60, Math.round(words / 200)));
}

export function extractMarkdownHeadings(content: string): MarkdownHeading[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const seen = new Map<string, number>();
  const headings: MarkdownHeading[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const h2Match = /^##\s+(.+)$/.exec(trimmed);
    const h3Match = /^###\s+(.+)$/.exec(trimmed);
    if (!h2Match && !h3Match) continue;

    const level: 2 | 3 = h2Match ? 2 : 3;
    const rawText = (h2Match ? h2Match[1] : h3Match![1]).trim();
    const text = stripMarkdownFormatting(rawText);
    if (!text) continue;

    const baseId = slugifyHeading(text);
    const count = seen.get(baseId) ?? 0;
    seen.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
    headings.push({ id, level, text });
  }

  return headings;
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("#")
  );
}

function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

function renderInlineNodes(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`|\[[^\]\n]+?\]\([^)\s\n]+?\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const tokenKey = `${keyPrefix}-${idx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-slate-900">
          {renderInlineNodes(token.slice(2, -2), `${tokenKey}-b`)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={tokenKey} className="italic text-slate-800">
          {renderInlineNodes(token.slice(1, -1), `${tokenKey}-i`)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={tokenKey}
          className="rounded-[4px] bg-[#faf7f1] border border-[#e6dfd3] px-1.5 py-0.5 font-mono text-[12px] text-[#0f4c81]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else {
      const linkMatch = /^\[([^\]\n]+)\]\(([^)\s\n]+)\)$/.exec(token);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        const external =
          linkMatch[2].startsWith("http://") ||
          linkMatch[2].startsWith("https://");
        nodes.push(
          <a
            key={tokenKey}
            href={linkMatch[2]}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
            className="font-medium text-[#0f4c81] underline underline-offset-4 decoration-[#0f4c81]/40 hover:decoration-[#0f4c81]"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function renderBlogMarkdown(content: string): ReactNode {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  const headingSeen = new Map<string, number>();

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr-${blockKey++}`}
          className="my-6 border-t border-[#e6dfd3]"
        />
      );
      i += 1;
      continue;
    }

    // Headings ## and ###
    const h2Match = /^##\s+(.+)$/.exec(trimmed);
    const h3Match = /^###\s+(.+)$/.exec(trimmed);
    const h1Match = /^#\s+(.+)$/.exec(trimmed);
    if (h1Match || h2Match || h3Match) {
      const level = h3Match ? 3 : 2;
      const rawHeading = (h1Match?.[1] || h2Match?.[1] || h3Match?.[1] || "").trim();
      const plainHeading = stripMarkdownFormatting(rawHeading);
      const baseId = slugifyHeading(plainHeading);
      const seenCount = headingSeen.get(baseId) ?? 0;
      headingSeen.set(baseId, seenCount + 1);
      const id = seenCount === 0 ? baseId : `${baseId}-${seenCount + 1}`;

      if (level === 2) {
        blocks.push(
          <h2
            key={`h2-${blockKey++}`}
            id={id}
            className="scroll-mt-[120px] pt-4 font-heading text-[19px] sm:text-[22px] font-semibold text-slate-900 tracking-tight leading-snug"
          >
            {renderInlineNodes(rawHeading, `h2-${blockKey}`)}
          </h2>
        );
      } else {
        blocks.push(
          <h3
            key={`h3-${blockKey++}`}
            id={id}
            className="scroll-mt-[120px] pt-2 font-heading text-[16px] sm:text-[17.5px] font-semibold text-[#0f4c81] leading-snug"
          >
            {renderInlineNodes(rawHeading, `h3-${blockKey}`)}
          </h3>
        );
      }
      i += 1;
      continue;
    }

    // Standalone image ![alt](src)
    const imgMatch = /^!\[([^\]\n]*)\]\(([^)\s\n]+)(?:\s+"([^"]+)")?\)$/.exec(
      trimmed
    );
    if (imgMatch && isSafeImageSrc(imgMatch[2])) {
      const alt = imgMatch[1].trim() || "Blog article photo";
      const src = imgMatch[2].trim();
      const caption = imgMatch[3]?.trim() || (imgMatch[1].trim() || null);
      blocks.push(
        <figure
          key={`img-${blockKey++}`}
          className="my-4 overflow-hidden rounded-[8px] border border-[#e6dfd3] bg-[#faf7f1]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="w-full max-h-[480px] object-cover"
          />
          {caption && (
            <figcaption className="border-t border-[#e6dfd3] bg-white px-4 py-2 text-xs text-slate-500">
              {caption}
            </figcaption>
          )}
        </figure>
      );
      i += 1;
      continue;
    }

    // Blockquote (> ...)
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      const quoteText = quoteLines.join(" ").trim();
      blocks.push(
        <blockquote
          key={`quote-${blockKey++}`}
          className="my-2.5 rounded-r-[6px] border-l-[3px] border-[#b7791f] bg-[#faf7f1] px-4 py-3 text-[14.5px] sm:text-[15.5px] italic text-slate-700 leading-relaxed"
        >
          {renderInlineNodes(quoteText, `q-${blockKey}`)}
        </blockquote>
      );
      continue;
    }

    // Unordered list (- or *)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${blockKey++}`}
          className="space-y-2 rounded-[6px] border border-[#ece5d8] bg-[#faf7f1]/70 px-5 py-4 text-[14.5px] sm:text-[15.5px] text-slate-700"
        >
          {items.map((item, itemIdx) => (
            <li key={itemIdx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#b7791f] shrink-0" />
              <span>{renderInlineNodes(item, `ul-${blockKey}-${itemIdx}`)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. )
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${blockKey++}`}
          className="space-y-2 rounded-[6px] border border-[#ece5d8] bg-[#faf7f1]/70 px-5 py-4 text-[14.5px] sm:text-[15.5px] text-slate-700"
        >
          {items.map((item, itemIdx) => (
            <li key={itemIdx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eef5fb] border border-[#d6e4f0] text-[11px] font-semibold text-[#0f4c81] tabular-nums">
                {itemIdx + 1}
              </span>
              <span>{renderInlineNodes(item, `ol-${blockKey}-${itemIdx}`)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (accumulate consecutive plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        /^#{1,3}\s+/.test(current) ||
        /^!\[/.test(current) ||
        current.startsWith(">") ||
        /^[-*]\s+/.test(current) ||
        /^\d+\.\s+/.test(current) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(current)
      ) {
        break;
      }
      paraLines.push(current);
      i += 1;
    }
    const paragraph = paraLines.join(" ").trim();
    if (paragraph) {
      blocks.push(
        <p
          key={`p-${blockKey++}`}
          className="text-[14.5px] sm:text-[15.5px] text-slate-700 leading-[1.76]"
        >
          {renderInlineNodes(paragraph, `p-${blockKey}`)}
        </p>
      );
    }
  }

  return blocks;
}
