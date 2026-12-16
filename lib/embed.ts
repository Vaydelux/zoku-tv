import { PROVIDER_REGISTRY } from "./provider-registry";
// Zoku TV - Embed servers configuration and utilities
export type EmbedServerCategory = "default" | "new";

export interface EmbedServer {
  id: string;
  name: string;
  domains: string[];
  idTypes: ("tmdb" | "imdb")[];
  movieTemplate: string; // e.g. "https://vidsrc.sh/embed/movie/{tmdbId}"
  tvTemplate: string;    // e.g. "https://vidsrc.sh/embed/tv/{tmdbId}/{season}/{episode}"
  defaultParams?: Record<string, string>;
  startAt?: boolean;
  maxStartAt?: number;
  /** Explicit alternative routes for the same provider; never separate picker IDs. */
  fallbackRoutes?: { movieTemplate: string; tvTemplate: string }[];
  docs?: string;
  category?: EmbedServerCategory;
  sandboxPolicy: string; // sandbox value
  supportsSandbox: boolean;
  allowsPopups: boolean;
  allowsFullscreen: boolean;
  testedOnAndroidTV: boolean;
  isAdHeavy?: boolean;
}

type EmbedServerInput = Omit<
  EmbedServer,
  "sandboxPolicy" | "supportsSandbox" | "allowsPopups" | "allowsFullscreen" | "testedOnAndroidTV" | "isAdHeavy"
> &
  Partial<Pick<EmbedServer, "sandboxPolicy" | "supportsSandbox" | "allowsPopups" | "allowsFullscreen" | "testedOnAndroidTV" | "isAdHeavy">>;

const COMPATIBILITY_ONLY_SERVERS = new Set(["2embed", "superembed", "vidsrc", "vidup", "smashystream"]);

const EMBED_SERVER_INPUTS: EmbedServerInput[] = PROVIDER_REGISTRY.tmdb
  .filter((p) => p.enabled)
  .map((p) => ({ ...p, movieTemplate: p.movieTemplate!, tvTemplate: p.tvTemplate!, idTypes: p.idTypes! }));

export const EMBED_SERVER_CATALOG: EmbedServer[] = EMBED_SERVER_INPUTS.map((server) => {
  const compatibilityOnly = COMPATIBILITY_ONLY_SERVERS.has(server.id);
  return {
    sandboxPolicy:
      "allow-scripts allow-same-origin allow-forms allow-presentation allow-pointer-lock allow-top-navigation-by-user-activation",
    supportsSandbox: !compatibilityOnly,
    allowsPopups: compatibilityOnly,
    allowsFullscreen: true,
    testedOnAndroidTV: false,
    isAdHeavy: compatibilityOnly,
    category: "default",
    ...server,
  };
});

export function getServersByCategory(category: EmbedServerCategory): EmbedServer[] {
  return EMBED_SERVER_CATALOG.filter((s) => (s.category ?? "default") === category);
}

export function groupEmbedServers(servers: EmbedServer[] = EMBED_SERVER_CATALOG): {
  newServers: EmbedServer[];
  defaultServers: EmbedServer[];
} {
  const newServers: EmbedServer[] = [];
  const defaultServers: EmbedServer[] = [];
  for (const server of servers) {
    if ((server.category ?? "default") === "new") {
      newServers.push(server);
    } else {
      defaultServers.push(server);
    }
  }
  return { newServers, defaultServers };
}

export function getEmbedUrl(
  server: EmbedServer,
  type: "movie" | "tv",
  tmdbId: number | string,
  season?: number | string,
  episode?: number | string,
  options?: { startAtSec?: number }
): string {
  const template = type === "movie" ? server.movieTemplate : server.tvTemplate;
  let url = template
    .replace("{tmdbId}", String(tmdbId))
    .replace("{id}", String(tmdbId));

  if (type === "tv") {
    url = url
      .replace("{season}", String(season ?? 1))
      .replace("{episode}", String(episode ?? 1));
  }

  const parsedUrl = new URL(url);

  if (server.defaultParams) {
    Object.entries(server.defaultParams).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).forEach(([k, v]) => {
      parsedUrl.searchParams.set(k, v);
    });
  }

  if (
    options?.startAtSec != null &&
    options.startAtSec > 0 &&
    (server.startAt ?? ["vidfast", "peachify", "primesrc"].includes(server.id))
  ) {
    parsedUrl.searchParams.set("startAt", String(Math.min(Math.floor(options.startAtSec), server.maxStartAt ?? Number.MAX_SAFE_INTEGER)));
  }

  return parsedUrl.toString();
}

/** Ordered, deduplicated candidates for the same server and exact title. */
export function getEmbedCandidates(
  server: EmbedServer,
  type: "movie" | "tv",
  tmdbId: number | string,
  season?: number | string,
  episode?: number | string,
  options?: { startAtSec?: number }
): string[] {
  const candidates = [getEmbedUrl(server, type, tmdbId, season, episode, options)];
  for (const route of server.fallbackRoutes ?? []) {
    const url = getEmbedUrl({ ...server, ...route }, type, tmdbId, season, episode, options);
    if (!server.domains.includes(new URL(url).hostname)) continue;
    if (!candidates.includes(url)) candidates.push(url);
  }
  return candidates;
}
