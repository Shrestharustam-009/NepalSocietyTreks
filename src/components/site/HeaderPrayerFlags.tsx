"use client";

import { memo, useId, type CSSProperties } from "react";

type FlagColorKey = "blue" | "white" | "red" | "green" | "yellow";

interface FlagSpec {
  key: FlagColorKey;
  label: string;
  gradStart: string;
  gradEnd: string;
  ink: string;
  accent: string;
  borderAlpha: number;
  mantraPath: string;
  mantraStrokeWidth?: number;
}

const FLAG_CYCLE: FlagSpec[] = [
  {
    key: "blue",
    label: "OM",
    gradStart: "#1d4ed8",
    gradEnd: "#172554",
    ink: "#f0f9ff",
    accent: "#93c5fd",
    borderAlpha: 0.45,
    mantraPath:
      "M9.2 10.6c1.8-1.5 5.2-1.4 6.2.6.8 1.5-.3 3.2-2.2 3.3 2 .3 3 1.9 2.3 3.4-.9 1.8-4.4 2.3-6.1.9M14.2 11.8c1.6-2.2 4.6-2.4 5.9-.5 1 1.5.5 4.7-1.4 6.1M11.6 7.4c1.2-.8 3.2-.8 4.4 0M13.8 5.7a.7.7 0 1 0 0 1.4.7.7 0 0 0 0-1.4Z",
  },
  {
    key: "white",
    label: "MA",
    gradStart: "#ffffff",
    gradEnd: "#e2e8f0",
    ink: "#15803d",
    accent: "#166534",
    borderAlpha: 0.4,
    mantraPath:
      "M8.5 9.2h10.8M10.4 9.3v6.2c0 1.4 1.3 2.1 2.5 1.4 1-.6 1.6-2 1.8-3.8v4.6c0 1.5 1.4 2 2.4 1 1-.9 1.3-3.1 1.2-9.4",
  },
  {
    key: "red",
    label: "NI",
    gradStart: "#dc2626",
    gradEnd: "#991b1b",
    ink: "#fef08a",
    accent: "#fde047",
    borderAlpha: 0.45,
    mantraPath:
      "M9.4 10h9.4M10.8 10.1v7.6M13.4 11.4c1.5-.8 3.7-.3 4.2 1.2.5 1.4-.4 3.4-2.2 4.4-.9.5-1.5.9-1.7 1.8M12 7.8c1.4-1.3 4.1-1.3 5.2.2",
  },
  {
    key: "green",
    label: "PADME",
    gradStart: "#15803d",
    gradEnd: "#14532d",
    ink: "#fde047",
    accent: "#7dd3fc",
    borderAlpha: 0.42,
    mantraPath:
      "M8.2 9.6h11.6M10.1 9.7v5.5c0 1.7 1.8 2.4 3.1 1.4 1.1-.8 1.5-2.7 1.5-6.9M14.7 10.1v7.5M14.8 12.6c1.9-.6 3.5.7 3.2 2.5-.3 1.7-1.9 2.6-3.3 2.3",
  },
  {
    key: "yellow",
    label: "HUM",
    gradStart: "#fbbf24",
    gradEnd: "#d97706",
    ink: "#451a03",
    accent: "#7c2d12",
    borderAlpha: 0.4,
    mantraPath:
      "M9.1 9.8h9.8M11 9.9v4.5c1.8-.9 4.5-.5 5.4 1 .8 1.4 0 3.3-1.9 4.1M11.6 17.5c1.6 1.1 3.7 1.1 5 .1M12.5 7.4c1.3-.7 2.8-.7 4 0M14.5 5.6a.65.65 0 1 0 0 1.3.65.65 0 0 0 0-1.3Z",
  },
];

// Two traditional 5-color cycles (10 flags) per festooned span, matching the reference garland
const SPAN_FLAGS: FlagSpec[] = [...FLAG_CYCLE, ...FLAG_CYCLE];

