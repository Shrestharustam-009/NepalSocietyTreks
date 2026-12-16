import "server-only";
import { slugifyClient } from "@/lib/admin-presets";
import { USD_EXCHANGE_RATE } from "@/lib/booking";
import {
  getEffectiveBotSecrets,
  type BotLanguageMode,
} from "@/lib/trip-import/botConfig";
import {
  buildGeminiGenerateRequest,
  isVertexExpressApiKey,
  normalizeGeminiModelId,
} from "@/lib/trip-import/geminiModels";
import {
  BOT_TONE_PRESETS,
  type BotToneId,
} from "@/lib/trip-import/botTonePresets";
import type {
  BotExtractedItem,
  BotImportMode,
  BotSkippedSection,
  BotTargetType,
  ParsedCompanyPagePayload,
  ParsedRegionGuidePayload,
  ParsedSiteFaqItem,
} from "@/lib/trip-import/botTypes";
import {
  splitIntoLogicalChunks,
  type ExtractedBundleResult,
  type ExtractedSource,
} from "@/lib/trip-import/extractSource";
import {
  computeDocReadiness,
  runNepalTripFactCheck,
  type ReadinessCheckItem,
} from "@/lib/trip-import/factChecker";
import {
  deleteGeminiUploadedFile,
  uploadPdfToGeminiFilesApi,
  type GeminiUploadedFile,
} from "@/lib/trip-import/geminiFilesApi";
import {
  autoLinkMediaAndGuides,
  pickBestImageForText,
} from "@/lib/trip-import/mediaAndGuideLinker";
import {
  DEPARTURE_STATUSES,
  SECTION_PLACEMENTS,
  SECTION_STYLES,
  SERVICE_ICONS,
  type ParsedCustomSection,
  type ParsedDeparture,
  type ParsedFaq,
  type ParsedItineraryDay,
  type ParsedPriceTier,
  type ParsedReview,
  type ParsedServiceGroup,
  type ParsedTrip,
} from "@/lib/trip-import/parseTaggedTrip";

const GEMINI_FILES_API_THRESHOLD_BYTES = 8 * 1024 * 1024; // Stream PDFs > 8 MB via Files API

export interface BotExtractionResult {
  trip: ParsedTrip;
  reviewFlags: string[];
  missingRequired: string[];
  warnings: string[];
  linkedGuidesCount: number;
  linkedImagesCount: number;
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
}

export interface GuideExtractionResult {
  guide: {
    title: string;
    slug: string;
    navLabel: string;
    subtitle: string;
    location: string;
    content: string;
    focusKeyword: string;
    metaTitle: string;
    metaDescription: string;
    heroImage: string;
  };
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
  missingRequired: string[];
  reviewFlags: string[];
  warnings: string[];
  linkedImagesCount: number;
}

export interface JournalExtractionResult {
  post: {
    title: string;
    slug: string;
    subtitle: string;
    excerpt: string;
    content: string;
    category: string;
    tags: string[];
    readingTimeMin: number;
    metaTitle: string;
    metaDescription: string;
    metaKeywords: string[];
    focusKeyword: string;
    image: string;
  };
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
  missingRequired: string[];
  reviewFlags: string[];
  warnings: string[];
  linkedImagesCount: number;
}

export interface SmartBundleExtractionResult {
  outlineSummary: string;
  extractedItems: BotExtractedItem[];
  skippedSections: BotSkippedSection[];
  warnings: string[];
}

function asString(val: unknown): string {
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" && Number.isFinite(val)) return String(val);
  return "";
}

function asIntString(val: unknown): string {
  const s = asString(val).replace(/,/g, "");
  const m = s.match(/\d+/);
  return m ? m[0] : "";
}

function asDecimalString(val: unknown): string {
  const s = asString(val).replace(/,/g, "");
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? m[0] : "";
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Normalizes LLM output into clean, safe Markdown compatible with
 * Nepal Society Treks' `renderBlogMarkdown` renderer (used by `/blog/[slug]`,
 * `/travel-info/[slug]`, `/company/[slug]`, and region trail guides).
 */
export function normalizeToSafeMarkdown(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n\n## $1\n\n")
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n\n## $1\n\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n\n### $1\n\n")
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, "\n\n> $1\n\n")
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|ul|ol|section|article)>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeDifficulty(raw: string): string {
  const lower = raw.toLowerCase();
  if (!lower) return "Moderate";
  if (lower.includes("extreme")) return "Extreme";
  if (
    lower.includes("strenuous") ||
    lower.includes("hard") ||
    lower.includes("demanding") ||
    lower.includes("difficile") ||
    lower.includes("engagé")
  ) {
    return "Strenuous";
  }
  if (lower.includes("challenging") || lower.includes("soutenu")) {
    return "Challenging";
  }
  if (
    lower.includes("easy") ||
    lower.includes("facile") ||
    lower.includes("cultural") ||
    lower.includes("beginner")
  ) {
    return "Easy";
  }
  if (lower.includes("moderate") || lower.includes("modéré")) return "Moderate";
  return raw;
}

function resolveToneInstruction(toneId: BotToneId, customTone?: string): string {
  const preset = BOT_TONE_PRESETS.find((t) => t.id === toneId);
  if (toneId === "custom" && customTone?.trim()) {
    return customTone.trim();
  }
  return preset?.instruction || BOT_TONE_PRESETS[0]!.instruction;
}

function resolveLanguageInstruction(mode?: BotLanguageMode): string {
  if (mode === "keep_source") {
    return "LANGUAGE RULE: Keep ALL extracted text, headings, itineraries, and metadata in the EXACT original language of the source document (e.g., if French, write clean natural French).";
  }
  return "LANGUAGE RULE: Translate and normalize ALL extracted text, titles, itineraries, FAQs, guides, and SEO metadata into clean, natural English — even if the source brochure is in French, Nepali, or Chinese — so Nepal Society Treks' built-in FR/EN/NE/ZH translation switcher translates consistently across all languages without double-translation artifacts.";
}

function tryParseJsonObject(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .replace(/^\s*```(?:json)?\s*\n?/i, "")
    .replace(/\n?\s*```\s*$/i, "")
    .replace(/,\s*([}\]])/g, "$1")
    .trim();
  if (!cleaned) return null;
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<
          string,
          unknown
        >;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Shared resilient LLM JSON caller supporting:
 * - Encrypted DB-configured API keys (via BotConfig) + `.env` fallback
 * - Automatic Gemini Files API streaming for large PDFs (> 8 MB up to 50 MB)
 * - Reusable pre-uploaded Gemini fileUri across Pass 1 + Pass 2
 * - Transient retry & Gemini model failover chain + optional OpenAI failover
 */
