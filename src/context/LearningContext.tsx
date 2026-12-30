"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MotionConfig } from "framer-motion";
import {
  createEmptyLearningState,
  createSeedLearningState,
  getLocalizedCard,
  getLocalizedConceptTitle,
  getLocalizedCourse,
} from "@/data/demoCourses";
import {
  createInitialBktState,
  updateBktOnAttempt,
  type BktEvidenceEvent,
} from "@/lib/bktModel";
import {
  createInitialSerializedFsrsCard,
  reviewRecallCard,
  type FsrsRatingKey,
} from "@/lib/fsrsScheduler";
import { mergeParsedContentIntoCourse } from "@/lib/scriptParser";
import type { StarterRecallCardDraft } from "@/lib/scriptEnricher";
import { triggerTextDownload } from "@/lib/exportCards";
import { learningRepository } from "@/lib/storage/indexedDbRepository";
import type {
  ActiveStudySession,
  BktConceptState,
  Course,
  ExamAttemptRecord,
  FsrsSettings,
  Locale,
  NavigationTab,
  PersistedLearningState,
  RecallCard,
  StudySessionPhase,
} from "@/types/learning";

export function getStudySessionPhases(locale: Locale): StudySessionPhase[] {
  if (locale === "en") {
    return [
      {
        id: "warmup",
        label: "FSRS Warmup",
        durationMinutes: 5,
        targetTab: "today",
        description: "Retrieve due active-recall cards in an interleaved short set.",
      },
      {
        id: "script",
        label: "Read & Structure",
        durationMinutes: 10,
        targetTab: "courses",
        description: "Work through chunks, toggle structure views, and anchor recall cards.",
      },
      {
        id: "tutor",
        label: "Tutor Practice",
        durationMinutes: 7,
        targetTab: "lab",
        description: "Work through adaptive scaffolding or a Socratic tutor problem.",
      },
      {
        id: "feynman",
        label: "Feynman Wrap-Up",
        durationMinutes: 3,
        targetTab: "lab",
        description: "Explain a core concept in your own words to close causal gaps.",
      },
    ];
  }

  return [
    {
      id: "warmup",
      label: "FSRS-Warmup",
      durationMinutes: 5,
      targetTab: "today",
      description: "Fällige Active-Recall-Karten im Interleaving-Set abrufen.",
    },
    {
      id: "script",
      label: "Skript durchdringen",
      durationMinutes: 10,
      targetTab: "courses",
      description: "Abschnitte lesen, Struktur-Blick prüfen und Abrufkarten verankern.",
    },
    {
      id: "tutor",
      label: "Tutor-Übung",
      durationMinutes: 7,
      targetTab: "lab",
      description: "Adaptives Scaffolding oder sokratische Aufgabe durcharbeiten.",
    },
    {
      id: "feynman",
      label: "Feynman-Abschluss",
      durationMinutes: 3,
      targetTab: "lab",
      description: "Kernkonzept frei in eigenen Worten erklären und Lücken schließen.",
    },
  ];
}

export const STUDY_SESSION_PHASES: StudySessionPhase[] =
  getStudySessionPhases("en");

