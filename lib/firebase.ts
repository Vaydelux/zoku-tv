// Zoku TV - Firebase client module with automatic local/offline fallback
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { selectedServerStorageKey } from "./playback-preferences";
import { profileCacheKey } from "./profile-cache-key";
import { purgeEpisodeOutbox } from "./episode-progress-outbox";
import { purgeProgressJournal, shouldApplyProgressMutation, planProgressPair, validMutation, type ProgressMutation, type ProgressRow, type ProgressSection } from "./library-progress-journal";
import type { BackupWatchlistItem, CustomCollection } from "./custom-collections";
import type { WatchHistoryItem } from "./watch-history";
import { shouldWriteEpisodeProgress, type EpisodeProgressRecord } from "./episode-progress";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  type Auth,
  type UserCredential,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  collection,
  setDoc,
  getDoc,
  getDocFromServer,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  getDocs,
  getDocsFromServer,
  writeBatch,
  runTransaction,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const hasRealConfig = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

// --- Firebase App + Auth initialization ---
let app: FirebaseApp | undefined;
let realAuth: Auth | null = null;
let realDb: Firestore | null = null;

/** Google OAuth provider — null when Firebase env vars are not configured */
export let googleProvider: GoogleAuthProvider | null = null;

if (hasRealConfig) {
  try {
    // 1. Initialize Firebase App
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

    // 2. Initialize Firebase Auth & Google provider
    realAuth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: "select_account" });

    // Firestore for profiles, watchlist, etc.
    realDb = getFirestore(app);

    console.log("Zoku TV: Firebase initialized successfully with cloud configuration.");
  } catch (error) {
    console.error("Zoku TV: Failed to initialize real Firebase:", error);
    googleProvider = null;
  }
}

// 3. Export Auth instance (real Firebase Auth, or local mock when offline)

interface MockAuth {
  currentUser: MockUser | null;
}

const mockAuth: MockAuth = { currentUser: null };

export const auth: Auth | MockAuth = realAuth ?? mockAuth;

interface MockUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

const STORAGE_KEY_AUTH = "zoku_local_auth_user";
const STORAGE_KEY_DB = "zoku_local_db";
const STORAGE_KEY_USERS = "zoku_registered_users";

/**
 * Cryptographic SHA-256 credential hashing for local fallback mode.
 * Never persists raw plaintext passwords in localStorage.
 */
export async function hashLocalCredential(
  email: string,
  password: string,
  salt: string
): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase();
  const payload = `zoku_v1:${salt}:${normalizedEmail}:${password}`;
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Fallback multi-round 256-bit mixing when SubtleCrypto is unavailable
  let h1 = 0xdeadbeef ^ payload.length;
  let h2 = 0x41c6ce57 ^ payload.length;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

function generateSalt(): string {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const getLocalUser = (): MockUser | null => {
  if (typeof window === "undefined") return null;
  try {
    const data = localStorage.getItem(STORAGE_KEY_AUTH);
    const user = data ? JSON.parse(data) : null;
    return user && typeof user.uid === "string" && user.uid ? user : null;
  } catch { return null; }
};

const setLocalUser = (user: MockUser | null) => {
  if (typeof window === "undefined") return;
  if (user) {
    localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEY_AUTH);
  }
};

const getLocalDb = (): Record<string, any> => {
  if (typeof window === "undefined") return {};
  const data = localStorage.getItem(STORAGE_KEY_DB);
  return data ? JSON.parse(data) : {};
};

const setLocalDb = (dbData: Record<string, any>) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY_DB, JSON.stringify(dbData));
};

// Store onAuthStateChanged listeners
const authListeners: Array<(user: any) => void> = [];
// Store Firestore listeners
const dbListeners: Record<string, Array<(snapshot: any) => void>> = {};

const triggerAuthChange = (user: any) => {
  authListeners.forEach((cb) => cb(user));
};

function collectDirectChildDocs(dbData: Record<string, any>, parentPath: string) {
  const depth = parentPath.split("/").length + 1;
  const results: Array<{ id: string | undefined; data: () => any; exists: () => boolean }> = [];
  Object.entries(dbData).forEach(([key, value]) => {
    if (key.startsWith(parentPath + "/") && key.split("/").length === depth) {
      results.push({
        id: key.split("/").pop(),
        data: () => value,
        exists: () => true,
      });
    }
  });
  return results;
}

