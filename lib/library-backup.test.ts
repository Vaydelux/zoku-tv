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


test("backup restoration retains structurally valid history even if it resembles legacy seeded data", () => {
  const rows = [
    {media_type:"movie",tmdbId:1,title:"Real watch",last_watched_at:"2026-12-17T00:00:01Z",progress_percent:64,current_time_sec:2840,duration_sec:4400,completed:false,watch_count:1},
    {media_type:"movie",tmdbId:2,title:"Second watch",last_watched_at:"2026-12-17T00:30:01Z",progress_percent:100,completed:true,watch_count:1},
  ];
  for (const mode of ["merge","replace"] as const) {
    const result = importLibraryBackupJson(JSON.stringify({...empty,watchHistory:rows}),current,mode);
    assert.ok(result.ok);
    if (result.ok) assert.equal(result.watchHistory.length,2);
  }
});
