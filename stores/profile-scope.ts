import { useSessionStore, type SessionState } from "./session.store";

/** An epoch also distinguishes A -> B -> A transitions. No persisted data is changed. */
export function profileScopeKey(state: Pick<SessionState, "user" | "currentProfile">): string | null {
  return state.user?.uid && state.currentProfile?.id
    ? JSON.stringify([state.user.uid, state.currentProfile.id]) : null;
}
let epoch = 0;
useSessionStore.subscribe((next, previous) => {
  if (profileScopeKey(next) !== profileScopeKey(previous)) epoch += 1;
});
export function captureProfileScope(): () => boolean {
  const key = profileScopeKey(useSessionStore.getState());
  const captured = epoch;
  return () => key !== null && captured === epoch && profileScopeKey(useSessionStore.getState()) === key;
}
