"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Compass,
  Film,
  Info,
  LayoutGrid,
  ListOrdered,
  RefreshCw,
  Shield,
  Sparkles,
  Tv,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { TitleCard } from "@/components/TitleCard";
import { CustomSelect } from "@/components/CustomSelect";
import { BrandHubLogo } from "@/components/hubs/BrandHubLogo";
import {
  HubCatalogTimeline,
  HubCuratedTimeline,
} from "@/components/hubs/HubChronologicalTimeline";
import { getBrandLogoCssVars } from "@/lib/brand-hub-logos";
import {
  BRAND_HUBS,
  buildHubDiscoverParams,
  filterHubTimeline,
  getHubSortOptions,
  getTimelineEras,
  isChronologicalSortMode,
  mergeAndSortHubTitles,
  normalizeHubSortMode,
  normalizeHubViewMode,
  resolveHubViewToggleQuery,
  timelineEntryToFallbackTitle,
  type BrandHub,
  type HubMediaFilter,
  type HubSortMode,
  type HubViewMode,
  type UniverseTimelineEntry,
} from "@/lib/brand-hubs";
import {
  discoverMediaPage,
  getTitleDetails,
  type TMDBTitle,
} from "@/lib/tmdb";
import { filterTmdbForKidsMode } from "@/lib/kids-mode";
import { useSessionStore, useWatchHistoryStore } from "@/stores";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

interface BrandHubViewProps {
  hub: BrandHub;
}

