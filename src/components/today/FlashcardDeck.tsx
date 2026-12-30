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

export function FlashcardDeck({
  cards,
  isInterleaved,
  interleavedConceptCount,
}: FlashcardDeckProps) {
  const { locale, state, rateCard, scrollToPassage } = useLearning();
  const [revealedCardId, setRevealedCardId] = useState<string | null>(null);
  const [reviewedInSession, setReviewedInSession] = useState(0);

  // Physical swipe physics: live tilt & directional edge cues on gesture
  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-160, 0, 160], [-5, 0, 5]);
  const againCueOpacity = useTransform(dragX, [-120, -24, 0], [1, 0.35, 0]);
  const goodCueOpacity = useTransform(dragX, [0, 24, 120], [0, 0.35, 1]);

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
    if (info.offset.x > 110) {
      handleRate("good");
    } else if (info.offset.x < -110) {
      handleRate("again");
    }
  };

  if (!currentCard) {
    return (
      <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center">
        <CheckCircle2 className="mx-auto h-7 w-7 text-[var(--accent)]" />
        <h3 className="mt-4 font-serif text-2xl font-medium text-[var(--text-primary)]">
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
      {/* Telemetry Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            variant="accent"
            label={pick(locale, `${cards.length} due`, `${cards.length} fällig`)}
          />
          {isInterleaved && (
            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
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

        <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
          {pick(locale, "STABILITY", "STABILITÄT")}{" "}
          <span className="text-[var(--text-primary)]">
            {currentCard.fsrs.stability.toFixed(1)}d
          </span>{" "}
          · {pick(locale, "REPS", "WDH.")}{" "}
          <span className="text-[var(--text-primary)]">
            {currentCard.fsrs.reps}
          </span>
        </span>
      </div>

      {/* Archival Index Folio Card with Physical Drag-Tilt & Edge Cues */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentCard.id}
          initial={{ opacity: 0, y: 10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.985 }}
          transition={SPRING_GESTURE}
          style={{ x: dragX, rotate: isRevealed ? cardRotate : 0 }}
          drag={isRevealed ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.28}
          onDragEnd={handleDragEnd}
          className={`atelier-sheet relative overflow-hidden rounded-xl ${
            isRevealed ? "cursor-grab active:cursor-grabbing" : ""
          }`}
        >
          {/* Directional Swipe Cues (appear only during real drag gesture) */}
          {isRevealed && (
            <>
              <motion.div
                aria-hidden="true"
                style={{ opacity: againCueOpacity }}
                className="pointer-events-none absolute right-5 top-14 z-20 rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--accent)]"
              >
                ← {pick(locale, "Again", "Nochmal")}
              </motion.div>
              <motion.div
                aria-hidden="true"
                style={{ opacity: goodCueOpacity }}
                className="pointer-events-none absolute left-5 top-14 z-20 rounded-full border border-[var(--accent)] bg-[var(--accent)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--bg-canvas)]"
              >
                {pick(locale, "Good", "Gut")} →
              </motion.div>
            </>
          )}
          {/* Top Ruled Index Band */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-6 py-3.5 sm:px-8">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
              <span className="font-mono text-xs font-medium tracking-tight text-[var(--text-primary)]">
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
              className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              <span>{currentCard.sectionLabel}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {/* Reading Field */}
          <div className="p-6 sm:p-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              {pick(
                locale,
                "Active Recall — formulate your answer mentally first",
                "Aktiver Abruf — zuerst im Kopf formulieren"
              )}
            </p>
            <div className="editorial-prose mt-3.5 text-[20px]">
              <MathText text={currentCard.front} />
            </div>
            {currentCard.sourceQuote && (
              <blockquote className="mt-5 border-l-2 border-[var(--highlight-border)] bg-[var(--highlight)]/45 px-4 py-2.5 font-serif text-sm italic text-[var(--text-primary)]">
                „{currentCard.sourceQuote}“
              </blockquote>
            )}

            {/* Answer Reveal & Tactile Rating Bar */}
            <div className="mt-8 border-t border-[var(--border-hairline)] pt-6">
              {!isRevealed ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_UI}
                    onClick={() => setRevealedCardId(currentCard.id)}
                    className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-xs font-semibold"
                  >
                    <Eye className="h-4 w-4" />
                    <span>{pick(locale, "Check Answer", "Antwort prüfen")}</span>
                  </motion.button>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {pick(locale, "Press Space to reveal", "Leertaste zum Aufdecken")}
                  </span>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={SPRING_UI}
                  className="space-y-6"
                >
                  <div className="border-l-2 border-[var(--accent)] bg-[var(--bg-subtle)] px-5 py-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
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
                    <div className="mb-3 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                      <span>
                        {pick(
                          locale,
                          "Rate retrieval confidence (Keys 1–4 · Swipe ← Again · Good →)",
                          "Abruf-Sicherheit bewerten (Tasten 1–4 · Wischen ← Nochmal · Gut →)"
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRevealedCardId(null)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] hover:text-[var(--text-primary)]"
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
                          className={`flex flex-col items-start rounded-[6px] border px-3.5 py-3 text-left transition-colors ${
                            opt.key === "good"
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="text-sm font-medium">
                              {opt.label}
                            </span>
                            <kbd className="rounded-[3px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                              {opt.keyHint}
                            </kbd>
                          </div>
                          <span className="mt-1.5 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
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
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
