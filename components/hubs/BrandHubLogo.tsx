"use client";

import { useId } from "react";
import type { BrandHubSlug } from "@/lib/brand-hubs";
import {
  getBrandLogoCssVars,
  getBrandLogoSizeClass,
  getBrandLogoSpec,
  type BrandLogoSize,
} from "@/lib/brand-hub-logos";

interface BrandHubLogoProps {
  slug: BrandHubSlug;
  size?: BrandLogoSize;
  decorative?: boolean;
  className?: string;
}

/**
 * Custom inline SVG studio & universe wordmarks for all 7 TMDB-powered hubs.
 * Resolves signature brand colors through `.zoku-brand-scope` CSS custom
 * properties so each mark adapts cleanly across all 25 themes in both dark and
 * light appearances.
 */
export function BrandHubLogo({
  slug,
  size = "md",
  decorative = false,
  className = "",
}: BrandHubLogoProps) {
  const uid = useId().replace(/:/g, "");
  const spec = getBrandLogoSpec(slug);
  const sizeClass = getBrandLogoSizeClass(size);
  const cssVars = getBrandLogoCssVars(slug);

  const accessibilityProps = decorative
    ? ({ "aria-hidden": true, focusable: "false" } as const)
    : ({
        role: "img",
        "aria-label": spec.ariaLabel,
        focusable: "false",
      } as const);

  return (
    <svg
      viewBox={spec.viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={cssVars}
      data-testid={`brand-logo-${slug}`}
      className={`zoku-brand-scope block shrink-0 select-none overflow-visible text-on-surface ${sizeClass} ${className}`.trim()}
      {...accessibilityProps}
    >
      {slug === "disney" && (
        <g>
          <defs>
            <linearGradient
              id={`disney-arc-${uid}`}
              x1="18"
              y1="26"
              x2="156"
              y2="20"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--hub-accent)" stopOpacity="0.15" />
              <stop offset="48%" stopColor="var(--hub-accent)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="var(--hub-accent-2)" stopOpacity="1" />
            </linearGradient>
          </defs>
          {/* Sweeping studio sky arc */}
          <path
            d="M 18 26 C 52 2, 114 1, 148 23"
            stroke={`url(#disney-arc-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M 32 24 C 62 7, 110 6, 139 21"
            stroke="var(--hub-accent-2)"
            strokeOpacity="0.35"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* 4-point star sparkle near arc crest */}
          <path
            d="M 148 11 L 150.2 16.3 L 155.5 18.5 L 150.2 20.7 L 148 26 L 145.8 20.7 L 140.5 18.5 L 145.8 16.3 Z"
            fill="var(--hub-accent-2)"
          />
          {/* Stylized serif Disney wordmark */}
          <text
            x="16"
            y="53"
            fill="currentColor"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontSize="36"
            fontWeight="700"
            fontStyle="italic"
            letterSpacing="-0.8"
          >
            Disney
          </text>
          {/* Signature plus emblem */}
          <path
            d="M 162 24 V 44 M 152 34 H 172"
            stroke="var(--hub-accent)"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
        </g>
      )}

      {slug === "pixar" && (
        <g>
          <defs>
            <linearGradient
              id={`pixar-beam-${uid}`}
              x1="60"
              y1="14"
              x2="60"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--hub-accent)" stopOpacity="0.42" />
              <stop offset="100%" stopColor="var(--hub-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Subtle spotlight cone & iconic minimalist lamp head over the I */}
          <polygon
            points="55,15 65,15 76,47 44,47"
            fill={`url(#pixar-beam-${uid})`}
          />
          <path
            d="M 48 16 Q 53 7 60 11 L 66 15"
            stroke="var(--hub-accent)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="14" r="3" fill="var(--hub-accent-2)" />
          {/* Wide-tracked geometric uppercase PIXAR wordmark */}
          <text
            x="92"
            y="45"
            textAnchor="middle"
            fill="currentColor"
            fontFamily="var(--font-display, ui-sans-serif, system-ui, sans-serif)"
            fontSize="30"
            fontWeight="700"
            letterSpacing="12"
          >
            PIXAR
          </text>
        </g>
      )}

      {slug === "marvel" && (
        <g>
          <defs>
            <linearGradient
              id={`marvel-plate-${uid}`}
              x1="6"
              y1="6"
              x2="170"
              y2="52"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--hub-accent)" />
              <stop offset="100%" stopColor="var(--hub-accent-2)" />
            </linearGradient>
          </defs>
          {/* Iconic studio crimson rectangle plate */}
          <rect
            x="4"
            y="6"
            width="168"
            height="46"
            rx="4"
            fill={`url(#marvel-plate-${uid})`}
          />
          <rect
            x="5.5"
            y="7.5"
            width="165"
            height="43"
            rx="3"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />
          {/* Condensed tall white knockout MARVEL lettering */}
          <g transform="translate(88, 39) scale(0.86, 1.12)">
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="var(--font-display, Impact, 'Arial Narrow', ui-sans-serif, sans-serif)"
              fontSize="36"
              fontWeight="900"
              letterSpacing="-1.2"
            >
              MARVEL
            </text>
          </g>
        </g>
      )}

      {slug === "star-wars" && (
        <g>
          <defs>
            <linearGradient
              id={`sw-rule-${uid}`}
              x1="12"
              y1="0"
              x2="168"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--hub-accent)" stopOpacity="0.25" />
              <stop offset="50%" stopColor="var(--hub-accent)" stopOpacity="1" />
              <stop offset="100%" stopColor="var(--hub-accent-2)" stopOpacity="0.25" />
            </linearGradient>
          </defs>
          {/* Top galactic rule */}
          <rect x="14" y="4" width="152" height="2.4" rx="1.2" fill={`url(#sw-rule-${uid})`} />
          {/* Stacked wide galactic STAR / WARS typography */}
          <text
            x="90"
            y="29"
            textAnchor="middle"
            fill="currentColor"
            fontFamily="var(--font-display, ui-sans-serif, system-ui, sans-serif)"
            fontSize="24"
            fontWeight="900"
            letterSpacing="8"
          >
            STAR
          </text>
          {/* Center accent flank bars */}
          <rect x="18" y="33.5" width="38" height="1.6" rx="0.8" fill="var(--hub-accent)" fillOpacity="0.7" />
          <rect x="124" y="33.5" width="38" height="1.6" rx="0.8" fill="var(--hub-accent)" fillOpacity="0.7" />
          <polygon
            points="90,31 92,34.3 90,37.6 88,34.3"
            fill="var(--hub-accent-2)"
          />
          <text
            x="90"
            y="57"
            textAnchor="middle"
            fill="currentColor"
            fontFamily="var(--font-display, ui-sans-serif, system-ui, sans-serif)"
            fontSize="24"
            fontWeight="900"
            letterSpacing="7.5"
          >
            WARS
          </text>
          {/* Bottom galactic rule */}
          <rect x="14" y="60.5" width="152" height="2.4" rx="1.2" fill={`url(#sw-rule-${uid})`} />
        </g>
      )}

      {slug === "national-geographic" && (
        <g>
          {/* Iconic golden vertical portal border */}
          <rect
            x="6"
            y="8"
            width="30"
            height="46"
            rx="1"
            stroke="var(--hub-accent)"
            strokeWidth="6"
          />
          {/* Stacked editorial NATIONAL / GEOGRAPHIC typography */}
          <text
            x="48"
            y="28"
            fill="currentColor"
            fontFamily="var(--font-display, ui-sans-serif, system-ui, sans-serif)"
            fontSize="20"
            fontWeight="800"
            letterSpacing="1.6"
          >
            NATIONAL
          </text>
          <text
            x="48"
            y="50"
            fill="currentColor"
            fontFamily="var(--font-display, ui-sans-serif, system-ui, sans-serif)"
            fontSize="20"
            fontWeight="800"
            letterSpacing="1.3"
          >
            GEOGRAPHIC
          </text>
        </g>
      )}

      {slug === "star-hulu" && (
        <g>
          {/* Bold geometric lowercase hulu mark in signature emerald */}
          <text
            x="8"
            y="41"
            fill="var(--hub-accent)"
            fontFamily="var(--font-display, ui-sans-serif, system-ui, sans-serif)"
            fontSize="36"
            fontWeight="900"
            letterSpacing="-1.4"
          >
            hulu
          </text>
          {/* Subtle vertical divider */}
          <line
            x1="103"
            y1="14"
            x2="103"
            y2="44"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Crisp STAR wordmark with radiant 4-point star flare */}
          <text
            x="115"
            y="38"
            fill="currentColor"
            fontFamily="var(--font-display, ui-sans-serif, system-ui, sans-serif)"
            fontSize="22"
            fontWeight="800"
            letterSpacing="2"
          >
            STAR
          </text>
          <path
            d="M 193 12 L 195.2 18.3 L 201.5 20.5 L 195.2 22.7 L 193 29 L 190.8 22.7 L 184.5 20.5 L 190.8 18.3 Z"
            fill="var(--hub-accent-2)"
          />
        </g>
      )}

      {slug === "espn" && (
        <g>
          <defs>
            {/* Transparent speed-cut stencil mask so underlying glass shows through cleanly */}
            <mask id={`espn-cut-${uid}`}>
              <rect x="0" y="0" width="176" height="56" fill="#FFFFFF" />
              <rect x="0" y="20.5" width="176" height="3.8" fill="#000000" />
            </mask>
            <linearGradient
              id={`espn-grad-${uid}`}
              x1="10"
              y1="10"
              x2="164"
              y2="48"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--hub-accent)" />
              <stop offset="100%" stopColor="var(--hub-accent-2)" />
            </linearGradient>
          </defs>
          <g mask={`url(#espn-cut-${uid})`}>
            <text
              x="88"
              y="44"
              textAnchor="middle"
              fill={`url(#espn-grad-${uid})`}
              fontFamily="var(--font-display, Impact, ui-sans-serif, sans-serif)"
              fontSize="43"
              fontWeight="900"
              fontStyle="italic"
              letterSpacing="2"
            >
              ESPN
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}
