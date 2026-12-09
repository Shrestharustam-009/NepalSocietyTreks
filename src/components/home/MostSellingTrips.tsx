"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gauge,
  MapPin,
  Mountain,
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
  rankIndex,
}: {
  trip: TripDTO;
  rankIndex: number;
}) {
  const rankBadge = trip.badge || `#${rankIndex + 1} Popular`;
  const rawArea = (trip.area || "").trim();
  const rawCountry = (trip.country || "").trim();
  const countryFormatted = rawCountry
    ? rawCountry.charAt(0).toUpperCase() + rawCountry.slice(1)
    : "";
  const locationLabel =
    rawArea &&
    countryFormatted &&
    rawArea.toLowerCase().includes(rawCountry.toLowerCase())
      ? rawArea
      : [rawArea, countryFormatted].filter(Boolean).join(", ");
  const bestSeasonLabel = formatSeasonRange(trip.seasonMonths) || "Mar–May, Sep–Nov";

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
    <div className="w-[78vw] sm:w-[calc(50%-9px)] lg:w-[calc(33.333%-12px)] shrink-0 snap-start bg-white rounded-2xl border border-slate-200/85 shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden flex flex-col justify-between group">
      <div>
        {/* Card Top Image with Dark Location Pill (Left) & Amber Rank Pill (Right) */}
        <Link
          href={`/destinations/${trip.slug}`}
          className="block relative h-44 sm:h-48 overflow-hidden bg-slate-100"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={trip.image}
            alt={trip.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />

          {locationLabel && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 bg-slate-900/80 backdrop-blur-xs text-white text-[11.5px] font-semibold px-2.5 py-1 rounded-full max-w-[58%]">
              <MapPin className="w-3.5 h-3.5 text-amberpeak-500 shrink-0" />
              <span className="truncate">{locationLabel}</span>
            </span>
          )}

          <span className="absolute top-3 right-3 bg-amberpeak-500 text-white text-[11.5px] font-bold px-2.5 py-1 rounded-full shadow-xs">
            {rankBadge}
          </span>
        </Link>

        {/* Card Body: Title, Short Summary & 2x2 Spec Box */}
        <div className="p-4 pb-3">
          <Link href={`/destinations/${trip.slug}`}>
            <h3 className="font-display font-bold text-[17.5px] sm:text-[18.5px] text-slate-950 group-hover:text-himalaya-600 transition-colors tracking-tight mb-1.5 line-clamp-1">
              {trip.name}
            </h3>
          </Link>
          <p className="text-[13.5px] text-slate-500 leading-snug line-clamp-2 mb-3 min-h-[38px]">
            {trip.tagline}
          </p>

          {/* 2x2 Light Gray Spec Grid */}
          <div className="grid grid-cols-2 border border-slate-200/80 rounded-xl bg-slate-50/75 divide-y divide-slate-200/70">
            <div className="px-3 py-2.5 border-r border-slate-200/70">
              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Duration</span>
              </div>
              <div className="font-display font-bold text-[13px] text-slate-900 mt-0.5 tabular-nums">
                {trip.days} {trip.days === 1 ? "day" : "days"}
              </div>
            </div>

            <div className="px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
                <Mountain className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Max altitude</span>
              </div>
              <div className="font-display font-bold text-[13px] text-slate-900 mt-0.5 tabular-nums">
                {trip.maxAltitude.toLocaleString("en-US")} m
              </div>
            </div>

            <div className="px-3 py-2.5 border-r border-slate-200/70">
              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
                <Gauge className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Difficulty</span>
              </div>
              <div className="font-display font-bold text-[13px] text-slate-900 mt-0.5 truncate">
                {trip.difficulty}
              </div>
            </div>

            <div className="px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Best season</span>
              </div>
              <div className="font-display font-bold text-[13px] text-slate-900 mt-0.5 truncate">
                {bestSeasonLabel}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer: Starting Price & Soft Pill 'View itinerary ->' */}
      <div className="px-4 pb-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        {trip.priceDisplayMode === "HIDDEN" ? (
          <div>
            <div className="text-[11.5px] font-medium text-slate-400">
              Custom Quote
            </div>
            <div className="font-display font-bold text-[16px] text-slate-950 mt-0.5">
              Price on Request
            </div>
          </div>
        ) : (
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-slate-400">
              {trip.priceDisplayMode === "STARTING_FROM"
                ? "Starting from"
                : "Starting from"}
            </div>
            <div className="flex items-baseline gap-1 mt-0.5 flex-wrap">
              <span className="font-display font-extrabold text-[18px] sm:text-[19px] text-slate-950 tabular-nums">
                {formattedPrice}
              </span>
              <span className="text-xs text-slate-400">/ person</span>
            </div>
            {secondaryPrice && (
              <div className="text-[11px] text-slate-500 tabular-nums truncate">
                {secondaryPrice}
              </div>
            )}
          </div>
        )}

        <Link
          href={`/destinations/${trip.slug}`}
          className="inline-flex items-center gap-1.5 bg-himalaya-50 hover:bg-himalaya-600 text-himalaya-700 hover:text-white border border-himalaya-100 hover:border-himalaya-600 font-bold text-[12.5px] sm:text-[13px] px-3.5 py-2 rounded-lg transition-all shrink-0"
        >
          <span>View itinerary</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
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

  const handleCategoryChange = (slug: string) => {
    setActiveCategory(slug);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  const slideTrips = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(340, el.clientWidth * 0.92);
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <section
      id="best-selling-section"
      className="w-full py-10 sm:py-12 bg-slate-50/80 border-b border-slate-200/70"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-6 h-[2px] bg-himalaya-600" />
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-himalaya-600">
                {config.mostSellingEyebrow || "Popular Himalayan Journeys"}
              </span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-[30px] text-himalaya-900 tracking-tight">
              {config.mostSellingTitle || "Most Selling Trips"}
            </h2>
          </div>

          <p className="text-sm sm:text-[15px] text-slate-600 max-w-md leading-relaxed">
            {config.mostSellingSubtitle ||
              "Handcrafted high-altitude treks led by native Sherpa guides with transparent pricing and acclimatization-first itineraries."}
          </p>
        </div>

        {/* Optional Admin Quick Category Filter Pills */}
        {config.mostSellingShowFilters && filterTabs.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <button
              type="button"
              onClick={() => handleCategoryChange("all")}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                activeCategory === "all"
                  ? "bg-himalaya-600 text-white shadow-2xs"
                  : "bg-white border border-slate-200 text-slate-700 hover:border-himalaya-600"
              }`}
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
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-himalaya-600 text-white font-bold shadow-2xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:border-himalaya-600"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* 3-Card Carousel Wrapper with Overlaid Circular Edge Arrows */}
        <div className="relative">
          {visibleTrips.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => slideTrips(-1)}
                aria-label="Previous Trips"
                className="flex items-center justify-center w-8 h-8 rounded-full bg-white text-himalaya-900 border border-slate-200 shadow-md hover:bg-himalaya-600 hover:text-white hover:border-himalaya-600 transition-all absolute -left-2 sm:-left-4 top-[44%] -translate-y-1/2 z-20 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => slideTrips(1)}
                aria-label="Next Trips"
                className="flex items-center justify-center w-8 h-8 rounded-full bg-white text-himalaya-900 border border-slate-200 shadow-md hover:bg-himalaya-600 hover:text-white hover:border-himalaya-600 transition-all absolute -right-2 sm:-right-4 top-[44%] -translate-y-1/2 z-20 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          <div
            ref={trackRef}
            className="flex gap-4.5 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1.5 px-1 scroll-smooth"
          >
            {visibleTrips.map((trip, idx) => (
              <TripShowcaseCard key={trip.id} trip={trip} rankIndex={idx} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
