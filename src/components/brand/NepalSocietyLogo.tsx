"use client";

import { useId } from "react";

/**
 * Pure flat-ink vector emblem mark for Nepal Society Treks ("Expedition Ridge").
 * Uses `currentColor` with a true transparent SVG `<mask>` knockout so snow facets,
 * rock cuts, and trail lines reveal the underlying header/footer background cleanly.
 */
export function NepalSocietyLogoMark({
  className = "h-9 w-11",
  showSkyStamp = false,
}: {
  className?: string;
  showSkyStamp?: boolean;
}) {
  const rawId = useId();
  const maskId = `nst-mark-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      viewBox="56 38 308 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      data-brand-logo-mark="true"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse">
          <rect x="0" y="0" width="420" height="380" fill="white" />
          {/* Organic woodcut rock cuts on left cliff */}
          <path d="M 101 215 L 122 211 L 113 220 Z" fill="black" />
          <path d="M 109 231 L 130 227 L 121 235 Z" fill="black" />
          {/* Negative-space snow ridges on Himalayan massif */}
          <polygon
            points="263,158 246,191 259,185 266,199 275,182 284,189 274,173"
            fill="black"
          />
          <polygon points="263,158 263,184 274,178" fill="white" />
          <polygon
            points="298,168 287,190 297,185 305,196 312,186"
            fill="black"
          />
          <path
            d="M 267 200 Q 294 218 336 244"
            stroke="black"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        </mask>
      </defs>

      <g mask={`url(#${maskId})`} fill="currentColor" stroke="currentColor">
        {/* Open Circular Expedition Arc */}
        <path
          d="M 100 198 A 118 118 0 1 1 324 202"
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* Asymmetric Rocky Cliff + Himalayan Ridge Massif */}
        <path
          stroke="none"
          d="
            M 64 188
            L 94 185 L 118 193 L 146 189 L 157 183
            L 184 182 L 208 205 L 228 202 L 244 185
            L 263 158 L 281 178 L 298 168 L 320 202
            L 354 246
            L 116 246
            L 104 236 L 113 224 L 99 212 L 103 201 L 80 196 Z"
        />

        {/* Grounded Hiker Silhouette (Cap, Pack, Trekking Pole) */}
        <g transform="translate(0, 2)" stroke="none">
          <circle cx="174" cy="120" r="6" />
          <path d="M 168 117.5 L 183 116 L 178 120 Z" />
          <rect x="171" y="124" width="5.5" height="5" />
          <path d="M 157 127 C 150 129 149 147 154 156 L 166 155 L 167 128 Z" />
          <path
            d="
              M 166 128
              L 179 128
              L 182 141
              L 177 156
              L 186 171
              L 182 189
              L 175 189
              L 177 173
              L 170 162
              L 164 176
              L 158 189
              L 151 189
              L 157 170
              L 164 154
              Z"
          />
          <path d="M 176 132 L 192 140 L 189 145 L 173 137 Z" />
        </g>
        <line
          x1="191"
          y1="129"
          x2="191"
          y2="194"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <line
          x1="187.5"
          y1="188"
          x2="194.5"
          y2="188"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Twin Alpine Pine Trees */}
        <g stroke="none">
          <polygon points="326,154 316,173 322,173 313,191 320,191 311,210 341,210 332,191 339,191 330,173 336,173" />
          <rect x="324" y="208" width="4" height="12" />
          <polygon points="304,175 297,188 302,188 295,201 313,201 306,188 311,188" />
        </g>

        {/* Grounded Ridge Horizon Divider */}
        <line
          x1="94"
          y1="252"
          x2="354"
          y2="252"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>

      {showSkyStamp && (
        <g fill="currentColor" stroke="currentColor">
          <text
            x="262"
            y="114"
            textAnchor="middle"
            stroke="none"
            fontFamily="var(--font-heading), 'Bahnschrift Condensed', 'Arial Narrow', sans-serif"
            fontSize="13.5"
            fontWeight="700"
            letterSpacing="1.6"
          >
            HIMALAYA
          </text>
          <line x1="240" y1="121" x2="284" y2="121" strokeWidth="1.4" />
          <text
            x="262"
            y="135"
            textAnchor="middle"
            stroke="none"
            fontFamily="var(--font-heading), 'Bahnschrift Condensed', 'Arial Narrow', sans-serif"
            fontSize="11.5"
            fontWeight="700"
            letterSpacing="1.8"
          >
            NEPAL
          </text>
        </g>
      )}
    </svg>
  );
}

