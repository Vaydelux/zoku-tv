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
}

export const DEFAULT_PATTERN_ID: BackgroundPatternId = "none";

// Low-contrast, widely spaced static texture. All inks mix against transparent
// (not another opaque theme color); previews use the same subdued geometry.
export const BACKGROUND_PATTERN_OPTIONS: BackgroundPatternOption[] = [
  {
    id: "none",
    name: "Pure Canvas",
    hint: "Quiet atmospheric gradient, without repeating texture",
    previewImage: "var(--background-gradient)",
    previewSize: "cover",
  },
  {
    id: "zoku-ribbon",
    name: "Zoku Ribbon",
    hint: "Soft, widely spaced diagonal brand strokes",
    previewImage: "linear-gradient(135deg, transparent 46%, color-mix(in srgb, var(--primary) 15%, transparent) 47% 48%, transparent 49%), linear-gradient(45deg, transparent 46%, color-mix(in srgb, var(--accent) 12%, transparent) 47% 48%, transparent 49%)",
    previewSize: "96px 96px",
  },
  {
    id: "dot-matrix",
    name: "Studio Dots",
    hint: "Sparse, softly tinted dots",
    previewImage: "radial-gradient(circle at 2px 2px, color-mix(in srgb, var(--primary) 16%, transparent) 1px, transparent 1.7px)",
    previewSize: "36px 36px",
  },
  {
    id: "architect-grid",
    name: "Cinema Grid",
    hint: "Open architectural grid with quiet hairlines",
    previewImage: [
      "linear-gradient(to right, color-mix(in srgb, var(--primary) 14%, transparent) 1px, transparent 1px)",
      "linear-gradient(to bottom, color-mix(in srgb, var(--accent) 12%, transparent) 1px, transparent 1px)",
    ].join(", "),
    previewSize: "64px 64px",
  },
  {
    id: "diagonal-weave",
    name: "Film Weave",
    hint: "Widely spaced diagonal lines",
    previewImage: "repeating-linear-gradient(135deg, color-mix(in srgb, var(--primary) 14%, transparent) 0px, color-mix(in srgb, var(--primary) 14%, transparent) 1px, transparent 2px, transparent 40px)",
    previewSize: "auto",
  },
  {
    id: "crosshatch",
    name: "Editorial Linen",
    hint: "Loose, low-contrast woven texture",
    previewImage: [
      "repeating-linear-gradient(45deg, color-mix(in srgb, var(--primary) 9%, transparent) 0px, color-mix(in srgb, var(--primary) 9%, transparent) 1px, transparent 2px, transparent 48px)",
      "repeating-linear-gradient(-45deg, color-mix(in srgb, var(--accent) 8%, transparent) 0px, color-mix(in srgb, var(--accent) 8%, transparent) 1px, transparent 2px, transparent 48px)",
    ].join(", "),
    previewSize: "auto",
  },
  {
    id: "aurora-rings",
    name: "Lens Aperture",
    hint: "Broad, softly fading cinema-lens arcs",
    previewImage: "repeating-radial-gradient(circle at 50% 45%, color-mix(in srgb, var(--primary) 12%, transparent) 0px, color-mix(in srgb, var(--primary) 12%, transparent) 1px, transparent 3px, transparent 72px)",
    previewSize: "auto",
  },
  {
    id: "micro-lattice",
    name: "Diamond Lattice",
    hint: "Sparse staggered accents with generous spacing",
    previewImage: [
      "radial-gradient(circle at 0 0, color-mix(in srgb, var(--primary) 14%, transparent) 1px, transparent 1.8px)",
      "radial-gradient(circle at 24px 24px, color-mix(in srgb, var(--accent) 12%, transparent) 1px, transparent 1.8px)",
    ].join(", "),
    previewSize: "48px 48px",
  },
  {
    id: "scanlines",
    name: "Signal Trace",
    hint: "Quiet horizontal accents, without dense monitor lines",
    previewImage: "repeating-linear-gradient(0deg, color-mix(in srgb, var(--primary) 10%, transparent) 0px, color-mix(in srgb, var(--primary) 10%, transparent) 1px, transparent 2px, transparent 36px)",
    previewSize: "auto",
  },
];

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
