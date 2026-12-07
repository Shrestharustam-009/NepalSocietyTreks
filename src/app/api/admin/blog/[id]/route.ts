import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { revalidateBlog, slugify } from "@/lib/admin-cache";
import { estimateReadingTimeMin } from "@/lib/blog-markdown";
import type { AdminBlogPostDTO } from "@/lib/types";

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
    .max(600)
    .refine(
      (u) =>
        u.startsWith("/api/uploads/") ||
        u.startsWith("/images/") ||
        u.startsWith("https://") ||
        u.startsWith("http://"),
      "Image must be a valid local or http(s) URL"
    )
    .nullable()
    .optional()
);

const updateBlogPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Post title must be at least 3 characters")
    .max(180)
    .optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  subtitle: z.string().trim().max(260).optional(),
  excerpt: z.string().trim().max(600).optional(),
  content: z
    .string()
    .trim()
    .min(10, "Article content must be at least 10 characters")
    .max(100000)
    .optional(),
  image: z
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
      "Image must be a local /api/uploads/, /images/, or http(s) URL"
    )
    .optional(),
  authorName: z.string().trim().min(2).max(120).optional(),
  authorRole: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
  readingTimeMin: z.number().int().min(1).max(60).optional(),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  publishedAt: z.string().datetime().optional().nullable(),
  metaTitle: optionalText(180),
  metaDescription: optionalText(320),
  metaKeywords: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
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

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const post = await prisma.journalPost.findUnique({ where: { id } });
  if (!post) {
    return NextResponse.json(
      { ok: false, error: "Blog post not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    post: toAdminBlogPostDTO(post),
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  try {
    const existing = await prisma.journalPost.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Blog post not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = updateBlogPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid update payload",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let nextSlug = existing.slug;
    if (d.slug !== undefined) {
      const cleaned = slugify(d.slug);
      if (!cleaned) {
        return NextResponse.json(
          { ok: false, error: "Slug must contain alphanumeric characters." },
          { status: 400 }
        );
      }
      if (cleaned !== existing.slug) {
        const collision = await prisma.journalPost.findFirst({
          where: { slug: cleaned, id: { not: id } },
          select: { id: true },
        });
        if (collision) {
          return NextResponse.json(
            { ok: false, error: `Slug "${cleaned}" is already in use.` },
            { status: 409 }
          );
        }
        nextSlug = cleaned;
      }
    }

    const nextCategory = d.category ?? existing.category;
    const nextReadingTime =
      d.readingTimeMin ??
      (d.content !== undefined
        ? estimateReadingTimeMin(d.content)
        : existing.readingTimeMin);

    const updated = await prisma.journalPost.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(nextSlug !== existing.slug ? { slug: nextSlug } : {}),
        ...(d.subtitle !== undefined ? { subtitle: d.subtitle } : {}),
        ...(d.excerpt !== undefined ? { excerpt: d.excerpt } : {}),
        ...(d.content !== undefined ? { content: d.content } : {}),
        ...(d.image !== undefined
          ? { image: d.image || "/images/hero-himalayan-sunrise.jpg" }
          : {}),
        ...(d.authorName !== undefined ? { authorName: d.authorName } : {}),
        ...(d.authorRole !== undefined ? { authorRole: d.authorRole } : {}),
        ...(d.category !== undefined
          ? {
              category: nextCategory,
              badge: nextCategory,
              metricValue: nextCategory,
            }
          : {}),
        ...(d.tags !== undefined ? { tags: Array.from(new Set(d.tags)) } : {}),
        ...(d.readingTimeMin !== undefined || d.content !== undefined
          ? {
              readingTimeMin: nextReadingTime,
              duration: `${nextReadingTime} min read`,
            }
          : {}),
        ...(d.isPublished !== undefined ? { isPublished: d.isPublished } : {}),
        ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
        ...(d.publishedAt !== undefined && d.publishedAt !== null
          ? { publishedAt: new Date(d.publishedAt) }
          : {}),
        ...(d.metaTitle !== undefined ? { metaTitle: d.metaTitle } : {}),
        ...(d.metaDescription !== undefined
          ? { metaDescription: d.metaDescription }
          : {}),
        ...(d.metaKeywords !== undefined
          ? { metaKeywords: Array.from(new Set(d.metaKeywords)) }
          : {}),
        ...(d.ogImage !== undefined ? { ogImage: d.ogImage } : {}),
        ...(d.canonicalUrl !== undefined
          ? { canonicalUrl: d.canonicalUrl }
          : {}),
      },
    });

    revalidateBlog(existing.slug);
    if (updated.slug !== existing.slug) {
      revalidateBlog(updated.slug);
    }

    return NextResponse.json({
      ok: true,
      post: toAdminBlogPostDTO(updated),
    });
  } catch (err) {
    console.error("PATCH /api/admin/blog/[id] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to update blog post right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  try {
    const existing = await prisma.journalPost.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Blog post not found." },
        { status: 404 }
      );
    }

    await prisma.journalPost.delete({ where: { id } });
    revalidateBlog(existing.slug);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/blog/[id] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to delete blog post right now." },
      { status: 500 }
    );
  }
}
