"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Search } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import type { HomepageConfigDTO, NavTripDTO } from "@/lib/types";

function formatWhatsappHref(rawNumber: string): string {
  const digits = rawNumber.replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}` : "/contact";
}

function UpperMistTile({ idPrefix }: { idPrefix: string }) {
  return (
    <svg
      viewBox="0 0 1200 320"
      preserveAspectRatio="none"
      className="h-full w-1/2 shrink-0"
      aria-hidden="true"
    >
      <g>
        <ellipse
          cx="220"
          cy="145"
          rx="230"
          ry="44"
          fill={`url(#${idPrefix}-warm-wisp)`}
        />
        <ellipse
          cx="620"
          cy="110"
          rx="260"
          ry="52"
          fill={`url(#${idPrefix}-warm-wisp)`}
        />
        <ellipse
          cx="980"
          cy="165"
          rx="210"
          ry="40"
          fill={`url(#${idPrefix}-warm-wisp)`}
        />
        <ellipse
          cx="430"
          cy="215"
          rx="185"
          ry="34"
          fill={`url(#${idPrefix}-cool-wisp)`}
        />
        <ellipse
          cx="860"
          cy="225"
          rx="200"
          ry="36"
          fill={`url(#${idPrefix}-cool-wisp)`}
        />
      </g>
    </svg>
  );
}

function LowerCloudSeaTile({ idPrefix }: { idPrefix: string }) {
  return (
    <svg
      viewBox="0 0 1200 300"
      preserveAspectRatio="none"
      className="h-full w-1/2 shrink-0"
      aria-hidden="true"
    >
      <g>
        <ellipse
          cx="150"
          cy="235"
          rx="190"
          ry="58"
          fill={`url(#${idPrefix}-valley-cloud)`}
        />
        <ellipse
          cx="340"
          cy="210"
          rx="220"
          ry="64"
          fill={`url(#${idPrefix}-valley-warm)`}
        />
        <ellipse
          cx="580"
          cy="245"
          rx="240"
          ry="62"
          fill={`url(#${idPrefix}-valley-cloud)`}
        />
        <ellipse
          cx="810"
          cy="205"
          rx="210"
          ry="56"
          fill={`url(#${idPrefix}-valley-warm)`}
        />
        <ellipse
          cx="1030"
          cy="238"
          rx="215"
          ry="60"
          fill={`url(#${idPrefix}-valley-cloud)`}
        />
        <ellipse
          cx="230"
          cy="275"
          rx="260"
          ry="48"
          fill={`url(#${idPrefix}-valley-warm)`}
        />
        <ellipse
          cx="710"
          cy="276"
          rx="270"
          ry="50"
          fill={`url(#${idPrefix}-valley-cloud)`}
        />
        <ellipse
          cx="1110"
          cy="274"
          rx="180"
          ry="44"
          fill={`url(#${idPrefix}-valley-warm)`}
        />
      </g>
    </svg>
  );
}

