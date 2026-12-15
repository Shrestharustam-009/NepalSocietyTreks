import "server-only";

export interface PreFlightCheckResult {
  ok: boolean;
  error?: string;
  warnings: string[];
}

const REGION_KEYWORDS = [
  "everest",
  "khumbu",
  "annapurna",
  "langtang",
  "manaslu",
  "mustang",
  "dolpo",
  "kanchenjunga",
  "makalu",
  "dhaulagiri",
  "pokhara",
  "kathmandu",
  "katmandou",
  "chitwan",
  "lumbini",
  "tamang",
  "gokyo",
  "mardi",
  "poon hill",
  "pikey",
  "island peak",
  "mera peak",
  "ama dablam",
];

const TRAVEL_CONTEXT_SIGNALS = [
  // English
  "trek",
  "trail",
  "itinerary",
  "altitude",
  "kathmandu",
  "nepal",
  "himalaya",
  "mountain",
  "guide",
  "permit",
  "teahouse",
  "lodge",
  "tour",
  "expedition",
  "base camp",
  "day 1",
  "acclimatization",
  "flight",
  "jeep",
  "hotel",
  "peak",
  "valley",
  "pass",
  // French trekking & travel signals
  "randonnée",
  "randonnee",
  "itinéraire",
  "itineraire",
  "népal",
  "katmandou",
  "sommet",
  "camp de base",
  "jour 1",
  "hébergement",
  "hebergement",
  "repas",
  "permis",
  "acclimatation",
  "vallée",
  "vallee",
  "montagne",
  "voyage",
  "tarif",
  "refuge",
  "séjour",
  "sejour",
];

/**
 * Inspects raw PDF bytes for encryption, missing fonts (scanned-only PDFs),
 * and non-PDF payloads before sending anything to the LLM.
 */
export function inspectPdfBufferPreFlight(buffer: Buffer): {
  ok: boolean;
  error?: string;
  warnings?: string[];
} {
  if (buffer.length < 5 || buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return {
      ok: false,
      error: "Invalid file format: missing %PDF- binary signature.",
    };
  }

  // Scan first + last 2 MB slice on massive PDFs so memory stays low while catching encryption/fonts
  const sample =
    buffer.length > 4 * 1024 * 1024
      ? Buffer.concat([
          buffer.subarray(0, 2 * 1024 * 1024),
          buffer.subarray(buffer.length - 2 * 1024 * 1024),
        ]).toString("latin1")
      : buffer.toString("latin1");

  if (/\/Encrypt\b/.test(sample)) {
    return {
      ok: false,
      error: "PDF is password-encrypted and cannot be parsed.",
    };
  }

  const hasFont = /\/Font\b|\/Type\s*\/Font\b/.test(sample);
  const hasImage = /\/Subtype\s*\/Image\b/.test(sample);
  const warnings: string[] = [];
  if (!hasFont && hasImage) {
    // Gemini multimodal PDF reader can still OCR image-based brochures, so warn instead of hard-blocking large brochures
    warnings.push(
      "PDF appears to contain mostly scanned pages (limited embedded fonts) — Gemini vision OCR will attempt extraction; review extracted numbers carefully."
    );
  }

  return { ok: true, warnings };
}

/**
 * Checks extracted text (from DOCX, TXT, MD, or Web URL) against unrelated document
 * patterns (CVs, tax/financial statements) and checks filename vs. content
 * region mismatches. Supports both English and French travel documents.
 */
export function runPreFlightTextGuardrails(
  text: string,
  filenameOrLabel: string
): PreFlightCheckResult {
  const warnings: string[] = [];
  const lower = text.toLowerCase();

  const travelHits = TRAVEL_CONTEXT_SIGNALS.filter((kw) =>
    lower.includes(kw)
  ).length;

  const financialSignals = [
    "tax return",
    "form 1040",
    "w-2",
    "balance sheet",
    "account statement",
    "adjusted gross income",
    "taxable income",
  ].filter((kw) => lower.includes(kw));

  if (financialSignals.length >= 2 && travelHits < 2) {
    return {
      ok: false,
      error:
        "Unrelated document rejected: detected financial or tax statement content.",
      warnings,
    };
  }

  const resumeSignals = [
    "curriculum vitae",
    "work experience",
    "professional summary",
    "references available",
    "objective",
  ].filter((kw) => lower.includes(kw));

  if (resumeSignals.length >= 2 && travelHits < 2) {
    return {
      ok: false,
      error: "Unrelated document rejected: detected personal resume / CV.",
      warnings,
    };
  }

  const fileLower = filenameOrLabel.toLowerCase();
  const filenameRegions = REGION_KEYWORDS.filter((kw) =>
    fileLower.includes(kw)
  );
  for (const kw of filenameRegions) {
    if (!lower.includes(kw)) {
      warnings.push(
        `Filename mentions "${kw}", which does not appear in the extracted document text — verify you uploaded the right file.`
      );
      break;
    }
  }

  return { ok: true, warnings };
}
