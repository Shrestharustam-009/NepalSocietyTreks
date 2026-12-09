import type { Metadata } from "next";
import { BlogSliderSection } from "@/components/home/BlogSliderSection";
import { HeroBanner } from "@/components/home/HeroBanner";
import { HomeFaqSection } from "@/components/home/HomeFaqSection";
import { HomeGallerySection } from "@/components/home/HomeGallerySection";
import { HomeWhyChooseUsSection } from "@/components/home/HomeWhyChooseUsSection";
import { MostSellingTrips } from "@/components/home/MostSellingTrips";
import { RegionsSliderSection } from "@/components/home/RegionsSliderSection";
import { ReviewsDualSection } from "@/components/home/ReviewsDualSection";
import { WelcomeAboutSection } from "@/components/home/WelcomeAboutSection";
import { getGooglePlaceReviews } from "@/lib/google-reviews";
import {
  getCompanyPageBySlug,
  getDestinationTaxonomy,
  getHomepageConfig,
  getMostSellingTrips,
  getNavTrips,
  getPublishedJournalPosts,
  getPublishedSiteFaqs,
  getSiteSettings,
} from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/");
}

export default async function HomePage() {
  const [
    homepageConfig,
    navTrips,
    taxonomy,
    settings,
    blogPosts,
    whyChooseUsPage,
    siteFaqs,
  ] = await Promise.all([
    getHomepageConfig(),
    getNavTrips(),
    getDestinationTaxonomy(),
    getSiteSettings(),
    getPublishedJournalPosts(),
    (await getCompanyPageBySlug("why-nepal-society-treks")) ??
      (await getCompanyPageBySlug("why-french-trekking")),
    getPublishedSiteFaqs(),
  ]);

  const [mostSellingTrips, googleReviews] = await Promise.all([
    homepageConfig.mostSellingEnabled
      ? getMostSellingTrips(homepageConfig)
      : Promise.resolve([]),
    homepageConfig.reviewsEnabled
      ? getGooglePlaceReviews(homepageConfig)
      : Promise.resolve(null),
  ]);

  return (
    <div className="flex flex-col w-full relative">
      {/* SECTION 1: FULL-BLEED FEATURED TREK SPOTLIGHT HERO & ELEVATION CALLOUT */}
      <HeroBanner
        config={homepageConfig}
        navTrips={navTrips}
        featuredTrips={mostSellingTrips}
        regions={taxonomy.regions}
        whatsappNumber={settings.bookingWhatsappNumber || settings.whatsappNumber}
      />

      {/* SECTION 2: MOST SELLING TRIPS (3-CARD SLIDER WITH 2x2 SPEC GRID) */}
      {homepageConfig.mostSellingEnabled && (
        <MostSellingTrips
          config={homepageConfig}
          trips={mostSellingTrips}
          taxonomy={taxonomy}
        />
      )}

      {/* SECTION 3: ABOUT US (EXPEDITION PHOTO, LEADERSHIP CARD & STATS) */}
      {homepageConfig.aboutEnabled && (
        <WelcomeAboutSection
          config={homepageConfig}
          expertAdviceAvatarUrl={settings.expertAdviceAvatarUrl}
        />
      )}

      {/* SECTION 4: TREKKING REGIONS (TALL IMAGE-DOMINANT REGION CARDS) */}
      {homepageConfig.regionsEnabled && (
        <RegionsSliderSection
          config={homepageConfig}
          regions={taxonomy.regions}
          navTrips={navTrips}
        />
      )}

      {/* SECTION 5: WHY CHOOSE US (3x2 ICON GRID & MOUNTAIN SILHOUETTE) */}
      <HomeWhyChooseUsSection config={homepageConfig} page={whyChooseUsPage} />

      {/* SECTION 6: BLOG (3-COLUMN EDITORIAL GUIDES) */}
      <BlogSliderSection config={homepageConfig} posts={blogPosts} />

      {/* SECTION 7: MULTI-PLATFORM VERIFIED REVIEWS */}
      {homepageConfig.reviewsEnabled && googleReviews && (
        <ReviewsDualSection
          config={homepageConfig}
          googleData={googleReviews}
        />
      )}

      {/* SECTION 8: EXPEDITION GALLERY & FULLSCREEN LIGHTBOX */}
      <HomeGallerySection />

      {/* SECTION 9: FREQUENTLY ASKED QUESTIONS */}
      <HomeFaqSection config={homepageConfig} faqs={siteFaqs} />
    </div>
  );
}
