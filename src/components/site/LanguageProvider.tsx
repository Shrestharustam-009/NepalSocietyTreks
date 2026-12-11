"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  isSiteLanguageCode,
  SITE_LANGUAGE_CODES,
  type SiteLanguageCode,
} from "@/lib/languages";

export type SiteLanguage = SiteLanguageCode;

interface LanguageContextValue {
  language: SiteLanguage;
  defaultLanguage: SiteLanguage;
  isTranslating: boolean;
  setLanguage: (next: SiteLanguage) => void;
}

const STORAGE_KEY = "ft_lang";
const DEFAULT_SYNC_KEY = "ft_lang_default";
const GOOGLE_SCRIPT_ID = "google-translate-script";
const GOOGLE_ELEMENT_ID = "google_translate_element";

interface TranslateElementConstructor {
  new (
    options: {
      pageLanguage: string;
      includedLanguages: string;
      autoDisplay: boolean;
    },
    elementId: string
  ): unknown;
}

declare global {
  interface Window {
    __ftDomPatched?: boolean;
    __ftLangBootFailSafe?: number;
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: TranslateElementConstructor;
      };
    };
  }
}

function revealLanguageBootCurtain() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.__ftLangBootFailSafe) {
    window.clearTimeout(window.__ftLangBootFailSafe);
    window.__ftLangBootFailSafe = undefined;
  }
  if (document.documentElement.getAttribute("data-ft-lang-boot") === "pending") {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.documentElement.setAttribute("data-ft-lang-boot", "ready");
      });
    });
  }
}

function isPageVisiblyTranslated(): boolean {
  if (typeof document === "undefined") return false;
  const html = document.documentElement;
  const hasClass =
    html.classList.contains("translated-ltr") ||
    html.classList.contains("translated-rtl");
  if (!hasClass) return false;
  const translatedNodes = document.querySelectorAll("header font, main font");
  return translatedNodes.length >= 2;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  defaultLanguage: "en",
  isTranslating: false,
  setLanguage: () => {},
});

/**
 * Prevent React 19 NotFoundError crashes when browser translators wrap text nodes
 * in <font> elements inside conditional subtrees, accordions, or dropdowns.
 */
function patchDomForBrowserTranslate() {
  if (typeof window === "undefined" || typeof Node === "undefined") return;
  if (window.__ftDomPatched) return;
  window.__ftDomPatched = true;

  const origRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    if (child.parentNode !== this) {
      return child;
    }
    return origRemoveChild.call(this, child) as T;
  };

  const origInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(
    newNode: T,
    referenceNode: Node | null
  ): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return newNode;
    }
    return origInsertBefore.call(this, newNode, referenceNode) as T;
  };
}

function readActiveLanguage(defaultLanguage: SiteLanguage): SiteLanguage {
  if (typeof window === "undefined") return defaultLanguage;
  try {
    const storedDefault = window.localStorage.getItem(DEFAULT_SYNC_KEY);
    const storedChoice = window.localStorage.getItem(STORAGE_KEY);
    if (storedDefault !== defaultLanguage) {
      window.localStorage.setItem(DEFAULT_SYNC_KEY, defaultLanguage);
      window.localStorage.removeItem(STORAGE_KEY);
      return defaultLanguage;
    }
    if (isSiteLanguageCode(storedChoice)) {
      return storedChoice;
    }
  } catch {
    // Ignore storage access errors in restricted modes
  }
  return defaultLanguage;
}

function setGoogleTranslateCookie(lang: SiteLanguage) {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const host = window.location.hostname;
  const isDomainHost = host.includes(".") && !/^\d{1,3}(\.\d{1,3}){3}$/.test(host);

  if (lang !== "en") {
    document.cookie = `googtrans=/en/${lang}; path=/; SameSite=Lax`;
    if (isDomainHost) {
      document.cookie = `googtrans=/en/${lang}; path=/; domain=.${host}; SameSite=Lax`;
    }
    return;
  }

  const past = "Thu, 01 Jan 1970 00:00:00 GMT";
  document.cookie = `googtrans=; expires=${past}; path=/; SameSite=Lax`;
  document.cookie = `googtrans=; expires=${past}; path=/; domain=${host}; SameSite=Lax`;
  if (isDomainHost) {
    document.cookie = `googtrans=; expires=${past}; path=/; domain=.${host}; SameSite=Lax`;
  }
}

