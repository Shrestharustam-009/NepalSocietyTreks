import type {
  GoogleReviewItemDTO,
  HeaderAnimationStyle,
  HeaderNavAnimationStyle,
  HeaderNavItemDTO,
  HeroMediaType,
  HomepageAboutStatDTO,
  HomepageConfigDTO,
  HomepageReviewItemDTO,
} from "@/lib/types";

export const DEFAULT_ABOUT_STATS: HomepageAboutStatDTO[] = [
  { value: "15+", label: "Years Experience" },
  { value: "1,200+", label: "Happy Trekkers" },
  { value: "98%", label: "Success Rate" },
];

export const DEFAULT_ADMIN_REVIEWS: HomepageReviewItemDTO[] = [
  {
    id: "adm-rev-1",
    authorName: "Claire Moreau",
    authorOrigin: "Lyon, France",
    tripName: "Manaslu Circuit Trek",
    rating: 5,
    title: "Thoughtful pacing across Larkya La",
    comment:
      "Our guide Pemba adjusted acclimatization mornings whenever someone needed extra rest, and every teahouse along the Budhi Gandaki felt welcoming and well organized.",
    dateLabel: "Oct 2026",
    verified: true,
    visible: true,
  },
  {
    id: "adm-rev-2",
    authorName: "Daniel Weber",
    authorOrigin: "Zurich, Switzerland",
    tripName: "Everest Base Camp & Gokyo Lakes",
    rating: 5,
    title: "Calm mountain leadership from day one",
    comment:
      "Clear communication before Lukla, daily pulse-oximeter checks, and deeply knowledgeable local Sherpa leaders made the Cho La crossing unforgettable.",
    dateLabel: "Sep 2026",
    verified: true,
    visible: true,
  },
  {
    id: "adm-rev-3",
    authorName: "Sophie Laurent",
    authorOrigin: "Annecy, France",
    tripName: "Annapurna Sanctuary Trek",
    rating: 5,
    title: "Zero hidden fees, genuine hospitality",
    comment:
      "Waking up inside the Annapurna Sanctuary surrounded by alpine peaks exceeded every expectation. Logistics, permits, and transfers ran seamlessly.",
    dateLabel: "May 2026",
    verified: true,
    visible: true,
  },
  {
    id: "adm-rev-4",
    authorName: "Thomas Lindholm",
    authorOrigin: "Oslo, Norway",
    tripName: "Langtang Valley Trek",
    rating: 5,
    title: "Quiet valleys & Kyanjin Ri sunrise",
    comment:
      "Just a few hours from Kathmandu yet completely immersed in Tamang village culture and high glacial peaks. Cannot recommend this small team enough.",
    dateLabel: "Apr 2026",
    verified: true,
    visible: true,
  },
];

export const DEFAULT_GOOGLE_REVIEWS: GoogleReviewItemDTO[] = [
  {
    id: "goog-rev-1",
    authorName: "Julien Mercier",
    authorPhotoUrl: null,
    rating: 5,
    comment:
      "Trekking Manaslu with Nepal Society Treks was brilliantly organized from Kathmandu airport pickup to our farewell dinner. Warm, experienced mountain guides.",
    relativeTime: "3 weeks ago",
  },
  {
    id: "goog-rev-2",
    authorName: "Hannah Bennett",
    authorPhotoUrl: null,
    rating: 5,
    comment:
      "Responsive team, transparent pricing, and a wonderfully paced Everest Base Camp itinerary. Felt safe and supported at every altitude.",
    relativeTime: "1 month ago",
  },
  {
    id: "goog-rev-3",
    authorName: "Marc Delacroix",
    authorPhotoUrl: null,
    rating: 5,
    comment:
      "Best local outfitter we have traveled with in Nepal. They handled flight changes cleanly and connected us with incredible teahouse hosts.",
    relativeTime: "2 months ago",
  },
  {
    id: "goog-rev-4",
    authorName: "Priya Sharma",
    authorPhotoUrl: null,
    rating: 5,
    comment:
      "Booked a custom Mardi Himal & Poon Hill route for four friends — unforgettable sunrise panoramas and super attentive porter & guide care.",
    relativeTime: "3 months ago",
  },
];

