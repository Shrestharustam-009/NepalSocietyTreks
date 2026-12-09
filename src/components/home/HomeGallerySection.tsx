"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  Maximize2,
  X,
} from "lucide-react";

type GalleryCategory =
  | "all"
  | "Everest & Khumbu"
  | "Annapurna & Manaslu"
  | "Culture & Sherpa Life"
  | "High Passes & Peaks";

interface GalleryPhoto {
  id: string;
  category: Exclude<GalleryCategory, "all">;
  title: string;
  location: string;
  season: string;
  image: string;
}

const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: "gal-1",
    category: "Everest & Khumbu",
    title: "First Light on Everest & Nuptse Ridge",
    location: "Kala Patthar • 5,545 m",
    season: "Autumn Expedition",
    image: "/images/hero-everest-sunrise.jpg",
  },
  {
    id: "gal-2",
    category: "High Passes & Peaks",
    title: "Alpine Ridge Traverse Above the Clouds",
    location: "Thorong La / High Pass • 5,416 m",
    season: "Spring Ascent",
    image: "/images/trips/gokyo.jpg",
  },
  {
    id: "gal-3",
    category: "Annapurna & Manaslu",
    title: "Glacial Peaks of Manaslu & Larkya La",
    location: "Manaslu Circuit • 5,106 m",
    season: "Autumn Trek",
    image: "/images/trips/manaslu.jpg",
  },
  {
    id: "gal-4",
    category: "Culture & Sherpa Life",
    title: "High-Altitude Expedition Trail Crossing",
    location: "Khumbu Valley • 4,410 m",
    season: "Safety & Acclimatization",
    image: "/images/about-himalayan-trail.jpg",
  },
  {
    id: "gal-5",
    category: "Annapurna & Manaslu",
    title: "Annapurna Sanctuary Morning Glow",
    location: "Annapurna Base Camp • 4,130 m",
    season: "Spring Trek",
    image: "/images/trips/annapurna.jpg",
  },
  {
    id: "gal-6",
    category: "High Passes & Peaks",
    title: "High Himalayan Crest & Snow Cornices",
    location: "Imja Tse / High Camp • 6,189 m",
    season: "Climbing Season",
    image: "/images/trips/peak.jpg",
  },
  {
    id: "gal-7",
    category: "Everest & Khumbu",
    title: "Ama Dablam & Sagarmatha Valley Trail",
    location: "Sagarmatha National Park • 4,940 m",
    season: "Autumn Trek",
    image: "/images/trips/everest.jpg",
  },
  {
    id: "gal-8",
    category: "Culture & Sherpa Life",
    title: "Ancient Trans-Himalayan Desert Cliffs",
    location: "Upper Mustang • 3,840 m",
    season: "Monsoon-Safe Trek",
    image: "/images/trips/mustang.jpg",
  },
];

const GALLERY_TABS: { key: GalleryCategory; label: string }[] = [
  { key: "all", label: "All Expeditions" },
  { key: "Everest & Khumbu", label: "Everest & Khumbu" },
  { key: "Annapurna & Manaslu", label: "Annapurna & Manaslu" },
  { key: "Culture & Sherpa Life", label: "Culture & Sherpa Life" },
  { key: "High Passes & Peaks", label: "High Passes & Peaks" },
];

