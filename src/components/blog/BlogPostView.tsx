import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  Tag,
  User,
} from "lucide-react";
import {
  BoudhanathWatermark,
  EndlessKnotEmblem,
  NewariHeritageBorder,
} from "@/components/destinations/NepaliHeritageArt";
import {
  extractMarkdownHeadings,
  renderBlogMarkdown,
} from "@/lib/blog-markdown";
import type { JournalPostDTO } from "@/lib/types";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export function BlogPostView({
  post,
  relatedPosts,
}: {
  post: JournalPostDTO;
  relatedPosts: JournalPostDTO[];
}) {
  const headings = extractMarkdownHeadings(post.content);
  const hasToc = headings.length >= 2;
  const publishedDisplay = formatDate(post.publishedAt);

  return (
    <div className="min-h-[75vh] bg-[#f8f5ef] text-[#1c1917] font-sans">
      {/* Compact Heritage Header */}
      <div className="relative overflow-hidden bg-white border-b border-[#e6dfd3]">
        <BoudhanathWatermark className="absolute -bottom-1 right-4 h-24 sm:h-32 w-auto text-[#0f4c81]/[0.05]" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav
              aria-label="Breadcrumb"
              className="text-[11px] font-medium flex flex-wrap items-center gap-2 text-slate-500"
            >
              <Link
                href="/"
                className="hover:text-[#0f4c81] transition-colors"
              >
                Home
              </Link>
              <span className="text-slate-300">/</span>
              <Link
                href="/blog"
                className="hover:text-[#0f4c81] transition-colors"
              >
                Blog
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-[#0f4c81] font-semibold line-clamp-1">
                {post.title}
              </span>
            </nav>

            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0f4c81] hover:opacity-80 transition-opacity"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Articles</span>
            </Link>
          </div>

          <div className="space-y-2 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#b7791f]">
                <EndlessKnotEmblem className="h-3 w-3" />
                <span>{post.category}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#eef5fb] border border-[#d6e4f0] px-2 py-0.5 text-[10.5px] font-semibold text-[#0f4c81] tabular-nums">
                <Clock className="h-3 w-3" />
                <span>{post.readingTimeMin} min read</span>
              </span>
            </div>

            <h1 className="font-heading text-[24px] sm:text-[32px] font-semibold text-slate-900 tracking-tight leading-tight">
              {post.title}
            </h1>

            {post.subtitle && (
              <p className="text-[14px] sm:text-[16px] text-slate-600 leading-relaxed">
                {post.subtitle}
              </p>
            )}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-slate-600 border-t border-[#ece5d8]">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-[#0f4c81]" />
              <span>
                By <strong className="text-slate-900">{post.authorName}</strong>
                {post.authorRole ? ` · ${post.authorRole}` : ""}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#b7791f]" />
              <span>Published {publishedDisplay}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Article Body */}
      <article className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
        {post.image && (
          <div className="rounded-[8px] border border-[#e6dfd3] bg-[#faf7f1] overflow-hidden shadow-2xs aspect-[16/9] max-h-[460px] w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image}
              alt={post.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div
          className={
            hasToc
              ? "grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_270px] gap-6 items-start"
              : "max-w-3xl mx-auto"
          }
        >
          {/* Left Main Content Card */}
          <div className="rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs overflow-hidden">
            <NewariHeritageBorder />
            <div className="p-5 sm:p-8 space-y-5">
              {post.excerpt && (
                <p className="rounded-[6px] border border-[#ece5d8] bg-[#faf7f1] px-4 py-3 text-[13.5px] sm:text-[14.5px] font-medium text-slate-700 leading-relaxed">
                  {post.excerpt}
                </p>
              )}

              <div className="space-y-4">
                {renderBlogMarkdown(post.content)}
              </div>

              {post.tags.length > 0 && (
                <div className="pt-5 border-t border-[#ece5d8] flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-1">
                    <Tag className="h-3.5 w-3.5 text-[#b7791f]" />
                    Tags:
                  </span>
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[4px] bg-[#faf7f1] border border-[#e6dfd3] px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Author Box */}
              <div className="rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#b7791f]">
                    Written By
                  </p>
                  <p className="font-heading text-[14px] font-semibold text-slate-900">
                    {post.authorName}
                  </p>
                  {post.authorRole && (
                    <p className="text-[12px] text-slate-600">
                      {post.authorRole}
                    </p>
                  )}
                </div>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#d6e4f0] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0f4c81] hover:bg-[#eef5fb] transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>More Stories</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Sticky Sidebar (TOC + Plan Trek CTA) */}
          {hasToc && (
            <aside className="space-y-4 lg:sticky lg:top-6">
              <div className="rounded-[8px] border border-[#e6dfd3] bg-white overflow-hidden shadow-2xs">
                <NewariHeritageBorder />
                <div className="p-4 space-y-2.5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#b7791f]">
                    In This Article
                  </h2>
                  <nav className="space-y-1.5">
                    {headings.map((h) => (
                      <a
                        key={h.id}
                        href={`#${h.id}`}
                        className={`block rounded-[4px] py-1 text-[12px] leading-snug transition-colors hover:text-[#0f4c81] ${
                          h.level === 3
                            ? "pl-3 text-slate-500"
                            : "font-medium text-slate-700"
                        }`}
                      >
                        {h.text}
                      </a>
                    ))}
                  </nav>
                </div>
              </div>

              <div className="rounded-[8px] border border-[#d6e4f0] bg-white p-4 shadow-2xs space-y-2.5">
                <p className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#0f4c81]">
                  <Compass className="h-3.5 w-3.5 text-[#b7791f]" />
                  <span>Plan Your Trek</span>
                </p>
                <p className="text-[12px] text-slate-600 leading-relaxed">
                  Explore guided routes across Everest, Annapurna, Manaslu, and
                  Langtang with local mountain experts.
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    href="/destinations"
                    className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0f4c81] px-3 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
                  >
                    <span>Browse Destinations</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center rounded-[6px] border border-[#e6dfd3] bg-[#faf7f1] px-3 py-1.5 text-[12px] font-semibold text-slate-700 hover:border-[#0f4c81]/40 transition-colors"
                  >
                    Talk to a Guide
                  </Link>
                </div>
              </div>
            </aside>
          )}
        </div>

        {/* Related Blog Posts */}
        {relatedPosts.length > 0 && (
          <section className="pt-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-[18px] sm:text-[20px] font-semibold text-slate-900">
                More from the Blog
              </h2>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0f4c81] hover:underline"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedPosts.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/blog/${rel.slug}`}
                  className="group rounded-[8px] border border-[#e6dfd3] bg-white overflow-hidden shadow-2xs hover:border-[#0f4c81]/40 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <NewariHeritageBorder />
                    {rel.image && (
                      <div className="aspect-[16/10] w-full bg-[#faf7f1] border-b border-[#ece5d8] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={rel.image}
                          alt={rel.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-1.5">
                      <span className="inline-block rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2 py-0.5 text-[10.5px] font-semibold text-[#b7791f]">
                        {rel.category}
                      </span>
                      <h3 className="font-heading text-[14px] sm:text-[15px] font-semibold text-slate-900 group-hover:text-[#0f4c81] transition-colors leading-snug">
                        {rel.title}
                      </h3>
                      <p className="text-[12px] text-slate-600 line-clamp-2 leading-relaxed">
                        {rel.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-[#ece5d8] bg-[#fdfcf9] px-4 py-2 text-[11px] font-medium text-slate-500">
                    {rel.readingTimeMin} min read
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
