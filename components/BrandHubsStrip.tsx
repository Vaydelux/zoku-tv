"use client";

import Link from "next/link";
import { ArrowRight, Compass, Sparkles } from "lucide-react";
import { BRAND_HUBS } from "@/lib/brand-hubs";

interface BrandHubsStripProps {
  compact?: boolean;
}

/**
 * Zoku Cinematic Studios & Universes showcase strip.
 * Uses Zoku's native liquid-glass surfaces with subtle brand edge accents so it
 * harmonizes cleanly across all 25 themes in both light and dark appearances.
 */
export function BrandHubsStrip({ compact = false }: BrandHubsStripProps) {
  return (
    <section
      aria-labelledby="brand-hubs-heading"
      data-testid="brand-hubs-strip"
      className="mx-auto w-full px-[var(--cinematic-gutter)] pt-2 pb-3"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <h2
            id="brand-hubs-heading"
            className="truncate font-display text-base sm:text-lg font-bold tracking-tight text-on-surface"
          >
            Studios &amp; Universes
          </h2>
        </div>
        <Link
          href="/hubs"
          data-tv-focusable="true"
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
        >
          <span>All hubs</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0 lg:grid-cols-7 sm:gap-3">
        {BRAND_HUBS.map((hub) => {
          const hasTimeline = Boolean(hub.timeline && hub.timeline.length > 0);
          return (
            <Link
              key={hub.slug}
              href={`/hubs/${hub.slug}`}
              data-tv-focusable="true"
              data-testid={`brand-hub-tile-${hub.slug}`}
              aria-label={`Open ${hub.name} hub — ${hub.tagline}`}
              className={`liquid-glass group relative flex shrink-0 flex-col justify-between overflow-hidden rounded-[var(--radius-card)] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                compact
                  ? "min-w-[138px] min-h-[76px] sm:min-w-0"
                  : "min-w-[148px] min-h-[84px] sm:min-w-0 sm:min-h-[92px]"
              }`}
            >
              {/* Subtle top studio spectrum edge that adapts to light & dark glass */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[3px] opacity-85 transition-opacity group-hover:opacity-100"
                style={{
                  backgroundImage: `linear-gradient(90deg, ${hub.accentFrom}, ${hub.accentTo})`,
                }}
              />
              {/* Soft hover glow wash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.07] transition-opacity duration-200 group-hover:opacity-[0.16]"
                style={{
                  backgroundImage: `radial-gradient(circle at 85% 15%, ${hub.accentTo}, transparent 68%)`,
                }}
              />

              <div className="relative z-10 flex items-center justify-between gap-1.5">
                <span className="truncate font-mono text-[9px] font-semibold uppercase tracking-widest text-on-surface-variant">
                  {hub.eyebrow}
                </span>
                {hasTimeline && (
                  <Sparkles
                    className="h-3 w-3 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="relative z-10 mt-2">
                <p className="truncate font-display text-sm sm:text-[15px] font-extrabold tracking-tight text-on-surface group-hover:text-primary transition-colors">
                  {hub.monogram}
                </p>
                <p className="mt-0.5 truncate text-[10px] font-medium text-on-surface-variant">
                  {hasTimeline ? "Timeline + Catalog" : hub.kidsFriendlyBadge}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
