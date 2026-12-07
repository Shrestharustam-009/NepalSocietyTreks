"use client";

import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  ChevronsRight,
  MapPin,
  Menu,
  Send,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, COUNTRIES, REGIONS } from "@/data/trips";
import type {
  DestinationCountryDTO,
  DestinationRegionDTO,
  DestinationTaxonomyDTO,
  NavTripDTO,
  TripCategoryDTO,
} from "@/lib/types";

const FALLBACK_COUNTRIES: DestinationCountryDTO[] = COUNTRIES.map((c, i) => ({
  id: c.id,
  slug: c.id,
  name: c.label,
  blurb: c.blurb,
  heroImage: c.image,
  sortOrder: i + 1,
  isActive: true,
}));

const FALLBACK_CATEGORIES: TripCategoryDTO[] = CATEGORIES.map((c, i) => ({
  id: c.id,
  slug: c.id,
  name: c.label,
  blurb: c.blurb,
  heroImage: c.image,
  groupByRegion: c.id === "trekking",
  sortOrder: i + 1,
  isActive: true,
}));

const FALLBACK_REGIONS: DestinationRegionDTO[] = REGIONS.map((r, i) => ({
  id: r.id,
  slug: r.id,
  name: r.label,
  countryId: "nepal",
  countrySlug: "nepal",
  blurb: "",
  heroImage: r.image,
  sortOrder: i + 1,
  isActive: true,
}));

export function BrothersMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M1 23 L14 6 L20 13 L27 3 L39 23"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M24 7.5 L27 3 L30 7.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.75"
      />
    </svg>
  );
}
export const KharkaMark = BrothersMark;

