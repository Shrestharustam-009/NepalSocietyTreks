import "server-only";
import { slugifyClient } from "@/lib/admin-presets";
import { callLlmForJson, normalizeToSafeMarkdown } from "@/lib/trip-import/botEngine";
import type {
  BotExtractedItem,
  BotLanguageMode,
  BotTargetType,
} from "@/lib/trip-import/botTypes";
import {
  computeDocReadiness,
  runNepalTripFactCheck,
  type ReadinessCheckItem,
} from "@/lib/trip-import/factChecker";

export interface QuickEditItemPatch {
  title?: string;
  slug?: string;
  targetType?: BotTargetType;
  summary?: string;
  regionName?: string;
  days?: string;
  maxAltitude?: string;
  price?: string;
  priceUsd?: string;
  priceEur?: string;
  priceCurrencyDisplay?: "NPR" | "USD" | "EUR" | "ALL";
  heroImage?: string;
  gallery?: string[];
  category?: string;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((s) => (typeof s === "string" ? s.trim() : "")).filter(Boolean);
}

/**
 * Re-routes an extracted item's payload when the admin changes its target type
 * inside the Preview & Routing Plan (e.g., Blog -> Travel Info, or Trip -> Region Guide).
 */
function convertItemTargetType(
  item: BotExtractedItem,
  nextType: BotTargetType
): BotExtractedItem {
  if (item.targetType === nextType) return item;

  // Extract universal text/media from current payload
  let bodyText = "";
  let subtitle = item.summary || "";
  let heroImg = "/images/trips/everest.jpg";
  let metaTitle = item.title;
  let metaDescription = item.summary || item.title;
  let focusKeyword = item.title;

  if (item.payload.kind === "trip") {
    const t = item.payload.data;
    bodyText = [
      t.overview,
      ...t.customSections.map((s) => `## ${s.title}\n\n${s.content}`),
      ...t.itinerary.map((d) => `### ${d.dayLabel}: ${d.title}\n\n${d.note}`),
    ]
      .filter(Boolean)
      .join("\n\n");
    subtitle = t.tagline || subtitle;
    heroImg = t.heroImage || heroImg;
    metaTitle = t.metaTitle || metaTitle;
    metaDescription = t.metaDescription || metaDescription;
    focusKeyword = t.focusKeyword || focusKeyword;
  } else if (item.payload.kind === "region_guide") {
    bodyText = item.payload.data.guideContent;
    subtitle = item.payload.data.blurb || subtitle;
  } else if (item.payload.kind === "travel_info") {
    bodyText = item.payload.data.content;
    subtitle = item.payload.data.subtitle || subtitle;
    heroImg = item.payload.data.heroImage || heroImg;
    metaTitle = item.payload.data.metaTitle || metaTitle;
    metaDescription = item.payload.data.metaDescription || metaDescription;
    focusKeyword = item.payload.data.focusKeyword || focusKeyword;
  } else if (item.payload.kind === "company_page") {
    bodyText = item.payload.data.content;
    subtitle = item.payload.data.subtitle || subtitle;
    heroImg = item.payload.data.heroImage || heroImg;
    metaTitle = item.payload.data.metaTitle || metaTitle;
    metaDescription = item.payload.data.metaDescription || metaDescription;
  } else if (item.payload.kind === "blog") {
    bodyText = item.payload.data.content;
    subtitle = item.payload.data.excerpt || item.payload.data.subtitle || subtitle;
    heroImg = item.payload.data.image || heroImg;
    metaTitle = item.payload.data.metaTitle || metaTitle;
    metaDescription = item.payload.data.metaDescription || metaDescription;
    focusKeyword = item.payload.data.focusKeyword || focusKeyword;
  } else if (item.payload.kind === "site_faq") {
    bodyText = item.payload.data.items
      .map((f) => `### ${f.question}\n\n${f.answer}`)
      .join("\n\n");
  }

  const slug = slugifyClient(item.slug || item.title) || `item-${Date.now()}`;

  if (nextType === "travel_info") {
    return {
      ...item,
      targetType: "travel_info",
      payload: {
        kind: "travel_info",
        data: {
          title: item.title,
          slug,
          navLabel: item.title.slice(0, 60),
          subtitle,
          location: "Nepal",
          content: normalizeToSafeMarkdown(bodyText),
          focusKeyword,
          metaTitle,
          metaDescription,
          heroImage: heroImg,
        },
      },
    };
  }

  if (nextType === "company_page") {
    return {
      ...item,
      targetType: "company_page",
      payload: {
        kind: "company_page",
        data: {
          title: item.title,
          slug,
          navLabel: item.title.slice(0, 60),
          eyebrow: "Company",
          subtitle,
          content: normalizeToSafeMarkdown(bodyText),
          metaTitle,
          metaDescription,
          heroImage: heroImg,
        },
      },
    };
  }

  if (nextType === "region_guide") {
    return {
      ...item,
      targetType: "region_guide",
      payload: {
        kind: "region_guide",
        data: {
          regionName: item.stats.regionName || item.title,
          regionSlugHint: slug,
          guideTitle: item.title,
          blurb: subtitle,
          guideContent: normalizeToSafeMarkdown(bodyText),
        },
      },
    };
  }

  if (nextType === "blog") {
    return {
      ...item,
      targetType: "blog",
      payload: {
        kind: "blog",
        data: {
          title: item.title,
          slug,
          subtitle,
          excerpt: subtitle.slice(0, 220),
          content: normalizeToSafeMarkdown(bodyText),
          category: "Trekking Guides",
          tags: [],
          readingTimeMin: Math.max(2, Math.round(countWords(bodyText) / 200)),
          metaTitle,
          metaDescription,
          metaKeywords: focusKeyword ? [focusKeyword] : [],
          focusKeyword,
          image: heroImg,
        },
      },
    };
  }

  if (nextType === "trip") {
    return {
      ...item,
      targetType: "trip",
      payload: {
        kind: "trip",
        data: {
          name: item.title,
          slug,
          countryName: "Nepal",
          regionName: item.stats.regionName || "",
          categoryNames: ["Trekking"],
          area: item.stats.regionName || "Nepal Himalaya",
          tagline: subtitle || item.title,
          overview: bodyText.slice(0, 4000) || subtitle,
          itineraryIntro: "",
          days: String(item.stats.days || 7),
          maxAltitude: String(item.stats.maxAltitude || 4000),
          difficulty: "Moderate",
          price: String(item.stats.priceNpr || ""),
          priceUsd: String(item.stats.priceUsd || ""),
          priceEur: String(item.stats.priceEur || ""),
          priceCurrencyDisplay: "NPR",
          groupMax: "12",
          seasonMonths: [3, 4, 5, 9, 10, 11],
          startPoint: "Kathmandu",
          endPoint: "Kathmandu",
          highlights: [],
          gearList: [],
          includeGroups: [],
          excludeGroups: [],
          includesFlat: [],
          excludesFlat: [],
          accommodationSummary: "",
          mealsSummary: "",
          transportSummary: "",
          weatherLocation: "",
          weatherLat: "",
          weatherLon: "",
          itinerary: [],
          customSections: [],
          priceTiers: [],
          departures: [],
          faqs: [],
          reviews: [],
          metaTitle,
          metaDescription,
          metaKeywords: [],
          focusKeyword,
          badge: "",
          heroImage: heroImg,
          gallery: [],
        },
      },
    };
  }

  return item;
}

