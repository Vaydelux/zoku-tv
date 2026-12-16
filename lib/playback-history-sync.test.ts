import test from "node:test";
import assert from "node:assert/strict";
import { upsertWatchHistoryEntry, mergeWatchHistory } from "./watch-history";
test("repeated completion is idempotent and next episode does not inherit completion", () => {
  const input = {media_type:"tv" as const,tmdbId:1,season:1,episode:1,title:"Title",completed:true,progress_percent:100};
  const a = upsertWatchHistoryEntry([],input,"2026-12-17T00:00:00Z")!;
  const b = upsertWatchHistoryEntry(a.items,input,"2026-12-17T00:01:00Z")!;
  assert.equal(a.entry.watch_count,b.entry.watch_count);
  const next = upsertWatchHistoryEntry(b.items,{...input,episode:2,completed:undefined,progress_percent:undefined},"2026-12-17T00:02:00Z")!;
  assert.equal(next.entry.completed,false);
  assert.equal(next.entry.progress_percent,0);
  const reset = {...b.entry,completed:false,progress_percent:0,last_watched_at:"2026-12-17T00:03:00Z"};
  assert.equal(mergeWatchHistory([reset],[b.entry])[0].completed,false);
});
test("backup merge can retain more than the 40 item display window", () => {
  const rows = Array.from({length:65},(_,i)=>({media_type:"movie" as const,tmdbId:i+1,title:"Title "+i,last_watched_at:new Date(Date.UTC(2026,11,17,0,i)).toISOString(),progress_percent:100,completed:true,watch_count:1}));
  assert.equal(mergeWatchHistory([],rows).length,40);
  assert.equal(mergeWatchHistory([],rows,[],Infinity).length,65);
});
