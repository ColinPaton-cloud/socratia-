"use client";

import React, { useEffect, useState } from "react";

interface DelayedSkeletonProps {
  active?: boolean;
  delayMs?: number;
  lines?: number;
  label?: string;
  className?: string;
}

/**
 * Pflicht-Zustand 2 (Loading State):
 * Erscheint erst nach 200 ms Verzögerung als maßhaltiges Skeleton ohne Flackern oder Pulsieren.
 */
export function DelayedSkeleton({
  active = true,
  delayMs = 200,
  lines = 3,
  label = "Inhalt wird geladen",
  className = "",
}: DelayedSkeletonProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [active, delayMs]);

  if (!active || !visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`space-y-3 py-3 ${className}`.trim()}
    >
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-4 rounded-[4px] bg-[var(--bg-subtle)]"
          style={{
            width: idx === 0 ? "62%" : idx === lines - 1 ? "78%" : "100%",
          }}
        />
      ))}
    </div>
  );
}
