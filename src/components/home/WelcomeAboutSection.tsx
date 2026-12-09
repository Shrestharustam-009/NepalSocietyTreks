import Link from "next/link";
import { ArrowRight, Mountain } from "lucide-react";
import type { HomepageConfigDTO } from "@/lib/types";

const DEFAULT_STATS = [
  { value: "12,500+", label: "Happy Trekkers Guided" },
  { value: "45+", label: "Certified Sherpa Guides" },
  { value: "4.9★", label: "Google & TripAdvisor" },
];

export function WelcomeAboutSection({
  config,
  expertAdviceAvatarUrl,
}: {
  config: HomepageConfigDTO;
  expertAdviceAvatarUrl?: string | null;
}) {
  if (!config.aboutEnabled) {
    return null;
  }

  const featureImage =
    config.aboutMainImage?.trim() || "/images/about-himalayan-trail.jpg";
  const stats =
    config.aboutStats && config.aboutStats.length > 0
      ? config.aboutStats.slice(0, 3)
      : DEFAULT_STATS;

  return (
    <section
      id="about-section"
      className="w-full py-10 sm:py-12 bg-white border-b border-slate-200/70"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center">
          {/* Left Photography & Floating Leadership Card (6 cols) */}
          <div className="lg:col-span-6 relative">
            <div className="rounded-xl overflow-hidden shadow-card-hover border border-slate-200/80 bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featureImage}
                alt={config.aboutTitle || "Nepal Society Treks Expedition Team"}
                loading="lazy"
                className="w-full h-[240px] sm:h-[300px] object-cover"
              />
            </div>

            {/* Floating Leadership Badge Card */}
            <div className="mt-3 sm:mt-0 sm:absolute sm:-bottom-4 sm:right-4 bg-himalaya-900 text-white p-3.5 rounded-xl shadow-floating max-w-[240px] border border-white/15">
              <div className="flex items-center gap-2 mb-1">
                {expertAdviceAvatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={expertAdviceAvatarUrl}
                    alt="Nepal Society Treks Lead Guide"
                    className="w-8 h-8 rounded-full object-cover border-2 border-amberpeak-500 shrink-0"
                  />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-himalaya-800 border-2 border-amberpeak-500 flex items-center justify-center text-amberpeak-500 shrink-0">
                    <Mountain className="w-4 h-4" />
                  </span>
                )}
                <div>
                  <div className="font-display font-bold text-xs leading-tight">
                    Led by Native Sherpas
                  </div>
                  <div className="text-[10px] text-sky-300 mt-0.5">
                    Kathmandu &amp; Solukhumbu Born
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                &ldquo;We treat every trekker like family, pairing safe
                acclimatization with genuine mountain hospitality.&rdquo;
              </p>
            </div>
          </div>

          {/* Right Story & Stats (6 cols) */}
          <div className="lg:col-span-6 space-y-3.5 lg:pl-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-5 h-[2px] bg-himalaya-600" />
                <span className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-himalaya-600">
                  {config.aboutEyebrow || "About Nepal Society Treks"}
                </span>
              </div>
              <h2 className="font-display font-extrabold text-xl sm:text-[23px] text-himalaya-900 tracking-tight leading-snug">
                {config.aboutTitle ||
                  "Born in the Shadow of Everest, Trusted by Global Adventurers"}
              </h2>
            </div>

            {config.aboutLead && (
              <p className="text-[13px] text-slate-600 leading-relaxed">
                {config.aboutLead}
              </p>
            )}

            {config.aboutBody && (
              <p className="text-[13px] text-slate-600 leading-relaxed">
                {config.aboutBody}
              </p>
            )}

            {/* 3 Key Company Stat Pills */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {stats.map((stat, idx) => (
                <div
                  key={idx}
                  className="bg-himalaya-50 border border-himalaya-100 rounded-xl p-2.5"
                >
                  <div className="font-display font-extrabold text-base sm:text-xl text-himalaya-600 tabular-nums leading-none">
                    {stat.value}
                  </div>
                  <div className="text-[10.5px] font-semibold text-slate-600 mt-1 leading-snug">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-3.5">
              <Link
                href={config.aboutCtaHref || "/contact"}
                className="inline-flex items-center gap-1.5 bg-himalaya-600 hover:bg-himalaya-700 text-white font-bold text-xs px-4.5 py-2 rounded-lg shadow-sm transition-colors"
              >
                <span>
                  {config.aboutCtaLabel || "Meet Our Team & Plan a Trek"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href="#why-choose-section"
                className="text-xs font-bold text-himalaya-900 hover:text-himalaya-600 underline underline-offset-4 transition-colors"
              >
                Our Safety &amp; Porter Standards
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
