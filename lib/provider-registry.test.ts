import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PROVIDER_REGISTRY, validateProviderRegistry } from "./provider-registry";
import { EMBED_SERVER_CATALOG, getEmbedUrl } from "./embed";
import { ANIME_EMBED_SERVER_CATALOG } from "./anime-embed";

describe("Canonical provider registry", () => {
  it("preserves the 1Embed ID and uses the owner-supplied replacement routes", () => {
    const providers = EMBED_SERVER_CATALOG.filter(p => p.id === "1embed");
    assert.equal(providers.length, 1);
    assert.equal(getEmbedUrl(providers[0], "movie", 550), "https://1embed.lol/movie/550");
    assert.equal(getEmbedUrl(providers[0], "tv", 1396, 1, 1), "https://1embed.lol/tv/1396/1/1");
  });
  it("keeps one VidCore identity and applies the migrated host and route shape", () => {
    const providers = EMBED_SERVER_CATALOG.filter(p => p.id === "vidcore");
    assert.equal(providers.length, 1);
    assert.equal(getEmbedUrl(providers[0], "movie", 42), "https://vidcore.io/movie/42");
    assert.equal(getEmbedUrl(providers[0], "tv", 42, 0, 3), "https://vidcore.io/tv/42/0/3");
  });
  it("exposes only enabled provider records", () => {
    assert.deepEqual(EMBED_SERVER_CATALOG.map(p => p.id), PROVIDER_REGISTRY.tmdb.filter(p => p.enabled).map(p => p.id));
    assert.deepEqual(ANIME_EMBED_SERVER_CATALOG.map(p => p.id), PROVIDER_REGISTRY.anime.filter(p => p.enabled).map(p => p.id));
    assert.ok(ANIME_EMBED_SERVER_CATALOG.every(p => p.template.includes("{episode}")));
  });
  it("preserves season zero and bounded resume", () => {
    const z = EMBED_SERVER_CATALOG.find(p => p.id === "zoryvax")!;
    assert.equal(getEmbedUrl(z, "tv", 42, 0, 3, { startAtSec: 200000 }), "https://zoryva.me/embed/tv/42/0/3?color=%23ff0a43&startAt=86400");
  });
  it("rejects duplicate ids, unknown authorities and missing episode selectors", () => {
    const clone = () => JSON.parse(JSON.stringify(PROVIDER_REGISTRY));
    const a = clone(); a.tmdb.push(a.tmdb[0]); assert.throws(() => validateProviderRegistry(a));
    const b = clone(); b.tmdb[0].movieTemplate = "https://{id}.example.org/movie/{id}"; assert.throws(() => validateProviderRegistry(b));
    const c = clone(); c.anime[0].template = "https://embed.filmu.in/anime/{anilistId}"; assert.throws(() => validateProviderRegistry(c));
  });
});
