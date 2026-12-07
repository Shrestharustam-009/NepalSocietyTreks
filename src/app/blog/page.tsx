import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogCatalogClient } from "@/components/blog/BlogCatalogClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { getPublishedJournalPosts } from "@/lib/data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/blog", {
    title: "Himalayan Trekking Blog & Trail Guides | Nepal Society Treks",
    description:
      "Expert Nepal trekking guides, altitude preparation tips, trail stories, and seasonal insights from our local Himalayan mountain guides.",
  });
}

async function BlogCatalogSection() {
  const posts = await getPublishedJournalPosts();
  return <BlogCatalogClient posts={posts} />;
}

export default function BlogPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />
      <Suspense
        fallback={
          <div className="min-h-[70vh] bg-[#f8f5ef] flex items-center justify-center text-xs font-medium text-slate-500">
            Loading blog articles…
          </div>
        }
      >
        <BlogCatalogSection />
      </Suspense>
    </>
  );
}
