import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { getEffectiveBotSecrets } from "@/lib/trip-import/botConfig";
import { commitSelectedExtractedItems } from "@/lib/trip-import/botCommitter";
import { runSmartBundleExtraction } from "@/lib/trip-import/botEngine";
import type { BotToneId } from "@/lib/trip-import/botTonePresets";
import type {
  BotCommitResult,
  BotExtractedItem,
  BotImportJobDTO,
  BotImportMode,
  BotLanguageMode,
  BotSkippedSection,
  DuplicatePolicy,
} from "@/lib/trip-import/botTypes";
import {
  extractUploadedBundle,
  extractWebUrlSource,
  type ExtractedBundleResult,
} from "@/lib/trip-import/extractSource";
import { runPreFlightTextGuardrails } from "@/lib/trip-import/preFlightGuardrails";

const activeJobs = new Set<string>();
const cancelledJobs = new Set<string>();

const JOB_TEMP_DIR = path.join(os.tmpdir(), "nst-bot-jobs");

export function getJobSourceFilePath(jobId: string): string {
  return path.join(JOB_TEMP_DIR, `job-${jobId}.src`);
}

export async function saveJobTempSource(jobId: string, data: Buffer | string): Promise<string> {
  await mkdir(JOB_TEMP_DIR, { recursive: true });
  const filePath = getJobSourceFilePath(jobId);
  await writeFile(filePath, data);
  return filePath;
}

export async function cleanupJobTempSource(jobId: string): Promise<void> {
  await rm(getJobSourceFilePath(jobId), { force: true }).catch(() => {});
}

export async function cancelBotImportJob(jobId: string): Promise<BotImportJobDTO | null> {
  cancelledJobs.add(jobId);
  const existing = await prisma.botImportJob.findUnique({ where: { id: jobId } });
  if (!existing) return null;

  const updated = await prisma.botImportJob.update({
    where: { id: jobId },
    data: {
      status: "CANCELLED",
      currentStep: "Cancelled by administrator — click Retry to run again.",
      completedAt: new Date(),
    },
  });
  return toBotImportJobDTO(updated);
}