export async function callLlmForJson(params: {
  prompt: string;
  source: ExtractedSource;
  maxOutputTokens?: number;
  preUploadedPdf?: GeminiUploadedFile;
}): Promise<Record<string, unknown>> {
  const secrets = await getEffectiveBotSecrets();
  const geminiKey = secrets.geminiApiKey;
  const openaiKey = secrets.openaiApiKey;

  if (!geminiKey && !(openaiKey && params.source.kind === "text")) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Open API Keys & Settings in KUSHAL'S BOT Studio (or add GEMINI_API_KEY in .env) to run extractions."
    );
  }

  const maxOutputTokens = params.maxOutputTokens ?? 16384;
  let lastError = "Extraction failed";
  let ephemeralUpload: GeminiUploadedFile | null = null;

  try {
    if (geminiKey) {
      const isVertexExpress = isVertexExpressApiKey(geminiKey);
      const primaryModel =
        normalizeGeminiModelId(secrets.geminiModel || "") || "gemini-2.5-flash";
      const modelChain = Array.from(
        new Set([
          primaryModel,
          "gemini-2.5-flash",
          "gemini-2.5-flash-lite",
          "gemini-2.0-flash",
        ])
      );

      const parts: Array<Record<string, unknown>> = [{ text: params.prompt }];

      if (params.source.kind === "pdf") {
        if (params.preUploadedPdf && !isVertexExpress) {
          parts.push({
            fileData: {
              mimeType: params.preUploadedPdf.mimeType,
              fileUri: params.preUploadedPdf.fileUri,
            },
          });
        } else {
          const byteLen =
            params.source.byteLength ??
            params.source.buffer?.length ??
            Math.floor((params.source.base64.length * 3) / 4);

          if (!isVertexExpress && byteLen > GEMINI_FILES_API_THRESHOLD_BYTES) {
            const pdfBuf =
              params.source.buffer ?? Buffer.from(params.source.base64, "base64");
            ephemeralUpload = await uploadPdfToGeminiFilesApi({
              buffer: pdfBuf,
              filename: params.source.filename,
              apiKey: geminiKey,
            });
            parts.push({
              fileData: {
                mimeType: ephemeralUpload.mimeType,
                fileUri: ephemeralUpload.fileUri,
              },
            });
          } else {
            if (isVertexExpress && byteLen > 20 * 1024 * 1024) {
              throw new Error(
                "PDF exceeds Vertex AI Express 20 MB inline limit. Split the PDF, convert to DOCX, or use a Google AI Studio key (AIza...) for up to 50 MB PDF streaming."
              );
            }
            const b64 =
              params.source.base64 ||
              (params.source.buffer ? params.source.buffer.toString("base64") : "");
            parts.push({
              inlineData: {
                mimeType: "application/pdf",
                data: b64,
              },
            });
          }
        }
      } else {
        parts.push({
          text: `\n\nSOURCE DOCUMENT (${params.source.label}):\n${params.source.text}`,
        });
      }

      const requestBody = JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens,
          responseMimeType: "application/json",
        },
      });

      const waitMs = [1500, 3000, 5000];

      for (let i = 0; i < modelChain.length; i++) {
        const candidateModel = modelChain[i]!;
        const reqMeta = buildGeminiGenerateRequest(candidateModel, geminiKey);

        for (let retry = 0; retry < 2; retry++) {
          try {
            const attempt = await fetch(reqMeta.endpoint, {
              method: "POST",
              headers: reqMeta.headers,
              body: requestBody,
              signal: AbortSignal.timeout(120000),
            });

            if (!attempt.ok) {
              const errText = await attempt.text().catch(() => "");
              lastError = `Gemini API error (${candidateModel}, HTTP ${attempt.status}): ${
                errText.slice(0, 220) || "Request failed"
              }`;

              const isTransient =
                attempt.status === 429 ||
                attempt.status === 500 ||
                attempt.status === 502 ||
                attempt.status === 503 ||
                attempt.status === 504;

              if (!isTransient && attempt.status !== 404) {
                throw new Error(lastError);
              }
              if (isTransient && retry === 0) {
                await new Promise((r) => setTimeout(r, waitMs[i] ?? 2000));
                continue;
              }
              break;
            }

            const data = (await attempt.json()) as {
              candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> };
              }>;
            };
            const rawJsonText =
              data.candidates?.[0]?.content?.parts
                ?.map((p) => p.text ?? "")
                .join("")
                .trim() || "";

            const parsed = tryParseJsonObject(rawJsonText);
            if (parsed) return parsed;

            lastError = `Model ${candidateModel} returned incomplete JSON.`;
            if (retry === 0) {
              await new Promise((r) => setTimeout(r, 1200));
            }
          } catch (err) {
            if (
              err instanceof Error &&
              err.message.startsWith("Gemini API error") &&
              !/429|500|502|503|504|404/.test(err.message)
            ) {
              throw err;
            }
            lastError =
              err instanceof Error
                ? err.message
                : "Network error calling Gemini API";
            if (retry === 0) {
              await new Promise((r) => setTimeout(r, waitMs[i] ?? 2000));
            }
          }
        }
      }
    }

    // Optional OpenAI secondary failover for text sources
    if (openaiKey && params.source.kind === "text") {
      try {
        const openaiModel = secrets.openaiModel || "gpt-4o-mini";
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: openaiModel,
            temperature: 0.2,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: params.prompt },
              {
                role: "user",
                content: `SOURCE DOCUMENT (${params.source.label}):\n${params.source.text}`,
              },
            ],
          }),
          signal: AbortSignal.timeout(100000),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = data.choices?.[0]?.message?.content ?? "";
          const parsed = tryParseJsonObject(content);
          if (parsed) return parsed;
        }
      } catch {
        // Fall through to throw primary Gemini error
      }
    }

    throw new Error(lastError);
  } finally {
    if (ephemeralUpload && geminiKey) {
      await deleteGeminiUploadedFile(ephemeralUpload.fileName, geminiKey);
    }
  }
}

function buildTripExtractionPrompt(
  toneId: BotToneId,
  customTone?: string,
  languageMode?: BotLanguageMode,
  focusHint?: string
): string {
  const toneInstruction = resolveToneInstruction(toneId, customTone);
  const langInstruction = resolveLanguageInstruction(languageMode);

  return `You are KUSHAL'S BOT, an expert Himalayan trekking & expedition data extraction assistant for Nepal Society Treks.
Extract the provided client document into a single valid JSON object representing ONE trekking/tour/expedition package.
${focusHint ? `\nSPECIFIC SECTION FOCUS: Extract ONLY the package titled/described as: "${focusHint}". Ignore other packages in the same file.\n` : ""}
TONE & VOICE INSTRUCTION:
${toneInstruction}

${langInstruction}

CRITICAL ANTI-HALLUCINATION & ACCURACY RULES:
1. NEVER invent prices, departures, reviews, distances (km), or walking hours if not present in the source. Leave unknown numeric fields as "" (empty string).
2. MULTI-CURRENCY PRICING: Extract ALL explicitly stated currencies accurately:
   - "price": NPR integer string if stated (e.g. "185000")
   - "priceUsd": USD integer string if stated (e.g. "1450")
   - "priceEur": EUR integer string if stated (e.g. "1350" from € or EUR pricing in European/French brochures!)
   - Extract group price tiers into "priceTiers" (including "priceEur" if stated in Euros).
3. If the document begins with an SEO Keyword Research table (columns "Keyword | Volume | KD"), extract keywords into "metaKeywords" and "focusKeyword", and IGNORE all Volume/KD numbers.
4. For itinerary stages:
   - NEVER compress or summarize day descriptions ("note") into a 1-sentence blurb! Preserve ALL route details, viewpoints, villages, pacing/rhythm advice, lodge notes, and Trekking tips as rich multi-paragraph text (separated by \\n\\n).
   - Use the OVERNIGHT / DESTINATION elevation for "altitude" (meters integer string, e.g. "4950").
   - If a stage is a driving day, note driving duration in "note" and "transport", do NOT invent walking hours.
   - Normalize "dayLabel" to "Day 1", "Day 2", etc.
5. For "customSections", preserve thematic trekking guide sections such as "Why Choose...", "Landscape & Culture", "Best Time / Season", "Weather & Temperature", "Permits", "Trekking Guide", "Preparation", and "Add-ons" (placement: "overview" or "know_before_you_go", style: "article" | "callout" | "note" | "warning").
6. Extract packing/equipment lists into "gearList" (used directly in the package's Packing tab!).
7. Group inclusions cleanly into "includeGroups" and exclusions into "excludeGroups" using icons from: ${SERVICE_ICONS.join(", ")}. Also provide flat arrays "includesFlat" and "excludesFlat".
8. Extract all FAQs into "faqs" and any genuine client testimonials/reviews in the document into "reviews" (never fabricate reviews).
9. Return ONLY valid JSON matching this exact shape:
{
  "name": "string",
  "slug": "string (kebab-case without leading slash)",
  "countryName": "string (e.g. Nepal)",
  "regionName": "string (e.g. Everest, Annapurna, Langtang, Manaslu, Mustang, Restricted Area)",
  "categoryNames": ["string (e.g. Trekking, Peak Climbing, Tours)"],
  "area": "string (display area e.g. Khumbu, Nepal)",
  "tagline": "string (compelling 1-sentence hook)",
  "overview": "string (2-4 clean editorial paragraphs)",
  "itineraryIntro": "string (concise logistics overview above Day 1)",
  "days": "string (integer days e.g. 14)",
  "maxAltitude": "string (integer meters e.g. 5545)",
  "difficulty": "Easy | Moderate | Challenging | Strenuous | Extreme",
  "price": "string (NPR integer if explicitly stated, else empty string)",
  "priceUsd": "string (USD integer if explicitly stated, else empty string)",
  "priceEur": "string (EUR integer if explicitly stated, else empty string)",
  "groupMax": "string (integer e.g. 12)",
  "seasonMonths": [3, 4, 5, 9, 10, 11],
  "startPoint": "string (e.g. Kathmandu)",
  "endPoint": "string (e.g. Kathmandu)",
  "highlights": ["string"],
  "gearList": ["string"],
  "includeGroups": [{ "title": "string", "icon": "guide", "subtitle": null, "items": ["string"] }],
  "excludeGroups": [{ "title": "string", "icon": "info", "subtitle": null, "items": ["string"] }],
  "includesFlat": ["string"],
  "excludesFlat": ["string"],
  "accommodationSummary": "string",
  "mealsSummary": "string",
  "transportSummary": "string",
  "weatherLocation": "string",
  "weatherLat": "string",
  "weatherLon": "string",
  "itinerary": [
    {
      "dayLabel": "Day 1",
      "title": "string",
      "altitude": "string (integer meters)",
      "note": "string (FULL multi-paragraph description preserving all details)",
      "meals": "string",
      "accommodation": "string",
      "distanceKm": "string",
      "durationHrs": "string",
      "transport": "string"
    }
  ],
  "customSections": [{ "title": "string", "content": "string", "style": "article", "placement": "know_before_you_go" }],
  "priceTiers": [{ "minGroup": "1", "maxGroup": "1", "label": "1 person", "price": "", "priceUsd": "", "priceEur": "" }],
  "departures": [{ "startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD", "status": "OPEN", "seatsTotal": "8", "priceOverride": "", "notes": "" }],
  "faqs": [{ "question": "string", "answer": "string" }],
  "reviews": [{ "authorName": "string", "authorCountry": "string", "rating": "5", "title": "string", "comment": "string", "tripDate": "string" }],
  "metaTitle": "string",
  "metaDescription": "string",
  "metaKeywords": ["string"],
  "focusKeyword": "string",
  "badge": "string",
  "reviewFlags": ["string"]
}`;
}

