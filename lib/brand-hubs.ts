import type { DiscoverParams, TMDBTitle } from "@/lib/tmdb";
import { isTmdbAllowedInKidsMode } from "@/lib/kids-mode";

export type BrandHubSlug =
  | "disney"
  | "pixar"
  | "marvel"
  | "star-wars"
  | "national-geographic"
  | "star-hulu"
  | "espn";

export type HubSortMode =
  | "timeline"
  | "chronological_asc"
  | "chronological_desc"
  | "popularity"
  | "rating";

export type HubMediaFilter = "all" | "movie" | "tv";

export type HubViewMode = "grid" | "timeline";

export interface UniverseTimelineEntry {
  order: number;
  tmdbId: number;
  mediaType: "movie" | "tv";
  title: string;
  releaseDate: string;
  timelineYear: string;
  era: string;
  phase?: string;
  genreIds: number[];
  certification?: string;
  overview: string;
}

export interface BrandHub {
  slug: BrandHubSlug;
  name: string;
  shortName: string;
  monogram: string;
  eyebrow: string;
  tagline: string;
  description: string;
  accentFrom: string;
  accentTo: string;
  movieCompanies?: number[];
  tvCompanies?: number[];
  tvNetworks?: number[];
  movieGenres?: number[];
  tvGenres?: number[];
  defaultSort: HubSortMode;
  kidsFriendlyBadge: string;
  catalogNote?: string;
  timeline?: UniverseTimelineEntry[];
  timelineLabel?: string;
}

