/**
 * Deterministic parser: ChatGPT tagged-text -> structured trip import.
 *
 * Shared TypeScript interfaces (`ParsedTrip`, etc.) and deterministic parser
 * used by KUSHAL'S BOT V3.
 */

import { slugifyClient } from "@/lib/admin-presets";
import { USD_EXCHANGE_RATE } from "@/lib/booking";

export const SERVICE_ICONS = [
  "accommodation",
  "meals",
  "transport",
  "guide",
  "equipment",
  "permits",
  "support",
  "info",
] as const;
export const SECTION_STYLES = ["callout", "note", "article", "warning"] as const;
export const SECTION_PLACEMENTS = [
  "overview",
  "itinerary",
  "know_before_you_go",
  "bottom",
] as const;
export const DEPARTURE_STATUSES = [
  "OPEN",
  "LIMITED",
  "GUARANTEED",
  "SOLD_OUT",
  "CANCELLED",
] as const;

export interface ParsedServiceGroup {
  title: string;
  icon: string;
  subtitle: string | null;
  items: string[];
}
export interface ParsedCustomSection {
  title: string;
  content: string;
  style: string;
  placement: string;
}
export interface ParsedItineraryDay {
  dayLabel: string;
  title: string;
  altitude: string;
  note: string;
  meals: string;
  accommodation: string;
  distanceKm: string;
  durationHrs: string;
  transport: string;
  image?: string;
  guideLabel?: string;
  guideUrl?: string;
}
export interface ParsedFaq {
  question: string;
  answer: string;
}
export interface ParsedPriceTier {
  minGroup: string;
  maxGroup: string;
  label: string;
  price: string;
  priceUsd: string;
  priceEur?: string;
}
export interface ParsedDeparture {
  startDate: string;
  endDate: string;
  status: string;
  seatsTotal: string;
  priceOverride: string;
  notes: string;
}
export interface ParsedReview {
  authorName: string;
  authorCountry: string;
  rating: string;
  title: string;
  comment: string;
  tripDate: string;
}

export interface ParsedTrip {
  name: string;
  slug: string;
  countryName: string;
  regionName: string;
  categoryNames: string[];
  area: string;
  tagline: string;
  overview: string;
  itineraryIntro: string;
  days: string;
  maxAltitude: string;
  difficulty: string;
  price: string;
  priceUsd: string;
  priceEur?: string;
  priceCurrencyDisplay?: "NPR" | "USD" | "EUR" | "ALL";
  groupMax: string;
  seasonMonths: number[];
  startPoint: string;
  endPoint: string;
  highlights: string[];
  gearList: string[];
  includeGroups: ParsedServiceGroup[];
  excludeGroups: ParsedServiceGroup[];
  includesFlat: string[];
  excludesFlat: string[];
  accommodationSummary: string;
  mealsSummary: string;
  transportSummary: string;
  weatherLocation: string;
  weatherLat: string;
  weatherLon: string;
  itinerary: ParsedItineraryDay[];
  customSections: ParsedCustomSection[];
  priceTiers: ParsedPriceTier[];
  departures: ParsedDeparture[];
  faqs: ParsedFaq[];
  reviews: ParsedReview[];
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string[];
  focusKeyword: string;
  badge: string;
  heroImage?: string;
  gallery?: string[];
}

export interface ParseResult {
  trip: ParsedTrip;
  reviewFlags: string[];
  missingRequired: string[];
  warnings: string[];
}

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const PLACEHOLDER_RE =
  /^(?:n\/?a|none|null|tbd|to be decided|not specified|not mentioned|unknown|\[not[_\s-]?found\])$/i;

function cleanScalarValue(val: string): string {
  const trimmed = val.trim();
  return PLACEHOLDER_RE.test(trimmed) ? "" : trimmed;
}

function cleanIntString(raw: string): string {
  const cleaned = cleanScalarValue(raw).replace(/,/g, "");
  const match = cleaned.match(/\d+/);
  return match ? match[0] : "";
}

function cleanDecimalString(raw: string): string {
  const cleaned = cleanScalarValue(raw).replace(/,/g, "");
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  return match ? match[0] : "";
}

function normalizeDifficulty(raw: string): string {
  const cleaned = cleanScalarValue(raw).toLowerCase();
  if (!cleaned) return "";
  if (cleaned.includes("extreme")) return "Extreme";
  if (cleaned.includes("strenuous") || cleaned.includes("demanding") || cleaned.includes("hard")) {
    return "Strenuous";
  }
  if (cleaned.includes("challenging")) return "Challenging";
  if (cleaned.includes("moderate")) return "Moderate";
  if (cleaned.includes("easy") || cleaned.includes("beginner") || cleaned.includes("cultural")) {
    return "Easy";
  }
  return cleanScalarValue(raw);
}

