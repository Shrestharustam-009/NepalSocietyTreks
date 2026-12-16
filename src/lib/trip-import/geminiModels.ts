export interface GeminiModelOption {
  id: string;
  label: string;
  group: "live" | "gemini-3" | "gemini-2.5" | "gemini-2.0";
}

export const CURATED_GEMINI_MODELS: GeminiModelOption[] = [
  // Gemini 3.5 & 3.x series
  {
    id: "gemini-3.5-pro",
    label: "gemini-3.5-pro (Next-Gen Pro)",
    group: "gemini-3",
  },
  {
    id: "gemini-3.5-flash",
    label: "gemini-3.5-flash (Next-Gen Flash)",
    group: "gemini-3",
  },
  {
    id: "gemini-3.1-pro-preview",
    label: "gemini-3.1-pro-preview",
    group: "gemini-3",
  },
  {
    id: "gemini-3.1-flash-lite-preview",
    label: "gemini-3.1-flash-lite-preview",
    group: "gemini-3",
  },
  {
    id: "gemini-3-pro-preview",
    label: "gemini-3-pro-preview",
    group: "gemini-3",
  },
  {
    id: "gemini-3-flash-preview",
    label: "gemini-3-flash-preview",
    group: "gemini-3",
  },

  // Gemini 2.5 series
  {
    id: "gemini-2.5-flash",
    label: "gemini-2.5-flash (Recommended)",
    group: "gemini-2.5",
  },
  {
    id: "gemini-2.5-pro",
    label: "gemini-2.5-pro (High Accuracy)",
    group: "gemini-2.5",
  },
  {
    id: "gemini-2.5-flash-lite",
    label: "gemini-2.5-flash-lite (Fastest)",
    group: "gemini-2.5",
  },

  // Gemini 2.0 & auto-latest aliases
  {
    id: "gemini-2.0-flash",
    label: "gemini-2.0-flash",
    group: "gemini-2.0",
  },
  {
    id: "gemini-2.0-flash-lite",
    label: "gemini-2.0-flash-lite",
    group: "gemini-2.0",
  },
  {
    id: "gemini-flash-latest",
    label: "gemini-flash-latest (Auto-Latest Flash)",
    group: "gemini-2.0",
  },
  {
    id: "gemini-pro-latest",
    label: "gemini-pro-latest (Auto-Latest Pro)",
    group: "gemini-2.0",
  },
];

export function normalizeGeminiModelId(raw: string): string {
  return raw.trim().replace(/^models\//i, "");
}

/**
 * Detects Google Cloud Vertex AI Express Mode API keys (prefix `AQ.`) vs
 * standard Google AI Studio Gemini API keys (prefix `AIza`).
 */
export function isVertexExpressApiKey(apiKey: string): boolean {
  return /^AQ\./i.test(apiKey.trim());
}

/**
 * Builds the exact `generateContent` endpoint + headers for either
 * Google Cloud Vertex AI Express Mode (`AQ.`) or Google AI Studio (`AIza`).
 */
export function buildGeminiGenerateRequest(
  modelId: string,
  apiKey: string
): { endpoint: string; headers: Record<string, string>; provider: "vertex-express" | "ai-studio" } {
  const cleanModel = normalizeGeminiModelId(modelId) || "gemini-2.5-flash";
  const cleanKey = apiKey.trim();

  if (isVertexExpressApiKey(cleanKey)) {
    return {
      provider: "vertex-express",
      endpoint: `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
        cleanModel
      )}:generateContent`,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": cleanKey,
      },
    };
  }

  return {
    provider: "ai-studio",
    endpoint: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cleanModel
    )}:generateContent?key=${encodeURIComponent(cleanKey)}`,
    headers: {
      "Content-Type": "application/json",
    },
  };
}
