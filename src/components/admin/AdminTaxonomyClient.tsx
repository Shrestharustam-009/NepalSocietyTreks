"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Bold,
  BookOpen,
  Check,
  Columns2,
  Edit3,
  Eye,
  EyeOff,
  Globe2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Layers,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Lock,
  MapPin,
  Minus,
  PenLine,
  Plus,
  Quote,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import { HERO_IMAGE_PRESETS, slugifyClient } from "@/lib/admin-presets";
import {
  countWords,
  estimateReadingTimeMin,
  renderBlogMarkdown,
} from "@/lib/blog-markdown";
import type {
  AdminCategoryWithCounts,
  AdminCountryWithCounts,
  AdminRegionWithCounts,
} from "@/lib/admin-taxonomy";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";

export type TabKey = "countries" | "categories" | "regions";
type GuideComposerMode = "write" | "split" | "preview";

interface TaxonomyFormState {
  id: string | null;
  name: string;
  slug: string;
  blurb: string;
  guideTitle: string;
  guideContent: string;
  heroImage: string;
  sortOrder: string;
  isActive: boolean;
  groupByRegion: boolean;
  countryId: string;
}

function makeEmptyForm(defaultCountryId: string): TaxonomyFormState {
  return {
    id: null,
    name: "",
    slug: "",
    blurb: "",
    guideTitle: "",
    guideContent: "",
    heroImage: "/images/trips/everest.jpg",
    sortOrder: "0",
    isActive: true,
    groupByRegion: false,
    countryId: defaultCountryId,
  };
}

function buildRegionGuideTemplate(regionName: string): string {
  const label = regionName.trim() || "this Region";
  return `# ${label}: Complete Travel & Trekking Guide

Discover the dramatic trails, mountain villages, and high-altitude landscapes of ${label} with **Nepal Society Treks**.

## 1. Geography and Overview

Write an engaging introduction to ${label}, highlighting its location, altitude range, rivers, glaciers, and local mountain heritage.

## 2. Major Highlights & Attractions

### Iconic Viewpoints & Valleys

Describe the signature viewpoints, glacial lakes, suspension bridges, and alpine passes trekkers experience along the trail.

### Local Culture & Monasteries

Share insights into the indigenous communities, historic monasteries, teahouse hospitality, and mountain traditions.

## 3. Best Time to Visit

### Spring (March–May)

- Stable morning skies and blooming rhododendron forests
- Comfortable daytime trekking temperatures

### Autumn (September–November)

- Crystal-clear post-monsoon mountain visibility
- Vibrant local festivals and dry trail conditions

## 4. Permits, Acclimatization & Trail Logistics

- Required national park or conservation area permits arranged in Kathmandu
- Gradual altitude gain with scheduled acclimatization days
- Licensed native guides, pulse-oximeter safety checks, and teahouse stays

## 5. Frequently Asked Questions

### 1. Do I need prior trekking experience for ${label}?

Moderate fitness and gradual acclimatization make many trails in ${label} achievable for well-prepared trekkers, while high-pass circuits reward prior multi-day hiking experience.

### 2. Can my itinerary in ${label} be customized?

Yes. Every departure with **Nepal Society Treks** can be tailored to your walking pace, dates, lodge comfort, and private group preferences.
`;
}

