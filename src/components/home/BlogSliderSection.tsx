"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { HomepageConfigDTO, JournalPostDTO } from "@/lib/types";

const FALLBACK_BLOG_IMAGE = "/images/hero-everest-sunrise.jpg";

function formatLongDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "2-digit",
    });
  } catch {
    return "";
  }
}

export function BlogSliderSection({
  config: _config,
  posts,
}: {
  config: HomepageConfigDTO;
  posts: JournalPostDTO[];
}) {
  const [page, setPage] = useState(0);

  if (posts.length === 0) {
    return null;
  }

  const perPage = 3;
  const totalPages = Math.max(Math.ceil(posts.length / perPage), 1);
  const safePage = page % totalPages;
  const visiblePosts = posts.slice(
    safePage * perPage,
    safePage * perPage + perPage
  );

  return (
    <section
      id="blog-section"
      data-blog-slider="true"
      className="w-full py-10 sm:py-12 bg-slate-50/75 border-b border-slate-200/70"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-5 h-[2px] bg-himalaya-600" />
              <span className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-himalaya-600">
                Himalayan Field Notes
              </span>
            </div>
            <h2 className="font-display font-extrabold text-xl sm:text-[23px] text-himalaya-900 tracking-tight">
              Trekking Guides &amp; Trail Stories
            </h2>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5">
            <p className="text-xs sm:text-[12.5px] text-slate-600 max-w-sm sm:text-right leading-relaxed">
              Practical altitude advice, packing checklists, and route
              comparisons written by our senior Kathmandu trekking leaders.
            </p>
            <div className="flex items-center gap-2">
              {totalPages > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((p) => (p - 1 + totalPages) % totalPages)
                    }
                    aria-label="Previous blog articles"
                    className="w-7.5 h-7.5 rounded-full bg-white border border-slate-200 hover:bg-himalaya-600 hover:text-white text-himalaya-900 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => (p + 1) % totalPages)}
                    aria-label="Next blog articles"
                    className="w-7.5 h-7.5 rounded-full bg-white border border-slate-200 hover:bg-himalaya-600 hover:text-white text-himalaya-900 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-himalaya-600 hover:text-himalaya-800 transition-colors"
              >
                <span>Explore All Blogs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* 3-Column Editorial White Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5">
          {visiblePosts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${encodeURIComponent(post.slug)}`}
              data-blog-slide={post.slug}
              className="bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col group"
            >
              <div className="relative h-36 sm:h-40 overflow-hidden bg-slate-100">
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
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-2.5 left-2.5 bg-himalaya-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-2xs">
                  {post.category || "Trail Guide"}
                </span>
              </div>

              <div className="p-3.5 flex-1 flex flex-col">
                <div className="text-[11px] text-slate-400 font-medium mb-1">
                  {formatLongDate(post.publishedAt)}
                  {post.readingTimeMin ? ` • ${post.readingTimeMin} min read` : ""}
                </div>
                <h3 className="font-display font-bold text-[14.5px] text-himalaya-950 group-hover:text-himalaya-600 transition-colors mb-1.5 leading-snug line-clamp-2">
                  {post.title}
                </h3>
                {post.excerpt && (
                  <p className="text-[12px] text-slate-600 leading-relaxed line-clamp-3 mb-3">
                    {post.excerpt}
                  </p>
                )}
                <span className="mt-auto inline-flex items-center gap-1 text-[11.5px] font-bold text-himalaya-600 group-hover:translate-x-1 transition-transform">
                  <span>Read Full Guide</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
