"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Globe2,
  Layers,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import { resolveDisplayPrices } from "@/lib/booking";
import type {
  TripCurrencyDisplayMode,
  TripPriceDisplayMode,
} from "@/lib/types";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";
import ExpertAvatarField from "./ExpertAvatarField";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";

export interface AdminTripRowDTO {
  id: string;
  slug: string;
  name: string;
  country: string;
  categories: string[];
  region: string | null;
  area: string;
  image: string;
  days: number;
  maxAltitude: number;
  difficulty: string;
  price: number;
  priceUsd?: number | null;
  priceEur?: number | null;
  priceDisplayMode: TripPriceDisplayMode | string;
  priceCurrencyDisplay?: TripCurrencyDisplayMode | string;
  groupMax: number;
  isPublished: boolean;
  isFeatured: boolean;
  featuredOrder: number;
  updatedAt: string;
  _count: {
    itinerary: number;
    departures: number;
    bookings: number;
    faqs?: number;
    reviews?: number;
  };
}

interface CountryOption {
  id: string;
  slug: string;
  name: string;
  isActive: boolean;
}

interface CategoryOption {
  id: string;
  slug: string;
  name: string;
  groupByRegion: boolean;
  isActive: boolean;
}

interface RegionOption {
  id: string;
  slug: string;
  name: string;
  countrySlug: string;
  isActive: boolean;
}

