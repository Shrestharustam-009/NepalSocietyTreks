"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLanguage } from "@/components/site/LanguageProvider";
import { SITE_LANGUAGES } from "@/lib/languages";

export default function LanguageSwitcher({
  variant = "light",
  align = "right",
  className = "",
}: {
  variant?: "light" | "transparent" | "compact";
  align?: "left" | "right";
  className?: string;
}) {
  const { language, defaultLanguage, isTranslating, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const activeOption =
    SITE_LANGUAGES.find((opt) => opt.code === language) ?? SITE_LANGUAGES[0];

  const triggerClass =
    variant === "transparent"
      ? "border-white/30 bg-slate-950/25 text-white hover:bg-slate-950/40"
      : variant === "compact"
        ? "border-stone-200 bg-white text-slate-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
        : "border-stone-200 bg-white text-slate-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] shadow-2xs";

  const sizeClass =
    variant === "compact"
      ? "px-2 py-1 text-[11px] gap-1"
      : "px-2 py-1 text-[11px] gap-1 sm:px-2.5 sm:text-[11.5px] sm:gap-1.5";

  return (
    <div
      ref={rootRef}
      translate="no"
      className={`notranslate relative inline-flex ${className}`}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Select language"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center rounded-[6px] border font-semibold transition-colors cursor-pointer whitespace-nowrap ${sizeClass} ${triggerClass}`}
      >
        <Globe
          className={`h-3.5 w-3.5 shrink-0 ${
            isTranslating
              ? "animate-spin"
              : variant === "transparent"
                ? "text-white/90"
                : "text-[var(--brand-primary)]"
          }`}
        />
        <span>{activeOption.short}</span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 opacity-75 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Language options"
          className={`absolute top-full z-[70] mt-1.5 min-w-[172px] rounded-[6px] border border-stone-200 bg-white p-1 shadow-lg text-slate-800 ${
            align === "left" ? "left-0" : "right-0"
          }`}
        >
          {SITE_LANGUAGES.map((option) => {
            const isSelected = language === option.code;
            return (
              <button
                key={option.code}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  setOpen(false);
                  setLanguage(option.code);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[var(--brand-primary)]/[0.08] font-semibold text-[var(--brand-primary)]"
                    : "font-medium text-slate-700 hover:bg-stone-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="inline-block w-5 text-[10.5px] font-bold tracking-wide text-slate-400">
                    {option.short}
                  </span>
                  <span>{option.label}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  {option.code === defaultLanguage && (
                    <span className="text-[10px] font-normal text-slate-400">
                      Default
                    </span>
                  )}
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