/**
 * Full Stacked Expedition Badge (Emblem + HIMALAYA / NEPAL + NEPAL SOCIETY TREKS).
 */
export function NepalSocietyLogoFull({
  className = "h-28 w-auto",
}: {
  className?: string;
}) {
  const rawId = useId();
  const maskId = `nst-full-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      viewBox="56 38 308 302"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      data-brand-logo-full="true"
      className={className}
      role="img"
      aria-label="Nepal Society Treks"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse">
          <rect x="0" y="0" width="420" height="380" fill="white" />
          <path d="M 101 215 L 122 211 L 113 220 Z" fill="black" />
          <path d="M 109 231 L 130 227 L 121 235 Z" fill="black" />
          <polygon
            points="263,158 246,191 259,185 266,199 275,182 284,189 274,173"
            fill="black"
          />
          <polygon points="263,158 263,184 274,178" fill="white" />
          <polygon
            points="298,168 287,190 297,185 305,196 312,186"
            fill="black"
          />
          <path
            d="M 267 200 Q 294 218 336 244"
            stroke="black"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        </mask>
      </defs>

      <g mask={`url(#${maskId})`} fill="currentColor" stroke="currentColor">
        <path
          d="M 100 198 A 118 118 0 1 1 324 202"
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          stroke="none"
          d="
            M 64 188
            L 94 185 L 118 193 L 146 189 L 157 183
            L 184 182 L 208 205 L 228 202 L 244 185
            L 263 158 L 281 178 L 298 168 L 320 202
            L 354 246
            L 116 246
            L 104 236 L 113 224 L 99 212 L 103 201 L 80 196 Z"
        />
        <g transform="translate(0, 2)" stroke="none">
          <circle cx="174" cy="120" r="6" />
          <path d="M 168 117.5 L 183 116 L 178 120 Z" />
          <rect x="171" y="124" width="5.5" height="5" />
          <path d="M 157 127 C 150 129 149 147 154 156 L 166 155 L 167 128 Z" />
          <path
            d="
              M 166 128
              L 179 128
              L 182 141
              L 177 156
              L 186 171
              L 182 189
              L 175 189
              L 177 173
              L 170 162
              L 164 176
              L 158 189
              L 151 189
              L 157 170
              L 164 154
              Z"
          />
          <path d="M 176 132 L 192 140 L 189 145 L 173 137 Z" />
        </g>
        <line
          x1="191"
          y1="129"
          x2="191"
          y2="194"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <line
          x1="187.5"
          y1="188"
          x2="194.5"
          y2="188"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <g stroke="none">
          <polygon points="326,154 316,173 322,173 313,191 320,191 311,210 341,210 332,191 339,191 330,173 336,173" />
          <rect x="324" y="208" width="4" height="12" />
          <polygon points="304,175 297,188 302,188 295,201 313,201 306,188 311,188" />
        </g>
        <line
          x1="94"
          y1="252"
          x2="354"
          y2="252"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>

      <g fill="currentColor" stroke="currentColor">
        <text
          x="262"
          y="114"
          textAnchor="middle"
          stroke="none"
          fontFamily="var(--font-heading), 'Bahnschrift Condensed', 'Arial Narrow', sans-serif"
          fontSize="13.5"
          fontWeight="700"
          letterSpacing="1.6"
        >
          HIMALAYA
        </text>
        <line x1="240" y1="121" x2="284" y2="121" strokeWidth="1.4" />
        <text
          x="262"
          y="135"
          textAnchor="middle"
          stroke="none"
          fontFamily="var(--font-heading), 'Bahnschrift Condensed', 'Arial Narrow', sans-serif"
          fontSize="11.5"
          fontWeight="700"
          letterSpacing="1.8"
        >
          NEPAL
        </text>

        <text
          x="210"
          y="300"
          textAnchor="middle"
          stroke="none"
          fontFamily="var(--font-heading), 'Impact', 'Bahnschrift Condensed', sans-serif"
          fontSize="40"
          fontWeight="900"
          letterSpacing="2"
        >
          NEPAL SOCIETY
        </text>
        <line x1="106" y1="322" x2="158" y2="322" strokeWidth="2" />
        <text
          x="210"
          y="328"
          textAnchor="middle"
          stroke="none"
          fontFamily="var(--font-sans), 'Bahnschrift', 'Segoe UI', sans-serif"
          fontSize="15.5"
          fontWeight="700"
          letterSpacing="7.5"
        >
          TREKS
        </text>
        <line x1="260" y1="322" x2="312" y2="322" strokeWidth="2" />
      </g>
    </svg>
  );
}
