import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import {
  ensureDefaultCompanyPages,
  parseCompanyHighlights,
} from "@/lib/company-defaults";
import type { CompanyPageDTO } from "@/lib/types";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  await ensureDefaultCompanyPages();

  const rows = await prisma.companyPage.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const pages: CompanyPageDTO[] = rows.map((p) => ({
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

  return NextResponse.json({ ok: true, pages });
}
