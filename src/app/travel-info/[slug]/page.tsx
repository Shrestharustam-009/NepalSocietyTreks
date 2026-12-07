import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TravelInfoPageView } from "@/components/travel-info/TravelInfoPageView";
import { JsonLd } from "@/components/seo/JsonLd";
import { DEFAULT_TRAVEL_INFO_PAGES } from "@/lib/travel-info-defaults";
import {
  getTravelInfoPageBySlug,
  getVisibleTravelInfoNavPages,
} from "@/lib/data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  return DEFAULT_TRAVEL_INFO_PAGES.map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getTravelInfoPageBySlug(slug);
  if (!page) {
    return {
      title: "Page Not Found",
      robots: { index: false, follow: false },
    };
  }
  return buildPageMetadata(`/travel-info/${slug}`, {
    title: page.metaTitle || `${page.title} | Nepal Society Treks`,
    description: page.metaDescription || page.subtitle || undefined,
    ogImage: page.heroImage || undefined,
  });
}

async function TravelInfoSlugContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [page, navItems] = await Promise.all([
    getTravelInfoPageBySlug(slug),
    getVisibleTravelInfoNavPages(),
  ]);

  if (!page) {
    return (
      <div className="min-h-[70vh] bg-[#f8f5ef] flex flex-col items-center justify-center px-6 text-center">
        <div className="max-w-md rounded-[8px] border border-[#e6dfd3] bg-white p-8 shadow-2xs space-y-3">
          <h1 className="font-heading text-[20px] font-semibold text-slate-900">
            Travel Info Page Not Found
          </h1>
          <p className="text-[12.5px] text-slate-600 leading-relaxed">
            This guide is unavailable or currently hidden by the administrator.
          </p>
          <Link
            href="/destinations"
            className="inline-flex items-center justify-center rounded-[6px] bg-[#0f4c81] px-5 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
          >
            Browse Treks
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Travel Info", path: "/travel-info" },
          { name: page.navLabel, path: `/travel-info/${page.slug}` },
        ])}
      />
      <TravelInfoPageView page={page} navItems={navItems} />
    </>
  );
}

export default function TravelInfoSubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#f8f5ef] flex items-center justify-center text-xs font-medium text-slate-500">
          Loading travel information…
        </div>
      }
    >
      <TravelInfoSlugContent params={params} />
    </Suspense>
  );
}