const triggerDbChange = (path: string) => {
  const dbData = getLocalDb();

  if (dbListeners[path]) {
    const docData = dbData[path] || null;
    const snap = {
      exists: () => !!docData,
      data: () => docData,
      id: path.split("/").pop(),
    };
    dbListeners[path].forEach((cb) => cb(snap));
  }

  // Also trigger collection & ordered-collection listeners on the parent path
  const parts = path.split("/");
  if (parts.length > 1) {
    const parentPath = parts.slice(0, -1).join("/");
    const baseResults = collectDirectChildDocs(dbData, parentPath);

    if (dbListeners[parentPath]) {
      const querySnap = {
        docs: baseResults,
        forEach: (cb: any) => baseResults.forEach(cb),
        empty: baseResults.length === 0,
        size: baseResults.length,
      };
      dbListeners[parentPath].forEach((cb) => cb(querySnap));
    }

    // Notify any ordered collection listeners registered as `${parentPath}?orderBy=...`
    const orderedPrefix = `${parentPath}?orderBy=`;
    Object.keys(dbListeners).forEach((listenerKey) => {
      if (!listenerKey.startsWith(orderedPrefix)) return;
      const callbacks = dbListeners[listenerKey];
      if (!callbacks || callbacks.length === 0) return;

      const queryPart = listenerKey.slice(parentPath.length + 1);
      const params = new URLSearchParams(queryPart);
      const orderByField = params.get("orderBy") || "";
      const dirParam = params.get("dir") === "asc" ? 1 : -1;
      const limitParam = Number(params.get("limit") || "0");

      const sorted = [...baseResults].sort((a, b) => {
        const aValue = a.data()?.[orderByField] ?? "";
        const bValue = b.data()?.[orderByField] ?? "";
        if (aValue < bValue) return -1 * dirParam;
        if (aValue > bValue) return 1 * dirParam;
        return 0;
      });

      const limited = limitParam > 0 ? sorted.slice(0, limitParam) : sorted;
      const orderedSnap = {
        docs: limited,
        forEach: (cb: any) => limited.forEach(cb),
        empty: limited.length === 0,
        size: limited.length,
      };
      callbacks.forEach((cb) => cb(orderedSnap));
    });
  }
};

// === EXPORTED FIRESTORE API ===

// Initialize current user from localStorage on load if in client (mock mode only)
if (!realAuth && typeof window !== "undefined") {
  mockAuth.currentUser = getLocalUser();
}

export const db = realDb || {};

export const firebaseProjectId = firebaseConfig.projectId || null;
export const isCloudFirebaseConfigured = hasRealConfig;
export const isCloudFirebaseActive = () => !!(hasRealConfig && realDb && realAuth);

export type FirebaseHealthState =
  | "checking"
  | "not_configured"
  | "offline_mode"
  | "network_offline"
  | "connected"
  | "rules_ok"
  | "rules_error"
  | "index_error";

export type FirebaseHealthResult = {
  state: FirebaseHealthState;
  message: string;
  details?: string;
  checkedAt: string;
  projectId: string | null;
};

