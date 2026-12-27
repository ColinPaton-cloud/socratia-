"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  CalendarClock,
  Command,
  FlaskConical,
  Info,
  Maximize2,
  Minimize2,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import type { Locale, NavigationTab } from "@/types/learning";

function getNavItems(locale: Locale): Array<{
  id: NavigationTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> {
  return [
    {
      id: "today",
      label: pick(locale, "Today", "Heute"),
      shortLabel: pick(locale, "Today", "Heute"),
      icon: CalendarClock,
    },
    {
      id: "courses",
      label: pick(locale, "Courses & Scripts", "Kurse & Skripte"),
      shortLabel: pick(locale, "Scripts", "Skripte"),
      icon: BookOpen,
    },
    {
      id: "lab",
      label: pick(locale, "Practice Lab", "Übungslabor"),
      shortLabel: pick(locale, "Lab", "Labor"),
      icon: FlaskConical,
    },
    {
      id: "exam",
      label: pick(locale, "Exam Check", "Prüfungs-Check"),
      shortLabel: "No-AI",
      icon: ShieldCheck,
    },
  ];
}

interface FloatingHeaderProps {
  onOpenArchitecture?: () => void;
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
            key="floating-header"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={SPRING_UI}
            className="sticky top-3 z-40 mx-auto max-w-6xl px-4"
          >
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3.5 py-2 backdrop-blur-md">
              {/* Calm Editorial Brand Mark */}
              <button
                type="button"
                onClick={() => setActiveTab("today")}
                className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-opacity hover:opacity-80"
              >
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] font-serif text-base font-semibold text-[var(--accent)]"
                >
                  S
                </span>
                <div className="hidden sm:block">
                  <span className="font-serif text-base font-semibold tracking-tight text-[var(--text-primary)]">
                    Socratia
                  </span>
                </div>
              </button>

              {/* 4-Area Navigation with shared layoutId indicator */}
              <nav
                aria-label={pick(locale, "Primary Navigation", "Hauptnavigation")}
                className="flex items-center gap-0.5 rounded-xl bg-[var(--bg-subtle)] p-1"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onPointerDown={() => setActiveTab(item.id)}
                      onClick={() => setActiveTab(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-[13px] ${
                        isActive
                          ? "text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="active-nav-indicator"
                          transition={SPRING_UI}
                          className="absolute inset-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                        />
                      )}
                      <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                      <span className="relative z-10 hidden md:inline">
                        {item.label}
                      </span>
                      <span className="relative z-10 md:hidden">
                        {item.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </nav>

              {/* Utility Actions: EN|DE Switcher, Architecture, Cmd+K, Focus Mode (F), Theme */}
              <div className="flex items-center gap-1.5">
                <div
                  role="group"
                  aria-label={pick(locale, "Language switcher", "Sprachauswahl")}
                  className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 font-mono text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => setLocale("en")}
                    aria-pressed={locale === "en"}
                    className={`rounded-md px-1.5 py-0.5 transition-colors ${
                      locale === "en"
                        ? "bg-[var(--bg-surface)] font-semibold text-[var(--accent)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocale("de")}
                    aria-pressed={locale === "de"}
                    className={`rounded-md px-1.5 py-0.5 transition-colors ${
                      locale === "de"
                        ? "bg-[var(--bg-surface)] font-semibold text-[var(--accent)]"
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
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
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
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <Command className="h-3.5 w-3.5" />
                  <span className="hidden font-mono text-[11px] lg:inline">
                    ⌘K
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleFocusMode}
                  title={pick(
                    locale,
                    "Toggle Focus Mode (F key)",
                    "Fokusmodus umschalten (Taste F)"
                  )}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden font-mono text-[11px] lg:inline">
                    F
                  </span>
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
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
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
            className="fixed right-4 top-3 z-50 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleFocusMode}
              className="flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
            >
              <Minimize2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{pick(locale, "Exit Focus Mode", "Fokusmodus beenden")}</span>
              <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                F
              </kbd>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
