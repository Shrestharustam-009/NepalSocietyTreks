import type { Metadata } from "next";
import { BlogSliderSection } from "@/components/home/BlogSliderSection";
import { HeroBanner } from "@/components/home/HeroBanner";
import { HomeFaqSection } from "@/components/home/HomeFaqSection";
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
      {/* SECTION 1: CLEAN PHOTOGRAPHY-FIRST HERO & TRIP SEARCH BAR */}
      <HeroBanner
        config={homepageConfig}
        navTrips={navTrips}
        whatsappNumber={settings.bookingWhatsappNumber || settings.whatsappNumber}
      />

      {/* SECTION 2: ADMIN-CONTROLLED MOST SELLING TRIPS */}
      {homepageConfig.mostSellingEnabled && (
        <MostSellingTrips
          config={homepageConfig}
          trips={mostSellingTrips}
          taxonomy={taxonomy}
        />
      )}

      {/* SECTION 3: WELCOME & ABOUT US */}
      {homepageConfig.aboutEnabled && (
        <WelcomeAboutSection config={homepageConfig} />
      )}

      {/* SECTION 4: DYNAMIC DATABASE REGIONS SLIDER */}
      {homepageConfig.regionsEnabled && (
        <RegionsSliderSection
          config={homepageConfig}
          regions={taxonomy.regions}
          navTrips={navTrips}
        />
      )}

      {/* SECTION 5: WHY TRAVEL WITH NEPAL SOCIETY TREKS (DIRECTLY BELOW REGIONS) */}
      <HomeWhyChooseUsSection config={homepageConfig} page={whyChooseUsPage} />

      {/* SECTION 6: DATABASE BLOG POSTS SLIDER */}
      <BlogSliderSection config={homepageConfig} posts={blogPosts} />

      {/* SECTION 7: DUAL REVIEWS ROW (ADMIN REVIEWS + GOOGLE REVIEWS) */}
      {homepageConfig.reviewsEnabled && googleReviews && (
        <ReviewsDualSection
          config={homepageConfig}
          googleData={googleReviews}
        />
      )}

      {/* SECTION 8: FREQUENTLY ASKED QUESTIONS (BELOW REVIEWS & ABOVE FOOTER) */}
      <HomeFaqSection config={homepageConfig} faqs={siteFaqs} />
    </div>
  );
}
