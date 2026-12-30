"use client";

import React from "react";
import { DownloadSimple, HardDrives, WifiSlash } from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";

/**
 * Pflicht-Zustand 4 (Offline State) & Storage-Resilienz (QuotaExceededError):
 * Ruhiger, nicht-pulsierender Statushinweis bei fehlender Verbindung oder vollem Browser-Speicher.
 * Lokales Weiterlernen (Skripte, FSRS, deterministische Prüfungen) bleibt uneingeschränkt im RAM aktiv.
 */
export function OfflineBanner() {
  const {
    isOffline,
    storageQuotaWarning,
    exportWorkspaceBackupJson,
    locale,
  } = useLearning();

  if (!isOffline && !storageQuotaWarning) return null;

  return (
    <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm text-[var(--ink-primary)]">
      {isOffline && (
        <div role="status" className="px-4 py-2.5">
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
      )}

      {storageQuotaWarning && (
        <div
          role="alert"
          className={`px-4 py-2.5 ${isOffline ? "border-t border-[var(--border-subtle)]" : ""}`}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <HardDrives
                size={18}
                weight="regular"
                className="shrink-0 text-[var(--feedback-warn)]"
                aria-hidden="true"
              />
              <span>
                {pick(
                  locale,
                  "Browser storage limit reached. Your active session stays safe in memory — save a JSON backup before closing this tab.",
                  "Browser-Speicherlimit erreicht. Dein aktiver Lernstand bleibt sicher im Arbeitsspeicher — sichere vor dem Schließen ein JSON-Backup."
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={exportWorkspaceBackupJson}
              className="btn-secondary pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] px-3 text-xs font-medium"
            >
              <DownloadSimple size={15} weight="regular" />
              <span>
                {pick(locale, "Save backup (.json)", "Backup (.json) sichern")}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