export async function runBotExtraction(params: {
  source: ExtractedSource;
  tone: BotToneId;
  customTone?: string;
  languageMode?: BotLanguageMode;
  usdExchangeRate?: number;
  eurExchangeRate?: number;
  autoLinkMedia?: boolean;
  autoLinkGuides?: boolean;
  embeddedImageUrls?: string[];
  focusHint?: string;
  preUploadedPdf?: GeminiUploadedFile;
}): Promise<BotExtractionResult> {
  const secrets = await getEffectiveBotSecrets();
  const rawObj = await callLlmForJson({
    prompt: buildTripExtractionPrompt(
      params.tone,
      params.customTone,
      params.languageMode ?? secrets.defaultLanguageMode,
      params.focusHint
    ),
    source: params.source,
    maxOutputTokens: 32768,
    preUploadedPdf: params.preUploadedPdf,
  });

  const usdRate =
    params.usdExchangeRate && params.usdExchangeRate > 0
      ? params.usdExchangeRate
      : USD_EXCHANGE_RATE;
  const eurRate =
    params.eurExchangeRate && params.eurExchangeRate > 0
      ? params.eurExchangeRate
      : secrets.eurExchangeRate || 145;

  const normalizeGroups = (val: unknown): ParsedServiceGroup[] => {
    if (!Array.isArray(val)) return [];
    return val
      .map((g) => {
        const obj = (g ?? {}) as Record<string, unknown>;
        const rawIcon = asString(obj.icon).toLowerCase();
        const icon = (SERVICE_ICONS as readonly string[]).includes(rawIcon)
          ? rawIcon
          : "info";
        return {
          title: asString(obj.title) || "Included Services",
          icon,
          subtitle: asString(obj.subtitle) || null,
          items: asStringArray(obj.items),
        };
      })
      .filter((g) => g.items.length > 0);
  };

  const includeGroups = normalizeGroups(rawObj.includeGroups);
  const excludeGroups = normalizeGroups(rawObj.excludeGroups);
  const dedup = (arr: string[]) => Array.from(new Set(arr.filter(Boolean)));
  const includesFlat = dedup([
    ...asStringArray(rawObj.includesFlat),
    ...includeGroups.flatMap((g) => g.items),
  ]);
  const excludesFlat = dedup([
    ...asStringArray(rawObj.excludesFlat),
    ...excludeGroups.flatMap((g) => g.items),
  ]);

  const itinerary: ParsedItineraryDay[] = Array.isArray(rawObj.itinerary)
    ? rawObj.itinerary.map((d, idx) => {
        const obj = (d ?? {}) as Record<string, unknown>;
        return {
          dayLabel: asString(obj.dayLabel) || `Day ${idx + 1}`,
          title: asString(obj.title),
          altitude: asIntString(obj.altitude),
          note: asString(obj.note),
          meals: asString(obj.meals),
          accommodation: asString(obj.accommodation),
          distanceKm: asDecimalString(obj.distanceKm),
          durationHrs: asString(obj.durationHrs),
          transport: asString(obj.transport),
        };
      })
    : [];

  const customSections: ParsedCustomSection[] = Array.isArray(rawObj.customSections)
    ? rawObj.customSections
        .map((s) => {
          const obj = (s ?? {}) as Record<string, unknown>;
          const styleRaw = asString(obj.style).toLowerCase();
          const style = (SECTION_STYLES as readonly string[]).includes(styleRaw)
            ? styleRaw
            : "article";
          const placementRaw = asString(obj.placement).toLowerCase();
          const placement = (SECTION_PLACEMENTS as readonly string[]).includes(
            placementRaw
          )
            ? placementRaw
            : "know_before_you_go";
          return {
            title: asString(obj.title),
            content: normalizeToSafeMarkdown(asString(obj.content)),
            style,
            placement,
          };
        })
        .filter((s) => s.title || s.content)
    : [];

  const priceTiers: ParsedPriceTier[] = Array.isArray(rawObj.priceTiers)
    ? rawObj.priceTiers
        .map((t) => {
          const obj = (t ?? {}) as Record<string, unknown>;
          const priceUsd = asIntString(obj.priceUsd);
          const priceEur = asIntString(obj.priceEur);
          let price = asIntString(obj.price);
          if (!price && priceUsd) {
            price = String(Math.round(Number(priceUsd) * usdRate));
          } else if (!price && priceEur) {
            price = String(Math.round(Number(priceEur) * eurRate));
          }
          return {
            minGroup: asIntString(obj.minGroup) || "1",
            maxGroup: asIntString(obj.maxGroup) || "1",
            label: asString(obj.label),
            price,
            priceUsd,
            ...(priceEur ? { priceEur } : {}),
          };
        })
        .filter((t) => t.price)
    : [];

  const departures: ParsedDeparture[] = Array.isArray(rawObj.departures)
    ? rawObj.departures
        .map((d) => {
          const obj = (d ?? {}) as Record<string, unknown>;
          const stRaw = asString(obj.status).toUpperCase();
          const status = (DEPARTURE_STATUSES as readonly string[]).includes(stRaw)
            ? stRaw
            : "OPEN";
          return {
            startDate: asString(obj.startDate),
            endDate: asString(obj.endDate),
            status,
            seatsTotal: asIntString(obj.seatsTotal) || "8",
            priceOverride: asIntString(obj.priceOverride),
            notes: asString(obj.notes),
          };
        })
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.startDate))
    : [];

  const faqs: ParsedFaq[] = Array.isArray(rawObj.faqs)
    ? rawObj.faqs
        .map((f) => {
          const obj = (f ?? {}) as Record<string, unknown>;
          return {
            question: asString(obj.question),
            answer: asString(obj.answer),
          };
        })
        .filter((f) => f.question && f.answer)
    : [];

  const reviews: ParsedReview[] = Array.isArray(rawObj.reviews)
    ? rawObj.reviews
        .map((r) => {
          const obj = (r ?? {}) as Record<string, unknown>;
          return {
            authorName: asString(obj.authorName),
            authorCountry: asString(obj.authorCountry),
            rating: asIntString(obj.rating) || "5",
            title: asString(obj.title),
            comment: asString(obj.comment),
            tripDate: asString(obj.tripDate),
          };
        })
        .filter((r) => r.authorName && r.comment)
    : [];

  const seasonMonths = Array.isArray(rawObj.seasonMonths)
    ? Array.from(
        new Set(
          rawObj.seasonMonths
            .map((m) => Number(m))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12)
        )
      )
    : [];

  const name = asString(rawObj.name);
  const rawSlug = asString(rawObj.slug).replace(/^\/+/, "");
  const slug = rawSlug ? slugifyClient(rawSlug) : slugifyClient(name);

  const explicitNpr = asIntString(rawObj.price);
  const priceUsd = asIntString(rawObj.priceUsd);
  const priceEur = asIntString(rawObj.priceEur);

  let price = explicitNpr;
  const extraWarnings: string[] = [];
  if (!price && priceEur) {
    price = String(Math.round(Number(priceEur) * eurRate));
    extraWarnings.push(
      `Estimated NPR price (${Number(price).toLocaleString("en-US")}) from EUR €${priceEur} @ ${eurRate} — verify before publishing.`
    );
  } else if (!price && priceUsd) {
    price = String(Math.round(Number(priceUsd) * usdRate));
    extraWarnings.push(
      `Estimated NPR price (${Number(price).toLocaleString("en-US")}) from USD $${priceUsd} @ ${usdRate} — verify before publishing.`
    );
  }

  // Choose optimal currency display mode based on currencies present in source doc
  const explicitCurrencies = [
    explicitNpr ? "NPR" : null,
    priceUsd ? "USD" : null,
    priceEur ? "EUR" : null,
  ].filter(Boolean) as Array<"NPR" | "USD" | "EUR">;

  let priceCurrencyDisplay: "NPR" | "USD" | "EUR" | "ALL" = "NPR";
  if (explicitCurrencies.length >= 2) {
    priceCurrencyDisplay = "ALL";
  } else if (priceEur && !explicitNpr && !priceUsd) {
    priceCurrencyDisplay = "EUR";
  } else if (priceUsd && !explicitNpr && !priceEur) {
    priceCurrencyDisplay = "USD";
  }

  const baseTrip: ParsedTrip = {
    name,
    slug,
    countryName: asString(rawObj.countryName) || "Nepal",
    regionName: asString(rawObj.regionName),
    categoryNames: asStringArray(rawObj.categoryNames),
    area: asString(rawObj.area),
    tagline: asString(rawObj.tagline),
    overview: asString(rawObj.overview),
    itineraryIntro: asString(rawObj.itineraryIntro),
    days:
      asIntString(rawObj.days) ||
      (itinerary.length > 0 ? String(itinerary.length) : ""),
    maxAltitude: asIntString(rawObj.maxAltitude),
    difficulty: normalizeDifficulty(asString(rawObj.difficulty)),
    price,
    priceUsd,
    priceEur,
    priceCurrencyDisplay,
    groupMax: asIntString(rawObj.groupMax) || "12",
    seasonMonths: seasonMonths.length > 0 ? seasonMonths : [3, 4, 5, 9, 10, 11],
    startPoint: asString(rawObj.startPoint) || "Kathmandu",
    endPoint: asString(rawObj.endPoint) || "Kathmandu",
    highlights: asStringArray(rawObj.highlights),
    gearList: asStringArray(rawObj.gearList),
    includeGroups,
    excludeGroups,
    includesFlat,
    excludesFlat,
    accommodationSummary: asString(rawObj.accommodationSummary),
    mealsSummary: asString(rawObj.mealsSummary),
    transportSummary: asString(rawObj.transportSummary),
    weatherLocation: asString(rawObj.weatherLocation),
    weatherLat: asDecimalString(rawObj.weatherLat),
    weatherLon: asDecimalString(rawObj.weatherLon),
    itinerary,
    customSections,
    priceTiers,
    departures,
    faqs,
    reviews,
    metaTitle: asString(rawObj.metaTitle),
    metaDescription: asString(rawObj.metaDescription),
    metaKeywords: asStringArray(rawObj.metaKeywords),
    focusKeyword: asString(rawObj.focusKeyword),
    badge: asString(rawObj.badge),
  };

  const embedded = params.embeddedImageUrls ?? params.source.embeddedImages ?? [];
  const { trip: enrichedTrip, linkedGuidesCount, linkedImagesCount } =
    await autoLinkMediaAndGuides(baseTrip, {
      autoLinkMedia: params.autoLinkMedia,
      autoLinkGuides: params.autoLinkGuides,
      embeddedImageUrls: embedded,
    });

  const factCheck = runNepalTripFactCheck(enrichedTrip);
  const llmFlags = asStringArray(rawObj.reviewFlags);

  return {
    trip: enrichedTrip,
    reviewFlags: Array.from(new Set([...llmFlags, ...factCheck.reviewFlags])),
    missingRequired: factCheck.missingRequired,
    warnings: [
      ...(params.source.warnings ?? []),
      ...extraWarnings,
      ...factCheck.warnings,
    ],
    linkedGuidesCount,
    linkedImagesCount,
    readinessScore: factCheck.readinessScore,
    readinessChecks: factCheck.readinessChecks,
  };
}

