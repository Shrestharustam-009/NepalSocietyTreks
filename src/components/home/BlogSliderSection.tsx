"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import type { HomepageConfigDTO, JournalPostDTO } from "@/lib/types";

const FALLBACK_BLOG_IMAGE = "/images/hero-himalayan-sunrise.jpg";

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export function BlogSliderSection({
  config,
  posts,
}: {
  config: HomepageConfigDTO;
  posts: JournalPostDTO[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [visibleCols, setVisibleCols] = useState(3);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const updateCols = () => {
      const w = window.innerWidth;
      setVisibleCols(w >= 1024 ? 3 : w >= 640 ? 2 : 1);
    };
    updateCols();
    window.addEventListener("resize", updateCols, { passive: true });
    return () => window.removeEventListener("resize", updateCols);
  }, []);

  const maxStep = Math.max(posts.length - visibleCols, 0);

  const getStepPx = useCallback((el: HTMLDivElement) => {
    const w = window.innerWidth;
    const cols = w >= 1024 ? 3 : w >= 640 ? 2 : 1;
    const cardWidth = (el.clientWidth - (cols - 1) * 20) / cols;
    return cardWidth + 20;
  }, []);

  const scrollToSlide = useCallback(
    (idx: number) => {
      const el = trackRef.current;
      if (!el) return;
      const clamped = Math.min(Math.max(idx, 0), maxStep);
      el.scrollTo({ left: clamped * getStepPx(el), behavior: "smooth" });
      setActiveSlide(clamped);
    },
    [getStepPx, maxStep]
  );

  const scrollTrack = useCallback(
    (direction: -1 | 1) => {
      const el = trackRef.current;
      if (!el) return;
      const next = activeSlide + direction;
      if (next > maxStep) {
        scrollToSlide(0);
      } else if (next < 0) {
        scrollToSlide(maxStep);
      } else {
        scrollToSlide(next);
      }
    },
    [activeSlide, maxStep, scrollToSlide]
  );

  const handleTrackScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.round(el.scrollLeft / Math.max(getStepPx(el), 1));
    setActiveSlide(Math.min(Math.max(step, 0), maxStep));
  }, [getStepPx, maxStep]);

  useEffect(() => {
    if (!config.regionsAutoPlay || paused || maxStep <= 0) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const stepPx = Math.max(getStepPx(el), 1);
      const current = Math.round(el.scrollLeft / stepPx);
      const target = current >= maxStep ? 0 : current + 1;
      el.scrollTo({ left: target * stepPx, behavior: "smooth" });
      setActiveSlide(target);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [config.regionsAutoPlay, paused, maxStep, getStepPx]);

  if (posts.length === 0) {
    return null;
  }

  return (
    <section
      data-blog-slider="true"
      className="w-full bg-white border-t border-stone-200/80 py-11 sm:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Section Heading Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: config.primaryColor }}
            >
              FROM OUR BLOG
            </p>

            <h2 className="font-heading text-[24px] sm:text-[30px] font-semibold text-slate-900 tracking-tight leading-snug">
              Latest Blog &amp; Trail Stories
            </h2>

            <p className="text-[14.5px] sm:text-[16px] text-slate-500 leading-relaxed max-w-xl">
              Route guides, altitude advice, gear checklists, and mountain
              stories from our local guides.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-end shrink-0">
            {posts.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollTrack(-1)}
                  aria-label="Previous blog slide"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTrack(1)}
                  aria-label="Next blog slide"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-stone-300 bg-white px-4 py-2 text-[13.5px] font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors"
            >
              <span>Explore All Blogs</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Blog Horizontal Slider */}
        <div
          className="space-y-4"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-2 -mx-1 px-1"
          >
            {posts.map((post) => (
              <div
                key={post.id}
                className="w-[86%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-13.33px)] shrink-0 snap-start"
              >
                <Link
                  href={`/blog/${encodeURIComponent(post.slug)}`}
                  data-blog-slide={post.slug}
                  className="group relative flex flex-col justify-end overflow-hidden rounded-[10px] border border-stone-200/90 bg-slate-900 aspect-[4/3] shadow-2xs hover:shadow-[0_12px_28px_rgba(15,23,42,0.14)] transition-all duration-300"
                >
                  {/* Background Photography */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.image || FALLBACK_BLOG_IMAGE}
                    alt={post.title}
                    loading="lazy"
                    onError={(e) => {
                      if (
                        e.currentTarget.getAttribute("data-fallback-applied") !==
                        "true"
                      ) {
                        e.currentTarget.setAttribute(
                          "data-fallback-applied",
                          "true"
                        );
                        e.currentTarget.src = FALLBACK_BLOG_IMAGE;
                      }
                    }}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />

                  {/* Protective Editorial Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/48 to-slate-950/10" />

                  {/* Top-Left Category Tag */}
                  <span className="absolute top-3 left-3 rounded-[4px] bg-white/95 backdrop-blur-xs px-2.5 py-1 text-xs font-medium text-slate-800 shadow-2xs">
                    {post.category || "Blog"}
                  </span>

                  {/* Blog Card Overlay Content */}
                  <div className="relative z-10 p-5 text-white">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/85">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatShortDate(post.publishedAt)}</span>
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>{post.readingTimeMin} min read</span>
                      </span>
                    </div>

                    <h3 className="font-heading text-[18px] sm:text-[20px] font-semibold text-white leading-snug line-clamp-1 mt-1">
                      {post.title}
                    </h3>

                    {post.excerpt && (
                      <p className="text-[13.5px] text-white/90 leading-snug line-clamp-2 mt-1">
                        {post.excerpt}
                      </p>
                    )}

                    <div className="mt-3 pt-2.5 border-t border-white/25 flex items-center justify-between gap-2 text-xs font-medium text-white/95">
                      <span className="truncate">{post.authorName}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-white shrink-0">
                        <span>Read</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          {/* Pagination Dots */}
          {maxStep > 0 && (
            <div className="flex items-center justify-center gap-2">
              {Array.from({ length: maxStep + 1 }).map((_, idx) => {
                const isActive = activeSlide === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Blog slide ${idx + 1}`}
                    onClick={() => scrollToSlide(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      isActive ? "w-6" : "w-1.5 bg-slate-300 hover:bg-slate-400"
                    }`}
                    style={
                      isActive
                        ? { backgroundColor: config.accentColor }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