export const MCU_TIMELINE: UniverseTimelineEntry[] = [
  {
    order: 1,
    tmdbId: 1771,
    mediaType: "movie",
    title: "Captain America: The First Avenger",
    releaseDate: "2011-07-22",
    timelineYear: "1943–1945",
    era: "The Infinity Saga",
    phase: "Phase 1",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Steve Rogers volunteers for a secret WWII super-soldier program and faces Hydra.",
  },
  {
    order: 2,
    tmdbId: 299537,
    mediaType: "movie",
    title: "Captain Marvel",
    releaseDate: "2019-03-06",
    timelineYear: "1995",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Carol Danvers becomes one of the universe's most powerful heroes during a galactic conflict on Earth.",
  },
  {
    order: 3,
    tmdbId: 1726,
    mediaType: "movie",
    title: "Iron Man",
    releaseDate: "2008-04-30",
    timelineYear: "2008",
    era: "The Infinity Saga",
    phase: "Phase 1",
    genreIds: [28, 878, 12],
    certification: "PG-13",
    overview: "Tony Stark builds a powered suit of armor to escape captivity and reinvent his legacy.",
  },
  {
    order: 4,
    tmdbId: 10138,
    mediaType: "movie",
    title: "Iron Man 2",
    releaseDate: "2010-04-28",
    timelineYear: "2010",
    era: "The Infinity Saga",
    phase: "Phase 1",
    genreIds: [12, 28, 878],
    certification: "PG-13",
    overview: "Now public as Iron Man, Tony Stark faces pressure from the government and a vengeful rival.",
  },
  {
    order: 5,
    tmdbId: 1724,
    mediaType: "movie",
    title: "The Incredible Hulk",
    releaseDate: "2008-06-12",
    timelineYear: "2010",
    era: "The Infinity Saga",
    phase: "Phase 1",
    genreIds: [878, 28, 12],
    certification: "PG-13",
    overview: "Bruce Banner searches for a cure to his gamma-induced transformations while hunted by the military.",
  },
  {
    order: 6,
    tmdbId: 10195,
    mediaType: "movie",
    title: "Thor",
    releaseDate: "2011-04-21",
    timelineYear: "2010",
    era: "The Infinity Saga",
    phase: "Phase 1",
    genreIds: [12, 14, 28],
    certification: "PG-13",
    overview: "Banished from Asgard to Earth, Thor must prove himself worthy of Mjolnir while Loki schemes for the throne.",
  },
  {
    order: 7,
    tmdbId: 24428,
    mediaType: "movie",
    title: "The Avengers",
    releaseDate: "2012-04-25",
    timelineYear: "2012",
    era: "The Infinity Saga",
    phase: "Phase 1",
    genreIds: [878, 28, 12],
    certification: "PG-13",
    overview: "Earth's mightiest heroes assemble for the first time to stop Loki and the Chitauri invasion.",
  },
  {
    order: 8,
    tmdbId: 76338,
    mediaType: "movie",
    title: "Thor: The Dark World",
    releaseDate: "2013-10-30",
    timelineYear: "2013",
    era: "The Infinity Saga",
    phase: "Phase 2",
    genreIds: [28, 12, 14],
    certification: "PG-13",
    overview: "Thor battles the ancient Dark Elves to stop the Aether from plunging the Nine Realms into darkness.",
  },
  {
    order: 9,
    tmdbId: 68721,
    mediaType: "movie",
    title: "Iron Man 3",
    releaseDate: "2013-04-18",
    timelineYear: "2013",
    era: "The Infinity Saga",
    phase: "Phase 2",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Haunted by the Battle of New York, Tony Stark confronts the Mandarin without his full arsenal.",
  },
  {
    order: 10,
    tmdbId: 100402,
    mediaType: "movie",
    title: "Captain America: The Winter Soldier",
    releaseDate: "2014-03-20",
    timelineYear: "2014",
    era: "The Infinity Saga",
    phase: "Phase 2",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Steve Rogers uncovers a conspiracy inside S.H.I.E.L.D. and faces a phantom assassin from his past.",
  },
  {
    order: 11,
    tmdbId: 118340,
    mediaType: "movie",
    title: "Guardians of the Galaxy",
    releaseDate: "2014-07-30",
    timelineYear: "2014",
    era: "The Infinity Saga",
    phase: "Phase 2",
    genreIds: [28, 878, 12],
    certification: "PG-13",
    overview: "A band of cosmic misfits unites to keep a mysterious Infinity Stone out of Ronan's hands.",
  },
  {
    order: 12,
    tmdbId: 283995,
    mediaType: "movie",
    title: "Guardians of the Galaxy Vol. 2",
    releaseDate: "2017-04-19",
    timelineYear: "2014",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [878, 12, 28],
    certification: "PG-13",
    overview: "The Guardians unravel the mystery of Peter Quill's Celestial heritage across the galaxy.",
  },
  {
    order: 13,
    tmdbId: 99861,
    mediaType: "movie",
    title: "Avengers: Age of Ultron",
    releaseDate: "2015-04-22",
    timelineYear: "2015",
    era: "The Infinity Saga",
    phase: "Phase 2",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "A peacekeeping AI turns rogue, forcing the Avengers to fight for humanity's survival in Sokovia.",
  },
  {
    order: 14,
    tmdbId: 102899,
    mediaType: "movie",
    title: "Ant-Man",
    releaseDate: "2015-07-14",
    timelineYear: "2015",
    era: "The Infinity Saga",
    phase: "Phase 2",
    genreIds: [878, 28, 12],
    certification: "PG-13",
    overview: "Master thief Scott Lang dons Hank Pym's shrinking suit to pull off a heist that saves the world.",
  },
  {
    order: 15,
    tmdbId: 271110,
    mediaType: "movie",
    title: "Captain America: Civil War",
    releaseDate: "2016-04-27",
    timelineYear: "2016",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [12, 28, 878],
    certification: "PG-13",
    overview: "The Sokovia Accords fracture the Avengers into opposing factions led by Captain America and Iron Man.",
  },
  {
    order: 16,
    tmdbId: 497698,
    mediaType: "movie",
    title: "Black Widow",
    releaseDate: "2021-07-07",
    timelineYear: "2016",
    era: "The Infinity Saga",
    phase: "Phase 4",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Natasha Romanoff confronts the darker chapters of her ledger and reunites with her Russian family.",
  },
  {
    order: 17,
    tmdbId: 284054,
    mediaType: "movie",
    title: "Black Panther",
    releaseDate: "2018-02-13",
    timelineYear: "2016",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "King T'Challa returns to Wakanda to defend his throne and nation against Erik Killmonger.",
  },
  {
    order: 18,
    tmdbId: 315635,
    mediaType: "movie",
    title: "Spider-Man: Homecoming",
    releaseDate: "2017-07-05",
    timelineYear: "2016",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Young Peter Parker balances high school life in Queens with tracking down the Vulture's alien weapons.",
  },
  {
    order: 19,
    tmdbId: 284052,
    mediaType: "movie",
    title: "Doctor Strange",
    releaseDate: "2016-10-25",
    timelineYear: "2016–2017",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [28, 12, 14],
    certification: "PG-13",
    overview: "Brilliant surgeon Stephen Strange discovers the Mystic Arts and defends Earth from Dormammu.",
  },
  {
    order: 20,
    tmdbId: 284053,
    mediaType: "movie",
    title: "Thor: Ragnarok",
    releaseDate: "2017-10-25",
    timelineYear: "2017",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Imprisoned on Sakaar without his hammer, Thor races to stop Hela from bringing Ragnarok to Asgard.",
  },
  {
    order: 21,
    tmdbId: 363088,
    mediaType: "movie",
    title: "Ant-Man and the Wasp",
    releaseDate: "2018-07-04",
    timelineYear: "2018",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Scott Lang teams up with Hope van Dyne to rescue Janet van Dyne from the Quantum Realm.",
  },
  {
    order: 22,
    tmdbId: 299536,
    mediaType: "movie",
    title: "Avengers: Infinity War",
    releaseDate: "2018-04-25",
    timelineYear: "2018",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [12, 28, 878],
    certification: "PG-13",
    overview: "The Avengers and their allies risk everything to prevent Thanos from collecting all six Infinity Stones.",
  },
  {
    order: 23,
    tmdbId: 299534,
    mediaType: "movie",
    title: "Avengers: Endgame",
    releaseDate: "2019-04-24",
    timelineYear: "2023",
    era: "The Infinity Saga",
    phase: "Phase 3",
    genreIds: [12, 878, 28],
    certification: "PG-13",
    overview: "Five years after the Blip, the surviving Avengers mount a time heist to restore the universe.",
  },
  {
    order: 24,
    tmdbId: 84958,
    mediaType: "tv",
    title: "Loki",
    releaseDate: "2021-06-09",
    timelineYear: "Outside Time",
    era: "The Multiverse Saga",
    phase: "Phase 4–5",
    genreIds: [18, 10765],
    certification: "TV-14",
    overview: "An escaped variant of Loki collides with the Time Variance Authority and the fate of the multiverse.",
  },
  {
    order: 25,
    tmdbId: 91363,
    mediaType: "tv",
    title: "What If...?",
    releaseDate: "2021-08-11",
    timelineYear: "Multiverse",
    era: "The Multiverse Saga",
    phase: "Phase 4–5",
    genreIds: [16, 10759, 10765],
    certification: "TV-14",
    overview: "The Watcher explores branching alternate realities across the Marvel multiverse.",
  },
  {
    order: 26,
    tmdbId: 85271,
    mediaType: "tv",
    title: "WandaVision",
    releaseDate: "2021-01-15",
    timelineYear: "2023",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [10765, 9648, 18],
    certification: "TV-14",
    overview: "Wanda Maximoff and Vision live an idyllic sitcom life in Westview as reality starts to crack.",
  },
  {
    order: 27,
    tmdbId: 566525,
    mediaType: "movie",
    title: "Shang-Chi and the Legend of the Ten Rings",
    releaseDate: "2021-09-01",
    timelineYear: "2024",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [28, 12, 14],
    certification: "PG-13",
    overview: "Shang-Chi is drawn back into the clandestine Ten Rings organization led by his father.",
  },
  {
    order: 28,
    tmdbId: 88396,
    mediaType: "tv",
    title: "The Falcon and the Winter Soldier",
    releaseDate: "2021-03-19",
    timelineYear: "2024",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [10759, 18],
    certification: "TV-14",
    overview: "Sam Wilson and Bucky Barnes confront the legacy of Captain America's shield across a changed world.",
  },
  {
    order: 29,
    tmdbId: 429617,
    mediaType: "movie",
    title: "Spider-Man: Far From Home",
    releaseDate: "2019-06-28",
    timelineYear: "2024",
    era: "The Multiverse Saga",
    phase: "Phase 3",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Peter Parker's European school trip is hijacked by Nick Fury and the enigmatic Mysterio.",
  },
  {
    order: 30,
    tmdbId: 524434,
    mediaType: "movie",
    title: "Eternals",
    releaseDate: "2021-11-03",
    timelineYear: "2024",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [878, 28, 12],
    certification: "PG-13",
    overview: "Immortal heroes hidden on Earth for millennia reunite to face the return of the Deviants.",
  },
  {
    order: 31,
    tmdbId: 634649,
    mediaType: "movie",
    title: "Spider-Man: No Way Home",
    releaseDate: "2021-12-15",
    timelineYear: "2024",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "A fractured spell pulls foes and allies from across the Spider-Verse into Peter Parker's world.",
  },
  {
    order: 32,
    tmdbId: 453395,
    mediaType: "movie",
    title: "Doctor Strange in the Multiverse of Madness",
    releaseDate: "2022-05-04",
    timelineYear: "2024",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [14, 28, 12],
    certification: "PG-13",
    overview: "Doctor Strange journeys through perilous alternate realities to protect America Chavez.",
  },
  {
    order: 33,
    tmdbId: 88329,
    mediaType: "tv",
    title: "Hawkeye",
    releaseDate: "2021-11-24",
    timelineYear: "2024",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [18, 35, 10759],
    certification: "TV-14",
    overview: "Clint Barton teams up with young archer Kate Bishop in New York City during the holidays.",
  },
  {
    order: 34,
    tmdbId: 92749,
    mediaType: "tv",
    title: "Moon Knight",
    releaseDate: "2022-03-30",
    timelineYear: "2025",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [10759, 10765, 9648],
    certification: "TV-14",
    overview: "Steven Grant uncovers a shared body with mercenary Marc Spector and the Egyptian moon god Khonshu.",
  },
  {
    order: 35,
    tmdbId: 505642,
    mediaType: "movie",
    title: "Black Panther: Wakanda Forever",
    releaseDate: "2022-11-09",
    timelineYear: "2025",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Wakanda defends its sovereignty against the hidden underwater kingdom of Talokan.",
  },
  {
    order: 36,
    tmdbId: 92782,
    mediaType: "tv",
    title: "Ms. Marvel",
    releaseDate: "2022-06-08",
    timelineYear: "2025",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [10765, 10759, 35],
    certification: "TV-PG",
    overview: "Jersey City teenager Kamala Khan discovers cosmic powers tied to a family heirloom bangle.",
  },
  {
    order: 37,
    tmdbId: 616037,
    mediaType: "movie",
    title: "Thor: Love and Thunder",
    releaseDate: "2022-07-06",
    timelineYear: "2025",
    era: "The Multiverse Saga",
    phase: "Phase 4",
    genreIds: [14, 28, 35],
    certification: "PG-13",
    overview: "Thor reunites with Jane Foster as the Mighty Thor to stop Gorr the God Butcher.",
  },
  {
    order: 38,
    tmdbId: 640146,
    mediaType: "movie",
    title: "Ant-Man and the Wasp: Quantumania",
    releaseDate: "2023-02-15",
    timelineYear: "2026",
    era: "The Multiverse Saga",
    phase: "Phase 5",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Scott Lang and his family are pulled into the Quantum Realm and face Kang the Conqueror.",
  },
  {
    order: 39,
    tmdbId: 447365,
    mediaType: "movie",
    title: "Guardians of the Galaxy Vol. 3",
    releaseDate: "2023-05-03",
    timelineYear: "2026",
    era: "The Multiverse Saga",
    phase: "Phase 5",
    genreIds: [878, 12, 28],
    certification: "PG-13",
    overview: "The Guardians embark on a high-stakes mission to save Rocket's life and confront his creator.",
  },
  {
    order: 40,
    tmdbId: 609681,
    mediaType: "movie",
    title: "The Marvels",
    releaseDate: "2023-11-08",
    timelineYear: "2026",
    era: "The Multiverse Saga",
    phase: "Phase 5",
    genreIds: [878, 12, 28],
    certification: "PG-13",
    overview: "Carol Danvers, Monica Rambeau, and Kamala Khan find their powers entangled across space.",
  },
  {
    order: 41,
    tmdbId: 533535,
    mediaType: "movie",
    title: "Deadpool & Wolverine",
    releaseDate: "2024-07-24",
    timelineYear: "Multiverse",
    era: "The Multiverse Saga",
    phase: "Phase 5",
    genreIds: [28, 35, 878],
    certification: "R",
    overview: "Wade Wilson teams with a reluctant Wolverine variant to save his timeline from erasure.",
  },
  {
    order: 42,
    tmdbId: 138501,
    mediaType: "tv",
    title: "Agatha All Along",
    releaseDate: "2024-09-18",
    timelineYear: "2026",
    era: "The Multiverse Saga",
    phase: "Phase 5",
    genreIds: [10765, 9648, 35],
    certification: "TV-14",
    overview: "Powerless witch Agatha Harkness assembles a ragtag coven to walk the fabled Witches' Road.",
  },
  {
    order: 43,
    tmdbId: 822119,
    mediaType: "movie",
    title: "Captain America: Brave New World",
    releaseDate: "2025-02-12",
    timelineYear: "2027",
    era: "The Multiverse Saga",
    phase: "Phase 5",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Sam Wilson steps into the global spotlight as Captain America amid an international conspiracy.",
  },
  {
    order: 44,
    tmdbId: 986056,
    mediaType: "movie",
    title: "Thunderbolts*",
    releaseDate: "2025-04-30",
    timelineYear: "2027",
    era: "The Multiverse Saga",
    phase: "Phase 5",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "An unconventional team of antiheroes is forced into a dangerous mission that tests their loyalties.",
  },
];