export function HomeGallerySection() {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visiblePhotos = useMemo(() => {
    if (activeCategory === "all") return GALLERY_PHOTOS;
    return GALLERY_PHOTOS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const stepLightbox = useCallback(
    (delta: number) => {
      setLightboxIndex((prev) => {
        if (prev === null || visiblePhotos.length === 0) return null;
        return (prev + delta + visiblePhotos.length) % visiblePhotos.length;
      });
    },
    [visiblePhotos.length]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, stepLightbox]);

  const activePhoto =
    lightboxIndex !== null ? visiblePhotos[lightboxIndex] ?? null : null;

  return (
    <section
      id="gallery-section"
      data-gallery-section="true"
      className="w-full py-10 sm:py-12 bg-slate-50 border-b border-slate-200/70"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-6 h-[2px] bg-himalaya-600" />
              <span className="text-[13.5px] font-extrabold uppercase tracking-[0.16em] text-himalaya-600">
                Expedition Field Archive
              </span>
            </div>
            <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] text-himalaya-900 tracking-tight">
              Himalayan Expedition Gallery
            </h2>
            <p className="text-[15.5px] sm:text-[17px] text-slate-600 mt-1.5 max-w-lg leading-relaxed">
              Real trail moments captured by our Sherpa leaders and trekkers
              across high passes, glacial lakes, and ancient monasteries.
            </p>
          </div>

          {/* 5 Structured Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {GALLERY_TABS.map((tab) => {
              const active = activeCategory === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveCategory(tab.key);
                    setLightboxIndex(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-[13.5px] transition-colors cursor-pointer ${
                    active
                      ? "font-bold bg-himalaya-600 text-white shadow-2xs"
                      : "font-semibold bg-white border border-slate-200 text-slate-700 hover:border-himalaya-600"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Structured 4-Column Photo Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visiblePhotos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="text-left cursor-pointer bg-white rounded-xl border border-slate-200/85 overflow-hidden shadow-2xs hover:shadow-card-hover transition-all duration-300 group flex flex-col"
            >
              <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.image}
                  alt={photo.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                <span className="absolute top-2.5 left-2.5 bg-himalaya-950/75 backdrop-blur-xs text-white text-[12px] font-bold px-2.5 py-0.5 rounded-full">
                  {photo.category}
                </span>
                <span className="absolute bottom-2.5 right-2.5 w-7 h-7 rounded-full bg-white/90 text-himalaya-900 flex items-center justify-center shadow-sm">
                  <Expand className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between w-full">
                <h3 className="font-display font-bold text-[15px] text-himalaya-950 group-hover:text-himalaya-600 transition-colors line-clamp-1">
                  {photo.title}
                </h3>
                <div className="flex items-center justify-between gap-1.5 text-[12.5px] text-slate-500 mt-1.5 pt-1.5 border-t border-slate-100">
                  <span className="font-semibold text-himalaya-700 truncate">
                    {photo.location}
                  </span>
                  <span className="shrink-0">{photo.season}</span>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Bottom Slideshow Trigger Bar */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white px-4.5 py-3 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center gap-2.5 text-[14.5px] text-slate-600">
            <span className="w-8 h-8 rounded-lg bg-himalaya-50 text-himalaya-600 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </span>
            <span>
              Click any photograph to inspect full-resolution trail framing,
              elevation, and season metadata.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="inline-flex items-center gap-1.5 bg-himalaya-900 hover:bg-himalaya-600 text-white text-[13.5px] font-bold px-4 py-2 rounded-full transition-colors shrink-0 cursor-pointer"
          >
            <span>Launch Fullscreen Slideshow</span>
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[100] bg-himalaya-950/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close Lightbox"
              className="absolute -top-12 right-0 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative w-full overflow-hidden rounded-3xl bg-black border border-white/15 shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePhoto.image}
                alt={activePhoto.title}
                className="w-full max-h-[72vh] object-contain mx-auto"
              />

              {visiblePhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepLightbox(-1)}
                    aria-label="Previous photo"
                    className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-himalaya-950/80 hover:bg-himalaya-600 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepLightbox(1)}
                    aria-label="Next photo"
                    className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-himalaya-950/80 hover:bg-himalaya-600 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="mt-4 w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white px-2">
              <div>
                <h3 className="font-display font-bold text-base sm:text-lg">
                  {activePhoto.title}
                </h3>
                <p className="text-xs text-sky-200/85 mt-0.5">
                  {activePhoto.location} • {activePhoto.category} •{" "}
                  {activePhoto.season}
                </p>
              </div>
              <span className="text-xs font-display font-bold text-amberpeak-500 tabular-nums shrink-0">
                {lightboxIndex + 1} / {visiblePhotos.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
