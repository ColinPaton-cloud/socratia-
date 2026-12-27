"use client";

import React from "react";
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
import { SPRING_UI } from "@/lib/motion";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

export function ArchitectureModal({ open, onClose }: ArchitectureModalProps) {
  const { setActiveTab, setActiveLabSubMode, setActiveCourseId } =
    useLearning();

  const jumpTo = (action: () => void) => {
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
            aria-label="Socratia Architektur und 60-Sekunden-Tour"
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
                    label="Live-Portfolio-Demo"
                  />
                  <StatusBadge
                    variant="neutral"
                    label="25 Vitest-Tests · Local-First IndexedDB"
                  />
                </div>
                <h2 className="mt-2.5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  Architektur &amp; 60-Sekunden-Rundgang
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Socratia ist kein Systemprompt-Chatbot: Alle pädagogischen
                  Schutzmechanismen und Lernmodelle werden deterministisch in
                  TypeScript außerhalb des Sprachmodells erzwungen.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Architektur-Übersicht schließen"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 4 Deterministic Pillars */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Bounded-Tutor State-Machine</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Deterministisches Attempt-Gate (Stufe 0), 4-Stufen-Hint-Ladder
                  mit Pflicht-Transferaufgabe ab Stufe 4, Context-Isolation
                  gegen Answer Leakage und Anti-Sycophancy-Filter.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Strikter Quellen-Vertrag (Zod)</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Jede KI-Antwort ist an echte Passage-IDs aus dem hochgeladenen
                  Skript gebunden. Fehlen valide Belege, erzwingt der Server
                  deterministisch den Abstention-Pfad.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <CalendarClock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>FSRS-DSR &amp; Concept-Interleaving</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Deterministische Spaced Repetition via <code>ts-fsrs</code>{" "}
                  mit Desired Retention (70–97 %), Easy Days und automatischer
                  Konzept-Mischung nach der Einführungsphase.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Brain className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Inspektierbares BKT &amp; No-AI Check</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <code>P(known)</code> steuert adaptives Scaffolding (Worked
                  Example → Completion → Transfer) und aktualisiert sich
                  ausschließlich durch unassistierte Erstversuche.
                </p>
              </div>
            </div>

            {/* Interactive 4-Step Guided Tour */}
            <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                Interaktive 60-Sekunden-Tour — direkt ausprobieren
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
                        1. Heute · FSRS-Abruf &amp; 25-Min-Lerneinheit
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Drücke Leertaste zum Aufdecken und Tasten 1–4 zum Bewerten im Interleaving-Set.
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
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        2. Kurse &amp; Skripte · Bounded-Tutor &amp; Quellen-Chips
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Teste „Gib mir einfach die Lösung“ (Attempt-Gate) vs. „Ich rechne 50 / 200 = 0,25“ (Stufe 1 + Zitat).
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
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3">
                    <FlaskConical className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        3. Übungslabor · BKT-Inspektor &amp; Feynman-Rubrik
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Vergleiche quantitatives VWL-Profil mit der 4-Teile-Rechtsrubrik (Wirtschaftsrecht).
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
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        4. Prüfungs-Check (No-AI) · Metakognitive Kalibrierung
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Gib „-1,5“ + Sicherheit „4 · Sicher“ ein — 0 KI-Calls, direktes Mastery-Update.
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
              <span>Shortcuts: F (Fokus) · ⌘K (Befehle)</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
