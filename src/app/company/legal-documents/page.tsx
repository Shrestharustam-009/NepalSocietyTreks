import type { Metadata } from "next";
import { Suspense } from "react";
import { CompanyCertificatesGallery } from "@/components/about/CompanyCertificatesGallery";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  getCompanyPageBySlug,
  getPublishedCompanyCertificates,
} from "@/lib/data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getCompanyPageBySlug("legal-documents");
  return buildPageMetadata("/company/legal-documents", {
    title:
      page?.metaTitle ||
      page?.title ||
      "Legal Documents & Certificates | Nepal Society Treks",
    description:
      page?.metaDescription ||
      page?.subtitle ||
      "Official Government of Nepal PAN certificate, company registration papers, and licensed trekking accreditations.",
  });
}

async function LegalDocumentsSection() {
  const certificates = await getPublishedCompanyCertificates();
  return <CompanyCertificatesGallery certificates={certificates} />;
}

export default function LegalDocumentsPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Company", path: "/company/about-us" },
          { name: "Legal Documents", path: "/company/legal-documents" },
        ])}
      />
      <div className="min-h-[70vh] bg-[#f8f5ef] text-[#1c1917] font-sans">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 text-xs font-medium text-slate-500">
              Loading legal documents &amp; certificates…
            </div>
          }
        >
          <LegalDocumentsSection />
        </Suspense>
      </div>
    </>
  );
}
