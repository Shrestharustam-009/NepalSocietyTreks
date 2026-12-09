import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  MapPin,
  Mountain,
} from "lucide-react";
import { PaginatedTripGrid } from "@/components/destinations/PaginatedTripGrid";
import { renderBlogMarkdown } from "@/lib/blog-markdown";
import type { TripDTO } from "@/lib/types";

export interface TaxonomySiblingLink {
  label: string;
  href: string;
  active?: boolean;
}

export interface TaxonomyBreadcrumb {
  label: string;
  href?: string;
}

export function TaxonomyLandingView({
  eyebrow,
  title,
  description,
  heroImage,
  breadcrumbs,
  trips,
  siblingTitle,
  siblings,
  guideTitle,
  guideContent,
}: {
  eyebrow: string;
  title: string;
  description: string;
  heroImage: string;
  breadcrumbs: TaxonomyBreadcrumb[];
  trips: TripDTO[];
  siblingTitle: string;
  siblings: TaxonomySiblingLink[];
  guideTitle?: string;
  guideContent?: string;
}) {
  const maxAlt =
    trips.length > 0 ? Math.max(...trips.map((t) => t.maxAltitude)) : 0;
  const minDays =
    trips.length > 0 ? Math.min(...trips.map((t) => t.days)) : 0;
  const maxDays =
    trips.length > 0 ? Math.max(...trips.map((t) => t.days)) : 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1c1917]">
      {/* Alpine Hero Banner */}
      <section className="relative overflow-hidden bg-[#071526] py-9 sm:py-11 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroImage || "/images/trips/everest.jpg"}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(7,21,38,0.94) 0%, rgba(7,21,38,0.68) 55%, rgba(7,21,38,0.45) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 lg:px-12 space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="font-heading text-xs uppercase tracking-[0.16em] font-semibold flex flex-wrap items-center gap-2 text-white/75"
          >
            {breadcrumbs.map((bc, idx) => (
              <span
                key={`${bc.label}-${idx}`}
                className="inline-flex items-center gap-2"
              >
                {idx > 0 && <span className="text-white/35">/</span>}
                {bc.href ? (
                  <Link
                    href={bc.href}
                    className="hover:text-[#7dd3fc] transition-colors"
                  >
                    {bc.label}
                  </Link>
                ) : (
                  <span className="text-[#7dd3fc] font-semibold">
                    {bc.label}
                  </span>
                )}
              </span>
            ))}
          </nav>

          <div className="max-w-3xl space-y-2.5">
            <p className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 backdrop-blur-sm px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#7dd3fc]">
              <MapPin className="h-3.5 w-3.5" />
              <span>{eyebrow}</span>
            </p>

            <h1 className="font-heading font-bold text-[30px] sm:text-[36px] lg:text-[42px] text-white tracking-tight leading-tight">
              {title}
            </h1>

            <p className="text-[14.5px] sm:text-[15.5px] text-white/85 leading-relaxed max-w-2xl">
              {description}
            </p>
          </div>

          <dl className="flex flex-wrap gap-2.5 pt-1">
            <div className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/10 backdrop-blur-sm px-3 py-1.5 text-xs">
              <Compass className="h-3.5 w-3.5 text-[#7dd3fc]" />
              <dt className="text-white/75">Routes:</dt>
              <dd className="font-semibold text-white tabular-nums">
                {trips.length} Guided{" "}
                {trips.length === 1 ? "Itinerary" : "Itineraries"}
              </dd>
            </div>

            {trips.length > 0 && (
              <>
                <div className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/10 backdrop-blur-sm px-3 py-1.5 text-xs">
                  <Mountain className="h-3.5 w-3.5 text-[#7dd3fc]" />
                  <dt className="text-white/75">Apex:</dt>
                  <dd className="font-semibold text-white tabular-nums">
                    {maxAlt.toLocaleString("en-US")} m
                  </dd>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/10 backdrop-blur-sm px-3 py-1.5 text-xs">
                  <Clock className="h-3.5 w-3.5 text-[#7dd3fc]" />
                  <dt className="text-white/75">Duration:</dt>
                  <dd className="font-semibold text-white tabular-nums">
                    {minDays === maxDays
                      ? `${minDays} days`
                      : `${minDays}–${maxDays} days`}
                  </dd>
                </div>
              </>
            )}
          </dl>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-7">
        {/* Internal Linking Sibling Chips */}
        {siblings.length > 0 && (
          <div className="rounded-[8px] border border-stone-200/90 bg-white p-4 shadow-2xs space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--brand-primary)]">
              {siblingTitle}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {siblings.map((sib) => (
                <Link
                  key={sib.href}
                  href={sib.href}
                  className={`rounded-[6px] px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    sib.active
                      ? "bg-[var(--brand-primary)] text-white font-semibold shadow-2xs"
                      : "border border-stone-200 bg-[#f8fafc] text-slate-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                  }`}
                >
                  {sib.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Trips Grid (3 packages per row with automatic pagination) */}
        {trips.length > 0 ? (
          <PaginatedTripGrid trips={trips} pageSize={6} variant="showcase" />
        ) : (
          <div className="rounded-[8px] border border-stone-200/90 bg-white p-8 text-center space-y-3">
            <h2 className="font-heading font-semibold text-[20px] sm:text-[22px] text-slate-900">
              Bespoke {title} Departures Available
            </h2>
            <p className="text-[13.5px] sm:text-[14px] text-slate-600 max-w-lg mx-auto leading-relaxed">
              Our Thamel logistics desk organizes custom guided departures across
              this corridor year-round. Explore all open routes or request a
              tailored itinerary.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Link
                href="/destinations"
                className="rounded-[6px] border border-stone-200 bg-[#f8fafc] px-4 py-2 text-[13px] font-semibold text-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-colors"
              >
                Browse All Destinations
              </Link>
              <Link
                href="/contact"
                className="rounded-[6px] bg-[var(--brand-primary)] hover:opacity-95 px-4 py-2 text-[13px] font-semibold text-white transition-opacity"
              >
                Request Custom Route
              </Link>
            </div>
          </div>
        )}

        {/* Custom Route Callout */}
        <section className="rounded-[8px] border border-stone-200/90 bg-white p-5 sm:p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--brand-primary)]">
              Thamel Operations Desk · Direct Planning
            </p>
            <h2 className="font-heading font-semibold text-[20px] sm:text-[22px] text-slate-900">
              Need a Custom Paced Itinerary in {title}?
            </h2>
            <p className="text-[13.5px] sm:text-[14px] text-slate-600 leading-relaxed">
              Every trek is led by licensed Nepali mountain guides with flexible
              acclimatization days, permit handling, and private departures
              built around your dates.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[var(--brand-primary)] hover:opacity-95 px-4 py-2 text-[13px] font-semibold text-white shrink-0 transition-opacity"
          >
            <span>Plan Custom Expedition</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>

        {/* Admin-Managed Regional Trail Guide (Blog-Style Rich Content & Images) */}
        {guideContent && guideContent.trim().length > 0 && (
          <article
            data-region-guide="true"
            className="rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-10 lg:p-12 shadow-sm"
          >
            <div className="mb-6 pb-4 border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--brand-primary)]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Regional Trail Guide</span>
                </p>
                <h2 className="font-heading font-bold text-2xl sm:text-[28px] text-slate-900 tracking-tight">
                  {guideTitle?.trim() || `Complete ${title} Overview`}
                </h2>
              </div>
            </div>

            <div className="region-guide-prose space-y-4">
              {renderBlogMarkdown(guideContent)}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