export const STAR_WARS_TIMELINE: UniverseTimelineEntry[] = [
  {
    order: 1,
    tmdbId: 114479,
    mediaType: "tv",
    title: "The Acolyte",
    releaseDate: "2024-06-04",
    timelineYear: "132 BBY",
    era: "Fall of the Jedi",
    phase: "High Republic",
    genreIds: [9648, 10765, 10759],
    certification: "TV-14",
    overview: "A respected Jedi Master investigates a string of crimes in the waning days of the High Republic.",
  },
  {
    order: 2,
    tmdbId: 1893,
    mediaType: "movie",
    title: "Star Wars: Episode I – The Phantom Menace",
    releaseDate: "1999-05-19",
    timelineYear: "32 BBY",
    era: "Fall of the Jedi",
    phase: "Prequel Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG",
    overview: "Two Jedi escape a blockade of Naboo and discover young Anakin Skywalker on Tatooine.",
  },
  {
    order: 3,
    tmdbId: 1894,
    mediaType: "movie",
    title: "Star Wars: Episode II – Attack of the Clones",
    releaseDate: "2002-05-15",
    timelineYear: "22 BBY",
    era: "Fall of the Jedi",
    phase: "Prequel Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG",
    overview: "As Separatist tensions mount, Obi-Wan uncovers a clone army while Anakin protects Padme Amidala.",
  },
  {
    order: 4,
    tmdbId: 4194,
    mediaType: "tv",
    title: "Star Wars: The Clone Wars",
    releaseDate: "2008-10-03",
    timelineYear: "22–19 BBY",
    era: "Fall of the Jedi",
    phase: "Animated Series",
    genreIds: [10759, 16, 10765],
    certification: "TV-PG",
    overview: "Anakin Skywalker, Obi-Wan Kenobi, and Ahsoka Tano lead the Grand Army of the Republic across the galaxy.",
  },
  {
    order: 5,
    tmdbId: 1895,
    mediaType: "movie",
    title: "Star Wars: Episode III – Revenge of the Sith",
    releaseDate: "2005-05-17",
    timelineYear: "19 BBY",
    era: "Fall of the Jedi",
    phase: "Prequel Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG-13",
    overview: "The Clone Wars conclude as Palpatine executes Order 66 and Anakin falls to the dark side.",
  },
  {
    order: 6,
    tmdbId: 105971,
    mediaType: "tv",
    title: "Star Wars: The Bad Batch",
    releaseDate: "2021-05-04",
    timelineYear: "19–18 BBY",
    era: "Reign of the Empire",
    phase: "Animated Series",
    genreIds: [16, 10759, 10765],
    certification: "TV-PG",
    overview: "Clone Force 99 navigates a rapidly changing galaxy in the immediate aftermath of the Clone Wars.",
  },
  {
    order: 7,
    tmdbId: 348350,
    mediaType: "movie",
    title: "Solo: A Star Wars Story",
    releaseDate: "2018-05-15",
    timelineYear: "10 BBY",
    era: "Reign of the Empire",
    phase: "Anthology Film",
    genreIds: [878, 12, 28],
    certification: "PG-13",
    overview: "Young Han Solo meets Chewbacca and Lando Calrissian during a daring underworld heist.",
  },
  {
    order: 8,
    tmdbId: 92830,
    mediaType: "tv",
    title: "Obi-Wan Kenobi",
    releaseDate: "2022-05-26",
    timelineYear: "9 BBY",
    era: "Reign of the Empire",
    phase: "Live-Action Series",
    genreIds: [10765, 10759, 18],
    certification: "TV-14",
    overview: "A decade after Order 66, Obi-Wan Kenobi leaves Tatooine on a rescue mission pursued by Inquisitors.",
  },
  {
    order: 9,
    tmdbId: 83867,
    mediaType: "tv",
    title: "Andor",
    releaseDate: "2022-09-21",
    timelineYear: "5–1 BBY",
    era: "Reign of the Empire",
    phase: "Live-Action Series",
    genreIds: [10765, 10759, 18],
    certification: "TV-14",
    overview: "Cassian Andor's journey from cynical thief to committed intelligence operative sparks the Rebellion.",
  },
  {
    order: 10,
    tmdbId: 60554,
    mediaType: "tv",
    title: "Star Wars Rebels",
    releaseDate: "2014-10-03",
    timelineYear: "5–1 BBY",
    era: "Reign of the Empire",
    phase: "Animated Series",
    genreIds: [10759, 16, 10765],
    certification: "TV-Y7",
    overview: "The Ghost crew inspires a fledgling Rebel Alliance on Lothal and beyond.",
  },
  {
    order: 11,
    tmdbId: 330459,
    mediaType: "movie",
    title: "Rogue One: A Star Wars Story",
    releaseDate: "2016-12-14",
    timelineYear: "0 BBY",
    era: "Reign of the Empire",
    phase: "Anthology Film",
    genreIds: [28, 12, 878],
    certification: "PG-13",
    overview: "Jyn Erso and a squad of rebels risk everything to steal the plans to the Empire's Death Star.",
  },
  {
    order: 12,
    tmdbId: 11,
    mediaType: "movie",
    title: "Star Wars: Episode IV – A New Hope",
    releaseDate: "1977-05-25",
    timelineYear: "0 BBY",
    era: "Age of Rebellion",
    phase: "Original Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG",
    overview: "Luke Skywalker joins Obi-Wan Kenobi, Han Solo, and Princess Leia to strike the Death Star.",
  },
  {
    order: 13,
    tmdbId: 1891,
    mediaType: "movie",
    title: "Star Wars: Episode V – The Empire Strikes Back",
    releaseDate: "1980-05-20",
    timelineYear: "3 ABY",
    era: "Age of Rebellion",
    phase: "Original Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG",
    overview: "After the Battle of Hoth, Luke trains with Yoda on Dagobah while Darth Vader traps his friends on Bespin.",
  },
  {
    order: 14,
    tmdbId: 1892,
    mediaType: "movie",
    title: "Star Wars: Episode VI – Return of the Jedi",
    releaseDate: "1983-05-25",
    timelineYear: "4 ABY",
    era: "Age of Rebellion",
    phase: "Original Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG",
    overview: "The Rebellion launches its decisive assault on the second Death Star as Luke confronts Vader and the Emperor.",
  },
  {
    order: 15,
    tmdbId: 82856,
    mediaType: "tv",
    title: "The Mandalorian",
    releaseDate: "2019-11-12",
    timelineYear: "9 ABY",
    era: "The New Republic",
    phase: "Live-Action Series",
    genreIds: [10765, 10759, 18],
    certification: "TV-14",
    overview: "Lone bounty hunter Din Djarin protects a Force-sensitive foundling across the lawless Outer Rim.",
  },
  {
    order: 16,
    tmdbId: 115036,
    mediaType: "tv",
    title: "The Book of Boba Fett",
    releaseDate: "2021-12-29",
    timelineYear: "9 ABY",
    era: "The New Republic",
    phase: "Live-Action Series",
    genreIds: [10759, 10765],
    certification: "TV-14",
    overview: "Boba Fett and Fennec Shand stake their claim on the territory once ruled by Jabba the Hutt.",
  },
  {
    order: 17,
    tmdbId: 114461,
    mediaType: "tv",
    title: "Ahsoka",
    releaseDate: "2023-08-22",
    timelineYear: "9 ABY",
    era: "The New Republic",
    phase: "Live-Action Series",
    genreIds: [10765, 10759],
    certification: "TV-14",
    overview: "Former Jedi Knight Ahsoka Tano investigates an emerging threat tied to Grand Admiral Thrawn.",
  },
  {
    order: 18,
    tmdbId: 202879,
    mediaType: "tv",
    title: "Star Wars: Skeleton Crew",
    releaseDate: "2024-12-02",
    timelineYear: "9 ABY",
    era: "The New Republic",
    phase: "Live-Action Series",
    genreIds: [10759, 10765, 10751],
    certification: "TV-PG",
    overview: "Four kids make a mysterious discovery on their home planet and search for a way back across the galaxy.",
  },
  {
    order: 19,
    tmdbId: 140607,
    mediaType: "movie",
    title: "Star Wars: The Force Awakens",
    releaseDate: "2015-12-15",
    timelineYear: "34 ABY",
    era: "Rise of the First Order",
    phase: "Sequel Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG-13",
    overview: "Scavenger Rey and former stormtrooper Finn race to deliver a map leading to Luke Skywalker.",
  },
  {
    order: 20,
    tmdbId: 181808,
    mediaType: "movie",
    title: "Star Wars: The Last Jedi",
    releaseDate: "2017-12-13",
    timelineYear: "34 ABY",
    era: "Rise of the First Order",
    phase: "Sequel Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG-13",
    overview: "Rey seeks guidance from an exiled Luke Skywalker while the Resistance fights to outrun the First Order.",
  },
  {
    order: 21,
    tmdbId: 181812,
    mediaType: "movie",
    title: "Star Wars: The Rise of Skywalker",
    releaseDate: "2019-12-18",
    timelineYear: "35 ABY",
    era: "Rise of the First Order",
    phase: "Sequel Trilogy",
    genreIds: [12, 28, 878],
    certification: "PG-13",
    overview: "The surviving Resistance faces the Final Order in the concluding chapter of the Skywalker Saga.",
  },
  {
    order: 22,
    tmdbId: 114478,
    mediaType: "tv",
    title: "Star Wars: Visions",
    releaseDate: "2021-09-22",
    timelineYear: "Anthology",
    era: "Visions Anthology",
    phase: "Animated Anthology",
    genreIds: [16, 10765, 10759],
    certification: "TV-PG",
    overview: "Visionary global animation studios reimagine the Star Wars galaxy through standalone short films.",
  },
];

