import { create } from "zustand";
import {
  setDocument,
  getCollectionRef,
  getDocRef,
  listenToCollection,
  deleteDocument,
  commitLibraryBackup,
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
} from "@/lib/watch-history";
import { useSessionStore } from "./session.store";
import { captureProfileScope } from "./profile-scope";
import { useWatchlistStore } from "./watchlist.store";
import { getWatchlistItemId, watchlistEntryKey } from "@/lib/media-types";
import { useWatchHistoryStore } from "./watch-history.store";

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
    const watchlistStore = useWatchlistStore.getState();
    const historyStore = useWatchHistoryStore.getState();
    const currentCollections = get().collections;

    const result = importLibraryBackupJson(
      rawJson,
      {
        watchlist: watchlistStore.items,
        collections: currentCollections,
        watchHistory: historyStore.items,
      },
      mode
    );
    if (!result.ok) return result;

    const session = useSessionStore.getState();
    if (!session.user || !session.currentProfile) return scopeChanged;
    const profileId = session.currentProfile.id;
    try {
      await commitLibraryBackup(session.user.uid, profileId, {
        watchlist: result.watchlist.map(entry => ({
          id: watchlistEntryKey(entry.media_type, getWatchlistItemId(entry)), data: entry,
        })),
        collections: result.collections.map(entry => ({ id: entry.id, data: { ...entry, description: entry.description ?? null } })),
        watchHistory: result.watchHistory.map(entry => ({
          id: watchHistoryEntryKey(entry.media_type, getWatchHistoryItemId(entry)), data: entry,
        })),
      }, mode === "replace", isCurrent);
    } catch (error) {
      console.error("Library import failed", error);
      return { ok: false, error: error instanceof Error ? error.message : "Library import could not be confirmed." };
    }
    if (!isCurrent()) return { ok: false, error: "Import committed to the original profile; the active profile has changed." };
    useWatchlistStore.setState({ items: result.watchlist });
    set({ collections: result.collections });
    writeLocalCollections(result.collections, profileId, session.user.uid);
    useWatchHistoryStore.setState({ items: result.watchHistory });
    writeLocalWatchHistory(profileId, result.watchHistory, session.user.uid);
    return { ok: true, summary: result.summary };
  },
}));
