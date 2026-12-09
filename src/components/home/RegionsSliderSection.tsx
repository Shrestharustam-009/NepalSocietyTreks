"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type {
  DestinationRegionDTO,
  HomepageConfigDTO,
  NavTripDTO,
} from "@/lib/types";

interface RegionTelemetry {
  count: number;
  minDays: number;
  maxDays: number;
  maxAltitude: number;
}

export function RegionsSliderSection({
  config,
  regions,
  navTrips,
}: {
  config: HomepageConfigDTO;
  regions: DestinationRegionDTO[];
  navTrips: NavTripDTO[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  const orderedRegions = useMemo(() => {
    if (!regions.length) return [];
    const selected = config.regionsSelectedIds ?? [];
    if (selected.length === 0) return regions;
    const byId = new Map(regions.map((r) => [r.id, r]));
    const resolved = selected
      .map((id) => byId.get(id))
      .filter((r): r is DestinationRegionDTO => Boolean(r));
    return resolved.length > 0 ? resolved : regions;
  }, [regions, config.regionsSelectedIds]);

  const statsBySlug = useMemo(() => {
    const map = new Map<string, RegionTelemetry>();
    for (const trip of navTrips) {
      if (!trip.region) continue;
      const existing = map.get(trip.region);
      if (!existing) {
        map.set(trip.region, {
          count: 1,
          minDays: trip.days,
          maxDays: trip.days,
          maxAltitude: trip.maxAltitude,
        });
      } else {
        existing.count += 1;
        if (trip.days < existing.minDays) existing.minDays = trip.days;
        if (trip.days > existing.maxDays) existing.maxDays = trip.days;
        if (trip.maxAltitude > existing.maxAltitude) {
          existing.maxAltitude = trip.maxAltitude;
        }
      }
    }
    return map;
  }, [navTrips]);

  const slideRegions = useCallback((direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = 380;
    if (direction === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 16) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    } else if (direction === -1 && el.scrollLeft <= 16) {
      el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    } else {
      el.scrollBy({ left: direction * step, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    if (!config.regionsAutoPlay || paused || orderedRegions.length <= 3) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      slideRegions(1);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [config.regionsAutoPlay, paused, orderedRegions.length, slideRegions]);

  if (!config.regionsEnabled || orderedRegions.length === 0) {
    return null;
  }

  return (
    <section
      id="regions-section"
      data-regions-slider="true"
      className="w-full py-10 sm:py-12 bg-himalaya-50/60 border-b border-himalaya-100/80"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12">
        {/* Section Heading Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-6 h-[2px] bg-himalaya-600" />
              <span className="text-[13.5px] font-extrabold uppercase tracking-[0.16em] text-himalaya-600">
                {config.regionsEyebrow || "Explore By Sanctuary"}
              </span>
            </div>
            <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] text-himalaya-900 tracking-tight">
              {config.regionsTitle || "Trekking Regions in Nepal"}
            </h2>
            <p className="text-slate-600 text-[15.5px] sm:text-[17px] mt-1.5 max-w-2xl leading-relaxed">
              {config.regionsSubtitle ||
                "Click any region card below to browse all treks in that sanctuary, read our in-depth regional guide, and explore region-specific details."}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {orderedRegions.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => slideRegions(-1)}
                  aria-label="Previous Region"
                  className="w-8 h-8 rounded-full bg-white border border-himalaya-100 hover:bg-himalaya-600 hover:text-white text-himalaya-900 flex items-center justify-center shadow-2xs transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => slideRegions(1)}
                  aria-label="Next Region"
                  className="w-8 h-8 rounded-full bg-white border border-himalaya-100 hover:bg-himalaya-600 hover:text-white text-himalaya-900 flex items-center justify-center shadow-2xs transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Balanced Image-Dominant Region Slider */}
        <div
          ref={trackRef}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 scroll-smooth"
        >
          {orderedRegions.map((region) => {
            const stats = statsBySlug.get(region.slug);
            const count = stats?.count ?? 0;
            const trekCountLabel =
              count > 0
                ? `${count} ${count === 1 ? "Trek" : "Treks"}`
                : "Custom Expedition";
            const maxAltLabel =
              stats && stats.maxAltitude > 0
                ? `Up to ${stats.maxAltitude.toLocaleString("en-US")} m`
                : region.countrySlug
                  ? region.countrySlug.charAt(0).toUpperCase() +
                    region.countrySlug.slice(1)
                  : "Nepal";

            return (
              <Link
                key={region.id}
                href={`/destinations/region/${encodeURIComponent(region.slug)}`}
                className="w-[75vw] sm:w-[calc(50%-8px)] lg:w-[calc(25%-12px)] h-[350px] sm:h-[375px] shrink-0 snap-start relative rounded-xl overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 group border border-white/60 bg-himalaya-950"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={region.heroImage}
                  alt={region.name}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-himalaya-950 via-himalaya-950/35 to-black/15" />

                {/* Top Pills */}
                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                  <span className="bg-white/95 text-himalaya-900 text-[12.5px] font-extrabold px-2.5 py-0.5 rounded-full shadow-2xs">
                    {trekCountLabel}
                  </span>
                  <span className="bg-himalaya-900/75 backdrop-blur-xs text-sky-200 text-[12.5px] font-bold px-2.5 py-0.5 rounded-full border border-white/15">
                    {maxAltLabel}
                  </span>
                </div>

                {/* Bottom Title, Blurb & Amber CTA */}
                <div className="absolute bottom-0 inset-x-0 p-4.5 text-white">
                  <h3 className="font-display font-extrabold text-[20.5px] tracking-tight mb-1.5 group-hover:text-sky-300 transition-colors leading-snug">
                    {region.name}
                  </h3>
                  <p className="text-[14.5px] text-slate-200/90 leading-snug line-clamp-2 mb-3">
                    {region.blurb ||
                      "Explore curated high-altitude trekking trails, mountain sanctuaries, and native cultural villages."}
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-[13px] font-extrabold uppercase tracking-wider text-amberpeak-500 group-hover:translate-x-1 transition-transform">
                    <span>Explore {region.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
