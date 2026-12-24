import test from "node:test";
import assert from "node:assert/strict";
import {
  BRAND_HUBS,
  MCU_TIMELINE,
  STAR_WARS_TIMELINE,
  buildHubDiscoverParams,
  filterHubTimeline,
  getBrandHubBySlug,
  getHubSortOptions,
  getTimelineEras,
  groupTimelineByEra,
  groupTitlesByReleaseYear,
  isChronologicalSortMode,
  mapDiscoverSortForMediaType,
  mergeAndSortHubTitles,
  normalizeHubSortMode,
  normalizeHubViewMode,
  resolveHubViewToggleQuery,
  timelineEntryToFallbackTitle,
} from "./brand-hubs";
import type { TMDBTitle } from "./tmdb";

test("all 7 requested Brand & Universe Hubs exist with valid slugs and TMDB filters", () => {
  const slugs = BRAND_HUBS.map((h) => h.slug);
  assert.deepEqual(slugs, [
    "disney",
    "pixar",
    "marvel",
    "star-wars",
    "national-geographic",
    "star-hulu",
    "espn",
  ]);
  for (const hub of BRAND_HUBS) {
    assert.equal(getBrandHubBySlug(hub.slug)?.slug, hub.slug);
    assert.equal(getBrandHubBySlug(hub.slug.toUpperCase())?.slug, hub.slug);
    const movieParams = buildHubDiscoverParams(hub, "movie", "popularity", 1, "2026-12-24");
    const tvParams = buildHubDiscoverParams(hub, "tv", "popularity", 1, "2026-12-24");
    assert.ok(movieParams || tvParams, `${hub.slug} must produce at least one TMDB discover query`);
  }
  assert.equal(getBrandHubBySlug("nonexistent"), null);
});

test("MCU and Star Wars timelines are strictly ordered with unique positive TMDB IDs", () => {
  for (const [name, list] of [
    ["MCU", MCU_TIMELINE],
    ["Star Wars", STAR_WARS_TIMELINE],
  ] as const) {
    assert.ok(list.length >= 20, `${name} timeline should include major entries`);
    const seenKeys = new Set<string>();
    for (let i = 0; i < list.length; i += 1) {
      const entry = list[i];
      assert.equal(entry.order, i + 1, `${name} entry order should be contiguous`);
      assert.ok(Number.isSafeInteger(entry.tmdbId) && entry.tmdbId > 0);
      const key = `${entry.mediaType}_${entry.tmdbId}`;
      assert.ok(!seenKeys.has(key), `Duplicate ${name} timeline key ${key}`);
      seenKeys.add(key);
      assert.ok(entry.era.length > 0);
      assert.ok(entry.timelineYear.length > 0);
    }
  }

  // Verify iconic chronological placements
  assert.equal(MCU_TIMELINE[0].title, "Captain America: The First Avenger");
  assert.equal(MCU_TIMELINE[1].title, "Captain Marvel");
  assert.ok(
    STAR_WARS_TIMELINE.findIndex((e) => e.title.includes("Phantom Menace")) <
      STAR_WARS_TIMELINE.findIndex((e) => e.title.includes("A New Hope"))
  );
  assert.ok(
    STAR_WARS_TIMELINE.findIndex((e) => e.title === "Andor") <
      STAR_WARS_TIMELINE.findIndex((e) => e.title.includes("Rogue One"))
  );
  assert.ok(
    STAR_WARS_TIMELINE.findIndex((e) => e.title === "The Mandalorian") <
      STAR_WARS_TIMELINE.findIndex((e) => e.title === "Ahsoka")
  );
});