export async function runGuideBotExtraction(params: {
  source: ExtractedSource;
  tone: BotToneId;
  customTone?: string;
  languageMode?: BotLanguageMode;
  autoLinkMedia?: boolean;
  embeddedImageUrls?: string[];
  focusHint?: string;
  preUploadedPdf?: GeminiUploadedFile;
}): Promise<GuideExtractionResult> {
  const secrets = await getEffectiveBotSecrets();
  const toneInstruction = resolveToneInstruction(params.tone, params.customTone);
  const langInstruction = resolveLanguageInstruction(
    params.languageMode ?? secrets.defaultLanguageMode
  );

  const prompt = `You are KUSHAL'S BOT, creating a structured Himalayan Travel Info Guide for Nepal Society Treks from the provided client document.
${params.focusHint ? `\nSPECIFIC SECTION FOCUS: Extract ONLY the Travel Info topic: "${params.focusHint}".\n` : ""}
TONE & VOICE INSTRUCTION:
${toneInstruction}

${langInstruction}

RULES:
- Ignore Search Volume / KD columns if an SEO keyword table exists; extract keywords into focusKeyword / metaDescription naturally.
- Format "content" as clean Markdown using ## headings, ### subheadings, concise paragraphs, - bullet lists, **bold** emphasis, and > blockquotes (NO raw HTML tags).
- Return ONLY valid JSON with this exact shape:
{
  "title": "string",
  "navLabel": "string (short 2-4 word menu label e.g. Visa & Permits)",
  "slug": "string (kebab-case without leading slash)",
  "subtitle": "string (1 concise sentence)",
  "location": "string (e.g. Nepal / Khumbu, Nepal)",
  "content": "string (clean Markdown)",
  "focusKeyword": "string",
  "metaTitle": "string",
  "metaDescription": "string",
  "reviewFlags": ["string"]
}`;

  const rawObj = await callLlmForJson({
    prompt,
    source: params.source,
    maxOutputTokens: 12288,
    preUploadedPdf: params.preUploadedPdf,
  });

  const title = asString(rawObj.title) || "Untitled Travel Info Guide";
  const navLabel = asString(rawObj.navLabel) || title.slice(0, 60);
  const rawSlug = asString(rawObj.slug).replace(/^\/+/, "");
  const slug = rawSlug ? slugifyClient(rawSlug) : slugifyClient(title);
  const subtitle = asString(rawObj.subtitle);
  const location = asString(rawObj.location) || "Nepal";
  const content = normalizeToSafeMarkdown(asString(rawObj.content));
  const focusKeyword = asString(rawObj.focusKeyword);
  const metaTitle = asString(rawObj.metaTitle) || title;
  const metaDescription = asString(rawObj.metaDescription) || subtitle;

  const embedded = params.embeddedImageUrls ?? params.source.embeddedImages ?? [];
  const heroImage =
    params.autoLinkMedia !== false
      ? await pickBestImageForText(
          `${title} ${location} ${focusKeyword}`,
          "/images/trips/kathmandu.jpg",
          { folder: "trips", labelSlug: slug, embeddedImageUrls: embedded }
        )
      : "/images/trips/kathmandu.jpg";

  const { readinessScore, readinessChecks } = computeDocReadiness({
    title,
    content,
    metaTitle,
    metaDescription,
    focusKeyword,
    image: heroImage,
  });

  const missingRequired: string[] = [];
  if (!title || title.length < 4) missingRequired.push("Guide title");
  if (content.trim().length < 100) missingRequired.push("Guide body content");

  return {
    guide: {
      title,
      navLabel,
      slug,
      subtitle,
      location,
      content,
      focusKeyword,
      metaTitle,
      metaDescription,
      heroImage,
    },
    readinessScore,
    readinessChecks,
    missingRequired,
    reviewFlags: asStringArray(rawObj.reviewFlags),
    warnings: [...(params.source.warnings ?? [])],
    linkedImagesCount: params.autoLinkMedia !== false ? 1 : 0,
  };
}

