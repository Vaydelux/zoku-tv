import { create } from "zustand";
import {
  onAuthChanged,
  setDocument,
  getCollectionRef,
  getDocRef,
  getCollectionDocs,
  listenToCollection,
  updateDocument,
  deleteDocument,
  purgeProfileData,
} from "@/lib/firebase";
import {
  applyTheme,
  DEFAULT_APPEARANCE,
  normalizeAppearance,
} from "@/lib/themes";
import { applyBackgroundPattern } from "@/lib/background-patterns";
import {
  readPendingLoginThemeHandoff,
  readPreAuthThemePreference,
  readProfilePatternPreference,
  writeProfilePatternPreference,
} from "@/lib/preauth-theme";
import { canAddProfile, MAX_PROFILES } from "@/lib/profile-limits";
import { clearLocalContinueWatching } from "@/lib/continue-watching";
import { clearLocalWatchHistory } from "@/lib/watch-history";
import type { CatalogMode } from "@/lib/media-types";

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  avatarColor?: string;
  kidMode: boolean;
  themePreference: string;
  appearancePreference?: "dark" | "light";
  iframeModePreference: "Strict" | "Compatibility";
  catalogMode: CatalogMode;
  homeGenreRailPreferences: number[];
  createdAt?: string;
  updatedAt?: string;
}

const profilesCacheKey = (uid: string) => `zoku_profiles_cache_${uid}`;

function normalizeProfile(p: Profile): Profile {
  return {
    ...p,
    catalogMode: p.catalogMode ?? "tmdb",
    appearancePreference: normalizeAppearance(
      p.appearancePreference ?? DEFAULT_APPEARANCE
    ),
  };
}

function readProfilesCache(uid: string): Profile[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(profilesCacheKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Profile[];
    if (!Array.isArray(parsed)) return null;
    return parsed.map(normalizeProfile);
  } catch {
    return null;
  }
}

function writeProfilesCache(uid: string, profiles: Profile[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(profilesCacheKey(uid), JSON.stringify(profiles));
  } catch {
    /* quota / private mode */
  }
}

function readStoredActiveProfileId(uid: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(`zoku_active_profile_${uid}`);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as { id?: string };
    return parsed?.id ?? null;
  } catch {
    return null;
  }
}

function profilesFromSnapshot(snapshot: { forEach: (cb: (doc: any) => void) => void }): Profile[] {
  const profilesList: Profile[] = [];
  snapshot.forEach((docSnap: any) => {
    profilesList.push({ id: docSnap.id, ...docSnap.data() } as Profile);
  });
  profilesList.sort((a, b) => {
    const aTime = a.createdAt ?? "";
    const bTime = b.createdAt ?? "";
    return aTime.localeCompare(bTime);
  });
  return profilesList.map(normalizeProfile);
}

export interface SessionState {
  user: any | null;
  profiles: Profile[];
  currentProfile: Profile | null;
  loading: boolean;
  initializing: boolean;
  bootError: string | null;
  profilesReady: boolean;
  setProfile: (profile: Profile | null) => void;
  createProfile: (
    name: string,
    avatar: string,
    kidMode: boolean,
    avatarColor?: string
  ) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (profileId: string, updates: Partial<Profile>) => Promise<void>;
  deleteProfile: (profileId: string) => Promise<void>;
  initSession: () => () => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  user: null,
  profiles: [],
  currentProfile: null,
  loading: false,
  initializing: true,
  bootError: null,
  profilesReady: false,

  setProfile: (profile) => {
    set({ currentProfile: profile });
    if (profile && typeof window !== "undefined") {
      try {
        localStorage.setItem(`zoku_active_profile_${get().user?.uid}`, JSON.stringify(profile));
      } catch { /* storage availability must not block profile selection */ }
      const pendingHandoff = readPendingLoginThemeHandoff();
      if (pendingHandoff) {
        applyTheme(pendingHandoff.themeId, pendingHandoff.appearance);
        applyBackgroundPattern(pendingHandoff.patternId);
      } else {
        applyTheme(
          profile.themePreference,
          normalizeAppearance(profile.appearancePreference ?? DEFAULT_APPEARANCE)
        );
        applyBackgroundPattern(readProfilePatternPreference(profile.id));
      }
    }
  },

