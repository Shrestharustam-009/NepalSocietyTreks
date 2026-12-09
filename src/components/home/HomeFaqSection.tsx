"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import type { HomepageConfigDTO, SiteFaqDTO } from "@/lib/types";

interface FaqRow {
  id: string;
  question: string;
  answer: string;
}

const DEFAULT_FAQS: FaqRow[] = [
  {
    id: "default-1",
    question:
      "What types of trekking and tour packages does Nepal Society Treks offer?",
    answer:
      "We offer classic teahouse treks (Everest Base Camp, Annapurna Base Camp, Annapurna Circuit, Langtang), restricted-area adventures (Manaslu Circuit, Upper Mustang, Kanchenjunga), peak climbing, helicopter tours, and cultural journeys across Nepal, Tibet, and Bhutan.",
  },
  {
    id: "default-2",
    question: "Can I customize a trekking or tour itinerary?",
    answer:
      "Yes! Every itinerary can be tailored to your walking pace, extra acclimatization days, preferred departure dates, private group size, or hotel and lodge comfort level.",
  },
  {
    id: "default-3",
    question: "Do I require prior trekking experience to book a trip in Nepal?",
    answer:
      "Prior multi-day hiking experience is helpful for high-pass or strenuous treks like Everest Base Camp, Manaslu Circuit, or Three High Passes, while moderate treks like Poon Hill, Langtang, or Annapurna Base Camp suit fit first-time Himalayan trekkers.",
  },
  {
    id: "default-4",
    question: "What services are included when booking a trip with us?",
    answer:
      "Standard packages include trekking permits and conservation fees, domestic flights or ground transfers as listed, teahouse accommodation, daily trail meals, a licensed native guide and porter support, pulse oximeter monitoring, and Kathmandu airport transfers.",
  },
  {
    id: "default-5",
    question: "What is the best time of year for trekking in Nepal?",
    answer:
      "Spring (March–May) and Autumn (September–November) offer the clearest mountain views and mild trail temperatures. Rain-shadow regions like Upper Mustang and Dolpo are also excellent during summer months.",
  },
  {
    id: "default-6",
    question: "How do your guides manage altitude sickness (AMS) on high treks?",
    answer:
      "We build acclimatization days into every high-altitude itinerary, monitor oxygen saturation and resting heart rate daily with pulse oximeters, and maintain direct 24/7 Kathmandu rescue coordination.",
  },
  {
    id: "default-7",
    question: "How do I reserve my trek and what payment options are available?",
    answer:
      "You can submit an enquiry online, by email, or via WhatsApp directly with our Kathmandu team. We confirm your permits and dates with a transparent deposit and no hidden fees.",
  },
  {
    id: "default-8",
    question: "Do you provide sleeping bags, down jackets, or duffel bags?",
    answer:
      "Yes, complimentary expedition duffel bags are provided on arrival in Kathmandu, and quality 4-season sleeping bags and down jackets can be arranged on request prior to departure.",
  },
];

export function HomeFaqSection({
  config: _config,
  faqs,
}: {
  config: HomepageConfigDTO;
  faqs: SiteFaqDTO[];
}) {
  const allFaqs: FaqRow[] = faqs.length > 0 ? faqs : DEFAULT_FAQS;
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [showingAll, setShowingAll] = useState(false);

  const visibleFaqs = showingAll ? allFaqs : allFaqs.slice(0, 7);

  const toggleRow = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: allFaqs.map((f) => ({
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
      id="faq-section"
      data-home-faqs="true"
      className="w-full py-10 lg:py-13 bg-white"
    >
      <JsonLd data={faqJsonLd} />
      <div className="max-w-3xl mx-auto px-5 sm:px-8">
        {/* Centered Header */}
        <div className="text-center mb-7">
          <div className="text-[13.5px] font-bold uppercase tracking-[0.16em] text-amberpeak-600 mb-1.5">
            What people ask
          </div>
          <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] text-himalaya-900 tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        {/* Elevated Single White Rounded Card Container */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card px-5 sm:px-8 py-2 sm:py-3 divide-y divide-slate-100">
          {visibleFaqs.map((faq, idx) => {
            const isOpen = Boolean(openIds[faq.id]);
            const num = String(idx + 1).padStart(2, "0");

            return (
              <div
                key={faq.id}
                data-faq-item="true"
                className="py-3.5 first:pt-2.5 last:pb-2.5"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleRow(faq.id)}
                  className="w-full flex items-center justify-between gap-3 text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-7.5 h-7.5 rounded-full bg-himalaya-900 text-white text-[13px] font-display font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {num}
                    </span>
                    <span className="font-display font-bold text-[16.5px] sm:text-[17.5px] text-himalaya-950 group-hover:text-himalaya-600 transition-colors leading-snug">
                      {faq.question}
                    </span>
                  </div>

                  <span className="w-7 h-7 rounded-md border border-emerald-700/35 text-emerald-700 group-hover:bg-emerald-700 group-hover:text-white flex items-center justify-center shrink-0 font-bold text-base leading-none transition-colors">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                {isOpen && (
                  <div className="pl-11 pr-4 sm:pr-6 pt-2.5 text-[16px] text-slate-600 leading-relaxed whitespace-pre-line">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Centered Pill Button 'Explore All' with Circular Dark-Navy Diagonal Arrow */}
        <div className="mt-7 flex justify-center">
          {allFaqs.length > 7 ? (
            <button
              type="button"
              onClick={() => setShowingAll((prev) => !prev)}
              className="group inline-flex items-center gap-2.5 bg-white hover:bg-himalaya-50 border border-slate-300/90 pl-5 pr-2 py-2 rounded-full shadow-2xs transition-all cursor-pointer"
            >
              <span className="font-display font-bold text-[15.5px] text-himalaya-900">
                {showingAll ? "Show Less" : "Explore All"}
              </span>
              <span className="w-8 h-8 rounded-full bg-himalaya-900 group-hover:bg-himalaya-600 text-white flex items-center justify-center transition-colors">
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </button>
          ) : (
            <Link
              href="/contact"
              className="group inline-flex items-center gap-2.5 bg-white hover:bg-himalaya-50 border border-slate-300/90 pl-5 pr-2 py-2 rounded-full shadow-2xs transition-all"
            >
              <span className="font-display font-bold text-[15.5px] text-himalaya-900">
                Ask Our Team
              </span>
              <span className="w-8 h-8 rounded-full bg-himalaya-900 group-hover:bg-himalaya-600 text-white flex items-center justify-center transition-colors">
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