function TripPackageRow({
  t,
  countryLabel,
  regionOrAreaLabel,
  categoryNameMap,
  canWrite,
  isBusy,
  onQuickPatch,
  onDuplicate,
  onDelete,
}: {
  t: AdminTripRowDTO;
  countryLabel: string;
  regionOrAreaLabel: string;
  categoryNameMap: Map<string, string>;
  canWrite: boolean;
  isBusy: boolean;
  onQuickPatch: (
    id: string,
    patch: { isPublished?: boolean; isFeatured?: boolean }
  ) => void;
  onDuplicate: (id: string, name: string) => void;
  onDelete: (id: string, name: string) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [maxScroll, setMaxScroll] = useState(0);

  const measureScrollBounds = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const nextMax = Math.max(0, Math.round(el.scrollWidth - el.clientWidth));
    setMaxScroll(nextMax);
    setScrollLeft(Math.min(Math.round(el.scrollLeft), nextMax));
  }, []);

  useEffect(() => {
    measureScrollBounds();
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measureScrollBounds);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measureScrollBounds]);

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    setScrollLeft(Math.round(el.scrollLeft));
  };

  const slideBy = (delta: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  const handleRangeChange = (nextVal: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollLeft = nextVal;
    setScrollLeft(nextVal);
  };

  return (
    <div
      data-trip-package-row={t.slug}
      className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden hover:border-slate-300 transition-colors"
    >
      <div
        ref={trackRef}
        onScroll={handleTrackScroll}
        data-trip-row-track={t.slug}
        className="w-full overflow-x-auto no-scrollbar"
      >
        <div className="min-w-[1160px] grid grid-cols-[260px_125px_165px_145px_115px_100px_110px_140px] items-center gap-3 px-4 py-3.5 text-sm">
          {/* Trip */}
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={t.image}
              alt={t.name}
              className="h-11 w-16 rounded-[8px] object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <Link
                href={`/admin/trips/${t.id}`}
                className="font-semibold text-[#1c1917] hover:text-[#104b87] truncate block"
              >
                {t.name}
              </Link>
              <Link
                href={`/destinations/${t.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 font-mono text-xs text-[#104b87] hover:underline max-w-full"
              >
                <span className="truncate">/{t.slug}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0" />
              </Link>
            </div>
          </div>

          {/* Country / Region */}
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Location
            </p>
            <p className="text-[#1c1917] font-medium truncate">{countryLabel}</p>
            <p className="text-xs text-[#57534d] truncate">
              {regionOrAreaLabel}
            </p>
          </div>

          {/* Categories */}
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Categories
            </p>
            <div className="flex flex-wrap gap-1">
              {t.categories.length > 0 ? (
                t.categories.map((catSlug) => (
                  <span
                    key={catSlug}
                    className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-[#104b87] whitespace-nowrap"
                  >
                    {categoryNameMap.get(catSlug) ?? catSlug}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400 italic">None</span>
              )}
            </div>
          </div>

          {/* Specs & Content */}
          <div className="text-xs text-[#1c1917] tabular-nums whitespace-nowrap">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
              Specs
            </p>
            <span className="font-semibold">
              {t.days}d · {t.maxAltitude.toLocaleString("en-US")}m
            </span>
            <span className="block text-[11px] text-[#57534d] mt-0.5">
              {t._count.itinerary} days · {t._count.faqs ?? 0} FAQs ·{" "}
              {t._count.reviews ?? 0} reviews
            </span>
          </div>

          {/* Tariff */}
          <div className="whitespace-nowrap">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
              Tariff
            </p>
            {t.priceDisplayMode === "HIDDEN" ? (
              <div>
                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  Price Hidden
                </span>
                <span className="block text-[10px] text-slate-400 tabular-nums mt-0.5">
                  Ref: Rs. {t.price.toLocaleString("en-IN")}
                </span>
              </div>
            ) : (
              (() => {
                const items = resolveDisplayPrices({
                  priceNpr: t.price,
                  priceUsd: t.priceUsd,
                  priceEur: t.priceEur,
                  mode: t.priceCurrencyDisplay ?? "NPR",
                });
                const modeLabel = t.priceCurrencyDisplay ?? "NPR";
                return (
                  <div>
                    {t.priceDisplayMode === "STARTING_FROM" && (
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#f05e25]">
                        Starting from
                      </span>
                    )}
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#104b87] tabular-nums">
                        {items[0].formatted}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                        {modeLabel}
                      </span>
                    </div>
                    {items.length > 1 && (
                      <span className="block text-[10px] text-slate-500 tabular-nums mt-0.5">
                        {items
                          .slice(1)
                          .map((i) => i.formatted)
                          .join(" · ")}
                      </span>
                    )}
                  </div>
                );
              })()
            )}
          </div>

          {/* Visibility */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Status
            </p>
            <button
              type="button"
              disabled={!canWrite || isBusy}
              onClick={() =>
                onQuickPatch(t.id, { isPublished: !t.isPublished })
              }
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer disabled:opacity-60 ${
                t.isPublished
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-100 text-slate-600"
              }`}
            >
              {t.isPublished ? "PUBLISHED" : "DRAFT"}
            </button>
          </div>

          {/* Featured */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Featured
            </p>
            <button
              type="button"
              disabled={!canWrite || isBusy}
              onClick={() => onQuickPatch(t.id, { isFeatured: !t.isFeatured })}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer disabled:opacity-60 ${
                t.isFeatured
                  ? "border-orange-200 bg-orange-50 text-[#d94e18]"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              <Star className="h-3 w-3" />
              <span>{t.isFeatured ? "FEATURED" : "Standard"}</span>
            </button>
          </div>

          {/* Actions */}
          <div className="text-right whitespace-nowrap">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Actions
            </p>
            <div className="inline-flex items-center gap-1.5">
              <Link
                href={`/admin/trips/${t.id}`}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{canWrite ? "Edit" : "View"}</span>
              </Link>
              {canWrite && (
                <>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDuplicate(t.id, t.name)}
                    title="Duplicate trip as draft"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-[#104b87] hover:border-[#104b87] cursor-pointer disabled:opacity-50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDelete(t.id, t.name)}
                    title="Delete trip"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Per-Package Horizontal Slider Control */}
      {maxScroll > 2 && (
        <div
          data-trip-row-slider={t.slug}
          className="border-t border-slate-100 bg-slate-50/90 px-3 py-1.5 flex items-center gap-2"
        >
          <button
            type="button"
            disabled={scrollLeft <= 1}
            onClick={() => slideBy(-280)}
            aria-label={`Slide ${t.name} left`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:border-[#104b87] hover:text-[#104b87] disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            min={0}
            max={maxScroll}
            value={Math.min(scrollLeft, maxScroll)}
            onChange={(e) => handleRangeChange(Number(e.target.value))}
            aria-label={`Slide ${t.name} columns left or right`}
            className="flex-1 h-1.5 accent-[#104b87] cursor-pointer"
          />

          <button
            type="button"
            disabled={scrollLeft >= maxScroll - 1}
            onClick={() => slideBy(280)}
            aria-label={`Slide ${t.name} right`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:border-[#104b87] hover:text-[#104b87] disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminTripsClient({
  admin,
  permissions,
  canWrite,
  initialTrips,
  countries,
  categories,
  regions,
  initialBookingWhatsapp = "",
  initialExpertAdviceAvatar = "",
  fallbackWhatsapp = "+9779800000000",
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialTrips: AdminTripRowDTO[];
  countries: CountryOption[];
  categories: CategoryOption[];
  regions: RegionOption[];
  initialBookingWhatsapp?: string;
  initialExpertAdviceAvatar?: string;
  fallbackWhatsapp?: string;
}) {
  const router = useRouter();
  const [trips, setTrips] = useState(initialTrips);
  const [q, setQ] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">(
    "all"
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bookingWhatsappInput, setBookingWhatsappInput] = useState(
    initialBookingWhatsapp || fallbackWhatsapp
  );
  const [expertAvatarInput, setExpertAvatarInput] = useState(
    initialExpertAdviceAvatar
  );
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [whatsappFeedback, setWhatsappFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
    editId?: string;
  } | null>(null);

  async function persistExpertSettings(
    nextWhatsapp: string,
    nextAvatar: string,
    successText?: string
  ) {
    if (!canWrite) return;
    setSavingWhatsapp(true);
    setWhatsappFeedback(null);
    try {
      const res = await authFetch("/api/admin/settings/booking-whatsapp", {
        method: "PATCH",
        body: JSON.stringify({
          bookingWhatsappNumber: nextWhatsapp.trim() || null,
          expertAdviceAvatarUrl: nextAvatar.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        bookingWhatsappNumber?: string | null;
        effectiveWhatsappNumber?: string;
        expertAdviceAvatarUrl?: string | null;
      };
      if (!res.ok || !json.ok) {
        setWhatsappFeedback({
          type: "err",
          text: json.error || "Unable to save WhatsApp booking settings.",
        });
        return;
      }
      const savedNumber =
        json.bookingWhatsappNumber || json.effectiveWhatsappNumber || fallbackWhatsapp;
      setBookingWhatsappInput(savedNumber);
      setExpertAvatarInput(json.expertAdviceAvatarUrl ?? "");
      setWhatsappFeedback({
        type: "ok",
        text:
          successText ||
          `Updated WhatsApp booking settings (${savedNumber}).`,
      });
      router.refresh();
    } catch {
      setWhatsappFeedback({
        type: "err",
        text: "Network error saving WhatsApp booking settings.",
      });
    } finally {
      setSavingWhatsapp(false);
    }
  }

  async function saveBookingWhatsapp(e: React.FormEvent) {
    e.preventDefault();
    await persistExpertSettings(bookingWhatsappInput, expertAvatarInput);
  }

  const filteredTrips = useMemo(() => {
    const query = q.trim().toLowerCase();
    return trips.filter((t) => {
      if (countryFilter !== "all" && t.country !== countryFilter) return false;
      if (categoryFilter !== "all" && !t.categories.includes(categoryFilter)) {
        return false;
      }
      if (statusFilter === "published" && !t.isPublished) return false;
      if (statusFilter === "draft" && t.isPublished) return false;
      if (
        query &&
        !`${t.name} ${t.slug} ${t.area} ${t.country}`.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [trips, q, countryFilter, categoryFilter, statusFilter]);

  const countryNameMap = useMemo(
    () => new Map(countries.map((c) => [c.slug, c.name])),
    [countries]
  );
  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.slug, c.name])),
    [categories]
  );
  const regionNameMap = useMemo(
    () => new Map(regions.map((r) => [r.slug, r.name])),
    [regions]
  );

  async function reloadTrips() {
    const res = await authFetch("/api/admin/trips", { cache: "no-store" });
    const json = (await res.json()) as {
      ok: boolean;
      trips?: AdminTripRowDTO[];
    };
    if (res.ok && json.ok && json.trips) {
      setTrips(json.trips);
    }
    router.refresh();
  }

  async function handleQuickPatch(
    id: string,
    patch: { isPublished?: boolean; isFeatured?: boolean }
  ) {
    if (!canWrite) return;
    setBusyId(id);
    setStatusMsg(null);
    try {
      const res = await authFetch(`/api/admin/trips/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || "Unable to update trip flags.",
        });
        return;
      }
      await reloadTrips();
    } catch {
      setStatusMsg({ type: "err", text: "Network error updating trip." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDuplicateTrip(id: string, name: string) {
    if (!canWrite) return;
    setBusyId(id);
    setStatusMsg(null);
    try {
      const res = await authFetch(`/api/admin/trips/${id}/duplicate`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        trip?: { id: string; name: string };
      };
      if (!res.ok || !json.ok || !json.trip) {
        setStatusMsg({
          type: "err",
          text: json.error || `Unable to duplicate "${name}".`,
        });
        return;
      }
      await reloadTrips();
      setStatusMsg({
        type: "ok",
        text: `Created draft copy "${json.trip.name}".`,
        editId: json.trip.id,
      });
    } catch {
      setStatusMsg({ type: "err", text: "Network error duplicating trip." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteTrip(id: string, name: string) {
    if (!canWrite) return;
    if (!window.confirm(`Delete "${name}" permanently?`)) return;
    setBusyId(id);
    setStatusMsg(null);
    try {
      const res = await authFetch(`/api/admin/trips/${id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || "Unable to delete trip.",
        });
        return;
      }
      await reloadTrips();
      setStatusMsg({ type: "ok", text: `Deleted "${name}".` });
    } catch {
      setStatusMsg({ type: "err", text: "Network error deleting trip." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Trips & Packages"
      subtitle="Publish expeditions, manage photos & route maps, edit itineraries, inclusions, fixed dates, FAQs, and guest reviews."
      actions={
        <>
          <Link
            href="/admin/taxonomy"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87] transition-colors"
          >
            <Globe2 className="h-4 w-4 text-[#104b87]" />
            <span>Countries &amp; Regions</span>
          </Link>
          <Link
            href="/admin/categories"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87] transition-colors"
          >
            <Layers className="h-4 w-4 text-[#104b87]" />
            <span>Categories</span>
          </Link>
          {canWrite && (
            <Link
              href="/admin/trips/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-sm font-semibold text-white transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>New Trip</span>
            </Link>
          )}
        </>
      }
    >
      {/* WhatsApp Booking Recipient */}
      <form
        onSubmit={saveBookingWhatsapp}
        data-whatsapp-booking-settings="true"
        className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-xs space-y-3"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
              <WhatsAppIcon className="h-5 w-5 text-[#16a34a]" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-[#1c1917]">
                WhatsApp Booking Destination
              </h2>
              <p className="text-xs text-[#57534d]">
                Clicking &ldquo;Book Now&rdquo; or &ldquo;Trip Enquiry&rdquo; on any trip page opens WhatsApp to this number with pre-filled package, date, guest count, and pricing details.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
            <div className="flex flex-col">
              <input
                type="text"
                disabled={!canWrite || savingWhatsapp}
                value={bookingWhatsappInput}
                onChange={(e) => setBookingWhatsappInput(e.target.value)}
                placeholder={fallbackWhatsapp}
                aria-label="WhatsApp Booking Number"
                className="w-full sm:w-56 rounded-xl border border-slate-300 bg-[#f8fafc] px-3.5 py-2 text-sm font-mono text-[#1c1917] focus:border-[#104b87] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#104b87]/15 disabled:opacity-60"
              />
              <span className="mt-1 text-[11px] font-mono text-slate-500">
                Link preview: wa.me/
                {bookingWhatsappInput.replace(/[^0-9]/g, "") ||
                  fallbackWhatsapp.replace(/[^0-9]/g, "")}
              </span>
            </div>

            {canWrite && (
              <button
                type="submit"
                disabled={savingWhatsapp}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors shadow-2xs disabled:opacity-60 cursor-pointer self-start sm:self-stretch"
              >
                {savingWhatsapp && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {savingWhatsapp ? "Saving..." : "Save Settings"}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-3.5">
          <ExpertAvatarField
            value={expertAvatarInput}
            onChange={setExpertAvatarInput}
            onUploaded={(url) =>
              persistExpertSettings(
                bookingWhatsappInput,
                url,
                "Uploaded and saved Expert Advice photo."
              )
            }
            onRemoved={() =>
              persistExpertSettings(
                bookingWhatsappInput,
                "",
                "Removed Expert Advice photo."
              )
            }
            whatsappNumber={bookingWhatsappInput || fallbackWhatsapp}
            disabled={!canWrite || savingWhatsapp}
          />
        </div>

        {whatsappFeedback && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
              whatsappFeedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {whatsappFeedback.text}
          </div>
        )}
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <label className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search trip name, slug, or area..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15"
          />
        </label>

        <select
          aria-label="Filter by country"
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1c1917] focus:border-[#104b87] focus:outline-none"
        >
          <option value="all">All Countries ({trips.length})</option>
          {countries.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1c1917] focus:border-[#104b87] focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "published" | "draft")
          }
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1c1917] focus:border-[#104b87] focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published Only</option>
          <option value="draft">Drafts Only</option>
        </select>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            statusMsg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span>{statusMsg.text}</span>
            {statusMsg.editId && (
              <Link
                href={`/admin/trips/${statusMsg.editId}`}
                className="font-semibold text-[#104b87] underline hover:text-[#f05e25]"
              >
                Edit Copy →
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Trips Per-Package Cards with Individual Sliders */}
      <section className="min-w-0 space-y-3">
        {filteredTrips.length > 0 ? (
          filteredTrips.map((t) => (
            <TripPackageRow
              key={t.id}
              t={t}
              countryLabel={countryNameMap.get(t.country) ?? t.country}
              regionOrAreaLabel={
                t.region ? regionNameMap.get(t.region) ?? t.region : t.area
              }
              categoryNameMap={categoryNameMap}
              canWrite={canWrite}
              isBusy={busyId === t.id}
              onQuickPatch={(id, patch) => void handleQuickPatch(id, patch)}
              onDuplicate={(id, name) => void handleDuplicateTrip(id, name)}
              onDelete={(id, name) => void handleDeleteTrip(id, name)}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-[#57534d] shadow-xs">
            No trips match the active search or filters.
          </div>
        )}
      </section>
    </AdminShell>
  );
}