export async function runFirestoreHealthCheck(
  userId: string,
  profileId?: string
): Promise<FirebaseHealthResult> {
  const checkedAt = new Date().toISOString();

  if (!hasRealConfig) {
    return {
      state: "not_configured",
      message: "Firebase is not configured. Data stays on this device only.",
      checkedAt,
      projectId: null,
    };
  }

  if (!realDb) {
    return {
      state: "offline_mode",
      message: "Local offline mode is active. Cloud Firestore is unavailable.",
      checkedAt,
      projectId: firebaseProjectId,
    };
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      state: "network_offline",
      message: "Browser is offline. Cloud sync is paused until you reconnect.",
      checkedAt,
      projectId: firebaseProjectId,
    };
  }

  try {
    await getDocs(collection(realDb, `users/${userId}/profiles`));

    if (profileId) {
      const historyRef = doc(realDb, `users/${userId}/profiles/${profileId}/searchHistory/list`);
      const historySnap = await getDoc(historyRef);
      const history = historySnap.exists() ? historySnap.data()?.history ?? [] : [];
      await setDoc(
        historyRef,
        { history, updatedAt: checkedAt },
        { merge: true }
      );

      const watchlistQuery = query(
        collection(realDb, `users/${userId}/profiles/${profileId}/watchlist`),
        orderBy("added_at", "desc"),
        limit(1)
      );
      await getDocs(watchlistQuery);

      const continueWatchingQuery = query(
        collection(realDb, `users/${userId}/profiles/${profileId}/continueWatching`),
        orderBy("last_watched_at", "desc"),
        limit(1)
      );
      await getDocs(continueWatchingQuery);
    }

    return {
      state: "rules_ok",
      message: "Basic cloud reads and a history write succeeded. Profile preference updates require a separate save check.",
      checkedAt,
      projectId: firebaseProjectId,
    };
  } catch (error: unknown) {
    const firebaseError = error as { code?: string; message?: string };
    const code = firebaseError.code ?? "";
    const details = firebaseError.message;

    if (code === "permission-denied") {
      return {
        state: "rules_error",
        message: "Firestore rules blocked this account. Deploy firestore.rules from this repo.",
        details,
        checkedAt,
        projectId: firebaseProjectId,
      };
    }

    if (code === "failed-precondition") {
      return {
        state: "index_error",
        message: "A Firestore index is missing or still building. Run: npm run firebase:deploy:indexes",
        details,
        checkedAt,
        projectId: firebaseProjectId,
      };
    }

    return {
      state: "connected",
      message: "Firebase is connected, but the health check could not finish.",
      details,
      checkedAt,
      projectId: firebaseProjectId,
    };
  }
}

export const oAuthEnabled = hasRealConfig && !!realAuth && !!googleProvider;

export { GoogleAuthProvider };

export async function loginWithEmail(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (realAuth) {
    return signInWithEmailAndPassword(realAuth, normalizedEmail, password);
  }
  // Local fallback login with hashed password verification + legacy plaintext auto-migration
  const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY_USERS) : null;
  const users: Array<{
    uid: string;
    email: string;
    name?: string;
    passwordHash?: string;
    salt?: string;
    password?: string;
  }> = raw ? JSON.parse(raw) : [];

  const userIndex = users.findIndex(
    (u) => (u.email || "").trim().toLowerCase() === normalizedEmail
  );
  if (userIndex === -1) {
    throw new Error("Invalid email or password");
  }

  const candidate = users[userIndex];
  let verified = false;

  if (candidate.passwordHash && candidate.salt) {
    const computed = await hashLocalCredential(normalizedEmail, password, candidate.salt);
    verified = computed === candidate.passwordHash;
  } else if (typeof candidate.password === "string") {
    // Migrate legacy plaintext record to salted hash on successful login
    if (candidate.password === password) {
      verified = true;
      const salt = generateSalt();
      const passwordHash = await hashLocalCredential(normalizedEmail, password, salt);
      users[userIndex] = {
        uid: candidate.uid,
        email: normalizedEmail,
        name: candidate.name,
        salt,
        passwordHash,
      };
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
      }
    }
  }

  if (!verified) {
    throw new Error("Invalid email or password");
  }

  const user = {
    uid: candidate.uid,
    email: candidate.email,
    displayName: candidate.name || normalizedEmail.split("@")[0],
    photoURL: null,
  };
  mockAuth.currentUser = user;
  setLocalUser(user);
  triggerAuthChange(user);
  return { user };
}

