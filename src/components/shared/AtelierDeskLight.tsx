"use client";

import React, { useEffect } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

/**
 * Ultra-subtle warm desk-lamp cursor light on the Atelier dot-grid canvas.
 * - Pure GPU `transform` via Framer Motion MotionValues (zero React re-renders!)
 * - Strictly warm archival terracotta/stone tint at ~3.5% opacity (zero neon/purple)
 * - Automatically disabled when `prefers-reduced-motion` is enabled or on coarse pointers
 */
export function AtelierDeskLight() {
  const reducedMotion = useReducedMotion();
  const rawX = useMotionValue(-600);
  const rawY = useMotionValue(-600);
  const x = useSpring(rawX, { stiffness: 180, damping: 32, mass: 0.6 });
  const y = useSpring(rawY, { stiffness: 180, damping: 32, mass: 0.6 });

  useEffect(() => {
    if (reducedMotion) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    const onMove = (e: PointerEvent) => {
      rawX.set(e.clientX - 260);
      rawY.set(e.clientY - 260);
    };
    const onLeave = () => {
      rawX.set(-600);
      rawY.set(-600);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [reducedMotion, rawX, rawY]);

  if (reducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y }}
      className="pointer-events-none fixed left-0 top-0 z-0 h-[520px] w-[520px] rounded-full opacity-[0.045] will-change-transform dark:opacity-[0.055]"
    >
      <div
        className="h-full w-full rounded-full"
        style={{
          background:
            "radial-gradient(circle, var(--accent) 0%, transparent 68%)",
        }}
      />
    </motion.div>
  );
}
