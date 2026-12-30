import type { Transition } from "framer-motion";

/**
 * Präzise, unterbrechbare Motion-Tokens (.agents/rules/design-system-study-ui.md):
 * - Ausschließlich `transform` und `opacity`
 * - Feedback 120ms, Öffnen 220ms, Schließen 160ms
 * - Kurve: cubic-bezier(0.16, 1, 0.3, 1) — kein Bounce, kein Elastic
 */

export const EASE_PRECISE = [0.16, 1, 0.3, 1] as const;

export const MOTION_FEEDBACK: Transition = {
  duration: 0.12,
  ease: EASE_PRECISE,
};

export const MOTION_OPEN: Transition = {
  duration: 0.22,
  ease: EASE_PRECISE,
};

export const MOTION_CLOSE: Transition = {
  duration: 0.16,
  ease: EASE_PRECISE,
};

/** Kompatibilitäts-Aliase (streng ohne Bounce/Elastic) */
export const SPRING_UI: Transition = MOTION_OPEN;
export const SPRING_GESTURE: Transition = MOTION_FEEDBACK;

export const REDUCED_FADE: Transition = {
  duration: 0.01,
  ease: "linear",
};
