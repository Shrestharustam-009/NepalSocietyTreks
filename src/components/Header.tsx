"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import CleanHeader from "@/components/site/CleanHeader";
import { DEFAULT_HOMEPAGE_CONFIG } from "@/lib/homepage-defaults";
import type {
  CompanyNavItemDTO,
  DestinationTaxonomyDTO,
  HomepageConfigDTO,
  NavTripDTO,
  SiteSettingDTO,
  TravelInfoNavItemDTO,
} from "@/lib/types";

const FALLBACK_SETTINGS: SiteSettingDTO = {
  id: "default",
  siteName: "Nepal Society Treks",
  tagline: "Curated Himalayan & Alpine Trekking",
  contactEmail: "info@nepalsocietytreks.com",
  contactPhone: "+977-1-4700000",
  whatsappNumber: "+9779800000000",
  officeAddress: "Thamel, Kathmandu 44600, Nepal",
  registrationNo: "Govt. Regd. · TAAN · NMA · NTB",
  defaultCurrency: "NPR",
  defaultLanguage: "en",
  usdExchangeRate: 135.0,
  announcementBanner: null,
  announcementActive: false,
  instagramUrl: null,
  facebookUrl: null,
  youtubeUrl: null,
  tripadvisorUrl: null,
  gaMeasurementId: null,
  gtmContainerId: null,
  googleSiteVerification: null,
  bingSiteVerification: null,
  facebookPixelId: null,
  defaultMetaTitle: "Nepal Society Treks",
  defaultMetaDescription: "Curated Himalayan & Alpine Trekking",
  defaultOgImage: "/images/trips/hero-ama-dablam.jpg",
};

export default function Header({
  navTrips,
  taxonomy,
  homepageConfig,
  settings,
  companyNavItems,
  travelInfoNavItems,
}: {
  navTrips?: NavTripDTO[];
  taxonomy?: DestinationTaxonomyDTO;
  homepageConfig?: HomepageConfigDTO;
  settings?: SiteSettingDTO;
  companyNavItems?: CompanyNavItemDTO[];
  travelInfoNavItems?: TravelInfoNavItemDTO[];
}) {
  const pathname = usePathname();
  const pathSegments = pathname?.split("/").filter(Boolean) ?? [];
  const isTripDetailPage =
    pathSegments.length === 2 &&
    pathSegments[0] === "destinations" &&
    !["region", "category", "country"].includes(pathSegments[1]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <CleanHeader
        navTrips={navTrips}
        taxonomy={taxonomy}
        homepageConfig={homepageConfig ?? DEFAULT_HOMEPAGE_CONFIG}
        settings={settings ?? FALLBACK_SETTINGS}
        companyNavItems={companyNavItems}
        travelInfoNavItems={travelInfoNavItems}
        hideOnScrollDown={isTripDetailPage}
      />
    </Suspense>
  );
}