export const BRAND_HUBS: BrandHub[] = [
  {
    slug: "disney",
    name: "Disney",
    shortName: "Disney",
    monogram: "DISNEY",
    eyebrow: "Studio Hub",
    tagline: "Walt Disney Pictures, Animation & Originals",
    description:
      "Classic animated features, modern fairy tales, live-action adventures, and Disney+ series sorted by popularity or chronological release order.",
    accentFrom: "#1E40AF",
    accentTo: "#38BDF8",
    movieCompanies: [2, 6125],
    tvCompanies: [2, 6125, 3475],
    tvNetworks: [2739, 54],
    defaultSort: "popularity",
    kidsFriendlyBadge: "Family Classics",
  },
  {
    slug: "pixar",
    name: "Pixar",
    shortName: "Pixar",
    monogram: "PIXAR",
    eyebrow: "Animation Studio",
    tagline: "Toy Story, Inside Out, Coco & SparkShorts",
    description:
      "Every Pixar Animation Studios feature film, anthology short, and series—browse from 1995 Toy Story forward in chronological order.",
    accentFrom: "#0F766E",
    accentTo: "#34D399",
    movieCompanies: [3],
    tvCompanies: [3],
    defaultSort: "chronological_asc",
    kidsFriendlyBadge: "All Ages",
  },
  {
    slug: "marvel",
    name: "Marvel",
    shortName: "Marvel MCU",
    monogram: "MARVEL",
    eyebrow: "Cinematic Universe",
    tagline: "MCU Timeline Order, Infinity & Multiverse Sagas",
    description:
      "Follow the Marvel Cinematic Universe in official in-universe timeline order or explore the full Marvel Studios film and series catalog via TMDB.",
    accentFrom: "#B91C1C",
    accentTo: "#F97316",
    movieCompanies: [420],
    tvCompanies: [420, 38679],
    defaultSort: "timeline",
    kidsFriendlyBadge: "PG-13 / Filtered",
    timeline: MCU_TIMELINE,
    timelineLabel: "MCU Timeline Order",
  },
  {
    slug: "star-wars",
    name: "Star Wars",
    shortName: "Star Wars",
    monogram: "STAR WARS",
    eyebrow: "Lucasfilm Galaxy",
    tagline: "Skywalker Saga, Mandalorian, Ahsoka, Andor & Visions",
    description:
      "Watch the galaxy far, far away in chronological BBY/ABY timeline order across every film, live-action series, and animated anthology.",
    accentFrom: "#A16207",
    accentTo: "#FACC15",
    movieCompanies: [1],
    tvCompanies: [1],
    defaultSort: "timeline",
    kidsFriendlyBadge: "Saga & Animated",
    timeline: STAR_WARS_TIMELINE,
    timelineLabel: "Galactic Timeline",
  },
  {
    slug: "national-geographic",
    name: "National Geographic",
    shortName: "Nat Geo",
    monogram: "NAT GEO",
    eyebrow: "Science & Nature",
    tagline: "Nature Documentaries, Science & Expeditions",
    description:
      "Award-winning nature cinema, deep-space explorations, and wildlife documentary series from National Geographic.",
    accentFrom: "#CA8A04",
    accentTo: "#FDE047",
    movieCompanies: [7521],
    tvCompanies: [7521],
    tvNetworks: [43],
    defaultSort: "popularity",
    kidsFriendlyBadge: "Documentary",
  },
  {
    slug: "star-hulu",
    name: "Star / Hulu",
    shortName: "Star · Hulu",
    monogram: "STAR / HULU",
    eyebrow: "General Entertainment",
    tagline: "ABC, FX, Searchlight, 20th Century & Hulu Originals",
    description:
      "Acclaimed dramas, comedies, and films from 20th Century Studios, Searchlight Pictures, FX, ABC, and Hulu Originals.",
    accentFrom: "#047857",
    accentTo: "#10B981",
    movieCompanies: [127928, 25, 43],
    tvNetworks: [453, 88, 2, 2594],
    defaultSort: "popularity",
    kidsFriendlyBadge: "General Audience",
    catalogNote:
      "Combines 20th Century Studios, Searchlight Pictures, FX, ABC, and Hulu catalogs via TMDB. Kids Mode automatically hides mature titles.",
  },
  {
    slug: "espn",
    name: "ESPN",
    shortName: "ESPN",
    monogram: "ESPN",
    eyebrow: "Sports & Docs",
    tagline: "30 for 30, Sports Documentaries & Specials",
    description:
      "Explore ESPN Films, 30 for 30 documentaries, athletic biographies, and sports specials indexed on TMDB.",
    accentFrom: "#991B1B",
    accentTo: "#EF4444",
    movieCompanies: [18713, 10163],
    tvCompanies: [18713],
    tvNetworks: [29, 1436],
    defaultSort: "popularity",
    kidsFriendlyBadge: "Sports Docs",
    catalogNote:
      "TMDB indexes ESPN Films, 30 for 30, and sports specials/replays rather than live broadcast TV feeds.",
  },
];

