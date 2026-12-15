import type { ParsedTrip } from "@/lib/trip-import/parseTaggedTrip";

export interface ReadinessCheckItem {
  label: string;
  passed: boolean;
  note?: string;
}

/**
 * Computes a weighted 0–100% completeness & SEO readiness score for an imported
 * trip across 8 publish/quality dimensions.
 */
export function computeTripReadiness(trip: ParsedTrip): {
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
} {
  const hasTitleSlug = Boolean(trip.name.trim().length >= 2 && trip.slug.trim());
  const hasEditorial = Boolean(
    trip.tagline.trim().length >= 2 && trip.overview.trim().length >= 10
  );
  const hasPrice =
    (/^\d+$/.test(trip.price) && Number(trip.price) >= 1000) ||
    (/^\d+$/.test(trip.priceUsd) && Number(trip.priceUsd) > 0) ||
    Boolean(trip.priceEur && /^\d+$/.test(trip.priceEur) && Number(trip.priceEur) > 0);
  const hasItinerary =
    trip.itinerary.length > 0 && /^\d+$/.test(trip.maxAltitude);
  const hasInclusions =
    trip.includesFlat.length > 0 && trip.excludesFlat.length > 0;
  const hasFaqs = trip.faqs.length >= 2;
  const hasSeo = Boolean(
    trip.metaTitle.trim() &&
      trip.metaDescription.trim() &&
      (trip.focusKeyword.trim() || trip.metaKeywords.length > 0)
  );
  const hasMedia = Boolean(trip.heroImage?.trim());

  const checks: Array<ReadinessCheckItem & { weight: number }> = [
    { label: "Title & Slug", passed: hasTitleSlug, weight: 10 },
    { label: "Tagline & Overview", passed: hasEditorial, weight: 15 },
    {
      label: "Pricing",
      passed: hasPrice,
      note: hasPrice ? undefined : "Add base price or tiers",
      weight: 15,
    },
    {
      label: "Itinerary & Altitude",
      passed: hasItinerary,
      note: hasItinerary ? undefined : "Verify stages & max altitude",
      weight: 20,
    },
    { label: "Includes & Excludes", passed: hasInclusions, weight: 10 },
    { label: "FAQs", passed: hasFaqs, weight: 10 },
    { label: "SEO Meta & Keywords", passed: hasSeo, weight: 10 },
    { label: "Hero Media Linked", passed: hasMedia, weight: 10 },
  ];

  const readinessScore = checks.reduce(
    (sum, item) => sum + (item.passed ? item.weight : 0),
    0
  );

  return {
    readinessScore,
    readinessChecks: checks.map(({ label, passed, note }) => ({
      label,
      passed,
      ...(note ? { note } : {}),
    })),
  };
}

/** Computes a 0–100% readiness score for Travel Info Guides and Journal Dispatches. */
export function computeDocReadiness(params: {
  title: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  image: string;
}): {
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
} {
  const plainLen = params.content.replace(/<[^>]+>/g, " ").trim().length;
  const checks: Array<ReadinessCheckItem & { weight: number }> = [
    { label: "Title", passed: params.title.trim().length >= 4, weight: 20 },
    {
      label: "Body Content (300+ chars)",
      passed: plainLen >= 300,
      weight: 30,
    },
    { label: "Meta Title", passed: Boolean(params.metaTitle.trim()), weight: 15 },
    {
      label: "Meta Description",
      passed: Boolean(params.metaDescription.trim()),
      weight: 15,
    },
    {
      label: "Focus Keyword",
      passed: Boolean(params.focusKeyword.trim()),
      weight: 10,
    },
    { label: "Hero Image Linked", passed: Boolean(params.image.trim()), weight: 10 },
  ];

  const readinessScore = checks.reduce(
    (sum, item) => sum + (item.passed ? item.weight : 0),
    0
  );

  return {
    readinessScore,
    readinessChecks: checks.map(({ label, passed }) => ({ label, passed })),
  };
}

/**
 * Deterministic Nepal trekking fact-checker & anti-hallucination validator.
 * Catches overnight vs summit altitude mismatches, excessive daily sleeping
 * gains, driving-vs-walking confusion, and missing publish requirements.
 */
