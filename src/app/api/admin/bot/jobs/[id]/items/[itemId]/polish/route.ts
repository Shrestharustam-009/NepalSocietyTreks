import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { polishExtractedItemWithAi } from "@/lib/trip-import/botItemEditor";
import { toBotImportJobDTO } from "@/lib/trip-import/botJobRunner";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";
import type {
  BotExtractedItem,
  BotLanguageMode,
} from "@/lib/trip-import/botTypes";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; itemId: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  try {
    const { id, itemId } = await context.params;
    const job = await prisma.botImportJob.findUnique({ where: { id } });
    if (!job) {
      return NextResponse.json(
        { ok: false, error: "Import job not found." },
        { status: 404 }
      );
    }

    const items = Array.isArray(job.extractedItems)
      ? (job.extractedItems as unknown as BotExtractedItem[])
      : [];
    const idx = items.findIndex((i) => i.itemId === itemId);
    if (idx < 0) {
      return NextResponse.json(
        { ok: false, error: "Extracted item not found in job." },
        { status: 404 }
      );
    }

    const langMode: BotLanguageMode =
      job.languageMode === "keep_source" ? "keep_source" : "translate_to_en";

    const { item: polished, filledFields } = await polishExtractedItemWithAi(
      items[idx]!,
      langMode
    );

    const nextItems = [...items];
    nextItems[idx] = polished;

    const updatedJob = await prisma.botImportJob.update({
      where: { id },
      data: {
        extractedItems: nextItems as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({
      ok: true,
      filledFields,
      item: polished,
      job: toBotImportJobDTO(updatedJob),
    });
  } catch (err) {
    console.error("POST /api/admin/bot/jobs/[id]/items/[itemId]/polish error:", err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to AI-fill missing fields.",
      },
      { status: 400 }
    );
  }
}
