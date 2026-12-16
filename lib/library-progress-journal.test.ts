import test from "node:test";
import assert from "node:assert/strict";
import { createProgressJournal, overlayProgressMutations, shouldApplyProgressMutation, planProgressPair, purgeProgressJournal, type ProgressMutation } from "./library-progress-journal";
const row=(at:string)=>({media_type:"movie" as const,tmdbId:1,title:"Movie",last_watched_at:at});
const a="2026-12-17T00:00:00Z",b="2026-12-17T00:01:00Z",c="2026-12-17T00:02:00Z";
const up=(at:string,base:string|null):ProgressMutation=>({key:"movie_1",at,base,row:row(at)});
const del:ProgressMutation={key:"movie_1",at:b,base:a,row:null};
test("stale writes and stale deletes do not override newer records",()=>{
  assert.equal(shouldApplyProgressMutation(up(a,null),row(b)),false);
  assert.equal(shouldApplyProgressMutation(del,row(c)),false);
  assert.equal(shouldApplyProgressMutation(up(b,a),null),false);
  assert.equal(shouldApplyProgressMutation(up(b,null),null),true);
  assert.equal(shouldApplyProgressMutation(del,row(a)),true);
});
test("pending deletion hides old snapshot but not newer watch",()=>{
  assert.equal(overlayProgressMutations([row(a)],[del],20).length,0);
  assert.equal(overlayProgressMutations([row(c)],[del],20)[0].last_watched_at,c);
});
test("journal survives reload and older ack preserves newer deletion",()=>{
  const m=new Map<string,string>(); const s={get length(){return m.size},key:(i:number)=>[...m.keys()][i]??null,getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}};
  const j=createProgressJournal(s,"u","p","continueWatching");
  j.stage(up(a,null));const first=j.list()[0];j.stage(del);j.ack(first);
  const recovered=createProgressJournal(s,"u","p","continueWatching");
  assert.equal(recovered.list()[0].row,null);
  assert.equal(createProgressJournal(s,"other","p","continueWatching").list().length,0);
  const sibling=createProgressJournal(s,"other","p","continueWatching");sibling.stage(up(c,null));
  purgeProgressJournal(s,"u","p");assert.equal(recovered.list().length,0);assert.equal(sibling.list().length,1);
});


test("paired playback rejects either conflict and accepts both compatible writes",()=>{
  const history={...up(b,a),row:{...row(b),completed:false,watch_count:1}};
  const resume=up(b,a);
  assert.deepEqual(planProgressPair(resume,history,row(a),{...row(a),completed:false,watch_count:1}),{accepted:true,resumeWrite:true,historyWrite:true});
  assert.deepEqual(planProgressPair(resume,history,row(a),{...row(c),completed:true,watch_count:1}),{accepted:false,resumeWrite:false,historyWrite:false});
  assert.deepEqual(planProgressPair(del,history,null,{...row(a),completed:false,watch_count:1}),{accepted:true,resumeWrite:false,historyWrite:true});
  assert.equal(planProgressPair(resume,history,resume.row,history.row).accepted,true);
});


test("paired manual deletion never deletes one document when the other has newer progress",()=>{
  const removal:ProgressMutation={...del,companion:{...del}};
  const historyA={...row(a),completed:false,watch_count:1};
  const historyC={...row(c),completed:true,watch_count:1};
  assert.deepEqual(planProgressPair(removal,removal.companion!,row(a),historyA),{accepted:true,resumeWrite:true,historyWrite:true});
  assert.deepEqual(planProgressPair(removal,removal.companion!,row(a),historyC),{accepted:false,resumeWrite:false,historyWrite:false});
  assert.deepEqual(planProgressPair(removal,removal.companion!,null,historyA),{accepted:true,resumeWrite:false,historyWrite:true});
  assert.deepEqual(planProgressPair(removal,removal.companion!,null,null),{accepted:true,resumeWrite:false,historyWrite:false});
});

test("paired manual reset clears resume and writes zero progress together",()=>{
  const historyReset:ProgressMutation={...up(b,a),row:{...row(b),completed:false,watch_count:1,progress_percent:0,current_time_sec:0}};
  const resume:ProgressMutation={...del,companion:historyReset};
  assert.deepEqual(planProgressPair(resume,historyReset,row(a),{...row(a),completed:true,watch_count:1}),{accepted:true,resumeWrite:true,historyWrite:true});
  assert.equal(planProgressPair(resume,historyReset,row(c),{...row(a),completed:true,watch_count:1}).accepted,false);
});
