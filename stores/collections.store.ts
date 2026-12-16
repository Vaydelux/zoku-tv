import { create } from "zustand";
import {
  setDocument,
  getCollectionRef,
  getDocRef,
  listenToCollection,
  deleteDocument,
  commitLibraryBackup,
  readLibraryBackupSnapshot,
} from "@/lib/firebase";
import {
  createCollectionRecord,
  importLibraryBackupJson,
  readLocalCollections,
  sanitizeCustomCollections,
  toggleItemInCollection,
  validateCollectionInput,
  writeLocalCollections,
  type CustomCollection,
  type LibraryBackupSummary,
  MAX_COLLECTIONS_PER_PROFILE,
  isValidMediaKey,
} from "@/lib/custom-collections";
import {
  getWatchHistoryItemId,
  watchHistoryEntryKey,
  writeLocalWatchHistory,
  MAX_WATCH_HISTORY_ITEMS,
} from "@/lib/watch-history";
import { useSessionStore } from "./session.store";
import { captureProfileScope } from "./profile-scope";
import { getWatchlistItemId, watchlistEntryKey } from "@/lib/media-types";
import { useWatchlistStore } from "./watchlist.store";
import { useWatchHistoryStore } from "./watch-history.store";
import { hasPendingLibraryProgress } from "./library-progress-sync";

