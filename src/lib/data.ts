import { cacheLife, cacheTag } from "next/cache";
import prisma from "@/lib/prisma";
import {
  DEFAULT_HOMEPAGE_CONFIG,
  parseAboutStats,
  parseAdminReviews,
  parseGoogleReviews,
  parseHeaderAnimationStyle,
  parseHeaderNavAnimationStyle,
  parseHeaderNavItems,
  parseHeroMediaType,
} from "@/lib/homepage-defaults";
import {
  parseCustomSections,
  parsePriceTiers,
  parseServiceGroups,
} from "@/lib/weather-locations";
import {
  DEFAULT_COMPANY_PAGES,
  parseCompanyHighlights,
} from "@/lib/company-defaults";
import {
  DEFAULT_TRAVEL_INFO_PAGES,
  parseTravelInfoHighlights,
} from "@/lib/travel-info-defaults";
import { parseSiteLanguage } from "@/lib/languages";
export { parseSiteLanguage };
import type {
  ArchiveEntryDTO,
  CompanyCertificateDTO,
  CompanyNavItemDTO,
  CompanyPageDTO,
  DestinationTaxonomyDTO,
  ExpeditionObjectiveDTO,
  HomepageConfigDTO,
  JournalPostDTO,
  NavTripDTO,
  PageSeoDTO,
  SiteFaqDTO,
  SiteSettingDTO,
  TravelInfoNavItemDTO,
  TravelInfoPageDTO,
  TrekRouteDTO,
  TripCurrencyDisplayMode,
  TripDTO,
  TripPriceDisplayMode,
} from "@/lib/types";

export function parsePriceDisplayMode(
  val: string | null | undefined
): TripPriceDisplayMode {
  if (val === "STARTING_FROM" || val === "HIDDEN") return val;
  return "FIXED";
}

export function parsePriceCurrencyDisplay(
  val: string | null | undefined
): TripCurrencyDisplayMode {
  if (val === "USD" || val === "EUR" || val === "ALL") return val;
  return "NPR";
}

const DEFAULT_SITE_SETTINGS: SiteSettingDTO = {
  id: "default",
  siteName: "Nepal Society Treks",
  tagline: "Himalayan Field Journal & Premium Expeditions",
  contactEmail: "info@nepalsocietytreks.com",
  contactPhone: "+977-1-4700000",
  whatsappNumber: "+9779800000000",
  bookingWhatsappNumber: null,
  expertAdviceAvatarUrl: null,
  officeAddress: "Thamel, Kathmandu 44600, Nepal",
  registrationNo: "Govt. Regd. 58177/068/069 · TAAN · NMA · NTB",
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
  defaultMetaTitle:
    "Nepal Trekking & Himalayan Expeditions | Everest, Annapurna & Manaslu — Nepal Society Treks",
  defaultMetaDescription:
    "Licensed Kathmandu Sherpa guides leading Everest Base Camp, Annapurna Circuit, Manaslu, Langtang, Tibet & Bhutan treks. Transparent pricing, acclimatization-first itineraries, and 24/7 mountain safety.",
  defaultOgImage: "/images/trips/hero-ama-dablam.jpg",
};

type PrismaTripFull = NonNullable<
  Awaited<ReturnType<typeof queryTripFullBySlug>>
>;

