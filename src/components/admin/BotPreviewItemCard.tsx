"use client";

import { useState } from "react";
import {
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  Globe2,
  HelpCircle,
  Image as ImageIcon,
  Loader2,
  Mountain,
  Pencil,
  RefreshCw,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import type {
  BotExtractedItem,
  BotImportJobDTO,
  BotTargetType,
} from "@/lib/trip-import/botTypes";

export function readinessBadgeClass(score: number): string {
  if (score >= 85) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (score >= 60) return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-rose-200 bg-rose-50 text-rose-700";
}

export function targetMeta(type: BotTargetType): {
  label: string;
  badgeClass: string;
  icon: typeof Mountain;
} {
  switch (type) {
    case "trip":
      return {
        label: "Trip Package",
        badgeClass: "border-blue-200 bg-blue-50 text-blue-800",
        icon: Mountain,
      };
    case "region_guide":
      return {
        label: "Region Guide",
        badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-800",
        icon: Globe2,
      };
    case "travel_info":
      return {
        label: "Travel Info",
        badgeClass: "border-teal-200 bg-teal-50 text-teal-800",
        icon: Compass,
      };
    case "company_page":
      return {
        label: "Company Page",
        badgeClass: "border-purple-200 bg-purple-50 text-purple-800",
        icon: Award,
      };
    case "site_faq":
      return {
        label: "Site FAQs",
        badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
        icon: HelpCircle,
      };
    case "blog":
      return {
        label: "Blog Post",
        badgeClass: "border-orange-200 bg-orange-50 text-orange-800",
        icon: FileText,
      };
  }
}

function getItemImages(item: BotExtractedItem): { hero: string; gallery: string[] } {
  if (item.payload.kind === "trip") {
    return {
      hero: item.payload.data.heroImage || "",
      gallery: item.payload.data.gallery ?? [],
    };
  }
  if (item.payload.kind === "travel_info") {
    return { hero: item.payload.data.heroImage || "", gallery: [] };
  }
  if (item.payload.kind === "company_page") {
    return { hero: item.payload.data.heroImage || "", gallery: [] };
  }
  if (item.payload.kind === "blog") {
    return { hero: item.payload.data.image || "", gallery: [] };
  }
  return { hero: "", gallery: [] };
}

export default function BotPreviewItemCard({
  jobId,
  item,
  checked,
  onToggleSelect,
  onJobUpdated,
}: {
  jobId: string;
  item: BotExtractedItem;
  checked: boolean;
  onToggleSelect: () => void;
  onJobUpdated: (updatedJob: BotImportJobDTO) => void;
}) {
  const meta = targetMeta(item.targetType);
  const Icon = meta.icon;
  const { hero, gallery } = getItemImages(item);
  const supportsMedia =
    item.targetType === "trip" ||
    item.targetType === "travel_info" ||
    item.targetType === "company_page" ||
    item.targetType === "blog";

  const [showInspect, setShowInspect] = useState(false);
  const [showQuickEdit, setShowQuickEdit] = useState(false);
  const [showPhotoSearch, setShowPhotoSearch] = useState(false);

  // Quick-Edit form fields
  const [editTitle, setEditTitle] = useState(item.title);
  const [editSlug, setEditSlug] = useState(item.slug);
  const [editTargetType, setEditTargetType] = useState<BotTargetType>(item.targetType);
  const [editSummary, setEditSummary] = useState(item.summary);
  const [editRegion, setEditRegion] = useState(item.stats.regionName || "");
  const [editDays, setEditDays] = useState(item.stats.days ? String(item.stats.days) : "");
  const [editAlt, setEditAlt] = useState(
    item.stats.maxAltitude ? String(item.stats.maxAltitude) : ""
  );
  const [editEur, setEditEur] = useState(
    item.stats.priceEur ? String(item.stats.priceEur) : ""
  );
  const [editUsd, setEditUsd] = useState(
    item.stats.priceUsd ? String(item.stats.priceUsd) : ""
  );
  const [editNpr, setEditNpr] = useState(
    item.stats.priceNpr ? String(item.stats.priceNpr) : ""
  );
  const [editCurrencyDisplay, setEditCurrencyDisplay] = useState<
    "NPR" | "USD" | "EUR" | "ALL"
  >(
    (item.stats.currencyDisplay as "NPR" | "USD" | "EUR" | "ALL") || "NPR"
  );

  // Photo search + action states
  const [photoQuery, setPhotoQuery] = useState(item.title);
  const [savingEdit, setSavingEdit] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [fetchingPhotos, setFetchingPhotos] = useState(false);
  const [itemNotice, setItemNotice] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  async function patchItem(payload: Record<string, unknown>, successMsg: string) {
    setSavingEdit(true);
    setItemNotice(null);
    try {
      const res = await authFetch(
        `/api/admin/bot/jobs/${jobId}/items/${encodeURIComponent(item.itemId)}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        job?: BotImportJobDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.job) {
        setItemNotice({ ok: false, text: data.error || "Could not save edits." });
      } else {
        onJobUpdated(data.job);
        setItemNotice({ ok: true, text: successMsg });
      }
    } catch {
      setItemNotice({ ok: false, text: "Network error saving changes." });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleSaveQuickEdit() {
    await patchItem(
      {
        title: editTitle,
        slug: editSlug,
        targetType: editTargetType,
        summary: editSummary,
        ...(editTargetType === "trip" || editTargetType === "region_guide"
          ? { regionName: editRegion }
          : {}),
        ...(editTargetType === "trip"
          ? {
              days: editDays,
              maxAltitude: editAlt,
              priceEur: editEur,
              priceUsd: editUsd,
              price: editNpr,
              priceCurrencyDisplay: editCurrencyDisplay,
            }
          : {}),
      },
      "Saved inline edits."
    );
    setShowQuickEdit(false);
  }

  async function handleSetHero(url: string) {
    const allPhotos = Array.from(new Set([hero, ...gallery].filter(Boolean)));
    const nextGallery = allPhotos.filter((u) => u !== url);
    await patchItem(
      { heroImage: url, gallery: nextGallery },
      "Updated hero photo."
    );
  }

  async function handleRemovePhoto(url: string) {
    const remaining = [hero, ...gallery].filter((u) => u && u !== url);
    await patchItem(
      {
        heroImage: remaining[0] || "",
        gallery: remaining.slice(1),
      },
      "Removed photo."
    );
  }

  async function handleFetchPhotos() {
    if (!photoQuery.trim()) return;
    setFetchingPhotos(true);
    setItemNotice(null);
    try {
      const res = await authFetch(
        `/api/admin/bot/jobs/${jobId}/items/${encodeURIComponent(item.itemId)}/media`,
        {
          method: "POST",
          body: JSON.stringify({ query: photoQuery.trim() }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        addedUrls?: string[];
        job?: BotImportJobDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.job) {
        setItemNotice({
          ok: false,
          text: data.error || "No matching photos found.",
        });
      } else {
        onJobUpdated(data.job);
        setItemNotice({
          ok: true,
          text: `Added ${data.addedUrls?.length ?? 0} fresh WebP photo(s).`,
        });
        setShowPhotoSearch(false);
      }
    } catch {
      setItemNotice({ ok: false, text: "Network error fetching photos." });
    } finally {
      setFetchingPhotos(false);
    }
  }

  async function handleAiPolish() {
    setPolishing(true);
    setItemNotice(null);
    try {
      const res = await authFetch(
        `/api/admin/bot/jobs/${jobId}/items/${encodeURIComponent(item.itemId)}/polish`,
        { method: "POST" }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        filledFields?: string[];
        job?: BotImportJobDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.job) {
        setItemNotice({
          ok: false,
          text: data.error || "Could not AI-fill missing fields.",
        });
      } else {
        onJobUpdated(data.job);
        setItemNotice({
          ok: true,
          text:
            data.filledFields && data.filledFields.length > 0
              ? `AI filled: ${data.filledFields.join(", ")}.`
              : "All publish-readiness fields are already complete!",
        });
      }
    } catch {
      setItemNotice({ ok: false, text: "Network error during AI polish." });
    } finally {
      setPolishing(false);
    }
  }

  const allThumbs = Array.from(new Set([hero, ...gallery].filter(Boolean)));

  return (
    <div className="p-4 space-y-3">
      {/* Main Row */}
      <div className="flex flex-wrap items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggleSelect}
          className="mt-1 h-4 w-4 accent-[#f05e25] cursor-pointer shrink-0"
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${meta.badgeClass}`}
            >
              <Icon className="h-3 w-3" />
              <span>{meta.label}</span>
            </span>
            <span className="font-semibold text-sm text-slate-900">
              {item.title}
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums ${readinessBadgeClass(
                item.readinessScore
              )}`}
            >
              {item.readinessScore}% Ready
            </span>
          </div>

          {item.summary && (
            <p className="text-xs text-slate-600 line-clamp-2">{item.summary}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
            <span className="font-mono text-[10.5px] text-slate-400">/{item.slug}</span>
            {item.stats.regionName && <span>· {item.stats.regionName}</span>}
            {item.stats.days ? <span>· {item.stats.days} days</span> : null}
            {item.stats.maxAltitude ? (
              <span>· {item.stats.maxAltitude.toLocaleString()}m</span>
            ) : null}
            {item.stats.priceEur ? (
              <span className="font-semibold text-slate-800">
                · €{item.stats.priceEur.toLocaleString()}
              </span>
            ) : null}
            {item.stats.priceUsd ? (
              <span className="font-semibold text-slate-800">
                · ${item.stats.priceUsd.toLocaleString()}
              </span>
            ) : null}
            {item.stats.priceNpr ? (
              <span>· Rs. {item.stats.priceNpr.toLocaleString()}</span>
            ) : null}
            {item.stats.itineraryCount ? (
              <span>· {item.stats.itineraryCount} stages</span>
            ) : null}
            {item.stats.faqCount ? <span>· {item.stats.faqCount} FAQs</span> : null}
            {item.stats.reviewCount ? (
              <span>· {item.stats.reviewCount} reviews</span>
            ) : null}
            {item.stats.wordCount ? <span>· {item.stats.wordCount} words</span> : null}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {item.targetType !== "site_faq" && (
            <button
              type="button"
              disabled={polishing || savingEdit}
              onClick={() => void handleAiPolish()}
              className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-[#d94e18] hover:bg-orange-100 disabled:opacity-50 cursor-pointer"
              title="Fill missing FAQs, Packing List & SEO metadata without inventing prices"
            >
              {polishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{polishing ? "Filling…" : "AI Fill Missing"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowQuickEdit((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              showQuickEdit
                ? "border-[#104b87] bg-blue-50 text-[#104b87]"
                : "border-slate-200 bg-white text-slate-700 hover:border-[#104b87]"
            }`}
          >
            <Pencil className="h-3 w-3" />
            <span>Quick Edit</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInspect((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            {showInspect ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <span>Checklist</span>
          </button>
        </div>
      </div>

      {/* Inline Feedback Notice */}
      {itemNotice && (
        <div
          className={`ml-7 flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium ${
            itemNotice.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{itemNotice.text}</span>
          <button
            type="button"
            onClick={() => setItemNotice(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Visual Photo Thumbnails Strip + Custom Photo Re-Fetcher */}
      {supportsMedia && (
        <div className="ml-7 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {allThumbs.map((url) => {
              const isHero = url === hero;
              return (
                <div
                  key={url}
                  className={`group relative h-16 w-24 overflow-hidden rounded-lg border ${
                    isHero
                      ? "border-[#f05e25] ring-2 ring-[#f05e25]/30"
                      : "border-slate-200"
                  } bg-slate-100`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                  {isHero ? (
                    <span className="absolute left-1 top-1 rounded bg-[#f05e25] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white shadow-xs">
                      Hero
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => void handleSetHero(url)}
                      className="absolute inset-x-1 bottom-1 hidden group-hover:flex items-center justify-center gap-0.5 rounded bg-slate-900/85 px-1 py-0.5 text-[9px] font-semibold text-white cursor-pointer"
                    >
                      <Star className="h-2.5 w-2.5 text-amber-400" />
                      <span>Set Hero</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => void handleRemovePhoto(url)}
                    title="Remove photo"
                    className="absolute right-1 top-1 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-white cursor-pointer"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setShowPhotoSearch((v) => !v)}
              className="inline-flex h-16 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 text-[11px] font-semibold text-slate-600 hover:border-[#104b87] hover:text-[#104b87] cursor-pointer"
            >
              <ImageIcon className="h-4 w-4" />
              <span>Fetch Better Photos</span>
            </button>
          </div>

          {showPhotoSearch && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <input
                type="text"
                value={photoQuery}
                onChange={(e) => setPhotoQuery(e.target.value)}
                placeholder="Search landmark e.g. Namche Bazaar Everest, Annapurna Base Camp"
                className="flex-1 min-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
              />
              <button
                type="button"
                disabled={fetchingPhotos || !photoQuery.trim()}
                onClick={() => void handleFetchPhotos()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#104b87] hover:bg-[#071526] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {fetchingPhotos ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>{fetchingPhotos ? "Fetching…" : "Fetch WebP Photos"}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Inline Quick-Edit & Re-Route Drawer */}
      {showQuickEdit && (
        <div className="ml-7 rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Title
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Route To Website Section
              </label>
              <select
                value={editTargetType}
                onChange={(e) =>
                  setEditTargetType(e.target.value as BotTargetType)
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-[#104b87]"
              >
                <option value="trip">Trip Package</option>
                <option value="region_guide">Region Trail Guide</option>
                <option value="travel_info">Travel Info Page</option>
                <option value="company_page">Company Page</option>
                <option value="blog">Blog / Journal Post</option>
                {item.targetType === "site_faq" && (
                  <option value="site_faq">Site FAQs</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                URL Slug
              </label>
              <input
                type="text"
                value={editSlug}
                onChange={(e) => setEditSlug(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 outline-none focus:border-[#104b87]"
              />
            </div>

            {(editTargetType === "trip" || editTargetType === "region_guide") && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Region
                </label>
                <input
                  type="text"
                  value={editRegion}
                  onChange={(e) => setEditRegion(e.target.value)}
                  placeholder="Everest, Annapurna, Langtang..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                />
              </div>
            )}

            {editTargetType === "trip" && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Days
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editDays}
                      onChange={(e) => setEditDays(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Max Alt (m)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editAlt}
                      onChange={(e) => setEditAlt(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Price EUR (€)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editEur}
                    onChange={(e) => setEditEur(e.target.value)}
                    placeholder="e.g. 1350"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Price USD ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editUsd}
                    onChange={(e) => setEditUsd(e.target.value)}
                    placeholder="e.g. 1450"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Price NPR
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editNpr}
                      onChange={(e) => setEditNpr(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Show Currency
                    </label>
                    <select
                      value={editCurrencyDisplay}
                      onChange={(e) =>
                        setEditCurrencyDisplay(
                          e.target.value as "NPR" | "USD" | "EUR" | "ALL"
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                    >
                      <option value="EUR">EUR (€)</option>
                      <option value="USD">USD ($)</option>
                      <option value="NPR">NPR (Rs.)</option>
                      <option value="ALL">ALL (3)</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Tagline / Summary
              </label>
              <input
                type="text"
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowQuickEdit(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => void handleSaveQuickEdit()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#104b87] hover:bg-[#071526] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {savingEdit ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      )}

      {/* Readiness Checklist & Fact-Check Flags */}
      {showInspect && (
        <div className="ml-7 rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {item.readinessChecks.map((chk) => (
              <span
                key={chk.label}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  chk.passed
                    ? "border-emerald-200 bg-white text-emerald-700"
                    : "border-rose-200 bg-white text-rose-700"
                }`}
              >
                <span>{chk.passed ? "✓" : "✕"}</span>
                <span>{chk.label}</span>
              </span>
            ))}
          </div>
          {item.missingRequired.length > 0 && (
            <p className="text-[11px] font-medium text-amber-800">
              Missing: {item.missingRequired.join(", ")}
            </p>
          )}
          {item.reviewFlags.length > 0 && (
            <ul className="list-disc pl-5 space-y-0.5 text-slate-600">
              {item.reviewFlags.map((flag, fIdx) => (
                <li key={fIdx}>{flag}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
