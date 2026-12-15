import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { applyQuickEditToExtractedItem } from "@/lib/trip-import/botItemEditor";
import { toBotImportJobDTO } from "@/lib/trip-import/botJobRunner";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";
import type { BotExtractedItem } from "@/lib/trip-import/botTypes";
import { fetchAndCacheInternetImages } from "@/lib/trip-import/internetImageFetcher";

const fetchMediaSchema = z.object({
  query: z.string().trim().min(2, "Enter a search query (e.g. Everest Base Camp).").max(120),
});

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

    const body = await request.json();
    const parsed = fetchMediaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid photo query.",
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

    const current = items[idx]!;
    const folder = current.targetType === "blog" ? "blog" : "trips";
    const fetched = await fetchAndCacheInternetImages({
      query: parsed.data.query,
      folder,
      labelSlug: current.slug || parsed.data.query,
      limit: 4,
    });

    if (fetched.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `No high-res landscape photos found for "${parsed.data.query}". Try a broader landmark name (e.g. "Annapurna", "Namche Bazaar", "Langtang Valley").`,
        },
        { status: 404 }
      );
    }

    let updatedItem = current;
    if (current.payload.kind === "trip") {
      const existingHero = current.payload.data.heroImage || "";
      const existingGallery = current.payload.data.gallery ?? [];
      const nextHero = existingHero || fetched[0]!;
      const nextGallery = Array.from(
        new Set([...existingGallery, ...fetched.filter((u) => u !== nextHero)])
      ).slice(0, 10);
      updatedItem = applyQuickEditToExtractedItem(current, {
        heroImage: nextHero,
        gallery: nextGallery,
      });
    } else {
      updatedItem = applyQuickEditToExtractedItem(current, {
        heroImage: fetched[0]!,
      });
    }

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
      addedUrls: fetched,
      item: updatedItem,
      job: toBotImportJobDTO(updatedJob),
    });
  } catch (err) {
    console.error("POST /api/admin/bot/jobs/[id]/items/[itemId]/media error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch photos." },
      { status: 500 }
    );
  }
}
