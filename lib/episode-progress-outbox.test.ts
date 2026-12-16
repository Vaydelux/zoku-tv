import test from "node:test";
import assert from "node:assert/strict";
import { createEpisodeOutbox, purgeEpisodeOutbox } from "./episode-progress-outbox";
import type { EpisodeProgressRecord } from "./episode-progress";

const storage = () => {
  const map = new Map<string,string>();
  return { get length(){return map.size}, key:(i:number)=>[...map.keys()][i]??null,
    getItem:(k:string)=>map.get(k)??null, setItem:(k:string,v:string)=>{map.set(k,v)}, removeItem:(k:string)=>{map.delete(k)} };
};
const record = (minute: number, progress_percent = 50): EpisodeProgressRecord => ({
  media_type:"tv",tmdbId:1,season:1,episode:1,progress_percent,current_time_sec:0,
  completed:false,updated_at:new Date(Date.UTC(2026,11,17,0,minute)).toISOString()
});
test("pending episode survives reload, stale event cannot replace reset, ack cannot remove a newer write",()=>{
  const s=storage(), a=createEpisodeOutbox(s,"u","p");
  assert.ok(a.enqueue(record(1)));
  const pending=a.list()[0];
  const reload=createEpisodeOutbox(s,"u","p");
  assert.equal(reload.list().length,1);
  assert.ok(reload.enqueue(record(2,0)));
  assert.ok(reload.enqueue(record(0)));
  reload.acknowledge(pending);
  assert.equal(reload.list()[0].record.progress_percent,0);
  reload.acknowledge(reload.list()[0]);
  assert.equal(reload.list().length,0);
});
test("account/profile isolation and exact purge",()=>{
  const s=storage(), a=createEpisodeOutbox(s,"u","p"), b=createEpisodeOutbox(s,"v","p");
  a.enqueue(record(1)); b.enqueue(record(2));
  assert.equal(createEpisodeOutbox(s,"u","q").list().length,0);
  purgeEpisodeOutbox(s,"u","p");
  assert.equal(a.list().length,0); assert.equal(b.list().length,1);
});
test("storage quota failure retains a retryable memory record",()=>{
  const s=storage(); s.setItem=()=>{throw Error("quota")};
  const a=createEpisodeOutbox(s,"u","p");
  assert.equal(a.enqueue(record(1)),false);
  assert.equal(a.list().length,1);
  a.acknowledge(a.list()[0]); assert.equal(a.list().length,0);
});
