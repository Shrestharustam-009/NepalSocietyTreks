import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  hmacHex,
  sha256Hex,
  timingSafeEqualHex,
} from "@/lib/auth/crypto";

export const BOT_STUDIO_COOKIE_NAME = "kushal_bot_v5_unlock";
const BOT_STUDIO_UNLOCK_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function getExpectedStudioPassword(): string {
  return process.env.KUSHAL_BOT_STUDIO_PASSWORD?.trim() || "KushalbotV5@2026";
}

/** Constant-time password verification for Kushal bot V5 Studio. */
export function verifyBotStudioPassword(candidate: string): boolean {
  const expected = getExpectedStudioPassword();
  if (!candidate || !expected) return false;
  return timingSafeEqualHex(sha256Hex(candidate), sha256Hex(expected));
}

function buildUnlockToken(adminUserId: string, expiresAtMs: number): string {
  const payload = `${adminUserId}.${expiresAtMs}`;
  const sig = hmacHex(payload, "kushal-bot-v5-studio");
  return `${payload}.${sig}`;
}

function verifyUnlockToken(token: string, expectedAdminUserId: string): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [adminUserId, expStr, sig] = parts;
  if (!adminUserId || adminUserId !== expectedAdminUserId) return false;

  const expiresAtMs = Number.parseInt(expStr ?? "", 10);
  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) return false;

  const expectedSig = hmacHex(`${adminUserId}.${expiresAtMs}`, "kushal-bot-v5-studio");
  return timingSafeEqualHex(sig ?? "", expectedSig);
}

/** Checks whether the current logged-in admin has unlocked Kushal bot V5 Studio. */
export async function isBotStudioUnlocked(adminUserId: string): Promise<boolean> {
  try {
    const store = await cookies();
    const token = store.get(BOT_STUDIO_COOKIE_NAME)?.value ?? "";
    return verifyUnlockToken(token, adminUserId);
  } catch {
    return false;
  }
}

/** Sets the signed HttpOnly unlock cookie for Kushal bot V5 Studio. */
export async function setBotStudioUnlockedCookie(adminUserId: string): Promise<void> {
  const store = await cookies();
  const expiresAtMs = Date.now() + BOT_STUDIO_UNLOCK_TTL_MS;
  const token = buildUnlockToken(adminUserId, expiresAtMs);
  store.set(BOT_STUDIO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAtMs),
  });
}

/** Clears the unlock cookie to lock Kushal bot V5 Studio immediately. */
export async function clearBotStudioUnlockedCookie(): Promise<void> {
  const store = await cookies();
  store.set(BOT_STUDIO_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/** API guard helper: returns a 423 Locked response if Studio is not unlocked. */
export async function requireBotStudioUnlockedApi(
  adminUserId: string
): Promise<NextResponse | null> {
  const unlocked = await isBotStudioUnlocked(adminUserId);
  if (!unlocked) {
    return NextResponse.json(
      {
        ok: false,
        locked: true,
        error: "Kushal bot V5 Studio is locked. Enter the Studio password first.",
      },
      { status: 423 }
    );
  }
  return null;
}