export function runNepalTripFactCheck(trip: ParsedTrip): {
  reviewFlags: string[];
  missingRequired: string[];
  warnings: string[];
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
} {
  const reviewFlags: string[] = [];
  const warnings: string[] = [];

  if (
    trip.days &&
    /^\d+$/.test(trip.days) &&
    trip.itinerary.length > 0 &&
    Number(trip.days) !== trip.itinerary.length
  ) {
    reviewFlags.push(
      `DAYS = ${trip.days} but ${trip.itinerary.length} itinerary stage(s) extracted — verify duration.`
    );
  }

  if (trip.itinerary.length === 0) {
    warnings.push("No itinerary stages found in source.");
  }

  const maxAltNum = /^\d+$/.test(trip.maxAltitude)
    ? Number(trip.maxAltitude)
    : 0;

  let prevAlt: number | null = null;
  for (let i = 0; i < trip.itinerary.length; i++) {
    const day = trip.itinerary[i]!;
    const label = day.dayLabel || `Day ${i + 1}`;
    const alt = /^\d+$/.test(day.altitude) ? Number(day.altitude) : null;
    const lowerText = `${day.title} ${day.note}`.toLowerCase();

    if (alt !== null) {
      if (maxAltNum > 0 && alt > maxAltNum + 100) {
        reviewFlags.push(
          `${label}: altitude (${alt}m) exceeds trip Max Altitude (${maxAltNum}m) — verify.`
        );
      }

      if (
        prevAlt !== null &&
        alt - prevAlt > 1200 &&
        !/fly|flight|helicopter|heli|drive/.test(lowerText)
      ) {
        reviewFlags.push(
          `${label}: sharp altitude jump (+${alt - prevAlt}m from ${prevAlt}m to ${alt}m) — verify overnight vs pass/summit elevation.`
        );
      }

      if (
        /(descend to|trek down to|return to|back to)\s+[a-z\s]+/i.test(
          day.title
        ) &&
        alt >= 5000 &&
        /summit|kala patthar|pass/i.test(day.title)
      ) {
        reviewFlags.push(
          `${label}: "${day.title}" lists ${alt}m — confirm whether ${alt}m is the summit/pass or the overnight camp.`
        );
      }

      if (
        /kathmandu|departure|fly home|flight home/i.test(lowerText) &&
        alt > 2000 &&
        !/lukla|everest|pokhara/i.test(day.title.toLowerCase())
      ) {
        reviewFlags.push(
          `${label}: Kathmandu/departure stage has ${alt}m — verify if it should be 1400m.`
        );
      }

      prevAlt = alt;
    }

    if (
      /drive|private vehicle|jeep|bus/i.test(day.transport) &&
      !/trek|walk|hike/i.test(day.title.toLowerCase()) &&
      day.durationHrs
    ) {
      reviewFlags.push(
        `${label}: "${day.durationHrs}" on a driving stage — confirm this is driving time, not walking duration.`
      );
    }
  }

  const missingRequired: string[] = [];
  const need: [string, boolean][] = [
    ["Trip name", !trip.name || trip.name.length < 2],
    ["Country", !trip.countryName],
    ["Category", trip.categoryNames.length === 0],
    ["Area / region label", !trip.area || trip.area.length < 2],
    ["Days", !/^\d+$/.test(trip.days)],
    ["Max altitude", !/^\d+$/.test(trip.maxAltitude)],
    [
      "Price (NPR / USD / EUR)",
      !/^\d+$/.test(trip.price) &&
        !/^\d+$/.test(trip.priceUsd) &&
        !(trip.priceEur && /^\d+$/.test(trip.priceEur)),
    ],
    ["Tagline", !trip.tagline || trip.tagline.length < 2],
    ["Overview", !trip.overview || trip.overview.length < 10],
  ];
  for (const [label, missing] of need) {
    if (missing) missingRequired.push(label);
  }

  const { readinessScore, readinessChecks } = computeTripReadiness(trip);

  return {
    reviewFlags,
    missingRequired,
    warnings,
    readinessScore,
    readinessChecks,
  };
}
