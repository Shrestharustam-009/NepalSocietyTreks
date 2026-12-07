import type { Metadata } from "next";
import { Suspense } from "react";
import { CompanyCertificatesGallery } from "@/components/about/CompanyCertificatesGallery";
import { JsonLd } from "@/components/seo/JsonLd";
import { getPublishedCompanyCertificates } from "@/lib/data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/about");
}

async function CompanyCertificatesSection() {
  const certificates = await getPublishedCompanyCertificates();
  return <CompanyCertificatesGallery certificates={certificates} />;
}

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Company", path: "/about" },
        ])}
      />
      <div className="min-h-[70vh] bg-[#f8f5ef] text-[#1c1917] font-sans">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 text-xs font-medium text-slate-500">
              Loading company certificates…
            </div>
          }
        >
          <CompanyCertificatesSection />
        </Suspense>
      </div>
    </>
  );
}