export interface CustomCollectionsState {
  collections: CustomCollection[];
  hydrated: boolean;
  hydrateLocal: () => void;
  initCollections: () => () => void;
  createCollection: (input: {
    name: string;
    description?: string;
    initialMediaKey?: string;
  }) => Promise<{ ok: true; collection: CustomCollection } | { ok: false; error: string }>;
  renameCollection: (
    collectionId: string,
    input: { name: string; description?: string }
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  deleteCollection: (collectionId: string) => Promise<void>;
  toggleItemInCollection: (collectionId: string, mediaKey: string) => Promise<void>;
  importLibraryJson: (
    rawJson: string,
    mode: "merge" | "replace"
  ) => Promise<{ ok: true; summary: LibraryBackupSummary } | { ok: false; error: string }>;
}

async function persistCollectionDoc(col: CustomCollection): Promise<void> {
  const session = useSessionStore.getState();
  if (!session.user || !session.currentProfile) throw new Error("Select a profile before saving.");
  {
    const docRef = getDocRef(
      `users/${session.user.uid}/profiles/${session.currentProfile.id}/collections`,
      col.id
    );
    await setDocument(docRef, {
      id: col.id,
      name: col.name,
      description: col.description ?? null,
      itemKeys: col.itemKeys,
      createdAt: col.createdAt,
      updatedAt: col.updatedAt,
    });
  }
}

export const useCustomCollectionsStore = create<CustomCollectionsState>((set, get) => ({
  collections: [],
  hydrated: false,

  hydrateLocal: () => {
    const { user, currentProfile } = useSessionStore.getState();
    set({ collections: readLocalCollections(currentProfile?.id, user?.uid), hydrated: true });
  },

  initCollections: () => {
    const session = useSessionStore.getState();
    const user = session.user;
    const profile = session.currentProfile;

    const local = readLocalCollections(profile?.id, user?.uid);
    set({ collections: local, hydrated: true });

    if (!user || !profile) {
      return () => {};
    }

    const colRef = getCollectionRef(
      `users/${user.uid}/profiles/${profile.id}/collections`
    );
    const isCurrent = captureProfileScope();
    return listenToCollection(colRef, (snapshot) => {
      if (!isCurrent()) return;
      const remoteList: unknown[] = [];
      snapshot.forEach((docSnap: any) => {
        remoteList.push(docSnap.data());
      });
      const sanitized = sanitizeCustomCollections(remoteList);
      set({ collections: sanitized, hydrated: true });
      writeLocalCollections(sanitized, profile.id, user.uid);
    });
  },

  createCollection: async (input) => {
    const { user, currentProfile } = useSessionStore.getState();
    const isCurrent = captureProfileScope();
    if (!user || !currentProfile || !isCurrent()) return { ok: false, error: "Select a profile first." };
    const previous = get().collections;
    if (previous.length >= MAX_COLLECTIONS_PER_PROFILE) return { ok: false, error: "Collection limit reached." };
    const res = createCollectionRecord({
      name: input.name, description: input.description,
      itemKeys: input.initialMediaKey ? [input.initialMediaKey] : [],
    });
    if (!res.ok) return res;
    const next = [res.collection, ...previous];
    set({ collections: next });
    try {
      await persistCollectionDoc(res.collection);
      if (!isCurrent()) return { ok: false, error: "Profile changed during save." };
      writeLocalCollections(get().collections, currentProfile.id, user.uid);
      return res;
    } catch (error) {
      if (isCurrent() && get().collections === next) set({ collections: previous });
      console.error("Collection create failed", error);
      return { ok: false, error: "Could not save collection. Check your connection and retry." };
    }
  },

  renameCollection: async (collectionId, input) => {
    const { user, currentProfile } = useSessionStore.getState();
    const isCurrent = captureProfileScope();
    if (!user || !currentProfile || !isCurrent()) return { ok: false, error: "Select a profile first." };
    const previous = get().collections;
    const target = previous.find(c => c.id === collectionId);
    if (!target) return { ok: false, error: "Collection not found." };
    const validated = validateCollectionInput({ name: input.name, description: input.description ?? target.description });
    if (!validated.ok) return validated;
    const updated = { ...target, name: validated.name, description: validated.description, updatedAt: new Date().toISOString() };
    const next = previous.map(c => c.id === collectionId ? updated : c);
    set({ collections: next });
    try {
      await persistCollectionDoc(updated);
      if (!isCurrent()) return { ok: false, error: "Profile changed during save." };
      writeLocalCollections(get().collections, currentProfile.id, user.uid);
      return { ok: true };
    } catch (error) {
      if (isCurrent() && get().collections === next) set({ collections: previous });
      console.error("Collection rename failed", error);
      return { ok: false, error: "Could not rename collection. Check your connection and retry." };
    }
  },

  deleteCollection: async (collectionId) => {
    const { user, currentProfile } = useSessionStore.getState();
    const isCurrent = captureProfileScope();
    if (!user || !currentProfile || !isCurrent()) throw new Error("Select a profile first.");
    const previous = get().collections;
    if (!previous.some(c => c.id === collectionId)) return;
    const next = previous.filter(c => c.id !== collectionId);
    set({ collections: next });
    try {
      await deleteDocument(getDocRef(`users/${user.uid}/profiles/${currentProfile.id}/collections`, collectionId));
      if (!isCurrent()) throw new Error("Profile changed during deletion.");
      writeLocalCollections(get().collections, currentProfile.id, user.uid);
    } catch (error) {
      if (isCurrent() && get().collections === next) set({ collections: previous });
      throw error;
    }
  },

  toggleItemInCollection: async (collectionId, mediaKey) => {
    const { user, currentProfile } = useSessionStore.getState();
    const isCurrent = captureProfileScope();
    if (!user || !currentProfile || !isCurrent()) throw new Error("Select a profile first.");
    if (!isValidMediaKey(mediaKey)) throw new Error("Invalid media item.");
    const previous = get().collections;
    const target = previous.find(c => c.id === collectionId);
    if (!target) throw new Error("Collection not found.");
    const updated = toggleItemInCollection(target, mediaKey);
    const next = previous.map(c => c.id === collectionId ? updated : c);
    set({ collections: next });
    try {
      await persistCollectionDoc(updated);
      if (!isCurrent()) throw new Error("Profile changed during save.");
      writeLocalCollections(get().collections, currentProfile.id, user.uid);
    } catch (error) {
      if (isCurrent() && get().collections === next) set({ collections: previous });
      throw error;
    }
  },

  importLibraryJson: async (rawJson, mode) => {
    const isCurrent = captureProfileScope();
    if (!isCurrent()) return { ok: false, error: "Select a profile before importing a library." };
    const scopeChanged = { ok: false as const, error: "Profile changed during import. Some changes may have been saved to the original profile." };
    const session = useSessionStore.getState();
    if (!session.user || !session.currentProfile) return scopeChanged;
    const { uid } = session.user;
    const profileId = session.currentProfile.id;
    if(hasPendingLibraryProgress(uid,profileId))return {ok:false,error:"Wait for pending playback synchronization before importing a library."};
    // Validate before network reads; use persisted data for merge, not the 40-item UI window.
    const empty = { watchlist: [], collections: [], watchHistory: [] };
    const validated = importLibraryBackupJson(rawJson, empty, mode);
    if (!validated.ok) return validated;
    try {
      const current = mode === "merge" ? await readLibraryBackupSnapshot(uid, profileId, isCurrent) : empty;
      if (!isCurrent()) return scopeChanged;
      const result = mode === "merge" ? importLibraryBackupJson(rawJson, current, mode) : validated;
      if (!result.ok) return result;
      const stable = (value: unknown): string => JSON.stringify(value, (_key, item) =>
        item && typeof item === "object" && !Array.isArray(item)
          ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]))
          : item);
      const changed = <T,>(next: T[], prior: T[], key: (entry: T) => string) => {
        if (mode === "replace") return next;
        const previous = new Map(prior.map(entry => [key(entry), stable(entry)]));
        return next.filter(entry => previous.get(key(entry)) !== stable(entry));
      };
      const watchlistKey = (entry: typeof result.watchlist[number]) => watchlistEntryKey(entry.media_type, getWatchlistItemId(entry));
      const historyKey = (entry: typeof result.watchHistory[number]) => watchHistoryEntryKey(entry.media_type, getWatchHistoryItemId(entry));
      const watchlistChanges = changed(result.watchlist, current.watchlist, watchlistKey);
      const collectionChanges = changed(result.collections, current.collections, entry => entry.id);
      const historyChanges = changed(result.watchHistory, current.watchHistory, historyKey);
      if(hasPendingLibraryProgress(uid,profileId))return {ok:false,error:"Playback changed during import preparation. Retry after synchronization."};
      await commitLibraryBackup(uid, profileId, {
        watchlist: watchlistChanges.map(entry => ({ id: watchlistKey(entry), data: entry })),
        collections: collectionChanges.map(entry => ({ id: entry.id, data: { ...entry, description: entry.description ?? null } })),
        watchHistory: historyChanges.map(entry => ({ id: historyKey(entry), data: entry })),
      }, mode === "replace", isCurrent);
      if (!isCurrent()) return { ok: false, error: "Import committed to the original profile; the active profile has changed." };
      // Merge leaves publication to listeners. Replace explicitly resets the old local
      // history cache, which otherwise merges deleted records back into the UI.
      if (mode === "replace") {
        const history = [...result.watchHistory]
          .sort((a, b) => Date.parse(b.last_watched_at) - Date.parse(a.last_watched_at))
          .slice(0, MAX_WATCH_HISTORY_ITEMS);
        writeLocalWatchHistory(profileId, history, uid);
        useWatchHistoryStore.setState({ items: history });
        useWatchlistStore.setState({ items: result.watchlist });
        writeLocalCollections(result.collections, profileId, uid);
        set({ collections: result.collections });
      }
      return { ok: true, summary: result.summary };
    } catch (error) {
      console.error("Library import failed", error);
      return { ok: false, error: error instanceof Error ? error.message : "Library import could not be confirmed." };
    }

  },
}));