async function queryTripFullBySlug(slug: string) {
  return prisma.trip.findFirst({
    where: { slug, isPublished: true },
    include: {
      itinerary: { orderBy: { dayOrder: "asc" } },
      departures: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { startDate: "asc" },
      },
      faqs: { orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

function serializeTrip(t: PrismaTripFull): TripDTO {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    country: t.country,
    categories: t.categories,
    region: t.region,
    area: t.area,
    image: t.image,
    gallery: t.gallery,
    mapImage: t.mapImage,
    videoUrl: t.videoUrl,
    days: t.days,
    maxAltitude: t.maxAltitude,
    difficulty: t.difficulty,
    price: t.price,
    priceUsd: t.priceUsd,
    priceEur: t.priceEur,
    priceDisplayMode: parsePriceDisplayMode(t.priceDisplayMode),
    priceCurrencyDisplay: parsePriceCurrencyDisplay(t.priceCurrencyDisplay),
    groupMax: t.groupMax,
    seasonMonths: t.seasonMonths,
    start: t.startPoint,
    end: t.endPoint,
    tagline: t.tagline,
    overview: t.overview,
    itineraryIntro: t.itineraryIntro,
    highlights: t.highlights,
    includes: t.includes,
    excludes: t.excludes,
    gearList: t.gearList,
    accommodationSummary: t.accommodationSummary,
    mealsSummary: t.mealsSummary,
    transportSummary: t.transportSummary,
    weatherLocation: t.weatherLocation,
    weatherLat: t.weatherLat,
    weatherLon: t.weatherLon,
    customSections: parseCustomSections(t.customSections),
    includeGroups: parseServiceGroups(t.includeGroups),
    excludeGroups: parseServiceGroups(t.excludeGroups),
    priceTiers: parsePriceTiers(t.priceTiers),
    badge: t.badge,
    isPublished: t.isPublished,
    isFeatured: t.isFeatured,
    featuredOrder: t.featuredOrder,
    metaTitle: t.metaTitle,
    metaDescription: t.metaDescription,
    metaKeywords: t.metaKeywords,
    focusKeyword: t.focusKeyword,
    ogImage: t.ogImage,
    canonicalUrl: t.canonicalUrl,
    updatedAt: t.updatedAt.toISOString(),
    itinerary: t.itinerary.map((d) => ({
      id: d.id,
      dayOrder: d.dayOrder,
      day: d.dayLabel,
      title: d.title,
      altitude: d.altitude,
      note: d.note,
      meals: d.meals,
      accommodation: d.accommodation,
      distanceKm: d.distanceKm,
      durationHrs: d.durationHrs,
      transport: d.transport,
      image: d.image,
      guideLabel: d.guideLabel,
      guideUrl: d.guideUrl,
    })),
    departures: t.departures.map((dep) => ({
      id: dep.id,
      startDate: dep.startDate.toISOString(),
      endDate: dep.endDate ? dep.endDate.toISOString() : null,
      priceOverride: dep.priceOverride,
      seatsTotal: dep.seatsTotal,
      seatsBooked: dep.seatsBooked,
      status: dep.status,
      notes: dep.notes,
    })),
    faqs: t.faqs.map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
      sortOrder: f.sortOrder,
    })),
    reviews: t.reviews.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      authorCountry: r.authorCountry,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      tripDate: r.tripDate ? r.tripDate.toISOString() : null,
      verified: r.verified,
    })),
  };
}

export async function getSiteSettings(): Promise<SiteSettingDTO> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");

  const row = await prisma.siteSetting.findUnique({
    where: { id: "default" },
  });

  if (!row) return DEFAULT_SITE_SETTINGS;

  return {
    id: row.id,
    siteName: row.siteName,
    tagline: row.tagline,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    whatsappNumber: row.whatsappNumber,
    bookingWhatsappNumber: row.bookingWhatsappNumber,
    expertAdviceAvatarUrl: row.expertAdviceAvatarUrl,
    officeAddress: row.officeAddress,
    registrationNo: row.registrationNo,
    defaultCurrency: row.defaultCurrency,
    defaultLanguage: parseSiteLanguage(row.defaultLanguage),
    usdExchangeRate: row.usdExchangeRate,
    announcementBanner: row.announcementBanner,
    announcementActive: row.announcementActive,
    instagramUrl: row.instagramUrl,
    facebookUrl: row.facebookUrl,
    youtubeUrl: row.youtubeUrl,
    tripadvisorUrl: row.tripadvisorUrl,
    gaMeasurementId: row.gaMeasurementId,
    gtmContainerId: row.gtmContainerId,
    googleSiteVerification: row.googleSiteVerification,
    bingSiteVerification: row.bingSiteVerification,
    facebookPixelId: row.facebookPixelId,
    defaultMetaTitle: row.defaultMetaTitle,
    defaultMetaDescription: row.defaultMetaDescription,
    defaultOgImage: row.defaultOgImage,
  };
}

