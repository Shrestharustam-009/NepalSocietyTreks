import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { commitSelectedExtractedItems } from "@/lib/trip-import/botCommitter";
import { toBotImportJobDTO } from "@/lib/trip-import/botJobRunner";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";
import type {
  BotExtractedItem,
  DuplicatePolicy,
} from "@/lib/trip-import/botTypes";

const commitSchema = z.object({
  selectedItemIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one item to import."),
  duplicatePolicy: z.enum(["update_draft", "skip", "create_new"]).optional(),
  publishNow: z.boolean().optional().default(false),
});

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

    const body = await request.json();
    const parsed = commitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid commit selection.",
        },
        { status: 400 }
      );
    }

    const extractedItems = Array.isArray(job.extractedItems)
      ? (job.extractedItems as unknown as BotExtractedItem[])
      : [];

    if (extractedItems.length === 0) {
      return NextResponse.json(
        { ok: false, error: "This job has no extracted items ready to commit." },
        { status: 400 }
      );
    }

    const policy: DuplicatePolicy =
      parsed.data.duplicatePolicy ??
      ((job.duplicatePolicy as DuplicatePolicy) || "update_draft");
    const publishNow = parsed.data.publishNow;

    await prisma.botImportJob.update({
      where: { id },
      data: {
        status: "COMMITTING",
        currentStep: publishNow
          ? `Importing & publishing ${parsed.data.selectedItemIds.length} selected item(s)…`
          : `Saving ${parsed.data.selectedItemIds.length} selected draft(s)…`,
      },
    });

    const savedResults = await commitSelectedExtractedItems({
      items: extractedItems,
      selectedItemIds: parsed.data.selectedItemIds,
      duplicatePolicy: policy,
      adminUserId: auth.admin.id,
      publishNow,
    });

    const successCount = savedResults.filter(
      (r) => r.action === "created" || r.action === "updated"
    ).length;

    const updated = await prisma.botImportJob.update({
      where: { id },
      data: {
        status: "COMPLETED",
        progressPercent: 100,
        currentStep: publishNow
          ? `Published ${successCount} website item(s) live.`
          : `Saved ${successCount} draft(s) successfully.`,
        savedResults: savedResults as unknown as Prisma.InputJsonValue,
        completedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: true,
      job: toBotImportJobDTO(updated),
      results: savedResults,
    });
  } catch (err) {
    console.error("POST /api/admin/bot/jobs/[id]/commit error:", err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to import selected items.",
      },
      { status: 500 }
    );
  }
}
