export type BackgroundPatternId =
  | "zoku-ribbon"
  | "none"
  | "dot-matrix"
  | "architect-grid"
  | "diagonal-weave"
  | "crosshatch"
  | "aurora-rings"
  | "micro-lattice"
  | "scanlines";

export interface BackgroundPatternOption {
  id: BackgroundPatternId;
  name: string;
  hint: string;
  /** CSS background-image snippet using live theme custom properties */
  previewImage: string;
  previewSize: string;
  /** Smaller swatch scale; full-page geometry keeps generous spacing. */
  sampleSize: string;
}

export const DEFAULT_PATTERN_ID: BackgroundPatternId = "none";

type PatternTheme = { primary: string; accent: string; onSurface: string };
type PatternAppearance = "light" | "dark";
type InkRole = "main" | "accent" | "blend" | "neutral";

/** Distinct decorative inks; never change text, controls or theme brand colors. */
export function getPatternPalette(theme: PatternTheme, appearance: PatternAppearance) {
  const light = appearance === "light";
  const mix = (first: string, second: string, weight: number) =>
    `color-mix(in srgb, ${first} ${weight}%, ${second})`;
  return {
    "--zoku-pattern-main": mix(theme.primary, theme.onSurface, light ? 64 : 82),
    "--zoku-pattern-accent": mix(theme.accent, theme.onSurface, light ? 57 : 78),
    "--zoku-pattern-blend": mix(mix(theme.primary, theme.accent, 60), theme.onSurface, light ? 62 : 80),
    "--zoku-pattern-neutral": mix(theme.onSurface, theme.primary, light ? 72 : 60),
  };
}
const ink = (role: InkRole, alpha: number) =>
  `color-mix(in srgb, var(--zoku-pattern-${role}) ${alpha}%, transparent)`;
const join = (...layers: string[]) => layers.join(", ");

/** Eight distinct static compositions plus the pattern-free canvas.
 * Legacy IDs stay stable; saved choices now render their redesigned geometry.
 */
