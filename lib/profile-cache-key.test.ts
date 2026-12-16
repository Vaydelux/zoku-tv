import test from "node:test";
import assert from "node:assert/strict";
import { profileCacheKey } from "./profile-cache-key";
test("configuration cache keys require both identities and distinguish account, profile and kind", () => {
  assert.equal(profileCacheKey("collections", null, "p"), null);
  assert.equal(profileCacheKey("collections", "u", null), null);
  const keys = [profileCacheKey("collections","u","p"), profileCacheKey("collections","v","p"),
    profileCacheKey("collections","u","q"), profileCacheKey("server-config","u","p"),
    profileCacheKey("collections","u,p","q"), profileCacheKey("collections","u","p,q")];
  assert.equal(new Set(keys).size, keys.length);
});
