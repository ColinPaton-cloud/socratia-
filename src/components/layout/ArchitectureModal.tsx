"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  FlaskConical,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

export function ArchitectureModal({ open, onClose }: ArchitectureModalProps) {
  const {
    locale,
    localizedCourses,
    loadDemoCourses,
    setActiveTab,
    setActiveLabSubMode,
    setActiveCourseId,
  } = useLearning();
  const [providerLabel, setProviderLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/tutor")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.displayLabel === "string") {
          setProviderLabel(d.displayLabel);
        }
      })
      .catch(() => {});
  }, [open]);

  const jumpTo = (action: () => void, needsDemo = false) => {
    if (needsDemo && localizedCourses.length === 0) {
      loadDemoCourses();
    }
    action();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 py-6 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={pick(
              locale,
              "Socratia Architecture and 60-Second Tour",
              "Socratia Architektur und 60-Sekunden-Tour"
            )}
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={SPRING_UI}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    variant="accent"
                    label={pick(
                      locale,
                      "Live Portfolio Demo",
                      "Live-Portfolio-Demo"
                    )}
                  />
                  <StatusBadge
                    variant="neutral"
                    label={
                      providerLabel
                        ? `LLM: ${providerLabel}`
                        : pick(
                            locale,
                            "Provider-Agnostic LLM · Local-First IndexedDB",
                            "Modell-agnostisches LLM · Local-First IndexedDB"
                          )
                    }
                  />
                </div>
                <h2 className="mt-2.5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  {pick(
                    locale,
                    "Architecture & 60-Second Tour",
                    "Architektur & 60-Sekunden-Rundgang"
                  )}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "Socratia is not a system-prompt wrapper: every pedagogical guardrail, citation contract, and cognitive learning model is enforced deterministically in TypeScript outside the LLM.",
                    "Socratia ist kein Systemprompt-Chatbot: Alle pädagogischen Schutzmechanismen und Lernmodelle werden deterministisch in TypeScript außerhalb des Sprachmodells erzwungen."
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={pick(locale, "Close", "Schließen")}
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>
                    {pick(
                      locale,
                      "Bounded-Tutor State Machine",
                      "Bounded-Tutor State-Machine"
                    )}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "Deterministic Attempt-Gate (Level 0), 4-stage Hint Ladder with mandatory transfer check at Level 4, context-isolated leak filter, and anti-sycophancy guard.",
                    "Deterministisches Attempt-Gate (Stufe 0), 4-Stufen-Hint-Ladder mit Pflicht-Transferaufgabe ab Stufe 4, Context-Isolation gegen Answer Leakage und Anti-Sycophancy-Filter."
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>
                    {pick(
                      locale,
                      "Strict Citation Contract (Zod)",
                      "Strikter Quellen-Vertrag (Zod)"
                    )}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "Provider-agnostic adapter (Gemini, local Ollama, or any OpenAI-compatible/custom LoRA endpoint). Every response is Zod-bound to real passage IDs with forced abstention when evidence is missing.",
                    "Modell-agnostischer Adapter (Gemini, lokales Ollama oder eigener OpenAI-kompatibler/LoRA-Endpoint). Jede Antwort ist per Zod an echte Passage-IDs gebunden."
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <CalendarClock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>
                    {pick(
                      locale,
                      "FSRS-DSR & Concept Interleaving",
                      "FSRS-DSR & Concept-Interleaving"
                    )}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "Deterministic spaced repetition via ts-fsrs with configurable Desired Retention (70–97%), Easy Days, and automatic cross-concept interleaving.",
                    "Deterministische Spaced Repetition via ts-fsrs mit Desired Retention (70–97 %), Easy Days und automatischer Konzept-Mischung nach der Einführungsphase."
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Brain className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>
                    {pick(
                      locale,
                      "Inspectable BKT, Reversible Fading & No-AI Exam",
                      "Inspektierbares BKT, Reversibles Fading & No-AI"
                    )}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "P(known) drives adaptive scaffolding (Worked Example → Completion → Transfer), steps back on foundational errors, and verifies all 5 Socratic stress tests (44/44 Vitest).",
                    "P(known) steuert adaptives Scaffolding, schaltet bei Grundlagenfehlern reversibel zurück und besteht den 5-Punkte-Sokratik-Stresstest (44/44 Vitest)."
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {pick(
                  locale,
                  "Interactive 60-Second Tour — jump straight in",
                  "Interaktive 60-Sekunden-Tour — direkt ausprobieren"
                )}
              </p>

              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => jumpTo(() => setActiveTab("today"))}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3">
                    <CalendarClock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {pick(
                          locale,
                          "1. Today · FSRS Recall & 25-Min Study Session",
                          "1. Heute · FSRS-Abruf & 25-Min-Lerneinheit"
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {pick(
                          locale,
                          "Press Space to reveal and keys 1–4 to rate in the interleaved queue.",
                          "Drücke Leertaste zum Aufdecken und Tasten 1–4 zum Bewerten im Interleaving-Set."
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    jumpTo(() => {
                      setActiveCourseId("mikro-1");
                      setActiveTab("courses");
                    }, true)
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {pick(
                          locale,
                          "2. Courses & Scripts · Bounded Tutor & Citation Chips",
                          "2. Kurse & Skripte · Bounded-Tutor & Quellen-Chips"
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {pick(
                          locale,
                          'Try "Just give me the answer" (Attempt-Gate) vs. "I compute 50 / 200 = 0.25" (Level 1 + citation).',
                          'Teste „Gib mir einfach die Lösung“ (Attempt-Gate) vs. „Ich rechne 50 / 200 = 0,25“ (Stufe 1 + Zitat).'
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    jumpTo(() => {
                      setActiveCourseId("mikro-1");
                      setActiveLabSubMode("feynman");
                      setActiveTab("lab");
                    }, true)
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3">
                    <FlaskConical className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {pick(
                          locale,
                          "3. Practice Lab · BKT Inspector & Feynman Rubric",
                          "3. Übungslabor · BKT-Inspektor & Feynman-Rubrik"
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {pick(
                          locale,
                          "Compare the quantitative Economics profile against the 4-part Law rubric (Competition Law).",
                          "Vergleiche quantitatives VWL-Profil mit der 4-Teile-Rechtsrubrik (Wirtschaftsrecht)."
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    jumpTo(() => {
                      setActiveCourseId("mikro-1");
                      setActiveTab("exam");
                    }, true)
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {pick(
                          locale,
                          "4. Exam Check (No-AI) · Metacognitive Calibration",
                          "4. Prüfungs-Check (No-AI) · Metakognitive Kalibrierung"
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {pick(
                          locale,
                          'Submit "-1.5" + confidence "4 · Confident" — zero AI calls, instant mastery update.',
                          'Gib „-1,5“ + Sicherheit „4 · Sicher“ ein — 0 KI-Calls, direktes Mastery-Update.'
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4 font-mono text-[11px] text-[var(--text-secondary)]">
              <span>
                Stack: Next.js 15 · TypeScript · Tailwind v4 · Framer Motion ·
                ts-fsrs · KaTeX · Gemini API
              </span>
              <span>
                {pick(
                  locale,
                  "Shortcuts: F (Focus) · ⌘K (Commands)",
                  "Shortcuts: F (Fokus) · ⌘K (Befehle)"
                )}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
