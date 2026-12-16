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

const episodeWrites = createProgressWriteWindow<EpisodeProgressRecord>(RECORD_DEBOUNCE_MS);
useSessionStore.subscribe((next, previous) => {
  if (profileScopeKey(next) !== profileScopeKey(previous)) episodeWrites.clear();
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
    const isCurrent = captureProfileScope();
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

    return unsubscribe;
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

    const docRef = getDocRef(`users/${user.uid}/profiles/${profile.id}/episodeProgress`, key);
    const save = async (value: EpisodeProgressRecord) => {
      if (!isCurrent()) return;
      try { await saveEpisodeProgressIfNewer(docRef, value, isCurrent); }
      catch (e) { console.error("Failed to persist episode progress; local cache retained", e); }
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
      await saveEpisodeProgressIfNewer(docRef, res.record, isCurrent);
    } catch (e) {
      console.error("Failed to reset episode progress", e);
    }
  },
}));
