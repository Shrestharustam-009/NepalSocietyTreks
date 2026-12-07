"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Bold,
  Check,
  ChevronDown,
  ChevronUp,
  Columns2,
  Eye,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  PenLine,
  Quote,
  RefreshCw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import {
  countWords,
  estimateReadingTimeMin,
  renderBlogMarkdown,
} from "@/lib/blog-markdown";
import type { AdminBlogPostDTO } from "@/lib/types";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";

const PRESET_CATEGORIES = [
  "Trekking Guides",
  "Trail Stories",
  "Gear & Packing",
  "Altitude & Safety",
  "Culture & Heritage",
  "Seasonal Updates",
  "Field Dispatch",
];

type ComposerMode = "write" | "preview" | "split";

function slugifyTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

function toDatetimeLocalValue(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
  } catch {
    return "";
  }
}

const INPUT_CLS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15";

const LABEL_CLS =
  "block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5";

function LengthBadge({
  length,
  idealMin,
  idealMax,
}: {
  length: number;
  idealMin: number;
  idealMax: number;
}) {
  if (length === 0) {
    return (
      <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
        0
      </span>
    );
  }
  const good = length >= idealMin && length <= idealMax;
  const over = length > idealMax;
  return (
    <span
      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
        good
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : over
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      {length} chars
    </span>
  );
}

