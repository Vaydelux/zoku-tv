import { PROVIDER_REGISTRY } from "./provider-registry";
export type AnimeEmbedServerCategory = "default" | "new";

export interface AnimeEmbedServer {
  id: string;
  name: string;
  domains: string[];
  /** Placeholders: {anilistId}, {season}, {episode} */
  template: string;
  category?: AnimeEmbedServerCategory;
  defaultParams?: Record<string, string>;
  docs?: string;
}

export const DEFAULT_ANIME_SERVER_ID = PROVIDER_REGISTRY.defaultAnimeIds[0];

export const ANIME_EMBED_SERVER_CATALOG: AnimeEmbedServer[] = PROVIDER_REGISTRY.anime
  .filter((p) => p.enabled)
  .map((p) => ({ ...p, template: p.template! }));

/** @deprecated Prefer ANIME_EMBED_SERVER_CATALOG domains via selected server */
export const FILMU_ANIME_DOMAINS = ["embed.filmu.in"];

export function groupAnimeEmbedServers(
  servers: AnimeEmbedServer[] = ANIME_EMBED_SERVER_CATALOG
): {
  newServers: AnimeEmbedServer[];
  defaultServers: AnimeEmbedServer[];
} {
  const newServers: AnimeEmbedServer[] = [];
  const defaultServers: AnimeEmbedServer[] = [];
  for (const server of servers) {
    if ((server.category ?? "default") === "new") {
      newServers.push(server);
    } else {
      defaultServers.push(server);
    }
  }
  return { newServers, defaultServers };
}

export function getAnimeServerById(id: string): AnimeEmbedServer {
  return (
    ANIME_EMBED_SERVER_CATALOG.find((s) => s.id === id) ||
    ANIME_EMBED_SERVER_CATALOG.find((s) => s.id === DEFAULT_ANIME_SERVER_ID) ||
    ANIME_EMBED_SERVER_CATALOG[0]
  );
}

export function getAnimeEmbedUrl(
  anilistIdOrServer: number | AnimeEmbedServer,
  seasonOrAnilistId: number = 1,
  episodeOrSeason: number = 1,
  maybeEpisode?: number
): string {
  // Back-compat: getAnimeEmbedUrl(anilistId, season, episode)
  if (typeof anilistIdOrServer === "number") {
    const server = getAnimeServerById(DEFAULT_ANIME_SERVER_ID);
    return buildAnimeEmbedUrl(server, anilistIdOrServer, seasonOrAnilistId, episodeOrSeason);
  }

  const server = anilistIdOrServer;
  const anilistId = seasonOrAnilistId;
  const season = episodeOrSeason;
  const episode = maybeEpisode ?? 1;
  return buildAnimeEmbedUrl(server, anilistId, season, episode);
}

function buildAnimeEmbedUrl(
  server: AnimeEmbedServer,
  anilistId: number,
  season: number = 1,
  episode: number = 1
): string {
  let url = server.template
    .replace("{anilistId}", String(anilistId))
    .replace("{season}", String(season || 1))
    .replace("{episode}", String(episode || 1));

  const parsedUrl = new URL(url);

  if (server.defaultParams) {
    Object.entries(server.defaultParams).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).forEach(([k, v]) => {
      parsedUrl.searchParams.set(k, v);
    });
  }

  return parsedUrl.toString();
}
