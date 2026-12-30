"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Command,
  Compass,
  FlaskConical,
  Info,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import type { Locale, NavigationTab } from "@/types/learning";

interface FloatingHeaderProps {
  onOpenArchitecture?: () => void;
}

function getDockItems(locale: Locale): Array<{
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> {
  return [
    {
      id: "today",
      label: pick(locale, "Today", "Heute"),
      icon: Compass,
    },
    {
      id: "courses",
      label: pick(locale, "Scripts", "Skripte"),
      icon: BookOpen,
    },
    {
      id: "lab",
      label: pick(locale, "Lab", "Labor"),
      icon: FlaskConical,
    },
    {
      id: "exam",
      label: pick(locale, "Exam", "Prüfung"),
      icon: ShieldCheck,
    },
  ];
}

export function FloatingHeader({
  onOpenArchitecture,
}: FloatingHeaderProps = {}) {
  const {
    locale,
    setLocale,
    localizedCourses,
    activeTab,
    setActiveTab,
    focusMode,
    toggleFocusMode,
    setCommandPaletteOpen,
    state,
    toggleTheme,
    clearWorkspace,
  } = useLearning();

  const dockItems = getDockItems(locale);

  return (
    <>
      {/* Whisper-Quiet Corner Chrome (No heavy top SaaS bar!) */}
      <AnimatePresence initial={false}>
        {!focusMode && (
          <motion.header
            key="atelier-corners"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SPRING_UI}
            className="sticky top-0 z-40 pointer-events-none"
          >
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
              {/* Top-Left Minimalist Folio Seal */}
              <button
                type="button"
                onClick={() => setActiveTab("today")}
                className="pointer-events-auto group flex items-center gap-2.5 rounded-full py-1 pr-2 text-left transition-opacity hover:opacity-90"
              >
                <span
                  aria-hidden="true"
                  className="atelier-sheet relative flex h-8 w-8 items-center justify-center rounded-full font-serif text-[17px] font-semibold text-[var(--text-primary)] transition-transform group-hover:scale-[1.03]"
                >
                  S
                  <span className="absolute right-0 top-0 h-2 w-2 rounded-full border border-[var(--bg-canvas)] bg-[var(--accent)]" />
                </span>
                <span className="hidden font-serif text-[18px] font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:inline">
                  Socratia
                </span>
              </button>

              {/* Top-Right Quiet Floating Instrument Pill */}
              <div className="atelier-sheet pointer-events-auto flex items-center gap-0.5 rounded-full px-1.5 py-1">
                <div
                  role="group"
                  aria-label={pick(locale, "Language switcher", "Sprachauswahl")}
                  className="mr-0.5 flex items-center rounded-full bg-[var(--bg-canvas)] p-0.5 font-mono text-[10px]"
                >
                  <button
                    type="button"
                    onClick={() => setLocale("en")}
                    aria-pressed={locale === "en"}
                    className={`rounded-full px-2 py-0.5 transition-colors ${
                      locale === "en"
                        ? "bg-[var(--bg-elevated)] font-semibold text-[var(--accent)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocale("de")}
                    aria-pressed={locale === "de"}
                    className={`rounded-full px-2 py-0.5 transition-colors ${
                      locale === "de"
                        ? "bg-[var(--bg-elevated)] font-semibold text-[var(--accent)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    DE
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  title="Command Palette (⌘K / Ctrl+K)"
                  aria-label="Command Palette"
                  className="flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <Command className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">K</span>
                </button>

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
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                )}

                {localizedCourses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void clearWorkspace()}
                    title={pick(locale, "Clear Workspace", "Arbeitsbereich leeren")}
                    aria-label={pick(locale, "Clear Workspace", "Arbeitsbereich leeren")}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}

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
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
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

      {/* Signature Sculpted Floating Bottom Dock */}
      <AnimatePresence initial={false}>
        {!focusMode && (
          <motion.nav
            key="atelier-bottom-dock"
            aria-label={pick(locale, "Primary Navigation", "Hauptnavigation")}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={SPRING_UI}
            className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2"
          >
            <div className="atelier-dock flex items-center gap-1 rounded-full p-1.5">
              {dockItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const hasCoursesDot =
                  item.id === "courses" && localizedCourses.length > 0 && !isActive;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    transition={SPRING_UI}
                    onPointerDown={() => setActiveTab(item.id)}
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 ${
                      isActive
                        ? "text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="active-dock-pill"
                        transition={SPRING_UI}
                        className="absolute inset-0 rounded-full border border-[var(--accent)]/45 bg-[var(--bg-elevated)]"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-3.5 w-3.5 ${
                        isActive ? "text-[var(--accent)]" : ""
                      }`}
                    />
                    <span className="relative z-10">{item.label}</span>
                    {hasCoursesDot && (
                      <span
                        aria-hidden="true"
                        className="relative z-10 h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                      />
                    )}
                  </motion.button>
                );
              })}

              <span
                aria-hidden="true"
                className="mx-1 h-4 w-px bg-[var(--border-hairline)]"
              />

              <button
                type="button"
                onClick={toggleFocusMode}
                title={pick(
                  locale,
                  "Toggle Focus Mode (F key)",
                  "Fokusmodus umschalten (Taste F)"
                )}
                aria-label={pick(
                  locale,
                  "Toggle Focus Mode",
                  "Fokusmodus umschalten"
                )}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.nav>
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
              className="atelier-dock flex items-center gap-2 rounded-full px-4 py-1.5 font-mono text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
            >
              <Minimize2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{pick(locale, "Exit Focus", "Fokus beenden")}</span>
              <kbd className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                F
              </kbd>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