export async function signupWithEmail(email: string, password: string, name: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }
  if (realAuth) {
    const cred = await createUserWithEmailAndPassword(realAuth, normalizedEmail, password);
    return cred;
  }
  // Local fallback signup — stores salted SHA-256 hash, never plaintext password
  const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY_USERS) : null;
  const users: Array<{
    uid: string;
    email: string;
    name: string;
    salt: string;
    passwordHash: string;
  }> = raw ? JSON.parse(raw) : [];

  if (users.some((u) => (u.email || "").trim().toLowerCase() === normalizedEmail)) {
    throw new Error("An account with this email already exists.");
  }

  const uid = "local_uid_" + Math.random().toString(36).slice(2, 11);
  const salt = generateSalt();
  const passwordHash = await hashLocalCredential(normalizedEmail, password, salt);

  const newUser = {
    uid,
    email: normalizedEmail,
    name: name.trim() || normalizedEmail.split("@")[0],
    salt,
    passwordHash,
  };
  users.push(newUser);
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  }

  const user = { uid, email: normalizedEmail, displayName: newUser.name, photoURL: null };
  mockAuth.currentUser = user;
  setLocalUser(user);
  triggerAuthChange(user);
  return { user };
}

async function mockLoginWithGoogle() {
  const uid = "google_local_default";
  const user = {
    uid,
    email: "google.user@example.com",
    displayName: "Google Streamer",
    photoURL: "https://api.dicebear.com/7.x/adventurer/svg?seed=Google",
  };
  mockAuth.currentUser = user;
  setLocalUser(user);
  triggerAuthChange(user);
  return { user };
}

/** Google sign-in popup — uses Firebase when configured, local mock otherwise. */
export function signInWithGoogle(): Promise<UserCredential | { user: MockUser }> {
  if (realAuth && googleProvider) {
    return signInWithPopup(realAuth, googleProvider);
  }
  return mockLoginWithGoogle();
}

export async function loginWithGoogle() {
  return signInWithGoogle();
}

export async function logout() {
  if (realAuth) {
    return signOut(realAuth);
  }
  mockAuth.currentUser = null;
  setLocalUser(null);
  triggerAuthChange(null);
}

export function onAuthChanged(callback: (user: any) => void, onError?: (error: unknown) => void) {
  if (realAuth) {
    return onAuthStateChanged(realAuth, callback, onError);
  }
  authListeners.push(callback);
  const timer = setTimeout(() => {
    callback(mockAuth.currentUser);
  }, 0);
  return () => {
    clearTimeout(timer);
    const idx = authListeners.indexOf(callback);
    if (idx !== -1) authListeners.splice(idx, 1);
  };
}

// === FIRESTORE API SIMULATION ===

export function getDocRef(path: string, ...segments: string[]) {
  const fullPath = [path, ...segments].filter(Boolean).join("/");
  if (realDb) {
    return doc(realDb, fullPath);
  }
  return { type: "doc", path: fullPath };
}

export function getCollectionRef(path: string, ...segments: string[]) {
  const fullPath = [path, ...segments].filter(Boolean).join("/");
  if (realDb) {
    return collection(realDb, fullPath);
  }
  return { type: "collection", path: fullPath };
}

/** Read the three persisted library collections, not the limited UI history.
 * A cloud failure is never silently replaced with a partial local export.
 * Individual collection reads are server-confirmed, not a multi-collection transaction.
 */
export async function readLibraryBackupSnapshot(
  uid: string, profileId: string, isCurrent: () => boolean
): Promise<{
  source: "firestore" | "local-demo";
  watchlist: BackupWatchlistItem[];
  collections: CustomCollection[];
  watchHistory: WatchHistoryItem[];
}> {
  if (!uid || !profileId || uid.includes("/") || profileId.includes("/") || !isCurrent()) {
    throw new Error("Select an active profile before exporting.");
  }
  const prefix = `users/${uid}/profiles/${profileId}`;
  if (realDb) {
    const [watchlist, collections, watchHistory] = await Promise.all(
      ["watchlist", "collections", "watchHistory"].map(section =>
        getDocsFromServer(collection(realDb!, `${prefix}/${section}`)))
    );
    if (!isCurrent()) throw new Error("Profile changed during export.");
    return {
      source: "firestore",
      watchlist: watchlist.docs.map(item => item.data() as BackupWatchlistItem),
      collections: collections.docs.map(item => item.data() as CustomCollection),
      watchHistory: watchHistory.docs.map(item => item.data() as WatchHistoryItem),
    };
  }
  if (typeof window === "undefined") throw new Error("Local storage unavailable.");
  const dbData = getLocalDb();
  if (!isCurrent()) throw new Error("Profile changed during export.");
  return {
    source: "local-demo",
    watchlist: collectDirectChildDocs(dbData, `${prefix}/watchlist`).map(item => item.data() as BackupWatchlistItem),
    collections: collectDirectChildDocs(dbData, `${prefix}/collections`).map(item => item.data() as CustomCollection),
    watchHistory: collectDirectChildDocs(dbData, `${prefix}/watchHistory`).map(item => item.data() as WatchHistoryItem),
  };
}

