/** Account-qualified cache keys; old profile-only keys have no ownership proof. */
export function profileCacheKey(kind: "collections" | "server-config", uid?: string | null, profileId?: string | null): string | null {
  if (!uid || !profileId) return null;
  return "zoku_profile_cache_v2_" + encodeURIComponent(JSON.stringify([kind, uid, profileId]));
}
