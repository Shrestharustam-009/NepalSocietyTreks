import Link from "next/link";
import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { hasAdminPermission, requireAdmin } from "@/lib/auth/guards";
import AdminBlogEditorClient from "@/components/admin/AdminBlogEditorClient";
import AdminShell from "@/components/admin/AdminShell";
import type { AdminBlogPostDTO } from "@/lib/types";

async function AdminBlogEditGate({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, auth] = await Promise.all([
    params,
    requireAdmin({ permission: "trips:read" }),
  ]);
  const canWrite = hasAdminPermission(auth.admin.role, "trips:write");

  const p = await prisma.journalPost.findUnique({ where: { id } });

  if (!p) {
    return (
      <AdminShell
        admin={{
          id: auth.admin.id,
          email: auth.admin.email,
          name: auth.admin.name,
          role: auth.admin.role,
        }}
        permissions={auth.permissions}
        title="Blog Post Not Found"
        subtitle="The requested blog post could not be located."
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            This post may have been deleted or the URL ID is incorrect.
          </p>
          <Link
            href="/admin/blog"
            className="inline-flex items-center rounded-xl bg-[#104b87] px-4 py-2 text-xs font-semibold text-white"
          >
            Back to Blog Posts
          </Link>
        </div>
      </AdminShell>
    );
  }

  const initialPost: AdminBlogPostDTO = {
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

  return (
    <AdminBlogEditorClient
      admin={{
        id: auth.admin.id,
        email: auth.admin.email,
        name: auth.admin.name,
        role: auth.admin.role,
      }}
      permissions={auth.permissions}
      canWrite={canWrite}
      initialPost={initialPost}
    />
  );
}

export default function AdminBlogEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] font-sans text-sm font-medium text-[#104b87]">
          Loading blog editor...
        </div>
      }
    >
      <AdminBlogEditGate params={params} />
    </Suspense>
  );
}