/** Recalculates readiness score, checks, flags, and summary stats after any edit or AI polish. */
export function recalculateExtractedItem(item: BotExtractedItem): BotExtractedItem {
  if (item.payload.kind === "trip") {
    const t = item.payload.data;
    const fc = runNepalTripFactCheck(t);
    const totalImages = (t.heroImage ? 1 : 0) + (t.gallery?.length ?? 0);
    return {
      ...item,
      title: t.name || item.title,
      slug: t.slug || slugifyClient(t.name || item.title),
      summary: t.tagline || item.summary,
      readinessScore: fc.readinessScore,
      readinessChecks: fc.readinessChecks,
      missingRequired: fc.missingRequired,
      reviewFlags: fc.reviewFlags,
      linkedImagesCount: totalImages,
      stats: {
        days: Number.parseInt(t.days || "0", 10) || t.itinerary.length,
        maxAltitude: Number.parseInt(t.maxAltitude || "0", 10) || 0,
        priceNpr: Number.parseInt(t.price || "0", 10) || 0,
        priceUsd: Number.parseInt(t.priceUsd || "0", 10) || 0,
        priceEur: Number.parseInt(t.priceEur || "0", 10) || 0,
        currencyDisplay: t.priceCurrencyDisplay || "NPR",
        itineraryCount: t.itinerary.length,
        faqCount: t.faqs.length,
        reviewCount: t.reviews.length,
        departureCount: t.departures.length,
        regionName: t.regionName || undefined,
      },
    };
  }

  if (item.payload.kind === "region_guide") {
    const rg = item.payload.data;
    const checks: ReadinessCheckItem[] = [
      { label: "Region Identified", passed: rg.regionName.length >= 3 },
      { label: "Guide Headline", passed: rg.guideTitle.length >= 6 },
      { label: "Editorial Body (300+ chars)", passed: rg.guideContent.length >= 300 },
      { label: "Region Summary Blurb", passed: rg.blurb.length >= 30 },
    ];
    const readinessScore = Math.round(
      (checks.filter((c) => c.passed).length / checks.length) * 100
    );
    return {
      ...item,
      title: rg.guideTitle,
      slug: rg.regionSlugHint,
      summary: rg.blurb,
      readinessScore,
      readinessChecks: checks,
      stats: {
        regionName: rg.regionName,
        wordCount: countWords(rg.guideContent),
      },
    };
  }

  if (item.payload.kind === "travel_info") {
    const g = item.payload.data;
    const r = computeDocReadiness({
      title: g.title,
      content: g.content,
      metaTitle: g.metaTitle,
      metaDescription: g.metaDescription,
      focusKeyword: g.focusKeyword,
      image: g.heroImage,
    });
    return {
      ...item,
      title: g.title,
      slug: g.slug,
      summary: g.subtitle,
      readinessScore: r.readinessScore,
      readinessChecks: r.readinessChecks,
      linkedImagesCount: g.heroImage ? 1 : 0,
      stats: { wordCount: countWords(g.content) },
    };
  }

  if (item.payload.kind === "company_page") {
    const c = item.payload.data;
    const r = computeDocReadiness({
      title: c.title,
      content: c.content,
      metaTitle: c.metaTitle,
      metaDescription: c.metaDescription,
      focusKeyword: c.navLabel,
      image: c.heroImage,
    });
    return {
      ...item,
      title: c.title,
      slug: c.slug,
      summary: c.subtitle,
      readinessScore: r.readinessScore,
      readinessChecks: r.readinessChecks,
      linkedImagesCount: c.heroImage ? 1 : 0,
      stats: { wordCount: countWords(c.content) },
    };
  }

  if (item.payload.kind === "blog") {
    const p = item.payload.data;
    const r = computeDocReadiness({
      title: p.title,
      content: p.content,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      focusKeyword: p.focusKeyword,
      image: p.image,
    });
    return {
      ...item,
      title: p.title,
      slug: p.slug,
      summary: p.excerpt || p.subtitle,
      readinessScore: r.readinessScore,
      readinessChecks: r.readinessChecks,
      linkedImagesCount: p.image ? 1 : 0,
      stats: { wordCount: countWords(p.content) },
    };
  }

  return item;
}