export async function getHomepageConfig(): Promise<HomepageConfigDTO> {
  "use cache";
  cacheLife("hours");
  cacheTag("homepage");

  const row = await prisma.homepageConfig.findUnique({
    where: { id: "default" },
  });

  if (!row) return DEFAULT_HOMEPAGE_CONFIG;

  return {
    id: row.id,
    brandLogoUrl: row.brandLogoUrl,
    brandShortName: row.brandShortName,
    primaryColor: row.primaryColor,
    accentColor: row.accentColor,
    headerCtaLabel: row.headerCtaLabel,
    headerCtaHref: row.headerCtaHref,
    showTopBar: row.showTopBar,
    topBarText: row.topBarText,
    topBarLinkLabel: row.topBarLinkLabel,
    topBarLinkHref: row.topBarLinkHref,
    showFloatingWhatsapp: row.showFloatingWhatsapp,
    headerShowPrayerFlags:
      row.headerShowPrayerFlags ?? DEFAULT_HOMEPAGE_CONFIG.headerShowPrayerFlags,
    headerShowTrekAnimation:
      row.headerShowTrekAnimation ??
      DEFAULT_HOMEPAGE_CONFIG.headerShowTrekAnimation,
    headerAnimationStyle: parseHeaderAnimationStyle(row.headerAnimationStyle),
    headerTrailTitle:
      row.headerTrailTitle ?? DEFAULT_HOMEPAGE_CONFIG.headerTrailTitle,
    headerTrailStartLabel:
      row.headerTrailStartLabel ??
      DEFAULT_HOMEPAGE_CONFIG.headerTrailStartLabel,
    headerTrailPeakLabel:
      row.headerTrailPeakLabel ?? DEFAULT_HOMEPAGE_CONFIG.headerTrailPeakLabel,
    headerNavAnimation: parseHeaderNavAnimationStyle(row.headerNavAnimation),
    headerNavItems: parseHeaderNavItems(row.headerNavItems),
    headerTransparentOnHero:
      row.headerTransparentOnHero ??
      DEFAULT_HOMEPAGE_CONFIG.headerTransparentOnHero,
    heroMediaType: parseHeroMediaType(row.heroMediaType),
    heroBackgroundImage:
      row.heroBackgroundImage ?? DEFAULT_HOMEPAGE_CONFIG.heroBackgroundImage,
    heroBackgroundVideo: row.heroBackgroundVideo ?? null,
    heroBackgroundAlt:
      row.heroBackgroundAlt ?? DEFAULT_HOMEPAGE_CONFIG.heroBackgroundAlt,
    heroOverlayOpacity: row.heroOverlayOpacity,
    heroMinHeightPx: row.heroMinHeightPx,
    heroCloudAnimation:
      row.heroCloudAnimation ?? DEFAULT_HOMEPAGE_CONFIG.heroCloudAnimation,
    heroShowHeadline: row.heroShowHeadline,
    heroEyebrow: row.heroEyebrow,
    heroHeadline: row.heroHeadline,
    heroSubtitle: row.heroSubtitle,
    heroShowSearchBar: row.heroShowSearchBar,
    heroSearchPlaceholder: row.heroSearchPlaceholder,
    heroDurationLabel: row.heroDurationLabel,
    heroPriceLabel: row.heroPriceLabel,
    heroSearchButtonLabel: row.heroSearchButtonLabel,
    mostSellingEnabled: row.mostSellingEnabled,
    mostSellingEyebrow: row.mostSellingEyebrow,
    mostSellingTitle: row.mostSellingTitle,
    mostSellingSubtitle: row.mostSellingSubtitle,
    mostSellingCtaLabel: row.mostSellingCtaLabel,
    mostSellingCtaHref: row.mostSellingCtaHref,
    mostSellingMaxItems: row.mostSellingMaxItems ?? DEFAULT_HOMEPAGE_CONFIG.mostSellingMaxItems,
    mostSellingShowFilters: row.mostSellingShowFilters ?? DEFAULT_HOMEPAGE_CONFIG.mostSellingShowFilters,
    mostSellingTripIds: row.mostSellingTripIds ?? DEFAULT_HOMEPAGE_CONFIG.mostSellingTripIds,
    aboutEnabled: row.aboutEnabled ?? DEFAULT_HOMEPAGE_CONFIG.aboutEnabled,
    aboutEyebrow: row.aboutEyebrow ?? DEFAULT_HOMEPAGE_CONFIG.aboutEyebrow,
    aboutTitle: row.aboutTitle ?? DEFAULT_HOMEPAGE_CONFIG.aboutTitle,
    aboutLead: row.aboutLead ?? DEFAULT_HOMEPAGE_CONFIG.aboutLead,
    aboutBody: row.aboutBody ?? DEFAULT_HOMEPAGE_CONFIG.aboutBody,
    aboutMainImage: row.aboutMainImage ?? DEFAULT_HOMEPAGE_CONFIG.aboutMainImage,
    aboutSecondaryImage: row.aboutSecondaryImage ?? DEFAULT_HOMEPAGE_CONFIG.aboutSecondaryImage,
    aboutBadgeValue: row.aboutBadgeValue ?? DEFAULT_HOMEPAGE_CONFIG.aboutBadgeValue,
    aboutBadgeLabel: row.aboutBadgeLabel ?? DEFAULT_HOMEPAGE_CONFIG.aboutBadgeLabel,
    aboutHighlights:
      row.aboutHighlights && row.aboutHighlights.length > 0
        ? row.aboutHighlights
        : DEFAULT_HOMEPAGE_CONFIG.aboutHighlights,
    aboutStats: parseAboutStats(row.aboutStats),
    aboutCtaLabel: row.aboutCtaLabel ?? DEFAULT_HOMEPAGE_CONFIG.aboutCtaLabel,
    aboutCtaHref: row.aboutCtaHref ?? DEFAULT_HOMEPAGE_CONFIG.aboutCtaHref,
    aboutSecondaryCtaLabel:
      row.aboutSecondaryCtaLabel ?? DEFAULT_HOMEPAGE_CONFIG.aboutSecondaryCtaLabel,
    aboutSecondaryCtaHref:
      row.aboutSecondaryCtaHref ?? DEFAULT_HOMEPAGE_CONFIG.aboutSecondaryCtaHref,
    regionsEnabled:
      row.regionsEnabled ?? DEFAULT_HOMEPAGE_CONFIG.regionsEnabled,
    regionsEyebrow:
      row.regionsEyebrow ?? DEFAULT_HOMEPAGE_CONFIG.regionsEyebrow,
    regionsTitle: row.regionsTitle ?? DEFAULT_HOMEPAGE_CONFIG.regionsTitle,
    regionsSubtitle:
      row.regionsSubtitle ?? DEFAULT_HOMEPAGE_CONFIG.regionsSubtitle,
    regionsCtaLabel:
      row.regionsCtaLabel ?? DEFAULT_HOMEPAGE_CONFIG.regionsCtaLabel,
    regionsCtaHref:
      row.regionsCtaHref ?? DEFAULT_HOMEPAGE_CONFIG.regionsCtaHref,
    regionsAutoPlay:
      row.regionsAutoPlay ?? DEFAULT_HOMEPAGE_CONFIG.regionsAutoPlay,
    regionsSelectedIds:
      row.regionsSelectedIds ?? DEFAULT_HOMEPAGE_CONFIG.regionsSelectedIds,
    reviewsEnabled:
      row.reviewsEnabled ?? DEFAULT_HOMEPAGE_CONFIG.reviewsEnabled,
    reviewsEyebrow:
      row.reviewsEyebrow ?? DEFAULT_HOMEPAGE_CONFIG.reviewsEyebrow,
    reviewsTitle: row.reviewsTitle ?? DEFAULT_HOMEPAGE_CONFIG.reviewsTitle,
    reviewsSubtitle:
      row.reviewsSubtitle ?? DEFAULT_HOMEPAGE_CONFIG.reviewsSubtitle,
    reviewsAdminTitle:
      row.reviewsAdminTitle ?? DEFAULT_HOMEPAGE_CONFIG.reviewsAdminTitle,
    reviewsAdminSubtitle:
      row.reviewsAdminSubtitle ?? DEFAULT_HOMEPAGE_CONFIG.reviewsAdminSubtitle,
    reviewsAdminItems: parseAdminReviews(row.reviewsAdminItems),
    googleReviewsEnabled:
      row.googleReviewsEnabled ?? DEFAULT_HOMEPAGE_CONFIG.googleReviewsEnabled,
    googleReviewsTitle:
      row.googleReviewsTitle ?? DEFAULT_HOMEPAGE_CONFIG.googleReviewsTitle,
    googleReviewsBusinessName:
      row.googleReviewsBusinessName ??
      DEFAULT_HOMEPAGE_CONFIG.googleReviewsBusinessName,
    googleReviewsPlaceId: row.googleReviewsPlaceId ?? null,
    googleReviewsUrl:
      row.googleReviewsUrl ?? DEFAULT_HOMEPAGE_CONFIG.googleReviewsUrl,
    googleReviewsRating:
      row.googleReviewsRating ?? DEFAULT_HOMEPAGE_CONFIG.googleReviewsRating,
    googleReviewsTotalCount:
      row.googleReviewsTotalCount ??
      DEFAULT_HOMEPAGE_CONFIG.googleReviewsTotalCount,
    googleReviewsItems: parseGoogleReviews(row.googleReviewsItems),
  };
}