function blocks(raw: string, tag: string): string[] {
  const re = new RegExp(
    "\\[\\[" + tag + "\\]\\]([\\s\\S]*?)\\[\\[/" + tag + "\\]\\]",
    "gi"
  );
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) out.push(m[1]);
  return out;
}

function scalar(raw: string, tag: string): string {
  const b = blocks(raw, tag);
  return b.length ? cleanScalarValue(b[0]) : "";
}

function stripBullet(line: string): string {
  return line.replace(/^\s*(?:[-*•–—]|\d+[.)])\s+/, "").trim();
}

function listItems(content: string): string[] {
  return content
    .split("\n")
    .map(stripBullet)
    .map(cleanScalarValue)
    .filter((l) => l.length > 0);
}

function csv(content: string): string[] {
  const byLine = listItems(content);
  if (byLine.length > 1) return byLine;
  return (byLine[0] || "")
    .split(",")
    .map((s) => cleanScalarValue(s))
    .filter(Boolean);
}

export function parseTaggedTrip(
  input: string,
  options?: { usdExchangeRate?: number }
): ParseResult {
  const raw = (input || "")
    .replace(/^\s*```[a-z0-9_-]*\s*\n?/i, "")
    .replace(/\n?\s*```\s*$/i, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\\[ \t]*(?=\n|$)/g, "");

  const exchangeRate =
    options?.usdExchangeRate && options.usdExchangeRate > 0
      ? options.usdExchangeRate
      : USD_EXCHANGE_RATE;

  const warnings: string[] = [];
  const reviewFlags: string[] = listItems(blocks(raw, "REVIEW_FLAGS").join("\n"));

  const extractGroups = (tag: string): ParsedServiceGroup[] =>
    blocks(raw, tag).map((b) => {
      let icon = scalar(b, "GROUP_ICON").toLowerCase();
      if (icon && !(SERVICE_ICONS as readonly string[]).includes(icon)) {
        reviewFlags.push(`Unknown ${tag} icon "${icon}" -> defaulted to "info".`);
        icon = "info";
      }
      const items = blocks(b, "ITEM")
        .map((i) => cleanScalarValue(i))
        .filter(Boolean);
      return {
        title: scalar(b, "GROUP_TITLE"),
        icon: icon || "info",
        subtitle: scalar(b, "GROUP_SUBTITLE") || null,
        items,
      };
    });

  const includeGroups = extractGroups("INCLUDE_GROUP");
  const excludeGroups = extractGroups("EXCLUDE_GROUP");

  const dedup = (a: string[]) =>
    Array.from(new Set(a.map((s) => s.trim()).filter(Boolean)));
  const includesFlat = dedup([
    ...listItems(blocks(raw, "INCLUDES").join("\n")),
    ...includeGroups.flatMap((g) => g.items),
  ]);
  const excludesFlat = dedup([
    ...listItems(blocks(raw, "EXCLUDES").join("\n")),
    ...excludeGroups.flatMap((g) => g.items),
  ]);

  const itinerary: ParsedItineraryDay[] = blocks(raw, "STAGE").map((b) => ({
    dayLabel: scalar(b, "DAY_LABEL"),
    title: scalar(b, "DAY_TITLE"),
    altitude: cleanIntString(scalar(b, "ALTITUDE")),
    note: scalar(b, "NOTE"),
    meals: scalar(b, "MEALS"),
    accommodation: scalar(b, "ACCOMMODATION"),
    distanceKm: cleanDecimalString(scalar(b, "DISTANCE_KM")),
    durationHrs: scalar(b, "DURATION_HRS"),
    transport: scalar(b, "TRANSPORT"),
  }));

  // Altitude: empty day inherits previous day's altitude, EXCEPT Kathmandu gateway days (1400m).
  const LEADING_DEFAULT_ALTITUDE = "1400";
  const gatewayIsKtm = /kathmandu|ktm/.test(
    (scalar(raw, "START_POINT") + " " + scalar(raw, "END_POINT")).toLowerCase()
  );
  if (itinerary.some((d) => /^\d+$/.test(d.altitude))) {
    let lastAlt = "";
    for (const d of itinerary) {
      if (/^\d+$/.test(d.altitude)) {
        lastAlt = d.altitude;
        continue;
      }
      const text = `${d.dayLabel} ${d.title} ${d.note}`.toLowerCase();
      const atKathmandu =
        /kathmandu|ktm/.test(text) ||
        (gatewayIsKtm &&
          /(depart|airport|fly home|flight home|fly out|fly back|drive back)/.test(
            text
          ));
      d.altitude = atKathmandu
        ? LEADING_DEFAULT_ALTITUDE
        : lastAlt || LEADING_DEFAULT_ALTITUDE;
    }
  }

  const faqs: ParsedFaq[] = blocks(raw, "FAQ")
    .map((b) => ({
      question: scalar(b, "Q") || scalar(b, "QUESTION"),
      answer: scalar(b, "A") || scalar(b, "ANSWER"),
    }))
    .filter((f) => f.question || f.answer);

  const customSections: ParsedCustomSection[] = blocks(raw, "CUSTOM_SECTION")
    .map((b) => {
      let style = scalar(b, "SECTION_STYLE").toLowerCase() || "article";
      if (!(SECTION_STYLES as readonly string[]).includes(style)) {
        reviewFlags.push(`Unknown section style "${style}" -> "article".`);
        style = "article";
      }
      let placement =
        scalar(b, "SECTION_PLACEMENT").toLowerCase() || "know_before_you_go";
      if (!(SECTION_PLACEMENTS as readonly string[]).includes(placement)) {
        reviewFlags.push(
          `Unknown section placement "${placement}" -> "know_before_you_go".`
        );
        placement = "know_before_you_go";
      }
      return {
        title: scalar(b, "SECTION_TITLE"),
        content: scalar(b, "SECTION_CONTENT"),
        style,
        placement,
      };
    })
    .filter((s) => s.title || s.content);

  const priceTiers: ParsedPriceTier[] = blocks(raw, "PRICE_TIER")
    .map((b) => {
      const priceUsd = cleanIntString(scalar(b, "PRICE_USD"));
      let price = cleanIntString(scalar(b, "PRICE"));
      if (!price && priceUsd) {
        price = String(Math.round(Number(priceUsd) * exchangeRate));
      }
      return {
        minGroup: cleanIntString(scalar(b, "MIN_GROUP")),
        maxGroup: cleanIntString(scalar(b, "MAX_GROUP")),
        label: scalar(b, "LABEL"),
        price,
        priceUsd,
      };
    })
    .filter((t) => t.price);

  const departures: ParsedDeparture[] = blocks(raw, "DEPARTURE")
    .map((b) => {
      let status = scalar(b, "STATUS").toUpperCase() || "OPEN";
      if (!(DEPARTURE_STATUSES as readonly string[]).includes(status)) {
        reviewFlags.push(`Unknown departure status "${status}" -> "OPEN".`);
        status = "OPEN";
      }
      return {
        startDate: scalar(b, "START_DATE"),
        endDate: scalar(b, "END_DATE"),
        status,
        seatsTotal: cleanIntString(scalar(b, "SEATS_TOTAL")),
        priceOverride: cleanIntString(scalar(b, "PRICE_OVERRIDE")),
        notes: scalar(b, "NOTES"),
      };
    })
    .filter((d) => d.startDate);

  const reviews: ParsedReview[] = blocks(raw, "REVIEW")
    .map((b) => ({
      authorName: scalar(b, "REVIEW_AUTHOR"),
      authorCountry: scalar(b, "REVIEW_COUNTRY"),
      rating: cleanIntString(scalar(b, "REVIEW_RATING")) || "5",
      title: scalar(b, "REVIEW_TITLE"),
      comment: scalar(b, "REVIEW_COMMENT"),
      tripDate: scalar(b, "REVIEW_DATE"),
    }))
    .filter((r) => r.authorName && r.comment);

  const seasonRaw = scalar(raw, "SEASON_MONTHS");
  const seasonMonths: number[] = [];
  if (seasonRaw) {
    for (const tok of seasonRaw.split(/[,/]|and|&/i)) {
      const key = tok.trim().toLowerCase();
      if (!key) continue;
      if (/^\d{1,2}$/.test(key)) {
        const n = Number(key);
        if (n >= 1 && n <= 12) seasonMonths.push(n);
      } else if (MONTHS[key] !== undefined) {
        seasonMonths.push(MONTHS[key]);
      } else {
        reviewFlags.push(`Could not read season token "${tok.trim()}".`);
      }
    }
  }

  const name = scalar(raw, "NAME") || scalar(raw, "TRIP_TITLE");
  const rawSlug = scalar(raw, "SLUG");
  const slug = rawSlug ? slugifyClient(rawSlug) : slugifyClient(name);

  let price = cleanIntString(scalar(raw, "PRICE"));
  const priceUsd = cleanIntString(scalar(raw, "PRICE_USD"));
  const priceEur = cleanIntString(scalar(raw, "PRICE_EUR"));
  if (!price && priceUsd) {
    price = String(Math.round(Number(priceUsd) * exchangeRate));
    warnings.push(
      `Calculated NPR price (${Number(price).toLocaleString("en-US")}) from USD $${priceUsd} @ ${exchangeRate} — verify before publishing.`
    );
  } else if (!price && priceEur) {
    price = String(Math.round(Number(priceEur) * 145));
    warnings.push(
      `Calculated NPR price (${Number(price).toLocaleString("en-US")}) from EUR €${priceEur} @ 145 — verify before publishing.`
    );
  }

  const trip: ParsedTrip = {
    name,
    slug,
    countryName: scalar(raw, "COUNTRY"),
    regionName: scalar(raw, "REGION"),
    categoryNames: csv(blocks(raw, "CATEGORIES").join("\n")),
    area: scalar(raw, "AREA"),
    tagline: scalar(raw, "TAGLINE"),
    overview: scalar(raw, "OVERVIEW"),
    itineraryIntro: scalar(raw, "ITINERARY_INTRO"),
    days: cleanIntString(scalar(raw, "DAYS")),
    maxAltitude: cleanIntString(scalar(raw, "MAX_ALTITUDE")),
    difficulty: normalizeDifficulty(scalar(raw, "DIFFICULTY")),
    price,
    priceUsd,
    priceEur,
    groupMax: cleanIntString(scalar(raw, "GROUP_MAX")),
    seasonMonths: Array.from(new Set(seasonMonths)),
    startPoint: scalar(raw, "START_POINT"),
    endPoint: scalar(raw, "END_POINT"),
    highlights: listItems(blocks(raw, "HIGHLIGHTS").join("\n")),
    gearList: listItems(blocks(raw, "GEAR_LIST").join("\n")),
    includeGroups,
    excludeGroups,
    includesFlat,
    excludesFlat,
    accommodationSummary: scalar(raw, "ACCOMMODATION_SUMMARY"),
    mealsSummary: scalar(raw, "MEALS_SUMMARY"),
    transportSummary: scalar(raw, "TRANSPORT_SUMMARY"),
    weatherLocation: scalar(raw, "WEATHER_LOCATION"),
    weatherLat: cleanDecimalString(scalar(raw, "WEATHER_LAT")),
    weatherLon: cleanDecimalString(scalar(raw, "WEATHER_LON")),
    itinerary,
    customSections,
    priceTiers,
    departures,
    faqs,
    reviews,
    metaTitle: scalar(raw, "META_TITLE"),
    metaDescription: scalar(raw, "META_DESCRIPTION"),
    metaKeywords: csv(blocks(raw, "META_KEYWORDS").join("\n")),
    focusKeyword: scalar(raw, "FOCUS_KEYWORD"),
    badge: scalar(raw, "BADGE"),
  };

  const missingRequired: string[] = [];
  const need: [string, boolean][] = [
    ["Trip name", !trip.name || trip.name.length < 2],
    ["Country", !trip.countryName],
    ["Category", trip.categoryNames.length === 0],
    ["Area / region label", !trip.area || trip.area.length < 2],
    ["Days", !/^\d+$/.test(trip.days)],
    ["Max altitude", !/^\d+$/.test(trip.maxAltitude)],
    ["Price (NPR)", !/^\d+$/.test(trip.price)],
    ["Tagline", !trip.tagline || trip.tagline.length < 2],
    ["Overview", !trip.overview || trip.overview.length < 10],
  ];
  for (const [label, missing] of need) {
    if (missing) missingRequired.push(label);
  }

  if (itinerary.length === 0) warnings.push("No itinerary stages found.");
  if (
    trip.days &&
    /^\d+$/.test(trip.days) &&
    itinerary.length > 0 &&
    Number(trip.days) !== itinerary.length
  ) {
    reviewFlags.push(
      `DAYS = ${trip.days} but ${itinerary.length} itinerary stage(s) provided — verify.`
    );
  }

  return { trip, reviewFlags, missingRequired, warnings };
}
