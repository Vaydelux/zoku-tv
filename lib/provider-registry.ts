import rawRegistry from "../public/registry/providers.json";

type RegistryEntry = {
  id: string; name: string; domains: string[]; category: "default" | "new";
  enabled: boolean; distributionStatus: string; defaultParams: Record<string, string>;
  idTypes?: ("tmdb" | "imdb")[]; movieTemplate?: string; tvTemplate?: string; template?: string;
  fallbackRoutes?: { movieTemplate: string; tvTemplate: string }[];
  startAt?: boolean; maxStartAt?: number; docs?: string;
  testedOnAndroidTV?: boolean; supportsSandbox?: boolean; allowsPopups?: boolean;
  allowsFullscreen?: boolean; isAdHeavy?: boolean;
};
type Registry = {
  schemaVersion: number; version: number; defaultTmdbIds: string[]; defaultAnimeIds: string[];
  fallback: { maxAttempts: number; connectionTimeoutMs: number };
  tmdb: RegistryEntry[]; anime: RegistryEntry[];
};

export function validateProviderRegistry(input: unknown): Registry {
  const r = input as Registry;
  if (!r || r.schemaVersion !== 1 || !Number.isSafeInteger(r.version) || r.version < 1 ||
      !r.fallback || r.fallback.maxAttempts !== 3 || r.fallback.connectionTimeoutMs !== 12000)
    throw new Error("Unsupported provider registry");
  function route(value: unknown, domains: string[], keys: string[]) {
    if (typeof value !== "string" || value.length > 2048 || !keys.every(k => value.includes("{" + k + "}")))
      throw new Error("Missing provider route selector");
    if (!value.startsWith("https://") || !domains.includes(value.slice(8).split(/[/?#]/)[0])) throw new Error("Dynamic authority not allowed");
    const rendered = value.replace(/\{(?:tmdbId|id|anilistId|season|episode)\}/g, "123");
    if (/[{}]/.test(rendered)) throw new Error("Unknown provider selector");
    const url = new URL(rendered);
    if (url.protocol !== "https:" || url.username || url.password || url.hash || url.port ||
        !domains.includes(url.hostname) || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname))
      throw new Error("Invalid provider authority");
  }
  for (const [kind, rows, defaults] of [["tmdb", r.tmdb, r.defaultTmdbIds], ["anime", r.anime, r.defaultAnimeIds]] as const) {
    if (!Array.isArray(rows) || rows.length === 0 || rows.length > 200 || !Array.isArray(defaults))
      throw new Error("Invalid provider list");
    const ids = new Set<string>();
    for (const p of rows) {
      if (!p || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(p.id) || ids.has(p.id) ||
          typeof p.name !== "string" || !p.name.trim() || p.name.length > 100 ||
          typeof p.enabled !== "boolean" || !["default","new"].includes(p.category) ||
          !["unverified","authorized","retired"].includes(p.distributionStatus) || (p.enabled && p.distributionStatus === "retired") ||
          !Array.isArray(p.domains) || !p.domains.length || p.domains.length > 16 ||
          !p.domains.every(d => typeof d === "string" && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) || new Set(p.domains).size !== p.domains.length ||
          !p.defaultParams || Array.isArray(p.defaultParams) || typeof p.defaultParams !== "object" ||
          Object.keys(p.defaultParams).length > 64 || Object.entries(p.defaultParams).some(([k,v]) => !/^[A-Za-z0-9_-]{1,64}$/.test(k) || typeof v !== "string" || v.length > 512))
        throw new Error("Invalid provider record");
      ids.add(p.id);
      if (kind === "tmdb") {
        route(p.movieTemplate, p.domains, [p.movieTemplate?.includes("{tmdbId}") ? "tmdbId" : "id"]);
        route(p.tvTemplate, p.domains, [p.tvTemplate?.includes("{tmdbId}") ? "tmdbId" : "id", "season", "episode"]);
        if (!Array.isArray(p.idTypes) || new Set(p.idTypes).size !== p.idTypes.length || !p.idTypes.includes("tmdb") || p.idTypes.some(t => t !== "tmdb" && t !== "imdb")) throw new Error("Invalid ID types");
        if (p.startAt !== undefined && typeof p.startAt !== "boolean") throw new Error("Invalid resume flag");
        if (p.maxStartAt !== undefined && (!Number.isSafeInteger(p.maxStartAt) || p.maxStartAt < 1 || p.maxStartAt > 86400)) throw new Error("Invalid resume limit");
        if (p.fallbackRoutes && (!Array.isArray(p.fallbackRoutes) || p.fallbackRoutes.length > 5)) throw new Error("Invalid mirrors");
        for (const mirror of p.fallbackRoutes ?? []) {
          route(mirror.movieTemplate, p.domains, [mirror.movieTemplate.includes("{tmdbId}") ? "tmdbId" : "id"]);
          route(mirror.tvTemplate, p.domains, [mirror.tvTemplate.includes("{tmdbId}") ? "tmdbId" : "id", "season", "episode"]);
        }
      } else route(p.template, p.domains, p.enabled ? ["anilistId","episode"] : ["anilistId"]);
    }
    if (!defaults.length || new Set(defaults).size !== defaults.length || defaults.some(id => !rows.some(p => p.id === id && p.enabled)))
      throw new Error("Invalid default providers");
  }
  if (!r.anime.some(p => p.enabled && p.template?.includes("{season}"))) throw new Error("No season-aware anime provider");
  return r;
}

export const PROVIDER_REGISTRY = validateProviderRegistry(rawRegistry);
