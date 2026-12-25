import type { CSSProperties } from "react";
import { BRAND_HUBS, type BrandHubSlug } from "./brand-hubs";

export type BrandLogoSize = "sm" | "md" | "lg";

export interface BrandLogoSpec {
  slug: BrandHubSlug;
  ariaLabel: string;
  viewBox: string;
  accentDark: string;
  accentSecondaryDark: string;
  accentLight: string;
  accentSecondaryLight: string;
  glowDark: string;
  glowLight: string;
}

export const BRAND_LOGO_SPECS: Record<BrandHubSlug, BrandLogoSpec> = {
  disney: {
    slug: "disney",
    ariaLabel: "Disney+",
    viewBox: "0 0 184 64",
    accentDark: "#38BDF8",
    accentSecondaryDark: "#60A5FA",
    accentLight: "#0369A1",
    accentSecondaryLight: "#1D4ED8",
    glowDark: "rgba(56, 189, 248, 0.42)",
    glowLight: "rgba(29, 78, 216, 0.22)",
  },
  pixar: {
    slug: "pixar",
    ariaLabel: "Pixar",
    viewBox: "0 0 184 56",
    accentDark: "#34D399",
    accentSecondaryDark: "#2DD4BF",
    accentLight: "#0F766E",
    accentSecondaryLight: "#047857",
    glowDark: "rgba(52, 211, 153, 0.36)",
    glowLight: "rgba(15, 118, 110, 0.20)",
  },
  marvel: {
    slug: "marvel",
    ariaLabel: "Marvel",
    viewBox: "0 0 176 58",
    accentDark: "#DC2626",
    accentSecondaryDark: "#F97316",
    accentLight: "#C81E1E",
    accentSecondaryLight: "#EA580C",
    glowDark: "rgba(220, 38, 38, 0.44)",
    glowLight: "rgba(200, 30, 30, 0.22)",
  },
  "star-wars": {
    slug: "star-wars",
    ariaLabel: "Star Wars",
    viewBox: "0 0 180 64",
    accentDark: "#FACC15",
    accentSecondaryDark: "#FDE047",
    accentLight: "#B45309",
    accentSecondaryLight: "#D97706",
    glowDark: "rgba(250, 204, 21, 0.36)",
    glowLight: "rgba(180, 83, 9, 0.20)",
  },
  "national-geographic": {
    slug: "national-geographic",
    ariaLabel: "National Geographic",
    viewBox: "0 0 218 62",
    accentDark: "#FACC15",
    accentSecondaryDark: "#FDE047",
    accentLight: "#D97706",
    accentSecondaryLight: "#B45309",
    glowDark: "rgba(250, 204, 21, 0.38)",
    glowLight: "rgba(217, 119, 6, 0.20)",
  },
  "star-hulu": {
    slug: "star-hulu",
    ariaLabel: "Star and Hulu",
    viewBox: "0 0 208 58",
    accentDark: "#1CE783",
    accentSecondaryDark: "#34D399",
    accentLight: "#047857",
    accentSecondaryLight: "#059669",
    glowDark: "rgba(28, 231, 131, 0.38)",
    glowLight: "rgba(4, 120, 87, 0.20)",
  },
  espn: {
    slug: "espn",
    ariaLabel: "ESPN",
    viewBox: "0 0 176 56",
    accentDark: "#EF4444",
    accentSecondaryDark: "#F87171",
    accentLight: "#DC2626",
    accentSecondaryLight: "#B91C1C",
    glowDark: "rgba(239, 68, 68, 0.42)",
    glowLight: "rgba(220, 38, 38, 0.22)",
  },
};

export function getBrandLogoSpec(slug: BrandHubSlug): BrandLogoSpec {
  return BRAND_LOGO_SPECS[slug];
}

export function getBrandLogoCssVars(slug: BrandHubSlug): CSSProperties {
  const spec = BRAND_LOGO_SPECS[slug];
  return {
    "--hub-accent-dark": spec.accentDark,
    "--hub-accent2-dark": spec.accentSecondaryDark,
    "--hub-accent-light": spec.accentLight,
    "--hub-accent2-light": spec.accentSecondaryLight,
    "--hub-glow-dark": spec.glowDark,
    "--hub-glow-light": spec.glowLight,
  } as CSSProperties;
}

export function getBrandLogoSizeClass(size: BrandLogoSize): string {
  switch (size) {
    case "sm":
      return "h-7 sm:h-8 max-w-full w-auto";
    case "md":
      return "h-9 sm:h-10 max-w-full w-auto";
    case "lg":
      return "h-12 sm:h-14 max-w-full w-auto";
  }
}

export function getAllBrandLogoSlugs(): BrandHubSlug[] {
  return BRAND_HUBS.map((hub) => hub.slug);
}