export const DEFAULT_HEADER_NAV_ITEMS: HeaderNavItemDTO[] = [
  {
    id: "regions",
    label: "Trekking Regions",
    href: "/destinations",
    kind: "regions",
    slot: "main",
    visible: true,
  },
  {
    id: "activities",
    label: "Activities",
    href: "/destinations",
    kind: "activities",
    slot: "main",
    visible: true,
  },
  {
    id: "destinations",
    label: "All Destinations",
    href: "/destinations",
    kind: "link",
    slot: "main",
    visible: true,
  },
  {
    id: "blog",
    label: "Blog",
    href: "/blog",
    kind: "link",
    slot: "main",
    visible: true,
  },
  {
    id: "company",
    label: "Company",
    href: "/about",
    kind: "company",
    slot: "main",
    visible: true,
  },
  {
    id: "travel-info",
    label: "Travel Info",
    href: "/travel-info/altitude-sickness",
    kind: "travel-info",
    slot: "main",
    visible: true,
  },
  {
    id: "contact",
    label: "Contact",
    href: "/contact",
    kind: "link",
    slot: "main",
    visible: true,
  },
  {
    id: "route-directory",
    label: "Route Directory",
    href: "/treks",
    kind: "link",
    slot: "utility",
    visible: true,
  },
  {
    id: "account",
    label: "Account",
    href: "/account",
    kind: "link",
    slot: "utility",
    visible: true,
  },
];

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfigDTO = {
  id: "default",
  brandLogoUrl: "/images/nepal-society-treks-logo.png",
  brandShortName: "Nepal Society Treks",
  primaryColor: "#0f4c81",
  accentColor: "#2563eb",
  headerCtaLabel: "Plan Your Trip",
  headerCtaHref: "/contact",
  showTopBar: false,
  topBarText: "Confirmed Booked Group Departures Open for 2026 & 2027",
  topBarLinkLabel: "Know More",
  topBarLinkHref: "/destinations",
  showFloatingWhatsapp: true,
  headerShowPrayerFlags: false,
  headerShowTrekAnimation: false,
  headerAnimationStyle: "ridge-trail",
  headerTrailTitle: "HIMALAYAN & ALPINE EXPEDITIONS",
  headerTrailStartLabel: "BASE 2,860M",
  headerTrailPeakLabel: "PASS 5,545M",
  headerNavAnimation: "underline-glide",
  headerNavItems: DEFAULT_HEADER_NAV_ITEMS,
  headerTransparentOnHero: true,
  heroMediaType: "image",
  heroBackgroundImage: "/images/hero-everest-sunrise.jpg",
  heroBackgroundVideo: null,
  heroBackgroundAlt:
    "Golden alpenglow sunrise illuminating Mount Everest above drifting Himalayan clouds",
  heroOverlayOpacity: 10,
  heroMinHeightPx: 640,
  heroCloudAnimation: true,
  heroShowHeadline: false,
  heroEyebrow: "CURATED HIMALAYAN & ALPINE TREKS",
  heroHeadline: "Walk Above the Clouds",
  heroSubtitle:
    "Handcrafted small-group treks led by certified mountain guides.",
  heroShowSearchBar: true,
  heroSearchPlaceholder: "Search Trip",
  heroDurationLabel: "Trip Duration",
  heroPriceLabel: "Price Range",
  heroSearchButtonLabel: "SEARCH",
  mostSellingEnabled: true,
  mostSellingEyebrow: "TRAVELER FAVORITES",
  mostSellingTitle: "Most Selling Trips",
  mostSellingSubtitle:
    "Our highest-rated, most-booked trekking routes — crafted for unforgettable mountain journeys.",
  mostSellingCtaLabel: "Explore All Trips",
  mostSellingCtaHref: "/destinations",
  mostSellingMaxItems: 4,
  mostSellingShowFilters: true,
  mostSellingTripIds: [],
  aboutEnabled: true,
  aboutEyebrow: "WELCOME TO NEPAL SOCIETY TREKS",
  aboutTitle: "Authentic Mountain Journeys Crafted by Local Guides",
  aboutLead:
    "Welcome to Nepal Society Treks — where alpine expertise meets thoughtful, responsible adventure across Nepal, Tibet, and Bhutan.",
  aboutBody:
    "Founded by passionate mountain leaders, we design small-group and tailor-made treks with generous acclimatization schedules, transparent pricing, and genuine cultural connection along every trail.",
  aboutMainImage: "/images/about-himalayan-trail.jpg",
  aboutSecondaryImage: "/images/home-camp.jpg",
  aboutBadgeValue: "15+",
  aboutBadgeLabel: "Years in the Himalaya",
  aboutHighlights: [
    "Certified Local Mountain Guides",
    "Small-Group & Private Departures",
    "Transparent All-Inclusive Pricing",
    "24/7 Altitude Safety & Support",
  ],
  aboutStats: DEFAULT_ABOUT_STATS,
  aboutCtaLabel: "Discover Our Story",
  aboutCtaHref: "/about",
  aboutSecondaryCtaLabel: "Talk to an Expert",
  aboutSecondaryCtaHref: "/contact",
  regionsEnabled: true,
  regionsEyebrow: "EXPLORE BY REGION",
  regionsTitle: "Trekking Regions",
  regionsSubtitle:
    "Discover iconic Himalayan valleys, high-altitude passes, and remote mountain trails across our core trekking regions.",
  regionsCtaLabel: "Explore All Regions",
  regionsCtaHref: "/destinations",
  regionsAutoPlay: false,
  regionsSelectedIds: [],
  reviewsEnabled: true,
  reviewsEyebrow: "TRAVELER FEEDBACK",
  reviewsTitle: "What Our Trekkers Say",
  reviewsSubtitle:
    "Honest stories from travelers who walked the trails with our guides, alongside verified feedback on Google.",
  reviewsAdminTitle: "Traveler Reviews",
  reviewsAdminSubtitle: "Direct feedback shared by our trekking guests",
  reviewsAdminItems: DEFAULT_ADMIN_REVIEWS,
  googleReviewsEnabled: true,
  googleReviewsTitle: "Google Reviews",
  googleReviewsBusinessName: "Nepal Society Treks",
  googleReviewsPlaceId: null,
  googleReviewsUrl: "https://www.google.com/maps",
  googleReviewsRating: 4.9,
  googleReviewsTotalCount: 128,
  googleReviewsItems: DEFAULT_GOOGLE_REVIEWS,
};

