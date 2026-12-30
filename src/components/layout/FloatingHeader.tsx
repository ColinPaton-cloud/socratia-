"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { SPRING_FLUID } from "@/lib/motion";
import {
  ArrowsIn,
  ArrowsOut,
  BookOpen,
  Cards,
  Flask,
  Info,
  MagnifyingGlass,
  Moon,
  ShieldCheck,
  Sun,
  TextAa,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { buildInterleavedQueue } from "@/lib/fsrsScheduler";
import { pick } from "@/lib/i18n";
import type { Locale, NavigationTab } from "@/types/learning";

interface FloatingHeaderProps {
  onOpenArchitecture?: () => void;
}

function getNavItems(locale: Locale): Array<{
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{
    size?: number;
    weight?: "regular" | "fill";
    "aria-hidden"?: boolean;
    className?: string;
  }>;
}> {
  return [
    { id: "today", label: pick(locale, "Today", "Heute"), icon: Cards },
    { id: "courses", label: pick(locale, "Scripts", "Skripte"), icon: BookOpen },
    { id: "lab", label: pick(locale, "Lab", "Labor"), icon: Flask },
    { id: "exam", label: pick(locale, "Exam", "Prüfung"), icon: ShieldCheck },
  ];
}

/**
 * Solide, ruhige 48px-Werkzeugleiste im Read-/Operate-Modus:
 * - Kein Glassmorphism / kein Blur, kein schwebendes Bottom-Dock
 * - Klickflächen >= 40px (Desktop) / >= 44px (Mobile)
 * - Phosphor Icons (regular inaktiv, fill aktiv)
 * - Einziges Signatur-Detail direkt darunter: 2px Fortschrittsindex + Tabular-Zählwerk
 */
export function FloatingHeader({
  onOpenArchitecture,
}: FloatingHeaderProps = {}) {
  const {
    locale,
    setLocale,
    localizedCards,
    activeCourse,
    activeTab,
    setActiveTab,
    focusMode,
    toggleFocusMode,
    setCommandPaletteOpen,
    state,
    toggleTheme,
    readingFont,
    toggleReadingFont,
  } = useLearning();

  const navItems = getNavItems(locale);
  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    setNowDate(new Date());
  }, [localizedCards.length]);

  const dueCount = useMemo(
    () =>
      buildInterleavedQueue(
        localizedCards,
        state.fsrsSettings,
        nowDate ?? new Date("2099-01-05T12:00:00.000Z")
      ).cards.length,
    [localizedCards, state.fsrsSettings, nowDate]
  );

  // Signatur-Detail: Unterbrechbarer, präziser Fortschritts-Anteil (0..1)
  const progressRatio = useMemo(() => {
    if (activeTab === "today") {
      if (localizedCards.length === 0) return 0;
      const done = Math.max(0, localizedCards.length - dueCount);
      return Math.min(1, done / localizedCards.length);
    }
    if (activeTab === "exam" && activeCourse) {
      const total = activeCourse.concepts.length || 1;
      const mastered = activeCourse.concepts.filter(
        (c) => state.bktStates[c.id]?.mastered
      ).length;
      return Math.min(1, mastered / total);
    }
    return 0;
  }, [activeTab, activeCourse, localizedCards.length, dueCount, state.bktStates]);

  if (focusMode) {
    return (
      <div className="fixed right-4 top-3 z-50">
        <button
          type="button"
          onClick={toggleFocusMode}
          className="study-pressable apple-surface-quiet inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-medium text-[var(--ink-primary)] sm:min-h-[40px]"
        >
          <ArrowsIn size={16} weight="regular" aria-hidden="true" />
          <span>{pick(locale, "Exit focus", "Fokus beenden")}</span>
          <kbd className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
            Esc
          </kbd>
        </button>
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-3 px-3 py-2 sm:px-6 lg:grid-cols-[1fr_auto_1fr]">
        {/* Links: Apple App-Squircle & Wortmarke */}
        <div className="flex min-w-0 items-center">
          <button
            type="button"
            onClick={() => setActiveTab("today")}
            className="study-pressable inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-full pr-2 text-[1.02rem] font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:min-h-[40px]"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[var(--accent-btn-bg)] font-serif text-[15px] font-semibold text-[var(--accent-on)] shadow-[var(--accent-rim),var(--accent-shadow)]"
            >
              S
            </span>
            <span>Socratia</span>
          </button>
        </div>

        {/* Mitte (Desktop): macOS Segmented Pill Control mit flüssiger Feder-Kapsel */}
        <nav
          aria-label={pick(locale, "Primary navigation", "Hauptnavigation")}
          className="apple-pill-track hidden items-center gap-0.5 rounded-full p-1 sm:flex"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`study-pressable relative inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-medium ${
                  isActive
                    ? "text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="header-nav-pill"
                    transition={SPRING_FLUID}
                    aria-hidden="true"
                    className="apple-pill-active absolute inset-0 rounded-full"
                  />
                )}
                <Icon
                  size={15}
                  weight={isActive ? "fill" : "regular"}
                  aria-hidden={true}
                  className={`relative z-10 ${isActive ? "text-[var(--accent-primary)]" : ""}`}
                />
                <span className="relative z-10">{item.label}</span>
                {item.id === "today" && dueCount > 0 && (
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                      isActive
                        ? "bg-[var(--bg-subtle)] text-[var(--accent-primary)]"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Rechts: Präzise macOS-Werkzeuge (>= 40px Desktop / 44px Mobile) */}
        <div className="flex shrink-0 items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label={pick(locale, "Search and commands (/)", "Suche und Befehle (/)")}
            title={pick(locale, "Search (/)", "Suche (/)")}
            className="study-pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-2.5 text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px] sm:min-w-[40px] md:border md:border-[var(--border-subtle)] md:bg-[var(--bg-canvas)] md:px-3"
          >
            <MagnifyingGlass size={16} weight="regular" aria-hidden="true" />
            <kbd className="hidden font-mono text-[11px] text-[var(--ink-secondary)] md:inline">
              /
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleReadingFont}
            aria-pressed={readingFont === "serif"}
            aria-label={pick(
              locale,
              "Toggle reading serif font (Alegreya)",
              "Leseschrift umschalten (Sans / Alegreya Serif)"
            )}
            title={
              readingFont === "serif"
                ? "Leseschrift: Alegreya (Serif)"
                : "Leseschrift: Atkinson Hyperlegible (Sans)"
            }
            className={`study-pressable hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-full px-2 text-sm sm:inline-flex ${
              readingFont === "serif"
                ? "bg-[var(--bg-subtle)] text-[var(--accent-primary)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <TextAa
              size={17}
              weight={readingFont === "serif" ? "fill" : "regular"}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setLocale(locale === "de" ? "en" : "de")}
            aria-label={pick(locale, "Switch language to German", "Sprache auf Englisch wechseln")}
            className="study-pressable hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-full px-2 font-mono text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] md:inline-flex"
          >
            {locale.toUpperCase()}
          </button>

          {onOpenArchitecture && (
            <button
              type="button"
              onClick={onOpenArchitecture}
              aria-label={pick(
                locale,
                "System overview and tour",
                "Systemübersicht und Rundgang"
              )}
              title={pick(locale, "System overview", "Systemübersicht")}
              className="study-pressable hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] lg:inline-flex"
            >
              <Info size={17} weight="regular" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleFocusMode}
            aria-label={pick(locale, "Focus mode (F)", "Fokusmodus (Taste F)")}
            title={pick(locale, "Focus mode (F)", "Fokusmodus (F)")}
            className="study-pressable hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] lg:inline-flex"
          >
            <ArrowsOut size={17} weight="regular" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              state.theme === "light"
                ? pick(locale, "Switch to dark mode", "Dunkelmodus aktivieren")
                : pick(locale, "Switch to light mode", "Hellmodus aktivieren")
            }
            title={
              state.theme === "light"
                ? pick(locale, "Dark mode", "Dunkelmodus")
                : pick(locale, "Light mode", "Hellmodus")
            }
            className="study-pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px] sm:min-w-[40px] md:border md:border-[var(--border-subtle)] md:bg-[var(--bg-canvas)] md:px-3"
          >
            {state.theme === "light" ? (
              <>
                <Moon size={16} weight="regular" aria-hidden="true" />
                <span className="hidden md:inline">
                  {pick(locale, "Dark", "Dunkel")}
                </span>
              </>
            ) : (
              <>
                <Sun size={16} weight="fill" aria-hidden="true" className="text-[var(--accent-primary)]" />
                <span className="hidden md:inline">
                  {pick(locale, "Light", "Hell")}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile iOS Segmented Capsule Navigation ohne Clipping (< 640px) */}
      <div className="px-3 pb-2.5 pt-0.5 sm:hidden">
        <nav
          aria-label={pick(locale, "Mobile navigation", "Mobile Navigation")}
          className="apple-pill-track grid grid-cols-4 rounded-full p-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={`m-${item.id}`}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`study-pressable relative flex min-h-[44px] items-center justify-center gap-1 rounded-full px-1 text-xs font-medium ${
                  isActive
                    ? "text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={SPRING_FLUID}
                    aria-hidden="true"
                    className="apple-pill-active absolute inset-0 rounded-full"
                  />
                )}
                <Icon
                  size={15}
                  weight={isActive ? "fill" : "regular"}
                  aria-hidden={true}
                  className={`relative z-10 shrink-0 ${isActive ? "text-[var(--accent-primary)]" : ""}`}
                />
                <span className="relative z-10 truncate">{item.label}</span>
                {item.id === "today" && dueCount > 0 && (
                  <span className="relative z-10 font-mono text-[11px] tabular-nums text-[var(--accent-primary)]">
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Einziges Signatur-Detail: Unterbrechbare 2px-Fortschrittslinie (nur transform: scaleX) */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-transparent"
      >
        <motion.div
          initial={false}
          animate={{ scaleX: progressRatio }}
          transition={SPRING_FLUID}
          style={{ transformOrigin: "left" }}
          className="h-full w-full bg-[var(--accent-primary)]"
        />
      </div>
    </header>
  );
}
