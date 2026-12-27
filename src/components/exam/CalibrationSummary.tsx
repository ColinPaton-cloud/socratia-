"use client";

import React from "react";
import { CheckCircle2, Circle, Compass } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { BktConceptState, ExamAttemptRecord } from "@/types/learning";

interface CalibrationSummaryProps {
  concepts: BktConceptState[];
  attempts: ExamAttemptRecord[];
}

export function CalibrationSummary({
  concepts,
  attempts,
}: CalibrationSummaryProps) {
  const masteredCount = concepts.filter((c) => c.mastered).length;

  // Metacognitive calibration: map confidence 1..5 -> expected probability 0.2..1.0
  const avgConfidenceProb =
    attempts.length > 0
      ? attempts.reduce((acc, a) => acc + a.confidence * 0.2, 0) /
        attempts.length
      : null;

  const actualAccuracy =
    attempts.length > 0
      ? attempts.filter((a) => a.isCorrect).length / attempts.length
      : null;

  let calibrationLabel = "Noch keine Prüfungsdaten";
  let calibrationNote =
    "Absolviere deinen ersten No-AI Transfer-Check mit Sicherheits-Einschätzung (1–5), um deine metakognitive Kalibrierung zu sehen.";

  if (avgConfidenceProb !== null && actualAccuracy !== null) {
    const gap = avgConfidenceProb - actualAccuracy;
    if (Math.abs(gap) <= 0.15) {
      calibrationLabel = "Gut kalibriert";
      calibrationNote = `Deine geschätzte Sicherheit (${Math.round(avgConfidenceProb * 100)} %) deckt sich gut mit deiner tatsächlichen Trefferquote (${Math.round(actualAccuracy * 100)} %).`;
    } else if (gap > 0.15) {
      calibrationLabel = "Überschätzung erkannt";
      calibrationNote = `Geschätzte Sicherheit (${Math.round(avgConfidenceProb * 100)} %) liegt über deiner tatsächlichen Quote (${Math.round(actualAccuracy * 100)} %). Nutze häufiger unassistierten Abruf vor Klausuren.`;
    } else {
      calibrationLabel = "Unterschätzung erkannt";
      calibrationNote = `Deine tatsächliche Trefferquote (${Math.round(actualAccuracy * 100)} %) übertrifft dein eigenes Sicherheitsgefühl (${Math.round(avgConfidenceProb * 100)} %).`;
    }
  }

  return (
    <section className="grid gap-4 md:grid-cols-12">
      {/* Calibration Box */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:col-span-5">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
          <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Metakognitive Kalibrierung</span>
        </div>
        <h3 className="mt-2 font-serif text-xl font-medium text-[var(--text-primary)]">
          {calibrationLabel}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {calibrationNote}
        </p>
        {attempts.length > 0 && (
          <div className="mt-4 flex items-center gap-4 border-t border-[var(--border-hairline)] pt-3 font-mono text-xs text-[var(--text-secondary)]">
            <span>Versuche: {attempts.length}</span>
            <span>
              Trefferquote: {Math.round((actualAccuracy ?? 0) * 100)} %
            </span>
          </div>
        )}
      </div>

      {/* Calm Competency Overview */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            Kompetenz-Übersicht (nur unassistierte Erstversuche)
          </span>
          <StatusBadge
            variant={masteredCount > 0 ? "mastered" : "neutral"}
            label={`${masteredCount} von ${concepts.length} gemeistert`}
          />
        </div>

        <div className="mt-4 space-y-3">
          {concepts.map((c) => {
            const pct = Math.round(c.pKnown * 100);
            return (
              <div
                key={c.conceptId}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {c.mastered ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                    )}
                    <span className="text-xs font-medium text-[var(--text-primary)]">
                      {c.conceptTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      P(known) {pct}%
                    </span>
                    <StatusBadge
                      variant={c.mastered ? "mastered" : "neutral"}
                      label={c.mastered ? "Gemeistert" : "Offen"}
                    />
                  </div>
                </div>

                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--border-hairline)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
