"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BookmarkSimple,
  BookOpen,
  CaretDown,
  CheckCircle,
  Compass,
  LockSimple,
  ShieldCheck,
  ShieldSlash,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { createInitialBktState } from "@/lib/bktModel";
import {
  evaluateKeywordChecklist,
  validateQuantitativeAttempt,
} from "@/lib/domainValidators";
import { computeBrierScore } from "@/lib/forgettingCurve";
import { pick } from "@/lib/i18n";
import { MOTION_OPEN } from "@/lib/motion";
import { ScriptUploadModal } from "@/components/courses/ScriptUploadModal";
import { MathText } from "@/components/shared/MathText";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CalibrationSummary } from "./CalibrationSummary";
import type { ExamQuestion } from "@/types/learning";

const CONFIDENCE_LABELS: Array<{ value: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { value: 1, label: "1 · Geraten" },
  { value: 2, label: "2 · Unsicher" },
  { value: 3, label: "3 · Mittel" },
  { value: 4, label: "4 · Sicher" },
  { value: 5, label: "5 · Sehr sicher" },
];

export function ExamCheckView() {
  const {
    locale,
    state,
    localizedCourses,
    localizedBktStates,
    activeCourse,
    setActiveCourseId,
    loadDemoCourses,
    recordExamAttempt,
    addRecallCard,
    scrollToPassage,
  } = useLearning();
  const [savedErrorCardId, setSavedErrorCardId] = useState<string | null>(null);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const confidenceLabels = useMemo<
    Array<{ value: 1 | 2 | 3 | 4 | 5; label: string }>
  >(
    () =>
      locale === "en"
        ? [
            { value: 1, label: "1 · Guessed" },
            { value: 2, label: "2 · Unsure" },
            { value: 3, label: "3 · Moderate" },
            { value: 4, label: "4 · Confident" },
            { value: 5, label: "5 · Certain" },
          ]
        : CONFIDENCE_LABELS,
    [locale]
  );

  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(
    activeCourse?.examQuestions[0]?.id ?? ""
  );
  const [answer, setAnswer] = useState("");
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [lastOutcome, setLastOutcome] = useState<{
    questionId: string;
    isCorrect: boolean;
    isFirstAttempt: boolean;
    diagnosticNote: string;
    referenceExplanation: string;
  } | null>(null);

  useEffect(() => {
    if (!activeCourse) {
      setSelectedQuestionId("");
      return;
    }
    if (!activeCourse.examQuestions.some((q) => q.id === selectedQuestionId)) {
      setSelectedQuestionId(activeCourse.examQuestions[0]?.id ?? "");
      setAnswer("");
      setConfidence(null);
      setLastOutcome(null);
    }
  }, [activeCourse, selectedQuestionId]);

  const activeQuestion: ExamQuestion | undefined = activeCourse
    ? (activeCourse.examQuestions.find((q) => q.id === selectedQuestionId) ??
      activeCourse.examQuestions[0])
    : undefined;

  const courseBktStates = useMemo(
    () =>
      activeCourse
        ? activeCourse.concepts.map(
            (c) =>
              localizedBktStates[c.id] ??
              createInitialBktState({
                conceptId: c.id,
                courseId: activeCourse.id,
                conceptTitle: c.title,
              })
          )
        : [],
    [activeCourse, localizedBktStates]
  );

  const courseAttempts = useMemo(
    () =>
      activeCourse
        ? state.examAttempts.filter((a) => a.courseId === activeCourse.id)
        : [],
    [state.examAttempts, activeCourse]
  );

  const priorAttemptsForQuestion = useMemo(
    () =>
      activeQuestion
        ? state.examAttempts.filter((a) => a.questionId === activeQuestion.id)
        : [],
    [state.examAttempts, activeQuestion]
  );

  if (!activeCourse) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <section className="max-w-[66ch]">
          <h1 className="text-[1.563rem] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[1.953rem]">
            {pick(
              locale,
              "No exam checks loaded yet",
              "Noch keine Prüfungsfragen geladen"
            )}
          </h1>
          <p className="mt-2.5 text-[1.0625rem] leading-[1.6] text-[var(--ink-secondary)]">
            {pick(
              locale,
              "Import a lecture script or load the example courses to complete unassisted No-AI transfer checks with confidence calibration and Brier-score tracking.",
              "Importiere ein Vorlesungsskript oder lade die Beispielkurse, um KI-freie Transferfragen mit Sicherheits-Kalibrierung und Brier-Score zu bearbeiten."
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
            >
              <UploadSimple size={16} weight="regular" />
              <span>{pick(locale, "Import script", "Skript importieren")}</span>
            </button>
            <button
              type="button"
              onClick={loadDemoCourses}
              className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
            >
              <BookOpen size={16} weight="regular" />
              <span>
                {pick(locale, "Load example courses", "Beispielkurse laden")}
              </span>
            </button>
          </div>
        </section>

        <ScriptUploadModal
          open={uploadOpen}
          initialMode="new"
          onClose={() => setUploadOpen(false)}
        />
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestion || !answer.trim() || confidence === null) return;

    const isFirstAttempt = priorAttemptsForQuestion.length === 0;
    let isCorrect = false;
    let diagnosticNote = "";

    if (activeQuestion.quantitativeCheck) {
      const diag = validateQuantitativeAttempt(
        answer,
        activeQuestion.quantitativeCheck,
        locale
      );
      isCorrect = diag.isCorrect;
      diagnosticNote = diag.summaryDe;
    } else if (activeQuestion.rubricChecklist?.length) {
      const evalRes = evaluateKeywordChecklist(
        answer,
        activeQuestion.rubricChecklist
      );
      isCorrect = evalRes.passed;
      diagnosticNote = evalRes.passed
        ? pick(
            locale,
            `All core rubric criteria covered (${evalRes.matchedCriteria.length}/${activeQuestion.rubricChecklist.length}).`,
            `Alle wesentlichen Kriterien abgedeckt (${evalRes.matchedCriteria.length}/${activeQuestion.rubricChecklist.length}).`
          )
        : pick(
            locale,
            `Missing criteria: ${evalRes.missingCriteria.join("; ")}.`,
            `Fehlende Kriterien: ${evalRes.missingCriteria.join("; ")}.`
          );
    }

    recordExamAttempt({
      questionId: activeQuestion.id,
      courseId: activeCourse.id,
      conceptId: activeQuestion.conceptId,
      answerText: answer.trim(),
      confidence,
      isCorrect,
      isFirstAttempt,
      diagnosticNote,
    });

    setLastOutcome({
      questionId: activeQuestion.id,
      isCorrect,
      isFirstAttempt,
      diagnosticNote,
      referenceExplanation: activeQuestion.referenceExplanation,
    });
    setCalibrationOpen(true);
  };

  const masteredCount = courseBktStates.filter((c) => c.mastered).length;
  const brierScore = computeBrierScore(courseAttempts);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <h1 className="apple-display text-[1.75rem] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[2.125rem]">
            {pick(locale, "Exam Check (No-AI)", "Prüfungs-Check (No-AI)")}
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[var(--ink-secondary)]">
            <ShieldSlash size={15} weight="regular" className="text-[var(--accent-primary)]" />
            <span>
              {pick(
                locale,
                "Deterministic grading without AI; works fully offline.",
                "Deterministische Auswertung ohne KI; vollständig offline nutzbar."
              )}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {localizedCourses.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => setActiveCourseId(course.id)}
              className={`pressable min-h-[44px] rounded-full border px-4 text-sm font-medium sm:min-h-[40px] ${
                course.id === activeCourse.id
                  ? "apple-surface-quiet border-[var(--accent-primary)] text-[var(--ink-primary)]"
                  : "border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {course.title}
            </button>
          ))}
        </div>
      </section>

      {/* Calibration Disclosure Strip */}
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <button
          type="button"
          onClick={() => setCalibrationOpen((prev) => !prev)}
          aria-expanded={calibrationOpen}
          className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-3 text-left sm:min-h-[40px]"
        >
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-2 font-sans text-sm font-medium text-[var(--ink-primary)]">
              <Compass
                size={17}
                weight={calibrationOpen ? "fill" : "regular"}
                className="text-[var(--accent-primary)]"
              />
              <span>
                {pick(locale, "Calibration & mastery", "Kalibrierung & Mastery")}
              </span>
            </span>
            <span>·</span>
            <span>
              {masteredCount}/{courseBktStates.length}{" "}
              {pick(locale, "mastered", "gemeistert")}
            </span>
            {brierScore !== null && (
              <>
                <span>·</span>
                <span className="text-[var(--accent-primary)]">
                  Brier {brierScore.toFixed(3)}
                </span>
              </>
            )}
          </div>
          <CaretDown
            size={16}
            weight="regular"
            className={`text-[var(--ink-secondary)] transition-transform duration-150 ${
              calibrationOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {calibrationOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={MOTION_OPEN}
              className="mt-4"
            >
              <CalibrationSummary
                concepts={courseBktStates}
                attempts={courseAttempts}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Question Selector */}
      <div className="flex flex-wrap gap-2">
        {activeCourse.examQuestions.map((q, idx) => {
          const conceptBkt = state.bktStates[q.conceptId];
          const selected = q.id === activeQuestion?.id;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setSelectedQuestionId(q.id);
                setAnswer("");
                setConfidence(null);
                setLastOutcome(null);
              }}
              className={`pressable inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-medium sm:min-h-[40px] ${
                selected
                  ? "apple-surface-quiet border-[var(--accent-primary)] text-[var(--ink-primary)]"
                  : "border-[var(--border-subtle)] bg-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <span className="font-mono text-[11px] tabular-nums">
                0{idx + 1}
              </span>
              <span>{q.conceptTitle}</span>
              {conceptBkt?.mastered && (
                <CheckCircle
                  size={15}
                  weight="fill"
                  className="text-[var(--feedback-ok)]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Active No-AI Exam Surface (Apple Precision) */}
      {activeQuestion && (
        <section className="apple-surface rounded-[20px] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-5">
            <div>
              <h2 className="apple-heading text-[1.25rem] font-semibold text-[var(--ink-primary)] sm:text-[1.563rem]">
                {activeQuestion.title}
              </h2>
              <p className="mt-1 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                {activeQuestion.conceptTitle} ·{" "}
                {priorAttemptsForQuestion.length === 0
                  ? pick(
                      locale,
                      "First attempt (counts for Mastery & BKT)",
                      "Erstversuch (zählt für Mastery & BKT)"
                    )
                  : pick(
                      locale,
                      `${priorAttemptsForQuestion.length} prior attempt(s) · retries leave BKT unchanged`,
                      `${priorAttemptsForQuestion.length} vorherige(r) Versuch(e) · Wiederholung verändert BKT nicht`
                    )}
              </p>
            </div>
            <StatusBadge
              variant="locked"
              label={pick(locale, "AI disabled", "KI deaktiviert")}
            />
          </div>

          <div className="study-prose mt-5">
            <MathText text={activeQuestion.prompt} />
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="exam-answer-input"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                {pick(
                  locale,
                  "Your unassisted answer",
                  "Deine Antwort ohne Hilfsmittel"
                )}
              </label>
              <textarea
                id="exam-answer-input"
                rows={4}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={
                  activeQuestion.profile === "quantitative"
                    ? pick(
                        locale,
                        "Enter your numerical answer (including sign and unit if required) and brief steps…",
                        "Ergebnis (inkl. Vorzeichen und ggf. Einheit €) und kurzen Rechenweg eingeben …"
                      )
                    : pick(
                        locale,
                        "Write your answer covering the core statutory elements and legal consequences…",
                        "Antwort mit den zentralen Tatbestandsmerkmalen und Rechtsfolgen formulieren …"
                      )
                }
                className="mt-2 w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
              />
            </div>

            {/* Confidence Rating 1–5 (Apple Segmented Track, >=44px/40px targets) */}
            <div className="rounded-[14px] bg-[var(--bg-subtle)] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">
                  {pick(
                    locale,
                    "Confidence rating before submitting (1–5)",
                    "Sicherheits-Einschätzung vor dem Absenden (1–5)"
                  )}
                </span>
                <span className="font-mono text-xs text-[var(--ink-secondary)]">
                  {pick(locale, "Metacognitive calibration", "Metakognitive Kalibrierung")}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {confidenceLabels.map((item) => {
                  const selected = confidence === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setConfidence(item.value)}
                      aria-pressed={selected}
                      className={`pressable min-h-[44px] rounded-full border px-2.5 text-center font-mono text-xs sm:min-h-[40px] ${
                        selected
                          ? "border-[var(--accent-primary)] bg-[var(--accent-btn-bg)] font-medium text-[var(--accent-on)] shadow-[var(--accent-rim)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--ink-secondary)]">
                <LockSimple size={15} weight="regular" className="text-[var(--accent-primary)]" />
                <span>
                  {pick(
                    locale,
                    "Deterministic grading · 0 AI requests",
                    "Deterministische Prüfung · 0 KI-Anfragen"
                  )}
                </span>
              </span>

              <button
                type="submit"
                disabled={!answer.trim() || confidence === null}
                className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 text-sm font-medium disabled:opacity-45 sm:min-h-[42px]"
              >
                <ShieldCheck size={17} weight="fill" />
                <span>
                  {pick(locale, "Submit answer", "Antwort prüfen")}
                </span>
              </button>
            </div>
          </form>

          {/* Deterministic Grading Result */}
          {lastOutcome && lastOutcome.questionId === activeQuestion.id && (
            <div className="mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {lastOutcome.isCorrect ? (
                    <CheckCircle
                      size={20}
                      weight="fill"
                      className="text-[var(--feedback-ok)]"
                    />
                  ) : (
                    <WarningCircle
                      size={20}
                      weight="fill"
                      className="text-[var(--feedback-warn)]"
                    />
                  )}
                  <span className="text-base font-semibold text-[var(--ink-primary)]">
                    {lastOutcome.isCorrect
                      ? lastOutcome.isFirstAttempt
                        ? pick(
                            locale,
                            'Concept confirmed as "Mastered"',
                            "Konzept als „Gemeistert“ bestätigt"
                          )
                        : pick(
                            locale,
                            "Solved accurately (retry)",
                            "Korrekt gelöst (Wiederholungsversuch)"
                          )
                      : pick(
                          locale,
                          "Not fully accurate yet",
                          "Noch nicht vollständig korrekt"
                        )}
                  </span>
                </div>

                <StatusBadge
                  variant={lastOutcome.isCorrect ? "mastered" : "warning"}
                  label={
                    lastOutcome.isFirstAttempt
                      ? pick(locale, "BKT updated", "BKT aktualisiert")
                      : pick(
                          locale,
                          "BKT unchanged (retry)",
                          "BKT unverändert (Wdh.)"
                        )
                  }
                />
              </div>

              <p className="text-sm text-[var(--ink-primary)]">
                {lastOutcome.diagnosticNote}
              </p>

              <div className="rounded-[6px] bg-[var(--bg-subtle)] p-4">
                <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                  {pick(locale, "Reference explanation", "Referenz-Erläuterung")}
                </p>
                <div className="mt-1.5 text-sm leading-relaxed text-[var(--ink-primary)]">
                  <MathText text={lastOutcome.referenceExplanation} />
                </div>
              </div>

              {!lastOutcome.isCorrect && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <span className="text-xs text-[var(--ink-secondary)]">
                    {pick(
                      locale,
                      "Save this gap as an FSRS recall card and revisit the script passage.",
                      "Sichere diese Lücke als FSRS-Abrufkarte und kläre sie direkt im Skript."
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (savedErrorCardId !== activeQuestion.id) {
                        const chunk = activeCourse.chunks.find(
                          (c) => c.id === activeQuestion.passageId
                        );
                        addRecallCard({
                          courseId: activeCourse.id,
                          conceptId: activeQuestion.conceptId,
                          conceptTitle: activeQuestion.conceptTitle,
                          passageId: activeQuestion.passageId,
                          sectionLabel: chunk?.sectionLabel ?? "Exam Check",
                          front: activeQuestion.prompt,
                          back: activeQuestion.referenceExplanation,
                        });
                        setSavedErrorCardId(activeQuestion.id);
                      }
                      scrollToPassage(
                        activeQuestion.passageId,
                        activeCourse.id
                      );
                    }}
                    className="btn-accent pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-3.5 text-xs font-medium sm:min-h-[40px]"
                  >
                    <BookmarkSimple size={15} weight="fill" />
                    <span>
                      {savedErrorCardId === activeQuestion.id
                        ? pick(locale, "Open script & tutor", "Skript & Tutor öffnen")
                        : pick(
                            locale,
                            "Save FSRS card & open passage",
                            "FSRS-Karte sichern & Skript öffnen"
                          )}
                    </span>
                    <ArrowUpRight size={14} weight="regular" />
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
