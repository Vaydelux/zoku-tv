import type { TargetAndTransition, Transition } from "framer-motion";

export interface ProfileCardMotionInput {
  index: number;
  isSelecting: boolean;
  hasOtherSelection: boolean;
  reducedMotion: boolean;
}

export type ProfileCardVisualState = {
  opacity: number;
  scale?: number;
  y?: number;
};

export interface ProfileCardMotionConfig {
  initial: ProfileCardVisualState;
  animate: ProfileCardVisualState;
  exit: ProfileCardVisualState;
  whileHover?: TargetAndTransition;
  whileTap?: TargetAndTransition;
  transition: Transition;
}

export const PROFILE_CARD_SPRING: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 28,
  mass: 0.85,
};

export const PROFILE_SELECT_SPRING: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 24,
  mass: 0.8,
};

export const PROFILE_MODAL_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 30,
  mass: 0.85,
};

export const PROFILE_REDUCED_TRANSITION: Transition = {
  duration: 0.14,
  ease: "easeOut",
};

export const PROFILE_SELECT_HANDOFF_MS = 220;

export function getProfileSelectHandoffMs(reducedMotion: boolean): number {
  return reducedMotion ? 0 : PROFILE_SELECT_HANDOFF_MS;
}

/**
 * Pure motion state resolver for profile switching cards.
 * Keeps selected portals prominent while receding sibling cards smoothly,
 * and falls back to subtle opacity-only fades when reduced motion or perf mode is active.
 */
export function getProfileCardMotion({
  index,
  isSelecting,
  hasOtherSelection,
  reducedMotion,
}: ProfileCardMotionInput): ProfileCardMotionConfig {
  const safeIndex = Math.max(0, Math.min(6, Math.floor(index)));

  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: {
        opacity: hasOtherSelection ? 0.45 : 1,
        scale: 1,
        y: 0,
      },
      exit: { opacity: 0 },
      transition: PROFILE_REDUCED_TRANSITION,
    };
  }

  const animate: ProfileCardVisualState = isSelecting
    ? { opacity: 1, scale: 1.09, y: -4 }
    : hasOtherSelection
      ? { opacity: 0.36, scale: 0.92, y: 4 }
      : { opacity: 1, scale: 1, y: 0 };

  const transition: Transition =
    isSelecting || hasOtherSelection
      ? PROFILE_SELECT_SPRING
      : {
          ...PROFILE_CARD_SPRING,
          delay: safeIndex * 0.055,
        };

  return {
    initial: { opacity: 0, scale: 0.9, y: 12 },
    animate,
    exit: { opacity: 0, scale: 0.86, y: 8 },
    whileHover:
      isSelecting || hasOtherSelection
        ? undefined
        : { scale: 1.05, y: -3, transition: PROFILE_CARD_SPRING },
    whileTap:
      isSelecting || hasOtherSelection
        ? undefined
        : { scale: 0.97, transition: { type: "spring", stiffness: 500, damping: 32 } },
    transition,
  };
}
