import "server-only";
import prisma from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/auth/crypto";
import {
  buildGeminiGenerateRequest,
  CURATED_GEMINI_MODELS,
  isVertexExpressApiKey,
  normalizeGeminiModelId,
  type GeminiModelOption,
} from "@/lib/trip-import/geminiModels";

export type KeySource = "database" | "env" | "none";
export type BotLanguageMode = "translate_to_en" | "keep_source";

export interface MaskedKeyStatus {
  configured: boolean;
  source: KeySource;
  masked: string | null;
}

export interface BotConfigPublicDTO {
  gemini: MaskedKeyStatus;
  openai: MaskedKeyStatus;
  unsplash: MaskedKeyStatus;
  pexels: MaskedKeyStatus;
  geminiModel: string;
  openaiModel: string;
  eurExchangeRate: number;
  defaultLanguageMode: BotLanguageMode;
  updatedAt: string | null;
}

export interface EffectiveBotSecrets {
  geminiApiKey: string;
  geminiModel: string;
  openaiApiKey: string;
  openaiModel: string;
  unsplashKey: string;
  pexelsKey: string;
  eurExchangeRate: number;
  defaultLanguageMode: BotLanguageMode;
}

function maskKey(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}•••••••${trimmed.slice(-4)}`;
}

function safeDecrypt(enc: string | null | undefined): string {
  if (!enc) return "";
  try {
    return decryptSecret(enc).trim();
  } catch {
    return "";
  }
}

export async function getEffectiveBotSecrets(): Promise<EffectiveBotSecrets> {
  const row = await prisma.botConfig
    .findUnique({ where: { id: "default" } })
    .catch(() => null);

  const dbGemini = safeDecrypt(row?.geminiApiKeyEnc);
  const dbOpenai = safeDecrypt(row?.openaiApiKeyEnc);
  const dbUnsplash = safeDecrypt(row?.unsplashKeyEnc);
  const dbPexels = safeDecrypt(row?.pexelsKeyEnc);

  const envGemini = process.env.GEMINI_API_KEY?.trim() || "";
  const envOpenai = process.env.OPENAI_API_KEY?.trim() || "";
  const envUnsplash = process.env.UNSPLASH_ACCESS_KEY?.trim() || "";
  const envPexels = process.env.PEXELS_API_KEY?.trim() || "";

  const langMode: BotLanguageMode =
    row?.defaultLanguageMode === "keep_source" ? "keep_source" : "translate_to_en";

  return {
    geminiApiKey: dbGemini || envGemini,
    geminiModel:
      row?.geminiModel?.trim() ||
      process.env.GEMINI_MODEL?.trim() ||
      "gemini-2.5-flash",
    openaiApiKey: dbOpenai || envOpenai,
    openaiModel:
      row?.openaiModel?.trim() ||
      process.env.OPENAI_MODEL?.trim() ||
      "gpt-4o-mini",
    unsplashKey: dbUnsplash || envUnsplash,
    pexelsKey: dbPexels || envPexels,
    eurExchangeRate:
      row?.eurExchangeRate && row.eurExchangeRate > 0 ? row.eurExchangeRate : 145.0,
    defaultLanguageMode: langMode,
  };
}

export async function getBotConfigStatus(): Promise<BotConfigPublicDTO> {
  const row = await prisma.botConfig
    .findUnique({ where: { id: "default" } })
    .catch(() => null);

  const resolveStatus = (
    encVal: string | null | undefined,
    envVal: string | undefined
  ): MaskedKeyStatus => {
    const dbPlain = safeDecrypt(encVal);
    if (dbPlain) {
      return { configured: true, source: "database", masked: maskKey(dbPlain) };
    }
    const envPlain = envVal?.trim() || "";
    if (envPlain) {
      return { configured: true, source: "env", masked: maskKey(envPlain) };
    }
    return { configured: false, source: "none", masked: null };
  };

  const langMode: BotLanguageMode =
    row?.defaultLanguageMode === "keep_source" ? "keep_source" : "translate_to_en";

  return {
    gemini: resolveStatus(row?.geminiApiKeyEnc, process.env.GEMINI_API_KEY),
    openai: resolveStatus(row?.openaiApiKeyEnc, process.env.OPENAI_API_KEY),
    unsplash: resolveStatus(row?.unsplashKeyEnc, process.env.UNSPLASH_ACCESS_KEY),
    pexels: resolveStatus(row?.pexelsKeyEnc, process.env.PEXELS_API_KEY),
    geminiModel:
      row?.geminiModel?.trim() ||
      process.env.GEMINI_MODEL?.trim() ||
      "gemini-2.5-flash",
    openaiModel:
      row?.openaiModel?.trim() ||
      process.env.OPENAI_MODEL?.trim() ||
      "gpt-4o-mini",
    eurExchangeRate:
      row?.eurExchangeRate && row.eurExchangeRate > 0 ? row.eurExchangeRate : 145.0,
    defaultLanguageMode: langMode,
    updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
  };
}

export interface UpdateBotConfigInput {
  geminiApiKey?: string;
  clearGeminiKey?: boolean;
  geminiModel?: string;
  openaiApiKey?: string;
  clearOpenAiKey?: boolean;
  openaiModel?: string;
  unsplashKey?: string;
  clearUnsplashKey?: boolean;
  pexelsKey?: string;
  clearPexelsKey?: boolean;
  eurExchangeRate?: number;
  defaultLanguageMode?: BotLanguageMode;
}

export async function saveBotConfig(
  input: UpdateBotConfigInput,
  adminUserId: string
): Promise<BotConfigPublicDTO> {
  const existing = await prisma.botConfig
    .findUnique({ where: { id: "default" } })
    .catch(() => null);

  const nextGeminiEnc = input.clearGeminiKey
    ? null
    : input.geminiApiKey?.trim()
      ? encryptSecret(input.geminiApiKey.trim())
      : existing?.geminiApiKeyEnc ?? null;

  const nextOpenAiEnc = input.clearOpenAiKey
    ? null
    : input.openaiApiKey?.trim()
      ? encryptSecret(input.openaiApiKey.trim())
      : existing?.openaiApiKeyEnc ?? null;

  const nextUnsplashEnc = input.clearUnsplashKey
    ? null
    : input.unsplashKey?.trim()
      ? encryptSecret(input.unsplashKey.trim())
      : existing?.unsplashKeyEnc ?? null;

  const nextPexelsEnc = input.clearPexelsKey
    ? null
    : input.pexelsKey?.trim()
      ? encryptSecret(input.pexelsKey.trim())
      : existing?.pexelsKeyEnc ?? null;

  const nextGeminiModel =
    normalizeGeminiModelId(input.geminiModel || "") ||
    existing?.geminiModel ||
    "gemini-2.5-flash";
  const nextOpenAiModel =
    input.openaiModel?.trim() || existing?.openaiModel || "gpt-4o-mini";
  const nextEurRate =
    typeof input.eurExchangeRate === "number" &&
    Number.isFinite(input.eurExchangeRate) &&
    input.eurExchangeRate >= 50 &&
    input.eurExchangeRate <= 500
      ? input.eurExchangeRate
      : existing?.eurExchangeRate ?? 145.0;
  const nextLangMode: BotLanguageMode =
    input.defaultLanguageMode === "keep_source" ||
    input.defaultLanguageMode === "translate_to_en"
      ? input.defaultLanguageMode
      : existing?.defaultLanguageMode === "keep_source"
        ? "keep_source"
        : "translate_to_en";

  await prisma.botConfig.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      geminiApiKeyEnc: nextGeminiEnc,
      geminiModel: nextGeminiModel,
      openaiApiKeyEnc: nextOpenAiEnc,
      openaiModel: nextOpenAiModel,
      unsplashKeyEnc: nextUnsplashEnc,
      pexelsKeyEnc: nextPexelsEnc,
      eurExchangeRate: nextEurRate,
      defaultLanguageMode: nextLangMode,
      updatedByAdminId: adminUserId,
    },
    update: {
      geminiApiKeyEnc: nextGeminiEnc,
      geminiModel: nextGeminiModel,
      openaiApiKeyEnc: nextOpenAiEnc,
      openaiModel: nextOpenAiModel,
      unsplashKeyEnc: nextUnsplashEnc,
      pexelsKeyEnc: nextPexelsEnc,
      eurExchangeRate: nextEurRate,
      defaultLanguageMode: nextLangMode,
      updatedByAdminId: adminUserId,
    },
  });

  return getBotConfigStatus();
}

export async function testGeminiApiKey(params?: {
  overrideKey?: string;
  overrideModel?: string;
}): Promise<{ ok: boolean; model: string; message: string }> {
  const secrets = await getEffectiveBotSecrets();
  const key = params?.overrideKey?.trim() || secrets.geminiApiKey;
  const model =
    normalizeGeminiModelId(params?.overrideModel || "") ||
    secrets.geminiModel ||
    "gemini-2.5-flash";

  if (!key) {
    return {
      ok: false,
      model,
      message: "No Gemini API key configured yet. Paste your key from Google AI Studio and click Save.",
    };
  }

  try {
    // Vertex AI Express Mode keys (`AQ.`) use aiplatform.googleapis.com generateContent
    if (isVertexExpressApiKey(key)) {
      const req = buildGeminiGenerateRequest(model, key);
      const res = await fetch(req.endpoint, {
        method: "POST",
        headers: req.headers,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "Reply OK" }] }],
          generationConfig: { maxOutputTokens: 8, temperature: 0 },
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        let detail = errBody.slice(0, 200);
        try {
          const parsed = JSON.parse(errBody) as { error?: { message?: string } };
          if (parsed.error?.message) detail = parsed.error.message;
        } catch {}
        return {
          ok: false,
          model,
          message: `Vertex AI Express error (HTTP ${res.status}) for "${model}": ${detail || "Check API key or choose another Gemini model."}`,
        };
      }

      return {
        ok: true,
        model,
        message: `Connected cleanly via Vertex AI Express Mode to "${model}"! Ready for extraction.`,
      };
    }

    // Standard Google AI Studio keys (`AIza...`)
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}?key=${encodeURIComponent(key)}`;
    const res = await fetch(endpoint, {
      method: "GET",
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      let detail = errBody.slice(0, 180);
      try {
        const parsed = JSON.parse(errBody) as { error?: { message?: string } };
        if (parsed.error?.message) detail = parsed.error.message;
      } catch {}
      return {
        ok: false,
        model,
        message: `Gemini AI Studio rejected the key/model (HTTP ${res.status}): ${detail || "Invalid API key or model not found."}`,
      };
    }

    const data = (await res.json()) as { displayName?: string; name?: string };
    return {
      ok: true,
      model,
      message: `Connected cleanly via Google AI Studio to ${data.displayName || model}! Ready for large PDF, DOCX, ZIP & URL extraction.`,
    };
  } catch (err) {
    return {
      ok: false,
      model,
      message:
        err instanceof Error
          ? `Connection error: ${err.message}`
          : "Unable to reach Google Gemini API.",
    };
  }
}