export async function getMostSellingTrips(
  config: HomepageConfigDTO
): Promise<TripDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("homepage", "trips");

  const limit = Math.min(Math.max(config.mostSellingMaxItems || 4, 1), 12);
  const selectedIds = config.mostSellingTripIds ?? [];

  const tripInclude = {
    itinerary: { orderBy: { dayOrder: "asc" as const } },
    departures: {
      where: { status: { not: "CANCELLED" as const } },
      orderBy: { startDate: "asc" as const },
    },
    faqs: { orderBy: { sortOrder: "asc" as const } },
    reviews: {
      where: { isPublished: true },
      orderBy: { createdAt: "desc" as const },
    },
  };

  if (selectedIds.length > 0) {
    const selectedLimit = Math.min(Math.max(limit, selectedIds.length), 12);
    const rows = await prisma.trip.findMany({
      where: { id: { in: selectedIds }, isPublished: true },
      include: tripInclude,
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const ordered = selectedIds
      .map((id) => byId.get(id))
      .filter((r): r is PrismaTripFull => Boolean(r))
      .slice(0, selectedLimit);
    if (ordered.length > 0) {
      return ordered.map(serializeTrip);
    }
  }

  const featuredRows = await prisma.trip.findMany({
    where: { isPublished: true, isFeatured: true },
    orderBy: [{ featuredOrder: "asc" }, { name: "asc" }],
    take: limit,
    include: tripInclude,
  });

  if (featuredRows.length > 0) {
    return featuredRows.map(serializeTrip);
  }

  const fallbackRows = await prisma.trip.findMany({
    where: { isPublished: true },
    orderBy: [{ name: "asc" }],
    take: limit,
    include: tripInclude,
  });

  return fallbackRows.map(serializeTrip);
}

export async function getPageSeo(routePath: string): Promise<PageSeoDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("seo", `seo-${routePath}`);

  const row = await prisma.pageSeo.findUnique({
    where: { routePath },
  });

  if (!row) return null;

  return {
    routePath: row.routePath,
    pageLabel: row.pageLabel,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    metaKeywords: row.metaKeywords,
    ogTitle: row.ogTitle,
    ogDescription: row.ogDescription,
    ogImage: row.ogImage,
    canonicalUrl: row.canonicalUrl,
    noIndex: row.noIndex,
    structuredDataJson: row.structuredDataJson,
  };
}

