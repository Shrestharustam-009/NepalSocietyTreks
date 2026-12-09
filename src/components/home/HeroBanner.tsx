"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Gauge,
  MountainSnow,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { formatRs, resolveDisplayPrices } from "@/lib/booking";
import type {
  DestinationRegionDTO,
  HomepageConfigDTO,
  NavTripDTO,
  TripDTO,
} from "@/lib/types";

function formatWhatsappHref(rawNumber: string): string {
  const digits = rawNumber.replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}` : "/contact";
}

function splitHeadline(name: string): { prefix: string; accent: string } {
  const cleaned = name.trim().toUpperCase();
  const parts = cleaned.split(/\s+/);
  if (parts.length <= 1) {
    return { prefix: cleaned, accent: "" };
  }
  return {
    prefix: parts[0],
    accent: parts.slice(1).join(" "),
  };
}

function UpperMistTile({ idPrefix }: { idPrefix: string }) {
  return (
    <svg
      viewBox="0 0 1200 340"
      preserveAspectRatio="none"
      className="h-full w-1/2 shrink-0"
      aria-hidden="true"
    >
      <g>
        <ellipse cx="160" cy="150" rx="220" ry="52" fill={`url(#${idPrefix}-warm-wisp)`} />
        <ellipse cx="290" cy="128" rx="180" ry="44" fill={`url(#${idPrefix}-warm-wisp)`} />
        <ellipse cx="570" cy="108" rx="260" ry="56" fill={`url(#${idPrefix}-warm-wisp)`} />
        <ellipse cx="730" cy="132" rx="200" ry="42" fill={`url(#${idPrefix}-cool-wisp)`} />
        <ellipse cx="980" cy="158" rx="240" ry="50" fill={`url(#${idPrefix}-warm-wisp)`} />
        <ellipse cx="430" cy="210" rx="210" ry="38" fill={`url(#${idPrefix}-cool-wisp)`} />
        <ellipse cx="880" cy="220" rx="220" ry="40" fill={`url(#${idPrefix}-cool-wisp)`} />
      </g>
    </svg>
  );
}

function MidRidgeCloudTile({ idPrefix }: { idPrefix: string }) {
  return (
    <svg
      viewBox="0 0 1200 320"
      preserveAspectRatio="none"
      className="h-full w-1/2 shrink-0"
      aria-hidden="true"
    >
      <g>
        <ellipse cx="180" cy="185" rx="250" ry="48" fill={`url(#${idPrefix}-cool-wisp)`} />
        <ellipse cx="460" cy="150" rx="270" ry="52" fill={`url(#${idPrefix}-warm-wisp)`} />
        <ellipse cx="620" cy="195" rx="220" ry="42" fill={`url(#${idPrefix}-cool-wisp)`} />
        <ellipse cx="910" cy="165" rx="280" ry="54" fill={`url(#${idPrefix}-warm-wisp)`} />
        <ellipse cx="1090" cy="205" rx="190" ry="40" fill={`url(#${idPrefix}-cool-wisp)`} />
      </g>
    </svg>
  );
}

function LowerCloudSeaTile({ idPrefix }: { idPrefix: string }) {
  return (
    <svg
      viewBox="0 0 1200 300"
      preserveAspectRatio="none"
      className="h-full w-1/2 shrink-0"
      aria-hidden="true"
    >
      <g>
        <ellipse cx="150" cy="235" rx="190" ry="58" fill={`url(#${idPrefix}-valley-cloud)`} />
        <ellipse cx="340" cy="210" rx="220" ry="64" fill={`url(#${idPrefix}-valley-warm)`} />
        <ellipse cx="580" cy="245" rx="240" ry="62" fill={`url(#${idPrefix}-valley-cloud)`} />
        <ellipse cx="810" cy="205" rx="210" ry="56" fill={`url(#${idPrefix}-valley-warm)`} />
        <ellipse cx="1030" cy="238" rx="215" ry="60" fill={`url(#${idPrefix}-valley-cloud)`} />
        <ellipse cx="230" cy="275" rx="260" ry="48" fill={`url(#${idPrefix}-valley-warm)`} />
        <ellipse cx="710" cy="276" rx="270" ry="50" fill={`url(#${idPrefix}-valley-cloud)`} />
        <ellipse cx="1110" cy="274" rx="180" ry="44" fill={`url(#${idPrefix}-valley-warm)`} />
      </g>
    </svg>
  );
}