export function getBrandHubBySlug(slug: string | null | undefined): BrandHub | null {
  if (!slug) return null;
  const normalized = slug.trim().toLowerCase();
  return BRAND_HUBS.find((hub) => hub.slug === normalized) ?? null;
}

export interface HubSortOption {
  value: HubSortMode;
  label: string;
}

export function getHubSortOptions(hub: BrandHub): HubSortOption[] {
  const options: HubSortOption[] = [];
  if (hub.timeline && hub.timeline.length > 0) {
    options.push({
      value: "timeline",
      label: hub.timelineLabel || "In-Universe Timeline",
    });
  }
  options.push(
    { value: "chronological_asc", label: "Chronological (Oldest First)" },
    { value: "chronological_desc", label: "Newest Releases" },
    { value: "popularity", label: "Most Popular" },
    { value: "rating", label: "Top Rated" }
  );
  return options;
}

export function normalizeHubSortMode(
  hub: BrandHub,
  rawSort: string | null | undefined
): HubSortMode {
  const allowed = new Set(getHubSortOptions(hub).map((opt) => opt.value));
  if (rawSort && allowed.has(rawSort as HubSortMode)) {
    return rawSort as HubSortMode;
  }
  return hub.defaultSort;
}

/**
 * Translates sort_by values cleanly between TMDB Movie and TV endpoints.
 * Fixes TV endpoints where release_date.* is ignored by TMDB in favor of first_air_date.*.
 */
