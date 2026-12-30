"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  Lock,
  RotateCcw,
  Send,
  ShieldAlert,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import {
  createInitialTutorSession,
  getHintLevelMeta,
} from "@/lib/tutorStateMachine";
import { SPRING_UI } from "@/lib/motion";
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
  const { locale, scrollToPassage, recordBktEvidence } = useLearning();

  const [session, setSession] = useState<TutorSessionState>(() =>
    createInitialTutorSession({
      taskId: activeTask.id,
      courseId: course.id,
      conceptId: activeTask.conceptId,
    })
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendMode, setBackendMode] = useState<
    "gemini" | "ollama" | "openai-compatible" | "demo-fallback"
  >("demo-fallback");
  const [backendLabel, setBackendLabel] = useState<string | null>(null);
  const threadContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = threadContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [session.messages.length]);

  // Reset deterministic session cleanly when task changes
  useEffect(() => {
    setSession(
      createInitialTutorSession({
        taskId: activeTask.id,
        courseId: course.id,
        conceptId: activeTask.conceptId,
      })
    );
    setInput("");
  }, [activeTask.id, activeTask.conceptId, course.id]);

  // Query server once to display honest active LLM provider badge
  useEffect(() => {
    fetch("/api/tutor")
      .then((r) => r.json())
      .then((d) => {
        if (
          d.mode === "gemini" ||
          d.mode === "ollama" ||
          d.mode === "openai-compatible" ||
          d.mode === "demo-fallback"
        ) {
          setBackendMode(d.mode);
          if (typeof d.displayLabel === "string") {
            setBackendLabel(d.displayLabel);
          }
        }
      })
      .catch(() => {});
  }, []);

  const hintMeta = getHintLevelMeta(session.hintLevel, locale);

  const sendAttempt = async (requestNextHint = false) => {
    const trimmed = input.trim();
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
      if (!res.ok) throw new Error(data.error || "Fehler");

      if (data.reply?.mode === "gemini" || data.reply?.mode === "demo-fallback") {
        setBackendMode(data.reply.mode);
      }

      // Only unassisted first attempts update BKT (enforced by both State Machine & BKT Model)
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
    } catch {
      const fallbackMsg: TutorMessage = {
        id: `msg-err-${Date.now()}`,
        role: "tutor",
        content:
          "Die Anfrage konnte gerade nicht verarbeitet werden. Prüfe deinen letzten Schritt direkt anhand des Skripts links.",
        hintLevel: session.hintLevel,
        citations: [],
        timestamp: new Date().toISOString(),
      };
      setSession((prev) => ({
        ...prev,
        messages: [...prev.messages, fallbackMsg],
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
      {/* Calm 4-Step Hint-Ladder Indicator at Top (AGENTS.md §1) */}
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            {pick(
              locale,
              "Socratic Tutor · Bounded",
              "Sokratischer Tutor · Bounded"
            )}
          </span>
          <span className="font-mono text-[10px] text-[var(--text-secondary)]">
            {backendMode === "demo-fallback"
              ? pick(locale, "Demo Mode · Local", "Demo-Modus · Lokal")
              : backendLabel ??
                (backendMode === "ollama"
                  ? pick(locale, "Ollama (Local)", "Ollama (Lokal)")
                  : backendMode === "openai-compatible"
                    ? pick(locale, "Custom LLM", "Eigenes LLM")
                    : pick(locale, "Gemini active", "Gemini aktiv"))}
          </span>
        </div>

        {/* 4-Step Deterministic Ladder Progress */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--text-primary)]">
              {hintMeta.title}
            </span>
            <span className="font-mono text-[11px] text-[var(--accent)]">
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
            className="mt-2.5 grid grid-cols-4 gap-1.5"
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
                  <div className="h-1.5 overflow-hidden rounded-[2px] bg-[var(--border-strong)]/50">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: reached ? 1 : 0 }}
                      transition={SPRING_UI}
                      style={{ transformOrigin: "left" }}
                      className="h-full w-full rounded-[2px] bg-[var(--accent)]"
                    />
                  </div>
                  <div
                    className={`font-mono text-[9px] transition-colors ${
                      isCurrent
                        ? "font-semibold text-[var(--accent)]"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    0{step}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
            {hintMeta.description}
          </p>
        </div>

        {/* Task Switcher & Reset within Course */}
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
              className="w-full rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            >
              {course.tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          ) : (
            <span className="w-full truncate font-mono text-[11px] text-[var(--text-secondary)]">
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
            onClick={() =>
              setSession(
                createInitialTutorSession({
                  taskId: activeTask.id,
                  courseId: course.id,
                  conceptId: activeTask.conceptId,
                })
              )
            }
            className="shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Active Task Context Card */}
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/65 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
            {pick(locale, "Active Task", "Aktive Aufgabe")} ·{" "}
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
        <div className="mt-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
          <MathText text={activeTask.prompt} />
        </div>

        {/* Mandatory Transfer Control Task Banner after Level 4 Bottom-Out */}
        {session.requiresTransferCheck && !session.transferCheckPassed && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_UI}
            className="mt-3 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3"
          >
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--accent)]">
              <Lock className="h-3.5 w-3.5" />
              <span>
                {pick(
                  locale,
                  "Mandatory Transfer Control Task (Level 4)",
                  "Verpflichtende Transfer-Kontrollaufgabe (Stufe 4)"
                )}
              </span>
            </div>
            <div className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
              <MathText text={activeTask.transferControlTask.prompt} />
            </div>
          </motion.div>
        )}
      </div>

      {/* Conversation Thread */}
      <div
        ref={threadContainerRef}
        className="flex-1 space-y-3 overflow-y-auto p-4"
      >
        {session.messages.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {pick(
                  locale,
                  "Attempt-before-Help active (Level 0)",
                  "Attempt-before-Help aktiv (Stufe 0)"
                )}
              </span>
            </div>
            <p className="mt-1.5">
              {pick(
                locale,
                "Submit your own initial calculation, intermediate step, or thesis first. Direct solution requests are blocked deterministically; hints unlock step-by-step from Level 1 to 4.",
                "Schreibe zuerst deinen eigenen Rechenansatz, ein Zwischenergebnis oder eine begründete These. Direkte Lösungsanfragen werden deterministisch abgewiesen; Hinweise schalten sich schrittweise von Stufe 1 bis 4 frei."
              )}
            </p>
          </div>
        ) : (
          session.messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_UI}
              className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                msg.role === "student"
                  ? "ml-6 border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  : msg.abstained
                    ? "border-[var(--accent)]/40 bg-[var(--highlight)]/45 text-[var(--text-primary)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
              }`}
            >
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px] text-[var(--text-secondary)]">
                <span>
                  {msg.role === "student"
                    ? pick(locale, "Your Attempt", "Dein Versuch")
                    : msg.abstained
                      ? pick(
                          locale,
                          "Abstention · Not in Script",
                          "Abstention · Nicht im Skript"
                        )
                      : pick(
                          locale,
                          `Socratia · Level ${msg.hintLevel}`,
                          `Socratia · Stufe ${msg.hintLevel}`
                        )}
                </span>
                {msg.leakFiltered && (
                  <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                    <ShieldAlert className="h-3 w-3" />{" "}
                    {pick(locale, "Leak guard active", "Leak-Filter aktiv")}
                  </span>
                )}
              </div>

              {msg.abstained && (
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent)]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {pick(
                      locale,
                      "No supporting evidence in uploaded script",
                      "Kein Quellenbeleg im geladenen Skript"
                    )}
                  </span>
                </div>
              )}

              <MathText text={msg.content} className="text-[13px] leading-relaxed" />

              {msg.nextStepHint && (
                <div className="mt-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-secondary)]">
                  <MathText text={msg.nextStepHint} />
                </div>
              )}

              {msg.guidingQuestion && (
                <p className="mt-2.5 border-l-2 border-[var(--accent)] pl-2.5 font-serif text-[14px] italic text-[var(--text-primary)]">
                  {msg.guidingQuestion}
                </p>
              )}

              {/* Clickable Citation Chips -> smooth scroll & highlight in left script column */}
              {msg.citations.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 pt-1">
                  {msg.citations.map((cit) => (
                    <button
                      key={`${msg.id}-${cit.passageId}`}
                      type="button"
                      onClick={() => scrollToPassage(cit.passageId, course.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--highlight-border)] bg-[var(--highlight)]/70 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--highlight)]"
                    >
                      <span>{cit.label}</span>
                      <ArrowUpRight className="h-2.5 w-2.5" />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>

      {/* Input Area */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendAttempt(false);
        }}
        className="border-t border-[var(--border-hairline)] p-3.5"
      >
        <textarea
          rows={2}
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
                  "Deine Lösung zur Transfer-Kontrollaufgabe eingeben…"
                )
              : session.hintLevel === 0
                ? pick(
                    locale,
                    "Your initial attempt (e.g. formula, value with unit, or thesis)…",
                    "Dein erster eigener Ansatz (z. B. Formel, Wert mit Einheit oder These)…"
                  )
                : pick(
                    locale,
                    "Revised step or follow-up to the hint…",
                    "Korrigierter Schritt oder Rückfrage zum Hinweis…"
                  )
          }
          className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {session.hintLevel >= 1 &&
          session.hintLevel < 4 &&
          !session.solved ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => void sendAttempt(true)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              {pick(
                locale,
                `Request Level ${session.hintLevel + 1}`,
                `Stufe ${session.hintLevel + 1} anfordern`
              )}
            </button>
          ) : (
            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
              {pick(
                locale,
                "Enter to send · Shift+Enter newline",
                "Enter senden · Shift+Enter Umbruch"
              )}
            </span>
          )}

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn-accent inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 font-mono text-xs font-semibold disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            <span>
              {loading
                ? pick(locale, "Checking…", "Prüfe…")
                : pick(locale, "Check Attempt", "Ansatz prüfen")}
            </span>
          </button>
        </div>
      </form>
    </aside>
  );
}
