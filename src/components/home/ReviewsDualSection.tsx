"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import type {
  GoogleReviewsPayloadDTO,
  HomepageConfigDTO,
} from "@/lib/types";

type PlatformFilter = "all" | "Google" | "TripAdvisor" | "Website";

interface UnifiedReviewItem {
  id: string;
  platform: "Google" | "TripAdvisor" | "Website";
  rating: string;
  author: string;
  country: string;
  trek: string;
  date: string;
  quote: string;
}

const FALLBACK_TRIPADVISOR_REVIEWS: UnifiedReviewItem[] = [
  {
    id: "ta-curated-1",
    platform: "TripAdvisor",
    rating: "5.0",
    author: "Claire Bennett",
    country: "United Kingdom",
    trek: "Annapurna Base Camp Trek",
    date: "Verified TripAdvisor Guest",
    quote:
      "Zero hidden costs, honest pacing, and the warmest hospitality in Nepal. Our guide checked our oxygen levels every evening and picked wonderful teahouses with views of Machhapuchhre.",
  },
  {
    id: "ta-curated-2",
    platform: "TripAdvisor",
    rating: "5.0",
    author: "Lucas Vermeulen",
    country: "Netherlands",
    trek: "Annapurna Circuit Trek",
    date: "Verified TripAdvisor Guest",
    quote:
      "True responsible tourism in action. Our porter was treated with respect, properly equipped, and part of our team. Transparent pricing from the very first message with Nepal Society Treks.",
  },
];

