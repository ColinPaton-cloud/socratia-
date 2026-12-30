"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookmarkSimple,
  ChatCenteredText,
  Check,
  Eye,
  EyeSlash,
  GitBranch,
  HighlighterCircle,
  Question,
  SlidersHorizontal,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { MOTION_OPEN } from "@/lib/motion";
import { MathText } from "@/components/shared/MathText";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StructureViewCard } from "@/components/shared/StructureViewCard";
import { InteractiveModelCard } from "@/components/shared/InteractiveModelCard";
import type { Course, ScriptChunk } from "@/types/learning";

interface ScriptChunkCardProps {
  course: Course;
  chunk: ScriptChunk;
  isHighlighted: boolean;
  onAskTutorAboutChunk: (chunk: ScriptChunk) => void;
}

export function ScriptChunkCard({
  course,
  chunk,
  isHighlighted,
  onAskTutorAboutChunk,
}: ScriptChunkCardProps) {
  const { locale, state, addRecallCard } = useLearning();
  const [showStructure, setShowStructure] = useState(false);
  const hasInteractiveModel =
    chunk.id === "mikro-p2" || chunk.id === "mikro-p3";
  // Learning-relevant interactive diagrams stay visible directly with their passage
  const [showModel, setShowModel] = useState(hasInteractiveModel);
  const [showSelfTest, setShowSelfTest] = useState(false);
  const [showInlineAnswer, setShowInlineAnswer] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const [selectedExcerpt, setSelectedExcerpt] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");

  const anchoredCards = useMemo(
    () =>
      state.cards.filter(
        (c) => c.passageId === chunk.id && c.createdFromHighlight
      ),
    [state.cards, chunk.id]
  );

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim();
    if (sel && sel.length >= 12 && sel.length <= 280) {
      setSelectedExcerpt(sel);
    }
  };

  const openHighlightComposer = (excerpt: string) => {
    setSelectedExcerpt(excerpt);
    setCardFront(
      pick(
        locale,
        `Explain in the context of "${chunk.conceptTitle}": What does this passage state and what follows from it?`,
        `Erkläre im Kontext von „${chunk.conceptTitle}“: Was sagt diese Passage aus und welche Folge ergibt sich daraus?`
      )
    );
    setCardBack(excerpt);
    setComposerOpen(true);
  };

  const handleCreateAnchoredCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardFront.trim() || !cardBack.trim()) return;
    addRecallCard({
      courseId: course.id,
      conceptId: chunk.conceptId,
      conceptTitle: chunk.conceptTitle,
      passageId: chunk.id,
      sectionLabel: chunk.sectionLabel,
      sourceQuote: selectedExcerpt ?? undefined,
      front: cardFront.trim(),
      back: cardBack.trim(),
      createdFromHighlight: true,
    });
    setComposerOpen(false);
    setSelectedExcerpt(null);
  };

  return (
    <motion.article
      id={`passage-${chunk.id}`}
      initial={false}
      animate={isHighlighted ? { scale: [1, 1.006, 1] } : { scale: 1 }}
      transition={MOTION_OPEN}
      className={`py-7 scroll-mt-[72px] ${
        isHighlighted ? "rounded-[8px] bg-[var(--highlight-bg)] px-4" : ""
      }`}
    >
      {/* Passage Meta Header */}
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
          <span className="font-semibold text-[var(--accent-primary)]">
            § 0{chunk.order}
          </span>
          <span>·</span>
          <span>{chunk.sectionLabel}</span>
        </div>

        <button
          type="button"
          onClick={() => onAskTutorAboutChunk(chunk)}
          className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--bg-subtle)] sm:min-h-[40px]"
        >
          <ChatCenteredText size={15} weight="regular" />
          <span>{pick(locale, "Practice with tutor", "Mit Tutor üben")}</span>
        </button>
      </header>

      {/* Passage Heading & Left-Aligned 66ch Prose */}
      <div className="mt-2" onMouseUp={handleTextSelection}>
        <h2 className="apple-heading text-[1.25rem] font-semibold leading-snug text-[var(--ink-primary)] sm:text-[1.563rem]">
          {chunk.heading}
        </h2>

        <div className="study-prose mt-3.5">
          <MathText text={chunk.content} />
        </div>
      </div>

      {/* Inline Learning Controls (Apple Pill Chips) */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {hasInteractiveModel && (
          <button
            type="button"
            onClick={() => setShowModel((prev) => !prev)}
            aria-expanded={showModel}
            className={`pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium sm:min-h-[40px] ${
              showModel
                ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <SlidersHorizontal
              size={15}
              weight={showModel ? "fill" : "regular"}
              className="text-[var(--accent-primary)]"
            />
            <span>
              {pick(locale, "Interactive diagram", "Interaktives Diagramm")}
            </span>
          </button>
        )}

        {chunk.inlineRecall && (
          <button
            type="button"
            onClick={() => setShowSelfTest((prev) => !prev)}
            aria-expanded={showSelfTest}
            className={`pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium sm:min-h-[40px] ${
              showSelfTest
                ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Question size={15} weight={showSelfTest ? "fill" : "regular"} />
            <span>{pick(locale, "Self-check", "Selbsttest")}</span>
          </button>
        )}

        {chunk.structureView && (
          <button
            type="button"
            onClick={() => setShowStructure((prev) => !prev)}
            aria-expanded={showStructure}
            className={`pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium sm:min-h-[40px] ${
              showStructure
                ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <GitBranch size={15} weight={showStructure ? "fill" : "regular"} />
            <span>{pick(locale, "Structure view", "Struktur-Blick")}</span>
          </button>
        )}

        {chunk.keyTerms.length > 0 && (
          <button
            type="button"
            onClick={() => setShowTerms((prev) => !prev)}
            aria-expanded={showTerms}
            className={`pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium sm:min-h-[40px] ${
              showTerms
                ? "border-[var(--accent-primary)] bg-[var(--highlight-bg)] text-[var(--highlight-ink)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <HighlighterCircle
              size={15}
              weight={showTerms ? "fill" : "regular"}
            />
            <span className="tabular-nums">
              {pick(
                locale,
                `Key terms (${chunk.keyTerms.length})`,
                `Schlüsselbegriffe (${chunk.keyTerms.length})`
              )}
            </span>
          </button>
        )}
      </div>

      {/* Expandable Key Terms */}
      <AnimatePresence initial={false}>
        {showTerms && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={MOTION_OPEN}
            className="mt-3 flex flex-wrap items-center gap-2"
          >
            {chunk.keyTerms.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() =>
                  openHighlightComposer(
                    pick(
                      locale,
                      `Key concept "${term}" from ${chunk.sectionLabel}`,
                      `Schlüsselkonzept „${term}“ aus ${chunk.sectionLabel}`
                    )
                  )
                }
                title={pick(
                  locale,
                  "Create context-anchored FSRS card",
                  "Als kontextverankerte FSRS-Karte anlegen"
                )}
                className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--ink-primary)] hover:bg-[var(--highlight-bg)] hover:text-[var(--highlight-ink)] sm:min-h-[40px]"
              >
                <HighlighterCircle size={14} weight="regular" />
                <span>{term}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Text-Selection Highlight -> Active Recall Card Composer */}
      <AnimatePresence mode="wait" initial={false}>
        {selectedExcerpt && !composerOpen && (
          <motion.div
            key="highlight-bar"
            layoutId={`highlight-morph-${chunk.id}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={MOTION_OPEN}
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] bg-[var(--highlight-bg)] px-4 py-3 text-[var(--highlight-ink)]"
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium">
                {pick(
                  locale,
                  "Highlighted passage (turn into active recall)",
                  "Markierte Textstelle (in Abrufkarte umwandeln)"
                )}
              </p>
              <p className="mt-0.5 truncate text-sm">„{selectedExcerpt}“</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedExcerpt(null)}
                className="pressable min-h-[44px] rounded-[4px] px-3 text-xs font-medium hover:underline sm:min-h-[40px]"
              >
                {pick(locale, "Dismiss", "Verwerfen")}
              </button>
              <button
                type="button"
                onClick={() => openHighlightComposer(selectedExcerpt)}
                className="btn-accent pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium sm:min-h-[40px]"
              >
                <BookmarkSimple size={15} weight="fill" />
                <span>
                  {pick(locale, "Create recall card", "Abrufkarte erstellen")}
                </span>
              </button>
            </div>
          </motion.div>
        )}

        {composerOpen && (
          <motion.form
            key="highlight-composer"
            layoutId={`highlight-morph-${chunk.id}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={MOTION_OPEN}
            onSubmit={handleCreateAnchoredCard}
            className="mt-4 space-y-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge
                variant="highlight"
                label={pick(
                  locale,
                  `Anchored FSRS card · ${chunk.sectionLabel}`,
                  `Verankerte FSRS-Karte · ${chunk.sectionLabel}`
                )}
              />
              <button
                type="button"
                onClick={() => {
                  setComposerOpen(false);
                  setSelectedExcerpt(null);
                }}
                className="pressable min-h-[44px] rounded-[4px] px-2.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:min-h-[40px]"
              >
                {pick(locale, "Cancel", "Abbrechen")}
              </button>
            </div>

            {selectedExcerpt && (
              <p className="rounded-[4px] bg-[var(--highlight-bg)] px-3 py-2 text-xs text-[var(--highlight-ink)]">
                „{selectedExcerpt}“
              </p>
            )}

            <div>
              <label
                htmlFor={`card-front-${chunk.id}`}
                className="block text-xs font-medium text-[var(--ink-primary)]"
              >
                {pick(locale, "Recall prompt (front)", "Abruffrage (Vorderseite)")}
              </label>
              <input
                id={`card-front-${chunk.id}`}
                type="text"
                value={cardFront}
                onChange={(e) => setCardFront(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--ink-primary)] sm:min-h-[40px]"
              />
            </div>

            <div>
              <label
                htmlFor={`card-back-${chunk.id}`}
                className="block text-xs font-medium text-[var(--ink-primary)]"
              >
                {pick(locale, "Expected answer (back)", "Erwartete Antwort (Rückseite)")}
              </label>
              <textarea
                id={`card-back-${chunk.id}`}
                rows={2}
                value={cardBack}
                onChange={(e) => setCardBack(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="btn-accent pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-4 text-xs font-medium sm:min-h-[40px]"
              >
                <Check size={15} weight="bold" />
                <span>
                  {pick(locale, "Save to FSRS deck", "Im FSRS-Deck speichern")}
                </span>
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Context-Anchored FSRS Cards */}
      {anchoredCards.length > 0 && (
        <div className="mt-4 space-y-2">
          {anchoredCards.map((card) => (
            <div
              key={card.id}
              className="rounded-[6px] bg-[var(--highlight-bg)] px-4 py-3 text-[var(--highlight-ink)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <BookmarkSimple size={14} weight="fill" />
                  <span>
                    {pick(
                      locale,
                      "Anchored FSRS recall card",
                      "Verankerte FSRS-Abrufkarte"
                    )}
                  </span>
                </span>
                <span className="font-mono text-[11px]">
                  {pick(locale, 'Queued in "Today"', "Im Deck „Heute“")}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-medium">{card.front}</p>
              <p className="mt-1 text-xs opacity-90">
                {pick(locale, "Answer", "Antwort")}: {card.back}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Dual-Coding Interactive Diagram (Integrated directly below passage) */}
      <AnimatePresence initial={false}>
        {showModel && hasInteractiveModel && (
          <InteractiveModelCard passageId={chunk.id} />
        )}
      </AnimatePresence>

      {/* Mayer Structure View */}
      <AnimatePresence initial={false}>
        {showStructure && chunk.structureView && (
          <StructureViewCard view={chunk.structureView} />
        )}
      </AnimatePresence>

      {/* Embedded Inline Self-Check (flat --bg-subtle panel, no card-in-card, no left stripe) */}
      <AnimatePresence initial={false}>
        {showSelfTest && chunk.inlineRecall && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={MOTION_OPEN}
            className="mt-5 rounded-[8px] bg-[var(--bg-subtle)] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                {pick(locale, "Inline self-check", "Inline-Selbsttest")}
              </span>
              <button
                type="button"
                onClick={() => setShowInlineAnswer((prev) => !prev)}
                className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium sm:min-h-[40px]"
              >
                {showInlineAnswer ? (
                  <>
                    <EyeSlash size={15} weight="regular" />
                    <span>{pick(locale, "Hide answer", "Antwort verbergen")}</span>
                  </>
                ) : (
                  <>
                    <Eye size={15} weight="regular" />
                    <span>{pick(locale, "Check answer", "Antwort prüfen")}</span>
                  </>
                )}
              </button>
            </div>

            <div className="study-prose mt-2.5 text-base font-medium">
              <MathText text={chunk.inlineRecall.question} />
            </div>

            <AnimatePresence initial={false}>
              {showInlineAnswer && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={MOTION_OPEN}
                  className="mt-3 border-t border-[var(--border-subtle)] pt-3 text-sm leading-relaxed text-[var(--ink-secondary)]"
                >
                  <MathText text={chunk.inlineRecall.answer} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