export async function getDestinationTaxonomy(): Promise<DestinationTaxonomyDTO> {
  "use cache";
  cacheLife("hours");
  cacheTag("taxonomy", "trips");

  const [countries, categories, regions] = await Promise.all([
    prisma.destinationCountry.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        blurb: true,
        heroImage: true,
        sortOrder: true,
        isActive: true,
      },
    }),
    prisma.tripCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        blurb: true,
        heroImage: true,
        groupByRegion: true,
        sortOrder: true,
        isActive: true,
      },
    }),
    prisma.destinationRegion.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        countryId: true,
        countrySlug: true,
        blurb: true,
        heroImage: true,
        sortOrder: true,
        isActive: true,
      },
    }),
  ]);

  return { countries, categories, regions };
}

export async function getPublishedTrips(): Promise<TripDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("trips", "taxonomy");

  const rows = await prisma.trip.findMany({
    where: { isPublished: true },
    orderBy: [{ isFeatured: "desc" }, { featuredOrder: "asc" }, { name: "asc" }],
    include: {
      itinerary: { orderBy: { dayOrder: "asc" } },
      departures: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { startDate: "asc" },
      },
      faqs: { orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return rows.map(serializeTrip);
}

export async function getCountryBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("taxonomy", `country-${slug}`);

  return prisma.destinationCountry.findFirst({
    where: { slug, isActive: true },
  });
}

export async function getRegionBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("taxonomy", `region-${slug}`);

  return prisma.destinationRegion.findFirst({
    where: { slug, isActive: true },
    include: {
      country: {
        select: { slug: true, name: true },
      },
    },
  });
}

export async function getCategoryBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("taxonomy", `category-${slug}`);

  return prisma.tripCategory.findFirst({
    where: { slug, isActive: true },
  });
}

