"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CaretDown,
  Compass,
  DownloadSimple,
  Info,
  Play,
  SlidersHorizontal,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import {
  buildAnkiCsv,
  buildCourseMarkdownHandout,
  triggerTextDownload,
} from "@/lib/exportCards";
import { buildInterleavedQueue } from "@/lib/fsrsScheduler";
import { pick } from "@/lib/i18n";
import { MOTION_OPEN } from "@/lib/motion";
import { ScriptUploadModal } from "@/components/courses/ScriptUploadModal";
import { FlashcardDeck } from "./FlashcardDeck";
import { ForgettingCurveCard } from "./ForgettingCurveCard";
import { StudyIntakeHero } from "./StudyIntakeHero";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface TodayViewProps {
  onOpenArchitecture?: () => void;
}

export function TodayView({ onOpenArchitecture }: TodayViewProps = {}) {
  const {
    locale,
    state,
    activeCourse,
    localizedCourses,
    localizedCards,
    updateFsrsSettings,
    startStudySession,
    exportWorkspaceBackupJson,
    clearWorkspace,
  } = useLearning();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const handleExportAnki = () => {
    const csv = buildAnkiCsv(localizedCards);
    triggerTextDownload(csv, "socratia-anki-deck.csv", "text/csv;charset=utf-8");
  };

  const handleExportHandout = () => {
    if (!activeCourse) return;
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
  const isEmptyWorkspace =
    localizedCourses.length === 0 && localizedCards.length === 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      {isEmptyWorkspace ? (
        <StudyIntakeHero
          onRequestScriptUpload={() => setUploadOpen(true)}
          onOpenArchitecture={onOpenArchitecture}
        />
      ) : (
        <div className="space-y-9">
          {/* Calm Apple Header Strip with Single Primary Focus (Active Recall) */}
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
            <div>
              <h1 className="apple-display text-[1.75rem] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[2.125rem]">
                {pick(locale, "Active Recall", "Aktiver Abruf")}
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <StatusBadge
                  variant="accent"
                  label={pick(
                    locale,
                    `${queue.cards.length} due`,
                    `${queue.cards.length} fällig`
                  )}
                />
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
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={startStudySession}
                className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-medium sm:min-h-[40px]"
              >
                <Play size={15} weight="fill" className="text-[var(--accent-primary)]" />
                <span>
                  {pick(locale, "Start 25-min session", "25-Min.-Einheit starten")}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-expanded={settingsOpen}
                className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm sm:min-h-[40px]"
              >
                <SlidersHorizontal size={15} weight="regular" />
                <span className="font-mono text-xs tabular-nums">
                  FSRS · {retentionPercent}%
                </span>
              </button>
            </div>
          </div>

          {/* Progressive Disclosure: FSRS Settings & Export (Apple Settings Sheet) */}
          <AnimatePresence initial={false}>
            {settingsOpen && (
              <motion.section
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={MOTION_OPEN}
                className="apple-surface space-y-6 rounded-[20px] p-6 sm:p-7"
              >
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="retention-slider"
                        className="text-sm font-semibold text-[var(--ink-primary)]"
                      >
                        {pick(locale, "Desired Retention", "Ziel-Behaltensquote")}
                      </label>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[var(--accent-primary)]">
                        {retentionPercent}%
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                      {pick(
                        locale,
                        "Target recall probability (70–97%). 88–92% works well for exams.",
                        "Ziel-Abrufwahrscheinlichkeit (70–97 %). Für Klausuren bewähren sich 88–92 %."
                      )}
                    </p>
                    <div className="mt-4 flex min-h-[40px] items-center">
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
                        className="apple-slider w-full"
                      />
                    </div>
                    <div className="flex justify-between font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                      <span>70%</span>
                      <span>90%</span>
                      <span>97%</span>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-subtle)] pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                    <span className="text-sm font-semibold text-[var(--ink-primary)]">
                      Easy Days
                    </span>
                    <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                      {pick(
                        locale,
                        "Defer multi-day cards on lighter weekdays.",
                        "Verschiebt mehrtägige Wiederholungen an ruhigeren Wochentagen."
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
                            className={`pressable min-h-[44px] min-w-[44px] rounded-full border px-2.5 font-mono text-xs sm:min-h-[40px] sm:min-w-[40px] ${
                              active
                                ? "border-[var(--accent-primary)] bg-[var(--accent-btn-bg)] font-medium text-[var(--accent-on)] shadow-[var(--accent-rim)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                            }`}
                          >
                            {w.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-medium text-[var(--ink-secondary)]">
                      {pick(locale, "Export, backup & data", "Export, Backup & lokale Daten")}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setUploadOpen(true)}
                        className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 text-sm sm:min-h-[40px]"
                      >
                        <UploadSimple size={15} weight="regular" />
                        <span>{pick(locale, "Import script", "Skript importieren")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportAnki}
                        className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 font-mono text-xs sm:min-h-[40px]"
                      >
                        <DownloadSimple size={14} weight="regular" />
                        <span>Anki .csv</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportHandout}
                        className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 font-mono text-xs sm:min-h-[40px]"
                      >
                        <DownloadSimple size={14} weight="regular" />
                        <span>Handout .md</span>
                      </button>
                      <button
                        type="button"
                        onClick={exportWorkspaceBackupJson}
                        className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 font-mono text-xs sm:min-h-[40px]"
                      >
                        <DownloadSimple size={14} weight="regular" />
                        <span>Backup .json</span>
                      </button>
                    </div>
                  </div>

                  {/* Safari 7-Day ITP Notice + Local Data Deletion */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--ink-secondary)]">
                    <p className="max-w-[54ch] leading-relaxed">
                      {pick(
                        locale,
                        "Storage note (Safari): Local browser data may be cleared after 7 days of inactivity. Export a JSON backup regularly.",
                        "Speicherhinweis (Safari): Lokale Browserdaten können nach 7 Tagen Inaktivität gelöscht werden. Sichere deinen Lernstand regelmäßig als Backup (.json)."
                      )}
                    </p>

                    {!confirmClearOpen ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearOpen(true)}
                        className="pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 text-xs text-[var(--ink-secondary)] hover:border-[var(--feedback-warn)] hover:text-[var(--feedback-warn)]"
                      >
                        <Trash size={14} weight="regular" />
                        <span>
                          {pick(locale, "Delete local data", "Lokale Daten löschen")}
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmClearOpen(false);
                            setSettingsOpen(false);
                            void clearWorkspace();
                          }}
                          className="pressable min-h-[40px] rounded-full border border-[var(--feedback-warn)] px-3.5 text-xs font-medium text-[var(--feedback-warn)] hover:bg-[var(--bg-subtle)]"
                        >
                          {pick(locale, "Delete all", "Endgültig löschen")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearOpen(false)}
                          className="btn-secondary pressable min-h-[40px] rounded-full px-3.5 text-xs"
                        >
                          {pick(locale, "Cancel", "Abbrechen")}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Primary Focal Point: Active Recall Card Deck */}
          <FlashcardDeck
            cards={queue.cards}
            isInterleaved={queue.isInterleaved}
            interleavedConceptCount={queue.interleavedConceptCount}
          />

          {/* Secondary Progressive Disclosure: Topic Planner & 14-Day Forecast */}
          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-6">
            <section className="border-b border-[var(--border-subtle)] pb-4">
              <button
                type="button"
                onClick={() => setPlannerOpen((prev) => !prev)}
                aria-expanded={plannerOpen}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left sm:min-h-[40px]"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-[var(--ink-primary)]">
                  <Compass size={18} weight={plannerOpen ? "fill" : "regular"} className="text-[var(--accent-primary)]" />
                  <span>
                    {pick(
                      locale,
                      "Plan new topic or generate starter script",
                      "Neues Thema planen oder Starter-Skript erstellen"
                    )}
                  </span>
                </span>
                <CaretDown
                  size={16}
                  weight="regular"
                  className={`text-[var(--ink-secondary)] transition-transform duration-150 ${
                    plannerOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {plannerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={MOTION_OPEN}
                    className="pt-4"
                  >
                    <StudyIntakeHero
                      compact
                      onRequestScriptUpload={() => setUploadOpen(true)}
                      onOpenArchitecture={onOpenArchitecture}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            <ForgettingCurveCard defaultOpen={false} />

            {/* EU AI Act Art. 50 Transparency Notice */}
            <div
              role="note"
              data-testid="ai-disclosure-notice"
              className="flex items-start gap-2.5 border-t border-[var(--border-subtle)] pt-4 text-xs leading-relaxed text-[var(--ink-secondary)]"
            >
              <Info
                size={15}
                weight="regular"
                className="mt-0.5 shrink-0 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <p>
                {pick(
                  locale,
                  "AI disclosure (EU AI Act Art. 50): Active Recall (FSRS) and Exam Check run locally without AI. The session planner, Socratic tutor, and Feynman feedback use AI models.",
                  "KI-Hinweis (EU AI Act Art. 50): Aktiver Abruf (FSRS) und Prüfungs-Check laufen lokal ohne KI. Lernplaner, Sokratischer Tutor und Feynman-Feedback nutzen KI-Modelle."
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      <ScriptUploadModal
        open={uploadOpen}
        initialMode="new"
        onClose={() => setUploadOpen(false)}
      />
    </div>
  );
}
