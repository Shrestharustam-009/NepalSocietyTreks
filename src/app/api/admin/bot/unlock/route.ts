import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/guards";
import { checkRateLimit, clearRateLimit } from "@/lib/auth/rate-limit";
import {
  clearBotStudioUnlockedCookie,
  setBotStudioUnlockedCookie,
  verifyBotStudioPassword,
} from "@/lib/trip-import/botStudioAuth";

const unlockSchema = z.object({
  password: z.string().min(1, "Enter the Kushal bot V5 Studio password.").max(200),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  const bucketKey = `kushal-bot-unlock:${auth.admin.id}`;
  const rl = await checkRateLimit(bucketKey, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many incorrect password attempts. Try again in 15 minutes.",
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = unlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Password is required.",
        },
        { status: 400 }
      );
    }

    if (!verifyBotStudioPassword(parsed.data.password)) {
      return NextResponse.json(
        { ok: false, error: "Incorrect Kushal bot V5 Studio password." },
        { status: 401 }
      );
    }

    await clearRateLimit(bucketKey);
    await setBotStudioUnlockedCookie(auth.admin.id);

    return NextResponse.json({ ok: true, unlocked: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to verify Studio password." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request, { permission: "trips:read" });
  if (!auth.ok) return auth.response;

  await clearBotStudioUnlockedCookie();
  return NextResponse.json({ ok: true, unlocked: false });
}