export function toBotImportJobDTO(row: {
  id: string;
  sourceKind: string;
  sourceName: string;
  sourceSizeBytes: number;
  mode: string;
  tone: string;
  languageMode: string;
  duplicatePolicy: string;
  autoLinkMedia: boolean;
  autoLinkGuides: boolean;
  autoCommit: boolean;
  status: string;
  progressPercent: number;
  currentStep: string;
  totalSections: number;
  processedSections: number;
  embeddedImagesCount: number;
  outlineSummary: string | null;
  skippedSections: unknown;
  extractedItems: unknown;
  savedResults: unknown;
  warnings: unknown;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}): BotImportJobDTO {
  return {
    id: row.id,
    sourceKind: row.sourceKind,
    sourceName: row.sourceName,
    sourceSizeBytes: row.sourceSizeBytes,
    mode: (row.mode as BotImportMode) || "auto",
    tone: row.tone,
    languageMode:
      row.languageMode === "keep_source" ? "keep_source" : "translate_to_en",
    duplicatePolicy: (row.duplicatePolicy as DuplicatePolicy) || "update_draft",
    autoLinkMedia: row.autoLinkMedia,
    autoLinkGuides: row.autoLinkGuides,
    autoCommit: row.autoCommit,
    status: row.status as BotImportJobDTO["status"],
    progressPercent: row.progressPercent,
    currentStep: row.currentStep,
    totalSections: row.totalSections,
    processedSections: row.processedSections,
    embeddedImagesCount: row.embeddedImagesCount,
    outlineSummary: row.outlineSummary,
    skippedSections: Array.isArray(row.skippedSections)
      ? (row.skippedSections as BotSkippedSection[])
      : [],
    extractedItems: Array.isArray(row.extractedItems)
      ? (row.extractedItems as BotExtractedItem[])
      : [],
    savedResults: Array.isArray(row.savedResults)
      ? (row.savedResults as BotCommitResult[])
      : [],
    warnings: Array.isArray(row.warnings) ? (row.warnings as string[]) : [],
    errorMessage: row.errorMessage,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

/**
 * Fires off background extraction for a persisted `BotImportJob` so the HTTP
 * response returns immediately (preventing 504 Nginx/VPS timeouts).
 */
export function launchBackgroundBotJob(params: {
  jobId: string;
  tempFilePath?: string;
  rawUrl?: string;
}) {
  if (activeJobs.has(params.jobId)) return;
  cancelledJobs.delete(params.jobId);
  activeJobs.add(params.jobId);

  setImmediate(() => {
    void executeBotJob(params).finally(() => {
      activeJobs.delete(params.jobId);
      cancelledJobs.delete(params.jobId);
    });
  });
}

async function executeBotJob(params: {
  jobId: string;
  tempFilePath?: string;
  rawUrl?: string;
}) {
  const { jobId } = params;
  const resolvedTempPath = params.tempFilePath ?? getJobSourceFilePath(jobId);

  const ensureNotCancelled = () => {
    if (cancelledJobs.has(jobId)) {
      throw new Error("__JOB_CANCELLED__");
    }
  };

  try {
    const job = await prisma.botImportJob.findUnique({ where: { id: jobId } });
    if (!job) return;
    ensureNotCancelled();

    await prisma.botImportJob.update({
      where: { id: jobId },
      data: {
        status: "EXTRACTING",
        progressPercent: 6,
        errorMessage: null,
        currentStep:
          job.sourceKind === "url"
            ? `Fetching & cleaning webpage ${job.sourceName}…`
            : job.sourceKind === "paste"
              ? `Reading pasted text "${job.sourceName}"…`
              : `Reading "${job.sourceName}" & extracting embedded images…`,
      },
    });

    let bundle: ExtractedBundleResult;
    if (job.sourceKind === "url") {
      const targetUrl = params.rawUrl || job.sourceName;
      const webSource = await extractWebUrlSource(targetUrl);
      bundle = {
        sources: [webSource],
        embeddedImages: [],
        skippedFiles: [],
        warnings: webSource.warnings ?? [],
      };
    } else if (job.sourceKind === "paste") {
      const rawText = await readFile(
        /*turbopackIgnore: true*/ resolvedTempPath,
        "utf8"
      ).catch(() => {
        throw new Error(
          "Original pasted text expired on server — please paste and run again."
        );
      });
      const text = rawText.replace(/\r\n?/g, "\n").trim();
      if (text.length < 40) {
        throw new Error("Pasted text is too short (need at least 40 characters).");
      }
      const check = runPreFlightTextGuardrails(text, job.sourceName);
      if (!check.ok) {
        throw new Error(check.error || "Pasted text rejected by pre-flight check.");
      }
      bundle = {
        sources: [
          {
            kind: "text",
            text,
            label: job.sourceName,
            warnings: check.warnings,
          },
        ],
        embeddedImages: [],
        skippedFiles: [],
        warnings: check.warnings,
      };
    } else {
      const fileBuffer = await readFile(
        /*turbopackIgnore: true*/ resolvedTempPath
      ).catch(() => {
        throw new Error(
          "Original uploaded file is no longer cached on server — please re-upload the file to retry."
        );
      });
      const imgFolder = job.mode === "journal" ? "blog" : "trips";
      bundle = await extractUploadedBundle(fileBuffer, job.sourceName, imgFolder);
    }

    ensureNotCancelled();

    await prisma.botImportJob.update({
      where: { id: jobId },
      data: {
        embeddedImagesCount: bundle.embeddedImages.length,
        progressPercent: 10,
        currentStep:
          bundle.embeddedImages.length > 0
            ? `Extracted ${bundle.sources.length} doc(s) & ${bundle.embeddedImages.length} embedded WebP photo(s). Starting AI outline…`
            : `Extracted ${bundle.sources.length} doc(s). Starting AI outline…`,
      },
    });

    const [siteSetting, secrets] = await Promise.all([
      prisma.siteSetting.findUnique({
        where: { id: "default" },
        select: { usdExchangeRate: true },
      }),
      getEffectiveBotSecrets(),
    ]);

    const extraction = await runSmartBundleExtraction({
      bundle,
      mode: (job.mode as BotImportMode) || "auto",
      tone: (job.tone as BotToneId) || "editorial",
      customTone: job.customTone ?? undefined,
      languageMode:
        job.languageMode === "keep_source" ? "keep_source" : "translate_to_en",
      usdExchangeRate: siteSetting?.usdExchangeRate,
      eurExchangeRate: secrets.eurExchangeRate,
      autoLinkMedia: job.autoLinkMedia,
      autoLinkGuides: job.autoLinkGuides,
      onProgress: async (upd) => {
        ensureNotCancelled();
        await prisma.botImportJob
          .update({
            where: { id: jobId },
            data: {
              status: upd.status,
              progressPercent: upd.progressPercent,
              currentStep: upd.currentStep,
              ...(typeof upd.totalSections === "number"
                ? { totalSections: upd.totalSections }
                : {}),
              ...(typeof upd.processedSections === "number"
                ? { processedSections: upd.processedSections }
                : {}),
            },
          })
          .catch(() => {});
      },
    });

    ensureNotCancelled();

    if (job.autoCommit) {
      await prisma.botImportJob.update({
        where: { id: jobId },
        data: {
          status: "COMMITTING",
          progressPercent: 97,
          currentStep: `Saving ${extraction.extractedItems.length} draft(s) to database…`,
          outlineSummary: extraction.outlineSummary,
          skippedSections:
            extraction.skippedSections as unknown as Prisma.InputJsonValue,
          extractedItems:
            extraction.extractedItems as unknown as Prisma.InputJsonValue,
          warnings: extraction.warnings as unknown as Prisma.InputJsonValue,
        },
      });

      const savedResults = await commitSelectedExtractedItems({
        items: extraction.extractedItems,
        duplicatePolicy: (job.duplicatePolicy as DuplicatePolicy) || "update_draft",
        adminUserId: job.adminUserId,
      });

      await prisma.botImportJob.update({
        where: { id: jobId },
        data: {
          status: "COMPLETED",
          progressPercent: 100,
          currentStep: `Completed — processed ${savedResults.length} website item(s).`,
          savedResults: savedResults as unknown as Prisma.InputJsonValue,
          completedAt: new Date(),
        },
      });
      await cleanupJobTempSource(jobId);
    } else {
      await prisma.botImportJob.update({
        where: { id: jobId },
        data: {
          status: "READY_FOR_REVIEW",
          progressPercent: 100,
          currentStep: `Ready for review — ${extraction.extractedItems.length} item(s) detected, ${extraction.skippedSections.length} irrelevant section(s) filtered.`,
          outlineSummary: extraction.outlineSummary,
          skippedSections:
            extraction.skippedSections as unknown as Prisma.InputJsonValue,
          extractedItems:
            extraction.extractedItems as unknown as Prisma.InputJsonValue,
          warnings: extraction.warnings as unknown as Prisma.InputJsonValue,
        },
      });
      // Keep temp file cleaned once extracted cleanly
      await cleanupJobTempSource(jobId);
    }
  } catch (err) {
    if (err instanceof Error && err.message === "__JOB_CANCELLED__") {
      return;
    }
    const message =
      err instanceof Error ? err.message : "Background extraction job failed.";
    await prisma.botImportJob
      .update({
        where: { id: jobId },
        data: {
          status: "FAILED",
          currentStep: "Extraction failed — you can retry this job cleanly.",
          errorMessage: message,
          completedAt: new Date(),
        },
      })
      .catch(() => {});
    // Intentionally keep temp source on FAILED so 1-click Retry works immediately!
  }
}