export function LanguageProvider({
  children,
  defaultLanguage = "en",
}: {
  children: ReactNode;
  defaultLanguage?: SiteLanguage;
}) {
  const pathname = usePathname();
  const isAdmin = Boolean(pathname?.startsWith("/admin"));

  const [language, setLanguageState] = useState<SiteLanguage>(defaultLanguage);
  const [isTranslating, setIsTranslating] = useState(false);
  const pollTimerRef = useRef<number | null>(null);

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const ensureGoogleTranslateLoaded = useCallback(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const initWidget = () => {
      const host = document.getElementById(GOOGLE_ELEMENT_ID);
      const Ctor = window.google?.translate?.TranslateElement;
      if (!host || !Ctor) return;
      if (host.childElementCount > 0) return;
      new Ctor(
        {
          pageLanguage: "en",
          includedLanguages: SITE_LANGUAGE_CODES.join(","),
          autoDisplay: false,
        },
        GOOGLE_ELEMENT_ID
      );
    };

    window.googleTranslateElementInit = initWidget;

    if (window.google?.translate?.TranslateElement) {
      initWidget();
      return;
    }

    if (document.getElementById(GOOGLE_SCRIPT_ID)) {
      return;
    }

    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src =
      "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    script.onerror = () => {
      clearPollTimer();
      setIsTranslating(false);
      revealLanguageBootCurtain();
    };
    document.head.appendChild(script);
  }, [clearPollTimer]);

  const applyGoogleTranslateLanguage = useCallback(
    (target: SiteLanguage) => {
      if (typeof window === "undefined" || typeof document === "undefined") return;

      const tryApply = (): boolean => {
        const combo = document.querySelector<HTMLSelectElement>("select.goog-te-combo");
        if (!combo) return false;
        if (combo.value !== target) {
          combo.value = target;
          combo.dispatchEvent(new Event("change", { bubbles: true }));
        }
        return true;
      };

      clearPollTimer();
      if (tryApply()) {
        setIsTranslating(false);
        return;
      }

      let attempts = 0;
      const maxAttempts = 60; // ~3.6s total
      pollTimerRef.current = window.setInterval(() => {
        attempts += 1;
        if (tryApply() || attempts >= maxAttempts) {
          clearPollTimer();
          setIsTranslating(false);
          if (attempts >= maxAttempts) {
            revealLanguageBootCurtain();
          }
        }
      }, 60);
    },
    [clearPollTimer]
  );

  // Sync active language from visitor override or admin default on mount and route/default changes.
  useEffect(() => {
    if (isAdmin) {
      revealLanguageBootCurtain();
      return;
    }
    patchDomForBrowserTranslate();

    const active = readActiveLanguage(defaultLanguage);
    setLanguageState(active);
    document.documentElement.lang = active;

    if (active !== "en") {
      setGoogleTranslateCookie(active);
      ensureGoogleTranslateLoaded();
      applyGoogleTranslateLanguage(active);

      if (isPageVisiblyTranslated()) {
        revealLanguageBootCurtain();
        return () => clearPollTimer();
      }

      let observer: MutationObserver | null = null;
      if (typeof MutationObserver !== "undefined") {
        const checkReady = () => {
          if (isPageVisiblyTranslated()) {
            observer?.disconnect();
            observer = null;
            revealLanguageBootCurtain();
          }
        };
        observer = new MutationObserver(checkReady);
        observer.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["class"],
          childList: true,
          subtree: true,
        });
      }

      return () => {
        observer?.disconnect();
        clearPollTimer();
      };
    }

    clearPollTimer();
    setIsTranslating(false);
    setGoogleTranslateCookie("en");
    revealLanguageBootCurtain();

    return () => clearPollTimer();
  }, [
    pathname,
    isAdmin,
    defaultLanguage,
    applyGoogleTranslateLanguage,
    clearPollTimer,
    ensureGoogleTranslateLoaded,
  ]);

  const setLanguage = useCallback(
    (next: SiteLanguage) => {
      if (isAdmin || typeof window === "undefined") return;
      if (next === language) return;

      patchDomForBrowserTranslate();

      try {
        window.localStorage.setItem(DEFAULT_SYNC_KEY, defaultLanguage);
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }

      document.documentElement.lang = next;
      setGoogleTranslateCookie(next);

      if (next !== "en") {
        setIsTranslating(true);
        setLanguageState(next);
        ensureGoogleTranslateLoaded();
        applyGoogleTranslateLanguage(next);
        return;
      }

      clearPollTimer();
      setIsTranslating(false);
      setLanguageState("en");

      const hasTranslateArtifacts =
        document.documentElement.classList.contains("translated-ltr") ||
        document.documentElement.classList.contains("translated-rtl") ||
        Boolean(document.getElementById(GOOGLE_SCRIPT_ID));

      if (hasTranslateArtifacts) {
        window.location.reload();
      }
    },
    [
      isAdmin,
      language,
      defaultLanguage,
      clearPollTimer,
      ensureGoogleTranslateLoaded,
      applyGoogleTranslateLanguage,
    ]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ language, defaultLanguage, isTranslating, setLanguage }),
    [language, defaultLanguage, isTranslating, setLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
