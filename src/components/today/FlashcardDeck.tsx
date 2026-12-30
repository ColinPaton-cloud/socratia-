"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  CheckCircle,
  Eye,
  Shuffle,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import {
  previewCardRatings,
  type FsrsRatingKey,
} from "@/lib/fsrsScheduler";
import { pick } from "@/lib/i18n";
import { MOTION_FEEDBACK, MOTION_OPEN } from "@/lib/motion";
import { MathText } from "@/components/shared/MathText";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { RecallCard } from "@/types/learning";

interface FlashcardDeckProps {
  cards: RecallCard[];
  isInterleaved: boolean;
  interleavedConceptCount: number;
}

export function FlashcardDeck({
  cards,
  isInterleaved,
  interleavedConceptCount,
}: FlashcardDeckProps) {
  const { locale, state, rateCard, scrollToPassage, setActiveTab } =
    useLearning();
  const [revealedCardId, setRevealedCardId] = useState<string | null>(null);
  const [reviewedInSession, setReviewedInSession] = useState(0);

  const ratingOptions = useMemo<
    Array<{ key: FsrsRatingKey; label: string; keyHint: string }>
  >(
    () =>
      locale === "en"
        ? [
            { key: "again", label: "Again", keyHint: "1" },
            { key: "hard", label: "Hard", keyHint: "2" },
            { key: "good", label: "Good", keyHint: "3" },
            { key: "easy", label: "Easy", keyHint: "4" },
          ]
        : [
            { key: "again", label: "Nochmal", keyHint: "1" },
            { key: "hard", label: "Schwer", keyHint: "2" },
            { key: "good", label: "Gut", keyHint: "3" },
            { key: "easy", label: "Leicht", keyHint: "4" },
          ],
    [locale]
  );

  const currentCard = cards[0];
  const isRevealed = currentCard ? revealedCardId === currentCard.id : false;

  const previews = useMemo(() => {
    if (!currentCard) return null;
    return previewCardRatings(
      currentCard.fsrs,
      state.fsrsSettings,
      new Date(),
      locale
    );
  }, [currentCard, state.fsrsSettings, locale]);

  const handleRate = useCallback(
    (rating: FsrsRatingKey) => {
      if (!currentCard) return;
      rateCard(currentCard.id, rating);
      setRevealedCardId(null);
      setReviewedInSession((n) => n + 1);
    },
    [currentCard, rateCard]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentCard) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (!isRevealed && e.code === "Space") {
        e.preventDefault();
        setRevealedCardId(currentCard.id);
        return;
      }

      if (isRevealed) {
        if (e.key === "1") handleRate("again");
        else if (e.key === "2") handleRate("hard");
        else if (e.key === "3") handleRate("good");
        else if (e.key === "4") handleRate("easy");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentCard, isRevealed, handleRate]);

  if (!currentCard) {
    return (
      <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
        <div className="flex items-start gap-3">
          <CheckCircle
            size={22}
            weight="fill"
            className="mt-0.5 shrink-0 text-[var(--feedback-ok)]"
          />
          <div>
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              {pick(
                locale,
                "All due cards reviewed",
                "Alle fälligen Karten abgerufen"
              )}
            </h2>
            <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
              {reviewedInSession > 0
                ? pick(
                    locale,
                    `You scheduled ${reviewedInSession} active-recall cards via FSRS. Continue reading your script or test transfer in the Practice Lab.`,
                    `Du hast ${reviewedInSession} Active-Recall-Karten nach dem FSRS-Modell geplant. Arbeite im Skript oder im Übungslabor weiter.`
                  )
                : pick(
                    locale,
                    "No recall cards are currently due. Highlight key passages in a script to create context-anchored cards.",
                    "Aktuell sind keine Abrufkarten fällig. Markiere im Skript Schlüsselstellen, um neue kontextverankerte Karten anzulegen."
                  )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("courses")}
                className="btn-accent pressable inline-flex min-h-[44px] items-center rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
              >
                {pick(locale, "Open script workspace", "Skript-Ansicht öffnen")}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("lab")}
                className="btn-secondary pressable inline-flex min-h-[44px] items-center rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
              >
                {pick(locale, "Open practice lab", "Übungslabor öffnen")}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status Line (flat, tabular numerals) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-2">
          {isInterleaved && (
            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--ink-secondary)]">
              <Shuffle size={14} weight="regular" className="text-[var(--accent-primary)]" />
              <span>
                {pick(
                  locale,
                  `Interleaving active (${interleavedConceptCount} concepts)`,
                  `Interleaving aktiv (${interleavedConceptCount} Konzepte)`
                )}
              </span>
            </span>
          )}
          {currentCard.fsrs.reps === 0 && (
            <StatusBadge
              variant="neutral"
              label={pick(locale, "New card", "Neue Karte")}
            />
          )}
        </div>

        <span className="font-mono text-xs tabular-nums">
          {pick(locale, "Stability", "Stabilität")}{" "}
          <span className="text-[var(--ink-primary)]">
            {currentCard.fsrs.stability.toFixed(1)}d
          </span>{" "}
          · {pick(locale, "Reps", "Wdh.")}{" "}
          <span className="text-[var(--ink-primary)]">
            {currentCard.fsrs.reps}
          </span>
        </span>
      </div>

      {/* Primary Active-Recall Surface (flat, no nested cards, no left stripe) */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.article
          key={currentCard.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={MOTION_FEEDBACK}
          className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          {/* Card Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3 sm:px-6">
            <span className="text-sm font-medium text-[var(--ink-primary)]">
              {currentCard.conceptTitle}
            </span>

            <button
              type="button"
              onClick={() =>
                scrollToPassage(currentCard.passageId, currentCard.courseId)
              }
              className="pressable inline-flex min-h-[44px] items-center gap-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 font-mono text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
            >
              <span>{currentCard.sectionLabel}</span>
              <ArrowUpRight size={14} weight="regular" />
            </button>
          </div>

          {/* Prompt Area (max 66ch, left-aligned) */}
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[var(--ink-secondary)]">
              {pick(
                locale,
                "Formulate your answer mentally before revealing",
                "Formuliere deine Antwort zuerst im Kopf"
              )}
            </p>
            <div className="study-prose mt-3 text-[1.125rem] font-medium">
              <MathText text={currentCard.front} />
            </div>

            {currentCard.sourceQuote && (
              <blockquote className="mt-4 rounded-[6px] bg-[var(--highlight-bg)] px-4 py-2.5 text-sm text-[var(--highlight-ink)]">
                „{currentCard.sourceQuote}“
              </blockquote>
            )}

            {/* Answer Reveal & FSRS Rating Controls */}
            <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
              {!isRevealed ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setRevealedCardId(currentCard.id)}
                    className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-5 text-sm font-medium sm:min-h-[40px]"
                  >
                    <Eye size={17} weight="regular" />
                    <span>{pick(locale, "Show answer", "Antwort zeigen")}</span>
                  </button>
                  <span className="font-mono text-xs text-[var(--ink-secondary)]">
                    {pick(locale, "Space to reveal", "Leertaste zum Aufdecken")}
                  </span>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={MOTION_OPEN}
                  className="space-y-5"
                >
                  <div className="rounded-[6px] bg-[var(--bg-subtle)] p-4 sm:p-5">
                    <p className="text-xs font-medium text-[var(--ink-secondary)]">
                      {pick(
                        locale,
                        "Reference answer from script",
                        "Musterantwort aus dem Skript"
                      )}
                    </p>
                    <div className="study-prose mt-2 text-[1.0625rem]">
                      <MathText text={currentCard.back} />
                    </div>
                  </div>

                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                      <span>
                        {pick(
                          locale,
                          "Rate retrieval confidence (keys 1–4)",
                          "Abruf-Sicherheit bewerten (Tasten 1–4)"
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRevealedCardId(null)}
                        className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-2 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
                      >
                        <ArrowCounterClockwise size={14} weight="regular" />
                        <span>{pick(locale, "Hide answer", "Antwort verbergen")}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {ratingOptions.map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleRate(opt.key)}
                          className={`pressable flex min-h-[56px] flex-col justify-between rounded-[6px] border px-3.5 py-2.5 text-left ${
                            opt.key === "good"
                              ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="text-sm font-medium">
                              {opt.label}
                            </span>
                            <kbd className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                              {opt.keyHint}
                            </kbd>
                          </div>
                          <span className="mt-1 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                            {previews?.[opt.key].intervalLabel ?? ""}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </motion.article>
      </AnimatePresence>
    </div>
  );
}
