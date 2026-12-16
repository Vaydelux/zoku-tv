import test from "node:test";
import assert from "node:assert/strict";
import { profileCacheKey } from "./profile-cache-key";
test("all playback cache types require account and profile ownership", () => {
  const kinds = ["continue-watching", "watch-history", "episode-progress"] as const;
  const keys = kinds.flatMap(kind => [
    profileCacheKey(kind, "a", "p"), profileCacheKey(kind, "b", "p"), profileCacheKey(kind, "a", "q")
  ]);
  assert.equal(new Set(keys).size, 9);
  for (const kind of kinds) {
    assert.equal(profileCacheKey(kind, null, "p"), null);
    assert.equal(profileCacheKey(kind, "a", null), null);
  }
});
