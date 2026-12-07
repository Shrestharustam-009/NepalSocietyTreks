import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth/guards";
import { revalidateHomepage } from "@/lib/admin-cache";
import { getHomepageConfig } from "@/lib/data";
import {
  parseAboutStats,
  parseAdminReviews,
  parseGoogleReviews,
  parseHeaderAnimationStyle,
  parseHeaderNavAnimationStyle,
  parseHeaderNavItems,
  parseHeroMediaType,
} from "@/lib/homepage-defaults";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a 6-digit hex code (e.g. #0f4c81)");

const optionalUrlOrPath = (max: number) =>
  z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().trim().max(max).nullable().optional()
  );

const aboutStatSchema = z.object({
  value: z.string().trim().min(1).max(24),
  label: z.string().trim().min(1).max(60),
});

const headerNavItemSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(40),
  href: z.string().trim().min(1).max(200),
  kind: z
    .enum(["link", "regions", "activities", "company", "travel-info"])
    .default("link"),
  slot: z.enum(["main", "utility"]).default("main"),
  visible: z.boolean().default(true),
});

const homepageConfigPatchSchema = z.object({
  brandLogoUrl: optionalUrlOrPath(300),
  brandShortName: z.string().trim().min(2).max(80),
  primaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  headerCtaLabel: z.string().trim().min(1).max(40),
  headerCtaHref: z.string().trim().min(1).max(200),
  showTopBar: z.boolean(),
  topBarText: z.string().trim().max(220),
  topBarLinkLabel: z.string().trim().max(40),
  topBarLinkHref: z.string().trim().min(1).max(200),
  showFloatingWhatsapp: z.boolean(),
  headerShowTrekAnimation: z.boolean(),
  headerAnimationStyle: z.enum([
    "ridge-trail",
    "elevation-pulse",
    "compass-ticker",
  ]),
  headerTrailTitle: z.string().trim().max(80),
  headerTrailStartLabel: z.string().trim().max(32),
  headerTrailPeakLabel: z.string().trim().max(32),
  headerNavAnimation: z.enum([
    "underline-glide",
    "magnetic-pill",
    "alpine-lift",
  ]),
  headerNavItems: z.array(headerNavItemSchema).max(14),
  headerTransparentOnHero: z.boolean(),
  headerShowPrayerFlags: z.boolean(),

  heroMediaType: z.enum(["image", "video"]),
  heroBackgroundImage: z.string().trim().min(1).max(300),
  heroBackgroundVideo: optionalUrlOrPath(300),
  heroBackgroundAlt: z.string().trim().min(1).max(200),
  heroOverlayOpacity: z.coerce.number().int().min(0).max(70),
  heroMinHeightPx: z.coerce.number().int().min(420).max(860),
  heroCloudAnimation: z.boolean(),
  heroShowHeadline: z.boolean(),
  heroEyebrow: z.string().trim().max(120),
  heroHeadline: z.string().trim().max(140),
  heroSubtitle: z.string().trim().max(320),
  heroShowSearchBar: z.boolean(),
  heroSearchPlaceholder: z.string().trim().min(1).max(60),
  heroDurationLabel: z.string().trim().min(1).max(60),
  heroPriceLabel: z.string().trim().min(1).max(60),
  heroSearchButtonLabel: z.string().trim().min(1).max(40),

  mostSellingEnabled: z.boolean(),
  mostSellingEyebrow: z.string().trim().max(80),
  mostSellingTitle: z.string().trim().min(2).max(120),
  mostSellingSubtitle: z.string().trim().max(320),
  mostSellingCtaLabel: z.string().trim().min(1).max(60),
  mostSellingCtaHref: z.string().trim().min(1).max(200),
  mostSellingMaxItems: z.coerce.number().int().min(1).max(12),
  mostSellingShowFilters: z.boolean(),
  mostSellingTripIds: z.array(z.string().trim().min(1)).max(12),

  aboutEnabled: z.boolean(),
  aboutEyebrow: z.string().trim().max(80),
  aboutTitle: z.string().trim().min(2).max(160),
  aboutLead: z.string().trim().max(600),
  aboutBody: z.string().trim().max(1600),
  aboutMainImage: z.string().trim().min(1).max(300),
  aboutSecondaryImage: z.string().trim().min(1).max(300),
  aboutBadgeValue: z.string().trim().max(24),
  aboutBadgeLabel: z.string().trim().max(60),
  aboutHighlights: z.array(z.string().trim().min(1).max(160)).max(8),
  aboutStats: z.array(aboutStatSchema).max(4),
  aboutCtaLabel: z.string().trim().max(50),
  aboutCtaHref: z.string().trim().min(1).max(200),
  aboutSecondaryCtaLabel: z.string().trim().max(50),
  aboutSecondaryCtaHref: z.string().trim().min(1).max(200),

  regionsEnabled: z.boolean(),
  regionsEyebrow: z.string().trim().max(80),
  regionsTitle: z.string().trim().min(2).max(120),
  regionsSubtitle: z.string().trim().max(320),
  regionsCtaLabel: z.string().trim().max(60),
  regionsCtaHref: z.string().trim().min(1).max(200),
  regionsAutoPlay: z.boolean(),
  regionsSelectedIds: z.array(z.string().trim().min(1)).max(24),

  reviewsEnabled: z.boolean(),
  reviewsEyebrow: z.string().trim().max(80),
  reviewsTitle: z.string().trim().min(2).max(120),
  reviewsSubtitle: z.string().trim().max(320),
  reviewsAdminTitle: z.string().trim().min(2).max(80),
  reviewsAdminSubtitle: z.string().trim().max(200),
  reviewsAdminItems: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        authorName: z.string().trim().min(1).max(80),
        authorOrigin: z.string().trim().max(80).default(""),
        tripName: z.string().trim().max(120).default(""),
        rating: z.coerce.number().int().min(1).max(5).default(5),
        title: z.string().trim().max(120).default(""),
        comment: z.string().trim().min(1).max(1200),
        dateLabel: z.string().trim().max(40).default(""),
        verified: z.boolean().default(true),
        visible: z.boolean().default(true),
      })
    )
    .max(20),
  googleReviewsEnabled: z.boolean(),
  googleReviewsTitle: z.string().trim().min(2).max(80),
  googleReviewsBusinessName: z.string().trim().min(1).max(100),
  googleReviewsPlaceId: optionalUrlOrPath(200),
  googleReviewsUrl: z.preprocess(
    (v) =>
      typeof v === "string" && v.trim() === ""
        ? "https://www.google.com/maps"
        : v,
    z.string().trim().max(300)
  ),
  googleReviewsRating: z.coerce.number().min(1).max(5),
  googleReviewsTotalCount: z.coerce.number().int().min(0).max(1000000),
  googleReviewsItems: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        authorName: z.string().trim().min(1).max(80),
        authorPhotoUrl: optionalUrlOrPath(300),
        rating: z.coerce.number().int().min(1).max(5).default(5),
        comment: z.string().trim().min(1).max(1200),
        relativeTime: z.string().trim().max(40).default("Recent"),
      })
    )
    .max(20),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  const [config, trips, regions] = await Promise.all([
    getHomepageConfig(),
    prisma.trip.findMany({
      orderBy: [{ isFeatured: "desc" }, { featuredOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        area: true,
        country: true,
        days: true,
        price: true,
        priceUsd: true,
        image: true,
        isPublished: true,
        isFeatured: true,
        badge: true,
      },
    }),
    prisma.destinationRegion.findMany({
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

  return NextResponse.json({ ok: true, config, trips, regions });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = homepageConfigPatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ||
            "Invalid homepage configuration payload",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const uniqueTripIds = Array.from(new Set(d.mostSellingTripIds));

    const sharedFields = {
      brandLogoUrl: d.brandLogoUrl ?? null,
      brandShortName: d.brandShortName,
      primaryColor: d.primaryColor,
      accentColor: d.accentColor,
      headerCtaLabel: d.headerCtaLabel,
      headerCtaHref: d.headerCtaHref,
      showTopBar: d.showTopBar,
      topBarText: d.topBarText,
      topBarLinkLabel: d.topBarLinkLabel,
      topBarLinkHref: d.topBarLinkHref,
      showFloatingWhatsapp: d.showFloatingWhatsapp,
      headerShowTrekAnimation: d.headerShowTrekAnimation,
      headerAnimationStyle: d.headerAnimationStyle,
      headerTrailTitle: d.headerTrailTitle,
      headerTrailStartLabel: d.headerTrailStartLabel,
      headerTrailPeakLabel: d.headerTrailPeakLabel,
      headerNavAnimation: d.headerNavAnimation,
      headerNavItems: d.headerNavItems,
      headerTransparentOnHero: d.headerTransparentOnHero,
      headerShowPrayerFlags: d.headerShowPrayerFlags,
      heroMediaType: d.heroMediaType,
      heroBackgroundImage: d.heroBackgroundImage,
      heroBackgroundVideo: d.heroBackgroundVideo ?? null,
      heroBackgroundAlt: d.heroBackgroundAlt,
      heroOverlayOpacity: d.heroOverlayOpacity,
      heroMinHeightPx: d.heroMinHeightPx,
      heroCloudAnimation: d.heroCloudAnimation,
      heroShowHeadline: d.heroShowHeadline,
      heroEyebrow: d.heroEyebrow,
      heroHeadline: d.heroHeadline,
      heroSubtitle: d.heroSubtitle,
      heroShowSearchBar: d.heroShowSearchBar,
      heroSearchPlaceholder: d.heroSearchPlaceholder,
      heroDurationLabel: d.heroDurationLabel,
      heroPriceLabel: d.heroPriceLabel,
      heroSearchButtonLabel: d.heroSearchButtonLabel,
      mostSellingEnabled: d.mostSellingEnabled,
      mostSellingEyebrow: d.mostSellingEyebrow,
      mostSellingTitle: d.mostSellingTitle,
      mostSellingSubtitle: d.mostSellingSubtitle,
      mostSellingCtaLabel: d.mostSellingCtaLabel,
      mostSellingCtaHref: d.mostSellingCtaHref,
      mostSellingMaxItems: d.mostSellingMaxItems,
      mostSellingShowFilters: d.mostSellingShowFilters,
      mostSellingTripIds: uniqueTripIds,
      aboutEnabled: d.aboutEnabled,
      aboutEyebrow: d.aboutEyebrow,
      aboutTitle: d.aboutTitle,
      aboutLead: d.aboutLead,
      aboutBody: d.aboutBody,
      aboutMainImage: d.aboutMainImage,
      aboutSecondaryImage: d.aboutSecondaryImage,
      aboutBadgeValue: d.aboutBadgeValue,
      aboutBadgeLabel: d.aboutBadgeLabel,
      aboutHighlights: d.aboutHighlights,
      aboutStats: d.aboutStats,
      aboutCtaLabel: d.aboutCtaLabel,
      aboutCtaHref: d.aboutCtaHref,
      aboutSecondaryCtaLabel: d.aboutSecondaryCtaLabel,
      aboutSecondaryCtaHref: d.aboutSecondaryCtaHref,
      regionsEnabled: d.regionsEnabled,
      regionsEyebrow: d.regionsEyebrow,
      regionsTitle: d.regionsTitle,
      regionsSubtitle: d.regionsSubtitle,
      regionsCtaLabel: d.regionsCtaLabel,
      regionsCtaHref: d.regionsCtaHref,
      regionsAutoPlay: d.regionsAutoPlay,
      regionsSelectedIds: Array.from(new Set(d.regionsSelectedIds)),
      reviewsEnabled: d.reviewsEnabled,
      reviewsEyebrow: d.reviewsEyebrow,
      reviewsTitle: d.reviewsTitle,
      reviewsSubtitle: d.reviewsSubtitle,
      reviewsAdminTitle: d.reviewsAdminTitle,
      reviewsAdminSubtitle: d.reviewsAdminSubtitle,
      reviewsAdminItems: d.reviewsAdminItems,
      googleReviewsEnabled: d.googleReviewsEnabled,
      googleReviewsTitle: d.googleReviewsTitle,
      googleReviewsBusinessName: d.googleReviewsBusinessName,
      googleReviewsPlaceId: d.googleReviewsPlaceId ?? null,
      googleReviewsUrl: d.googleReviewsUrl,
      googleReviewsRating: Number(d.googleReviewsRating.toFixed(1)),
      googleReviewsTotalCount: d.googleReviewsTotalCount,
      googleReviewsItems: d.googleReviewsItems,
    };

    const row = await prisma.homepageConfig.upsert({
      where: { id: "default" },
      update: sharedFields,
      create: {
        id: "default",
        ...sharedFields,
      },
    });

    revalidateHomepage();
    return NextResponse.json({
      ok: true,
      config: {
        ...row,
        headerAnimationStyle: parseHeaderAnimationStyle(
          row.headerAnimationStyle
        ),
        headerNavAnimation: parseHeaderNavAnimationStyle(
          row.headerNavAnimation
        ),
        headerNavItems: parseHeaderNavItems(row.headerNavItems),
        heroMediaType: parseHeroMediaType(row.heroMediaType),
        aboutStats: parseAboutStats(row.aboutStats),
        reviewsAdminItems: parseAdminReviews(row.reviewsAdminItems),
        googleReviewsItems: parseGoogleReviews(row.googleReviewsItems),
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/homepage error:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to save homepage settings right now" },
      { status: 500 }
    );
  }
}
