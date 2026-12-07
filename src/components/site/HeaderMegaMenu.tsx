"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { DestinationTaxonomyDTO, NavTripDTO } from "@/lib/types";

interface MegaMenuTab {
  id: string;
  label: string;
  href: string;
  count: number;
  subtitle: string;
  exploreLabel: string;
  fallbackImage: string;
  trips: NavTripDTO[];
}

export default function HeaderMegaMenu({
  activeMenu,
  navTrips,
  taxonomy,
  primaryColor,
  onClose,
}: {
  activeMenu: "regions" | "activities";
  navTrips: NavTripDTO[];
  taxonomy?: DestinationTaxonomyDTO;
  primaryColor: string;
  onClose: () => void;
}) {
  const regions = taxonomy?.regions ?? [];
  const categories = taxonomy?.categories ?? [];
  const countries = taxonomy?.countries ?? [];
  const otherCountries = countries.filter((c) => c.slug !== "nepal");

  const [selectedRegionTab, setSelectedRegionTab] = useState<string>(
    () => regions[0]?.slug ?? "popular"
  );
  const [selectedActivityTab, setSelectedActivityTab] = useState<string>(
    () => categories[0]?.slug ?? "all"
  );
  const [hoveredTripSlug, setHoveredTripSlug] = useState<string | null>(null);

  const regionTabs: MegaMenuTab[] = (() => {
    const popularTripsRaw = navTrips.filter(
      (t) =>
        Boolean(t.region) &&
        (t.categories.includes("trekking") ||
          t.categories.includes("short-trek"))
    );
    const popularTrips =
      popularTripsRaw.length > 0
        ? popularTripsRaw
        : navTrips.filter((t) => Boolean(t.region));

    const tabs: MegaMenuTab[] = [
      {
        id: "popular",
        label: "Popular treks",
        href: "/destinations",
        count: popularTrips.length,
        subtitle: `${popularTrips.length} curated trekking routes led by our local Himalayan crew`,
        exploreLabel: "Explore treks",
        fallbackImage:
          popularTrips[0]?.image || "/images/hero-himalayan-sunrise.jpg",
        trips: popularTrips,
      },
    ];

    for (const r of regions) {
      const trips = navTrips.filter((t) => t.region === r.slug);
      tabs.push({
        id: r.slug,
        label: r.name,
        href: `/destinations/region/${encodeURIComponent(r.slug)}`,
        count: trips.length,
        subtitle:
          r.blurb?.trim() ||
          `${trips.length} guided ${
            trips.length === 1 ? "route" : "routes"
          } led by our Kathmandu Sherpa crew`,
        exploreLabel: "Explore region",
        fallbackImage:
          r.heroImage ||
          trips[0]?.image ||
          "/images/hero-himalayan-sunrise.jpg",
        trips,
      });
    }

    return tabs;
  })();

  const activityTabs: MegaMenuTab[] = (() => {
    const tabs: MegaMenuTab[] = [
      {
        id: "all",
        label: "Popular trips",
        href: "/destinations",
        count: navTrips.length,
        subtitle: `${navTrips.length} curated Himalayan journeys across all travel styles`,
        exploreLabel: "Explore all trips",
        fallbackImage:
          navTrips[0]?.image || "/images/hero-himalayan-sunrise.jpg",
        trips: navTrips,
      },
    ];

    for (const cat of categories) {
      const trips = navTrips.filter((t) => t.categories.includes(cat.slug));
      tabs.push({
        id: cat.slug,
        label: cat.name,
        href: `/destinations/category/${encodeURIComponent(cat.slug)}`,
        count: trips.length,
        subtitle:
          cat.blurb?.trim() ||
          `${trips.length} guided ${
            trips.length === 1 ? "departure" : "departures"
          } in ${cat.name}`,
        exploreLabel: "Explore activity",
        fallbackImage:
          cat.heroImage ||
          trips[0]?.image ||
          "/images/hero-himalayan-sunrise.jpg",
        trips,
      });
    }

    return tabs;
  })();

  const tabs = activeMenu === "regions" ? regionTabs : activityTabs;
  const activeTabId =
    activeMenu === "regions" ? selectedRegionTab : selectedActivityTab;
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  const displayTrips = activeTab.trips.slice(0, 8);
  const previewTrip =
    (hoveredTripSlug
      ? displayTrips.find((t) => t.slug === hoveredTripSlug)
      : null) ??
    displayTrips[0] ??
    null;

  const isRegions = activeMenu === "regions";
  const railItemPad = tabs.length > 6 ? "py-1" : "py-1.5";

  const handleTabHover = (tabId: string) => {
    setHoveredTripSlug(null);
    if (isRegions) {
      setSelectedRegionTab(tabId);
    } else {
      setSelectedActivityTab(tabId);
    }
  };

  return (
    <div
      data-mega-menu={activeMenu}
      className="overflow-hidden rounded-[14px] border border-[#e6e2d8] bg-white shadow-[0_20px_46px_rgba(15,23,42,0.14)] grid grid-cols-[204px_minmax(0,1fr)_236px] min-h-[272px]"
    >
      {/* Left Navigation Rail */}
      <div className="bg-[#faf9f6] border-r border-[#ece8df] p-3 flex flex-col justify-between">
        <div>
          <p className="px-2.5 pb-1.5 text-[10.5px] font-medium text-slate-500">
            {isRegions ? "Nepal regions" : "Activities"}
          </p>
          <div className="space-y-0.5">
            {tabs.map((tab) => {
              const isSelected = tab.id === activeTab.id;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  onClick={onClose}
                  onMouseEnter={() => handleTabHover(tab.id)}
                  onFocus={() => handleTabHover(tab.id)}
                  data-mega-tab={tab.id}
                  data-active={isSelected ? "true" : "false"}
                  className={`flex items-center justify-between gap-2 rounded-[8px] px-2.5 ${railItemPad} text-[11.5px] transition-all duration-150 ${
                    isSelected
                      ? "bg-white border border-[#e5e0d5] shadow-[0_1px_2px_rgba(15,23,42,0.05)] text-slate-900 font-semibold"
                      : "border border-transparent text-slate-700 hover:bg-white/60 hover:text-slate-900 font-medium"
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full shrink-0 transition-opacity ${
                        isSelected ? "opacity-100" : "opacity-0"
                      }`}
                      style={{ backgroundColor: primaryColor }}
                    />
                    <span className="truncate">{tab.label}</span>
                  </span>
                  <span
                    className={`text-[10.5px] tabular-nums shrink-0 ${
                      isSelected ? "text-slate-700 font-medium" : "text-slate-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Bottom Cross-Links ("Also explore") */}
        <div className="mt-2.5 pt-2.5 border-t border-[#e8e4db] px-2.5 space-y-1">
          <p className="text-[10px] font-medium text-slate-400">Also explore</p>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-slate-700">
            {otherCountries.map((country) => (
              <span
                key={country.slug}
                className="inline-flex items-center gap-1.5"
              >
                <Link
                  href={`/destinations/country/${encodeURIComponent(
                    country.slug
                  )}`}
                  onClick={onClose}
                  className="hover:text-[var(--brand-primary)] transition-colors"
                >
                  {country.name}
                </Link>
                <span className="text-slate-300">·</span>
              </span>
            ))}
            <Link
              href="/destinations"
              onClick={onClose}
              className="hover:text-[var(--brand-primary)] transition-colors"
            >
              All trips
            </Link>
          </div>
        </div>
      </div>

      {/* Center Routes List */}
      <div className="bg-white px-5 py-4 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-start justify-between gap-3 border-b border-[#f0ede6] pb-2.5">
            <div className="min-w-0">
              <h3 className="font-heading text-[14.5px] font-bold text-slate-900 tracking-tight leading-snug truncate">
                {activeTab.label}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
                {activeTab.subtitle}
              </p>
            </div>
            <Link
              href={activeTab.href}
              onClick={onClose}
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity pt-0.5"
              style={{ color: primaryColor }}
            >
              <span>{activeTab.exploreLabel}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {displayTrips.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-0.5 pt-3">
              {displayTrips.map((trip) => {
                const isPreviewed = previewTrip?.slug === trip.slug;
                return (
                  <Link
                    key={trip.slug}
                    href={`/destinations/${trip.slug}`}
                    onClick={onClose}
                    onMouseEnter={() => setHoveredTripSlug(trip.slug)}
                    onFocus={() => setHoveredTripSlug(trip.slug)}
                    className={`group flex items-center justify-between gap-2.5 rounded-[6px] px-2 py-1.5 transition-colors ${
                      isPreviewed ? "bg-[#faf8f4]" : "hover:bg-[#faf8f4]"
                    }`}
                  >
                    <span className="truncate text-[12px] font-medium text-slate-800 group-hover:text-[var(--brand-primary)] transition-colors">
                      {trip.name}
                    </span>
                    <span className="text-[10.5px] text-slate-400 tabular-nums shrink-0">
                      {trip.days}d
                      {trip.maxAltitude > 0
                        ? ` · ${trip.maxAltitude.toLocaleString()}m`
                        : ""}
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-[12px] text-slate-500">
              No published trips matched yet.{" "}
              <Link
                href={activeTab.href}
                onClick={onClose}
                className="font-semibold underline"
                style={{ color: primaryColor }}
              >
                View directory
              </Link>
            </div>
          )}
        </div>

        {/* Center Bottom Strip */}
        <div className="mt-3 pt-2.5 border-t border-[#f0ede6] flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500 truncate">
            Private &amp; small-group departures from Kathmandu
          </span>
          <Link
            href={isRegions ? "/destinations/country/nepal" : "/destinations"}
            onClick={onClose}
            className="inline-flex items-center gap-1 text-[11.5px] font-semibold whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
            style={{ color: primaryColor }}
          >
            <span>
              {isRegions ? "Compare all Nepal routes" : "Explore all packages"}
            </span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Right Featured Preview Card */}
      <div className="bg-[#faf9f6] border-l border-[#ece8df] p-3 flex flex-col">
        {previewTrip ? (
          <Link
            href={`/destinations/${previewTrip.slug}`}
            onClick={onClose}
            data-mega-preview={previewTrip.slug}
            className="group rounded-[10px] border border-[#e8e4db] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col h-full hover:border-[#d5cfc2] transition-colors"
          >
            <div className="h-[124px] w-full shrink-0 overflow-hidden bg-[#f3efe7]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewTrip.image || activeTab.fallbackImage}
                alt={previewTrip.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <div className="p-3 flex flex-col justify-between flex-1 gap-2">
              <div className="space-y-0.5">
                <p className="text-[10.5px] text-slate-500 truncate">
                  {previewTrip.area || "Nepal"}
                </p>
                <h4 className="font-heading text-[13px] font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[var(--brand-primary)] transition-colors">
                  {previewTrip.name}
                </h4>
                <p className="text-[11px] text-slate-500 tabular-nums pt-0.5">
                  {previewTrip.days} {previewTrip.days === 1 ? "day" : "days"}
                  {previewTrip.maxAltitude > 0
                    ? ` · ${previewTrip.maxAltitude.toLocaleString()} m`
                    : ""}
                </p>
              </div>

              <span
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold group-hover:translate-x-0.5 transition-transform"
                style={{ color: primaryColor }}
              >
                <span>View itinerary</span>
                <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </Link>
        ) : (
          <Link
            href={activeTab.href}
            onClick={onClose}
            className="rounded-[10px] border border-[#e8e4db] bg-white overflow-hidden flex flex-col h-full p-3 justify-between"
          >
            <div className="space-y-2">
              <div className="h-[124px] w-full rounded-[6px] overflow-hidden bg-[#f3efe7]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeTab.fallbackImage}
                  alt={activeTab.label}
                  className="h-full w-full object-cover"
                />
              </div>
              <h4 className="font-heading text-[13px] font-bold text-slate-900">
                {activeTab.label}
              </h4>
              <p className="text-[11px] text-slate-500 line-clamp-2">
                {activeTab.subtitle}
              </p>
            </div>
            <span
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold"
              style={{ color: primaryColor }}
            >
              <span>{activeTab.exploreLabel}</span>
              <ArrowRight className="h-3 w-3" />
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