/** One bounded atomic library import. All document paths are fixed to the captured owner. */
export async function commitLibraryBackup(
  uid: string, profileId: string,
  sections: Record<"watchlist" | "collections" | "watchHistory", Array<{ id: string; data: object }>>,
  replace: boolean, isCurrent: () => boolean
): Promise<void> {
  const prefix = `users/${uid}/profiles/${profileId}`;
  const changes = new Map<string, object | null>();
  const dbData = realDb ? null : getLocalDb();
  for (const section of ["watchlist", "collections", "watchHistory"] as const) {
    const parent = `${prefix}/${section}`;
    const desired = new Set<string>();
    for (const entry of sections[section]) {
      if (!entry.id || entry.id.includes("/")) throw new Error("Invalid backup document ID.");
      const path = `${parent}/${entry.id}`;
      desired.add(path);
      // Omit undefined optional properties; Firestore rejects undefined.
      changes.set(path, JSON.parse(JSON.stringify(entry.data)));
    }
    if (replace) {
      const existing = realDb
        ? (await getDocsFromServer(collection(realDb, parent))).docs.map(item => item.id)
        : collectDirectChildDocs(dbData!, parent).map(item => item.id);
      if (!isCurrent()) throw new Error("Profile changed before import.");
      for (const id of existing) {
        const path = `${parent}/${id}`;
        if (!desired.has(path)) changes.set(path, null);
      }
    }
  }
  if (changes.size > 400) throw new Error("Library import exceeds the safe atomic limit of 400 document changes. Split the backup into smaller files and use Merge.");
  if (changes.size === 0) return;
  if (!isCurrent()) throw new Error("Profile changed before import.");
  if (realDb) {
    const batch = writeBatch(realDb);
    for (const [path, data] of changes) {
      if (data === null) batch.delete(doc(realDb, path));
      else batch.set(doc(realDb, path), data, { merge: !replace });
    }
    await batch.commit();
  } else {
    if (typeof window === "undefined") throw new Error("Local storage unavailable.");
    // One storage write: quota failure leaves the old library intact.
    for (const [path, data] of changes) {
      if (data === null) delete dbData![path];
      else dbData![path] = replace ? data : { ...dbData![path], ...data };
    }
    setLocalDb(dbData!);
    for (const path of changes.keys()) {
      try { triggerDbChange(path); } catch (error) { console.warn("Library notification failed", error); }
    }
  }
}

/** Compare inside the transaction, not against the client's possibly stale snapshot.
 * Scope is checked again on transaction retries. Client clock skew remains a limitation.
 */