export function MegaPanel({
  activeCountry,
  activeCategory,
  regionsForCountry,
  tripsSource,
  onHoverTrip,
  onClose,
}: {
  activeCountry: DestinationCountryDTO;
  activeCategory: TripCategoryDTO | undefined;
  regionsForCountry: DestinationRegionDTO[];
  tripsSource: NavTripDTO[];
  onHoverTrip: (img: string | null) => void;
  onClose?: () => void;
}) {
  const categorySlug = activeCategory?.slug;
  const countryTrips = tripsSource.filter(
    (t) =>
      t.country === activeCountry.slug &&
      (!categorySlug || t.categories.includes(categorySlug))
  );

  const viewAllHref = categorySlug
    ? `/destinations?country=${encodeURIComponent(activeCountry.slug)}&category=${encodeURIComponent(categorySlug)}`
    : `/destinations?country=${encodeURIComponent(activeCountry.slug)}`;

  const headingLabel = activeCategory
    ? `${activeCategory.name} in ${activeCountry.name}`
    : `Journeys in ${activeCountry.name}`;

  if (activeCategory?.groupByRegion && regionsForCountry.length > 0) {
    const regionSlugs = new Set(regionsForCountry.map((r) => r.slug));
    const unassignedTrips = countryTrips
      .filter((t) => !t.region || !regionSlugs.has(t.region))
      .slice(0, 6);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7dd3fc]">
            {headingLabel}
          </p>
          <Link
            href={viewAllHref}
            onClick={onClose}
            className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#7dd3fc] hover:underline"
          >
            View all <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
          {regionsForCountry.map((region) => {
            const list = countryTrips
              .filter((t) => t.region === region.slug)
              .slice(0, 8);
            return (
              <div key={region.slug} className="space-y-1.5">
                <Link
                  href={`/destinations/region/${encodeURIComponent(region.slug)}`}
                  onClick={onClose}
                  className="block text-[11px] font-semibold uppercase tracking-wider text-white/95 hover:text-[#7dd3fc] transition-colors"
                >
                  {region.name}
                </Link>
                {list.length > 0 ? (
                  <ul className="space-y-1">
                    {list.map((trip) => (
                      <li key={trip.slug}>
                        <Link
                          href={`/destinations/${trip.slug}`}
                          onClick={onClose}
                          onMouseEnter={() => onHoverTrip(trip.image)}
                          onMouseLeave={() => onHoverTrip(null)}
                          className="group flex items-center justify-between text-xs text-white/75 transition-colors hover:text-white"
                        >
                          <span className="truncate transition-transform group-hover:translate-x-0.5">
                            {trip.name}
                          </span>
                          <span className="ml-2 text-[11px] text-white/45 tabular-nums group-hover:text-[#7dd3fc]">
                            {trip.days}d
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-white/40 italic">
                    Routes opening soon
                  </p>
                )}
              </div>
            );
          })}

          {unassignedTrips.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/90">
                Other {activeCountry.name} Routes
              </p>
              <ul className="space-y-1">
                {unassignedTrips.map((trip) => (
                  <li key={trip.slug}>
                    <Link
                      href={`/destinations/${trip.slug}`}
                      onClick={onClose}
                      onMouseEnter={() => onHoverTrip(trip.image)}
                      onMouseLeave={() => onHoverTrip(null)}
                      className="group flex items-center justify-between text-xs text-white/75 transition-colors hover:text-white"
                    >
                      <span className="truncate transition-transform group-hover:translate-x-0.5">
                        {trip.name}
                      </span>
                      <span className="ml-2 text-[11px] text-white/45 tabular-nums group-hover:text-[#7dd3fc]">
                        {trip.days}d
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7dd3fc]">
          {headingLabel}
        </p>
        <Link
          href={viewAllHref}
          onClick={onClose}
          className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#7dd3fc] hover:underline"
        >
          View all <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {countryTrips.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
          {countryTrips.slice(0, 12).map((trip) => (
            <Link
              key={trip.slug}
              href={`/destinations/${trip.slug}`}
              onClick={onClose}
              onMouseEnter={() => onHoverTrip(trip.image)}
              onMouseLeave={() => onHoverTrip(null)}
              className="group flex items-center justify-between rounded-[6px] px-2 py-1 text-xs text-white/80 transition-colors hover:bg-white/5 hover:text-white"
            >
              <span className="truncate transition-transform group-hover:translate-x-0.5">
                {trip.name}
              </span>
              <span className="ml-2 text-[11px] text-white/45 tabular-nums group-hover:text-[#7dd3fc]">
                {trip.days}d
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-[10px] border border-white/10 bg-white/[0.03] p-5 space-y-2">
          <p className="text-xs text-white/75 leading-relaxed">
            No published routes in {headingLabel} yet. Our Kathmandu team builds bespoke private departures on request.
          </p>
          <Link
            href="/contact"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7dd3fc] hover:underline"
          >
            <span>Plan a custom route in {activeCountry.name}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

export function Nav({
  navTrips,
  taxonomy,
}: {
  navTrips?: NavTripDTO[];
  taxonomy?: DestinationTaxonomyDTO;
}) {
  const countries =
    taxonomy && taxonomy.countries.length > 0
      ? taxonomy.countries
      : FALLBACK_COUNTRIES;
  const categories =
    taxonomy && taxonomy.categories.length > 0
      ? taxonomy.categories
      : FALLBACK_CATEGORIES;
  const regions = taxonomy ? taxonomy.regions : FALLBACK_REGIONS;

  const tripsSource = useMemo<NavTripDTO[]>(() => {
    if (navTrips && navTrips.length > 0) return navTrips;
    return [];
  }, [navTrips]);

  const [open, setOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [selectedCountrySlug, setSelectedCountrySlug] = useState<string | null>(
    null
  );
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(
    null
  );
  const [hoverImg, setHoverImg] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [customerName, setCustomerName] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 40;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let activeFetch = true;
    const checkSession = () => {
      fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              authenticated?: boolean;
              customer?: { fullName?: string } | null;
            } | null
          ) => {
            if (!activeFetch) return;
            if (data?.authenticated && data.customer?.fullName) {
              setCustomerName(
                data.customer.fullName.trim().split(/\s+/)[0] || "Account"
              );
            } else {
              setCustomerName(null);
            }
          }
        )
        .catch(() => {
          if (activeFetch) setCustomerName(null);
        });
    };
    checkSession();
    window.addEventListener("bha-auth-changed", checkSession);
    return () => {
      activeFetch = false;
      window.removeEventListener("bha-auth-changed", checkSession);
    };
  }, []);

  const openMega = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setMegaOpen(true);
  };

  const scheduleCloseMega = () => {
    closeTimer.current = window.setTimeout(() => setMegaOpen(false), 180);
  };

  const activeCountry =
    countries.find((c) => c.slug === selectedCountrySlug) ?? countries[0];

  const regionsForActiveCountry = regions.filter(
    (r) => r.countrySlug === activeCountry?.slug
  );

  const matchingCategories = activeCountry
    ? categories.filter(
        (cat) =>
          tripsSource.some(
            (t) =>
              t.country === activeCountry.slug &&
              t.categories.includes(cat.slug)
          ) ||
          (cat.groupByRegion && regionsForActiveCountry.length > 0) ||
          !tripsSource.some((t) => t.categories.includes(cat.slug))
      )
    : [];

  const categoriesForCountry =
    matchingCategories.length > 0 ? matchingCategories : categories;

  const activeCategory =
    categoriesForCountry.find((c) => c.slug === selectedCategorySlug) ??
    categoriesForCountry[0];

  const featureImg =
    hoverImg ??
    tripsSource.find(
      (t) =>
        t.country === activeCountry?.slug &&
        (!activeCategory || t.categories.includes(activeCategory.slug))
    )?.image ??
    activeCategory?.heroImage ??
    activeCountry?.heroImage ??
    "/images/trips/everest.jpg";

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 pt-3 sm:pt-4 px-3 sm:px-6 pointer-events-none transition-colors duration-300"
      onMouseLeave={scheduleCloseMega}
    >
      <div className="max-w-7xl mx-auto relative pointer-events-auto">
        <nav
          className={`w-full rounded-[14px] border transition-colors duration-300 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 ${
            scrolled || megaOpen
              ? "bg-[#071526]/95 border-white/15 shadow-2xl"
              : "bg-[#071526]/92 border-white/12 shadow-xl"
          }`}
        >
          {/* Left: Brand Logo */}
          <Link
            href="/"
            onClick={() => {
              setOpen(false);
              setMegaOpen(false);
            }}
            onMouseEnter={scheduleCloseMega}
            className="group flex items-center gap-2 text-white shrink-0 cursor-pointer"
            aria-label="Nepal Society Treks Home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/nepal-society-treks-logo.png"
              alt="Nepal Society Treks"
              className="h-8 w-8 sm:h-9 sm:w-9 object-contain shrink-0"
            />
            <span className="font-heading text-sm sm:text-base font-bold tracking-tight text-white">
              Nepal Society Treks
            </span>
          </Link>

          {/* Center / Main Desktop Links */}
          <div className="hidden lg:flex items-center gap-5 xl:gap-6">
            <button
              type="button"
              onMouseEnter={openMega}
              onFocus={openMega}
              onClick={() => setMegaOpen((v) => !v)}
              aria-expanded={megaOpen}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                megaOpen
                  ? "bg-[#ff7a45] text-white"
                  : "bg-[#f05e25] hover:bg-[#ff7a45] text-white"
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Destinations</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
                  megaOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <Link
              href="/destinations"
              onMouseEnter={scheduleCloseMega}
              className="text-xs font-medium uppercase tracking-[0.14em] text-white/85 hover:text-[#7dd3fc] transition-colors whitespace-nowrap"
            >
              All Trips
            </Link>
            <Link
              href="/treks"
              onMouseEnter={scheduleCloseMega}
              className="text-xs font-medium uppercase tracking-[0.14em] text-white/85 hover:text-[#7dd3fc] transition-colors whitespace-nowrap"
            >
              Treks
            </Link>
            <Link
              href="/blog"
              onMouseEnter={scheduleCloseMega}
              className="text-xs font-medium uppercase tracking-[0.14em] text-white/85 hover:text-[#7dd3fc] transition-colors whitespace-nowrap"
            >
              Blog
            </Link>
            <Link
              href="/#who-we-are"
              onMouseEnter={scheduleCloseMega}
              className="text-xs font-medium uppercase tracking-[0.14em] text-white/85 hover:text-[#7dd3fc] transition-colors whitespace-nowrap"
            >
              About
            </Link>
          </div>

          {/* Right Desktop Actions */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <Link
              href="/#enquiry"
              onMouseEnter={scheduleCloseMega}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] border border-[#f05e25]/70 hover:border-[#ff7a45] bg-[#f05e25]/15 hover:bg-[#f05e25] text-[#ff7a45] hover:text-white text-xs font-semibold uppercase tracking-[0.14em] transition-colors whitespace-nowrap"
            >
              <Send className="w-3 h-3" />
              <span>Enquire</span>
            </Link>

            <Link
              href={customerName ? "/account" : "/login"}
              onMouseEnter={scheduleCloseMega}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-white/15 hover:border-[#7dd3fc]/60 bg-white/[0.04] hover:bg-white/[0.08] text-white/90 hover:text-[#7dd3fc] text-xs font-medium tracking-wide transition-colors whitespace-nowrap"
            >
              <User className="w-3.5 h-3.5 text-[#7dd3fc] shrink-0" />
              <span>{customerName ?? "Sign In"}</span>
            </Link>
          </div>

          {/* Mobile Actions */}
          <div className="flex lg:hidden items-center gap-2.5">
            <Link
              href="/#enquiry"
              className="flex items-center gap-1.5 px-3 py-1 rounded-[6px] border border-[#f05e25]/70 bg-[#f05e25]/15 text-[#ff7a45] text-[11px] font-semibold uppercase tracking-wider"
            >
              <span>Enquire</span>
            </Link>

            <button
              type="button"
              className="w-8 h-8 rounded-[8px] bg-white/5 border border-white/15 text-white flex items-center justify-center cursor-pointer hover:border-[#7dd3fc]/50 transition-colors"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            >
              {open ? <X className="h-4 w-4 text-[#7dd3fc]" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>

        {/* Desktop 3-Column Destinations Mega Menu (Country -> Category -> Regions & Trips) */}
        <div
          onMouseEnter={openMega}
          aria-hidden={!megaOpen}
          className={
            megaOpen
              ? "hidden lg:block mt-2 rounded-[14px] border border-white/15 bg-[#071526]/98 shadow-2xl lg:backdrop-blur-md overflow-hidden"
              : "hidden"
          }
        >
          <div className="grid grid-cols-[155px_195px_1fr] xl:grid-cols-[155px_195px_1fr_210px] gap-6 p-6 xl:p-7">
            {/* Column 1: Countries */}
            <div className="border-r border-white/10 pr-4 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] px-2.5 text-[#7dd3fc]/85 mb-2">
                Countries
              </p>
              {countries.map((c) => {
                const isSelected = activeCountry?.slug === c.slug;
                return (
                  <button
                    key={c.slug}
                    type="button"
                    onMouseEnter={() => {
                      setSelectedCountrySlug(c.slug);
                      setSelectedCategorySlug(null);
                      setHoverImg(null);
                    }}
                    onFocus={() => {
                      setSelectedCountrySlug(c.slug);
                      setSelectedCategorySlug(null);
                    }}
                    onClick={() => {
                      setSelectedCountrySlug(c.slug);
                      setSelectedCategorySlug(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#104b87] text-[#7dd3fc] border border-white/15"
                        : "text-white/80 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    {isSelected ? (
                      <ChevronsRight className="h-3.5 w-3.5 shrink-0 text-[#7dd3fc]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-40" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Column 2: Categories for Active Country */}
            <div className="border-r border-white/10 pr-4 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] px-2.5 text-[#7dd3fc]/85 mb-2">
                Categories
              </p>
              {categoriesForCountry.map((cat) => {
                const isSelected = activeCategory?.slug === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onMouseEnter={() => {
                      setSelectedCategorySlug(cat.slug);
                      setHoverImg(null);
                    }}
                    onFocus={() => setSelectedCategorySlug(cat.slug)}
                    onClick={() => setSelectedCategorySlug(cat.slug)}
                    className={`block w-full rounded-[8px] px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-white/10 text-[#7dd3fc] font-semibold border border-[#7dd3fc]/30"
                        : "text-white/75 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>

            {/* Column 3: Regions & Trips */}
            <div className="min-h-[260px]">
              {activeCountry && (
                <MegaPanel
                  activeCountry={activeCountry}
                  activeCategory={activeCategory}
                  regionsForCountry={regionsForActiveCountry}
                  tripsSource={tripsSource}
                  onHoverTrip={setHoverImg}
                  onClose={() => setMegaOpen(false)}
                />
              )}
            </div>

            {/* Column 4: Contextual Feature Image (xl screens) */}
            <div className="hidden xl:block relative overflow-hidden rounded-[12px] border border-white/12 bg-[#05101d]">
              {megaOpen && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={featureImg}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover transition-all duration-300"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#05101d] via-[#05101d]/40 to-transparent" />
              <div className="relative z-10 flex h-full flex-col justify-end p-4">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#7dd3fc] font-semibold">
                  {activeCountry?.name ?? "Himalaya"} Dispatch
                </p>
                <p className="mt-1 font-serif text-sm leading-snug text-white">
                  {activeCountry?.blurb ||
                    "Small groups, certified Sherpa guides, transparent tariffs."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {open && (
          <div className="mt-2 rounded-[14px] border border-white/15 bg-[#071526]/98 px-5 py-6 lg:hidden shadow-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[#7dd3fc] mb-2 font-semibold">
              <MapPin className="w-3 h-3" />
              <span>Explore by Country</span>
            </div>

            {countries.map((country) => {
              const countryTrips = tripsSource.filter(
                (t) => t.country === country.slug
              );
              const isExpanded = mobileExpanded === country.slug;
              return (
                <div key={country.slug} className="border-b border-white/10">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded((prev) =>
                        prev === country.slug ? null : country.slug
                      )
                    }
                    className="flex w-full items-center justify-between py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-white/90 hover:text-white"
                  >
                    <span>{country.name}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        isExpanded ? "rotate-180 text-[#7dd3fc]" : ""
                      }`}
                    />
                  </button>
                  {isExpanded && (
                    <div className="space-y-2 pb-3 pl-3">
                      <Link
                        href={`/destinations?country=${encodeURIComponent(country.slug)}`}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#7dd3fc]"
                      >
                        <span>All {country.name} journeys</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                      <ul className="space-y-1.5">
                        {countryTrips.map((t) => (
                          <li key={t.slug}>
                            <Link
                              href={`/destinations/${t.slug}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center justify-between text-[11px] text-white/75 hover:text-[#7dd3fc]"
                            >
                              <span className="truncate">{t.name}</span>
                              <span className="ml-2 text-[10px] text-white/40 tabular-nums">
                                {t.days}d
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="mt-4 pt-2 space-y-1.5">
              <Link
                href="/destinations"
                onClick={() => setOpen(false)}
                className="block py-2 text-sm text-white font-medium hover:text-[#7dd3fc]"
              >
                All Trips
              </Link>
              <Link
                href="/treks"
                onClick={() => setOpen(false)}
                className="block py-2 text-sm text-white font-medium hover:text-[#7dd3fc]"
              >
                Treks
              </Link>
              <Link
                href="/blog"
                onClick={() => setOpen(false)}
                className="block py-2 text-sm text-white font-medium hover:text-[#7dd3fc]"
              >
                Blog
              </Link>
              <Link
                href="/#who-we-are"
                onClick={() => setOpen(false)}
                className="block py-2 text-sm text-white font-medium hover:text-[#7dd3fc]"
              >
                About
              </Link>
              <div className="pt-2 space-y-2.5">
                <Link
                  href="/#enquiry"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 w-full border border-[#f05e25] bg-[#f05e25] hover:bg-[#ff7a45] text-white py-2.5 rounded-[8px] text-xs font-bold uppercase tracking-wider"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enquire Now</span>
                </Link>
                <Link
                  href={customerName ? "/account" : "/login"}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 w-full border border-white/15 bg-white/[0.04] text-white/90 py-2.5 rounded-[8px] text-xs font-semibold uppercase tracking-wider hover:border-[#7dd3fc]/50 hover:text-[#7dd3fc]"
                >
                  <User className="w-3.5 h-3.5 text-[#7dd3fc]" />
                  <span>
                    {customerName ? `My Account (${customerName})` : "Traveler Sign In"}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default Nav;