export async function runJournalBotExtraction(params: {
  source: ExtractedSource;
  tone: BotToneId;
  customTone?: string;
  languageMode?: BotLanguageMode;
  autoLinkMedia?: boolean;
  embeddedImageUrls?: string[];
  focusHint?: string;
  preUploadedPdf?: GeminiUploadedFile;
}): Promise<JournalExtractionResult> {
  const secrets = await getEffectiveBotSecrets();
  const toneInstruction = resolveToneInstruction(params.tone, params.customTone);
  const langInstruction = resolveLanguageInstruction(
    params.languageMode ?? secrets.defaultLanguageMode
  );

  const prompt = `You are KUSHAL'S BOT, creating a Himalayan Field Journal / Blog article for Nepal Society Treks from the provided client document.
${params.focusHint ? `\nSPECIFIC SECTION FOCUS: Extract ONLY the article/story titled: "${params.focusHint}".\n` : ""}
TONE & VOICE INSTRUCTION:
${toneInstruction}

${langInstruction}

RULES:
- Include practical FAQ-style ### headings ending with "?" where natural so AEO answer extraction works well.
- Ignore Search Volume / KD numbers if an SEO table is present; capture keywords in metaKeywords & focusKeyword.
- Format "content" as clean Markdown using ## headings, ### subheadings, concise paragraphs, - bullet lists, **bold** emphasis, and > blockquotes (NO raw HTML tags).
- Return ONLY valid JSON matching:
{
  "title": "string",
  "slug": "string (kebab-case without leading slash)",
  "subtitle": "string",
  "excerpt": "string (2-3 sentence summary)",
  "content": "string (clean Markdown)",
  "category": "string (e.g. Trail Dispatch, Gear & Preparation, Altitude & Safety, Culture)",
  "tags": ["string"],
  "readingTimeMin": 6,
  "metaTitle": "string",
  "metaDescription": "string",
  "metaKeywords": ["string"],
  "focusKeyword": "string",
  "reviewFlags": ["string"]
}`;

  const rawObj = await callLlmForJson({
    prompt,
    source: params.source,
    maxOutputTokens: 12288,
    preUploadedPdf: params.preUploadedPdf,
  });

  const title = asString(rawObj.title) || "Untitled Blog Article";
  const rawSlug = asString(rawObj.slug).replace(/^\/+/, "");
  const slug = rawSlug ? slugifyClient(rawSlug) : slugifyClient(title);
  const subtitle = asString(rawObj.subtitle);
  const excerpt = asString(rawObj.excerpt) || subtitle;
  const content = normalizeToSafeMarkdown(asString(rawObj.content));
  const category = asString(rawObj.category) || "Field Dispatch";
  const tags = asStringArray(rawObj.tags);
  const readingTimeMin = Math.max(
    2,
    Math.min(25, Number(asIntString(rawObj.readingTimeMin)) || 5)
  );
  const focusKeyword = asString(rawObj.focusKeyword);
  const metaKeywords = asStringArray(rawObj.metaKeywords);
  const metaTitle = asString(rawObj.metaTitle) || title;
  const metaDescription = asString(rawObj.metaDescription) || excerpt;

  const embedded = params.embeddedImageUrls ?? params.source.embeddedImages ?? [];
  const image =
    params.autoLinkMedia !== false
      ? await pickBestImageForText(
          `${title} ${category} ${tags.join(" ")} ${focusKeyword}`,
          "/images/trips/everest.jpg",
          { folder: "blog", labelSlug: slug, embeddedImageUrls: embedded }
        )
      : "/images/trips/everest.jpg";

  const { readinessScore, readinessChecks } = computeDocReadiness({
    title,
    content,
    metaTitle,
    metaDescription,
    focusKeyword,
    image,
  });

  const missingRequired: string[] = [];
  if (!title || title.length < 4) missingRequired.push("Article title");
  if (content.trim().length < 100) missingRequired.push("Article content");

  return {
    post: {
      title,
      slug,
      subtitle,
      excerpt,
      content,
      category,
      tags,
      readingTimeMin,
      metaTitle,
      metaDescription,
      metaKeywords,
      focusKeyword,
      image,
    },
    readinessScore,
    readinessChecks,
    missingRequired,
    reviewFlags: asStringArray(rawObj.reviewFlags),
    warnings: [...(params.source.warnings ?? [])],
    linkedImagesCount: params.autoLinkMedia !== false ? 1 : 0,
  };
}

export async function runRegionGuideExtraction(params: {
  source: ExtractedSource;
  tone: BotToneId;
  customTone?: string;
  languageMode?: BotLanguageMode;
  focusHint?: string;
  preUploadedPdf?: GeminiUploadedFile;
}): Promise<{
  guide: ParsedRegionGuidePayload;
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
  reviewFlags: string[];
}> {
  const secrets = await getEffectiveBotSecrets();
  const toneInstruction = resolveToneInstruction(params.tone, params.customTone);
  const langInstruction = resolveLanguageInstruction(
    params.languageMode ?? secrets.defaultLanguageMode
  );

  const prompt = `You are KUSHAL'S BOT, creating an in-depth Trekking Region Trail Guide for Nepal Society Treks (displayed below the packages grid on a Region page such as /destinations/region/everest or /destinations/region/annapurna).
${params.focusHint ? `\nSPECIFIC SECTION FOCUS: Extract ONLY the regional overview for: "${params.focusHint}".\n` : ""}
TONE & VOICE INSTRUCTION:
${toneInstruction}

${langInstruction}

RULES:
- Format "guideContent" as clean, well-structured Markdown using ## headings, ### subheadings, concise paragraphs, - bullet lists, **bold** emphasis, and > blockquotes (NO raw HTML).
- Return ONLY valid JSON:
{
  "regionName": "string (e.g. Everest Region, Annapurna Region, Langtang Region, Restricted Area Trekking)",
  "regionSlugHint": "string (e.g. everest, annapurna, langtang, restricted-area)",
  "guideTitle": "string (compelling editorial headline e.g. Complete Guide to Trekking in the Everest Region)",
  "blurb": "string (2-sentence summary of the region)",
  "guideContent": "string (clean long-form Markdown editorial guide)",
  "reviewFlags": ["string"]
}`;

  const rawObj = await callLlmForJson({
    prompt,
    source: params.source,
    maxOutputTokens: 12288,
    preUploadedPdf: params.preUploadedPdf,
  });

  const regionName = asString(rawObj.regionName) || params.focusHint || "Nepal Region";
  const regionSlugHint =
    slugifyClient(asString(rawObj.regionSlugHint) || regionName) || "everest";
  const guideTitle = asString(rawObj.guideTitle) || `${regionName} Trekking Guide`;
  const blurb = asString(rawObj.blurb);
  const guideContent = normalizeToSafeMarkdown(asString(rawObj.guideContent));

  const checks: ReadinessCheckItem[] = [
    { label: "Region Identified", passed: regionName.length >= 3 },
    { label: "Guide Headline", passed: guideTitle.length >= 6 },
    { label: "Editorial Body (300+ chars)", passed: guideContent.length >= 300 },
    { label: "Region Summary Blurb", passed: blurb.length >= 30 },
  ];
  const passed = checks.filter((c) => c.passed).length;
  const readinessScore = Math.round((passed / checks.length) * 100);

  return {
    guide: {
      regionName,
      regionSlugHint,
      guideTitle,
      blurb,
      guideContent,
    },
    readinessScore,
    readinessChecks: checks,
    reviewFlags: asStringArray(rawObj.reviewFlags),
  };
}