export function parseAboutStats(raw: unknown): HomepageAboutStatDTO[] {
  if (!Array.isArray(raw)) return DEFAULT_ABOUT_STATS;
  const out: HomepageAboutStatDTO[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const value = typeof obj.value === "string" ? obj.value.trim() : "";
    const label = typeof obj.label === "string" ? obj.label.trim() : "";
    if (value && label) {
      out.push({ value, label });
    }
  }
  return out.length > 0 ? out : DEFAULT_ABOUT_STATS;
}

const VALID_HEADER_ANIMATIONS = new Set<HeaderAnimationStyle>([
  "ridge-trail",
  "elevation-pulse",
  "compass-ticker",
]);

export function parseHeaderAnimationStyle(raw: unknown): HeaderAnimationStyle {
  if (
    typeof raw === "string" &&
    VALID_HEADER_ANIMATIONS.has(raw as HeaderAnimationStyle)
  ) {
    return raw as HeaderAnimationStyle;
  }
  return "ridge-trail";
}

const VALID_NAV_ANIMATIONS = new Set<HeaderNavAnimationStyle>([
  "underline-glide",
  "magnetic-pill",
  "alpine-lift",
]);

export function parseHeaderNavAnimationStyle(
  raw: unknown
): HeaderNavAnimationStyle {
  if (
    typeof raw === "string" &&
    VALID_NAV_ANIMATIONS.has(raw as HeaderNavAnimationStyle)
  ) {
    return raw as HeaderNavAnimationStyle;
  }
  return "underline-glide";
}

const VALID_KINDS = new Set<HeaderNavItemDTO["kind"]>([
  "link",
  "regions",
  "activities",
  "company",
  "travel-info",
]);
const VALID_SLOTS = new Set<HeaderNavItemDTO["slot"]>(["main", "utility"]);

