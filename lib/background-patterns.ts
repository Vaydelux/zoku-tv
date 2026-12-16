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
  /** Gallery uses the same composition at its actual container size. */
  sampleSize: string;
  previewPosition: string;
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

/** A curated collection of five single-canvas compositions. Nothing tiles.
 * Each layer is sized and placed once, using relative geometry rather than
 * fixed pixel tiles. The same artwork scales into the gallery swatch.
 */
export const BACKGROUND_PATTERN_OPTIONS: BackgroundPatternOption[] = [
  {
    id: "none", name: "Pure Canvas",
    hint: "The uninterrupted theme gradient",
    previewImage: "none", previewSize: "cover", sampleSize: "cover", previewPosition: "center",
  },
  {
    id: "diagonal-weave", name: "Silk",
    hint: "A broad diagonal fold, with a soft tinted edge and open central space",
    previewImage: join(
      `linear-gradient(139deg, ${ink("main",18)} 0%, ${ink("main",7)} 19%, transparent 35%)`,
      `linear-gradient(139deg, transparent 0 22%, ${ink("blend",15)} 22.2%, ${ink("blend",4)} 23.4%, transparent 25%)`,
      `linear-gradient(139deg, transparent 64%, ${ink("accent",9)} 79%, ${ink("accent",19)} 100%)`,
      `radial-gradient(ellipse at 100% 100%, ${ink("accent",13)}, transparent 70%)`
    ), previewSize: "100% 100%", sampleSize: "100% 100%", previewPosition: "center",
  },
  {
    id: "aurora-rings", name: "Orbit",
    hint: "Two oversized off-canvas orbits framing an uncluttered center",
    previewImage: join(
      `radial-gradient(ellipse 78% 94% at -13% 106%, transparent 0 75%, ${ink("main",20)} 75.2% 75.5%, transparent 75.8% 91%, ${ink("blend",12)} 91.2% 91.5%, transparent 91.8%)`,
      `radial-gradient(ellipse 63% 84% at 112% -12%, transparent 0 68%, ${ink("accent",18)} 68.2% 68.5%, transparent 68.8% 92%, ${ink("neutral",10)} 92.2% 92.5%, transparent 92.8%)`,
      `radial-gradient(ellipse at 0% 100%, ${ink("main",14)}, transparent 53%)`,
      `radial-gradient(ellipse at 100% 0%, ${ink("accent",12)}, transparent 48%)`
    ), previewSize: "100% 100%", sampleSize: "100% 100%", previewPosition: "center",
  },
  {
    id: "architect-grid", name: "Editorial Frame",
    hint: "Precisely placed corner rules and subtle corner light; no grid",
    previewImage: join(
      `linear-gradient(90deg, ${ink("main",22)}, transparent)`,
      `linear-gradient(180deg, ${ink("main",22)}, transparent)`,
      `linear-gradient(270deg, ${ink("accent",22)}, transparent)`,
      `linear-gradient(0deg, ${ink("accent",22)}, transparent)`,
      `radial-gradient(ellipse at 0 0, ${ink("main",10)}, transparent 45%)`,
      `radial-gradient(ellipse at 100% 100%, ${ink("accent",10)}, transparent 45%)`
    ), previewSize: "30% 1px, 1px 27%, 30% 1px, 1px 27%, 100% 100%, 100% 100%",
    sampleSize: "30% 1px, 1px 27%, 30% 1px, 1px 27%, 100% 100%, 100% 100%",
    previewPosition: "8% 10%, 8% 10%, 92% 90%, 92% 90%, center, center",
  },
  {
    id: "micro-lattice", name: "Prism",
    hint: "Large, asymmetrical cut-glass planes anchored at opposite corners",
    previewImage: join(
      `linear-gradient(146deg, ${ink("main",16)} 0 17%, transparent 17.2%)`,
      `linear-gradient(118deg, ${ink("blend",11)} 0 13%, transparent 13.2%)`,
      `linear-gradient(146deg, transparent 0 81%, ${ink("accent",17)} 81.2% 100%)`,
      `linear-gradient(118deg, transparent 0 87%, ${ink("blend",10)} 87.2% 100%)`
    ), previewSize: "100% 100%", sampleSize: "100% 100%", previewPosition: "center",
  },
  {
    id: "scanlines", name: "Stillwater",
    hint: "A quiet horizon of soft, overlapping washes at the foot of the canvas",
    previewImage: join(
      `radial-gradient(ellipse 100% 42% at 16% 112%, ${ink("main",20)} 0%, ${ink("blend",10)} 54%, transparent 100%)`,
      `radial-gradient(ellipse 92% 37% at 92% 108%, ${ink("accent",20)} 0%, transparent 100%)`,
      `radial-gradient(ellipse 78% 33% at 50% -12%, ${ink("blend",12)} 0%, transparent 100%)`
    ), previewSize: "100% 100%", sampleSize: "100% 100%", previewPosition: "center",
  },
];

/** Retired redundant textures map to the closest curated backdrop.
 * Preserve existing storage values; normalize at the same read/write boundary.
 */
const LEGACY_PATTERNS: Partial<Record<BackgroundPatternId, BackgroundPatternId>> = {
  "zoku-ribbon": "diagonal-weave",
  "dot-matrix": "none",
  "crosshatch": "architect-grid",
};

/** Preview inks are derived from the preview's own palette, not stale root state. */
export function getPatternPreviewStyle(option: BackgroundPatternOption, theme: PatternTheme, appearance: PatternAppearance, sample = true) {
  return {
    ...getPatternPalette(theme, appearance),
    backgroundImage: option.id === "none" ? "none" : option.previewImage,
    backgroundSize: sample ? option.sampleSize : option.previewSize,
    backgroundPosition: option.previewPosition,
    backgroundRepeat: "no-repeat",
  };
}

const VALID_PATTERN_IDS = new Set<BackgroundPatternId>(
  [...BACKGROUND_PATTERN_OPTIONS.map((option) => option.id), ...Object.keys(LEGACY_PATTERNS) as BackgroundPatternId[]]
);

const PATTERN_MAP = new Map<BackgroundPatternId, BackgroundPatternOption>(
  BACKGROUND_PATTERN_OPTIONS.map((option) => [option.id, option])
);

export function isValidPatternId(value: unknown): value is BackgroundPatternId {
  return typeof value === "string" && VALID_PATTERN_IDS.has(value as BackgroundPatternId);
}

export function normalizePatternId(value: unknown): BackgroundPatternId {
  return isValidPatternId(value) ? LEGACY_PATTERNS[value] ?? value : DEFAULT_PATTERN_ID;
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
    root.style.setProperty("--zoku-pattern-position", option.previewPosition);
  }
  return normalized;
}
