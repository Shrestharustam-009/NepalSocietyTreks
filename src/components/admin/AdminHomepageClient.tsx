"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  Eye,
  Flame,
  Image as ImageIcon,
  LayoutTemplate,
  Loader2,
  MapPin,
  Palette,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import {
  HERO_IMAGE_PRESETS,
  HERO_VIDEO_PRESETS,
} from "@/lib/admin-presets";
import { DEFAULT_HEADER_NAV_ITEMS } from "@/lib/homepage-defaults";
import type {
  DestinationRegionDTO,
  GoogleReviewItemDTO,
  HeaderAnimationStyle,
  HeaderNavAnimationStyle,
  HeaderNavItemDTO,
  HeroMediaType,
  HomepageConfigDTO,
  HomepageReviewItemDTO,
} from "@/lib/types";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";
import { NepalSocietyLogoMark } from "@/components/brand/NepalSocietyLogo";
import HeaderPrayerFlags from "@/components/site/HeaderPrayerFlags";

export interface AdminHomepageTripOption {
  id: string;
  slug: string;
  name: string;
  area: string;
  country: string;
  days: number;
  price: number;
  priceUsd: number | null;
  image: string;
  isPublished: boolean;
  isFeatured: boolean;
  badge: string | null;
}

type StudioTab =
  | "theme"
  | "hero"
  | "most-selling"
  | "about"
  | "regions"
  | "reviews";

const THEME_PRESETS: {
  name: string;
  primary: string;
  accent: string;
}[] = [
  { name: "Alpine Royal & Cobalt", primary: "#0f4c81", accent: "#2563eb" },
  { name: "Glacier Navy & Sky", primary: "#0c4a6e", accent: "#0284c7" },
  { name: "Midnight Indigo & Azure", primary: "#1e3a8a", accent: "#3b82f6" },
  { name: "Deep Ocean & Cyan", primary: "#155e75", accent: "#0891b2" },
];

const INPUT_CLS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-slate-400 focus:border-[#104b87] focus:outline-none focus:ring-2 focus:ring-[#104b87]/15";

const LABEL_CLS =
  "block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5";

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 cursor-pointer hover:border-slate-300 transition-colors">
      <div>
        <div className="text-sm font-semibold text-[#1c1917]">{label}</div>
        <p className="mt-0.5 text-xs text-[#57534d]">{hint}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 rounded border-slate-300 text-[#0f4c81] focus:ring-[#0f4c81] cursor-pointer shrink-0"
      />
    </label>
  );
}

