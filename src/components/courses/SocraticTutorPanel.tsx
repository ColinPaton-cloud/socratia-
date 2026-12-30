"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  LockSimple,
  PaperPlaneTilt,
  ShieldWarning,
  WarningCircle,
  WifiSlash,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import {
  createInitialTutorSession,
  getHintLevelMeta,
} from "@/lib/tutorStateMachine";
import { MOTION_OPEN } from "@/lib/motion";
import { DelayedSkeleton } from "@/components/shared/DelayedSkeleton";
import { MathText } from "@/components/shared/MathText";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type {
  Course,
  PracticeTask,
  TutorMessage,
  TutorSessionState,
} from "@/types/learning";

interface SocraticTutorPanelProps {
  course: Course;
  activeTask: PracticeTask;
  onSelectTask: (taskId: string) => void;
}

export function SocraticTutorPanel({
  course,
  activeTask,
  onSelectTask,
}: SocraticTutorPanelProps) {
  const { locale, isOffline, scrollToPassage, recordBktEvidence } =
    useLearning();

  const [session, setSession] = useState<TutorSessionState>(() =>
    createInitialTutorSession({
      taskId: activeTask.id,
      courseId: course.id,
      conceptId: activeTask.conceptId,
    })
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{
    message: string;
    requestNextHint: boolean;
  } | null>(null);
  const [backendLabel, setBackendLabel] = useState<string | null>(null);
  const threadContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = threadContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [session.messages.length, loading]);

  useEffect(() => {
    setSession(
      createInitialTutorSession({
        taskId: activeTask.id,
        courseId: course.id,
        conceptId: activeTask.conceptId,
      })
    );
    setInput("");
    setRequestError(null);
    setLastPayload(null);
  }, [activeTask.id, activeTask.conceptId, course.id]);

  useEffect(() => {
    fetch("/api/tutor")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.displayLabel === "string") {
          setBackendLabel(d.displayLabel);
        }
      })
      .catch(() => {});
  }, []);

  const hintMeta = getHintLevelMeta(session.hintLevel, locale);

  const sendAttempt = async (
    requestNextHint = false,
    retryMessage?: string
  ) => {
    const trimmed = (retryMessage ?? input).trim();
    const messageToSend =
      trimmed ||
      (requestNextHint
        ? pick(
            locale,
            "I am stuck at this step and need the next hint.",
            "Ich komme an diesem Schritt nicht weiter und brauche den nächsten Hinweis."
          )
        : "");

    if (!messageToSend || loading) return;

    if (isOffline) {
      setRequestError(
        pick(
          locale,
          "You are offline. Socratic AI hints require a connection, while script reading and FSRS recall stay fully available.",
          "Offline-Modus aktiv. Sokratische KI-Hinweise benötigen eine Verbindung; Skript, FSRS-Karten und Prüfungs-Check bleiben lokal nutzbar."
        )
      );
      return;
    }

    setRequestError(null);
    setLastPayload({ message: messageToSend, requestNextHint });

    if (!retryMessage) {
      const studentMsg: TutorMessage = {
        id: `msg-s-${Date.now()}`,
        role: "student",
        content: messageToSend,
        hintLevel: session.hintLevel,
        citations: [],
        timestamp: new Date().toISOString(),
      };

      setSession((prev) => ({
        ...prev,
        messages: [...prev.messages, studentMsg],
      }));
      setInput("");
    }

    setLoading(true);

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session,
          task: activeTask,
          chunks: course.chunks,
          studentMessage: messageToSend,
          requestNextHint,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");

      if (data.eligibleForBktUpdate && typeof data.bktCorrect === "boolean") {
        recordBktEvidence(activeTask.conceptId, {
          correct: data.bktCorrect,
          isFirstAttempt: true,
          usedHints: false,
          aiAssisted: false,
          source: "tutor",
        });
      }

      const tutorMsg: TutorMessage = {
        id: `msg-t-${Date.now()}`,
        role: "tutor",
        content: data.reply.feedback,
        guidingQuestion: data.reply.guidingQuestion,
        nextStepHint: data.reply.nextStepHint,
        hintLevel: data.nextSession.hintLevel,
        citations: data.reply.citations ?? [],
        abstained: data.reply.abstained,
        leakFiltered: data.reply.leakFiltered,
        sycophancyFiltered: data.reply.sycophancyFiltered,
        mode: data.reply.mode,
        deterministicDiagnostic: data.reply.deterministicDiagnostic,
        timestamp: new Date().toISOString(),
      };

      setSession((prev) => ({
        ...data.nextSession,
        messages: [...prev.messages, tutorMsg],
      }));
      setLastPayload(null);
    } catch (err) {
      setRequestError(
        err instanceof Error
          ? err.message
          : pick(
              locale,
              "Network error while checking your attempt.",
              "Netzwerkfehler beim Prüfen deines Ansatzes."
            )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      {/* Deterministic 4-Stage Hint-Ladder Header */}
      <div className="border-b border-[var(--border-subtle)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            {pick(locale, "Socratic Tutor", "Sokratischer Tutor")}
          </h2>
          {backendLabel && (
            <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
              {backendLabel}
            </span>
          )}
        </div>
        <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
          {pick(
            locale,
            "AI-assisted hints (EU AI Act Art. 50) · hint ladder & scoring run locally.",
            "KI-gestützte Hinweise (EU AI Act Art. 50) · Hinweis-Leiter & Prüfung laufen lokal."
          )}
        </p>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--ink-primary)]">
              {hintMeta.title}
            </span>
            <span className="font-mono text-xs tabular-nums text-[var(--accent-primary)]">
              {session.hintLevel === 0
                ? "Attempt-Gate"
                : pick(
                    locale,
                    `Level ${session.hintLevel} of 4`,
                    `Stufe ${session.hintLevel} von 4`
                  )}
            </span>
          </div>

          <div
            className="mt-2 grid grid-cols-4 gap-1.5"
            aria-label={pick(
              locale,
              `Hint level ${session.hintLevel} of 4`,
              `Hinweis-Stufe ${session.hintLevel} von 4`
            )}
          >
            {[1, 2, 3, 4].map((step) => {
              const reached = session.hintLevel >= step;
              const isCurrent = session.hintLevel === step;
              return (
                <div key={step} className="space-y-1">
                  <div className="h-1.5 overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: reached ? 1 : 0 }}
                      transition={MOTION_OPEN}
                      style={{ transformOrigin: "left" }}
                      className="h-full w-full bg-[var(--accent-primary)]"
                    />
                  </div>
                  <div
                    className={`font-mono text-[10px] tabular-nums ${
                      isCurrent
                        ? "font-semibold text-[var(--accent-primary)]"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    0{step}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
            {hintMeta.description}
          </p>
        </div>

        {/* Task Selector & Session Reset */}
        <div className="mt-3 flex items-center gap-2">
          {course.tasks.length > 1 ? (
            <select
              aria-label={pick(
                locale,
                "Select tutor practice task",
                "Übungsaufgabe für den Tutor wählen"
              )}
              value={activeTask.id}
              onChange={(e) => onSelectTask(e.target.value)}
              className="min-h-[44px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--ink-primary)] sm:min-h-[40px]"
            >
              {course.tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          ) : (
            <span className="w-full truncate text-xs font-medium text-[var(--ink-secondary)]">
              {activeTask.title}
            </span>
          )}
          <button
            type="button"
            title={pick(locale, "Reset tutor session", "Tutor-Sitzung zurücksetzen")}
            aria-label={pick(
              locale,
              "Reset tutor session",
              "Tutor-Sitzung zurücksetzen"
            )}
            onClick={() => {
              setSession(
                createInitialTutorSession({
                  taskId: activeTask.id,
                  courseId: course.id,
                  conceptId: activeTask.conceptId,
                })
              );
              setRequestError(null);
            }}
            className="btn-secondary pressable inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[6px] sm:min-h-[40px] sm:min-w-[40px]"
          >
            <ArrowCounterClockwise size={16} weight="regular" />
          </button>
        </div>
      </div>

      {/* Active Task Context */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">
            {pick(locale, "Active task", "Aktive Aufgabe")} ·{" "}
            {activeTask.profile === "quantitative"
              ? pick(locale, "STEM / Quantitative", "MINT / Quantitativ")
              : pick(locale, "Argumentative / Law", "Argumentativ / Recht")}
          </span>
          {session.solved && (
            <StatusBadge
              variant="mastered"
              label={pick(locale, "Solved", "Gelöst")}
            />
          )}
        </div>
        <div className="mt-1.5 text-sm leading-relaxed text-[var(--ink-primary)]">
          <MathText text={activeTask.prompt} />
        </div>

        {session.requiresTransferCheck && !session.transferCheckPassed && (
          <div className="mt-3 rounded-[6px] border border-[var(--feedback-warn)] bg-[var(--bg-surface)] p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--feedback-warn)]">
              <LockSimple size={14} weight="fill" />
              <span>
                {pick(
                  locale,
                  "Mandatory transfer control task (Level 4)",
                  "Verpflichtende Transfer-Kontrollaufgabe (Stufe 4)"
                )}
              </span>
            </div>
            <div className="mt-1 text-xs leading-relaxed text-[var(--ink-primary)]">
              <MathText text={activeTask.transferControlTask.prompt} />
            </div>
          </div>
        )}
      </div>

      {/* Conversation Thread (flat dividers, no nested cards) */}
      <div
        ref={threadContainerRef}
        className="flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto px-4"
      >
        {session.messages.length === 0 ? (
          <div className="py-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <div className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
              <LockSimple size={16} weight="regular" className="text-[var(--accent-primary)]" />
              <span>
                {pick(
                  locale,
                  "Attempt-before-Help active (Level 0)",
                  "Attempt-before-Help aktiv (Stufe 0)"
                )}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed">
              {pick(
                locale,
                "Submit your own initial step, calculation, or thesis first. Direct solution requests are blocked deterministically; hints unlock step-by-step from Level 1 to 4.",
                "Gib zuerst einen eigenen Rechenansatz, ein Zwischenergebnis oder eine These ein. Direkte Lösungsanfragen werden deterministisch abgewiesen; Hinweise folgen schrittweise von Stufe 1 bis 4."
              )}
            </p>
          </div>
        ) : (
          session.messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={MOTION_OPEN}
              className={`py-4 text-sm leading-relaxed ${
                msg.role === "student" ? "pl-4" : ""
              }`}
            >
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--ink-secondary)]">
                <span className="font-medium text-[var(--ink-primary)]">
                  {msg.role === "student"
                    ? pick(locale, "Your attempt", "Dein Versuch")
                    : msg.abstained
                      ? pick(
                          locale,
                          "Abstention · Not in script",
                          "Abstention · Nicht im Skript"
                        )
                      : pick(
                          locale,
                          `Socratia · Level ${msg.hintLevel}`,
                          `Socratia · Stufe ${msg.hintLevel}`
                        )}
                </span>
                {msg.leakFiltered && (
                  <span className="inline-flex items-center gap-1 text-[var(--feedback-warn)]">
                    <ShieldWarning size={14} weight="fill" />
                    <span>
                      {pick(locale, "Leak guard active", "Leak-Filter aktiv")}
                    </span>
                  </span>
                )}
              </div>

              {msg.abstained && (
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[var(--feedback-warn)]">
                  <WarningCircle size={15} weight="fill" className="shrink-0" />
                  <span>
                    {pick(
                      locale,
                      "No supporting passage in loaded script",
                      "Kein Quellenbeleg im geladenen Skript"
                    )}
                  </span>
                </div>
              )}

              <div className="break-words text-sm leading-relaxed text-[var(--ink-primary)]">
                <MathText text={msg.content} />
              </div>

              {msg.nextStepHint && (
                <div className="mt-2.5 rounded-[6px] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--ink-primary)]">
                  <MathText text={msg.nextStepHint} />
                </div>
              )}

              {msg.guidingQuestion && (
                <div className="mt-2.5 text-sm font-medium text-[var(--accent-primary)]">
                  <MathText text={msg.guidingQuestion} />
                </div>
              )}

              {msg.citations.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {msg.citations.map((cit) => (
                    <button
                      key={`${msg.id}-${cit.passageId}`}
                      type="button"
                      onClick={() => scrollToPassage(cit.passageId, course.id)}
                      className="pressable inline-flex min-h-[36px] items-center gap-1 rounded-[4px] bg-[var(--highlight-bg)] px-2.5 font-mono text-xs font-medium text-[var(--highlight-ink)]"
                    >
                      <span>{cit.label}</span>
                      <ArrowUpRight size={13} weight="regular" />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          ))
        )}

        {loading && (
          <div className="py-4">
            <DelayedSkeleton lines={2} />
          </div>
        )}

        {requestError && (
          <div role="alert" className="py-4 text-xs">
            <div className="flex items-start gap-2 text-[var(--feedback-warn)]">
              <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-[var(--ink-primary)]">
                  {requestError}
                </p>
                <p className="mt-1 text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "Your study progress remains safely stored locally in this browser.",
                    "Dein bisheriger Lernstand bleibt lokal im Browser gespeichert."
                  )}
                </p>
                {lastPayload && !isOffline && (
                  <button
                    type="button"
                    onClick={() =>
                      void sendAttempt(
                        lastPayload.requestNextHint,
                        lastPayload.message
                      )
                    }
                    className="btn-secondary pressable mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium"
                  >
                    <ArrowCounterClockwise size={14} weight="regular" />
                    <span>{pick(locale, "Try again", "Erneut versuchen")}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendAttempt(false);
        }}
        className="border-t border-[var(--border-subtle)] p-3.5"
      >
        {isOffline && (
          <p className="mb-2 flex items-center gap-1.5 text-xs text-[var(--feedback-warn)]">
            <WifiSlash size={14} weight="regular" />
            <span>
              {pick(
                locale,
                "Offline: AI hints paused, script & local recall active.",
                "Offline: KI-Hinweise pausiert, Skript & Abruf bleiben aktiv."
              )}
            </span>
          </p>
        )}

        <textarea
          rows={2}
          maxLength={4000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void sendAttempt(false);
            }
          }}
          placeholder={
            session.requiresTransferCheck && !session.transferCheckPassed
              ? pick(
                  locale,
                  "Enter your solution to the transfer control task…",
                  "Lösung zur Transfer-Kontrollaufgabe eingeben …"
                )
              : session.hintLevel === 0
                ? pick(
                    locale,
                    "Your initial step (formula, numeric value, or thesis)…",
                    "Eigener Ansatz (Formel, Rechenwert oder These) …"
                  )
                : pick(
                    locale,
                    "Revised step or follow-up question…",
                    "Korrigierter Schritt oder Rückfrage …"
                  )
          }
          className="w-full resize-none rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {session.hintLevel >= 1 &&
          session.hintLevel < 4 &&
          !session.solved ? (
            <button
              type="button"
              disabled={loading || isOffline}
              onClick={() => void sendAttempt(true)}
              className="btn-secondary pressable min-h-[44px] rounded-[6px] px-3 text-xs font-medium disabled:opacity-40 sm:min-h-[40px]"
            >
              {pick(
                locale,
                `Request level ${session.hintLevel + 1}`,
                `Stufe ${session.hintLevel + 1} anfordern`
              )}
            </button>
          ) : (
            <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
              {pick(
                locale,
                "Enter to send · Shift+Enter newline",
                "Enter senden · Shift+Enter Umbruch"
              )}
            </span>
          )}

          <button
            type="submit"
            disabled={loading || !input.trim() || isOffline}
            className="btn-accent pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-4 text-xs font-medium disabled:opacity-40 sm:min-h-[40px]"
          >
            <PaperPlaneTilt size={15} weight="fill" />
            <span>
              {loading
                ? pick(locale, "Checking…", "Prüfe …")
                : pick(locale, "Check attempt", "Ansatz prüfen")}
            </span>
          </button>
        </div>
      </form>
    </aside>
  );
}
