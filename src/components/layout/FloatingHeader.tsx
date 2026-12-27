"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Command,
  Info,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import type { Locale, NavigationTab } from "@/types/learning";

interface FloatingHeaderProps {
  onOpenArchitecture?: () => void;
}

function getNavItems(locale: Locale): Array<{
  id: NavigationTab;
  num: string;
  label: string;
  shortLabel: string;
}> {
  return [
    {
      id: "today",
      num: "01",
      label: pick(locale, "Today", "Heute"),
      shortLabel: pick(locale, "Today", "Heute"),
    },
    {
      id: "courses",
      num: "02",
      label: pick(locale, "Courses & Scripts", "Kurse & Skripte"),
      shortLabel: pick(locale, "Scripts", "Skripte"),
    },
    {
      id: "lab",
      num: "03",
      label: pick(locale, "Practice Lab", "Übungslabor"),
      shortLabel: pick(locale, "Lab", "Labor"),
    },
    {
      id: "exam",
      num: "04",
      label: pick(locale, "Exam Check", "Prüfungs-Check"),
      shortLabel: "No-AI",
    },
  ];
}

export function FloatingHeader({
  onOpenArchitecture,
}: FloatingHeaderProps = {}) {
  const {
    locale,
    setLocale,
    activeTab,
    setActiveTab,
    focusMode,
    toggleFocusMode,
    setCommandPaletteOpen,
    state,
    toggleTheme,
  } = useLearning();

  const navItems = getNavItems(locale);

  return (
    <>
      <AnimatePresence initial={false}>
        {!focusMode && (
          <motion.header
            key="editorial-masthead"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={SPRING_UI}
            className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md"
          >
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
              {/* Editorial Colophon Stamp */}
              <button
                type="button"
                onClick={() => setActiveTab("today")}
                className="flex items-center gap-2.5 py-3 text-left transition-opacity hover:opacity-85"
              >
                <span
                  aria-hidden="true"
                  className="relative flex h-7 w-7 items-center justify-center rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] font-serif text-[17px] font-semibold text-[var(--text-primary)]"
                >
                  S
                  <span className="absolute -right-[2px] -top-[2px] h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                </span>
                <div className="hidden leading-none sm:block">
                  <div className="font-serif text-[17px] font-medium tracking-[-0.015em] text-[var(--text-primary)]">
                    Socratia
                  </div>
                  <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    Bounded Tutor
                  </div>
                </div>
              </button>

              {/* Numbered Editorial Navigation with sliding Terracotta underline */}
              <nav
                aria-label={pick(locale, "Primary Navigation", "Hauptnavigation")}
                className="flex items-stretch gap-1 sm:gap-2"
              >
                {navItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onPointerDown={() => setActiveTab(item.id)}
                      onClick={() => setActiveTab(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative flex items-center gap-1.5 whitespace-nowrap px-2.5 py-4 text-xs font-medium tracking-tight transition-colors sm:px-3.5 sm:text-[13px] ${
                        isActive
                          ? "text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <span
                        className={`hidden font-mono text-[10px] sm:inline ${
                          isActive
                            ? "text-[var(--accent)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {item.num}
                      </span>
                      <span className="hidden md:inline">{item.label}</span>
                      <span className="md:hidden">{item.shortLabel}</span>

                      {isActive && (
                        <motion.span
                          layoutId="active-nav-indicator"
                          transition={SPRING_UI}
                          className="absolute bottom-0 left-1 right-1 h-[2px] bg-[var(--accent)]"
                        />
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Instrument Controls Cluster */}
              <div className="flex items-center gap-1.5 py-2.5">
                <div
                  role="group"
                  aria-label={pick(locale, "Language switcher", "Sprachauswahl")}
                  className="flex items-center rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 font-mono text-[10px]"
                >
                  <button
                    type="button"
                    onClick={() => setLocale("en")}
                    aria-pressed={locale === "en"}
                    className={`rounded-[3px] px-1.5 py-0.5 transition-colors ${
                      locale === "en"
                        ? "bg-[var(--bg-elevated)] font-semibold text-[var(--accent)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocale("de")}
                    aria-pressed={locale === "de"}
                    className={`rounded-[3px] px-1.5 py-0.5 transition-colors ${
                      locale === "de"
                        ? "bg-[var(--bg-elevated)] font-semibold text-[var(--accent)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    DE
                  </button>
                </div>

                {onOpenArchitecture && (
                  <button
                    type="button"
                    onClick={onOpenArchitecture}
                    title={pick(
                      locale,
                      "Architecture & 60-Second Tour",
                      "Architektur & 60-Sekunden-Tour"
                    )}
                    aria-label={pick(
                      locale,
                      "Open architecture and tour",
                      "Architektur und Tour öffnen"
                    )}
                    className="flex items-center gap-1.5 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <Info className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span className="hidden xl:inline">
                      {pick(locale, "Architecture", "Architektur")}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  title="Command Palette (⌘K / Ctrl+K)"
                  className="flex items-center gap-1.5 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <Command className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">⌘K</span>
                </button>

                <button
                  type="button"
                  onClick={toggleFocusMode}
                  title={pick(
                    locale,
                    "Toggle Focus Mode (F key)",
                    "Fokusmodus umschalten (Taste F)"
                  )}
                  className="flex items-center gap-1 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">F</span>
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    state.theme === "light"
                      ? pick(
                          locale,
                          "Switch to Dark Mode (Anti-Halation)",
                          "Zu Dark Mode (Anti-Halation) wechseln"
                        )
                      : pick(
                          locale,
                          "Switch to Light Mode (Warm Paper)",
                          "Zu Light Mode (Warm Paper) wechseln"
                        )
                  }
                  title={
                    state.theme === "light"
                      ? "Dark Mode (Anti-Halation)"
                      : "Light Mode (Warm Paper)"
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  {state.theme === "light" ? (
                    <Moon className="h-3.5 w-3.5" />
                  ) : (
                    <Sun className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Calm Floating Pill when Focus Mode is enabled */}
      <AnimatePresence>
        {focusMode && (
          <motion.div
            key="focus-exit-pill"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={SPRING_UI}
            className="fixed right-5 top-4 z-50 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleFocusMode}
              className="flex items-center gap-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-3.5 py-1.5 font-mono text-xs text-[var(--text-primary)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
            >
              <Minimize2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{pick(locale, "Exit Focus Mode", "Fokusmodus beenden")}</span>
              <kbd className="rounded-[3px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                F
              </kbd>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
