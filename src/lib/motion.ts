import type { Transition } from "framer-motion";

/**
 * Funktionale Fluid-Spring-Motion-Tokens (streng ohne Deko-/Scroll-Slop):
 * - Ausschließlich GPU-kompositierte `transform` und `opacity`
 * - Kritisch gedämpfte Federphysik (kein Spielzeug-Bounce auf Standard-UI)
 * - `prefers-reduced-motion` global über `<MotionConfig reducedMotion="user">`
 */

export const EASE_PRECISE = [0.16, 1, 0.3, 1] as const;

/** Kritisch gedämpfte Standard-Feder für Tabs, Drawer, Panels & Diagramm-Werte */
export const SPRING_FLUID: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.9,
};

/** Taktile Feder für gestenbasierte Karten-Interaktion (Wischen / Loslassen) */
export const SPRING_CARD_GESTURE: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 28,
  mass: 0.85,
};

export const MOTION_FEEDBACK: Transition = {
  duration: 0.14,
  ease: EASE_PRECISE,
};

export const MOTION_OPEN: Transition = SPRING_FLUID;

export const MOTION_CLOSE: Transition = {
  duration: 0.16,
  ease: EASE_PRECISE,
};

/** Kompatibilitäts-Aliase */
export const SPRING_UI: Transition = SPRING_FLUID;
export const SPRING_GESTURE: Transition = SPRING_CARD_GESTURE;

export const REDUCED_FADE: Transition = {
  duration: 0.01,
  ease: "linear",
};
