"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookmarkPlus,
  Check,
  Eye,
  EyeOff,
  GitBranch,
  HelpCircle,
  Highlighter,
  MessageSquarePlus,
  Sliders,
  Sparkles,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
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
  const [showModel, setShowModel] = useState(false);
  const [showSelfTest, setShowSelfTest] = useState(false);
  const [showInlineAnswer, setShowInlineAnswer] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const hasInteractiveModel =
    chunk.id === "mikro-p2" || chunk.id === "mikro-p3";

  // Highlight-to-FSRS-card state with layoutId shared-element morphing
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
        `Explain in the context of "${chunk.conceptTitle}": What does this highlighted passage mean and what consequence follows?`,
        `Erkläre im Kontext von „${chunk.conceptTitle}“: Was bedeutet die markierte Passage und welche Folge hat sie?`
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

  const morphLayoutId = `highlight-to-card-${chunk.id}`;

  return (
    <motion.article
      id={`passage-${chunk.id}`}
      animate={
        isHighlighted
          ? { scale: [1, 1.006, 1] }
          : { scale: 1 }
      }
      transition={SPRING_UI}
      className={`atelier-sheet relative overflow-hidden rounded-xl border border-l-2 p-6 transition-colors sm:p-8 ${
        isHighlighted
          ? "border-[var(--highlight-border)] border-l-[var(--accent)] bg-[var(--highlight)]/35"
          : "border-[var(--border-hairline)] border-l-[var(--border-strong)] bg-[var(--bg-surface)]"
      }`}
    >
      {/* Animated citation bookmark bar on Tutor/Exam jump */}
      <AnimatePresence>
        {isHighlighted && (
          <motion.span
            aria-hidden="true"
            initial={{ scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            exit={{ scaleY: 0, opacity: 0 }}
            transition={SPRING_UI}
            style={{ transformOrigin: "top" }}
            className="pointer-events-none absolute bottom-0 left-0 top-0 w-[3px] bg-[var(--accent)]"
          />
        )}
      </AnimatePresence>
      {/* Minimal Section Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2.5 font-mono text-[11px] text-[var(--text-muted)]">
          <span className="font-semibold tabular-nums text-[var(--accent)]">
            § 0{chunk.order}
          </span>
          <span>·</span>
          <span>{chunk.sectionLabel}</span>
        </div>

        <button
          type="button"
          onClick={() => onAskTutorAboutChunk(chunk)}
          className="inline-flex items-center gap-1.5 rounded-[5px] px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
        >
          <MessageSquarePlus className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>{pick(locale, "Ask Tutor", "Im Tutor üben")}</span>
        </button>
      </header>

      {/* Chunk Heading & Warm-Paper Prose (strictly 55ch-68ch, 18px, 1.6/1.79 leading) */}
      <div className="mt-1" onMouseUp={handleTextSelection}>
        <h3 className="font-serif text-2xl font-medium tracking-tight text-[var(--text-primary)]">
          {chunk.heading}
        </h3>

        <div className="editorial-prose mt-4">
          <MathText text={chunk.content} />
        </div>
      </div>

      {/* Quiet Progressive-Disclosure Action Bar */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-4">
        {hasInteractiveModel && (
          <button
            type="button"
            onClick={() => setShowModel((prev) => !prev)}
            aria-expanded={showModel}
            className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              showModel
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]"
            }`}
          >
            <Sliders className="h-3 w-3 text-[var(--accent)]" />
            <span>
              {pick(locale, "Interactive Model", "Interaktives Modell")}
            </span>
          </button>
        )}

        {chunk.inlineRecall && (
          <button
            type="button"
            onClick={() => setShowSelfTest((prev) => !prev)}
            aria-expanded={showSelfTest}
            className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              showSelfTest
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            }`}
          >
            <HelpCircle className="h-3 w-3" />
            <span>{pick(locale, "Self-Test", "Selbsttest")}</span>
          </button>
        )}

        {chunk.structureView && (
          <button
            type="button"
            onClick={() => setShowStructure((prev) => !prev)}
            aria-expanded={showStructure}
            className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              showStructure
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            }`}
          >
            <GitBranch className="h-3 w-3" />
            <span>{pick(locale, "Structure", "Struktur")}</span>
          </button>
        )}

        {chunk.keyTerms.length > 0 && (
          <button
            type="button"
            onClick={() => setShowTerms((prev) => !prev)}
            aria-expanded={showTerms}
            className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              showTerms
                ? "border-[var(--highlight-border)] bg-[var(--highlight)] text-[var(--text-primary)]"
                : "border-transparent px-2 text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
            }`}
          >
            <Highlighter className="h-3 w-3" />
            <span>
              {pick(
                locale,
                `Key Terms (${chunk.keyTerms.length})`,
                `Begriffe (${chunk.keyTerms.length})`
              )}
            </span>
          </button>
        )}
      </div>

      {/* Expandable Key Terms Strip */}
      <AnimatePresence>
        {showTerms && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_UI}
            className="mt-3 flex flex-wrap items-center gap-1.5"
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
                  "Anchor as context-bound FSRS recall card",
                  "Als kontextverankerte FSRS-Abrufkarte anlegen"
                )}
                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--highlight-border)] hover:bg-[var(--highlight)] hover:text-[var(--text-primary)]"
              >
                <Highlighter className="h-3 w-3 text-[var(--accent)]" />
                <span>{term}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Highlight Pill morphing into Context-Anchored FSRS Card via layoutId */}
      <AnimatePresence mode="wait">
        {selectedExcerpt && !composerOpen && (
          <motion.div
            key="highlight-pill"
            layoutId={morphLayoutId}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={SPRING_UI}
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--highlight-border)] bg-[var(--highlight)] px-4 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                {pick(
                  locale,
                  "Highlighted passage (no passive highlighting)",
                  "Markierte Textstelle (kein passives Highlight)"
                )}
              </p>
              <p className="truncate font-serif text-sm italic text-[var(--text-primary)]">
                „{selectedExcerpt}“
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedExcerpt(null)}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {pick(locale, "Dismiss", "Verwerfen")}
              </button>
              <button
                type="button"
                onClick={() => openHighlightComposer(selectedExcerpt)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>
                  {pick(
                    locale,
                    "Turn into Recall Card",
                    "In Abrufkarte umwandeln"
                  )}
                </span>
              </button>
            </div>
          </motion.div>
        )}

        {composerOpen && (
          <motion.form
            key="highlight-composer"
            layoutId={morphLayoutId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={SPRING_UI}
            onSubmit={handleCreateAnchoredCard}
            className="mt-4 space-y-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-canvas)] p-4"
          >
            <div className="flex items-center justify-between">
              <StatusBadge
                variant="highlight"
                label={pick(
                  locale,
                  `Context-Anchored FSRS Card · ${chunk.sectionLabel}`,
                  `Kontextverankerte FSRS-Karte · ${chunk.sectionLabel}`
                )}
              />
              <button
                type="button"
                onClick={() => {
                  setComposerOpen(false);
                  setSelectedExcerpt(null);
                }}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {pick(locale, "Cancel", "Abbrechen")}
              </button>
            </div>

            {selectedExcerpt && (
              <p className="rounded-lg bg-[var(--highlight)]/65 px-3 py-1.5 font-serif text-xs italic text-[var(--text-primary)]">
                „{selectedExcerpt}“
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)]">
                {pick(locale, "Recall prompt (Front)", "Abruffrage (Vorderseite)")}
              </label>
              <input
                type="text"
                value={cardFront}
                onChange={(e) => setCardFront(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)]">
                {pick(locale, "Expected answer (Back)", "Erwartete Antwort (Rückseite)")}
              </label>
              <textarea
                rows={2}
                value={cardBack}
                onChange={(e) => setCardBack(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>
                  {pick(
                    locale,
                    "Anchor in FSRS Deck",
                    "Im FSRS-Deck verankern"
                  )}
                </span>
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Context-anchored FSRS cards created directly under this paragraph */}
      {anchoredCards.length > 0 && (
        <div className="mt-4 space-y-2">
          {anchoredCards.map((card) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_UI}
              className="rounded-xl border border-[var(--highlight-border)] bg-[var(--highlight)]/30 px-4 py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--text-primary)]">
                  <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                  <span>
                    {pick(
                      locale,
                      "Anchored FSRS Recall Card",
                      "Verankerte FSRS-Abrufkarte"
                    )}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    'Scheduled in "Today"',
                    "Im Deck „Heute“ eingeplant"
                  )}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
                {card.front}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {pick(locale, "Answer", "Antwort")}: {card.back}
              </p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Toggleable Structure View (Mayer's Knowledge Structures) */}
      <AnimatePresence>
        {showStructure && chunk.structureView && (
          <StructureViewCard view={chunk.structureView} />
        )}
      </AnimatePresence>

      {/* Dual-Coding Interactive SVG Models (expand on demand for calm reading) */}
      <AnimatePresence>
        {showModel && hasInteractiveModel && (
          <InteractiveModelCard passageId={chunk.id} />
        )}
      </AnimatePresence>

      {/* Embedded Inline Recall Card (expands cleanly on demand) */}
      <AnimatePresence>
        {showSelfTest && chunk.inlineRecall && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_UI}
            className="mt-5 rounded-[6px] border border-[var(--border-hairline)] border-l-2 border-l-[var(--accent)] bg-[var(--bg-canvas)] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {pick(locale, "Inline Self-Test", "Inline-Selbsttest")}
              </span>
              <button
                type="button"
                onClick={() => setShowInlineAnswer((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
              >
                {showInlineAnswer ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>{pick(locale, "Hide", "Verbergen")}</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>{pick(locale, "Check Answer", "Antwort prüfen")}</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-2.5 font-serif text-[16px] leading-relaxed text-[var(--text-primary)]">
              <MathText text={chunk.inlineRecall.question} />
            </div>

            <AnimatePresence>
              {showInlineAnswer && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={SPRING_UI}
                  className="mt-3 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-sm leading-relaxed text-[var(--text-secondary)]"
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
