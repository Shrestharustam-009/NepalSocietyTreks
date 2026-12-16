import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/guards";
import {
  getBotConfigStatus,
  listAvailableGeminiModels,
  saveBotConfig,
  testGeminiApiKey,
} from "@/lib/trip-import/botConfig";
import { requireBotStudioUnlockedApi } from "@/lib/trip-import/botStudioAuth";

const updateConfigSchema = z.object({
  geminiApiKey: z.string().trim().max(300).optional(),
  clearGeminiKey: z.boolean().optional(),
  geminiModel: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-zA-Z0-9._:/-]+$/, "Invalid Gemini model ID format.")
    .optional(),
  openaiApiKey: z.string().trim().max(300).optional(),
  clearOpenAiKey: z.boolean().optional(),
  openaiModel: z.string().trim().min(3).max(80).optional(),
  unsplashKey: z.string().trim().max(300).optional(),
  clearUnsplashKey: z.boolean().optional(),
  pexelsKey: z.string().trim().max(300).optional(),
  clearPexelsKey: z.boolean().optional(),
  eurExchangeRate: z.number().min(50).max(500).optional(),
  defaultLanguageMode: z.enum(["translate_to_en", "keep_source"]).optional(),
});

const testConfigSchema = z.object({
  action: z.enum(["test", "list_models"]).optional().default("test"),
  geminiApiKey: z.string().trim().max(300).optional(),
  geminiModel: z.string().trim().max(120).optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  const config = await getBotConfigStatus();
  return NextResponse.json({ ok: true, config });
}

export async function PUT(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  try {
    const body = await request.json();
    const parsed = updateConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid bot configuration.",
        },
        { status: 400 }
      );
    }

    const config = await saveBotConfig(parsed.data, auth.admin.id);
    return NextResponse.json({ ok: true, config });
  } catch (err) {
    console.error("PUT /api/admin/bot/config error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to save API configuration." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:write" });
  if (!auth.ok) return auth.response;
  const locked = await requireBotStudioUnlockedApi(auth.admin.id);
  if (locked) return locked;

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = testConfigSchema.safeParse(body);
    const action = parsed.success ? parsed.data.action : "test";

    if (action === "list_models") {
      const listResult = await listAvailableGeminiModels(
        parsed.success ? parsed.data.geminiApiKey : undefined
      );
      return NextResponse.json(listResult, { status: listResult.ok ? 200 : 400 });
    }

    const result = await testGeminiApiKey({
      overrideKey: parsed.success ? parsed.data.geminiApiKey : undefined,
      overrideModel: parsed.success ? parsed.data.geminiModel : undefined,
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        model: "gemini-2.5-flash",
        message:
          err instanceof Error ? err.message : "Failed to test Gemini key.",
      },
      { status: 500 }
    );
  }
}