export async function runCompanyPageExtraction(params: {
  source: ExtractedSource;
  tone: BotToneId;
  customTone?: string;
  languageMode?: BotLanguageMode;
  autoLinkMedia?: boolean;
  embeddedImageUrls?: string[];
  focusHint?: string;
  preUploadedPdf?: GeminiUploadedFile;
}): Promise<{
  page: ParsedCompanyPagePayload;
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
  reviewFlags: string[];
}> {
  const secrets = await getEffectiveBotSecrets();
  const toneInstruction = resolveToneInstruction(params.tone, params.customTone);
  const langInstruction = resolveLanguageInstruction(
    params.languageMode ?? secrets.defaultLanguageMode
  );

  const prompt = `You are KUSHAL'S BOT, creating a Company / About / Responsible Travel / Safety page for Nepal Society Treks (/company/[slug]).
${params.focusHint ? `\nSPECIFIC SECTION FOCUS: Extract ONLY the company section titled: "${params.focusHint}".\n` : ""}
TONE & VOICE INSTRUCTION:
${toneInstruction}

${langInstruction}

RULES:
- Always refer to the company as "Nepal Society Treks".
- Format "content" as clean Markdown (##, ###, paragraphs, - bullets, **bold**, > quotes; NO raw HTML).
- Return ONLY valid JSON:
{
  "title": "string",
  "navLabel": "string (short 2-4 word menu label e.g. Responsible Travel)",
  "slug": "string (kebab-case)",
  "eyebrow": "string (default: Company)",
  "subtitle": "string",
  "content": "string (clean Markdown)",
  "metaTitle": "string",
  "metaDescription": "string",
  "reviewFlags": ["string"]
}`;

  const rawObj = await callLlmForJson({
    prompt,
    source: params.source,
    maxOutputTokens: 10240,
    preUploadedPdf: params.preUploadedPdf,
  });

  const title = asString(rawObj.title) || params.focusHint || "About Nepal Society Treks";
  const navLabel = asString(rawObj.navLabel) || title.slice(0, 60);
  const slug = slugifyClient(asString(rawObj.slug) || title) || `company-${Date.now()}`;
  const eyebrow = asString(rawObj.eyebrow) || "Company";
  const subtitle = asString(rawObj.subtitle);
  const content = normalizeToSafeMarkdown(asString(rawObj.content));
  const metaTitle = asString(rawObj.metaTitle) || title;
  const metaDescription = asString(rawObj.metaDescription) || subtitle;

  const embedded = params.embeddedImageUrls ?? params.source.embeddedImages ?? [];
  const heroImage =
    params.autoLinkMedia !== false
      ? await pickBestImageForText(`${title} Nepal Himalaya`, "/images/trips/everest.jpg", {
          folder: "trips",
          labelSlug: slug,
          embeddedImageUrls: embedded,
        })
      : "/images/trips/everest.jpg";

  const { readinessScore, readinessChecks } = computeDocReadiness({
    title,
    content,
    metaTitle,
    metaDescription,
    focusKeyword: navLabel,
    image: heroImage,
  });

  return {
    page: {
      title,
      navLabel,
      slug,
      eyebrow,
      subtitle,
      content,
      metaTitle,
      metaDescription,
      heroImage,
    },
    readinessScore,
    readinessChecks,
    reviewFlags: asStringArray(rawObj.reviewFlags),
  };
}

export async function runSiteFaqExtraction(params: {
  source: ExtractedSource;
  tone: BotToneId;
  customTone?: string;
  languageMode?: BotLanguageMode;
  focusHint?: string;
  preUploadedPdf?: GeminiUploadedFile;
}): Promise<{
  items: ParsedSiteFaqItem[];
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
  reviewFlags: string[];
}> {
  const secrets = await getEffectiveBotSecrets();
  const toneInstruction = resolveToneInstruction(params.tone, params.customTone);
  const langInstruction = resolveLanguageInstruction(
    params.languageMode ?? secrets.defaultLanguageMode
  );

  const prompt = `You are KUSHAL'S BOT, extracting General Trekking & Travel FAQs for Nepal Society Treks' global FAQ library.
${params.focusHint ? `\nSPECIFIC SECTION FOCUS: Extract ONLY the Q&As from: "${params.focusHint}".\n` : ""}
TONE & VOICE INSTRUCTION:
${toneInstruction}

${langInstruction}

Return ONLY valid JSON:
{
  "faqs": [
    {
      "question": "string",
      "answer": "string (clear, helpful answer)",
      "category": "string (e.g. Booking, Permits & Visas, Safety & Altitude, Packing, General)"
    }
  ],
  "reviewFlags": ["string"]
}`;

  const rawObj = await callLlmForJson({
    prompt,
    source: params.source,
    maxOutputTokens: 10240,
    preUploadedPdf: params.preUploadedPdf,
  });

  const items: ParsedSiteFaqItem[] = Array.isArray(rawObj.faqs)
    ? rawObj.faqs
        .map((f) => {
          const obj = (f ?? {}) as Record<string, unknown>;
          return {
            question: asString(obj.question),
            answer: asString(obj.answer),
            category: asString(obj.category) || "General",
          };
        })
        .filter((f) => f.question.length >= 6 && f.answer.length >= 10)
    : [];

  const checks: ReadinessCheckItem[] = [
    { label: "FAQs Extracted (2+)", passed: items.length >= 2 },
    { label: "Categorized", passed: items.every((i) => Boolean(i.category)) },
  ];
  const readinessScore = items.length >= 2 ? 100 : items.length === 1 ? 65 : 0;

  return {
    items,
    readinessScore,
    readinessChecks: checks,
    reviewFlags: asStringArray(rawObj.reviewFlags),
  };
}

interface OutlinePlanEntry {
  targetType: BotTargetType;
  title: string;
  summary: string;
  chunkIndices: number[];
}

/**
 * Pass 1 (Outline & Relevance Filter): Scans a huge PDF or chunked text catalog
 * and returns a structured routing plan + filtered-out irrelevant sections.
 */
async function runOutlineAndRelevancePass(params: {
  source: ExtractedSource;
  chunks?: Array<{ index: number; heading: string; text: string }>;
  preUploadedPdf?: GeminiUploadedFile;
  languageMode?: BotLanguageMode;
}): Promise<{
  outlineSummary: string;
  relevantItems: OutlinePlanEntry[];
  skippedSections: BotSkippedSection[];
}> {
  const isChunkedText = Boolean(params.chunks && params.chunks.length > 0);
  const digestText = isChunkedText
    ? params
        .chunks!.map(
          (c) =>
            `--- CHUNK #${c.index} (${c.heading}) [${c.text.length} chars] ---\n${c.text.slice(0, 1400)}\n`
        )
        .join("\n")
    : "";

  const prompt = `You are KUSHAL'S BOT V4 — Document Outline & Website Content Auto-Router for Nepal Society Treks.
Analyze this entire document (which may be a huge multi-trek brochure, agency catalog, French travel dossier, or single itinerary) and classify ALL sections into website-relevant targets while filtering out irrelevant material.

AVAILABLE WEBSITE TARGET TYPES:
- "trip": A distinct trekking, peak climbing, helicopter, or tour package with an itinerary/program.
- "region_guide": A long-form overview/editorial guide to a specific Nepal trekking region (Everest, Annapurna, Langtang, Manaslu, Mustang, Restricted Areas).
- "travel_info": Practical travel info guides (Nepal Visa, Permits, Altitude Sickness, Best Season, Packing Guide, Travel Insurance, Food & Lodges).
- "company_page": About the agency, team, safety standards, responsible travel, terms, or company story.
- "site_faq": A standalone general FAQ / Q&A section (NOT a single trip's specific FAQs — keep trip-specific FAQs inside that "trip").
- "blog": Narrative travel stories, dispatches, gear comparison articles, or cultural blog posts.

RELEVANCE FILTERING (PUT IN "skippedSections"):
Discard cover pages, table-of-contents pages, blank pages, legal boilerplate, internal B2B net rate/commission sheets, agency invoices, or content about unrelated non-Himalayan countries.

RULES:
- Group consecutive chunks that belong to the SAME trip/guide into ONE entry with multiple "chunkIndices" (e.g. [1, 2, 3]).
- Do NOT split a single trip's itinerary into separate trips.
- Maximum 15 relevant items per document (merge minor fragments into the main topic).
${isChunkedText ? '- Reference the exact "chunkIndices" (0-based integers) for every relevant item.' : '- Use "chunkIndices": [0] since this is a PDF analyzed natively.'}
- Return ONLY valid JSON:
{
  "outlineSummary": "string (2-3 sentence executive summary of what this document contains and what will be imported vs skipped)",
  "relevantItems": [
    {
      "targetType": "trip | region_guide | travel_info | company_page | site_faq | blog",
      "title": "string (clear title identifying this exact section/package)",
      "summary": "string (1 sentence describing what will be extracted)",
      "chunkIndices": [0]
    }
  ],
  "skippedSections": [
    {
      "title": "string (name of ignored section/page)",
      "reason": "string (why it was filtered out)"
    }
  ]
}`;

  const outlineSource: ExtractedSource = isChunkedText
    ? {
        kind: "text",
        label: params.source.kind === "text" ? params.source.label : params.source.filename,
        text: digestText,
      }
    : params.source;

  const rawObj = await callLlmForJson({
    prompt,
    source: outlineSource,
    maxOutputTokens: 8192,
    preUploadedPdf: isChunkedText ? undefined : params.preUploadedPdf,
  });

  const validTypes = new Set<BotTargetType>([
    "trip",
    "region_guide",
    "travel_info",
    "company_page",
    "site_faq",
    "blog",
  ]);

  const relevantItems: OutlinePlanEntry[] = Array.isArray(rawObj.relevantItems)
    ? rawObj.relevantItems
        .map((r) => {
          const obj = (r ?? {}) as Record<string, unknown>;
          const rawType = asString(obj.targetType).toLowerCase() as BotTargetType;
          const targetType: BotTargetType = validTypes.has(rawType) ? rawType : "trip";
          const indices = Array.isArray(obj.chunkIndices)
            ? obj.chunkIndices
                .map((n) => Number(n))
                .filter((n) => Number.isInteger(n) && n >= 0)
            : [0];
          return {
            targetType,
            title: asString(obj.title) || "Extracted Section",
            summary: asString(obj.summary),
            chunkIndices: indices.length > 0 ? indices : [0],
          };
        })
        .slice(0, 15)
    : [];

  const skippedSections: BotSkippedSection[] = Array.isArray(rawObj.skippedSections)
    ? rawObj.skippedSections
        .map((s) => {
          const obj = (s ?? {}) as Record<string, unknown>;
          return {
            title: asString(obj.title) || "Ignored section",
            reason: asString(obj.reason) || "Not relevant to public website content.",
            sourceFile:
              params.source.kind === "text" ? params.source.label : params.source.filename,
          };
        })
        .filter((s) => Boolean(s.title))
    : [];

  return {
    outlineSummary: asString(rawObj.outlineSummary),
    relevantItems,
    skippedSections,
  };
}

