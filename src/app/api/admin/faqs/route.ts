import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { revalidateFaqs } from "@/lib/admin-cache";
import type { SiteFaqDTO } from "@/lib/types";

const createFaqSchema = z.object({
  question: z
    .string()
    .trim()
    .min(5, "Question must be at least 5 characters")
    .max(260, "Question must be 260 characters or fewer"),
  answer: z
    .string()
    .trim()
    .min(10, "Answer must be at least 10 characters")
    .max(4000, "Answer must be 4,000 characters or fewer"),
  category: z.string().trim().min(2).max(60).default("General"),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  isPublished: z.boolean().default(true),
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

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  const rows = await prisma.siteFaq.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({
    ok: true,
    faqs: rows.map(toDTO),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = createFaqSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid FAQ payload",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let nextOrder = d.sortOrder;
    if (nextOrder === undefined) {
      const agg = await prisma.siteFaq.aggregate({
        _max: { sortOrder: true },
      });
      nextOrder = (agg._max.sortOrder ?? 0) + 1;
    }

    const created = await prisma.siteFaq.create({
      data: {
        question: d.question,
        answer: d.answer,
        category: d.category,
        sortOrder: nextOrder,
        isPublished: d.isPublished,
      },
    });

    revalidateFaqs();

    return NextResponse.json(
      { ok: true, faq: toDTO(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/faqs error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to create FAQ right now." },
      { status: 500 }
    );
  }
}