interface LearningContextValue {
  hydrated: boolean;
  state: PersistedLearningState;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  localizedCourses: Course[];
  localizedCards: RecallCard[];
  localizedBktStates: Record<string, BktConceptState>;
  studyPhases: StudySessionPhase[];
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  focusMode: boolean;
  toggleFocusMode: () => void;
  setFocusMode: (val: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  activeCourse: Course | null;
  setActiveCourseId: (courseId: string) => void;
  highlightedPassageId: string | null;
  scrollToPassage: (passageId: string, courseId?: string) => void;
  activeLabSubMode: "scaffolding" | "feynman";
  setActiveLabSubMode: (mode: "scaffolding" | "feynman") => void;
  toggleTheme: () => void;
  readingFont: "sans" | "serif";
  toggleReadingFont: () => void;
  isOffline: boolean;
  storageQuotaWarning: boolean;
  // FSRS actions
  rateCard: (cardId: string, rating: FsrsRatingKey) => void;
  addRecallCard: (input: {
    courseId: string;
    conceptId: string;
    conceptTitle: string;
    passageId: string;
    sectionLabel: string;
    sourceQuote?: string;
    front: string;
    back: string;
    createdFromHighlight?: boolean;
  }) => RecallCard;
  updateFsrsSettings: (patch: Partial<FsrsSettings>) => void;
  // Course actions
  addCourse: (course: Course, starterCards?: StarterRecallCardDraft[]) => void;
  appendToCourse: (
    targetCourseId: string,
    incomingCourse: Course,
    starterCards?: StarterRecallCardDraft[]
  ) => void;
  deleteCourse: (courseId: string) => void;
  // BKT & Exam actions
  recordBktEvidence: (conceptId: string, event: BktEvidenceEvent) => void;
  recordExamAttempt: (attempt: Omit<ExamAttemptRecord, "id" | "timestamp">) => void;
  // 25-min or tailored custom study session
  studySession: ActiveStudySession | null;
  startStudySession: () => void;
  startCustomStudySession: (config: {
    phases: StudySessionPhase[];
    courseId?: string;
    passageId?: string;
    startTab?: NavigationTab;
    labSubMode?: "scaffolding" | "feynman";
  }) => void;
  advanceStudyPhase: () => void;
  jumpToStudyPhase: (index: number) => void;
  togglePauseStudySession: () => void;
  endStudySession: () => void;
  // Utility
  loadDemoCourses: () => void;
  exportWorkspaceBackupJson: () => void;
  clearWorkspace: () => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const LearningContext = createContext<LearningContextValue | null>(null);

export function LearningProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedLearningState>(() =>
    createEmptyLearningState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<NavigationTab>("today");
  const [focusMode, setFocusMode] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [highlightedPassageId, setHighlightedPassageId] = useState<
    string | null
  >(null);
  const [activeLabSubMode, setActiveLabSubMode] = useState<
    "scaffolding" | "feynman"
  >("scaffolding");
  const [studySession, setStudySession] = useState<ActiveStudySession | null>(
    null
  );
  const [customStudyPhases, setCustomStudyPhases] = useState<
    StudySessionPhase[] | null
  >(null);
  const [isOffline, setIsOffline] = useState(false);
  const [storageQuotaWarning, setStorageQuotaWarning] = useState(false);

  // Track live browser offline/online state (Mandatory Offline State)
  useEffect(() => {
    const syncOnline = () => setIsOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  // Hydrate once from IndexedDB / LocalStorage on mount
  useEffect(() => {
    let cancelled = false;
    learningRepository
      .loadState()
      .then((loaded) => {
        if (!cancelled && loaded) {
          const isLegacyUntouchedDemo =
            (loaded.version ?? 1) < 3 &&
            (loaded.courses?.length ?? 0) > 0 &&
            loaded.courses.every((c) => c.isDemo) &&
            (loaded.examAttempts?.length ?? 0) === 0;

          if (isLegacyUntouchedDemo) {
            const clean = createEmptyLearningState();
            setState({
              ...clean,
              locale: loaded.locale === "en" ? "en" : "de",
            });
          } else {
            const needsV5OxfordUpgrade = (loaded.version ?? 1) < 5;
            setState({
              ...loaded,
              version: 5,
              theme: needsV5OxfordUpgrade ? "dark" : loaded.theme,
              readingFont: loaded.readingFont === "serif" ? "serif" : "sans",
              locale: loaded.locale === "en" ? "en" : "de",
            });
          }
        }
      })
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist asynchronously after hydration (non-blocking for <200ms UI responsiveness)
  // Active state remains in RAM even if browser storage throws QuotaExceededError.
  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void learningRepository.saveState(state).then((result) => {
        if (!active) return;
        if (result.quotaExceeded) {
          setStorageQuotaWarning(true);
        } else if (result.ok) {
          setStorageQuotaWarning(false);
        }
      });
    }, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [state, hydrated]);

  // Apply OKLCH Light/Dark data-theme, optional Alegreya reading font & lang on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.theme === "dark" ? "dark" : "light";
    root.dataset.readingFont = state.readingFont === "serif" ? "serif" : "sans";
    if (state.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.lang = state.locale ?? "de";
  }, [state.theme, state.readingFont, state.locale]);

  // Global keyboard shortcuts: / or Cmd/Ctrl+K (Search/Command), F (Focus Mode), Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (e.key === "Escape") {
        if (commandPaletteOpen) {
          setCommandPaletteOpen(false);
          return;
        }
        if (focusMode) {
          setFocusMode(false);
          return;
        }
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (!isTyping && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === "/") {
          e.preventDefault();
          setCommandPaletteOpen(true);
          return;
        }
        if (e.key.toLowerCase() === "f") {
          e.preventDefault();
          setFocusMode((prev) => !prev);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [commandPaletteOpen, focusMode]);

  const locale: Locale = state.locale ?? "de";
  const readingFont: "sans" | "serif" =
    state.readingFont === "serif" ? "serif" : "sans";

  const toggleReadingFont = useCallback(() => {
    setState((prev) => ({
      ...prev,
      readingFont: prev.readingFont === "serif" ? "sans" : "serif",
    }));
  }, []);

  const setLocale = useCallback((nextLocale: Locale) => {
    setState((prev) => ({ ...prev, locale: nextLocale }));
  }, []);

  const toggleLocale = useCallback(() => {
    setState((prev) => ({
      ...prev,
      locale: (prev.locale ?? "en") === "en" ? "de" : "en",
    }));
  }, []);

  const studyPhases = useMemo(
    () => customStudyPhases ?? getStudySessionPhases(locale),
    [customStudyPhases, locale]
  );

  const localizedCourses = useMemo(
    () => state.courses.map((c) => getLocalizedCourse(c, locale)),
    [state.courses, locale]
  );

  const localizedCards = useMemo(
    () => state.cards.map((c) => getLocalizedCard(c, locale)),
    [state.cards, locale]
  );

  const localizedBktStates = useMemo(() => {
    const next: Record<string, BktConceptState> = {};
    for (const [id, bkt] of Object.entries(state.bktStates)) {
      next[id] = {
        ...bkt,
        conceptTitle: getLocalizedConceptTitle(
          bkt.conceptId,
          bkt.conceptTitle,
          locale
        ),
      };
    }
    return next;
  }, [state.bktStates, locale]);

  const activeCourse = useMemo<Course | null>(() => {
    return (
      localizedCourses.find((c) => c.id === state.activeCourseId) ??
      localizedCourses[0] ??
      null
    );
  }, [localizedCourses, state.activeCourseId]);

  const setActiveCourseId = useCallback((courseId: string) => {
    setState((prev) => ({ ...prev, activeCourseId: courseId }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === "light" ? "dark" : "light",
    }));
  }, []);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((prev) => !prev);
  }, []);

