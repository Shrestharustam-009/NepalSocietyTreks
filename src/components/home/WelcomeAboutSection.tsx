import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageSquare } from "lucide-react";
import type { HomepageConfigDTO } from "@/lib/types";

export function WelcomeAboutSection({
  config,
}: {
  config: HomepageConfigDTO;
}) {
  if (!config.aboutEnabled) {
    return null;
  }

  const featureImage =
    config.aboutMainImage?.trim() || "/images/about-himalayan-trail.jpg";

  return (
    <section className="relative w-full overflow-hidden bg-[#f8fafc] border-t border-stone-200/80 py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center">
          {/* Left Column: Calm Editorial Welcome & About Story */}
          <div className="lg:col-span-7 space-y-3">
            {config.aboutEyebrow && (
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: config.primaryColor }}
              >
                {config.aboutEyebrow}
              </p>
            )}

            <h2 className="font-heading text-[18px] sm:text-[21px] font-semibold text-slate-900 tracking-tight leading-snug">
              {config.aboutTitle}
            </h2>

            {config.aboutLead && (
              <p className="text-[13px] font-medium text-slate-700 leading-relaxed max-w-xl">
                {config.aboutLead}
              </p>
            )}

            {config.aboutBody && (
              <p className="text-[12.5px] text-slate-600 leading-relaxed max-w-xl">
                {config.aboutBody}
              </p>
            )}

            {/* Tidy 2-Column Highlights Checklist */}
            {config.aboutHighlights.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 pt-1 max-w-xl">
                {config.aboutHighlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 text-[12px] font-medium text-slate-700"
                  >
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: config.accentColor }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Stats & Quiet Action Links */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3.5 border-t border-stone-200/80">
              {config.aboutStats.length > 0 && (
                <div className="flex items-center gap-5">
                  {config.aboutStats.slice(0, 3).map((stat, idx) => (
                    <div
                      key={idx}
                      className={idx > 0 ? "border-l border-stone-200 pl-5" : ""}
                    >
                      <div
                        className="font-heading text-[16px] sm:text-[17px] font-semibold tabular-nums leading-none"
                        style={{ color: config.primaryColor }}
                      >
                        {stat.value}
                      </div>
                      <div className="mt-1 text-[10.5px] font-medium text-slate-500">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {(config.aboutCtaLabel || config.aboutSecondaryCtaLabel) && (
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {config.aboutCtaLabel && (
                    <Link
                      href={config.aboutCtaHref || "/about"}
                      className="inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-xs font-medium text-white hover:opacity-95 transition-opacity"
                      style={{ backgroundColor: config.primaryColor }}
                    >
                      <span>{config.aboutCtaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  {config.aboutSecondaryCtaLabel && (
                    <Link
                      href={config.aboutSecondaryCtaHref || "/contact"}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>{config.aboutSecondaryCtaLabel}</span>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Admin-Controlled Alpine Trail Photograph */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[8px] border border-stone-200/90 bg-stone-100 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featureImage}
                alt={config.aboutTitle || "Himalayan trekking trail"}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />

              {/* Compact Matte Experience Pill */}
              {(config.aboutBadgeValue || config.aboutBadgeLabel) && (
                <div
                  className="absolute bottom-3.5 left-3.5 rounded-[4px] px-2.5 py-1.5 text-white shadow-sm"
                  style={{ backgroundColor: config.primaryColor }}
                >
                  <div className="flex items-baseline gap-1.5">
                    {config.aboutBadgeValue && (
                      <span className="font-heading text-[14px] font-semibold tabular-nums leading-none">
                        {config.aboutBadgeValue}
                      </span>
                    )}
                    {config.aboutBadgeLabel && (
                      <span className="text-[10.5px] font-medium text-white/90">
                        {config.aboutBadgeLabel}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
