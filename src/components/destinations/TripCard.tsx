"use client";

import Link from "next/link";
import { ArrowRight, Clock, MapPin, Mountain, Star } from "lucide-react";
import type { TripDTO } from "@/lib/types";
import { formatRs, resolveDisplayPrices } from "@/lib/booking";
import { formatSeasonRange } from "@/lib/weather-locations";

export function TripCard({ trip }: { trip: TripDTO; index?: number }) {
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
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={trip.image || "/images/trips/everest.jpg"}
          alt={trip.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/10 to-transparent" />

        {/* Optional Admin Badge */}
        {trip.badge && (
          <span className="absolute top-2.5 left-2.5 rounded-[4px] bg-[var(--brand-primary)] px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
            {trip.badge}
          </span>
        )}

        {/* Top Right Duration Tag */}
        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-[4px] bg-white/95 px-2 py-0.5 text-[10.5px] font-medium text-slate-800 shadow-2xs">
          <Clock className="h-3 w-3 text-slate-500" />
          <span>
            {trip.days} {trip.days === 1 ? "Day" : "Days"}
          </span>
        </span>

        {/* Bottom Location Line */}
        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2 text-white">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/95 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-white/80" />
            <span className="truncate">{trip.area}</span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/85 shrink-0">
            {trip.country}
          </span>
        </div>
      </div>

      {/* Compact Editorial Body */}
      <div className="flex flex-1 flex-col p-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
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
          <h3 className="font-heading text-[14px] font-semibold text-slate-900 leading-snug line-clamp-1 group-hover:text-[var(--brand-primary)] transition-colors">
            {trip.name}
          </h3>
          <p className="text-[12px] text-slate-500 leading-relaxed line-clamp-2">
            {trip.tagline}
          </p>
        </div>

        {/* Pricing & Action Footer */}
        <div className="mt-auto pt-2.5 border-t border-stone-100 flex items-end justify-between gap-2">
          {trip.priceDisplayMode === "HIDDEN" ? (
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Custom Quote
              </span>
              <span className="font-heading text-[13.5px] font-semibold text-slate-900">
                Price on Request
              </span>
            </div>
          ) : (
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                {trip.priceDisplayMode === "STARTING_FROM"
                  ? "Starting from"
                  : "From"}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-heading text-[15px] font-semibold text-slate-900 tabular-nums">
                  {formattedPrice}
                </span>
                <span className="text-[11px] text-slate-400">/ person</span>
              </div>
              {secondaryPrice && (
                <span className="block text-[10px] text-slate-400 tabular-nums">
                  {secondaryPrice}
                </span>
              )}
            </div>
          )}

          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] transition-all group-hover:gap-1.5 shrink-0">
            <span>View Trip</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
