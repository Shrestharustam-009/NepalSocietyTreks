import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import {
  launchBackgroundBotJob,
  toBotImportJobDTO,
} from "@/lib/trip-import/botJobRunner";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  const { id } = await context.params;
  const existing = await prisma.botImportJob.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Import job not found." },
      { status: 404 }
    );
  }

  const updated = await prisma.botImportJob.update({
    where: { id },
    data: {
      status: "QUEUED",
      progressPercent: 2,
      currentStep: "Retrying extraction in background worker…",
      errorMessage: null,
      completedAt: null,
    },
  });

  launchBackgroundBotJob({
    jobId: id,
    rawUrl: existing.sourceKind === "url" ? existing.sourceName : undefined,
  });

  return NextResponse.json({ ok: true, job: toBotImportJobDTO(updated) });
}
