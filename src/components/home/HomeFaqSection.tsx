"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, HelpCircle } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import type { HomepageConfigDTO, SiteFaqDTO } from "@/lib/types";

export function HomeFaqSection({
  config,
  faqs,
}: {
  config: HomepageConfigDTO;
  faqs: SiteFaqDTO[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [openId, setOpenId] = useState<string | null>(() => faqs[0]?.id ?? null);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(faqs.map((f) => f.category.trim()).filter(Boolean))
    );
    return ["All", ...unique];
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    if (selectedCategory === "All") return faqs;
    return faqs.filter((f) => f.category === selectedCategory);
  }, [faqs, selectedCategory]);

  if (faqs.length === 0) {
    return null;
  }

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };

  return (
    <section
      data-home-faqs="true"
      className="w-full bg-[#faf9f6] border-t border-stone-200/80 py-11 sm:py-14"
    >
      <JsonLd data={faqJsonLd} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Heading Row — uniform with RegionsSliderSection, Why Choose Us & BlogSliderSection */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: config.primaryColor }}
            >
              FREQUENTLY ASKED QUESTIONS
            </p>

            <h2 className="font-heading text-[24px] sm:text-[30px] font-semibold text-slate-900 tracking-tight leading-snug">
              Essential Answers Before You Trek
            </h2>

            <p className="text-[14.5px] sm:text-[16px] text-slate-500 leading-relaxed max-w-2xl">
              Clear answers about permits, altitude safety, seasons, crew
              standards, and booking payments from our Kathmandu team.
            </p>
          </div>

          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 self-start md:self-end shrink-0 rounded-[6px] border border-stone-300 bg-white px-4 py-2 text-[13.5px] font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors"
          >
            <span>Ask a Question</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Category Filter Pills (shown when >1 category) */}
        {categories.length > 2 && (
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    const nextList =
                      cat === "All"
                        ? faqs
                        : faqs.filter((f) => f.category === cat);
                    setOpenId(nextList[0]?.id ?? null);
                  }}
                  className={`rounded-[6px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "text-white"
                      : "border border-stone-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                  style={
                    active ? { backgroundColor: config.primaryColor } : undefined
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Accordion Grid */}
        <div className="space-y-3">
          {filteredFaqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                data-faq-item="true"
                className={`rounded-[8px] border bg-white transition-colors ${
                  isOpen
                    ? "border-slate-300 shadow-[0_4px_14px_rgba(15,23,42,0.05)]"
                    : "border-stone-200/90 hover:border-stone-300"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#faf9f6] border border-stone-200"
                      style={{ color: config.primaryColor }}
                    >
                      <HelpCircle className="h-4 w-4" />
                    </span>
                    <span className="font-heading text-[15.5px] sm:text-[16.5px] font-semibold text-slate-900 leading-snug">
                      {faq.question}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {faq.category && (
                      <span className="hidden sm:inline-block rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2.5 py-0.5 text-[11px] font-semibold text-[#b7791f]">
                        {faq.category}
                      </span>
                    )}
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-slate-900" : ""
                      }`}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-stone-100 px-5 sm:px-6 py-4 pl-14 sm:pl-16 text-[14.5px] sm:text-[15px] text-slate-600 leading-relaxed whitespace-pre-line">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