/**
 * Full V4 Orchestrator: Handles single docs, huge 50 MB PDFs (via Gemini Files API),
 * huge 100+ page DOCX/TXT/MD catalogs (via Pass 1 Outline + chunking), and 200 MB ZIP
 * packs — producing a complete Preview & Routing Plan with live progress updates.
 */
export async function runSmartBundleExtraction(params: {
  bundle: ExtractedBundleResult;
  mode: BotImportMode;
  tone: BotToneId;
  customTone?: string;
  languageMode: BotLanguageMode;
  usdExchangeRate?: number;
  eurExchangeRate?: number;
  autoLinkMedia: boolean;
  autoLinkGuides: boolean;
  onProgress?: (update: {
    status: "OUTLINING" | "PROCESSING";
    progressPercent: number;
    currentStep: string;
    totalSections?: number;
    processedSections?: number;
  }) => Promise<void> | void;
}): Promise<SmartBundleExtractionResult> {
  const secrets = await getEffectiveBotSecrets();
  const extractedItems: BotExtractedItem[] = [];
  const skippedSections: BotSkippedSection[] = params.bundle.skippedFiles.map((f) => ({
    title: f.title,
    reason: f.reason,
  }));
  const warnings: string[] = [...params.bundle.warnings];
  const outlineSummaries: string[] = [];

  // Build extraction worklist across all documents in the bundle
  interface PlannedWorkItem {
    source: ExtractedSource;
    targetType: BotTargetType;
    title: string;
    summary: string;
    focusHint?: string;
    preUploadedPdf?: GeminiUploadedFile;
    embeddedImages: string[];
  }

  const worklist: PlannedWorkItem[] = [];
  const uploadedPdfsToCleanup: GeminiUploadedFile[] = [];

  try {
    await params.onProgress?.({
      status: "OUTLINING",
      progressPercent: 12,
      currentStep: `Analyzing ${params.bundle.sources.length} document(s) & filtering relevant sections…`,
    });

    for (let sIdx = 0; sIdx < params.bundle.sources.length; sIdx++) {
      const src = params.bundle.sources[sIdx]!;
      const srcLabel = src.kind === "pdf" ? src.filename : src.label;
      const srcImages =
        src.embeddedImages && src.embeddedImages.length > 0
          ? src.embeddedImages
          : params.bundle.embeddedImages;

      // Upload large PDFs once via Gemini Files API so both Pass 1 & Pass 2 reuse the URI
      let preUploadedPdf: GeminiUploadedFile | undefined;
      if (src.kind === "pdf") {
        const byteLen =
          src.byteLength ??
          src.buffer?.length ??
          Math.floor((src.base64.length * 3) / 4);
        if (
          byteLen > GEMINI_FILES_API_THRESHOLD_BYTES &&
          secrets.geminiApiKey &&
          !isVertexExpressApiKey(secrets.geminiApiKey)
        ) {
          await params.onProgress?.({
            status: "OUTLINING",
            progressPercent: 16,
            currentStep: `Streaming large PDF "${src.filename}" (${Math.round(byteLen / (1024 * 1024))} MB) via Gemini Files API…`,
          });
          const pdfBuf = src.buffer ?? Buffer.from(src.base64, "base64");
          preUploadedPdf = await uploadPdfToGeminiFilesApi({
            buffer: pdfBuf,
            filename: src.filename,
            apiKey: secrets.geminiApiKey,
          });
          uploadedPdfsToCleanup.push(preUploadedPdf);
        }
      }

      const chunks =
        src.kind === "text" ? splitIntoLogicalChunks(src.text, 22000) : undefined;
      const isLargeText = Boolean(chunks && chunks.length > 1);
      const needsOutline =
        params.mode === "auto" ||
        isLargeText ||
        (src.kind === "pdf" && Boolean(preUploadedPdf));

      if (needsOutline) {
        await params.onProgress?.({
          status: "OUTLINING",
          progressPercent: 22,
          currentStep: `Pass 1: Building section outline & relevance filter for "${srcLabel}"…`,
        });

        const outline = await runOutlineAndRelevancePass({
          source: src,
          chunks,
          preUploadedPdf,
          languageMode: params.languageMode,
        });

        if (outline.outlineSummary) {
          outlineSummaries.push(`${srcLabel}: ${outline.outlineSummary}`);
        }
        skippedSections.push(...outline.skippedSections);

        const forcedTarget: BotTargetType | null =
          params.mode === "trip"
            ? "trip"
            : params.mode === "guide"
              ? "travel_info"
              : params.mode === "journal"
                ? "blog"
                : null;

        if (outline.relevantItems.length === 0) {
          // Fallback to single item using requested mode or trip
          worklist.push({
            source: src,
            targetType: forcedTarget ?? "trip",
            title: srcLabel,
            summary: "Direct document extraction",
            preUploadedPdf,
            embeddedImages: srcImages,
          });
        } else {
          for (const planItem of outline.relevantItems) {
            const targetType = forcedTarget ?? planItem.targetType;
            let itemSource: ExtractedSource = src;
            if (src.kind === "text" && chunks && chunks.length > 1) {
              const selectedText = planItem.chunkIndices
                .map((idx) => chunks[idx]?.text ?? "")
                .filter(Boolean)
                .join("\n\n");
              itemSource = {
                kind: "text",
                label: `${srcLabel} — ${planItem.title}`,
                text: selectedText || src.text.slice(0, 45000),
                warnings: src.warnings,
                embeddedImages: srcImages,
              };
            }
            worklist.push({
              source: itemSource,
              targetType,
              title: planItem.title,
              summary: planItem.summary,
              focusHint:
                outline.relevantItems.length > 1 ? planItem.title : undefined,
              preUploadedPdf,
              embeddedImages: srcImages,
            });
          }
        }
      } else {
        const directTarget: BotTargetType =
          params.mode === "guide"
            ? "travel_info"
            : params.mode === "journal"
              ? "blog"
              : "trip";
        worklist.push({
          source: src,
          targetType: directTarget,
          title: srcLabel,
          summary: "Direct extraction",
          preUploadedPdf,
          embeddedImages: srcImages,
        });
      }
    }

    const total = Math.max(1, worklist.length);
    await params.onProgress?.({
      status: "PROCESSING",
      progressPercent: 30,
      currentStep: `Pass 2: Extracting ${worklist.length} relevant website item(s)…`,
      totalSections: total,
      processedSections: 0,
    });

    for (let i = 0; i < worklist.length; i++) {
      const work = worklist[i]!;
      const pct = Math.min(94, 30 + Math.round(((i + 0.3) / total) * 62));
      await params.onProgress?.({
        status: "PROCESSING",
        progressPercent: pct,
        currentStep: `Extracting (${i + 1}/${total}): ${work.title} → ${work.targetType.replace("_", " ")}`,
        totalSections: total,
        processedSections: i,
      });

      const itemId = `item-${i + 1}-${Date.now()}`;
      const srcLabel =
        work.source.kind === "pdf" ? work.source.filename : work.source.label;

      try {
        if (work.targetType === "trip") {
          const res = await runBotExtraction({
            source: work.source,
            tone: params.tone,
            customTone: params.customTone,
            languageMode: params.languageMode,
            usdExchangeRate: params.usdExchangeRate,
            eurExchangeRate: params.eurExchangeRate,
            autoLinkMedia: params.autoLinkMedia,
            autoLinkGuides: params.autoLinkGuides,
            embeddedImageUrls: work.embeddedImages,
            focusHint: work.focusHint,
            preUploadedPdf: work.preUploadedPdf,
          });
          extractedItems.push({
            itemId,
            targetType: "trip",
            title: res.trip.name || work.title,
            slug: res.trip.slug || slugifyClient(work.title),
            sourceLabel: srcLabel,
            summary: res.trip.tagline || work.summary,
            readinessScore: res.readinessScore,
            readinessChecks: res.readinessChecks,
            missingRequired: res.missingRequired,
            reviewFlags: res.reviewFlags,
            warnings: res.warnings,
            linkedImagesCount: res.linkedImagesCount,
            linkedGuidesCount: res.linkedGuidesCount,
            selectedByDefault: true,
            stats: {
              days: Number.parseInt(res.trip.days || "0", 10) || res.trip.itinerary.length,
              maxAltitude: Number.parseInt(res.trip.maxAltitude || "0", 10) || 0,
              priceNpr: Number.parseInt(res.trip.price || "0", 10) || 0,
              priceUsd: Number.parseInt(res.trip.priceUsd || "0", 10) || 0,
              priceEur: Number.parseInt(res.trip.priceEur || "0", 10) || 0,
              currencyDisplay: res.trip.priceCurrencyDisplay || "NPR",
              itineraryCount: res.trip.itinerary.length,
              faqCount: res.trip.faqs.length,
              reviewCount: res.trip.reviews.length,
              departureCount: res.trip.departures.length,
              regionName: res.trip.regionName || undefined,
            },
            payload: { kind: "trip", data: res.trip },
          });
        } else if (work.targetType === "region_guide") {
          const res = await runRegionGuideExtraction({
            source: work.source,
            tone: params.tone,
            customTone: params.customTone,
            languageMode: params.languageMode,
            focusHint: work.focusHint,
            preUploadedPdf: work.preUploadedPdf,
          });
          extractedItems.push({
            itemId,
            targetType: "region_guide",
            title: res.guide.guideTitle,
            slug: res.guide.regionSlugHint,
            sourceLabel: srcLabel,
            summary: res.guide.blurb || work.summary,
            readinessScore: res.readinessScore,
            readinessChecks: res.readinessChecks,
            missingRequired: [],
            reviewFlags: res.reviewFlags,
            warnings: [],
            linkedImagesCount: 0,
            linkedGuidesCount: 0,
            selectedByDefault: true,
            stats: {
              regionName: res.guide.regionName,
              wordCount: countWords(res.guide.guideContent),
            },
            payload: { kind: "region_guide", data: res.guide },
          });
        } else if (work.targetType === "travel_info") {
          const res = await runGuideBotExtraction({
            source: work.source,
            tone: params.tone,
            customTone: params.customTone,
            languageMode: params.languageMode,
            autoLinkMedia: params.autoLinkMedia,
            embeddedImageUrls: work.embeddedImages,
            focusHint: work.focusHint,
            preUploadedPdf: work.preUploadedPdf,
          });
          extractedItems.push({
            itemId,
            targetType: "travel_info",
            title: res.guide.title,
            slug: res.guide.slug,
            sourceLabel: srcLabel,
            summary: res.guide.subtitle || work.summary,
            readinessScore: res.readinessScore,
            readinessChecks: res.readinessChecks,
            missingRequired: res.missingRequired,
            reviewFlags: res.reviewFlags,
            warnings: res.warnings,
            linkedImagesCount: res.linkedImagesCount,
            linkedGuidesCount: 0,
            selectedByDefault: true,
            stats: {
              wordCount: countWords(res.guide.content),
            },
            payload: { kind: "travel_info", data: res.guide },
          });
        } else if (work.targetType === "company_page") {
          const res = await runCompanyPageExtraction({
            source: work.source,
            tone: params.tone,
            customTone: params.customTone,
            languageMode: params.languageMode,
            autoLinkMedia: params.autoLinkMedia,
            embeddedImageUrls: work.embeddedImages,
            focusHint: work.focusHint,
            preUploadedPdf: work.preUploadedPdf,
          });
          extractedItems.push({
            itemId,
            targetType: "company_page",
            title: res.page.title,
            slug: res.page.slug,
            sourceLabel: srcLabel,
            summary: res.page.subtitle || work.summary,
            readinessScore: res.readinessScore,
            readinessChecks: res.readinessChecks,
            missingRequired: [],
            reviewFlags: res.reviewFlags,
            warnings: [],
            linkedImagesCount: params.autoLinkMedia ? 1 : 0,
            linkedGuidesCount: 0,
            selectedByDefault: true,
            stats: {
              wordCount: countWords(res.page.content),
            },
            payload: { kind: "company_page", data: res.page },
          });
        } else if (work.targetType === "site_faq") {
          const res = await runSiteFaqExtraction({
            source: work.source,
            tone: params.tone,
            customTone: params.customTone,
            languageMode: params.languageMode,
            focusHint: work.focusHint,
            preUploadedPdf: work.preUploadedPdf,
          });
          if (res.items.length > 0) {
            extractedItems.push({
              itemId,
              targetType: "site_faq",
              title: `${work.title} (${res.items.length} Q&As)`,
              slug: slugifyClient(work.title) || "site-faqs",
              sourceLabel: srcLabel,
              summary: work.summary || `${res.items.length} general FAQ entries`,
              readinessScore: res.readinessScore,
              readinessChecks: res.readinessChecks,
              missingRequired: [],
              reviewFlags: res.reviewFlags,
              warnings: [],
              linkedImagesCount: 0,
              linkedGuidesCount: 0,
              selectedByDefault: true,
              stats: {
                faqCount: res.items.length,
              },
              payload: { kind: "site_faq", data: { items: res.items } },
            });
          }
        } else if (work.targetType === "blog") {
          const res = await runJournalBotExtraction({
            source: work.source,
            tone: params.tone,
            customTone: params.customTone,
            languageMode: params.languageMode,
            autoLinkMedia: params.autoLinkMedia,
            embeddedImageUrls: work.embeddedImages,
            focusHint: work.focusHint,
            preUploadedPdf: work.preUploadedPdf,
          });
          extractedItems.push({
            itemId,
            targetType: "blog",
            title: res.post.title,
            slug: res.post.slug,
            sourceLabel: srcLabel,
            summary: res.post.excerpt || work.summary,
            readinessScore: res.readinessScore,
            readinessChecks: res.readinessChecks,
            missingRequired: res.missingRequired,
            reviewFlags: res.reviewFlags,
            warnings: res.warnings,
            linkedImagesCount: res.linkedImagesCount,
            linkedGuidesCount: 0,
            selectedByDefault: true,
            stats: {
              wordCount: countWords(res.post.content),
            },
            payload: { kind: "blog", data: res.post },
          });
        }
      } catch (err) {
        warnings.push(
          `Could not extract "${work.title}": ${err instanceof Error ? err.message : "Unknown error"}`
        );
      }

      await params.onProgress?.({
        status: "PROCESSING",
        progressPercent: Math.min(96, 30 + Math.round(((i + 1) / total) * 65)),
        currentStep: `Extracted ${i + 1}/${total}: ${work.title}`,
        totalSections: total,
        processedSections: i + 1,
      });
    }

    if (extractedItems.length === 0) {
      throw new Error(
        warnings[0] ||
          "No website-relevant content could be extracted from this source."
      );
    }

    return {
      outlineSummary:
        outlineSummaries.join(" | ") ||
        `Extracted ${extractedItems.length} item(s) across ${params.bundle.sources.length} document(s).`,
      extractedItems,
      skippedSections,
      warnings,
    };
  } finally {
    if (secrets.geminiApiKey) {
      for (const f of uploadedPdfsToCleanup) {
        await deleteGeminiUploadedFile(f.fileName, secrets.geminiApiKey);
      }
    }
  }
}
