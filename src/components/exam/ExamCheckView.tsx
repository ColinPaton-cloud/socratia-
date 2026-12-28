"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  Lock,
  ShieldCheck,
  ShieldOff,
  Upload,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { createInitialBktState } from "@/lib/bktModel";
import {
  evaluateKeywordChecklist,
  validateQuantitativeAttempt,
} from "@/lib/domainValidators";
import { computeBrierScore } from "@/lib/forgettingCurve";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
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

/**
 * Area 4: Prüfungs-Check (No-AI).
 * Strictly isolated from ALL AI/LLM endpoints — deterministic grading only.
 * Requires Confidence Rating (1-5) before submission for metacognitive calibration.
 * ONLY an unassisted, correct first attempt marks a concept as "Gemeistert".
 */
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

  const confidenceLabels = useMemo<Array<{ value: 1 | 2 | 3 | 4 | 5; label: string }>>(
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
      <div className="mx-auto flex min-h-[calc(100vh-11rem)] max-w-xl flex-col justify-center px-4 py-10 sm:px-6">
        <section className="atelier-sheet rounded-2xl p-8 text-center sm:p-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
            {pick(locale, "Exam Check · 100% No-AI", "Prüfungs-Check · 100 % No-AI")}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {pick(
              locale,
              "No exam checks ready yet",
              "Noch keine Prüfungsfragen geladen"
            )}
          </h1>
          <p className="mx-auto mt-2.5 max-w-[44ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            {pick(
              locale,
              "Import your lecture script to generate unassisted transfer questions with confidence calibration and Brier-score tracking.",
              "Importiere dein Vorlesungsskript, um KI-freie Transferfragen mit Sicherheits-Kalibrierung und Brier-Score zu erstellen."
            )}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{pick(locale, "Import Script", "Skript importieren")}</span>
            </button>
            <button
              type="button"
              onClick={loadDemoCourses}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {pick(locale, "Load Example Courses", "Beispielkurse laden")}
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
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      {/* Calm, Focused Header with No-AI Signet */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              {pick(locale, "04 · Exam Check", "04 · Prüfungs-Check")}
            </p>
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
              <ShieldOff className="h-3 w-3 text-[var(--accent)]" />
              <span>No-AI</span>
            </span>
          </div>
          <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
            {locale === "en" ? (
              <>
                Exam Check <em className="font-normal italic text-[var(--accent)]">(No-AI)</em>
              </>
            ) : (
              <>
                Prüfungs-Check <em className="font-normal italic text-[var(--accent)]">(No-AI)</em>
              </>
            )}
          </h1>
        </div>

        {/* Course Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {localizedCourses.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => setActiveCourseId(course.id)}
              className={`rounded-[6px] border px-3 py-1.5 font-serif text-sm font-medium transition-colors ${
                course.id === activeCourse.id
                  ? "border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              {course.title}
            </button>
          ))}
        </div>
      </section>

      {/* Compact Single-Row Calibration Strip (expands on click or after submit) */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setCalibrationOpen((prev) => !prev)}
          aria-expanded={calibrationOpen}
          className="flex w-full flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
              <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {pick(locale, "Calibration & Mastery", "Kalibrierung & Mastery")}
              </span>
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="tabular-nums">
              {masteredCount}/{courseBktStates.length}{" "}
              {pick(locale, "mastered", "gemeistert")}
            </span>
            {brierScore !== null && (
              <>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="tabular-nums text-[var(--accent)]">
                  Brier {brierScore.toFixed(3)}
                </span>
              </>
            )}
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
            <span>
              {calibrationOpen
                ? pick(locale, "Hide", "Ausblenden")
                : pick(locale, "Details", "Details")}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                calibrationOpen ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {calibrationOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={SPRING_UI}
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
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                selected
                  ? "border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span className="font-mono text-[10px]">0{idx + 1}</span>
              <span>{q.conceptTitle}</span>
              {conceptBkt?.mastered && (
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active No-AI Exam Card */}
      {activeQuestion && (
        <motion.section
          key={activeQuestion.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_UI}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                {activeQuestion.title}
              </h2>
              <p className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                {pick(locale, "Concept", "Konzept")}:{" "}
                {activeQuestion.conceptTitle} ·{" "}
                {priorAttemptsForQuestion.length === 0
                  ? pick(
                      locale,
                      "First attempt (counts for Mastery & BKT)",
                      "Erstversuch (zählt für Mastery & BKT)"
                    )
                  : pick(
                      locale,
                      `${priorAttemptsForQuestion.length} prior attempt(s) — retries do not change BKT`,
                      `Bereits ${priorAttemptsForQuestion.length} Versuch(e) — Wiederholung verändert BKT nicht`
                    )}
              </p>
            </div>
            <StatusBadge
              variant="locked"
              label={pick(locale, "AI disabled", "KI deaktiviert")}
            />
          </div>

          <div className="editorial-prose mt-5">
            <MathText text={activeQuestion.prompt} />
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="exam-answer-input"
                className="block text-xs font-medium text-[var(--text-primary)]"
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
                        "Enter your numerical answer (with sign and € unit if required) and brief steps…",
                        "Gib dein Ergebnis (inkl. Vorzeichen und ggf. Einheit €) und deinen kurzen Rechenweg ein…"
                      )
                    : pick(
                        locale,
                        "Write your exam-ready answer covering the core statutory elements and legal consequences…",
                        "Formuliere deine prüfungsreife Antwort mit den zentralen Tatbestandsmerkmalen und Rechtsfolgen…"
                      )
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
              />
            </div>

            {/* Mandatory Metacognitive Confidence Rating (1-5) before submitting */}
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {pick(
                    locale,
                    "Confidence rating before submitting (Required · 1–5)",
                    "Sicherheits-Einschätzung vor dem Absenden (Pflicht · 1–5)"
                  )}
                </span>
                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "For metacognitive calibration",
                    "Für metakognitive Kalibrierung"
                  )}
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
                      className={`rounded-xl border px-3 py-2 text-center font-mono text-xs transition-colors ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
                <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {pick(
                    locale,
                    "Deterministic grading · 0 AI requests",
                    "Deterministische Auswertung · 0 KI-Anfragen"
                  )}
                </span>
              </span>

              <button
                type="submit"
                disabled={!answer.trim() || confidence === null}
                className="btn-accent inline-flex items-center gap-2 rounded-[6px] px-5 py-2.5 font-mono text-xs font-semibold disabled:opacity-45"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {pick(locale, "Submit Answer", "Antwort verbindlich prüfen")}
                </span>
              </button>
            </div>
          </form>

          {/* Deterministic Grading Result */}
          {lastOutcome && lastOutcome.questionId === activeQuestion.id && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_UI}
              className="mt-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {lastOutcome.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-[var(--accent)]" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-[var(--accent)]" />
                  )}
                  <span className="font-serif text-lg font-medium text-[var(--text-primary)]">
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

              <p className="mt-2.5 text-sm text-[var(--text-primary)]">
                {lastOutcome.diagnosticNote}
              </p>

              <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                  {pick(locale, "Reference Explanation", "Referenz-Erläuterung")}
                </p>
                <div className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <MathText text={lastOutcome.referenceExplanation} />
                </div>
              </div>

              {/* Closed-Loop Learning Action when Exam Answer Missed */}
              {!lastOutcome.isCorrect && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3">
                  <span className="text-xs text-[var(--text-primary)]">
                    {pick(
                      locale,
                      "Close the gap: anchor this miss as an FSRS recall card and revisit the script passage.",
                      "Lernschleife schließen: Sichere diese Lücke als FSRS-Karte und kläre sie direkt am Skript."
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
                      scrollToPassage(activeQuestion.passageId, activeCourse.id);
                    }}
                    className="btn-accent inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 font-mono text-[11px] font-semibold"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span>
                      {savedErrorCardId === activeQuestion.id
                        ? pick(locale, "Open Script & Tutor", "Skript & Tutor öffnen")
                        : pick(
                            locale,
                            "Save FSRS Card & Review Passage",
                            "FSRS-Karte sichern & im Skript klären"
                          )}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </motion.section>
      )}
    </div>
  );
}
