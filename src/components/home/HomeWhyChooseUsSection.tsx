import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Globe2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { CompanyPageDTO, HomepageConfigDTO } from "@/lib/types";

const PILLAR_ICONS = [
  ShieldCheck,
  Globe2,
  Compass,
  Sparkles,
  Award,
  CheckCircle2,
];

export function HomeWhyChooseUsSection({
  config,
  page,
}: {
  config: HomepageConfigDTO;
  page: CompanyPageDTO | null;
}) {
  if (!page) {
    return null;
  }

  return (
    <section
      data-why-choose-us="true"
      className="w-full bg-[#faf9f6] border-t border-stone-200/80 py-11 sm:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Section Heading Row — uniform with RegionsSliderSection & BlogSliderSection */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: config.primaryColor }}
            >
              {page.eyebrow || "WHY CHOOSE US"}
            </p>

            <h2 className="font-heading text-[24px] sm:text-[30px] font-semibold text-slate-900 tracking-tight leading-snug">
              {page.title}
            </h2>

            {page.subtitle && (
              <p className="text-[14.5px] sm:text-[16px] text-slate-500 leading-relaxed max-w-2xl">
                {page.subtitle}
              </p>
            )}
          </div>

          <Link
            href="/company/why-nepal-society-treks"
            className="inline-flex items-center gap-1.5 self-start md:self-end shrink-0 rounded-[6px] border border-stone-300 bg-white px-4 py-2 text-[13.5px] font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors"
          >
            <span>Learn More</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Highlights Cards Grid */}
        {page.highlights.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {page.highlights.map((card, idx) => {
              const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
              return (
                <article
                  key={`${card.title}-${idx}`}
                  data-why-card="true"
                  className="rounded-[10px] border border-stone-200/90 bg-white hover:border-slate-300 hover:shadow-[0_6px_18px_rgba(15,23,42,0.06)] transition-all p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-white border border-stone-200"
                      style={{ color: config.primaryColor }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    {card.subtitle && (
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#b7791f] text-right">
                        {card.subtitle}
                      </span>
                    )}
                  </div>

                  <h3 className="font-heading text-[16.5px] font-semibold text-slate-900 leading-snug">
                    {card.title}
                  </h3>

                  {card.description && (
                    <p className="text-[14px] text-slate-600 leading-relaxed">
                      {card.description}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[8px] border border-stone-200/90 bg-[#faf9f6]/70 p-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14.5px] text-slate-600">
              Explore transparent pricing, certified mountain guides, and custom
              Himalayan departures.
            </p>
            <Link
              href="/company/why-nepal-society-treks"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold hover:underline"
              style={{ color: config.primaryColor }}
            >
              <span>Read Why Choose Us</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
