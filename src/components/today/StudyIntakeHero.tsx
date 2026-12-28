"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Loader2,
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

interface StudyIntakeHeroProps {
  onRequestScriptUpload?: () => void;
}

export function StudyIntakeHero({
  onRequestScriptUpload,
}: StudyIntakeHeroProps = {}) {
  const {
    locale,
    localizedCourses,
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
  const [error, setError] = useState<string | null>(null);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);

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

  // Subtle 1-click starter suggestions drawn from loaded courses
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
        setQuickReplies(Array.isArray(data.quickReplies) ? data.quickReplies : []);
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

  const questionsAsked = messages.filter((m) => m.role === "assistant").length;
  const userAnswers = messages
    .filter((m) => m.role === "user")
    .slice(1); // answers after the initial topic

  return (
    <section className="rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-8">
      {/* Subtle Top Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]">
          <Compass className="h-3.5 w-3.5" />
          <span>
            {pick(locale, "Session Intake", "Lerneinheit planen")}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {providerLabel && (
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              {providerLabel}
            </span>
          )}
          {activeTopic && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{pick(locale, "New topic", "Neues Thema")}</span>
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* STATE 1: Clean Initial Prompt */}
        {!activeTopic && (
          <motion.div
            key="intake-start"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_UI}
            className="mt-5"
          >
            <h1 className="font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
              {pick(
                locale,
                "What would you like to learn today?",
                "Was möchtest du heute lernen?"
              )}
            </h1>
            <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              {pick(
                locale,
                "Enter a topic or exam goal. Socratia asks 2–3 focused context questions to build your ideal study session.",
                "Nenne dein Thema oder Lernziel. Socratia stellt 2–3 gezielte Rückfragen, um deine ideale Lerneinheit vorzubereiten."
              )}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleStartTopic();
              }}
              className="mt-5 flex flex-col gap-2.5 sm:flex-row"
            >
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder={pick(
                  locale,
                  "e.g. Tax incidence & Harberger triangle, Competition law, Linear Algebra…",
                  "z. B. Steuerinzidenz & Harberger-Dreieck, Kartellverbot, Lineare Algebra …"
                )}
                aria-label={pick(
                  locale,
                  "Topic you want to learn today",
                  "Thema, das du heute lernen möchtest"
                )}
                className="flex-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={topicInput.trim().length < 2 || loading}
                className="btn-accent inline-flex items-center justify-center gap-2 rounded-[6px] px-5 py-3 font-mono text-xs font-semibold disabled:opacity-45"
              >
                <span>{pick(locale, "Plan Session", "Starten")}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            {starterSuggestions.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[10px] text-[var(--text-muted)]">
                  {pick(locale, "From your courses:", "Aus deinen Kursen:")}
                </span>
                {starterSuggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => void handleStartTopic(item)}
                    className="rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* STATE 2: Adaptive Context Interview */}
        {activeTopic && !plan && (
          <motion.div
            key="intake-qa"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_UI}
            className="mt-5 space-y-5"
          >
            {/* Context Captured So Far */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] pb-4">
              <span className="rounded-[4px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1 font-serif text-sm font-medium text-[var(--text-primary)]">
                {activeTopic}
              </span>
              {userAnswers.map((ans, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                >
                  <CheckCircle2 className="h-3 w-3 text-[var(--accent)]" />
                  <span className="max-w-[240px] truncate">{ans.content}</span>
                </span>
              ))}
              <span className="ml-auto font-mono text-[10px] text-[var(--text-muted)]">
                {pick(
                  locale,
                  `Context ${Math.min(questionsAsked || 1, MAX_INTAKE_QUESTIONS)}/${MAX_INTAKE_QUESTIONS}`,
                  `Rückfrage ${Math.min(questionsAsked || 1, MAX_INTAKE_QUESTIONS)}/${MAX_INTAKE_QUESTIONS}`
                )}
              </span>
            </div>

            {loading ? (
              <div className="flex items-center gap-3 py-6 text-sm text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                <span>
                  {pick(
                    locale,
                    "Tailoring the next context question…",
                    "Analysiere Kontext für deine Lerneinheit …"
                  )}
                </span>
              </div>
            ) : (
              currentQuestion && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-serif text-2xl font-medium leading-snug text-[var(--text-primary)]">
                      {currentQuestion}
                    </h2>
                    {currentRationale && (
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {currentRationale}
                      </p>
                    )}
                  </div>

                  {/* Quick-Reply Pills */}
                  {quickReplies.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {quickReplies.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => void handleSendReply(option)}
                          className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-left text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-elevated)]"
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Free-text Answer Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSendReply();
                    }}
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <input
                      type="text"
                      value={replyInput}
                      onChange={(e) => setReplyInput(e.target.value)}
                      placeholder={pick(
                        locale,
                        "Or type your own answer…",
                        "Oder eigene Antwort eingeben …"
                      )}
                      className="flex-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={!replyInput.trim() || loading}
                        className="btn-accent inline-flex items-center gap-1.5 rounded-[6px] px-4 py-2.5 font-mono text-xs font-semibold disabled:opacity-45"
                      >
                        <span>{pick(locale, "Next", "Weiter")}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleForcePlan()}
                        className="rounded-[6px] border border-[var(--border-hairline)] px-3 py-2.5 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      >
                        {pick(locale, "Build Plan Now", "Plan erstellen")}
                      </button>
                    </div>
                  </form>
                </div>
              )
            )}
          </motion.div>
        )}

        {/* STATE 3: Ready Tailored Study Blueprint */}
        {plan && (
          <motion.div
            key="intake-plan"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_UI}
            className="mt-5 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--accent)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {pick(locale, "Your Tailored Session", "Deine maßgeschneiderte Lerneinheit")}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                    <Clock className="h-3 w-3" />
                    {plan.totalMinutes} {pick(locale, "min", "Min.")}
                  </span>
                </div>
                <h2 className="mt-1.5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  {plan.title}
                </h2>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-[var(--text-secondary)]">
                  {plan.summary}
                </p>
              </div>
            </div>

            {/* Structured Session Steps */}
            <ol className="space-y-2">
              {plan.phases.map((phase, idx) => (
                <li
                  key={`${phase.id}-${idx}`}
                  className="flex items-start justify-between gap-4 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                      0{idx + 1}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-[var(--text-primary)]">
                        {phase.label}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {phase.description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {phase.durationMinutes}m
                  </span>
                </li>
              ))}
            </ol>

            {/* Clear Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {plan.needsScriptUpload && onRequestScriptUpload && (
                  <button
                    type="button"
                    onClick={onRequestScriptUpload}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                  >
                    <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>
                      {pick(locale, "Import Script (.pdf/.md)", "Skript importieren")}
                    </span>
                  </button>
                )}

                {plan.matchedCourseId && plan.matchedPassageId && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCourseId(plan.matchedCourseId!);
                      scrollToPassage(plan.matchedPassageId!, plan.matchedCourseId!);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <span>
                      {pick(locale, "Open Matched Passage", "Passende Stelle öffnen")}
                    </span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  handleLaunchPlan();
                  if (plan.recommendedLabSubMode) {
                    setActiveLabSubMode(plan.recommendedLabSubMode);
                  }
                  if (!plan.matchedPassageId) {
                    setActiveTab(plan.recommendedStartTab);
                  }
                }}
                className="btn-accent inline-flex items-center gap-2 rounded-[6px] px-5 py-2.5 font-mono text-xs font-semibold"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>
                  {pick(locale, "Start My Session", "Meine Lerneinheit starten")}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p className="mt-3 text-xs text-[var(--accent)]" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
