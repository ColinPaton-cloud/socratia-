"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  CheckCircle,
  Cpu,
  PaperPlaneTilt,
  Scales,
  WarningCircle,
  WifiSlash,
} from "@phosphor-icons/react";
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
import { DelayedSkeleton } from "@/components/shared/DelayedSkeleton";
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
  const { locale, isOffline, recordBktEvidence, scrollToPassage } =
    useLearning();
  const modeMeta = getScaffoldingModeLabel(activeMode, locale);

  const [selfExpInputs, setSelfExpInputs] = useState<Record<number, string>>(
    {}
  );
  const [selfExpFeedback, setSelfExpFeedback] = useState<
    Record<number, { passed: boolean; modelAnswer: string }>
  >({});

  const [completionInputs, setCompletionInputs] = useState<
    Record<number, string>
  >({});
  const [completionResults, setCompletionResults] = useState<
    Record<number, { correct: boolean; message: string }>
  >({});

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

      recordBktEvidence(task.conceptId, {
        correct: diag.isCorrect,
        isFirstAttempt: isFirst,
        usedHints: false,
        aiAssisted: false,
        source: "practice_lab",
      });
    } else {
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
        matchedSteps: kwEval.passed
          ? ["Schlüsselkonzepte aus Skript erkannt"]
          : [],
        missingSteps: kwEval.passed
          ? []
          : ["Zentrale Skriptbegriffe präzisieren"],
        diagnosticCode: kwEval.passed ? "CORRECT" : "NUMERIC_MISMATCH",
        summaryDe: kwEval.passed
          ? "Dein Transfer-Ansatz deckt die zentralen Fachbegriffe und Zusammenhänge dieses Abschnitts ab."
          : "Prüfe deinen Ansatz nochmals anhand der Skript-Stelle; zentrale Schlüsselbegriffe oder der Kausalschritt fehlen noch.",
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

  const runArgumentativeEvaluation = async () => {
    if (!transferInput.trim() || argLoading) return;
    if (isOffline) {
      setArgError(
        pick(
          locale,
          "Offline mode active. Rubric evaluation via LLM requires a network connection.",
          "Offline-Modus aktiv. Die Rubrik-Auswertung benötigt eine Internetverbindung."
        )
      );
      return;
    }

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
        setArgError(
          data.error ??
            pick(locale, "Evaluation failed.", "Bewertung fehlgeschlagen.")
        );
        return;
      }
      setArgResult(data.result as ArgumentativeEvaluationResult);
    } catch {
      setArgError(
        pick(
          locale,
          "Network error during rubric evaluation.",
          "Netzwerkfehler bei der Rubrik-Prüfung."
        )
      );
    } finally {
      setArgLoading(false);
    }
  };

  const handleArgumentativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runArgumentativeEvaluation();
  };

  const rubricBadgeVariant = (
    status: "vollstaendig" | "teilweise" | "fehlend"
  ) => {
    if (status === "vollstaendig") return "mastered" as const;
    if (status === "teilweise") return "highlight" as const;
    return "warning" as const;
  };

  const rubricBadgeLabel = (
    status: "vollstaendig" | "teilweise" | "fehlend"
  ) => {
    if (locale === "en") {
      if (status === "vollstaendig") return "complete";
      if (status === "teilweise") return "partial";
      return "missing";
    }
    if (status === "vollstaendig") return "vollständig";
    return status;
  };

  return (
    <section className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
      {/* Mode & Profile Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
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
                label={pick(locale, "Manual mode", "Manueller Modus")}
              />
            )}
          </div>
          <h2 className="mt-2.5 text-[1.25rem] font-semibold leading-snug text-[var(--ink-primary)] sm:text-[1.563rem]">
            {task.title}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {modeMeta.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => scrollToPassage(task.passageId, course.id)}
          className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-3 font-mono text-xs sm:min-h-[40px]"
        >
          <span>{pick(locale, "Open script passage", "Skriptstelle öffnen")}</span>
          <ArrowUpRight size={14} weight="regular" />
        </button>
      </div>

      {/* Problem Statement (flat subtle band, no nested card border) */}
      <div className="mt-5 rounded-[6px] bg-[var(--bg-subtle)] p-4">
        <p className="text-xs font-medium text-[var(--ink-secondary)]">
          {pick(locale, "Problem statement", "Aufgabenstellung")} ·{" "}
          {task.profile === "quantitative"
            ? pick(
                locale,
                "STEM / Quantitative (deterministic value & unit check)",
                "MINT / Quantitativ (deterministische Zahlen- & Einheitenprüfung)"
              )
            : pick(
                locale,
                "Law / Humanities (atomic 4-part rubric)",
                "Geistes-/Rechtswissenschaften (atomare 4-Teile-Rubrik)"
              )}
        </p>
        <div className="study-prose mt-2 text-base">
          <MathText text={task.prompt} />
        </div>
      </div>

      {/* MODE 1: WORKED EXAMPLE */}
      {activeMode === "worked_example" && (
        <div className="mt-6 divide-y divide-[var(--border-subtle)]">
          {task.workedExampleSteps.map((step) => {
            const fb = selfExpFeedback[step.stepNumber];
            return (
              <div key={step.stepNumber} className="py-5 first:pt-0 last:pb-0">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                    {pick(
                      locale,
                      `Step 0${step.stepNumber}`,
                      `Schritt 0${step.stepNumber}`
                    )}
                  </span>
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {step.title}
                  </span>
                </div>
                <div className="study-prose mt-2 text-base">
                  <MathText text={step.body} />
                </div>

                {step.selfExplanationQuestion && (
                  <div className="mt-4 rounded-[6px] bg-[var(--bg-subtle)] p-4">
                    <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                      {pick(
                        locale,
                        "Self-explanation check",
                        "Self-Explanation-Zwischenfrage"
                      )}
                    </p>
                    <p className="mt-1 text-base font-medium text-[var(--ink-primary)]">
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
                        "Begründe kurz in eigenen Worten …"
                      )}
                      className="mt-2.5 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                    />
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCheckSelfExplanation(step.stepNumber)
                        }
                        className="btn-accent pressable min-h-[44px] rounded-[6px] px-4 text-xs font-medium sm:min-h-[40px]"
                      >
                        {pick(locale, "Check reasoning", "Begründung prüfen")}
                      </button>
                      {fb && (
                        <StatusBadge
                          variant={fb.passed ? "mastered" : "warning"}
                          label={
                            fb.passed
                              ? pick(
                                  locale,
                                  "Core principle matched",
                                  "Kernprinzip erkannt"
                                )
                              : pick(
                                  locale,
                                  "Compare with reference",
                                  "Mit Kernbegründung abgleichen"
                                )
                          }
                        />
                      )}
                    </div>
                    {fb && (
                      <p className="mt-3 border-t border-[var(--border-subtle)] pt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        <strong className="text-[var(--ink-primary)]">
                          {pick(
                            locale,
                            "Reference rationale: ",
                            "Muster-Begründung: "
                          )}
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

      {/* MODE 2: COMPLETION PROBLEM */}
      {activeMode === "completion" && (
        <div className="mt-6 space-y-5">
          <div className="divide-y divide-[var(--border-subtle)]">
            {task.completionSteps.map((step) => {
              const res = completionResults[step.stepNumber];
              return (
                <div key={step.stepNumber} className="py-4 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-mono text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                        {pick(
                          locale,
                          `Step 0${step.stepNumber}`,
                          `Schritt 0${step.stepNumber}`
                        )}
                      </span>
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {step.title}
                      </span>
                    </div>
                    <StatusBadge
                      variant={step.isBlank ? "accent" : "neutral"}
                      label={
                        step.isBlank
                          ? pick(locale, "Complete yourself", "Selbst ergänzen")
                          : pick(locale, "Given", "Vorgegeben")
                      }
                    />
                  </div>

                  <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                    {step.prompt}
                  </p>

                  {!step.isBlank && step.prefilled ? (
                    <div className="mt-2.5 rounded-[6px] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono text-xs text-[var(--ink-primary)]">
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
                        placeholder={pick(
                          locale,
                          "Enter your intermediate step…",
                          "Zwischenschritt hier eintragen …"
                        )}
                        className="min-h-[44px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 font-mono text-sm text-[var(--ink-primary)] sm:min-h-[40px]"
                      />
                      {res && (
                        <div className="flex items-start gap-2 rounded-[6px] bg-[var(--bg-subtle)] p-3 text-sm">
                          {res.correct ? (
                            <CheckCircle
                              size={18}
                              weight="fill"
                              className="mt-0.5 shrink-0 text-[var(--feedback-ok)]"
                            />
                          ) : (
                            <WarningCircle
                              size={18}
                              weight="fill"
                              className="mt-0.5 shrink-0 text-[var(--feedback-warn)]"
                            />
                          )}
                          <span className="text-[var(--ink-primary)]">
                            {res.message}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCheckCompletion}
              className="btn-accent pressable min-h-[44px] rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
            >
              {pick(
                locale,
                "Check steps deterministically",
                "Ergänzte Schritte prüfen"
              )}
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: FREE TRANSFER */}
      {activeMode === "transfer" && (
        <div className="mt-6 space-y-5">
          {task.profile === "quantitative" ? (
            <form
              onSubmit={handleQuantitativeTransferSubmit}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <Cpu size={16} weight="regular" className="shrink-0 text-[var(--accent-primary)]" />
                <span>
                  {pick(
                    locale,
                    "Deterministic STEM check: numeric value, sign, scaling, and unit are verified in TypeScript.",
                    "Deterministische MINT-Prüfung: Zahlenwert, Vorzeichen, Skalierung und Einheit werden lokal in TypeScript geprüft."
                  )}
                </span>
              </div>

              <textarea
                rows={3}
                value={transferInput}
                onChange={(e) => setTransferInput(e.target.value)}
                placeholder={pick(
                  locale,
                  "Enter your calculation steps and final value (including sign and unit if required)…",
                  "Rechenweg und Endergebnis (ggf. mit Vorzeichen und Einheit €) eingeben …"
                )}
                className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-sm text-[var(--ink-primary)]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                  {transferAttempts === 0
                    ? pick(
                        locale,
                        "Unassisted first attempt updates BKT P(known)",
                        "Unassistierter Erstversuch aktualisiert BKT P(known)"
                      )
                    : pick(
                        locale,
                        `Attempt #${transferAttempts + 1} (BKT updates on first attempt only)`,
                        `Versuch #${transferAttempts + 1} (BKT nur bei Erstversuch)`
                      )}
                </span>
                <button
                  type="submit"
                  className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
                >
                  <PaperPlaneTilt size={15} weight="fill" />
                  <span>{pick(locale, "Check answer", "Antwort prüfen")}</span>
                </button>
              </div>

              {quantDiagnostic && (
                <div className="rounded-[6px] bg-[var(--bg-subtle)] p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge
                      variant={
                        quantDiagnostic.isCorrect ? "mastered" : "warning"
                      }
                      label={`Diagnose: ${quantDiagnostic.diagnosticCode}`}
                    />
                    {quantDiagnostic.parsedValue !== null && (
                      <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                        {pick(locale, "Parsed value", "Erkannter Wert")}:{" "}
                        {quantDiagnostic.parsedValue}{" "}
                        {quantDiagnostic.parsedUnit ?? "(dimensionslos)"}
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-[var(--ink-primary)]">
                    {quantDiagnostic.summaryDe}
                  </p>
                  {quantDiagnostic.matchedSteps.length > 0 && (
                    <p className="mt-1.5 font-mono text-xs text-[var(--ink-secondary)]">
                      {pick(locale, "Recognized steps", "Erkannte Zwischenschritte")}:{" "}
                      {quantDiagnostic.matchedSteps.join(" · ")}
                    </p>
                  )}

                  {fadingNotice?.shouldStepBack && onReversibleStepBack && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                      <span className="text-xs leading-relaxed text-[var(--ink-primary)]">
                        {fadingNotice.explanation}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onReversibleStepBack(fadingNotice.recommendedMode)
                        }
                        className="btn-accent pressable min-h-[44px] shrink-0 rounded-[6px] px-3.5 text-xs font-medium sm:min-h-[40px]"
                      >
                        {pick(locale, "Step back one stage", "Eine Stufe zurückgehen")}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleArgumentativeSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <Scales size={16} weight="regular" className="shrink-0 text-[var(--accent-primary)]" />
                <span>
                  {pick(
                    locale,
                    "Atomic 4-part evaluation (Thesis, Evidence, Counterargument, Citations) without ghostwriting.",
                    "Atomare 4-Teile-Bewertung (These, Beleg, Gegenargument, Quellenbindung) ohne Ghostwriting."
                  )}
                </span>
              </div>

              {isOffline && (
                <p className="flex items-center gap-1.5 text-xs text-[var(--feedback-warn)]">
                  <WifiSlash size={15} weight="regular" />
                  <span>
                    {pick(
                      locale,
                      "Offline: AI rubric evaluation is paused until connection returns.",
                      "Offline: KI-Rubrik-Prüfung ist pausiert, bis wieder eine Verbindung besteht."
                    )}
                  </span>
                </p>
              )}

              <textarea
                rows={5}
                value={transferInput}
                onChange={(e) => setTransferInput(e.target.value)}
                placeholder={pick(
                  locale,
                  "Write your structured argument (thesis, evidence from script/statute, and counterargument)…",
                  "Formuliere deine strukturierte Stellungnahme (These, Beleg, Gegenargument) …"
                )}
                className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink-primary)]"
              />

              {argLoading && <DelayedSkeleton lines={3} />}

              {argError && (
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
                      <p className="font-medium text-[var(--ink-primary)]">
                        {argError}
                      </p>
                      <p className="mt-1 text-[var(--ink-secondary)]">
                        {pick(
                          locale,
                          "Your text and study progress remain safely stored locally in this browser.",
                          "Dein Text und bisheriger Lernstand bleiben lokal im Browser gespeichert."
                        )}
                      </p>
                      {!isOffline && (
                        <button
                          type="button"
                          onClick={() => void runArgumentativeEvaluation()}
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

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={argLoading || isOffline || !transferInput.trim()}
                  className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium disabled:opacity-45 sm:min-h-[40px]"
                >
                  <PaperPlaneTilt size={15} weight="fill" />
                  <span>
                    {argLoading
                      ? pick(locale, "Evaluating rubric…", "Rubrik wird ausgewertet …")
                      : pick(locale, "Evaluate rubric", "Nach Rubrik prüfen")}
                  </span>
                </button>
              </div>

              {argResult && (
                <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
                  <dl className="grid gap-4 sm:grid-cols-2">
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
                            "4. Citation anchor",
                            "4. Quellenbindung"
                          ),
                          item: argResult.quellenbindung,
                        },
                      ] as const
                    ).map(({ label, item }) => (
                      <div
                        key={label}
                        className="rounded-[6px] bg-[var(--bg-subtle)] p-3.5"
                      >
                        <dt className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--ink-primary)]">
                            {label}
                          </span>
                          <StatusBadge
                            variant={rubricBadgeVariant(item.erfuellt)}
                            label={rubricBadgeLabel(item.erfuellt)}
                          />
                        </dt>
                        <dd className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {item.begruendung}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <p className="text-base font-medium text-[var(--accent-primary)]">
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
                          className="pressable inline-flex min-h-[36px] items-center gap-1 rounded-[4px] bg-[var(--highlight-bg)] px-2.5 font-mono text-xs font-medium text-[var(--highlight-ink)]"
                        >
                          <span>{cit.label}</span>
                          <ArrowUpRight size={13} weight="regular" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      )}
    </section>
  );
}
