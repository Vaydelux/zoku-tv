/** Local selected-server preferences are account + profile scoped. Never inherit legacy global choices. */
export function selectedServerStorageKey(uid: string | null | undefined, profileId: string | null | undefined, catalog: "tmdb" | "anime"): string | null {
  if (!uid || !profileId) return null;
  return "zoku_selected_server_v2_" + encodeURIComponent(JSON.stringify([uid, profileId, catalog]));
}
export function readSelectedServer(uid: string | null | undefined, profileId: string | null | undefined, catalog: "tmdb" | "anime"): string | null {
  const key = selectedServerStorageKey(uid, profileId, catalog);
  if (!key || typeof window === "undefined") return null;
  try { return localStorage.getItem(key); } catch { return null; }
}
export function writeSelectedServer(uid: string | null | undefined, profileId: string | null | undefined, catalog: "tmdb" | "anime", id: string): void {
  const key = selectedServerStorageKey(uid, profileId, catalog);
  if (!key || typeof window === "undefined") return;
  try { localStorage.setItem(key, id); } catch { /* storage is optional */ }
}
