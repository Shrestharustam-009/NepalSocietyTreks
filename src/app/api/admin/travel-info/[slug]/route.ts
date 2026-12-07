import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { revalidateTravelInfoPages } from "@/lib/admin-cache";
import {
  ensureDefaultTravelInfoPages,
  parseTravelInfoHighlights,
} from "@/lib/travel-info-defaults";
import type { TravelInfoPageDTO } from "@/lib/types";

const optionalText = (max: number) =>
  z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().trim().max(max).nullable().optional()
  );

const optionalMediaUrl = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? null : val),
  z
    .string()
    .trim()
    .max(500)
    .refine(
      (u) =>
        u.startsWith("/api/uploads/") ||
        u.startsWith("/images/") ||
        u.startsWith("https://") ||
        u.startsWith("http://"),
      "Image must be a local /api/uploads/, /images/, or http(s) URL"
    )
    .nullable()
    .optional()
);

const highlightCardSchema = z.object({
  title: z.string().trim().min(1).max(140),
  subtitle: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(600).optional().default(""),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine(
      (u) =>
        u === "" ||
        u.startsWith("/api/uploads/") ||
        u.startsWith("/images/") ||
        u.startsWith("https://") ||
        u.startsWith("http://"),
      "Card image must be a valid local or http(s) URL"
    ),
});

const patchTravelInfoPageSchema = z.object({
  navLabel: z.string().trim().min(2).max(80).optional(),
  eyebrow: z.string().trim().max(100).optional(),
  title: z.string().trim().min(2).max(160).optional(),
  subtitle: z.string().trim().max(400).optional(),
  content: z.string().max(100000).optional(),
  heroImage: optionalMediaUrl,
  highlights: z.array(highlightCardSchema).max(24).optional(),
  showInNav: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  metaTitle: optionalText(180),
  metaDescription: optionalText(320),
});

function toDTO(p: {
  id: string;
  slug: string;
  navLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  content: string;
  heroImage: string | null;
  highlights: unknown;
  showInNav: boolean;
  isPublished: boolean;
  sortOrder: number;
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: Date;
  updatedAt: Date;
}): TravelInfoPageDTO {
  return {
    id: p.id,
    slug: p.slug,
    navLabel: p.navLabel,
    eyebrow: p.eyebrow,
    title: p.title,
    subtitle: p.subtitle,
    content: p.content,
    heroImage: p.heroImage,
    highlights: parseTravelInfoHighlights(p.highlights),
    showInNav: p.showInNav,
    isPublished: p.isPublished,
    sortOrder: p.sortOrder,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  await ensureDefaultTravelInfoPages();
  const { slug } = await context.params;

  const page = await prisma.travelInfoPage.findUnique({ where: { slug } });
  if (!page) {
    return NextResponse.json(
      { ok: false, error: "Travel info page not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, page: toDTO(page) });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  await ensureDefaultTravelInfoPages();
  const { slug } = await context.params;

  try {
    const existing = await prisma.travelInfoPage.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Travel info page not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = patchTravelInfoPageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ||
            "Invalid travel info page update.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const cleanedHighlights = d.highlights?.map((card) => ({
      title: card.title,
      ...(card.subtitle ? { subtitle: card.subtitle } : {}),
      description: card.description,
      ...(card.imageUrl ? { imageUrl: card.imageUrl } : {}),
    }));

    const updated = await prisma.travelInfoPage.update({
      where: { slug },
      data: {
        ...(d.navLabel !== undefined ? { navLabel: d.navLabel } : {}),
        ...(d.eyebrow !== undefined ? { eyebrow: d.eyebrow } : {}),
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.subtitle !== undefined ? { subtitle: d.subtitle } : {}),
        ...(d.content !== undefined ? { content: d.content } : {}),
        ...(d.heroImage !== undefined ? { heroImage: d.heroImage } : {}),
        ...(cleanedHighlights !== undefined
          ? { highlights: cleanedHighlights as unknown as object }
          : {}),
        ...(d.showInNav !== undefined ? { showInNav: d.showInNav } : {}),
        ...(d.isPublished !== undefined ? { isPublished: d.isPublished } : {}),
        ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
        ...(d.metaTitle !== undefined ? { metaTitle: d.metaTitle } : {}),
        ...(d.metaDescription !== undefined
          ? { metaDescription: d.metaDescription }
          : {}),
      },
    });

    revalidateTravelInfoPages(slug);

    return NextResponse.json({
      ok: true,
      page: toDTO(updated),
    });
  } catch (err) {
    console.error("PATCH /api/admin/travel-info/[slug] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to update travel info page right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  await ensureDefaultTravelInfoPages();
  const { slug } = await context.params;

  try {
    const existing = await prisma.travelInfoPage.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Travel info page not found." },
        { status: 404 }
      );
    }

    await prisma.travelInfoPage.delete({ where: { slug } });
    revalidateTravelInfoPages(slug);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/travel-info/[slug] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to delete travel info page right now." },
      { status: 500 }
    );
  }
}