/**
 * Fetches live Gemini models enabled on the configured API key that support
 * `generateContent`, so new releases (Gemini 3.5, 3.x, etc.) appear immediately.
 */
export async function listAvailableGeminiModels(overrideKey?: string): Promise<{
  ok: boolean;
  models: GeminiModelOption[];
  message: string;
}> {
  const secrets = await getEffectiveBotSecrets();
  const key = overrideKey?.trim() || secrets.geminiApiKey;

  if (!key) {
    return {
      ok: false,
      models: [],
      message: "Save or enter a Gemini API key first to load live models.",
    };
  }

  if (isVertexExpressApiKey(key)) {
    return {
      ok: true,
      models: CURATED_GEMINI_MODELS.map((m) => ({ ...m, group: "live" as const })),
      message:
        "Vertex AI Express key detected — loaded curated Gemini 3.5 / 3.x / 2.5 / 2.0 models. Pick any model or enter a Custom Model ID and click Test Connection.",
    };
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(
        key
      )}`,
      { method: "GET", signal: AbortSignal.timeout(12000) }
    );

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      let detail = errBody.slice(0, 180);
      try {
        const parsed = JSON.parse(errBody) as { error?: { message?: string } };
        if (parsed.error?.message) detail = parsed.error.message;
      } catch {}
      return {
        ok: false,
        models: [],
        message: `Could not fetch models (HTTP ${res.status}): ${detail || "Check API key."}`,
      };
    }

    const data = (await res.json()) as {
      models?: Array<{
        name?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    const models: GeminiModelOption[] = (data.models ?? [])
      .filter((m) => {
        const id = normalizeGeminiModelId(m.name || "");
        const methods = m.supportedGenerationMethods ?? [];
        if (!id.startsWith("gemini-")) return false;
        if (!methods.includes("generateContent")) return false;
        if (/(embedding|imagen|tts|native-audio|aqa|robotics|computer-use)/i.test(id)) {
          return false;
        }
        return true;
      })
      .map((m) => {
        const id = normalizeGeminiModelId(m.name || "");
        const display = m.displayName?.trim();
        return {
          id,
          label: display && display.toLowerCase() !== id.toLowerCase()
            ? `${id} — ${display}`
            : id,
          group: "live" as const,
        };
      })
      .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));

    return {
      ok: true,
      models,
      message:
        models.length > 0
          ? `Loaded ${models.length} live Gemini model(s) from your API key.`
          : "No generateContent Gemini models were returned for this key.",
    };
  } catch (err) {
    return {
      ok: false,
      models: [],
      message:
        err instanceof Error
          ? `Connection error loading models: ${err.message}`
          : "Unable to reach Google Gemini API.",
    };
  }
}