export async function getPublishedTripsByFilter(filter: {
  country?: string;
  region?: string;
  category?: string;
}): Promise<TripDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("trips", "taxonomy");

  const rows = await prisma.trip.findMany({
    where: {
      isPublished: true,
      ...(filter.country ? { country: filter.country } : {}),
      ...(filter.region ? { region: filter.region } : {}),
      ...(filter.category ? { categories: { has: filter.category } } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { featuredOrder: "asc" }, { name: "asc" }],
    include: {
      itinerary: { orderBy: { dayOrder: "asc" } },
      departures: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { startDate: "asc" },
      },
      faqs: { orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return rows.map(serializeTrip);
}

export async function getNavTrips(): Promise<NavTripDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("trips", "taxonomy");

  return prisma.trip.findMany({
    where: { isPublished: true },
    orderBy: [{ isFeatured: "desc" }, { featuredOrder: "asc" }, { name: "asc" }],
    select: {
      slug: true,
      name: true,
      country: true,
      categories: true,
      region: true,
      area: true,
      image: true,
      days: true,
      maxAltitude: true,
      price: true,
    },
  });
}

export async function getFeaturedTrips(): Promise<TripDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("trips");

  const rows = await prisma.trip.findMany({
    where: { isPublished: true, isFeatured: true },
    orderBy: [{ featuredOrder: "asc" }, { name: "asc" }],
    include: {
      itinerary: { orderBy: { dayOrder: "asc" } },
      departures: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { startDate: "asc" },
      },
      faqs: { orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return rows.map(serializeTrip);
}

export async function getAllTripSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("trips");

  const rows = await prisma.trip.findMany({
    where: { isPublished: true },
    select: { slug: true },
    orderBy: { slug: "asc" },
  });

  return rows.map((r) => r.slug);
}

export async function getTripBySlug(slug: string): Promise<TripDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("trips", `trip-${slug}`);

  const row = await queryTripFullBySlug(slug);
  if (!row) return null;
  return serializeTrip(row);
}

export async function getRelatedTrips(
  slug: string,
  region: string | null | undefined,
  categories: string[],
  limit = 3
): Promise<TripDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("trips");

  const orFilters: Array<Record<string, unknown>> = [];
  if (region) orFilters.push({ region });
  if (categories.length > 0) orFilters.push({ categories: { hasSome: categories } });

  const rows = await prisma.trip.findMany({
    where: {
      isPublished: true,
      slug: { not: slug },
      ...(orFilters.length > 0 ? { OR: orFilters } : {}),
    },
    take: limit,
    orderBy: [{ isFeatured: "desc" }, { featuredOrder: "asc" }],
    include: {
      itinerary: { orderBy: { dayOrder: "asc" } },
      departures: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { startDate: "asc" },
      },
      faqs: { orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return rows.map(serializeTrip);
}

export async function getPublishedTrekRoutes(): Promise<TrekRouteDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("treks");

  const rows = await prisma.trekRoute.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { highestPoint: "desc" }],
  });

  return rows.map((r) => ({
    id: r.code,
    code: r.code,
    slug: r.slug,
    name: r.name,
    range: r.range,
    region: r.region,
    district: r.district,
    difficulty: r.difficulty,
    duration: r.duration,
    startPoint: r.startPoint,
    highestPoint: r.highestPoint,
    highestPointName: r.highestPointName,
    priceFrom: r.priceFrom,
    season: r.season,
    seasonLabel: r.seasonLabel,
    statusBadge: r.statusBadge,
    statusColor: r.statusColor,
    description: r.description,
    image: r.image,
    elevationPoints: {
      start: r.elevationStart,
      mid: r.elevationMid,
      peak: r.elevationPeak,
      svgPath: r.svgPath,
      peakCoords: { x: r.peakX, y: r.peakY },
    },
    linkedTripSlug: r.linkedTripSlug,
    metaTitle: r.metaTitle,
    metaDescription: r.metaDescription,
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function getTrekRouteBySlug(
  slug: string
): Promise<TrekRouteDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("treks", `trek-${slug}`);

  const r = await prisma.trekRoute.findFirst({
    where: { slug, isPublished: true },
  });

  if (!r) return null;

  return {
    id: r.code,
    code: r.code,
    slug: r.slug,
    name: r.name,
    range: r.range,
    region: r.region,
    district: r.district,
    difficulty: r.difficulty,
    duration: r.duration,
    startPoint: r.startPoint,
    highestPoint: r.highestPoint,
    highestPointName: r.highestPointName,
    priceFrom: r.priceFrom,
    season: r.season,
    seasonLabel: r.seasonLabel,
    statusBadge: r.statusBadge,
    statusColor: r.statusColor,
    description: r.description,
    image: r.image,
    elevationPoints: {
      start: r.elevationStart,
      mid: r.elevationMid,
      peak: r.elevationPeak,
      svgPath: r.svgPath,
      peakCoords: { x: r.peakX, y: r.peakY },
    },
    linkedTripSlug: r.linkedTripSlug,
    metaTitle: r.metaTitle,
    metaDescription: r.metaDescription,
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getExpeditionObjectives(): Promise<
  ExpeditionObjectiveDTO[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag("expeditions");

  const rows = await prisma.expeditionObjective.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { elevation: "desc" }],
  });

  return rows.map((o) => ({
    id: o.slug,
    slug: o.slug,
    name: o.name,
    region: o.region,
    permit: o.permit,
    band: o.band,
    bandType: o.bandType,
    elevation: o.elevation,
    elevationFt: o.elevationFt,
    season: o.season,
    seasonSub: o.seasonSub,
    route: o.route,
    specs: o.specs,
    guideRatio: o.guideRatio,
    guideSpecs: o.guideSpecs,
    image: o.image,
    icon: o.icon,
  }));
}

export async function getPublishedJournalPosts(): Promise<JournalPostDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("journal");

  const rows = await prisma.journalPost.findMany({
    where: { isPublished: true },
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
  });

  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    dispatchNo: p.dispatchNo,
    title: p.title,
    subtitle: p.subtitle,
    excerpt: p.excerpt,
    description: p.excerpt,
    content: p.content,
    image: p.image,
    authorName: p.authorName,
    authorRole: p.authorRole,
    category: p.category,
    tags: p.tags,
    badge: p.badge,
    badgeType: p.badgeType,
    rating: p.rating,
    ratingCount: p.ratingCount,
    duration: p.duration,
    metricLabel: p.metricLabel,
    metricValue: p.metricValue,
    tariff: p.tariff,
    logisticsBadge: p.logisticsBadge,
    telemetryWarning: p.telemetryWarning,
    telemetryIcon: p.telemetryIcon,
    telemetryColor: p.telemetryColor,
    mirrored: p.mirrored,
    readingTimeMin: p.readingTimeMin,
    isFeatured: p.isFeatured,
    publishedAt: p.publishedAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    metaKeywords: p.metaKeywords,
    ogImage: p.ogImage,
    canonicalUrl: p.canonicalUrl,
  }));
}

