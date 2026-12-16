import {
  DEFAULT_THEME_ID, DEFAULT_APPEARANCE, normalizeThemeId, normalizeAppearance,
  resolveThemeTokens, type ThemeId, type ThemeTokens, type AppearanceMode,
} from "@/lib/themes";
import { ZOKU_MARK, ZOKU_GRADIENTS } from "@/lib/zoku-logo";

export const PWA_THEME_COOKIE = "zoku-theme";
export const PWA_APPEARANCE_COOKIE = "zoku-appearance";
export const PWA_BRAND_VERSION = "2";

export function buildTvLogoSvg(tokens: ThemeTokens, size: number, options?: { maskable?: boolean; transparent?: boolean }): string {
  const maskable = options?.maskable === true;
  // All artwork fits inside Android's central 80% safe circle for maskable icons.
  const scale = maskable ? .90 : 1.36;
  const x = 200 - 201 * scale;
  const y = 200 - 169 * scale;
  const defs = ZOKU_GRADIENTS.map(({id,x1,y1,x2,y2,mid}) =>
    `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0%" stop-color="${tokens.primary}"/><stop offset="${mid}" stop-color="${tokens.primary}"/><stop offset="100%" stop-color="${tokens.accent}"/></linearGradient>`).join("");
  const mark = ZOKU_MARK.map(([d, kind]) =>
    `<path d="${d}" fill-rule="evenodd" fill="${kind === "shadow" ? "#000" : kind === "highlight" ? tokens.onSurface : `url(#${kind})`}"${kind === "shadow" ? ' opacity=".22"' : ""}/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 400 400" role="img" aria-label="Zoku TV"><defs>${defs}</defs>${options?.transparent ? "" : `<rect width="400" height="400" rx="${maskable ? 0 : 80}" fill="${tokens.background}"/>`}<g transform="translate(${x} ${y}) scale(${scale})">${mark}</g></svg>`;
}

export function getPwaIconUrl(size: number, themeId: ThemeId, maskable = false, appearance: AppearanceMode = DEFAULT_APPEARANCE, format: "svg" | "png" = "svg"): string {
  const params = new URLSearchParams({size: String(size), theme: themeId, appearance, v: PWA_BRAND_VERSION});
  if (maskable) params.set("maskable", "1");
  if (format === "png") params.set("format", "png");
  return `/api/pwa-icon?${params.toString()}`;
}

export function getManifestUrl(themeId: ThemeId, appearance: AppearanceMode = DEFAULT_APPEARANCE) {
  return `/manifest.webmanifest?${new URLSearchParams({theme: themeId, appearance, v: PWA_BRAND_VERSION})}`;
}

function upsertLink(rel: string, attrs: Record<string, string>) {
  const selector = attrs.sizes ? `link[rel="${rel}"][sizes="${attrs.sizes}"]` : `link[rel="${rel}"]`;
  let link = document.querySelector<HTMLLinkElement>(selector);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }
  for (const [key,value] of Object.entries(attrs)) link.setAttribute(key,value);
}

export async function applyPwaBranding(themeId: unknown, appearance: unknown = DEFAULT_APPEARANCE): Promise<void> {
  if (typeof document === "undefined") return;
  const id = normalizeThemeId(themeId);
  const mode = normalizeAppearance(appearance);
  const tokens = resolveThemeTokens(id, mode);
  // Ignore a stale dynamic import resolving after a newer appearance selection.
  if (document.documentElement.dataset.theme !== id || document.documentElement.dataset.appearance !== mode) return;
  document.cookie = `${PWA_THEME_COOKIE}=${id};path=/;max-age=31536000;SameSite=Lax`;
  document.cookie = `${PWA_APPEARANCE_COOKIE}=${mode};path=/;max-age=31536000;SameSite=Lax`;
  const favicon = buildTvLogoSvg(tokens, 64, {transparent:true});
  for (const link of Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'))) {
    if (link.getAttribute("type") === "image/svg+xml") link.remove();
  }
  upsertLink("icon", {sizes:"any", type:"image/svg+xml", href:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(favicon)}`});
  upsertLink("apple-touch-icon", {sizes:"180x180", type:"image/png", href:getPwaIconUrl(180,id,false,mode,"png")});
  upsertLink("manifest", {href:getManifestUrl(id,mode)});
}

export function getManifestThemeId(cookieValue: string | undefined, queryTheme?: string | null): ThemeId {
  return normalizeThemeId(queryTheme || cookieValue || DEFAULT_THEME_ID);
}
