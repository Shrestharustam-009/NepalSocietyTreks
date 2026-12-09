"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Check, Mail, MapPin } from "lucide-react";
import { NepalSocietyLogoMark } from "@/components/brand/NepalSocietyLogo";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import type {
  CompanyNavItemDTO,
  HomepageConfigDTO,
  NavTripDTO,
  SiteSettingDTO,
} from "@/lib/types";
import { trackNewsletterSignup } from "@/lib/analytics";
import { FooterNepalSkyline } from "@/components/site/FooterNepalSkyline";

const FOOTER_AFFILIATIONS = [
  {
    id: "nepal-gov",
    name: "Government of Nepal",
    src: "/images/affiliations/nepal-gov.png",
    imgClass: "h-11 sm:h-12 w-auto",
  },
  {
    id: "ntb",
    name: "Nepal Tourism Board (NTB)",
    src: "/images/affiliations/ntb.png",
    imgClass: "h-10 sm:h-11 w-auto",
  },
  {
    id: "taan",
    name: "Trekking Agencies' Association of Nepal (TAAN)",
    src: "/images/affiliations/taan.png",
    imgClass: "h-11 sm:h-12 w-auto",
  },
  {
    id: "nma",
    name: "Nepal Mountaineering Association (NMA)",
    src: "/images/affiliations/nma.png",
    imgClass: "h-11 sm:h-12 w-auto",
  },
  {
    id: "keep",
    name: "Kathmandu Environmental Education Project (KEEP)",
    src: "/images/affiliations/keep.png",
    imgClass: "h-10 sm:h-11 w-auto",
  },
] as const;

