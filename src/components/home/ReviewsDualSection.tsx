"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Star,
} from "lucide-react";
import type {
  GoogleReviewsPayloadDTO,
  HomepageConfigDTO,
} from "@/lib/types";

function GoogleGIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.225 1.18-3.24 0-5.985-2.19-6.965-5.13H1.04v3.14C3.055 21.18 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.035 14.04A7.19 7.19 0 0 1 4.65 12c0-.71.13-1.4.385-2.04V6.82H1.04A11.98 11.98 0 0 0 0 12c0 1.94.465 3.77 1.04 5.18l3.995-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.685 1.83l3.51-3.51C18.075 1.19 15.295 0 12 0 7.21 0 3.055 2.82 1.04 6.82l3.995 3.14C6.015 6.94 8.76 4.75 12 4.75Z"
      />
    </svg>
  );
}

function StarRow({ rating }: { rating: number }) {
  const clamped = Math.min(5, Math.max(1, Math.round(rating)));
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`${clamped} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${
            i < clamped
              ? "fill-amber-400 text-amber-400"
              : "fill-slate-200 text-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ReviewsDualSection({
  config,
  googleData,
}: {
  config: HomepageConfigDTO;
  googleData: GoogleReviewsPayloadDTO;
}) {
  const [adminPage, setAdminPage] = useState(0);
  const [googlePage, setGooglePage] = useState(0);

  const adminReviews = useMemo(
    () => (config.reviewsAdminItems ?? []).filter((r) => r.visible),
    [config.reviewsAdminItems]
  );

  const googleReviews = useMemo(
    () => googleData.reviews ?? [],
    [googleData.reviews]
  );

  const adminAvgRating = useMemo(() => {
    if (adminReviews.length === 0) return "5.0";
    const total = adminReviews.reduce((sum, r) => sum + r.rating, 0);
    return (total / adminReviews.length).toFixed(1);
  }, [adminReviews]);

  if (!config.reviewsEnabled) {
    return null;
  }

  const showGooglePanel = config.googleReviewsEnabled;
  const perPage = 2;
  const adminTotalPages = Math.max(Math.ceil(adminReviews.length / perPage), 1);
  const googleTotalPages = Math.max(
    Math.ceil(googleReviews.length / perPage),
    1
  );

  const safeAdminPage = Math.min(adminPage, adminTotalPages - 1);
  const safeGooglePage = Math.min(googlePage, googleTotalPages - 1);

  const visibleAdminSlice = adminReviews.slice(
    safeAdminPage * perPage,
    safeAdminPage * perPage + perPage
  );
  const visibleGoogleSlice = googleReviews.slice(
    safeGooglePage * perPage,
    safeGooglePage * perPage + perPage
  );

  return (
    <section
      data-reviews-section="true"
      className="w-full bg-[#f8fafc] border-t border-stone-200/80 py-8 sm:py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
        {/* Restrained Editorial Section Header */}
        <div className="max-w-lg space-y-1">
          {config.reviewsEyebrow && (
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.18em]"
              style={{ color: config.primaryColor }}
            >
              {config.reviewsEyebrow}
            </p>
          )}
          <h2 className="font-heading text-[18px] sm:text-[21px] font-semibold text-slate-900 tracking-tight leading-snug">
            {config.reviewsTitle}
          </h2>
          {config.reviewsSubtitle && (
            <p className="text-[12px] sm:text-[13px] text-slate-500 leading-relaxed max-w-lg">
              {config.reviewsSubtitle}
            </p>
          )}
        </div>

        {/* Two Side-by-Side Review Panels in One Row */}
        <div
          className={
            showGooglePanel
              ? "grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch"
              : "max-w-3xl"
          }
        >
          {/* PANEL 1: ADMIN-ENTERED TRAVELER REVIEWS */}
          <div
            data-admin-reviews="true"
            className="rounded-[8px] border border-stone-200/90 bg-white p-4 flex flex-col justify-between shadow-2xs"
          >
            <div className="space-y-3">
              {/* Left Panel Header */}
              <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-stone-100 pb-2.5">
                <div>
                  <h3 className="font-heading text-[14px] sm:text-[15px] font-semibold text-slate-900">
                    {config.reviewsAdminTitle}
                  </h3>
                  {config.reviewsAdminSubtitle && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {config.reviewsAdminSubtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="font-heading text-[13px] font-semibold text-slate-900 tabular-nums">
                        {adminAvgRating}
                      </span>
                      <StarRow rating={Number(adminAvgRating)} />
                    </div>
                    <span className="block text-[10.5px] text-slate-500 tabular-nums">
                      {adminReviews.length}{" "}
                      {adminReviews.length === 1 ? "review" : "reviews"}
                    </span>
                  </div>

                  {adminTotalPages > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setAdminPage((p) =>
                            p <= 0 ? adminTotalPages - 1 : p - 1
                          )
                        }
                        aria-label="Previous traveler reviews"
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAdminPage((p) => (p + 1) % adminTotalPages)
                        }
                        aria-label="Next traveler reviews"
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Visible Review Cards (2 per page) */}
              <div className="space-y-2.5">
                {visibleAdminSlice.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-[6px] border border-stone-200/70 bg-stone-50/50 p-3 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StarRow rating={rev.rating} />
                        {rev.verified && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                            <span>Verified Guest</span>
                          </span>
                        )}
                      </div>
                      {rev.dateLabel && (
                        <span className="text-[10.5px] text-slate-400">
                          {rev.dateLabel}
                        </span>
                      )}
                    </div>

                    {rev.title && (
                      <h4 className="text-[12.5px] font-semibold text-slate-900 leading-snug">
                        {rev.title}
                      </h4>
                    )}

                    <p className="text-[12px] text-slate-600 leading-relaxed line-clamp-3">
                      &ldquo;{rev.comment}&rdquo;
                    </p>

                    <div className="pt-0.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: config.primaryColor }}
                        >
                          {initialsOf(rev.authorName)}
                        </span>
                        <div className="min-w-0">
                          <span className="block text-[11.5px] font-semibold text-slate-900 truncate">
                            {rev.authorName}
                          </span>
                          {rev.authorOrigin && (
                            <span className="block text-[10.5px] text-slate-500 truncate">
                              {rev.authorOrigin}
                            </span>
                          )}
                        </div>
                      </div>
                      {rev.tripName && (
                        <span className="text-[10.5px] font-medium text-slate-500 truncate max-w-[45%]">
                          {rev.tripName}
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Pagination Footer */}
            {adminTotalPages > 1 && (
              <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: adminTotalPages }).map((_, idx) => {
                    const active = idx === safeAdminPage;
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Traveler review page ${idx + 1}`}
                        onClick={() => setAdminPage(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          active ? "w-6" : "w-1.5 bg-stone-300 hover:bg-stone-400"
                        }`}
                        style={
                          active
                            ? { backgroundColor: config.accentColor }
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
                <span className="text-[10.5px] text-slate-400 tabular-nums">
                  {safeAdminPage + 1} / {adminTotalPages}
                </span>
              </div>
            )}
          </div>

          {/* PANEL 2: GOOGLE REVIEWS */}
          {showGooglePanel && (
            <div
              data-google-reviews="true"
              className="rounded-[8px] border border-stone-200/90 bg-white p-4 flex flex-col justify-between shadow-2xs"
            >
              <div className="space-y-3">
                {/* Right Panel Header */}
                <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-stone-100 pb-2.5">
                  <div className="flex items-start gap-2 min-w-0">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white shadow-2xs">
                      <GoogleGIcon />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-heading text-[14px] sm:text-[15px] font-semibold text-slate-900 truncate">
                          {config.googleReviewsTitle}
                        </h3>
                        <span className="rounded-[4px] border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-600 shrink-0">
                          {googleData.source === "google-live"
                            ? "Live Sync"
                            : "Google"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {googleData.businessName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="font-heading text-[13px] font-semibold text-slate-900 tabular-nums">
                          {googleData.rating.toFixed(1)}
                        </span>
                        <StarRow rating={googleData.rating} />
                      </div>
                      <span className="block text-[10.5px] text-slate-500 tabular-nums">
                        {googleData.totalCount.toLocaleString("en-US")} Google reviews
                      </span>
                    </div>

                    {googleTotalPages > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setGooglePage((p) =>
                              p <= 0 ? googleTotalPages - 1 : p - 1
                            )
                          }
                          aria-label="Previous Google reviews"
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setGooglePage((p) => (p + 1) % googleTotalPages)
                          }
                          aria-label="Next Google reviews"
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Visible Google Review Cards (2 per page) */}
                <div className="space-y-2.5">
                  {visibleGoogleSlice.map((rev) => (
                    <article
                      key={rev.id}
                      className="rounded-[6px] border border-stone-200/70 bg-stone-50/50 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {rev.authorPhotoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={rev.authorPhotoUrl}
                              alt={rev.authorName}
                              loading="lazy"
                              className="h-6 w-6 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-[#0f4c81]">
                              {initialsOf(rev.authorName)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <span className="block text-[11.5px] font-semibold text-slate-900 truncate">
                              {rev.authorName}
                            </span>
                            <span className="block text-[10.5px] text-slate-400">
                              {rev.relativeTime}
                            </span>
                          </div>
                        </div>

                        <StarRow rating={rev.rating} />
                      </div>

                      <p className="text-[12px] text-slate-600 leading-relaxed line-clamp-3">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </article>
                  ))}
                </div>
              </div>

              {/* Google Panel Footer */}
              <div className="mt-3 pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {googleTotalPages > 1 &&
                    Array.from({ length: googleTotalPages }).map((_, idx) => {
                      const active = idx === safeGooglePage;
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Google review page ${idx + 1}`}
                          onClick={() => setGooglePage(idx)}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            active
                              ? "w-6"
                              : "w-1.5 bg-stone-300 hover:bg-stone-400"
                          }`}
                          style={
                            active
                              ? { backgroundColor: config.accentColor }
                              : undefined
                          }
                        />
                      );
                    })}
                </div>

                <a
                  href={googleData.mapsUrl || "https://www.google.com/maps"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-stone-300 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors"
                >
                  <span>Review us on Google</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