export function HeroBanner({
  config,
  navTrips,
  whatsappNumber,
}: {
  config: HomepageConfigDTO;
  navTrips: NavTripDTO[];
  whatsappNumber: string;
}) {
  const router = useRouter();
  const rawId = useId();
  const idPrefix = rawId.replace(/[^a-zA-Z0-9_-]/g, "") || "hero";

  const heroSectionRef = useRef<HTMLElement>(null);
  const bgParallaxRef = useRef<HTMLDivElement>(null);
  const upperCloudRef = useRef<HTMLDivElement>(null);
  const lowerCloudRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const pointerRafRef = useRef(0);
  const pointerLatestRef = useRef({ x: 0, y: 0 });

  const [heroInView, setHeroInView] = useState(true);
  const [query, setQuery] = useState("");
  const [duration, setDuration] = useState("");
  const [price, setPrice] = useState("");
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return navTrips
      .filter((t) =>
        `${t.name} ${t.area} ${t.country}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, navTrips]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (duration) params.set("duration", duration);
    if (price) params.set("price", price);
    const qs = params.toString();
    router.push(qs ? `/destinations?${qs}` : "/destinations");
  };

  const hasVideo =
    config.heroMediaType === "video" && Boolean(config.heroBackgroundVideo);
  const cloudsActive = config.heroCloudAnimation && !hasVideo;
  const heroHeight = config.headerTransparentOnHero
    ? "100svh"
    : `min(82vh, ${config.heroMinHeightPx}px)`;

  useEffect(() => {
    const el = heroSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setHeroInView(entry.isIntersecting);
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (pointerRafRef.current !== 0) {
        window.cancelAnimationFrame(pointerRafRef.current);
      }
    };
  }, []);

  const handleMouseEnter = () => {
    if (heroSectionRef.current) {
      rectRef.current = heroSectionRef.current.getBoundingClientRect();
    }
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!cloudsActive || !heroInView) return;
    if (
      typeof window === "undefined" ||
      window.innerWidth < 1024 ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return;
    }

    pointerLatestRef.current = { x: e.clientX, y: e.clientY };
    if (pointerRafRef.current !== 0) return;

    pointerRafRef.current = window.requestAnimationFrame(() => {
      pointerRafRef.current = 0;
      const rect =
        rectRef.current ?? heroSectionRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      rectRef.current = rect;

      const nx = (pointerLatestRef.current.x - rect.left) / rect.width - 0.5;
      const ny = (pointerLatestRef.current.y - rect.top) / rect.height - 0.5;

      if (bgParallaxRef.current) {
        bgParallaxRef.current.style.transform = `translate3d(${(-nx * 12).toFixed(2)}px, ${(-ny * 8).toFixed(2)}px, 0)`;
      }
      if (upperCloudRef.current) {
        upperCloudRef.current.style.transform = `translate3d(${(nx * 28).toFixed(2)}px, ${(ny * 14).toFixed(2)}px, 0)`;
      }
      if (lowerCloudRef.current) {
        lowerCloudRef.current.style.transform = `translate3d(${(nx * 48).toFixed(2)}px, ${(ny * 20).toFixed(2)}px, 0)`;
      }
    });
  };

  const handlePointerLeave = () => {
    rectRef.current = null;
    if (pointerRafRef.current !== 0) {
      window.cancelAnimationFrame(pointerRafRef.current);
      pointerRafRef.current = 0;
    }
    if (!cloudsActive) return;
    if (bgParallaxRef.current) {
      bgParallaxRef.current.style.transform = "translate3d(0px, 0px, 0px)";
    }
    if (upperCloudRef.current) {
      upperCloudRef.current.style.transform = "translate3d(0px, 0px, 0px)";
    }
    if (lowerCloudRef.current) {
      lowerCloudRef.current.style.transform = "translate3d(0px, 0px, 0px)";
    }
  };

  return (
    <section
      ref={heroSectionRef}
      data-hero-banner="true"
      data-hero-clouds={cloudsActive ? "true" : "false"}
      data-paused={heroInView ? "false" : "true"}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      className="relative w-full overflow-visible bg-slate-900 flex flex-col justify-end"
      style={{ minHeight: heroHeight }}
    >
      {/* Full-bleed Mountain Photography, Video & 3D Cloud Depth Layers */}
      <div className="absolute inset-0 overflow-hidden">
        {hasVideo ? (
          <video
            key={config.heroBackgroundVideo}
            src={config.heroBackgroundVideo!}
            poster={config.heroBackgroundImage}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div
            ref={bgParallaxRef}
            className="absolute inset-0 transition-transform duration-700 ease-out"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={config.heroBackgroundImage}
              alt={config.heroBackgroundAlt}
              className={`h-full w-full object-cover object-center ${
                cloudsActive ? "animate-hero-kenburns" : ""
              }`}
            />
          </div>
        )}

        {/* Shared SVG Cloud Gradients (Single DOM Defs Instance) */}
        {cloudsActive && (
          <svg width="0" height="0" className="absolute" aria-hidden="true">
            <defs>
              <radialGradient id={`${idPrefix}-warm-wisp`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffedd5" stopOpacity="0.65" />
                <stop offset="55%" stopColor="#fed7aa" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#fed7aa" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${idPrefix}-cool-wisp`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.5" />
                <stop offset="60%" stopColor="#cbd5e1" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${idPrefix}-valley-warm`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.68" />
                <stop offset="52%" stopColor="#fde68a" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#fff7ed" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${idPrefix}-valley-cloud`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
                <stop offset="58%" stopColor="#e2e8f0" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>
        )}

        {/* Layer 2: Upper Sunlit High-Ridge Mist Drift (Slower 3D Depth) */}
        {cloudsActive && (
          <div
            ref={upperCloudRef}
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-x-0 top-[6%] h-[48%] overflow-hidden transition-transform duration-700 ease-out"
          >
            <div className="flex h-full w-[200%] animate-cloud-slow opacity-40">
              <UpperMistTile idPrefix={idPrefix} />
              <UpperMistTile idPrefix={idPrefix} />
            </div>
          </div>
        )}

        {/* Layer 3: Lower Valley Volumetric Cloud Sea (Faster Foreground 3D Parallax) */}
        {cloudsActive && (
          <div
            ref={lowerCloudRef}
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-x-0 bottom-0 h-[44%] overflow-hidden transition-transform duration-700 ease-out"
          >
            <div className="flex h-full w-[200%] animate-cloud-fast opacity-55">
              <LowerCloudSeaTile idPrefix={idPrefix} />
              <LowerCloudSeaTile idPrefix={idPrefix} />
            </div>
          </div>
        )}

        {/* Admin-controlled Contrast Overlay */}
        <div
          className="absolute inset-0 bg-slate-950 transition-opacity"
          style={{ opacity: config.heroOverlayOpacity / 100 }}
        />

        {/* Top Protective Gradient for Transparent Header Legibility */}
        {config.headerTransparentOnHero && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-52 bg-gradient-to-b from-slate-950/60 via-slate-950/22 to-transparent"
          />
        )}

        {/* Bottom Scrim for Search Bar Readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/45 via-slate-950/12 to-transparent"
        />
      </div>

      {/* Content Container */}
      <div
        className={`relative z-20 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8 flex flex-col items-center ${
          config.headerTransparentOnHero ? "pt-36 sm:pt-44" : "pt-20"
        }`}
      >
        {/* Optional Admin-Controlled Headline Overlay */}
        {config.heroShowHeadline && (
          <div className="text-center max-w-3xl mb-8 sm:mb-10 space-y-3">
            {config.heroEyebrow && (
              <p className="inline-block rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-white">
                {config.heroEyebrow}
              </p>
            )}
            {config.heroHeadline && (
              <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.08] drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)]">
                {config.heroHeadline}
              </h1>
            )}
            {config.heroSubtitle && (
              <p className="text-sm sm:text-base text-white/90 max-w-2xl mx-auto leading-relaxed drop-shadow">
                {config.heroSubtitle}
              </p>
            )}
          </div>
        )}

        {/* Centered Floating Search & Filter Bar */}
        {config.heroShowSearchBar && (
          <form
            onSubmit={handleSubmit}
            className="relative w-full max-w-5xl rounded-2xl md:rounded-xl bg-white p-2.5 sm:p-2 shadow-[0_14px_34px_rgba(7,21,38,0.22)] border border-white/85 grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-0"
          >
            {/* Trip Search Input + Live Suggestions */}
            <div className="relative md:col-span-4">
              <input
                type="text"
                value={query}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={config.heroSearchPlaceholder}
                aria-label={config.heroSearchPlaceholder}
                className="w-full rounded-xl md:rounded-none md:rounded-l-xl bg-transparent px-4 py-3.5 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              {focused && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Matching Trips
                  </div>
                  {suggestions.map((trip) => (
                    <Link
                      key={trip.slug}
                      href={`/destinations/${trip.slug}`}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={trip.image}
                          alt={trip.name}
                          className="h-11 w-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-bold text-slate-900 truncate">
                            {trip.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {trip.area} · {trip.days}{" "}
                            {trip.days === 1 ? "Day" : "Days"}
                          </div>
                        </div>
                      </div>
                      <span
                        className="text-xs font-bold shrink-0"
                        style={{ color: config.accentColor }}
                      >
                        View →
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Duration Dropdown */}
            <div className="relative md:col-span-3 md:border-l md:border-slate-200">
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                aria-label={config.heroDurationLabel}
                style={{
                  appearance: "none",
                  WebkitAppearance: "none",
                  MozAppearance: "none",
                  backgroundImage: "none",
                }}
                className="w-full appearance-none bg-transparent px-4 py-3.5 pr-9 text-[15px] font-medium text-slate-700 whitespace-nowrap focus:outline-none cursor-pointer"
              >
                <option value="">{config.heroDurationLabel}</option>
                <option value="1-5">1 – 5 Days (Short)</option>
                <option value="6-10">6 – 10 Days (Classic)</option>
                <option value="11-16">11 – 16 Days (High Passes)</option>
                <option value="17+">17+ Days (Expeditions)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>

            {/* Price Range Dropdown */}
            <div className="relative md:col-span-3 md:border-l md:border-slate-200">
              <select
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                aria-label={config.heroPriceLabel}
                style={{
                  appearance: "none",
                  WebkitAppearance: "none",
                  MozAppearance: "none",
                  backgroundImage: "none",
                }}
                className="w-full appearance-none bg-transparent px-4 py-3.5 pr-9 text-[15px] font-medium text-slate-700 whitespace-nowrap focus:outline-none cursor-pointer"
              >
                <option value="">{config.heroPriceLabel}</option>
                <option value="under-50k">Under Rs. 50,000</option>
                <option value="50k-150k">Rs. 50k – 150k</option>
                <option value="150k-300k">Rs. 150k – 300k</option>
                <option value="300k+">Rs. 300,000+</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>

            {/* Accent Search Button */}
            <div className="md:col-span-2 md:pl-2">
              <button
                type="submit"
                className="w-full rounded-lg px-5 py-3.5 text-[13px] font-bold uppercase tracking-wider text-white shadow-sm hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={{ backgroundColor: config.accentColor }}
              >
                <Search className="h-4 w-4" />
                <span>{config.heroSearchButtonLabel}</span>
              </button>
            </div>
          </form>
        )}

        {/* Quiet Scroll-Down Cue for Full-Viewport Framing */}
        {config.headerTransparentOnHero && (
          <button
            type="button"
            onClick={() => {
              window.scrollTo({
                top: Math.max(window.innerHeight - 96, 480),
                behavior: "smooth",
              });
            }}
            aria-label="Scroll to explore trips"
            className="mt-5 inline-flex flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <span>Scroll to explore</span>
            <ChevronDown className="h-4 w-4 anim-scroll-cue" />
          </button>
        )}
      </div>

      {/* Floating Quick WhatsApp Action */}
      {config.showFloatingWhatsapp && (
        <a
          href={formatWhatsappHref(whatsappNumber)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_28px_rgba(37,211,102,0.45)] hover:scale-110 transition-transform"
        >
          <WhatsAppIcon className="h-7 w-7" />
        </a>
      )}
    </section>
  );
}
