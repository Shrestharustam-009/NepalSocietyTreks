import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { revalidateCompanyCertificates } from "@/lib/admin-cache";

const optionalText = (max: number) =>
  z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().trim().max(max).nullable().optional()
  );

const createCertificateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Certificate title is required")
    .max(140, "Certificate title must be 140 characters or fewer"),
  certificateType: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .default("Company Certificate"),
  issuer: optionalText(140),
  registrationNo: optionalText(100),
  description: optionalText(600),
  imageUrl: z
    .string()
    .trim()
    .min(1, "Certificate image is required")
    .max(300)
    .refine(
      (u) => u.startsWith("/api/uploads/") || u.startsWith("/images/"),
      "Certificate image must be a local uploaded or static image path"
    ),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  isPublished: z.boolean().default(true),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  const certificates = await prisma.companyCertificate.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    ok: true,
    certificates: certificates.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = createCertificateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message || "Invalid certificate payload",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let nextSortOrder = d.sortOrder;
    if (nextSortOrder === undefined) {
      const agg = await prisma.companyCertificate.aggregate({
        _max: { sortOrder: true },
      });
      nextSortOrder = (agg._max.sortOrder ?? -1) + 1;
    }

    const created = await prisma.companyCertificate.create({
      data: {
        title: d.title,
        certificateType: d.certificateType,
        issuer: d.issuer ?? null,
        registrationNo: d.registrationNo ?? null,
        description: d.description ?? null,
        imageUrl: d.imageUrl,
        sortOrder: nextSortOrder,
        isPublished: d.isPublished,
      },
    });

    revalidateCompanyCertificates();

    return NextResponse.json(
      {
        ok: true,
        certificate: {
          ...created,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/company/certificates error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to create certificate right now." },
      { status: 500 }
    );
  }
}
