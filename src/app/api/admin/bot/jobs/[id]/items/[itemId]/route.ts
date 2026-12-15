import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { applyQuickEditToExtractedItem } from "@/lib/trip-import/botItemEditor";
import { toBotImportJobDTO } from "@/lib/trip-import/botJobRunner";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";
import type { BotExtractedItem } from "@/lib/trip-import/botTypes";

const patchItemSchema = z.object({
  title: z.string().trim().max(200).optional(),
  slug: z.string().trim().max(120).optional(),
  targetType: z
    .enum([
      "trip",
      "region_guide",
      "travel_info",
      "company_page",
      "site_faq",
      "blog",
    ])
    .optional(),
  summary: z.string().trim().max(600).optional(),
  regionName: z.string().trim().max(120).optional(),
  days: z.string().trim().max(10).optional(),
  maxAltitude: z.string().trim().max(12).optional(),
  price: z.string().trim().max(20).optional(),
  priceUsd: z.string().trim().max(20).optional(),
  priceEur: z.string().trim().max(20).optional(),
  priceCurrencyDisplay: z.enum(["NPR", "USD", "EUR", "ALL"]).optional(),
  heroImage: z.string().trim().max(500).optional(),
  gallery: z.array(z.string().trim().max(500)).max(20).optional(),
  category: z.string().trim().max(80).optional(),
});

export async function PATCH(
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

    const body = await request.json();
    const parsed = patchItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid item edit payload.",
        },
        { status: 400 }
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

    const updatedItem = applyQuickEditToExtractedItem(items[idx]!, parsed.data);
    const nextItems = [...items];
    nextItems[idx] = updatedItem;

    const updatedJob = await prisma.botImportJob.update({
      where: { id },
      data: {
        extractedItems: nextItems as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({
      ok: true,
      item: updatedItem,
      job: toBotImportJobDTO(updatedJob),
    });
  } catch (err) {
    console.error("PATCH /api/admin/bot/jobs/[id]/items/[itemId] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to save inline edits." },
      { status: 500 }
    );
  }
}
