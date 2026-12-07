"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Bold,
  Check,
  Compass,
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
import { slugifyClient } from "@/lib/admin-presets";
import { renderBlogMarkdown } from "@/lib/blog-markdown";
import type { TravelInfoHighlightDTO, TravelInfoPageDTO } from "@/lib/types";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";

const INPUT_CLS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15 disabled:bg-slate-50";

const LABEL_CLS =
  "block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5";

export default function AdminTravelInfoClient({
  admin,
  permissions,
  canWrite,
  initialPages,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialPages: TravelInfoPageDTO[];
}) {
  const router = useRouter();
  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const heroInputRef = useRef<HTMLInputElement | null>(null);

  const [pages, setPages] = useState<TravelInfoPageDTO[]>(initialPages);
  const [mode, setMode] = useState<"edit" | "create">(
    initialPages.length > 0 ? "edit" : "create"
  );
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialPages[0]?.slug ?? null
  );
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingCardIdx, setUploadingCardIdx] = useState<number | null>(null);
  const [composerTab, setComposerTab] = useState<"write" | "preview">("write");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const firstPage = initialPages[0] ?? null;

  const [navLabel, setNavLabel] = useState(firstPage?.navLabel ?? "");
  const [slugDraft, setSlugDraft] = useState(firstPage?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(false);
  const [eyebrow, setEyebrow] = useState(firstPage?.eyebrow ?? "Travel Info");
  const [title, setTitle] = useState(firstPage?.title ?? "");
  const [subtitle, setSubtitle] = useState(firstPage?.subtitle ?? "");
  const [heroImage, setHeroImage] = useState(firstPage?.heroImage ?? "");
  const [content, setContent] = useState(firstPage?.content ?? "");
  const [highlights, setHighlights] = useState<TravelInfoHighlightDTO[]>(
    firstPage?.highlights ?? []
  );
  const [showInNav, setShowInNav] = useState(firstPage?.showInNav ?? true);
  const [isPublished, setIsPublished] = useState(
    firstPage?.isPublished ?? true
  );
  const [metaTitle, setMetaTitle] = useState(firstPage?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(
    firstPage?.metaDescription ?? ""
  );

  const selectedPage = useMemo(
    () =>
      mode === "edit"
        ? pages.find((p) => p.slug === selectedSlug) ?? null
        : null,
    [mode, pages, selectedSlug]
  );

  const visibleInNavCount = useMemo(
    () => pages.filter((p) => p.showInNav && p.isPublished).length,
    [pages]
  );

  function loadPageIntoEditor(page: TravelInfoPageDTO) {
    setMode("edit");
    setSelectedSlug(page.slug);
    setConfirmDelete(false);
    setNavLabel(page.navLabel);
    setSlugDraft(page.slug);
    setSlugTouched(false);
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

  function startCreateMode() {
    setMode("create");
    setSelectedSlug(null);
    setConfirmDelete(false);
    setNavLabel("");
    setSlugDraft("");
    setSlugTouched(false);
    setEyebrow("Travel Info");
    setTitle("");
    setSubtitle("");
    setHeroImage("");
    setContent("## Overview\n\nAdd helpful travel guidance here.");
    setHighlights([]);
    setShowInNav(true);
    setIsPublished(true);
    setMetaTitle("");
    setMetaDescription("");
    setComposerTab("write");
    setFeedback(null);
  }

  async function toggleShowInNav(page: TravelInfoPageDTO) {
    if (!canWrite) return;
    setBusySlug(page.slug);
    setFeedback(null);
    try {
      const res = await authFetch(
        `/api/admin/travel-info/${encodeURIComponent(page.slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ showInNav: !page.showInNav }),
        }
      );
      const json = (await res.json()) as {
        ok: boolean;
        page?: TravelInfoPageDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.page) {
        throw new Error(json.error || "Unable to update visibility.");
      }
      setPages((prev) =>
        prev.map((p) => (p.slug === page.slug ? json.page! : p))
      );
      if (mode === "edit" && selectedSlug === page.slug) {
        setShowInNav(json.page.showInNav);
      }
      setFeedback({
        type: "success",
        text: json.page.showInNav
          ? `"${json.page.navLabel}" is now shown under Travel Info in the header.`
          : `"${json.page.navLabel}" is now hidden from the Travel Info header dropdown.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to update visibility.",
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
        authFetch(
          `/api/admin/travel-info/${encodeURIComponent(current.slug)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sortOrder: targetIdx + 1 }),
          }
        ),
        authFetch(
          `/api/admin/travel-info/${encodeURIComponent(swapWith.slug)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sortOrder: index + 1 }),
          }
        ),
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

  async function uploadMedia(file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "travel-info");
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
      setContent(
        (prev) => `${prev}${prev ? "\n" : ""}${before}${placeholder}${after}`
      );
      return;
    }
    const start = ta.selectionStart ?? content.length;
    const end = ta.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;
    const pad =
      lineStart && start > 0 && content[start - 1] !== "\n" ? "\n\n" : "";
    const insertion = `${pad}${before}${selected}${after}`;
    setContent(content.slice(0, start) + insertion + content.slice(end));
    requestAnimationFrame(() => {
      ta.focus();
      const cs = start + pad.length + before.length;
      ta.setSelectionRange(cs, cs + selected.length);
    });
  }

  async function handleSave() {
    if (!canWrite) return;
    setFeedback(null);

    if (navLabel.trim().length < 2) {
      setFeedback({
        type: "error",
        text: "Sub-header dropdown label must be at least 2 characters.",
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

    const cleanedCards = highlights
      .map((c) => ({
        title: c.title.trim(),
        subtitle: c.subtitle?.trim() || "",
        description: c.description.trim(),
        imageUrl: c.imageUrl?.trim() || "",
      }))
      .filter((c) => c.title.length > 0);

    setSaving(true);
    try {
      if (mode === "create") {
        const res = await authFetch("/api/admin/travel-info", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            navLabel: navLabel.trim(),
            slug: slugDraft.trim() || slugifyClient(navLabel),
            eyebrow: eyebrow.trim() || "Travel Info",
            title: title.trim(),
            subtitle: subtitle.trim(),
            content,
            heroImage: heroImage.trim() || null,
            highlights: cleanedCards,
            showInNav,
            isPublished,
            metaTitle: metaTitle.trim() || null,
            metaDescription: metaDescription.trim() || null,
          }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          page?: TravelInfoPageDTO;
          error?: string;
        };
        if (!res.ok || !json.ok || !json.page) {
          throw new Error(json.error || "Unable to create sub-header.");
        }
        const created = json.page;
        setPages((prev) => [...prev, created]);
        loadPageIntoEditor(created);
        setFeedback({
          type: "success",
          text: `Created "${created.navLabel}" (/travel-info/${created.slug}).`,
        });
        router.refresh();
      } else if (selectedPage) {
        const res = await authFetch(
          `/api/admin/travel-info/${encodeURIComponent(selectedPage.slug)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              navLabel: navLabel.trim(),
              eyebrow: eyebrow.trim() || "Travel Info",
              title: title.trim(),
              subtitle: subtitle.trim(),
              content,
              heroImage: heroImage.trim() || null,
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
          page?: TravelInfoPageDTO;
          error?: string;
        };
        if (!res.ok || !json.ok || !json.page) {
          throw new Error(json.error || "Unable to save Travel Info page.");
        }
        const saved = json.page;
        setPages((prev) =>
          prev.map((p) => (p.slug === saved.slug ? saved : p))
        );
        setFeedback({
          type: "success",
          text: `Saved changes to "${saved.navLabel}". Header & public pages updated.`,
        });
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSelected() {
    if (!canWrite || !selectedPage) return;
    setSaving(true);
    setFeedback(null);
    const deletedSlug = selectedPage.slug;
    const deletedLabel = selectedPage.navLabel;
    try {
      const res = await authFetch(
        `/api/admin/travel-info/${encodeURIComponent(deletedSlug)}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to delete Travel Info page.");
      }
      const remaining = pages.filter((p) => p.slug !== deletedSlug);
      setPages(remaining);
      setConfirmDelete(false);
      if (remaining.length > 0) {
        loadPageIntoEditor(remaining[0]);
      } else {
        startCreateMode();
      }
      setFeedback({
        type: "success",
        text: `Deleted "${deletedLabel}" from Travel Info.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete page.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Travel Info Manager"
      subtitle="Show or hide sub-headers under Travel Info in the site header, add new guides, reorder items, and edit page contents."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/travel-info"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87]"
          >
            <span>View Travel Info</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          {canWrite && (
            <button
              type="button"
              data-add-travel-info="true"
              onClick={startCreateMode}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#104b87] hover:bg-[#0a355f] px-4 py-2 text-xs font-semibold text-white shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Sub-Header</span>
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Sub-Headers
              </p>
              <p className="mt-1 text-2xl font-bold text-[#104b87] tabular-nums">
                {pages.length}
              </p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-[#104b87]">
              <Compass className="h-5 w-5" />
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Shown in Header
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
            data-travel-info-feedback={feedback.type}
            className={`rounded-xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <span className="flex items-center gap-2">
              {feedback.type === "success" && (
                <Check className="h-4 w-4 shrink-0" />
              )}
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

        {/* Main Split Layout: Sub-Header List + Page Editor */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sub-Header List */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3.5 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-sm font-bold text-slate-900">
                  Travel Info Header Sub-Headers
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hide/show items in the header menu, reorder them, or edit their
                  guide pages.
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shrink-0 tabular-nums">
                {visibleInNavCount} / {pages.length}
              </span>
            </div>

            {pages.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 space-y-2">
                <p>No Travel Info sub-headers yet.</p>
                {canWrite && (
                  <button
                    type="button"
                    onClick={startCreateMode}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#104b87] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add First Sub-Header</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {pages.map((p, idx) => {
                  const isSelected = mode === "edit" && p.slug === selectedSlug;
                  const isBusy = busySlug === p.slug;

                  return (
                    <div
                      key={p.slug}
                      data-admin-travel-info-row={p.slug}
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
                          {!p.isPublished && (
                            <span className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              Draft
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 truncate">
                          /travel-info/{p.slug}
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
                              data-toggle-travel-info-nav={p.slug}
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
            )}
          </div>

          {/* Right Editor / Creator Panel */}
          <div className="lg:col-span-7 space-y-5">
            {mode === "create" || selectedPage ? (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
                <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#f05e25]">
                      {mode === "create"
                        ? `New Travel Info Page · /travel-info/${slugDraft || slugifyClient(navLabel || "new-guide")}`
                        : `Editing Page · /travel-info/${selectedPage?.slug}`}
                    </p>
                    <h2 className="font-heading text-lg font-bold text-slate-900">
                      {mode === "create"
                        ? navLabel.trim() || "Create New Sub-Header"
                        : selectedPage?.navLabel}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {mode === "edit" && selectedPage && (
                      <>
                        <Link
                          href={`/travel-info/${selectedPage.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87]"
                        >
                          <span>View Live</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                        {canWrite && !confirmDelete && (
                          <button
                            type="button"
                            data-delete-travel-info={selectedPage.slug}
                            onClick={() => setConfirmDelete(true)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                        {canWrite && confirmDelete && (
                          <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-1">
                            <span className="text-[11px] font-semibold text-rose-800">
                              Delete?
                            </span>
                            <button
                              type="button"
                              disabled={saving}
                              data-confirm-delete-travel-info={selectedPage.slug}
                              onClick={handleDeleteSelected}
                              className="rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(false)}
                              className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </>
                    )}

                    {canWrite && (
                      <button
                        type="button"
                        disabled={saving}
                        data-save-travel-info="true"
                        onClick={handleSave}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-60 cursor-pointer transition-colors"
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {mode === "create"
                            ? "Create Sub-Header"
                            : "Save Changes"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  {/* Label + Slug (Create) + Visibility */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ti-nav-label" className={LABEL_CLS}>
                        Header Dropdown Label *
                      </label>
                      <input
                        id="ti-nav-label"
                        type="text"
                        disabled={!canWrite}
                        value={navLabel}
                        placeholder="e.g. Altitude Sickness"
                        onChange={(e) => {
                          const val = e.target.value;
                          setNavLabel(val);
                          if (mode === "create" && !slugTouched) {
                            setSlugDraft(slugifyClient(val));
                          }
                        }}
                        className={INPUT_CLS}
                      />
                    </div>

                    {mode === "create" ? (
                      <div>
                        <label htmlFor="ti-slug" className={LABEL_CLS}>
                          URL Slug
                        </label>
                        <input
                          id="ti-slug"
                          type="text"
                          disabled={!canWrite}
                          value={slugDraft}
                          placeholder="e.g. permits-and-fees"
                          onChange={(e) => {
                            setSlugTouched(true);
                            setSlugDraft(slugifyClient(e.target.value));
                          }}
                          className={`${INPUT_CLS} font-mono text-xs`}
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col justify-end gap-2">
                        <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 cursor-pointer">
                          <span className="text-xs font-semibold text-slate-800">
                            Show under Travel Info Menu
                          </span>
                          <input
                            type="checkbox"
                            disabled={!canWrite}
                            checked={showInNav}
                            onChange={(e) => setShowInNav(e.target.checked)}
                            className="h-4 w-4 accent-[#104b87]"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {mode === "create" && (
                      <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 cursor-pointer">
                        <span className="text-xs font-semibold text-slate-800">
                          Show under Travel Info Menu
                        </span>
                        <input
                          type="checkbox"
                          disabled={!canWrite}
                          checked={showInNav}
                          onChange={(e) => setShowInNav(e.target.checked)}
                          className="h-4 w-4 accent-[#104b87]"
                        />
                      </label>
                    )}

                    <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 cursor-pointer">
                      <span className="text-xs font-semibold text-slate-800">
                        Published (Accessible via Link)
                      </span>
                      <input
                        type="checkbox"
                        disabled={!canWrite}
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                        className="h-4 w-4 accent-[#104b87]"
                      />
                    </label>
                  </div>

                  {/* Eyebrow, Title & Subtitle */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="ti-eyebrow" className={LABEL_CLS}>
                        Eyebrow Label
                      </label>
                      <input
                        id="ti-eyebrow"
                        type="text"
                        disabled={!canWrite}
                        value={eyebrow}
                        onChange={(e) => setEyebrow(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="ti-title" className={LABEL_CLS}>
                        Page Heading Title *
                      </label>
                      <input
                        id="ti-title"
                        type="text"
                        disabled={!canWrite}
                        value={title}
                        placeholder="e.g. Altitude Sickness Guide"
                        onChange={(e) => setTitle(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ti-subtitle" className={LABEL_CLS}>
                      Page Subtitle / Intro Summary
                    </label>
                    <textarea
                      id="ti-subtitle"
                      rows={2}
                      disabled={!canWrite}
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>

                  {/* Optional Compact Banner Image */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                        Compact Top Image (Optional)
                      </label>
                      {canWrite && (
                        <div className="flex items-center gap-2">
                          <input
                            ref={heroInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (!file) return;
                              setUploadingHero(true);
                              setFeedback(null);
                              try {
                                const url = await uploadMedia(file);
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
                          <button
                            type="button"
                            disabled={uploadingHero}
                            onClick={() => heroInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#104b87] cursor-pointer"
                          >
                            {uploadingHero ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>Upload Photo</span>
                          </button>
                          {heroImage && (
                            <button
                              type="button"
                              onClick={() => setHeroImage("")}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={heroImage}
                      placeholder="/images/trips/hero-ama-dablam.jpg"
                      onChange={(e) => setHeroImage(e.target.value)}
                      className={`${INPUT_CLS} font-mono text-xs`}
                    />
                  </div>

                  {/* Markdown Body Composer */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                        Main Guide Content (Markdown)
                      </label>
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setComposerTab("write")}
                          className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                            composerTab === "write"
                              ? "bg-white text-slate-900 shadow-2xs"
                              : "text-slate-600"
                          }`}
                        >
                          Write
                        </button>
                        <button
                          type="button"
                          onClick={() => setComposerTab("preview")}
                          className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                            composerTab === "preview"
                              ? "bg-white text-slate-900 shadow-2xs"
                              : "text-slate-600"
                          }`}
                        >
                          Preview
                        </button>
                      </div>
                    </div>

                    {composerTab === "write" ? (
                      <div className="rounded-xl border border-slate-300 overflow-hidden bg-white">
                        {canWrite && (
                          <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2.5 py-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                insertMarkdown("## ", "", "Section Heading", true)
                              }
                              title="Heading 2"
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
                            >
                              <Heading2 className="h-3.5 w-3.5" />
                              <span>H2</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                insertMarkdown("### ", "", "Sub-Heading", true)
                              }
                              title="Heading 3"
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
                            >
                              <Heading3 className="h-3.5 w-3.5" />
                              <span>H3</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => insertMarkdown("**", "**", "bold")}
                              title="Bold"
                              className="rounded-md p-1.5 text-slate-700 hover:bg-white cursor-pointer"
                            >
                              <Bold className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertMarkdown("*", "*", "italic")}
                              title="Italic"
                              className="rounded-md p-1.5 text-slate-700 hover:bg-white cursor-pointer"
                            >
                              <Italic className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                insertMarkdown("- ", "", "Bullet point", true)
                              }
                              title="Bullet List"
                              className="rounded-md p-1.5 text-slate-700 hover:bg-white cursor-pointer"
                            >
                              <List className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                insertMarkdown("> ", "", "Important note", true)
                              }
                              title="Quote"
                              className="rounded-md p-1.5 text-slate-700 hover:bg-white cursor-pointer"
                            >
                              <Quote className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <textarea
                          ref={contentRef}
                          id="ti-content"
                          rows={12}
                          disabled={!canWrite}
                          value={content}
                          onChange={(e) => setContent(e.target.value)}
                          placeholder="Write markdown travel guidance..."
                          className="w-full p-3.5 text-sm text-[#1c1917] font-mono leading-relaxed focus:outline-none disabled:bg-slate-50"
                        />
                      </div>
                    ) : (
                      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5 min-h-[220px]">
                        {content.trim() ? (
                          renderBlogMarkdown(content)
                        ) : (
                          <p className="text-xs text-slate-400 italic">
                            Nothing written yet.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Highlight Info Cards */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Key Info Cards ({highlights.length})
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Optional 2-column summary cards rendered below the
                          guide body.
                        </p>
                      </div>
                      {canWrite && (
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
                          className="inline-flex items-center gap-1 rounded-lg bg-[#104b87] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0c3b6b] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Card</span>
                        </button>
                      )}
                    </div>

                    {highlights.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">
                        No key info cards added for this page.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {highlights.map((card, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0f4c81]">
                                Card #{idx + 1}
                              </span>
                              {canWrite && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setHighlights((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                disabled={!canWrite}
                                value={card.title}
                                placeholder="Card Title *"
                                onChange={(e) =>
                                  setHighlights((prev) =>
                                    prev.map((c, i) =>
                                      i === idx
                                        ? { ...c, title: e.target.value }
                                        : c
                                    )
                                  )
                                }
                                className={INPUT_CLS}
                              />
                              <input
                                type="text"
                                disabled={!canWrite}
                                value={card.subtitle ?? ""}
                                placeholder="Badge / Subtitle (optional)"
                                onChange={(e) =>
                                  setHighlights((prev) =>
                                    prev.map((c, i) =>
                                      i === idx
                                        ? { ...c, subtitle: e.target.value }
                                        : c
                                    )
                                  )
                                }
                                className={INPUT_CLS}
                              />
                            </div>

                            <textarea
                              rows={2}
                              disabled={!canWrite}
                              value={card.description}
                              placeholder="Brief description"
                              onChange={(e) =>
                                setHighlights((prev) =>
                                  prev.map((c, i) =>
                                    i === idx
                                      ? { ...c, description: e.target.value }
                                      : c
                                  )
                                )
                              }
                              className={INPUT_CLS}
                            />

                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                disabled={!canWrite}
                                value={card.imageUrl ?? ""}
                                placeholder="Optional card image URL"
                                onChange={(e) =>
                                  setHighlights((prev) =>
                                    prev.map((c, i) =>
                                      i === idx
                                        ? { ...c, imageUrl: e.target.value }
                                        : c
                                    )
                                  )
                                }
                                className={`${INPUT_CLS} flex-1 min-w-[200px] font-mono text-xs`}
                              />
                              {canWrite && (
                                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] cursor-pointer">
                                  {uploadingCardIdx === idx ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Upload className="h-3.5 w-3.5" />
                                  )}
                                  <span>Upload</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      if (!file) return;
                                      setUploadingCardIdx(idx);
                                      try {
                                        const url = await uploadMedia(file);
                                        setHighlights((prev) =>
                                          prev.map((c, i) =>
                                            i === idx
                                              ? { ...c, imageUrl: url }
                                              : c
                                          )
                                        );
                                      } catch (err) {
                                        setFeedback({
                                          type: "error",
                                          text:
                                            err instanceof Error
                                              ? err.message
                                              : "Upload failed.",
                                        });
                                      } finally {
                                        setUploadingCardIdx(null);
                                      }
                                    }}
                                  />
                                </label>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* SEO Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label htmlFor="ti-meta-title" className={LABEL_CLS}>
                        SEO Meta Title
                      </label>
                      <input
                        id="ti-meta-title"
                        type="text"
                        disabled={!canWrite}
                        value={metaTitle}
                        onChange={(e) => setMetaTitle(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="ti-meta-desc" className={LABEL_CLS}>
                        SEO Meta Description
                      </label>
                      <input
                        id="ti-meta-desc"
                        type="text"
                        disabled={!canWrite}
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                <FileText className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                Select a Travel Info sub-header on the left to edit it, or click
                &ldquo;New Sub-Header&rdquo; to add a guide.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
