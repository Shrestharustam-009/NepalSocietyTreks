import { unlink } from "node:fs/promises";
import path from "node:path";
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

const updateCertificateSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  certificateType: z.string().trim().min(2).max(80).optional(),
  issuer: optionalText(140),
  registrationNo: optionalText(100),
  description: optionalText(600),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine(
      (u) => u.startsWith("/api/uploads/") || u.startsWith("/images/"),
      "Certificate image must be a local uploaded or static image path"
    )
    .optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  isPublished: z.boolean().optional(),
});

async function safeDeleteLocalCertificateFile(imageUrl: string) {
  const prefix = "/api/uploads/certificates/";
  if (!imageUrl.startsWith(prefix)) return;

  const filename = imageUrl.slice(prefix.length);
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) return;

  const otherRefCount = await prisma.companyCertificate.count({
    where: { imageUrl },
  });
  if (otherRefCount > 0) return;

  const certsDir = path.resolve(
    process.cwd(),
    "public",
    "uploads",
    "certificates"
  );
  const resolved = path.resolve(certsDir, filename);
  if (!resolved.startsWith(certsDir + path.sep)) return;

  try {
    await unlink(resolved);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | null)?.code;
    if (code !== "ENOENT") {
      console.warn("Unable to remove certificate image file:", resolved, err);
    }
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const existing = await prisma.companyCertificate.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Certificate not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = updateCertificateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message || "Invalid certificate update",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.companyCertificate.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.certificateType !== undefined
          ? { certificateType: d.certificateType }
          : {}),
        ...(d.issuer !== undefined ? { issuer: d.issuer ?? null } : {}),
        ...(d.registrationNo !== undefined
          ? { registrationNo: d.registrationNo ?? null }
          : {}),
        ...(d.description !== undefined
          ? { description: d.description ?? null }
          : {}),
        ...(d.imageUrl !== undefined ? { imageUrl: d.imageUrl } : {}),
        ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
        ...(d.isPublished !== undefined ? { isPublished: d.isPublished } : {}),
      },
    });

    if (d.imageUrl && d.imageUrl !== existing.imageUrl) {
      await safeDeleteLocalCertificateFile(existing.imageUrl);
    }

    revalidateCompanyCertificates();

    return NextResponse.json({
      ok: true,
      certificate: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/company/certificates/[id] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to update certificate." },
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

  try {
    const { id } = await context.params;
    const existing = await prisma.companyCertificate.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Certificate not found." },
        { status: 404 }
      );
    }

    await prisma.companyCertificate.delete({ where: { id } });
    await safeDeleteLocalCertificateFile(existing.imageUrl);

    revalidateCompanyCertificates();

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/company/certificates/[id] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to delete certificate." },
      { status: 500 }
    );
  }
}
