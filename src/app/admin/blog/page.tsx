import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { hasAdminPermission, requireAdmin } from "@/lib/auth/guards";
import AdminBlogListClient from "@/components/admin/AdminBlogListClient";
import type { AdminBlogPostDTO } from "@/lib/types";

async function AdminBlogListGate() {
  const auth = await requireAdmin({ permission: "trips:read" });
  const canWrite = hasAdminPermission(auth.admin.role, "trips:write");

  const rows = await prisma.journalPost.findMany({
    orderBy: [{ updatedAt: "desc" }],
  });

  const initialPosts: AdminBlogPostDTO[] = rows.map((p) => ({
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
  }));

  return (
    <AdminBlogListClient
      admin={{
        id: auth.admin.id,
        email: auth.admin.email,
        name: auth.admin.name,
        role: auth.admin.role,
      }}
      permissions={auth.permissions}
      canWrite={canWrite}
      initialPosts={initialPosts}
    />
  );
}

export default function AdminBlogListPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] font-sans text-sm font-medium text-[#104b87]">
          Loading blog posts...
        </div>
      }
    >
      <AdminBlogListGate />
    </Suspense>
  );
}
