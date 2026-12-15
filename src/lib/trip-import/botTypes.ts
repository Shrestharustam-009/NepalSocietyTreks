import type { ReadinessCheckItem } from "@/lib/trip-import/factChecker";
import type { ParsedTrip } from "@/lib/trip-import/parseTaggedTrip";

export type BotTargetType =
  | "trip"
  | "region_guide"
  | "travel_info"
  | "company_page"
  | "site_faq"
  | "blog";

export type BotImportMode = "auto" | "trip" | "guide" | "journal";
export type DuplicatePolicy = "update_draft" | "skip" | "create_new";
export type BotLanguageMode = "translate_to_en" | "keep_source";

export interface BotSkippedSection {
  title: string;
  reason: string;
  sourceFile?: string;
}

export interface ParsedRegionGuidePayload {
  regionSlugHint: string;
  regionName: string;
  guideTitle: string;
  guideContent: string;
  blurb: string;
}

export interface ParsedTravelInfoPayload {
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
}

export interface ParsedCompanyPagePayload {
  title: string;
  slug: string;
  navLabel: string;
  eyebrow: string;
  subtitle: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
  heroImage: string;
}

export interface ParsedSiteFaqItem {
  question: string;
  answer: string;
  category: string;
}

export interface ParsedBlogPayload {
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
}

export interface BotExtractedItem {
  itemId: string;
  targetType: BotTargetType;
  title: string;
  slug: string;
  sourceLabel: string;
  summary: string;
  readinessScore: number;
  readinessChecks: ReadinessCheckItem[];
  missingRequired: string[];
  reviewFlags: string[];
  warnings: string[];
  linkedImagesCount: number;
  linkedGuidesCount: number;
  selectedByDefault: boolean;
  stats: {
    days?: number;
    maxAltitude?: number;
    priceNpr?: number;
    priceUsd?: number;
    priceEur?: number;
    currencyDisplay?: string;
    itineraryCount?: number;
    faqCount?: number;
    reviewCount?: number;
    departureCount?: number;
    regionName?: string;
    wordCount?: number;
  };
  payload:
    | { kind: "trip"; data: ParsedTrip }
    | { kind: "region_guide"; data: ParsedRegionGuidePayload }
    | { kind: "travel_info"; data: ParsedTravelInfoPayload }
    | { kind: "company_page"; data: ParsedCompanyPagePayload }
    | { kind: "site_faq"; data: { items: ParsedSiteFaqItem[] } }
    | { kind: "blog"; data: ParsedBlogPayload };
}

export interface BotCommitResult {
  itemId: string;
  targetType: BotTargetType;
  action: "created" | "updated" | "skipped" | "error";
  recordId?: string;
  recordIds?: string[];
  published?: boolean;
  name: string;
  slug: string;
  editHref: string;
  reason?: string;
  error?: string;
}

export interface BotImportJobDTO {
  id: string;
  sourceKind: string;
  sourceName: string;
  sourceSizeBytes: number;
  mode: BotImportMode;
  tone: string;
  languageMode: BotLanguageMode;
  duplicatePolicy: DuplicatePolicy;
  autoLinkMedia: boolean;
  autoLinkGuides: boolean;
  autoCommit: boolean;
  status:
    | "QUEUED"
    | "EXTRACTING"
    | "OUTLINING"
    | "PROCESSING"
    | "READY_FOR_REVIEW"
    | "COMMITTING"
    | "COMPLETED"
    | "CANCELLED"
    | "FAILED";
  progressPercent: number;
  currentStep: string;
  totalSections: number;
  processedSections: number;
  embeddedImagesCount: number;
  outlineSummary: string | null;
  skippedSections: BotSkippedSection[];
  extractedItems: BotExtractedItem[];
  savedResults: BotCommitResult[];
  warnings: string[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}
