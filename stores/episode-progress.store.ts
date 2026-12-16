import { create } from "zustand";
import {
  saveEpisodeProgressIfNewer,
  getCollectionRef,
  getDocRef,
  listenToCollection,
} from "@/lib/firebase";
import {
  episodeProgressKey,
  mergeEpisodeProgress,
  readLocalEpisodeProgress,
  resetEpisodeProgressRecord,
  upsertEpisodeProgressRecord,
  writeLocalEpisodeProgress,
  type EpisodeProgressRecord,
  type EpisodeProgressUpsertInput,
} from "@/lib/episode-progress";
import { useSessionStore } from "./session.store";
import { captureProfileScope, profileScopeKey } from "./profile-scope";
import { createProgressWriteWindow } from "@/lib/progress-write-window";
import { RECORD_DEBOUNCE_MS } from "@/lib/continue-watching";
import { createEpisodeOutbox } from "@/lib/episode-progress-outbox";

type EpisodeOutbox = ReturnType<typeof createEpisodeOutbox>;
let activeRetry: { scope: string; outbox: EpisodeOutbox; drain: () => Promise<void> } | null = null;
const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    key: (index: number) => [...data.keys()][index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (_key: string, _value: string) => { throw new Error("Durable storage unavailable"); },
    removeItem: (key: string) => { data.delete(key); },
  };
};
function storageForOutbox() {
  try { return window.localStorage; } catch { return memoryStorage(); }
}


const episodeWrites = createProgressWriteWindow<EpisodeProgressRecord>(RECORD_DEBOUNCE_MS);
useSessionStore.subscribe((next, previous) => {
  if (profileScopeKey(next) !== profileScopeKey(previous)) {
    episodeWrites.clear();
    activeRetry = null;
  }
});

export interface EpisodeProgressState {
  records: Record<string, EpisodeProgressRecord>;
  initEpisodeProgress: () => () => void;
  getProgress: (
    media_type: "tv" | "anime",
    id: number,
    season: number,
    episode: number
  ) => EpisodeProgressRecord | null;
  getProgressPercent: (
    media_type: "tv" | "anime",
    id: number,
    season: number,
    episode: number
  ) => number;
  isEpisodeCompleted: (
    media_type: "tv" | "anime",
    id: number,
    season: number,
    episode: number
  ) => boolean;
  recordEpisodeProgress: (input: EpisodeProgressUpsertInput) => Promise<void>;
  resetEpisodeProgress: (
    media_type: "tv" | "anime",
    id: number,
    season: number,
    episode: number
  ) => Promise<void>;
}

