"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Backpack,
  BedDouble,
  BookOpen,
  Bus,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Expand,
  FileText,
  Footprints,
  Gauge,
  Globe,
  HelpCircle,
  Images,
  Info,
  Map as MapIcon,
  MapPin,
  MessageSquareQuote,
  Mountain,
  PenLine,
  Plane,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Users,
  Utensils,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BookingPanel } from "@/components/destinations/BookingPanel";
import { ElevationProfile } from "@/components/destinations/ElevationProfile";
import { WriteReviewModal } from "@/components/destinations/WriteReviewModal";
import {
  AstadalCompassWatermark,
  BoudhanathWatermark,
  ChortenTrailWatermark,
  EndlessKnotEmblem,
  KalashaRosetteWatermark,
  LotusDiamondBullet,
  MandalaLotusWatermark,
  NewariArchWatermark,
  NewariHeritageBorder,
  NewariLatticeWatermark,
  PagodaHimalayaWatermark,
  PrayerWheelRidgeWatermark,
} from "@/components/destinations/NepaliHeritageArt";
import { TripCard } from "@/components/destinations/TripCard";
import { TripWeatherWidget } from "@/components/destinations/TripWeatherWidget";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import { CATEGORIES, REGIONS } from "@/data/trips";
import type {
  TripCustomSectionDTO,
  TripDTO,
  TripServiceIconKey,
} from "@/lib/types";
import {
  formatDisplayPricesInline,
  resolveDisplayPrices,
  scaleCurrencyPrice,
} from "@/lib/booking";
import { trackViewTrip } from "@/lib/analytics";
import {
  formatPriceTierLabel,
  formatSeasonRange,
  resolveTripWeatherLocation,
} from "@/lib/weather-locations";

function GuideTopicIcon({
  title,
  className = "h-4 w-4",
}: {
  title: string;
  className?: string;
}) {
  const lower = title.toLowerCase();
  if (/fitness|training|difficulty|prep/.test(lower)) {
    return <Gauge className={className} />;
  }
  if (/season|weather|time|month|climate/.test(lower)) {
    return <Sun className={className} />;
  }
  if (/accommodat|teahouse|lodge|hotel|stay/.test(lower)) {
    return <BedDouble className={className} />;
  }
  if (/food|meal|water|drink|diet/.test(lower)) {
    return <Utensils className={className} />;
  }
  if (/flight|lukla|baggage|delay|transport/.test(lower)) {
    return <Plane className={className} />;
  }
  if (/permit|document|visa|insurance|paper/.test(lower)) {
    return <FileText className={className} />;
  }
  if (/altitude|acclimat|ams|elevation|sickness/.test(lower)) {
    return <Mountain className={className} />;
  }
  if (/safety|guide|emergency|rescue|support/.test(lower)) {
    return <ShieldCheck className={className} />;
  }
  if (/pack|gear|equip|cloth|boot/.test(lower)) {
    return <Backpack className={className} />;
  }
  return <Compass className={className} />;
}

function ServiceGroupIcon({
  icon,
  className = "h-3.5 w-3.5",
}: {
  icon: TripServiceIconKey;
  className?: string;
}) {
  switch (icon) {
    case "accommodation":
      return <BedDouble className={className} />;
    case "meals":
      return <Utensils className={className} />;
    case "transport":
      return <Bus className={className} />;
    case "guide":
      return <Users className={className} />;
    case "equipment":
      return <Mountain className={className} />;
    case "permits":
      return <FileText className={className} />;
    case "support":
      return <ShieldCheck className={className} />;
    default:
      return <Info className={className} />;
  }
}

function formatSlugLabel(slug: string, kind: "region" | "category"): string {
  if (kind === "region") {
    const found = REGIONS.find((r) => r.id === slug);
    if (found) return found.label;
  } else {
    const found = CATEGORIES.find((c) => c.id === slug);
    if (found) return found.label;
  }
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatStageLabel(day: string, unit: string): string {
  const trimmed = day.trim();
  if (/^(day|stage)\b/i.test(trimmed)) return trimmed;
  return `${unit} ${trimmed}`;
}

function formatPaddedStageLabel(day: string, unit: string): string {
  const trimmed = day.trim();
  const numMatch = /^(?:(?:day|stage)\s+)?(\d+)$/i.exec(trimmed);
  if (numMatch) {
    return `${unit} ${numMatch[1].padStart(2, "0")}`;
  }
  if (/^(day|stage)\b/i.test(trimmed)) return trimmed;
  return `${unit} ${trimmed}`;
}

function formatShortDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function departureStatusStyle(status: string): string {
  switch (status) {
    case "GUARANTEED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "LIMITED":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "SOLD_OUT":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "CANCELLED":
      return "bg-slate-100 text-slate-500 border-slate-200";
    default:
      return "bg-sky-50 text-[var(--brand-primary)] border-sky-200";
  }
}

function splitHighlight(text: string): { title: string | null; body: string } {
  const colonIdx = text.indexOf(":");
  if (colonIdx > 0 && colonIdx <= 60) {
    const title = text.slice(0, colonIdx).trim();
    const body = text.slice(colonIdx + 1).trim();
    if (title && body) return { title, body };
  }
  return { title: null, body: text };
}

function renderInlineEmphasis(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderTextBlockLines(lines: string[], key: number | string) {
  const allBullets =
    lines.length > 0 &&
    lines.every((l) => l.startsWith("- ") || l.startsWith("• "));

  if (allBullets) {
    return (
      <ul key={key} className="space-y-2 pl-1">
        {lines.map((line, lIdx) => (
          <li
            key={lIdx}
            className="flex items-start gap-2.5 text-[16px] sm:text-[16.5px] leading-relaxed text-slate-600"
          >
            <span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)] shrink-0" />
            <span>{renderInlineEmphasis(line.replace(/^[-•]\s+/, ""))}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <p
      key={key}
      className="text-[16px] sm:text-[16.5px] leading-[1.75] text-slate-600 whitespace-pre-line"
    >
      {renderInlineEmphasis(lines.join("\n"))}
    </p>
  );
}

function renderFormattedRichText(content: string) {
  const blocks = content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-2.5">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length === 0) return null;

        const first = lines[0];
        if (first.startsWith("## ") || first.startsWith("### ")) {
          const isH5 = first.startsWith("### ");
          const headingText = first.slice(isH5 ? 4 : 3).trim();
          const restLines = lines.slice(1);
          const headingEl = isH5 ? (
            <h5
              key={`${bIdx}-h`}
              className="font-heading text-[15.5px] font-semibold text-slate-900 leading-snug pt-1.5 first:pt-0"
            >
              {renderInlineEmphasis(headingText)}
            </h5>
          ) : (
            <h4
              key={`${bIdx}-h`}
              className="font-heading text-[16.5px] sm:text-[17px] font-bold text-[var(--brand-primary)] leading-snug pt-2 first:pt-0 tracking-tight"
            >
              {renderInlineEmphasis(headingText)}
            </h4>
          );

          if (restLines.length === 0) return headingEl;
          return (
            <div key={bIdx} className="space-y-1.5">
              {headingEl}
              {renderTextBlockLines(restLines, `${bIdx}-body`)}
            </div>
          );
        }

        return renderTextBlockLines(lines, bIdx);
      })}
    </div>
  );
}

function renderCustomSection(sec: TripCustomSectionDTO) {
  if (sec.style === "callout") {
    return (
      <div
        key={sec.id}
        className="rounded-[8px] border border-[var(--brand-primary)]/15 bg-[var(--brand-primary)]/[0.045] p-4 sm:p-5 space-y-2.5"
      >
        <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--brand-primary)]/10">
          <Info className="h-4 w-4 text-[var(--brand-primary)] shrink-0" />
          <h3 className="font-heading text-[13.5px] font-semibold text-slate-900 leading-snug">
            {sec.title}
          </h3>
        </div>
        {renderFormattedRichText(sec.content)}
      </div>
    );
  }

  if (sec.style === "note") {
    return (
      <div
        key={sec.id}
        className="rounded-[8px] border border-[var(--brand-primary)]/25 border-l-4 border-l-[var(--brand-primary)] bg-[var(--brand-primary)]/[0.04] p-4 sm:p-5 space-y-2"
      >
        <h3 className="font-heading text-[13.5px] font-semibold text-slate-900 leading-snug">
          {sec.title}
        </h3>
        {renderFormattedRichText(sec.content)}
      </div>
    );
  }

  if (sec.style === "warning") {
    return (
      <div
        key={sec.id}
        className="rounded-[8px] border border-amber-200 bg-amber-50/75 p-4 sm:p-5 space-y-2.5"
      >
        <div className="flex items-center gap-2 pb-2.5 border-b border-amber-200/70">
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
          <h3 className="font-heading text-[13.5px] font-semibold text-slate-900 leading-snug">
            {sec.title}
          </h3>
        </div>
        {renderFormattedRichText(sec.content)}
      </div>
    );
  }

  return (
    <div
      key={sec.id}
      className="rounded-[8px] border border-[#e6dfd3] bg-white p-4 sm:p-5 shadow-2xs space-y-3"
    >
      <div className="pb-3 border-b border-[#ece5d8]">
        <h3 className="font-heading text-[13.5px] font-semibold text-slate-900 leading-snug tracking-tight">
          {sec.title}
        </h3>
      </div>
      {renderFormattedRichText(sec.content)}
    </div>
  );
}

