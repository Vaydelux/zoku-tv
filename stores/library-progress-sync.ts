import { applyLibraryProgressMutation, applyPairedLibraryProgress } from "@/lib/firebase";
import { createProgressJournal, overlayProgressMutations, progressRowKey, progressTime, type ProgressMutation, type ProgressRow, type ProgressSection } from "@/lib/library-progress-journal";
import { useSessionStore } from "./session.store";
import { captureProfileScope, profileScopeKey } from "./profile-scope";

type Journal = ReturnType<typeof createProgressJournal>;
const controllers = new Map<ProgressSection,{scope:string;journal:Journal;stage:(op:ProgressMutation)=>Promise<void>;refresh:()=>void;confirm:(op:ProgressMutation,row:ProgressRow|null)=>void}>();
function storage() {
  try { return window.localStorage; } catch {
    return {length:0,key:()=>null,getItem:()=>null,setItem:()=>{throw Error("Storage unavailable")},removeItem:()=>{}};
  }
}
export function hasPendingLibraryProgress(uid:string,profile:string) {
  const scope=JSON.stringify([uid,profile]);
  return (["continueWatching","watchHistory"] as const).some(section=>{
    const current=controllers.get(section);
    return (current?.scope===scope ? current.journal : createProgressJournal(storage(),uid,profile,section)).list().length>0;
  });
}
export async function stageLibraryProgress(section:ProgressSection,op:ProgressMutation) {
  const session=useSessionStore.getState();
  if(!session.user||!session.currentProfile||!captureProfileScope()())return;
  const scope=profileScopeKey(session);
  const current=controllers.get(section);
  if(current && current.scope===scope){await current.stage(op);return;}
  const journal=createProgressJournal(storage(),session.user.uid,session.currentProfile.id,section);
  if(!journal.stage(op))console.warn("Progress write not durable before initialization");
}
export function createLibraryProgressSync(section:ProgressSection, uid:string, profile:string, initial:ProgressRow[], limit:number, publish:(rows:ProgressRow[])=>void) {
  const scope=JSON.stringify([uid,profile]);
  const scopeCurrent=captureProfileScope();
  const journal=createProgressJournal(storage(),uid,profile,section);
  let disposed=false, running=false, requested=false, retryDelay=5000;
  let timer:ReturnType<typeof setTimeout>|undefined;
  let rows=initial;
  const active=()=>!disposed&&scopeCurrent();
  const pending=()=>{
    const own=journal.list();
    if(section!=="watchHistory")return own;
    const resume=controllers.get("continueWatching");
    const resumeJournal=resume?.scope===scope?resume.journal:createProgressJournal(storage(),uid,profile,"continueWatching");
    // Apply newest operations last, including a persisted companion after reload.
    return [...own,...resumeJournal.list().flatMap(op=>op.companion?[op.companion]:[])].sort((a,b)=>progressTime(a.at)-progressTime(b.at));
  };
  const emit=()=>{if(active())publish(overlayProgressMutations(rows,pending(),limit));};
  const historyController=()=>{
    const controller=controllers.get("watchHistory");
    return controller?.scope===scope?controller:null;
  };
  const confirm=(op:ProgressMutation,confirmed:ProgressRow|null)=>{
    const observed=rows.find(row=>progressRowKey(row)===op.key);
    if(!observed||progressTime(observed.last_watched_at)<=Math.max(progressTime(op.at),confirmed?progressTime(confirmed.last_watched_at):0)){
      rows=rows.filter(row=>progressRowKey(row)!==op.key);
      if(confirmed)rows.push(confirmed);
    }
  };
  const schedule=(delay:number)=>{
    if(!active()||timer!==undefined)return;
    timer=setTimeout(()=>{timer=undefined;void drain();},delay);
  };
  const drain=async()=>{
    if(!active()||(typeof navigator!=="undefined"&&!navigator.onLine))return;
    if(running){requested=true;return;}
    if(timer!==undefined){clearTimeout(timer);timer=undefined;}
    running=true;
    let failed=false;
    try{
      for(const op of journal.list().slice(0,8)){
        if(!active())break;
        try{
          if(section==="continueWatching"&&op.companion){
            const confirmed=await applyPairedLibraryProgress(uid,profile,op,active);
            if(!active())break;
            confirm(op,confirmed.resume);
            historyController()?.confirm(op.companion,confirmed.history);
          }else{
            const confirmed=await applyLibraryProgressMutation(uid,profile,section,op,active);
            if(!active())break;
            confirm(op,confirmed);
          }
          journal.ack(op);
          emit();
          if(section==="continueWatching")historyController()?.refresh();
        }catch(error){console.warn("Library progress sync deferred",error);failed=true;break;}
      }
    }finally{
      running=false;
      if(active()){
        if(failed){schedule(retryDelay);retryDelay=Math.min(60000,retryDelay*2);}
        else {retryDelay=5000;if(requested||journal.list().length)schedule(1000);}
      }
      requested=false;
    }
  };
  const controller={scope,journal,refresh:emit,confirm,stage:async(op:ProgressMutation)=>{
    if(!active())return;
    // A manual resume-only removal supersedes the paired resume operation but
    // must not discard its independently meaningful pending history change.
    const old=section==="continueWatching"&&!op.companion?journal.list().find(entry=>entry.key===op.key):undefined;
    if(old?.companion){
      const history=historyController();
      if(history)void history.stage(old.companion);
      else createProgressJournal(storage(),uid,profile,"watchHistory").stage(old.companion);
    }
    if(!journal.stage(op))console.warn("Library progress pending write is memory-only");
    emit();
    if(section==="continueWatching")historyController()?.refresh();
    // Respect a scheduled retry after network failure instead of immediately hammering the backend.
    if(timer===undefined)await drain();
  }};
  controllers.set(section,controller);
  const online=()=>{if(timer!==undefined){clearTimeout(timer);timer=undefined;}void drain();};
  if(typeof window!=="undefined")window.addEventListener("online",online);
  emit();void drain();
  return {
    observe(next:ProgressRow[],fromCache:boolean){
      if(!active())return;
      // Cached query absence is not a confirmed remote deletion. Authoritative snapshots replace the base.
      if(fromCache){
        const byKey=new Map(rows.map(row=>[progressRowKey(row),row]));
        for(const row of next){const previous=byKey.get(progressRowKey(row));if(!previous||progressTime(row.last_watched_at)>=progressTime(previous.last_watched_at))byKey.set(progressRowKey(row),row);}
        rows=[...byKey.values()];
      }else rows=next;
      emit();
    },
    dispose(){
      disposed=true;
      if(controllers.get(section)===controller)controllers.delete(section);
      if(timer!==undefined)clearTimeout(timer);
      if(typeof window!=="undefined")window.removeEventListener("online",online);
    }
  };
}