export default function AdminHomepageClient({
  admin,
  permissions,
  canWrite,
  initialConfig,
  trips,
  regions = [],
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWrite: boolean;
  initialConfig: HomepageConfigDTO;
  trips: AdminHomepageTripOption[];
  regions?: DestinationRegionDTO[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<StudioTab>("hero");
  const [form, setForm] = useState<HomepageConfigDTO>(initialConfig);
  const [tripQuery, setTripQuery] = useState("");
  const [regionQuery, setRegionQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<
    | "brandLogoUrl"
    | "heroBackgroundImage"
    | "heroBackgroundVideo"
    | "aboutMainImage"
    | "aboutSecondaryImage"
    | null
  >(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const tripById = useMemo(
    () => new Map(trips.map((t) => [t.id, t])),
    [trips]
  );

  const defaultFeaturedTrips = useMemo(() => {
    const limit = Math.min(Math.max(form.mostSellingMaxItems || 4, 1), 12);
    const published = trips.filter((t) => t.isPublished);
    const featured = published.filter((t) => t.isFeatured);
    const source = featured.length > 0 ? featured : published;
    return source.slice(0, limit);
  }, [trips, form.mostSellingMaxItems]);

  const selectedMostSellingTrips = useMemo(() => {
    return form.mostSellingTripIds
      .map((id) => tripById.get(id))
      .filter((t): t is AdminHomepageTripOption => Boolean(t));
  }, [form.mostSellingTripIds, tripById]);

  const availableTripsToAdd = useMemo(() => {
    const activeIds =
      form.mostSellingTripIds.length > 0
        ? form.mostSellingTripIds
        : defaultFeaturedTrips.slice(0, 4).map((t) => t.id);
    const selectedSet = new Set(activeIds);
    const q = tripQuery.trim().toLowerCase();
    return trips.filter((t) => {
      if (!t.isPublished) return false;
      if (selectedSet.has(t.id)) return false;
      if (!q) return true;
      return `${t.name} ${t.area} ${t.country}`.toLowerCase().includes(q);
    });
  }, [trips, form.mostSellingTripIds, defaultFeaturedTrips, tripQuery]);

  async function handleImageUpload(
    field:
      | "brandLogoUrl"
      | "heroBackgroundImage"
      | "heroBackgroundVideo"
      | "aboutMainImage"
      | "aboutSecondaryImage",
    folder: "branding" | "hero" | "about" | "videos",
    file: File | undefined,
    options?: { keepMediaType?: boolean }
  ) {
    if (!file || !canWrite) return;
    setUploadingField(field);
    setStatusMsg(null);
    try {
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
        mediaType?: "image" | "video";
        error?: string;
      };

      if (!res.ok || !json.ok || !json.url) {
        setStatusMsg({
          type: "err",
          text: json.error || "Media upload failed.",
        });
        return;
      }

      const uploadedType = json.mediaType ?? "image";
      setForm((prev) => {
        if (field === "heroBackgroundImage" || field === "heroBackgroundVideo") {
          if (uploadedType === "video") {
            return {
              ...prev,
              heroMediaType: "video",
              heroBackgroundVideo: json.url!,
            };
          }
          return {
            ...prev,
            heroMediaType: options?.keepMediaType ? prev.heroMediaType : "image",
            heroBackgroundImage: json.url!,
          };
        }
        return { ...prev, [field]: json.url! };
      });
      setStatusMsg({
        type: "ok",
        text: `${uploadedType === "video" ? "Video" : "Image"} uploaded. Click Save Homepage to publish changes.`,
      });
    } catch {
      setStatusMsg({
        type: "err",
        text: "Network error while uploading media.",
      });
    } finally {
      setUploadingField(null);
    }
  }

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    if (!canWrite) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await authFetch("/api/admin/homepage", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        config?: HomepageConfigDTO;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || "Unable to save homepage configuration.",
        });
        return;
      }
      if (json.config) {
        setForm(json.config);
      }
      setStatusMsg({
        type: "ok",
        text: "Homepage configuration saved and published to the live storefront.",
      });
      router.refresh();
    } catch {
      setStatusMsg({
        type: "err",
        text: "Network error while saving homepage configuration.",
      });
    } finally {
      setSaving(false);
    }
  }

  function addMostSellingTrip(id: string) {
    setForm((prev) => {
      const seededIds =
        prev.mostSellingTripIds.length === 0
          ? defaultFeaturedTrips.slice(0, 4).map((t) => t.id)
          : prev.mostSellingTripIds;
      if (seededIds.includes(id)) {
        return {
          ...prev,
          mostSellingTripIds: seededIds,
        };
      }
      if (seededIds.length >= 12) return prev;
      const nextIds = [...seededIds, id];
      return {
        ...prev,
        mostSellingTripIds: nextIds,
        mostSellingMaxItems: Math.min(
          12,
          Math.max(prev.mostSellingMaxItems, nextIds.length)
        ),
      };
    });
  }

  function removeMostSellingTrip(id: string) {
    setForm((prev) => {
      const nextIds = prev.mostSellingTripIds.filter((tid) => tid !== id);
      return {
        ...prev,
        mostSellingTripIds: nextIds,
        mostSellingMaxItems:
          nextIds.length > 0 ? Math.max(nextIds.length, 4) : 4,
      };
    });
  }

  function moveMostSellingTrip(index: number, delta: -1 | 1) {
    setForm((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.mostSellingTripIds.length) return prev;
      const copy = [...prev.mostSellingTripIds];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...prev, mostSellingTripIds: copy };
    });
  }

  const activeDbRegions = useMemo(
    () => regions.filter((r) => r.isActive),
    [regions]
  );

  const regionById = useMemo(
    () => new Map(regions.map((r) => [r.id, r])),
    [regions]
  );

  const selectedSliderRegions = useMemo(() => {
    return form.regionsSelectedIds
      .map((id) => regionById.get(id))
      .filter((r): r is DestinationRegionDTO => Boolean(r));
  }, [form.regionsSelectedIds, regionById]);

  const availableRegionsToAdd = useMemo(() => {
    const activeIds =
      form.regionsSelectedIds.length > 0
        ? form.regionsSelectedIds
        : activeDbRegions.map((r) => r.id);
    const selectedSet = new Set(activeIds);
    const q = regionQuery.trim().toLowerCase();
    return activeDbRegions.filter((r) => {
      if (selectedSet.has(r.id)) return false;
      if (!q) return true;
      return `${r.name} ${r.countrySlug} ${r.slug}`.toLowerCase().includes(q);
    });
  }, [activeDbRegions, form.regionsSelectedIds, regionQuery]);

  function addRegionToSlider(id: string) {
    setForm((prev) => {
      const seededIds =
        prev.regionsSelectedIds.length === 0
          ? activeDbRegions.map((r) => r.id)
          : prev.regionsSelectedIds;
      if (seededIds.includes(id)) {
        return { ...prev, regionsSelectedIds: seededIds };
      }
      if (seededIds.length >= 24) return prev;
      return { ...prev, regionsSelectedIds: [...seededIds, id] };
    });
  }

  function removeRegionFromSlider(id: string) {
    setForm((prev) => ({
      ...prev,
      regionsSelectedIds: prev.regionsSelectedIds.filter((rid) => rid !== id),
    }));
  }

  function moveRegionInSlider(index: number, delta: -1 | 1) {
    setForm((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.regionsSelectedIds.length) return prev;
      const copy = [...prev.regionsSelectedIds];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...prev, regionsSelectedIds: copy };
    });
  }

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Homepage Studio"
      subtitle="Control the blue theme, header bar, Hero banner & search bar, Most Selling Trips, Welcome & About Us, and Regions Slider directly."
      actions={
        <>
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87] transition-colors"
          >
            <Eye className="h-4 w-4 text-[#104b87]" />
            <span>Preview Live Homepage</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          {canWrite && (
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f4c81] hover:bg-[#0a355f] px-5 py-2 text-sm font-semibold text-white transition-colors shadow-xs cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>{saving ? "Saving..." : "Save Homepage"}</span>
            </button>
          )}
        </>
      }
    >
      {statusMsg && (
        <div
          className={`flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-sm font-medium ${
            statusMsg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        <button
          type="button"
          onClick={() => setTab("hero")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
            tab === "hero"
              ? "bg-[#071526] text-white shadow-xs"
              : "text-[#57534d] hover:bg-slate-100 hover:text-[#1c1917]"
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span>Hero Section &amp; Search Bar</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("most-selling")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
            tab === "most-selling"
              ? "bg-[#071526] text-white shadow-xs"
              : "text-[#57534d] hover:bg-slate-100 hover:text-[#1c1917]"
          }`}
        >
          <Flame className="h-4 w-4" />
          <span>Most Selling Trips</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("about")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
            tab === "about"
              ? "bg-[#071526] text-white shadow-xs"
              : "text-[#57534d] hover:bg-slate-100 hover:text-[#1c1917]"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Welcome &amp; About Us</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("regions")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
            tab === "regions"
              ? "bg-[#071526] text-white shadow-xs"
              : "text-[#57534d] hover:bg-slate-100 hover:text-[#1c1917]"
          }`}
        >
          <MapPin className="h-4 w-4" />
          <span>Regions Slider</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("reviews")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
            tab === "reviews"
              ? "bg-[#071526] text-white shadow-xs"
              : "text-[#57534d] hover:bg-slate-100 hover:text-[#1c1917]"
          }`}
        >
          <Star className="h-4 w-4" />
          <span>Reviews</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("theme")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
            tab === "theme"
              ? "bg-[#071526] text-white shadow-xs"
              : "text-[#57534d] hover:bg-slate-100 hover:text-[#1c1917]"
          }`}
        >
          <Palette className="h-4 w-4" />
          <span>Theme, Header &amp; Nav</span>
        </button>
      </div>

      {/* LIVE VISUAL PREVIEW STRIP */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <LayoutTemplate className="h-4 w-4 text-[#0f4c81]" />
            <span>Live Structure Preview</span>
          </div>
          <span className="text-xs text-slate-500">
            Primary {form.primaryColor} · Accent {form.accentColor}
          </span>
        </div>

        {/* Mini simulated top bar + header + hero */}
        <div className="relative w-full overflow-hidden">
          <div
            className={`${
              form.headerTransparentOnHero
                ? "absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent backdrop-blur-[2px]"
                : "relative z-20"
            }`}
          >
            {form.headerShowPrayerFlags && (
              <HeaderPrayerFlags
                isTransparent={form.headerTransparentOnHero}
                compact
              />
            )}
            {form.showTopBar && (
              <div
                className="px-4 py-1.5 text-center text-[11px] font-medium text-white flex items-center justify-center gap-2 backdrop-blur-xs"
                style={{
                  backgroundColor: form.headerTransparentOnHero
                    ? "rgba(15, 23, 42, 0.55)"
                    : form.primaryColor,
                }}
              >
                <span>{form.topBarText}</span>
                {form.topBarLinkLabel && (
                  <span className="underline font-semibold">
                    {form.topBarLinkLabel}
                  </span>
                )}
              </div>
            )}
            <div
              className={`px-5 py-3 space-y-2.5 border-b transition-colors ${
                form.headerTransparentOnHero
                  ? "bg-transparent border-white/15 text-white"
                  : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  {form.brandLogoUrl &&
                  form.brandLogoUrl !==
                    "/images/nepal-society-treks-logo.png" &&
                  form.brandLogoUrl !==
                    "/images/nepal-society-treks-logo.svg" ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={form.brandLogoUrl}
                      alt={form.brandShortName}
                      className="h-8 w-auto object-contain"
                    />
                  ) : (
                    <NepalSocietyLogoMark
                      className={`h-8 w-10 shrink-0 ${
                        form.headerTransparentOnHero
                          ? "text-white"
                          : "text-[#0c1e30]"
                      }`}
                    />
                  )}
                  <span
                    className={`font-heading font-bold text-sm ${
                      form.headerTransparentOnHero
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    {form.brandShortName}
                  </span>
                </div>
                {form.headerShowTrekAnimation && (
                  <div
                    className={`hidden md:flex items-center gap-2.5 rounded-xl border px-3 py-1 ${
                      form.headerTransparentOnHero
                        ? "border-white/25 bg-white/10 text-white"
                        : "border-blue-100 bg-blue-50/60"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: form.headerTransparentOnHero
                          ? "#93c5fd"
                          : form.accentColor,
                      }}
                    />
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{
                        color: form.headerTransparentOnHero
                          ? "#ffffff"
                          : form.primaryColor,
                      }}
                    >
                      {form.headerTrailTitle}
                    </span>
                    <span
                      className={`text-[10px] ${
                        form.headerTransparentOnHero
                          ? "text-white/75"
                          : "text-slate-500"
                      }`}
                    >
                      ({form.headerAnimationStyle})
                    </span>
                  </div>
                )}
                <span
                  className="rounded-lg border px-3 py-1 text-[11px] font-semibold"
                  style={
                    form.headerTransparentOnHero
                      ? {
                          borderColor: "rgba(255,255,255,0.6)",
                          color: "#ffffff",
                          backgroundColor: "rgba(255,255,255,0.1)",
                        }
                      : {
                          borderColor: form.accentColor,
                          color: form.accentColor,
                        }
                  }
                >
                  {form.headerCtaLabel}
                </span>
              </div>
              <div
                className={`hidden sm:flex items-center justify-between gap-4 border-t pt-2 text-[10px] font-bold uppercase tracking-wider ${
                  form.headerTransparentOnHero
                    ? "border-white/15 text-white/95"
                    : "border-slate-100 text-slate-600"
                }`}
              >
                <div className="flex-1 flex items-center justify-center gap-4 flex-wrap">
                  {form.headerNavItems
                    .filter((i) => i.visible && i.slot === "main")
                    .map((i) => (
                      <span key={i.id}>
                        {i.label}
                        {i.kind !== "link" ? " ▾" : ""}
                      </span>
                    ))}
                </div>
                <div
                  className={`flex items-center gap-3 shrink-0 ${
                    form.headerTransparentOnHero
                      ? "text-white/80"
                      : "text-slate-500"
                  }`}
                >
                  {form.headerNavItems
                    .filter((i) => i.visible && i.slot === "utility")
                    .map((i) => (
                      <span key={i.id}>{i.label}</span>
                    ))}
                </div>
              </div>
            </div>
          </div>
          <div
            className="relative flex flex-col items-center justify-end p-6 sm:p-10 overflow-hidden bg-slate-900"
            style={{
              minHeight: form.headerTransparentOnHero ? "320px" : "230px",
              paddingTop: form.headerTransparentOnHero ? "115px" : undefined,
            }}
          >
            {form.heroMediaType === "video" && form.heroBackgroundVideo ? (
              <video
                key={form.heroBackgroundVideo}
                src={form.heroBackgroundVideo}
                poster={form.heroBackgroundImage || undefined}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={form.heroBackgroundImage}
                alt={form.heroBackgroundAlt}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div
              className="absolute inset-0 bg-slate-950"
              style={{ opacity: form.heroOverlayOpacity / 100 }}
            />
            {form.headerTransparentOnHero && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-slate-950/65 via-slate-950/25 to-transparent" />
            )}
            {form.heroShowHeadline && (
              <div className="relative z-10 text-center text-white mb-5 max-w-xl">
                {form.heroEyebrow && (
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/85">
                    {form.heroEyebrow}
                  </p>
                )}
                <h4 className="font-heading text-2xl sm:text-3xl font-bold mt-1 drop-shadow">
                  {form.heroHeadline}
                </h4>
                {form.heroSubtitle && (
                  <p className="text-xs text-white/90 mt-1">
                    {form.heroSubtitle}
                  </p>
                )}
              </div>
            )}
            {form.heroShowSearchBar && (
              <div className="relative z-10 w-full max-w-2xl rounded-xl bg-white p-1.5 shadow-xl flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                <div className="flex-1 min-w-[140px] px-3 py-2 text-xs text-slate-400">
                  {form.heroSearchPlaceholder}
                </div>
                <div className="hidden sm:block h-5 w-px bg-slate-200" />
                <div className="px-3 py-2 text-xs text-slate-600">
                  {form.heroDurationLabel} ▾
                </div>
                <div className="hidden sm:block h-5 w-px bg-slate-200" />
                <div className="px-3 py-2 text-xs text-slate-600">
                  {form.heroPriceLabel} ▾
                </div>
                <span
                  className="rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5"
                  style={{ backgroundColor: form.accentColor }}
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>{form.heroSearchButtonLabel}</span>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: HERO SECTION */}
      {tab === "hero" && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-heading text-xl font-bold text-[#1c1917]">
                  Hero Media &amp; Framing
                </h2>
                <p className="text-xs text-[#57534d]">
                  Upload a wide landscape image (up to 5 MB) or an MP4/WebM background video (up to 50 MB), or choose a library preset.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#1c1917] hover:border-[#0f4c81] hover:text-[#0f4c81] cursor-pointer transition-colors">
                {uploadingField === "heroBackgroundImage" ||
                uploadingField === "heroBackgroundVideo" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>Upload Image or Video</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  className="hidden"
                  disabled={!canWrite || uploadingField !== null}
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    e.currentTarget.value = "";
                    handleImageUpload("heroBackgroundImage", "hero", selected);
                  }}
                />
              </label>
            </div>

            {/* Hero Background Media Mode */}
            <div className="space-y-2">
              <label className={LABEL_CLS}>Hero Background Mode</label>
              <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 gap-1">
                {(
                  [
                    { id: "image", label: "Landscape Image", Icon: ImageIcon },
                    { id: "video", label: "Background Video (MP4/WebM)", Icon: Video },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = form.heroMediaType === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!canWrite}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          heroMediaType: id as HeroMediaType,
                          heroBackgroundVideo:
                            id === "video" && !prev.heroBackgroundVideo
                              ? HERO_VIDEO_PRESETS[0]?.url ?? null
                              : prev.heroBackgroundVideo,
                        }))
                      }
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-[#0f4c81] text-white shadow-xs"
                          : "text-slate-600 hover:bg-white hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {form.heroMediaType === "video" && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[240px]">
                    <label className={LABEL_CLS}>
                      Hero Background Video Path / URL (MP4 or WebM)
                    </label>
                    <input
                      type="text"
                      placeholder="/videos/himalaya-flight.mp4 or /api/uploads/hero/..."
                      value={form.heroBackgroundVideo ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          heroBackgroundVideo: e.target.value || null,
                        })
                      }
                      className={INPUT_CLS}
                      disabled={!canWrite}
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 rounded-xl border border-[#0f4c81]/30 bg-white px-4 py-2.5 text-xs font-semibold text-[#0f4c81] hover:bg-blue-50 cursor-pointer transition-colors">
                    {uploadingField === "heroBackgroundVideo" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Video className="h-4 w-4" />
                    )}
                    <span>Upload MP4 / WebM</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      disabled={!canWrite || uploadingField !== null}
                      onChange={(e) => {
                        const selected = e.target.files?.[0];
                        e.currentTarget.value = "";
                        handleImageUpload(
                          "heroBackgroundVideo",
                          "videos",
                          selected
                        );
                      }}
                    />
                  </label>
                </div>

                <div>
                  <label className={LABEL_CLS}>Quick Select Mountain Video</label>
                  <div className="flex flex-wrap gap-2">
                    {HERO_VIDEO_PRESETS.map((preset) => {
                      const active = form.heroBackgroundVideo === preset.url;
                      return (
                        <button
                          key={preset.url}
                          type="button"
                          disabled={!canWrite}
                          onClick={() =>
                            setForm({
                              ...form,
                              heroMediaType: "video",
                              heroBackgroundVideo: preset.url,
                            })
                          }
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? "border-[#0f4c81] bg-[#0f4c81] text-white shadow-xs"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                          }`}
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    {form.heroMediaType === "video"
                      ? "Video Poster / Fallback Image Path"
                      : "Hero Image Path / URL"}
                  </label>
                  {form.heroMediaType === "video" && (
                    <label className="text-[11px] font-semibold text-[#0f4c81] hover:underline cursor-pointer">
                      Upload Poster
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={!canWrite || uploadingField !== null}
                        onChange={(e) => {
                          const selected = e.target.files?.[0];
                          e.currentTarget.value = "";
                          handleImageUpload(
                            "heroBackgroundImage",
                            "hero",
                            selected,
                            { keepMediaType: true }
                          );
                        }}
                      />
                    </label>
                  )}
                </div>
                <input
                  type="text"
                  value={form.heroBackgroundImage}
                  onChange={(e) =>
                    setForm({ ...form, heroBackgroundImage: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Hero Alt Text (SEO)</label>
                <input
                  type="text"
                  value={form.heroBackgroundAlt}
                  onChange={(e) =>
                    setForm({ ...form, heroBackgroundAlt: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
            </div>

            {/* Quick Preset Picker */}
            <div>
              <label className={LABEL_CLS}>
                {form.heroMediaType === "video"
                  ? "Quick Select Video Poster Image"
                  : "Quick Select Mountain Backdrop"}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                {HERO_IMAGE_PRESETS.slice(0, 8).map((preset) => {
                  const active = form.heroBackgroundImage === preset.url;
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      disabled={!canWrite}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          heroMediaType:
                            prev.heroMediaType === "video" ? "video" : "image",
                          heroBackgroundImage: preset.url,
                        }))
                      }
                      className={`group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#0f4c81] ring-2 ring-[#0f4c81]/30"
                          : "border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="h-14 w-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="block truncate px-1.5 py-1 text-[10px] font-medium text-slate-700 bg-white">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <span>Dark Contrast Overlay</span>
                  <span className="font-mono text-[#104b87]">
                    {form.heroOverlayOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={70}
                  value={form.heroOverlayOpacity}
                  disabled={!canWrite}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      heroOverlayOpacity: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#15803d] cursor-pointer"
                />
                <p className="text-[11px] text-slate-500">
                  Keep low (0–20%) for crisp, bright daylight mountain photography.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <span>Hero Desktop Height</span>
                  <span className="font-mono text-[#104b87]">
                    {form.heroMinHeightPx}px
                  </span>
                </div>
                <input
                  type="range"
                  min={420}
                  max={860}
                  step={10}
                  value={form.heroMinHeightPx}
                  disabled={!canWrite}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      heroMinHeightPx: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#15803d] cursor-pointer"
                />
                <p className="text-[11px] text-slate-500">
                  Recommended 560–640px so the hero fills the viewport cleanly below the header.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <ToggleRow
                label="Enable 3D Moving Clouds & Depth Parallax"
                hint="Adds layered drifting clouds and subtle 3D depth motion over the Hero mountain image."
                checked={form.heroCloudAnimation}
                onChange={(v) => setForm({ ...form, heroCloudAnimation: v })}
                disabled={!canWrite}
              />
              <ToggleRow
                label="Show Hero Text Overlay (Eyebrow & Headline)"
                hint="Turn OFF for a pure photography + search bar hero like Glorious Eco Trek. Turn ON to display headline copy over the banner."
                checked={form.heroShowHeadline}
                onChange={(v) => setForm({ ...form, heroShowHeadline: v })}
                disabled={!canWrite}
              />
              <ToggleRow
                label="Show Trip Search & Filter Bar"
                hint="Centered floating bar for Trip Name, Duration, and Price Range filtering."
                checked={form.heroShowSearchBar}
                onChange={(v) => setForm({ ...form, heroShowSearchBar: v })}
                disabled={!canWrite}
              />
            </div>

            {form.heroShowHeadline && (
              <div className="grid gap-4 md:grid-cols-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div>
                  <label className={LABEL_CLS}>Eyebrow Label</label>
                  <input
                    type="text"
                    value={form.heroEyebrow}
                    onChange={(e) =>
                      setForm({ ...form, heroEyebrow: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Hero Headline</label>
                  <input
                    type="text"
                    value={form.heroHeadline}
                    onChange={(e) =>
                      setForm({ ...form, heroHeadline: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Hero Subtitle</label>
                  <input
                    type="text"
                    value={form.heroSubtitle}
                    onChange={(e) =>
                      setForm({ ...form, heroSubtitle: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
              </div>
            )}

            {form.heroShowSearchBar && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div>
                  <label className={LABEL_CLS}>Search Placeholder</label>
                  <input
                    type="text"
                    value={form.heroSearchPlaceholder}
                    onChange={(e) =>
                      setForm({ ...form, heroSearchPlaceholder: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Duration Dropdown Label</label>
                  <input
                    type="text"
                    value={form.heroDurationLabel}
                    onChange={(e) =>
                      setForm({ ...form, heroDurationLabel: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Price Dropdown Label</label>
                  <input
                    type="text"
                    value={form.heroPriceLabel}
                    onChange={(e) =>
                      setForm({ ...form, heroPriceLabel: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Search Button Label</label>
                  <input
                    type="text"
                    value={form.heroSearchButtonLabel}
                    onChange={(e) =>
                      setForm({ ...form, heroSearchButtonLabel: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
              </div>
            )}
          </div>
        </form>
      )}

      {/* TAB 2: MOST SELLING TRIPS */}
      {tab === "most-selling" && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="font-heading text-xl font-bold text-[#1c1917]">
                Most Selling Trips Section
              </h2>
              <p className="text-xs text-[#57534d]">
                Customize headings, filter tabs, and hand-pick or reorder the exact trips shown right below the Hero.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <ToggleRow
                label="Enable Most Selling Trips Section"
                hint="Show or hide the Most Selling Trips showcase below the hero."
                checked={form.mostSellingEnabled}
                onChange={(v) => setForm({ ...form, mostSellingEnabled: v })}
                disabled={!canWrite}
              />
              <ToggleRow
                label="Show Category Quick Filter Tabs"
                hint="Allow visitors to filter cards by category right inside the Most Selling section."
                checked={form.mostSellingShowFilters}
                onChange={(v) => setForm({ ...form, mostSellingShowFilters: v })}
                disabled={!canWrite}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={LABEL_CLS}>Section Eyebrow</label>
                <input
                  type="text"
                  value={form.mostSellingEyebrow}
                  onChange={(e) =>
                    setForm({ ...form, mostSellingEyebrow: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Section Title</label>
                <input
                  type="text"
                  value={form.mostSellingTitle}
                  onChange={(e) =>
                    setForm({ ...form, mostSellingTitle: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div className="md:col-span-2">
                <label className={LABEL_CLS}>Section Subtitle</label>
                <input
                  type="text"
                  value={form.mostSellingSubtitle}
                  onChange={(e) =>
                    setForm({ ...form, mostSellingSubtitle: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Explore Button Text</label>
                <input
                  type="text"
                  value={form.mostSellingCtaLabel}
                  onChange={(e) =>
                    setForm({ ...form, mostSellingCtaLabel: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLS}>Explore Button Link</label>
                  <input
                    type="text"
                    value={form.mostSellingCtaHref}
                    onChange={(e) =>
                      setForm({ ...form, mostSellingCtaHref: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Max Trips Shown</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={form.mostSellingMaxItems}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        mostSellingMaxItems: Math.min(
                          12,
                          Math.max(1, Number(e.target.value) || 4)
                        ),
                      })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    4 trips render in a clean row; 5+ trips auto-enable the slider.
                  </p>
                </div>
              </div>
            </div>

            {/* Trip Picker & Order Manager */}
            <div className="grid gap-6 lg:grid-cols-12 pt-2 border-t border-slate-100">
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#1c1917]">
                      Active Most Selling Trips (
                      {selectedMostSellingTrips.length === 0
                        ? defaultFeaturedTrips.slice(0, 4).length
                        : selectedMostSellingTrips.length}
                      )
                    </h3>
                    <p className="text-xs text-[#57534d]">
                      {selectedMostSellingTrips.length === 0
                        ? "Showing these 4 main packages by default. Click + Add on any trip on the right to add a 5th+ trip and automatically enable the slider."
                        : selectedMostSellingTrips.length > 4
                        ? "Slider mode active (> 4 trips selected). Displayed in exact order below."
                        : "Displayed in a 4-column row in the exact order below."}
                    </p>
                  </div>
                  {selectedMostSellingTrips.length === 0 && canWrite ? (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          mostSellingTripIds: defaultFeaturedTrips
                            .slice(0, 4)
                            .map((t) => t.id),
                          mostSellingMaxItems: 4,
                        })
                      }
                      className="text-xs font-semibold text-[#0f4c81] hover:underline cursor-pointer shrink-0"
                    >
                      Customize Default 4
                    </button>
                  ) : (
                    selectedMostSellingTrips.length > 0 &&
                    canWrite && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            mostSellingTripIds: [],
                            mostSellingMaxItems: 4,
                          })
                        }
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer shrink-0"
                      >
                        Reset to Auto-Featured
                      </button>
                    )
                  )}
                </div>

                {selectedMostSellingTrips.length === 0 ? (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    {defaultFeaturedTrips.slice(0, 4).map((trip, idx) => (
                      <div
                        key={trip.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-white p-2"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-bold text-slate-700">
                            {idx + 1}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={trip.image}
                            alt={trip.name}
                            className="h-9 w-12 rounded-md object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#1c1917] truncate">
                              {trip.name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {trip.days} days · {trip.area}
                            </div>
                          </div>
                        </div>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#0f4c81] shrink-0">
                          Auto
                        </span>
                      </div>
                    ))}
                    <p className="px-1 pt-1 text-[11px] text-slate-500">
                      Click <strong className="text-slate-700">+ Add</strong> on
                      any trip on the right to keep these 4 and append a 5th+
                      package with horizontal slider controls.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedMostSellingTrips.map((trip, idx) => (
                      <div
                        key={trip.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-bold text-slate-700">
                            {idx + 1}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={trip.image}
                            alt={trip.name}
                            className="h-10 w-14 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#1c1917] truncate">
                              {trip.name}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {trip.days} days · {trip.area}
                            </div>
                          </div>
                        </div>
                        {canWrite && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveMostSellingTrip(idx, -1)}
                              disabled={idx === 0}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveMostSellingTrip(idx, 1)}
                              disabled={
                                idx === selectedMostSellingTrips.length - 1
                              }
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeMostSellingTrip(trip.id)}
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-[#1c1917]">
                    Add Trips from Catalog
                  </h3>
                  <div className="relative mt-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search published trips..."
                      value={tripQuery}
                      onChange={(e) => setTripQuery(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-[#104b87] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {availableTripsToAdd.map((trip) => (
                    <div
                      key={trip.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={trip.image}
                          alt={trip.name}
                          className="h-10 w-14 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#1c1917] truncate">
                            {trip.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {trip.days} days · {trip.country.toUpperCase()} ·{" "}
                            {trip.isFeatured ? "Featured" : trip.area}
                          </div>
                        </div>
                      </div>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => addMostSellingTrip(trip.id)}
                          disabled={form.mostSellingTripIds.length >= 12}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#104b87] hover:bg-[#0a355f] px-3 py-1.5 text-xs font-semibold text-white shrink-0 cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add</span>
                        </button>
                      )}
                    </div>
                  ))}
                  {availableTripsToAdd.length === 0 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                      No matching published trips available to add.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: THEME, BRAND & HEADER */}
      {tab === "theme" && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="font-heading text-xl font-bold text-[#1c1917]">
                Theme Colors, Branding &amp; Header Bar
              </h2>
              <p className="text-xs text-[#57534d]">
                Control your brand name, logo, primary/accent colors, top announcement bar, and header actions.
              </p>
            </div>

            {/* Color Presets */}
            <div className="space-y-2">
              <label className={LABEL_CLS}>Curated Aesthetic Presets</label>
              <div className="flex flex-wrap gap-2.5">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    disabled={!canWrite}
                    onClick={() =>
                      setForm({
                        ...form,
                        primaryColor: preset.primary,
                        accentColor: preset.accent,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-slate-400 cursor-pointer"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: preset.primary }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: preset.accent }}
                    />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={LABEL_CLS}>Brand Name (Navbar)</label>
                <input
                  type="text"
                  value={form.brandShortName}
                  onChange={(e) =>
                    setForm({ ...form, brandShortName: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>

              <div>
                <label className={LABEL_CLS}>Brand Logo URL (Optional)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Leave empty for clean mountain badge"
                    value={form.brandLogoUrl ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        brandLogoUrl: e.target.value || null,
                      })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1c1917] hover:border-[#104b87] cursor-pointer shrink-0">
                    {uploadingField === "brandLogoUrl" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={!canWrite || uploadingField !== null}
                      onChange={(e) =>
                        handleImageUpload(
                          "brandLogoUrl",
                          "branding",
                          e.target.files?.[0]
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className={LABEL_CLS}>
                  Primary Brand Color (Top Bar &amp; Badges)
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    value={form.primaryColor}
                    onChange={(e) =>
                      setForm({ ...form, primaryColor: e.target.value })
                    }
                    disabled={!canWrite}
                    className="h-10 w-14 rounded-lg border border-slate-300 bg-white p-1 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={form.primaryColor}
                    onChange={(e) =>
                      setForm({ ...form, primaryColor: e.target.value })
                    }
                    className={`${INPUT_CLS} font-mono`}
                    disabled={!canWrite}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLS}>
                  Accent CTA Color (Search Button &amp; Highlights)
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm({ ...form, accentColor: e.target.value })
                    }
                    disabled={!canWrite}
                    className="h-10 w-14 rounded-lg border border-slate-300 bg-white p-1 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm({ ...form, accentColor: e.target.value })
                    }
                    className={`${INPUT_CLS} font-mono`}
                    disabled={!canWrite}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLS}>Header CTA Button Label</label>
                <input
                  type="text"
                  value={form.headerCtaLabel}
                  onChange={(e) =>
                    setForm({ ...form, headerCtaLabel: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>

              <div>
                <label className={LABEL_CLS}>Header CTA Button Link</label>
                <input
                  type="text"
                  value={form.headerCtaHref}
                  onChange={(e) =>
                    setForm({ ...form, headerCtaHref: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <ToggleRow
                label="Show Animated Prayer Flags"
                hint="Displays waving Himalayan prayer flags draped along the top of the header."
                checked={form.headerShowPrayerFlags}
                onChange={(v) =>
                  setForm({ ...form, headerShowPrayerFlags: v })
                }
                disabled={!canWrite}
              />
              <ToggleRow
                label="Transparent Header Over Hero"
                hint="Renders a translucent header directly over the hero image or video until scrolled."
                checked={form.headerTransparentOnHero}
                onChange={(v) =>
                  setForm({ ...form, headerTransparentOnHero: v })
                }
                disabled={!canWrite}
              />
              <ToggleRow
                label="Show Top Announcement Bar"
                hint="Full-width colored strip above the main header bar."
                checked={form.showTopBar}
                onChange={(v) => setForm({ ...form, showTopBar: v })}
                disabled={!canWrite}
              />
              <ToggleRow
                label="Show Floating WhatsApp Button"
                hint="Circular quick-chat button fixed in the bottom-right corner."
                checked={form.showFloatingWhatsapp}
                onChange={(v) => setForm({ ...form, showFloatingWhatsapp: v })}
                disabled={!canWrite}
              />
            </div>

            {form.showTopBar && (
              <div className="grid gap-4 md:grid-cols-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="md:col-span-1">
                  <label className={LABEL_CLS}>Top Bar Message</label>
                  <input
                    type="text"
                    value={form.topBarText}
                    onChange={(e) =>
                      setForm({ ...form, topBarText: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Top Bar Link Text</label>
                  <input
                    type="text"
                    value={form.topBarLinkLabel}
                    onChange={(e) =>
                      setForm({ ...form, topBarLinkLabel: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Top Bar Link URL</label>
                  <input
                    type="text"
                    value={form.topBarLinkHref}
                    onChange={(e) =>
                      setForm({ ...form, topBarLinkHref: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
              </div>
            )}
          </div>

          {/* HEADER TREKKING ANIMATION CONTROLS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="font-heading text-xl font-bold text-[#1c1917]">
                Header Trekking Animation
              </h2>
              <p className="text-xs text-[#57534d]">
                Replace static country pills with a refined animated mountain ridge, elevation pulse, or compass display in the header.
              </p>
            </div>

            <ToggleRow
              label="Show Trekking Animation in Header"
              hint="Displays the animated alpine trail indicator in the center of the upper header bar."
              checked={form.headerShowTrekAnimation}
              onChange={(v) =>
                setForm({ ...form, headerShowTrekAnimation: v })
              }
              disabled={!canWrite}
            />

            {form.headerShowTrekAnimation && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className={LABEL_CLS}>Animation Style</label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          value: "ridge-trail",
                          title: "Ridge Trail",
                          desc: "Animated SVG ridge with glowing ascent trail & summit beacon.",
                        },
                        {
                          value: "elevation-pulse",
                          title: "Elevation Pulse",
                          desc: "Live altitude wave bars with pulsing expedition indicator.",
                        },
                        {
                          value: "compass-ticker",
                          title: "Compass Ticker",
                          desc: "Gently ticking compass rose with animated trail progress.",
                        },
                      ] as {
                        value: HeaderAnimationStyle;
                        title: string;
                        desc: string;
                      }[]
                    ).map((opt) => {
                      const active = form.headerAnimationStyle === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={!canWrite}
                          onClick={() =>
                            setForm({ ...form, headerAnimationStyle: opt.value })
                          }
                          className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                            active
                              ? "border-[#0f4c81] bg-blue-50/70 ring-2 ring-[#0f4c81]/20"
                              : "border-slate-200 bg-slate-50/60 hover:border-slate-300"
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900">
                            {opt.title}
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500 leading-snug">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label className={LABEL_CLS}>Animation Headline</label>
                    <input
                      type="text"
                      value={form.headerTrailTitle}
                      onChange={(e) =>
                        setForm({ ...form, headerTrailTitle: e.target.value })
                      }
                      className={INPUT_CLS}
                      disabled={!canWrite}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Start Elevation Label</label>
                    <input
                      type="text"
                      value={form.headerTrailStartLabel}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          headerTrailStartLabel: e.target.value,
                        })
                      }
                      className={INPUT_CLS}
                      disabled={!canWrite}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Peak Elevation Label</label>
                    <input
                      type="text"
                      value={form.headerTrailPeakLabel}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          headerTrailPeakLabel: e.target.value,
                        })
                      }
                      className={INPUT_CLS}
                      disabled={!canWrite}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* NAVIGATION MENU & HOVER ANIMATION CONTROLS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-heading text-xl font-bold text-[#1c1917]">
                  Navigation Menu &amp; Hover Animations
                </h2>
                <p className="text-xs text-[#57534d]">
                  Rename, reorder, toggle visibility, or add custom links across Trekking Regions, Activities, Destinations, and Account.
                </p>
              </div>
              {canWrite && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        headerNavItems: DEFAULT_HEADER_NAV_ITEMS,
                      })
                    }
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Reset Default Menu
                  </button>
                  {form.headerNavItems.length < 14 && (
                    <button
                      type="button"
                      onClick={() => {
                        const newItem: HeaderNavItemDTO = {
                          id: `custom-${Date.now().toString(36)}`,
                          label: "New Link",
                          href: "/destinations",
                          kind: "link",
                          slot: "main",
                          visible: true,
                        };
                        setForm({
                          ...form,
                          headerNavItems: [...form.headerNavItems, newItem],
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] hover:bg-[#0a355f] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Link</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Nav Hover Animation Picker */}
            <div className="space-y-2">
              <label className={LABEL_CLS}>Nav Item Hover Animation</label>
              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    {
                      value: "underline-glide",
                      title: "Underline Glide",
                      desc: "Center-expanding blue gradient underline + subtle lift.",
                    },
                    {
                      value: "magnetic-pill",
                      title: "Magnetic Pill",
                      desc: "Smoothly scaling sky-blue pill backdrop on hover.",
                    },
                    {
                      value: "alpine-lift",
                      title: "Alpine Lift",
                      desc: "Crisp upward text glide with a glowing summit dot.",
                    },
                  ] as {
                    value: HeaderNavAnimationStyle;
                    title: string;
                    desc: string;
                  }[]
                ).map((opt) => {
                  const active = form.headerNavAnimation === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={!canWrite}
                      onClick={() =>
                        setForm({ ...form, headerNavAnimation: opt.value })
                      }
                      className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#0f4c81] bg-blue-50/70 ring-2 ring-[#0f4c81]/20"
                          : "border-slate-200 bg-slate-50/60 hover:border-slate-300"
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">
                        {opt.title}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500 leading-snug">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editable Nav Items List */}
            <div className="space-y-2.5">
              {form.headerNavItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 md:grid-cols-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="md:col-span-1 flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={item.visible}
                      disabled={!canWrite}
                      aria-label={`Toggle ${item.label}`}
                      onChange={(e) => {
                        const next = [...form.headerNavItems];
                        next[idx] = { ...next[idx], visible: e.target.checked };
                        setForm({ ...form, headerNavItems: next });
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-[#0f4c81] cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-slate-400">
                      #{idx + 1}
                    </span>
                  </div>

                  <div className="md:col-span-3">
                    <input
                      type="text"
                      value={item.label}
                      disabled={!canWrite}
                      placeholder="Menu Label"
                      onChange={(e) => {
                        const next = [...form.headerNavItems];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setForm({ ...form, headerNavItems: next });
                      }}
                      className={INPUT_CLS}
                    />
                  </div>

                  <div className="md:col-span-4">
                    {item.kind === "link" ? (
                      <input
                        type="text"
                        value={item.href}
                        disabled={!canWrite}
                        placeholder="/path"
                        onChange={(e) => {
                          const next = [...form.headerNavItems];
                          next[idx] = { ...next[idx], href: e.target.value };
                          setForm({ ...form, headerNavItems: next });
                        }}
                        className={`${INPUT_CLS} font-mono text-xs`}
                      />
                    ) : (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2.5 text-xs font-semibold text-[#0f4c81]">
                        {item.kind === "regions"
                          ? "Interactive Dropdown: Trekking Regions"
                          : item.kind === "activities"
                            ? "Interactive Dropdown: Activities & Categories"
                            : item.kind === "company"
                              ? "Interactive Dropdown: Company Pages"
                              : "Interactive Dropdown: Travel Info Pages"}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <select
                      value={item.slot}
                      disabled={!canWrite}
                      onChange={(e) => {
                        const next = [...form.headerNavItems];
                        next[idx] = {
                          ...next[idx],
                          slot: e.target.value as "main" | "utility",
                        };
                        setForm({ ...form, headerNavItems: next });
                      }}
                      className={INPUT_CLS}
                    >
                      <option value="main">Main Nav</option>
                      <option value="utility">Right Utility</option>
                    </select>
                  </div>

                  {canWrite && (
                    <div className="md:col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = [...form.headerNavItems];
                          const [moved] = next.splice(idx, 1);
                          next.splice(idx - 1, 0, moved);
                          setForm({ ...form, headerNavItems: next });
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === form.headerNavItems.length - 1}
                        onClick={() => {
                          const next = [...form.headerNavItems];
                          const [moved] = next.splice(idx, 1);
                          next.splice(idx + 1, 0, moved);
                          setForm({ ...form, headerNavItems: next });
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      {item.kind === "link" && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              headerNavItems: form.headerNavItems.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete link"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </form>
      )}

      {/* TAB 4: WELCOME & ABOUT US */}
      {tab === "about" && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="font-heading text-xl font-bold text-[#1c1917]">
                Welcome &amp; About Us Section
              </h2>
              <p className="text-xs text-[#57534d]">
                Edit the story, photos, experience badge, key highlights, statistics, and action buttons shown below Most Selling Trips.
              </p>
            </div>

            <ToggleRow
              label="Enable Welcome & About Us Section"
              hint="Show or hide the Welcome & About Us section directly below Most Selling Trips."
              checked={form.aboutEnabled}
              onChange={(v) => setForm({ ...form, aboutEnabled: v })}
              disabled={!canWrite}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={LABEL_CLS}>Eyebrow Label</label>
                <input
                  type="text"
                  value={form.aboutEyebrow}
                  onChange={(e) =>
                    setForm({ ...form, aboutEyebrow: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Section Heading</label>
                <input
                  type="text"
                  value={form.aboutTitle}
                  onChange={(e) =>
                    setForm({ ...form, aboutTitle: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div className="md:col-span-2">
                <label className={LABEL_CLS}>Welcome Lead Paragraph</label>
                <textarea
                  rows={2}
                  value={form.aboutLead}
                  onChange={(e) =>
                    setForm({ ...form, aboutLead: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div className="md:col-span-2">
                <label className={LABEL_CLS}>About Story Paragraph</label>
                <textarea
                  rows={3}
                  value={form.aboutBody}
                  onChange={(e) =>
                    setForm({ ...form, aboutBody: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
            </div>

            {/* Images & Badge */}
            <div className="grid gap-5 md:grid-cols-2 border-t border-slate-100 pt-5">
              <div className="space-y-2">
                <label className={LABEL_CLS}>Primary Feature Photo</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={form.aboutMainImage}
                    onChange={(e) =>
                      setForm({ ...form, aboutMainImage: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1c1917] hover:border-[#104b87] cursor-pointer shrink-0">
                    {uploadingField === "aboutMainImage" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={!canWrite || uploadingField !== null}
                      onChange={(e) =>
                        handleImageUpload(
                          "aboutMainImage",
                          "about",
                          e.target.files?.[0]
                        )
                      }
                    />
                  </label>
                </div>
                {form.aboutMainImage && (
                  <div className="pt-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.aboutMainImage}
                      alt="Welcome & About feature preview"
                      className="h-28 w-full object-cover rounded-[8px] border border-slate-200"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLS}>Secondary Inset Photo</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={form.aboutSecondaryImage}
                    onChange={(e) =>
                      setForm({ ...form, aboutSecondaryImage: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1c1917] hover:border-[#104b87] cursor-pointer shrink-0">
                    {uploadingField === "aboutSecondaryImage" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={!canWrite || uploadingField !== null}
                      onChange={(e) =>
                        handleImageUpload(
                          "aboutSecondaryImage",
                          "about",
                          e.target.files?.[0]
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className={LABEL_CLS}>Floating Badge Value</label>
                <input
                  type="text"
                  placeholder="e.g. 15+"
                  value={form.aboutBadgeValue}
                  onChange={(e) =>
                    setForm({ ...form, aboutBadgeValue: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>

              <div>
                <label className={LABEL_CLS}>Floating Badge Label</label>
                <input
                  type="text"
                  placeholder="e.g. Years in the Himalaya"
                  value={form.aboutBadgeLabel}
                  onChange={(e) =>
                    setForm({ ...form, aboutBadgeLabel: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
            </div>

            {/* Highlights List */}
            <div className="space-y-3 border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between">
                <label className={LABEL_CLS}>Key Highlights Checklist</label>
                {canWrite && form.aboutHighlights.length < 8 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        aboutHighlights: [
                          ...form.aboutHighlights,
                          "New Highlight",
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0f4c81] hover:bg-[#0a355f] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Highlight</span>
                  </button>
                )}
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {form.aboutHighlights.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item}
                      disabled={!canWrite}
                      onChange={(e) => {
                        const next = [...form.aboutHighlights];
                        next[idx] = e.target.value;
                        setForm({ ...form, aboutHighlights: next });
                      }}
                      className={INPUT_CLS}
                    />
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            aboutHighlights: form.aboutHighlights.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        title="Remove highlight"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Key Stats Strip */}
            <div className="space-y-3 border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between">
                <label className={LABEL_CLS}>Statistics Strip (Up to 4)</label>
                {canWrite && form.aboutStats.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        aboutStats: [
                          ...form.aboutStats,
                          { value: "100%", label: "Safety Record" },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0f4c81] hover:bg-[#0a355f] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Stat</span>
                  </button>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {form.aboutStats.map((stat, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase text-slate-500">
                        Stat #{idx + 1}
                      </span>
                      {canWrite && form.aboutStats.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              aboutStats: form.aboutStats.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="text-rose-600 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Value (e.g. 15+)"
                      value={stat.value}
                      disabled={!canWrite}
                      onChange={(e) => {
                        const next = [...form.aboutStats];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setForm({ ...form, aboutStats: next });
                      }}
                      className={INPUT_CLS}
                    />
                    <input
                      type="text"
                      placeholder="Label (e.g. Years Experience)"
                      value={stat.label}
                      disabled={!canWrite}
                      onChange={(e) => {
                        const next = [...form.aboutStats];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setForm({ ...form, aboutStats: next });
                      }}
                      className={INPUT_CLS}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* CTAs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-100 pt-5">
              <div>
                <label className={LABEL_CLS}>Primary CTA Label</label>
                <input
                  type="text"
                  value={form.aboutCtaLabel}
                  onChange={(e) =>
                    setForm({ ...form, aboutCtaLabel: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Primary CTA Link</label>
                <input
                  type="text"
                  value={form.aboutCtaHref}
                  onChange={(e) =>
                    setForm({ ...form, aboutCtaHref: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Secondary CTA Label</label>
                <input
                  type="text"
                  value={form.aboutSecondaryCtaLabel}
                  onChange={(e) =>
                    setForm({ ...form, aboutSecondaryCtaLabel: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Secondary CTA Link</label>
                <input
                  type="text"
                  value={form.aboutSecondaryCtaHref}
                  onChange={(e) =>
                    setForm({ ...form, aboutSecondaryCtaHref: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 5: REGIONS SLIDER */}
      {tab === "regions" && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-heading text-xl font-bold text-[#1c1917]">
                  Trekking Regions Slider
                </h2>
                <p className="text-xs text-[#57534d]">
                  Control the dynamic database-driven regions carousel displayed directly below Welcome &amp; About Us.
                </p>
              </div>
              <Link
                href="/admin/taxonomy"
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#1c1917] hover:border-[#0f4c81] hover:text-[#0f4c81] transition-colors shrink-0"
              >
                <span>Manage Regions in Taxonomy</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <ToggleRow
                label="Enable Regions Slider Section"
                hint="Show or hide the Trekking Regions slider below Welcome & About Us."
                checked={form.regionsEnabled}
                onChange={(v) => setForm({ ...form, regionsEnabled: v })}
                disabled={!canWrite}
              />
              <ToggleRow
                label="Auto-Advance Region Slides"
                hint="Automatically rotate region cards every few seconds when idle (pauses on hover)."
                checked={form.regionsAutoPlay}
                onChange={(v) => setForm({ ...form, regionsAutoPlay: v })}
                disabled={!canWrite}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={LABEL_CLS}>Section Eyebrow</label>
                <input
                  type="text"
                  value={form.regionsEyebrow}
                  onChange={(e) =>
                    setForm({ ...form, regionsEyebrow: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Section Title</label>
                <input
                  type="text"
                  value={form.regionsTitle}
                  onChange={(e) =>
                    setForm({ ...form, regionsTitle: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div className="md:col-span-2">
                <label className={LABEL_CLS}>Section Subtitle</label>
                <input
                  type="text"
                  value={form.regionsSubtitle}
                  onChange={(e) =>
                    setForm({ ...form, regionsSubtitle: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Explore Button Label</label>
                <input
                  type="text"
                  value={form.regionsCtaLabel}
                  onChange={(e) =>
                    setForm({ ...form, regionsCtaLabel: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Explore Button Link</label>
                <input
                  type="text"
                  value={form.regionsCtaHref}
                  onChange={(e) =>
                    setForm({ ...form, regionsCtaHref: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
            </div>

            {/* Region Order & Selection Manager */}
            <div className="grid gap-6 lg:grid-cols-12 pt-2 border-t border-slate-100">
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#1c1917]">
                      Active Slider Regions (
                      {selectedSliderRegions.length === 0
                        ? activeDbRegions.length
                        : selectedSliderRegions.length}
                      )
                    </h3>
                    <p className="text-xs text-[#57534d]">
                      {selectedSliderRegions.length === 0
                        ? "Auto-showing all active regions from the database in taxonomy order."
                        : "Custom region selection & order active. Displayed in exact order below."}
                    </p>
                  </div>
                  {selectedSliderRegions.length === 0 &&
                  activeDbRegions.length > 0 &&
                  canWrite ? (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          regionsSelectedIds: activeDbRegions.map((r) => r.id),
                        })
                      }
                      className="text-xs font-semibold text-[#0f4c81] hover:underline cursor-pointer shrink-0"
                    >
                      Customize Order
                    </button>
                  ) : (
                    selectedSliderRegions.length > 0 &&
                    canWrite && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, regionsSelectedIds: [] })
                        }
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer shrink-0"
                      >
                        Reset to All Active Regions
                      </button>
                    )
                  )}
                </div>

                {selectedSliderRegions.length === 0 ? (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    {activeDbRegions.length === 0 ? (
                      <p className="p-3 text-center text-xs text-slate-500">
                        No active regions found in database yet. Create regions in{" "}
                        <Link
                          href="/admin/taxonomy"
                          className="font-semibold text-[#0f4c81] underline"
                        >
                          Taxonomy Manager
                        </Link>
                        .
                      </p>
                    ) : (
                      activeDbRegions.map((reg, idx) => (
                        <div
                          key={reg.id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-white p-2"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-bold text-slate-700">
                              {idx + 1}
                            </span>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={reg.heroImage}
                              alt={reg.name}
                              className="h-9 w-12 rounded-md object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#1c1917] truncate">
                                {reg.name}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {reg.countrySlug.toUpperCase()} · /{reg.slug}
                              </div>
                            </div>
                          </div>
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#0f4c81] shrink-0">
                            Auto
                          </span>
                        </div>
                      ))
                    )}
                    <p className="px-1 pt-1 text-[11px] text-slate-500">
                      Any new active region added in{" "}
                      <Link
                        href="/admin/taxonomy"
                        target="_blank"
                        className="font-semibold text-[#0f4c81] hover:underline"
                      >
                        Taxonomy
                      </Link>{" "}
                      appears here automatically unless you pin a custom order.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedSliderRegions.map((reg, idx) => (
                      <div
                        key={reg.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-bold text-slate-700">
                            {idx + 1}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={reg.heroImage}
                            alt={reg.name}
                            className="h-10 w-14 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#1c1917] truncate">
                              {reg.name}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {reg.countrySlug.toUpperCase()} · /{reg.slug}
                            </div>
                          </div>
                        </div>
                        {canWrite && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveRegionInSlider(idx, -1)}
                              disabled={idx === 0}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveRegionInSlider(idx, 1)}
                              disabled={
                                idx === selectedSliderRegions.length - 1
                              }
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRegionFromSlider(reg.id)}
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-[#1c1917]">
                    Add Regions from Database
                  </h3>
                  <div className="relative mt-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search active database regions..."
                      value={regionQuery}
                      onChange={(e) => setRegionQuery(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-[#104b87] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {availableRegionsToAdd.map((reg) => (
                    <div
                      key={reg.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={reg.heroImage}
                          alt={reg.name}
                          className="h-10 w-14 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#1c1917] truncate">
                            {reg.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {reg.countrySlug.toUpperCase()} · /{reg.slug}
                          </div>
                        </div>
                      </div>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => addRegionToSlider(reg.id)}
                          disabled={form.regionsSelectedIds.length >= 24}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#104b87] hover:bg-[#0a355f] px-3 py-1.5 text-xs font-semibold text-white shrink-0 cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add</span>
                        </button>
                      )}
                    </div>
                  ))}
                  {availableRegionsToAdd.length === 0 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                      All matching active database regions are already included.
                      To add new regions or upload region photos, open{" "}
                      <Link
                        href="/admin/taxonomy"
                        target="_blank"
                        className="font-semibold text-[#0f4c81] hover:underline"
                      >
                        Taxonomy Manager
                      </Link>
                      .
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 6: REVIEWS (ADMIN TRAVELER REVIEWS + GOOGLE REVIEWS) */}
      {tab === "reviews" && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="font-heading text-xl font-bold text-[#1c1917]">
                Reviews Section (Admin &amp; Google)
              </h2>
              <p className="text-xs text-[#57534d]">
                Displayed directly below the Trekking Regions slider in two side-by-side panels: curated traveler reviews on the left and Google Reviews on the right.
              </p>
            </div>

            <ToggleRow
              label="Enable Reviews Section"
              hint="Show or hide the two-column Reviews row below the Trekking Regions slider."
              checked={form.reviewsEnabled}
              onChange={(v) => setForm({ ...form, reviewsEnabled: v })}
              disabled={!canWrite}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={LABEL_CLS}>Section Eyebrow</label>
                <input
                  type="text"
                  value={form.reviewsEyebrow}
                  onChange={(e) =>
                    setForm({ ...form, reviewsEyebrow: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Section Heading</label>
                <input
                  type="text"
                  value={form.reviewsTitle}
                  onChange={(e) =>
                    setForm({ ...form, reviewsTitle: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
              <div className="md:col-span-2">
                <label className={LABEL_CLS}>Section Subtitle</label>
                <input
                  type="text"
                  value={form.reviewsSubtitle}
                  onChange={(e) =>
                    setForm({ ...form, reviewsSubtitle: e.target.value })
                  }
                  className={INPUT_CLS}
                  disabled={!canWrite}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            {/* LEFT PANEL MANAGER: ADMIN-ENTERED TRAVELER REVIEWS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-heading text-lg font-bold text-[#1c1917]">
                    Left Panel — Traveler Reviews ({form.reviewsAdminItems.length})
                  </h3>
                  <p className="text-xs text-[#57534d]">
                    Add, edit, reorder, or hide guest reviews entered directly from Admin.
                  </p>
                </div>
                {canWrite && form.reviewsAdminItems.length < 20 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextItem: HomepageReviewItemDTO = {
                        id: `adm-rev-${Date.now().toString(36)}`,
                        authorName: "New Traveler",
                        authorOrigin: "Paris, France",
                        tripName: "Everest Base Camp Trek",
                        rating: 5,
                        title: "Unforgettable mountain experience",
                        comment: "Share verified traveler feedback here...",
                        dateLabel: "Nov 2026",
                        verified: true,
                        visible: true,
                      };
                      setForm({
                        ...form,
                        reviewsAdminItems: [nextItem, ...form.reviewsAdminItems],
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] hover:bg-[#0a355f] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Review</span>
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLS}>Panel Title</label>
                  <input
                    type="text"
                    value={form.reviewsAdminTitle}
                    onChange={(e) =>
                      setForm({ ...form, reviewsAdminTitle: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Panel Subtitle</label>
                  <input
                    type="text"
                    value={form.reviewsAdminSubtitle}
                    onChange={(e) =>
                      setForm({ ...form, reviewsAdminSubtitle: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
              </div>

              <div className="space-y-3 max-h-[34rem] overflow-y-auto pr-1">
                {form.reviewsAdminItems.map((rev, idx) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rev.visible}
                            disabled={!canWrite}
                            onChange={(e) => {
                              const next = [...form.reviewsAdminItems];
                              next[idx] = {
                                ...next[idx],
                                visible: e.target.checked,
                              };
                              setForm({ ...form, reviewsAdminItems: next });
                            }}
                            className="h-4 w-4 rounded border-slate-300 text-[#0f4c81]"
                          />
                          <span>Visible</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rev.verified}
                            disabled={!canWrite}
                            onChange={(e) => {
                              const next = [...form.reviewsAdminItems];
                              next[idx] = {
                                ...next[idx],
                                verified: e.target.checked,
                              };
                              setForm({ ...form, reviewsAdminItems: next });
                            }}
                            className="h-4 w-4 rounded border-slate-300 text-[#0f4c81]"
                          />
                          <span>Verified Guest</span>
                        </label>
                      </div>

                      {canWrite && (
                        <ReviewOrderButtons
                          index={idx}
                          total={form.reviewsAdminItems.length}
                          onMove={(delta) => {
                            const target = idx + delta;
                            if (
                              target < 0 ||
                              target >= form.reviewsAdminItems.length
                            ) {
                              return;
                            }
                            const copy = [...form.reviewsAdminItems];
                            const [moved] = copy.splice(idx, 1);
                            copy.splice(target, 0, moved);
                            setForm({ ...form, reviewsAdminItems: copy });
                          }}
                          onRemove={() =>
                            setForm({
                              ...form,
                              reviewsAdminItems: form.reviewsAdminItems.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                        />
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Author Name"
                        value={rev.authorName}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.reviewsAdminItems];
                          next[idx] = {
                            ...next[idx],
                            authorName: e.target.value,
                          };
                          setForm({ ...form, reviewsAdminItems: next });
                        }}
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        placeholder="City, Country"
                        value={rev.authorOrigin}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.reviewsAdminItems];
                          next[idx] = {
                            ...next[idx],
                            authorOrigin: e.target.value,
                          };
                          setForm({ ...form, reviewsAdminItems: next });
                        }}
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        placeholder="Trek / Trip Name"
                        value={rev.tripName}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.reviewsAdminItems];
                          next[idx] = {
                            ...next[idx],
                            tripName: e.target.value,
                          };
                          setForm({ ...form, reviewsAdminItems: next });
                        }}
                        className={INPUT_CLS}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={rev.rating}
                          disabled={!canWrite}
                          onChange={(e) => {
                            const next = [...form.reviewsAdminItems];
                            next[idx] = {
                              ...next[idx],
                              rating: Number(e.target.value),
                            };
                            setForm({ ...form, reviewsAdminItems: next });
                          }}
                          className={INPUT_CLS}
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? "Star" : "Stars"}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Date (e.g. Oct 2026)"
                          value={rev.dateLabel}
                          disabled={!canWrite}
                          onChange={(e) => {
                            const next = [...form.reviewsAdminItems];
                            next[idx] = {
                              ...next[idx],
                              dateLabel: e.target.value,
                            };
                            setForm({ ...form, reviewsAdminItems: next });
                          }}
                          className={INPUT_CLS}
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Short Review Headline"
                        value={rev.title}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.reviewsAdminItems];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setForm({ ...form, reviewsAdminItems: next });
                        }}
                        className={`${INPUT_CLS} sm:col-span-2`}
                      />
                      <textarea
                        rows={2}
                        placeholder="Guest review text..."
                        value={rev.comment}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.reviewsAdminItems];
                          next[idx] = { ...next[idx], comment: e.target.value };
                          setForm({ ...form, reviewsAdminItems: next });
                        }}
                        className={`${INPUT_CLS} sm:col-span-2`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT PANEL MANAGER: GOOGLE REVIEWS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-heading text-lg font-bold text-[#1c1917]">
                    Right Panel — Google Reviews ({form.googleReviewsItems.length})
                  </h3>
                  <p className="text-xs text-[#57534d]">
                    Auto-syncs live when Google Place ID + GOOGLE_PLACES_API_KEY are configured, or shows curated Google reviews below.
                  </p>
                </div>
                {canWrite && form.googleReviewsItems.length < 20 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextGoogle: GoogleReviewItemDTO = {
                        id: `goog-rev-${Date.now().toString(36)}`,
                        authorName: "Google Reviewer",
                        authorPhotoUrl: null,
                        rating: 5,
                        comment: "Add verified Google review quote...",
                        relativeTime: "2 weeks ago",
                      };
                      setForm({
                        ...form,
                        googleReviewsItems: [
                          nextGoogle,
                          ...form.googleReviewsItems,
                        ],
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] hover:bg-[#0a355f] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Google Review</span>
                  </button>
                )}
              </div>

              <ToggleRow
                label="Show Google Reviews Panel"
                hint="Display the Google Reviews card beside Traveler Reviews in the same row."
                checked={form.googleReviewsEnabled}
                onChange={(v) => setForm({ ...form, googleReviewsEnabled: v })}
                disabled={!canWrite}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLS}>Panel Title</label>
                  <input
                    type="text"
                    value={form.googleReviewsTitle}
                    onChange={(e) =>
                      setForm({ ...form, googleReviewsTitle: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Google Business Name</label>
                  <input
                    type="text"
                    value={form.googleReviewsBusinessName}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        googleReviewsBusinessName: e.target.value,
                      })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Google Place ID (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. ChIJ..."
                    value={form.googleReviewsPlaceId ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        googleReviewsPlaceId: e.target.value || null,
                      })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Set GOOGLE_PLACES_API_KEY in .env to auto-fetch live reviews for this Place ID.
                  </p>
                </div>
                <div>
                  <label className={LABEL_CLS}>Google Maps / Review URL</label>
                  <input
                    type="text"
                    value={form.googleReviewsUrl}
                    onChange={(e) =>
                      setForm({ ...form, googleReviewsUrl: e.target.value })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Overall Rating (1.0–5.0)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    value={form.googleReviewsRating}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        googleReviewsRating: Math.min(
                          5,
                          Math.max(1, Number(e.target.value) || 4.9)
                        ),
                      })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Total Google Review Count</label>
                  <input
                    type="number"
                    min={0}
                    max={1000000}
                    value={form.googleReviewsTotalCount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        googleReviewsTotalCount: Math.max(
                          0,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className={INPUT_CLS}
                    disabled={!canWrite}
                  />
                </div>
              </div>

              <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
                {form.googleReviewsItems.map((rev, idx) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Google Review #{idx + 1}
                      </span>
                      {canWrite && (
                        <ReviewOrderButtons
                          index={idx}
                          total={form.googleReviewsItems.length}
                          onMove={(delta) => {
                            const target = idx + delta;
                            if (
                              target < 0 ||
                              target >= form.googleReviewsItems.length
                            ) {
                              return;
                            }
                            const copy = [...form.googleReviewsItems];
                            const [moved] = copy.splice(idx, 1);
                            copy.splice(target, 0, moved);
                            setForm({ ...form, googleReviewsItems: copy });
                          }}
                          onRemove={() =>
                            setForm({
                              ...form,
                              googleReviewsItems:
                                form.googleReviewsItems.filter(
                                  (_, i) => i !== idx
                                ),
                            })
                          }
                        />
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        placeholder="Reviewer Name"
                        value={rev.authorName}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.googleReviewsItems];
                          next[idx] = {
                            ...next[idx],
                            authorName: e.target.value,
                          };
                          setForm({ ...form, googleReviewsItems: next });
                        }}
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        placeholder="e.g. 3 weeks ago"
                        value={rev.relativeTime}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.googleReviewsItems];
                          next[idx] = {
                            ...next[idx],
                            relativeTime: e.target.value,
                          };
                          setForm({ ...form, googleReviewsItems: next });
                        }}
                        className={INPUT_CLS}
                      />
                      <select
                        value={rev.rating}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.googleReviewsItems];
                          next[idx] = {
                            ...next[idx],
                            rating: Number(e.target.value),
                          };
                          setForm({ ...form, googleReviewsItems: next });
                        }}
                        className={INPUT_CLS}
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? "Star" : "Stars"}
                          </option>
                        ))}
                      </select>
                      <textarea
                        rows={2}
                        placeholder="Google review comment..."
                        value={rev.comment}
                        disabled={!canWrite}
                        onChange={(e) => {
                          const next = [...form.googleReviewsItems];
                          next[idx] = { ...next[idx], comment: e.target.value };
                          setForm({ ...form, googleReviewsItems: next });
                        }}
                        className={`${INPUT_CLS} sm:col-span-3`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </form>
      )}
    </AdminShell>
  );
}

function ReviewOrderButtons({
  index,
  total,
  onMove,
  onRemove,
}: {
  index: number;
  total: number;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={index === 0}
        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
        title="Move up"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={index === total - 1}
        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
        title="Move down"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
        title="Delete review"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