export function mapDiscoverSortForMediaType(
  sortBy: string,
  mediaType: "movie" | "tv"
): string {
  if (mediaType === "tv") {
    if (sortBy === "release_date.desc" || sortBy === "primary_release_date.desc") {
      return "first_air_date.desc";
    }
    if (sortBy === "release_date.asc" || sortBy === "primary_release_date.asc") {
      return "first_air_date.asc";
    }
  } else {
    if (sortBy === "first_air_date.desc" || sortBy === "release_date.desc") {
      return "primary_release_date.desc";
    }
    if (sortBy === "first_air_date.asc" || sortBy === "release_date.asc") {
      return "primary_release_date.asc";
    }
  }
  return sortBy;
}

export function buildHubDiscoverParams(
  hub: BrandHub,
  mediaType: "movie" | "tv",
  sortMode: HubSortMode,
  page: number = 1,
  todayIso: string = new Date().toISOString().slice(0, 10)
): DiscoverParams | null {
  const companies = mediaType === "movie" ? hub.movieCompanies : hub.tvCompanies;
  const networks = mediaType === "tv" ? hub.tvNetworks : undefined;

  if ((!companies || companies.length === 0) && (!networks || networks.length === 0)) {
    return null;
  }

  let sortBy = "popularity.desc";
  if (sortMode === "chronological_asc" || sortMode === "timeline") {
    sortBy = mediaType === "movie" ? "primary_release_date.asc" : "first_air_date.asc";
  } else if (sortMode === "chronological_desc") {
    sortBy = mediaType === "movie" ? "primary_release_date.desc" : "first_air_date.desc";
  } else if (sortMode === "rating") {
    sortBy = "vote_average.desc";
  }

  const params: DiscoverParams = {
    sort_by: sortBy,
    page: Math.max(1, Math.min(500, Math.floor(page))),
  };

  if (mediaType === "movie" && companies && companies.length > 0) {
    params.with_companies = companies.join("|");
  } else if (mediaType === "tv") {
    // Prefer networks for TV broadcasters (Star/Hulu, ESPN, Nat Geo) when no dedicated TV company list is needed,
    // or use companies for studios (Pixar, Marvel, Star Wars).
    if (networks && networks.length > 0 && (!companies || companies.length === 0 || hub.slug === "star-hulu" || hub.slug === "espn" || hub.slug === "national-geographic")) {
      params.with_networks = networks.join("|");
    } else if (companies && companies.length > 0) {
      params.with_companies = companies.join("|");
    }
  }

  if (sortMode === "chronological_asc" || sortMode === "timeline") {
    if (mediaType === "movie") {
      params["primary_release_date.gte"] = "1920-01-01";
      params["primary_release_date.lte"] = todayIso;
    } else {
      params["first_air_date.gte"] = "1950-01-01";
      params["first_air_date.lte"] = todayIso;
    }
    params["vote_count.gte"] = hub.slug === "espn" ? 2 : 10;
  } else if (sortMode === "chronological_desc") {
    if (mediaType === "movie") {
      params["primary_release_date.lte"] = todayIso;
    } else {
      params["first_air_date.lte"] = todayIso;
    }
  } else if (sortMode === "rating") {
    params["vote_count.gte"] = hub.slug === "espn" ? 5 : 25;
  }

  return params;
}

