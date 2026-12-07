import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { revalidateTravelInfoPages, slugify } from "@/lib/admin-cache";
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

const createTravelInfoPageSchema = z.object({
  navLabel: z.string().trim().min(2, "Sub-header label is required").max(80),
  slug: z.string().trim().max(96).optional().default(""),
  eyebrow: z.string().trim().max(100).optional().default("Travel Info"),
  title: z.string().trim().min(2, "Page title is required").max(160),
  subtitle: z.string().trim().max(400).optional().default(""),
  content: z.string().max(100000).optional().default(""),
  heroImage: optionalMediaUrl,
  highlights: z.array(highlightCardSchema).max(24).optional().default([]),
  showInNav: z.boolean().optional().default(true),
  isPublished: z.boolean().optional().default(true),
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

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  await ensureDefaultTravelInfoPages();

  const rows = await prisma.travelInfoPage.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({
    ok: true,
    pages: rows.map(toDTO),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  await ensureDefaultTravelInfoPages();

  try {
    const body = await request.json();
    const parsed = createTravelInfoPageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ||
            "Invalid travel info page payload.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const derivedSlug = slugify(d.slug || d.navLabel || d.title);
    if (!derivedSlug || derivedSlug.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Could not derive a valid URL slug." },
        { status: 400 }
      );
    }

    const existing = await prisma.travelInfoPage.findUnique({
      where: { slug: derivedSlug },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        {
          ok: false,
          error: `A Travel Info page with slug "${derivedSlug}" already exists.`,
        },
        { status: 409 }
      );
    }

    const maxSort = await prisma.travelInfoPage.aggregate({
      _max: { sortOrder: true },
    });

    const cleanedHighlights = d.highlights.map((card) => ({
      title: card.title,
      ...(card.subtitle ? { subtitle: card.subtitle } : {}),
      description: card.description,
      ...(card.imageUrl ? { imageUrl: card.imageUrl } : {}),
    }));

    const created = await prisma.travelInfoPage.create({
      data: {
        slug: derivedSlug,
        navLabel: d.navLabel,
        eyebrow: d.eyebrow || "Travel Info",
        title: d.title,
        subtitle: d.subtitle,
        content: d.content,
        heroImage: d.heroImage ?? null,
        highlights: cleanedHighlights as unknown as object,
        showInNav: d.showInNav,
        isPublished: d.isPublished,
        sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
        metaTitle: d.metaTitle ?? null,
        metaDescription: d.metaDescription ?? null,
      },
    });

    revalidateTravelInfoPages(created.slug);

    return NextResponse.json(
      { ok: true, page: toDTO(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/travel-info error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to create travel info page right now." },
      { status: 500 }
    );
  }
}
