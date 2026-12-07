import { open, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const SAFE_SEGMENT = /^[a-zA-Z0-9._-]+$/;

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string[] }> }
) {
  try {
    const { slug } = await context.params;
    if (!Array.isArray(slug) || slug.length < 1) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    for (const seg of slug) {
      if (!SAFE_SEGMENT.test(seg) || seg === "." || seg === "..") {
        return NextResponse.json(
          { error: "Invalid path segment" },
          { status: 400 }
        );
      }
    }

    const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
    const resolved = path.resolve(uploadsRoot, ...slug);

    if (!resolved.startsWith(uploadsRoot + path.sep)) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    const fileStat = await stat(resolved);
    if (!fileStat.isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";
    const totalSize = fileStat.size;
    const rangeHeader = request.headers.get("range");

    if (rangeHeader && totalSize > 0) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (match) {
        const startStr = match[1];
        const endStr = match[2];
        let start = startStr ? Number.parseInt(startStr, 10) : 0;
        let end = endStr ? Number.parseInt(endStr, 10) : totalSize - 1;

        if (!startStr && endStr) {
          const suffixLen = Number.parseInt(endStr, 10);
          start = Math.max(0, totalSize - suffixLen);
          end = totalSize - 1;
        }

        if (
          !Number.isFinite(start) ||
          !Number.isFinite(end) ||
          start < 0 ||
          start >= totalSize ||
          end < start
        ) {
          return new NextResponse(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${totalSize}` },
          });
        }

        end = Math.min(end, totalSize - 1);
        const chunkSize = end - start + 1;
        const buf = Buffer.allocUnsafe(chunkSize);
        const handle = await open(resolved, "r");
        try {
          await handle.read(buf, 0, chunkSize, start);
        } finally {
          await handle.close();
        }

        return new NextResponse(new Uint8Array(buf), {
          status: 206,
          headers: {
            "Content-Type": contentType,
            "Content-Range": `bytes ${start}-${end}/${totalSize}`,
            "Content-Length": String(chunkSize),
            "Accept-Ranges": "bytes",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }
    }

    const bytes = await readFile(resolved);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(totalSize),
        "Accept-Ranges": "bytes",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | null)?.code;
    if (code === "ENOENT" || code === "EISDIR") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    console.error("GET /api/uploads/[...slug] error:", err);
    return NextResponse.json(
      { error: "Unable to read upload" },
      { status: 500 }
    );
  }
}
