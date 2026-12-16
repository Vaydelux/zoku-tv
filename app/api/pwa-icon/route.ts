import { NextRequest, NextResponse } from "next/server";
import { ImageResponse } from "next/og";
import { createElement } from "react";
import { buildTvLogoSvg, getManifestThemeId, PWA_THEME_COOKIE, PWA_APPEARANCE_COOKIE } from "@/lib/pwa-brand";
import { normalizeAppearance, resolveThemeTokens } from "@/lib/themes";

export const runtime = "edge";
export async function GET(request: NextRequest) {
  const {searchParams} = request.nextUrl;
  const requested = Number(searchParams.get("size") ?? 512);
  const size = Number.isFinite(requested) ? Math.min(512, Math.max(16, Math.round(requested))) : 512;
  const maskable = searchParams.get("maskable") === "1";
  const themeId = getManifestThemeId(request.cookies.get(PWA_THEME_COOKIE)?.value,searchParams.get("theme"));
  const mode = normalizeAppearance(searchParams.get("appearance") ?? request.cookies.get(PWA_APPEARANCE_COOKIE)?.value);
  const svg = buildTvLogoSvg(resolveThemeTokens(themeId,mode),size,{maskable});
  const cache = Boolean(searchParams.get("theme")) && Boolean(searchParams.get("appearance")) ? "public, max-age=86400" : "private, no-store";
  if (searchParams.get("format") === "png") {
    return new ImageResponse(createElement("img",{src:`data:image/svg+xml;base64,${btoa(svg)}`,width:size,height:size,alt:"Zoku TV"}),{width:size,height:size,headers:{"Cache-Control":cache}});
  }
  return new NextResponse(svg,{headers:{"Content-Type":"image/svg+xml; charset=utf-8","Cache-Control":cache}});
}
