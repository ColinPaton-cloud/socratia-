"use client";

import React, { useEffect } from "react";
import { ArrowCounterClockwise, WarningCircle } from "@phosphor-icons/react";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AppErrorBoundary({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    // Log only error name & digest (no student prompts or PII)
    console.error("[Socratia ErrorBoundary]", error.name, error.digest ?? "");
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[var(--bg-canvas)] px-4 py-12 text-[var(--ink-primary)]">
      <section
        role="alert"
        className="w-full max-w-lg rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <WarningCircle
            size={22}
            weight="fill"
            className="mt-0.5 shrink-0 text-[var(--feedback-warn)]"
          />
          <div>
            <h1 className="text-lg font-semibold text-[var(--ink-primary)]">
              Ein unerwarteter Fehler ist aufgetreten
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Die aktuelle Ansicht konnte nicht gerendert werden. Dein
              bisheriger Lernstand bleibt lokal im Browser gespeichert.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={reset}
                className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
              >
                <ArrowCounterClockwise size={16} weight="regular" />
                <span>Erneut versuchen</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-secondary pressable inline-flex min-h-[44px] items-center rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
              >
                <span>Seite neu laden</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
