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
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
      {/* Editorial Monograph Masthead */}
      <section className="folio-rule pt-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
              <span className="accent-rule" />
              <span>
                {pick(
                  locale,
                  "Folio 01 · FSRS-DSR & Concept Interleaving",
                  "Folio 01 · FSRS-DSR & Konzept-Interleaving"
                )}
              </span>
            </div>
            <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-[44px] sm:leading-[1.08]">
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
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              {pick(
                locale,
                "Scheduled active retrieval governed by the deterministic FSRS memory model. Once introduced, related concepts automatically interleave to build durable discrimination.",
                "Geplanter aktiver Abruf nach dem deterministischen FSRS-Gedächtnismodell. Nach der Einführungsphase werden verwandte Konzepte automatisch im Interleaving-Kurzset gemischt."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportAnki}
              title={pick(
                locale,
                "Export all FSRS cards as Anki-ready UTF-8 CSV",
                "Alle FSRS-Karten als Anki-fähige CSV exportieren"
              )}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Anki .csv</span>
            </button>

            <button
              type="button"
              onClick={handleExportHandout}
              title={pick(
                locale,
                "Export active course & cards as Markdown study handout",
                "Aktiven Kurs & Karten als Markdown-Handout exportieren"
              )}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Handout .md</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-expanded={settingsOpen}
              className="inline-flex items-center gap-2.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="tabular-nums">
                FSRS · {retentionPercent}% Retention
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Collapsible FSRS Instrument Settings */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.section
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            className="rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6"
          >
            <div className="grid gap-8 sm:grid-cols-2">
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
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "Target recall probability (70–97%). Higher values tighten review intervals; 88–92% is optimal for most exams.",
                    "Ziel-Erinnerungswahrscheinlichkeit (70–97 %). Höhere Werte verkürzen Intervalle; 88–92 % ist für die meisten Klausuren optimal."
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
                  className="mt-4 w-full accent-[var(--accent)]"
                />
                <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  <span>{pick(locale, "70% · light", "70 % · leicht")}</span>
                  <span>
                    {pick(locale, "90% · optimal", "90 % · Standard")}
                  </span>
                  <span>
                    {pick(locale, "97% · exam sprint", "97 % · Endspurt")}
                  </span>
                </div>
              </div>

              <div className="sm:border-l sm:border-[var(--border-hairline)] sm:pl-8">
                <span className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]">
                  {pick(
                    locale,
                    "Easy Days · Reduced Load",
                    "Easy Days · Reduzierte Last"
                  )}
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "On marked weekdays, multi-day reviews are gently deferred to regular study days.",
                    "An markierten Wochentagen verschiebt der Scheduler mehrtägige Wiederholungen sanft auf reguläre Lerntage."
                  )}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {weekdays.map((w) => {
                    const active = state.fsrsSettings.easyDays.includes(w.day);
                    return (
                      <button
                        key={w.day}
                        type="button"
                        onClick={() => toggleEasyDay(w.day)}
                        aria-pressed={active}
                        className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs transition-colors ${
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
          </motion.section>
        )}
      </AnimatePresence>

      {/* Architectural 25-Minute Study Timeline Strip (Unified Hairline Frame) */}
      <section className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Clock className="h-4 w-4 text-[var(--accent)]" />
            <div>
              <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">
                {pick(
                  locale,
                  "Structured 25-Minute Protocol",
                  "Strukturierte 25-Minuten-Lerneinheit"
                )}
              </h2>
              <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                {pick(
                  locale,
                  "05m Retrieval → 10m Script → 07m Socratic Lab → 03m Feynman",
                  "05 Min. Abruf → 10 Min. Skript → 07 Min. Tutor → 03 Min. Feynman"
                )}
              </p>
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
                ? pick(locale, "Restart Session", "Neu starten")
                : pick(locale, "Start 25-Min Session", "25-Min-Einheit starten")}
            </span>
          </button>
        </div>

        <div className="grid divide-y divide-[var(--border-hairline)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {studyPhases.map((phase, idx) => (
            <button
              key={phase.id}
              type="button"
              onClick={() => setActiveTab(phase.targetTab)}
              className="group flex flex-col items-start justify-start p-4 text-left transition-colors hover:bg-[var(--bg-elevated)] sm:p-5"
            >
              <div className="flex w-full items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <span>0{idx + 1}</span>
                <span className="tabular-nums text-[var(--accent)]">
                  {phase.durationMinutes} {pick(locale, "min", "Min.")}
                </span>
              </div>
              <div className="mt-2 font-serif text-[16px] font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                {phase.label}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {phase.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Active Recall Archival Deck */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-xs text-[var(--accent)]">§</span>
            <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
              {pick(
                locale,
                "Due Active-Recall Index",
                "Fällige Active-Recall-Karten"
              )}
            </h2>
          </div>
          {queue.isEasyDayToday && (
            <StatusBadge
              variant="highlight"
              label={pick(
                locale,
                `Easy Day active (${queue.deferredByEasyDayCount} deferred)`,
                `Easy Day aktiv (${queue.deferredByEasyDayCount} verschoben)`
              )}
            />
          )}
        </div>

        <FlashcardDeck
          cards={queue.cards}
          isInterleaved={queue.isInterleaved}
          interleavedConceptCount={queue.interleavedConceptCount}
        />
      </section>

      {/* Scientific FSRS 14-Day Power-Law Forgetting Curve */}
      <ForgettingCurveCard />
    </div>
  );
}
