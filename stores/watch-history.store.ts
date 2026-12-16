import { create } from "zustand";
import {
  getCollectionRef,
  listenToOrderedCollection,
} from "@/lib/firebase";
import {
  MAX_WATCH_HISTORY_ITEMS,
  buildRewatchUrl,
  clearLocalWatchHistory,
  getWatchHistoryItemId,
  purgeLocalWatchedAndMediaCaches,
  readLocalWatchHistory,
  removeWatchHistoryEntry,
  resetWatchHistoryProgress,
  sanitizeWatchHistoryItems,
  upsertWatchHistoryEntry,
  watchHistoryEntryKey,
  writeLocalWatchHistory,
  type WatchHistoryItem,
  type WatchHistoryUpsertInput,
} from "@/lib/watch-history";
import type { MediaType } from "@/lib/media-types";
import { useSessionStore } from "./session.store";
import { captureProfileScope } from "./profile-scope";
import { useContinueWatchingStore } from "./continue-watching.store";
import { useEpisodeProgressStore } from "./episode-progress.store";
import { useDynamicIslandStore } from "./ui.store";
import { createLibraryProgressSync, stageLibraryProgress } from "./library-progress-sync";

export interface WatchHistoryState {
  items: WatchHistoryItem[];
  initWatchHistory: () => () => void;
  getEntry: (media_type: MediaType, id: number) => WatchHistoryItem | undefined;
  hasEntry: (media_type: MediaType, id: number) => boolean;
  isCompleted: (media_type: MediaType, id: number) => boolean;
  recordHistory: (input: WatchHistoryUpsertInput) => Promise<void>;
  toggleCompleted: (input: WatchHistoryUpsertInput) => Promise<void>;
  removeItem: (media_type: MediaType, id: number) => Promise<void>;
  clearHistory: (catalogMode?: "tmdb" | "anime") => Promise<void>;
  refreshLocalHistoryCache: () => Promise<{ clearedKeys: number }>;
  watchAgain: (item: WatchHistoryItem) => Promise<string>;
}