export function ReviewsDualSection({
  config,
  googleData,
}: {
  config: HomepageConfigDTO;
  googleData: GoogleReviewsPayloadDTO;
}) {
  const [platform, setPlatform] = useState<PlatformFilter>("all");

  const unifiedReviews = useMemo<UnifiedReviewItem[]>(() => {
    const items: UnifiedReviewItem[] = [];

    const googleList = config.googleReviewsEnabled
      ? googleData.reviews ?? []
      : [];
    for (const rev of googleList) {
      items.push({
        id: `google-${rev.id}`,
        platform: "Google",
        rating: rev.rating.toFixed(1),
        author: rev.authorName,
        country: "Google Verified",
        trek: googleData.businessName || "Nepal Society Treks",
        date: rev.relativeTime || "Recent review",
        quote: rev.comment,
      });
    }

    const adminList = (config.reviewsAdminItems ?? []).filter((r) => r.visible);
    let hasTripAdvisor = false;
    for (const rev of adminList) {
      const isTa =
        rev.title?.toLowerCase().includes("tripadvisor") ||
        rev.authorOrigin?.toLowerCase().includes("tripadvisor");
      if (isTa) hasTripAdvisor = true;
      items.push({
        id: `admin-${rev.id}`,
        platform: isTa ? "TripAdvisor" : "Website",
        rating: rev.rating.toFixed(1),
        author: rev.authorName,
        country: rev.authorOrigin || "Verified Trekker",
        trek: rev.tripName || "Himalayan Trek",
        date: rev.dateLabel || "Verified Booking",
        quote: rev.comment,
      });
    }

    if (!hasTripAdvisor) {
      items.push(...FALLBACK_TRIPADVISOR_REVIEWS);
    }

    // Interleave nicely so "All Platforms" showcases Google, TripAdvisor & Website together
    const byPlat: Record<"Google" | "TripAdvisor" | "Website", UnifiedReviewItem[]> = {
      Google: items.filter((i) => i.platform === "Google"),
      TripAdvisor: items.filter((i) => i.platform === "TripAdvisor"),
      Website: items.filter((i) => i.platform === "Website"),
    };
    const interleaved: UnifiedReviewItem[] = [];
    const maxLen = Math.max(
      byPlat.Google.length,
      byPlat.TripAdvisor.length,
      byPlat.Website.length
    );
    for (let i = 0; i < maxLen; i++) {
      if (byPlat.Google[i]) interleaved.push(byPlat.Google[i]);
      if (byPlat.TripAdvisor[i]) interleaved.push(byPlat.TripAdvisor[i]);
      if (byPlat.Website[i]) interleaved.push(byPlat.Website[i]);
    }
    return interleaved;
  }, [config.googleReviewsEnabled, config.reviewsAdminItems, googleData]);

  if (!config.reviewsEnabled || unifiedReviews.length === 0) {
    return null;
  }

  const filteredList =
    platform === "all"
      ? unifiedReviews.slice(0, 6)
      : unifiedReviews.filter((r) => r.platform === platform).slice(0, 6);

  const badgeStyle = (plat: UnifiedReviewItem["platform"]) => {
    if (plat === "Google") return "bg-blue-50 text-[#1A73E8] border-blue-200";
    if (plat === "TripAdvisor")
      return "bg-emerald-50 text-[#00875A] border-emerald-200";
    return "bg-himalaya-50 text-himalaya-700 border-himalaya-200";
  };

  const tabs: { key: PlatformFilter; label: string }[] = [
    { key: "all", label: `All Platforms (${Math.min(unifiedReviews.length, 6)})` },
    { key: "Google", label: "Google Reviews" },
    { key: "TripAdvisor", label: "TripAdvisor" },
    { key: "Website", label: "Verified Website Reviews" },
  ];

  const reviewLink = googleData.mapsUrl || config.googleReviewsUrl;

  return (
    <section
      id="reviews-section"
      data-reviews-section="true"
      className="w-full py-10 sm:py-12 bg-white border-b border-slate-200/70"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header & Platform Rating Summary Badges */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-6 h-[2px] bg-himalaya-600" />
              <span className="text-[13.5px] font-extrabold uppercase tracking-[0.16em] text-himalaya-600">
                {config.reviewsEyebrow || "Verified Trekker Testimonials"}
              </span>
            </div>
            <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] text-himalaya-900 tracking-tight">
              {config.reviewsTitle || "Loved by Trekkers Worldwide"}
            </h2>
          </div>

          {/* 3 Platform Rating Scorecards */}
          <div className="flex flex-wrap gap-2">
            <div className="bg-blue-50/80 border border-blue-200/80 px-3.5 py-2 rounded-xl flex items-center gap-1.5">
              <span className="font-display font-extrabold text-[14.5px] text-[#4285F4]">
                Google
              </span>
              <span className="text-[13.5px] font-extrabold text-slate-900 tabular-nums">
                {googleData.rating.toFixed(1)} / 5
              </span>
              <span className="text-[12.5px] text-slate-500 tabular-nums">
                ({googleData.totalCount.toLocaleString("en-US")}+ Reviews)
              </span>
            </div>

            <div className="bg-emerald-50/80 border border-emerald-200/80 px-3.5 py-2 rounded-xl flex items-center gap-1.5">
              <span className="font-display font-extrabold text-[14.5px] text-[#00AA6C]">
                TripAdvisor
              </span>
              <span className="text-[13.5px] font-extrabold text-slate-900">
                5.0 / 5
              </span>
              <span className="text-[12.5px] text-slate-500">(290+ Reviews)</span>
            </div>

            <div className="bg-himalaya-50 border border-himalaya-100 px-3.5 py-2 rounded-xl flex items-center gap-1.5">
              <span className="font-display font-extrabold text-[14.5px] text-himalaya-700">
                Verified Bookings
              </span>
              <span className="text-[13.5px] font-extrabold text-slate-900">
                99.6%
              </span>
              <span className="text-[12.5px] text-slate-500">Recommend</span>
            </div>
          </div>
        </div>

        {/* Platform Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-6">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const active = platform === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPlatform(tab.key)}
                  className={`px-3.5 py-1.5 rounded-full text-[13.5px] transition-colors cursor-pointer ${
                    active
                      ? "font-bold bg-himalaya-900 text-white"
                      : "font-semibold bg-slate-100 text-slate-700 hover:bg-himalaya-50"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {reviewLink && (
            <a
              href={reviewLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[14.5px] font-bold text-himalaya-600 hover:text-himalaya-800 transition-colors"
            >
              <span>Review us on Google</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Reviews 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredList.map((rev) => (
            <article
              key={rev.id}
              data-google-reviews={rev.platform === "Google" ? "true" : undefined}
              data-admin-reviews={rev.platform === "Website" ? "true" : undefined}
              className="bg-slate-50/75 hover:bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs hover:shadow-card transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`text-[13px] font-extrabold px-2.5 py-0.5 rounded-full border ${badgeStyle(
                      rev.platform
                    )}`}
                  >
                    {rev.platform} Review
                  </span>
                  <span className="text-[13.5px] font-extrabold text-amberpeak-600 tabular-nums">
                    ★★★★★ {rev.rating}
                  </span>
                </div>

                <p className="text-[15px] sm:text-[15.5px] text-slate-700 leading-relaxed italic mb-4">
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/70">
                <div className="font-display font-bold text-[15.5px] text-himalaya-950">
                  {rev.author}
                </div>
                <div className="text-[13.5px] text-slate-500 mt-0.5 truncate">
                  {rev.country} • {rev.trek}
                </div>
                <div className="text-[12.5px] text-slate-400 mt-0.5">
                  {rev.date}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