export const BACKGROUND_PATTERN_OPTIONS: BackgroundPatternOption[] = [
  {
    id: "none", name: "Pure Canvas",
    hint: "Uninterrupted atmospheric gradient",
    previewImage: "none", previewSize: "cover", sampleSize: "cover",
  },
  {
    id: "zoku-ribbon", name: "Zoku Origami",
    hint: "Interlocking folded ribbons with two-tone cinematic edges",
    previewImage: join(
      `linear-gradient(135deg, transparent 24%, ${ink("main",16)} 25% 31%, ${ink("blend",7)} 32% 39%, transparent 40% 100%)`,
      `linear-gradient(315deg, transparent 24%, ${ink("accent",14)} 25% 31%, ${ink("blend",6)} 32% 39%, transparent 40% 100%)`,
      `linear-gradient(45deg, transparent 48%, ${ink("neutral",11)} 49% 50%, transparent 51%)`
    ), previewSize: "176px 176px", sampleSize: "68px 68px",
  },
  {
    id: "dot-matrix", name: "Studio Dots",
    hint: "Constellations of three differently sized, softly tinted points",
    previewImage: join(
      `radial-gradient(circle at 20% 22%, ${ink("main",22)} 0 1.6px, transparent 2.4px)`,
      `radial-gradient(circle at 72% 48%, ${ink("accent",18)} 0 1.1px, transparent 2px)`,
      `radial-gradient(circle at 43% 82%, ${ink("blend",13)} 0 .8px, transparent 1.6px)`
    ), previewSize: "104px 112px", sampleSize: "54px 58px",
  },
  {
    id: "architect-grid", name: "Architect Blueprint",
    hint: "Spacious asymmetric architectural bays and accent junctions",
    previewImage: join(
      `linear-gradient(90deg, ${ink("main",18)} 0 1px, transparent 1px 68%, ${ink("neutral",10)} 68% 69%, transparent 69%)`,
      `linear-gradient(0deg, ${ink("accent",15)} 0 1px, transparent 1px 75%, ${ink("neutral",8)} 75% 76%, transparent 76%)`,
      `radial-gradient(circle at 68% 25%, ${ink("blend",20)} 0 2px, transparent 3px)`
    ), previewSize: "168px 136px", sampleSize: "78px 64px",
  },
  {
    id: "diagonal-weave", name: "Silk Ribbons",
    hint: "Broad, fading diagonal bands with a delicate colored seam",
    previewImage: join(
      `linear-gradient(135deg, transparent 12%, ${ink("main",8)} 30%, ${ink("blend",12)} 40%, transparent 57%)`,
      `linear-gradient(135deg, transparent 65%, ${ink("accent",12)} 76%, transparent 91%)`,
      `linear-gradient(135deg, transparent 48%, ${ink("neutral",13)} 49%, transparent 50%)`
    ), previewSize: "240px 240px", sampleSize: "96px 96px",
  },
  {
    id: "crosshatch", name: "Art Deco",
    hint: "Nested fan-shaped arches inspired by engraved cinema ornament",
    previewImage: join(
      `radial-gradient(ellipse at 50% 100%, transparent 0 21%, ${ink("main",18)} 22% 23%, transparent 24% 34%, ${ink("accent",14)} 35% 36%, transparent 37% 47%, ${ink("blend",12)} 48% 49%, transparent 50%)`,
      `radial-gradient(ellipse at 0% 0%, transparent 0 32%, ${ink("neutral",10)} 33% 34%, transparent 35%)`,
      `radial-gradient(ellipse at 100% 0%, transparent 0 32%, ${ink("neutral",10)} 33% 34%, transparent 35%)`
    ), previewSize: "192px 132px", sampleSize: "84px 58px",
  },
  {
    id: "aurora-rings", name: "Orbital Atlas",
    hint: "Oversized off-center orbital contours, not dense concentric rings",
    previewImage: join(
      `radial-gradient(ellipse at 0% 100%, transparent 0 30%, ${ink("main",19)} 31% 31.6%, transparent 32% 53%, ${ink("blend",13)} 54% 54.6%, transparent 55%)`,
      `radial-gradient(ellipse at 100% 0%, transparent 0 43%, ${ink("accent",17)} 44% 44.6%, transparent 45% 67%, ${ink("neutral",9)} 68% 68.6%, transparent 69%)`
    ), previewSize: "100% 100%", sampleSize: "100% 100%",
  },
  {
    id: "micro-lattice", name: "Prism Inlay",
    hint: "Offset diamond facets with distinct primary and accent planes",
    previewImage: join(
      `conic-gradient(from 45deg at 50% 50%, transparent 0deg 90deg, ${ink("main",14)} 90deg 180deg, transparent 180deg 270deg, ${ink("accent",12)} 270deg 360deg)`,
      `linear-gradient(45deg, transparent 49%, ${ink("neutral",10)} 49.5% 50.5%, transparent 51%)`
    ), previewSize: "164px 164px", sampleSize: "62px 62px",
  },
  {
    id: "scanlines", name: "Horizon Layers",
    hint: "Slow visual rhythm of broad horizontal washes and fine horizon accents",
    previewImage: join(
      `linear-gradient(0deg, transparent 0 18%, ${ink("main",10)} 27%, transparent 46%, ${ink("accent",9)} 70%, transparent 88%)`,
      `linear-gradient(0deg, transparent 32%, ${ink("neutral",14)} 33%, transparent 34% 75%, ${ink("blend",14)} 76%, transparent 77%)`
    ), previewSize: "100% 196px", sampleSize: "100% 72px",
  },
];

/** Preview inks are derived from the preview's own palette, not stale root state. */
export function getPatternPreviewStyle(option: BackgroundPatternOption, theme: PatternTheme, appearance: PatternAppearance, sample = true) {
  return {
    ...getPatternPalette(theme, appearance),
    backgroundImage: option.id === "none" ? "none" : option.previewImage,
    backgroundSize: sample ? option.sampleSize : option.previewSize,
  };
}

const VALID_PATTERN_IDS = new Set<BackgroundPatternId>(
  BACKGROUND_PATTERN_OPTIONS.map((option) => option.id)
);

const PATTERN_MAP = new Map<BackgroundPatternId, BackgroundPatternOption>(
  BACKGROUND_PATTERN_OPTIONS.map((option) => [option.id, option])
);

export function isValidPatternId(value: unknown): value is BackgroundPatternId {
  return typeof value === "string" && VALID_PATTERN_IDS.has(value as BackgroundPatternId);
}

export function normalizePatternId(value: unknown): BackgroundPatternId {
  return isValidPatternId(value) ? value : DEFAULT_PATTERN_ID;
}

export function getPatternOption(id: unknown): BackgroundPatternOption {
  return PATTERN_MAP.get(normalizePatternId(id)) ?? PATTERN_MAP.get(DEFAULT_PATTERN_ID)!;
}

export function applyBackgroundPattern(patternId: unknown): BackgroundPatternId {
  const normalized = normalizePatternId(patternId);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    const option = getPatternOption(normalized);
    root.setAttribute("data-bg-pattern", normalized);
    root.style.setProperty("--zoku-pattern-image", normalized === "none" ? "none" : option.previewImage);
    root.style.setProperty("--zoku-pattern-size", option.previewSize);
  }
  return normalized;
}
