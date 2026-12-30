"use client";

import React, { useEffect, useState } from "react";
import { CaretRight, Clock, Pause, Play, X } from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";

export function SessionBanner() {
  const {
    locale,
    studyPhases,
    studySession,
    advanceStudyPhase,
    jumpToStudyPhase,
    togglePauseStudySession,
    endStudySession,
  } = useLearning();

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!studySession) return;
    setNowMs(Date.now());
    if (studySession.paused) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [studySession]);

  if (!studySession) return null;

  const currentPhase = studyPhases[studySession.phaseIndex];
  if (!currentPhase) return null;

  const totalPhaseMs = currentPhase.durationMinutes * 60 * 1000;
  const rawElapsedMs = studySession.paused
    ? studySession.elapsedBeforePauseMs
    : studySession.elapsedBeforePauseMs + (nowMs - studySession.phaseStartedAt);
  const elapsedMs = Math.max(0, rawElapsedMs);
  const remainingMs = Math.max(0, totalPhaseMs - elapsedMs);
  const mins = Math.floor(remainingMs / 60000);
  const secs = Math.floor((remainingMs % 60000) / 1000);
  const formattedTime = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  return (
    <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium tabular-nums text-[var(--accent-primary)]">
            <Clock size={16} weight="regular" aria-hidden="true" />
            <span>{formattedTime}</span>
          </span>

          <div className="flex flex-wrap items-center gap-1">
            {studyPhases.map((phase, idx) => {
              const isCurrent = idx === studySession.phaseIndex;
              const isPast = idx < studySession.phaseIndex;
              return (
                <button
                  key={`${phase.id}-${idx}`}
                  type="button"
                  onClick={() => jumpToStudyPhase(idx)}
                  className={`study-pressable min-h-[40px] rounded-[6px] px-2.5 text-xs ${
                    isCurrent
                      ? "bg-[var(--highlight-bg)] font-semibold text-[var(--highlight-ink)]"
                      : isPast
                        ? "text-[var(--ink-secondary)] line-through"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span className="mr-1 font-mono tabular-nums">
                    {phase.durationMinutes}m
                  </span>
                  {phase.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePauseStudySession}
            className="study-pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)]"
          >
            {studySession.paused ? (
              <>
                <Play size={14} weight="fill" aria-hidden="true" />
                <span>{pick(locale, "Resume", "Fortsetzen")}</span>
              </>
            ) : (
              <>
                <Pause size={14} weight="regular" aria-hidden="true" />
                <span>{pick(locale, "Pause", "Pausieren")}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={advanceStudyPhase}
            className="btn-accent inline-flex min-h-[40px] items-center gap-1 rounded-[6px] px-3 text-xs font-medium"
          >
            <span>
              {studySession.phaseIndex < studyPhases.length - 1
                ? pick(locale, "Next phase", "Nächste Phase")
                : pick(locale, "End session", "Sitzung beenden")}
            </span>
            <CaretRight size={14} weight="regular" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={endStudySession}
            aria-label={pick(locale, "End session", "Sitzung beenden")}
            className="study-pressable inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
          >
            <X size={16} weight="regular" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