export default function Footer({
  settings,
  homepageConfig,
  navTrips,
  companyNavItems,
}: {
  settings?: SiteSettingDTO;
  homepageConfig?: HomepageConfigDTO;
  navTrips?: NavTripDTO[];
  companyNavItems?: CompanyNavItemDTO[];
}) {
  const pathname = usePathname();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const contactEmail = settings?.contactEmail || "info@nepalsocietytreks.com";
  const contactPhone = settings?.contactPhone || "+977-1-4700000";
  const activeWhatsapp =
    settings?.bookingWhatsappNumber ||
    settings?.whatsappNumber ||
    "+9779800000000";
  const cleanWhatsapp = activeWhatsapp.replace(/[^0-9]/g, "") || "9779800000000";
  const popularTrips = (navTrips ?? []).slice(0, 6);
  const visibleCompanyLinks = companyNavItems ?? [];
  const hasCompanyColumn = visibleCompanyLinks.length > 0;
  const officeAddress =
    settings?.officeAddress || "Thamel, Kathmandu 44600, Nepal";
  const registrationNo =
    settings?.registrationNo || "Govt. Regd. 58177/068/069 · TAAN · NMA · NTB";
  const facebookUrl = settings?.facebookUrl || "https://facebook.com";
  const instagramUrl = settings?.instagramUrl || "https://instagram.com";
  const youtubeUrl = settings?.youtubeUrl || "https://youtube.com";

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim() || undefined,
          source: "footer",
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Unable to subscribe right now");
        return;
      }
      trackNewsletterSignup("footer");
      setSubscribed(true);
      setName("");
      setEmail("");
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="relative w-full overflow-hidden">
      {/* Edge-to-Edge Artistic Nepali Heritage Skyline Seamless Transition */}
      <div className="relative w-full bg-[#f8fafc] overflow-hidden -mb-px leading-none">
        <FooterNepalSkyline />
      </div>

      {/* Main Dark Navy Footer Body */}
      <div className="relative w-full overflow-hidden bg-[#071526] text-white text-xs">
        {/* Subtle static Himalayan photograph wash */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20 pointer-events-none"
          style={{ backgroundImage: "url('/images/footer-bg-himalaya.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#071526] via-[#071526]/88 to-[#05101d] pointer-events-none"
          aria-hidden="true"
        />

        {/* Kathmandu · Nepal Signature Anchored Below Skyline */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-1 flex items-center justify-center gap-3">
          <span className="h-px w-10 sm:w-16 bg-gradient-to-r from-transparent to-[#7dd3fc]/40" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#7dd3fc]/90">
            Kathmandu · Nepal
          </span>
          <span className="h-px w-10 sm:w-16 bg-gradient-to-l from-transparent to-[#7dd3fc]/40" />
        </div>

        {/* Newsletter Strip */}
        <div className="relative z-10 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 pb-5 sm:pt-4 sm:pb-6 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="text-center lg:text-left shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7dd3fc] mb-1">
                <Mail className="w-3.5 h-3.5" />
                Seasonal Trail Notes
              </span>
              <h3 className="font-heading text-[18px] sm:text-[20px] font-semibold text-white tracking-tight">
                Seasonal departures &amp; trail conditions
              </h3>
            </div>

            {subscribed ? (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] bg-white/5 border border-[#f05e25]/50 text-[13px] text-white">
                <Check className="w-3.5 h-3.5 text-[#ff7a45]" />
                <span>Subscribed to seasonal trail updates.</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="flex flex-col sm:flex-row items-stretch gap-2.5 w-full lg:w-auto"
              >
                <input
                  type="text"
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full sm:w-44 px-3 py-2 rounded-[6px] bg-[#0c223b] border border-white/15 text-white placeholder-white/45 text-[13px] focus:outline-none focus:border-[#7dd3fc]"
                />
                <input
                  type="email"
                  required
                  placeholder="Your Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full sm:w-52 px-3 py-2 rounded-[6px] bg-[#0c223b] border border-white/15 text-white placeholder-white/45 text-[13px] focus:outline-none focus:border-[#7dd3fc]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-[6px] bg-[#f05e25] hover:bg-[#ff7a45] text-white font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                  <span>{submitting ? "Saving..." : "Subscribe"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {errorMsg && (
                  <p className="text-xs text-rose-300 self-center">{errorMsg}</p>
                )}
              </form>
            )}
          </div>
        </div>

        {/* Main Footer Columns */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
          <div
            className={`grid grid-cols-2 ${
              hasCompanyColumn ? "lg:grid-cols-5" : "lg:grid-cols-4"
            } gap-x-5 gap-y-6 lg:gap-x-0 lg:gap-y-0`}
          >
            {/* Col 1: Brand & Social */}
            <div className="col-span-2 md:col-span-1 lg:pr-6 space-y-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5"
                aria-label={settings?.siteName || "Nepal Society Treks"}
              >
                {homepageConfig?.brandLogoUrl &&
                homepageConfig.brandLogoUrl !==
                  "/images/nepal-society-treks-logo.png" &&
                homepageConfig.brandLogoUrl !==
                  "/images/nepal-society-treks-logo.svg" ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={homepageConfig.brandLogoUrl}
                    alt={
                      homepageConfig.brandShortName ||
                      settings?.siteName ||
                      "Nepal Society Treks"
                    }
                    className="h-9 w-auto object-contain"
                  />
                ) : (
                  <>
                    <NepalSocietyLogoMark className="h-9 w-11 text-white shrink-0" />
                    <span className="font-heading text-[16.5px] font-semibold tracking-tight text-white">
                      {homepageConfig?.brandShortName ||
                        settings?.siteName ||
                        "Nepal Society Treks"}
                    </span>
                  </>
                )}
              </Link>
              <p className="text-white/75 text-[15.5px] leading-relaxed max-w-[270px]">
                Kathmandu-based trekking and mountaineering outfitter leading
                small-group and tailor-made journeys across Nepal.
              </p>
              <div className="flex items-center gap-1.5 pt-0.5">
                {[
                  { label: "Facebook", href: facebookUrl, abbr: "FB" },
                  { label: "Instagram", href: instagramUrl, abbr: "IG" },
                  { label: "YouTube", href: youtubeUrl, abbr: "YT" },
                ].map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="px-2.5 py-1 rounded-[4px] bg-white/5 hover:bg-[#f05e25] text-white/80 hover:text-white text-[11px] font-semibold tracking-wider transition-colors border border-white/10"
                  >
                    {s.abbr}
                  </a>
                ))}
              </div>
            </div>

            {/* Col 2: Head Office */}
            <div className="col-span-2 md:col-span-1 lg:border-l lg:border-white/10 lg:pl-6 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[#7dd3fc]">
                <MapPin className="w-3.5 h-3.5" />
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  Kathmandu Office
                </h4>
              </div>
              <div className="space-y-1.5 text-white/80 text-[15.5px]">
                <p className="leading-snug">{officeAddress}</p>
                <p className="tabular-nums">
                  <a
                    href={`tel:${contactPhone.replace(/[^+\d]/g, "")}`}
                    className="hover:text-[#7dd3fc] transition-colors"
                  >
                    {contactPhone}
                  </a>
                </p>
                <p className="tabular-nums">
                  <a
                    href={`https://wa.me/${cleanWhatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#7dd3fc] transition-colors"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-[#25D366]" />
                    <span>WhatsApp: {activeWhatsapp}</span>
                  </a>
                </p>
                <p>
                  <a
                    href={`mailto:${contactEmail}`}
                    className="hover:text-[#7dd3fc] transition-colors"
                  >
                    {contactEmail}
                  </a>
                </p>
              </div>
              <p className="pt-0.5 text-xs text-white/55">
                Sun–Fri · 9 AM – 6 PM NPT
              </p>
            </div>

            {/* Col 3: Popular Treks */}
            <div className="lg:border-l lg:border-white/10 lg:pl-6 space-y-2.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7dd3fc]">
                Popular Treks
              </h4>
              <ul className="space-y-1.5 text-white/80 text-[15.5px]">
                {popularTrips.length > 0 ? (
                  popularTrips.map((trip) => (
                    <li key={trip.slug}>
                      <Link
                        href={`/destinations/${trip.slug}`}
                        className="hover:text-white transition-colors block truncate"
                      >
                        {trip.name}
                      </Link>
                    </li>
                  ))
                ) : (
                  <li>
                    <Link
                      href="/destinations"
                      className="hover:text-white transition-colors"
                    >
                      All Destinations
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            {/* Col 4: Navigation */}
            <div className="lg:border-l lg:border-white/10 lg:pl-6 space-y-2.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7dd3fc]">
                Explore
              </h4>
              <ul className="space-y-1.5 text-white/80 text-[15.5px]">
                {[
                  { name: "All Destinations", href: "/destinations" },
                  { name: "Route Directory", href: "/treks" },
                  { name: "Blog", href: "/blog" },
                  { name: "Contact", href: "/contact" },
                  { name: "Account", href: "/account" },
                ].map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="hover:text-white transition-colors"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 5: Company (Admin-Controlled Live Pages) */}
            {hasCompanyColumn && (
              <div className="col-span-2 md:col-span-1 lg:border-l lg:border-white/10 lg:pl-6 space-y-2.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7dd3fc]">
                  Company
                </h4>
                <ul className="space-y-1.5 text-white/80 text-[15.5px]">
                  {visibleCompanyLinks.map((item) => {
                    const href = item.isLegalDocs
                      ? "/company/legal-documents"
                      : `/company/${item.slug}`;
                    return (
                      <li key={item.slug}>
                        <Link
                          href={href}
                          className="hover:text-white transition-colors block truncate"
                        >
                          {item.navLabel}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Associated With Affiliations Strip */}
        <div
          data-footer-affiliations="true"
          className="relative z-10 border-t border-white/10"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col items-center gap-3.5 text-center">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7dd3fc]">
              Associated With
            </h4>
            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
              {FOOTER_AFFILIATIONS.map((org) => (
                <div
                  key={org.id}
                  title={org.name}
                  className="flex items-center justify-center transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={org.src}
                    alt={org.name}
                    loading="lazy"
                    className={`${org.imgClass} object-contain brightness-110 drop-shadow-[0_1px_6px_rgba(255,255,255,0.12)]`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Legal & Licensing Strip */}
        <div className="relative z-10 border-t border-white/10 bg-[#05101d]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 pb-20 sm:py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-[11.5px] text-white/60">
            <p>
              Licensed Nepal Operator · NMA · TAAN Member · Secure Direct Booking
            </p>
            <p>
              © 2026 {settings?.siteName || "Nepal Society Treks"} · {registrationNo}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
