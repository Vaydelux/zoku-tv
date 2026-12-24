"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, Compass, Shield, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BRAND_HUBS } from "@/lib/brand-hubs";
import { useSessionStore } from "@/stores";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function HubsDirectoryPage() {
  const { currentProfile } = useSessionStore();
  const isKidMode = Boolean(currentProfile?.kidMode);
  useDocumentTitle("Studios & Universe Hubs");

  return (
    <div className="zoku-cinematic-genres app-page-shell min-h-screen text-on-surface pb-16 transition-colors duration-300">
      <Navbar />

      <main className="mx-auto w-full px-4 sm:px-6 lg:px-[var(--cinematic-gutter)] py-6 space-y-6">
        <header className="liquid-glass rounded-[var(--radius-panel)] p-5 sm:p-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-primary">
              TMDB Curated Universes
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-on-surface">
              Studios &amp; Universe Hubs
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Browse Disney, Pixar, Marvel MCU, Star Wars, National Geographic, Star / Hulu, and ESPN catalogs with release chronological order and in-universe watch timelines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isKidMode && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-400">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kids Safe Active</span>
              </span>
            )}
            <Link
              href="/discover"
              data-tv-focusable="true"
              className="liquid-glass-pill inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold text-on-surface hover:text-primary"
            >
              <Compass className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Advanced Discover</span>
            </Link>
          </div>
        </header>

        <section
          aria-label="Curated brand and universe hubs"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {BRAND_HUBS.map((hub) => {
            const hasTimeline = Boolean(hub.timeline && hub.timeline.length > 0);
            return (
              <article
                key={hub.slug}
                data-testid={`hub-directory-card-${hub.slug}`}
                className="liquid-glass group relative flex flex-col justify-between overflow-hidden rounded-[var(--radius-panel)] p-5 sm:p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1"
                  style={{
                    backgroundImage: `linear-gradient(90deg, ${hub.accentFrom}, ${hub.accentTo})`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-12 blur-2xl transition-opacity group-hover:opacity-22"
                  style={{
                    backgroundImage: `radial-gradient(circle, ${hub.accentTo}, ${hub.accentFrom})`,
                  }}
                />

                <div className="relative z-10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-primary">
                      {hub.eyebrow}
                    </span>
                    <span className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-on-surface-variant">
                      {hub.kidsFriendlyBadge}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-on-surface">
                      {hub.name}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-on-surface/80">
                      {hub.tagline}
                    </p>
                  </div>

                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {hub.description}
                  </p>
                </div>

                <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--glass-border)]">
                  <Link
                    href={`/hubs/${hub.slug}`}
                    data-tv-focusable="true"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-contrast hover:opacity-95 transition-opacity"
                  >
                    {hasTimeline ? (
                      <>
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{hub.timelineLabel || "Timeline"}</span>
                      </>
                    ) : (
                      <>
                        <span>Explore Hub</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </>
                    )}
                  </Link>

                  <Link
                    href={`/hubs/${hub.slug}?sort=chronological_asc`}
                    data-tv-focusable="true"
                    className="liquid-glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-on-surface hover:text-primary"
                  >
                    <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Chronological</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
