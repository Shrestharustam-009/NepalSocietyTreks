"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, Compass, ArrowUpRight, X, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TripCard } from "@/components/destinations/TripCard";
import type { DestinationTaxonomyDTO, TripDTO } from "@/lib/types";

function FilterChip({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] px-3 py-1.5 text-[11px] font-heading font-semibold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
        active
          ? "bg-[var(--brand-primary)] text-white shadow-2xs"
          : "bg-white text-slate-600 border border-stone-200/90 hover:border-stone-300 hover:bg-stone-50 hover:text-slate-900"
      }`}
    >
      <span>{children}</span>
      {typeof count === "number" && (
        <span
          className={`text-[10px] font-sans font-medium px-1.5 py-0.5 rounded-[4px] transition-colors tabular-nums ${
            active
              ? "bg-white/20 text-white"
              : "bg-stone-100 text-slate-500 group-hover:bg-stone-200 group-hover:text-slate-700"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function DestinationsCatalogClient({
  trips,
  taxonomy,
}: {
  trips: TripDTO[];
  taxonomy: DestinationTaxonomyDTO;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlQuery = searchParams.get("q") || "";
  const [q, setQ] = useState(urlQuery);
  const [showAtlasIndex, setShowAtlasIndex] = useState(false);

  useEffect(() => {
    setQ(urlQuery);
  }, [urlQuery]);

  const { countries, categories, regions } = taxonomy;

  const rawCountry = searchParams.get("country");
  const rawCategory = searchParams.get("category");
  const rawRegion = searchParams.get("region");
  const rawDuration = searchParams.get("duration") || "";
  const rawPrice = searchParams.get("price") || "";

  const country =
    rawCountry && countries.some((c) => c.slug === rawCountry)
      ? rawCountry
      : undefined;
  const category =
    rawCategory && categories.some((c) => c.slug === rawCategory)
      ? rawCategory
      : undefined;
  const region =
    rawRegion && regions.some((r) => r.slug === rawRegion)
      ? rawRegion
      : undefined;

  const duration = ["1-5", "6-10", "11-16", "17+"].includes(rawDuration)
    ? rawDuration
    : undefined;
  const price = ["under-50k", "50k-150k", "150k-300k", "300k+"].includes(
    rawPrice
  )
    ? rawPrice
    : undefined;

  const activeCategoryObj = category
    ? categories.find((c) => c.slug === category)
    : undefined;
  const visibleRegions = country
    ? regions.filter((r) => r.countrySlug === country)
    : regions;

  const setFilter = (patch: {
    country?: string | undefined;
    category?: string | undefined;
    region?: string | undefined;
    duration?: string | undefined;
    price?: string | undefined;
    q?: string | undefined;
  }) => {
    const next = new URLSearchParams(searchParams.toString());
    const merged = {
      country: "country" in patch ? patch.country : country,
      category: "category" in patch ? patch.category : category,
      region: "region" in patch ? patch.region : region,
      duration: "duration" in patch ? patch.duration : duration,
      price: "price" in patch ? patch.price : price,
      q: "q" in patch ? patch.q : q.trim() || undefined,
    };
    if (merged.country) next.set("country", merged.country);
    else next.delete("country");
    if (merged.category) next.set("category", merged.category);
    else next.delete("category");
    if (merged.region) next.set("region", merged.region);
    else next.delete("region");
    if (merged.duration) next.set("duration", merged.duration);
    else next.delete("duration");
    if (merged.price) next.set("price", merged.price);
    else next.delete("price");
    if ("q" in patch) {
      if (merged.q) next.set("q", merged.q);
      else next.delete("q");
    }

    const qs = next.toString();
    router.replace(qs ? `/destinations?${qs}` : "/destinations", {
      scroll: false,
    });
  };

  // Filtered trips matching current selections & query
  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    return trips.filter((t) => {
      if (country && t.country !== country) return false;
      if (category && !t.categories.includes(category)) return false;
      if (region && t.region !== region) return false;
      if (
        query &&
        !`${t.name} ${t.area} ${t.tagline}`.toLowerCase().includes(query)
      ) {
        return false;
      }
      if (duration) {
        if (duration === "1-5" && (t.days < 1 || t.days > 5)) return false;
        if (duration === "6-10" && (t.days < 6 || t.days > 10)) return false;
        if (duration === "11-16" && (t.days < 11 || t.days > 16)) return false;
        if (duration === "17+" && t.days < 17) return false;
      }
      if (price) {
        if (price === "under-50k" && t.price >= 50000) return false;
        if (price === "50k-150k" && (t.price < 50000 || t.price > 150000))
          return false;
        if (price === "150k-300k" && (t.price <= 150000 || t.price > 300000))
          return false;
        if (price === "300k+" && t.price <= 300000) return false;
      }
      return true;
    });
  }, [trips, country, category, region, duration, price, q]);

  // Trip counts per country
  const countryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of trips) {
      if (t.country) {
        map.set(t.country, (map.get(t.country) ?? 0) + 1);
      }
    }
    return map;
  }, [trips]);

  // Trip counts per category
  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of trips) {
      if (!country || t.country === country) {
        for (const cat of t.categories) {
          map.set(cat, (map.get(cat) ?? 0) + 1);
        }
      }
    }
    return map;
  }, [trips, country]);

  // Trip counts per region
  const regionCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of trips) {
      if (
        (!country || t.country === country) &&
        (!category || t.categories.includes(category))
      ) {
        if (t.region) {
          map.set(t.region, (map.get(t.region) ?? 0) + 1);
        }
      }
    }
    return map;
  }, [trips, country, category]);

  const countryFilteredCount = useMemo(() => {
    return trips.filter((t) => !country || t.country === country).length;
  }, [trips, country]);

  const categoryFilteredCount = useMemo(() => {
    return trips.filter(
      (t) =>
        (!country || t.country === country) &&
        (!category || t.categories.includes(category))
    ).length;
  }, [trips, country, category]);

  const heroImg =
    (region && regions.find((r) => r.slug === region)?.heroImage) ||
    (category && categories.find((c) => c.slug === category)?.heroImage) ||
    (country && countries.find((c) => c.slug === country)?.heroImage) ||
    "/images/trips/everest.jpg";

  const title =
    (region && regions.find((r) => r.slug === region)?.name) ||
    (category && categories.find((c) => c.slug === category)?.name) ||
    (country && countries.find((c) => c.slug === country)?.name) ||
    "All Destinations & Trips";

  const activeCountryName = country
    ? countries.find((c) => c.slug === country)?.name ?? country
    : "All Countries";

  const hasActiveFilters = Boolean(
    country || category || region || duration || price || q.trim()
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1c1917]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#071526] py-10 sm:py-13">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={heroImg}
          src={heroImg}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover opacity-55 transition-all duration-700"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(7,21,38,0.94) 0%, rgba(7,21,38,0.68) 55%, rgba(7,21,38,0.45) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
          <nav className="font-heading text-[11px] uppercase tracking-[0.16em] font-semibold flex items-center gap-2 text-white/75">
            <Link href="/" className="hover:text-[#7dd3fc] transition-colors">
              Home
            </Link>
            <span className="text-white/35">/</span>
            <span className="text-[#7dd3fc]">Destinations</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="font-heading font-bold text-[26px] sm:text-[32px] lg:text-[36px] text-white tracking-tight leading-tight">
                {title}
              </h1>
              <p className="font-sans text-[13.5px] sm:text-[14.5px] text-white/85">
                Displaying{" "}
                <strong className="text-white font-semibold tabular-nums">
                  {results.length}
                </strong>{" "}
                of {trips.length} Himalayan journeys
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAtlasIndex((v) => !v)}
              className="self-start md:self-end inline-flex items-center gap-2 rounded-[6px] border border-white/25 bg-white/10 px-3.5 py-1.5 font-heading font-semibold text-xs text-white backdrop-blur-md hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-all cursor-pointer shadow-xs"
            >
              <Compass className="h-3.5 w-3.5 text-[#7dd3fc]" />
              <span>
                {showAtlasIndex
                  ? "Hide Regional Directory"
                  : "Regional Directory"}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Collapsible Regional Directory */}
      {showAtlasIndex && visibleRegions.length > 0 && (
        <section className="border-b border-stone-200/90 bg-white py-6 shadow-inner">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <p className="font-heading text-[10px] uppercase tracking-[0.18em] text-[var(--brand-primary)] font-semibold">
                  Complete Regional Index
                </p>
                <h2 className="font-heading font-semibold text-[18px] sm:text-[20px] tracking-tight text-slate-900">
                  Routes across {activeCountryName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFilter({
                    region: undefined,
                  })
                }
                className="inline-flex items-center gap-1 font-heading text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
              >
                <span>View all regions</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {visibleRegions.map((reg) => (
                <div
                  key={reg.slug}
                  className="rounded-[8px] border border-stone-200/90 bg-stone-50/70 p-3.5"
                >
                  <p className="font-heading text-[11px] uppercase tracking-[0.14em] text-slate-900 font-semibold mb-2.5 pb-1.5 border-b border-stone-200">
                    {reg.name}
                  </p>
                  <ul className="space-y-1.5">
                    {trips
                      .filter(
                        (t) =>
                          t.region === reg.slug &&
                          (!category || t.categories.includes(category))
                      )
                      .map((t) => (
                        <li key={t.slug}>
                          <Link
                            href={`/destinations/${t.slug}`}
                            className="flex items-center justify-between text-xs text-slate-600 hover:text-[var(--brand-primary)] font-medium transition-colors py-0.5"
                          >
                            <span className="truncate pr-2">{t.name}</span>
                            <span className="font-sans text-[11px] font-semibold text-stone-400 shrink-0 tabular-nums">
                              {t.days}d
                            </span>
                          </Link>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Sticky Filter & Search Bar */}
      <section className="sticky top-[var(--site-header-height,141px)] z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto max-w-7xl space-y-2.5 px-4 sm:px-6 lg:px-8 py-3">
          {/* ROW 1: Country Segmented Control & Search Input */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Country Pills Container */}
            <div className="inline-flex max-w-full items-center gap-1 p-1 bg-stone-100 rounded-[8px] border border-stone-200/90 shadow-2xs overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() =>
                  setFilter({ country: undefined, region: undefined })
                }
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] px-3 py-1 text-[11px] font-heading font-semibold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  !country
                    ? "bg-[var(--brand-primary)] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                }`}
              >
                <span>All Countries</span>
                <span
                  className={`text-[10px] font-sans font-medium px-1.5 py-0.5 rounded-[4px] transition-colors tabular-nums ${
                    !country
                      ? "bg-white/20 text-white"
                      : "bg-stone-200/80 text-slate-600"
                  }`}
                >
                  {trips.length}
                </span>
              </button>

              {countries.map((c) => {
                const keepsRegion =
                  region &&
                  regions.some(
                    (r) => r.slug === region && r.countrySlug === c.slug
                  );
                const isActive = country === c.slug;
                const count = countryCounts.get(c.slug) ?? 0;

                return (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() =>
                      setFilter({
                        country: c.slug,
                        region: keepsRegion ? region : undefined,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] px-3 py-1 text-[11px] font-heading font-semibold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "bg-[var(--brand-primary)] text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                    }`}
                  >
                    <span>{c.name}</span>
                    <span
                      className={`text-[10px] font-sans font-medium px-1.5 py-0.5 rounded-[4px] transition-colors tabular-nums ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-stone-200/80 text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search Box */}
            <div className="relative ml-auto flex min-w-[220px] flex-1 items-center sm:flex-none">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-stone-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search a trek, peak or region…"
                className="w-full sm:w-72 rounded-[6px] border border-stone-200/90 bg-white py-1.5 pl-8.5 pr-8 text-xs font-sans text-slate-900 placeholder:text-stone-400 focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/15 focus:outline-none transition-all shadow-2xs"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setFilter({ q: undefined });
                  }}
                  className="absolute right-2 p-1 rounded-[4px] text-stone-400 hover:text-slate-700 hover:bg-stone-100 transition-colors cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* ROW 2: Trip Types (Categories) */}
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block font-heading font-semibold text-[10px] uppercase tracking-[0.14em] text-stone-400 shrink-0">
              Types:
            </span>
            <div className="w-full min-w-0 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <FilterChip
                active={!category}
                onClick={() =>
                  setFilter({ category: undefined, region: undefined })
                }
                count={countryFilteredCount}
              >
                All Types
              </FilterChip>
              {categories.map((c) => (
                <FilterChip
                  key={c.slug}
                  active={category === c.slug}
                  onClick={() =>
                    setFilter({
                      category: c.slug,
                      region: c.groupByRegion ? region : undefined,
                    })
                  }
                  count={categoryCounts.get(c.slug) ?? 0}
                >
                  {c.name}
                </FilterChip>
              ))}
            </div>
          </div>

          {/* ROW 3: Regions (Visible when applicable) */}
          {visibleRegions.length > 0 &&
            (!category || activeCategoryObj?.groupByRegion) && (
              <div className="flex items-center gap-2 pt-2 border-t border-stone-200/70">
                <span className="hidden sm:inline-block font-heading font-semibold text-[10px] uppercase tracking-[0.14em] text-stone-400 shrink-0">
                  Regions:
                </span>
                <div className="w-full min-w-0 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <FilterChip
                    active={!region}
                    onClick={() => setFilter({ region: undefined })}
                    count={categoryFilteredCount}
                  >
                    All Regions
                  </FilterChip>
                  {visibleRegions.map((r) => (
                    <FilterChip
                      key={r.slug}
                      active={region === r.slug}
                      onClick={() => setFilter({ region: r.slug })}
                      count={regionCounts.get(r.slug) ?? 0}
                    >
                      {r.name}
                    </FilterChip>
                  ))}
                </div>
              </div>
            )}

          {/* ROW 4: Active Filters Strip & Reset */}
          {hasActiveFilters && (
            <div className="pt-2 border-t border-stone-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-heading font-semibold text-stone-400 uppercase tracking-wider text-[10px]">
                  Active Filters:
                </span>

                {country && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-stone-100 border border-stone-200 text-slate-900 font-medium text-xs">
                    <span>
                      {countries.find((c) => c.slug === country)?.name ?? country}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFilter({ country: undefined, region: undefined })
                      }
                      className="hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                      aria-label="Remove country filter"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {category && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-stone-100 border border-stone-200 text-slate-900 font-medium text-xs">
                    <span>
                      {categories.find((c) => c.slug === category)?.name ??
                        category}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFilter({ category: undefined, region: undefined })
                      }
                      className="hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                      aria-label="Remove category filter"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {region && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-stone-100 border border-stone-200 text-slate-900 font-medium text-xs">
                    <span>
                      {regions.find((r) => r.slug === region)?.name ?? region}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFilter({ region: undefined })}
                      className="hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                      aria-label="Remove region filter"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {duration && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-stone-100 border border-stone-200 text-slate-900 font-medium text-xs">
                    <span>Duration: {duration} Days</span>
                    <button
                      type="button"
                      onClick={() => setFilter({ duration: undefined })}
                      className="hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                      aria-label="Remove duration filter"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {price && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-stone-100 border border-stone-200 text-slate-900 font-medium text-xs">
                    <span>Price: {price}</span>
                    <button
                      type="button"
                      onClick={() => setFilter({ price: undefined })}
                      className="hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                      aria-label="Remove price filter"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {q && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-stone-100 border border-stone-200 text-slate-900 font-medium text-xs">
                    <span>&ldquo;{q}&rdquo;</span>
                    <button
                      type="button"
                      onClick={() => {
                        setQ("");
                        setFilter({ q: undefined });
                      }}
                      className="hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
                      aria-label="Remove search query"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setQ("");
                  router.replace("/destinations", { scroll: false });
                }}
                className="inline-flex items-center gap-1.5 text-[var(--brand-primary)] hover:opacity-80 font-heading font-semibold text-xs transition-opacity cursor-pointer ml-auto"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset all filters</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Trips Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid gap-4 lg:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {results.map((t, i) => (
            <TripCard key={t.slug} trip={t} index={i} />
          ))}
        </div>

        {results.length === 0 && (
          <div className="py-16 text-center max-w-md mx-auto space-y-3.5">
            <h3 className="font-heading font-semibold text-[22px] sm:text-[24px] tracking-tight text-slate-900">
              No routes match those filters
            </h3>
            <p className="font-sans text-[14.5px] sm:text-[15px] text-slate-600 leading-relaxed">
              Try adjusting your search criteria, selecting a different region,
              or resetting your filters to explore all Himalayan expeditions.
            </p>
            <button
              type="button"
              onClick={() => {
                setQ("");
                router.replace("/destinations", { scroll: false });
              }}
              className="mt-1 inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--brand-primary)] px-5 py-2.5 text-[13.5px] font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Clear all filters</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
