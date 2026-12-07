import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { hasAdminPermission, requireAdmin } from "@/lib/auth/guards";
import {
  ensureDefaultCompanyPages,
  parseCompanyHighlights,
} from "@/lib/company-defaults";
import AdminCompanyHubClient from "@/components/admin/AdminCompanyHubClient";
import type { CompanyCertificateDTO, CompanyPageDTO } from "@/lib/types";

async function AdminCompanyGate() {
  const auth = await requireAdmin({ permission: "trips:read" });
  const canWrite = hasAdminPermission(auth.admin.role, "trips:write");

  await ensureDefaultCompanyPages();

  const [pageRows, certRows] = await Promise.all([
    prisma.companyPage.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.companyCertificate.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const initialPages: CompanyPageDTO[] = pageRows.map((p) => ({
    id: p.id,
    slug: p.slug,
    navLabel: p.navLabel,
    eyebrow: p.eyebrow,
    title: p.title,
    subtitle: p.subtitle,
    content: p.content,
    heroImage: p.heroImage,
    highlights: parseCompanyHighlights(p.highlights),
    isLegalDocs: p.isLegalDocs,
    showInNav: p.showInNav,
    isPublished: p.isPublished,
    sortOrder: p.sortOrder,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));

  const initialCertificates: CompanyCertificateDTO[] = certRows.map((c) => ({
    id: c.id,
    title: c.title,
    certificateType: c.certificateType,
    issuer: c.issuer,
    registrationNo: c.registrationNo,
    description: c.description,
    imageUrl: c.imageUrl,
    sortOrder: c.sortOrder,
    isPublished: c.isPublished,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));

  return (
    <AdminCompanyHubClient
      admin={{
        id: auth.admin.id,
        email: auth.admin.email,
        name: auth.admin.name,
        role: auth.admin.role,
      }}
      permissions={auth.permissions}
      canWrite={canWrite}
      initialPages={initialPages}
      initialCertificates={initialCertificates}
    />
  );
}

export default function AdminCompanyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] font-sans text-sm font-medium text-[#104b87]">
          Loading company management...
        </div>
      }
    >
      <AdminCompanyGate />
    </Suspense>
  );
}
