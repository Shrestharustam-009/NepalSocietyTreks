import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { hasAdminPermission, requireAdmin } from "@/lib/auth/guards";
import { getHomepageConfig } from "@/lib/data";
import AdminHomepageClient from "@/components/admin/AdminHomepageClient";

async function AdminHomepageGate() {
  const auth = await requireAdmin({ permission: "trips:read" });
  const canWrite = hasAdminPermission(auth.admin.role, "trips:write");

  const [config, trips, regions] = await Promise.all([
    getHomepageConfig(),
    prisma.trip.findMany({
      orderBy: [{ isFeatured: "desc" }, { featuredOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        area: true,
        country: true,
        days: true,
        price: true,
        priceUsd: true,
        image: true,
        isPublished: true,
        isFeatured: true,
        badge: true,
      },
    }),
    prisma.destinationRegion.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        countryId: true,
        countrySlug: true,
        blurb: true,
        heroImage: true,
        sortOrder: true,
        isActive: true,
      },
    }),
  ]);

  return (
    <AdminHomepageClient
      admin={{
        id: auth.admin.id,
        email: auth.admin.email,
        name: auth.admin.name,
        role: auth.admin.role,
      }}
      permissions={auth.permissions}
      canWrite={canWrite}
      initialConfig={config}
      trips={trips}
      regions={regions}
    />
  );
}

export default function AdminHomepagePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] font-sans text-sm font-medium text-[#104b87]">
          Loading Homepage Studio...
        </div>
      }
    >
      <AdminHomepageGate />
    </Suspense>
  );
}
