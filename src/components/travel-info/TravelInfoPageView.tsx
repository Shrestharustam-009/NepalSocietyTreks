import Link from "next/link";
import { ArrowRight, ChevronRight, Compass, Phone } from "lucide-react";
import {
  BoudhanathWatermark,
  EndlessKnotEmblem,
  NewariHeritageBorder,
} from "@/components/destinations/NepaliHeritageArt";
import { renderBlogMarkdown } from "@/lib/blog-markdown";
import type { TravelInfoNavItemDTO, TravelInfoPageDTO } from "@/lib/types";

export function TravelInfoPageView({
  page,
  navItems,
}: {
  page: TravelInfoPageDTO;
  navItems: TravelInfoNavItemDTO[];
}) {
  return (
    <div
      data-travel-info-page={page.slug}
      className="min-h-[72vh] bg-[#f8f5ef] text-[#1c1917] font-sans"
    >
      {/* Compact Top Heritage Band — uniform with /company & /blog */}
      <div className="relative overflow-hidden bg-white border-b border-[#e6dfd3]">
        <BoudhanathWatermark className="absolute -bottom-1 right-4 h-24 sm:h-28 w-auto text-[#0f4c81]/[0.06]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-2">
          <nav
            aria-label="Breadcrumb"
            className="text-[11px] font-medium flex flex-wrap items-center gap-2 text-slate-500"
          >
            <Link
              href="/"
              className="hover:text-[var(--brand-primary)] transition-colors"
            >
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <Link
              href="/travel-info"
              className="hover:text-[var(--brand-primary)] transition-colors"
            >
              Travel Info
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-[var(--brand-primary)] font-semibold">
              {page.navLabel}
            </span>
          </nav>

          <div className="space-y-1 max-w-3xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#b7791f]">
              <EndlessKnotEmblem className="h-3.5 w-3.5" />
              <span>{page.eyebrow || "Travel Info"}</span>
            </p>
            <h1 className="font-heading text-[23px] sm:text-[28px] font-semibold text-slate-900 tracking-tight leading-snug">
              {page.title}
            </h1>
            {page.subtitle && (
              <p className="text-[13.5px] sm:text-[14px] text-slate-600 leading-relaxed max-w-2xl">
                {page.subtitle}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Main Content + Right Travel Information Sidebar */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-6 items-start">
          {/* Left Main Content */}
          <div className="space-y-5 min-w-0">
            {page.heroImage && (
              <div className="rounded-[8px] border border-[#e6dfd3] bg-[#faf7f1] overflow-hidden shadow-2xs aspect-[16/8] max-h-[330px] w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={page.heroImage}
                  alt={page.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            {page.content.trim() && (
              <section className="rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs overflow-hidden">
                <NewariHeritageBorder />
                <div className="p-5 sm:p-7 space-y-3.5">
                  {renderBlogMarkdown(page.content)}
                </div>
              </section>
            )}

            {page.highlights.length > 0 && (
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {page.highlights.map((card, idx) => (
                  <article
                    key={`${card.title}-${idx}`}
                    data-travel-info-highlight="true"
                    className="rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs overflow-hidden flex flex-col"
                  >
                    <NewariHeritageBorder />
                    {card.imageUrl && (
                      <div className="aspect-[16/10] w-full bg-[#faf7f1] border-b border-[#ece5d8] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={card.imageUrl}
                          alt={card.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-1.5 flex-1">
                      {card.subtitle && (
                        <span className="inline-block rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2 py-0.5 text-[11px] font-semibold text-[#b7791f]">
                          {card.subtitle}
                        </span>
                      )}
                      <h2 className="font-heading text-[15.5px] sm:text-[16.5px] font-semibold text-slate-900 leading-snug">
                        {card.title}
                      </h2>
                      {card.description && (
                        <p className="text-[13.5px] text-slate-600 leading-relaxed">
                          {card.description}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </section>
            )}
          </div>

          {/* Right Sticky Travel Information Sub-Navigation Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            {navItems.length > 0 && (
              <nav
                aria-label="Travel Information"
                data-travel-info-sidebar="true"
                className="rounded-[8px] border border-[#e6dfd3] bg-white overflow-hidden shadow-2xs"
              >
                <NewariHeritageBorder />
                <div className="p-3.5 space-y-2">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#b7791f]">
                    Travel Information
                  </p>
                  <div className="space-y-0.5">
                    {navItems.map((item) => {
                      const active = item.slug === page.slug;
                      return (
                        <Link
                          key={item.slug}
                          href={`/travel-info/${encodeURIComponent(item.slug)}`}
                          className={`flex items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-[13px] transition-colors ${
                            active
                              ? "bg-[#eef5fb] border border-[#d6e4f0] text-[#0f4c81] font-semibold"
                              : "text-slate-700 hover:bg-[#faf7f1] hover:text-[#0f4c81] font-medium"
                          }`}
                        >
                          <span className="truncate">{item.navLabel}</span>
                          <ChevronRight
                            className={`h-3.5 w-3.5 shrink-0 ${
                              active ? "text-[#0f4c81]" : "text-slate-400"
                            }`}
                          />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </nav>
            )}

            <div className="rounded-[8px] border border-[#d6e4f0] bg-white p-4 shadow-2xs space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#0f4c81]">
                <Compass className="h-3.5 w-3.5 text-[#b7791f]" />
                <span>Need Assistance?</span>
              </p>
              <p className="text-[13px] text-slate-600 leading-relaxed">
                Questions about altitude preparation, packing gear, permits, or
                visas? Reach our Kathmandu team directly.
              </p>
              <div className="flex flex-col gap-2 pt-0.5">
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0f4c81] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Contact Our Team</span>
                </Link>
                <Link
                  href="/destinations"
                  className="inline-flex items-center justify-center gap-1 rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1] px-3.5 py-2 text-[12.5px] font-semibold text-slate-700 hover:border-[#0f4c81]/40 transition-colors"
                >
                  <span>Browse Treks</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
