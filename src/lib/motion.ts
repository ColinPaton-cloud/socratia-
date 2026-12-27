import type { Transition } from "framer-motion";

/**
 * Motion-Verfassung (AGENTS.md §3):
 * - Standard UI: Critically damped spring (damping: 30, stiffness: 380, bounce: 0)
 * - Gestures (FSRS card swipe/rating): Subtle bounce (0.15-0.2) only on real user motion
 * - Reduced-motion fallback: short opacity fade
 */

export const SPRING_UI: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 30,
  mass: 1,
};

export const SPRING_GESTURE: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 24,
  bounce: 0.18,
};

export const REDUCED_FADE: Transition = {
  duration: 0.12,
  ease: "linear",
};