interface HeroSlide {
  slug: string;
  regionSlug: string;
  regionName: string;
  badgeText: string;
  headingPrefix: string;
  headingAccent: string;
  days: number;
  difficulty: string;
  priceLabel: string;
  summary: string;
  maxAltitude: number;
  subElevation: string;
  backdropImage: string;
  cardImage: string;
}

export function HeroBanner({
  config,
  navTrips,
  featuredTrips = [],
  regions = [],
  whatsappNumber,
}: {
  config: HomepageConfigDTO;
  navTrips: NavTripDTO[];
  featuredTrips?: TripDTO[];
  regions?: DestinationRegionDTO[];
  whatsappNumber: string;
}) {
  const rawId = useId();
  const idPrefix = rawId.replace(/[^a-zA-Z0-9_-]/g, "") || "hero";
  const heroSectionRef = useRef<HTMLElement>(null);

  const [heroInView, setHeroInView] = useState(true);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const regionNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of regions) {
      map.set(r.slug, r.name);
    }
    return map;
  }, [regions]);

  const slides: HeroSlide[] = useMemo(() => {
    const primaryHeroImg =
      config.heroBackgroundImage?.trim() || "/images/hero-everest-sunrise.jpg";

    if (featuredTrips.length > 0) {
      return featuredTrips.slice(0, 4).map((trip, idx) => {
        const regName =
          (trip.region && regionNameMap.get(trip.region)) ||
          trip.area ||
          "Himalayan Region";
        const { prefix, accent } = splitHeadline(trip.name);

        let priceLabel = "Price on Request";
        if (trip.priceDisplayMode !== "HIDDEN") {
          const resolved = resolveDisplayPrices({
            priceNpr: trip.price,
            priceUsd: trip.priceUsd,
            priceEur: trip.priceEur,
            mode: trip.priceCurrencyDisplay,
          });
          const primary = resolved[0]?.formatted ?? formatRs(trip.price);
          priceLabel = `From ${primary}`;
        }

        const altFormatted = trip.maxAltitude.toLocaleString("en-US");
        return {
          slug: trip.slug,
          regionSlug: trip.region || "",
          regionName: regName,
          badgeText: `${trip.badge || regName} · ${altFormatted} m`,
          headingPrefix: prefix,
          headingAccent: accent,
          days: trip.days,
          difficulty: trip.difficulty,
          priceLabel,
          summary:
            trip.tagline ||
            "Handcrafted high-altitude trek guided by certified native Nepali leaders with acclimatization-first pacing.",
          maxAltitude: trip.maxAltitude,
          subElevation: `${trip.area || regName}: ${altFormatted} m`,
          backdropImage: idx === 0 ? primaryHeroImg : trip.image || primaryHeroImg,
          cardImage: trip.image || primaryHeroImg,
        };
      });
    }

    if (navTrips.length > 0) {
      return navTrips.slice(0, 4).map((trip, idx) => {
        const regName =
          (trip.region && regionNameMap.get(trip.region)) ||
          trip.area ||
          "Himalayan Region";
        const { prefix, accent } = splitHeadline(trip.name);
        const altFormatted = trip.maxAltitude.toLocaleString("en-US");
        return {
          slug: trip.slug,
          regionSlug: trip.region || "",
          regionName: regName,
          badgeText: `${regName} · ${altFormatted} m`,
          headingPrefix: prefix,
          headingAccent: accent,
          days: trip.days,
          difficulty: "Challenging",
          priceLabel: `From ${formatRs(trip.price)}`,
          summary:
            "Authentic Himalayan journey curated and guided by our Kathmandu-based Nepal Society Treks mountain team.",
          maxAltitude: trip.maxAltitude,
          subElevation: `${trip.area || regName}: ${altFormatted} m`,
          backdropImage: idx === 0 ? primaryHeroImg : trip.image || primaryHeroImg,
          cardImage: trip.image || primaryHeroImg,
        };
      });
    }

    return [
      {
        slug: "",
        regionSlug: "everest",
        regionName: "Everest Region",
        badgeText: "Sagarmatha Classic · 5,545 m",
        headingPrefix: "EVEREST",
        headingAccent: "BASE CAMP TREK",
        days: 14,
        difficulty: "Challenging",
        priceLabel: "Custom Quote",
        summary:
          "Sherpa villages, Namche Bazaar, and Tengboche monastery up to Kala Patthar sunrise.",
        maxAltitude: 5545,
        subElevation: "Kala Patthar: 5,545 m",
        backdropImage: primaryHeroImg,
        cardImage: primaryHeroImg,
      },
    ];
  }, [featuredTrips, navTrips, regionNameMap, config.heroBackgroundImage]);

  const safeIndex = activeSlideIndex % slides.length;
  const activeSlide = slides[safeIndex];

  const hasVideo =
    config.heroMediaType === "video" && Boolean(config.heroBackgroundVideo);
  const cloudsActive = config.heroCloudAnimation && !hasVideo;

  useEffect(() => {
    const el = heroSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setHeroInView(entry.isIntersecting);
      },
      { threshold: 0.02 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || paused || !heroInView) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused, heroInView]);

  const stepSlide = (delta: number) => {
    setActiveSlideIndex((prev) => (prev + delta + slides.length) % slides.length);
  };

  const regionHref = activeSlide.regionSlug
    ? `/destinations/region/${encodeURIComponent(activeSlide.regionSlug)}`
    : "/destinations";

  const routeHref = activeSlide.slug
    ? `/destinations/${encodeURIComponent(activeSlide.slug)}`
    : "/destinations";

  return (
    <section
      ref={heroSectionRef}
      data-hero-banner="true"
      data-hero-clouds={cloudsActive ? "true" : "false"}
      data-paused={heroInView ? "false" : "true"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`relative w-full flex flex-col justify-between bg-himalaya-950 overflow-hidden ${
        config.headerTransparentOnHero
          ? "min-h-[100svh] pt-24 sm:pt-28"
          : "min-h-[calc(100svh-88px)] pt-8 sm:pt-10"
      }`}
    >
      {/* Full-bleed Mountain Photography / Video + Smooth Drifting Clouds */}
      <div className="absolute inset-0 overflow-hidden">
        {hasVideo ? (
          <video
            key={config.heroBackgroundVideo}
            src={config.heroBackgroundVideo!}
            poster={activeSlide.backdropImage}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover object-center"
          />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={activeSlide.backdropImage}
            src={activeSlide.backdropImage}
            alt={config.heroBackgroundAlt || `${activeSlide.headingPrefix} ${activeSlide.headingAccent}`}
            className={`h-full w-full object-cover object-[center_35%] transition-opacity duration-500 ${
              cloudsActive ? "animate-hero-kenburns" : ""
            }`}
          />
        )}

        {/* Shared SVG Cloud Gradients */}
        {cloudsActive && (
          <svg width="0" height="0" className="absolute" aria-hidden="true">
            <defs>
              <radialGradient id={`${idPrefix}-warm-wisp`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fff1df" stopOpacity="0.65" />
                <stop offset="52%" stopColor="#fed7aa" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#fed7aa" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${idPrefix}-cool-wisp`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
                <stop offset="58%" stopColor="#dbeafe" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${idPrefix}-valley-warm`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.55" />
                <stop offset="52%" stopColor="#fde68a" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#fff7ed" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${idPrefix}-valley-cloud`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
                <stop offset="58%" stopColor="#e2e8f0" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>
        )}

        {/* Smooth 3-Layer Drifting Mountain Clouds */}
        {cloudsActive && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-x-0 top-[2%] h-[42%] overflow-hidden blur-[12px]"
            >
              <div className="flex h-full w-[200%] animate-cloud-slow opacity-45">
                <UpperMistTile idPrefix={idPrefix} />
                <UpperMistTile idPrefix={idPrefix} />
              </div>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-x-0 top-[26%] h-[40%] overflow-hidden blur-[16px]"
            >
              <div className="flex h-full w-[200%] animate-cloud-mid opacity-35">
                <MidRidgeCloudTile idPrefix={idPrefix} />
                <MidRidgeCloudTile idPrefix={idPrefix} />
              </div>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-x-0 bottom-0 h-[32%] overflow-hidden blur-[14px]"
            >
              <div className="flex h-full w-[200%] animate-cloud-fast opacity-40">
                <LowerCloudSeaTile idPrefix={idPrefix} />
                <LowerCloudSeaTile idPrefix={idPrefix} />
              </div>
            </div>
          </>
        )}

        {/* Deep Blue Atmospheric Gradient Overlay */}
        <div className="absolute inset-0 hero-gradient" />
      </div>

      {/* Main Hero Content Grid */}
      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 py-6 sm:py-8 w-full my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
          {/* Left Featured Trek Spotlight (7 cols) */}
          <div className="lg:col-span-7 text-white">
            {/* Top Small Badge Pill */}
            <div className="inline-flex items-center gap-1.5 bg-himalaya-900/80 backdrop-blur-md border border-sky-300/30 px-3 py-1 rounded-full text-[13.5px] font-bold text-sky-200 mb-3.5">
              <MountainSnow className="w-4 h-4 text-amberpeak-500 shrink-0" />
              <span>{activeSlide.badgeText}</span>
            </div>

            {/* Balanced Display Headline */}
            <h1 className="font-display font-extrabold text-[32px] sm:text-[40px] lg:text-[50px] tracking-tight leading-[1.08] mb-3 drop-shadow-[0_4px_20px_rgba(6,22,43,0.45)]">
              {activeSlide.headingPrefix}{" "}
              {activeSlide.headingAccent && (
                <span className="text-sky-300">{activeSlide.headingAccent}</span>
              )}
            </h1>

            {/* Compact Inline Stats Line */}
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[15px] sm:text-[16px] font-semibold text-sky-100 mb-3">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-sky-300 shrink-0" />
                <span>
                  {activeSlide.days} {activeSlide.days === 1 ? "Day" : "Days"}
                </span>
              </span>
              <span className="text-white/35">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-sky-300 shrink-0" />
                <span>{activeSlide.difficulty}</span>
              </span>
              <span className="text-white/35">·</span>
              <span className="inline-flex items-center gap-1.5 text-amberpeak-500">
                <Tag className="w-4 h-4 shrink-0" />
                <span>{activeSlide.priceLabel}</span>
              </span>
            </div>

            {/* Concise Route Summary */}
            <p className="text-[15.5px] sm:text-[17.5px] text-sky-100/90 leading-relaxed max-w-xl mb-5 line-clamp-2">
              {activeSlide.summary}
            </p>

            {/* Two Clear CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
              <Link
                href={routeHref}
                className="inline-flex items-center justify-center gap-2 bg-himalaya-600 hover:bg-himalaya-500 text-white font-bold text-[15.5px] px-5.5 py-2.5 rounded-lg shadow-lg hover:shadow-himalaya-500/30 transition-all"
              >
                <span>Explore Route</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/destinations"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white font-bold text-[15.5px] px-5.5 py-2.5 rounded-lg transition-all"
              >
                <span>Browse All Treks</span>
              </Link>
            </div>

            {/* Subtle Local Guide Accreditation Line */}
            <div className="inline-flex flex-wrap items-center gap-2 text-[13.5px] sm:text-[14.5px] text-sky-200/85 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>TAAN &amp; NMA licensed · Kathmandu-based guides</span>
            </div>
          </div>

          {/* Right Elevation & Region Callout Card (Desktop only) */}
          <div
            data-hero-elevation-card="true"
            className="hidden lg:col-span-5 lg:flex flex-col items-end justify-end"
          >
            <div className="w-full max-w-[310px] bg-himalaya-950/80 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-2xl text-white">
              <div className="relative h-32 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeSlide.cardImage}
                  alt={activeSlide.regionName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-himalaya-950 via-transparent to-black/20" />
                <span className="absolute top-2.5 left-2.5 bg-himalaya-900/85 border border-white/15 text-sky-200 text-[12.5px] font-bold px-2.5 py-0.5 rounded-full">
                  {activeSlide.regionName}
                </span>
                <Link
                  href={regionHref}
                  aria-label={`Open ${activeSlide.regionName}`}
                  className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-himalaya-600 hover:bg-himalaya-500 text-white flex items-center justify-center shadow-md transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="p-3.5">
                <div className="flex items-center justify-between text-[13.5px] mb-1.5">
                  <span className="text-sky-200/80 font-medium">
                    Elevation Profile
                  </span>
                  <span className="font-extrabold text-amberpeak-500 tabular-nums">
                    {activeSlide.maxAltitude.toLocaleString("en-US")} m peak
                  </span>
                </div>

                {/* Clean Elevation Sparkline SVG */}
                <svg
                  className="w-full h-8 overflow-visible my-0.5"
                  viewBox="0 0 280 36"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M4 30 L58 24 L112 27 L176 7 L232 22 L276 26"
                    stroke="#38BDF8"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4 30 L58 24 L112 27 L176 7 L232 22 L276 26 L276 34 L4 34 Z"
                    fill="#2563EB"
                    fillOpacity="0.18"
                  />
                  <circle
                    cx="176"
                    cy="7"
                    r="4"
                    fill="#F59E0B"
                    stroke="#06162B"
                    strokeWidth="1.5"
                  />
                </svg>

                <div className="flex items-center justify-between text-[12.5px] text-sky-100/80 font-semibold pt-1.5 border-t border-white/10">
                  <span>1,400 m (KTM)</span>
                  <span className="truncate ml-2">{activeSlide.subElevation}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Slide Indicators (01 / 04) */}
      <div className="relative z-10 max-w-6xl mx-auto pl-5 pr-20 sm:pl-8 sm:pr-24 lg:px-12 pb-5 w-full flex items-center justify-between gap-4 border-t border-white/10 pt-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={`${s.slug || idx}-${idx}`}
                type="button"
                onClick={() => setActiveSlideIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === safeIndex
                    ? "w-7 bg-amberpeak-500"
                    : "w-2 bg-white/35 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-display font-bold tracking-wider text-sky-200 tabular-nums">
            {String(safeIndex + 1).padStart(2, "0")} /{" "}
            {String(slides.length).padStart(2, "0")}
          </span>
        </div>

        {slides.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepSlide(-1)}
              aria-label="Previous Featured Trek"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-himalaya-600 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepSlide(1)}
              aria-label="Next Featured Trek"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-himalaya-600 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Floating Quick WhatsApp Action */}
      {config.showFloatingWhatsapp && (
        <a
          href={formatWhatsappHref(whatsappNumber)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_28px_rgba(37,211,102,0.45)] hover:scale-110 transition-transform"
        >
          <WhatsAppIcon className="h-7 w-7" />
        </a>
      )}
    </section>
  );
}
