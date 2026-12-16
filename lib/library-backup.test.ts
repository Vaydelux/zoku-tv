import test from "node:test";
import assert from "node:assert/strict";
import { importLibraryBackupJson } from "./custom-collections";

const current = { watchlist: [{ media_type: "movie" as const, tmdbId: 1, added_at: "2026-01-01T00:00:00Z" }], collections: [], watchHistory: [] };
const empty = { version: 1, watchlist: [], collections: [], watchHistory: [] };

test("replace rejects incomplete or malformed backup sections", () => {
  for (const backup of [
    { watchlist: [] },
    { ...empty, collections: null },
    { ...empty, watchHistory: [null] },
    { ...empty, watchlist: [{ media_type: "movie", tmdbId: -1 }] },
    { ...empty, version: 2 },
  ]) assert.equal(importLibraryBackupJson(JSON.stringify(backup), current, "replace").ok, false);
});
test("explicit complete empty backup may replace, while merge retains existing items", () => {
  const replace = importLibraryBackupJson(JSON.stringify(empty), current, "replace");
  assert.ok(replace.ok);
  if (replace.ok) assert.equal(replace.watchlist.length, 0);
  const merge = importLibraryBackupJson(JSON.stringify({ watchlist: [] }), current, "merge");
  assert.ok(merge.ok);
  if (merge.ok) assert.equal(merge.watchlist.length, 1);
});
test("malformed history records are rejected rather than treated as empty", () => {
  const bad = importLibraryBackupJson(JSON.stringify({ ...empty, watchHistory: [{ media_type: "movie", tmdbId: 1 }] }), current, "replace");
  assert.equal(bad.ok, false);
});