export function BrandHubView({ hub }: BrandHubViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentProfile } = useSessionStore();
  const { isCompleted } = useWatchHistoryStore();
  const isKidMode = Boolean(currentProfile?.kidMode);

  useDocumentTitle(`${hub.name} Hub`);

  const sortOptions = useMemo(() => getHubSortOptions(hub), [hub]);
  const sortMode: HubSortMode = normalizeHubSortMode(hub, searchParams.get("sort"));
  const viewMode: HubViewMode = normalizeHubViewMode(searchParams.get("view"));
  const rawMedia = searchParams.get("media");
  const mediaFilter: HubMediaFilter =
    rawMedia === "movie" || rawMedia === "tv" ? rawMedia : "all";
  const selectedEra = searchParams.get("era") || "all";

  const timelineEntries = hub.timeline ?? [];
  const eras = useMemo(() => getTimelineEras(timelineEntries), [timelineEntries]);

  const filteredTimeline = useMemo(
    () =>
      filterHubTimeline(timelineEntries, {
        mediaFilter,
        era: selectedEra,
        isKidMode,
      }),
    [timelineEntries, mediaFilter, selectedEra, isKidMode]
  );

  // Hydrated TMDB metadata cache for timeline entries (keyed by `${mediaType}_${tmdbId}`)
  const [hydratedMap, setHydratedMap] = useState<Record<string, TMDBTitle>>({});
  const [discoverResults, setDiscoverResults] = useState<TMDBTitle[]>([]);
  const [loadingDiscover, setLoadingDiscover] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const updateQuery = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === "all") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `/hubs/${hub.slug}?${qs}` : `/hubs/${hub.slug}`, {
      scroll: false,
    });
  };

  // Reset pagination when hub/sort/media changes
  useEffect(() => {
    setPage(1);
    setDiscoverError(null);
  }, [hub.slug, sortMode, mediaFilter, isKidMode, currentProfile?.id]);

  // Progressive TMDB hydration for In-Universe Timeline mode (bounded concurrency = 4)
  useEffect(() => {
    if (sortMode !== "timeline" || filteredTimeline.length === 0) return;
    let cancelled = false;

    const missing = filteredTimeline.filter(
      (entry) => !hydratedMap[`${entry.mediaType}_${entry.tmdbId}`]
    );
    if (missing.length === 0) return;

    async function hydrateBatch() {
      const BATCH_SIZE = 4;
      for (let i = 0; i < missing.length; i += BATCH_SIZE) {
        if (cancelled) return;
        const slice = missing.slice(i, i + BATCH_SIZE);
        const settled = await Promise.allSettled(
          slice.map(async (entry) => {
            const details = await getTitleDetails(entry.mediaType, entry.tmdbId);
            return { key: `${entry.mediaType}_${entry.tmdbId}`, details };
          })
        );
        if (cancelled) return;
        const patch: Record<string, TMDBTitle> = {};
        let foundAny = false;
        for (const item of settled) {
          if (item.status === "fulfilled" && item.value.details) {
            patch[item.value.key] = item.value.details;
            foundAny = true;
          }
        }
        if (foundAny) {
          setHydratedMap((prev) => ({ ...prev, ...patch }));
        } else if (i === 0) {
          // If the very first batch fails (e.g. TMDB server token not configured or offline),
          // stop fanning out further detail requests and keep curated fallback cards visible.
          break;
        }
      }
    }

    void hydrateBatch();
    return () => {
      cancelled = true;
    };
    // Intentionally exclude hydratedMap from deps so updates don't retrigger loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortMode, filteredTimeline, hub.slug]);

  // Live TMDB discovery for Catalog modes (chronological_asc, chronological_desc, popularity, rating)
  useEffect(() => {
    if (sortMode === "timeline") return;
    let cancelled = false;

    async function loadDiscover() {
      if (page === 1) {
        setLoadingDiscover(true);
        setDiscoverError(null);
      } else {
        setLoadingMore(true);
      }

      try {
        const movieParams =
          mediaFilter === "all" || mediaFilter === "movie"
            ? buildHubDiscoverParams(hub, "movie", sortMode, page)
            : null;
        const tvParams =
          mediaFilter === "all" || mediaFilter === "tv"
            ? buildHubDiscoverParams(hub, "tv", sortMode, page)
            : null;

        const [movieRes, tvRes] = await Promise.all([
          movieParams
            ? discoverMediaPage("movie", movieParams)
            : Promise.resolve({ results: [], page, totalPages: 1, hasNextPage: false }),
          tvParams
            ? discoverMediaPage("tv", tvParams)
            : Promise.resolve({ results: [], page, totalPages: 1, hasNextPage: false }),
        ]);

        if (cancelled) return;

        const safeMovies = filterTmdbForKidsMode(movieRes.results, isKidMode);
        const safeTv = filterTmdbForKidsMode(tvRes.results, isKidMode);
        const merged = mergeAndSortHubTitles(safeMovies, safeTv, sortMode);

        setHasNextPage(movieRes.hasNextPage || tvRes.hasNextPage);
        if (page === 1) {
          setDiscoverResults(merged);
        } else {
          setDiscoverResults((prev) => mergeAndSortHubTitles(prev, merged, sortMode));
        }
      } catch (err) {
        if (!cancelled) {
          setDiscoverError(
            err instanceof Error
              ? err.message
              : "Live TMDB catalog is temporarily unavailable."
          );
          if (page === 1) setDiscoverResults([]);
          setHasNextPage(false);
        }
      } finally {
        if (!cancelled) {
          setLoadingDiscover(false);
          setLoadingMore(false);
        }
      }
    }

    void loadDiscover();
    return () => {
      cancelled = true;
    };
  }, [hub, sortMode, mediaFilter, page, isKidMode, currentProfile?.id, reloadToken]);

  // Compute user's watched progress along the current filtered timeline
  const timelineStats = useMemo(() => {
    if (sortMode !== "timeline" || filteredTimeline.length === 0) {
      return { watched: 0, total: 0, percent: 0 };
    }
    let watched = 0;
    for (const entry of filteredTimeline) {
      if (isCompleted(entry.mediaType, entry.tmdbId)) watched += 1;
    }
    return {
      watched,
      total: filteredTimeline.length,
      percent: Math.round((watched / filteredTimeline.length) * 100),
    };
  }, [sortMode, filteredTimeline, isCompleted]);

  const toCardTitle = (entry: UniverseTimelineEntry): TMDBTitle => {
    const key = `${entry.mediaType}_${entry.tmdbId}`;
    return hydratedMap[key] ?? timelineEntryToFallbackTitle(entry);
  };

  return (
    <div className="zoku-cinematic-discover app-page-shell min-h-screen text-on-surface pb-16 transition-colors duration-300">
      <Navbar />

      <main className="mx-auto w-full px-4 sm:px-6 lg:px-[var(--cinematic-gutter)] py-5 space-y-5">
        {/* Compact Hub Switcher Strip */}
        <div className="flex items-center gap-2">
          <Link
            href="/hubs"
            data-tv-focusable="true"
            className="liquid-glass-pill inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">All Hubs</span>
          </Link>

          <nav
            aria-label="Switch studio hub"
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
          >
            {BRAND_HUBS.map((item) => {
              const active = item.slug === hub.slug;
              return (
                <Link
                  key={item.slug}
                  href={`/hubs/${item.slug}`}
                  aria-current={active ? "page" : undefined}
                  data-tv-focusable="true"
                  className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "border-transparent bg-primary text-primary-contrast shadow-sm"
                      : "border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-on-surface-variant hover:border-primary/40 hover:text-on-surface"
                  }`}
                >
                  {item.shortName}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Studio / Universe Hero Header */}
        <section
          aria-labelledby="hub-page-heading"
          style={getBrandLogoCssVars(hub.slug)}
          className="liquid-glass zoku-brand-scope relative overflow-hidden rounded-[var(--radius-panel)] p-5 sm:p-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1"
            style={{
              backgroundImage:
                "linear-gradient(90deg, var(--hub-accent), var(--hub-accent-2))",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full opacity-25 blur-3xl"
            style={{
              backgroundImage:
                "radial-gradient(circle, var(--hub-glow), transparent 72%)",
            }}
          />

          <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--hub-accent)]">
                  {hub.eyebrow}
                </span>
                <span className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-on-surface-variant">
                  {hub.kidsFriendlyBadge}
                </span>
                {isKidMode && (
                  <span
                    data-testid="hub-kids-mode-badge"
                    className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-400"
                  >
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    <span>Kids Safe Filtered</span>
                  </span>
                )}
              </div>

              <h1
                id="hub-page-heading"
                className="flex items-center pt-0.5"
              >
                <span className="sr-only">{hub.name}</span>
                <BrandHubLogo slug={hub.slug} size="lg" decorative />
              </h1>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                {hub.description}
              </p>

              {hub.catalogNote && (
                <p className="inline-flex items-start gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-3 py-2 text-[11px] text-on-surface-variant leading-relaxed">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{hub.catalogNote}</span>
                </p>
              )}
            </div>

            <div className="flex w-full flex-col gap-3 lg:w-72 shrink-0">
              {/* Chronological Timeline View Toggle */}
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
                  View Mode
                </span>
                <div
                  role="group"
                  aria-label="Chronological timeline view toggle"
                  data-testid="hub-view-toggle"
                  className="grid grid-cols-2 rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-1"
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === "grid"}
                    data-tv-focusable="true"
                    data-testid="hub-view-grid-btn"
                    onClick={() =>
                      updateQuery(resolveHubViewToggleQuery(hub, "grid", sortMode))
                    }
                    className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                      viewMode === "grid"
                        ? "bg-primary text-primary-contrast shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Poster Grid</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === "timeline"}
                    data-tv-focusable="true"
                    data-testid="hub-view-timeline-btn"
                    onClick={() =>
                      updateQuery(resolveHubViewToggleQuery(hub, "timeline", sortMode))
                    }
                    className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                      viewMode === "timeline"
                        ? "bg-primary text-primary-contrast shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <ListOrdered className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Timeline</span>
                  </button>
                </div>
              </div>

              {sortMode === "timeline" && timelineStats.total > 0 && (
                <div
                  data-testid="hub-timeline-progress"
                  className="w-full rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-on-surface">
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      Timeline Progress
                    </span>
                    <span className="font-mono text-[11px] font-bold text-primary tabular-nums">
                      {timelineStats.watched}/{timelineStats.total}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-on-surface/10">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-300"
                      style={{ width: `${timelineStats.percent}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    {timelineStats.watched === timelineStats.total
                      ? "Complete timeline watched!"
                      : `${timelineStats.percent}% watched in current view`}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Controls Bar: Media Type + Sort/Timeline Order + Era Chips */}
        <section
          aria-label="Hub filter and sorting controls"
          className="liquid-glass rounded-[var(--radius-panel)] p-4 space-y-3"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Media Type Segmented Filter */}
            <div
              role="tablist"
              aria-label="Filter by format"
              className="inline-flex w-full sm:w-auto rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-1"
            >
              {(
                [
                  { id: "all", label: "All Titles", icon: Compass },
                  { id: "movie", label: "Movies", icon: Film },
                  { id: "tv", label: "Series", icon: Tv },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const selected = mediaFilter === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    data-tv-focusable="true"
                    data-testid={`hub-media-tab-${id}`}
                    onClick={() => updateQuery({ media: id })}
                    className={`flex-1 sm:flex-initial inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? "bg-primary text-primary-contrast shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sort / Chronological Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full md:w-auto">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-on-surface-variant shrink-0">
                <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Order</span>
              </div>
              <div className="w-full sm:w-64">
                <CustomSelect
                  value={sortMode}
                  onChange={(val) => {
                    const nextSort = val as HubSortMode;
                    updateQuery({
                      sort: nextSort,
                      era: nextSort === "timeline" ? selectedEra : null,
                      view:
                        viewMode === "timeline" && isChronologicalSortMode(nextSort)
                          ? "timeline"
                          : null,
                    });
                  }}
                  options={sortOptions}
                  testId="hub-sort-select"
                />
              </div>
            </div>
          </div>

          {/* Saga / Era Filter Pills for Timeline Mode */}
          {sortMode === "timeline" && eras.length > 1 && (
            <div
              role="group"
              aria-label="Filter by timeline era"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-[var(--glass-border)]"
            >
              <button
                type="button"
                data-tv-focusable="true"
                aria-pressed={selectedEra === "all"}
                onClick={() => updateQuery({ era: null })}
                className={`min-h-10 shrink-0 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedEra === "all"
                    ? "border-transparent bg-on-surface text-background"
                    : "border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-on-surface-variant hover:text-on-surface"
                }`}
              >
                All Eras ({timelineEntries.length})
              </button>
              {eras.map((era) => {
                const active = selectedEra === era;
                return (
                  <button
                    key={era}
                    type="button"
                    data-tv-focusable="true"
                    aria-pressed={active}
                    onClick={() => updateQuery({ era })}
                    className={`min-h-10 shrink-0 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? "border-transparent bg-on-surface text-background"
                        : "border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {era}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Results Count Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-mono text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            {sortMode === "timeline" && (
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            )}
            <span>
              {sortMode === "timeline"
                ? `${hub.timelineLabel || "In-Universe Timeline"} · Chronological Watch Order`
                : sortOptions.find((o) => o.value === sortMode)?.label || "Catalog"}
            </span>
          </span>
          <span className="tabular-nums">
            {sortMode === "timeline"
              ? `${filteredTimeline.length} timeline entries`
              : `${discoverResults.length} loaded titles`}
          </span>
        </div>

        {/* Main Content Grid / Chronological Timeline */}
        {sortMode === "timeline" ? (
          filteredTimeline.length > 0 ? (
            viewMode === "timeline" ? (
              <HubCuratedTimeline
                hub={hub}
                entries={filteredTimeline}
                hydratedMap={hydratedMap}
              />
            ) : (
              <div
                data-testid="hub-timeline-grid"
                className="zoku-poster-grid grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
              >
                {filteredTimeline.map((entry) => {
                  const cardTitle = toCardTitle(entry);
                  const seq = String(entry.order).padStart(2, "0");
                  return (
                    <div
                      key={`${entry.mediaType}_${entry.tmdbId}`}
                      className="flex flex-col gap-1.5 min-w-0"
                    >
                      <div className="flex items-center justify-between gap-1.5 px-0.5 font-mono text-[10px]">
                        <span className="inline-flex items-center rounded-md bg-primary/15 px-1.5 py-0.5 font-bold text-primary tabular-nums">
                          #{seq}
                        </span>
                        <span className="truncate text-on-surface-variant">
                          {entry.timelineYear}
                        </span>
                      </div>
                      <TitleCard
                        title={cardTitle}
                        mediaType={entry.mediaType}
                        fullWidth
                        prioritizeArtwork={entry.order <= 6}
                      />
                      <p className="truncate px-0.5 text-[10px] font-medium text-on-surface-variant">
                        {entry.phase ? `${entry.era} · ${entry.phase}` : entry.era}
                      </p>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="liquid-glass rounded-[var(--radius-panel)] p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-on-surface">
                No timeline entries match the selected filters.
              </p>
              <button
                type="button"
                onClick={() => updateQuery({ media: null, era: null })}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-contrast"
              >
                Reset filters
              </button>
            </div>
          )
        ) : loadingDiscover ? (
          <div
            aria-label="Loading hub titles"
            className="zoku-poster-grid grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
          >
            {Array.from({ length: 12 }, (_, idx) => (
              <div
                key={idx}
                className="aspect-[2/3] w-full rounded-[var(--radius-card)] border border-border-custom bg-surface animate-pulse"
              />
            ))}
          </div>
        ) : discoverError ? (
          <div
            role="status"
            className="liquid-glass rounded-[var(--radius-panel)] p-8 text-center space-y-4"
          >
            <div className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-on-surface">
                Live TMDB catalog unavailable
              </h2>
              <p className="mx-auto max-w-md text-xs text-on-surface-variant leading-relaxed">
                {discoverError}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setReloadToken((n) => n + 1)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-contrast"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Try again</span>
              </button>
              {hub.timeline && hub.timeline.length > 0 && (
                <button
                  type="button"
                  onClick={() => updateQuery({ sort: "timeline" })}
                  className="liquid-glass-pill inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-on-surface"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Open {hub.timelineLabel || "Timeline"}</span>
                </button>
              )}
            </div>
          </div>
        ) : discoverResults.length > 0 ? (
          <div className="space-y-8">
            {viewMode === "timeline" ? (
              <HubCatalogTimeline hub={hub} titles={discoverResults} />
            ) : (
              <div
                data-testid="hub-discover-grid"
                className="zoku-poster-grid grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
              >
                {discoverResults.map((title, idx) => (
                  <TitleCard
                    key={`${title.media_type ?? "movie"}_${title.id}`}
                    title={title}
                    mediaType={title.media_type === "tv" ? "tv" : "movie"}
                    fullWidth
                    prioritizeArtwork={idx < 6}
                  />
                ))}
              </div>
            )}

            {hasNextPage && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={loadingMore}
                  className="liquid-glass-pill inline-flex min-h-11 items-center gap-2 rounded-xl px-7 py-2.5 text-xs font-semibold text-on-surface hover:text-primary disabled:opacity-50"
                >
                  {loadingMore ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      <span>Loading more...</span>
                    </>
                  ) : (
                    <span>Load More Titles</span>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="liquid-glass rounded-[var(--radius-panel)] p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-on-surface">
              No titles found for this format and sort filter.
            </p>
            <p className="text-xs text-on-surface-variant">
              {isKidMode
                ? "Kids Mode is filtering mature titles. Try switching format or exploring family-friendly hubs."
                : "Try switching between All Titles, Movies, and Series."}
            </p>
            <button
              type="button"
              onClick={() => updateQuery({ media: null, sort: "popularity" })}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-contrast"
            >
              Show Popular Titles
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
