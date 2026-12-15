import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import {
  launchBackgroundBotJob,
  saveJobTempSource,
  toBotImportJobDTO,
} from "@/lib/trip-import/botJobRunner";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";
import type {
  BotImportMode,
  BotLanguageMode,
  DuplicatePolicy,
} from "@/lib/trip-import/botTypes";
import {
  MAX_SINGLE_FILE_BYTES,
  MAX_ZIP_BUNDLE_BYTES,
} from "@/lib/trip-import/extractSource";

function parseBoolOption(raw: unknown, fallback = true): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "string") {
    if (raw === "false" || raw === "0") return false;
    if (raw === "true" || raw === "1") return true;
  }
  return fallback;
}

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  const jobs = await prisma.botImportJob.findMany({
    orderBy: [{ createdAt: "desc" }],
    take: 25,
  });

  return NextResponse.json({
    ok: true,
    jobs: jobs.map(toBotImportJobDTO),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  const rl = await checkRateLimit(
    `admin-bot-jobs:${auth.admin.id}`,
    120,
    15 * 60 * 1000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Import rate limit reached. Please wait a few minutes." },
      { status: 429 }
    );
  }

  try {
    const contentTypeHeader = request.headers.get("content-type") || "";
    let mode: BotImportMode = "auto";
    let tone = "editorial";
    let customTone = "";
    let languageMode: BotLanguageMode = "translate_to_en";
    let duplicatePolicy: DuplicatePolicy = "update_draft";
    let autoLinkMedia = true;
    let autoLinkGuides = true;
    let autoCommit = false;
    let uploadedFile: File | null = null;
    let rawUrl = "";
    let rawText = "";
    let sourceLabel = "";

    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      const fileVal = formData.get("file");
      const urlVal = formData.get("url");
      const textVal = formData.get("rawText");
      const labelVal = formData.get("sourceLabel");
      const modeVal = formData.get("mode");
      const toneVal = formData.get("tone");
      const customToneVal = formData.get("customTone");
      const langVal = formData.get("languageMode");
      const dupVal = formData.get("duplicatePolicy");

      if (
        modeVal === "auto" ||
        modeVal === "trip" ||
        modeVal === "guide" ||
        modeVal === "journal"
      ) {
        mode = modeVal;
      }
      if (typeof toneVal === "string" && toneVal) tone = toneVal;
      if (typeof customToneVal === "string") customTone = customToneVal;
      if (langVal === "keep_source" || langVal === "translate_to_en") {
        languageMode = langVal;
      }
      if (
        dupVal === "skip" ||
        dupVal === "create_new" ||
        dupVal === "update_draft"
      ) {
        duplicatePolicy = dupVal;
      }
      autoLinkMedia = parseBoolOption(formData.get("autoLinkMedia"), true);
      autoLinkGuides = parseBoolOption(formData.get("autoLinkGuides"), true);
      autoCommit = parseBoolOption(formData.get("autoCommit"), false);

      if (fileVal instanceof File && fileVal.size > 0) uploadedFile = fileVal;
      else if (typeof textVal === "string" && textVal.trim()) {
        rawText = textVal.trim();
        sourceLabel =
          typeof labelVal === "string" && labelVal.trim()
            ? labelVal.trim()
            : "Pasted Text Content";
      } else if (typeof urlVal === "string") rawUrl = urlVal.trim();
    } else {
      const body = (await request.json()) as {
        url?: string;
        rawText?: string;
        sourceLabel?: string;
        mode?: BotImportMode;
        tone?: string;
        customTone?: string;
        languageMode?: BotLanguageMode;
        duplicatePolicy?: DuplicatePolicy;
        autoLinkMedia?: boolean;
        autoLinkGuides?: boolean;
        autoCommit?: boolean;
      };
      if (
        body.mode === "auto" ||
        body.mode === "trip" ||
        body.mode === "guide" ||
        body.mode === "journal"
      ) {
        mode = body.mode;
      }
      if (body.tone) tone = body.tone;
      if (body.customTone) customTone = body.customTone;
      if (
        body.languageMode === "keep_source" ||
        body.languageMode === "translate_to_en"
      ) {
        languageMode = body.languageMode;
      }
      if (
        body.duplicatePolicy === "skip" ||
        body.duplicatePolicy === "create_new" ||
        body.duplicatePolicy === "update_draft"
      ) {
        duplicatePolicy = body.duplicatePolicy;
      }
      autoLinkMedia = parseBoolOption(body.autoLinkMedia, true);
      autoLinkGuides = parseBoolOption(body.autoLinkGuides, true);
      autoCommit = parseBoolOption(body.autoCommit, false);
      rawUrl = (body.url || "").trim();
      rawText = (body.rawText || "").trim();
      sourceLabel = (body.sourceLabel || "").trim();
    }

    if (!uploadedFile && !rawUrl && !rawText) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Provide a .pdf/.docx/.txt/.md/.zip file, pasted raw text, or a valid http(s) URL.",
        },
        { status: 400 }
      );
    }

    let sourceKind: "file" | "url" | "paste" = "url";
    let sourceName = rawUrl;
    let sourceSizeBytes = 0;
    let fileBuf: Buffer | null = null;

    if (uploadedFile) {
      sourceKind = "file";
      sourceName = uploadedFile.name;
      sourceSizeBytes = uploadedFile.size;
      const lower = sourceName.toLowerCase();

      if (!/\.(pdf|docx|txt|md|markdown|zip)$/i.test(lower)) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Unsupported file format. Accepted: .pdf, .docx, .txt, .md, and .zip bundles.",
          },
          { status: 400 }
        );
      }

      const maxBytes = lower.endsWith(".zip")
        ? MAX_ZIP_BUNDLE_BYTES
        : MAX_SINGLE_FILE_BYTES;
      if (sourceSizeBytes > maxBytes) {
        return NextResponse.json(
          {
            ok: false,
            error: `File exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB size limit.`,
          },
          { status: 400 }
        );
      }
      fileBuf = Buffer.from(await uploadedFile.arrayBuffer());
    } else if (rawText) {
      if (rawText.length < 40) {
        return NextResponse.json(
          {
            ok: false,
            error: "Pasted text must be at least 40 characters long.",
          },
          { status: 400 }
        );
      }
      sourceKind = "paste";
      sourceName = sourceLabel || "Pasted Itinerary / Notes";
      sourceSizeBytes = Buffer.byteLength(rawText, "utf8");
    }

    const created = await prisma.botImportJob.create({
      data: {
        adminUserId: auth.admin.id,
        sourceKind,
        sourceName,
        sourceSizeBytes,
        mode,
        tone,
        customTone: customTone.trim() || null,
        languageMode,
        duplicatePolicy,
        autoLinkMedia,
        autoLinkGuides,
        autoCommit,
        status: "QUEUED",
        progressPercent: 2,
        currentStep: "Queued in background worker…",
      },
    });

    let tempFilePath: string | undefined;
    if (sourceKind === "file" && fileBuf) {
      tempFilePath = await saveJobTempSource(created.id, fileBuf);
    } else if (sourceKind === "paste") {
      tempFilePath = await saveJobTempSource(created.id, rawText);
    }

    launchBackgroundBotJob({
      jobId: created.id,
      tempFilePath,
      rawUrl: sourceKind === "url" ? rawUrl : undefined,
    });

    return NextResponse.json(
      { ok: true, job: toBotImportJobDTO(created) },
      { status: 202 }
    );
  } catch (err) {
    console.error("POST /api/admin/bot/jobs error:", err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to queue extraction job.",
      },
      { status: 500 }
    );
  }
}