  const scrollToPassage = useCallback(
    (passageId: string, courseId?: string) => {
      if (courseId) {
        setState((prev) => ({ ...prev, activeCourseId: courseId }));
      }
      setActiveTab("courses");
      setHighlightedPassageId(passageId);

      window.setTimeout(() => {
        const el = document.getElementById(`passage-${passageId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 60);

      window.setTimeout(() => {
        setHighlightedPassageId((curr) => (curr === passageId ? null : curr));
      }, 3600);
    },
    []
  );

  const rateCard = useCallback((cardId: string, rating: FsrsRatingKey) => {
    setState((prev) => ({
      ...prev,
      cards: prev.cards.map((card) =>
        card.id === cardId
          ? reviewRecallCard(card, rating, prev.fsrsSettings, new Date())
          : card
      ),
    }));
  }, []);

  const addRecallCard = useCallback(
    (input: {
      courseId: string;
      conceptId: string;
      conceptTitle: string;
      passageId: string;
      sectionLabel: string;
      sourceQuote?: string;
      front: string;
      back: string;
      createdFromHighlight?: boolean;
    }) => {
      const now = new Date();
      const newCard: RecallCard = {
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        courseId: input.courseId,
        conceptId: input.conceptId,
        conceptTitle: input.conceptTitle,
        passageId: input.passageId,
        sectionLabel: input.sectionLabel,
        sourceQuote: input.sourceQuote,
        front: input.front,
        back: input.back,
        createdFromHighlight: input.createdFromHighlight,
        createdAt: now.toISOString(),
        fsrs: createInitialSerializedFsrsCard(now),
      };

      setState((prev) => ({
        ...prev,
        cards: [newCard, ...prev.cards],
      }));

      return newCard;
    },
    []
  );

  const updateFsrsSettings = useCallback((patch: Partial<FsrsSettings>) => {
    setState((prev) => ({
      ...prev,
      fsrsSettings: {
        ...prev.fsrsSettings,
        ...patch,
      },
    }));
  }, []);

  const addCourse = useCallback(
    (course: Course, starterCards: StarterRecallCardDraft[] = []) => {
      const now = new Date();
      const createdCards: RecallCard[] = starterCards.map((draft, idx) => ({
        id: `card-ai-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        courseId: course.id,
        conceptId: draft.conceptId,
        conceptTitle: draft.conceptTitle,
        passageId: draft.passageId,
        sectionLabel: draft.sectionLabel,
        front: draft.front,
        back: draft.back,
        createdAt: now.toISOString(),
        fsrs: createInitialSerializedFsrsCard(now),
      }));

      setState((prev) => {
        const nextBkt: Record<string, BktConceptState> = { ...prev.bktStates };
        for (const concept of course.concepts) {
          if (!nextBkt[concept.id]) {
            nextBkt[concept.id] = createInitialBktState({
              conceptId: concept.id,
              courseId: course.id,
              conceptTitle: concept.title,
            });
          }
        }
        return {
          ...prev,
          courses: [course, ...prev.courses],
          cards: [...createdCards, ...prev.cards],
          bktStates: nextBkt,
          activeCourseId: course.id,
        };
      });
    },
    []
  );

