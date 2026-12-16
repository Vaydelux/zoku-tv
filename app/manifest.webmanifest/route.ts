import { NextRequest, NextResponse } from "next/server";
import { getManifestThemeId, getPwaIconUrl, PWA_THEME_COOKIE, PWA_APPEARANCE_COOKIE } from "@/lib/pwa-brand";
import { normalizeAppearance, resolveThemeTokens } from "@/lib/themes";
export const runtime = "edge";

export async function GET(request: NextRequest) {
  const themeId = getManifestThemeId(request.cookies.get(PWA_THEME_COOKIE)?.value,request.nextUrl.searchParams.get("theme"));
  const appearance = normalizeAppearance(request.nextUrl.searchParams.get("appearance") ?? request.cookies.get(PWA_APPEARANCE_COOKIE)?.value);
  const tokens = resolveThemeTokens(themeId,appearance);
  const icons = ([192,512] as const).flatMap(size => (["svg","png"] as const).map(format => ({
    src:getPwaIconUrl(size,themeId,false,appearance,format),sizes:`${size}x${size}`,type:format === "png" ? "image/png" : "image/svg+xml",purpose:"any"
  })));
  icons.push({src:getPwaIconUrl(512,themeId,true,appearance,"png"),sizes:"512x512",type:"image/png",purpose:"maskable"});
  return NextResponse.json({
    id:"/",name:"Zoku TV",short_name:"Zoku TV",
    description:"Infinite cinematic discovery, customizable streaming dashboards, and robust playback modes.",
    start_url:"/",scope:"/",display:"standalone",orientation:"any",
    background_color:tokens.background,theme_color:tokens.background,categories:["entertainment","movies","tv"],icons,
  },{headers:{"Content-Type":"application/manifest+json","Cache-Control":"private, no-store"}});
}
