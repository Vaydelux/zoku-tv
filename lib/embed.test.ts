import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  EMBED_SERVER_CATALOG,
  groupEmbedServers,
  getEmbedUrl,
  getEmbedCandidates,
} from "./embed";
import {
  ANIME_EMBED_SERVER_CATALOG,
  DEFAULT_ANIME_SERVER_ID,
  groupAnimeEmbedServers,
  getAnimeServerById,
  getAnimeEmbedUrl,
} from "./anime-embed";

describe("External Player Embed URLs & Server Catalog (Immutable Contract)", () => {
  it("omits retired providers and exposes only valid HTTPS templates with declared hostnames", () => {
    const ids = new Set(EMBED_SERVER_CATALOG.map(s => s.id));
    assert.equal(ids.has("vidsrc-xyz"), false, "Unresolvable VidSrc Pro endpoint must remain retired");
    assert.equal(ids.has("superembed-vip"), false, "Non-executable PHP player must remain retired");
    for (const server of EMBED_SERVER_CATALOG) {
      for (const template of [server.movieTemplate, server.tvTemplate]) {
        const url = new URL(template);
        assert.equal(url.protocol, "https:", server.id + " must use HTTPS");
        assert.ok(server.domains.includes(url.hostname),
          server.id + " must declare active template hostname " + url.hostname);
      }
    }
    for (const server of ANIME_EMBED_SERVER_CATALOG) {
      const url = new URL(server.template);
      assert.equal(url.protocol, "https:");
      assert.ok(server.domains.includes(url.hostname), "Anime host mismatch: " + server.id);
    }
  });

  it("preserves provider identity and uses migrated primary hosts", () => {
    const expected = [
      ["vidfast", "player.vidfast.vc"],
      ["mapple", "mapple.fun"],
      ["framextv", "framextv.fun"],
      ["vidrock", "vidrock.net"],
      ["vidsrc", "vidsrc.sh"],
    ];
    for (const [id, host] of expected) {
      const matches = EMBED_SERVER_CATALOG.filter((s) => s.id === id);
      assert.equal(matches.length, 1);
      assert.equal(new URL(getEmbedUrl(matches[0], "movie", 12345)).hostname, host);
      assert.equal(new URL(getEmbedUrl(matches[0], "tv", 12345, 2, 3)).hostname, host);
    }
  });

  it("generates ordered mirrors without duplicates and preserves exact episode and parameters", () => {
    const vidsrc = EMBED_SERVER_CATALOG.find((s) => s.id === "vidsrc")!;
    assert.deepEqual(getEmbedCandidates(vidsrc, "tv", 12345, 2, 3), [
      "https://vidsrc.sh/embed/tv/12345/2/3",
      "https://vidsrc2.ru/embed/tv/12345/2/3",
      "https://vidsrc.ir/embed/tv/12345/2/3",
    ]);
    const fast = EMBED_SERVER_CATALOG.find((s) => s.id === "vidfast")!;
    const fastCandidates = getEmbedCandidates(fast, "movie", 12345, undefined, undefined, { startAtSec: 90 });
    assert.equal(new Set(fastCandidates).size, fastCandidates.length);
    assert.deepEqual(fastCandidates.map((candidate) => new URL(candidate).hostname), ["player.vidfast.vc", "vidfast.vc"]);
    for (const candidate of fastCandidates) {
      assert.equal(new URL(candidate).searchParams.get("startAt"), "90");
      assert.equal(new URL(candidate).searchParams.get("autoPlay"), "true");
    }
  });

  it("groups TMDB movie/TV servers into new and default categories without losing servers", () => {
    const { newServers, defaultServers } = groupEmbedServers(EMBED_SERVER_CATALOG);
    assert.ok(newServers.length > 0);
    assert.ok(defaultServers.length > 0);
    assert.equal(newServers.length + defaultServers.length, EMBED_SERVER_CATALOG.length);
  });

  it("constructs exact unmodified movie embed URLs with default params and startAt when supported", () => {
    const vidsrc = EMBED_SERVER_CATALOG.find((s) => s.id === "vidsrc")!;
    assert.equal(
      getEmbedUrl(vidsrc, "movie", 693134),
      "https://vidsrc.sh/embed/movie/693134"
    );

    const vidfast = EMBED_SERVER_CATALOG.find((s) => s.id === "vidfast")!;
    assert.equal(
      getEmbedUrl(vidfast, "movie", 693134, undefined, undefined, { startAtSec: 125.8 }),
      "https://player.vidfast.vc/movie/693134?autoPlay=true&startAt=125"
    );
  });

  it("constructs exact unmodified TV episode embed URLs across path and query-based servers", () => {
    const vidsrc = EMBED_SERVER_CATALOG.find((s) => s.id === "vidsrc")!;
    assert.equal(
      getEmbedUrl(vidsrc, "tv", 95396, 1, 4),
      "https://vidsrc.sh/embed/tv/95396/1/4"
    );

    const twoEmbed = EMBED_SERVER_CATALOG.find((s) => s.id === "2embed")!;
    assert.equal(
      getEmbedUrl(twoEmbed, "tv", 95396, 2, 5),
      "https://www.2embed.cc/embedtv/95396?s=2&e=5"
    );
  });

  it("constructs the newly registered movie and television routes without placeholder options", () => {
    const expected = [
      ["anthra", "https://player.anthra.to/movie/12345?autoplay=1&color=F0F1F3", "https://player.anthra.to/tv/12345/2/3?autoplay=1&color=F0F1F3"],
      ["streamflix", "https://embed.streamflix.one/embed/movie/12345", "https://embed.streamflix.one/embed/tv/12345/2/3"],
      ["vidcine", "https://player.vidcine.net/embed/movie/12345", "https://player.vidcine.net/embed/tv/12345/2/3"],
      ["vidgold", "https://player.vidgold.net/embed/movie/12345", "https://player.vidgold.net/embed/tv/12345/2/3"],
      ["zoryvax", "https://zoryva.me/embed/movie/12345?color=%23ff0a43", "https://zoryva.me/embed/tv/12345/2/3?color=%23ff0a43"],
    ];
    for (const [id, movie, tv] of expected) {
      const matches = EMBED_SERVER_CATALOG.filter((s) => s.id === id);
      assert.equal(matches.length, 1);
      assert.equal(getEmbedUrl(matches[0], "movie", 12345), movie);
      assert.equal(getEmbedUrl(matches[0], "tv", 12345, 2, 3), tv);
    }
  });

  it("constructs the newly registered anime episode routes", () => {
    const expected = [
      ["anisrc", "https://anisrc.ru/embed/anime/12345/3"],
      ["anthra", "https://player.anthra.to/anime/12345/3?autoplay=1&color=F0F1F3"],
      ["tryembed", "https://tryembed.us.cc/embed/anime/12345/3/sub"],
    ];
    for (const [id, url] of expected) {
      const matches = ANIME_EMBED_SERVER_CATALOG.filter((s) => s.id === id);
      assert.equal(matches.length, 1);
      assert.equal(getAnimeEmbedUrl(matches[0], 12345, 2, 3), url);
    }
  });

  it("groups anime embed servers and constructs exact anime embed URLs", () => {
    const { newServers, defaultServers } = groupAnimeEmbedServers(ANIME_EMBED_SERVER_CATALOG);
    assert.equal(
      newServers.length + defaultServers.length,
      ANIME_EMBED_SERVER_CATALOG.length
    );

    const defaultServer = getAnimeServerById(DEFAULT_ANIME_SERVER_ID);
    assert.equal(defaultServer.id, "embed-heaven");
    assert.equal(
      getAnimeEmbedUrl(defaultServer, 16498, 1, 4),
      "https://player.embedheaven.st/anime/16498/4"
    );
    assert.equal(
      getAnimeEmbedUrl(16498, 1, 4),
      "https://player.embedheaven.st/anime/16498/4"
    );
  });
});

