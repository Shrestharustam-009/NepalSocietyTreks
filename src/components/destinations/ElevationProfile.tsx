"use client";

import { useId, useMemo, useState } from "react";

export interface ProfilePoint {
  label: string;
  altitude: number;
  sub?: string;
}

interface Props {
  points: ProfilePoint[];
  className?: string;
  height?: number;
  showLabels?: boolean;
  interactive?: boolean;
  animateKey?: string;
}

const W = 1000;

export function ElevationProfile({
  points,
  className = "",
  height = 240,
  showLabels = false,
  interactive = true,
}: Props) {
  const gid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const H = height;
  const padTop = 54;
  const padBottom = showLabels ? 34 : 12;

  const { coords, line, area, max } = useMemo(() => {
    const alts = points.map((p) => p.altitude);
    const min = Math.min(...alts);
    const max = Math.max(...alts);
    const span = Math.max(max - min, 1);
    const n = points.length;
    const coords = points.map((p, i) => ({
      x: n === 1 ? W / 2 : (i / (n - 1)) * W,
      y: padTop + (1 - (p.altitude - min) / span) * (H - padTop - padBottom),
    }));
    const first = coords[0] ?? { x: 0, y: H };
    let line = `M ${first.x} ${first.y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p1 = coords[i]!;
      const p2 = coords[i + 1]!;
      const p0 = coords[i - 1] ?? p1;
      const p3 = coords[i + 2] ?? p2;
      const t = 0.18;
      line += ` C ${p1.x + (p2.x - p0.x) * t} ${p1.y + (p2.y - p0.y) * t}, ${
        p2.x - (p3.x - p1.x) * t
      } ${p2.y - (p3.y - p1.y) * t}, ${p2.x} ${p2.y}`;
    }
    const area = `${line} L ${W} ${H} L 0 ${H} Z`;
    return { coords, line, area, min, max };
  }, [points, H, padTop, padBottom]);

  const peakIndex = points.findIndex((p) => p.altitude === max);

  return (
    <div className={`relative w-full ${className}`}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible"
        style={{ height }}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          if (!interactive) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * W;
          let best = 0;
          coords.forEach((c, i) => {
            if (Math.abs(c.x - x) < Math.abs(coords[best]!.x - x)) best = i;
          });
          setHover(best);
        }}
      >
        <defs>
          <linearGradient id={`fill-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f4c81" stopOpacity="0.2" />
            <stop offset="65%" stopColor="#c89b3c" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#faf7f1" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`stroke-${gid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0f4c81" />
            <stop offset="65%" stopColor="#1d5fa3" />
            <stop offset="100%" stopColor="#b7791f" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1="0"
            x2={W}
            y1={padTop + f * (H - padTop - padBottom)}
            y2={padTop + f * (H - padTop - padBottom)}
            stroke="#e6dfd3"
            strokeDasharray="4 6"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        <path d={area} fill={`url(#fill-${gid})`} />
        <path
          d={line}
          fill="none"
          stroke={`url(#stroke-${gid})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />

        {hover !== null && coords[hover] && (
          <line
            x1={coords[hover]!.x}
            x2={coords[hover]!.x}
            y1={0}
            y2={H}
            stroke="#0f4c81"
            strokeOpacity="0.35"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {coords.map((c, i) => {
        const isPeak = i === peakIndex;
        const show = showLabels || isPeak || hover === i;
        const alignClass =
          i === 0
            ? "left-0 translate-x-0"
            : i === coords.length - 1
              ? "right-0 left-auto translate-x-0"
              : "left-1/2 -translate-x-1/2";

        return (
          <div
            key={i}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-200"
            style={{ left: `${(c.x / W) * 100}%`, top: c.y }}
          >
            <span
              className={`block rounded-full border-2 border-white transition-transform ${
                isPeak
                  ? "h-3.5 w-3.5 bg-[#0f4c81] ring-2 ring-[#c89b3c]/70 shadow-[0_0_10px_rgba(183,121,31,0.35)]"
                  : hover === i
                    ? "h-3 w-3 scale-125 bg-[#b7791f]"
                    : "h-2.5 w-2.5 bg-[#0f4c81]"
              }`}
            />
            {show && (
              <div
                className={`absolute bottom-full mb-2 whitespace-nowrap rounded-[6px] border px-2.5 py-1 text-center shadow-sm ${alignClass} ${
                  isPeak || hover === i
                    ? "border-[#c89b3c]/50 bg-[#071526] text-white z-20"
                    : "border-[#e6dfd3] bg-white text-slate-900 z-10"
                }`}
              >
                {points[i]!.sub && (
                  <div
                    className={`text-[9px] font-semibold uppercase tracking-widest ${
                      isPeak || hover === i
                        ? "text-[#e9cf9b]"
                        : "text-[#b7791f]"
                    }`}
                  >
                    {points[i]!.sub}
                  </div>
                )}
                <div className="text-[11px] font-semibold tabular-nums">
                  {points[i]!.altitude.toLocaleString("en-US")} m
                </div>
                <div className="max-w-[140px] truncate text-[10px] opacity-80">
                  {points[i]!.label}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
