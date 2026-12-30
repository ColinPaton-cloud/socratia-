"use client";

import React from "react";
import { WifiSlash } from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";

/**
 * Pflicht-Zustand 4 (Offline State):
 * Ruhiger, nicht-pulsierender Statushinweis bei fehlender Verbindung.
 * Lokales Weiterlernen (Skripte, FSRS, deterministische Prüfungen) bleibt uneingeschränkt aktiv.
 */
export function OfflineBanner() {
  const { isOffline, locale } = useLearning();
  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-sm text-[var(--ink-primary)]"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2.5">
        <WifiSlash
          size={18}
          weight="regular"
          className="shrink-0 text-[var(--feedback-warn)]"
          aria-hidden="true"
        />
        <span>
          {pick(
            locale,
            "Offline mode active: scripts, FSRS cards, and exam checks remain locally available. AI replies require a connection.",
            "Offline-Modus aktiv: Skripte, FSRS-Karten und Prüfungs-Check bleiben lokal nutzbar. KI-Rückfragen benötigen wieder eine Verbindung."
          )}
        </span>
      </div>
    </div>
  );
}
