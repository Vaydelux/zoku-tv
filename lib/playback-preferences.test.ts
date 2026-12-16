import test from "node:test";
import assert from "node:assert/strict";
import { selectedServerStorageKey } from "./playback-preferences";
test("server preference keys isolate accounts, profiles and catalogs", () => {
  const keys = [
    selectedServerStorageKey("a", "p", "tmdb"),
    selectedServerStorageKey("b", "p", "tmdb"),
    selectedServerStorageKey("a", "q", "tmdb"),
    selectedServerStorageKey("a", "p", "anime"),
    selectedServerStorageKey("a,p", "q", "tmdb"),
    selectedServerStorageKey("a", "p,q", "tmdb"),
  ];
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(selectedServerStorageKey(null, "p", "tmdb"), null);
  assert.equal(selectedServerStorageKey("a", null, "anime"), null);
});
