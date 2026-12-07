import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { revalidateFaqs } from "@/lib/admin-cache";
import type { SiteFaqDTO } from "@/lib/types";

const patchFaqSchema = z.object({
  question: z.string().trim().min(5).max(260).optional(),
  answer: z.string().trim().min(10).max(4000).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  isPublished: z.boolean().optional(),
});

function toDTO(f: {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}): SiteFaqDTO {
  return {
    id: f.id,
    question: f.question,
    answer: f.answer,
    category: f.category,
    sortOrder: f.sortOrder,
    isPublished: f.isPublished,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  try {
    const existing = await prisma.siteFaq.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "FAQ not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = patchFaqSchema.safeParse(body);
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
    const updated = await prisma.siteFaq.update({
      where: { id },
      data: {
        ...(d.question !== undefined ? { question: d.question } : {}),
        ...(d.answer !== undefined ? { answer: d.answer } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
        ...(d.isPublished !== undefined ? { isPublished: d.isPublished } : {}),
      },
    });

    revalidateFaqs();

    return NextResponse.json({ ok: true, faq: toDTO(updated) });
  } catch (err) {
    console.error("PATCH /api/admin/faqs/[id] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to update FAQ right now." },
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
    const existing = await prisma.siteFaq.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "FAQ not found." },
        { status: 404 }
      );
    }

    await prisma.siteFaq.delete({ where: { id } });
    revalidateFaqs();

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/faqs/[id] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to delete FAQ right now." },
      { status: 500 }
    );
  }
}