  createProfile: async (name, avatar, kidMode, avatarColor) => {
    const { user, profiles } = get();
    if (!user) {
      return { success: false, error: "You must be signed in to create a profile." };
    }
    if (!canAddProfile(profiles.length)) {
      return {
        success: false,
        error: `Maximum of ${MAX_PROFILES} profiles reached. Delete one to add another.`,
      };
    }

    set({ loading: true });
    try {
      const profileId = "profile_" + Math.random().toString(36).slice(2, 11);
      const now = new Date().toISOString();
      const preAuth = readPreAuthThemePreference();
      const newProfile: Profile = {
        id: profileId,
        name,
        avatar,
        avatarColor,
        kidMode,
        themePreference: preAuth.themeId,
        appearancePreference: preAuth.appearance,
        iframeModePreference: "Strict",
        catalogMode: "tmdb",
        homeGenreRailPreferences: [28, 12, 35, 18],
        createdAt: now,
        updatedAt: now,
      };

      const docRef = getDocRef(`users/${user.uid}/profiles`, profileId);
      await setDocument(docRef, newProfile);
      writeProfilePatternPreference(profileId, preAuth.patternId);
      return { success: true };
    } catch (e) {
      console.error("Failed to create profile", e);
      return { success: false, error: "Could not create profile. Please try again." };
    } finally {
      set({ loading: false });
    }
  },

  updateProfile: async (profileId, updates) => {
    const { user } = get();
    if (!user) throw new Error("Sign in before saving profile preferences.");
    try {
      const updatedAt = new Date().toISOString();
      const docRef = getDocRef(`users/${user.uid}/profiles`, profileId);
      await updateDocument(docRef, { ...updates, updatedAt });
      if (get().user?.uid !== user.uid) return;

      const { profiles, currentProfile } = get();
      const updatedProfiles = profiles.map((profile) =>
        profile.id === profileId ? normalizeProfile({ ...profile, ...updates, updatedAt }) : profile
      );
      const updatedCurrent =
        currentProfile?.id === profileId
          ? normalizeProfile({ ...currentProfile, ...updates, updatedAt })
          : currentProfile;
      set({ profiles: updatedProfiles, currentProfile: updatedCurrent });
      writeProfilesCache(user.uid, updatedProfiles);

      if (updatedCurrent && currentProfile?.id === profileId && typeof window !== "undefined") {
        try {
          localStorage.setItem(`zoku_active_profile_${user.uid}`, JSON.stringify(updatedCurrent));
        } catch {
          /* Storage may be blocked; Firestore is the source of truth. */
        }
        if (updates.themePreference !== undefined || updates.appearancePreference !== undefined) {
          applyTheme(
            updatedCurrent.themePreference,
            normalizeAppearance(updatedCurrent.appearancePreference ?? DEFAULT_APPEARANCE)
          );
        }
      }
    } catch (e) {
      console.error("Failed to update profile", e);
      throw e;
    }
  },

  deleteProfile: async (profileId) => {
    const { user } = get();
    if (!user) throw new Error("Sign in before deleting a profile.");
    try {
      await purgeProfileData(user.uid, profileId);
      clearLocalContinueWatching(profileId);
      clearLocalWatchHistory(profileId);
      const docRef = getDocRef(`users/${user.uid}/profiles`, profileId);
      await deleteDocument(docRef);
      if (get().user?.uid === user.uid && get().currentProfile?.id === profileId) {
        set({ currentProfile: null });
        if (typeof window !== "undefined") {
          localStorage.removeItem(`zoku_active_profile_${user.uid}`);
        }
      }
    } catch (e) {
      console.error("Failed to delete profile", e);
      throw e;
    }
  },

