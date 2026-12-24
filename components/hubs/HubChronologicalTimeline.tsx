"use client";

import Link from "next/link";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Film,
  Star,
  Tv,
} from "lucide-react";
import {
  getTitleReleaseDate,
  groupTimelineByEra,
  groupTitlesByReleaseYear,
  type BrandHub,
  type UniverseTimelineEntry,
} from "@/lib/brand-hubs";
import type { TMDBTitle } from "@/lib/tmdb";
import { useWatchHistoryStore } from "@/stores";

function resolvePosterUrl(title: TMDBTitle | undefined): string | null {
  const artwork = title?.poster_path || title?.backdrop_path || null;
  if (!artwork) return null;
  if (artwork.startsWith("http") || artwork.startsWith("data:")) return artwork;
  return `https://image.tmdb.org/t/p/w342${artwork}`;
}

function formatReleaseYear(dateStr: string | undefined): string {
  if (!dateStr) return "TBA";
  const match = dateStr.match(/^(\d{4})/);
  return match ? match[1] : dateStr;
}

interface CuratedTimelineProps {
  hub: BrandHub;
  entries: UniverseTimelineEntry[];
  hydratedMap: Record<string, TMDBTitle>;
}

export function HubCuratedTimeline({
  hub,
  entries,
  hydratedMap,
}: CuratedTimelineProps) {
  const { isCompleted, toggleCompleted } = useWatchHistoryStore();
  const eraGroups = groupTimelineByEra(entries);

  return (
    <div
      data-testid="hub-chronological-timeline"
      className="space-y-8"
    >
      {eraGroups.map((group) => (
        <section
          key={group.era}
          aria-label={`Timeline era ${group.era}`}
          className="space-y-4"
        >
          {/* Era Milestone Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-border)] pb-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${hub.accentFrom}, ${hub.accentTo})`,
                }}
              />
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-on-surface">
                {group.era}
              </h2>
              {group.yearRange && (
                <span className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  {group.yearRange}
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
              {group.entries.length} {group.entries.length === 1 ? "entry" : "entries"}
            </span>
          </div>

          {/* Vertical Timeline Spine */}
          <ol className="relative ml-2.5 sm:ml-4 border-l-2 border-[var(--glass-border)] pl-5 sm:pl-7 space-y-4">
            {group.entries.map((entry) => {
              const key = `${entry.mediaType}_${entry.tmdbId}`;
              const hydrated = hydratedMap[key];
              const posterUrl = resolvePosterUrl(hydrated);
              const seq = String(entry.order).padStart(2, "0");
              const watched = isCompleted(entry.mediaType, entry.tmdbId);
              const releaseYear = formatReleaseYear(entry.releaseDate);
              const rating =
                hydrated && hydrated.vote_average > 0
                  ? hydrated.vote_average.toFixed(1)
                  : null;

              return (
                <li
                  key={key}
                  data-testid={`timeline-entry-${entry.order}`}
                  className="relative"
                >
                  {/* Spine Node */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[27px] sm:-left-[35px] top-5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 transition-colors ${
                      watched
                        ? "border-primary bg-primary"
                        : "border-primary/70 bg-background"
                    }`}
                  />

                  <article className="liquid-glass group flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4 rounded-[var(--radius-card)] p-3.5 sm:p-4 transition-colors hover:border-primary/40">
                    {/* Clickable Poster + Details */}
                    <Link
                      href={`/title/${entry.mediaType}/${entry.tmdbId}`}
                      data-tv-focusable="true"
                      className="flex min-w-0 flex-1 items-start sm:items-center gap-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
                    >
                      {/* Poster Thumbnail / Curated Monogram Fallback */}
                      <div className="relative h-24 w-16 sm:h-28 sm:w-[74px] shrink-0 overflow-hidden rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)]">
                        {posterUrl ? (
                          <img
                            src={posterUrl}
                            alt={`${entry.title} poster`}
                            loading={entry.order <= 6 ? "eager" : "lazy"}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full flex-col items-center justify-center gap-1 p-1.5 text-center"
                            style={{
                              backgroundImage: `linear-gradient(145deg, ${hub.accentFrom}33, ${hub.accentTo}18)`,
                            }}
                          >
                            <span className="font-mono text-xs font-extrabold text-primary tabular-nums">
                              #{seq}
                            </span>
                            {entry.mediaType === "tv" ? (
                              <Tv className="h-3.5 w-3.5 text-on-surface-variant" aria-hidden="true" />
                            ) : (
                              <Film className="h-3.5 w-3.5 text-on-surface-variant" aria-hidden="true" />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Metadata & Synopsis */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                          <span className="inline-flex items-center rounded-md bg-primary/15 px-1.5 py-0.5 font-bold text-primary tabular-nums">
                            #{seq}
                          </span>
                          <span className="rounded-md border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-1.5 py-0.5 font-semibold text-on-surface">
                            {entry.timelineYear}
                          </span>
                          <span className="inline-flex items-center gap-1 text-on-surface-variant uppercase">
                            {entry.mediaType === "tv" ? (
                              <Tv className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Film className="h-3 w-3" aria-hidden="true" />
                            )}
                            {entry.mediaType === "tv" ? "Series" : "Movie"}
                          </span>
                          {entry.phase && (
                            <span className="text-on-surface-variant">
                              · {entry.phase}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-on-surface-variant">
                            · <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
                            {releaseYear}
                          </span>
                          {rating && (
                            <span className="inline-flex items-center gap-0.5 text-amber-400 font-semibold">
                              · <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                              {rating}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-sm sm:text-base font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                          {entry.title}
                        </h3>

                        <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-2">
                          {hydrated?.overview || entry.overview}
                        </p>
                      </div>

                      <ChevronRight
                        className="hidden sm:block h-4 w-4 shrink-0 text-on-surface-variant/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </Link>

                    {/* Watched Toggle Action */}
                    <div className="flex sm:flex-col items-center justify-end gap-2 shrink-0 border-t border-[var(--glass-border)] pt-2.5 sm:border-t-0 sm:pt-0">
                      <button
                        type="button"
                        data-tv-focusable="true"
                        aria-pressed={watched}
                        aria-label={
                          watched
                            ? `Mark ${entry.title} as unwatched`
                            : `Mark ${entry.title} as watched`
                        }
                        onClick={() =>
                          void toggleCompleted({
                            media_type: entry.mediaType,
                            tmdbId: entry.tmdbId,
                            season: entry.mediaType === "tv" ? 1 : null,
                            episode: entry.mediaType === "tv" ? 1 : null,
                            title: entry.title,
                            overview: hydrated?.overview || entry.overview || null,
                            poster_path: hydrated?.poster_path ?? null,
                            backdrop_path: hydrated?.backdrop_path ?? null,
                            vote_average: hydrated?.vote_average ?? null,
                          })
                        }
                        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          watched
                            ? "border-primary/40 bg-primary/15 text-primary"
                            : "border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-on-surface-variant hover:border-primary/40 hover:text-on-surface"
                        }`}
                      >
                        {watched ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Watched</span>
                          </>
                        ) : (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Mark Watched</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

interface CatalogTimelineProps {
  hub: BrandHub;
  titles: TMDBTitle[];
}

export function HubCatalogTimeline({ hub, titles }: CatalogTimelineProps) {
  const { isCompleted, toggleCompleted } = useWatchHistoryStore();
  const yearGroups = groupTitlesByReleaseYear(titles);

  return (
    <div
      data-testid="hub-chronological-timeline"
      className="space-y-8"
    >
      {yearGroups.map((group) => (
        <section
          key={group.year}
          aria-label={`Release year ${group.year}`}
          className="space-y-4"
        >
          {/* Release Year Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-border)] pb-2.5">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${hub.accentFrom}, ${hub.accentTo})`,
                }}
              />
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-on-surface tabular-nums">
                {group.year}
              </h2>
            </div>
            <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
              {group.titles.length} {group.titles.length === 1 ? "title" : "titles"}
            </span>
          </div>

          {/* Vertical Timeline Spine */}
          <ol className="relative ml-2.5 sm:ml-4 border-l-2 border-[var(--glass-border)] pl-5 sm:pl-7 space-y-4">
            {group.titles.map((item, idx) => {
              const mediaType: "movie" | "tv" =
                item.media_type === "tv" ? "tv" : "movie";
              const name = item.title || item.name || "Untitled";
              const releaseDate = getTitleReleaseDate(item);
              const posterUrl = resolvePosterUrl(item);
              const watched = isCompleted(mediaType, item.id);
              const rating =
                item.vote_average && item.vote_average > 0
                  ? item.vote_average.toFixed(1)
                  : null;

              return (
                <li key={`${mediaType}_${item.id}`} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[27px] sm:-left-[35px] top-5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 transition-colors ${
                      watched
                        ? "border-primary bg-primary"
                        : "border-primary/70 bg-background"
                    }`}
                  />

                  <article className="liquid-glass group flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4 rounded-[var(--radius-card)] p-3.5 sm:p-4 transition-colors hover:border-primary/40">
                    <Link
                      href={`/title/${mediaType}/${item.id}`}
                      data-tv-focusable="true"
                      className="flex min-w-0 flex-1 items-start sm:items-center gap-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
                    >
                      <div className="relative h-24 w-16 sm:h-28 sm:w-[74px] shrink-0 overflow-hidden rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)]">
                        {posterUrl ? (
                          <img
                            src={posterUrl}
                            alt={`${name} poster`}
                            loading={idx < 4 ? "eager" : "lazy"}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full flex-col items-center justify-center gap-1 p-1.5 text-center"
                            style={{
                              backgroundImage: `linear-gradient(145deg, ${hub.accentFrom}33, ${hub.accentTo}18)`,
                            }}
                          >
                            <span className="font-mono text-[10px] font-bold text-primary tabular-nums">
                              {group.year}
                            </span>
                            {mediaType === "tv" ? (
                              <Tv className="h-3.5 w-3.5 text-on-surface-variant" aria-hidden="true" />
                            ) : (
                              <Film className="h-3.5 w-3.5 text-on-surface-variant" aria-hidden="true" />
                            )}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-1.5 py-0.5 font-semibold text-on-surface tabular-nums">
                            <Calendar className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                            {releaseDate || group.year}
                          </span>
                          <span className="inline-flex items-center gap-1 text-on-surface-variant uppercase">
                            {mediaType === "tv" ? (
                              <Tv className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Film className="h-3 w-3" aria-hidden="true" />
                            )}
                            {mediaType === "tv" ? "Series" : "Movie"}
                          </span>
                          {rating && (
                            <span className="inline-flex items-center gap-0.5 text-amber-400 font-semibold">
                              · <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                              {rating}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-sm sm:text-base font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                          {name}
                        </h3>

                        {item.overview && (
                          <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-2">
                            {item.overview}
                          </p>
                        )}
                      </div>

                      <ChevronRight
                        className="hidden sm:block h-4 w-4 shrink-0 text-on-surface-variant/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </Link>

                    <div className="flex sm:flex-col items-center justify-end gap-2 shrink-0 border-t border-[var(--glass-border)] pt-2.5 sm:border-t-0 sm:pt-0">
                      <button
                        type="button"
                        data-tv-focusable="true"
                        aria-pressed={watched}
                        aria-label={
                          watched
                            ? `Mark ${name} as unwatched`
                            : `Mark ${name} as watched`
                        }
                        onClick={() =>
                          void toggleCompleted({
                            media_type: mediaType,
                            tmdbId: item.id,
                            season: mediaType === "tv" ? 1 : null,
                            episode: mediaType === "tv" ? 1 : null,
                            title: name,
                            overview: item.overview || null,
                            poster_path: item.poster_path ?? null,
                            backdrop_path: item.backdrop_path ?? null,
                            vote_average: item.vote_average ?? null,
                          })
                        }
                        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          watched
                            ? "border-primary/40 bg-primary/15 text-primary"
                            : "border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-on-surface-variant hover:border-primary/40 hover:text-on-surface"
                        }`}
                      >
                        {watched ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Watched</span>
                          </>
                        ) : (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Mark Watched</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
