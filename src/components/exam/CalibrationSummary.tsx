"use client";

import React from "react";
import { CheckCircle2, Circle, Compass } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { computeBrierScore } from "@/lib/forgettingCurve";
import { pick } from "@/lib/i18n";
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
  const { locale } = useLearning();
  const masteredCount = concepts.filter((c) => c.mastered).length;

  const avgConfidenceProb =
    attempts.length > 0
      ? attempts.reduce((acc, a) => acc + a.confidence * 0.2, 0) /
        attempts.length
      : null;

  const actualAccuracy =
    attempts.length > 0
      ? attempts.filter((a) => a.isCorrect).length / attempts.length
      : null;

  const brierScore = computeBrierScore(attempts);

  let calibrationLabel = pick(
    locale,
    "No exam data yet",
    "Noch keine Prüfungsdaten"
  );
  let calibrationNote = pick(
    locale,
    "Complete your first No-AI transfer check with a confidence rating (1–5) to measure your metacognitive calibration.",
    "Absolviere deinen ersten No-AI Transfer-Check mit Sicherheits-Einschätzung (1–5), um deine metakognitive Kalibrierung zu sehen."
  );

  if (avgConfidenceProb !== null && actualAccuracy !== null) {
    const gap = avgConfidenceProb - actualAccuracy;
    const confPct = Math.round(avgConfidenceProb * 100);
    const accPct = Math.round(actualAccuracy * 100);
    if (Math.abs(gap) <= 0.15) {
      calibrationLabel = pick(locale, "Well Calibrated", "Gut kalibriert");
      calibrationNote = pick(
        locale,
        `Your predicted confidence (${confPct}%) aligns closely with your actual accuracy (${accPct}%).`,
        `Deine geschätzte Sicherheit (${confPct} %) deckt sich gut mit deiner tatsächlichen Trefferquote (${accPct} %).`
      );
    } else if (gap > 0.15) {
      calibrationLabel = pick(
        locale,
        "Overconfidence Detected",
        "Überschätzung erkannt"
      );
      calibrationNote = pick(
        locale,
        `Predicted confidence (${confPct}%) exceeds your actual accuracy (${accPct}%). Use unassisted recall more frequently before exams.`,
        `Geschätzte Sicherheit (${confPct} %) liegt über deiner tatsächlichen Quote (${accPct} %). Nutze häufiger unassistierten Abruf vor Klausuren.`
      );
    } else {
      calibrationLabel = pick(
        locale,
        "Underconfidence Detected",
        "Unterschätzung erkannt"
      );
      calibrationNote = pick(
        locale,
        `Your actual accuracy (${accPct}%) exceeds your self-rated confidence (${confPct}%).`,
        `Deine tatsächliche Trefferquote (${accPct} %) übertrifft dein eigenes Sicherheitsgefühl (${confPct} %).`
      );
    }
  }

  return (
    <section className="grid gap-4 md:grid-cols-12">
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:col-span-5">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
          <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>
            {pick(
              locale,
              "Metacognitive Calibration",
              "Metakognitive Kalibrierung"
            )}
          </span>
        </div>
        <h3 className="mt-2 font-serif text-xl font-medium text-[var(--text-primary)]">
          {calibrationLabel}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {calibrationNote}
        </p>
        {attempts.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border-hairline)] pt-3 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
            <span>
              {pick(locale, "Attempts", "Versuche")}: {attempts.length}
            </span>
            <span>
              {pick(locale, "Accuracy", "Trefferquote")}:{" "}
              {Math.round((actualAccuracy ?? 0) * 100)}%
            </span>
            {brierScore !== null && (
              <span
                title={pick(
                  locale,
                  "Brier Score: 0.00 = perfect metacognitive calibration, 0.25 = random guessing",
                  "Brier-Score: 0.00 = perfekte metakognitive Kalibrierung, 0.25 = Zufallsniveau"
                )}
                className="text-[var(--accent)]"
              >
                Brier: {brierScore.toFixed(3)}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            {pick(
              locale,
              "Competency Overview (unassisted first attempts only)",
              "Kompetenz-Übersicht (nur unassistierte Erstversuche)"
            )}
          </span>
          <StatusBadge
            variant={masteredCount > 0 ? "mastered" : "neutral"}
            label={pick(
              locale,
              `${masteredCount} of ${concepts.length} mastered`,
              `${masteredCount} von ${concepts.length} gemeistert`
            )}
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
                      label={
                        c.mastered
                          ? pick(locale, "Mastered", "Gemeistert")
                          : pick(locale, "Open", "Offen")
                      }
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