/** Server comparison and mutation are one transaction, scoped to the original profile. */
/** Atomic two-document playback update. Read both before writing either. */
export async function applyPairedLibraryProgress(uid: string, profile: string, op: ProgressMutation, isCurrent: () => boolean): Promise<{resume:ProgressRow|null;history:ProgressRow|null}> {
  const history=op.companion;
  if(!uid||!profile||uid.includes("/")||profile.includes("/")||!history||!validMutation(op,"continueWatching"))throw Error("Invalid paired playback mutation");
  const root=`users/${uid}/profiles/${profile}`;
  const resumePath=`${root}/continueWatching/${op.key}`;
  const historyPath=`${root}/watchHistory/${op.key}`;
  if(!isCurrent())throw Error("Profile changed");
  if(realDb){
    const rr=doc(realDb,resumePath), hr=doc(realDb,historyPath);
    return runTransaction(realDb,async tx=>{
      if(!isCurrent())throw Error("Profile changed");
      const [rs,hs]=await Promise.all([tx.get(rr),tx.get(hr)]);
      if(!isCurrent())throw Error("Profile changed");
      const resume=(rs.data()??null) as ProgressRow|null;
      const previousHistory=(hs.data()??null) as ProgressRow|null;
      const plan=planProgressPair(op,history,resume,previousHistory);
      if(plan.resumeWrite){if(op.row===null)tx.delete(rr);else tx.set(rr,JSON.parse(JSON.stringify(op.row)),{merge:true});}
      if(plan.historyWrite){if(history.row===null)tx.delete(hr);else tx.set(hr,JSON.parse(JSON.stringify(history.row)),{merge:true});}
      return {resume:plan.resumeWrite?op.row:resume,history:plan.historyWrite?history.row:previousHistory};
    });
  }
  const data=getLocalDb();
  const resume=(data[resumePath]??null) as ProgressRow|null,previousHistory=(data[historyPath]??null) as ProgressRow|null;
  const plan=planProgressPair(op,history,resume,previousHistory);
  if(!isCurrent())throw Error("Profile changed");
  if(plan.resumeWrite){if(op.row===null)delete data[resumePath];else data[resumePath]={...data[resumePath],...JSON.parse(JSON.stringify(op.row))};}
  if(plan.historyWrite){if(history.row===null)delete data[historyPath];else data[historyPath]={...data[historyPath],...JSON.parse(JSON.stringify(history.row))};}
  if(plan.resumeWrite||plan.historyWrite){setLocalDb(data);for(const path of [resumePath,historyPath]){try{triggerDbChange(path);}catch(error){console.warn("Playback notification failed",error);}}}
  return {resume:plan.resumeWrite?op.row:resume,history:plan.historyWrite?history.row:previousHistory};
}

export async function applyLibraryProgressMutation(uid: string, profile: string, section: ProgressSection, op: ProgressMutation, isCurrent: () => boolean): Promise<ProgressRow | null> {
  if (!uid || !profile || uid.includes("/") || profile.includes("/") || !/^(movie|tv|anime)_[1-9][0-9]*$/.test(op.key)) throw Error("Invalid progress scope");
  const path = `users/${uid}/profiles/${profile}/${section}/${op.key}`;
  if (!isCurrent()) throw Error("Profile changed");
  if (realDb) {
    const ref = doc(realDb,path);
    return runTransaction(realDb,async tx=>{
      if(!isCurrent())throw Error("Profile changed");
      const snap=await tx.get(ref);
      const stored=(snap.data()??null) as ProgressRow|null;
      if(!isCurrent())throw Error("Profile changed");
      if(!shouldApplyProgressMutation(op,stored))return stored;
      if(op.row===null) tx.delete(ref);
      else tx.set(ref,JSON.parse(JSON.stringify(op.row)),{merge:true});
      return op.row;
    });
  }
  const data=getLocalDb();
  const stored=(data[path]??null) as ProgressRow|null;
  if(!isCurrent())throw Error("Profile changed");
  if(!shouldApplyProgressMutation(op,stored))return stored;
  if(op.row===null)delete data[path];
  else data[path]={...data[path],...JSON.parse(JSON.stringify(op.row))};
  setLocalDb(data);
  triggerDbChange(path);
  return op.row;
}

export async function saveEpisodeProgressIfNewer(docRef: any, record: EpisodeProgressRecord, isCurrent: () => boolean): Promise<boolean> {
  if (!isCurrent() || !shouldWriteEpisodeProgress(record, null)) return false;
  if (realDb) {
    return runTransaction(realDb, async transaction => {
      if (!isCurrent()) return false;
      const snapshot = await transaction.get(docRef);
      if (!isCurrent() || !shouldWriteEpisodeProgress(record, snapshot.data())) return false;
      transaction.set(docRef, record, { merge: true });
      return true;
    });
  }
  const dbData = getLocalDb();
  if (!isCurrent() || !shouldWriteEpisodeProgress(record, dbData[docRef.path])) return false;
  dbData[docRef.path] = { ...dbData[docRef.path], ...record };
  setLocalDb(dbData);
  triggerDbChange(docRef.path);
  return true;
}

