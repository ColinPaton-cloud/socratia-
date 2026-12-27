"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import { STUDY_SESSION_PHASES, useLearning } from "@/context/LearningContext";
import { buildInterleavedQueue } from "@/lib/fsrsScheduler";
import { SPRING_UI } from "@/lib/motion";
import { FlashcardDeck } from "./FlashcardDeck";
import { StatusBadge } from "@/components/shared/StatusBadge";

const WEEKDAYS = [
  { day: 1, label: "Mo" },
  { day: 2, label: "Di" },
  { day: 3, label: "Mi" },
  { day: 4, label: "Do" },
  { day: 5, label: "Fr" },
  { day: 6, label: "Sa" },
  { day: 0, label: "So" },
];

export function TodayView() {
  const {
    state,
    updateFsrsSettings,
    studySession,
    startStudySession,
    setActiveTab,
  } = useLearning();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const queue = useMemo(
    () => buildInterleavedQueue(state.cards, state.fsrsSettings, new Date()),
    [state.cards, state.fsrsSettings]
  );

  const toggleEasyDay = (day: number) => {
    const exists = state.fsrsSettings.easyDays.includes(day);
    const next = exists
      ? state.fsrsSettings.easyDays.filter((d) => d !== day)
      : [...state.fsrsSettings.easyDays, day];
    updateFsrsSettings({ easyDays: next });
  };

  const retentionPercent = Math.round(state.fsrsSettings.desiredRetention * 100);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      {/* Calm Editorial Page Header */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--text-secondary)]">
            Bereich 1 · FSRS &amp; Interleaving
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)]">
            Heute im Fokus
          </h1>
          <p className="mt-1.5 max-w-[58ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            Geplanter aktiver Abruf nach dem deterministischen FSRS-DSR-Modell.
            Nach der Einführungsphase werden verwandte Konzepte automatisch im
            Interleaving-Kurzset gemischt.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>
            FSRS · {retentionPercent}% Retention
          </span>
        </button>
      </section>

      {/* Collapsible FSRS Settings (Desired Retention 70-97% & Easy Days) */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.section
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SPRING_UI}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
          >
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="retention-slider"
                    className="text-sm font-medium text-[var(--text-primary)]"
                  >
                    Desired Retention
                  </label>
                  <span className="font-mono text-sm font-medium text-[var(--accent)]">
                    {retentionPercent} %
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Ziel-Erinnerungswahrscheinlichkeit (70–97 %). Höhere Werte
                  verkürzen Intervalle; 88–92 % ist für die meisten Klausuren
                  optimal.
                </p>
                <input
                  id="retention-slider"
                  type="range"
                  min={70}
                  max={97}
                  step={1}
                  value={retentionPercent}
                  onChange={(e) =>
                    updateFsrsSettings({
                      desiredRetention: Number(e.target.value) / 100,
                    })
                  }
                  className="mt-3 w-full accent-[var(--accent)]"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--text-secondary)]">
                  <span>70 % (leicht)</span>
                  <span>90 % (Standard)</span>
                  <span>97 % (Prüfungsendspurt)</span>
                </div>
              </div>

              <div>
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  Easy Days (reduzierte Last)
                </span>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  An markierten Tagen verschiebt der Scheduler mehrtägige
                  Wiederholungen sanft auf reguläre Lerntage.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {WEEKDAYS.map((w) => {
                    const active = state.fsrsSettings.easyDays.includes(w.day);
                    return (
                      <button
                        key={w.day}
                        type="button"
                        onClick={() => toggleEasyDay(w.day)}
                        aria-pressed={active}
                        className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {w.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Structured 25-Minute Study Unit CTA */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">
                Strukturierte 25-Minuten-Lerneinheit
              </h2>
            </div>
            <p className="max-w-[60ch] text-sm text-[var(--text-secondary)]">
              Vier evidenzbasierte Phasen ohne Leerlauf — vom Abruf-Warmup über
              das aktive Skript-Durchdringen bis zum Feynman-Abschluss.
            </p>
          </div>

          <button
            type="button"
            onClick={startStudySession}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Play className="h-4 w-4" />
            <span>
              {studySession ? "Einheit neu starten" : "25-Min-Einheit starten"}
            </span>
          </button>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-4">
          {STUDY_SESSION_PHASES.map((phase, idx) => (
            <button
              key={phase.id}
              type="button"
              onClick={() => setActiveTab(phase.targetTab)}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-left transition-colors hover:border-[var(--accent)]/60"
            >
              <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-secondary)]">
                <span>Phase {idx + 1}</span>
                <span className="text-[var(--accent)]">
                  {phase.durationMinutes} Min.
                </span>
              </div>
              <div className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
                {phase.label}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {phase.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Active Recall Deck */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
            Fällige Active-Recall-Karten
          </h2>
          {queue.isEasyDayToday && (
            <StatusBadge
              variant="highlight"
              label={`Easy Day aktiv (${queue.deferredByEasyDayCount} sanft verschoben)`}
            />
          )}
        </div>

        <FlashcardDeck
          cards={queue.cards}
          isInterleaved={queue.isInterleaved}
          interleavedConceptCount={queue.interleavedConceptCount}
        />
      </section>
    </div>
  );
}