export const useWatchHistoryStore = create<WatchHistoryState>((set, get) => ({
  items: [],

  initWatchHistory: () => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;

    if (!user || !profile) {
      set({ items: [] });
      return () => {};
    }

    const profileId = profile.id;

    const colPath = `users/${user.uid}/profiles/${profileId}/watchHistory`;
    const isCurrent = captureProfileScope();
    const localItems = readLocalWatchHistory(profileId, user.uid);
    const sync=createLibraryProgressSync("watchHistory",user.uid,profileId,localItems,MAX_WATCH_HISTORY_ITEMS,rows=>{
      const items=rows as WatchHistoryItem[];
      set({items});writeLocalWatchHistory(profileId,items,user.uid);
    });

    const colRef = getCollectionRef(colPath);
    const unsubscribe = listenToOrderedCollection(
      colRef,
      { orderByField: "last_watched_at", direction: "desc", limitTo: MAX_WATCH_HISTORY_ITEMS, includeMetadataChanges: true },
      (snapshot) => {
        if (!isCurrent()) return;
        const rawCloudItems: WatchHistoryItem[] = [];
        snapshot.forEach((docSnap: { data: () => WatchHistoryItem }) => {
          rawCloudItems.push(docSnap.data() as WatchHistoryItem);
        });

        // Heuristic seed detection is not proof of ownership or fabrication.
        // Never delete persisted documents during a read.
        const { valid: cloudItems } = sanitizeWatchHistoryItems(rawCloudItems);

        sync.observe(cloudItems,Boolean(snapshot.metadata?.fromCache));
      }
    );

    return ()=>{sync.dispose();unsubscribe();};
  },

  getEntry: (media_type, id) => {
    return get().items.find(
      (item) => item.media_type === media_type && getWatchHistoryItemId(item) === id
    );
  },

  hasEntry: (media_type, id) => {
    return get().items.some(
      (item) => item.media_type === media_type && getWatchHistoryItemId(item) === id
    );
  },

  isCompleted: (media_type, id) => {
    const entry = get().items.find(
      (item) => item.media_type === media_type && getWatchHistoryItemId(item) === id
    );
    return Boolean(entry?.completed);
  },

  recordHistory: async (input) => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;
    if (!user || !profile) return;

    const previous = get().items.find(item=>item.media_type===input.media_type&&getWatchHistoryItemId(item)===(input.media_type==="anime"?input.anilistId:input.tmdbId));
    const result = upsertWatchHistoryEntry(get().items, input);
    if (!result) return;

    const { entry, items: nextItems } = result;
    const itemId = getWatchHistoryItemId(entry);
    const key = watchHistoryEntryKey(entry.media_type, itemId);

    set({ items: nextItems });
    writeLocalWatchHistory(profile.id, nextItems, user.uid);

    await stageLibraryProgress("watchHistory",{key,at:entry.last_watched_at,base:previous?.last_watched_at??null,row:entry});
  },

  toggleCompleted: async (input) => {
    const isCurrent = captureProfileScope();
    const {user,currentProfile:profile}=useSessionStore.getState();
    if (!isCurrent() || !user || !profile) return;
    const itemId = input.media_type === "anime" ? input.anilistId : input.tmdbId;
    if (!itemId || !Number.isSafeInteger(itemId) || itemId<=0) return;
    const existing = get().getEntry(input.media_type, itemId);
    const nextCompleted = existing ? !existing.completed : true;
    const now=new Date().toISOString();
    const result=upsertWatchHistoryEntry(get().items,{
      ...input, completed:nextCompleted, progress_percent:nextCompleted?100:0,
      current_time_sec:0,last_watched_at:now
    });
    if(!result)return;
    const key=watchHistoryEntryKey(input.media_type,itemId);
    set({items:result.items});
    writeLocalWatchHistory(profile.id,result.items,user.uid);
    // Both manual completion and reset remove the old resume position.
    await useContinueWatchingStore.getState().removeItem(input.media_type,itemId,{
      key,at:now,base:existing?.last_watched_at??null,row:result.entry
    });
    if (!isCurrent()) return;
    useDynamicIslandStore.getState().pushActivity(
      nextCompleted ? "Marked Watched" : "Marked Unwatched",
      { detail: input.title, tone: nextCompleted ? "success" : "neutral" }
    );
  },

  removeItem: async (media_type, id) => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;
    if (!user || !profile) return;

    const isCurrent = captureProfileScope();
    const currentItems = get().items;
    const nextItems = removeWatchHistoryEntry(currentItems, media_type, id);
    set({ items: nextItems });
    writeLocalWatchHistory(profile.id, nextItems, user.uid);

    const previous=currentItems.find(item=>item.media_type===media_type&&getWatchHistoryItemId(item)===id);
    if(isCurrent())await useContinueWatchingStore.getState().removeItem(media_type,id,{
      key:watchHistoryEntryKey(media_type,id),at:new Date().toISOString(),base:previous?.last_watched_at??null,row:null
    });
  },

  clearHistory: async (catalogMode) => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;
    if (!user || !profile) return;

    const currentItems = get().items;
    const toRemove = catalogMode
      ? currentItems.filter((item) =>
          catalogMode === "anime"
            ? item.media_type === "anime"
            : item.media_type === "movie" || item.media_type === "tv"
        )
      : currentItems;

    const remaining = catalogMode
      ? currentItems.filter((item) =>
          catalogMode === "anime"
            ? item.media_type !== "anime"
            : item.media_type === "anime"
        )
      : [];

    set({ items: remaining });
    if (remaining.length === 0) {
      clearLocalWatchHistory(profile.id, user.uid);
    } else {
      writeLocalWatchHistory(profile.id, remaining, user.uid);
    }

    const isCurrent=captureProfileScope();
    const at=new Date().toISOString();
    for(const entry of toRemove){
      if(!isCurrent())break;
      void stageLibraryProgress("watchHistory",{key:watchHistoryEntryKey(entry.media_type,getWatchHistoryItemId(entry)),at,base:entry.last_watched_at,row:null});
    }
  },

  refreshLocalHistoryCache: async () => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;
    if (!user || !profile || typeof window === "undefined") {
      return { clearedKeys: 0 };
    }

    const removedKeys = purgeLocalWatchedAndMediaCaches(window.localStorage, profile.id);

    if ("caches" in window) {
      try {
        const cacheNames = await window.caches.keys();
        await Promise.all(cacheNames.filter(name => name.startsWith("zoku-tv-")).map((name) => window.caches.delete(name)));
      } catch {
        // Ignore CacheStorage errors
      }
    }

    // Subscriptions own playback reconciliation; refreshing catalog caches must not resurrect history.

    return { clearedKeys: removedKeys.length };
  },

  watchAgain: async (item) => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;
    const targetUrl = buildRewatchUrl(item);

    if (!user || !profile) {
      return targetUrl;
    }

    const isCurrent = captureProfileScope();
    const prior=get().getEntry(item.media_type,getWatchHistoryItemId(item));
    const res = resetWatchHistoryProgress(get().items, item);
    if (!res) return targetUrl;

    const { entry, items: nextItems } = res;
    set({ items: nextItems });
    writeLocalWatchHistory(profile.id, nextItems, user.uid);

    const itemId = getWatchHistoryItemId(entry);
    const key = watchHistoryEntryKey(entry.media_type, itemId);

    const pending=useContinueWatchingStore.getState().removeItem(entry.media_type,itemId,{
      key,at:entry.last_watched_at,base:prior?.last_watched_at??item.last_watched_at,row:entry
    });
    if (!isCurrent()) return targetUrl;

    if (entry.media_type === "tv" || entry.media_type === "anime") {
      void useEpisodeProgressStore.getState().resetEpisodeProgress(
        entry.media_type,
        itemId,
        entry.season ?? 1,
        entry.episode ?? 1
      );
    }

    await pending;

    return targetUrl;
  },
}));
