"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import type { AdminBlogPostDTO } from "@/lib/types";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";

type StatusFilter = "all" | "published" | "drafts" | "featured";
type SortBy = "updated" | "published" | "title";

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export default function AdminBlogListClient({
  admin,
  permissions,
  canWrite,
  initialPosts,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialPosts: AdminBlogPostDTO[];
}) {
  const router = useRouter();
  const [posts, setPosts] = useState<AdminBlogPostDTO[]>(initialPosts);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortBy>("updated");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.isPublished).length;
    const featured = posts.filter((p) => p.isFeatured).length;
    return {
      total: posts.length,
      published,
      drafts: posts.length - published,
      featured,
    };
  }, [posts]);

  const categories = useMemo(() => {
    return Array.from(
      new Set(posts.map((p) => p.category.trim()).filter(Boolean))
    ).sort();
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = posts.filter((p) => {
      if (statusFilter === "published" && !p.isPublished) return false;
      if (statusFilter === "drafts" && p.isPublished) return false;
      if (statusFilter === "featured" && !p.isFeatured) return false;
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = [
        p.title,
        p.slug,
        p.subtitle,
        p.category,
        p.authorName,
        ...p.tags,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    list.sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "published") {
        return (
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return list;
  }, [posts, query, statusFilter, categoryFilter, sortBy]);

  async function togglePublish(post: AdminBlogPostDTO) {
    if (!canWrite) return;
    setBusyId(post.id);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/blog/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !post.isPublished }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          message: json.error || "Unable to update publication status.",
        });
        return;
      }
      setPosts((prev) =>
        prev.map((item) => (item.id === post.id ? json.post : item))
      );
      setFeedback({
        type: "success",
        message: json.post.isPublished
          ? `"${json.post.title}" is now published.`
          : `"${json.post.title}" moved to drafts.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while updating publication status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFeatured(post: AdminBlogPostDTO) {
    if (!canWrite) return;
    setBusyId(post.id);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/blog/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFeatured: !post.isFeatured }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          message: json.error || "Unable to update featured status.",
        });
        return;
      }
      setPosts((prev) =>
        prev.map((item) => (item.id === post.id ? json.post : item))
      );
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while toggling featured status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function duplicatePost(post: AdminBlogPostDTO) {
    if (!canWrite) return;
    setBusyId(post.id);
    setFeedback(null);
    try {
      const res = await authFetch("/api/admin/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${post.title} (Copy)`,
          subtitle: post.subtitle,
          excerpt: post.excerpt,
          content: post.content,
          image: post.image,
          authorName: post.authorName,
          authorRole: post.authorRole,
          category: post.category,
          tags: post.tags,
          readingTimeMin: post.readingTimeMin,
          isPublished: false,
          isFeatured: false,
          metaTitle: post.metaTitle,
          metaDescription: post.metaDescription,
          metaKeywords: post.metaKeywords,
          ogImage: post.ogImage,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          message: json.error || "Unable to duplicate post.",
        });
        return;
      }
      setPosts((prev) => [json.post, ...prev]);
      setFeedback({
        type: "success",
        message: `Created draft copy "${json.post.title}".`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while duplicating post.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function deletePost(post: AdminBlogPostDTO) {
    if (!canWrite) return;
    setBusyId(post.id);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/blog/${post.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          message: json.error || "Unable to delete blog post.",
        });
        return;
      }
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        message: `Deleted "${post.title}".`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while deleting post.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Blog Posts"
      subtitle="Write, format, schedule, optimize SEO, and publish articles directly to your public Blog."
      actions={
        <>
          <Link
            href="/blog"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87] transition-colors"
          >
            <span>View Public Blog</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          {canWrite && (
            <Link
              href="/admin/blog/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>New Blog Post</span>
            </Link>
          )}
        </>
      }
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Posts
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {stats.total}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-[#104b87]">
            <FileText className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Published
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
              {stats.published}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Drafts
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
              {stats.drafts}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <Clock className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Featured
            </p>
            <p className="mt-1 text-2xl font-bold text-[#f05e25] tabular-nums">
              {stats.featured}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-[#f05e25]">
            <Sparkles className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All (${stats.total})` },
                { id: "published", label: `Published (${stats.published})` },
                { id: "drafts", label: `Drafts (${stats.drafts})` },
                { id: "featured", label: `Featured (${stats.featured})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-[#104b87] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, slug, tag..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-8 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#104b87] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              aria-label="Sort posts"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#104b87] focus:outline-none"
            >
              <option value="updated">Sort: Recently Updated</option>
              <option value="published">Sort: Publish Date</option>
              <option value="title">Sort: Title A–Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Blog Posts Table / Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3 shadow-2xs">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-[#104b87]">
            <FileText className="h-6 w-6" />
          </div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            {posts.length === 0 ? "No blog posts yet" : "No matching posts"}
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {posts.length === 0
              ? "Start publishing trekking guides, mountain tips, and stories for your visitors."
              : "Adjust your search or filters to see other blog articles."}
          </p>
          {posts.length === 0 && canWrite && (
            <Link
              href="/admin/blog/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Write First Post</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="divide-y divide-slate-200">
            {filtered.map((post) => {
              const isBusy = busyId === post.id;
              const isConfirmingDelete = confirmDeleteId === post.id;

              return (
                <div
                  key={post.id}
                  data-admin-blog-row={post.slug}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <Link
                      href={`/admin/blog/${post.id}`}
                      className="h-20 w-28 sm:w-32 shrink-0 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden block"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.image}
                        alt={post.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#eef5fb] border border-[#d6e4f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0f4c81]">
                          {post.category}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            post.isPublished
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {post.isPublished ? "Published" : "Draft"}
                        </span>
                        {post.isFeatured && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#f05e25]">
                            <Star className="h-3 w-3 fill-current" />
                            <span>Featured</span>
                          </span>
                        )}
                      </div>

                      <h3 className="font-heading text-base font-bold text-slate-900 leading-snug truncate">
                        <Link
                          href={`/admin/blog/${post.id}`}
                          className="hover:text-[#104b87] transition-colors"
                        >
                          {post.title}
                        </Link>
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="font-mono text-[11px] text-slate-600">
                          /blog/{post.slug}
                        </span>
                        <span>·</span>
                        <span>By {post.authorName}</span>
                        <span>·</span>
                        <span>{post.readingTimeMin} min read</span>
                        <span>·</span>
                        <span>Published {formatShortDate(post.publishedAt)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canWrite && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => toggleFeatured(post)}
                          title={
                            post.isFeatured
                              ? "Remove featured status"
                              : "Mark as featured"
                          }
                          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            post.isFeatured
                              ? "border-orange-200 bg-orange-50 text-[#f05e25]"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              post.isFeatured ? "fill-current" : ""
                            }`}
                          />
                          <span className="hidden sm:inline">Featured</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => togglePublish(post)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            post.isPublished
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "border-slate-200 bg-white text-slate-700 hover:border-[#104b87]"
                          }`}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : post.isPublished ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {post.isPublished ? "Unpublish" : "Publish"}
                          </span>
                        </button>
                      </>
                    )}

                    {post.isPublished && (
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87] transition-colors"
                      >
                        <span>View</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    <Link
                      href={`/admin/blog/${post.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#104b87] hover:bg-[#0c3b6b] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>{canWrite ? "Edit" : "Inspect"}</span>
                    </Link>

                    {canWrite && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => duplicatePost(post)}
                          title="Duplicate post as draft"
                          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-slate-300 hover:text-slate-900 cursor-pointer disabled:opacity-50"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>

                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2 py-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => deletePost(post)}
                              className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                            >
                              {isBusy ? "Deleting..." : "Confirm"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(post.id)}
                            title="Delete post"
                            className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