function PrayerFlagSpan({
  spanIndex,
  idPrefix,
  isTransparent,
  compact,
}: {
  spanIndex: number;
  idPrefix: string;
  isTransparent: boolean;
  compact: boolean;
}) {
  const ropeStroke = isTransparent ? "#e2e8f0" : "#64748b";
  const ropeOpacity = isTransparent ? 0.85 : 0.65;
  const flagSizeClass = compact
    ? "w-[20px] h-[23px] sm:w-[22px] sm:h-[25px]"
    : "w-[21px] h-[24px] sm:w-[23px] sm:h-[26px]";

  return (
    <div className="relative h-full w-full flex-1 min-w-0">
      {/* Catenary Hemp Cord SVG */}
      <svg
        viewBox="0 0 400 44"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        <path
          d="M 0 4 Q 200 18 400 4"
          fill="none"
          stroke="#0f172a"
          strokeOpacity={isTransparent ? 0.35 : 0.14}
          strokeWidth="1.5"
        />
        <path
          d="M 0 3 Q 200 17 400 3"
          fill="none"
          stroke={ropeStroke}
          strokeOpacity={ropeOpacity}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="0" cy="3" r="1.8" fill={ropeStroke} fillOpacity={ropeOpacity} />
        <circle cx="400" cy="3" r="1.8" fill={ropeStroke} fillOpacity={ropeOpacity} />
      </svg>

      {/* 10 Hanging Flags Glued to Catenary Curve B(t) */}
      {SPAN_FLAGS.map((flag, idx) => {
        const t = (idx + 0.5) / SPAN_FLAGS.length;
        const xPct = (t * 100).toFixed(2);
        const ySvg = 3 + 2 * (1 - t) * t * 14;
        const yPct = ((ySvg / 44) * 100).toFixed(2);
        const tiltDeg = (
          Math.atan2(28 * (1 - 2 * t), 400) *
          (180 / Math.PI)
        ).toFixed(2);

        const globalIdx = spanIndex * SPAN_FLAGS.length + idx;
        const delaySec = -(globalIdx * 0.17).toFixed(2);
        const durSec = (3.3 + ((globalIdx * 7) % 5) * 0.18).toFixed(2);

        const waveStyle = {
          "--flag-tilt": `${tiltDeg}deg`,
          "--flag-delay": `${delaySec}s`,
          "--flag-dur": `${durSec}s`,
        } as CSSProperties;

        return (
          <span
            key={idx}
            className="absolute"
            style={{ left: `${xPct}%`, top: `${yPct}%` }}
          >
            <span className="block -translate-x-1/2 -translate-y-[1px]">
              <span
                className={`animate-prayer-flag relative block ${flagSizeClass}`}
                style={waveStyle}
              >
                <svg
                  viewBox="0 0 28 32"
                  className="h-full w-full overflow-visible"
                >
                  {/* Waving cloth body */}
                  <path
                    d="M 1 0.5 L 27 0.5 L 27 29.5 Q 20.5 31.4 14 29.4 Q 7.5 27.6 1 29.5 Z"
                    fill={`url(#${idPrefix}-cloth-${flag.key})`}
                    stroke={flag.ink}
                    strokeOpacity={flag.borderAlpha}
                    strokeWidth="0.65"
                  />
                  {/* Rope-stitched top sleeve */}
                  <rect
                    x="1"
                    y="0.5"
                    width="26"
                    height="2.1"
                    fill="#ffffff"
                    fillOpacity="0.22"
                  />
                  {/* Tibetan decorative frame */}
                  <rect
                    x="3.3"
                    y="4.1"
                    width="21.4"
                    height="22.8"
                    rx="0.6"
                    fill="none"
                    stroke={flag.ink}
                    strokeOpacity="0.58"
                    strokeWidth="0.7"
                    strokeDasharray="1.8 0.9"
                  />
                  {/* Decorative corner fretwork squares */}
                  <rect x="3.2" y="4" width="2" height="2" fill={flag.accent} fillOpacity="0.75" />
                  <rect x="22.8" y="4" width="2" height="2" fill={flag.accent} fillOpacity="0.75" />
                  <rect x="3.2" y="24.9" width="2" height="2" fill={flag.accent} fillOpacity="0.75" />
                  <rect x="22.8" y="24.9" width="2" height="2" fill={flag.accent} fillOpacity="0.75" />

                  {/* Vector Tibetan mantra calligraphy */}
                  <path
                    d={flag.mantraPath}
                    fill="none"
                    stroke={flag.ink}
                    strokeWidth={flag.mantraStrokeWidth ?? 1.65}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Crisp mantra syllable label */}
                  <text
                    x="14"
                    y="25.3"
                    textAnchor="middle"
                    fontSize="3.35"
                    fontWeight="800"
                    letterSpacing="0.35"
                    fill={flag.ink}
                  >
                    {flag.label}
                  </text>
                </svg>
              </span>
            </span>
          </span>
        );
      })}
    </div>
  );
}

function HeaderPrayerFlags({
  isTransparent = false,
  isScrolled: _isScrolled = false,
  compact = false,
}: {
  isTransparent?: boolean;
  isScrolled?: boolean;
  compact?: boolean;
}) {
  const rawId = useId();
  const idPrefix = rawId.replace(/[^a-zA-Z0-9_-]/g, "") || "pf";

  const heightClass = compact ? "h-[36px]" : "h-[40px] sm:h-[42px]";

  const backdropClass =
    isTransparent
      ? "bg-transparent"
      : "bg-gradient-to-b from-slate-50 via-white to-white border-b border-slate-100";

  return (
    <div
      data-prayer-flags="true"
      aria-hidden="true"
      style={{ contain: "layout paint style" }}
      className={`pointer-events-none select-none relative w-full overflow-hidden transition-colors duration-200 ${heightClass} ${backdropClass}`}
    >
      {/* Shared Cloth Gradients Scoped by Instance ID */}
      <svg width="0" height="0" className="absolute" focusable="false">
        <defs>
          {FLAG_CYCLE.map((spec) => (
            <linearGradient
              key={spec.key}
              id={`${idPrefix}-cloth-${spec.key}`}
              x1="0"
              y1="0"
              x2="0.2"
              y2="1"
            >
              <stop offset="0%" stopColor={spec.gradStart} />
              <stop offset="100%" stopColor={spec.gradEnd} />
            </linearGradient>
          ))}
        </defs>
      </svg>

      {compact ? (
        <div className="flex h-full w-full items-stretch">
          <PrayerFlagSpan
            spanIndex={0}
            idPrefix={idPrefix}
            isTransparent={isTransparent}
            compact
          />
          <PrayerFlagSpan
            spanIndex={1}
            idPrefix={idPrefix}
            isTransparent={isTransparent}
            compact
          />
        </div>
      ) : (
        <div className="flex h-full w-full items-stretch">
          <div className="flex-1 min-w-0 h-full">
            <PrayerFlagSpan
              spanIndex={0}
              idPrefix={idPrefix}
              isTransparent={isTransparent}
              compact={false}
            />
          </div>
          <div className="hidden md:block flex-1 min-w-0 h-full">
            <PrayerFlagSpan
              spanIndex={1}
              idPrefix={idPrefix}
              isTransparent={isTransparent}
              compact={false}
            />
          </div>
          <div className="hidden xl:block flex-1 min-w-0 h-full">
            <PrayerFlagSpan
              spanIndex={2}
              idPrefix={idPrefix}
              isTransparent={isTransparent}
              compact={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(HeaderPrayerFlags);
