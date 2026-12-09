"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronRight,
  Compass,
  Menu,
  Send,
  User,
  X,
} from "lucide-react";
import { NepalSocietyLogoMark } from "@/components/brand/NepalSocietyLogo";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { DEFAULT_HEADER_NAV_ITEMS } from "@/lib/homepage-defaults";
import HeaderMegaMenu from "./HeaderMegaMenu";
import HeaderPrayerFlags from "./HeaderPrayerFlags";
import LanguageSwitcher from "./LanguageSwitcher";
import type {
  CompanyNavItemDTO,
  DestinationTaxonomyDTO,
  HeaderAnimationStyle,
  HeaderNavAnimationStyle,
  HeaderNavItemDTO,
  HomepageConfigDTO,
  NavTripDTO,
  SiteSettingDTO,
  TravelInfoNavItemDTO,
} from "@/lib/types";

function formatWhatsappHref(rawNumber: string): string {
  const digits = rawNumber.replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}` : "/contact";
}

function HeaderTrekkingAnimation({
  style,
  title,
  startLabel,
  peakLabel,
  primaryColor,
  accentColor,
  isTransparent,
}: {
  style: HeaderAnimationStyle;
  title: string;
  startLabel: string;
  peakLabel: string;
  primaryColor: string;
  accentColor: string;
  isTransparent: boolean;
}) {
  const boxClass = isTransparent
    ? "border-white/25 bg-slate-950/35 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
    : "border-blue-100/90 bg-gradient-to-r from-[#f8fbff] via-[#eff6ff] to-[#f8fbff] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]";

  const activePrimary = isTransparent ? "#ffffff" : primaryColor;
  const activeAccent = isTransparent ? "#7dd3fc" : accentColor;
  const activeSubText = isTransparent ? "text-white/75" : "text-slate-500";
  const activePeakText = isTransparent ? "text-white" : "text-slate-700";
  const dividerColor = isTransparent ? "border-white/20" : "border-blue-100";

  if (style === "elevation-pulse") {
    const heights = [38, 62, 52, 85, 72, 100, 76, 56, 44];
    return (
      <div
        className={`hidden lg:flex items-center gap-4 rounded-2xl border px-4 py-1.5 transition-colors duration-300 ${boxClass}`}
      >
        <div className="flex items-end gap-1 h-7 px-1" aria-hidden="true">
          {heights.map((h, i) => (
            <span
              key={i}
              className="w-1 rounded-full animate-elevation-bar"
              style={{
                height: `${h}%`,
                backgroundColor: i === 5 ? activeAccent : activePrimary,
                animationDelay: `${i * 140}ms`,
                opacity: i === 5 ? 1 : 0.7,
              }}
            />
          ))}
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span
              className="h-1.5 w-1.5 rounded-full animate-ping"
              style={{ backgroundColor: activeAccent }}
            />
            <span
              className="font-heading text-[10px] font-bold uppercase tracking-[0.18em]"
              style={{ color: activePrimary }}
            >
              {title}
            </span>
          </div>
          <div
            className={`mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold tabular-nums ${activeSubText}`}
          >
            <span>{startLabel}</span>
            <span style={{ color: activeAccent }}>→</span>
            <span className={`font-bold ${activePeakText}`}>{peakLabel}</span>
          </div>
        </div>
      </div>
    );
  }

  if (style === "compass-ticker") {
    return (
      <div
        className={`hidden lg:flex items-center gap-3.5 rounded-2xl border px-4 py-1.5 transition-colors duration-300 ${boxClass}`}
      >
        <div
          className={`relative flex h-8 w-8 items-center justify-center rounded-xl border shadow-2xs ${
            isTransparent
              ? "bg-white/15 border-white/25"
              : "bg-white border-blue-100"
          }`}
        >
          <Compass
            className="h-4.5 w-4.5 animate-compass-tick"
            style={{ color: activeAccent }}
          />
        </div>
        <div className="leading-tight">
          <div
            className="font-heading text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ color: activePrimary }}
          >
            {title}
          </div>
          <div
            className={`mt-0.5 flex items-center gap-2 text-[10px] font-semibold tabular-nums ${activeSubText}`}
          >
            <span>{startLabel}</span>
            <span
              className={`h-[1.5px] w-6 rounded-full overflow-hidden relative ${
                isTransparent ? "bg-white/25" : "bg-blue-100"
              }`}
            >
              <span
                className="absolute inset-y-0 left-0 w-3 rounded-full animate-alpine-mist"
                style={{ backgroundColor: activeAccent }}
              />
            </span>
            <span className={`font-bold ${activePeakText}`}>{peakLabel}</span>
          </div>
        </div>
      </div>
    );
  }

  // Default: "ridge-trail"
  return (
    <div
      className={`hidden lg:flex items-center gap-3.5 rounded-2xl border px-4 py-1.5 transition-colors duration-300 ${boxClass}`}
    >
      <svg
        viewBox="0 0 132 34"
        fill="none"
        className="h-8 w-32 shrink-0"
        aria-hidden="true"
      >
        {/* Subtle Drifting Alpine Mist */}
        <path
          d="M14 14 Q28 11 40 14"
          stroke={isTransparent ? "#e0f2fe" : "#93c5fd"}
          strokeWidth="1.6"
          strokeLinecap="round"
          className="animate-alpine-mist"
        />
        {/* Back Ridge */}
        <path
          d="M2 31 L28 13 L48 23 L72 7 L96 24 L114 15 L130 31 Z"
          fill={isTransparent ? "#ffffff" : "#bfdbfe"}
          fillOpacity={isTransparent ? "0.2" : "0.6"}
        />
        {/* Main Ridge Silhouette */}
        <path
          d="M6 31 L34 15 L52 24 L76 6 L102 31 Z"
          fill={activePrimary}
          fillOpacity={isTransparent ? "0.3" : "0.16"}
        />
        {/* Flowing Trekking Trail Path */}
        <path
          d="M10 29 C28 24, 38 19, 52 23 C63 26, 68 13, 76 7"
          stroke={activeAccent}
          strokeWidth="1.9"
          strokeLinecap="round"
          className="animate-trail-flow"
        />
        {/* Pulsing Summit Beacon */}
        <circle
          cx="76"
          cy="7"
          r="5"
          fill={activeAccent}
          fillOpacity="0.4"
          className="animate-summit-beacon"
        />
        <circle cx="76" cy="7" r="2.4" fill={activeAccent} />
        {/* Peak Flag */}
        <line
          x1="76"
          y1="7"
          x2="76"
          y2="1.5"
          stroke={activePrimary}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path d="M76 1.5 L83 3.5 L76 5.5 Z" fill={activePrimary} />
      </svg>

      <div className={`leading-tight border-l pl-3.5 ${dividerColor}`}>
        <div
          className="font-heading text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ color: activePrimary }}
        >
          {title}
        </div>
        <div
          className={`mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold tabular-nums ${activeSubText}`}
        >
          <span>{startLabel}</span>
          <span style={{ color: activeAccent }}>↗</span>
          <span className={`font-bold ${activePeakText}`}>{peakLabel}</span>
        </div>
      </div>
    </div>
  );
}

function AnimatedNavWrapper({
  active,
  navAnimation,
  primaryColor,
  accentColor,
  isTransparent,
  children,
}: {
  active: boolean;
  navAnimation: HeaderNavAnimationStyle;
  primaryColor: string;
  accentColor: string;
  isTransparent: boolean;
  children: ReactNode;
}) {
  if (navAnimation === "magnetic-pill") {
    return (
      <span
        className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-all duration-200 ${
          isTransparent
            ? "text-white"
            : active
            ? "text-[var(--brand-primary)]"
            : "text-slate-800"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full transition-all duration-250 ease-out ${
            active
              ? "opacity-100 scale-100"
              : "opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100"
          }`}
          style={{
            backgroundColor: isTransparent
              ? "rgba(255,255,255,0.16)"
              : `${accentColor}14`,
          }}
        />
        <span className="relative z-10 inline-flex items-center gap-1.5 transition-transform duration-200 group-hover:translate-x-[1px]">
          {children}
        </span>
      </span>
    );
  }

  if (navAnimation === "alpine-lift") {
    return (
      <span
        className={`relative inline-flex items-center gap-1.5 px-1.5 py-1.5 transition-all duration-200 group-hover:-translate-y-0.5 ${
          isTransparent
            ? "text-white"
            : active
            ? "text-[var(--brand-primary)]"
            : "text-slate-800"
        }`}
      >
        <span className="relative z-10 inline-flex items-center gap-1.5">
          {children}
        </span>
        <span
          aria-hidden="true"
          className={`absolute left-1/2 -bottom-0.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full transition-all duration-250 ${
            active
              ? "scale-100 opacity-100"
              : "scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100"
          }`}
          style={{ backgroundColor: isTransparent ? "#7dd3fc" : accentColor }}
        />
      </span>
    );
  }

  // Default: "underline-glide"
  return (
    <span
      className={`relative inline-flex items-center gap-1 rounded-lg px-1.5 py-1.5 transition-all duration-200 group-hover:-translate-y-[1px] ${
        isTransparent
          ? `text-white/95 group-hover:text-white group-hover:bg-white/12 ${
              active ? "bg-white/14 text-white" : ""
            }`
          : `group-hover:bg-blue-50/70 ${
              active
                ? "text-[var(--brand-primary)] bg-blue-50/60"
                : "text-slate-800 group-hover:text-[var(--brand-primary)]"
            }`
      }`}
    >
      <span className="relative z-10 inline-flex items-center gap-1">
        {children}
      </span>
      <span
        aria-hidden="true"
        className={`absolute bottom-0.5 left-1.5 right-1.5 h-[2px] rounded-full origin-center transition-transform duration-300 ease-out ${
          active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
        }`}
        style={{
          backgroundImage: isTransparent
            ? "linear-gradient(90deg, #ffffff, #7dd3fc)"
            : `linear-gradient(90deg, ${primaryColor}, ${accentColor})`,
        }}
      />
    </span>
  );
}

