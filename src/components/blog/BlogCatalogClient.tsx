"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import {
  BoudhanathWatermark,
  EndlessKnotEmblem,
  NewariHeritageBorder,
} from "@/components/destinations/NepaliHeritageArt";
import type { JournalPostDTO } from "@/lib/types";

function formatDate(iso: string): string {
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

export function BlogCatalogClient({ posts }: { posts: JournalPostDTO[] }) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(posts.map((p) => p.category.trim()).filter(Boolean))
    );
    return ["All", ...unique];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch =
        selectedCategory === "All" || post.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      const hay = [
        post.title,
        post.subtitle,
        post.excerpt,
        post.category,
        post.authorName,
        ...post.tags,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [posts, query, selectedCategory]);

  const isUnfiltered = query.trim() === "" && selectedCategory === "All";
  const featuredPost = isUnfiltered
    ? filteredPosts.find((p) => p.isFeatured) ?? filteredPosts[0] ?? null
    : null;
  const gridPosts = featuredPost
    ? filteredPosts.filter((p) => p.id !== featuredPost.id)
    : filteredPosts;

  return (
    <div className="min-h-[75vh] bg-[#f8f5ef] text-[#1c1917] font-sans">
      {/* Top Himalayan Heritage Editorial Band */}
      <div className="relative overflow-hidden bg-white border-b border-[#e6dfd3]">
        <BoudhanathWatermark className="absolute -bottom-1 right-4 h-24 sm:h-28 w-auto text-[#0f4c81]/[0.06]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-7 space-y-2.5">
          <nav
            aria-label="Breadcrumb"
            className="text-[11.5px] font-medium flex flex-wrap items-center gap-2 text-slate-500"
          >
            <Link
              href="/"
              className="hover:text-[var(--brand-primary)] transition-colors"
            >
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-[var(--brand-primary)] font-semibold">
              Blog
            </span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#b7791f]">
                <EndlessKnotEmblem className="h-3.5 w-3.5" />
                <span>Himalayan Stories &amp; Trail Guides</span>
              </p>
              <h1 className="font-heading text-[23px] sm:text-[28px] font-semibold text-slate-900 tracking-tight leading-snug">
                Nepal Society Treks Blog
              </h1>
              <p className="text-[13.5px] sm:text-[14px] text-slate-600 leading-relaxed max-w-2xl">
                Route dispatches, altitude preparation guides, gear checklists,
                and cultural stories written by our local Himalayan mountain
                leaders.
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#faf5e8] border border-[#e5d5b3] px-2.5 py-1 text-[11.5px] font-semibold text-[#0f4c81] tabular-nums shrink-0">
              <BookOpen className="h-3.5 w-3.5 text-[#b7791f] shrink-0" />
              <span>
                {posts.length} {posts.length === 1 ? "Article" : "Articles"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Search & Category Filter Bar */}
        <div className="rounded-[8px] border border-[#e6dfd3] bg-white p-3.5 sm:p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-[6px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0f4c81] text-white"
                      : "bg-[#faf7f1] border border-[#e6dfd3] text-slate-700 hover:border-[#0f4c81]/40 hover:text-[#0f4c81]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles, topics, tags..."
              className="w-full rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1] pl-8.5 pr-8 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-[#0f4c81] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {filteredPosts.length === 0 ? (
          <div className="max-w-xl mx-auto rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs overflow-hidden">
            <NewariHeritageBorder />
            <div className="p-8 text-center space-y-2.5">
              <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-[#faf7f1] border border-[#e6dfd3] text-[#b7791f]">
                <BookOpen className="h-5 w-5" />
              </div>
              <h2 className="font-heading text-[16px] font-semibold text-slate-900">
                {posts.length === 0
                  ? "No Blog Posts Published Yet"
                  : "No Matching Articles Found"}
              </h2>
              <p className="text-[12.5px] text-slate-600 leading-relaxed max-w-md mx-auto">
                {posts.length === 0
                  ? "New trekking stories and field guides published from the Admin Blog Portal will appear here."
                  : "Try clearing your search filter or choosing another category to browse all stories."}
              </p>
              {posts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedCategory("All");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0f4c81] px-4 py-2 text-[12px] font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Featured Lead Article */}
            {featuredPost && (
              <article
                data-blog-featured="true"
                className="rounded-[8px] border border-[#e6dfd3] bg-white overflow-hidden shadow-2xs hover:border-[#0f4c81]/40 transition-colors"
              >
                <NewariHeritageBorder />
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <Link
                    href={`/blog/${featuredPost.slug}`}
                    className="relative lg:col-span-6 block aspect-[16/10] lg:aspect-auto lg:min-h-[330px] bg-[#faf7f1] overflow-hidden"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={featuredPost.image || "/images/trips/everest.jpg"}
                      alt={featuredPost.title}
                      onError={(e) => {
                        if (e.currentTarget.getAttribute("data-fallback-applied") !== "true") {
                          e.currentTarget.setAttribute("data-fallback-applied", "true");
                          e.currentTarget.src = "/images/trips/everest.jpg";
                        }
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="lg:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2 py-0.5 text-[11px] font-semibold text-[#b7791f]">
                          <Sparkles className="h-3 w-3" />
                          <span>Featured</span>
                        </span>
                        <span className="rounded-[4px] bg-[#eef5fb] border border-[#d6e4f0] px-2 py-0.5 text-[11px] font-semibold text-[#0f4c81]">
                          {featuredPost.category}
                        </span>
                      </div>

                      <h2 className="font-heading text-[20px] sm:text-[24px] font-semibold text-slate-900 leading-snug">
                        <Link
                          href={`/blog/${featuredPost.slug}`}
                          className="hover:text-[#0f4c81] transition-colors"
                        >
                          {featuredPost.title}
                        </Link>
                      </h2>

                      {featuredPost.subtitle && (
                        <p className="text-[14px] font-medium text-slate-600 leading-snug">
                          {featuredPost.subtitle}
                        </p>
                      )}

                      <p className="text-[13.5px] text-slate-600 leading-relaxed line-clamp-3">
                        {featuredPost.excerpt}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-[#ece5d8] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-medium text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-[#0f4c81]" />
                          {featuredPost.authorName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#b7791f]" />
                          {formatDate(featuredPost.publishedAt)}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {featuredPost.readingTimeMin} min read
                        </span>
                      </div>

                      <Link
                        href={`/blog/${featuredPost.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0f4c81] px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:opacity-90 transition-opacity"
                      >
                        <span>Read Article</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* Posts Grid */}
            {gridPosts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {gridPosts.map((post) => (
                  <article
                    key={post.id}
                    data-blog-card="true"
                    className="group rounded-[8px] border border-[#e6dfd3] bg-white overflow-hidden flex flex-col justify-between shadow-2xs hover:border-[#0f4c81]/40 transition-colors"
                  >
                    <div>
                      <NewariHeritageBorder />
                      <Link
                        href={`/blog/${post.slug}`}
                        className="relative block aspect-[16/10] w-full bg-[#faf7f1] border-b border-[#ece5d8] overflow-hidden"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.image || "/images/trips/everest.jpg"}
                          alt={post.title}
                          onError={(e) => {
                            if (e.currentTarget.getAttribute("data-fallback-applied") !== "true") {
                              e.currentTarget.setAttribute("data-fallback-applied", "true");
                              e.currentTarget.src = "/images/trips/everest.jpg";
                            }
                          }}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </Link>

                      <div className="p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-block rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2 py-0.5 text-[11px] font-semibold text-[#b7791f]">
                            {post.category}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-500 tabular-nums">
                            <Clock className="h-3 w-3 text-slate-400" />
                            {post.readingTimeMin} min
                          </span>
                        </div>

                        <h2 className="font-heading text-[15.5px] sm:text-[16.5px] font-semibold text-slate-900 leading-snug">
                          <Link
                            href={`/blog/${post.slug}`}
                            className="hover:text-[#0f4c81] transition-colors"
                          >
                            {post.title}
                          </Link>
                        </h2>

                        <p className="text-[13.5px] text-slate-600 leading-relaxed line-clamp-3">
                          {post.excerpt}
                        </p>

                        {post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {post.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-[4px] bg-[#faf7f1] border border-[#ece5d8] px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-[#ece5d8] bg-[#fdfcf9] px-4 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-medium text-slate-500 truncate">
                        {post.authorName} · {formatDate(post.publishedAt)}
                      </span>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0f4c81] hover:opacity-80 transition-opacity shrink-0"
                      >
                        <span>Read</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
