import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { rollbackCreatedRecords } from "@/lib/trip-import/botCommitter";
import { toBotImportJobDTO } from "@/lib/trip-import/botJobRunner";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";
import type { BotCommitResult } from "@/lib/trip-import/botTypes";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  try {
    const { id } = await context.params;
    const job = await prisma.botImportJob.findUnique({ where: { id } });
    if (!job) {
      return NextResponse.json(
        { ok: false, error: "Import job not found." },
        { status: 404 }
      );
    }

    const savedResults = Array.isArray(job.savedResults)
      ? (job.savedResults as unknown as BotCommitResult[])
      : [];

    if (savedResults.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No imported records to undo for this job." },
        { status: 400 }
      );
    }

    const { deletedCount, protectedCount } =
      await rollbackCreatedRecords(savedResults);

    const updated = await prisma.botImportJob.update({
      where: { id },
      data: {
        status: "READY_FOR_REVIEW",
        savedResults: [] as unknown as Prisma.InputJsonValue,
        currentStep: `Rolled back ${deletedCount} newly created item(s)${
          protectedCount > 0
            ? ` (${protectedCount} pre-existing item(s) left untouched)`
            : ""
        }. Ready to edit or re-import.`,
        completedAt: null,
      },
    });

    return NextResponse.json({
      ok: true,
      deletedCount,
      protectedCount,
      job: toBotImportJobDTO(updated),
    });
  } catch (err) {
    console.error("POST /api/admin/bot/jobs/[id]/rollback error:", err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "Failed to undo imported items.",
      },
      { status: 500 }
    );
  }
}
