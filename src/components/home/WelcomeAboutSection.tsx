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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Calm Editorial Welcome & About Story */}
          <div className="lg:col-span-6 space-y-4">
            {config.aboutEyebrow && (
              <p
                className="text-xs font-semibold uppercase tracking-[0.18em]"
                style={{ color: config.primaryColor }}
              >
                {config.aboutEyebrow}
              </p>
            )}

            <h2 className="font-heading text-[24px] sm:text-[30px] font-semibold text-slate-900 tracking-tight leading-snug">
              {config.aboutTitle}
            </h2>

            {config.aboutLead && (
              <p className="text-[15.5px] sm:text-[16.5px] font-medium text-slate-700 leading-relaxed max-w-xl">
                {config.aboutLead}
              </p>
            )}

            {config.aboutBody && (
              <p className="text-[14.5px] sm:text-[15.5px] text-slate-600 leading-relaxed max-w-xl">
                {config.aboutBody}
              </p>
            )}

            {/* Tidy 2-Column Highlights Checklist */}
            {config.aboutHighlights.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 pt-1.5 max-w-xl">
                {config.aboutHighlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 text-[14px] font-medium text-slate-700"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      style={{ color: config.accentColor }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Stats & Action Links */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pt-5 border-t border-stone-200/80">
              {config.aboutStats.length > 0 && (
                <div className="flex items-center gap-6">
                  {config.aboutStats.slice(0, 3).map((stat, idx) => (
                    <div
                      key={idx}
                      className={idx > 0 ? "border-l border-stone-200 pl-6" : ""}
                    >
                      <div
                        className="font-heading text-[22px] sm:text-[24px] font-semibold tabular-nums leading-none"
                        style={{ color: config.primaryColor }}
                      >
                        {stat.value}
                      </div>
                      <div className="mt-1.5 text-xs font-medium text-slate-500">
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
                      className="inline-flex items-center gap-2 rounded-[6px] px-4 py-2.5 text-[13.5px] font-medium text-white hover:opacity-95 transition-opacity"
                      style={{ backgroundColor: config.primaryColor }}
                    >
                      <span>{config.aboutCtaLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                  {config.aboutSecondaryCtaLabel && (
                    <Link
                      href={config.aboutSecondaryCtaHref || "/contact"}
                      className="inline-flex items-center gap-2 rounded-[6px] border border-stone-300 bg-white px-4 py-2.5 text-[13.5px] font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors"
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>{config.aboutSecondaryCtaLabel}</span>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Admin-Controlled Alpine Trail Photograph */}
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-stone-200/90 bg-stone-100 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featureImage}
                alt={config.aboutTitle || "Himalayan trekking trail"}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />

              {/* Matte Experience Pill */}
              {(config.aboutBadgeValue || config.aboutBadgeLabel) && (
                <div
                  className="absolute bottom-4 left-4 rounded-[6px] px-3.5 py-2 text-white shadow-sm"
                  style={{ backgroundColor: config.primaryColor }}
                >
                  <div className="flex items-baseline gap-2">
                    {config.aboutBadgeValue && (
                      <span className="font-heading text-[17px] font-semibold tabular-nums leading-none">
                        {config.aboutBadgeValue}
                      </span>
                    )}
                    {config.aboutBadgeLabel && (
                      <span className="text-xs font-medium text-white/90">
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
