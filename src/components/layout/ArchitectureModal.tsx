"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Cards,
  Flask,
  LockSimple,
  ShieldCheck,
  X,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { MOTION_CLOSE, MOTION_OPEN } from "@/lib/motion";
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
          transition={MOTION_CLOSE}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={pick(
              locale,
              "Socratia architecture and walkthrough",
              "Socratia Architektur und Kurzübersicht"
            )}
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={MOTION_OPEN}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
              <div>
                <h2 className="text-[1.563rem] font-semibold leading-tight text-[var(--ink-primary)]">
                  {pick(
                    locale,
                    "Architecture & Bounded-Tutor overview",
                    "Architektur & Bounded-Tutor-Überblick"
                  )}
                </h2>
                <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "All pedagogical guardrails, citation checks, FSRS scheduling, and BKT mastery updates run deterministically in TypeScript outside the language model.",
                    "Alle pädagogischen Leitplanken, Quellenverträge, FSRS-Planung und BKT-Wissensupdates laufen deterministisch in TypeScript außerhalb des Sprachmodells."
                  )}
                </p>
                {providerLabel && (
                  <div className="mt-3">
                    <StatusBadge variant="neutral" label={`LLM: ${providerLabel}`} />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={pick(locale, "Close dialog", "Dialog schließen")}
                className="pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px] sm:min-w-[40px]"
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            {/* Flat definition list (no nested cards inside modal) */}
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <dt className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                  <LockSimple size={16} weight="regular" className="text-[var(--accent-primary)]" />
                  <span>
                    {pick(
                      locale,
                      "Bounded-Tutor state machine",
                      "Bounded-Tutor State-Machine"
                    )}
                  </span>
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "Attempt-Gate (Level 0), 4-stage Hint Ladder with mandatory transfer check at Level 4, leak filter, and anti-sycophancy guard.",
                    "Attempt-Gate (Stufe 0), 4-Stufen-Hint-Ladder mit Pflicht-Transfer ab Stufe 4, Leak-Filter und Anti-Sycophancy-Prüfung."
                  )}
                </dd>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3">
                <dt className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                  <ShieldCheck size={16} weight="regular" className="text-[var(--accent-primary)]" />
                  <span>
                    {pick(
                      locale,
                      "Strict citation contract (Zod)",
                      "Strikter Quellen-Vertrag (Zod)"
                    )}
                  </span>
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "Every response references validated passage IDs from your script; empty evidence triggers forced abstention.",
                    "Jede Aussage verweist auf geprüfte Passage-IDs aus deinem Skript; ohne Beleg greift der Abstention-Pfad."
                  )}
                </dd>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3">
                <dt className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                  <Cards size={16} weight="regular" className="text-[var(--accent-primary)]" />
                  <span>
                    {pick(
                      locale,
                      "FSRS-DSR & concept interleaving",
                      "FSRS-DSR & Interleaving"
                    )}
                  </span>
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "Deterministic scheduling via ts-fsrs with configurable Desired Retention (70–97%), Easy Days, and cross-concept mixing.",
                    "Deterministische Wiederholung über ts-fsrs mit Desired Retention (70–97 %), Easy Days und Konzept-Mischung."
                  )}
                </dd>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3">
                <dt className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                  <Brain size={16} weight="regular" className="text-[var(--accent-primary)]" />
                  <span>
                    {pick(
                      locale,
                      "Inspectable BKT & No-AI exam",
                      "Inspektierbares BKT & No-AI-Prüfung"
                    )}
                  </span>
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "P(known) updates only on unassisted first attempts and drives reversible fading across Worked Example, Completion, and Transfer.",
                    "P(known) aktualisiert sich nur bei unassistierten Erstversuchen und steuert Worked Example, Completion und Transfer."
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                {pick(locale, "Direct entry points", "Direkteinstieg testen")}
              </h3>

              <div className="mt-3 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => jumpTo(() => setActiveTab("today"), true)}
                  className="pressable flex min-h-[44px] w-full items-center justify-between gap-3 py-3 text-left hover:bg-[var(--bg-subtle)] sm:px-2"
                >
                  <div className="flex items-center gap-3">
                    <Cards size={18} weight="regular" className="shrink-0 text-[var(--accent-primary)]" />
                    <div>
                      <div className="text-sm font-medium text-[var(--ink-primary)]">
                        {pick(locale, "1. Today: Active Recall", "1. Heute: Active Recall")}
                      </div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        {pick(
                          locale,
                          "Space reveals the answer; keys 1–4 schedule via FSRS.",
                          "Leertaste deckt auf; Tasten 1–4 planen per FSRS."
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={16} weight="regular" className="shrink-0 text-[var(--ink-secondary)]" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    jumpTo(() => {
                      setActiveCourseId("mikro-1");
                      setActiveTab("courses");
                    }, true)
                  }
                  className="pressable flex min-h-[44px] w-full items-center justify-between gap-3 py-3 text-left hover:bg-[var(--bg-subtle)] sm:px-2"
                >
                  <div className="flex items-center gap-3">
                    <BookOpen size={18} weight="regular" className="shrink-0 text-[var(--accent-primary)]" />
                    <div>
                      <div className="text-sm font-medium text-[var(--ink-primary)]">
                        {pick(
                          locale,
                          "2. Courses & Scripts: Split View & Tutor",
                          "2. Kurse & Skripte: Split-View & Tutor"
                        )}
                      </div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        {pick(
                          locale,
                          "Read script chunks alongside the 4-stage Hint Ladder and clickable citations.",
                          "Skript-Abschnitte neben 4-Stufen-Hint-Ladder und klickbaren Quellen-Chips."
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={16} weight="regular" className="shrink-0 text-[var(--ink-secondary)]" />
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
                  className="pressable flex min-h-[44px] w-full items-center justify-between gap-3 py-3 text-left hover:bg-[var(--bg-subtle)] sm:px-2"
                >
                  <div className="flex items-center gap-3">
                    <Flask size={18} weight="regular" className="shrink-0 text-[var(--accent-primary)]" />
                    <div>
                      <div className="text-sm font-medium text-[var(--ink-primary)]">
                        {pick(
                          locale,
                          "3. Practice Lab: BKT & Feynman Rubric",
                          "3. Übungslabor: BKT & Feynman-Rubrik"
                        )}
                      </div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        {pick(
                          locale,
                          "Deterministic quantitative checks and structured rubric evaluation.",
                          "Deterministische Rechenprüfung und strukturierte Bewertungsrubrik."
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={16} weight="regular" className="shrink-0 text-[var(--ink-secondary)]" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    jumpTo(() => {
                      setActiveCourseId("mikro-1");
                      setActiveTab("exam");
                    }, true)
                  }
                  className="pressable flex min-h-[44px] w-full items-center justify-between gap-3 py-3 text-left hover:bg-[var(--bg-subtle)] sm:px-2"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={18} weight="regular" className="shrink-0 text-[var(--accent-primary)]" />
                    <div>
                      <div className="text-sm font-medium text-[var(--ink-primary)]">
                        {pick(
                          locale,
                          "4. Exam Check (No-AI): Calibration",
                          "4. Prüfungs-Check (No-AI): Kalibrierung"
                        )}
                      </div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        {pick(
                          locale,
                          "Unassisted transfer questions with 1–5 confidence rating and Brier score.",
                          "Unassistierte Transferfragen mit Sicherheits-Skala 1–5 und Brier-Score."
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={16} weight="regular" className="shrink-0 text-[var(--ink-secondary)]" />
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[var(--ink-secondary)]">
              <span>Next.js · TypeScript · ts-fsrs · KaTeX · IndexedDB</span>
              <span>
                {pick(
                  locale,
                  "Shortcuts: Space · 1–4 · / · F · Esc",
                  "Shortcuts: Leertaste · 1–4 · / · F · Esc"
                )}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
