"use client";

import Link from "next/link";
import type { RefObject } from "react";
import { Bookmark, Compass, Home, Search, Settings, type LucideIcon } from "lucide-react";
import {
  ZOKU_NAV_ITEMS,
  activeZokuNavHref,
  showZokuMobileNav,
  type ZokuNavHref,
} from "@/lib/design-navigation";

const ICONS: Record<ZokuNavHref, LucideIcon> = {
  "/home": Home,
  "/search": Search,
  "/genres": Compass,
  "/watchlist": Bookmark,
  "/settings": Settings,
};

/**
 * Floating dock with measured safe-area clearance; mounted outside route animations.
 */
export function MobileTabBar({ pathname, barRef }: { pathname: string | null; barRef?: RefObject<HTMLDivElement | null> }) {
  if (!showZokuMobileNav(pathname)) return null;
  const activeHref = activeZokuNavHref(pathname);

  return (
    <div
      ref={barRef}
      className="zoku-mobile-nav fixed inset-x-0 bottom-0 z-50 lg:hidden"
    >
      <nav
        aria-label="Mobile primary navigation"
        className="zoku-mobile-tabbar mx-auto w-full max-w-xl"
      >
        <div className="zoku-mobile-nav-grid mx-auto grid max-w-xl grid-cols-5 gap-1">
          {ZOKU_NAV_ITEMS.map((item) => {
            const Icon = ICONS[item.href];
            const active = activeHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                data-tv-focusable="true"
                className={`zoku-mobile-tab flex min-h-[var(--zoku-mobile-nav-height)] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold transition-colors ${
                  active
                    ? "zoku-mobile-tab-active"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-on-surface/[0.06]"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
