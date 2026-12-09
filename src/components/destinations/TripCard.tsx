"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Clock,
  Gauge,
  MapPin,
  Mountain,
  Star,
} from "lucide-react";
import type { TripDTO } from "@/lib/types";
import { formatRs, resolveDisplayPrices } from "@/lib/booking";
import { formatSeasonRange } from "@/lib/weather-locations";

export function TripCard({
  trip,
  index = 0,
  variant = "default",
}: {
  trip: TripDTO;
  index?: number;
  variant?: "default" | "showcase";
}) {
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

  if (variant === "showcase") {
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

    const rankBadge = trip.badge || `#${index + 1} Popular`;
    const bestSeasonLabel =
      formatSeasonRange(trip.seasonMonths) || "Mar–May, Sep–Nov";

    return (
      <Link
        href={`/destinations/${trip.slug}`}
        className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200/85 bg-white shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden"
      >
        <div>
          {/* Card Top Image with Dark Location Pill (Left) & Amber Rank Pill (Right) */}
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={trip.image || "/images/trips/everest.jpg"}
              alt={trip.name}
              loading="eager"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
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
          </div>

          {/* Card Body: Title, Short Summary & 2x2 Spec Box */}
          <div className="p-4 pb-3">
            <h3 className="font-display font-bold text-[17.5px] sm:text-[18px] text-slate-950 group-hover:text-himalaya-600 transition-colors tracking-tight mb-1.5 line-clamp-1">
              {trip.name}
            </h3>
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
            <div className="min-w-0">
              <div className="text-[11.5px] font-medium text-slate-400">
                Custom Quote
              </div>
              <div className="font-display font-bold text-[15.5px] text-slate-950 mt-0.5 truncate">
                Price on Request
              </div>
            </div>
          ) : (
            <div className="min-w-0">
              <div className="text-[11.5px] font-medium text-slate-400">
                Starting from
              </div>
              <div className="flex items-baseline gap-1 mt-0.5 flex-wrap">
                <span className="font-display font-extrabold text-[17.5px] sm:text-[18.5px] text-slate-950 tabular-nums">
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

          <span className="inline-flex items-center gap-1.5 bg-himalaya-50 group-hover:bg-himalaya-600 text-himalaya-700 group-hover:text-white border border-himalaya-100 group-hover:border-himalaya-600 font-bold text-[12.5px] px-3 py-2 rounded-lg transition-all shrink-0 whitespace-nowrap">
            <span>View itinerary</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/destinations/${trip.slug}`}
      className="group flex h-full flex-col rounded-[8px] border border-stone-200/90 bg-white overflow-hidden transition-all duration-200 hover:border-stone-300 hover:shadow-[0_6px_18px_rgba(15,23,42,0.06)]"
    >
      {/* Photographic Card Header */}
      <div className="relative aspect-[14/10] w-full overflow-hidden bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={trip.image || "/images/trips/everest.jpg"}
          alt={trip.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />

        {/* Optional Admin Badge */}
        {trip.badge && (
          <span className="absolute top-2.5 left-2.5 rounded-[4px] bg-[var(--brand-primary)] px-2 py-0.5 text-[10.5px] font-semibold text-white shadow-xs">
            {trip.badge}
          </span>
        )}

        {/* Top Right Duration Tag */}
        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-[4px] bg-white/95 px-2 py-0.5 text-[11px] font-medium text-slate-800 shadow-2xs">
          <Clock className="h-3 w-3 text-slate-500" />
          <span>
            {trip.days} {trip.days === 1 ? "Day" : "Days"}
          </span>
        </span>

        {/* Bottom Location Line */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-white/95 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-white/85" />
            <span className="truncate">{trip.area}</span>
          </span>
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-white/90 shrink-0">
            {trip.country}
          </span>
        </div>
      </div>

      {/* Editorial Body */}
      <div className="flex flex-1 flex-col p-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-500">
          <span className="inline-flex items-center gap-1.5 truncate">
            <span>{trip.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Mountain className="h-3 w-3 text-slate-400" />
              {trip.maxAltitude.toLocaleString("en-US")}m
            </span>
          </span>

          {avgRating ? (
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 shrink-0">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span>{avgRating}</span>
              <span className="text-slate-400 font-normal">({reviewCount})</span>
            </span>
          ) : (
            <span className="truncate text-slate-500 shrink-0">
              {formatSeasonRange(trip.seasonMonths)}
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="font-heading text-[15.5px] font-semibold text-slate-900 leading-snug line-clamp-1 group-hover:text-[var(--brand-primary)] transition-colors">
            {trip.name}
          </h3>
          <p className="text-[13px] text-slate-600 leading-relaxed line-clamp-2">
            {trip.tagline}
          </p>
        </div>

        {/* Pricing & Action Footer */}
        <div className="mt-auto pt-3 border-t border-stone-100 flex items-end justify-between gap-2">
          {trip.priceDisplayMode === "HIDDEN" ? (
            <div>
              <span className="block text-[10.5px] font-medium uppercase tracking-wider text-slate-400">
                Custom Quote
              </span>
              <span className="font-heading text-[14.5px] font-semibold text-slate-900">
                Price on Request
              </span>
            </div>
          ) : (
            <div>
              <span className="block text-[10.5px] font-medium uppercase tracking-wider text-slate-400">
                {trip.priceDisplayMode === "STARTING_FROM"
                  ? "Starting from"
                  : "From"}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-heading text-[16px] font-semibold text-slate-900 tabular-nums">
                  {formattedPrice}
                </span>
                <span className="text-[11.5px] text-slate-500">/ person</span>
              </div>
              {secondaryPrice && (
                <span className="block text-[10.5px] text-slate-500 tabular-nums">
                  {secondaryPrice}
                </span>
              )}
            </div>
          )}

          <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--brand-primary)] transition-all group-hover:gap-1.5 shrink-0">
            <span>View Trip</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