test("timeline filtering respects era, media type, and Kids Mode safety", () => {
  const mcuEras = getTimelineEras(MCU_TIMELINE);
  assert.deepEqual(mcuEras, ["The Infinity Saga", "The Multiverse Saga"]);

  const tvOnly = filterHubTimeline(MCU_TIMELINE, { mediaFilter: "tv" });
  assert.ok(tvOnly.length > 0 && tvOnly.every((e) => e.mediaType === "tv"));

  const kidsMcu = filterHubTimeline(MCU_TIMELINE, { isKidMode: true });
  // Deadpool & Wolverine is R-rated and must be excluded in Kids Mode
  assert.ok(!kidsMcu.some((e) => e.tmdbId === 533535));
  assert.ok(kidsMcu.some((e) => e.tmdbId === 24428)); // The Avengers (PG-13)

  const newRepublic = filterHubTimeline(STAR_WARS_TIMELINE, { era: "The New Republic" });
  assert.ok(newRepublic.some((e) => e.title === "The Mandalorian"));
  assert.ok(newRepublic.some((e) => e.title === "Ahsoka"));
  assert.ok(!newRepublic.some((e) => e.title.includes("Phantom Menace")));

  const fallback = timelineEntryToFallbackTitle(STAR_WARS_TIMELINE[0]);
  assert.equal(fallback.id, STAR_WARS_TIMELINE[0].tmdbId);
  assert.equal(fallback.media_type, "tv");
});

test("TMDB discover parameters map chronological sorting correctly for movies vs TV", () => {
  const pixar = getBrandHubBySlug("pixar")!;
  const pixarMovieChrono = buildHubDiscoverParams(pixar, "movie", "chronological_asc", 1, "2026-12-24");
  assert.equal(pixarMovieChrono?.with_companies, "3");
  assert.equal(pixarMovieChrono?.sort_by, "primary_release_date.asc");
  assert.equal(pixarMovieChrono?.["primary_release_date.lte"], "2026-12-24");

  const starHulu = getBrandHubBySlug("star-hulu")!;
  const tvChrono = buildHubDiscoverParams(starHulu, "tv", "chronological_asc", 2, "2026-12-24");
  assert.equal(tvChrono?.with_networks, "453|88|2|2594");
  assert.equal(tvChrono?.sort_by, "first_air_date.asc");
  assert.equal(tvChrono?.page, 2);

  assert.equal(mapDiscoverSortForMediaType("release_date.desc", "tv"), "first_air_date.desc");
  assert.equal(mapDiscoverSortForMediaType("release_date.asc", "tv"), "first_air_date.asc");
  assert.equal(mapDiscoverSortForMediaType("first_air_date.asc", "movie"), "primary_release_date.asc");
  assert.equal(mapDiscoverSortForMediaType("popularity.desc", "tv"), "popularity.desc");

  assert.equal(normalizeHubSortMode(pixar, "timeline"), "chronological_asc");
  const marvel = getBrandHubBySlug("marvel")!;
  assert.equal(normalizeHubSortMode(marvel, "timeline"), "timeline");
  assert.ok(getHubSortOptions(marvel).some((o) => o.value === "timeline"));
  assert.ok(!getHubSortOptions(pixar).some((o) => o.value === "timeline"));
});

test("mergeAndSortHubTitles deduplicates and sorts combined movies and TV accurately", () => {
  const movies: TMDBTitle[] = [
    { id: 1, title: "Toy Story", media_type: "movie", release_date: "1995-11-22", overview: "", poster_path: null, backdrop_path: null, vote_average: 8.0, popularity: 80 },
    { id: 2, title: "Inside Out", media_type: "movie", release_date: "2015-06-17", overview: "", poster_path: null, backdrop_path: null, vote_average: 7.9, popularity: 120 },
  ];
  const tvShows: TMDBTitle[] = [
    { id: 1, name: "Same Numeric ID Show", media_type: "tv", first_air_date: "2021-01-01", overview: "", poster_path: null, backdrop_path: null, vote_average: 7.2, popularity: 40 },
    { id: 1, name: "Duplicate TV", media_type: "tv", first_air_date: "2021-01-01", overview: "", poster_path: null, backdrop_path: null, vote_average: 7.2, popularity: 40 },
  ];

  const asc = mergeAndSortHubTitles(movies, tvShows, "chronological_asc");
  assert.equal(asc.length, 3);
  assert.deepEqual(
    asc.map((x) => x.title || x.name),
    ["Toy Story", "Inside Out", "Same Numeric ID Show"]
  );

  const desc = mergeAndSortHubTitles(movies, tvShows, "chronological_desc");
  assert.deepEqual(
    desc.map((x) => x.title || x.name),
    ["Same Numeric ID Show", "Inside Out", "Toy Story"]
  );

  const popular = mergeAndSortHubTitles(movies, tvShows, "popularity");
  assert.equal(popular[0].title, "Inside Out");
});

