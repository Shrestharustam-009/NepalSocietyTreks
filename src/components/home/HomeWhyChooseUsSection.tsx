import Link from "next/link";
import {
  ArrowRight,
  Award,
  Compass,
  Landmark,
  Sprout,
  Tag,
  Wallet,
} from "lucide-react";
import type { CompanyPageDTO, HomepageConfigDTO } from "@/lib/types";

const PILLAR_ICONS = [Award, Landmark, Sprout, Compass, Tag, Wallet];
const PILLAR_ICON_COLORS = [
  "text-himalaya-600",
  "text-amberpeak-600",
  "text-emerald-600",
  "text-himalaya-800",
  "text-himalaya-600",
  "text-himalaya-800",
];

const DEFAULT_PILLARS = [
  {
    title: "20+ years of experience",
    description:
      "With thousands of trekkers joining our expeditions, we have a proven track record of delivering safe, life-changing journeys across the Himalayas.",
  },
  {
    title: "Supporting local communities",
    description:
      "Nepal Society Treks is a native-owned trekking company in Nepal, reinvesting directly into mountain villages, schools, and porter families.",
  },
  {
    title: "Responsible tourism",
    description:
      "Every time you hike with us, you help conserve fragile alpine ecosystems, enforce plastic-free trails, and protect wild Himalayan landscapes.",
  },
  {
    title: "Run by experts",
    description:
      "We only hire and train NMA-certified local Sherpa and mountain guides equipped with wilderness medical training and pulse oximeters.",
  },
  {
    title: "No hidden charges",
    description:
      "Complete transparency from day one—there are zero hidden surcharges beyond what is clearly itemized in your trip itinerary.",
  },
  {
    title: "We cater to all budget types",
    description:
      "Our custom itineraries adapt seamlessly for solo backpackers, small groups, families, and luxury helicopter-assisted lodge treks.",
  },
];

export function HomeWhyChooseUsSection({
  config: _config,
  page,
}: {
  config: HomepageConfigDTO;
  page: CompanyPageDTO | null;
}) {
  const dbHighlights = page?.highlights ?? [];
  const mergedHighlights = [
    ...dbHighlights.map((h) => ({
      title: h.title,
      description: h.description,
    })),
    ...DEFAULT_PILLARS.slice(dbHighlights.length),
  ].slice(0, 6);

  return (
    <section
      id="why-choose-section"
      data-why-choose-us="true"
      className="relative w-full py-10 lg:py-13 bg-white border-b border-slate-200/70 overflow-hidden"
    >
      {/* Subtle Pale-Blue Mountain Silhouette Art Along Bottom */}
      <div className="pointer-events-none select-none absolute inset-x-0 bottom-0 z-0 opacity-90">
        <svg
          className="w-full h-20 sm:h-28"
          viewBox="0 0 1440 220"
          fill="none"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M0 220V165L140 95L260 155L440 72L650 165L870 88L1090 162L1280 94L1440 150V220H0Z"
            fill="#EFF6FF"
          />
          <path
            d="M0 220V185L210 128L410 185L640 118L880 185L1140 124L1440 178V220H0Z"
            fill="#DBEAFE"
            fillOpacity="0.65"
          />
        </svg>
        <div className="h-2 bg-himalaya-600/80 w-full" />
      </div>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 relative z-10">
        {/* Left-Aligned Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-6 h-[2px] bg-slate-400" />
              <span className="text-[13.5px] font-semibold uppercase tracking-[0.14em] text-himalaya-800">
                {page?.eyebrow || "Discover the Difference"}
              </span>
            </div>
            <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] text-slate-950 tracking-tight">
              {page?.title || "Why Trek With Us?"}
            </h2>
          </div>

          <Link
            href="/company/why-nepal-society-treks"
            className="inline-flex items-center gap-1.5 self-start sm:self-end text-[15.5px] font-bold text-himalaya-600 hover:text-himalaya-800 transition-colors shrink-0"
          >
            <span>Learn More About Our Standards</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 3x2 Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6 pb-3">
          {mergedHighlights.map((card, idx) => {
            const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
            const colorClass =
              PILLAR_ICON_COLORS[idx % PILLAR_ICON_COLORS.length];
            return (
              <article
                key={`${card.title}-${idx}`}
                data-why-card="true"
                className="flex items-start gap-3.5"
              >
                <div
                  className={`w-11 h-11 rounded-xl bg-white border border-slate-100 shadow-card flex items-center justify-center shrink-0 p-2 ${colorClass}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[18px] text-slate-950 mb-1 leading-snug">
                    {card.title}
                  </h3>
                  {card.description && (
                    <p className="text-[15.5px] text-slate-600 leading-relaxed">
                      {card.description}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