export function getTitleReleaseDate(title: Pick<TMDBTitle, "release_date" | "first_air_date">): string {
  return (title.release_date || title.first_air_date || "").trim();
}

export function mergeAndSortHubTitles(
  movies: TMDBTitle[],
  tvShows: TMDBTitle[],
  sortMode: HubSortMode
): TMDBTitle[] {
  const seen = new Set<string>();
  const combined: TMDBTitle[] = [];

  for (const item of [...movies, ...tvShows]) {
    if (!item || !Number.isSafeInteger(item.id) || item.id <= 0) continue;
    const type: "movie" | "tv" = item.media_type === "tv" || (!item.title && Boolean(item.name)) ? "tv" : "movie";
    const key = `${type}_${item.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push({ ...item, media_type: type });
  }

  return combined.sort((a, b) => {
    const da = getTitleReleaseDate(a);
    const db = getTitleReleaseDate(b);

    if (sortMode === "chronological_asc" || sortMode === "timeline") {
      const safeA = da || "9999-12-31";
      const safeB = db || "9999-12-31";
      const cmp = safeA.localeCompare(safeB);
      if (cmp !== 0) return cmp;
      return (b.popularity ?? 0) - (a.popularity ?? 0);
    }

    if (sortMode === "chronological_desc") {
      const safeA = da || "0000-01-01";
      const safeB = db || "0000-01-01";
      const cmp = safeB.localeCompare(safeA);
      if (cmp !== 0) return cmp;
      return (b.popularity ?? 0) - (a.popularity ?? 0);
    }

    if (sortMode === "rating") {
      const diff = (b.vote_average ?? 0) - (a.vote_average ?? 0);
      if (Math.abs(diff) > 0.001) return diff;
      return (b.popularity ?? 0) - (a.popularity ?? 0);
    }

    return (b.popularity ?? 0) - (a.popularity ?? 0);
  });
}

export function getTimelineEras(entries: UniverseTimelineEntry[]): string[] {
  const eras: string[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!seen.has(entry.era)) {
      seen.add(entry.era);
      eras.push(entry.era);
    }
  }
  return eras;
}

export function filterHubTimeline(
  entries: UniverseTimelineEntry[],
  options: {
    mediaFilter?: HubMediaFilter;
    era?: string;
    isKidMode?: boolean;
  } = {}
): UniverseTimelineEntry[] {
  const { mediaFilter = "all", era = "all", isKidMode = false } = options;

  return entries
    .filter((entry) => {
      if (mediaFilter !== "all" && entry.mediaType !== mediaFilter) return false;
      if (era && era !== "all" && entry.era !== era) return false;
      if (isKidMode) {
        const safe = isTmdbAllowedInKidsMode({
          id: entry.tmdbId,
          media_type: entry.mediaType,
          title: entry.mediaType === "movie" ? entry.title : undefined,
          name: entry.mediaType === "tv" ? entry.title : undefined,
          overview: entry.overview,
          genre_ids: entry.genreIds,
          certification: entry.certification,
        });
        if (!safe) return false;
      }
      return true;
    })
    .sort((a, b) => a.order - b.order);
}

export function timelineEntryToFallbackTitle(entry: UniverseTimelineEntry): TMDBTitle {
  return {
    id: entry.tmdbId,
    media_type: entry.mediaType,
    title: entry.mediaType === "movie" ? entry.title : undefined,
    name: entry.mediaType === "tv" ? entry.title : undefined,
    overview: entry.overview,
    poster_path: null,
    backdrop_path: null,
    release_date: entry.mediaType === "movie" ? entry.releaseDate : undefined,
    first_air_date: entry.mediaType === "tv" ? entry.releaseDate : undefined,
    vote_average: 0,
    genre_ids: entry.genreIds,
    certification: entry.certification,
  };
}

export function normalizeHubViewMode(rawView: string | null | undefined): HubViewMode {
  return rawView === "timeline" ? "timeline" : "grid";
}

export function isChronologicalSortMode(sortMode: HubSortMode): boolean {
  return (
    sortMode === "timeline" ||
    sortMode === "chronological_asc" ||
    sortMode === "chronological_desc"
  );
}

/**
 * Resolves the query updates when switching between Poster Grid and Chronological Timeline views
 * from the curated brand hub header. Activating timeline view guarantees a chronological order
 * (curated universe timeline when available, otherwise release-date chronological ascending).
 */
export function resolveHubViewToggleQuery(
  hub: BrandHub,
  targetView: HubViewMode,
  currentSort: HubSortMode
): Record<string, string | null> {
  if (targetView === "grid") {
    return { view: null };
  }

  const updates: Record<string, string | null> = { view: "timeline" };
  if (!isChronologicalSortMode(currentSort)) {
    updates.sort =
      hub.timeline && hub.timeline.length > 0 ? "timeline" : "chronological_asc";
  }
  return updates;
}

export interface TimelineEraGroup {
  era: string;
  entries: UniverseTimelineEntry[];
  yearRange: string;
}

export function groupTimelineByEra(entries: UniverseTimelineEntry[]): TimelineEraGroup[] {
  const groups: TimelineEraGroup[] = [];
  const indexByEra = new Map<string, number>();

  for (const entry of entries) {
    const existingIdx = indexByEra.get(entry.era);
    if (existingIdx === undefined) {
      indexByEra.set(entry.era, groups.length);
      groups.push({
        era: entry.era,
        entries: [entry],
        yearRange: entry.timelineYear,
      });
    } else {
      groups[existingIdx].entries.push(entry);
    }
  }

  for (const group of groups) {
    const firstYear = group.entries[0]?.timelineYear ?? "";
    const lastYear = group.entries[group.entries.length - 1]?.timelineYear ?? "";
    group.yearRange =
      firstYear && lastYear && firstYear !== lastYear
        ? `${firstYear} → ${lastYear}`
        : firstYear || lastYear;
  }

  return groups;
}

export interface ReleaseYearGroup {
  year: string;
  titles: TMDBTitle[];
}

export function groupTitlesByReleaseYear(titles: TMDBTitle[]): ReleaseYearGroup[] {
  const groups: ReleaseYearGroup[] = [];
  const indexByYear = new Map<string, number>();

  for (const title of titles) {
    const date = getTitleReleaseDate(title);
    const match = date.match(/^(\d{4})/);
    const year = match ? match[1] : "TBA";
    const existingIdx = indexByYear.get(year);
    if (existingIdx === undefined) {
      indexByYear.set(year, groups.length);
      groups.push({ year, titles: [title] });
    } else {
      groups[existingIdx].titles.push(title);
    }
  }

  return groups;
}
