import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RouteLoadingIndicator from "@/components/RouteLoadingIndicator";
import { LanguageProvider } from "@/components/site/LanguageProvider";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  getDestinationTaxonomy,
  getHomepageConfig,
  getNavTrips,
  getSiteSettings,
  getVisibleCompanyNavPages,
  getVisibleTravelInfoNavPages,
} from "@/lib/data";
import {
  absoluteUrl,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  getSiteUrl,
} from "@/lib/seo";
import { Suspense } from "react";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteUrl = getSiteUrl();
  const ogImage = absoluteUrl(settings.defaultOgImage);

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: settings.defaultMetaTitle,
      template: `%s | ${settings.siteName}`,
    },
    description: settings.defaultMetaDescription,
    keywords: [
      "Nepal Society Treks",
      "Himalayan trekking",
      "Nepal expeditions",
      "Everest Base Camp Trek",
      "Manaslu Circuit",
      "Langtang Valley",
    ],
    openGraph: {
      type: "website",
      siteName: settings.siteName,
      title: settings.defaultMetaTitle,
      description: settings.defaultMetaDescription,
      url: siteUrl,
      images: [{ url: ogImage, width: 1200, height: 630, alt: settings.siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.defaultMetaTitle,
      description: settings.defaultMetaDescription,
      images: [ogImage],
    },
    verification: {
      ...(settings.googleSiteVerification
        ? { google: settings.googleSiteVerification }
        : {}),
      ...(settings.bingSiteVerification
        ? { other: { "msvalidate.01": settings.bingSiteVerification } }
        : {}),
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [
    settings,
    navTrips,
    taxonomy,
    homepageConfig,
    companyNavItems,
    travelInfoNavItems,
  ] = await Promise.all([
    getSiteSettings(),
    getNavTrips(),
    getDestinationTaxonomy(),
    getHomepageConfig(),
    getVisibleCompanyNavPages(),
    getVisibleTravelInfoNavPages(),
  ]);

  const brandVars = {
    "--brand-primary": homepageConfig.primaryColor,
    "--brand-accent": homepageConfig.accentColor,
  } as CSSProperties;

  return (
    <html
      lang={settings.defaultLanguage}
      data-scroll-behavior="smooth"
      style={brandVars}
      className={`${plusJakarta.variable} ${outfit.variable} scroll-smooth`}
    >
      <body className="bg-white font-sans text-[#1c1917] antialiased selection:bg-[var(--brand-primary)]/15 selection:text-[var(--brand-primary)] min-h-screen flex flex-col">
        <JsonLd data={buildOrganizationJsonLd(settings)} />
        <JsonLd data={buildWebSiteJsonLd(settings)} />
        <Suspense fallback={null}>
          <GoogleAnalytics
            gaMeasurementId={settings.gaMeasurementId}
            gtmContainerId={settings.gtmContainerId}
            facebookPixelId={settings.facebookPixelId}
          />
        </Suspense>
        <Suspense fallback={null}>
          <RouteLoadingIndicator />
        </Suspense>
        <Suspense fallback={null}>
          <LanguageProvider defaultLanguage={settings.defaultLanguage}>
            <Header
              navTrips={navTrips}
              taxonomy={taxonomy}
              homepageConfig={homepageConfig}
              settings={settings}
              companyNavItems={companyNavItems}
              travelInfoNavItems={travelInfoNavItems}
            />
            <main className="w-full flex-1">{children}</main>
            <Footer
              settings={settings}
              homepageConfig={homepageConfig}
              navTrips={navTrips}
              companyNavItems={companyNavItems}
            />
          </LanguageProvider>
        </Suspense>
      </body>
    </html>
  );
}
