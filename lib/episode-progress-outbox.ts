import { profileCacheKey } from "./profile-cache-key";
import { episodeProgressKey, shouldWriteEpisodeProgress, type EpisodeProgressRecord } from "./episode-progress";

type OutboxStorage = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;
type Pending = { key: string; record: EpisodeProgressRecord; raw: string };
const prefixFor = (uid: string, profileId: string) => {
  const base = profileCacheKey("episode-outbox", uid, profileId);
  return base ? base + ":" : null;
};

function parsePending(key: string, raw: string, prefix: string): Pending | null {
  try {
    const record = JSON.parse(raw) as EpisodeProgressRecord;
    if (!record || !["tv", "anime"].includes(record.media_type)) return null;
    const id = record.media_type === "anime" ? record.anilistId : record.tmdbId;
    if (!id || !Number.isSafeInteger(id) || id < 1 ||
      !Number.isSafeInteger(record.season) || record.season < 1 ||
      !Number.isSafeInteger(record.episode) || record.episode < 1 ||
      !Number.isFinite(record.progress_percent) || record.progress_percent < 0 || record.progress_percent > 100 ||
      !Number.isFinite(record.current_time_sec) || record.current_time_sec < 0 ||
      (record.duration_sec != null && (!Number.isFinite(record.duration_sec) || record.duration_sec < 0)) ||
      typeof record.completed !== "boolean" || !shouldWriteEpisodeProgress(record, null)) return null;
    const expected = episodeProgressKey(record.media_type, id, record.season, record.episode);
    if (key !== prefix + expected) return null;
    return { key: expected, record, raw };
  } catch { return null; }
}

/** Only unacknowledged episode changes are replayed, never ordinary cache records. */
export function createEpisodeOutbox(storage: OutboxStorage, uid: string, profileId: string) {
  const scopedPrefix = prefixFor(uid, profileId);
  if (!scopedPrefix) throw new Error("Episode outbox requires an account and profile.");
  const prefix: string = scopedPrefix;
  const memory = new Map<string, Pending>();

  function get(key: string): Pending | null {
    let stored: Pending | null = null;
    try {
      const raw = storage.getItem(prefix + key);
      if (raw) stored = parsePending(prefix + key, raw, prefix);
    } catch { /* memory fallback */ }
    const fallback = memory.get(key);
    if (!fallback) return stored;
    return !stored || shouldWriteEpisodeProgress(fallback.record, stored.record) ? fallback : stored;
  }

  return {
    enqueue(record: EpisodeProgressRecord): boolean {
      const id = record.media_type === "anime" ? record.anilistId : record.tmdbId;
      if (!id) return false;
      const key = episodeProgressKey(record.media_type, id, record.season, record.episode);
      const raw = JSON.stringify(record);
      const pending = parsePending(prefix + key, raw, prefix);
      if (!pending) return false;
      const previous = get(key);
      if (previous && !shouldWriteEpisodeProgress(record, previous.record)) return true;
      memory.set(key, pending);
      try {
        storage.setItem(prefix + key, raw);
        memory.delete(key);
        return true;
      } catch { return false; }
    },
    list(): Pending[] {
      const keys = new Set(memory.keys());
      try {
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i);
          if (key?.startsWith(prefix)) keys.add(key.slice(prefix.length));
        }
      } catch { /* memory fallback */ }
      return [...keys].map(get).filter((entry): entry is Pending => entry !== null)
        .sort((a, b) => Date.parse(a.record.updated_at) - Date.parse(b.record.updated_at));
    },
    acknowledge(entry: Pending): void {
      // Never acknowledge a newer record that arrived while this write was in flight.
      if (memory.get(entry.key)?.raw === entry.raw) memory.delete(entry.key);
      try {
        if (storage.getItem(prefix + entry.key) === entry.raw) storage.removeItem(prefix + entry.key);
      } catch { /* retry an already accepted record safely */ }
    },
  };
}

export function purgeEpisodeOutbox(storage: OutboxStorage, uid: string, profileId: string): void {
  const prefix = prefixFor(uid, profileId);
  if (!prefix) return;
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  for (const key of keys) storage.removeItem(key);
}
