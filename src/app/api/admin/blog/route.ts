import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { revalidateBlog, slugify } from "@/lib/admin-cache";
import {
  estimateReadingTimeMin,
  stripMarkdownFormatting,
} from "@/lib/blog-markdown";
import type { AdminBlogPostDTO } from "@/lib/types";

const optionalText = (max: number) =>
  z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().trim().max(max).nullable().optional()
  );

const mediaUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine(
    (u) =>
      u === "" ||
      u.startsWith("/api/uploads/") ||
      u.startsWith("/images/") ||
      u.startsWith("https://") ||
      u.startsWith("http://"),
    "Image URL must be a local /api/uploads/, /images/, or http(s) URL"
  );

const optionalMediaUrl = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? null : val),
  z
    .string()
    .trim()
    .max(600)
    .refine(
      (u) =>
        u.startsWith("/api/uploads/") ||
        u.startsWith("/images/") ||
        u.startsWith("https://") ||
        u.startsWith("http://"),
      "OG image must be a valid local or http(s) URL"
    )
    .nullable()
    .optional()
);

const createBlogPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Post title must be at least 3 characters")
    .max(180, "Post title must be 180 characters or fewer"),
  slug: optionalText(120),
  subtitle: z.string().trim().max(260).default(""),
  excerpt: z.string().trim().max(600).default(""),
  content: z
    .string()
    .trim()
    .min(10, "Article content must be at least 10 characters")
    .max(100000),
  image: mediaUrlSchema.default("/images/hero-himalayan-sunrise.jpg"),
  authorName: z.string().trim().min(2).max(120).default("Nepal Society Treks Team"),
  authorRole: z.string().trim().min(2).max(120).default("Mountain Guides"),
  category: z.string().trim().min(2).max(80).default("Trekking Guides"),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  readingTimeMin: z.number().int().min(1).max(60).optional(),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  publishedAt: z.string().datetime().optional().nullable(),
  metaTitle: optionalText(180),
  metaDescription: optionalText(320),
  metaKeywords: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  ogImage: optionalMediaUrl,
  canonicalUrl: optionalText(400),
});

function toAdminBlogPostDTO(p: {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  content: string;
  image: string;
  authorName: string;
  authorRole: string;
  category: string;
  tags: string[];
  readingTimeMin: number;
  isPublished: boolean;
  isFeatured: boolean;
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string[];
  ogImage: string | null;
  canonicalUrl: string | null;
}): AdminBlogPostDTO {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    subtitle: p.subtitle,
    excerpt: p.excerpt,
    content: p.content,
    image: p.image,
    authorName: p.authorName,
    authorRole: p.authorRole,
    category: p.category,
    tags: p.tags,
    readingTimeMin: p.readingTimeMin,
    isPublished: p.isPublished,
    isFeatured: p.isFeatured,
    publishedAt: p.publishedAt.toISOString(),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    metaKeywords: p.metaKeywords,
    ogImage: p.ogImage,
    canonicalUrl: p.canonicalUrl,
  };
}

async function resolveUniqueSlug(baseInput: string): Promise<string> {
  const base = slugify(baseInput) || `post-${Date.now()}`;
  let candidate = base;
  let counter = 2;

  while (
    await prisma.journalPost.findUnique({
      where: { slug: candidate },
      select: { id: true },
    })
  ) {
    candidate = `${base.slice(0, 88)}-${counter}`;
    counter += 1;
  }

  return candidate;
}

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  const rows = await prisma.journalPost.findMany({
    orderBy: [{ updatedAt: "desc" }],
  });

  const posts = rows.map(toAdminBlogPostDTO);
  const categories = Array.from(
    new Set(posts.map((p) => p.category.trim()).filter(Boolean))
  );
  const published = posts.filter((p) => p.isPublished).length;
  const featured = posts.filter((p) => p.isFeatured).length;

  return NextResponse.json({
    ok: true,
    posts,
    stats: {
      total: posts.length,
      published,
      drafts: posts.length - published,
      featured,
    },
    categories,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = createBlogPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid blog post payload",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const uniqueSlug = await resolveUniqueSlug(d.slug || d.title);
    const readingTimeMin =
      d.readingTimeMin ?? estimateReadingTimeMin(d.content);
    const autoExcerpt = stripMarkdownFormatting(d.content).slice(0, 220);
    const excerpt = d.excerpt || autoExcerpt || d.title;
    const image = d.image || "/images/hero-himalayan-sunrise.jpg";
    const publishedAt = d.publishedAt ? new Date(d.publishedAt) : new Date();

    const created = await prisma.journalPost.create({
      data: {
        slug: uniqueSlug,
        dispatchNo: "BLOG",
        title: d.title,
        subtitle: d.subtitle,
        excerpt,
        content: d.content,
        image,
        authorId: auth.admin.id,
        authorName: d.authorName,
        authorRole: d.authorRole,
        category: d.category,
        tags: Array.from(new Set(d.tags)),
        badge: d.category,
        badgeType: "blog",
        rating: "5.0",
        ratingCount: "0 logged",
        duration: `${readingTimeMin} min read`,
        metricLabel: "Category",
        metricValue: d.category,
        tariff: "",
        logisticsBadge: "",
        readingTimeMin,
        isPublished: d.isPublished,
        isFeatured: d.isFeatured,
        publishedAt,
        metaTitle: d.metaTitle ?? null,
        metaDescription: d.metaDescription ?? null,
        metaKeywords: Array.from(new Set(d.metaKeywords)),
        ogImage: d.ogImage ?? null,
        canonicalUrl: d.canonicalUrl ?? null,
      },
    });

    revalidateBlog(created.slug);

    return NextResponse.json(
      {
        ok: true,
        post: toAdminBlogPostDTO(created),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/blog error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to create blog post right now." },
      { status: 500 }
    );
  }
}