export default function AdminTaxonomyClient({
  admin,
  permissions,
  canWrite,
  initialCountries,
  initialCategories,
  initialRegions,
  initialTab = "countries",
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialCountries: AdminCountryWithCounts[];
  initialCategories: AdminCategoryWithCounts[];
  initialRegions: AdminRegionWithCounts[];
  initialTab?: TabKey;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [countries, setCountries] = useState(initialCountries);
  const [categories, setCategories] = useState(initialCategories);
  const [regions, setRegions] = useState(initialRegions);

  const [form, setForm] = useState<TaxonomyFormState>(() =>
    makeEmptyForm(initialCountries[0]?.id ?? "")
  );
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [guideComposerMode, setGuideComposerMode] =
    useState<GuideComposerMode>("split");
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingGuideImage, setUploadingGuideImage] = useState(false);

  const guideTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const heroUploadRef = useRef<HTMLInputElement | null>(null);
  const guideImageUploadRef = useRef<HTMLInputElement | null>(null);
  const guideEditorSectionRef = useRef<HTMLElement | null>(null);

  // Country password-verified delete modal state
  const [deleteCountryTarget, setDeleteCountryTarget] =
    useState<AdminCountryWithCounts | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingCountry, setDeletingCountry] = useState(false);

  async function reloadTaxonomy() {
    const res = await authFetch("/api/admin/taxonomy", { cache: "no-store" });
    const json = (await res.json()) as {
      ok: boolean;
      countries?: AdminCountryWithCounts[];
      categories?: AdminCategoryWithCounts[];
      regions?: AdminRegionWithCounts[];
    };
    if (res.ok && json.ok) {
      if (json.countries) setCountries(json.countries);
      if (json.categories) setCategories(json.categories);
      if (json.regions) setRegions(json.regions);
    }
    router.refresh();
  }

  function switchTab(nextTab: TabKey) {
    setTab(nextTab);
    setForm(makeEmptyForm(countries[0]?.id ?? ""));
    setSlugTouched(false);
    setStatusMsg(null);
  }

  function resetForm() {
    setForm(makeEmptyForm(countries[0]?.id ?? ""));
    setSlugTouched(false);
  }

  function startEditCountry(c: AdminCountryWithCounts) {
    setTab("countries");
    setForm({
      id: c.id,
      name: c.name,
      slug: c.slug,
      blurb: c.blurb,
      guideTitle: "",
      guideContent: "",
      heroImage: c.heroImage,
      sortOrder: String(c.sortOrder),
      isActive: c.isActive,
      groupByRegion: false,
      countryId: countries[0]?.id ?? "",
    });
    setSlugTouched(true);
    setStatusMsg(null);
  }

  function startEditCategory(cat: AdminCategoryWithCounts) {
    setTab("categories");
    setForm({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      blurb: cat.blurb,
      guideTitle: "",
      guideContent: "",
      heroImage: cat.heroImage,
      sortOrder: String(cat.sortOrder),
      isActive: cat.isActive,
      groupByRegion: cat.groupByRegion,
      countryId: countries[0]?.id ?? "",
    });
    setSlugTouched(true);
    setStatusMsg(null);
  }

  function startEditRegion(r: AdminRegionWithCounts, scrollToGuide = false) {
    setTab("regions");
    setForm({
      id: r.id,
      name: r.name,
      slug: r.slug,
      blurb: r.blurb,
      guideTitle: r.guideTitle || "",
      guideContent: r.guideContent || "",
      heroImage: r.heroImage,
      sortOrder: String(r.sortOrder),
      isActive: r.isActive,
      groupByRegion: false,
      countryId: r.countryId,
    });
    setSlugTouched(true);
    setStatusMsg(null);
    if (scrollToGuide) {
      setTimeout(() => {
        guideEditorSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    }
  }

  function insertGuideMarkdown(
    before: string,
    after = "",
    placeholder = "text",
    lineStart = false
  ) {
    const ta = guideTextareaRef.current;
    const current = form.guideContent;
    if (!ta) {
      setForm((prev) => ({
        ...prev,
        guideContent: `${prev.guideContent}${prev.guideContent ? "\n" : ""}${before}${placeholder}${after}`,
      }));
      return;
    }

    const start = ta.selectionStart ?? current.length;
    const end = ta.selectionEnd ?? current.length;
    const selected = current.slice(start, end) || placeholder;

    let prefixPad = "";
    if (lineStart && start > 0 && current[start - 1] !== "\n") {
      prefixPad = "\n\n";
    }

    const insertion = `${prefixPad}${before}${selected}${after}`;
    const nextValue =
      current.slice(0, start) + insertion + current.slice(end);
    setForm((prev) => ({ ...prev, guideContent: nextValue }));

    requestAnimationFrame(() => {
      ta.focus();
      const cursorPos = start + prefixPad.length + before.length;
      ta.setSelectionRange(cursorPos, cursorPos + selected.length);
    });
  }

  async function uploadAdminImage(file: File, folder: string): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);
    const res = await authFetch("/api/admin/upload", {
      method: "POST",
      body: fd,
    });
    const json = (await res.json()) as {
      ok?: boolean;
      url?: string;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.url) {
      throw new Error(json.error || "Image upload failed");
    }
    return json.url;
  }

  async function handleHeroUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !canWrite) return;
    setUploadingHero(true);
    setStatusMsg(null);
    try {
      const url = await uploadAdminImage(
        file,
        tab === "regions" ? "regions" : "trips"
      );
      setForm((prev) => ({ ...prev, heroImage: url }));
      setStatusMsg({
        type: "ok",
        text: "Banner image uploaded. Click Save to publish changes.",
      });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Unable to upload image.",
      });
    } finally {
      setUploadingHero(false);
    }
  }

  async function handleGuideImageUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !canWrite) return;
    setUploadingGuideImage(true);
    setStatusMsg(null);
    try {
      const url = await uploadAdminImage(file, "regions");
      const caption =
        file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .trim() || `${form.name || "Region"} trail view`;
      insertGuideMarkdown(`![${caption}](${url})\n\n`, "", "", true);
      setStatusMsg({
        type: "ok",
        text: "Image uploaded and inserted into the Regional Trail Guide.",
      });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Unable to upload guide image.",
      });
    } finally {
      setUploadingGuideImage(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite) return;
    setSaving(true);
    setStatusMsg(null);

    const isEdit = Boolean(form.id);
    const baseEndpoint =
      tab === "countries"
        ? "/api/admin/taxonomy/countries"
        : tab === "categories"
        ? "/api/admin/taxonomy/categories"
        : "/api/admin/taxonomy/regions";

    const url = isEdit ? `${baseEndpoint}/${form.id}` : baseEndpoint;
    const method = isEdit ? "PATCH" : "POST";

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      slug: form.slug.trim() || slugifyClient(form.name),
      blurb: form.blurb.trim(),
      heroImage: form.heroImage.trim() || "/images/trips/everest.jpg",
      sortOrder: Number.parseInt(form.sortOrder || "0", 10) || 0,
      isActive: form.isActive,
    };

    if (tab === "categories") {
      payload.groupByRegion = form.groupByRegion;
    } else if (tab === "regions") {
      payload.countryId = form.countryId;
      payload.guideTitle = form.guideTitle.trim();
      payload.guideContent = form.guideContent;
    }

    try {
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || "Unable to save entry.",
        });
        return;
      }

      await reloadTaxonomy();
      if (!(tab === "regions" && isEdit)) {
        resetForm();
      }
      setStatusMsg({
        type: "ok",
        text: isEdit
          ? "Updated cleanly and refreshed live site."
          : "Created and published to the live site.",
      });
    } catch {
      setStatusMsg({ type: "err", text: "Network error saving entry." });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(
    entity: TabKey,
    id: string,
    currentActive: boolean
  ) {
    if (!canWrite) return;
    setBusyId(id);
    setStatusMsg(null);
    const endpoint = `/api/admin/taxonomy/${entity}/${id}`;
    try {
      const res = await authFetch(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !currentActive }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || "Unable to update visibility.",
        });
        return;
      }
      await reloadTaxonomy();
    } catch {
      setStatusMsg({ type: "err", text: "Network error toggling status." });
    } finally {
      setBusyId(null);
    }
  }

  function openCountryDeleteModal(country: AdminCountryWithCounts) {
    if (!canWrite) return;
    setDeleteCountryTarget(country);
    setDeletePassword("");
    setShowDeletePassword(false);
    setDeleteError(null);
    setStatusMsg(null);
  }

  function closeCountryDeleteModal() {
    if (deletingCountry) return;
    setDeleteCountryTarget(null);
    setDeletePassword("");
    setShowDeletePassword(false);
    setDeleteError(null);
  }

  async function handleConfirmCountryDelete(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite || !deleteCountryTarget) return;
    if (!deletePassword) {
      setDeleteError("Please enter your admin password to confirm deletion.");
      return;
    }

    const target = deleteCountryTarget;
    setDeletingCountry(true);
    setDeleteError(null);

    try {
      const res = await authFetch(`/api/admin/taxonomy/countries/${target.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        deletedTrips?: number;
        deletedRegions?: number;
      };
      if (!res.ok || !json.ok) {
        setDeleteError(json.error || "Unable to verify password or delete country.");
        setDeletePassword("");
        return;
      }

      if (form.id === target.id) resetForm();
      setDeleteCountryTarget(null);
      setDeletePassword("");
      setDeleteError(null);
      await reloadTaxonomy();
      setStatusMsg({
        type: "ok",
        text: `Deleted "${target.name}" along with ${json.deletedTrips ?? 0} trip(s) and ${json.deletedRegions ?? 0} region(s).`,
      });
    } catch {
      setDeleteError("Network error verifying admin password.");
    } finally {
      setDeletingCountry(false);
    }
  }

  async function handleDelete(entity: TabKey, id: string, label: string) {
    if (!canWrite) return;
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    setBusyId(id);
    setStatusMsg(null);
    const endpoint = `/api/admin/taxonomy/${entity}/${id}`;
    try {
      const res = await authFetch(endpoint, { method: "DELETE" });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || "Unable to delete entry.",
        });
        return;
      }
      if (form.id === id) resetForm();
      await reloadTaxonomy();
      setStatusMsg({ type: "ok", text: `Removed "${label}".` });
    } catch {
      setStatusMsg({ type: "err", text: "Network error deleting entry." });
    } finally {
      setBusyId(null);
    }
  }

  const singularLabel =
    tab === "countries" ? "Country" : tab === "categories" ? "Category" : "Region";

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title={
        initialTab === "categories"
          ? "Trip Categories"
          : "Destinations & Taxonomy"
      }
      subtitle={
        initialTab === "categories"
          ? "Create and organize expedition categories (Trekking Routes, Tours, Peak Climbing, etc.) displayed in the live navbar mega-menu."
          : "Control the Countries → Categories → Regions hierarchy powering the live navbar mega-menu and catalog filters."
      }
      actions={
        <Link
          href="/destinations"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#104b87] hover:border-[#104b87] transition-colors"
        >
          <span>Preview Catalog</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      }
    >
      {/* 3-Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        <button
          type="button"
          onClick={() => switchTab("countries")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer transition-colors ${
            tab === "countries"
              ? "bg-[#104b87] text-white shadow-xs"
              : "border border-slate-200 bg-white text-[#57534d] hover:border-[#104b87] hover:text-[#104b87]"
          }`}
        >
          <Globe2 className="h-4 w-4" />
          <span>Countries</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
              tab === "countries"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {countries.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => switchTab("categories")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer transition-colors ${
            tab === "categories"
              ? "bg-[#104b87] text-white shadow-xs"
              : "border border-slate-200 bg-white text-[#57534d] hover:border-[#104b87] hover:text-[#104b87]"
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Categories</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
              tab === "categories"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {categories.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => switchTab("regions")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer transition-colors ${
            tab === "regions"
              ? "bg-[#104b87] text-white shadow-xs"
              : "border border-slate-200 bg-white text-[#57534d] hover:border-[#104b87] hover:text-[#104b87]"
          }`}
        >
          <MapPin className="h-4 w-4" />
          <span>Regions</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
              tab === "regions"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {regions.length}
          </span>
        </button>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            statusMsg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-slate-500 hover:text-slate-900 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[330px_minmax(0,1fr)]">
        {/* Add / Edit Form Panel */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 self-start">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-heading font-bold text-xl text-[#1c1917]">
              {form.id ? `Edit ${singularLabel}` : `Add ${singularLabel}`}
            </h2>
            {form.id && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-[#104b87] hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {!canWrite ? (
            <p className="text-sm text-[#57534d] leading-relaxed">
              Your role has read-only access to destinations taxonomy. Contact a Super Admin or Editor to add or modify entries.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === "regions" && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Parent Country
                  </label>
                  <select
                    required
                    value={form.countryId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, countryId: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1c1917] focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
                  >
                    {countries.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.slug})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    tab === "countries"
                      ? "e.g. India"
                      : tab === "categories"
                      ? "e.g. Cycling & MTB"
                      : "e.g. Ladakh Region"
                  }
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name,
                      slug: slugTouched ? prev.slug : slugifyClient(name),
                    }));
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  URL / Filter Slug
                </label>
                <input
                  type="text"
                  required
                  placeholder="auto-generated-slug"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((prev) => ({
                      ...prev,
                      slug: slugifyClient(e.target.value),
                    }));
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-[#104b87] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  Short Blurb
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief editorial line for menus and banners..."
                  value={form.blurb}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, blurb: e.target.value }))
                  }
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Banner Image Path / URL
                  </label>
                  <button
                    type="button"
                    disabled={uploadingHero}
                    onClick={() => heroUploadRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#104b87] cursor-pointer disabled:opacity-60"
                  >
                    {uploadingHero ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    <span>{uploadingHero ? "Uploading..." : "Upload Image"}</span>
                  </button>
                  <input
                    ref={heroUploadRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleHeroUpload}
                    className="hidden"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={form.heroImage}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, heroImage: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-[#1c1917] focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
                />
                <select
                  aria-label="Quick image preset"
                  value={
                    HERO_IMAGE_PRESETS.some((p) => p.url === form.heroImage)
                      ? form.heroImage
                      : ""
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      setForm((prev) => ({ ...prev, heroImage: e.target.value }));
                    }
                  }}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#1c1917] focus:border-[#104b87] focus:outline-none"
                >
                  <option value="">Choose local image preset...</option>
                  {HERO_IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label} ({preset.url})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sortOrder: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-[#1c1917] focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
                  />
                </div>

                <label className="flex items-center gap-2 pt-5 text-sm font-medium text-[#1c1917] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#104b87]"
                  />
                  <span>Active on site</span>
                </label>
              </div>

              {tab === "categories" && (
                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#f8fafc] p-3.5 text-sm text-[#1c1917] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.groupByRegion}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        groupByRegion: e.target.checked,
                      }))
                    }
                    className="mt-1 h-4 w-4 accent-[#104b87]"
                  />
                  <span>
                    <strong className="block text-sm font-semibold text-[#1c1917]">
                      Group Mega-Menu by Region
                    </strong>
                    <span className="text-xs text-[#57534d]">
                      Displays regional columns (e.g. Everest Region, Annapurna Region) instead of a flat list.
                    </span>
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer transition-colors shadow-xs"
              >
                {form.id ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>
                  {saving
                    ? "Saving..."
                    : form.id
                    ? `Save ${singularLabel}`
                    : `Create ${singularLabel}`}
                </span>
              </button>
            </form>
          )}
        </section>

        {/* Live Data Table */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-heading font-bold text-xl text-[#1c1917]">
              {tab === "countries"
                ? "Configured Countries"
                : tab === "categories"
                ? "Configured Categories"
                : "Configured Regions"}
            </h2>
            <span className="text-xs font-medium text-[#57534d]">
              Updates sync immediately to public navigation
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-3">{singularLabel}</th>
                  <th className="pb-3 pr-3">Slug</th>
                  {tab === "regions" && <th className="pb-3 pr-3">Country</th>}
                  {tab === "categories" && <th className="pb-3 pr-3">Layout</th>}
                  <th className="pb-3 pr-3">Order</th>
                  <th className="pb-3 pr-3">Usage</th>
                  <th className="pb-3 pr-3">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tab === "countries" &&
                  countries.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={c.heroImage}
                            alt={c.name}
                            className="h-10 w-14 rounded-[8px] object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-[#1c1917]">
                              {c.name}
                            </p>
                            {c.blurb && (
                              <p className="text-xs text-[#57534d] line-clamp-1 max-w-[200px]">
                                {c.blurb}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-xs text-[#104b87]">
                        {c.slug}
                      </td>
                      <td className="py-3.5 pr-3 font-medium text-[#57534d] tabular-nums">
                        {c.sortOrder}
                      </td>
                      <td className="py-3.5 pr-3 text-xs font-medium text-[#57534d] tabular-nums whitespace-nowrap">
                        {c.tripCount} trips · {c.regionCount} regions
                      </td>
                      <td className="py-3.5 pr-3">
                        <button
                          type="button"
                          disabled={!canWrite || busyId === c.id}
                          onClick={() =>
                            handleToggleActive("countries", c.id, c.isActive)
                          }
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                            c.isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-500"
                          }`}
                        >
                          {c.isActive ? "ACTIVE" : "HIDDEN"}
                        </button>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        {canWrite && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditCountry(c)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => openCountryDeleteModal(c)}
                              data-delete-country={c.slug}
                              aria-label={`Delete ${c.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}

                {tab === "categories" &&
                  categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={cat.heroImage}
                            alt={cat.name}
                            className="h-10 w-14 rounded-[8px] object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-[#1c1917]">
                              {cat.name}
                            </p>
                            {cat.blurb && (
                              <p className="text-xs text-[#57534d] line-clamp-1 max-w-[180px]">
                                {cat.blurb}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-xs text-[#104b87]">
                        {cat.slug}
                      </td>
                      <td className="py-3.5 pr-3 text-xs font-medium text-[#57534d]">
                        {cat.groupByRegion ? "By Region" : "Grid"}
                      </td>
                      <td className="py-3.5 pr-3 font-medium text-[#57534d] tabular-nums">
                        {cat.sortOrder}
                      </td>
                      <td className="py-3.5 pr-3 text-xs font-medium text-[#57534d] tabular-nums whitespace-nowrap">
                        {cat.tripCount} trips
                      </td>
                      <td className="py-3.5 pr-3">
                        <button
                          type="button"
                          disabled={!canWrite || busyId === cat.id}
                          onClick={() =>
                            handleToggleActive(
                              "categories",
                              cat.id,
                              cat.isActive
                            )
                          }
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                            cat.isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-500"
                          }`}
                        >
                          {cat.isActive ? "ACTIVE" : "HIDDEN"}
                        </button>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        {canWrite && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditCategory(cat)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === cat.id}
                              onClick={() =>
                                handleDelete("categories", cat.id, cat.name)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}

                {tab === "regions" &&
                  regions.map((reg) => {
                    const guideWords = countWords(reg.guideContent || "");
                    return (
                      <tr key={reg.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={reg.heroImage}
                              alt={reg.name}
                              className="h-10 w-14 rounded-[8px] object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <p className="font-semibold text-[#1c1917]">
                                {reg.name}
                              </p>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  guideWords > 0
                                    ? "text-[#104b87]"
                                    : "text-slate-400"
                                }`}
                              >
                                <BookOpen className="h-3 w-3" />
                                <span>
                                  {guideWords > 0
                                    ? `Trail Guide · ${guideWords.toLocaleString()} words`
                                    : "No trail guide yet"}
                                </span>
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-3 font-mono text-xs text-[#104b87]">
                          {reg.slug}
                        </td>
                        <td className="py-3.5 pr-3 text-sm text-[#57534d]">
                          {reg.countryName}
                        </td>
                        <td className="py-3.5 pr-3 font-medium text-[#57534d] tabular-nums">
                          {reg.sortOrder}
                        </td>
                        <td className="py-3.5 pr-3 text-xs font-medium text-[#57534d] tabular-nums whitespace-nowrap">
                          {reg.tripCount} trips
                        </td>
                        <td className="py-3.5 pr-3">
                          <button
                            type="button"
                            disabled={!canWrite || busyId === reg.id}
                            onClick={() =>
                              handleToggleActive("regions", reg.id, reg.isActive)
                            }
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                              reg.isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-200 bg-slate-100 text-slate-500"
                            }`}
                          >
                            {reg.isActive ? "ACTIVE" : "HIDDEN"}
                          </button>
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/destinations/region/${encodeURIComponent(
                                reg.slug
                              )}`}
                              target="_blank"
                              aria-label={`View ${reg.name} live page`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 hover:border-[#104b87] hover:text-[#104b87]"
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                            {canWrite && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditRegion(reg, true)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span>Edit &amp; Guide</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === reg.id}
                                  onClick={() =>
                                    handleDelete("regions", reg.id, reg.name)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Full-Width Blog-Style Regional Trail Guide Editor (Regions Tab) */}
      {tab === "regions" && canWrite && (
        <section
          ref={guideEditorSectionRef}
          data-region-guide-editor="true"
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#104b87]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Regional Trail Guide</span>
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {form.id
                    ? `Editing: ${form.name || "Selected Region"}`
                    : form.name
                    ? `New Region Draft: ${form.name}`
                    : "Select a region above (Edit & Guide) or create a new region"}
                </span>
              </div>
              <h2 className="font-heading font-bold text-xl text-[#1c1917]">
                Blog-Style Region Page Article &amp; Images
              </h2>
              <p className="text-xs text-[#57534d]">
                Displays directly below the trip cards and above the footer on the region page. Supports headings, bullet lists, FAQs, links, and uploaded images.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {form.slug && form.id && (
                <Link
                  href={`/destinations/region/${encodeURIComponent(form.slug)}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#104b87] hover:text-[#104b87]"
                >
                  <span>View Live Page</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}

              {/* Write / Split / Preview Switcher */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
                {(
                  [
                    { key: "write", label: "Write", Icon: PenLine },
                    { key: "split", label: "Split", Icon: Columns2 },
                    { key: "preview", label: "Preview", Icon: Eye },
                  ] as const
                ).map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setGuideComposerMode(key)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition-colors cursor-pointer ${
                      guideComposerMode === key
                        ? "bg-white text-[#104b87] shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={saving || !form.name.trim()}
                onClick={(e) => {
                  void handleSubmit(e as unknown as React.FormEvent);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer shadow-xs transition-colors"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "Saving..." : "Save Region & Guide"}</span>
              </button>
            </div>
          </div>

          {/* Guide Section Title */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-8">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Guide Card Heading (Optional)
              </label>
              <input
                type="text"
                placeholder={
                  form.name
                    ? `Complete ${form.name} Overview`
                    : "e.g. Complete Everest Region Overview"
                }
                value={form.guideTitle}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, guideTitle: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
              />
            </div>

            <div className="md:col-span-4 flex items-center justify-between md:justify-end gap-2">
              {!form.guideContent.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      guideTitle:
                        prev.guideTitle ||
                        `Complete ${prev.name || "Region"} Overview`,
                      guideContent: buildRegionGuideTemplate(prev.name),
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#104b87] hover:bg-blue-100 cursor-pointer transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Insert Starter Guide</span>
                </button>
              )}
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {countWords(form.guideContent).toLocaleString()} words ·{" "}
                {estimateReadingTimeMin(form.guideContent)} min read
              </span>
            </div>
          </div>

          {/* Blog-Style Formatting & Image Upload Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-[#f8fafc] p-2">
            <button
              type="button"
              title="Section Heading (H2)"
              onClick={() =>
                insertGuideMarkdown("## ", "", "Section Heading", true)
              }
              className="inline-flex items-center gap-1 rounded-lg border border-transparent hover:border-slate-200 hover:bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Heading2 className="h-3.5 w-3.5" />
              <span>H2</span>
            </button>
            <button
              type="button"
              title="Subheading / FAQ Question (H3)"
              onClick={() =>
                insertGuideMarkdown("### ", "", "Subheading or Question", true)
              }
              className="inline-flex items-center gap-1 rounded-lg border border-transparent hover:border-slate-200 hover:bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Heading3 className="h-3.5 w-3.5" />
              <span>H3</span>
            </button>
            <button
              type="button"
              title="Bold"
              onClick={() => insertGuideMarkdown("**", "**", "bold text")}
              className="rounded-lg border border-transparent hover:border-slate-200 hover:bg-white p-1.5 text-slate-700 cursor-pointer"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Italic"
              onClick={() => insertGuideMarkdown("*", "*", "italic text")}
              className="rounded-lg border border-transparent hover:border-slate-200 hover:bg-white p-1.5 text-slate-700 cursor-pointer"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Bulleted List"
              onClick={() => insertGuideMarkdown("- ", "", "List item", true)}
              className="rounded-lg border border-transparent hover:border-slate-200 hover:bg-white p-1.5 text-slate-700 cursor-pointer"
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Numbered List"
              onClick={() => insertGuideMarkdown("1. ", "", "First item", true)}
              className="rounded-lg border border-transparent hover:border-slate-200 hover:bg-white p-1.5 text-slate-700 cursor-pointer"
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Blockquote"
              onClick={() =>
                insertGuideMarkdown("> ", "", "Highlighted trail note", true)
              }
              className="rounded-lg border border-transparent hover:border-slate-200 hover:bg-white p-1.5 text-slate-700 cursor-pointer"
            >
              <Quote className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Insert Link"
              onClick={() =>
                insertGuideMarkdown("[", "](/destinations)", "link label")
              }
              className="rounded-lg border border-transparent hover:border-slate-200 hover:bg-white p-1.5 text-slate-700 cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Horizontal Divider"
              onClick={() => insertGuideMarkdown("---\n\n", "", "", true)}
              className="rounded-lg border border-transparent hover:border-slate-200 hover:bg-white p-1.5 text-slate-700 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-slate-300" />

            <button
              type="button"
              disabled={uploadingGuideImage}
              onClick={() => guideImageUploadRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 text-xs font-semibold text-[#104b87] cursor-pointer disabled:opacity-60 transition-colors"
            >
              {uploadingGuideImage ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              <span>
                {uploadingGuideImage
                  ? "Uploading Image..."
                  : "Upload & Insert Image"}
              </span>
            </button>
            <input
              ref={guideImageUploadRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleGuideImageUpload}
              className="hidden"
            />
          </div>

          {/* Composer & Live Preview Panes */}
          <div
            className={
              guideComposerMode === "split"
                ? "grid grid-cols-1 lg:grid-cols-2 gap-5"
                : "block"
            }
          >
            {(guideComposerMode === "write" ||
              guideComposerMode === "split") && (
              <div>
                <textarea
                  ref={guideTextareaRef}
                  rows={18}
                  placeholder={`Write the full regional travel & trekking guide here...\n\nUse ## for numbered section headings, ### for subheadings & FAQ questions, - for bullet lists, and click "Upload & Insert Image" to embed photos directly in the article.`}
                  value={form.guideContent}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      guideContent: e.target.value,
                    }))
                  }
                  className="w-full min-h-[380px] rounded-xl border border-slate-300 bg-white p-4 font-mono text-[13px] leading-relaxed text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
                />
              </div>
            )}

            {(guideComposerMode === "preview" ||
              guideComposerMode === "split") && (
              <div className="min-h-[380px] max-h-[540px] overflow-y-auto rounded-xl border border-slate-200 bg-[#f8fafc] p-5 sm:p-6">
                {form.guideContent.trim() ? (
                  <div className="rounded-xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-2xs">
                    <div className="mb-4 pb-3 border-b border-stone-200/80">
                      <p className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#104b87]">
                        <BookOpen className="h-3 w-3" />
                        <span>Regional Trail Guide</span>
                      </p>
                      <h3 className="font-heading font-bold text-xl text-slate-900 mt-1">
                        {form.guideTitle.trim() ||
                          `Complete ${form.name || "Region"} Overview`}
                      </h3>
                    </div>
                    <div className="region-guide-prose space-y-3.5">
                      {renderBlogMarkdown(form.guideContent)}
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-slate-400 space-y-2">
                    <BookOpen className="h-8 w-8 opacity-50" />
                    <p className="text-sm font-medium text-slate-500">
                      Live Regional Trail Guide Preview
                    </p>
                    <p className="text-xs max-w-xs">
                      Start writing on the left or click &ldquo;Insert Starter Guide&rdquo; to preview headings, bullet lists, and uploaded images.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Password-Protected Country Cascade Delete Modal */}
      {deleteCountryTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="country-delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-rose-100 bg-rose-50/70 px-5 py-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h3
                    id="country-delete-modal-title"
                    className="font-heading text-base font-bold text-slate-900"
                  >
                    Delete &ldquo;{deleteCountryTarget.name}&rdquo;?
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Slug: <span className="font-mono">{deleteCountryTarget.slug}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCountryDeleteModal}
                disabled={deletingCountry}
                aria-label="Close delete dialog"
                className="text-slate-400 hover:text-slate-700 cursor-pointer disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCountryDelete} className="p-5 space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 space-y-1.5 leading-relaxed">
                <p className="font-semibold">
                  Permanent cascade deletion warning:
                </p>
                <p>
                  Deleting <strong>{deleteCountryTarget.name}</strong> will also
                  permanently delete{" "}
                  <strong>{deleteCountryTarget.tripCount} trip(s)</strong>{" "}
                  (including their itineraries, departures, bookings, and FAQs) and{" "}
                  <strong>{deleteCountryTarget.regionCount} region(s)</strong>{" "}
                  assigned to this country. This action cannot be undone.
                </p>
              </div>

              {deleteError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                >
                  {deleteError}
                </div>
              )}

              <div>
                <label
                  htmlFor="confirm-country-delete-password"
                  className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  <Lock className="h-3.5 w-3.5 text-[#104b87]" />
                  <span>Enter Admin Password to Confirm *</span>
                </label>
                <div className="relative">
                  <input
                    id="confirm-country-delete-password"
                    type={showDeletePassword ? "text" : "password"}
                    value={deletePassword}
                    onChange={(e) => {
                      setDeletePassword(e.target.value);
                      if (deleteError) setDeleteError(null);
                    }}
                    autoComplete="current-password"
                    autoFocus
                    placeholder="Enter your admin password"
                    disabled={deletingCountry}
                    className="w-full rounded-xl border border-slate-300 bg-white pl-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeletePassword((v) => !v)}
                    aria-label={
                      showDeletePassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showDeletePassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closeCountryDeleteModal}
                  disabled={deletingCountry}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deletingCountry || !deletePassword}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-semibold text-white shadow-xs disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {deletingCountry ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Verifying &amp; Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Verify &amp; Delete Country</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