export default function CleanHeader({
  navTrips = [],
  taxonomy,
  homepageConfig,
  settings,
  companyNavItems = [],
  travelInfoNavItems = [],
  hideOnScrollDown = false,
}: {
  navTrips?: NavTripDTO[];
  taxonomy?: DestinationTaxonomyDTO;
  homepageConfig: HomepageConfigDTO;
  settings: SiteSettingDTO;
  companyNavItems?: CompanyNavItemDTO[];
  travelInfoNavItems?: TravelInfoNavItemDTO[];
  hideOnScrollDown?: boolean;
}) {
  const pathname = usePathname();
  const headerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrolledRef = useRef(false);
  const lastHeightRef = useRef(0);
  const hiddenRef = useRef(false);
  const lastScrollYRef = useRef(0);
  const suppressRevealUntilRef = useRef(0);

  const [isScrolled, setIsScrolled] = useState(false);
  const [isHiddenOnScroll, setIsHiddenOnScroll] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<
    "regions" | "activities" | "company" | "travel-info" | null
  >(null);
  const [hoverMenu, setHoverMenu] = useState<
    "regions" | "activities" | "company" | "travel-info" | null
  >(null);

  const activeMenu = hoverMenu;
  const isHome = pathname === "/";
  const transparentMode = isHome && homepageConfig.headerTransparentOnHero;
  const isTransparent =
    transparentMode && !isScrolled && !activeMenu && !mobileOpen;
  const isHeaderHidden =
    hideOnScrollDown && isHiddenOnScroll && !activeMenu && !mobileOpen;

  useEffect(() => {
    hiddenRef.current = false;
    suppressRevealUntilRef.current = 0;
    lastScrollYRef.current = typeof window !== "undefined" ? window.scrollY : 0;
    setIsHiddenOnScroll(false);
  }, [hideOnScrollDown, pathname]);

  useEffect(() => {
    let rafId = 0;
    const syncScrolledState = (y: number) => {
      const next = scrolledRef.current ? y > 16 : y > 36;
      if (next !== scrolledRef.current) {
        scrolledRef.current = next;
        setIsScrolled(next);
      }
    };

    const updateScrolled = () => {
      rafId = 0;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      syncScrolledState(y);

      if (!hideOnScrollDown) {
        lastScrollYRef.current = y;
        return;
      }

      let nextHidden: boolean | undefined;
      if (y <= 80) {
        lastScrollYRef.current = y;
        nextHidden = false;
      } else if (performance.now() < suppressRevealUntilRef.current) {
        lastScrollYRef.current = y;
        nextHidden = true;
      } else {
        const delta = y - lastScrollYRef.current;
        if (delta >= 6 && y > 120) {
          lastScrollYRef.current = y;
          nextHidden = true;
        } else if (delta <= -6) {
          lastScrollYRef.current = y;
          nextHidden = false;
        }
      }

      if (nextHidden !== undefined && nextHidden !== hiddenRef.current) {
        hiddenRef.current = nextHidden;
        setIsHiddenOnScroll(nextHidden);
      }
    };

    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      syncScrolledState(y);
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateScrolled);
    };

    const handleTabNav = (ev: Event) => {
      if (!hideOnScrollDown) return;
      const customEv = ev as CustomEvent<{ targetTop?: number }>;
      const destY = customEv.detail?.targetTop;
      if (typeof destY === "number" && destY <= 80) {
        suppressRevealUntilRef.current = 0;
        lastScrollYRef.current = destY;
        hiddenRef.current = false;
        setIsHiddenOnScroll(false);
        return;
      }
      suppressRevealUntilRef.current = performance.now() + 300;
      lastScrollYRef.current =
        typeof destY === "number" ? destY : window.scrollY;
      hiddenRef.current = true;
      setIsHiddenOnScroll(true);
    };

    const handleWheel = (e: WheelEvent) => {
      if (hideOnScrollDown && e.deltaY < 0) {
        suppressRevealUntilRef.current = 0;
      }
    };

    const handleTouchMove = () => {
      if (hideOnScrollDown && suppressRevealUntilRef.current > 0) {
        suppressRevealUntilRef.current = 0;
      }
    };

    updateScrolled();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("ft:trip-tab-nav", handleTabNav);
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("ft:trip-tab-nav", handleTabNav);
    };
  }, [hideOnScrollDown]);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const syncHeaderHeight = () => {
      const next = Math.ceil(el.getBoundingClientRect().height);
      if (next !== lastHeightRef.current) {
        lastHeightRef.current = next;
        document.documentElement.style.setProperty(
          "--site-header-height",
          `${next}px`
        );
        document.documentElement.style.setProperty(
          "--site-header-offset",
          hiddenRef.current && hideOnScrollDown ? "0px" : `${next}px`
        );
      }
    };
    syncHeaderHeight();
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(syncHeaderHeight);
      ro.observe(el);
    }
    return () => {
      ro?.disconnect();
    };
  }, [homepageConfig.headerShowPrayerFlags, homepageConfig.showTopBar, hideOnScrollDown]);

  useEffect(() => {
    const h =
      lastHeightRef.current ||
      (headerRef.current
        ? Math.ceil(headerRef.current.getBoundingClientRect().height)
        : 0);
    document.documentElement.style.setProperty(
      "--site-header-offset",
      isHeaderHidden ? "0px" : `${h}px`
    );
  }, [isHeaderHidden]);

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setHoverMenu(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHoverMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const categories = taxonomy?.categories ?? [];
  const regions = taxonomy?.regions ?? [];

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of navTrips) {
      for (const c of t.categories) {
        map.set(c, (map.get(c) ?? 0) + 1);
      }
    }
    return map;
  }, [navTrips]);

  const regionCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of navTrips) {
      if (t.region) {
        map.set(t.region, (map.get(t.region) ?? 0) + 1);
      }
    }
    return map;
  }, [navTrips]);

  const visibleNavItems = useMemo(() => {
    const source =
      homepageConfig.headerNavItems && homepageConfig.headerNavItems.length > 0
        ? homepageConfig.headerNavItems
        : DEFAULT_HEADER_NAV_ITEMS;
    return source.filter((item) => item.visible);
  }, [homepageConfig.headerNavItems]);

  const mainNavItems = useMemo(
    () => visibleNavItems.filter((item) => item.slot === "main"),
    [visibleNavItems]
  );

  const utilityNavItems = useMemo(
    () => visibleNavItems.filter((item) => item.slot === "utility"),
    [visibleNavItems]
  );

  const cancelScheduledClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleTriggerEnter = (
    menu: "regions" | "activities" | "company" | "travel-info"
  ) => {
    cancelScheduledClose();
    setHoverMenu(menu);
  };

  const handleRegularLinkEnter = () => {
    cancelScheduledClose();
    setHoverMenu(null);
  };

  const scheduleMenuClose = () => {
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => {
      setHoverMenu(null);
    }, 120);
  };

  const closeAllMenus = () => {
    cancelScheduledClose();
    setHoverMenu(null);
    setMobileOpen(false);
  };

  const activeWhatsappNumber =
    settings.bookingWhatsappNumber || settings.whatsappNumber;
  const whatsappHref = formatWhatsappHref(activeWhatsappNumber);

  const renderDesktopNavItem = (item: HeaderNavItemDTO, isUtility = false) => {
    if (item.kind === "company" && companyNavItems.length > 0) {
      const isOpen = activeMenu === "company";
      const isPathActive =
        Boolean(pathname?.startsWith("/company")) || pathname === "/about";

      return (
        <div
          key={item.id}
          className="relative"
          onMouseEnter={() => handleTriggerEnter("company")}
          onMouseLeave={scheduleMenuClose}
        >
          <button
            type="button"
            aria-expanded={isOpen}
            aria-haspopup="true"
            onClick={(e) => {
              e.preventDefault();
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                cancelScheduledClose();
                setHoverMenu("company");
              }
            }}
            className={`group cursor-pointer whitespace-nowrap ${
              isUtility
                ? "text-[12.5px] xl:text-[13px] font-medium"
                : "text-[12px] xl:text-[12.5px] font-semibold uppercase tracking-[0.05em]"
            }`}
          >
            <AnimatedNavWrapper
              active={isOpen || isPathActive}
              navAnimation={homepageConfig.headerNavAnimation}
              primaryColor={homepageConfig.primaryColor}
              accentColor={homepageConfig.accentColor}
              isTransparent={isTransparent}
            >
              <span>{item.label}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  isOpen
                    ? `rotate-180 ${
                        isTransparent
                          ? "text-sky-300"
                          : "text-[var(--brand-accent)]"
                      }`
                    : "opacity-75 group-hover:translate-y-0.5"
                }`}
              />
            </AnimatedNavWrapper>
          </button>

          {/* Compact Floating Company Dropdown (Hover-Only) */}
          <div
            data-company-menu="true"
            aria-hidden={!isOpen}
            onMouseEnter={cancelScheduledClose}
            onMouseLeave={scheduleMenuClose}
            className={`hidden lg:block absolute left-0 top-full z-[60] pt-2 transition-all duration-150 ease-out ${
              isOpen
                ? "opacity-100 translate-y-0 visible pointer-events-auto"
                : "opacity-0 -translate-y-1 invisible pointer-events-none"
            }`}
          >
            <div className="w-[268px] rounded-[12px] border border-[#e6e2d8] bg-white py-2 shadow-[0_16px_40px_rgba(15,23,42,0.13)]">
              {companyNavItems.map((sub) => (
                <Link
                  key={sub.slug}
                  href={`/company/${encodeURIComponent(sub.slug)}`}
                  onClick={closeAllMenus}
                  data-company-subnav={sub.slug}
                  className="group/item flex items-center justify-between gap-2 px-4 py-2.5 text-[13.5px] font-medium text-slate-800 hover:bg-[#faf8f4] hover:text-[var(--brand-primary)] transition-colors"
                >
                  <span className="truncate">{sub.navLabel}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover/item:text-[var(--brand-primary)] transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (item.kind === "travel-info") {
      if (travelInfoNavItems.length === 0) {
        return null;
      }
      const isOpen = activeMenu === "travel-info";
      const isPathActive = Boolean(pathname?.startsWith("/travel-info"));

      return (
        <div
          key={item.id}
          className="relative"
          onMouseEnter={() => handleTriggerEnter("travel-info")}
          onMouseLeave={scheduleMenuClose}
        >
          <button
            type="button"
            aria-expanded={isOpen}
            aria-haspopup="true"
            data-travel-info-trigger="true"
            onClick={(e) => {
              e.preventDefault();
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                cancelScheduledClose();
                setHoverMenu("travel-info");
              }
            }}
            className={`group cursor-pointer whitespace-nowrap ${
              isUtility
                ? "text-[12.5px] xl:text-[13px] font-medium"
                : "text-[12px] xl:text-[12.5px] font-semibold uppercase tracking-[0.05em]"
            }`}
          >
            <AnimatedNavWrapper
              active={isOpen || isPathActive}
              navAnimation={homepageConfig.headerNavAnimation}
              primaryColor={homepageConfig.primaryColor}
              accentColor={homepageConfig.accentColor}
              isTransparent={isTransparent}
            >
              <span>{item.label}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  isOpen
                    ? `rotate-180 ${
                        isTransparent
                          ? "text-sky-300"
                          : "text-[var(--brand-accent)]"
                      }`
                    : "opacity-75 group-hover:translate-y-0.5"
                }`}
              />
            </AnimatedNavWrapper>
          </button>

          {/* Compact Floating Travel Info Dropdown (Hover-Only) */}
          <div
            data-travel-info-menu="true"
            aria-hidden={!isOpen}
            onMouseEnter={cancelScheduledClose}
            onMouseLeave={scheduleMenuClose}
            className={`hidden lg:block absolute left-0 top-full z-[60] pt-2 transition-all duration-150 ease-out ${
              isOpen
                ? "opacity-100 translate-y-0 visible pointer-events-auto"
                : "opacity-0 -translate-y-1 invisible pointer-events-none"
            }`}
          >
            <div className="w-[268px] rounded-[12px] border border-[#e6e2d8] bg-white py-2 shadow-[0_16px_40px_rgba(15,23,42,0.13)]">
              {travelInfoNavItems.map((sub) => (
                <Link
                  key={sub.slug}
                  href={`/travel-info/${encodeURIComponent(sub.slug)}`}
                  onClick={closeAllMenus}
                  data-travel-info-subnav={sub.slug}
                  className="group/item flex items-center justify-between gap-2 px-4 py-2.5 text-[13.5px] font-medium text-slate-800 hover:bg-[#faf8f4] hover:text-[var(--brand-primary)] transition-colors"
                >
                  <span className="truncate">{sub.navLabel}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover/item:text-[var(--brand-primary)] transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (item.kind === "regions" || item.kind === "activities") {
      const menuKey = item.kind;
      const isOpen = activeMenu === menuKey;
      const isPathActive =
        pathname?.startsWith(
          menuKey === "regions"
            ? "/destinations/region"
            : "/destinations/category"
        ) ?? false;

      return (
        <div
          key={item.id}
          className="relative"
          onMouseEnter={() => handleTriggerEnter(menuKey)}
          onMouseLeave={scheduleMenuClose}
        >
          <button
            type="button"
            aria-expanded={isOpen}
            aria-haspopup="true"
            onClick={(e) => {
              e.preventDefault();
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                cancelScheduledClose();
                setHoverMenu(menuKey);
              }
            }}
            className={`group cursor-pointer whitespace-nowrap ${
              isUtility
                ? "text-[12.5px] xl:text-[13px] font-medium"
                : "text-[12px] xl:text-[12.5px] font-semibold uppercase tracking-[0.05em]"
            }`}
          >
            <AnimatedNavWrapper
              active={isOpen || isPathActive}
              navAnimation={homepageConfig.headerNavAnimation}
              primaryColor={homepageConfig.primaryColor}
              accentColor={homepageConfig.accentColor}
              isTransparent={isTransparent}
            >
              <span>{item.label}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  isOpen
                    ? `rotate-180 ${
                        isTransparent
                          ? "text-sky-300"
                          : "text-[var(--brand-accent)]"
                      }`
                    : "opacity-75 group-hover:translate-y-0.5"
                }`}
              />
            </AnimatedNavWrapper>
          </button>
        </div>
      );
    }

    const isRouteActive =
      item.href === "/"
        ? pathname === "/"
        : item.href === "/destinations"
          ? pathname === "/destinations" ||
            (Boolean(pathname?.startsWith("/destinations/")) &&
              !pathname?.startsWith("/destinations/region/") &&
              !pathname?.startsWith("/destinations/category/"))
          : pathname === item.href || pathname?.startsWith(`${item.href}/`);

    const isDirectory = item.id === "route-directory" || item.href === "/treks";
    const isAccount = item.id === "account" || item.href === "/account";

    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={closeAllMenus}
        onMouseEnter={handleRegularLinkEnter}
        className={`group whitespace-nowrap ${
          isUtility
            ? "text-[12.5px] xl:text-[13px] font-medium"
            : "text-[12px] xl:text-[12.5px] font-semibold uppercase tracking-[0.05em]"
        }`}
      >
        <AnimatedNavWrapper
          active={Boolean(isRouteActive)}
          navAnimation={homepageConfig.headerNavAnimation}
          primaryColor={homepageConfig.primaryColor}
          accentColor={homepageConfig.accentColor}
          isTransparent={isTransparent}
        >
          {isDirectory && (
            <Compass className="h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-45" />
          )}
          {isAccount && (
            <User className="h-3.5 w-3.5 transition-transform duration-250 group-hover:scale-110" />
          )}
          <span>{item.label}</span>
        </AnimatedNavWrapper>
      </Link>
    );
  };

  return (
    <div
      ref={headerRef}
      data-header-hidden={isHeaderHidden ? "true" : "false"}
      className={`${
        transparentMode
          ? "fixed top-0 inset-x-0 z-50 w-full transition-[transform,background-color] duration-200 ease-out transform-gpu"
          : "sticky top-0 z-50 w-full transition-[transform,background-color] duration-200 ease-out transform-gpu"
      } ${
        isHeaderHidden
          ? "-translate-y-full pointer-events-none"
          : "translate-y-0"
      } ${
        isTransparent
          ? "bg-gradient-to-b from-slate-950/68 via-slate-950/34 to-transparent"
          : ""
      }`}
    >
      {/* Animated Himalayan Prayer Flags Garland */}
      {homepageConfig.headerShowPrayerFlags && (
        <HeaderPrayerFlags
          isTransparent={isTransparent}
          isScrolled={isScrolled}
        />
      )}

      {/* Optional Admin Announcement Strip */}
      {homepageConfig.showTopBar && homepageConfig.topBarText && (
        <div
          className={`w-full px-4 py-2 text-white text-xs sm:text-[13px] font-medium transition-colors duration-200 ${
            isTransparent
              ? "bg-slate-950/30 border-b border-white/10"
              : ""
          }`}
          style={
            isTransparent
              ? undefined
              : { backgroundColor: homepageConfig.primaryColor }
          }
        >
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center">
            <Bell className="h-3.5 w-3.5 shrink-0 opacity-90" />
            <span>{homepageConfig.topBarText}</span>
            {homepageConfig.topBarLinkLabel && (
              <Link
                href={homepageConfig.topBarLinkHref || "/destinations"}
                className="font-semibold underline underline-offset-4 hover:opacity-85 transition-opacity"
              >
                {homepageConfig.topBarLinkLabel}
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Main Header (Transparent over Hero -> Solid White on scroll or dropdown) */}
      <header
        className={`relative w-full transition-[background-color,border-color,box-shadow] duration-200 ease-out ${
          isTransparent
            ? "bg-transparent border-b border-white/15"
            : "bg-white border-b border-slate-200/90 shadow-[0_6px_24px_rgba(15,23,42,0.08)]"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Upper Tier: Brand, Premium Trekking Animation, WhatsApp & CTA */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 py-2.5">
            {/* Brand Logo */}
            <Link
              href="/"
              className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink group"
              onClick={closeAllMenus}
            >
              {homepageConfig.brandLogoUrl &&
              homepageConfig.brandLogoUrl !==
                "/images/nepal-society-treks-logo.png" &&
              homepageConfig.brandLogoUrl !==
                "/images/nepal-society-treks-logo.svg" ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={homepageConfig.brandLogoUrl}
                  alt={homepageConfig.brandShortName}
                  className="h-9 sm:h-11 w-auto max-w-[180px] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                  <NepalSocietyLogoMark
                    className={`h-7 w-9 sm:h-10 sm:w-12 shrink-0 transition-all duration-200 group-hover:scale-105 ${
                      isTransparent
                        ? "text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
                        : "text-[#0c1e30]"
                    }`}
                  />
                  <div className="leading-none min-w-0">
                    <span
                      translate="no"
                      className={`notranslate block font-heading text-[13.5px] sm:text-[18.5px] font-bold tracking-tight truncate transition-colors ${
                        isTransparent
                          ? "text-white drop-shadow-sm"
                          : "text-slate-900"
                      }`}
                    >
                      {homepageConfig.brandShortName}
                    </span>
                    <span
                      className={`block text-[8px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.18em] mt-0.5 truncate transition-colors ${
                        isTransparent ? "text-white/75" : "text-slate-500"
                      }`}
                    >
                      Mountain Outfitters
                    </span>
                  </div>
                </div>
              )}
            </Link>

            {/* Center: Premium Dynamic Trekking Animation */}
            {homepageConfig.headerShowTrekAnimation && (
              <HeaderTrekkingAnimation
                style={homepageConfig.headerAnimationStyle}
                title={homepageConfig.headerTrailTitle}
                startLabel={homepageConfig.headerTrailStartLabel}
                peakLabel={homepageConfig.headerTrailPeakLabel}
                primaryColor={homepageConfig.primaryColor}
                accentColor={homepageConfig.accentColor}
                isTransparent={isTransparent}
              />
            )}

            {/* Right: WhatsApp + Outlined CTA + Mobile Trigger */}
            <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:flex items-center gap-2.5 group"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xs transition-transform duration-300 group-hover:scale-110">
                  <WhatsAppIcon className="h-5 w-5" />
                </span>
                <div className="leading-tight">
                  <span
                    className={`block text-[11px] font-semibold ${
                      isTransparent ? "text-sky-200" : ""
                    }`}
                    style={
                      isTransparent
                        ? undefined
                        : { color: homepageConfig.accentColor }
                    }
                  >
                    Whatsapp
                  </span>
                  <span
                    className={`block text-[13px] font-semibold tabular-nums ${
                      isTransparent
                        ? "text-white drop-shadow-xs"
                        : "text-slate-900"
                    }`}
                  >
                    {activeWhatsappNumber}
                  </span>
                </div>
              </a>

              {isTransparent ? (
                <Link
                  href={homepageConfig.headerCtaHref || "/contact"}
                  className="group hidden sm:inline-flex items-center gap-1.5 rounded-[6px] border border-white/75 bg-slate-950/25 px-4 py-2 text-[13px] font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-slate-900"
                >
                  <Send className="h-3.5 w-3.5 transition-transform duration-250 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  <span>{homepageConfig.headerCtaLabel}</span>
                </Link>
              ) : (
                <Link
                  href={homepageConfig.headerCtaHref || "/contact"}
                  className="group hidden sm:inline-flex items-center gap-1.5 rounded-[6px] border-[1.5px] px-4 py-2 text-[13px] font-semibold transition-all duration-250 hover:shadow-md hover:-translate-y-0.5"
                  style={{
                    borderColor: homepageConfig.accentColor,
                    color: homepageConfig.accentColor,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor =
                      homepageConfig.accentColor;
                    e.currentTarget.style.color = "#ffffff";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                    e.currentTarget.style.color = homepageConfig.accentColor;
                  }}
                >
                  <Send className="h-3.5 w-3.5 transition-transform duration-250 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  <span>{homepageConfig.headerCtaLabel}</span>
                </Link>
              )}

              <LanguageSwitcher
                variant={isTransparent ? "transparent" : "light"}
              />

              <Link
                href="/account"
                aria-label="Traveler Account"
                className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border lg:hidden transition-colors ${
                  isTransparent
                    ? "border-white/30 bg-white/10 text-white"
                    : "border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                <User className="h-4 w-4" />
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border lg:hidden cursor-pointer transition-colors ${
                  isTransparent
                    ? "border-white/30 bg-white/10 text-white"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {mobileOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Lower Navigation Row (Desktop) */}
          <div
            className={`hidden lg:flex items-center justify-between gap-4 border-t py-1.5 transition-colors ${
              isTransparent ? "border-white/15" : "border-slate-100"
            }`}
          >
            <nav className="flex-1 flex items-center justify-center xl:pl-10 gap-1.5 xl:gap-3 min-w-0">
              {mainNavItems.map((item) => renderDesktopNavItem(item, false))}
            </nav>

            {utilityNavItems.length > 0 && (
              <div className="flex items-center gap-1.5 shrink-0">
                {utilityNavItems.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-1.5">
                    {idx > 0 && (
                      <span
                        className={`h-3.5 w-px ${
                          isTransparent ? "bg-white/25" : "bg-slate-200"
                        }`}
                      />
                    )}
                    {renderDesktopNavItem(item, true)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Desktop Floating 3-Column Mega-Menu (Hover-Only) */}
        <div
          aria-hidden={activeMenu !== "regions" && activeMenu !== "activities"}
          className={`hidden lg:block absolute inset-x-0 top-full z-[60] pointer-events-none transition-all duration-150 ease-out ${
            activeMenu === "regions" || activeMenu === "activities"
              ? "opacity-100 translate-y-0 visible"
              : "opacity-0 -translate-y-1.5 invisible"
          }`}
        >
          {(activeMenu === "regions" || activeMenu === "activities") && (
            <div
              onMouseEnter={cancelScheduledClose}
              onMouseLeave={scheduleMenuClose}
              className="mx-auto max-w-[940px] px-4 pt-2 pointer-events-auto"
            >
              <HeaderMegaMenu
                key={activeMenu}
                activeMenu={activeMenu}
                navTrips={navTrips}
                taxonomy={taxonomy}
                primaryColor={homepageConfig.primaryColor}
                onClose={closeAllMenus}
              />
            </div>
          )}
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-5 space-y-4 shadow-lg max-h-[80vh] overflow-y-auto animate-header-dropdown">
            <div className="space-y-2">
              {visibleNavItems.map((item) => {
                if (item.kind === "regions") {
                  const expanded = mobileExpanded === "regions";
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setMobileExpanded(expanded ? null : "regions")
                        }
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-50/70 cursor-pointer"
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            expanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {expanded && (
                        <div className="grid grid-cols-1 gap-1.5 p-3 bg-white border-t border-slate-100">
                          {regions.map((r) => (
                            <Link
                              key={r.slug}
                              href={`/destinations/region/${encodeURIComponent(
                                r.slug
                              )}`}
                              onClick={closeAllMenus}
                              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50"
                            >
                              <span>{r.name}</span>
                              <span className="text-[11px] text-slate-400">
                                {regionCounts.get(r.slug) ?? 0}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                if (item.kind === "activities") {
                  const expanded = mobileExpanded === "activities";
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setMobileExpanded(expanded ? null : "activities")
                        }
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-50/70 cursor-pointer"
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            expanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {expanded && (
                        <div className="grid grid-cols-1 gap-1.5 p-3 bg-white border-t border-slate-100">
                          {categories.map((cat) => (
                            <Link
                              key={cat.slug}
                              href={`/destinations/category/${encodeURIComponent(
                                cat.slug
                              )}`}
                              onClick={closeAllMenus}
                              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50"
                            >
                              <span>{cat.name}</span>
                              <span className="text-[11px] text-slate-400">
                                {categoryCounts.get(cat.slug) ?? 0}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                if (item.kind === "company" && companyNavItems.length > 0) {
                  const expanded = mobileExpanded === "company";
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setMobileExpanded(expanded ? null : "company")
                        }
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-50/70 cursor-pointer"
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            expanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {expanded && (
                        <div className="grid grid-cols-1 gap-1.5 p-3 bg-white border-t border-slate-100">
                          {companyNavItems.map((sub) => (
                            <Link
                              key={sub.slug}
                              href={`/company/${encodeURIComponent(sub.slug)}`}
                              onClick={closeAllMenus}
                              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50"
                            >
                              <span>{sub.navLabel}</span>
                              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                if (item.kind === "travel-info") {
                  if (travelInfoNavItems.length === 0) {
                    return null;
                  }
                  const expanded = mobileExpanded === "travel-info";
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setMobileExpanded(expanded ? null : "travel-info")
                        }
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-50/70 cursor-pointer"
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            expanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {expanded && (
                        <div className="grid grid-cols-1 gap-1.5 p-3 bg-white border-t border-slate-100">
                          {travelInfoNavItems.map((sub) => (
                            <Link
                              key={sub.slug}
                              href={`/travel-info/${encodeURIComponent(sub.slug)}`}
                              onClick={closeAllMenus}
                              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50"
                            >
                              <span>{sub.navLabel}</span>
                              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={closeAllMenus}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:border-blue-200 hover:bg-blue-50/40"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                );
              })}
            </div>

            <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-100">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-bold text-white"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span>WhatsApp {activeWhatsappNumber}</span>
              </a>
              <Link
                href={homepageConfig.headerCtaHref || "/contact"}
                onClick={closeAllMenus}
                className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
                style={{ backgroundColor: homepageConfig.accentColor }}
              >
                <Send className="h-3.5 w-3.5" />
                <span>{homepageConfig.headerCtaLabel}</span>
              </Link>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
