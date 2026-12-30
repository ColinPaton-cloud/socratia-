"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowCounterClockwise,
  ArrowsOut,
  BookOpen,
  Cards,
  Flask,
  Globe,
  MagnifyingGlass,
  Moon,
  Play,
  ShieldCheck,
  Sun,
  TextAa,
  X,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { MOTION_CLOSE, MOTION_OPEN } from "@/lib/motion";

interface PaletteCommand {
  id: string;
  group: string;
  label: string;
  detail?: string;
  shortcut?: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette() {
  const {
    locale,
    toggleLocale,
    localizedCourses,
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveTab,
    toggleFocusMode,
    toggleTheme,
    toggleReadingFont,
    state,
    setActiveCourseId,
    scrollToPassage,
    startStudySession,
    setActiveLabSubMode,
    resetDemoData,
  } = useLearning();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery("");
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandPaletteOpen]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const grpAreas = pick(locale, "Areas", "Bereiche");
    const grpActions = pick(locale, "Actions", "Aktionen");
    const grpCourses = pick(locale, "Courses", "Kurse");
    const grpPassages = pick(locale, "Passages", "Abschnitte");

    const list: PaletteCommand[] = [
      {
        id: "nav-today",
        group: grpAreas,
        label: pick(
          locale,
          "Today: Active Recall & FSRS",
          "Heute: Active Recall & FSRS"
        ),
        icon: <Cards size={16} weight="regular" />,
        run: () => setActiveTab("today"),
      },
      {
        id: "nav-courses",
        group: grpAreas,
        label: pick(
          locale,
          "Courses & Scripts: Split View",
          "Kurse & Skripte: Zwei-Spalten-Ansicht"
        ),
        icon: <BookOpen size={16} weight="regular" />,
        run: () => setActiveTab("courses"),
      },
      {
        id: "nav-lab-scaffolding",
        group: grpAreas,
        label: pick(
          locale,
          "Practice Lab: Adaptive Scaffolding (BKT)",
          "Übungslabor: Adaptives Scaffolding (BKT)"
        ),
        icon: <Flask size={16} weight="regular" />,
        run: () => {
          setActiveLabSubMode("scaffolding");
          setActiveTab("lab");
        },
      },
      {
        id: "nav-lab-feynman",
        group: grpAreas,
        label: pick(
          locale,
          "Practice Lab: Feynman Explanation Mode",
          "Übungslabor: Feynman-Erklärmodus"
        ),
        icon: <Flask size={16} weight="regular" />,
        run: () => {
          setActiveLabSubMode("feynman");
          setActiveTab("lab");
        },
      },
      {
        id: "nav-exam",
        group: grpAreas,
        label: pick(
          locale,
          "Exam Check (No-AI): Delayed Transfer",
          "Prüfungs-Check (No-AI): Transferprüfung"
        ),
        icon: <ShieldCheck size={16} weight="regular" />,
        run: () => setActiveTab("exam"),
      },
      {
        id: "action-session",
        group: grpActions,
        label: pick(
          locale,
          "Start 25-minute study session",
          "25-Minuten-Lerneinheit starten"
        ),
        detail: pick(
          locale,
          "5 min Warmup · 10 min Script · 7 min Tutor · 3 min Feynman",
          "5 Min. Warmup · 10 Min. Skript · 7 Min. Tutor · 3 Min. Feynman"
        ),
        icon: <Play size={16} weight="fill" className="text-[var(--accent-primary)]" />,
        run: () => startStudySession(),
      },
      {
        id: "action-reading-font",
        group: grpActions,
        label:
          (state.readingFont ?? "sans") === "sans"
            ? pick(
                locale,
                "Switch reading font to Alegreya (Serif)",
                "Leseschrift auf Alegreya (Serife) umstellen"
              )
            : pick(
                locale,
                "Switch reading font to Atkinson Hyperlegible (Sans)",
                "Leseschrift auf Atkinson Hyperlegible (Sans) umstellen"
              ),
        icon: <TextAa size={16} weight="regular" />,
        run: () => toggleReadingFont(),
      },
      {
        id: "action-locale",
        group: grpActions,
        label: pick(
          locale,
          "Switch language to German (Deutsch)",
          "Sprache auf Englisch (English) umstellen"
        ),
        icon: <Globe size={16} weight="regular" />,
        run: () => toggleLocale(),
      },
      {
        id: "action-focus",
        group: grpActions,
        label: pick(locale, "Toggle focus mode", "Fokusmodus umschalten"),
        shortcut: "F",
        icon: <ArrowsOut size={16} weight="regular" />,
        run: () => toggleFocusMode(),
      },
      {
        id: "action-theme",
        group: grpActions,
        label:
          state.theme === "light"
            ? pick(
                locale,
                "Switch to Dark Mode (Anti-Glare)",
                "Dunkelmodus aktivieren"
              )
            : pick(
                locale,
                "Switch to Light Mode (Daylight)",
                "Hellmodus aktivieren"
              ),
        icon:
          state.theme === "light" ? (
            <Moon size={16} weight="regular" />
          ) : (
            <Sun size={16} weight="regular" />
          ),
        run: () => toggleTheme(),
      },
      {
        id: "action-reset-demo",
        group: grpActions,
        label: pick(
          locale,
          "Reset workspace (clears local cards and courses)",
          "Arbeitsbereich zurücksetzen (leert lokale Kurse & Karten)"
        ),
        icon: <ArrowCounterClockwise size={16} weight="regular" />,
        run: () => {
          void resetDemoData();
        },
      },
    ];