/** Applies inline Quick-Edit tweaks directly onto an extracted item before committing. */
export function applyQuickEditToExtractedItem(
  original: BotExtractedItem,
  patch: QuickEditItemPatch
): BotExtractedItem {
  let item = patch.targetType
    ? convertItemTargetType(original, patch.targetType)
    : structuredClone(original);

  if (item.payload.kind === "trip") {
    const t = item.payload.data;
    if (patch.title !== undefined) t.name = patch.title.trim();
    if (patch.slug !== undefined) t.slug = slugifyClient(patch.slug);
    if (patch.summary !== undefined) t.tagline = patch.summary.trim();
    if (patch.regionName !== undefined) {
      t.regionName = patch.regionName.trim();
      if (!t.area) t.area = patch.regionName.trim();
    }
    if (patch.days !== undefined) t.days = patch.days.replace(/[^\d]/g, "");
    if (patch.maxAltitude !== undefined) {
      t.maxAltitude = patch.maxAltitude.replace(/[^\d]/g, "");
    }
    if (patch.price !== undefined) t.price = patch.price.replace(/[^\d]/g, "");
    if (patch.priceUsd !== undefined) {
      t.priceUsd = patch.priceUsd.replace(/[^\d]/g, "");
    }
    if (patch.priceEur !== undefined) {
      t.priceEur = patch.priceEur.replace(/[^\d]/g, "");
    }
    if (patch.priceCurrencyDisplay !== undefined) {
      t.priceCurrencyDisplay = patch.priceCurrencyDisplay;
    }
    if (patch.heroImage !== undefined) t.heroImage = patch.heroImage.trim();
    if (patch.gallery !== undefined) {
      t.gallery = Array.from(new Set(patch.gallery.filter(Boolean)));
    }
  } else if (item.payload.kind === "region_guide") {
    const rg = item.payload.data;
    if (patch.title !== undefined) rg.guideTitle = patch.title.trim();
    if (patch.slug !== undefined) rg.regionSlugHint = slugifyClient(patch.slug);
    if (patch.regionName !== undefined) rg.regionName = patch.regionName.trim();
    if (patch.summary !== undefined) rg.blurb = patch.summary.trim();
  } else if (item.payload.kind === "travel_info") {
    const g = item.payload.data;
    if (patch.title !== undefined) {
      g.title = patch.title.trim();
      g.navLabel = g.title.slice(0, 60);
    }
    if (patch.slug !== undefined) g.slug = slugifyClient(patch.slug);
    if (patch.summary !== undefined) g.subtitle = patch.summary.trim();
    if (patch.heroImage !== undefined) g.heroImage = patch.heroImage.trim();
  } else if (item.payload.kind === "company_page") {
    const c = item.payload.data;
    if (patch.title !== undefined) {
      c.title = patch.title.trim();
      c.navLabel = c.title.slice(0, 60);
    }
    if (patch.slug !== undefined) c.slug = slugifyClient(patch.slug);
    if (patch.summary !== undefined) c.subtitle = patch.summary.trim();
    if (patch.heroImage !== undefined) c.heroImage = patch.heroImage.trim();
  } else if (item.payload.kind === "blog") {
    const p = item.payload.data;
    if (patch.title !== undefined) p.title = patch.title.trim();
    if (patch.slug !== undefined) p.slug = slugifyClient(patch.slug);
    if (patch.summary !== undefined) {
      p.excerpt = patch.summary.trim();
      p.subtitle = patch.summary.trim();
    }
    if (patch.category !== undefined) p.category = patch.category.trim();
    if (patch.heroImage !== undefined) p.image = patch.heroImage.trim();
  }

  item = recalculateExtractedItem(item);
  return item;
}