  initSession: () => {
    let unsubscribeProfiles: (() => void) | null = null;
    let profilesBootGeneration = 0;
    let profileTimer: number | undefined;
    const clearProfileTimer = () => {
      if (profileTimer !== undefined) window.clearTimeout(profileTimer);
      profileTimer = undefined;
    };
    let disposed = false;
    let authReceived = false;
    set({ bootError: null });
    const reportAuthFailure = (error?: unknown) => {
      if (disposed || authReceived) return;
      if (error) console.error("Authentication initialization failed", error);
      set({ bootError: "Could not verify your session. Check your connection and retry." });
    };
    const authTimeout = window.setTimeout(reportAuthFailure, 12000);

    const applyProfilesList = (
      uid: string,
      normalizedProfiles: Profile[],
      options?: { persistCache?: boolean; finishBoot?: boolean }
    ) => {
      const persistCache = options?.persistCache !== false;
      const finishBoot = options?.finishBoot !== false;

      if (persistCache) {
        writeProfilesCache(uid, normalizedProfiles);
      }

      const storedId = readStoredActiveProfileId(uid);
      const matched = storedId ? normalizedProfiles.find((p) => p.id === storedId) : null;

      let nextCurrent = get().user?.uid === uid
        ? normalizedProfiles.find((profile) => profile.id === get().currentProfile?.id) ?? null
        : null;
      if (matched) {
        nextCurrent = matched;
      } else if (normalizedProfiles.length === 0) {
        nextCurrent = null;
      } else if (nextCurrent && !normalizedProfiles.some((p) => p.id === nextCurrent!.id)) {
        nextCurrent = null;
      } else if (!nextCurrent && normalizedProfiles.length === 1) {
        nextCurrent = normalizedProfiles[0];
      }

      set({
        profiles: normalizedProfiles,
        currentProfile: nextCurrent,
        bootError: null,
        ...(finishBoot
          ? { initializing: false, profilesReady: true }
          : { profilesReady: true }),
      });
    };

    let unsubscribeAuth: () => void = () => {};
    try {
      unsubscribeAuth = onAuthChanged((firebaseUser) => {
      if (disposed) return;
      authReceived = true;
      window.clearTimeout(authTimeout);
      set({ bootError: null });
      if (unsubscribeProfiles) {
        unsubscribeProfiles();
        unsubscribeProfiles = null;
      }

      clearProfileTimer();
      profilesBootGeneration += 1;
      const bootId = profilesBootGeneration;

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const cached = readProfilesCache(uid);

        // Bind the authenticated account before publishing any profile data.
        // Never retain the previous account's active profile, even if IDs collide.
        const sameAccount = get().user?.uid === uid;
        set({
          user: firebaseUser,
          profiles: sameAccount ? get().profiles : [],
          currentProfile: sameAccount ? get().currentProfile : null,
          profilesReady: false,
          initializing: true,
        });
        if (cached) {
          applyProfilesList(uid, cached, { persistCache: false, finishBoot: true });
        }
        const isCurrent = () => !disposed && bootId === profilesBootGeneration && get().user?.uid === uid;
        let liveSnapshotReceived = false;
        const reportProfileFailure = (error?: unknown) => {
          if (!isCurrent()) return;
          if (error) console.warn("Profile initialization failed", error);
          if (!get().profilesReady) {
            clearProfileTimer();
            set({ bootError: "Could not load your profiles. Check your connection and retry.", initializing: true });
          }
        };
        const ingestSnapshot = (snapshot: any) => {
          if (!isCurrent()) return;
          try {
            const profiles = profilesFromSnapshot(snapshot);
            clearProfileTimer();
            applyProfilesList(uid, profiles);
          } catch (error) {
            reportProfileFailure(error);
          }
        };

        profileTimer = window.setTimeout(reportProfileFailure, 8000);
        try {
          const colRef = getCollectionRef(`users/${uid}/profiles`);
          void getCollectionDocs(colRef)
            .then((snapshot) => {
              if (isCurrent() && !liveSnapshotReceived) ingestSnapshot(snapshot);
            })
            .catch(reportProfileFailure);
          unsubscribeProfiles = listenToCollection(colRef, (snapshot) => {
            if (!isCurrent()) return;
            liveSnapshotReceived = true;
            ingestSnapshot(snapshot);
          }, reportProfileFailure);
        } catch (error) {
          reportProfileFailure(error);
        }
      } else {
        const previousUid = get().user?.uid as string | undefined;
        if (previousUid && typeof window !== "undefined") {
          try {
            localStorage.removeItem(profilesCacheKey(previousUid));
          } catch {
            /* ignore */
          }
        }
        set({
          user: null,
          profiles: [],
          currentProfile: null,
          initializing: false,
          profilesReady: true,
        });
        const preAuth = readPreAuthThemePreference();
        applyTheme(preAuth.themeId, preAuth.appearance);
        applyBackgroundPattern(preAuth.patternId);
      }
      }, reportAuthFailure);
    } catch (error) {
      reportAuthFailure(error);
    }

    return () => {
      disposed = true;
      profilesBootGeneration += 1;
      clearProfileTimer();
      window.clearTimeout(authTimeout);
      if (unsubscribeProfiles) {
        unsubscribeProfiles();
      }
      unsubscribeAuth();
    };
  },
}));