export function parseHeaderNavItems(raw: unknown): HeaderNavItemDTO[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_HEADER_NAV_ITEMS;
  const out: HeaderNavItemDTO[] = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const rawId =
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim()
        : `nav-${i + 1}`;
    const rawLabel = typeof obj.label === "string" ? obj.label.trim() : "";
    const rawHref =
      typeof obj.href === "string" && obj.href.trim()
        ? obj.href.trim()
        : "/destinations";
    // Strip legacy Expeditions route and migrate Journal -> Blog
    if (
      rawId === "expeditions" ||
      rawHref.toLowerCase() === "/expeditions"
    ) {
      continue;
    }
    const isLegacyJournal = rawHref.toLowerCase() === "/journal";
    const id = isLegacyJournal && rawId === "journal" ? "blog" : rawId;
    const href = isLegacyJournal ? "/blog" : rawHref;
    const label =
      isLegacyJournal && rawLabel.toLowerCase() === "journal"
        ? "Blog"
        : rawLabel;
    if (!label || seenIds.has(id)) continue;
    seenIds.add(id);
    let kind = VALID_KINDS.has(obj.kind as HeaderNavItemDTO["kind"])
      ? (obj.kind as HeaderNavItemDTO["kind"])
      : "link";
    if (
      id === "company" ||
      (href.toLowerCase() === "/about" && label.toLowerCase() === "company")
    ) {
      kind = "company";
    } else if (
      id === "travel-info" ||
      href.toLowerCase().startsWith("/travel-info")
    ) {
      kind = "travel-info";
    }
    const slot = VALID_SLOTS.has(obj.slot as HeaderNavItemDTO["slot"])
      ? (obj.slot as HeaderNavItemDTO["slot"])
      : "main";
    const visible = typeof obj.visible === "boolean" ? obj.visible : true;
    out.push({ id, label, href, kind, slot, visible });
  }
  if (out.length === 0) return DEFAULT_HEADER_NAV_ITEMS;

  // Auto-insert Travel Info on saved configs that predate it
  if (!seenIds.has("travel-info") && !out.some((x) => x.kind === "travel-info")) {
    const travelInfoItem: HeaderNavItemDTO = {
      id: "travel-info",
      label: "Travel Info",
      href: "/travel-info/altitude-sickness",
      kind: "travel-info",
      slot: "main",
      visible: true,
    };
    const companyIdx = out.findIndex((x) => x.kind === "company" || x.id === "company");
    const contactIdx = out.findIndex((x) => x.id === "contact");
    if (companyIdx >= 0) {
      out.splice(companyIdx + 1, 0, travelInfoItem);
    } else if (contactIdx >= 0) {
      out.splice(contactIdx, 0, travelInfoItem);
    } else {
      const lastMainIdx = out.reduce(
        (acc, item, idx) => (item.slot === "main" ? idx : acc),
        -1
      );
      out.splice(lastMainIdx >= 0 ? lastMainIdx + 1 : out.length, 0, travelInfoItem);
    }
  }

  return out;
}

export function parseHeroMediaType(raw: unknown): HeroMediaType {
  return raw === "video" ? "video" : "image";
}

export function parseAdminReviews(raw: unknown): HomepageReviewItemDTO[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_ADMIN_REVIEWS;
  const out: HomepageReviewItemDTO[] = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const id =
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim()
        : `adm-rev-${i + 1}`;
    const authorName =
      typeof obj.authorName === "string" ? obj.authorName.trim() : "";
    const comment = typeof obj.comment === "string" ? obj.comment.trim() : "";
    if (!authorName || !comment || seenIds.has(id)) continue;
    seenIds.add(id);
    const rawRating = Number(obj.rating ?? 5);
    const rating = Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating)))
      : 5;
    out.push({
      id,
      authorName,
      authorOrigin:
        typeof obj.authorOrigin === "string" ? obj.authorOrigin.trim() : "",
      tripName: typeof obj.tripName === "string" ? obj.tripName.trim() : "",
      rating,
      title: typeof obj.title === "string" ? obj.title.trim() : "",
      comment,
      dateLabel: typeof obj.dateLabel === "string" ? obj.dateLabel.trim() : "",
      verified: typeof obj.verified === "boolean" ? obj.verified : true,
      visible: typeof obj.visible === "boolean" ? obj.visible : true,
    });
  }
  return out.length > 0 ? out : DEFAULT_ADMIN_REVIEWS;
}

export function parseGoogleReviews(raw: unknown): GoogleReviewItemDTO[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_GOOGLE_REVIEWS;
  const out: GoogleReviewItemDTO[] = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const id =
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim()
        : `goog-rev-${i + 1}`;
    const authorName =
      typeof obj.authorName === "string" ? obj.authorName.trim() : "";
    const comment = typeof obj.comment === "string" ? obj.comment.trim() : "";
    if (!authorName || !comment || seenIds.has(id)) continue;
    seenIds.add(id);
    const rawRating = Number(obj.rating ?? 5);
    const rating = Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating)))
      : 5;
    out.push({
      id,
      authorName,
      authorPhotoUrl:
        typeof obj.authorPhotoUrl === "string" && obj.authorPhotoUrl.trim()
          ? obj.authorPhotoUrl.trim()
          : null,
      rating,
      comment,
      relativeTime:
        typeof obj.relativeTime === "string" && obj.relativeTime.trim()
          ? obj.relativeTime.trim()
          : "Recent",
    });
  }
  return out.length > 0 ? out : DEFAULT_GOOGLE_REVIEWS;
}