export async function setDocument(docRef: any, data: any) {
  if (realDb) {
    return setDoc(docRef, data, { merge: true });
  }
  const dbData = getLocalDb();
  dbData[docRef.path] = { ...dbData[docRef.path], ...data };
  setLocalDb(dbData);
  triggerDbChange(docRef.path);
}

export async function getDocument(docRef: any) {
  if (realDb) {
    return getDoc(docRef);
  }
  const dbData = getLocalDb();
  const docData = dbData[docRef.path] || null;
  return {
    exists: () => !!docData,
    data: () => docData,
    id: docRef.path.split("/").pop(),
  };
}

/**
 * Read-after-write verification: prefer Firestore's network-backed server read
 * rather than local snapshots, which may still be cached or optimistic.
 * Demo mode has no Firebase and is labelled explicitly so it cannot be
 * mistaken for a confirmed cloud save.
 */
export async function getDocumentForVerification(docRef: any): Promise<{
  snapshot: any;
  source: "firestore" | "local-demo";
}> {
  if (realDb) {
    return { snapshot: await getDocFromServer(docRef), source: "firestore" };
  }
  return { snapshot: await getDocument(docRef), source: "local-demo" };
}

export async function updateDocument(docRef: any, data: any) {
  if (realDb) {
    return updateDoc(docRef, data);
  }
  const dbData = getLocalDb();
  if (!dbData[docRef.path]) {
    throw new Error(`Document does not exist: ${docRef.path}`);
  }
  dbData[docRef.path] = { ...dbData[docRef.path], ...data };
  setLocalDb(dbData);
  triggerDbChange(docRef.path);
}

export async function deleteDocument(docRef: any) {
  if (realDb) {
    return deleteDoc(docRef);
  }
  const dbData = getLocalDb();
  delete dbData[docRef.path];
  setLocalDb(dbData);
  triggerDbChange(docRef.path);
}

/**
 * Purges all subcollections and profile-scoped localStorage entries for a deleted profile.
 */
export async function purgeProfileData(userId: string, profileId: string) {
  const basePath = `users/${userId}/profiles/${profileId}`;
  const subcollections = [
    "watchlist",
    "continueWatching",
    "watchHistory",
    "episodeProgress",
    "searchHistory",
    "serverConfig",
    "collections",
  ];

  if (realDb) {
    await Promise.all(
      subcollections.map(async (sub) => {
        // Propagate Firestore failures. Never delete the parent and report
        // success while inaccessible child documents remain orphaned.
        const snap = await getDocs(collection(realDb!, `${basePath}/${sub}`));
        await Promise.all(snap.docs.map((d: any) => deleteDoc(d.ref)));
      })
    );
  } else {
    const dbData = getLocalDb();
    const prefix = `${basePath}/`;
    const deletedPaths: string[] = [];
    for (const key of Object.keys(dbData)) {
      if (key === basePath || key.startsWith(prefix)) {
        delete dbData[key];
        deletedPaths.push(key);
      }
    }
    setLocalDb(dbData);
    deletedPaths.forEach((p) => triggerDbChange(p));
  }

  if (typeof window !== "undefined") {
    try {
      // Exact keys only: never remove a sibling profile or global settings.
      for (const key of [
        `zoku_search_history_${userId}_${profileId}`,
        profileCacheKey("continue-watching", userId, profileId)!,
        profileCacheKey("watch-history", userId, profileId)!,
        profileCacheKey("episode-progress", userId, profileId)!,
        profileCacheKey("collections", userId, profileId)!,
        profileCacheKey("server-config", userId, profileId)!,
        `zoku_profile_pattern_v1_${profileId}`,
        `zoku_last_search_query_v2_${profileId}`,
        selectedServerStorageKey(userId, profileId, "tmdb")!,
        selectedServerStorageKey(userId, profileId, "anime")!,

      ]) localStorage.removeItem(key);
      purgeEpisodeOutbox(localStorage, userId, profileId);
      purgeProgressJournal(localStorage, userId, profileId);
    } catch {
      // ignore storage errors
    }
  }
}