test("hub chronological timeline view toggle normalizes mode and guarantees chronological order", () => {
  const marvel = getBrandHubBySlug("marvel")!;
  const pixar = getBrandHubBySlug("pixar")!;

  assert.equal(normalizeHubViewMode("timeline"), "timeline");
  assert.equal(normalizeHubViewMode("grid"), "grid");
  assert.equal(normalizeHubViewMode(null), "grid");
  assert.equal(normalizeHubViewMode("unknown"), "grid");

  assert.equal(isChronologicalSortMode("timeline"), true);
  assert.equal(isChronologicalSortMode("chronological_asc"), true);
  assert.equal(isChronologicalSortMode("chronological_desc"), true);
  assert.equal(isChronologicalSortMode("popularity"), false);
  assert.equal(isChronologicalSortMode("rating"), false);

  // Activating timeline from non-chronological sort switches to curated timeline (Marvel) or release chrono (Pixar)
  assert.deepEqual(resolveHubViewToggleQuery(marvel, "timeline", "popularity"), {
    view: "timeline",
    sort: "timeline",
  });
  assert.deepEqual(resolveHubViewToggleQuery(pixar, "timeline", "rating"), {
    view: "timeline",
    sort: "chronological_asc",
  });

  // Activating timeline when already chronological preserves exact sort
  assert.deepEqual(resolveHubViewToggleQuery(marvel, "timeline", "chronological_desc"), {
    view: "timeline",
  });

  // Returning to grid clears view query cleanly
  assert.deepEqual(resolveHubViewToggleQuery(marvel, "grid", "timeline"), {
    view: null,
  });
});

test("groupTimelineByEra and groupTitlesByReleaseYear group entries cleanly in chronological order", () => {
  const mcuGroups = groupTimelineByEra(MCU_TIMELINE);
  assert.equal(mcuGroups.length, 2);
  assert.equal(mcuGroups[0].era, "The Infinity Saga");
  assert.equal(mcuGroups[0].yearRange, "1943–1945 → 2023");
  assert.equal(mcuGroups[0].entries[0].title, "Captain America: The First Avenger");
  assert.equal(mcuGroups[1].era, "The Multiverse Saga");
  assert.equal(mcuGroups[1].entries[0].title, "Loki");

  const swGroups = groupTimelineByEra(STAR_WARS_TIMELINE);
  assert.equal(swGroups[0].era, "Fall of the Jedi");
  assert.equal(swGroups[0].yearRange, "132 BBY → 19 BBY");
  assert.equal(swGroups[swGroups.length - 1].era, "Visions Anthology");
  assert.equal(swGroups[swGroups.length - 1].yearRange, "Anthology");

  const yearGroups = groupTitlesByReleaseYear([
    { id: 1, title: "Toy Story", media_type: "movie", release_date: "1995-11-22", overview: "", poster_path: null, backdrop_path: null, vote_average: 8.0, popularity: 80 },
    { id: 2, title: "A Bug's Life", media_type: "movie", release_date: "1998-11-25", overview: "", poster_path: null, backdrop_path: null, vote_average: 7.0, popularity: 60 },
    { id: 3, name: "Cars on the Road", media_type: "tv", first_air_date: "1998-12-01", overview: "", poster_path: null, backdrop_path: null, vote_average: 7.2, popularity: 50 },
    { id: 4, title: "Untitled Future Film", media_type: "movie", release_date: "", overview: "", poster_path: null, backdrop_path: null, vote_average: 0, popularity: 10 },
  ]);
  assert.deepEqual(
    yearGroups.map((g) => [g.year, g.titles.length]),
    [
      ["1995", 1],
      ["1998", 2],
      ["TBA", 1],
    ]
  );
});
