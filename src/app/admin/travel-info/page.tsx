import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { hasAdminPermission, requireAdmin } from "@/lib/auth/guards";
import {
  ensureDefaultTravelInfoPages,
  parseTravelInfoHighlights,
} from "@/lib/travel-info-defaults";
import AdminTravelInfoClient from "@/components/admin/AdminTravelInfoClient";
import type { TravelInfoPageDTO } from "@/lib/types";

async function AdminTravelInfoGate() {
  const auth = await requireAdmin({ permission: "trips:read" });
  const canWrite = hasAdminPermission(auth.admin.role, "trips:write");

  await ensureDefaultTravelInfoPages();

  const rows = await prisma.travelInfoPage.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const initialPages: TravelInfoPageDTO[] = rows.map((p) => ({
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
  }));

  return (
    <AdminTravelInfoClient
      admin={{
        id: auth.admin.id,
        email: auth.admin.email,
        name: auth.admin.name,
        role: auth.admin.role,
      }}
      permissions={auth.permissions}
      canWrite={canWrite}
      initialPages={initialPages}
    />
  );
}

export default function AdminTravelInfoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] font-sans text-sm font-medium text-[#104b87]">
          Loading Travel Info manager...
        </div>
      }
    >
      <AdminTravelInfoGate />
    </Suspense>
  );
}