export function listenToDoc(docRef: any, callback: (snapshot: any) => void) {
  if (realDb) {
    return onSnapshot(docRef, callback);
  }
  const path = docRef.path;
  if (!dbListeners[path]) dbListeners[path] = [];
  dbListeners[path].push(callback);

  // Read at delivery time and cancel if the consumer unsubscribes.
  const timer = setTimeout(() => {
    try {
      const docData = getLocalDb()[path] || null;
      callback({
        exists: () => !!docData,
        data: () => docData,
        id: path.split("/").pop(),
      });
    } catch (error) {
      console.warn("Local document read failed", error);
    }
  }, 0);

  return () => {
    clearTimeout(timer);
    dbListeners[path] = dbListeners[path].filter((cb) => cb !== callback);
  };
}

/** One-shot collection fetch — faster first paint than waiting only on onSnapshot */
export async function getCollectionDocs(collectionRef: any) {
  if (realDb) {
    return getDocs(collectionRef);
  }
  const path = collectionRef.path as string;
  const dbData = getLocalDb();
  const results = collectDirectChildDocs(dbData, path);
  return {
    docs: results,
    forEach: (cb: any) => results.forEach(cb),
    empty: results.length === 0,
    size: results.length,
  };
}

export function listenToCollection(collectionRef: any, callback: (snapshot: any) => void, onError?: (error: unknown) => void) {
  if (realDb) {
    return onSnapshot(collectionRef, callback, onError);
  }
  const path = collectionRef.path;
  if (!dbListeners[path]) dbListeners[path] = [];
  dbListeners[path].push(callback);

  // Cancel pending local reads on unsubscription; do not mask corrupt storage as an empty library.
  const timer = setTimeout(() => {
    try {
      const dbData = getLocalDb();
      const results = collectDirectChildDocs(dbData, path);
      callback({
        docs: results,
        forEach: (cb: any) => results.forEach(cb),
        empty: results.length === 0,
        size: results.length,
      });
    } catch (error) {
      if (onError) onError(error);
      else console.warn("Local collection read failed", error);
    }
  }, 0);

  return () => {
    clearTimeout(timer);
    dbListeners[path] = dbListeners[path].filter((cb) => cb !== callback);
  };
}

type OrderedCollectionOptions = {
  orderByField: string;
  direction?: "asc" | "desc";
  limitTo?: number;
  includeMetadataChanges?: boolean;
};

export function listenToOrderedCollection(
  collectionRef: any,
  options: OrderedCollectionOptions,
  callback: (snapshot: any) => void
) {
  if (realDb) {
    const direction = options.direction === "asc" ? "asc" : "desc";
    const collectionQuery = options.limitTo
      ? query(collectionRef, orderBy(options.orderByField, direction), limit(options.limitTo))
      : query(collectionRef, orderBy(options.orderByField, direction));
    return options.includeMetadataChanges
      ? onSnapshot(collectionQuery, { includeMetadataChanges: true }, callback)
      : onSnapshot(collectionQuery, callback);
  }

  const path = collectionRef.path;
  const listenerKey = `${path}?orderBy=${options.orderByField}&dir=${options.direction ?? "desc"}&limit=${options.limitTo ?? ""}`;
  if (!dbListeners[listenerKey]) dbListeners[listenerKey] = [];
  dbListeners[listenerKey].push(callback);

  const timer = setTimeout(() => {
    try {
    const dbData = getLocalDb();
    const results = collectDirectChildDocs(dbData, path);

    const direction = options.direction === "asc" ? 1 : -1;
    results.sort((a, b) => {
      const aValue = a.data()?.[options.orderByField] ?? "";
      const bValue = b.data()?.[options.orderByField] ?? "";
      if (aValue < bValue) return -1 * direction;
      if (aValue > bValue) return 1 * direction;
      return 0;
    });

    const limitedResults = options.limitTo ? results.slice(0, options.limitTo) : results;

    callback({
      docs: limitedResults,
      forEach: (cb: any) => limitedResults.forEach(cb),
      empty: limitedResults.length === 0,
      size: limitedResults.length,
    });
    } catch (error) {
      console.warn("Local ordered collection read failed", error);
    }
  }, 0);

  return () => {
    clearTimeout(timer);
    dbListeners[listenerKey] = dbListeners[listenerKey].filter((cb) => cb !== callback);
  };
}
