import { profileCacheKey } from "./profile-cache-key";
import type { ContinueWatchingDoc, WatchHistoryDoc } from "./firestore-types";

export type ProgressSection = "continueWatching" | "watchHistory";
export type ProgressRow = ContinueWatchingDoc | WatchHistoryDoc;
export type ProgressMutation = { key: string; at: string; base: string | null; row: ProgressRow | null; companion?: ProgressMutation };
type JournalStorage = Pick<Storage,"length"|"key"|"getItem"|"setItem"|"removeItem">;
const validKey = (key: string) => /^(movie|tv|anime)_[1-9][0-9]*$/.test(key);
export const progressRowKey = (row: ProgressRow) => row.media_type + "_" + (row.media_type === "anime" ? row.anilistId : row.tmdbId);
export function progressTime(value: unknown): number {
  return typeof value === "string" ? Date.parse(value) : NaN;
}
export function validMutation(op: ProgressMutation, section: ProgressSection): boolean {
  if (!op || (op.companion && (section !== "continueWatching" || op.companion.companion ||
      op.companion.key !== op.key || progressTime(op.companion.at) > progressTime(op.at) ||
      !validMutation(op.companion, "watchHistory")))) return false;
  return Boolean(op && validKey(op.key) && Number.isFinite(progressTime(op.at)) &&
    (op.base === null || Number.isFinite(progressTime(op.base))) &&
    (op.row === null || (progressRowKey(op.row) === op.key && op.row.last_watched_at === op.at &&
      typeof op.row.title === "string" && (section !== "watchHistory" ||
      ("completed" in op.row && typeof op.row.completed === "boolean" && Number.isSafeInteger(op.row.watch_count) && op.row.watch_count > 0)))));
}
/** Physical deletions have no server tombstone. A write based on a known prior row
 * cannot recreate a missing document; a genuinely new row may be created. */
export function shouldApplyProgressMutation(op: ProgressMutation, stored: ProgressRow | null): boolean {
  if (!stored) return op.row !== null && op.base === null;
  const remote = progressTime(stored.last_watched_at);
  return !Number.isFinite(remote) || progressTime(op.at) > remote ||
    (op.row === null && progressTime(op.at) === remote);
}
/** A replay that already reached the desired state is satisfied, not a conflict.
 * A genuine conflict in either document prevents both writes. */
export function planProgressPair(resume: ProgressMutation, history: ProgressMutation, storedResume: ProgressRow | null, storedHistory: ProgressRow | null) {
  const satisfied = (op: ProgressMutation, stored: ProgressRow | null) => op.row === null
    ? stored === null
    : stored !== null && Object.entries(op.row).every(([key,value]) =>
        value === undefined || (stored as unknown as Record<string,unknown>)[key] === value);
  const resumeWrite = shouldApplyProgressMutation(resume, storedResume);
  const historyWrite = shouldApplyProgressMutation(history, storedHistory);
  const accepted = (resumeWrite || satisfied(resume,storedResume)) && (historyWrite || satisfied(history,storedHistory));
  return { accepted, resumeWrite:accepted && resumeWrite, historyWrite:accepted && historyWrite };
}
export function overlayProgressMutations(rows: ProgressRow[], pending: ProgressMutation[], limit: number): ProgressRow[] {
  const map = new Map(rows.map(row => [progressRowKey(row), row]));
  for (const op of pending) {
    const stored = map.get(op.key);
    if (stored && progressTime(stored.last_watched_at) > progressTime(op.at)) continue;
    if (op.row === null) map.delete(op.key);
    else map.set(op.key, op.row);
  }
  return [...map.values()].sort((a,b)=>progressTime(b.last_watched_at)-progressTime(a.last_watched_at)).slice(0,limit);
}
const prefixFor = (uid: string, profile: string, section: ProgressSection) =>
  profileCacheKey("library-progress-outbox",uid,profile) + ":" + section + ":";
export function createProgressJournal(storage: JournalStorage, uid: string, profile: string, section: ProgressSection) {
  if (!uid || !profile) throw Error("Progress journal requires ownership");
  const prefix = prefixFor(uid,profile,section);
  const memory = new Map<string,string>();
  function read(key: string): ProgressMutation | null {
    let raw: string | null = null;
    try { raw = storage.getItem(prefix+key); } catch { /* storage optional */ }
    const parse = (value: string | null | undefined) => {
      try { const op = JSON.parse(value ?? "null") as ProgressMutation; return validMutation(op,section) && op.key===key ? op : null; } catch { return null; }
    };
    const saved = parse(raw), fallback = parse(memory.get(key));
    return fallback && (!saved || progressTime(fallback.at)>=progressTime(saved.at)) ? fallback : saved;
  }
  return {
    stage(op: ProgressMutation): boolean {
      if (!validMutation(op,section)) throw Error("Invalid progress mutation");
      const old = read(op.key);
      if (old && progressTime(old.at)>progressTime(op.at)) return true;
      // Preserve the initial baseline for a chain of uncommitted upserts.
      // A deliberate new watch after a pending deletion may create a fresh row.
      const next: ProgressMutation = old && old.row && op.row ? {...op,base:old.base} : {...op};
      if (old?.companion && next.companion && old.companion.row && next.companion.row) {
        next.companion = {...next.companion,base:old.companion.base};
      }
      const raw = JSON.stringify(next);
      memory.set(op.key,raw);
      try { storage.setItem(prefix+op.key,raw); memory.delete(op.key); return true; }
      catch { return false; }
    },
    list(): ProgressMutation[] {
      const keys=new Set(memory.keys());
      try { for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(prefix))keys.add(key.slice(prefix.length));} } catch { /* storage optional */ }
      return [...keys].map(read).filter((op):op is ProgressMutation=>op!==null).sort((a,b)=>progressTime(a.at)-progressTime(b.at));
    },
    ack(op: ProgressMutation) {
      const raw=JSON.stringify(op);
      if(memory.get(op.key)===raw) memory.delete(op.key);
      try { if(storage.getItem(prefix+op.key)===raw) storage.removeItem(prefix+op.key); } catch { /* safe replay */ }
    }
  };
}
export function purgeProgressJournal(storage: JournalStorage, uid: string, profile: string) {
  const keys:string[]=[];
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(key && (["continueWatching","watchHistory"] as const).some(section=>key.startsWith(prefixFor(uid,profile,section))))keys.push(key);
  }
  keys.forEach(key=>storage.removeItem(key));
}
