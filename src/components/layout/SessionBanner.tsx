"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  Clock,
  Pause,
  Play,
  X,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";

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
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={SPRING_UI}
        className="mx-auto mt-3 max-w-6xl px-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--accent)]">
              <Clock className="h-3.5 w-3.5" />
              <span>{formattedTime}</span>
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              {studyPhases.map((phase, idx) => {
                const isCurrent = idx === studySession.phaseIndex;
                const isPast = idx < studySession.phaseIndex;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => jumpToStudyPhase(idx)}
                    className={`rounded-md px-2 py-1 text-xs transition-colors ${
                      isCurrent
                        ? "bg-[var(--highlight)] font-medium text-[var(--text-primary)]"
                        : isPast
                          ? "text-[var(--text-secondary)] line-through opacity-75 hover:opacity-100"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="font-mono text-[10px] mr-1">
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
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              {studySession.paused ? (
                <>
                  <Play className="h-3 w-3" /> {pick(locale, "Resume", "Weiter")}
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" /> Pause
                </>
              )}
            </button>

            <button
              type="button"
              onClick={advanceStudyPhase}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <span>
                {studySession.phaseIndex < studyPhases.length - 1
                  ? pick(locale, "Next Phase", "Nächste Phase")
                  : pick(locale, "Finish Session", "Einheit abschließen")}
              </span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={endStudySession}
              aria-label="Lerneinheit beenden"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
