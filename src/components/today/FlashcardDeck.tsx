"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  RotateCcw,
  Shuffle,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import {
  previewCardRatings,
  type FsrsRatingKey,
} from "@/lib/fsrsScheduler";
import { pick } from "@/lib/i18n";
import { SPRING_GESTURE, SPRING_UI } from "@/lib/motion";
import { MathText } from "@/components/shared/MathText";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { RecallCard } from "@/types/learning";

interface FlashcardDeckProps {
  cards: RecallCard[];
  isInterleaved: boolean;
  interleavedConceptCount: number;
}

const RATING_OPTIONS: Array<{
  key: FsrsRatingKey;
  label: string;
  keyHint: string;
}> = [
  { key: "again", label: "Nochmal", keyHint: "1" },
  { key: "hard", label: "Schwer", keyHint: "2" },
  { key: "good", label: "Gut", keyHint: "3" },
  { key: "easy", label: "Leicht", keyHint: "4" },
];

export function FlashcardDeck({
  cards,
  isInterleaved,
  interleavedConceptCount,
}: FlashcardDeckProps) {
  const { locale, state, rateCard, scrollToPassage } = useLearning();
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

  // Keyboard shortcuts: Space to reveal, 1-4 to rate when revealed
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

  // Subtle physical swipe gesture when answer is revealed (SPRING_GESTURE)
  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (!isRevealed) return;
    if (info.offset.x > 110) {
      handleRate("good");
    } else if (info.offset.x < -110) {
      handleRate("again");
    }
  };

  if (!currentCard) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
        <CheckCircle2 className="mx-auto h-7 w-7 text-[var(--accent)]" />
        <h3 className="mt-3 font-serif text-xl font-medium text-[var(--text-primary)]">
          {pick(
            locale,
            "All due cards retrieved for now",
            "Alle fälligen Karten für jetzt abgerufen"
          )}
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
          {reviewedInSession > 0
            ? pick(
                locale,
                `You scheduled ${reviewedInSession} active-recall cards via the FSRS-DSR model. Continue in your script workspace or Practice Lab.`,
                `Du hast ${reviewedInSession} Active-Recall-Karten nach dem FSRS-DSR-Modell geplant. Wechsle nun zum Skript oder ins Übungslabor.`
              )
            : pick(
                locale,
                "No recall cards are currently due. Highlight key passages in a script to anchor new cards.",
                "Aktuell stehen keine fälligen Abrufkarten an. Markiere im Skript neue Schlüsselstellen, um kontextverankerte Karten anzulegen."
              )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            variant="accent"
            label={pick(locale, `${cards.length} due`, `${cards.length} fällig`)}
          />
          {isInterleaved && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
              <Shuffle className="h-3 w-3 text-[var(--accent)]" />
              <span>
                {pick(
                  locale,
                  `Interleaving active (${interleavedConceptCount} concepts mixed)`,
                  `Interleaving aktiv (${interleavedConceptCount} Konzepte gemischt)`
                )}
              </span>
            </span>
          )}
        </div>

        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {pick(locale, "Stability", "Stabilität")}:{" "}
          {currentCard.fsrs.stability.toFixed(1)}d ·{" "}
          {pick(locale, "Reps", "Wdh.")}: {currentCard.fsrs.reps}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentCard.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={SPRING_GESTURE}
          drag={isRevealed ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.22}
          onDragEnd={handleDragEnd}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8"
        >
          {/* Card Header with clickable script provenance */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-medium text-[var(--text-primary)]">
                {currentCard.conceptTitle}
              </span>
              {currentCard.fsrs.reps === 0 && (
                <StatusBadge
                  variant="neutral"
                  label={pick(locale, "Introduction", "Einführung")}
                />
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                scrollToPassage(currentCard.passageId, currentCard.courseId)
              }
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              <span>{currentCard.sectionLabel}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {/* Question */}
          <div className="mt-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              {pick(
                locale,
                "Active Recall — formulate your answer mentally first",
                "Aktiver Abruf — zuerst im Kopf formulieren"
              )}
            </p>
            <div className="editorial-prose mt-3">
              <MathText text={currentCard.front} />
            </div>
            {currentCard.sourceQuote && (
              <blockquote className="mt-4 border-l-2 border-[var(--highlight-border)] bg-[var(--highlight)]/35 px-3.5 py-2 font-serif text-sm italic text-[var(--text-secondary)]">
                „{currentCard.sourceQuote}“
              </blockquote>
            )}
          </div>

          {/* Answer Reveal & FSRS Rating */}
          <div className="mt-8 border-t border-[var(--border-hairline)] pt-6">
            {!isRevealed ? (
              <button
                type="button"
                onClick={() => setRevealedCardId(currentCard.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                <Eye className="h-4 w-4" />
                <span>{pick(locale, "Check Answer", "Antwort prüfen")}</span>
              </button>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING_UI}
                className="space-y-6"
              >
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                    {pick(
                      locale,
                      "Script Reference Answer",
                      "Musterabruf aus dem Skript"
                    )}
                  </p>
                  <div className="editorial-prose mt-2 text-[17px]">
                    <MathText text={currentCard.back} />
                  </div>
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>
                      {pick(
                        locale,
                        "How confident was your recall? (Swipe: ← Again · Good →)",
                        "Wie sicher war dein Abruf? (Wischen: ← Nochmal · Gut →)"
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRevealedCardId(null)}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="h-3 w-3" />{" "}
                      {pick(locale, "Hide", "Verbergen")}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {ratingOptions.map((opt) => (
                      <motion.button
                        key={opt.key}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={SPRING_GESTURE}
                        onClick={() => handleRate(opt.key)}
                        className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          opt.key === "good"
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--text-secondary)]"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-sm font-medium">
                            {opt.label}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                            {opt.keyHint}
                          </span>
                        </div>
                        <span className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                          {previews?.[opt.key].intervalLabel ?? ""}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
