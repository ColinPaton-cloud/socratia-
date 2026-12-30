"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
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
import { SPRING_CARD_GESTURE, SPRING_FLUID } from "@/lib/motion";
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
  const [exitDirection, setExitDirection] = useState<-1 | 1>(1);

  // Taktile Wischgeste bei aufgedeckter Karte (← Nochmal | Gut →)
  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-160, 0, 160], [-3.5, 0, 3.5]);
  const againCueOpacity = useTransform(dragX, [-110, -24, 0], [1, 0.35, 0]);
  const goodCueOpacity = useTransform(dragX, [0, 24, 110], [0, 0.35, 1]);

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
      setExitDirection(rating === "again" || rating === "hard" ? -1 : 1);
      dragX.set(0);
      rateCard(currentCard.id, rating);
      setRevealedCardId(null);
      setReviewedInSession((n) => n + 1);
    },
    [currentCard, dragX, rateCard]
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

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (!isRevealed) return;
    if (info.offset.x > 105) {
      handleRate("good");
    } else if (info.offset.x < -105) {
      handleRate("again");
    }
  };

  if (!currentCard) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_FLUID}
        className="apple-surface rounded-[20px] p-8"
      >
        <div className="flex items-start gap-3.5">
          <CheckCircle
            size={24}
            weight="fill"
            className="mt-0.5 shrink-0 text-[var(--feedback-ok)]"
          />
          <div>
            <h2 className="apple-heading text-lg font-semibold text-[var(--ink-primary)]">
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
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab("courses")}
                className="btn-accent pressable inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-medium sm:min-h-[40px]"
              >
                {pick(locale, "Open script workspace", "Skript-Ansicht öffnen")}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("lab")}
                className="btn-secondary pressable inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-medium sm:min-h-[40px]"
              >
                {pick(locale, "Open practice lab", "Übungslabor öffnen")}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status Line (flat, tabular numerals) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-2">
          {isInterleaved && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-mono text-xs text-[var(--ink-secondary)]">
              <Shuffle
                size={14}
                weight="regular"
                className="text-[var(--accent-primary)]"
              />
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

      {/* Primary Active-Recall Surface with Fluid Spring Transitions & Optional Drag Gesture */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.article
          key={currentCard.id}
          initial={{ opacity: 0, y: 10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: exitDirection * 28, scale: 0.985 }}
          transition={SPRING_CARD_GESTURE}
          style={{ x: dragX, rotate: isRevealed ? cardRotate : 0 }}
          drag={isRevealed ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.22}
          onDragEnd={handleDragEnd}
          className={`apple-surface relative rounded-[20px] ${
            isRevealed ? "cursor-grab active:cursor-grabbing" : ""
          }`}
        >
          {/* Richtungs-Hinweise nur während einer echten Wischgeste sichtbar */}
          {isRevealed && (
            <>
              <motion.span
                aria-hidden="true"
                style={{ opacity: againCueOpacity }}
                className="pointer-events-none absolute right-5 top-16 z-10 rounded-full border border-[var(--feedback-warn)] bg-[var(--bg-surface)] px-3 py-1 font-mono text-xs font-medium text-[var(--feedback-warn)]"
              >
                ← {pick(locale, "Again", "Nochmal")}
              </motion.span>
              <motion.span
                aria-hidden="true"
                style={{ opacity: goodCueOpacity }}
                className="pointer-events-none absolute left-5 top-16 z-10 rounded-full bg-[var(--accent-btn-bg)] px-3 py-1 font-mono text-xs font-medium text-[var(--accent-on)]"
              >
                {pick(locale, "Good", "Gut")} →
              </motion.span>
            </>
          )}

          {/* Card Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-6 py-4 sm:px-7">
            <span className="text-sm font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">
              {currentCard.conceptTitle}
            </span>

            <button
              type="button"
              onClick={() =>
                scrollToPassage(currentCard.passageId, currentCard.courseId)
              }
              className="pressable inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 font-mono text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
            >
              <span>{currentCard.sectionLabel}</span>
              <ArrowUpRight size={14} weight="regular" />
            </button>
          </div>

          {/* Prompt Area (max 56ch, left-aligned, Apple Books breathing room) */}
          <div className="p-6 sm:p-8">
            <p className="text-xs text-[var(--ink-secondary)]">
              {pick(
                locale,
                "Formulate your answer mentally before revealing",
                "Formuliere deine Antwort zuerst im Kopf"
              )}
            </p>
            <div className="study-prose mt-3.5 text-[1.1875rem] font-medium leading-[1.55]">
              <MathText text={currentCard.front} />
            </div>

            {currentCard.sourceQuote && (
              <blockquote className="mt-4 rounded-[12px] bg-[var(--highlight-bg)] px-4 py-3 text-sm text-[var(--highlight-ink)]">
                „{currentCard.sourceQuote}“
              </blockquote>
            )}

            {/* Answer Reveal & FSRS Rating Controls */}
            <div className="mt-7 border-t border-[var(--border-subtle)] pt-6">
              {!isRevealed ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_FLUID}
                    onClick={() => setRevealedCardId(currentCard.id)}
                    className="btn-accent inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 text-sm font-medium sm:min-h-[42px]"
                  >
                    <Eye size={17} weight="regular" />
                    <span>{pick(locale, "Show answer", "Antwort zeigen")}</span>
                  </motion.button>
                  <span className="font-mono text-xs text-[var(--ink-secondary)]">
                    {pick(locale, "Space to reveal", "Leertaste zum Aufdecken")}
                  </span>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={SPRING_FLUID}
                  className="space-y-6"
                >
                  <div className="rounded-[14px] bg-[var(--bg-subtle)] p-5 sm:p-6">
                    <p className="text-xs font-medium text-[var(--ink-secondary)]">
                      {pick(
                        locale,
                        "Reference answer from script",
                        "Musterantwort aus dem Skript"
                      )}
                    </p>
                    <div className="study-prose mt-2.5 text-[1.0625rem]">
                      <MathText text={currentCard.back} />
                    </div>
                  </div>

                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                      <span>
                        {pick(
                          locale,
                          "Rate retrieval confidence (keys 1–4 · swipe ← Again · Good →)",
                          "Abruf-Sicherheit bewerten (Tasten 1–4 · Wischen ← Nochmal · Gut →)"
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRevealedCardId(null)}
                        className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
                      >
                        <ArrowCounterClockwise size={14} weight="regular" />
                        <span>
                          {pick(locale, "Hide answer", "Antwort verbergen")}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {ratingOptions.map((opt) => (
                        <motion.button
                          key={opt.key}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_FLUID}
                          onClick={() => handleRate(opt.key)}
                          className={`flex min-h-[60px] flex-col justify-between rounded-[14px] border px-4 py-3 text-left ${
                            opt.key === "good"
                              ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] shadow-[inset_0_1px_0_var(--surface-rim)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="text-sm font-medium">
                              {opt.label}
                            </span>
                            <kbd className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-[11px] text-[var(--ink-secondary)]">
                              {opt.keyHint}
                            </kbd>
                          </div>
                          <span className="mt-1.5 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                            {previews?.[opt.key].intervalLabel ?? ""}
                          </span>
                        </motion.button>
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
