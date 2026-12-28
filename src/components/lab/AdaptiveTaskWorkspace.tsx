"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Scale,
  Send,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import {
  evaluateReversibleFading,
  getScaffoldingModeLabel,
  type ReversibleFadingDecision,
} from "@/lib/bktModel";
import {
  evaluateKeywordChecklist,
  validateQuantitativeAttempt,
  type QuantitativeDiagnostic,
} from "@/lib/domainValidators";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import { MathText } from "@/components/shared/MathText";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type {
  ArgumentativeEvaluationResult,
  BktConceptState,
  Course,
  PracticeTask,
  ScaffoldingMode,
} from "@/types/learning";

interface AdaptiveTaskWorkspaceProps {
  course: Course;
  task: PracticeTask;
  bktState: BktConceptState;
  activeMode: ScaffoldingMode;
  isManualOverride: boolean;
  onReversibleStepBack?: (targetMode: ScaffoldingMode) => void;
}

export function AdaptiveTaskWorkspace({
  course,
  task,
  bktState,
  activeMode,
  isManualOverride,
  onReversibleStepBack,
}: AdaptiveTaskWorkspaceProps) {
  const { locale, recordBktEvidence, scrollToPassage } = useLearning();
  const modeMeta = getScaffoldingModeLabel(activeMode, locale);

  // Worked example self-explanation state
  const [selfExpInputs, setSelfExpInputs] = useState<Record<number, string>>({});
  const [selfExpFeedback, setSelfExpFeedback] = useState<
    Record<number, { passed: boolean; modelAnswer: string }>
  >({});

  // Completion problem state
  const [completionInputs, setCompletionInputs] = useState<
    Record<number, string>
  >({});
  const [completionResults, setCompletionResults] = useState<
    Record<number, { correct: boolean; message: string }>
  >({});

  // Free Transfer state
  const [transferInput, setTransferInput] = useState("");
  const [transferAttempts, setTransferAttempts] = useState(0);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [fadingNotice, setFadingNotice] =
    useState<ReversibleFadingDecision | null>(null);
  const [quantDiagnostic, setQuantDiagnostic] =
    useState<QuantitativeDiagnostic | null>(null);
  const [argResult, setArgResult] =
    useState<ArgumentativeEvaluationResult | null>(null);
  const [argError, setArgError] = useState<string | null>(null);
  const [argLoading, setArgLoading] = useState(false);

  useEffect(() => {
    setSelfExpInputs({});
    setSelfExpFeedback({});
    setCompletionInputs({});
    setCompletionResults({});
    setTransferInput("");
    setTransferAttempts(0);
    setConsecutiveErrors(0);
    setFadingNotice(null);
    setQuantDiagnostic(null);
    setArgResult(null);
    setArgError(null);
  }, [task.id, activeMode]);

  const handleCheckSelfExplanation = (stepNumber: number) => {
    const step = task.workedExampleSteps.find(
      (s) => s.stepNumber === stepNumber
    );
    if (!step) return;
    const answer = selfExpInputs[stepNumber] ?? "";
    const kws = step.selfExplanationExpectedKeywords ?? [];
    const evalRes =
      kws.length > 0
        ? evaluateKeywordChecklist(answer, [
            {
              id: `se-${stepNumber}`,
              criterion: "Kernbegründung",
              expectedKeywords: kws,
            },
          ])
        : { passed: answer.trim().length >= 18 };

    setSelfExpFeedback((prev) => ({
      ...prev,
      [stepNumber]: {
        passed: evalRes.passed,
        modelAnswer:
          step.selfExplanationModelAnswer ??
          "Vergleiche deinen Kausalschritt mit der Definition im Skript.",
      },
    }));
  };

  const handleCheckCompletion = () => {
    const nextResults: Record<number, { correct: boolean; message: string }> =
      {};
    for (const step of task.completionSteps) {
      if (!step.isBlank) continue;
      const val = completionInputs[step.stepNumber] ?? "";
      if (step.quantitativeCheck) {
        const diag = validateQuantitativeAttempt(
          val,
          step.quantitativeCheck,
          locale
        );
        nextResults[step.stepNumber] = {
          correct: diag.isCorrect,
          message: diag.summaryDe,
        };
      } else if (step.expectedKeywords?.length) {
        const kw = evaluateKeywordChecklist(val, [
          {
            id: `comp-${step.stepNumber}`,
            criterion: "Kerngedanke",
            expectedKeywords: step.expectedKeywords,
          },
        ]);
        nextResults[step.stepNumber] = {
          correct: kw.passed,
          message: kw.passed
            ? "Der ergänzte Zwischenschritt deckt die entscheidenden Fachkriterien ab."
            : "Prüfe den Zwischenschritt nochmals anhand des zitierten Abschnitts (wesentliche Schlüsselbegriffe fehlen noch).",
        };
      }
    }
    setCompletionResults(nextResults);

    const anyFailed = Object.values(nextResults).some((r) => !r.correct);
    if (anyFailed) {
      const nextErr = consecutiveErrors + 1;
      setConsecutiveErrors(nextErr);
      const decision = evaluateReversibleFading({
        currentMode: activeMode,
        consecutiveErrors: nextErr,
        locale,
      });
      if (decision.shouldStepBack) setFadingNotice(decision);
    } else {
      setConsecutiveErrors(0);
      setFadingNotice(null);
    }
  };

  const handleQuantitativeTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferInput.trim()) return;

    const isFirst = transferAttempts === 0;
    setTransferAttempts((n) => n + 1);

    if (task.quantitativeCheck) {
      const diag = validateQuantitativeAttempt(
        transferInput,
        task.quantitativeCheck,
        locale
      );
      setQuantDiagnostic(diag);

      if (!diag.isCorrect) {
        const nextErr = consecutiveErrors + 1;
        setConsecutiveErrors(nextErr);
        const decision = evaluateReversibleFading({
          currentMode: activeMode,
          diagnosticCode: diag.diagnosticCode,
          consecutiveErrors: nextErr,
          locale,
        });
        if (decision.shouldStepBack) setFadingNotice(decision);
      } else {
        setConsecutiveErrors(0);
        setFadingNotice(null);
      }

      // Update BKT strictly ONLY on unassisted first attempt
      recordBktEvidence(task.conceptId, {
        correct: diag.isCorrect,
        isFirstAttempt: isFirst,
        usedHints: false,
        aiAssisted: false,
        source: "practice_lab",
      });
    } else {
      // Uploaded quantitative courses without fixed numeric target: evaluate via keyword rubric
      const kws = task.transferControlTask.expectedKeywords ?? [];
      const kwEval =
        kws.length > 0
          ? evaluateKeywordChecklist(transferInput, [
              {
                id: "uploaded-transfer",
                criterion: "Kernbegriffe aus dem Skript",
                expectedKeywords: kws,
              },
            ])
          : { passed: transferInput.trim().length >= 25 };

      setQuantDiagnostic({
        isCorrect: kwEval.passed,
        parsedValue: null,
        parsedUnit: null,
        numericMatch: kwEval.passed,
        unitMatch: true,
        signError: false,
        percentScaleError: false,
        matchedSteps: kwEval.passed ? ["Schlüsselkonzepte aus Skript erkannt"] : [],
        missingSteps: kwEval.passed ? [] : ["Zentrale Skriptbegriffe präzisieren"],
        diagnosticCode: kwEval.passed ? "CORRECT" : "NUMERIC_MISMATCH",
        summaryDe: kwEval.passed
          ? "Dein Transfer-Ansatz deckt die zentralen Fachbegriffe und Zusammenhänge dieses Abschnitts ab."
          : "Prüfe deinen Ansatz nochmals anhand der Skript-Stelle — zentrale Schlüsselbegriffe oder der Kausalschritt fehlen noch.",
      });

      recordBktEvidence(task.conceptId, {
        correct: kwEval.passed,
        isFirstAttempt: isFirst,
        usedHints: false,
        aiAssisted: false,
        source: "practice_lab",
      });
    }
  };

  const handleArgumentativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferInput.trim() || argLoading) return;

    setArgLoading(true);
    setArgError(null);
    try {
      const res = await fetch("/api/feynman", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "argumentative",
          conceptTitle: task.conceptTitle,
          taskPrompt: task.prompt,
          submission: transferInput,
          preferredPassageId: task.passageId,
          chunks: course.chunks,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setArgError(data.error ?? "Bewertung fehlgeschlagen.");
        return;
      }
      setArgResult(data.result as ArgumentativeEvaluationResult);
    } catch {
      setArgError("Netzwerkfehler bei der Rubrik-Prüfung.");
    } finally {
      setArgLoading(false);
    }
  };

  const rubricBadgeVariant = (status: "vollstaendig" | "teilweise" | "fehlend") => {
    if (status === "vollstaendig") return "mastered" as const;
    if (status === "teilweise") return "highlight" as const;
    return "warning" as const;
  };

  const rubricBadgeLabel = (status: "vollstaendig" | "teilweise" | "fehlend") => {
    if (locale === "en") {
      if (status === "vollstaendig") return "complete";
      if (status === "teilweise") return "partial";
      return "missing";
    }
    if (status === "vollstaendig") return "vollständig";
    return status;
  };

  return (
    <motion.div
      key={`${task.id}-${activeMode}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_UI}
      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8"
    >
      {/* Mode & Profile Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge variant="accent" label={modeMeta.badge} />
            <StatusBadge
              variant="neutral"
              label={`P(known) = ${Math.round(bktState.pKnown * 100)} %`}
            />
            {isManualOverride && (
              <StatusBadge
                variant="highlight"
                label={pick(locale, "Manual Test Override", "Manueller Test-Modus")}
              />
            )}
          </div>
          <h2 className="mt-2.5 font-serif text-2xl font-medium text-[var(--text-primary)]">
            {task.title}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {modeMeta.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => scrollToPassage(task.passageId, course.id)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
        >
          <span>{pick(locale, "Open Script Passage", "Skript-Stelle öffnen")}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Original Prompt */}
      <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
          {pick(locale, "Problem Statement", "Aufgabenstellung")} ·{" "}
          {task.profile === "quantitative"
            ? pick(
                locale,
                "STEM / Quantitative (deterministic number & unit validation)",
                "MINT / Quantitativ (deterministische Zahlen-/Einheitenprüfung)"
              )
            : pick(
                locale,
                "Law / Humanities (atomic 4-part rubric, zero ghostwriting)",
                "Geistes-/Rechtswissenschaften (atomare 4-Teile-Rubrik ohne Ghostwriting)"
              )}
        </p>
        <div className="editorial-prose mt-2 text-[17px]">
          <MathText text={task.prompt} />
        </div>
      </div>

      {/* MODE 1: WORKED EXAMPLE + SELF-EXPLANATION (Low P(known) < 0.40) */}
      {activeMode === "worked_example" && (
        <div className="mt-6 space-y-4">
          {task.workedExampleSteps.map((step) => {
            const fb = selfExpFeedback[step.stepNumber];
            return (
              <div
                key={step.stepNumber}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5"
              >
                <div className="flex items-center gap-2 font-mono text-xs text-[var(--accent)]">
                  <span>
                    {pick(locale, `Step 0${step.stepNumber}`, `Schritt 0${step.stepNumber}`)}
                  </span>
                  <span className="text-[var(--text-primary)] font-sans font-semibold">
                    {step.title}
                  </span>
                </div>
                <div className="editorial-prose mt-2 text-[17px]">
                  <MathText text={step.body} />
                </div>

                {step.selfExplanationQuestion && (
                  <div className="mt-4 rounded-xl border border-[var(--highlight-border)] bg-[var(--highlight)]/35 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                      {pick(
                        locale,
                        "Self-Explanation Checkpoint (Required Reflection)",
                        "Self-Explanation-Zwischenfrage (Pflichtreflexion)"
                      )}
                    </p>
                    <p className="mt-1 font-serif text-base font-medium text-[var(--text-primary)]">
                      {step.selfExplanationQuestion}
                    </p>
                    <textarea
                      rows={2}
                      value={selfExpInputs[step.stepNumber] ?? ""}
                      onChange={(e) =>
                        setSelfExpInputs((prev) => ({
                          ...prev,
                          [step.stepNumber]: e.target.value,
                        }))
                      }
                      placeholder={pick(
                        locale,
                        "Explain briefly in your own words…",
                        "Begründe kurz in eigenen Worten…"
                      )}
                      className="mt-2.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCheckSelfExplanation(step.stepNumber)
                        }
                        className="btn-accent rounded-[6px] px-3 py-1.5 font-mono text-xs font-semibold"
                      >
                        {pick(locale, "Check Reasoning", "Begründung prüfen")}
                      </button>
                      {fb && (
                        <StatusBadge
                          variant={fb.passed ? "mastered" : "warning"}
                          label={
                            fb.passed
                              ? pick(
                                  locale,
                                  "Core principle recognized",
                                  "Kernprinzip erkannt"
                                )
                              : pick(
                                  locale,
                                  "Compare with reference",
                                  "Vergleiche mit Kernbegründung"
                                )
                          }
                        />
                      )}
                    </div>
                    {fb && (
                      <p className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">
                          {pick(locale, "Reference rationale: ", "Muster-Begründung: ")}
                        </strong>
                        {fb.modelAnswer}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODE 2: COMPLETION PROBLEM (Medium P(known) 0.40 - 0.74) */}
      {activeMode === "completion" && (
        <div className="mt-6 space-y-4">
          {task.completionSteps.map((step) => {
            const res = completionResults[step.stepNumber];
            return (
              <div
                key={step.stepNumber}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs text-[var(--accent)]">
                    <span>
                      {pick(locale, `Step 0${step.stepNumber}`, `Schritt 0${step.stepNumber}`)}
                    </span>
                    <span className="font-sans font-semibold text-[var(--text-primary)]">
                      {step.title}
                    </span>
                  </div>
                  <StatusBadge
                    variant={step.isBlank ? "accent" : "neutral"}
                    label={
                      step.isBlank
                        ? pick(locale, "Fill in yourself", "Selbst ausfüllen")
                        : pick(locale, "Given", "Vorgegeben")
                    }
                  />
                </div>

                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  {step.prompt}
                </p>

                {!step.isBlank && step.prefilled ? (
                  <div className="mt-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)]">
                    {step.prefilled}
                  </div>
                ) : (
                  <div className="mt-2.5 space-y-2">
                    <input
                      type="text"
                      value={completionInputs[step.stepNumber] ?? ""}
                      onChange={(e) =>
                        setCompletionInputs((prev) => ({
                          ...prev,
                          [step.stepNumber]: e.target.value,
                        }))
                      }
                      placeholder="Deinen Zwischenschritt hier eintragen…"
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)]"
                    />
                    {res && (
                      <div className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs">
                        {res.correct ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                        )}
                        <span className="text-[var(--text-primary)]">
                          {res.message}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCheckCompletion}
              className="btn-accent rounded-[6px] px-4 py-2 font-mono text-xs font-semibold"
            >
              {pick(
                locale,
                "Verify Completed Steps Deterministically",
                "Ergänzte Schritte deterministisch prüfen"
              )}
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: FREE TRANSFER TASK (High P(known) >= 0.75) */}
      {activeMode === "transfer" && (
        <div className="mt-6 space-y-5">
          {task.profile === "quantitative" ? (
            <form
              onSubmit={handleQuantitativeTransferSubmit}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Cpu className="h-4 w-4 text-[var(--accent)]" />
                <span>
                  {pick(
                    locale,
                    "STEM / Quantitative profile: numerical value, sign, scaling & unit are checked deterministically in TypeScript first.",
                    "MINT/VWL-Profil: Zahlenwert, Vorzeichen, Skalierung & Einheit werden zuerst deterministisch in TypeScript geprüft."
                  )}
                </span>
              </div>

              <textarea
                rows={3}
                value={transferInput}
                onChange={(e) => setTransferInput(e.target.value)}
                placeholder={pick(
                  locale,
                  "Enter your steps and final result (including sign and € unit if required) without scaffolding…",
                  "Rechenweg und Endergebnis (ggf. mit Vorzeichen und Einheit €) ohne Vorlage eingeben…"
                )}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 font-mono text-xs text-[var(--text-primary)]"
              />

              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                  {transferAttempts === 0
                    ? pick(
                        locale,
                        "Unassisted first attempt counts toward BKT P(known)",
                        "Unassistierter Erstversuch zählt für BKT P(known)"
                      )
                    : pick(
                        locale,
                        `Attempt #${transferAttempts + 1} (BKT updates on first attempt only)`,
                        `Versuch #${transferAttempts + 1} (BKT nur bei Erstversuch)`
                      )}
                </span>
                <button
                  type="submit"
                  className="btn-accent inline-flex items-center gap-1.5 rounded-[6px] px-4 py-2 font-mono text-xs font-semibold"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {pick(locale, "Check Deterministically", "Deterministisch prüfen")}
                  </span>
                </button>
              </div>

              {quantDiagnostic && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={SPRING_UI}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge
                      variant={
                        quantDiagnostic.isCorrect ? "mastered" : "warning"
                      }
                      label={`Diagnose: ${quantDiagnostic.diagnosticCode}`}
                    />
                    {quantDiagnostic.parsedValue !== null && (
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        Erkannter Wert: {quantDiagnostic.parsedValue}{" "}
                        {quantDiagnostic.parsedUnit ?? "(dimensionslos)"}
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm text-[var(--text-primary)]">
                    {quantDiagnostic.summaryDe}
                  </p>
                  {quantDiagnostic.matchedSteps.length > 0 && (
                    <p className="mt-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
                      Erkannte Zwischenschritte:{" "}
                      {quantDiagnostic.matchedSteps.join(" · ")}
                    </p>
                  )}

                  {fadingNotice?.shouldStepBack && onReversibleStepBack && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 py-2.5">
                      <span className="text-xs leading-relaxed text-[var(--text-primary)]">
                        {fadingNotice.explanation}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onReversibleStepBack(fadingNotice.recommendedMode)
                        }
                        className="btn-accent shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-semibold"
                      >
                        {pick(locale, "Step Back 1 Stage", "1 Stufe zurück")}
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </form>
          ) : (
            /* Argumentative / Law Profile: Atomic 4-part JSON Rubric without ghostwriting */
            <form onSubmit={handleArgumentativeSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Scale className="h-4 w-4 text-[var(--accent)]" />
                <span>
                  {pick(
                    locale,
                    "Law / Humanities profile: atomic evaluation of Thesis, Evidence, Counterargument & Citation Anchor — strictly zero ghostwriting.",
                    "Geistes-/Rechts-Profil: Atomare Prüfung von These, Beleg, Gegenargument & Quellenbindung — strikt ohne Ghostwriting."
                  )}
                </span>
              </div>

              <textarea
                rows={5}
                value={transferInput}
                onChange={(e) => setTransferInput(e.target.value)}
                placeholder={pick(
                  locale,
                  "Write your structured argument (thesis, statutory/script evidence, and a plausible counterargument)…",
                  "Formuliere deine strukturierte Stellungnahme (These, Norm-/Skriptbeleg, mögliches Gegenargument)…"
                )}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]"
              />

              {argError && (
                <p className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--text-primary)]">
                  {argError}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={argLoading}
                  className="btn-accent inline-flex items-center gap-1.5 rounded-[6px] px-4 py-2 font-mono text-xs font-semibold disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {argLoading
                      ? pick(locale, "Evaluating rubric…", "Werte Rubrik aus…")
                      : pick(
                          locale,
                          "Evaluate Against 4-Part Rubric",
                          "Nach 4-Teile-Rubrik prüfen"
                        )}
                  </span>
                </button>
              </div>

              {argResult && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={SPRING_UI}
                  className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        {
                          label: pick(locale, "1. Thesis", "1. These"),
                          item: argResult.these,
                        },
                        {
                          label: pick(locale, "2. Evidence", "2. Beleg"),
                          item: argResult.beleg,
                        },
                        {
                          label: pick(
                            locale,
                            "3. Counterargument",
                            "3. Gegenargument"
                          ),
                          item: argResult.gegenargument,
                        },
                        {
                          label: pick(
                            locale,
                            "4. Citation Anchor",
                            "4. Quellenbindung"
                          ),
                          item: argResult.quellenbindung,
                        },
                      ] as const
                    ).map(({ label, item }) => (
                      <div
                        key={label}
                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {label}
                          </span>
                          <StatusBadge
                            variant={rubricBadgeVariant(item.erfuellt)}
                            label={rubricBadgeLabel(item.erfuellt)}
                          />
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {item.begruendung}
                        </p>
                      </div>
                    ))}
                  </div>

                  <p className="border-l-2 border-[var(--accent)] pl-3 font-serif text-base italic text-[var(--text-primary)]">
                    {argResult.praeziseRueckfrage}
                  </p>

                  {argResult.citations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {argResult.citations.map((cit) => (
                        <button
                          key={cit.passageId}
                          type="button"
                          onClick={() =>
                            scrollToPassage(cit.passageId, course.id)
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--highlight-border)] bg-[var(--highlight)]/70 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-primary)]"
                        >
                          <span>{cit.label}</span>
                          <ArrowUpRight className="h-2.5 w-2.5" />
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </form>
          )}
        </div>
      )}
    </motion.div>
  );
}
