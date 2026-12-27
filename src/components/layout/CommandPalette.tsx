"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  CalendarClock,
  FlaskConical,
  Languages,
  Maximize2,
  Moon,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";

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
    const grpPassages = pick(locale, "Script Passages", "Skript-Passagen");

    const list: PaletteCommand[] = [
      {
        id: "nav-today",
        group: grpAreas,
        label: pick(
          locale,
          "Today — FSRS & Interleaving",
          "Heute — FSRS & Interleaving"
        ),
        icon: <CalendarClock className="h-4 w-4" />,
        run: () => setActiveTab("today"),
      },
      {
        id: "nav-courses",
        group: grpAreas,
        label: pick(
          locale,
          "Courses & Scripts — Dual-Pane Workspace",
          "Kurse & Skripte — 2-Spalten-Arbeitsbereich"
        ),
        icon: <BookOpen className="h-4 w-4" />,
        run: () => setActiveTab("courses"),
      },
      {
        id: "nav-lab-scaffolding",
        group: grpAreas,
        label: pick(
          locale,
          "Practice Lab — Adaptive Scaffolding (BKT)",
          "Übungslabor — Adaptives Scaffolding (BKT)"
        ),
        icon: <FlaskConical className="h-4 w-4" />,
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
          "Practice Lab — Feynman Explanation Mode",
          "Übungslabor — Feynman-Erklärmodus"
        ),
        icon: <FlaskConical className="h-4 w-4" />,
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
          "Exam Check (No-AI) — Delayed Transfer",
          "Prüfungs-Check (No-AI) — Zeitversetzter Transfer"
        ),
        icon: <ShieldCheck className="h-4 w-4" />,
        run: () => setActiveTab("exam"),
      },
      {
        id: "action-session",
        group: grpActions,
        label: pick(
          locale,
          "Start 25-Minute Study Session",
          "25-Minuten-Lerneinheit starten"
        ),
        detail: pick(
          locale,
          "5m Warmup · 10m Script · 7m Tutor · 3m Feynman",
          "5 Min Warmup · 10 Min Skript · 7 Min Tutor · 3 Min Feynman"
        ),
        icon: <Play className="h-4 w-4 text-[var(--accent)]" />,
        run: () => startStudySession(),
      },
      {
        id: "action-locale",
        group: grpActions,
        label: pick(
          locale,
          "Switch language to German (Deutsch)",
          "Sprache auf Englisch (English) umstellen"
        ),
        icon: <Languages className="h-4 w-4 text-[var(--accent)]" />,
        run: () => toggleLocale(),
      },
      {
        id: "action-focus",
        group: grpActions,
        label: pick(locale, "Toggle Focus Mode", "Fokusmodus umschalten"),
        shortcut: "F",
        icon: <Maximize2 className="h-4 w-4" />,
        run: () => toggleFocusMode(),
      },
      {
        id: "action-theme",
        group: grpActions,
        label:
          state.theme === "light"
            ? pick(
                locale,
                "Switch to Dark Mode (Anti-Halation)",
                "Auf Dark Mode (Anti-Halation) umschalten"
              )
            : pick(
                locale,
                "Switch to Light Mode (Warm Paper)",
                "Auf Light Mode (Warm Paper) umschalten"
              ),
        icon:
          state.theme === "light" ? (
            <Moon className="h-4 w-4" />
          ) : (
            <Sun className="h-4 w-4" />
          ),
        run: () => toggleTheme(),
      },
      {
        id: "action-reset-demo",
        group: grpActions,
        label: pick(
          locale,
          "Reset Demo State (FSRS, BKT & Courses)",
          "Demo-Zustand zurücksetzen (FSRS, BKT & Kurse)"
        ),
        detail: pick(
          locale,
          "Restores the fresh initial demo state for walkthroughs",
          "Stellt die frische Ausgangsansicht für Präsentationen her"
        ),
        icon: <RotateCcw className="h-4 w-4" />,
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
        icon: <BookOpen className="h-4 w-4" />,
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
          icon: <BookOpen className="h-3.5 w-3.5" />,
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
    setActiveTab,
    setActiveLabSubMode,
    startStudySession,
    toggleFocusMode,
    toggleTheme,
    setActiveCourseId,
    scrollToPassage,
    resetDemoData,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands.slice(0, 14);
    return commands
      .filter(
        (cmd) =>
          cmd.label.toLowerCase().includes(q) ||
          (cmd.detail?.toLowerCase().includes(q) ?? false) ||
          cmd.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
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
          transition={{ duration: 0.14 }}
          onClick={() => setCommandPaletteOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-[12vh] backdrop-blur-[2px]"
        >
          <motion.div
            key="cmd-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Command Palette"
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={SPRING_UI}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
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
                  "Jump to area, course, passage, or action…",
                  "Wechseln zu Bereich, Kurs, Abschnitt oder Aktion…"
                )}
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(false)}
                className="rounded-md p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Command Palette schließen"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "No matching commands or passages found.",
                    "Keine passenden Befehle oder Passagen gefunden."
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
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        active
                          ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/60"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="shrink-0 text-[var(--text-secondary)]">
                          {cmd.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                            {cmd.label}
                          </div>
                          {cmd.detail && (
                            <div className="truncate text-xs text-[var(--text-secondary)]">
                              {cmd.detail}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--text-secondary)]">
                          {cmd.group}
                        </span>
                        {cmd.shortcut && (
                          <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)]">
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
