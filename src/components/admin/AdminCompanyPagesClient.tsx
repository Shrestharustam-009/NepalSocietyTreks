"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Award,
  Bold,
  Check,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Heading2,
  Heading3,
  Italic,
  List,
  Loader2,
  Plus,
  Quote,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import { renderBlogMarkdown } from "@/lib/blog-markdown";
import type { CompanyPageDTO, CompanyPageHighlightDTO } from "@/lib/types";

const INPUT_CLS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15";

const LABEL_CLS =
  "block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5";

export default function AdminCompanyPagesClient({
  canWrite,
  initialPages,
  onOpenCertificatesTab,
}: {
  canWrite: boolean;
  initialPages: CompanyPageDTO[];
  onOpenCertificatesTab: () => void;
}) {
  const router = useRouter();
  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const heroInputRef = useRef<HTMLInputElement | null>(null);

  const [pages, setPages] = useState<CompanyPageDTO[]>(initialPages);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialPages[0]?.slug ?? null
  );
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingCardIdx, setUploadingCardIdx] = useState<number | null>(null);
  const [composerTab, setComposerTab] = useState<"write" | "preview">("write");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const selectedPage = useMemo(
    () => pages.find((p) => p.slug === selectedSlug) ?? null,
    [pages, selectedSlug]
  );

  // Editable draft fields mirroring selectedPage
  const [navLabel, setNavLabel] = useState(selectedPage?.navLabel ?? "");
  const [eyebrow, setEyebrow] = useState(selectedPage?.eyebrow ?? "");
  const [title, setTitle] = useState(selectedPage?.title ?? "");
  const [subtitle, setSubtitle] = useState(selectedPage?.subtitle ?? "");
  const [heroImage, setHeroImage] = useState(selectedPage?.heroImage ?? "");
  const [content, setContent] = useState(selectedPage?.content ?? "");
  const [highlights, setHighlights] = useState<CompanyPageHighlightDTO[]>(
    selectedPage?.highlights ?? []
  );
  const [showInNav, setShowInNav] = useState(selectedPage?.showInNav ?? true);
  const [isPublished, setIsPublished] = useState(
    selectedPage?.isPublished ?? true
  );
  const [metaTitle, setMetaTitle] = useState(selectedPage?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(
    selectedPage?.metaDescription ?? ""
  );

  function loadPageIntoEditor(page: CompanyPageDTO) {
    setSelectedSlug(page.slug);
    setNavLabel(page.navLabel);
    setEyebrow(page.eyebrow);
    setTitle(page.title);
    setSubtitle(page.subtitle);
    setHeroImage(page.heroImage ?? "");
    setContent(page.content);
    setHighlights(page.highlights ?? []);
    setShowInNav(page.showInNav);
    setIsPublished(page.isPublished);
    setMetaTitle(page.metaTitle ?? "");
    setMetaDescription(page.metaDescription ?? "");
    setComposerTab("write");
    setFeedback(null);
  }

  const visibleInNavCount = useMemo(
    () => pages.filter((p) => p.showInNav && p.isPublished).length,
    [pages]
  );

  async function toggleShowInNav(page: CompanyPageDTO) {
    if (!canWrite) return;
    setBusySlug(page.slug);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/company/pages/${page.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showInNav: !page.showInNav }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        page?: CompanyPageDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.page) {
        throw new Error(json.error || "Unable to update visibility.");
      }
      setPages((prev) =>
        prev.map((p) => (p.slug === page.slug ? json.page! : p))
      );
      if (selectedSlug === page.slug) {
        setShowInNav(json.page.showInNav);
      }
      setFeedback({
        type: "success",
        text: json.page.showInNav
          ? `"${json.page.navLabel}" is now shown in the Company header dropdown.`
          : `"${json.page.navLabel}" is now hidden from the Company header dropdown.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update visibility.",
      });
    } finally {
      setBusySlug(null);
    }
  }

  async function handleReorder(index: number, delta: -1 | 1) {
    if (!canWrite) return;
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= pages.length) return;
    const current = pages[index];
    const swapWith = pages[targetIdx];
    setBusySlug(current.slug);
    setFeedback(null);

    try {
      const [resA, resB] = await Promise.all([
        authFetch(`/api/admin/company/pages/${current.slug}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: targetIdx + 1 }),
        }),
        authFetch(`/api/admin/company/pages/${swapWith.slug}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: index + 1 }),
        }),
      ]);
      const [jsonA, jsonB] = await Promise.all([resA.json(), resB.json()]);
      if (!resA.ok || !resB.ok || !jsonA.ok || !jsonB.ok) {
        throw new Error("Unable to reorder items.");
      }
      setPages((prev) => {
        const next = [...prev];
        next[index] = jsonB.page;
        next[targetIdx] = jsonA.page;
        return next;
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to reorder items.",
      });
    } finally {
      setBusySlug(null);
    }
  }

  async function uploadCompanyMedia(file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "about");
    const res = await authFetch("/api/admin/upload", {
      method: "POST",
      body: fd,
    });
    const json = (await res.json()) as {
      ok: boolean;
      url?: string;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.url) {
      throw new Error(json.error || "Image upload failed.");
    }
    return json.url;
  }

  function insertMarkdown(
    before: string,
    after = "",
    placeholder = "text",
    lineStart = false
  ) {
    const ta = contentRef.current;
    if (!ta) {
      setContent((prev) => `${prev}${prev ? "\n" : ""}${before}${placeholder}${after}`);
      return;
    }
    const start = ta.selectionStart ?? content.length;
    const end = ta.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;
    const pad = lineStart && start > 0 && content[start - 1] !== "\n" ? "\n\n" : "";
    const insertion = `${pad}${before}${selected}${after}`;
    setContent(content.slice(0, start) + insertion + content.slice(end));
    requestAnimationFrame(() => {
      ta.focus();
      const cs = start + pad.length + before.length;
      ta.setSelectionRange(cs, cs + selected.length);
    });
  }

  async function handleSaveSelected() {
    if (!canWrite || !selectedPage) return;
    setFeedback(null);

    if (navLabel.trim().length < 2) {
      setFeedback({
        type: "error",
        text: "Dropdown label must be at least 2 characters.",
      });
      return;
    }
    if (title.trim().length < 2) {
      setFeedback({
        type: "error",
        text: "Page title must be at least 2 characters.",
      });
      return;
    }

    setSaving(true);
    try {
      const cleanedCards = highlights
        .map((c) => ({
          title: c.title.trim(),
          subtitle: c.subtitle?.trim() || "",
          description: c.description.trim(),
          imageUrl: c.imageUrl?.trim() || "",
        }))
        .filter((c) => c.title.length > 0);

      const res = await authFetch(
        `/api/admin/company/pages/${selectedPage.slug}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            navLabel: navLabel.trim(),
            eyebrow: eyebrow.trim(),
            title: title.trim(),
            subtitle: subtitle.trim(),
            heroImage: heroImage.trim() || null,
            content,
            highlights: cleanedCards,
            showInNav,
            isPublished,
            metaTitle: metaTitle.trim() || null,
            metaDescription: metaDescription.trim() || null,
          }),
        }
      );

      const json = (await res.json()) as {
        ok: boolean;
        page?: CompanyPageDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.page) {
        throw new Error(json.error || "Unable to save page changes.");
      }

      setPages((prev) =>
        prev.map((p) => (p.slug === selectedPage.slug ? json.page! : p))
      );
      setHighlights(json.page.highlights);
      setFeedback({
        type: "success",
        text: `Saved changes to "${json.page.navLabel}" (/company/${json.page.slug}).`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Save failed.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Company Sub-Pages
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {pages.length}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-[#104b87]">
            <FileText className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Shown in Header Menu
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
              {visibleInNavCount}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <Eye className="h-5 w-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Hidden from Menu
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
              {pages.length - visibleInNavCount}
            </p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <EyeOff className="h-5 w-5" />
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
          <span className="flex items-center gap-2">
            {feedback.type === "success" && <Check className="h-4 w-4 shrink-0" />}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Split Panel: Left Sub-Nav List + Right Page Content Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List of Company Sub-Nav Items */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3.5">
            <h2 className="font-heading text-sm font-bold text-slate-900">
              Company Header Sub-Navigation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Toggle header visibility, reorder dropdown links, or select a page
              to edit its texts.
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {pages.map((p, idx) => {
              const isSelected = p.slug === selectedSlug;
              const isBusy = busySlug === p.slug;

              return (
                <div
                  key={p.slug}
                  data-admin-company-row={p.slug}
                  className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isSelected ? "bg-[#eef5fb]/70" : "hover:bg-slate-50/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadPageIntoEditor(p)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {p.navLabel}
                      </span>
                      {p.isLegalDocs && (
                        <span className="rounded-full bg-[#faf5e8] border border-[#e5d5b3] px-2 py-0.5 text-[10px] font-semibold text-[#b7791f]">
                          Certificates
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 truncate">
                      /company/{p.slug}
                    </p>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {canWrite && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy || idx === 0}
                          onClick={() => handleReorder(idx, -1)}
                          title="Move up"
                          aria-label={`Move ${p.navLabel} up`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-400 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || idx === pages.length - 1}
                          onClick={() => handleReorder(idx, 1)}
                          title="Move down"
                          aria-label={`Move ${p.navLabel} down`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-400 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => toggleShowInNav(p)}
                          data-toggle-company-nav={p.slug}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
                            p.showInNav
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : p.showInNav ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                          <span>{p.showInNav ? "Shown" : "Hidden"}</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => loadPageIntoEditor(p)}
                      aria-label={`Edit ${p.navLabel}`}
                      className={`grid h-7 w-7 place-items-center rounded-lg border cursor-pointer transition-colors ${
                        isSelected
                          ? "border-[#104b87] bg-[#104b87] text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-[#104b87] hover:text-[#104b87]"
                      }`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Page Editor */}
        <div className="lg:col-span-7 space-y-5">
          {selectedPage ? (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
              <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#f05e25]">
                    Editing Page · /company/{selectedPage.slug}
                  </p>
                  <h2 className="font-heading text-lg font-bold text-slate-900">
                    {selectedPage.navLabel}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/company/${selectedPage.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87]"
                  >
                    <span>View Live</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>

                  {canWrite && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveSelected}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-60 cursor-pointer transition-colors"
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      <span>Save Changes</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                {/* Dropdown Label & Visibility Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cp-nav-label" className={LABEL_CLS}>
                      Header Dropdown Label
                    </label>
                    <input
                      id="cp-nav-label"
                      type="text"
                      value={navLabel}
                      onChange={(e) => setNavLabel(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>

                  <div className="flex flex-col justify-end gap-2">
                    <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 cursor-pointer">
                      <span className="text-xs font-semibold text-slate-800">
                        Show under Company Header Menu
                      </span>
                      <input
                        type="checkbox"
                        checked={showInNav}
                        onChange={(e) => setShowInNav(e.target.checked)}
                        className="h-4 w-4 accent-[#104b87]"
                      />
                    </label>
                  </div>
                </div>

                {selectedPage.isLegalDocs ? (
                  <div className="rounded-xl border border-[#e5d5b3] bg-[#faf5e8]/60 p-4 space-y-2.5">
                    <div className="flex items-start gap-3">
                      <Award className="h-5 w-5 text-[#b7791f] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-900">
                          Legal Documents uses your Company Certificates gallery
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Visitors clicking &ldquo;{navLabel}&rdquo; view all
                          published PAN, VAT, company registration, and tourism
                          certificates managed in the{" "}
                          <strong>Legal Documents &amp; Certificates</strong>{" "}
                          tab.
                        </p>
                        <button
                          type="button"
                          onClick={onOpenCertificatesTab}
                          className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[#104b87] hover:bg-[#0c3b6b] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
                        >
                          <Award className="h-3.5 w-3.5" />
                          <span>Manage Legal Documents &amp; Certificates</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Eyebrow & Title */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="cp-eyebrow" className={LABEL_CLS}>
                          Eyebrow Label
                        </label>
                        <input
                          id="cp-eyebrow"
                          type="text"
                          value={eyebrow}
                          onChange={(e) => setEyebrow(e.target.value)}
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label htmlFor="cp-title" className={LABEL_CLS}>
                          Page Heading (H1)
                        </label>
                        <input
                          id="cp-title"
                          type="text"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>

                    {/* Subtitle */}
                    <div>
                      <label htmlFor="cp-subtitle" className={LABEL_CLS}>
                        Subtitle / Intro Summary
                      </label>
                      <textarea
                        id="cp-subtitle"
                        rows={2}
                        value={subtitle}
                        onChange={(e) => setSubtitle(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>

                    {/* Optional Banner Image */}
                    <div>
                      <label htmlFor="cp-hero" className={LABEL_CLS}>
                        Optional Top Banner Image
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          id="cp-hero"
                          type="text"
                          value={heroImage}
                          onChange={(e) => setHeroImage(e.target.value)}
                          placeholder="/images/... or upload image"
                          className={`${INPUT_CLS} flex-1`}
                        />
                        <button
                          type="button"
                          disabled={uploadingHero}
                          onClick={() => heroInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] cursor-pointer"
                        >
                          {uploadingHero ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          <span>Upload</span>
                        </button>
                        <input
                          ref={heroInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            setUploadingHero(true);
                            try {
                              const url = await uploadCompanyMedia(file);
                              setHeroImage(url);
                            } catch (err) {
                              setFeedback({
                                type: "error",
                                text:
                                  err instanceof Error
                                    ? err.message
                                    : "Upload failed.",
                              });
                            } finally {
                              setUploadingHero(false);
                            }
                          }}
                        />
                      </div>
                    </div>

                    {/* Markdown Content Composer */}
                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1 rounded-lg bg-white border border-slate-200 p-0.5">
                          <button
                            type="button"
                            onClick={() => setComposerTab("write")}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                              composerTab === "write"
                                ? "bg-[#104b87] text-white"
                                : "text-slate-600"
                            }`}
                          >
                            Write
                          </button>
                          <button
                            type="button"
                            onClick={() => setComposerTab("preview")}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                              composerTab === "preview"
                                ? "bg-[#104b87] text-white"
                                : "text-slate-600"
                            }`}
                          >
                            Preview
                          </button>
                        </div>

                        {composerTab === "write" && (
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                insertMarkdown("## ", "", "Heading", true)
                              }
                              title="Heading 2"
                              className="rounded border border-slate-200 bg-white p-1 text-slate-700 hover:border-[#104b87] cursor-pointer"
                            >
                              <Heading2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                insertMarkdown("### ", "", "Subheading", true)
                              }
                              title="Heading 3"
                              className="rounded border border-slate-200 bg-white p-1 text-slate-700 hover:border-[#104b87] cursor-pointer"
                            >
                              <Heading3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertMarkdown("**", "**", "bold")}
                              title="Bold"
                              className="rounded border border-slate-200 bg-white p-1 text-slate-700 hover:border-[#104b87] cursor-pointer"
                            >
                              <Bold className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertMarkdown("*", "*", "italic")}
                              title="Italic"
                              className="rounded border border-slate-200 bg-white p-1 text-slate-700 hover:border-[#104b87] cursor-pointer"
                            >
                              <Italic className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                insertMarkdown("- ", "", "List item", true)
                              }
                              title="Bullet List"
                              className="rounded border border-slate-200 bg-white p-1 text-slate-700 hover:border-[#104b87] cursor-pointer"
                            >
                              <List className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                insertMarkdown("> ", "", "Quote", true)
                              }
                              title="Blockquote"
                              className="rounded border border-slate-200 bg-white p-1 text-slate-700 hover:border-[#104b87] cursor-pointer"
                            >
                              <Quote className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {composerTab === "write" ? (
                        <textarea
                          ref={contentRef}
                          rows={10}
                          value={content}
                          onChange={(e) => setContent(e.target.value)}
                          placeholder="Write page body content in Markdown..."
                          className="w-full p-3.5 font-mono text-xs leading-relaxed text-slate-900 bg-white focus:outline-none"
                        />
                      ) : (
                        <div className="p-4 bg-[#f8f5ef]/70 space-y-3 max-h-[360px] overflow-y-auto">
                          {content.trim() ? (
                            renderBlogMarkdown(content)
                          ) : (
                            <p className="text-xs text-slate-400 italic">
                              No body text entered yet.
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Structured Info / Team / Highlight Cards */}
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Cards / Team Profiles / Key Points ({highlights.length})
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Displayed cleanly below the article body (ideal for
                            team members, pillars, or payment details).
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setHighlights((prev) => [
                              ...prev,
                              {
                                title: "",
                                subtitle: "",
                                description: "",
                                imageUrl: "",
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-[#104b87] bg-[#104b87] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Card</span>
                        </button>
                      </div>

                      {highlights.map((card, cIdx) => (
                        <div
                          key={cIdx}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Card #{cIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setHighlights((prev) =>
                                  prev.filter((_, i) => i !== cIdx)
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Remove</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={card.title}
                              onChange={(e) => {
                                const next = [...highlights];
                                next[cIdx] = { ...card, title: e.target.value };
                                setHighlights(next);
                              }}
                              placeholder="Card Title / Name"
                              className={INPUT_CLS}
                            />
                            <input
                              type="text"
                              value={card.subtitle ?? ""}
                              onChange={(e) => {
                                const next = [...highlights];
                                next[cIdx] = {
                                  ...card,
                                  subtitle: e.target.value,
                                };
                                setHighlights(next);
                              }}
                              placeholder="Badge / Role (optional)"
                              className={INPUT_CLS}
                            />
                          </div>

                          <textarea
                            rows={2}
                            value={card.description}
                            onChange={(e) => {
                              const next = [...highlights];
                              next[cIdx] = {
                                ...card,
                                description: e.target.value,
                              };
                              setHighlights(next);
                            }}
                            placeholder="Short description..."
                            className={INPUT_CLS}
                          />

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={card.imageUrl ?? ""}
                              onChange={(e) => {
                                const next = [...highlights];
                                next[cIdx] = {
                                  ...card,
                                  imageUrl: e.target.value,
                                };
                                setHighlights(next);
                              }}
                              placeholder="Optional image URL (/images/...)"
                              className={`${INPUT_CLS} flex-1`}
                            />
                            <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] cursor-pointer">
                              {uploadingCardIdx === cIdx ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Upload className="h-3.5 w-3.5" />
                              )}
                              <span>Photo</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (!file) return;
                                  setUploadingCardIdx(cIdx);
                                  try {
                                    const url = await uploadCompanyMedia(file);
                                    setHighlights((prev) =>
                                      prev.map((item, idx) =>
                                        idx === cIdx
                                          ? { ...item, imageUrl: url }
                                          : item
                                      )
                                    );
                                  } catch (err) {
                                    setFeedback({
                                      type: "error",
                                      text:
                                        err instanceof Error
                                          ? err.message
                                          : "Card upload failed.",
                                    });
                                  } finally {
                                    setUploadingCardIdx(null);
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* SEO & Page Status */}
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      SEO &amp; Visibility
                    </h3>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                        className="h-4 w-4 accent-[#104b87]"
                      />
                      <span>Page Published</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="cp-meta-title" className={LABEL_CLS}>
                        SEO Meta Title
                      </label>
                      <input
                        id="cp-meta-title"
                        type="text"
                        value={metaTitle}
                        onChange={(e) => setMetaTitle(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="cp-meta-desc" className={LABEL_CLS}>
                        SEO Meta Description
                      </label>
                      <input
                        id="cp-meta-desc"
                        type="text"
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Select a Company page on the left to customize its navigation
              visibility and content.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
