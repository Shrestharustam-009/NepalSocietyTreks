import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/guards";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const ALLOWED_FOLDERS = new Set([
  "trips",
  "maps",
  "hero",
  "branding",
  "about",
  "videos",
  "certificates",
  "blog",
  "travel-info",
  "regions",
]);
const VIDEO_ALLOWED_FOLDERS = new Set(["hero", "videos"]);

function detectMediaExtension(
  buffer: Buffer,
  mimeType: string,
  allowVideo: boolean
): { ext: ".jpg" | ".png" | ".webp" | ".mp4" | ".webm"; mediaType: "image" | "video" } | null {
  const mime = mimeType.toLowerCase();

  // JPEG
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    if (mime && mime !== "image/jpeg" && mime !== "image/jpg") return null;
    return { ext: ".jpg", mediaType: "image" };
  }

  // PNG
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    if (mime && mime !== "image/png") return null;
    return { ext: ".png", mediaType: "image" };
  }

  // WebP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    if (mime && mime !== "image/webp") return null;
    return { ext: ".webp", mediaType: "image" };
  }

  if (allowVideo) {
    // MP4 / ISO Base Media (bytes 4..8 === "ftyp")
    if (
      buffer.length >= 12 &&
      buffer.subarray(4, 8).toString("ascii") === "ftyp"
    ) {
      if (mime && !mime.includes("mp4") && !mime.includes("quicktime")) {
        return null;
      }
      return { ext: ".mp4", mediaType: "video" };
    }

    // WebM / Matroska EBML header (0x1A 0x45 0xDF 0xA3)
    if (
      buffer.length >= 4 &&
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    ) {
      if (mime && !mime.includes("webm")) return null;
      return { ext: ".webm", mediaType: "video" };
    }
  }

  return null;
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const rawFile = formData.get("file");
    const rawFolder = formData.get("folder");

    const folder =
      typeof rawFolder === "string" && rawFolder.trim() !== ""
        ? rawFolder.trim()
        : "trips";

    if (!ALLOWED_FOLDERS.has(folder)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Invalid upload folder. Allowed: "trips", "maps", "hero", "branding", "about", "videos", "certificates", "blog".',
        },
        { status: 400 }
      );
    }

    if (!(rawFile instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "No media file provided." },
        { status: 400 }
      );
    }

    if (rawFile.size <= 0) {
      return NextResponse.json(
        { ok: false, error: "Uploaded file is empty." },
        { status: 400 }
      );
    }

    const allowVideo = VIDEO_ALLOWED_FOLDERS.has(folder);
    const maxBytes = allowVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (rawFile.size > maxBytes) {
      return NextResponse.json(
        {
          ok: false,
          error: `File exceeds maximum size of ${allowVideo ? "50 MB" : "5 MB"}.`,
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await rawFile.arrayBuffer());
    const detected = detectMediaExtension(buffer, rawFile.type || "", allowVideo);
    if (!detected) {
      return NextResponse.json(
        {
          ok: false,
          error: allowVideo
            ? "Unsupported format. Use JPG, PNG, WebP images or MP4/WebM videos."
            : "Unsupported or invalid image format. Use JPG, PNG, or WebP.",
        },
        { status: 400 }
      );
    }

    if (detected.mediaType === "image" && buffer.length > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Image exceeds maximum size of 5 MB." },
        { status: 400 }
      );
    }

    const filename = `${crypto.randomUUID()}${detected.ext}`;
    const targetDir = path.join(process.cwd(), "public", "uploads", folder);
    await mkdir(targetDir, { recursive: true });
    await writeFile(path.join(targetDir, filename), buffer);

    return NextResponse.json(
      {
        ok: true,
        url: `/api/uploads/${folder}/${filename}`,
        filename,
        size: buffer.length,
        mediaType: detected.mediaType,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/upload error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to upload media right now." },
      { status: 500 }
    );
  }
}
