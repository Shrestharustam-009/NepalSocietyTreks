"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Mountain,
  Star,
} from "lucide-react";
import { formatRs, resolveDisplayPrices } from "@/lib/booking";
import { formatSeasonRange } from "@/lib/weather-locations";
import type {
  DestinationTaxonomyDTO,
  HomepageConfigDTO,
  TripDTO,
} from "@/lib/types";

function TripShowcaseCard({
  trip,
  config,
}: {
  trip: TripDTO;
  config: HomepageConfigDTO;
}) {
  const badgeText = trip.badge;

  const reviewCount = trip.reviews.length;
  const avgRating =
    reviewCount > 0
      ? (
          trip.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
        ).toFixed(1)
      : null;

  const displayPrices = resolveDisplayPrices({
    priceNpr: trip.price,
    priceUsd: trip.priceUsd,
    priceEur: trip.priceEur,
    mode: trip.priceCurrencyDisplay,
  });
  const formattedPrice = displayPrices[0]?.formatted ?? formatRs(trip.price);
  const secondaryPrice =
    displayPrices.length > 1
      ? displayPrices
          .slice(1)
          .map((p) => p.formatted)
          .join(" · ")
      : null;

  return (
    <Link
      href={`/destinations/${trip.slug}`}
      className="group flex h-full flex-col rounded-[8px] border border-stone-200/90 bg-white overflow-hidden transition-all duration-200 hover:border-stone-300 hover:shadow-[0_6px_18px_rgba(15,23,42,0.06)]"
    >
      {/* Photographic Card Header */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={trip.image}
          alt={trip.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />

        {/* Optional Admin Badge (only shown when explicitly set) */}
        {badgeText && (
          <span
            className="absolute top-3 left-3 rounded-[4px] px-2.5 py-1 text-[11.5px] font-semibold text-white shadow-xs"
            style={{ backgroundColor: config.primaryColor }}
          >
            {badgeText}
          </span>
        )}

        {/* Top Right Duration Tag */}
        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-[4px] bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-800 shadow-2xs">
          <Clock className="h-3.5 w-3.5 text-slate-500" />
          <span>
            {trip.days} {trip.days === 1 ? "Day" : "Days"}
          </span>
        </span>

        {/* Bottom Location Line */}
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-white">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-white/95 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-white/85" />
            <span className="truncate">{trip.area}</span>
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white/90 shrink-0">
            {trip.country}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5 space-y-2.5">
        {/* Metadata Line */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 truncate">
            <span>{trip.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Mountain className="h-3.5 w-3.5 text-slate-400" />
              {trip.maxAltitude.toLocaleString("en-US")}m
            </span>
          </span>

          {avgRating ? (
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 shrink-0">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{avgRating}</span>
              <span className="text-slate-400 font-normal">({reviewCount})</span>
            </span>
          ) : (
            <span className="truncate text-slate-500 shrink-0">
              {formatSeasonRange(trip.seasonMonths)}
            </span>
          )}
        </div>

        {/* Title & Tagline */}
        <div className="space-y-1.5">
          <h3 className="font-heading text-[17px] sm:text-[18px] font-semibold text-slate-900 leading-snug line-clamp-1 group-hover:text-[var(--brand-primary)] transition-colors">
            {trip.name}
          </h3>
          <p className="text-[14px] text-slate-600 leading-relaxed line-clamp-2">
            {trip.tagline}
          </p>
        </div>

        {/* Pricing & Action Footer */}
        <div className="mt-auto pt-3.5 border-t border-stone-100 flex items-end justify-between gap-2">
          {trip.priceDisplayMode === "HIDDEN" ? (
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Custom Quote
              </span>
              <span className="font-heading text-[15.5px] font-semibold text-slate-900">
                Price on Request
              </span>
            </div>
          ) : (
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {trip.priceDisplayMode === "STARTING_FROM"
                  ? "Starting from"
                  : "From"}
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-heading text-[18px] font-semibold text-slate-900 tabular-nums">
                  {formattedPrice}
                </span>
                <span className="text-xs text-slate-500">/ person</span>
              </div>
              {secondaryPrice && (
                <span className="block text-[11.5px] text-slate-500 tabular-nums">
                  {secondaryPrice}
                </span>
              )}
            </div>
          )}

          <span
            className="inline-flex items-center gap-1 text-[13.5px] font-semibold transition-all group-hover:gap-1.5 shrink-0"
            style={{ color: config.primaryColor }}
          >
            <span>View Trip</span>
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function MostSellingTrips({
  config,
  trips,
  taxonomy,
}: {
  config: HomepageConfigDTO;
  trips: TripDTO[];
  taxonomy: DestinationTaxonomyDTO;
}) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeSlide, setActiveSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of taxonomy.categories) {
      map.set(c.slug, c.name);
    }
    return map;
  }, [taxonomy.categories]);

  const filterTabs = useMemo(() => {
    const seen = new Set<string>();
    for (const t of trips) {
      for (const c of t.categories) {
        seen.add(c);
      }
    }
    return Array.from(seen).map((slug) => ({
      slug,
      label: categoryNameMap.get(slug) || slug,
    }));
  }, [trips, categoryNameMap]);

  const visibleTrips = useMemo(() => {
    if (activeCategory === "all") return trips;
    return trips.filter((t) => t.categories.includes(activeCategory));
  }, [trips, activeCategory]);

  if (!config.mostSellingEnabled || trips.length === 0) {
    return null;
  }

  const isSlider = visibleTrips.length > 3;
  const maxStep = Math.max(visibleTrips.length - 3, 1);

  const handleCategoryChange = (slug: string) => {
    setActiveCategory(slug);
    setActiveSlide(0);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  const getStepPx = (el: HTMLDivElement) => {
    const cardWidth =
      el.clientWidth >= 1024
        ? (el.clientWidth - 40) / 3
        : el.clientWidth >= 640
          ? (el.clientWidth - 20) / 2
          : el.clientWidth;
    return cardWidth + 20;
  };

  const scrollTrack = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * getStepPx(el), behavior: "smooth" });
  };

  const scrollToSlide = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: idx * getStepPx(el), behavior: "smooth" });
    setActiveSlide(idx);
  };

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.round(el.scrollLeft / Math.max(getStepPx(el), 1));
    setActiveSlide(Math.min(Math.max(step, 0), maxStep));
  };

  return (
    <section className="w-full bg-white py-11 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Centered Editorial Heading */}
        <div className="mx-auto max-w-2xl text-center space-y-2">
          {config.mostSellingEyebrow && (
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: config.primaryColor }}
            >
              {config.mostSellingEyebrow}
            </p>
          )}

          <h2 className="font-heading text-[24px] sm:text-[30px] font-semibold text-slate-900 tracking-tight leading-snug">
            {config.mostSellingTitle}
          </h2>

          {config.mostSellingSubtitle && (
            <p className="text-[14.5px] sm:text-[16px] text-slate-500 leading-relaxed max-w-xl mx-auto">
              {config.mostSellingSubtitle}
            </p>
          )}
        </div>

        {/* Optional Quick Category Filter Tabs */}
        {config.mostSellingShowFilters && filterTabs.length > 1 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handleCategoryChange("all")}
              className={`whitespace-nowrap rounded-[6px] px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                activeCategory === "all"
                  ? "text-white"
                  : "bg-white border border-stone-200 text-slate-600 hover:border-stone-300 hover:text-slate-900"
              }`}
              style={
                activeCategory === "all"
                  ? { backgroundColor: config.primaryColor }
                  : undefined
              }
            >
              All ({trips.length})
            </button>
            {filterTabs.map((tab) => {
              const active = activeCategory === tab.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => handleCategoryChange(tab.slug)}
                  className={`whitespace-nowrap rounded-[6px] px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "text-white"
                      : "bg-white border border-stone-200 text-slate-600 hover:border-stone-300 hover:text-slate-900"
                  }`}
                  style={
                    active ? { backgroundColor: config.primaryColor } : undefined
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* 3-Card Showcase Row OR Horizontal Slider when > 3 packages */}
        <div className="mt-6 sm:mt-8">
          {isSlider ? (
            <div className="space-y-5">
              <div
                ref={trackRef}
                onScroll={handleTrackScroll}
                className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-2 -mx-1 px-1"
              >
                {visibleTrips.map((trip) => (
                  <div
                    key={trip.id}
                    className="w-[86%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-13.33px)] shrink-0 snap-start"
                  >
                    <TripShowcaseCard trip={trip} config={config} />
                  </div>
                ))}
              </div>

              {/* Slider Prev/Next Controls + Pagination Dots */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollTrack(-1)}
                  aria-label="Previous popular trips"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-2">
                  {Array.from({ length: maxStep + 1 }).map((_, idx) => {
                    const isActive = activeSlide === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Slide ${idx + 1}`}
                        onClick={() => scrollToSlide(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          isActive ? "w-7" : "w-2 bg-stone-300 hover:bg-stone-400"
                        }`}
                        style={
                          isActive
                            ? { backgroundColor: config.accentColor }
                            : undefined
                        }
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => scrollTrack(1)}
                  aria-label="Next popular trips"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 lg:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTrips.map((trip) => (
                <TripShowcaseCard key={trip.id} trip={trip} config={config} />
              ))}
            </div>
          )}
        </div>

        {/* Clean Centered CTA Footer */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <Link
            href={config.mostSellingCtaHref || "/destinations"}
            className="inline-flex items-center gap-2 rounded-[6px] border border-stone-300 bg-white px-5 py-2.5 text-[14px] font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors"
          >
            <span>{config.mostSellingCtaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
