"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { showZokuMobileNav } from "@/lib/design-navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileTabBar } from "@/components/MobileTabBar";
import { QuickTrailerHost } from "@/components/QuickTrailerHost";
import { useCommandPaletteStore, useQuickInspectorStore } from "@/stores";
import { shouldIgnoreShortcutTarget } from "@/lib/watch-shortcuts";
import { isBrandRoute } from "@/lib/auth-routes";

const CommandPalette = dynamic(
  () => import("@/components/CommandPalette").then((mod) => mod.CommandPalette),
  { ssr: false }
);

const QuickInspectorDrawer = dynamic(
  () => import("@/components/QuickInspectorDrawer").then((mod) => mod.QuickInspectorDrawer),
  { ssr: false }
);

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const shellRef = useRef<HTMLDivElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const hasMobileNav = showZokuMobileNav(pathname);
  useEffect(() => {
    const shell = shellRef.current;
    const nav = mobileNavRef.current;
    if (!shell || !nav || !hasMobileNav) return;
    const measure = () => {
      const height = Math.ceil(nav.getBoundingClientRect().height);
      if (height > 0) shell.style.setProperty("--zoku-measured-nav-height", `${height}px`);
      else shell.style.removeProperty("--zoku-measured-nav-height");
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(nav);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      shell.style.removeProperty("--zoku-measured-nav-height");
    };
  }, [hasMobileNav]);
  const paletteOpen = useCommandPaletteStore((s) => s.open);
  const togglePalette = useCommandPaletteStore((s) => s.toggle);
  const setPaletteOpen = useCommandPaletteStore((s) => s.setOpen);
  const inspectorOpen = useQuickInspectorStore((s) => s.open);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBrandRoute(pathname)) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        togglePalette();
        return;
      }
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !shouldIgnoreShortcutTarget(e.target)
      ) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname, togglePalette, setPaletteOpen]);

  return (
    <div ref={shellRef} className={`zoku-site-chrome relative z-[1] flex min-h-dvh min-w-0 flex-col ${hasMobileNav ? "zoku-has-mobile-nav" : ""}`}>
      <div
        key={pathname}
        className="page-route-transition relative flex min-w-0 flex-1 flex-col"
      >
        {children}
      </div>
      <SiteFooter />
      <MobileTabBar pathname={pathname} barRef={mobileNavRef} />
      {paletteOpen && <CommandPalette />}
      {inspectorOpen && <QuickInspectorDrawer />}
      <QuickTrailerHost />
    </div>
  );
}
