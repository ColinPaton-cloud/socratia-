"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Download, Play, SlidersHorizontal } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import {
  buildAnkiCsv,
  buildCourseMarkdownHandout,
  triggerTextDownload,
} from "@/lib/exportCards";
import { buildInterleavedQueue } from "@/lib/fsrsScheduler";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import { FlashcardDeck } from "./FlashcardDeck";
import { ForgettingCurveCard } from "./ForgettingCurveCard";
import { StatusBadge } from "@/components/shared/StatusBadge";

export function TodayView() {
  const {
    locale,
    state,
    activeCourse,
    localizedCards,
    studyPhases,
    updateFsrsSettings,
    studySession,
    startStudySession,
    setActiveTab,
  } = useLearning();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleExportAnki = () => {
    const csv = buildAnkiCsv(localizedCards);
    triggerTextDownload(csv, "socratia-anki-deck.csv", "text/csv;charset=utf-8");
  };

  const handleExportHandout = () => {
    const md = buildCourseMarkdownHandout(activeCourse, localizedCards, locale);
    triggerTextDownload(
      md,
      `${activeCourse.id}-handout.md`,
      "text/markdown;charset=utf-8"
    );
  };

  const weekdays = useMemo(
    () =>
      locale === "en"
        ? [
            { day: 1, label: "Mon" },
            { day: 2, label: "Tue" },
            { day: 3, label: "Wed" },
            { day: 4, label: "Thu" },
            { day: 5, label: "Fri" },
            { day: 6, label: "Sat" },
            { day: 0, label: "Sun" },
          ]
        : [
            { day: 1, label: "Mo" },
            { day: 2, label: "Di" },
            { day: 3, label: "Mi" },
            { day: 4, label: "Do" },
            { day: 5, label: "Fr" },
            { day: 6, label: "Sa" },
            { day: 0, label: "So" },
          ],
    [locale]
  );

  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    setNowDate(new Date());
  }, []);

  const queue = useMemo(
    () =>
      buildInterleavedQueue(
        localizedCards,
        state.fsrsSettings,
        nowDate ?? new Date("2099-01-05T12:00:00.000Z")
      ),
    [localizedCards, state.fsrsSettings, nowDate]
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
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      {/* Calm, Focused Header */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {pick(locale, "01 · Today", "01 · Heute")}
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
            {locale === "en" ? (
              <>
                Today <em className="font-normal italic text-[var(--accent)]">in Focus</em>
              </>
            ) : (
              <>
                Heute <em className="font-normal italic text-[var(--accent)]">im Fokus</em>
              </>
            )}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {queue.isEasyDayToday && (
            <StatusBadge
              variant="highlight"
              label={pick(
                locale,
                `Easy Day (${queue.deferredByEasyDayCount} deferred)`,
                `Easy Day (${queue.deferredByEasyDayCount} verschoben)`
              )}
            />
          )}
          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            aria-expanded={settingsOpen}
            className="inline-flex items-center gap-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="tabular-nums">
              {pick(locale, `FSRS · ${retentionPercent}%`, `FSRS · ${retentionPercent} %`)}
            </span>
          </button>
        </div>
      </section>

      {/* Collapsible FSRS Settings & Export Drawer */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.section
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            className="space-y-6 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6"
          >
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="retention-slider"
                    className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]"
                  >
                    Desired Retention
                  </label>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[var(--accent)]">
                    {retentionPercent}%
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "Target recall probability (70–97%). 88–92% is ideal for exams.",
                    "Ziel-Behaltenswahrscheinlichkeit (70–97 %). 88–92 % ist optimal."
                  )}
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
                <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  <span>70%</span>
                  <span>90%</span>
                  <span>97%</span>
                </div>
              </div>

              <div className="sm:border-l sm:border-[var(--border-hairline)] sm:pl-6">
                <span className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]">
                  {pick(locale, "Easy Days", "Easy Days")}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "Defer multi-day reviews on lighter weekdays.",
                    "Verschiebt mehrtägige Karten an ruhigeren Wochentagen."
                  )}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {weekdays.map((w) => {
                    const active = state.fsrsSettings.easyDays.includes(w.day);
                    return (
                      <button
                        key={w.day}
                        type="button"
                        onClick={() => toggleEasyDay(w.day)}
                        aria-pressed={active}
                        className={`rounded-[4px] border px-2.5 py-1 font-mono text-xs transition-colors ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {w.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                {pick(locale, "Export & Portability", "Export & Mitnahme")}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportAnki}
                  className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Anki .csv</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportHandout}
                  className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Handout .md</span>
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Primary Hero: Active Recall Deck First */}
      <section>
        <FlashcardDeck
          cards={queue.cards}
          isInterleaved={queue.isInterleaved}
          interleavedConceptCount={queue.interleavedConceptCount}
        />
      </section>

      {/* Compact Single-Row 25-Minute Study Session Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-serif text-base font-medium text-[var(--text-primary)]">
              {pick(
                locale,
                "25-Minute Focus Session",
                "25-Minuten-Fokuseinheit"
              )}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--text-secondary)]">
            {studyPhases.map((phase, idx) => (
              <React.Fragment key={phase.id}>
                <button
                  type="button"
                  onClick={() => setActiveTab(phase.targetTab)}
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  {phase.durationMinutes}m {phase.label}
                </button>
                {idx < studyPhases.length - 1 && (
                  <span className="text-[var(--text-muted)]">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={startStudySession}
          className="btn-accent inline-flex items-center gap-2 rounded-[6px] px-4 py-2 font-mono text-xs font-semibold"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>
            {studySession
              ? pick(locale, "Restart", "Neu starten")
              : pick(locale, "Start Session", "Starten")}
          </span>
        </button>
      </section>

      {/* Collapsible 14-Day FSRS Forgetting Curve (Clean Progressive Disclosure) */}
      <ForgettingCurveCard defaultOpen={false} />
    </div>
  );
}