export async function getJournalPostBySlug(
  slug: string
): Promise<JournalPostDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("journal", `journal-${slug}`);

  const p = await prisma.journalPost.findFirst({
    where: { slug, isPublished: true },
  });

  if (!p) return null;

  return {
    id: p.id,
    slug: p.slug,
    dispatchNo: p.dispatchNo,
    title: p.title,
    subtitle: p.subtitle,
    excerpt: p.excerpt,
    description: p.excerpt,
    content: p.content,
    image: p.image,
    authorName: p.authorName,
    authorRole: p.authorRole,
    category: p.category,
    tags: p.tags,
    badge: p.badge,
    badgeType: p.badgeType,
    rating: p.rating,
    ratingCount: p.ratingCount,
    duration: p.duration,
    metricLabel: p.metricLabel,
    metricValue: p.metricValue,
    tariff: p.tariff,
    logisticsBadge: p.logisticsBadge,
    telemetryWarning: p.telemetryWarning,
    telemetryIcon: p.telemetryIcon,
    telemetryColor: p.telemetryColor,
    mirrored: p.mirrored,
    readingTimeMin: p.readingTimeMin,
    isFeatured: p.isFeatured,
    publishedAt: p.publishedAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    metaKeywords: p.metaKeywords,
    ogImage: p.ogImage,
    canonicalUrl: p.canonicalUrl,
  };
}

export async function getArchiveEntries(): Promise<ArchiveEntryDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("archive");

  const rows = await prisma.archiveEntry.findMany({
    where: { isPublished: true },
    orderBy: { year: "asc" },
  });

  return rows.map((e) => ({
    id: e.slug,
    slug: e.slug,
    year: e.year,
    decade: e.decade,
    name: e.name,
    region: e.region,
    subRegion: e.subRegion,
    passDetail: e.passDetail,
    status: e.status,
    altitude: e.altitude,
    altitudeFt: e.altitudeFt,
    icon: e.icon,
    summary: e.summary,
  }));
}

