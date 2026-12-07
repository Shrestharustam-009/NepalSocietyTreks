"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Expand,
  ExternalLink,
  X,
} from "lucide-react";
import {
  BoudhanathWatermark,
  EndlessKnotEmblem,
  NewariHeritageBorder,
} from "@/components/destinations/NepaliHeritageArt";
import type { CompanyCertificateDTO } from "@/lib/types";

export function CompanyCertificatesGallery({
  certificates,
}: {
  certificates: CompanyCertificateDTO[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "ArrowLeft" && certificates.length > 1) {
        setActiveIndex(
          (prev) =>
            ((prev ?? 0) - 1 + certificates.length) % certificates.length
        );
      } else if (e.key === "ArrowRight" && certificates.length > 1) {
        setActiveIndex((prev) => ((prev ?? 0) + 1) % certificates.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, certificates.length]);

  const activeCert =
    activeIndex !== null ? certificates[activeIndex] ?? null : null;

  return (
    <>
      {/* Compact Top Heritage Band */}
      <div className="relative overflow-hidden bg-white border-b border-[#e6dfd3]">
        <BoudhanathWatermark className="absolute -bottom-1 right-4 h-24 sm:h-28 w-auto text-[#0f4c81]/[0.06]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-2.5">
          <nav
            aria-label="Breadcrumb"
            className="text-[11px] font-medium flex flex-wrap items-center gap-2 text-slate-500"
          >
            <Link
              href="/"
              className="hover:text-[var(--brand-primary)] transition-colors"
            >
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-[var(--brand-primary)] font-semibold">
              Company
            </span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#b7791f]">
                <EndlessKnotEmblem className="h-3.5 w-3.5" />
                <span>Official Registration &amp; Compliance</span>
              </p>
              <h1 className="font-heading text-[20px] sm:text-[24px] font-semibold text-slate-900 tracking-tight leading-snug">
                Company Details &amp; Official Certificates
              </h1>
              <p className="text-[12.5px] text-slate-600 leading-relaxed max-w-2xl">
                Official Government of Nepal PAN certificate, company registration
                papers, and licensed trekking accreditations.
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#faf5e8] border border-[#e5d5b3] px-2.5 py-1 text-[11px] font-semibold text-[#0f4c81] tabular-nums shrink-0">
              <Award className="h-3.5 w-3.5 text-[#b7791f] shrink-0" />
              <span>
                {certificates.length}{" "}
                {certificates.length === 1
                  ? "Verified Document"
                  : "Verified Documents"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Certificates Display Section */}
      <section
        id="certificates"
        data-company-certificates="true"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 scroll-mt-[145px]"
      >
        {certificates.length === 0 ? (
          <div className="max-w-xl mx-auto rounded-[8px] border border-[#e6dfd3] bg-white shadow-2xs overflow-hidden">
            <NewariHeritageBorder />
            <div className="p-8 text-center space-y-2.5">
              <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-[#faf7f1] border border-[#e6dfd3] text-[#b7791f]">
                <Award className="h-5 w-5" />
              </div>
              <h2 className="font-heading text-[16px] font-semibold text-slate-900">
                No Certificates Published Yet
              </h2>
              <p className="text-[12.5px] text-slate-600 leading-relaxed max-w-md mx-auto">
                Company registration documents, PAN/VAT certificates, and official
                trekking licenses uploaded from the Admin Company Portal will
                appear here automatically.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {certificates.map((cert, idx) => (
              <article
                key={cert.id}
                data-certificate-card="true"
                className="group rounded-[8px] border border-[#e6dfd3] bg-white overflow-hidden flex flex-col justify-between shadow-2xs hover:border-[var(--brand-primary)]/40 transition-colors"
              >
                <div>
                  <NewariHeritageBorder />
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Inspect ${cert.title}`}
                    className="relative block aspect-[4/3] w-full bg-[#faf7f1] border-b border-[#ece5d8] p-3 overflow-hidden cursor-pointer focus:outline-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cert.imageUrl}
                      alt={cert.title}
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-[6px] bg-slate-900/80 hover:bg-[var(--brand-primary)] px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition-colors">
                      <Expand className="h-3 w-3" />
                      <span>Inspect</span>
                    </span>
                  </button>

                  <div className="p-4 space-y-1.5">
                    <span className="inline-block rounded-[4px] bg-[#faf5e8] border border-[#e5d5b3] px-2 py-0.5 text-[10.5px] font-semibold text-[#b7791f]">
                      {cert.certificateType}
                    </span>
                    <h2 className="font-heading text-[14px] sm:text-[15px] font-semibold text-slate-900 leading-snug">
                      {cert.title}
                    </h2>
                    {(cert.issuer || cert.registrationNo) && (
                      <p className="text-[11.5px] font-medium text-slate-500 leading-snug">
                        {[cert.issuer, cert.registrationNo]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {cert.description && (
                      <p className="text-[12.5px] text-slate-600 leading-relaxed pt-0.5">
                        {cert.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t border-[#ece5d8] bg-[#fdfcf9] px-4 py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <Expand className="h-3.5 w-3.5" />
                    <span>Inspect Document</span>
                  </button>
                  <a
                    href={cert.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[var(--brand-primary)] transition-colors"
                  >
                    <span>Original</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Fullscreen Lightbox */}
      {activeCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeCert.title}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/95 p-4 sm:p-6 backdrop-blur-md"
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Close certificate lightbox"
            className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {certificates.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(
                    (prev) =>
                      ((prev ?? 0) - 1 + certificates.length) %
                      certificates.length
                  );
                }}
                aria-label="Previous certificate"
                className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(
                    (prev) => ((prev ?? 0) + 1) % certificates.length
                  );
                }}
                aria-label="Next certificate"
                className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl w-full flex flex-col items-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-[8px] bg-white p-2 sm:p-3 shadow-2xl max-h-[78vh] flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeCert.imageUrl}
                alt={activeCert.title}
                className="max-h-[74vh] w-auto max-w-full object-contain"
              />
            </div>

            <div className="text-center space-y-1 max-w-2xl">
              <p className="text-[11px] font-medium text-[#e9cf9b]">
                {(activeIndex ?? 0) + 1} / {certificates.length} ·{" "}
                {activeCert.certificateType}
              </p>
              <h3 className="font-heading text-[16px] sm:text-[18px] font-semibold text-white">
                {activeCert.title}
              </h3>
              {(activeCert.issuer || activeCert.registrationNo) && (
                <p className="text-xs text-white/75">
                  {[activeCert.issuer, activeCert.registrationNo]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              <a
                href={activeCert.imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7dd3fc] hover:underline pt-1"
              >
                <span>Open Original Image</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