  const appendToCourse = useCallback(
    (
      targetCourseId: string,
      incomingCourse: Course,
      starterCards: StarterRecallCardDraft[] = []
    ) => {
      const now = new Date();
      const createdCards: RecallCard[] = starterCards.map((draft, idx) => ({
        id: `card-ai-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        courseId: targetCourseId,
        conceptId: draft.conceptId,
        conceptTitle: draft.conceptTitle,
        passageId: draft.passageId,
        sectionLabel: draft.sectionLabel,
        front: draft.front,
        back: draft.back,
        createdAt: now.toISOString(),
        fsrs: createInitialSerializedFsrsCard(now),
      }));

      setState((prev) => {
        const target = prev.courses.find((c) => c.id === targetCourseId);
        if (!target) return prev;

        const merged = mergeParsedContentIntoCourse(target, incomingCourse);
        const nextBkt: Record<string, BktConceptState> = { ...prev.bktStates };
        for (const concept of merged.concepts) {
          if (!nextBkt[concept.id]) {
            nextBkt[concept.id] = createInitialBktState({
              conceptId: concept.id,
              courseId: merged.id,
              conceptTitle: concept.title,
            });
          }
        }

        return {
          ...prev,
          courses: prev.courses.map((c) =>
            c.id === targetCourseId ? merged : c
          ),
          cards: [...createdCards, ...prev.cards],
          bktStates: nextBkt,
          activeCourseId: targetCourseId,
        };
      });
    },
    []
  );

  const deleteCourse = useCallback((courseId: string) => {
    setState((prev) => {
      const target = prev.courses.find((c) => c.id === courseId);
      if (!target) return prev;
      const remaining = prev.courses.filter((c) => c.id !== courseId);
      const nextBkt = { ...prev.bktStates };
      for (const concept of target.concepts) {
        delete nextBkt[concept.id];
      }
      return {
        ...prev,
        courses: remaining,
        cards: prev.cards.filter((card) => card.courseId !== courseId),
        examAttempts: prev.examAttempts.filter((a) => a.courseId !== courseId),
        bktStates: nextBkt,
        activeCourseId:
          prev.activeCourseId === courseId
            ? (remaining[0]?.id ?? "")
            : prev.activeCourseId,
      };
    });
  }, []);

  const recordBktEvidence = useCallback(
    (conceptId: string, event: BktEvidenceEvent) => {
      setState((prev) => {
        const existing = prev.bktStates[conceptId];
        if (!existing) return prev;
        const updated = updateBktOnAttempt(existing, event);
        return {
          ...prev,
          bktStates: {
            ...prev.bktStates,
            [conceptId]: updated,
          },
        };
      });
    },
    []
  );

  const recordExamAttempt = useCallback(
    (attempt: Omit<ExamAttemptRecord, "id" | "timestamp">) => {
      const timestamp = new Date().toISOString();
      const record: ExamAttemptRecord = {
        ...attempt,
        id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp,
      };

      setState((prev) => {
        const existingBkt = prev.bktStates[attempt.conceptId];
        const nextBktStates = { ...prev.bktStates };

        if (existingBkt) {
          nextBktStates[attempt.conceptId] = updateBktOnAttempt(existingBkt, {
            correct: attempt.isCorrect,
            isFirstAttempt: attempt.isFirstAttempt,
            usedHints: false,
            aiAssisted: false, // Exam Check is strictly No-AI
            source: "exam_no_ai",
            timestamp,
          });
        }

        return {
          ...prev,
          examAttempts: [record, ...prev.examAttempts],
          bktStates: nextBktStates,
        };
      });
    },
    []
  );

  const startStudySession = useCallback(() => {
    const now = Date.now();
    setCustomStudyPhases(null);
    setStudySession({
      active: true,
      startedAt: now,
      phaseIndex: 0,
      phaseStartedAt: now,
      paused: false,
      elapsedBeforePauseMs: 0,
    });
    setActiveTab(STUDY_SESSION_PHASES[0].targetTab);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const startCustomStudySession = useCallback(
    (config: {
      phases: StudySessionPhase[];
      courseId?: string;
      passageId?: string;
      startTab?: NavigationTab;
      labSubMode?: "scaffolding" | "feynman";
    }) => {
      const now = Date.now();
      const safePhases =
        config.phases.length > 0 ? config.phases : getStudySessionPhases(locale);
      setCustomStudyPhases(safePhases);
      setStudySession({
        active: true,
        startedAt: now,
        phaseIndex: 0,
        phaseStartedAt: now,
        paused: false,
        elapsedBeforePauseMs: 0,
      });

      if (config.courseId) {
        setState((prev) => ({ ...prev, activeCourseId: config.courseId! }));
      }
      if (config.labSubMode) {
        setActiveLabSubMode(config.labSubMode);
      }
      if (config.passageId && (config.startTab ?? "courses") === "courses") {
        scrollToPassage(config.passageId, config.courseId);
      } else {
        setActiveTab(config.startTab ?? safePhases[0].targetTab);
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    },
    [locale, scrollToPassage]
  );

  const jumpToStudyPhase = useCallback(
    (index: number) => {
      const safeIdx = Math.max(0, Math.min(studyPhases.length - 1, index));
      const phase = studyPhases[safeIdx];
      const now = Date.now();
      setStudySession((prev) =>
        prev
          ? {
              ...prev,
              phaseIndex: safeIdx,
              phaseStartedAt: now,
              elapsedBeforePauseMs: 0,
              paused: false,
            }
          : null
      );
      setActiveTab(phase.targetTab);
      if (phase.id === "feynman") {
        setActiveLabSubMode("feynman");
      } else if (phase.id === "tutor") {
        setActiveLabSubMode("scaffolding");
      }
    },
    [studyPhases]
  );

  const advanceStudyPhase = useCallback(() => {
    setStudySession((prev) => {
      if (!prev) return null;
      const nextIdx = prev.phaseIndex + 1;
      if (nextIdx >= studyPhases.length) {
        setCustomStudyPhases(null);
        return null;
      }
      const nextPhase = studyPhases[nextIdx];
      setActiveTab(nextPhase.targetTab);
      if (nextPhase.id === "feynman") setActiveLabSubMode("feynman");
      if (nextPhase.id === "tutor") setActiveLabSubMode("scaffolding");
      return {
        ...prev,
        phaseIndex: nextIdx,
        phaseStartedAt: Date.now(),
        elapsedBeforePauseMs: 0,
        paused: false,
      };
    });
  }, [studyPhases]);

  const togglePauseStudySession = useCallback(() => {
    setStudySession((prev) => {
      if (!prev) return null;
      if (!prev.paused) {
        return {
          ...prev,
          paused: true,
          elapsedBeforePauseMs:
            prev.elapsedBeforePauseMs + (Date.now() - prev.phaseStartedAt),
        };
      }
      return {
        ...prev,
        paused: false,
        phaseStartedAt: Date.now(),
      };
    });
  }, []);

  const endStudySession = useCallback(() => {
    setStudySession(null);
    setCustomStudyPhases(null);
  }, []);

  const loadDemoCourses = useCallback(() => {
    const seed = createSeedLearningState();
    setState((prev) => {
      const existingIds = new Set(prev.courses.map((c) => c.id));
      const newCourses = seed.courses.filter((c) => !existingIds.has(c.id));
      const existingCardIds = new Set(prev.cards.map((c) => c.id));
      const newCards = seed.cards.filter((c) => !existingCardIds.has(c.id));
      return {
        ...prev,
        version: 3,
        courses: [...prev.courses, ...newCourses],
        cards: [...prev.cards, ...newCards],
        bktStates: { ...seed.bktStates, ...prev.bktStates },
        activeCourseId: prev.activeCourseId || seed.activeCourseId,
      };
    });
  }, []);

  const exportWorkspaceBackupJson = useCallback(() => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const serialized = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: "Socratia",
        state,
      },
      null,
      2
    );
    triggerTextDownload(
      serialized,
      `socratia-backup-${dateStamp}.json`,
      "application/json;charset=utf-8"
    );
  }, [state]);

  const clearWorkspace = useCallback(async () => {
    await learningRepository.resetState();
    setStorageQuotaWarning(false);
    setState((prev) => ({
      ...createEmptyLearningState(),
      theme: prev.theme,
      locale: prev.locale,
    }));
    setStudySession(null);
    setCustomStudyPhases(null);
  }, []);

  const resetDemoData = clearWorkspace;

  const value: LearningContextValue = {
    hydrated,
    state,
    locale,
    setLocale,
    toggleLocale,
    localizedCourses,
    localizedCards,
    localizedBktStates,
    studyPhases,
    activeTab,
    setActiveTab,
    focusMode,
    toggleFocusMode,
    setFocusMode,
    commandPaletteOpen,
    setCommandPaletteOpen,
    activeCourse,
    setActiveCourseId,
    highlightedPassageId,
    scrollToPassage,
    activeLabSubMode,
    setActiveLabSubMode,
    toggleTheme,
    readingFont,
    toggleReadingFont,
    isOffline,
    storageQuotaWarning,
    rateCard,
    addRecallCard,
    updateFsrsSettings,
    addCourse,
    appendToCourse,
    deleteCourse,
    recordBktEvidence,
    recordExamAttempt,
    studySession,
    startStudySession,
    startCustomStudySession,
    advanceStudyPhase,
    jumpToStudyPhase,
    togglePauseStudySession,
    endStudySession,
    loadDemoCourses,
    exportWorkspaceBackupJson,
    clearWorkspace,
    resetDemoData,
  };

  return (
    <MotionConfig reducedMotion="user">
      <LearningContext.Provider value={value}>
        {children}
      </LearningContext.Provider>
    </MotionConfig>
  );
}

export function useLearning() {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error("useLearning must be used inside LearningProvider");
  }
  return ctx;
}
