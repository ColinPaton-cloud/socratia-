"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  Clock,
  Info,
  Loader2,
  Paperclip,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import {
  buildCourseCatalogSummary,
  MAX_INTAKE_QUESTIONS,
  type IntakeMessage,
  type StudyIntakePlan,
} from "@/lib/studyIntake";
import type { Course } from "@/types/learning";

interface StudyIntakeHeroProps {
  onRequestScriptUpload?: () => void;
  onOpenArchitecture?: () => void;
}

export function StudyIntakeHero({
  onRequestScriptUpload,
  onOpenArchitecture,
}: StudyIntakeHeroProps = {}) {
  const {
    locale,
    localizedCourses,
    addCourse,
    loadDemoCourses,
    startCustomStudySession,
    scrollToPassage,
    setActiveCourseId,
    setActiveTab,
    setActiveLabSubMode,
  } = useLearning();

  const [topicInput, setTopicInput] = useState("");
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [messages, setMessages] = useState<IntakeMessage[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
  const [currentRationale, setCurrentRationale] = useState<string | null>(null);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [replyInput, setReplyInput] = useState("");
  const [plan, setPlan] = useState<StudyIntakePlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [generatingGuide, setGeneratingGuide] = useState(false);
  const [pressedReplyIdx, setPressedReplyIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);
  const [dateStamp, setDateStamp] = useState<string>("");

  useEffect(() => {
    const now = new Date();
    const formatted = now.toLocaleDateString(
      locale === "en" ? "en-US" : "de-DE",
      { weekday: "long", month: "short", day: "numeric" }
    );
    setDateStamp(formatted.toUpperCase());
  }, [locale]);

  useEffect(() => {
    fetch("/api/tutor")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.displayLabel === "string") {
          setProviderLabel(d.displayLabel);
        }
      })
      .catch(() => {});
  }, []);

  const catalog = useMemo(
    () => buildCourseCatalogSummary(localizedCourses),
    [localizedCourses]
  );

  const starterSuggestions = useMemo(() => {
    const items: string[] = [];
    for (const c of localizedCourses) {
      if (c.chunks[2]?.conceptTitle) items.push(c.chunks[2].conceptTitle);
      else if (c.chunks[0]?.conceptTitle) items.push(c.chunks[0].conceptTitle);
    }
    if (localizedCourses[0]?.chunks[0]?.conceptTitle) {
      items.push(localizedCourses[0].chunks[0].conceptTitle);
    }
    return Array.from(new Set(items)).slice(0, 3);
  }, [localizedCourses]);

  const callIntakeApi = async (params: {
    topic: string;
    nextMessages: IntakeMessage[];
    forcePlan?: boolean;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: params.topic,
          messages: params.nextMessages,
          catalog,
          locale,
          forcePlan: params.forcePlan ?? false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ??
            pick(
              locale,
              "Could not reach the planner. Please try again.",
              "Planer konnte gerade nicht erreicht werden. Bitte erneut versuchen."
            )
        );
        return;
      }

      if (typeof data.displayLabel === "string") {
        setProviderLabel(data.displayLabel);
      }

      if (data.ready && data.plan) {
        setPlan(data.plan as StudyIntakePlan);
        setCurrentQuestion(null);
        setCurrentRationale(null);
        setQuickReplies([]);
      } else if (data.question) {
        setCurrentQuestion(data.question);
        setCurrentRationale(data.rationale ?? null);
        setQuickReplies(
          Array.isArray(data.quickReplies) ? data.quickReplies : []
        );
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.question },
        ]);
      }
    } catch {
      setError(
        pick(
          locale,
          "Network error while planning your session.",
          "Netzwerkfehler bei der Lernplanung."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStartTopic = async (chosenTopic?: string) => {
    const clean = (chosenTopic ?? topicInput).trim();
    if (clean.length < 2 || loading) return;
    const initialMessages: IntakeMessage[] = [{ role: "user", content: clean }];
    setActiveTopic(clean);
    setTopicInput(clean);
    setMessages(initialMessages);
    setPlan(null);
    await callIntakeApi({ topic: clean, nextMessages: initialMessages });
  };

  const handleSendReply = async (answerText?: string) => {
    const clean = (answerText ?? replyInput).trim();
    if (!clean || !activeTopic || loading) return;
    const nextMessages: IntakeMessage[] = [
      ...messages,
      { role: "user", content: clean },
    ];
    setMessages(nextMessages);
    setReplyInput("");
    await callIntakeApi({ topic: activeTopic, nextMessages });
  };

  // Keyboard 1-3 quick-reply delight when not typing in an input
  useEffect(() => {
    if (!activeTopic || plan || loading || quickReplies.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;
      const num = Number(e.key);
      if (num >= 1 && num <= quickReplies.length) {
        e.preventDefault();
        setPressedReplyIdx(num - 1);
        window.setTimeout(() => setPressedReplyIdx(null), 160);
        void handleSendReply(quickReplies[num - 1]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleForcePlan = async () => {
    if (!activeTopic || loading) return;
    await callIntakeApi({
      topic: activeTopic,
      nextMessages: messages,
      forcePlan: true,
    });
  };

  const handleReset = () => {
    setActiveTopic(null);
    setTopicInput("");
    setMessages([]);
    setCurrentQuestion(null);
    setCurrentRationale(null);
    setQuickReplies([]);
    setReplyInput("");
    setPlan(null);
    setError(null);
  };

  const handleLaunchPlan = () => {
    if (!plan) return;
    startCustomStudySession({
      phases: plan.phases,
      courseId: plan.matchedCourseId ?? undefined,
      passageId: plan.matchedPassageId ?? undefined,
      startTab: plan.recommendedStartTab,
      labSubMode: plan.recommendedLabSubMode ?? undefined,
    });
  };

  const handleGenerateStarterGuideAndStart = async () => {
    if (!plan || !activeTopic || generatingGuide) return;
    setGeneratingGuide(true);
    setError(null);
    try {
      const contextSummary = messages
        .filter((m) => m.role === "user")
        .map((m) => m.content)
        .join(" | ");

      const res = await fetch("/api/scripts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: activeTopic,
          contextSummary,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.course) {
        setError(
          data.error ??
            pick(
              locale,
              "Could not create starter guide. You can still import your own script.",
              "Starter-Leitfaden konnte nicht erstellt werden. Du kannst jederzeit dein eigenes Skript hochladen."
            )
        );
        return;
      }

      const createdCourse = data.course as Course;
      addCourse(createdCourse, data.starterCards ?? []);
      startCustomStudySession({
        phases: plan.phases,
        courseId: createdCourse.id,
        passageId: createdCourse.chunks[0]?.id,
        startTab: "courses",
        labSubMode: plan.recommendedLabSubMode ?? undefined,
      });
    } catch {
      setError(
        pick(
          locale,
          "Network error while creating starter guide.",
          "Netzwerkfehler beim Erstellen des Starter-Leitfadens."
        )
      );
    } finally {
      setGeneratingGuide(false);
    }
  };

  const questionsAsked = messages.filter((m) => m.role === "assistant").length;
  const userAnswers = messages.filter((m) => m.role === "user").slice(1);
  const isEmptyWorkspace = localizedCourses.length === 0;

  return (
    <section className="w-full">
      <AnimatePresence mode="wait">
        {/* STATE 1: Open-Canvas Atelier Desk (No heavy outer box!) */}
        {!activeTopic && (
          <motion.div
            key="atelier-open-canvas"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SPRING_UI}
            className="mx-auto flex max-w-2xl flex-col items-center text-center"
          >
            {/* Date & Living Status Colophon */}
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-3.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[var(--text-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              <span>{dateStamp || "SOCRATIA ATELIER"}</span>
              {providerLabel && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="text-[var(--text-secondary)]">
                    {providerLabel}
                  </span>
                </>
              )}
            </div>

            {/* Sculptural Display Serif Prompt */}
            <h1 className="mt-7 font-serif text-4xl font-medium leading-[1.08] tracking-[-0.028em] text-[var(--text-primary)] sm:text-[52px]">
              {locale === "en" ? (
                <>
                  What would you like
                  <br />
                  to learn{" "}
                  <em className="font-normal italic text-[var(--accent)]">
                    today?
                  </em>
                </>
              ) : (
                <>
                  Was möchtest du
                  <br />
                  heute{" "}
                  <em className="font-normal italic text-[var(--accent)]">
                    lernen?
                  </em>
                </>
              )}
            </h1>

            <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              {pick(
                locale,
                "Name a topic or exam goal. Socratia asks 2–3 sharp questions to craft your focused session.",
                "Nenne dein Thema oder Ziel. Socratia stellt 2–3 gezielte Rückfragen für deine optimale Lerneinheit."
              )}
            </p>

            {/* Signature Sculpted Matte-Ceramic Studio Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleStartTopic();
              }}
              className="atelier-sheet mt-8 w-full rounded-2xl p-2 text-left transition-colors focus-within:border-[var(--accent)]/60"
            >
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder={pick(
                  locale,
                  "Cellular respiration, Linear Algebra, Contract law, Python…",
                  "Zellatmung, Lineare Algebra, Vertragsrecht, Mikroökonomik …"
                )}
                aria-label={pick(
                  locale,
                  "Topic you want to learn today",
                  "Thema, das du heute lernen möchtest"
                )}
                className="w-full bg-transparent px-4 pb-3 pt-3.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)]/70 px-2.5 pb-1 pt-2">
                <div className="flex items-center gap-1.5">
                  {onRequestScriptUpload && (
                    <button
                      type="button"
                      onClick={onRequestScriptUpload}
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                      <Paperclip className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>
                        {pick(locale, "Attach Script", "Skript anhängen")}
                      </span>
                    </button>
                  )}
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.95 }}
                  disabled={topicInput.trim().length < 2 || loading}
                  aria-label={pick(locale, "Plan Session", "Starten")}
                  className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-mono text-xs font-semibold disabled:opacity-35"
                >
                  <span>{pick(locale, "Begin", "Starten")}</span>
                  <ArrowUp className="h-3.5 w-3.5" />
                </motion.button>
              </div>
            </form>

            {/* Starter Chips if user already has courses loaded */}
            {starterSuggestions.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {starterSuggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => void handleStartTopic(item)}
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 px-3.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--text-primary)]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {/* 3 Sculptural Editorial Quick-Doors with Stagger Choreography */}
            {isEmptyWorkspace && (
              <div className="mt-10 grid w-full gap-3 text-left sm:grid-cols-3">
                {onRequestScriptUpload && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{ ...SPRING_UI, delay: 0.04 }}
                    onClick={onRequestScriptUpload}
                    className="atelier-sheet group relative rounded-xl p-4 transition-colors hover:border-[var(--accent)]/60"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                      <span>01</span>
                      <Upload className="h-3.5 w-3.5 text-[var(--accent)] transition-transform group-hover:-translate-y-0.5" />
                    </div>
                    <div className="mt-3 font-serif text-[16px] font-medium text-[var(--text-primary)]">
                      {pick(locale, "Import Script", "Skript importieren")}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {pick(
                        locale,
                        "Drop PDFs or notes for grounded cards & tutor.",
                        "PDF oder Notizen für Karten & Tutor hochladen."
                      )}
                    </p>
                  </motion.button>
                )}

                <motion.button
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ ...SPRING_UI, delay: 0.09 }}
                  onClick={loadDemoCourses}
                  className="atelier-sheet group relative rounded-xl p-4 transition-colors hover:border-[var(--accent)]/60"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                    <span>02</span>
                    <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                  </div>
                  <div className="mt-3 font-serif text-[16px] font-medium text-[var(--text-primary)]">
                    {pick(locale, "Example Courses", "Beispielkurse")}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {pick(
                      locale,
                      "Try interactive SVG models & Socratic demos.",
                      "Interaktive SVG-Modelle & Tutor direkt testen."
                    )}
                  </p>
                </motion.button>

                {onOpenArchitecture && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{ ...SPRING_UI, delay: 0.14 }}
                    onClick={onOpenArchitecture}
                    className="atelier-sheet group relative rounded-xl p-4 transition-colors hover:border-[var(--accent)]/60"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                      <span>03</span>
                      <Info className="h-3.5 w-3.5 text-[var(--accent)]" />
                    </div>
                    <div className="mt-3 font-serif text-[16px] font-medium text-[var(--text-primary)]">
                      {pick(locale, "How It Works", "Architektur-Tour")}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {pick(
                        locale,
                        "60-second look at FSRS, BKT & guardrails.",
                        "60-Sekunden-Überblick über FSRS, BKT & Tutor."
                      )}
                    </p>
                  </motion.button>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* STATE 2: Socratic Vertical Thread Folio (Context Interview) */}
        {activeTopic && !plan && (
          <motion.div
            key="atelier-thread"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SPRING_UI}
            className="mx-auto max-w-2xl"
          >
            {/* Top Thread Control Strip */}
            <div className="flex items-center justify-between gap-3 pb-6">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                <span>
                  {pick(
                    locale,
                    `STEP ${Math.min(questionsAsked || 1, MAX_INTAKE_QUESTIONS)} OF ${MAX_INTAKE_QUESTIONS}`,
                    `SCHRITT ${Math.min(questionsAsked || 1, MAX_INTAKE_QUESTIONS)} VON ${MAX_INTAKE_QUESTIONS}`
                  )}
                </span>
                {providerLabel && (
                  <>
                    <span>·</span>
                    <span>{providerLabel}</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{pick(locale, "Start over", "Neu starten")}</span>
              </button>
            </div>

            {/* Vertical Terracotta Spine Thread */}
            <div className="relative border-l border-[var(--border-strong)] pl-6 sm:pl-8">
              {/* Captured Topic & Context Chips */}
              <div className="flex flex-wrap items-center gap-2 pb-6">
                <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 py-1 font-serif text-sm font-medium text-[var(--text-primary)]">
                  {activeTopic}
                </span>
                {userAnswers.map((ans, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                  >
                    <Check className="h-3 w-3 text-[var(--accent)]" />
                    <span className="max-w-[240px] truncate">{ans.content}</span>
                  </span>
                ))}
              </div>

              {loading ? (
                <div className="flex items-center gap-3 py-8 text-sm text-[var(--text-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  <span className="font-serif text-lg italic">
                    {pick(
                      locale,
                      "Shaping your next question…",
                      "Formuliere die nächste Kontextfrage …"
                    )}
                  </span>
                </div>
              ) : (
                currentQuestion && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="font-serif text-2xl font-medium leading-[1.22] tracking-[-0.015em] text-[var(--text-primary)] sm:text-[30px]">
                        {currentQuestion}
                      </h2>
                      {currentRationale && (
                        <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                          {currentRationale}
                        </p>
                      )}
                    </div>

                    {/* Tactile Keyboard-Numbered Quick-Reply Cards with Stagger */}
                    {quickReplies.length > 0 && (
                      <div className="grid gap-2.5 sm:grid-cols-1">
                        {quickReplies.map((option, idx) => (
                          <motion.button
                            key={option}
                            type="button"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{
                              opacity: 1,
                              y: 0,
                              scale: pressedReplyIdx === idx ? 0.985 : 1,
                            }}
                            whileHover={{ x: 3 }}
                            whileTap={{ scale: 0.985 }}
                            transition={{ ...SPRING_UI, delay: idx * 0.045 }}
                            onClick={() => void handleSendReply(option)}
                            className={`atelier-sheet group flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:border-[var(--accent)]/60 ${
                              pressedReplyIdx === idx
                                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                : ""
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <kbd className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono text-[10px] text-[var(--text-muted)] group-hover:border-[var(--accent)]/50 group-hover:text-[var(--accent)]">
                                {idx + 1}
                              </kbd>
                              <span className="text-sm text-[var(--text-primary)]">
                                {option}
                              </span>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                          </motion.button>
                        ))}
                      </div>
                    )}

                    {/* Free-Text Answer Composer */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSendReply();
                      }}
                      className="atelier-sheet flex items-center gap-2 rounded-full p-1.5 pl-4 focus-within:border-[var(--accent)]/60"
                    >
                      <input
                        type="text"
                        value={replyInput}
                        onChange={(e) => setReplyInput(e.target.value)}
                        placeholder={pick(
                          locale,
                          "Or type your own answer (or press 1–3)…",
                          "Oder frei antworten (oder Taste 1–3 drücken) …"
                        )}
                        className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleForcePlan()}
                        className="rounded-full px-3 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        {pick(locale, "Skip to plan", "Direkt planen")}
                      </button>
                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.95 }}
                        disabled={!replyInput.trim() || loading}
                        className="btn-accent inline-flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-35"
                        aria-label={pick(locale, "Send answer", "Antwort senden")}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </motion.button>
                    </form>
                  </div>
                )
              )}
            </div>
          </motion.div>
        )}

        {/* STATE 3: Sculpted Session Blueprint Folio */}
        {plan && (
          <motion.div
            key="atelier-blueprint"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SPRING_UI}
            className="atelier-sheet mx-auto max-w-2xl rounded-2xl p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {pick(locale, "Session Blueprint", "Dein Lernplan")}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                    <Clock className="h-3 w-3" />
                    {plan.totalMinutes} {pick(locale, "min", "Min.")}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  {plan.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {plan.summary}
                </p>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{pick(locale, "New", "Neu")}</span>
              </button>
            </div>

            {/* Proportional Time Ribbon (GPU scaleX reveal) */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={SPRING_UI}
              style={{ transformOrigin: "left" }}
              className="mt-5 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]"
            >
              {plan.phases.map((phase, idx) => (
                <div
                  key={`${phase.id}-bar-${idx}`}
                  style={{
                    width: `${(phase.durationMinutes / Math.max(1, plan.totalMinutes)) * 100}%`,
                    opacity: 0.45 + idx * 0.18,
                  }}
                  className="h-full border-r border-[var(--bg-surface)] bg-[var(--accent)] last:border-r-0"
                />
              ))}
            </motion.div>

            <ol className="mt-5 divide-y divide-[var(--border-hairline)]">
              {plan.phases.map((phase, idx) => (
                <motion.li
                  key={`${phase.id}-${idx}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING_UI, delay: idx * 0.045 }}
                  className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex items-start gap-3.5">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                      0{idx + 1}
                    </span>
                    <div>
                      <div className="font-serif text-[17px] font-medium text-[var(--text-primary)]">
                        {phase.label}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {phase.description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                    {phase.durationMinutes}m
                  </span>
                </motion.li>
              ))}
            </ol>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-5">
              <div className="flex flex-wrap items-center gap-2">
                {plan.needsScriptUpload && onRequestScriptUpload && (
                  <button
                    type="button"
                    onClick={onRequestScriptUpload}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                  >
                    <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>
                      {pick(locale, "Import Script", "Skript importieren")}
                    </span>
                  </button>
                )}

                {plan.matchedCourseId && plan.matchedPassageId && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCourseId(plan.matchedCourseId!);
                      scrollToPassage(
                        plan.matchedPassageId!,
                        plan.matchedCourseId!
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <span>
                      {pick(locale, "Open Passage", "Skriptstelle öffnen")}
                    </span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              {plan.needsScriptUpload && !plan.matchedCourseId ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={generatingGuide}
                  onClick={() => void handleGenerateStarterGuideAndStart()}
                  className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-xs font-semibold disabled:opacity-60"
                >
                  {generatingGuide ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>
                        {pick(
                          locale,
                          "Creating Starter Guide…",
                          "Erstelle Starter-Skript …"
                        )}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {pick(
                          locale,
                          "Generate Starter Guide & Start",
                          "KI-Starter-Skript erstellen & starten"
                        )}
                      </span>
                    </>
                  )}
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    handleLaunchPlan();
                    if (plan.recommendedLabSubMode) {
                      setActiveLabSubMode(plan.recommendedLabSubMode);
                    }
                    if (!plan.matchedPassageId) {
                      setActiveTab(plan.recommendedStartTab);
                    }
                  }}
                  className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-xs font-semibold"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {pick(locale, "Start My Session", "Lerneinheit starten")}
                  </span>
                </motion.button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p
          className="mt-4 text-center text-xs text-[var(--accent)]"
          role="alert"
        >
          {error}
        </p>
      )}
    </section>
  );
}
