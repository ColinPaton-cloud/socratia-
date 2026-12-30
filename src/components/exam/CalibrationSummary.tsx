"use client";

import React from "react";
import { CheckCircle, Circle, Compass } from "@phosphor-icons/react";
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
    "Complete your first No-AI transfer check with a confidence rating (1–5) to measure calibration.",
    "Absolviere deinen ersten No-AI-Transfer-Check mit Sicherheits-Einschätzung (1–5), um deine Kalibrierung zu messen."
  );

  if (avgConfidenceProb !== null && actualAccuracy !== null) {
    const gap = avgConfidenceProb - actualAccuracy;
    const confPct = Math.round(avgConfidenceProb * 100);
    const accPct = Math.round(actualAccuracy * 100);
    if (Math.abs(gap) <= 0.15) {
      calibrationLabel = pick(locale, "Well calibrated", "Gut kalibriert");
      calibrationNote = pick(
        locale,
        `Predicted confidence (${confPct}%) aligns with actual accuracy (${accPct}%).`,
        `Geschätzte Sicherheit (${confPct} %) deckt sich mit deiner tatsächlichen Trefferquote (${accPct} %).`
      );
    } else if (gap > 0.15) {
      calibrationLabel = pick(
        locale,
        "Overconfidence detected",
        "Überschätzung erkannt"
      );
      calibrationNote = pick(
        locale,
        `Predicted confidence (${confPct}%) exceeds actual accuracy (${accPct}%).`,
        `Geschätzte Sicherheit (${confPct} %) liegt über deiner tatsächlichen Trefferquote (${accPct} %).`
      );
    } else {
      calibrationLabel = pick(
        locale,
        "Underconfidence detected",
        "Unterschätzung erkannt"
      );
      calibrationNote = pick(
        locale,
        `Actual accuracy (${accPct}%) exceeds self-rated confidence (${confPct}%).`,
        `Deine tatsächliche Trefferquote (${accPct} %) übertrifft dein eigenes Sicherheitsgefühl (${confPct} %).`
      );
    }
  }

  return (
    <section className="grid gap-6 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:grid-cols-12">
      <div className="md:col-span-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
          <Compass size={15} weight="regular" className="text-[var(--accent-primary)]" />
          <span>
            {pick(
              locale,
              "Metacognitive calibration",
              "Metakognitive Kalibrierung"
            )}
          </span>
        </div>
        <h3 className="mt-2 text-lg font-semibold text-[var(--ink-primary)]">
          {calibrationLabel}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {calibrationNote}
        </p>
        {attempts.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
            <span>
              {pick(locale, "Attempts", "Versuche")}: {attempts.length}
            </span>
            <span>
              {pick(locale, "Accuracy", "Quote")}:{" "}
              {Math.round((actualAccuracy ?? 0) * 100)}%
            </span>
            {brierScore !== null && (
              <span className="font-medium text-[var(--accent-primary)]">
                Brier: {brierScore.toFixed(3)}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4 md:col-span-7 md:border-l md:border-t-0 md:pl-6 md:pt-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--ink-secondary)]">
            {pick(
              locale,
              "Competency overview (unassisted first attempts)",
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

        <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
          {concepts.map((c) => {
            const pct = Math.round(c.pKnown * 100);
            return (
              <li key={c.conceptId} className="py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {c.mastered ? (
                      <CheckCircle
                        size={16}
                        weight="fill"
                        className="shrink-0 text-[var(--feedback-ok)]"
                      />
                    ) : (
                      <Circle
                        size={15}
                        weight="regular"
                        className="shrink-0 text-[var(--ink-secondary)]"
                      />
                    )}
                    <span className="text-sm font-medium text-[var(--ink-primary)]">
                      {c.conceptTitle}
                    </span>
                  </div>

                  <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                    P(known) {pct}%
                  </span>
                </div>

                <div className="mt-2 h-1 w-full overflow-hidden rounded-[2px] bg-[var(--border-subtle)]">
                  <div
                    className="h-full w-full origin-left bg-[var(--accent-primary)] transition-transform duration-150"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, c.pKnown))})`,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
