"use client";

import React, { useState } from "react";
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  CheckCircle,
  Circle,
  PaperPlaneTilt,
  WarningCircle,
  WifiSlash,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { DelayedSkeleton } from "@/components/shared/DelayedSkeleton";
import { MathText } from "@/components/shared/MathText";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type {
  ConceptDefinition,
  Course,
  FeynmanEvaluationResult,
} from "@/types/learning";

interface FeynmanWorkspaceProps {
  course: Course;
  selectedConcept: ConceptDefinition;
}

export function FeynmanWorkspace({
  course,
  selectedConcept,
}: FeynmanWorkspaceProps) {
  const { locale, isOffline, scrollToPassage } = useLearning();
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FeynmanEvaluationResult | null>(null);

  const runEvaluation = async () => {
    if (!explanation.trim() || loading) return;
    if (explanation.trim().length < 20) {
      setError(
        pick(
          locale,
          "Write at least one or two complete sentences explaining the concept so misconceptions and missing causal links can be checked.",
          "Bitte erkläre das Konzept in mindestens ein bis zwei eigenen Sätzen, damit Denkfehler und fehlende Kausalglieder präzise geprüft werden können."
        )
      );
      return;
    }
    if (isOffline) {
      setError(
        pick(
          locale,
          "Offline mode active. Feynman script checking requires a network connection.",
          "Offline-Modus aktiv. Der Abgleich deiner Erklärung mit dem Skript benötigt eine Internetverbindung."
        )
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/feynman", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "feynman",
          conceptTitle: selectedConcept.title,
          submission: explanation,
          preferredPassageId: selectedConcept.passageId,
          chunks: course.chunks,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ??
            pick(locale, "Evaluation failed.", "Auswertung fehlgeschlagen.")
        );
        return;
      }
      setResult(data.result as FeynmanEvaluationResult);
    } catch {
      setError(
        pick(
          locale,
          "Network error while auditing your Feynman explanation.",
          "Netzwerkfehler beim Prüfen deiner Feynman-Erklärung."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runEvaluation();
  };

  return (
    <section className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <h2 className="text-[1.25rem] font-semibold leading-snug text-[var(--ink-primary)] sm:text-[1.563rem]">
          {pick(
            locale,
            `Explain "${selectedConcept.title}" in your own words`,
            `Erkläre „${selectedConcept.title}“ in eigenen Worten`
          )}
        </h2>
        <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
          {pick(
            locale,
            "Explain the concept without looking at the script. Socratia audits your reasoning against the uploaded script passages and asks one targeted follow-up question.",
            "Erkläre das Konzept ohne Blick ins Skript. Socratia prüft deine Ausführung gegen die Skript-Passagen und stellt eine gezielte Rückfrage."
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {isOffline && (
          <p className="flex items-center gap-1.5 text-xs text-[var(--feedback-warn)]">
            <WifiSlash size={15} weight="regular" />
            <span>
              {pick(
                locale,
                "Offline: AI rubric check is paused until connection returns.",
                "Offline: Die KI-Rubrik-Prüfung ist pausiert, bis wieder eine Verbindung besteht."
              )}
            </span>
          </p>
        )}

        <textarea
          rows={5}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder={pick(
            locale,
            `Describe the definition, causal mechanism, and a concrete consequence of "${selectedConcept.title}"…`,
            `Beschreibe Definition, Kausalmechanismus und eine typische Folge von „${selectedConcept.title}“ …`
          )}
          className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-base leading-relaxed text-[var(--ink-primary)] placeholder:text-sm placeholder:text-[var(--ink-secondary)]"
        />

        {loading && <DelayedSkeleton lines={3} />}

        {error && (
          <div
            role="alert"
            className="rounded-[6px] border border-[var(--feedback-warn)] bg-[var(--bg-canvas)] p-3.5 text-xs"
          >
            <div className="flex items-start gap-2">
              <WarningCircle
                size={16}
                weight="fill"
                className="mt-0.5 shrink-0 text-[var(--feedback-warn)]"
              />
              <div className="flex-1">
                <p className="font-medium text-[var(--ink-primary)]">{error}</p>
                <p className="mt-1 text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "Your draft and study progress remain safely stored locally in this browser.",
                    "Dein Entwurf und bisheriger Lernstand bleiben lokal im Browser gespeichert."
                  )}
                </p>
                {!isOffline && (
                  <button
                    type="button"
                    onClick={() => void runEvaluation()}
                    className="btn-secondary pressable mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium"
                  >
                    <ArrowCounterClockwise size={14} weight="regular" />
                    <span>{pick(locale, "Try again", "Erneut versuchen")}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-[var(--ink-secondary)]">
            {pick(
              locale,
              "Citation contract active · Unsupported topics trigger abstention",
              "Quellen-Vertrag aktiv · Unbelegte Themen lösen Abstention aus"
            )}
          </span>
          <button
            type="submit"
            disabled={loading || !explanation.trim() || isOffline}
            className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium disabled:opacity-45 sm:min-h-[40px]"
          >
            <PaperPlaneTilt size={15} weight="fill" />
            <span>
              {loading
                ? pick(locale, "Auditing against script…", "Prüfe gegen Skript …")
                : pick(locale, "Check explanation", "Erklärung prüfen")}
            </span>
          </button>
        </div>
      </form>

      {result && (
        <div className="mt-6 space-y-5 border-t border-[var(--border-subtle)] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge
              variant={result.abstained ? "warning" : "accent"}
              label={
                result.abstained
                  ? pick(
                      locale,
                      "Abstention · Not supported in script",
                      "Abstention · Nicht im Skript belegt"
                    )
                  : pick(
                      locale,
                      "Structured rubric evaluation",
                      "Strukturierte Rubrik-Auswertung"
                    )
              }
            />
            <span className="font-mono text-xs text-[var(--ink-secondary)]">
              {result.mode === "gemini" ? "JSON-Schema" : "Lokal / Fallback"}
            </span>
          </div>

          {/* Flat divided rubric sections (no 3-column nested card grid) */}
          {!result.abstained && (
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              <div className="py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                  <CheckCircle
                    size={16}
                    weight="fill"
                    className="text-[var(--feedback-ok)]"
                  />
                  <span>
                    {pick(locale, "Accurately captured", "Korrekt erfasst")}
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {result.korrektErfasst.length === 0 ? (
                    <li>
                      {pick(
                        locale,
                        "No clearly verified points detected.",
                        "Keine eindeutig belegten Punkte erkannt."
                      )}
                    </li>
                  ) : (
                    result.korrektErfasst.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))
                  )}
                </ul>
              </div>

              <div className="py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                  <Circle
                    size={16}
                    weight="regular"
                    className="text-[var(--accent-primary)]"
                  />
                  <span>
                    {pick(
                      locale,
                      "Missing causal links",
                      "Fehlende Kausalglieder"
                    )}
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {result.fehlendeKausalglieder.length === 0 ? (
                    <li>
                      {pick(
                        locale,
                        "No major causal gaps identified.",
                        "Keine wesentlichen Lücken festgestellt."
                      )}
                    </li>
                  ) : (
                    result.fehlendeKausalglieder.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))
                  )}
                </ul>
              </div>

              <div className="py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                  <WarningCircle
                    size={16}
                    weight="fill"
                    className="text-[var(--feedback-warn)]"
                  />
                  <span>
                    {pick(
                      locale,
                      "Specific misconceptions",
                      "Konkrete Denkfehler"
                    )}
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {result.konkreteDenkfehler.length === 0 ? (
                    <li>
                      {pick(
                        locale,
                        "No direct contradictions to the script found.",
                        "Keine direkten Widersprüche zum Skript erkannt."
                      )}
                    </li>
                  ) : (
                    result.konkreteDenkfehler.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          )}

          <div className="rounded-[6px] bg-[var(--bg-subtle)] p-4">
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              {pick(
                locale,
                "Targeted Socratic follow-up",
                "Präzise sokratische Rückfrage"
              )}
            </p>
            <div className="mt-1.5 text-base font-medium text-[var(--ink-primary)]">
              <MathText text={result.praeziseRueckfrage} />
            </div>

            {result.citations.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.citations.map((cit) => (
                  <button
                    key={cit.passageId}
                    type="button"
                    onClick={() => scrollToPassage(cit.passageId, course.id)}
                    className="pressable inline-flex min-h-[36px] items-center gap-1 rounded-[4px] bg-[var(--highlight-bg)] px-2.5 font-mono text-xs font-medium text-[var(--highlight-ink)]"
                  >
                    <span>{cit.label}</span>
                    <ArrowUpRight size={13} weight="regular" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
