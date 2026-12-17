"use client";

import { SlidingIndicator } from "@/components/ui/motion/SlidingIndicator";

import type { ReactNode } from "react";
import { Film, Shield, Sparkles } from "lucide-react";

export interface BrowseFilterChip {
  id: string;
  label: string;
}

interface HomeBrowseShellProps {
  children?: ReactNode;
  cinematic?: boolean;
  catalogMode: "tmdb" | "anime";
  onCatalogChange: (mode: "tmdb" | "anime") => void;
  hasHero?: boolean;
  isKidMode?: boolean;
  filterChips?: BrowseFilterChip[];
  selectedFilter?: string;
  onSelectFilter?: (filterId: string) => void;
  sortSlot?: ReactNode;
}

/**
 * Zoku browse controls beneath the hero.
 * Features a structured catalog switcher, Kids shield badge,
 * horizontally scrollable frosted category chips, and sort trigger.
 */
export function HomeBrowseShell({
  catalogMode,
  onCatalogChange,
  hasHero = true,
  isKidMode = false,
  filterChips = [],
  selectedFilter = "all",
  onSelectFilter,
  sortSlot,
}: HomeBrowseShellProps) {
  return (
    <div
      className={`zoku-home-browse relative z-20 pt-4 pb-3 ${hasHero ? "" : "zoku-home-browse-no-hero"}`}
      data-testid="cinematic-home-browse"
    >
      <div className="zoku-browse-controls">
        {/* Catalog switcher and kids indicator */}
        <div className="zoku-browse-catalog flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Catalog mode switcher"
            className="zoku-catalog-switch zoku-flow-track inline-flex items-center rounded-full p-0.5"
          >
            <SlidingIndicator selected={catalogMode} />
            <button
              type="button"
              data-tv-focusable="true"
              data-flow-item="tmdb"
              aria-pressed={catalogMode === "tmdb"}
              onClick={() => onCatalogChange("tmdb")}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                catalogMode === "tmdb"
                  ? "bg-primary text-primary-contrast "
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Movies &amp; TV</span>
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              data-flow-item="anime"
              aria-pressed={catalogMode === "anime"}
              onClick={() => onCatalogChange("anime")}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                catalogMode === "anime"
                  ? "bg-primary text-primary-contrast shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Anime</span>
            </button>
          </div>

          {isKidMode && (
            <span
              data-testid="home-kids-mode-badge"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-[11px] font-semibold text-amber-400"
            >
              <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Kids Safe</span>
            </span>
          )}
        </div>

        {/* Center/Right: Scrollable Category Pill Track + Sort Trigger */}
        <div className="zoku-browse-secondary flex min-w-0 flex-1 items-center justify-between gap-2.5 md:justify-end">
          {filterChips.length > 0 && onSelectFilter && (
            <div
              data-testid="command-deck-rail-filters"
              className="zoku-browse-track zoku-flow-track zoku-flow-neutral no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto md:flex-initial"
            >
              <SlidingIndicator selected={selectedFilter} reveal />
              {filterChips.map((chip) => {
                const active = selectedFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    data-tv-focusable="true"
                    data-testid={`deck-rail-filter-${chip.id}`}
                    data-flow-item={chip.id}
                    aria-pressed={active}
                    onClick={() => onSelectFilter(chip.id)}
                    className={`shrink-0 min-h-11 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? "border-transparent bg-on-surface text-background"
                        : "border-transparent bg-[var(--glass-bg-subtle)] text-on-surface-variant hover:border-[var(--glass-border)] hover:text-on-surface"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          )}

          {sortSlot && <div className="zoku-browse-sort shrink-0">{sortSlot}</div>}
        </div>
      </div>
    </div>
  );
}
