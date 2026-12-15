"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";

export default function BotStudioPasswordGate({
  admin,
  permissions,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPlain, setShowPlain] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim() || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await authFetch("/api/admin/bot/unlock", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Incorrect Studio password.");
        setSubmitting(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error verifying Studio password.");
      setSubmitting(false);
    }
  }

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Kushal bot V5"
      subtitle="Protected AI content automation studio — enter the Studio password to unlock."
      actions={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
          <Lock className="h-3.5 w-3.5" />
          <span>Studio Locked</span>
        </span>
      }
    >
      <div className="mx-auto max-w-md py-8">
        <form
          onSubmit={(e) => void handleUnlock(e)}
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm space-y-5"
        >
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#071526] text-[#ff8a50] shadow-xs">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="font-heading text-xl font-bold text-slate-900">
              Unlock Kushal bot V5 Studio
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              This workspace holds encrypted AI API keys and bulk publishing controls. Enter the Studio access password to continue.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="kushal-bot-v5-password"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
            >
              Studio Password
            </label>
            <div className="relative">
              <input
                id="kushal-bot-v5-password"
                type={showPlain ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                autoComplete="current-password"
                placeholder="Enter Kushal bot V5 password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none focus:border-[#104b87] focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPlain((v) => !v)}
                aria-label={showPlain ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPlain ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !password.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors shadow-xs"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>{submitting ? "Verifying…" : "Unlock Kushal bot V5"}</span>
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Signed HttpOnly session · Unlocks for 12 hours</span>
          </p>
        </form>
      </div>
    </AdminShell>
  );
}
