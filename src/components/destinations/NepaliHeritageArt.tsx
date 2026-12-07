import type { SVGProps } from "react";

/**
 * Pure, lightweight Nepali traditional vector artworks for /destinations/[slug].
 * All watermarks avoid blur filters or continuous animations to keep scrolling at 60fps.
 */

export function NewariHeritageBorder({
  tone = "heritage",
}: {
  tone?: "heritage" | "pine" | "terracotta";
}) {
  const gradientClass =
    tone === "pine"
      ? "from-[#0f766e] via-[#c89b3c] to-[#0f766e]"
      : tone === "terracotta"
        ? "from-[#9a3412] via-[#c89b3c] to-[#9a3412]"
        : "from-[#0f4c81] via-[#c89b3c] to-[#0f4c81]";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none h-[2.5px] w-full bg-gradient-to-r ${gradientClass} opacity-85`}
    />
  );
}

/**
 * Shrivatsa (Tibetan-Nepali Endless Knot) small crisp emblem for section headings.
 */
export function EndlessKnotEmblem({
  className = "h-4 w-4",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`pointer-events-none select-none shrink-0 ${className}`}
      {...props}
    >
      <path d="M12 3l3.2 3.2L12 9.4 8.8 6.2 12 3Z" />
      <path d="M12 14.6l3.2 3.2L12 21l-3.2-3.2 3.2-3.2Z" />
      <path d="M3 12l3.2-3.2L9.4 12 6.2 15.2 3 12Z" />
      <path d="M14.6 12l3.2-3.2L21 12l-3.2 3.2-3.2-3.2Z" />
      <path d="M8.8 6.2l6.4 6.4M15.2 6.2l-6.4 6.4M8.8 11.4l6.4 6.4M15.2 11.4l-6.4 6.4" />
    </svg>
  );
}

/**
 * Eight-petal Himalayan lotus & diamond marker for trip highlight items.
 */
export function LotusDiamondBullet({
  className = "h-3.5 w-3.5",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`pointer-events-none select-none shrink-0 ${className}`}
      {...props}
    >
      <path d="M10 2.5C11.8 5.2 12.2 7.5 10 10c-2.2-2.5-1.8-4.8 0-7.5Z" />
      <path d="M10 10c2.7-1.6 5.1-1.3 6.8.7-2 1.7-4.4 1.5-6.8-.7Z" />
      <path d="M10 10c-2.7-1.6-5.1-1.3-6.8.7 2 1.7 4.4 1.5 6.8-.7Z" />
      <path d="M5.2 14.2c1.5-1.2 3.1-1.4 4.8-.6 1.7-.8 3.3-.6 4.8.6-1.6 1.8-3.2 2.4-4.8 2.4s-3.2-.6-4.8-2.4Z" />
    </svg>
  );
}

/**
 * Boudhanath Stupa & Wisdom Eyes architectural line-art watermark (Overview).
 */
export function BoudhanathWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="boudhanath"
      aria-hidden="true"
      viewBox="0 0 240 165"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Concentric halo arcs behind the stupa */}
      <path
        d="M44 156 A78 78 0 0 1 200 156"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.1"
        strokeDasharray="3 4"
      />
      <path
        d="M66 156 A56 56 0 0 1 178 156"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      {/* Stepped mandala base terraces */}
      <rect x="26" y="148" width="192" height="10" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="44" y="138" width="156" height="10" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="60" y="129" width="124" height="9" rx="1" stroke="currentColor" strokeWidth="1.3" />
      {/* Great white hemisphere dome */}
      <path
        d="M68 129 C68 82, 176 82, 176 129 Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {/* Harmika box + Wisdom Eyes */}
      <rect x="108" y="64" width="28" height="18" stroke="currentColor" strokeWidth="1.4" />
      <path d="M112 72 Q116.5 69 120 72 Q116.5 74.5 112 72 Z" stroke="currentColor" strokeWidth="1" />
      <path d="M124 72 Q128.5 69 132 72 Q128.5 74.5 124 72 Z" stroke="currentColor" strokeWidth="1" />
      <circle cx="122" cy="76.5" r="1.3" fill="currentColor" />
      {/* 13-stepped spire & gilded umbrella finial */}
      <path d="M114 64 L122 24 L130 64 Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.3" />
      <line x1="115" y1="56" x2="129" y2="56" stroke="currentColor" strokeWidth="1" />
      <line x1="117" y1="48" x2="127" y2="48" stroke="currentColor" strokeWidth="1" />
      <line x1="119" y1="40" x2="125" y2="40" stroke="currentColor" strokeWidth="1" />
      <line x1="122" y1="14" x2="122" y2="24" stroke="currentColor" strokeWidth="1.5" />
      <path d="M116 20 Q122 15 128 20" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="122" cy="12" r="2" fill="currentColor" />
      {/* Festooned prayer-flag strings */}
      <path d="M122 28 Q78 86 38 148" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
      <path d="M122 28 Q166 86 206 148" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
    </svg>
  );
}

/**
 * Himalayan mountain ridge & traditional Mani prayer-wheel silhouette (Facts & Weather).
 */
export function PrayerWheelRidgeWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="prayer-wheel-ridge"
      aria-hidden="true"
      viewBox="0 0 320 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Distant Himalayan Peaks */}
      <path
        d="M0 94 L46 58 L84 74 L136 28 L178 62 L218 42 L262 72 L292 50 L320 74 L320 96 L0 96 Z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M0 94 L46 58 L84 74 L136 28 L178 62 L218 42 L262 72 L292 50 L320 74"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* Traditional Three Prayer Wheels on Monastery Wall */}
      <rect x="218" y="82" width="84" height="12" rx="1" stroke="currentColor" strokeWidth="1.2" />
      {[232, 260, 288].map((cx) => (
        <g key={cx}>
          <rect
            x={cx - 8}
            y="48"
            width="16"
            height="32"
            rx="2"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <line x1={cx - 8} y1="56" x2={cx + 8} y2="56" stroke="currentColor" strokeWidth="1" />
          <line x1={cx - 8} y1="72" x2={cx + 8} y2="72" stroke="currentColor" strokeWidth="1" />
          <path d={`M${cx - 6} 48 L${cx} 40 L${cx + 6} 48`} stroke="currentColor" strokeWidth="1.2" />
          <line x1={cx} y1="36" x2={cx} y2="48" stroke="currentColor" strokeWidth="1.2" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Multi-tiered Pashupatinath Pagoda roofs & Himalayan silhouettes (Highlights).
 */
export function PagodaHimalayaWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="pagoda-himalaya"
      aria-hidden="true"
      viewBox="0 0 420 155"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Himalayan Backdrop */}
      <path
        d="M0 154 L72 96 L128 122 L205 56 L268 104 L340 44 L420 112 L420 155 L0 155 Z"
        fill="currentColor"
        fillOpacity="0.2"
      />
      <path
        d="M0 154 L72 96 L128 122 L205 56 L268 104 L340 44 L420 112"
        stroke="currentColor"
        strokeOpacity="0.48"
        strokeWidth="1.25"
      />
      {/* Traditional Three-Tiered Newari Pagoda on Right */}
      <rect x="278" y="142" width="106" height="12" stroke="currentColor" strokeWidth="1.3" />
      <rect x="294" y="114" width="74" height="28" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.3" />
      <path d="M276 116 Q331 106 386 116 L374 102 Q331 96 288 102 Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.3" />
      <rect x="304" y="82" width="54" height="20" stroke="currentColor" strokeWidth="1.3" />
      <path d="M286 84 Q331 74 376 84 L364 70 Q331 64 298 70 Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.3" />
      <rect x="314" y="54" width="34" height="16" stroke="currentColor" strokeWidth="1.2" />
      <path d="M298 56 Q331 46 364 56 L352 43 Q331 38 310 43 Z" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="1.2" />
      {/* Gajur Finial Spire */}
      <path d="M325 41 L331 20 L337 41 Z" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="331" cy="17" r="2.2" fill="currentColor" />
    </svg>
  );
}

/**
 * Himalayan Chorten, Mani wall & winding alpine trail (Short Itinerary).
 */
export function ChortenTrailWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="chorten-trail"
      aria-hidden="true"
      viewBox="0 0 260 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Winding Trail Curve */}
      <path
        d="M8 116 C64 98, 92 108, 138 92 C176 79, 200 88, 252 68"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="4 4"
      />
      {/* Mountain Silhouettes */}
      <path
        d="M30 118 L92 66 L142 98 L194 52 L258 96 L258 120 L30 120 Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      {/* Mani Wall */}
      <rect x="128" y="102" width="48" height="14" rx="1" stroke="currentColor" strokeWidth="1.3" />
      <line x1="133" y1="109" x2="171" y2="109" stroke="currentColor" strokeWidth="1" />
      {/* Chorten Shrine */}
      <rect x="184" y="96" width="38" height="20" stroke="currentColor" strokeWidth="1.4" />
      <rect x="190" y="88" width="26" height="8" stroke="currentColor" strokeWidth="1.3" />
      <path d="M193 88 C193 70, 213 70, 213 88 Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
      <rect x="198" y="64" width="10" height="7" stroke="currentColor" strokeWidth="1.2" />
      <path d="M200 64 L203 44 L206 64 Z" stroke="currentColor" strokeWidth="1.2" />
      {/* Prayer Pole + Catenary String */}
      <line x1="238" y1="36" x2="238" y2="116" stroke="currentColor" strokeWidth="1.5" />
      <path d="M203 45 Q220 56 238 40" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
    </svg>
  );
}

/**
 * Carved Newari Arch (Torana) & Mandala corner filigree (Detailed Itinerary).
 */
export function NewariArchWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="newari-arch"
      aria-hidden="true"
      viewBox="0 0 180 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M18 134 C18 68, 72 22, 134 22 C152 22, 166 26, 174 32"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M34 134 C34 78, 80 38, 134 38 C149 38, 162 42, 174 48"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      {/* Traditional Carved Floral Roundel */}
      <circle cx="128" cy="84" r="34" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="128" cy="84" r="22" stroke="currentColor" strokeWidth="1.1" strokeDasharray="3 3" />
      <circle cx="128" cy="84" r="8" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.2" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = (128 + Math.cos(rad) * 11).toFixed(1);
        const y1 = (84 + Math.sin(rad) * 11).toFixed(1);
        const x2 = (128 + Math.cos(rad) * 32).toFixed(1);
        const y2 = (84 + Math.sin(rad) * 32).toFixed(1);
        return (
          <line
            key={deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth="1.1"
          />
        );
      })}
    </svg>
  );
}

/**
 * Traditional Nepali Eight-Petal Mandala Lotus geometric watermark (Includes).
 */
export function MandalaLotusWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="mandala-lotus"
      aria-hidden="true"
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      <circle cx="150" cy="150" r="118" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" />
      <circle cx="150" cy="150" r="92" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="150" cy="150" r="64" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="150" cy="150" r="34" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.4" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = (150 + Math.cos(rad) * 36).toFixed(1);
        const y1 = (150 + Math.sin(rad) * 36).toFixed(1);
        const x2 = (150 + Math.cos(rad) * 90).toFixed(1);
        const y2 = (150 + Math.sin(rad) * 90).toFixed(1);
        return (
          <g key={deg}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="1" />
            <circle cx={x2} cy={y2} r="3" fill="currentColor" fillOpacity="0.45" />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Newari Aankhijhyal (carved wooden geometric window lattice) watermark (Excludes).
 */
export function NewariLatticeWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="newari-lattice"
      aria-hidden="true"
      viewBox="0 0 170 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Outer Carved Window Frame */}
      <rect x="22" y="16" width="136" height="122" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <rect x="32" y="26" width="116" height="102" rx="2" stroke="currentColor" strokeWidth="1.2" />
      {/* Lattice Diagonal Diamond Web */}
      <path
        d="M32 77 L90 26 L148 77 L90 128 Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M61 51.5 L119 51.5 L119 102.5 L61 102.5 Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <line x1="90" y1="26" x2="90" y2="128" stroke="currentColor" strokeWidth="1.1" />
      <line x1="32" y1="77" x2="148" y2="77" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="90" cy="77" r="10" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/**
 * Sacred Nepali Brass Kalasha Vessel & Mandala Rosette watermark (Cost).
 */
export function KalashaRosetteWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="kalasha-rosette"
      aria-hidden="true"
      viewBox="0 0 190 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Background Rosette */}
      <circle cx="114" cy="84" r="56" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.1" strokeDasharray="3 4" />
      <circle cx="114" cy="84" r="42" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      {/* Kalasha Vessel Body */}
      <ellipse cx="114" cy="134" rx="26" ry="5" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M84 102 C84 78, 144 78, 144 102 C144 120, 128 128, 114 129 C100 128, 84 120, 84 102 Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {/* Kalasha Neck & Flared Rim */}
      <path d="M98 78 C102 68, 102 62, 94 56 L134 56 C126 62, 126 68, 130 78" stroke="currentColor" strokeWidth="1.4" />
      {/* Sacred Coconut & Mango Leaves Crown */}
      <path d="M101 56 C103 41, 125 41, 127 56" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
      <path d="M94 56 Q80 42 74 52 Q86 58 96 56" stroke="currentColor" strokeWidth="1.2" />
      <path d="M134 56 Q148 42 154 52 Q142 58 132 56" stroke="currentColor" strokeWidth="1.2" />
      <path d="M114 42 L114 26" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="114" cy="23" r="2.2" fill="currentColor" />
    </svg>
  );
}

/**
 * Eight-Direction Himalayan Compass Rose (Astadal) & Topographic Contours (Map).
 */
export function AstadalCompassWatermark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      data-nepali-art="astadal-compass"
      aria-hidden="true"
      viewBox="0 0 180 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Topographic Elevation Rings */}
      <ellipse cx="105" cy="82" rx="68" ry="58" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="4 4" />
      <ellipse cx="105" cy="82" rx="48" ry="41" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.1" />
      {/* Main N-S-E-W Star Rays */}
      <path d="M105 16 L113 74 L170 82 L113 90 L105 148 L97 90 L40 82 L97 74 Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.3" />
      {/* Diagonal NE-NW-SE-SW Rays */}
      <path d="M68 45 L102 78 L142 45 L108 82 L142 119 L105 86 L68 119 L101 82 Z" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="105" cy="82" r="7" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