    for (const course of localizedCourses) {
      list.push({
        id: `course-${course.id}`,
        group: grpCourses,
        label: course.title,
        detail: course.subtitle,
        icon: <BookOpen size={16} weight="regular" />,
        run: () => {
          setActiveCourseId(course.id);
          setActiveTab("courses");
        },
      });

      for (const chunk of course.chunks) {
        list.push({
          id: `chunk-${chunk.id}`,
          group: grpPassages,
          label: chunk.heading,
          detail: `${course.title} · ${chunk.sectionLabel}`,
          icon: <BookOpen size={15} weight="regular" />,
          run: () => scrollToPassage(chunk.id, course.id),
        });
      }
    }

    return list;
  }, [
    locale,
    toggleLocale,
    localizedCourses,
    state.theme,
    state.readingFont,
    setActiveTab,
    setActiveLabSubMode,
    startStudySession,
    toggleFocusMode,
    toggleTheme,
    toggleReadingFont,
    setActiveCourseId,
    scrollToPassage,
    resetDemoData,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands.slice(0, 12);
    return commands
      .filter(
        (cmd) =>
          cmd.label.toLowerCase().includes(q) ||
          (cmd.detail?.toLowerCase().includes(q) ?? false) ||
          cmd.group.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [commands, query]);

  const execute = (cmd: PaletteCommand) => {
    setCommandPaletteOpen(false);
    cmd.run();
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          key="cmd-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MOTION_CLOSE}
          onClick={() => setCommandPaletteOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[10vh]"
        >
          <motion.div
            key="cmd-panel"
            role="dialog"
            aria-modal="true"
            aria-label={pick(locale, "Search and commands", "Suche und Befehle")}
            initial={{ opacity: 0, scale: 0.98, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={MOTION_OPEN}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-2">
              <MagnifyingGlass
                size={18}
                weight="regular"
                className="shrink-0 text-[var(--ink-secondary)]"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSelectedIndex((prev) =>
                      Math.min(filtered.length - 1, prev + 1)
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelectedIndex((prev) => Math.max(0, prev - 1));
                  } else if (e.key === "Enter" && filtered[selectedIndex]) {
                    e.preventDefault();
                    execute(filtered[selectedIndex]);
                  }
                }}
                placeholder={pick(
                  locale,
                  "Search areas, courses, passages, or actions…",
                  "Bereich, Kurs, Abschnitt oder Aktion suchen …"
                )}
                className="min-h-[44px] w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none sm:min-h-[40px]"
              />
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(false)}
                className="pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px] sm:min-w-[40px]"
                aria-label={pick(locale, "Close search", "Suche schließen")}
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "No matching commands or passages found.",
                    "Keine passenden Befehle oder Abschnitte gefunden."
                  )}
                </p>
              ) : (
                filtered.map((cmd, idx) => {
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => execute(cmd)}
                      className={`pressable flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[4px] px-3 py-2 text-left sm:min-h-[40px] ${
                        active
                          ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="shrink-0 text-[var(--ink-secondary)]">
                          {cmd.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                            {cmd.label}
                          </div>
                          {cmd.detail && (
                            <div className="truncate text-xs text-[var(--ink-secondary)]">
                              {cmd.detail}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-xs text-[var(--ink-secondary)]">
                          {cmd.group}
                        </span>
                        {cmd.shortcut && (
                          <kbd className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink-primary)]">
                            {cmd.shortcut}
                          </kbd>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