/**
 * One-click AI Fill Missing Fields: generates ONLY missing practical Nepal
 * trekking fields (FAQs, Packing List, SEO meta title/description/keywords,
 * tagline/highlights) — NEVER inventing prices, dates, or fake reviews.
 */
export async function polishExtractedItemWithAi(
  original: BotExtractedItem,
  languageMode: BotLanguageMode = "translate_to_en"
): Promise<{ item: BotExtractedItem; filledFields: string[] }> {
  const item = structuredClone(original);
  const filledFields: string[] = [];
  const langNote =
    languageMode === "keep_source"
      ? "Write in the same language as the existing item."
      : "Write in clean, natural English.";

  if (item.payload.kind === "trip") {
    const t = item.payload.data;
    const needsTagline = t.tagline.trim().length < 10;
    const needsHighlights = t.highlights.length < 3;
    const needsGear = t.gearList.length < 6;
    const needsFaqs = t.faqs.length < 3;
    const needsSeo =
      !t.metaTitle.trim() || !t.metaDescription.trim() || !t.focusKeyword.trim();

    if (!needsTagline && !needsHighlights && !needsGear && !needsFaqs && !needsSeo) {
      return { item: recalculateExtractedItem(item), filledFields };
    }

    const prompt = `You are KUSHAL'S BOT V5, filling ONLY missing publish-readiness fields for a Nepal Society Treks package.
${langNote}
CRITICAL RULE: NEVER invent prices, departure dates, or fake customer reviews. Only generate practical Nepal trekking details accurately matching the trip's altitude (${t.maxAltitude || "unknown"}m), duration (${t.days || "?"} days), and region (${t.regionName || t.area || "Nepal"}).

EXISTING TRIP SUMMARY:
Name: ${t.name}
Region: ${t.regionName || t.area}
Days: ${t.days} | Max Altitude: ${t.maxAltitude}m | Difficulty: ${t.difficulty}
Overview: ${t.overview.slice(0, 1600)}
Itinerary Titles: ${t.itinerary.map((d) => `${d.dayLabel}: ${d.title} (${d.altitude}m)`).join(" | ").slice(0, 1200)}

Return ONLY valid JSON with these keys:
{
  "tagline": "compelling 1-sentence hook (12-22 words)",
  "highlights": ["5 concise, authentic trail highlights"],
  "gearList": ["10 practical packing items suited to this altitude & season"],
  "faqs": [{ "question": "practical trekker question?", "answer": "accurate 2-3 sentence answer" }],
  "metaTitle": "SEO title under 60 chars ending with | Nepal Society Treks",
  "metaDescription": "SEO description 135-158 chars",
  "focusKeyword": "primary SEO keyword",
  "metaKeywords": ["5-8 relevant SEO keywords"]
}`;

    const raw = await callLlmForJson({
      prompt,
      source: { kind: "text", label: t.name, text: t.overview || t.name },
      maxOutputTokens: 6144,
    });

    if (needsTagline && asString(raw.tagline)) {
      t.tagline = asString(raw.tagline);
      filledFields.push("Tagline");
    }
    if (needsHighlights) {
      const hl = asStringArray(raw.highlights);
      if (hl.length > 0) {
        t.highlights = Array.from(new Set([...t.highlights, ...hl])).slice(0, 8);
        filledFields.push("Highlights");
      }
    }
    if (needsGear) {
      const gear = asStringArray(raw.gearList);
      if (gear.length > 0) {
        t.gearList = Array.from(new Set([...t.gearList, ...gear])).slice(0, 16);
        filledFields.push("Packing List");
      }
    }
    if (needsFaqs && Array.isArray(raw.faqs)) {
      const addedFaqs = raw.faqs
        .map((f) => {
          const obj = (f ?? {}) as Record<string, unknown>;
          return {
            question: asString(obj.question),
            answer: asString(obj.answer),
          };
        })
        .filter((f) => f.question && f.answer);
      if (addedFaqs.length > 0) {
        t.faqs = [...t.faqs, ...addedFaqs].slice(0, 8);
        filledFields.push("FAQs");
      }
    }
    if (needsSeo) {
      if (!t.metaTitle.trim() && asString(raw.metaTitle)) {
        t.metaTitle = asString(raw.metaTitle);
      }
      if (!t.metaDescription.trim() && asString(raw.metaDescription)) {
        t.metaDescription = asString(raw.metaDescription);
      }
      if (!t.focusKeyword.trim() && asString(raw.focusKeyword)) {
        t.focusKeyword = asString(raw.focusKeyword);
      }
      const kws = asStringArray(raw.metaKeywords);
      if (kws.length > 0) {
        t.metaKeywords = Array.from(new Set([...t.metaKeywords, ...kws])).slice(0, 12);
      }
      filledFields.push("SEO Metadata");
    }

    return { item: recalculateExtractedItem(item), filledFields };
  }

  // Non-trip editorial items (Travel Info / Company Page / Blog / Region Guide)
  const contentPreview =
    item.payload.kind === "travel_info"
      ? item.payload.data.content.slice(0, 2000)
      : item.payload.kind === "company_page"
        ? item.payload.data.content.slice(0, 2000)
        : item.payload.kind === "blog"
          ? item.payload.data.content.slice(0, 2000)
          : item.payload.kind === "region_guide"
            ? item.payload.data.guideContent.slice(0, 2000)
            : item.summary;

  const prompt = `You are KUSHAL'S BOT V5, completing SEO metadata and concise summary fields for a Nepal Society Treks editorial page.
${langNote}
Title: ${item.title}
Content excerpt: ${contentPreview}

Return ONLY valid JSON:
{
  "subtitle": "concise 1-sentence subtitle/excerpt",
  "metaTitle": "SEO title under 60 chars | Nepal Society Treks",
  "metaDescription": "SEO description 135-158 chars",
  "focusKeyword": "primary SEO keyword",
  "metaKeywords": ["5-7 relevant keywords"]
}`;

  const raw = await callLlmForJson({
    prompt,
    source: { kind: "text", label: item.title, text: contentPreview || item.title },
    maxOutputTokens: 2048,
  });

  if (item.payload.kind === "travel_info") {
    const g = item.payload.data;
    if (!g.subtitle && asString(raw.subtitle)) {
      g.subtitle = asString(raw.subtitle);
      filledFields.push("Subtitle");
    }
    if (!g.metaTitle && asString(raw.metaTitle)) g.metaTitle = asString(raw.metaTitle);
    if (!g.metaDescription && asString(raw.metaDescription)) {
      g.metaDescription = asString(raw.metaDescription);
    }
    if (!g.focusKeyword && asString(raw.focusKeyword)) {
      g.focusKeyword = asString(raw.focusKeyword);
    }
    filledFields.push("SEO Metadata");
  } else if (item.payload.kind === "company_page") {
    const c = item.payload.data;
    if (!c.subtitle && asString(raw.subtitle)) {
      c.subtitle = asString(raw.subtitle);
      filledFields.push("Subtitle");
    }
    if (!c.metaTitle && asString(raw.metaTitle)) c.metaTitle = asString(raw.metaTitle);
    if (!c.metaDescription && asString(raw.metaDescription)) {
      c.metaDescription = asString(raw.metaDescription);
    }
    filledFields.push("SEO Metadata");
  } else if (item.payload.kind === "blog") {
    const p = item.payload.data;
    if (!p.excerpt && asString(raw.subtitle)) {
      p.excerpt = asString(raw.subtitle);
      filledFields.push("Excerpt");
    }
    if (!p.metaTitle && asString(raw.metaTitle)) p.metaTitle = asString(raw.metaTitle);
    if (!p.metaDescription && asString(raw.metaDescription)) {
      p.metaDescription = asString(raw.metaDescription);
    }
    if (!p.focusKeyword && asString(raw.focusKeyword)) {
      p.focusKeyword = asString(raw.focusKeyword);
    }
    const kws = asStringArray(raw.metaKeywords);
    if (kws.length > 0) {
      p.metaKeywords = Array.from(new Set([...p.metaKeywords, ...kws])).slice(0, 12);
    }
    filledFields.push("SEO Metadata");
  } else if (item.payload.kind === "region_guide") {
    const rg = item.payload.data;
    if (rg.blurb.length < 30 && asString(raw.subtitle)) {
      rg.blurb = asString(raw.subtitle);
      filledFields.push("Region Blurb");
    }
  }

  return { item: recalculateExtractedItem(item), filledFields };
}