export default function AdminBlogEditorClient({
  admin,
  permissions,
  canWrite,
  initialPost,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialPost: AdminBlogPostDTO | null;
}) {
  const router = useRouter();
  const isNew = !initialPost;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const inlineImageInputRef = useRef<HTMLInputElement | null>(null);
  const coverImageInputRef = useRef<HTMLInputElement | null>(null);
  const ogImageInputRef = useRef<HTMLInputElement | null>(null);

  const [postId, setPostId] = useState<string | null>(initialPost?.id ?? null);
  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [slug, setSlug] = useState(initialPost?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? "");
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [content, setContent] = useState(initialPost?.content ?? "");
  const [image, setImage] = useState(
    initialPost?.image ?? "/images/hero-himalayan-sunrise.jpg"
  );
  const [authorName, setAuthorName] = useState(
    initialPost?.authorName ?? admin.name ?? "Nepal Society Treks Team"
  );
  const [authorRole, setAuthorRole] = useState(
    initialPost?.authorRole ?? "Mountain Guides"
  );
  const [category, setCategory] = useState(
    initialPost?.category ?? "Trekking Guides"
  );
  const [tags, setTags] = useState<string[]>(initialPost?.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");
  const [readingTimeOverride, setReadingTimeOverride] = useState<string>(
    initialPost?.readingTimeMin ? String(initialPost.readingTimeMin) : ""
  );
  const [isPublished, setIsPublished] = useState(
    initialPost?.isPublished ?? false
  );
  const [isFeatured, setIsFeatured] = useState(
    initialPost?.isFeatured ?? false
  );
  const [publishedAtLocal, setPublishedAtLocal] = useState(
    initialPost?.publishedAt
      ? toDatetimeLocalValue(initialPost.publishedAt)
      : toDatetimeLocalValue(new Date().toISOString())
  );

  // SEO fields
  const [seoOpen, setSeoOpen] = useState(false);
  const [metaTitle, setMetaTitle] = useState(initialPost?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(
    initialPost?.metaDescription ?? ""
  );
  const [metaKeywordsText, setMetaKeywordsText] = useState(
    (initialPost?.metaKeywords ?? []).join(", ")
  );
  const [ogImage, setOgImage] = useState(initialPost?.ogImage ?? "");
  const [canonicalUrl, setCanonicalUrl] = useState(
    initialPost?.canonicalUrl ?? ""
  );

  // Editor state
  const [composerMode, setComposerMode] = useState<ComposerMode>("write");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [uploadingOg, setUploadingOg] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const words = useMemo(() => countWords(content), [content]);
  const autoReadingTime = useMemo(
    () => estimateReadingTimeMin(content),
    [content]
  );

  function markDirty() {
    if (!dirty) setDirty(true);
  }

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifyTitle(val));
    }
    markDirty();
  }

  function handleAddTag(raw: string) {
    const cleaned = raw.trim().replace(/^#+/, "");
    if (!cleaned) return;
    if (!tags.includes(cleaned) && tags.length < 20) {
      setTags((prev) => [...prev, cleaned]);
      markDirty();
    }
    setTagDraft("");
  }

  function insertAtCursor(
    before: string,
    after = "",
    placeholder = "text",
    lineStart = false
  ) {
    const ta = textareaRef.current;
    if (!ta) {
      setContent((prev) => `${prev}${prev ? "\n" : ""}${before}${placeholder}${after}`);
      markDirty();
      return;
    }

    const start = ta.selectionStart ?? content.length;
    const end = ta.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;

    let prefixPad = "";
    if (lineStart && start > 0 && content[start - 1] !== "\n") {
      prefixPad = "\n\n";
    }

    const insertion = `${prefixPad}${before}${selected}${after}`;
    const nextValue =
      content.slice(0, start) + insertion + content.slice(end);
    setContent(nextValue);
    markDirty();

    requestAnimationFrame(() => {
      ta.focus();
      const cursorStart = start + prefixPad.length + before.length;
      const cursorEnd = cursorStart + selected.length;
      ta.setSelectionRange(cursorStart, cursorEnd);
    });
  }

  async function uploadBlogImage(file: File): Promise<string | null> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "blog");

    const res = await authFetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || !json.ok || !json.url) {
      throw new Error(json.error || "Image upload failed.");
    }
    return String(json.url);
  }

  async function handleCoverUpload(file: File) {
    setUploadingCover(true);
    setStatusMessage(null);
    try {
      const url = await uploadBlogImage(file);
      if (url) {
        setImage(url);
        markDirty();
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Cover upload failed.",
      });
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleInlineImageUpload(file: File) {
    setUploadingInline(true);
    setStatusMessage(null);
    try {
      const url = await uploadBlogImage(file);
      if (url) {
        const caption = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
        insertAtCursor(`![${caption || "Trail photo"}](${url})`, "\n\n", "", true);
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Inline image upload failed.",
      });
    } finally {
      setUploadingInline(false);
    }
  }

  async function handleOgUpload(file: File) {
    setUploadingOg(true);
    setStatusMessage(null);
    try {
      const url = await uploadBlogImage(file);
      if (url) {
        setOgImage(url);
        markDirty();
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "OG image upload failed.",
      });
    } finally {
      setUploadingOg(false);
    }
  }

  async function handleSave(publishTarget?: boolean) {
    if (!canWrite) return;
    setStatusMessage(null);

    if (title.trim().length < 3) {
      setStatusMessage({
        type: "error",
        text: "Please enter a blog title of at least 3 characters.",
      });
      return;
    }
    if (content.trim().length < 10) {
      setStatusMessage({
        type: "error",
        text: "Please write at least 10 characters of article content.",
      });
      return;
    }

    const nextPublished =
      publishTarget !== undefined ? publishTarget : isPublished;

    const parsedReadingTime =
      readingTimeOverride.trim() !== "" && Number.isFinite(Number(readingTimeOverride))
        ? Math.max(1, Math.min(60, Math.round(Number(readingTimeOverride))))
        : autoReadingTime;

    const metaKeywords = metaKeywordsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const publishedAtIso = publishedAtLocal
      ? new Date(publishedAtLocal).toISOString()
      : new Date().toISOString();

    const payload = {
      title: title.trim(),
      slug: (slug.trim() || slugifyTitle(title)).trim(),
      subtitle: subtitle.trim(),
      excerpt: excerpt.trim(),
      content: content.trim(),
      image: image.trim() || "/images/hero-himalayan-sunrise.jpg",
      authorName: authorName.trim() || "Nepal Society Treks Team",
      authorRole: authorRole.trim() || "Mountain Guides",
      category: category.trim() || "Trekking Guides",
      tags,
      readingTimeMin: parsedReadingTime,
      isPublished: nextPublished,
      isFeatured,
      publishedAt: publishedAtIso,
      metaTitle: metaTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
      metaKeywords,
      ogImage: ogImage.trim() || null,
      canonicalUrl: canonicalUrl.trim() || null,
    };

    setSaving(true);
    try {
      const endpoint = postId ? `/api/admin/blog/${postId}` : "/api/admin/blog";
      const method = postId ? "PATCH" : "POST";

      const res = await authFetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || !json.ok || !json.post) {
        setStatusMessage({
          type: "error",
          text: json.error || "Unable to save blog post.",
        });
        return;
      }

      const saved: AdminBlogPostDTO = json.post;
      setPostId(saved.id);
      setSlug(saved.slug);
      setSlugTouched(true);
      setIsPublished(saved.isPublished);
      setExcerpt(saved.excerpt);
      setDirty(false);
      setStatusMessage({
        type: "success",
        text: saved.isPublished
          ? `Published "${saved.title}" to /blog/${saved.slug}.`
          : `Saved draft "${saved.title}".`,
      });

      if (!postId) {
        router.replace(`/admin/blog/${saved.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while saving blog post.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!canWrite || !postId) return;
    setDeleting(true);
    setStatusMessage(null);
    try {
      const res = await authFetch(`/api/admin/blog/${postId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMessage({
          type: "error",
          text: json.error || "Unable to delete blog post.",
        });
        setDeleting(false);
        return;
      }
      router.push("/admin/blog");
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while deleting post.",
      });
      setDeleting(false);
    }
  }

  const serpTitle =
    metaTitle.trim() || title.trim() || "Untitled Blog Article | Nepal Society Treks";
  const serpDesc =
    metaDescription.trim() ||
    excerpt.trim() ||
    "Add an excerpt or meta description to preview how this article appears in Google Search.";
  const serpSlug = slug.trim() || "article-slug";

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title={isNew ? "New Blog Post" : title || "Edit Blog Post"}
      subtitle={
        postId
          ? `Editing /blog/${slug}`
          : "Compose, format, and publish a new article on your public Blog."
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/blog"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Posts</span>
          </Link>

          <span
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              isPublished
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {isPublished ? "Published" : "Draft"}
            {dirty ? " · Unsaved" : ""}
          </span>

          {postId && isPublished && slug && (
            <Link
              href={`/blog/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87] transition-colors"
            >
              <span>View Live</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}

          {canWrite && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 disabled:opacity-60 cursor-pointer transition-colors"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>Save Draft</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-60 cursor-pointer transition-colors"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{isPublished ? "Update Published" : "Publish Post"}</span>
              </button>
            </>
          )}
        </div>
      }
    >
      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 ${
            statusMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2">
            {statusMessage.type === "success" && (
              <Check className="h-4 w-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2-Column Editorial Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Content Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Headline, Slug, Subtitle, Excerpt */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div>
              <label htmlFor="blog-title" className={LABEL_CLS}>
                Post Title *
              </label>
              <input
                id="blog-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g., Spring Season Packing Guide for Everest Base Camp"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-heading text-lg font-bold text-slate-900 placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="blog-slug" className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  URL Permalink Slug
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSlug(slugifyTitle(title));
                    setSlugTouched(false);
                    markDirty();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#104b87] hover:underline cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Sync from Title</span>
                </button>
              </div>
              <div className="flex items-center rounded-xl border border-slate-300 bg-slate-50 overflow-hidden focus-within:border-[#104b87] focus-within:ring-2 focus-within:ring-[#104b87]/15">
                <span className="px-3 py-2 text-xs font-mono text-slate-500 border-r border-slate-200 shrink-0">
                  /blog/
                </span>
                <input
                  id="blog-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugifyTitle(e.target.value));
                    markDirty();
                  }}
                  placeholder="everest-base-camp-packing-guide"
                  className="w-full bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="blog-subtitle" className={LABEL_CLS}>
                Subtitle (Optional)
              </label>
              <input
                id="blog-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => {
                  setSubtitle(e.target.value);
                  markDirty();
                }}
                placeholder="One-line deck shown directly below the article headline"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="blog-excerpt"
                  className="text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                >
                  Summary Excerpt
                </label>
                <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                  {excerpt.length}/600
                </span>
              </div>
              <textarea
                id="blog-excerpt"
                rows={2}
                maxLength={600}
                value={excerpt}
                onChange={(e) => {
                  setExcerpt(e.target.value);
                  markDirty();
                }}
                placeholder="Short summary displayed on the /blog index card (auto-generated if left blank)"
                className={INPUT_CLS}
              />
            </div>
          </div>

          {/* Rich Article Composer */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            {/* Composer Header + Mode Switcher */}
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-xl bg-white border border-slate-200 p-1">
                {(
                  [
                    { id: "write", label: "Write", icon: PenLine },
                    { id: "preview", label: "Preview", icon: Eye },
                    { id: "split", label: "Split", icon: Columns2 },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = composerMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setComposerMode(mode.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-[#104b87] text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Formatting Toolbar */}
              {composerMode !== "preview" && (
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    title="Heading 2"
                    onClick={() => insertAtCursor("## ", "", "Section Heading", true)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <Heading2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Heading 3"
                    onClick={() => insertAtCursor("### ", "", "Subheading", true)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <Heading3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Bold"
                    onClick={() => insertAtCursor("**", "**", "bold text")}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Italic"
                    onClick={() => insertAtCursor("*", "*", "italic text")}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Bullet List"
                    onClick={() => insertAtCursor("- ", "", "List item", true)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Numbered List"
                    onClick={() => insertAtCursor("1. ", "", "Step one", true)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <ListOrdered className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Blockquote"
                    onClick={() => insertAtCursor("> ", "", "Highlighted quote", true)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <Quote className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Link"
                    onClick={() =>
                      insertAtCursor("[", "](https://nepalsocietytreks.com)", "link label")
                    }
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Divider"
                    onClick={() => insertAtCursor("---\n\n", "", "", true)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Insert Uploaded Image"
                    disabled={uploadingInline}
                    onClick={() => inlineImageInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-[#104b87] hover:border-[#104b87] cursor-pointer disabled:opacity-50"
                  >
                    {uploadingInline ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">Image</span>
                  </button>
                  <input
                    ref={inlineImageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void handleInlineImageUpload(file);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Editor & Preview Body */}
            <div
              className={
                composerMode === "split"
                  ? "grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200"
                  : ""
              }
            >
              {composerMode !== "preview" && (
                <div className="p-4">
                  <textarea
                    ref={textareaRef}
                    id="blog-content"
                    rows={18}
                    value={content}
                    onChange={(e) => {
                      setContent(e.target.value);
                      markDirty();
                    }}
                    placeholder={`Write your article in Markdown...\n\n## Preparing for High Altitude\nShare practical route guidance, acclimatization advice, and seasonal trail notes.\n\n- Carry layered merino base gear\n- Hydrate 4 liters daily above 3,500m\n\n> Local knowledge turns a challenging pass into a memorable crossing.`}
                    className="w-full min-h-[400px] resize-y rounded-xl border border-slate-200 bg-[#fdfcf9] p-4 font-mono text-[13px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#104b87] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              {composerMode !== "write" && (
                <div className="p-5 sm:p-6 bg-[#f8f5ef]/60 min-h-[420px] max-h-[600px] overflow-y-auto space-y-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#b7791f]">
                    Live Article Preview
                  </p>
                  {content.trim() ? (
                    renderBlogMarkdown(content)
                  ) : (
                    <p className="text-sm text-slate-400 italic">
                      Start writing in the editor to preview headings, lists,
                      quotes, links, and images here.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Composer Stats Footer */}
            <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Supports Markdown headings (`##`), **bold**, *italic*, lists,
                quotes, links &amp; uploaded images.
              </span>
              <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                {words} words · {content.length} chars · ~{autoReadingTime} min read
              </span>
            </div>
          </div>

          {/* SEO & Social Snippet Card */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            <button
              type="button"
              onClick={() => setSeoOpen((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 text-left">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-[#104b87]">
                  <Search className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-heading text-sm font-bold text-slate-900">
                    SEO &amp; Social Metadata
                  </h2>
                  <p className="text-xs text-slate-500">
                    Customize search title, meta description, keywords, canonical
                    URL &amp; Google SERP preview.
                  </p>
                </div>
              </div>
              {seoOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              )}
            </button>

            {seoOpen && (
              <div className="border-t border-slate-200 p-5 sm:p-6 space-y-5">
                {/* Google Search Snippet Preview */}
                <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4 space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Google Search Preview
                  </p>
                  <p className="text-xs text-emerald-700 font-mono truncate">
                    https://nepalsocietytreks.com/blog/{serpSlug}
                  </p>
                  <p className="text-base font-medium text-[#1a0dab] truncate">
                    {serpTitle}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {serpDesc}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="seo-meta-title"
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                    >
                      Meta Title (Recommended 50–60 chars)
                    </label>
                    <LengthBadge
                      length={metaTitle.trim().length}
                      idealMin={45}
                      idealMax={65}
                    />
                  </div>
                  <input
                    id="seo-meta-title"
                    type="text"
                    value={metaTitle}
                    onChange={(e) => {
                      setMetaTitle(e.target.value);
                      markDirty();
                    }}
                    placeholder={title || "Custom SEO title for search engines"}
                    className={INPUT_CLS}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="seo-meta-desc"
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                    >
                      Meta Description (Recommended 140–160 chars)
                    </label>
                    <LengthBadge
                      length={metaDescription.trim().length}
                      idealMin={120}
                      idealMax={165}
                    />
                  </div>
                  <textarea
                    id="seo-meta-desc"
                    rows={2}
                    maxLength={320}
                    value={metaDescription}
                    onChange={(e) => {
                      setMetaDescription(e.target.value);
                      markDirty();
                    }}
                    placeholder="Concise summary for Google Search results"
                    className={INPUT_CLS}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="seo-keywords" className={LABEL_CLS}>
                      Meta Keywords (Comma-separated)
                    </label>
                    <input
                      id="seo-keywords"
                      type="text"
                      value={metaKeywordsText}
                      onChange={(e) => {
                        setMetaKeywordsText(e.target.value);
                        markDirty();
                      }}
                      placeholder="everest trek, nepal spring, packing list"
                      className={INPUT_CLS}
                    />
                  </div>

                  <div>
                    <label htmlFor="seo-canonical" className={LABEL_CLS}>
                      Canonical URL (Optional)
                    </label>
                    <input
                      id="seo-canonical"
                      type="text"
                      value={canonicalUrl}
                      onChange={(e) => {
                        setCanonicalUrl(e.target.value);
                        markDirty();
                      }}
                      placeholder="https://nepalsocietytreks.com/blog/..."
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="seo-og-image" className={LABEL_CLS}>
                    Social Share / OG Image (Optional, defaults to Cover Image)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="seo-og-image"
                      type="text"
                      value={ogImage}
                      onChange={(e) => {
                        setOgImage(e.target.value);
                        markDirty();
                      }}
                      placeholder="/api/uploads/blog/..."
                      className={`${INPUT_CLS} flex-1`}
                    />
                    <button
                      type="button"
                      disabled={uploadingOg}
                      onClick={() => ogImageInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] cursor-pointer"
                    >
                      {uploadingOg ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>Upload OG</span>
                    </button>
                    <input
                      ref={ogImageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void handleOgUpload(file);
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Publishing Sidebar */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-6">
          {/* Publishing Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <h2 className="font-heading text-sm font-bold text-slate-900">
              Publishing Settings
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPublished(false);
                  markDirty();
                }}
                className={`rounded-xl border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  !isPublished
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPublished(true);
                  markDirty();
                }}
                className={`rounded-xl border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isPublished
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                Published
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 cursor-pointer">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Sparkles className="h-4 w-4 text-[#f05e25]" />
                <span>Feature on Blog Header</span>
              </span>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => {
                  setIsFeatured(e.target.checked);
                  markDirty();
                }}
                className="h-4 w-4 accent-[#f05e25]"
              />
            </label>

            <div>
              <label htmlFor="blog-published-at" className={LABEL_CLS}>
                Publish Date &amp; Time
              </label>
              <input
                id="blog-published-at"
                type="datetime-local"
                value={publishedAtLocal}
                onChange={(e) => {
                  setPublishedAtLocal(e.target.value);
                  markDirty();
                }}
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="blog-reading-time" className={LABEL_CLS}>
                Reading Time (Minutes, auto: {autoReadingTime} min)
              </label>
              <input
                id="blog-reading-time"
                type="number"
                min={1}
                max={60}
                value={readingTimeOverride}
                onChange={(e) => {
                  setReadingTimeOverride(e.target.value);
                  markDirty();
                }}
                placeholder={String(autoReadingTime)}
                className={INPUT_CLS}
              />
            </div>
          </div>

          {/* Featured Cover Image */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold text-slate-900">
                Featured Cover Image
              </h2>
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverImageInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#104b87] hover:bg-[#0c3b6b] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {uploadingCover ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Upload className="h-3 w-3" />
                )}
                <span>Upload</span>
              </button>
              <input
                ref={coverImageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void handleCoverUpload(file);
                }}
              />
            </div>

            <div className="aspect-[16/10] w-full rounded-xl border border-slate-200 bg-slate-100 overflow-hidden">
              {image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={image}
                  alt={title || "Cover preview"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-xs text-slate-400">
                  No cover image selected
                </div>
              )}
            </div>

            <div>
              <label htmlFor="blog-cover-url" className={LABEL_CLS}>
                Image URL
              </label>
              <input
                id="blog-cover-url"
                type="text"
                value={image}
                onChange={(e) => {
                  setImage(e.target.value);
                  markDirty();
                }}
                placeholder="/api/uploads/blog/..."
                className={INPUT_CLS}
              />
            </div>
          </div>

          {/* Category & Tags */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <h2 className="font-heading text-sm font-bold text-slate-900">
              Category &amp; Tags
            </h2>

            <div>
              <label htmlFor="blog-category" className={LABEL_CLS}>
                Category
              </label>
              <input
                id="blog-category"
                list="blog-category-presets"
                type="text"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  markDirty();
                }}
                placeholder="Trekking Guides"
                className={INPUT_CLS}
              />
              <datalist id="blog-category-presets">
                {PRESET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRESET_CATEGORIES.slice(0, 5).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      markDirty();
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      category === cat
                        ? "bg-[#104b87] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="blog-tag-input" className={LABEL_CLS}>
                Tags
              </label>
              <div className="flex gap-2">
                <input
                  id="blog-tag-input"
                  type="text"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      handleAddTag(tagDraft);
                    }
                  }}
                  placeholder="Add tag + Enter"
                  className={`${INPUT_CLS} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => handleAddTag(tagDraft)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Add
                </button>
              </div>
              {tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        aria-label={`Remove tag ${tag}`}
                        onClick={() => {
                          setTags((prev) => prev.filter((t) => t !== tag));
                          markDirty();
                        }}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Author Info */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h2 className="font-heading text-sm font-bold text-slate-900">
              Author Attribution
            </h2>
            <div>
              <label htmlFor="blog-author-name" className={LABEL_CLS}>
                Author Name
              </label>
              <input
                id="blog-author-name"
                type="text"
                value={authorName}
                onChange={(e) => {
                  setAuthorName(e.target.value);
                  markDirty();
                }}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="blog-author-role" className={LABEL_CLS}>
                Author Role / Title
              </label>
              <input
                id="blog-author-role"
                type="text"
                value={authorRole}
                onChange={(e) => {
                  setAuthorRole(e.target.value);
                  markDirty();
                }}
                className={INPUT_CLS}
              />
            </div>
          </div>

          {/* Danger Zone */}
          {postId && canWrite && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 space-y-3">
              <h2 className="font-heading text-sm font-bold text-rose-900">
                Delete Article
              </h2>
              <p className="text-xs text-rose-700">
                Permanently remove this post from the database and public blog.
              </p>
              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    {deleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>Confirm Delete</span>
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Post</span>
                </button>
              )}
            </div>
          )}
        </aside>
      </div>
    </AdminShell>
  );
}