export async function getPublishedCompanyCertificates(): Promise<
  CompanyCertificateDTO[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag("company-certificates");

  const rows = await prisma.companyCertificate.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return rows.map((c) => ({
    id: c.id,
    title: c.title,
    certificateType: c.certificateType,
    issuer: c.issuer,
    registrationNo: c.registrationNo,
    description: c.description,
    imageUrl: c.imageUrl,
    sortOrder: c.sortOrder,
    isPublished: c.isPublished,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));
}

export async function getVisibleCompanyNavPages(): Promise<
  CompanyNavItemDTO[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag("company-pages");

  const totalCount = await prisma.companyPage.count();
  if (totalCount === 0) {
    return DEFAULT_COMPANY_PAGES.filter((p) => p.showInNav && p.isPublished)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((p) => ({
        slug: p.slug,
        navLabel: p.navLabel,
        isLegalDocs: p.isLegalDocs,
      }));
  }

  const rows = await prisma.companyPage.findMany({
    where: { showInNav: true, isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      slug: true,
      navLabel: true,
      isLegalDocs: true,
    },
  });

  return rows;
}

export async function getCompanyPageBySlug(
  slug: string
): Promise<CompanyPageDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("company-pages", `company-page-${slug}`);

  const totalCount = await prisma.companyPage.count();
  if (totalCount === 0) {
    const def = DEFAULT_COMPANY_PAGES.find(
      (p) => p.slug === slug && p.isPublished
    );
    if (!def) return null;
    const now = new Date().toISOString();
    return {
      id: def.slug,
      slug: def.slug,
      navLabel: def.navLabel,
      eyebrow: def.eyebrow,
      title: def.title,
      subtitle: def.subtitle,
      content: def.content,
      heroImage: def.heroImage,
      highlights: def.highlights,
      isLegalDocs: def.isLegalDocs,
      showInNav: def.showInNav,
      isPublished: def.isPublished,
      sortOrder: def.sortOrder,
      metaTitle: def.metaTitle,
      metaDescription: def.metaDescription,
      createdAt: now,
      updatedAt: now,
    };
  }

  const p = await prisma.companyPage.findFirst({
    where: { slug, isPublished: true },
  });
  if (!p) return null;

  return {
    id: p.id,
    slug: p.slug,
    navLabel: p.navLabel,
    eyebrow: p.eyebrow,
    title: p.title,
    subtitle: p.subtitle,
    content: p.content,
    heroImage: p.heroImage,
    highlights: parseCompanyHighlights(p.highlights),
    isLegalDocs: p.isLegalDocs,
    showInNav: p.showInNav,
    isPublished: p.isPublished,
    sortOrder: p.sortOrder,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function getVisibleTravelInfoNavPages(): Promise<
  TravelInfoNavItemDTO[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag("travel-info-pages");

  const totalCount = await prisma.travelInfoPage.count();
  if (totalCount === 0) {
    return DEFAULT_TRAVEL_INFO_PAGES.filter((p) => p.showInNav && p.isPublished)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((p) => ({
        slug: p.slug,
        navLabel: p.navLabel,
      }));
  }

  const rows = await prisma.travelInfoPage.findMany({
    where: { showInNav: true, isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      slug: true,
      navLabel: true,
    },
  });

  return rows;
}

export async function getTravelInfoPageBySlug(
  slug: string
): Promise<TravelInfoPageDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("travel-info-pages", `travel-info-page-${slug}`);

  const totalCount = await prisma.travelInfoPage.count();
  if (totalCount === 0) {
    const def = DEFAULT_TRAVEL_INFO_PAGES.find(
      (p) => p.slug === slug && p.isPublished
    );
    if (!def) return null;
    const now = new Date().toISOString();
    return {
      id: def.slug,
      slug: def.slug,
      navLabel: def.navLabel,
      eyebrow: def.eyebrow,
      title: def.title,
      subtitle: def.subtitle,
      content: def.content,
      heroImage: def.heroImage,
      highlights: def.highlights,
      showInNav: def.showInNav,
      isPublished: def.isPublished,
      sortOrder: def.sortOrder,
      metaTitle: def.metaTitle,
      metaDescription: def.metaDescription,
      createdAt: now,
      updatedAt: now,
    };
  }

  const p = await prisma.travelInfoPage.findFirst({
    where: { slug, isPublished: true },
  });
  if (!p) return null;

  return {
    id: p.id,
    slug: p.slug,
    navLabel: p.navLabel,
    eyebrow: p.eyebrow,
    title: p.title,
    subtitle: p.subtitle,
    content: p.content,
    heroImage: p.heroImage,
    highlights: parseTravelInfoHighlights(p.highlights),
    showInNav: p.showInNav,
    isPublished: p.isPublished,
    sortOrder: p.sortOrder,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function getPublishedSiteFaqs(): Promise<SiteFaqDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("site-faqs");

  const rows = await prisma.siteFaq.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return rows.map((f) => ({
    id: f.id,
    question: f.question,
    answer: f.answer,
    category: f.category,
    sortOrder: f.sortOrder,
    isPublished: f.isPublished,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  }));
}