export const useEpisodeProgressStore = create<EpisodeProgressState>((set, get) => ({
  records: {},

  initEpisodeProgress: () => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;

    if (!user || !profile) {
      set({ records: {} });
      return () => {};
    }

    const profileId = profile.id;
    const colPath = `users/${user.uid}/profiles/${profileId}/episodeProgress`;
    const localRecords = readLocalEpisodeProgress(profileId, user.uid);
    set({ records: localRecords });

    const colRef = getCollectionRef(colPath);
    const scope = profileScopeKey(session)!;
    const scopeCurrent = captureProfileScope();
    let disposed = false;
    const isCurrent = () => !disposed && scopeCurrent();
    const outbox = createEpisodeOutbox(storageForOutbox(), user.uid, profileId);
    let running = false;
    let retryRequested = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let failureDelay = 5_000;
    const scheduleRetry = (delay: number) => {
      if (!isCurrent() || retryTimer !== undefined) return;
      retryTimer = setTimeout(() => { retryTimer = undefined; void drain(); }, delay);
    };
    const drain = async () => {
      if (!isCurrent() || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
      if (running) { retryRequested = true; return; }
      running = true;
      let failed = false;
      try {
        for (const entry of outbox.list().slice(0, 8)) {
          if (!isCurrent()) break;
          try {
            // False with a valid scope means the server already has this event or a newer one.
            await saveEpisodeProgressIfNewer(getDocRef(colPath, entry.key), entry.record, isCurrent);
            if (!isCurrent()) break;
            outbox.acknowledge(entry);
          } catch (error) {
            console.warn("Episode sync deferred; pending record retained", error);
            failed = true;
            break;
          }
        }
      } finally {
        running = false;
        if (isCurrent()) {
          if (failed) {
            scheduleRetry(failureDelay);
            failureDelay = Math.min(60_000, failureDelay * 2);
          } else {
            failureDelay = 5_000;
            if (retryRequested || outbox.list().length) scheduleRetry(1_000);
          }
        }
        retryRequested = false;
      }
    };
    const onOnline = () => {
      if (retryTimer !== undefined) { clearTimeout(retryTimer); retryTimer = undefined; }
      void drain();
    };
    activeRetry = { scope, outbox, drain };
    if (typeof window !== "undefined") window.addEventListener("online", onOnline);
    const unsubscribe = listenToCollection(colRef, (snapshot) => {
      if (!isCurrent()) return;
      const cloudRecords: EpisodeProgressRecord[] = [];
      snapshot.forEach((docSnap: { data: () => EpisodeProgressRecord }) => {
        cloudRecords.push(docSnap.data() as EpisodeProgressRecord);
      });

      const currentLocal = readLocalEpisodeProgress(profileId, user.uid);
      const merged = mergeEpisodeProgress(currentLocal, cloudRecords);
      set({ records: merged });
      writeLocalEpisodeProgress(profileId, merged, user.uid);
    });

    void drain();
    return () => {
      disposed = true;
      if (activeRetry?.outbox === outbox) activeRetry = null;
      if (retryTimer !== undefined) clearTimeout(retryTimer);
      if (typeof window !== "undefined") window.removeEventListener("online", onOnline);
      unsubscribe();
    };
  },

  getProgress: (media_type, id, season, episode) => {
    const key = episodeProgressKey(media_type, id, season, episode);
    return get().records[key] ?? null;
  },

  getProgressPercent: (media_type, id, season, episode) => {
    const rec = get().getProgress(media_type, id, season, episode);
    return rec ? rec.progress_percent : 0;
  },

  isEpisodeCompleted: (media_type, id, season, episode) => {
    const rec = get().getProgress(media_type, id, season, episode);
    return Boolean(rec?.completed);
  },

  recordEpisodeProgress: async (input) => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;
    if (!user || !profile) return;

    const isCurrent = captureProfileScope();
    if (!isCurrent()) return;
    const res = upsertEpisodeProgressRecord(get().records, input);
    if (!res) return;

    const { key, record, records } = res;
    const wasCompleted = get().records[key]?.completed === true;
    set({ records });
    writeLocalEpisodeProgress(profile.id, records, user.uid);

    const retry = activeRetry?.scope === profileScopeKey(session) ? activeRetry : null;
    if (retry) {
      if (!retry.outbox.enqueue(record)) console.warn("Episode pending write is memory-only; durable storage unavailable");
    }
    const save = async (value: EpisodeProgressRecord) => {
      if (!isCurrent()) return;
      if (retry) { await retry.drain(); return; }
      // Rare initialization window: still stage the event for the next profile initialization.
      const outbox = createEpisodeOutbox(storageForOutbox(), user.uid, profile.id);
      if (!outbox.enqueue(value)) console.warn("Episode pending write could not be durably staged");
      const pending = outbox.list().find(entry => entry.key === key);
      if (!pending) return;
      try {
        await saveEpisodeProgressIfNewer(getDocRef(`users/${user.uid}/profiles/${profile.id}/episodeProgress`, key), pending.record, isCurrent);
        if (isCurrent()) outbox.acknowledge(pending);
      } catch (e) { console.error("Failed to persist episode progress; pending record retained", e); }
    };
    // Terminal/reset events are immediate; ordinary progress shares a bounded write window.
    if ((record.completed && !wasCompleted) || (record.progress_percent === 0 && input.completed === false)) {
      episodeWrites.drop(key);
      await save(record);
    } else {
      episodeWrites.push(key, record, value => void save(value), (old, next) =>
        Date.parse(next.updated_at) >= Date.parse(old.updated_at) ? next : old);
    }
  },

  resetEpisodeProgress: async (media_type, id, season, episode) => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;
    if (!user || !profile) return;

    const isCurrent = captureProfileScope();
    if (!isCurrent()) return;
    const res = resetEpisodeProgressRecord(get().records, media_type, id, season, episode);
    episodeWrites.drop(res.key);
    set({ records: res.records });
    writeLocalEpisodeProgress(profile.id, res.records, user.uid);

    try {
      const docRef = getDocRef(
        `users/${user.uid}/profiles/${profile.id}/episodeProgress`,
        res.key
      );
      const retry = activeRetry?.scope === profileScopeKey(session) ? activeRetry : null;
      const outbox = retry?.outbox ?? createEpisodeOutbox(storageForOutbox(), user.uid, profile.id);
      if (!outbox.enqueue(res.record)) console.warn("Episode reset pending write is memory-only");
      if (retry) await retry.drain();
      else {
        const pending = outbox.list().find(entry => entry.key === res.key);
        if (pending) {
          await saveEpisodeProgressIfNewer(docRef, pending.record, isCurrent);
          if (isCurrent()) outbox.acknowledge(pending);
        }
      }
    } catch (e) {
      console.error("Failed to reset episode progress", e);
    }
  },
}));
