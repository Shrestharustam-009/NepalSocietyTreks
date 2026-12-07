import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogPostView } from "@/components/blog/BlogPostView";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  getJournalPostBySlug,
  getPublishedJournalPosts,
  getSiteSettings,
} from "@/lib/data";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildJournalMetadata,
} from "@/lib/seo";

export async function generateStaticParams() {
  const posts = await getPublishedJournalPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [post, settings] = await Promise.all([
    getJournalPostBySlug(slug),
    getSiteSettings(),
  ]);

  if (!post) {
    return {
      title: "Article Not Found",
      robots: { index: false, follow: false },
    };
  }

  return buildJournalMetadata(post, settings);
}

async function BlogArticleContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, settings, allPosts] = await Promise.all([
    getJournalPostBySlug(slug),
    getSiteSettings(),
    getPublishedJournalPosts(),
  ]);

  if (!post) {
    return (
      <div className="min-h-[70vh] bg-[#f8f5ef] flex flex-col items-center justify-center px-6 text-center">
        <div className="max-w-md rounded-[8px] border border-[#e6dfd3] bg-white p-8 shadow-2xs space-y-3">
          <h1 className="font-heading text-[22px] font-semibold text-slate-900">
            Article Not Found
          </h1>
          <p className="text-[13px] text-slate-600 leading-relaxed">
            This blog article may have been moved or is not currently
            published.
          </p>
          <Link
            href="/blog"
            className="inline-flex items-center justify-center rounded-[6px] bg-[#0f4c81] px-5 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
          >
            Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  const relatedPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <>
      <JsonLd data={buildArticleJsonLd(post, settings)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${post.slug}` },
        ])}
      />
      <BlogPostView post={post} relatedPosts={relatedPosts} />
    </>
  );
}

export default function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#f8f5ef] flex items-center justify-center text-xs font-medium text-slate-500">
          Loading article…
        </div>
      }
    >
      <BlogArticleContent params={params} />
    </Suspense>
  );
}
