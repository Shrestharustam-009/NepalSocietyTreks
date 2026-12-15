import "server-only";
import prisma from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/auth/crypto";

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
    input.geminiModel?.trim() || existing?.geminiModel || "gemini-2.5-flash";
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
  const model = params?.overrideModel?.trim() || secrets.geminiModel || "gemini-2.5-flash";

  if (!key) {
    return {
      ok: false,
      model,
      message: "No Gemini API key configured yet. Paste your key from Google AI Studio and click Save.",
    };
  }

  try {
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
        message: `Gemini rejected the key (HTTP ${res.status}): ${detail || "Invalid or unauthorized API key."}`,
      };
    }

    const data = (await res.json()) as { displayName?: string; name?: string };
    return {
      ok: true,
      model,
      message: `Connected cleanly to ${data.displayName || model}! Ready for large PDF, DOCX, ZIP & URL extraction.`,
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
