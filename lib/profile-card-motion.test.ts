import test from "node:test";
import assert from "node:assert/strict";
import {
  PROFILE_CARD_SPRING,
  PROFILE_REDUCED_TRANSITION,
  PROFILE_SELECT_HANDOFF_MS,
  PROFILE_SELECT_SPRING,
  getProfileCardMotion,
  getProfileSelectHandoffMs,
} from "./profile-card-motion";

test("profile card enter animation applies staggered scale and fade spring", () => {
  const first = getProfileCardMotion({
    index: 0,
    isSelecting: false,
    hasOtherSelection: false,
    reducedMotion: false,
  });
  const third = getProfileCardMotion({
    index: 2,
    isSelecting: false,
    hasOtherSelection: false,
    reducedMotion: false,
  });

  assert.deepEqual(first.initial, { opacity: 0, scale: 0.9, y: 12 });
  assert.deepEqual(first.animate, { opacity: 1, scale: 1, y: 0 });
  assert.deepEqual(first.exit, { opacity: 0, scale: 0.86, y: 8 });
  assert.equal((first.transition as { type?: string }).type, "spring");
  assert.equal((first.transition as { delay?: number }).delay, 0);
  assert.equal((third.transition as { delay?: number }).delay, 0.11);
  assert.ok(first.whileHover && first.whileTap);
});

test("selecting a profile elevates active card and softly scales down siblings", () => {
  const selected = getProfileCardMotion({
    index: 1,
    isSelecting: true,
    hasOtherSelection: false,
    reducedMotion: false,
  });
  const sibling = getProfileCardMotion({
    index: 0,
    isSelecting: false,
    hasOtherSelection: true,
    reducedMotion: false,
  });

  assert.deepEqual(selected.animate, { opacity: 1, scale: 1.09, y: -4 });
  assert.deepEqual(sibling.animate, { opacity: 0.36, scale: 0.92, y: 4 });
  assert.equal(selected.transition, PROFILE_SELECT_SPRING);
  assert.equal(sibling.transition, PROFILE_SELECT_SPRING);
  assert.equal(selected.whileHover, undefined);
  assert.equal(sibling.whileHover, undefined);
});

test("reduced motion disables scale/translate springs and falls back to fast opacity fade", () => {
  const resting = getProfileCardMotion({
    index: 3,
    isSelecting: false,
    hasOtherSelection: false,
    reducedMotion: true,
  });
  const sibling = getProfileCardMotion({
    index: 0,
    isSelecting: false,
    hasOtherSelection: true,
    reducedMotion: true,
  });

  assert.deepEqual(resting.initial, { opacity: 0 });
  assert.deepEqual(resting.animate, { opacity: 1, scale: 1, y: 0 });
  assert.deepEqual(sibling.animate, { opacity: 0.45, scale: 1, y: 0 });
  assert.equal(resting.transition, PROFILE_REDUCED_TRANSITION);
  assert.equal(resting.whileHover, undefined);
  assert.ok(PROFILE_CARD_SPRING);
});

test("selection handoff delay lets spring play when motion is enabled and skips delay in reduced motion", () => {
  assert.equal(getProfileSelectHandoffMs(false), PROFILE_SELECT_HANDOFF_MS);
  assert.equal(getProfileSelectHandoffMs(true), 0);
});
