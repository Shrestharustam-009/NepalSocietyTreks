import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CompanyPageView } from "@/components/company/CompanyPageView";
import { JsonLd } from "@/components/seo/JsonLd";
import { DEFAULT_COMPANY_PAGES } from "@/lib/company-defaults";
import { getCompanyPageBySlug, getVisibleCompanyNavPages } from "@/lib/data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  return DEFAULT_COMPANY_PAGES.filter((p) => !p.isLegalDocs).map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCompanyPageBySlug(slug);
  if (!page) {
    return {
      title: "Page Not Found",
      robots: { index: false, follow: false },
    };
  }
  return buildPageMetadata(`/company/${slug}`, {
    title: page.metaTitle || `${page.title} | Nepal Society Treks`,
    description: page.metaDescription || page.subtitle || undefined,
    ogImage: page.heroImage || undefined,
  });
}

async function CompanySlugContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "why-french-trekking") {
    redirect("/company/why-nepal-society-treks");
  }
  const [page, navItems] = await Promise.all([
    getCompanyPageBySlug(slug),
    getVisibleCompanyNavPages(),
  ]);

  if (!page) {
    return (
      <div className="min-h-[70vh] bg-[#f8f5ef] flex flex-col items-center justify-center px-6 text-center">
        <div className="max-w-md rounded-[8px] border border-[#e6dfd3] bg-white p-8 shadow-2xs space-y-3">
          <h1 className="font-heading text-[20px] font-semibold text-slate-900">
            Company Page Not Found
          </h1>
          <p className="text-[12.5px] text-slate-600 leading-relaxed">
            This page is unavailable or currently hidden by the administrator.
          </p>
          <Link
            href="/company/about-us"
            className="inline-flex items-center justify-center rounded-[6px] bg-[#0f4c81] px-5 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
          >
            Back to About Us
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
          { name: "Company", path: "/company/about-us" },
          { name: page.navLabel, path: `/company/${page.slug}` },
        ])}
      />
      <CompanyPageView page={page} navItems={navItems} />
    </>
  );
}

export default function CompanySubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#f8f5ef] flex items-center justify-center text-xs font-medium text-slate-500">
          Loading company details…
        </div>
      }
    >
      <CompanySlugContent params={params} />
    </Suspense>
  );
}
