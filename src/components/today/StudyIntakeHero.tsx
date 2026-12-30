"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowCounterClockwise,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Info,
  PaperPlaneTilt,
  Play,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { MOTION_OPEN } from "@/lib/motion";
import {
  buildCourseCatalogSummary,
  buildUploadPauseResponse,
  detectUploadIntent,
  MAX_INTAKE_QUESTIONS,
  type IntakeMessage,
  type StudyIntakePlan,
} from "@/lib/studyIntake";
import { DelayedSkeleton } from "@/components/shared/DelayedSkeleton";
import type { Course } from "@/types/learning";

interface StudyIntakeHeroProps {
  compact?: boolean;
  onRequestScriptUpload?: () => void;
  onOpenArchitecture?: () => void;
}

export function StudyIntakeHero({
  compact = false,
  onRequestScriptUpload,
  onOpenArchitecture,
}: StudyIntakeHeroProps = {}) {
  const {
    locale,
    isOffline,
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
  const [awaitingUpload, setAwaitingUpload] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatingGuide, setGeneratingGuide] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<(() => void) | null>(null);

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
    if (isOffline) {
      setError(
        pick(
          locale,
          "You are offline. Import a local script or load the example courses to study without an internet connection.",
          "Keine Internetverbindung. Lade ein eigenes Skript oder die Beispielkurse, um lokal weiterzulernen."
        )
      );
      return;
    }

    setLoading(true);
    setError(null);
    setLastAction(() => () => void callIntakeApi(params));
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
              "The session planner returned an error.",
              "Der Lernplaner konnte die Anfrage nicht verarbeiten."
            )
        );
        return;
      }

      if (data.requestUpload) {
        setAwaitingUpload(true);
        setCurrentQuestion(data.question ?? null);
        setCurrentRationale(data.rationale ?? null);
        setQuickReplies([]);
        setPlan(null);
        onRequestScriptUpload?.();
      } else if (data.ready && data.plan) {
        setAwaitingUpload(false);
        setPlan(data.plan as StudyIntakePlan);
        setCurrentQuestion(null);
        setCurrentRationale(null);
        setQuickReplies([]);
      } else if (data.question) {
        setAwaitingUpload(false);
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
          "Netzwerkfehler bei der Anfrage an den Lernplaner."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const triggerUploadPause = (userLabel: string) => {
    const pause = buildUploadPauseResponse(locale);
    setActiveTopic(userLabel);
    setAwaitingUpload(true);
    setPlan(null);
    setCurrentQuestion(pause.question ?? null);
    setCurrentRationale(pause.rationale ?? null);
    setQuickReplies([]);
    setError(null);
    onRequestScriptUpload?.();
  };

  const handleStartTopic = async (chosenTopic?: string) => {
    const clean = (chosenTopic ?? topicInput).trim();
    if (clean.length < 2 || loading) return;
    if (detectUploadIntent(clean)) {
      triggerUploadPause(pick(locale, "Script Upload", "Skript-Import"));
      return;
    }
    const initialMessages: IntakeMessage[] = [{ role: "user", content: clean }];
    setActiveTopic(clean);
    setAwaitingUpload(false);
    setTopicInput(clean);
    setMessages(initialMessages);
    setPlan(null);
    await callIntakeApi({ topic: clean, nextMessages: initialMessages });
  };

  const handleSendReply = async (answerText?: string) => {
    const clean = (answerText ?? replyInput).trim();
    if (!clean || !activeTopic || loading) return;
    if (detectUploadIntent(clean)) {
      setReplyInput("");
      triggerUploadPause(activeTopic);
      return;
    }
    const nextMessages: IntakeMessage[] = [
      ...messages,
      { role: "user", content: clean },
    ];
    setMessages(nextMessages);
    setReplyInput("");
    await callIntakeApi({ topic: activeTopic, nextMessages });
  };

  // Keyboard 1–3 quick-reply selection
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
    setAwaitingUpload(false);
    setTopicInput("");
    setMessages([]);
    setCurrentQuestion(null);
    setCurrentRationale(null);
    setQuickReplies([]);
    setReplyInput("");
    setPlan(null);
    setError(null);
    setLastAction(null);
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
    if (isOffline) {
      setError(
        pick(
          locale,
          "Offline mode active. Generating a starter script requires a network connection.",
          "Offline-Modus aktiv. Das Erstellen eines Starter-Skripts erfordert eine Internetverbindung."
        )
      );
      return;
    }

    setGeneratingGuide(true);
    setError(null);
    setLastAction(() => () => void handleGenerateStarterGuideAndStart());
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
              "Starter script could not be generated. You can import your own script instead.",
              "Starter-Skript konnte nicht erstellt werden. Du kannst stattdessen ein eigenes Skript importieren."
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
          "Network error while creating the starter script.",
          "Netzwerkfehler beim Erstellen des Starter-Skripts."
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
      <AnimatePresence mode="wait" initial={false}>
        {/* STATE 1: Calm Read-/Operate Entry */}
        {!activeTopic && (
          <div key="intake-entry" className="max-w-[66ch]">
            {!compact && (
              <>
                <h1 className="text-[1.563rem] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[1.953rem]">
                  {pick(
                    locale,
                    "What are you studying today?",
                    "Was möchtest du heute lernen?"
                  )}
                </h1>
                <p className="mt-2.5 text-[1.0625rem] leading-[1.6] text-[var(--ink-secondary)]">
                  {isEmptyWorkspace
                    ? pick(
                        locale,
                        "Import a lecture script, load the example courses, or enter a topic below to structure a focused study session.",
                        "Importiere ein Vorlesungsskript, lade die Beispielkurse oder gib ein Thema ein, um direkt eine strukturierte Lerneinheit anzulegen."
                      )
                    : pick(
                        locale,
                        "Enter a topic or exam goal. Socratia asks 2–3 targeted questions to assemble your study plan.",
                        "Gib ein Thema oder Klausurziel ein. Socratia stellt 2–3 gezielte Rückfragen für deinen Lernplan."
                      )}
                </p>
              </>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleStartTopic();
              }}
              className={`${compact ? "" : "mt-6"} rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2`}
            >
              <label htmlFor="study-topic-input" className="sr-only">
                {pick(
                  locale,
                  "Topic you want to study today",
                  "Thema für deine heutige Lerneinheit"
                )}
              </label>
              <input
                id="study-topic-input"
                type="text"
                maxLength={240}
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder={pick(
                  locale,
                  "e.g. Microeconomics elasticity, Linear Algebra, Contract law…",
                  "z. B. Preiselastizität, Lineare Algebra, Vertragsrecht …"
                )}
                className="min-h-[44px] w-full bg-transparent px-3 py-2 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none"
              />

              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-2 pt-2">
                {onRequestScriptUpload ? (
                  <button
                    type="button"
                    onClick={onRequestScriptUpload}
                    className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-[4px] px-3 text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
                  >
                    <UploadSimple size={16} weight="regular" />
                    <span>
                      {pick(locale, "Import script", "Skript importieren")}
                    </span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={topicInput.trim().length < 2 || loading}
                  className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[4px] px-4 text-sm font-medium disabled:opacity-40 sm:min-h-[40px]"
                >
                  <span>
                    {pick(locale, "Plan session", "Lerneinheit planen")}
                  </span>
                  <PaperPlaneTilt size={15} weight="fill" />
                </button>
              </div>
            </form>

            {/* Starter chips if courses exist */}
            {starterSuggestions.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {starterSuggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => void handleStartTopic(item)}
                    className="btn-secondary pressable min-h-[44px] rounded-[6px] px-3 text-sm sm:min-h-[40px]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {/* Empty State Direct Actions (flat row, NO 3-col card grid) */}
            {isEmptyWorkspace && !compact && (
              <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
                <p className="text-sm text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "No scripts saved locally yet. Start with your own file or test Socratia with two ready-made university courses.",
                    "Es sind noch keine Skripte lokal gespeichert. Starte mit einer eigenen Datei oder teste Socratia mit zwei vollständigen Beispielkursen."
                  )}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  {onRequestScriptUpload && (
                    <button
                      type="button"
                      onClick={onRequestScriptUpload}
                      className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
                    >
                      <UploadSimple size={16} weight="regular" />
                      <span>
                        {pick(locale, "Import script", "Skript importieren")}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={loadDemoCourses}
                    className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
                  >
                    <BookOpen size={16} weight="regular" />
                    <span>
                      {pick(locale, "Load example courses", "Beispielkurse laden")}
                    </span>
                  </button>

                  {onOpenArchitecture && (
                    <button
                      type="button"
                      onClick={onOpenArchitecture}
                      className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-3 text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
                    >
                      <Info size={16} weight="regular" />
                      <span>
                        {pick(locale, "View architecture", "Architektur ansehen")}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* EU AI Act Art. 50 First-Contact AI Transparency Disclosure */}
            {!compact && (
              <div
                role="note"
                data-testid="ai-disclosure-notice"
                className="mt-6 flex items-start gap-2.5 border-t border-[var(--border-subtle)] pt-4 text-xs leading-relaxed text-[var(--ink-secondary)]"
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
                    "AI disclosure (EU AI Act Art. 50): The session planner, Socratic tutor, and Feynman feedback use AI models. Active Recall (FSRS), BKT mastery tracking, and the Exam Check run 100% locally without AI.",
                    "KI-Hinweis (EU AI Act Art. 50): Lernplaner, Sokratischer Tutor und Feynman-Feedback nutzen KI-Modelle. Aktiver Abruf (FSRS), BKT-Wissensstand und der Prüfungs-Check arbeiten vollständig lokal ohne KI."
                  )}
                </p>
              </div>
            )}
          </div>
        )}

        {/* STATE 2: Context Interview */}
        {activeTopic && !plan && (
          <motion.div
            key="intake-thread"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={MOTION_OPEN}
            className="max-w-[66ch] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <span className="font-mono tabular-nums font-medium text-[var(--ink-primary)]">
                  {pick(
                    locale,
                    `Question ${Math.min(questionsAsked || 1, MAX_INTAKE_QUESTIONS)} of ${MAX_INTAKE_QUESTIONS}`,
                    `Rückfrage ${Math.min(questionsAsked || 1, MAX_INTAKE_QUESTIONS)} von ${MAX_INTAKE_QUESTIONS}`
                  )}
                </span>
                <span>·</span>
                <span className="break-words font-medium text-[var(--ink-primary)]">
                  {activeTopic}
                </span>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-2.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
              >
                <ArrowCounterClockwise size={14} weight="regular" />
                <span>{pick(locale, "Reset topic", "Thema zurücksetzen")}</span>
              </button>
            </div>

            {userAnswers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {userAnswers.map((ans, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs text-[var(--ink-secondary)]"
                  >
                    <Check size={13} weight="bold" className="text-[var(--feedback-ok)]" />
                    <span className="max-w-[260px] truncate">{ans.content}</span>
                  </span>
                ))}
              </div>
            )}

            {loading ? (
              <DelayedSkeleton lines={3} className="py-2" />
            ) : awaitingUpload ? (
              <div className="space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <h2 className="text-[1.25rem] font-semibold leading-snug text-[var(--ink-primary)]">
                  {currentQuestion ??
                    pick(
                      locale,
                      "Upload your lecture script (.pdf, .md, or .txt) now.",
                      "Lade dein Vorlesungsskript (.pdf, .md oder .txt) jetzt hoch."
                    )}
                </h2>
                {currentRationale && (
                  <p className="text-sm text-[var(--ink-secondary)]">
                    {currentRationale}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {onRequestScriptUpload && (
                    <button
                      type="button"
                      onClick={onRequestScriptUpload}
                      className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
                    >
                      <UploadSimple size={16} weight="regular" />
                      <span>
                        {pick(locale, "Select script file", "Skript-Datei auswählen")}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-secondary pressable min-h-[44px] rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
                  >
                    {pick(locale, "Enter topic instead", "Stattdessen Thema eingeben")}
                  </button>
                </div>
              </div>
            ) : (
              currentQuestion && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-[1.25rem] font-semibold leading-snug text-[var(--ink-primary)]">
                      {currentQuestion}
                    </h2>
                    {currentRationale && (
                      <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                        {currentRationale}
                      </p>
                    )}
                  </div>

                  {quickReplies.length > 0 && (
                    <div className="space-y-2">
                      {quickReplies.map((option, idx) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => void handleSendReply(option)}
                          className="pressable flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-left hover:bg-[var(--bg-subtle)]"
                        >
                          <div className="flex items-center gap-3">
                            <kbd className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                              {idx + 1}
                            </kbd>
                            <span className="text-sm text-[var(--ink-primary)]">
                              {option}
                            </span>
                          </div>
                          <ArrowRight
                            size={15}
                            weight="regular"
                            className="shrink-0 text-[var(--ink-secondary)]"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSendReply();
                    }}
                    className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
                  >
                    <input
                      type="text"
                      maxLength={600}
                      value={replyInput}
                      onChange={(e) => setReplyInput(e.target.value)}
                      placeholder={pick(
                        locale,
                        "Type your own answer (or press 1–3)…",
                        "Eigene Antwort eingeben (oder Taste 1–3) …"
                      )}
                      className="min-h-[44px] flex-1 bg-transparent px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none sm:min-h-[40px]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleForcePlan()}
                      className="btn-secondary pressable min-h-[44px] rounded-[4px] px-3 text-xs font-medium sm:min-h-[40px]"
                    >
                      {pick(locale, "Create plan now", "Plan erstellen")}
                    </button>
                    <button
                      type="submit"
                      disabled={!replyInput.trim() || loading}
                      className="btn-accent pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] px-3 disabled:opacity-40 sm:min-h-[40px] sm:min-w-[40px]"
                      aria-label={pick(locale, "Send answer", "Antwort senden")}
                    >
                      <PaperPlaneTilt size={16} weight="fill" />
                    </button>
                  </form>
                </div>
              )
            )}
          </motion.div>
        )}

        {/* STATE 3: Session Plan */}
        {plan && (
          <motion.div
            key="intake-plan"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={MOTION_OPEN}
            className="max-w-[66ch] rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                  <Clock size={14} weight="regular" className="text-[var(--accent-primary)]" />
                  <span>
                    {plan.totalMinutes} {pick(locale, "min", "Min.")}
                  </span>
                </div>
                <h2 className="mt-1.5 text-[1.563rem] font-semibold leading-tight text-[var(--ink-primary)]">
                  {plan.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {plan.summary}
                </p>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-2.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
              >
                <ArrowCounterClockwise size={14} weight="regular" />
                <span>{pick(locale, "New topic", "Neues Thema")}</span>
              </button>
            </div>

            <ol className="mt-4 divide-y divide-[var(--border-subtle)]">
              {plan.phases.map((phase, idx) => (
                <li
                  key={`${phase.id}-${idx}`}
                  className="flex items-start justify-between gap-4 py-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                      0{idx + 1}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[var(--ink-primary)]">
                        {phase.label}
                      </div>
                      <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                        {phase.description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                    {phase.durationMinutes} min
                  </span>
                </li>
              ))}
            </ol>

            {generatingGuide && (
              <div className="mt-4">
                <DelayedSkeleton lines={2} />
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {plan.needsScriptUpload && onRequestScriptUpload && (
                  <button
                    type="button"
                    onClick={onRequestScriptUpload}
                    className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-3.5 text-sm sm:min-h-[40px]"
                  >
                    <UploadSimple size={16} weight="regular" />
                    <span>
                      {pick(locale, "Import own script", "Eigenes Skript importieren")}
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
                    className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-3.5 text-sm sm:min-h-[40px]"
                  >
                    <span>
                      {pick(locale, "Open script passage", "Skriptstelle öffnen")}
                    </span>
                    <ArrowRight size={15} weight="regular" />
                  </button>
                )}
              </div>

              {plan.needsScriptUpload && !plan.matchedCourseId ? (
                <button
                  type="button"
                  disabled={generatingGuide}
                  onClick={() => void handleGenerateStarterGuideAndStart()}
                  className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium disabled:opacity-50 sm:min-h-[40px]"
                >
                  <BookOpen size={16} weight="regular" />
                  <span>
                    {generatingGuide
                      ? pick(
                          locale,
                          "Creating starter script…",
                          "Starter-Skript wird erstellt …"
                        )
                      : pick(
                          locale,
                          "Create starter script & start",
                          "Starter-Skript erstellen & starten"
                        )}
                  </span>
                </button>
              ) : (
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
                  className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
                >
                  <Play size={16} weight="fill" />
                  <span>
                    {pick(locale, "Start study session", "Lerneinheit starten")}
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error State (Cause + Local Data Safety Notice + Retry) */}
      {error && (
        <div
          role="alert"
          className="mt-4 max-w-[66ch] rounded-[8px] border border-[var(--feedback-warn)] bg-[var(--bg-surface)] p-4 text-sm"
        >
          <div className="flex items-start gap-2.5">
            <WarningCircle
              size={18}
              weight="fill"
              className="mt-0.5 shrink-0 text-[var(--feedback-warn)]"
            />
            <div className="flex-1">
              <p className="font-medium text-[var(--ink-primary)]">{error}</p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {pick(
                  locale,
                  "Your study progress remains safely stored locally in this browser.",
                  "Dein bisheriger Lernstand bleibt lokal im Browser gespeichert."
                )}
              </p>
              {lastAction && (
                <button
                  type="button"
                  onClick={() => lastAction()}
                  className="btn-secondary pressable mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium sm:min-h-[40px]"
                >
                  <ArrowCounterClockwise size={14} weight="regular" />
                  <span>{pick(locale, "Try again", "Erneut versuchen")}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
