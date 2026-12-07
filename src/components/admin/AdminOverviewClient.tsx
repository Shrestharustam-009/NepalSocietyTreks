"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Check,
  Globe,
  Globe2,
  Layers,
  LayoutTemplate,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Mountain,
  ShieldCheck,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import { getSiteLanguageMeta, SITE_LANGUAGES } from "@/lib/languages";
import type { SiteLanguageCode } from "@/lib/types";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";

export interface AdminOverviewStatsDTO {
  countriesActive: number;
  countriesTotal: number;
  categoriesActive: number;
  categoriesTotal: number;
  regionsActive: number;
  regionsTotal: number;
  tripsPublished: number;
  tripsTotal: number;
  bookingsPending: number;
  bookingsTotal: number;
  inquiriesNew: number;
  inquiriesTotal: number;
  subscribersActive: number;
}

export interface RecentBookingDTO {
  id: string;
  reference: string;
  tripName: string;
  customerName: string;
  travellers: number;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface RecentInquiryDTO {
  id: string;
  reference: string;
  fullName: string;
  interest: string | null;
  type: string;
  status: string;
  priority: string;
  createdAt: string;
}

export default function AdminOverviewClient({
  admin,
  permissions,
  initialDefaultLanguage = "en",
  canEditLanguage = false,
  stats,
  recentBookings,
  recentInquiries,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  initialDefaultLanguage?: SiteLanguageCode;
  canEditLanguage?: boolean;
  stats: AdminOverviewStatsDTO;
  recentBookings: RecentBookingDTO[];
  recentInquiries: RecentInquiryDTO[];
}) {
  const router = useRouter();
  const canReadTrips = permissions.includes("trips:read");
  const canReadBookings = permissions.includes("bookings:read");
  const canReadCrm = permissions.includes("crm:read");

  const [selectedLang, setSelectedLang] = useState<SiteLanguageCode>(
    initialDefaultLanguage
  );
  const [savedDefaultLang, setSavedDefaultLang] = useState<SiteLanguageCode>(
    initialDefaultLanguage
  );
  const [savingLang, setSavingLang] = useState(false);
  const [langFeedback, setLangFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function saveDefaultLanguage() {
    if (!canEditLanguage || savingLang) return;
    setSavingLang(true);
    setLangFeedback(null);
    try {
      const res = await authFetch("/api/admin/settings/language", {
        method: "PATCH",
        body: JSON.stringify({ defaultLanguage: selectedLang }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        defaultLanguage?: SiteLanguageCode;
      };
      if (!res.ok || !json.ok || !json.defaultLanguage) {
        setLangFeedback({
          type: "err",
          text: json.error || "Unable to update default site language.",
        });
        return;
      }
      setSavedDefaultLang(json.defaultLanguage);
      setSelectedLang(json.defaultLanguage);
      try {
        window.localStorage.setItem("ft_lang_default", json.defaultLanguage);
        window.localStorage.removeItem("ft_lang");
      } catch {
        // Ignore storage errors
      }
      setLangFeedback({
        type: "ok",
        text: `Default public site language set to ${
          getSiteLanguageMeta(json.defaultLanguage).adminLabel
        }.`,
      });
      router.refresh();
    } catch {
      setLangFeedback({
        type: "err",
        text: "Network error saving default language.",
      });
    } finally {
      setSavingLang(false);
    }
  }

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Operations Overview"
      subtitle="Manage countries, categories, regions, expedition packages, and live guest bookings."
      actions={
        <>
          {canReadTrips && (
            <Link
              href="/admin/homepage"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f4c81] hover:bg-[#0a355f] px-4 py-2 text-sm font-semibold text-white transition-colors shadow-xs"
            >
              <LayoutTemplate className="h-4 w-4" />
              <span>Homepage Studio</span>
            </Link>
          )}
          {canReadTrips && (
            <Link
              href="/admin/taxonomy"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87] transition-colors"
            >
              <Globe2 className="h-4 w-4 text-[#104b87]" />
              <span>Countries &amp; Regions</span>
            </Link>
          )}
          {canReadTrips && (
            <Link
              href="/admin/categories"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#1c1917] hover:border-[#104b87] hover:text-[#104b87] transition-colors"
            >
              <Layers className="h-4 w-4 text-[#104b87]" />
              <span>Categories</span>
            </Link>
          )}
          {canReadTrips && (
            <Link
              href="/admin/trips"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-sm font-semibold text-white transition-colors shadow-xs"
            >
              <Mountain className="h-4 w-4" />
              <span>Manage Trips</span>
            </Link>
          )}
        </>
      }
    >
      {/* Default Public Language Control */}
      <section
        data-admin-default-language="true"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 border border-sky-200 text-[#104b87]">
              <Globe className="h-4.5 w-4.5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-base font-bold text-[#1c1917]">
                  Default Site Language
                </h2>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Live Default: {getSiteLanguageMeta(savedDefaultLang).adminLabel}
                </span>
              </div>
              <p className="text-xs text-[#57534d] mt-0.5">
                Set the default language loaded on all public pages. Visitors can still switch between English, Français, नेपाली, and 中文 anytime in the header.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              role="radiogroup"
              aria-label="Default Site Language"
              className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-[#f8fafc] p-1 gap-1"
            >
              {SITE_LANGUAGES.map((opt) => {
                const isSelected = selectedLang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={!canEditLanguage || savingLang}
                    data-default-lang-option={opt.code}
                    onClick={() => setSelectedLang(opt.code)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                      isSelected
                        ? "bg-[#104b87] text-white shadow-2xs"
                        : "text-slate-600 hover:bg-white hover:text-[#1c1917]"
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" />}
                    <span>{opt.adminLabel}</span>
                  </button>
                );
              })}
            </div>

            {canEditLanguage && (
              <button
                type="button"
                data-save-default-language="true"
                disabled={savingLang || selectedLang === savedDefaultLang}
                onClick={saveDefaultLanguage}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
              >
                {savingLang && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {savingLang ? "Saving..." : "Save Default Language"}
                </span>
              </button>
            )}
          </div>
        </div>

        {langFeedback && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
              langFeedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {langFeedback.text}
          </div>
        )}
      </section>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534d]">
              Countries &amp; Regions
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#104b87]/10 text-[#104b87]">
              <Globe2 className="h-4 w-4" />
            </span>
          </div>
          <p className="font-heading font-bold text-3xl sm:text-4xl text-[#1c1917] tabular-nums">
            {stats.countriesActive}{" "}
            <span className="font-sans text-base font-normal text-[#57534d]">
              / {stats.regionsActive} regions
            </span>
          </p>
          <p className="text-sm text-[#57534d] tabular-nums">
            {stats.countriesTotal} total countries · {stats.regionsTotal} total regions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534d]">
              Published Trips
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-[#f05e25]">
              <Mountain className="h-4 w-4" />
            </span>
          </div>
          <p className="font-heading font-bold text-3xl sm:text-4xl text-[#1c1917] tabular-nums">
            {stats.tripsPublished}{" "}
            <span className="font-sans text-base font-normal text-[#57534d]">
              / {stats.tripsTotal} total
            </span>
          </p>
          <p className="text-sm text-[#57534d] tabular-nums">
            {stats.categoriesActive} active trip categories
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534d]">
              Booking Pipeline
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CalendarClock className="h-4 w-4" />
            </span>
          </div>
          <p className="font-heading font-bold text-3xl sm:text-4xl text-[#1c1917] tabular-nums">
            {stats.bookingsPending}{" "}
            <span className="font-sans text-base font-normal text-[#57534d]">
              pending
            </span>
          </p>
          <p className="text-sm text-[#57534d] tabular-nums">
            {stats.bookingsTotal} total expedition bookings
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534d]">
              Leads &amp; Subscribers
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-[#104b87]">
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="font-heading font-bold text-3xl sm:text-4xl text-[#1c1917] tabular-nums">
            {stats.inquiriesNew}{" "}
            <span className="font-sans text-base font-normal text-[#57534d]">
              new leads
            </span>
          </p>
          <p className="text-sm text-[#57534d] tabular-nums">
            {stats.inquiriesTotal} inquiries · {stats.subscribersActive} subscribers
          </p>
        </div>
      </div>

      {/* Quick Action Modules */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {canReadTrips && (
          <Link
            href="/admin/taxonomy"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-[#104b87] hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#104b87]/10 text-[#104b87]">
                <Globe2 className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#104b87]" />
            </div>
            <h2 className="mt-4 font-heading font-bold text-xl text-[#1c1917]">
              Countries &amp; Regions
            </h2>
            <p className="mt-1.5 text-sm text-[#57534d] leading-relaxed">
              Add destination countries and organize regional sub-groups displayed in the live navbar mega-menu.
            </p>
          </Link>
        )}

        {canReadTrips && (
          <Link
            href="/admin/categories"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-[#104b87] hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#f05e25]">
                <Layers className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#f05e25]" />
            </div>
            <h2 className="mt-4 font-heading font-bold text-xl text-[#1c1917]">
              Trip Categories
            </h2>
            <p className="mt-1.5 text-sm text-[#57534d] leading-relaxed">
              Manage mega-menu categories like Trekking Routes, Tours, Peak Climbing, and Short Treks.
            </p>
          </Link>
        )}

        {canReadTrips && (
          <Link
            href="/admin/trips"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-[#104b87] hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#104b87]/10 text-[#104b87]">
                <MapPin className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#104b87]" />
            </div>
            <h2 className="mt-4 font-heading font-bold text-xl text-[#1c1917]">
              Trips &amp; Itineraries
            </h2>
            <p className="mt-1.5 text-sm text-[#57534d] leading-relaxed">
              Publish trekking packages, upload photos &amp; route maps, update tariffs, FAQs, and itineraries.
            </p>
          </Link>
        )}

        <Link
          href="/admin/security"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-emerald-600 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-emerald-700" />
          </div>
          <h2 className="mt-4 font-heading font-bold text-xl text-[#1c1917]">
            Security &amp; Audit Trail
          </h2>
          <p className="mt-1.5 text-sm text-[#57534d] leading-relaxed">
            Inspect active administrator sessions, rotate your Argon2id passphrase, and review audit logs.
          </p>
        </Link>
      </div>

      {/* Live Pipeline Previews */}
      {(canReadBookings || canReadCrm) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {canReadBookings && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-[#104b87]">
                  <CalendarClock className="h-4 w-4 text-[#f05e25]" />
                  <h2 className="font-heading font-bold text-lg text-[#1c1917]">
                    Recent Bookings
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#57534d]">
                  Latest {recentBookings.length}
                </span>
              </div>

              {recentBookings.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="pb-2.5 pr-3">Ref</th>
                        <th className="pb-2.5 pr-3">Trip</th>
                        <th className="pb-2.5 pr-3">Guest</th>
                        <th className="pb-2.5 pr-3">Tariff</th>
                        <th className="pb-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/80">
                          <td className="py-3 pr-3 font-mono text-xs font-medium text-[#104b87] whitespace-nowrap">
                            {b.reference}
                          </td>
                          <td className="py-3 pr-3 font-medium text-[#1c1917] truncate max-w-[160px]">
                            {b.tripName}
                          </td>
                          <td className="py-3 pr-3 text-[#57534d] truncate max-w-[120px]">
                            {b.customerName}
                          </td>
                          <td className="py-3 pr-3 font-semibold text-[#104b87] tabular-nums whitespace-nowrap">
                            Rs. {b.totalAmount.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3">
                            <span className="inline-block rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-[#1c1917]">
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-[#57534d]">
                  No booking requests recorded yet.
                </p>
              )}
            </section>
          )}

          {canReadCrm && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-[#104b87]">
                  <Mail className="h-4 w-4 text-[#104b87]" />
                  <h2 className="font-heading font-bold text-lg text-[#1c1917]">
                    Recent Inquiries
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#57534d]">
                  Latest {recentInquiries.length}
                </span>
              </div>

              {recentInquiries.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="pb-2.5 pr-3">Ref</th>
                        <th className="pb-2.5 pr-3">Guest</th>
                        <th className="pb-2.5 pr-3">Interest / Type</th>
                        <th className="pb-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentInquiries.map((inq) => (
                        <tr key={inq.id} className="hover:bg-slate-50/80">
                          <td className="py-3 pr-3 font-mono text-xs font-medium text-[#104b87] whitespace-nowrap">
                            {inq.reference}
                          </td>
                          <td className="py-3 pr-3 font-medium text-[#1c1917] truncate max-w-[140px]">
                            {inq.fullName}
                          </td>
                          <td className="py-3 pr-3 text-[#57534d] truncate max-w-[160px]">
                            {inq.interest || inq.type}
                          </td>
                          <td className="py-3">
                            <span className="inline-block rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-[#104b87]">
                              {inq.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-[#57534d]">
                  No customer inquiries recorded yet.
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </AdminShell>
  );
}