export function TripDetailView({
  trip,
  related,
  whatsappNumber,
  bookingWhatsappNumber,
  contactEmail,
  expertAdviceAvatarUrl,
}: {
  trip: TripDTO;
  related: TripDTO[];
  whatsappNumber?: string;
  bookingWhatsappNumber?: string;
  contactEmail?: string;
  expertAdviceAvatarUrl?: string | null;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [mapLightboxOpen, setMapLightboxOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [activeDayImage, setActiveDayImage] = useState<{
    src: string;
    caption: string;
  } | null>(null);
  const [activeSection, setActiveSection] = useState<string>("overview");
  const [selectedDeparture, setSelectedDeparture] = useState<{
    iso: string;
    nonce: number;
  } | null>(null);
  const [openDays, setOpenDays] = useState<Set<number>>(
    () => new Set(trip.itinerary.map((_, i) => i))
  );
  const [openGuideIds, setOpenGuideIds] = useState<Set<string>>(() => {
    const initial = (trip.customSections ?? [])
      .filter((s) => s.placement === "know_before_you_go")
      .slice(0, 2)
      .map((s) => s.id);
    return new Set(initial);
  });

  useEffect(() => {
    trackViewTrip({
      slug: trip.slug,
      name: trip.name,
      price: trip.price,
      country: trip.country,
      region: trip.region,
    });
  }, [trip.slug, trip.name, trip.price, trip.country, trip.region]);

  const unit = trip.days === 1 ? "Stage" : "Day";

  const allPhotos = useMemo(
    () =>
      Array.from(
        new Set([trip.image, ...(trip.gallery ?? [])].filter(Boolean))
      ),
    [trip.image, trip.gallery]
  );

  const profile = useMemo(
    () =>
      trip.itinerary.map((d) => ({
        label: d.title,
        sub: formatStageLabel(d.day, unit),
        altitude: d.altitude,
      })),
    [trip.itinerary, unit]
  );

  const avgRating = useMemo(() => {
    if (trip.reviews.length === 0) return null;
    const sum = trip.reviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / trip.reviews.length;
  }, [trip.reviews]);

  const overviewCustomSections = useMemo(
    () =>
      (trip.customSections ?? []).filter((s) => s.placement === "overview"),
    [trip.customSections]
  );

  const itineraryCustomSections = useMemo(
    () =>
      (trip.customSections ?? []).filter((s) => s.placement === "itinerary"),
    [trip.customSections]
  );

  const bottomCustomSections = useMemo(
    () => (trip.customSections ?? []).filter((s) => s.placement === "bottom"),
    [trip.customSections]
  );

  const knowBeforeYouGoSections = useMemo(
    () =>
      (trip.customSections ?? []).filter(
        (s) => s.placement === "know_before_you_go"
      ),
    [trip.customSections]
  );

  const allGuidesOpen =
    knowBeforeYouGoSections.length > 0 &&
    knowBeforeYouGoSections.every((s) => openGuideIds.has(s.id));

  const toggleGuide = (id: string) => {
    setOpenGuideIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllGuides = () => {
    if (allGuidesOpen) {
      setOpenGuideIds(new Set());
    } else {
      setOpenGuideIds(new Set(knowBeforeYouGoSections.map((s) => s.id)));
    }
  };

  const sections = useMemo(() => {
    const list: {
      id: string;
      label: string;
      icon: typeof BookOpen;
    }[] = [{ id: "overview", label: "Overview", icon: BookOpen }];
    if (trip.highlights.length > 0) {
      list.push({ id: "highlights", label: "Highlights", icon: Sparkles });
    }
    if (trip.itinerary.length > 0) {
      list.push({ id: "itinerary", label: "Itinerary", icon: Clock });
    }
    if (trip.includeGroups.length > 0 || trip.includes.length > 0) {
      list.push({ id: "includes", label: "Includes", icon: CheckCircle2 });
    }
    if (trip.excludeGroups.length > 0 || trip.excludes.length > 0) {
      list.push({ id: "excludes", label: "Excludes", icon: XCircle });
    }
    list.push({ id: "cost", label: "Cost", icon: Wallet });
    if (Boolean(trip.mapImage) || profile.length > 1) {
      list.push({ id: "map", label: "Map", icon: MapIcon });
    }
    if (knowBeforeYouGoSections.length > 0) {
      list.push({
        id: "trekking-guide",
        label: "Trekking Guide",
        icon: ShieldCheck,
      });
    }
    if (trip.gearList.length > 0 || bottomCustomSections.length > 0) {
      list.push({ id: "packing-list", label: "Packing", icon: Backpack });
    }
    if (trip.faqs.length > 0) {
      list.push({ id: "faqs", label: "FAQs", icon: HelpCircle });
    }
    list.push({
      id: "reviews",
      label: "Reviews",
      icon: MessageSquareQuote,
    });
    return list;
  }, [
    trip.highlights.length,
    trip.itinerary.length,
    trip.includeGroups.length,
    trip.includes.length,
    trip.excludeGroups.length,
    trip.excludes.length,
    trip.mapImage,
    profile.length,
    knowBeforeYouGoSections.length,
    trip.gearList.length,
    bottomCustomSections.length,
    trip.faqs.length,
  ]);

  useEffect(() => {
    if (typeof window === "undefined" || sections.length === 0) return;

    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      {
        rootMargin: "-56px 0px -65% 0px",
        threshold: 0.05,
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    if (lightboxIndex === null && !mapLightboxOpen && !activeDayImage) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
        setMapLightboxOpen(false);
        setActiveDayImage(null);
        return;
      }
      if (lightboxIndex !== null && allPhotos.length > 1) {
        if (e.key === "ArrowLeft") {
          setLightboxIndex(
            (lightboxIndex - 1 + allPhotos.length) % allPhotos.length
          );
        } else if (e.key === "ArrowRight") {
          setLightboxIndex((lightboxIndex + 1) % allPhotos.length);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, mapLightboxOpen, activeDayImage, allPhotos.length]);

  const primaryCategorySlug = trip.categories[0] ?? "trekking";
  const heroExtraCount = Math.max(allPhotos.length - 4, 0);

  const countryLabel =
    trip.country.charAt(0).toUpperCase() + trip.country.slice(1);
  const activityLabel = formatSlugLabel(primaryCategorySlug, "category");
  const accommodationSummary =
    trip.accommodationSummary?.trim() ||
    trip.itinerary.find((d) => d.accommodation?.trim())?.accommodation?.trim() ||
    "Hotel & Mountain Lodges";
  const mealsSummary =
    trip.mealsSummary?.trim() ||
    (trip.days > 1 ? "Breakfast, Lunch & Dinner" : "Meals as per itinerary");
  const transportSummary =
    trip.transportSummary?.trim() || "Private Vehicle & Transfers";
  const startEndSummary =
    trip.start.trim().toLowerCase() === trip.end.trim().toLowerCase()
      ? trip.start
      : `${trip.start} – ${trip.end}`;
  const seasonsSummary = formatSeasonRange(trip.seasonMonths);

  const tripFacts = [
    { icon: Globe, label: "Destination", value: countryLabel },
    {
      icon: Clock,
      label: "Duration",
      value: `${trip.days} ${trip.days === 1 ? "day" : "days"}`,
    },
    { icon: Gauge, label: "Difficulty", value: trip.difficulty },
    { icon: Footprints, label: "Activity", value: activityLabel },
    {
      icon: Mountain,
      label: "Max Altitude",
      value: `${trip.maxAltitude.toLocaleString("en-US")} m`,
    },
    { icon: Users, label: "Group Size", value: `Up to ${trip.groupMax}` },
    { icon: BedDouble, label: "Accommodation", value: accommodationSummary },
    { icon: Utensils, label: "Meals", value: mealsSummary },
    { icon: Bus, label: "Transport", value: transportSummary },
    { icon: MapPin, label: "Start & End Point", value: startEndSummary },
    { icon: Sun, label: "Best Seasons", value: seasonsSummary },
  ];

  const weatherLoc = useMemo(() => resolveTripWeatherLocation(trip), [trip]);

  const allDaysExpanded =
    trip.itinerary.length > 0 && openDays.size >= trip.itinerary.length;

  const toggleDayOpen = (idx: number) => {
    setOpenDays((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const toggleAllDays = () => {
    if (allDaysExpanded) {
      setOpenDays(new Set());
    } else {
      setOpenDays(new Set(trip.itinerary.map((_, i) => i)));
    }
  };

  const jumpToDetailedDay = (idx: number) => {
    setOpenDays((prev) => {
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
    const target = document.getElementById(`detailed-day-${idx}`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const selectScheduledDeparture = (startDateIso: string) => {
    setSelectedDeparture({
      iso: startDateIso.slice(0, 10),
      nonce: Date.now(),
    });
    const bookEl = document.getElementById("book");
    if (bookEl) {
      bookEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f5ef] text-[#1c1917] font-sans">
      {/* 1. COMPACT HEADER + EDITORIAL BENTO PHOTO GALLERY */}
      <section id="gallery-top" className="bg-white py-5 sm:py-6">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-12 space-y-3.5">
          {/* Breadcrumbs + Top Meta */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <nav
              aria-label="Breadcrumb"
              className="text-[11px] font-medium flex flex-wrap items-center gap-2 text-slate-500"
            >
              <Link
                href="/"
                className="hover:text-[var(--brand-primary)] transition-colors"
              >
                Home
              </Link>
              <span className="text-slate-300">/</span>
              <Link
                href="/destinations"
                className="hover:text-[var(--brand-primary)] transition-colors"
              >
                Destinations
              </Link>
              <span className="text-slate-300">/</span>
              <Link
                href={`/destinations/country/${encodeURIComponent(
                  trip.country
                )}`}
                className="hover:text-[var(--brand-primary)] transition-colors"
              >
                {countryLabel}
              </Link>
              <span className="text-slate-300">/</span>
              {trip.region ? (
                <Link
                  href={`/destinations/region/${encodeURIComponent(
                    trip.region
                  )}`}
                  className="text-[var(--brand-primary)] font-semibold hover:underline"
                >
                  {formatSlugLabel(trip.region, "region")}
                </Link>
              ) : (
                <Link
                  href={`/destinations/category/${encodeURIComponent(
                    primaryCategorySlug
                  )}`}
                  className="text-[var(--brand-primary)] font-semibold hover:underline"
                >
                  {activityLabel}
                </Link>
              )}
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              {avgRating !== null && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
                >
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                  <span className="tabular-nums">{avgRating.toFixed(1)}</span>
                  <span className="text-amber-700/80 font-normal">
                    ({trip.reviews.length}{" "}
                    {trip.reviews.length === 1 ? "review" : "reviews"})
                  </span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-2xs hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                <span>All Photos ({allPhotos.length})</span>
              </button>
            </div>
          </div>

          {/* Title & Tagline Row */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--brand-primary)]/[0.08] border border-[var(--brand-primary)]/15 px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--brand-primary)]">
                <MapPin className="h-3 w-3 text-[var(--brand-primary)]" />
                {trip.area}
              </span>
              {trip.badge && (
                <span className="inline-flex items-center rounded-[4px] bg-[var(--brand-primary)] px-2.5 py-0.5 text-[11.5px] font-semibold text-white">
                  {trip.badge}
                </span>
              )}
            </div>

            <h1 className="font-heading text-[28px] sm:text-[36px] font-bold text-slate-900 tracking-tight leading-snug">
              {trip.name}
            </h1>

            <p className="max-w-2xl text-[16.5px] sm:text-[17px] text-slate-600 leading-relaxed">
              {trip.tagline}
            </p>
          </div>

          {/* BENTO PHOTO MOSAIC (Desktop) */}
          <div className="hidden lg:block">
            {allPhotos.length >= 4 && (
              <div className="grid grid-cols-12 gap-2 h-[375px] xl:h-[395px] rounded-[8px] overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="col-span-7 relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={allPhotos[0]}
                    alt={`${trip.name} primary view`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="sr-only">Open full photo gallery</span>
                </button>

                <div className="col-span-5 grid grid-rows-2 gap-2 h-full min-h-0">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(1)}
                    className="relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={allPhotos[1]}
                      alt={`${trip.name} gallery photo 2`}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </button>

                  <div className="grid grid-cols-2 gap-2 h-full min-h-0">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(2)}
                      className="relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={allPhotos[2]}
                        alt={`${trip.name} gallery photo 3`}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setLightboxIndex(3)}
                      className="relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={allPhotos[3]}
                        alt={`${trip.name} gallery photo 4`}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                        <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-black/65 backdrop-blur-sm border border-white/25 px-3 py-1.5 text-xs font-semibold text-white shadow-md">
                          <Images className="h-3.5 w-3.5" />
                          <span>
                            {heroExtraCount > 0
                              ? `+${heroExtraCount} photos`
                              : "View gallery"}
                          </span>
                        </span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {allPhotos.length === 3 && (
              <div className="grid grid-cols-12 gap-2 h-[375px] xl:h-[395px] rounded-[8px] overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="col-span-7 relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={allPhotos[0]}
                    alt={`${trip.name} primary view`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </button>
                <div className="col-span-5 grid grid-rows-2 gap-2 h-full min-h-0">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(1)}
                    className="relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={allPhotos[1]}
                      alt={`${trip.name} gallery photo 2`}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(2)}
                    className="relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={allPhotos[2]}
                      alt={`${trip.name} gallery photo 3`}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-[6px] bg-black/70 backdrop-blur-sm border border-white/25 px-3 py-1.5 text-xs font-semibold text-white">
                      <Images className="h-3.5 w-3.5" />
                      <span>View gallery</span>
                    </span>
                  </button>
                </div>
              </div>
            )}

            {allPhotos.length === 2 && (
              <div className="grid grid-cols-12 gap-2 h-[375px] xl:h-[395px] rounded-[8px] overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="col-span-7 relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={allPhotos[0]}
                    alt={`${trip.name} primary view`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(1)}
                  className="col-span-5 relative h-full min-h-0 w-full overflow-hidden group cursor-pointer focus:outline-none bg-stone-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={allPhotos[1]}
                    alt={`${trip.name} gallery photo 2`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-[6px] bg-black/70 backdrop-blur-sm border border-white/25 px-3 py-1.5 text-xs font-semibold text-white">
                    <Images className="h-3.5 w-3.5" />
                    <span>View gallery</span>
                  </span>
                </button>
              </div>
            )}

            {allPhotos.length <= 1 && (
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="relative block aspect-[16/9] max-h-[400px] w-full overflow-hidden rounded-[8px] shadow-xs group cursor-pointer focus:outline-none bg-stone-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={allPhotos[0] || trip.image || "/images/trips/everest.jpg"}
                  alt={trip.name}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-[6px] bg-black/70 backdrop-blur-sm border border-white/25 px-3 py-1.5 text-xs font-semibold text-white">
                  <Camera className="h-3.5 w-3.5" />
                  <span>View photo</span>
                </span>
              </button>
            )}
          </div>

          {/* MOBILE PHOTO STRIP (< lg) */}
          <div className="lg:hidden space-y-2">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="relative block aspect-[16/10] w-full overflow-hidden rounded-[8px] shadow-xs cursor-pointer bg-stone-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={allPhotos[0] || trip.image || "/images/trips/everest.jpg"}
                alt={trip.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-[6px] bg-black/70 backdrop-blur-sm border border-white/25 px-2.5 py-1 text-xs font-semibold text-white">
                <Camera className="h-3.5 w-3.5" />
                <span>{allPhotos.length} Photos</span>
              </span>
            </button>

            {allPhotos.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {allPhotos.slice(0, 4).map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="relative aspect-[4/3] w-full overflow-hidden rounded-[6px] border border-stone-200 cursor-pointer bg-stone-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${trip.name} photo ${idx + 1}`}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    {idx === 3 && heroExtraCount > 0 && (
                      <span className="absolute inset-0 bg-black/55 flex items-center justify-center text-[11px] font-bold text-white">
                        +{heroExtraCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* GALLERY LIGHTBOX MODAL */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/95 p-4 backdrop-blur-xl"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            aria-label="Close gallery"
            onClick={() => setLightboxIndex(null)}
            className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {allPhotos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex - 1 + allPhotos.length) % allPhotos.length
                  );
                }}
                className="absolute left-4 sm:left-8 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % allPhotos.length);
                }}
                className="absolute right-4 sm:right-8 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-colors cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl w-full flex flex-col items-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={allPhotos[lightboxIndex]}
              alt={`${trip.name} — photo ${lightboxIndex + 1}`}
              className="max-h-[72vh] w-auto max-w-full rounded-[8px] border border-white/15 object-contain shadow-2xl"
            />

            <div className="flex items-center justify-between w-full max-w-lg px-2 text-xs text-white/80">
              <span className="truncate font-medium">{trip.name}</span>
              <span className="text-[#7dd3fc] font-semibold shrink-0 tabular-nums">
                Photo {lightboxIndex + 1} of {allPhotos.length}
              </span>
            </div>

            {allPhotos.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1 px-2">
                {allPhotos.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-[6px] border-2 transition-all cursor-pointer ${
                      idx === lightboxIndex
                        ? "border-[var(--brand-accent)] scale-105"
                        : "border-white/15 opacity-55 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ROUTE MAP LIGHTBOX MODAL */}
      {mapLightboxOpen && trip.mapImage && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/95 p-4 backdrop-blur-xl"
          onClick={() => setMapLightboxOpen(false)}
        >
          <button
            type="button"
            aria-label="Close map"
            onClick={() => setMapLightboxOpen(false)}
            className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="max-w-6xl w-full flex flex-col items-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={trip.mapImage}
              alt={`${trip.name} route map`}
              className="max-h-[82vh] w-auto max-w-full rounded-[8px] border border-white/15 bg-white object-contain shadow-2xl"
            />
            <p className="text-xs font-medium text-white/80">
              {trip.name} — Trail &amp; Altitude Map
            </p>
          </div>
        </div>
      )}

      {/* DAY PHOTO LIGHTBOX MODAL */}
      {activeDayImage && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/95 p-4 backdrop-blur-xl"
          onClick={() => setActiveDayImage(null)}
        >
          <button
            type="button"
            aria-label="Close day photo"
            onClick={() => setActiveDayImage(null)}
            className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="max-w-5xl w-full flex flex-col items-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeDayImage.src}
              alt={activeDayImage.caption}
              className="max-h-[82vh] w-auto max-w-full rounded-[8px] border border-white/15 bg-white object-contain shadow-2xl"
            />
            <p className="text-xs sm:text-sm font-medium text-white/85 text-center">
              {activeDayImage.caption}
            </p>
          </div>
        </div>
      )}

      {/* 2. STICKY SECTION SUB-NAVIGATION */}
      <div className="sticky top-[var(--site-header-offset,0px)] z-40 border-y border-[#e6dfd3] bg-[#fdfcf9]/95 backdrop-blur-sm shadow-2xs transition-[top] duration-200 ease-out">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <div
            data-trip-section-nav="true"
            className="flex items-center gap-1 overflow-x-auto py-1.5 no-scrollbar"
          >
            {sections.map((s) => {
              const isActive = activeSection === s.id;
              const NavIcon = s.icon;
              return (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveSection(s.id);
                    if (typeof window === "undefined") return;
                    const targetEl = document.getElementById(s.id);
                    const targetTop = targetEl
                      ? Math.max(
                          0,
                          Math.round(
                            window.scrollY +
                              targetEl.getBoundingClientRect().top -
                              60
                          )
                        )
                      : window.scrollY;
                    window.dispatchEvent(
                      new CustomEvent("ft:trip-tab-nav", {
                        detail: { targetTop },
                      })
                    );
                    if (targetEl) {
                      window.scrollTo({ top: targetTop, behavior: "instant" });
                    }
                    if (window.location.hash !== `#${s.id}`) {
                      window.history.replaceState(null, "", `#${s.id}`);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    isActive
                      ? "bg-[var(--brand-primary)] text-white font-semibold shadow-2xs"
                      : "text-slate-600 hover:bg-[#faf7f1] hover:text-[var(--brand-primary)]"
                  }`}
                >
                  <NavIcon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                  <span>{s.label}</span>
                </a>
              );
            })}
          </div>

          <div className="ml-auto flex items-center gap-2 shrink-0 py-1">
            <div className="hidden sm:block">
              <LanguageSwitcher variant="compact" />
            </div>
            <a
              href="#book"
              className="whitespace-nowrap rounded-[6px] bg-[var(--brand-primary)] hover:opacity-95 px-3 py-1.5 text-xs font-semibold text-white lg:hidden transition-opacity"
            >
              Book Now
            </a>
          </div>
        </div>
      </div>

      {/* 3. MAIN CONTENT GRID */}
      <div className="mx-auto grid max-w-6xl gap-6 lg:gap-8 px-5 sm:px-8 lg:px-12 py-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 space-y-6">
          {/* SECTION 1: HERITAGE OVERVIEW PROSE */}
          <section id="overview" className="scroll-mt-[56px]">
            <div className="relative overflow-hidden rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs">
              <NewariHeritageBorder />
              <BoudhanathWatermark className="absolute -bottom-1 right-2 h-28 sm:h-36 w-auto text-[#0f4c81]/[0.075]" />
              <div className="relative p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ece5d8]">
                  <div className="flex items-center gap-2">
                    <EndlessKnotEmblem className="h-4 w-4 text-[#b7791f]" />
                    <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight">
                      Overview
                    </h2>
                  </div>
                  <span className="rounded-[6px] bg-[#faf7f1] border border-[#e6dfd3] px-2.5 py-0.5 text-[11px] font-medium text-[#6f5222]">
                    {trip.area}
                  </span>
                </div>
                {renderFormattedRichText(trip.overview)}
              </div>
            </div>
          </section>

          {/* SECTION 2: TRIP FACTS GRID + LIVE MOUNTAIN WEATHER */}
          <section aria-label="Trip facts and mountain weather">
            <div className="relative overflow-hidden rounded-[8px] border border-[#e6dfd3] bg-white p-4 sm:p-5 shadow-2xs space-y-4">
              <PrayerWheelRidgeWatermark className="absolute bottom-0 right-0 h-20 sm:h-24 w-auto text-[#0f4c81]/[0.06]" />
              <div className="relative space-y-4">
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3.5">
                  {tripFacts.map((fact) => (
                    <div key={fact.label} className="flex items-start gap-2.5 min-w-0">
                      <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#faf7f1] border border-[#e6dfd3] text-[var(--brand-primary)]">
                        <fact.icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[13.5px] text-slate-500 leading-snug">
                          {fact.label}
                        </dt>
                        <dd className="mt-0.5 text-[15.5px] font-semibold text-slate-900 leading-snug break-words">
                          {fact.value}
                        </dd>
                      </div>
                    </div>
                  ))}
                </dl>

                <TripWeatherWidget
                  locationLabel={weatherLoc.label}
                  maxAltitude={trip.maxAltitude}
                  lat={weatherLoc.lat}
                  lon={weatherLoc.lon}
                  query={weatherLoc.query}
                  country={weatherLoc.country}
                />
              </div>
            </div>
          </section>

          {/* SECTION 3: TRIP HIGHLIGHTS CARD */}
          {trip.highlights.length > 0 && (
            <section id="highlights" className="scroll-mt-[56px]">
              <div className="relative overflow-hidden rounded-[8px] border border-[#e2d7c5] bg-gradient-to-br from-[#faf6ee] via-white to-[#f5efe3] shadow-2xs">
                <NewariHeritageBorder />
                {/* Pashupatinath Pagoda & Himalayan Peaks Watermark */}
                <PagodaHimalayaWatermark className="absolute -bottom-1 right-0 h-28 sm:h-36 w-auto text-[#0f4c81]/[0.07]" />

                <div className="relative p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-[#ece5d8]">
                    <LotusDiamondBullet className="h-4 w-4 text-[#b7791f]" />
                    <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight">
                      Trip Highlights
                    </h2>
                  </div>

                  <ul className="space-y-2.5">
                    {trip.highlights.map((h, i) => {
                      const parts = splitHighlight(h);
                      return (
                        <li
                          key={`${h}-${i}`}
                          className="flex items-start gap-2.5"
                        >
                          <span className="mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center text-[#b7791f]">
                            <LotusDiamondBullet className="h-3.5 w-3.5" />
                          </span>
                          <p className="text-[14.5px] leading-relaxed text-slate-600">
                            {parts.title ? (
                              <>
                                <strong className="font-semibold text-slate-900">
                                  {parts.title}:
                                </strong>{" "}
                                {parts.body}
                              </>
                            ) : (
                              parts.body
                            )}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* ADMIN CUSTOM SECTIONS: OVERVIEW PLACEMENT */}
          {overviewCustomSections.map(renderCustomSection)}

          {/* SECTION 4: SHORT ITINERARY + ADMIN NOTES + DETAILED ACCORDION */}
          {trip.itinerary.length > 0 && (
            <section id="itinerary" className="scroll-mt-[56px] space-y-5">
              {/* Day-to-Day Short Itinerary */}
              <div className="relative overflow-hidden rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs">
                <NewariHeritageBorder />
                <ChortenTrailWatermark className="absolute -bottom-1 right-1 h-24 sm:h-28 w-auto text-[#0f4c81]/[0.06]" />
                <div className="relative p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#ece5d8]">
                    <div className="flex items-center gap-2">
                      <Mountain className="h-4 w-4 text-[#b7791f] shrink-0" />
                      <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight">
                        Day-to-Day Short Itinerary
                      </h2>
                    </div>
                    <span className="rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2 py-0.5 text-[11px] font-medium text-[#6f5222] tabular-nums">
                      {trip.itinerary.length}{" "}
                      {trip.itinerary.length === 1 ? "stage" : "days"}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {trip.itinerary.map((d, idx) => (
                      <button
                        key={`short-${d.day}-${idx}`}
                        type="button"
                        onClick={() => jumpToDetailedDay(idx)}
                        className="w-full text-left rounded-[6px] border border-[#ece5d8]/80 bg-[#faf7f1]/90 hover:bg-[#0f4c81]/[0.06] hover:border-[#0f4c81]/25 transition-colors px-3.5 py-2 grid grid-cols-1 sm:grid-cols-[84px_minmax(0,1fr)_84px_80px] items-center gap-1.5 sm:gap-0 cursor-pointer"
                      >
                        <span className="text-[13px] font-semibold text-[var(--brand-primary)] sm:pr-3 sm:border-r sm:border-dashed sm:border-[#c89b3c]/45 tabular-nums">
                          {formatPaddedStageLabel(d.day, unit)}
                        </span>
                        <span className="text-[13.5px] font-medium text-slate-900 sm:px-3.5 leading-snug">
                          {d.title}
                        </span>
                        <span className="text-[12.5px] text-slate-600 sm:px-3 sm:border-l sm:border-dashed sm:border-[#c89b3c]/45 tabular-nums">
                          {d.altitude > 0
                            ? `${d.altitude.toLocaleString("en-US")}m`
                            : "—"}
                        </span>
                        <span className="text-[12.5px] text-slate-600 sm:pl-3 sm:border-l sm:border-dashed sm:border-[#c89b3c]/45 tabular-nums">
                          {d.durationHrs?.trim() || "—"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Admin Custom Sections between Short & Detailed Itinerary */}
              {itineraryCustomSections.map(renderCustomSection)}

              {/* Detailed Itinerary Accordions */}
              <div className="relative overflow-hidden rounded-[8px] border border-[#e6dfd3] bg-white p-4 sm:p-5 shadow-2xs space-y-4">
                <NewariArchWatermark className="absolute -top-2 -right-2 h-28 sm:h-32 w-auto text-[#b7791f]/[0.07]" />
                <div className="relative flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ece5d8]">
                  <div className="flex items-center gap-2">
                    <EndlessKnotEmblem className="h-4 w-4 text-[#0f4c81]" />
                    <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight">
                      Detailed Itinerary
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={toggleAllDays}
                    className="rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                  >
                    {allDaysExpanded ? "Collapse All" : "Expand All"}
                  </button>
                </div>

                {trip.itineraryIntro && (
                  <div className="relative rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1] p-3.5">
                    {renderFormattedRichText(trip.itineraryIntro)}
                  </div>
                )}

                <div className="relative space-y-2.5">
                  {trip.itinerary.map((d, idx) => {
                    const isOpen = openDays.has(idx);
                    const isPeak =
                      d.altitude === trip.maxAltitude && d.altitude > 0;
                    const prevAlt =
                      idx > 0 ? trip.itinerary[idx - 1]!.altitude : d.altitude;
                    const delta = d.altitude - prevAlt;

                    const daySpecs: Array<{
                      icon: typeof Mountain;
                      label: string;
                      value: string;
                    }> = [];
                    if (d.altitude > 0) {
                      const deltaLabel =
                        idx > 0 && delta !== 0
                          ? ` (${delta > 0 ? `+${delta}` : delta}m)`
                          : "";
                      daySpecs.push({
                        icon: Mountain,
                        label: "Max Altitude",
                        value: `${d.altitude.toLocaleString("en-US")} m${deltaLabel}`,
                      });
                    }
                    if (d.durationHrs?.trim()) {
                      daySpecs.push({
                        icon: Clock,
                        label: "Duration",
                        value: d.durationHrs.trim(),
                      });
                    }
                    if (d.transport?.trim()) {
                      daySpecs.push({
                        icon: Bus,
                        label: "Transport",
                        value: d.transport.trim(),
                      });
                    }
                    if (d.meals?.trim()) {
                      daySpecs.push({
                        icon: Utensils,
                        label: "Meals",
                        value: d.meals.trim(),
                      });
                    }
                    if (d.accommodation?.trim()) {
                      daySpecs.push({
                        icon: BedDouble,
                        label: "Accommodation",
                        value: d.accommodation.trim(),
                      });
                    }
                    if (d.distanceKm !== null && d.distanceKm !== undefined) {
                      daySpecs.push({
                        icon: Footprints,
                        label: "Distance",
                        value: `${d.distanceKm} km`,
                      });
                    }

                    const guideLabelText = d.guideLabel?.trim();
                    const guideHref = d.guideUrl?.trim();
                    const isExternalGuide = Boolean(
                      guideHref && /^https?:\/\//i.test(guideHref)
                    );

                    return (
                      <div
                        key={`detail-${d.day}-${idx}`}
                        id={`detailed-day-${idx}`}
                        className={`scroll-mt-[56px] rounded-[6px] border transition-colors ${
                          isOpen
                            ? "border-[var(--brand-primary)]/30 bg-white shadow-2xs"
                            : "border-[#e6dfd3] bg-[#faf7f1]/70 hover:bg-white"
                        }`}
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleDayOpen(idx)}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                            <span
                              className={`rounded-[4px] px-2 py-0.5 text-[11px] font-semibold shrink-0 tabular-nums ${
                                isPeak
                                  ? "bg-[var(--brand-primary)] text-white ring-1 ring-[#c89b3c]/70"
                                  : "bg-[#faf5e8] border border-[#e6d5b2] text-[var(--brand-primary)]"
                              }`}
                            >
                              {formatPaddedStageLabel(d.day, unit)}
                            </span>
                            <h3 className="font-heading text-[14.5px] font-semibold text-slate-900 leading-snug">
                              {d.title}
                            </h3>
                          </div>

                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                              isOpen
                                ? "rotate-180 text-[var(--brand-primary)]"
                                : ""
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="px-3.5 pb-4 pt-2.5 border-t border-stone-100 space-y-3">
                            {guideLabelText &&
                              (guideHref ? (
                                isExternalGuide ? (
                                  <a
                                    href={guideHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/[0.05] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/10 transition-colors"
                                  >
                                    <Info className="h-3 w-3 shrink-0" />
                                    <span>{guideLabelText}</span>
                                    <ArrowUpRight className="h-3 w-3 shrink-0" />
                                  </a>
                                ) : (
                                  <Link
                                    href={guideHref}
                                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/[0.05] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/10 transition-colors"
                                  >
                                    <Info className="h-3 w-3 shrink-0" />
                                    <span>{guideLabelText}</span>
                                    <ArrowUpRight className="h-3 w-3 shrink-0" />
                                  </Link>
                                )
                              ) : (
                                <div className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/[0.05] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-primary)]">
                                  <Info className="h-3 w-3 shrink-0" />
                                  <span>{guideLabelText}</span>
                                </div>
                              ))}

                            {daySpecs.length > 0 && (
                              <div className="border-y border-[#ece5d8] py-2.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                {daySpecs.map((spec) => (
                                  <div
                                    key={spec.label}
                                    className="flex items-center gap-2 min-w-0"
                                  >
                                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#faf7f1] border border-[#e6dfd3] text-[var(--brand-primary)]">
                                      <spec.icon className="h-3.5 w-3.5" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-medium text-[var(--brand-primary)] leading-tight">
                                        {spec.label}
                                      </p>
                                      <p className="text-[14px] font-semibold text-slate-900 leading-snug tabular-nums mt-0.5 break-words">
                                        {spec.value}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {d.note ? (
                              renderFormattedRichText(d.note)
                            ) : (
                              <p className="text-[12.5px] text-slate-600 leading-relaxed">
                                Guided stage following our acclimatization
                                schedule along {trip.area}.
                              </p>
                            )}

                            {d.image && (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveDayImage({
                                    src: d.image!,
                                    caption: `${formatPaddedStageLabel(
                                      d.day,
                                      unit
                                    )} — ${d.title}`,
                                  })
                                }
                                className="block rounded-[6px] overflow-hidden border border-stone-200 max-w-[360px] w-full aspect-[16/10] relative group cursor-pointer focus:outline-none shadow-2xs"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={d.image}
                                  alt={`${formatPaddedStageLabel(
                                    d.day,
                                    unit
                                  )} — ${d.title}`}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 5: INCLUDES */}
          {(trip.includeGroups.length > 0 || trip.includes.length > 0) && (
            <section id="includes" className="scroll-mt-[56px]">
              <div className="relative overflow-hidden rounded-[8px] border border-[#0f766e]/25 bg-white shadow-2xs">
                <NewariHeritageBorder tone="pine" />
                <MandalaLotusWatermark className="absolute -bottom-3 -right-3 h-32 sm:h-36 w-auto text-[#0f766e]/[0.075]" />
                <div className="relative p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-[#ece5d8]">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#0f766e] text-white shadow-2xs shrink-0">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight">
                      What&apos;s Included
                    </h2>
                  </div>

                  {trip.includeGroups.length > 0 ? (
                    <div className="space-y-3">
                      {trip.includeGroups.map((grp) => (
                        <div
                          key={grp.id}
                          className="rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1]/85 p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center gap-2 border-b border-[#e6dfd3]/80 pb-2">
                            <span className="grid h-6.5 w-6.5 shrink-0 place-items-center rounded-full bg-[#0f766e]/10 text-[#0f766e]">
                              <ServiceGroupIcon
                                icon={grp.icon}
                                className="h-3.5 w-3.5"
                              />
                            </span>
                            <h3 className="font-heading text-[13.5px] font-semibold text-slate-900 leading-snug">
                              {grp.title}
                            </h3>
                          </div>

                          {grp.subtitle && (
                            <p className="text-[11px] font-medium text-slate-500">
                              {grp.subtitle}
                            </p>
                          )}

                          <ul className="space-y-1.5">
                            {grp.items.map((item, idx) => (
                              <li
                                key={`${grp.id}-${idx}`}
                                className="flex items-start gap-2 text-[13.5px] text-slate-600 leading-relaxed"
                              >
                                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f766e]" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {trip.includes.map((x, idx) => (
                        <li
                          key={`${x}-${idx}`}
                          className="flex items-start gap-2 text-[13.5px] text-slate-700 leading-relaxed"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f766e]" />
                          <span>{x}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 6: EXCLUDES */}
          {(trip.excludeGroups.length > 0 || trip.excludes.length > 0) && (
            <section id="excludes" className="scroll-mt-[56px]">
              <div className="relative overflow-hidden rounded-[8px] border border-[#9a3412]/20 bg-white shadow-2xs">
                <NewariHeritageBorder tone="terracotta" />
                <NewariLatticeWatermark className="absolute -bottom-2 right-1 h-28 sm:h-32 w-auto text-[#9a3412]/[0.065]" />
                <div className="relative p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-[#ece5d8]">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#9a3412]/10 border border-[#9a3412]/25 text-[#9a3412] shrink-0">
                      <X className="h-3.5 w-3.5" />
                    </span>
                    <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight">
                      What&apos;s Excluded
                    </h2>
                  </div>

                  {trip.excludeGroups.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {trip.excludeGroups.map((grp) => (
                        <div
                          key={grp.id}
                          className="border-l-2 border-[#d9c9b4] pl-3.5 space-y-2"
                        >
                          <h3 className="font-heading text-[13.5px] font-semibold text-slate-900 leading-snug">
                            {grp.title}
                          </h3>
                          {grp.subtitle && (
                            <p className="text-[11px] font-medium text-slate-500">
                              {grp.subtitle}
                            </p>
                          )}
                          <ul className="space-y-1.5">
                            {grp.items.map((item, idx) => (
                              <li
                                key={`${grp.id}-${idx}`}
                                className="flex items-start gap-2 text-[13.5px] text-slate-600 leading-relaxed"
                              >
                                <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9a3412]" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {trip.excludes.map((x, idx) => (
                        <li
                          key={`${x}-${idx}`}
                          className="flex items-start gap-2 text-[13.5px] text-slate-600 leading-relaxed"
                        >
                          <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9a3412]" />
                          <span>{x}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 7: TRIP COST & GROUP DATES */}
          <section id="cost" className="scroll-mt-[56px]">
            <div className="relative overflow-hidden rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs">
              <NewariHeritageBorder />
              <KalashaRosetteWatermark className="absolute -bottom-2 right-1 h-28 sm:h-32 w-auto text-[#b7791f]/[0.07]" />
              <div className="relative p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-[#ece5d8]">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-[#b7791f] shrink-0" />
                    <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight">
                      Cost &amp; Group Departures
                    </h2>
                  </div>
                  <div className="text-right">
                    {trip.priceDisplayMode === "HIDDEN" ? (
                      <>
                        <p className="text-[11px] text-slate-500">
                          Custom Quote
                        </p>
                        <div className="flex items-baseline gap-2 justify-end">
                          <span className="font-heading text-[17px] sm:text-[18px] font-semibold text-[var(--brand-primary)]">
                            Price on Request
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Tailored pricing shared via WhatsApp
                        </p>
                      </>
                    ) : (
                      (() => {
                        const headerPrices = resolveDisplayPrices({
                          priceNpr: trip.price,
                          priceUsd: trip.priceUsd,
                          priceEur: trip.priceEur,
                          mode: trip.priceCurrencyDisplay,
                        });
                        return (
                          <>
                            <p className="text-[11px] text-slate-500">
                              {trip.priceDisplayMode === "STARTING_FROM"
                                ? "Starting from · Per person"
                                : "Price per person"}
                            </p>
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 justify-end">
                              <span className="font-heading text-[17px] sm:text-[18px] font-semibold text-[var(--brand-primary)] tabular-nums">
                                {headerPrices[0].formatted}
                              </span>
                              {headerPrices.length > 1 && (
                                <span className="text-[12px] font-medium text-slate-600 tabular-nums">
                                  ·{" "}
                                  {headerPrices
                                    .slice(1)
                                    .map((p) => p.formatted)
                                    .join(" · ")}
                                </span>
                              )}
                            </div>
                          </>
                        );
                      })()
                    )}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1] p-3.5">
                  <div>
                    <p className="text-[11px] text-slate-500">Group Size</p>
                    <p className="mt-0.5 text-[12.5px] font-semibold text-slate-900">
                      Up to {trip.groupMax} travellers
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Private Trips</p>
                    <p className="mt-0.5 text-[12.5px] font-semibold text-slate-900">
                      Available any date
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Price Transparency</p>
                    <p className="mt-0.5 text-[12.5px] font-semibold text-[#0f766e]">
                      All permits &amp; fees incl.
                    </p>
                  </div>
                </div>

                {trip.priceDisplayMode !== "HIDDEN" && trip.priceTiers.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-[#b7791f] shrink-0" />
                      <h3 className="font-heading text-[13.5px] font-semibold text-[var(--brand-primary)] leading-snug">
                        Group Price Breakdown
                      </h3>
                    </div>

                    <div className="rounded-[6px] border border-[#e6dfd3] overflow-hidden bg-white">
                      <div className="bg-[#f6f1e7] border-b border-[#e6dfd3] px-3.5 py-2 grid grid-cols-2 text-[11px] font-semibold text-[var(--brand-primary)]">
                        <span>Group Size</span>
                        <span>Price Per Person</span>
                      </div>
                      <div className="divide-y divide-[#ece5d8]">
                        {trip.priceTiers.map((tier) => {
                          const tierPrices = resolveDisplayPrices({
                            priceNpr: tier.price,
                            priceUsd:
                              tier.priceUsd ??
                              scaleCurrencyPrice(
                                trip.price,
                                tier.price,
                                trip.priceUsd
                              ),
                            priceEur:
                              tier.priceEur ??
                              scaleCurrencyPrice(
                                trip.price,
                                tier.price,
                                trip.priceEur
                              ),
                            mode: trip.priceCurrencyDisplay,
                          });
                          return (
                            <div
                              key={tier.id}
                              className="px-3.5 py-2 grid grid-cols-2 items-center text-[12.5px] hover:bg-[#faf7f1] transition-colors"
                            >
                              <span className="font-medium text-slate-900">
                                {formatPriceTierLabel(tier)}
                              </span>
                              <span className="font-semibold text-[var(--brand-primary)] tabular-nums">
                                {formatDisplayPricesInline(tierPrices, " · ")}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {trip.departures.length > 0 ? (
                  <div className="space-y-2.5">
                    <h3 className="font-heading text-[13.5px] font-semibold text-[var(--brand-primary)] leading-snug">
                      Scheduled Group Dates ({trip.departures.length})
                    </h3>

                    <div className="divide-y divide-[#e6dfd3] rounded-[6px] border border-[#e6dfd3] overflow-hidden">
                      {trip.departures.map((dep) => {
                        const seatsLeft = Math.max(
                          dep.seatsTotal - dep.seatsBooked,
                          0
                        );
                        const isClosed =
                          dep.status === "SOLD_OUT" ||
                          dep.status === "CANCELLED" ||
                          seatsLeft === 0;
                        const effectivePrice = dep.priceOverride ?? trip.price;

                        return (
                          <div
                            key={dep.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 hover:bg-[#faf7f1] transition-colors"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[12.5px] font-semibold text-slate-900">
                                  {formatShortDate(dep.startDate)}
                                  {dep.endDate
                                    ? ` → ${formatShortDate(dep.endDate)}`
                                    : ""}
                                </span>
                                <span
                                  className={`rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${departureStatusStyle(
                                    dep.status
                                  )}`}
                                >
                                  {dep.status.replace("_", " ")}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500">
                                {isClosed
                                  ? "No spots available"
                                  : `${seatsLeft} of ${dep.seatsTotal} spots open`}
                                {dep.notes ? ` · ${dep.notes}` : ""}
                              </p>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                              <div className="text-left sm:text-right">
                                {trip.priceDisplayMode === "HIDDEN" ? (
                                  <>
                                    <span className="block text-[11px] text-slate-500">
                                      Rate
                                    </span>
                                    <span className="text-[13px] font-semibold text-[var(--brand-primary)]">
                                      Custom quote
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <span className="block text-[11px] text-slate-500">
                                      {trip.priceDisplayMode === "STARTING_FROM"
                                        ? "Starting from"
                                        : "Per person"}
                                    </span>
                                    <span className="text-[14px] font-semibold text-[var(--brand-primary)] tabular-nums">
                                      {formatDisplayPricesInline(
                                        resolveDisplayPrices({
                                          priceNpr: effectivePrice,
                                          priceUsd: scaleCurrencyPrice(
                                            trip.price,
                                            effectivePrice,
                                            trip.priceUsd
                                          ),
                                          priceEur: scaleCurrencyPrice(
                                            trip.price,
                                            effectivePrice,
                                            trip.priceEur
                                          ),
                                          mode: trip.priceCurrencyDisplay,
                                        }),
                                        " · "
                                      )}
                                    </span>
                                  </>
                                )}
                              </div>

                              {isClosed ? (
                                <span className="rounded-[6px] border border-stone-200 bg-stone-100 px-3 py-1.5 text-xs font-medium text-slate-400">
                                  Full
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    selectScheduledDeparture(dep.startDate)
                                  }
                                  className="rounded-[6px] bg-[var(--brand-primary)] hover:opacity-95 px-3 py-1.5 text-xs font-semibold text-white transition-opacity shadow-2xs cursor-pointer"
                                >
                                  Book Now
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[6px] border border-dashed border-[#d9ccb8] bg-[#faf7f1] p-3.5">
                    <div>
                      <p className="text-[12.5px] font-semibold text-slate-900">
                        Flexible Private &amp; Custom Departures
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Pick any preferred start date directly in the booking
                        calendar on the right.
                      </p>
                    </div>
                    <a
                      href="#book"
                      className="shrink-0 rounded-[6px] bg-[var(--brand-primary)] hover:opacity-95 px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity"
                    >
                      Select Date →
                    </a>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* SECTION 8: ROUTE MAP, VIDEO & ELEVATION PROFILE */}
          {(Boolean(trip.mapImage) || profile.length > 1) && (
            <section id="map" className="scroll-mt-[56px]">
              <div className="relative overflow-hidden rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs">
                <NewariHeritageBorder />
                <AstadalCompassWatermark className="absolute top-2 right-2 h-28 sm:h-32 w-auto text-[#0f4c81]/[0.07]" />
                <div className="relative p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ece5d8]">
                    <div className="flex items-center gap-2">
                      <MapIcon className="h-4 w-4 text-[#b7791f] shrink-0" />
                      <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight">
                        Route Map &amp; Elevation Profile
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {trip.videoUrl && (
                        <a
                          href={trip.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/[0.05] px-2.5 py-1 text-xs font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white transition-colors"
                        >
                          <PlayCircle className="h-3.5 w-3.5" />
                          <span>Watch Route Video</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                      <div className="rounded-[6px] bg-[#faf5e8] border border-[#e5d5b3] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-primary)] tabular-nums">
                        Max Elevation: {trip.maxAltitude.toLocaleString("en-US")} m
                      </div>
                    </div>
                  </div>

                  {trip.mapImage && (
                    <div className="relative overflow-hidden rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={trip.mapImage}
                        alt={`${trip.name} route map`}
                        className="w-full max-h-[430px] object-contain mx-auto cursor-pointer"
                        onClick={() => setMapLightboxOpen(true)}
                      />
                      <button
                        type="button"
                        onClick={() => setMapLightboxOpen(true)}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-[6px] bg-slate-900/80 hover:bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer shadow-md"
                      >
                        <Expand className="h-3.5 w-3.5" />
                        <span>Expand Map</span>
                      </button>
                    </div>
                  )}

                  {profile.length > 1 && (
                    <div className="pt-1">
                      <ElevationProfile
                        points={profile}
                        height={205}
                        showLabels={profile.length <= 8}
                        animateKey={trip.slug}
                      />
                      <p className="mt-3 text-[11px] text-slate-500 text-center border-t border-[#ece5d8] pt-2.5">
                        Hover or tap along the route profile to inspect daily camp
                        elevations
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 9: TREKKING ESSENTIALS & PREPARATION GUIDE */}
          {knowBeforeYouGoSections.length > 0 && (
            <section
              id="trekking-guide"
              data-trip-guide="true"
              className="scroll-mt-[64px]"
            >
              <div className="rounded-2xl border border-[#e6dfd3] bg-white p-5 sm:p-7 shadow-2xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#ece5d8]">
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-1 h-6 w-1 rounded-full bg-[var(--brand-primary)] shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight leading-snug">
                        Trekking Essentials &amp; Preparation Guide
                      </h2>
                      <p className="mt-0.5 text-[13.5px] sm:text-[14.5px] text-slate-500">
                        Difficulty, best season, accommodation, meals,
                        transport, permits, altitude &amp; safety
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={toggleAllGuides}
                    className="rounded-lg border border-[#dfd7ca] bg-[#faf7f1] hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] hover:text-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shrink-0"
                  >
                    {allGuidesOpen ? "Collapse All" : "Expand All"}
                  </button>
                </div>

                <div className="space-y-3">
                  {knowBeforeYouGoSections.map((sec) => {
                    const isOpen = openGuideIds.has(sec.id);
                    return (
                      <div
                        key={sec.id}
                        className={`rounded-xl border bg-white transition-all overflow-hidden ${
                          isOpen
                            ? "border-[var(--brand-primary)]/40 shadow-[0_4px_14px_-8px_rgba(15,76,129,0.22)]"
                            : "border-[#e6dfd3] hover:border-[#d5cab7]"
                        }`}
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleGuide(sec.id)}
                          className="flex w-full items-center justify-between gap-3.5 px-4 py-3.5 text-left cursor-pointer hover:bg-[#faf7f1]/70 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${
                                isOpen
                                  ? "bg-[var(--brand-primary)]/12 text-[var(--brand-primary)]"
                                  : "bg-[#faf7f1] text-[var(--brand-primary)]/80 border border-[#ece5d8]"
                              }`}
                            >
                              <GuideTopicIcon
                                title={sec.title}
                                className="h-4 w-4"
                              />
                            </span>
                            <h3 className="font-heading text-[16.5px] sm:text-[17.5px] font-bold text-slate-900 leading-snug tracking-tight">
                              {sec.title}
                            </h3>
                          </div>
                          <span
                            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-all ${
                              isOpen
                                ? "bg-[var(--brand-primary)]/10 text-[var(--brand-primary)] rotate-180"
                                : "bg-[#faf7f1] text-slate-500 border border-[#ece5d8]"
                            }`}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#ece5d8] px-4 sm:px-5 pb-5 pt-3.5">
                            {renderFormattedRichText(sec.content)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 10: PACKING LIST & ESSENTIAL GEAR + IMPORTANT NOTES */}
          {(trip.gearList.length > 0 || bottomCustomSections.length > 0) && (
            <section
              id="packing-list"
              data-trip-packing="true"
              className="scroll-mt-[64px] space-y-5"
            >
              {trip.gearList.length > 0 && (
                <div className="rounded-2xl border border-[#e6dfd3] bg-white p-5 sm:p-7 shadow-2xs space-y-5">
                  <div className="flex items-center gap-3 pb-4 border-b border-[#ece5d8]">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand-primary)] text-white shadow-xs shrink-0">
                      <ShieldAlert className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h2 className="font-heading text-[22px] sm:text-[25px] text-slate-900 font-bold tracking-tight leading-snug">
                        Packing List &amp; Essential Gear
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {trip.gearList.length} recommended essentials for{" "}
                        {trip.name}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {trip.gearList.map((item, idx) => (
                      <div
                        key={`${item}-${idx}`}
                        className="flex items-start gap-3 rounded-xl border border-[#e6dfd3] bg-[#faf7f1] p-3.5"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--brand-primary)]/10 text-xs font-bold text-[var(--brand-primary)] tabular-nums">
                          {idx + 1}
                        </span>
                        <p className="text-[15.5px] text-slate-700 leading-relaxed">
                          {item}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {bottomCustomSections.map(renderCustomSection)}
            </section>
          )}

          {/* SECTION 11: FREQUENTLY ASKED QUESTIONS */}
          {trip.faqs.length > 0 && (
            <section
              id="faqs"
              data-trip-faqs="true"
              className="scroll-mt-[64px]"
            >
              <div className="rounded-2xl border border-[#e6dfd3] bg-white p-5 sm:p-7 shadow-2xs space-y-5">
                <div className="flex items-center gap-3 pb-4 border-b border-[#ece5d8]">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)] shrink-0">
                    <HelpCircle className="h-4.5 w-4.5" />
                  </span>
                  <h2 className="font-heading text-[20px] sm:text-[23px] text-slate-900 font-bold tracking-tight">
                    Frequently Asked Questions
                  </h2>
                </div>
                <div className="space-y-3">
                  {trip.faqs.map((faq) => (
                    <details
                      key={faq.id}
                      className="group rounded-xl border border-[#e6dfd3] bg-[#faf7f1] p-4 sm:p-5 transition-all open:bg-white open:border-[var(--brand-primary)]/40 open:shadow-[0_4px_14px_-8px_rgba(15,76,129,0.2)]"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-[16px] sm:text-[17px] font-bold text-slate-900 leading-snug">
                        <span>{faq.question}</span>
                        <span className="text-lg font-semibold text-[var(--brand-primary)] transition-transform duration-200 group-open:rotate-45 shrink-0 leading-none">
                          +
                        </span>
                      </summary>
                      <p className="mt-3 text-[15px] sm:text-[15.5px] text-slate-600 leading-relaxed border-t border-[#ece5d8] pt-3 whitespace-pre-line">
                        {faq.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 12: TRAVELLER REVIEWS (ALWAYS VISIBLE WITH WRITE A REVIEW) */}
          <section
            id="reviews"
            data-trip-reviews="true"
            className="scroll-mt-[64px]"
          >
            <div className="rounded-2xl border border-[#e6dfd3] bg-white p-5 sm:p-7 shadow-2xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#ece5d8]">
                <div className="flex items-center gap-3">
                  <span
                    className="h-6 w-1 rounded-full bg-[var(--brand-primary)] shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="font-heading text-[20px] sm:text-[23px] text-slate-900 font-bold tracking-tight">
                    Traveller Reviews
                  </h2>
                  {avgRating !== null && (
                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      <span className="text-xs font-bold text-slate-900 tabular-nums">
                        {avgRating.toFixed(1)}
                      </span>
                      <span className="text-[11px] text-slate-600">
                        ({trip.reviews.length})
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] hover:opacity-95 px-4 py-2 text-xs sm:text-[13px] font-semibold text-white shadow-xs transition-opacity cursor-pointer"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  <span>Write a Review</span>
                </button>
              </div>

              {trip.reviews.length > 0 ? (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {trip.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-[#e6dfd3] bg-[#faf7f1] p-4 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5 text-amber-500">
                            {Array.from({ length: rev.rating }).map((_, idx) => (
                              <Star
                                key={idx}
                                className="h-3.5 w-3.5 fill-current"
                              />
                            ))}
                          </div>
                          {rev.verified && (
                            <span className="text-[11px] font-semibold text-[#0f766e] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                              Verified Guest
                            </span>
                          )}
                        </div>
                        {rev.title && (
                          <h3 className="font-heading text-[14.5px] font-bold text-slate-900 leading-snug">
                            {rev.title}
                          </h3>
                        )}
                        <p className="text-[13.5px] text-slate-600 leading-relaxed">
                          {rev.comment}
                        </p>
                      </div>
                      <p className="text-[11.5px] text-slate-500 pt-2.5 border-t border-[#e6dfd3]">
                        <strong className="font-semibold text-slate-900">
                          {rev.authorName}
                        </strong>
                        {rev.authorCountry ? ` · ${rev.authorCountry}` : ""}
                        {rev.tripDate
                          ? ` · ${formatShortDate(rev.tripDate)}`
                          : ""}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#d6cfc2] bg-[#faf7f1] px-6 py-8 text-center space-y-3.5">
                  <p className="text-[13.5px] sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    No reviews yet for{" "}
                    <span className="font-semibold text-slate-900">
                      {trip.name}
                    </span>
                    . Completed this adventure with our team? Share your rating
                    and story.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReviewModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--brand-primary)]/35 bg-white hover:bg-[var(--brand-primary)] hover:text-white px-4 py-2 text-xs sm:text-[13px] font-semibold text-[var(--brand-primary)] transition-colors cursor-pointer"
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    <span>Be the First to Review</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT SIDEBAR: Sticky Booking Panel */}
        <aside className="lg:sticky lg:top-[calc(var(--site-header-offset,0px)+58px)] lg:self-start transition-[top] duration-200 ease-out">
          <BookingPanel
            trip={trip}
            whatsappNumber={whatsappNumber}
            bookingWhatsappNumber={bookingWhatsappNumber}
            contactEmail={contactEmail}
            expertAdviceAvatarUrl={expertAdviceAvatarUrl}
            externalDateIso={selectedDeparture?.iso}
            externalDateNonce={selectedDeparture?.nonce}
          />
        </aside>
      </div>

      {/* WRITE A REVIEW MODAL */}
      <WriteReviewModal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        tripSlug={trip.slug}
        tripName={trip.name}
      />

      {/* 4. SIMILAR / RELATED JOURNEYS */}
      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-12 py-8 sm:py-10 border-t border-[#e6dfd3]">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#b7791f]">
                Keep Exploring
              </p>
              <h2 className="mt-0.5 font-heading text-[20px] sm:text-[22px] text-slate-900 font-semibold tracking-tight">
                Similar Trips You May Like
              </h2>
            </div>
            <Link
              href="/destinations"
              className="rounded-[6px] border border-[#d9ccb8] bg-white px-3.5 py-1.5 text-[13px] font-medium text-slate-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors shrink-0"
            >
              View All Trips ↗
            </Link>
          </div>
          <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {related.slice(0, 3).map((t, i) => (
              <TripCard key={t.slug} trip={t} index={i} variant="showcase" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
