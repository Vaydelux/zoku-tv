"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  useSessionStore,
  useContinueWatchingStore,
  useWatchHistoryStore,
  useWatchlistStore,
  useRailFilterStore,
  useDynamicIslandStore,
} from "@/stores";
import { Navbar } from "@/components/Navbar";
import { HeroCarousel } from "@/components/HeroCarousel";
import { HomeBrowseShell } from "@/components/HomeBrowseShell";
import { BrandHubsStrip } from "@/components/BrandHubsStrip";
import { TitleRail } from "@/components/TitleRail";
import { AnimeRail } from "@/components/anime/AnimeRail";
import { AnimeHeroBanner } from "@/components/anime/AnimeHeroBanner";
import { ContinueWatchingRail } from "@/components/ContinueWatchingRail";
import { WatchHistoryRail } from "@/components/WatchHistoryRail";
import { RailSortDropdown } from "@/components/RailSortDropdown";
import { LoadingBanner } from "@/components/LoadingBanner";
import { TMDBTitle, TMDBGenre, getRecommendations } from "@/lib/tmdb";
import { loadHomeGenreRails, loadHomeTrending } from "@/lib/load-home-content";
import { filterSavedMediaItems, syncAdultFilterState } from "@/lib/adult-content";
import { getEligibleSavedAnimeIds, getAnimeDetails } from "@/lib/anilist";
import { loadAnimeHomeContent } from "@/lib/load-anime-home-content";
import type { AniListMedia } from "@/lib/anilist";
import { filterContinueWatchingByCatalog } from "@/lib/continue-watching";
import {
  selectBecauseYouWatchedAnchor,
  filterBecauseYouWatchedRecommendations,
} from "@/lib/discovery-intelligence";
import {
  filterWatchHistoryByCatalog,
  getWatchHistoryItemId,
  type WatchHistoryItem,
} from "@/lib/watch-history";
import { filterWatchlistByCatalog } from "@/lib/watchlist";
import {
  sortTmdbCategoryRails,
  sortAnimeCategoryRails,
  type RailSortContext,
} from "@/lib/rail-sorting";
import {
  filterTmdbForKidsMode,
  filterAnimeForKidsMode,
  isGenreIdAllowedInKidsMode,
  isAnimeGenreAllowedInKidsMode,
} from "@/lib/kids-mode";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function HomePage() {
  const { user, currentProfile, updateProfile } = useSessionStore();
  const continueWatchingItems = useContinueWatchingStore((state) => state.items);
  const watchHistoryItems = useWatchHistoryStore((state) => state.items);
  const removeWatchHistoryItem = useWatchHistoryStore((state) => state.removeItem);
  const watchlistItems = useWatchlistStore((state) => state.items);
  const pushActivity = useDynamicIslandStore((state) => state.pushActivity);

  const catalogMode = currentProfile?.catalogMode ?? "tmdb";
  useDocumentTitle(catalogMode === "anime" ? "Anime Home" : "Home");
  const isKidMode = Boolean(currentProfile?.kidMode);

  const [heroSlides, setHeroSlides] = useState<TMDBTitle[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<TMDBTitle[]>([]);
  const [trendingTV, setTrendingTV] = useState<TMDBTitle[]>([]);
  const [genreRails, setGenreRails] = useState<{ genre: TMDBGenre; titles: TMDBTitle[] }[]>([]);

  const [animeHero, setAnimeHero] = useState<AniListMedia[]>([]);
  const [animeTrending, setAnimeTrending] = useState<AniListMedia[]>([]);
  const [animePopular, setAnimePopular] = useState<AniListMedia[]>([]);
  const [animeGenreRails, setAnimeGenreRails] = useState<{ genre: string; items: AniListMedia[] }[]>([]);

  const {
    activeFilter,
    setActiveFilter,
    setFilterOptions,
    railSort,
    setRailSort,
  } = useRailFilterStore();
  const selectedRailFilter = activeFilter;
  const setSelectedRailFilter = setActiveFilter;

  const [cacheRefreshVersion, setCacheRefreshVersion] = useState(0);
  const [adultPolicyReady, setAdultPolicyReady] = useState(false);
  const [safeAnimeIds, setSafeAnimeIds] = useState<ReadonlySet<number>>(new Set());
  useEffect(() => {
    let active = true;
    setAdultPolicyReady(false);
    const saved = [...continueWatchingItems, ...watchHistoryItems, ...watchlistItems];
    const animeIds = saved.filter((item) => item.media_type === "anime")
      .map((item) => item.anilistId || 0).filter((id) => Number.isSafeInteger(id) && id > 0);
    (async () => {
      try {
        await syncAdultFilterState();
        const eligible = await getEligibleSavedAnimeIds(animeIds);
        if (active) setSafeAnimeIds(eligible);
      } catch {
        if (active) setSafeAnimeIds(new Set());
      } finally {
        if (active) setAdultPolicyReady(true);
      }
    })();
    return () => { active = false; };
  }, [continueWatchingItems, watchHistoryItems, watchlistItems, currentProfile?.id]);

  const [loadingTrending, setLoadingTrending] = useState(true);
  const [loadingGenreRails, setLoadingGenreRails] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("Loading your home feed...");
  const isOffline = !useOnlineStatus();

  const filteredCw = useMemo(
    () => adultPolicyReady ? filterSavedMediaItems(filterContinueWatchingByCatalog(continueWatchingItems, catalogMode), safeAnimeIds) : [],
    [continueWatchingItems, catalogMode, adultPolicyReady, safeAnimeIds]
  );

  const filteredHistory = useMemo(
    () => adultPolicyReady ? filterSavedMediaItems(filterWatchHistoryByCatalog(watchHistoryItems, catalogMode), safeAnimeIds) : [],
    [watchHistoryItems, catalogMode, adultPolicyReady, safeAnimeIds]
  );

  const catalogWatchlist = useMemo(
    () => adultPolicyReady ? filterSavedMediaItems(filterWatchlistByCatalog(watchlistItems, catalogMode), safeAnimeIds) : [],
    [watchlistItems, catalogMode, adultPolicyReady, safeAnimeIds]
  );

  const tmdbWatchlistPreview = useMemo<TMDBTitle[]>(() => {
    if (catalogMode !== "tmdb") return [];
    const mapped: TMDBTitle[] = catalogWatchlist
      .filter((w) => w.media_type === "movie" || w.media_type === "tv")
      .map((w) => ({
        id: Number(w.tmdbId ?? 0),
        title: w.media_type === "movie" ? w.title : undefined,
        name: w.media_type === "tv" ? w.title : undefined,
        overview: "",
        poster_path: w.poster_path ?? null,
        backdrop_path: w.backdrop_path ?? null,
        media_type: w.media_type === "tv" ? ("tv" as const) : ("movie" as const),
        release_date: w.release_date ?? undefined,
        first_air_date: w.release_date ?? undefined,
        vote_average: w.vote_average ?? 0,
        genre_ids: [12, 16],
      }))
      .filter((t) => t.id > 0);
    return filterTmdbForKidsMode(mapped, isKidMode).slice(0, 12);
  }, [catalogWatchlist, catalogMode, isKidMode]);

  const becauseAnchor = useMemo(
    () => selectBecauseYouWatchedAnchor(filteredHistory, filteredCw, catalogMode),
    [filteredHistory, filteredCw, catalogMode]
  );

  const watchedCatalogIdSet = useMemo(() => {
    const ids = new Set<number>();
    for (const h of filteredHistory) {
      const id = h.media_type === "anime" ? Number(h.anilistId ?? 0) : Number(h.tmdbId ?? 0);
      if (id > 0) ids.add(id);
    }
    return ids;
  }, [filteredHistory]);

  const [becauseTmdbItems, setBecauseTmdbItems] = useState<TMDBTitle[]>([]);
  const [becauseAnimeItems, setBecauseAnimeItems] = useState<AniListMedia[]>([]);

  useEffect(() => {
    let cancelled = false;
    setBecauseTmdbItems([]);
    setBecauseAnimeItems([]);

    if (!becauseAnchor) return;

    const anchor = becauseAnchor;

    async function loadBecauseRecommendations() {
      try {
        if (anchor.catalogMode === "anime") {
          const detail = await getAnimeDetails(anchor.id);
          if (cancelled || !detail) return;
          const rawRecs = (detail.recommendations?.nodes ?? [])
            .map((n) => n.mediaRecommendation)
            .filter((m): m is AniListMedia => Boolean(m));
          const safeRecs = filterAnimeForKidsMode(rawRecs, isKidMode);
          const fresh = filterBecauseYouWatchedRecommendations(
            safeRecs,
            anchor.id,
            watchedCatalogIdSet
          );
          if (!cancelled) setBecauseAnimeItems(fresh);
        } else if (anchor.mediaType === "movie" || anchor.mediaType === "tv") {
          const rawRecs = await getRecommendations(anchor.mediaType, anchor.id);
          if (cancelled) return;
          const safeRecs = filterTmdbForKidsMode(rawRecs, isKidMode);
          const fresh = filterBecauseYouWatchedRecommendations(
            safeRecs,
            anchor.id,
            watchedCatalogIdSet
          );
          if (!cancelled) setBecauseTmdbItems(fresh);
        }
      } catch {
        // Optional personalized recommendation rail
      }
    }

    void loadBecauseRecommendations();
    return () => {
      cancelled = true;
    };
  }, [becauseAnchor, isKidMode, watchedCatalogIdSet]);

  // Reset rail filter when switching catalog mode or profile
  useEffect(() => {
    setSelectedRailFilter("all");
  }, [catalogMode, currentProfile?.id, setSelectedRailFilter]);

  useEffect(() => {
    if (!user || !currentProfile) return;

    let cancelled = false;

    async function loadTmdbHome() {
      setLoadingTrending(true);
      setLoadingGenreRails(true);
      setLoadingMessage("Loading trending titles...");
      try {
        if (typeof window !== "undefined" && !navigator.onLine) throw new Error("Offline");
        const trending = await loadHomeTrending();
        if (cancelled) return;
        setHeroSlides(filterTmdbForKidsMode(trending.heroSlides, isKidMode));
        setTrendingMovies(filterTmdbForKidsMode(trending.trendingMovies, isKidMode));
        setTrendingTV(filterTmdbForKidsMode(trending.trendingTV, isKidMode));
      } catch (err) {
        console.error("Failed to load TMDB home:", err);
      } finally {
        if (!cancelled) setLoadingTrending(false);
      }

      setLoadingMessage("Loading genre rails...");
      try {
        const rawGenreIds = currentProfile?.homeGenreRailPreferences || [28, 12, 35, 18];
        const prefGenreIds = isKidMode
          ? rawGenreIds.filter((gid) => isGenreIdAllowedInKidsMode(gid))
          : rawGenreIds;
        const rails = await loadHomeGenreRails(prefGenreIds.length > 0 ? prefGenreIds : [16, 12, 35]);
        if (!cancelled) {
          setGenreRails(
            rails
              .map((r) => ({
                genre: r.genre,
                titles: filterTmdbForKidsMode(r.titles, isKidMode),
              }))
              .filter((r) => r.titles.length > 0)
          );
        }
      } catch (err) {
        console.error("Failed to load genre rails:", err);
      } finally {
        if (!cancelled) {
          setLoadingGenreRails(false);
          setLoadingMessage("");
        }
      }
    }

    async function loadAnimeHome() {
      setLoadingTrending(true);
      setLoadingGenreRails(true);
      setLoadingMessage("Loading anime catalog...");
      try {
        if (typeof window !== "undefined" && !navigator.onLine) throw new Error("Offline");
        const content = await loadAnimeHomeContent();
        if (cancelled) return;
        setAnimeHero(filterAnimeForKidsMode(content.heroSlides, isKidMode));
        setAnimeTrending(filterAnimeForKidsMode(content.trending, isKidMode));
        setAnimePopular(filterAnimeForKidsMode(content.popular, isKidMode));
        setAnimeGenreRails(
          content.genreRails
            .filter((r) => !isKidMode || isAnimeGenreAllowedInKidsMode(r.genre))
            .map((r) => ({
              genre: r.genre,
              items: filterAnimeForKidsMode(r.items, isKidMode),
            }))
            .filter((r) => r.items.length > 0)
        );
      } catch (err) {
        console.error("Failed to load anime home:", err);
      } finally {
        if (!cancelled) {
          setLoadingTrending(false);
          setLoadingGenreRails(false);
          setLoadingMessage("");
        }
      }
    }

    if (catalogMode === "anime") {
      loadAnimeHome();
    } else {
      loadTmdbHome();
    }

    return () => {
      cancelled = true;
    };
  }, [
    user,
    currentProfile?.id,
    currentProfile?.kidMode,
    currentProfile?.homeGenreRailPreferences,
    catalogMode,
    isKidMode,
    cacheRefreshVersion,
  ]);

  const handleQuickRemoveHistoryItem = async (item: WatchHistoryItem) => {
    const itemId = getWatchHistoryItemId(item);
    if (!itemId) return;
    await removeWatchHistoryItem(item.media_type, itemId);
  };

  const handleRefreshWatchHistoryCache = async () => {
    setCacheRefreshVersion((prev) => prev + 1);
  };

  const loadingMedia = loadingTrending || loadingGenreRails;

  const handleCatalogToggle = (nextMode: "tmdb" | "anime") => {
    if (!currentProfile || nextMode === catalogMode) return;
    pushActivity(nextMode === "anime" ? "Switched to Anime" : "Movies & TV", {
      detail: "Catalog active",
      tone: "accent",
    });
    void updateProfile(currentProfile.id, { catalogMode: nextMode });
  };

  const categorySortContext = useMemo<RailSortContext>(() => {
    const userWatchCounts: Record<string, number> = {};
    const userSavedKeys = new Set<string>();

    for (const w of watchlistItems) {
      if (w.media_type === "anime" && w.anilistId) {
        userSavedKeys.add(`anime_${w.anilistId}`);
      } else if (w.tmdbId) {
        userSavedKeys.add(`${w.media_type}_${w.tmdbId}`);
      }
    }

    for (const cw of continueWatchingItems) {
      const progressScore = Math.max(0.3, (cw.progress_percent ?? 20) / 100);
      if (cw.media_type === "anime" && cw.anilistId) {
        const key = `anime_${cw.anilistId}`;
        userWatchCounts[key] = (userWatchCounts[key] ?? 0) + progressScore;
      } else if (cw.tmdbId) {
        const key = `${cw.media_type}_${cw.tmdbId}`;
        userWatchCounts[key] = (userWatchCounts[key] ?? 0) + progressScore;
      }
    }

    for (const h of watchHistoryItems) {
      const countScore =
        (h.watch_count ?? 1) +
        (h.completed ? 0.5 : (h.progress_percent ?? 0) / 200);
      if (h.media_type === "anime" && h.anilistId) {
        const key = `anime_${h.anilistId}`;
        userSavedKeys.add(key);
        userWatchCounts[key] = (userWatchCounts[key] ?? 0) + countScore;
      } else if (h.tmdbId) {
        const key = `${h.media_type}_${h.tmdbId}`;
        userSavedKeys.add(key);
        userWatchCounts[key] = (userWatchCounts[key] ?? 0) + countScore;
      }
    }

    return { userWatchCounts, userSavedKeys };
  }, [watchlistItems, continueWatchingItems, watchHistoryItems]);

  const sortedGenreRails = useMemo(
    () => sortTmdbCategoryRails(genreRails, railSort, categorySortContext),
    [genreRails, railSort, categorySortContext]
  );

  const sortedAnimeGenreRails = useMemo(
    () =>
      sortAnimeCategoryRails(animeGenreRails, railSort, categorySortContext),
    [animeGenreRails, railSort, categorySortContext]
  );

  const filterChips = useMemo(() => {
    if (catalogMode === "anime") {
      return [
        { id: "all", label: "All Anime" },
        { id: "trending", label: "Trending" },
        { id: "popular", label: "Popular" },
        ...sortedAnimeGenreRails.map(({ genre }) => ({
          id: `genre_${genre}`,
          label: genre,
        })),
        { id: "history", label: `Watch History (${filteredHistory.length})` },
      ];
    }
    return [
      { id: "all", label: "All Rails" },
      { id: "movies", label: "Movies" },
      { id: "tv", label: "TV Series" },
      ...sortedGenreRails.map(({ genre }) => ({
        id: `genre_${genre.id}`,
        label: genre.name,
      })),
      { id: "history", label: `Watch History (${filteredHistory.length})` },
    ];
  }, [catalogMode, sortedAnimeGenreRails, sortedGenreRails, filteredHistory.length]);

  useEffect(() => {
    setFilterOptions(filterChips);
  }, [filterChips, setFilterOptions]);

  return (
    <div className="app-page-shell zoku-home-shell transition-colors duration-300">
      {loadingMedia && loadingMessage && <LoadingBanner message={loadingMessage} />}
      <Navbar />

      {catalogMode === "anime" ? (
        <AnimeHeroBanner slides={animeHero} loading={loadingTrending} />
      ) : (
        <HeroCarousel slides={heroSlides} loading={loadingTrending} />
      )}

      {/* One discovery control surface, after the featured billboard. */}
      <HomeBrowseShell
        catalogMode={catalogMode}
        onCatalogChange={handleCatalogToggle}
        hasHero={loadingTrending || (catalogMode === "anime" ? animeHero.length > 0 : heroSlides.length > 0)}
        isKidMode={isKidMode}
        filterChips={filterChips}
        selectedFilter={selectedRailFilter}
        onSelectFilter={setSelectedRailFilter}
        sortSlot={
          selectedRailFilter !== "history" ? (
            <RailSortDropdown
              value={railSort}
              onChange={(nextSort) => setRailSort(nextSort)}
              ariaLabel="Sort all rails"
              testId="all-rails-sort-dropdown"
            />
          ) : null
        }
      />

      <section className="zoku-home-rails relative z-10 bg-transparent pt-1 space-y-2 pb-4">
        {isOffline && (
          <div className="mx-auto w-full px-[var(--cinematic-gutter)]">
            <div className="liquid-glass rounded-[22px] border-amber-500/35 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-400">
                <AlertTriangle className="h-4 w-4" />
                <h2 className="text-xs font-semibold uppercase tracking-wider">Offline Mode Active</h2>
              </div>
              <p className="text-xs text-on-surface-variant max-w-2xl leading-relaxed">
                Live streaming embeds and uncached remote queries require an internet connection. You can still browse locally cached rails, your Watchlist, Continue Watching, and Watch History below.
              </p>
            </div>
          </div>
        )}

        {selectedRailFilter === "history" ? (
          /* Dedicated Watch History Tab View */
          <WatchHistoryRail
            items={filteredHistory}
            catalogMode={catalogMode}
            onQuickRemoveItem={handleQuickRemoveHistoryItem}
            onClearCache={handleRefreshWatchHistoryCache}
          />
        ) : (
          <>
            {/* 1. Continue Watching Rail (unfinished in-progress items) */}
            {selectedRailFilter === "all" && filteredCw.length > 0 && (
              <ContinueWatchingRail items={filteredCw} />
            )}

            {/* 1b. Studios & Universes Hub Strip (TMDB catalog) */}
            {catalogMode === "tmdb" && selectedRailFilter === "all" && (
              <BrandHubsStrip />
            )}

            {/* 2. Watchlist Preview Rail */}
            {catalogMode === "tmdb" && tmdbWatchlistPreview.length > 0 && selectedRailFilter === "all" && (
              <TitleRail title="From Your Watchlist" items={tmdbWatchlistPreview} />
            )}

            {/* 2b. Personalized "Because You Watched" Discovery Rail */}
            {selectedRailFilter === "all" &&
              becauseAnchor &&
              catalogMode === "anime" &&
              becauseAnimeItems.length > 0 && (
                <div data-testid="because-you-watched-rail">
                  <AnimeRail
                    title={`Because You Watched ${becauseAnchor.title}`}
                    items={becauseAnimeItems}
                    showSortDropdown={false}
                  />
                </div>
              )}

            {selectedRailFilter === "all" &&
              becauseAnchor &&
              catalogMode === "tmdb" &&
              becauseTmdbItems.length > 0 && (
                <div data-testid="because-you-watched-rail">
                  <TitleRail
                    title={`Because You Watched ${becauseAnchor.title}`}
                    items={becauseTmdbItems}
                    mediaType={becauseAnchor.mediaType === "tv" ? "tv" : "movie"}
                    showSortDropdown={false}
                  />
                </div>
              )}

            {/* 3. Catalog Rails with Smooth Horizontal Scroll & Edge Fade Effects */}
            {loadingTrending ? (
              <div className="space-y-8 px-[var(--cinematic-gutter)] w-full mx-auto">
                {[1, 2].map((railIdx) => (
                  <div key={railIdx} className="space-y-4">
                    <div className="h-4 w-48 bg-surface rounded animate-pulse" />
                    <div className="flex gap-3.5 sm:gap-4 overflow-x-auto py-2">
                      {[1, 2, 3, 4, 5].map((cardIdx) => (
                        <div
                          key={cardIdx}
                          className="aspect-[2/3] w-[31vw] min-w-[112px] max-w-[210px] shrink-0 rounded-xl border border-border-custom bg-surface animate-pulse sm:w-[190px] lg:w-[200px]"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : catalogMode === "anime" ? (
              <div className="space-y-2">
                {(selectedRailFilter === "all" || selectedRailFilter === "trending") && (
                  <AnimeRail title="Trending now" items={animeTrending} showSortDropdown={false} />
                )}
                {(selectedRailFilter === "all" || selectedRailFilter === "popular") && (
                  <AnimeRail title="Popular anime" items={animePopular} showSortDropdown={false} />
                )}
                {sortedAnimeGenreRails
                  .filter(
                    ({ genre }) =>
                      selectedRailFilter === "all" || selectedRailFilter === `genre_${genre}`
                  )
                  .map(({ genre, items }) => (
                    <AnimeRail key={genre} title={`${genre} anime`} items={items} showSortDropdown={false} />
                  ))}
              </div>
            ) : (
              <div className="space-y-2">
                {(selectedRailFilter === "all" || selectedRailFilter === "movies") && (
                  <TitleRail title="Trending now" items={trendingMovies} mediaType="movie" showSortDropdown={false} prioritizeArtwork />
                )}
                {(selectedRailFilter === "all" || selectedRailFilter === "tv") && (
                  <TitleRail title="Trending series" items={trendingTV} mediaType="tv" showSortDropdown={false} prioritizeArtwork={trendingMovies.length === 0} />
                )}
                {loadingGenreRails ? (
                  <div className="h-32 bg-surface animate-pulse mx-[var(--cinematic-gutter)] rounded-xl" />
                ) : (
                  sortedGenreRails
                    .filter(
                      ({ genre }) =>
                        selectedRailFilter === "all" ||
                        selectedRailFilter === `genre_${genre.id}`
                    )
                    .map(({ genre, titles }) => (
                      <TitleRail
                        key={genre.id}
                        title={genre.name}
                         showSortDropdown={false}
                        items={titles}
                        genreId={genre.id}
                      />
                    ))
                )}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
