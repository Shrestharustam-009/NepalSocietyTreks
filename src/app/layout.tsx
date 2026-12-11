import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RouteLoadingIndicator from "@/components/RouteLoadingIndicator";
import { LanguageProvider } from "@/components/site/LanguageProvider";
import { NepalSocietyLogoMark } from "@/components/brand/NepalSocietyLogo";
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

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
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

  const langBootScript = `(function(){try{if(location.pathname.indexOf('/admin')===0)return;var def=${JSON.stringify(settings.defaultLanguage)};var valid={en:1,fr:1,ne:1,'zh-CN':1};var active=def;var storedDef=localStorage.getItem('ft_lang_default');var storedChoice=localStorage.getItem('ft_lang');if(storedDef!==def){localStorage.setItem('ft_lang_default',def);localStorage.removeItem('ft_lang');active=def;}else if(storedChoice&&valid[storedChoice]){active=storedChoice;}document.documentElement.lang=active;var host=location.hostname;var isDom=host.indexOf('.')!==-1&&!/^\\d{1,3}(\\.\\d{1,3}){3}$/.test(host);if(active!=='en'){document.cookie='googtrans=/en/'+active+'; path=/; SameSite=Lax';if(isDom)document.cookie='googtrans=/en/'+active+'; path=/; domain=.'+host+'; SameSite=Lax';document.documentElement.setAttribute('data-ft-lang-boot','pending');window.__ftLangBootFailSafe=setTimeout(function(){document.documentElement.setAttribute('data-ft-lang-boot','ready');},3000);}else{var past='Thu, 01 Jan 1970 00:00:00 GMT';document.cookie='googtrans=; expires='+past+'; path=/; SameSite=Lax';document.cookie='googtrans=; expires='+past+'; path=/; domain='+host+'; SameSite=Lax';if(isDom)document.cookie='googtrans=; expires='+past+'; path=/; domain=.'+host+'; SameSite=Lax';}}catch(e){}})();`;

  return (
    <html
      lang={settings.defaultLanguage}
      data-scroll-behavior="smooth"
      style={brandVars}
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakarta.variable} scroll-smooth`}
    >
      <head>
        <link rel="preconnect" href="https://translate.google.com" />
        <link rel="preconnect" href="https://translate.googleapis.com" />
        {settings.defaultLanguage !== "en" && (
          <link
            rel="preload"
            as="script"
            href="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
          />
        )}
        <script
          id="ft-lang-boot-script"
          dangerouslySetInnerHTML={{ __html: langBootScript }}
        />
      </head>
      <body className="bg-white font-sans text-[#0F172A] antialiased selection:bg-[#1D4ED8] selection:text-white min-h-screen flex flex-col">
        <div
          id="ft-lang-curtain"
          translate="no"
          className="notranslate"
          aria-hidden="true"
        >
          <NepalSocietyLogoMark className="h-12 w-16 text-white/95" />
          <div className="ft-lang-spinner" />
        </div>
        <div
          id="google_translate_element"
          aria-hidden="true"
          className="sr-only pointer-events-none fixed -left-[9999px] top-0 h-0 w-0 overflow-hidden"
        />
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
