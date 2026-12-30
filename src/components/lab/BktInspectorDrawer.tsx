"use client";

import React from "react";
import { motion } from "framer-motion";
import { Brain, CheckCircle, Info, LockSimple } from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import {
  getScaffoldingModeLabel,
  selectScaffoldingMode,
} from "@/lib/bktModel";
import { pick } from "@/lib/i18n";
import { MOTION_OPEN } from "@/lib/motion";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { BktConceptState, ScaffoldingMode } from "@/types/learning";

interface BktInspectorDrawerProps {
  concepts: BktConceptState[];
  selectedConceptId: string;
  onSelectConcept: (conceptId: string) => void;
  manualModeOverride: ScaffoldingMode | "auto";
  onChangeManualOverride: (mode: ScaffoldingMode | "auto") => void;
}

export function BktInspectorDrawer({
  concepts,
  selectedConceptId,
  onSelectConcept,
  manualModeOverride,
  onChangeManualOverride,
}: BktInspectorDrawerProps) {
  const { locale } = useLearning();
  const selected =
    concepts.find((c) => c.conceptId === selectedConceptId) ?? concepts[0];

  return (
    <motion.section
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={MOTION_OPEN}
      className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
            <Brain size={17} weight="regular" className="text-[var(--accent-primary)]" />
            <span>
              {pick(
                locale,
                "Inspectable BKT knowledge model (outside the LLM)",
                "Inspektierbares BKT-Wissensmodell (außerhalb des LLM)"
              )}
            </span>
          </div>
          <p className="mt-1 max-w-[60ch] text-xs leading-relaxed text-[var(--ink-secondary)]">
            {pick(
              locale,
              "P(known) updates exclusively on unassisted first attempts. Hints or AI support never change mastery.",
              "P(known) aktualisiert sich ausschließlich durch unassistierte Erstversuche. Hinweise oder KI-Hilfe lösen niemals ein Update aus."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "auto", label: "Auto (BKT)" },
              { id: "worked_example", label: "Worked Example" },
              { id: "completion", label: "Completion" },
              { id: "transfer", label: "Transfer" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeManualOverride(opt.id)}
              className={`pressable min-h-[44px] rounded-[4px] border px-2.5 font-mono text-xs sm:min-h-[40px] ${
                manualModeOverride === opt.id
                  ? "border-[var(--accent-primary)] bg-[var(--accent-btn-bg)] font-medium text-[var(--accent-on)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Concept List (flat divided list, no 3-col nested cards) */}
      <div className="mt-4 divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
        {concepts.map((c) => {
          const pct = Math.round(c.pKnown * 100);
          const autoMode = selectScaffoldingMode(c.pKnown);
          const modeMeta = getScaffoldingModeLabel(autoMode, locale);
          const isSelected = c.conceptId === selected?.conceptId;

          return (
            <button
              key={c.conceptId}
              type="button"
              onClick={() => onSelectConcept(c.conceptId)}
              className={`pressable flex min-h-[56px] w-full flex-col gap-2 px-3 py-3 text-left ${
                isSelected ? "bg-[var(--bg-subtle)]" : "hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {c.mastered && (
                    <CheckCircle
                      size={16}
                      weight="fill"
                      className="shrink-0 text-[var(--feedback-ok)]"
                    />
                  )}
                  <span className="text-sm font-medium text-[var(--ink-primary)]">
                    {c.conceptTitle}
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                  <span>{modeMeta.badge}</span>
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {pct}%
                  </span>
                </div>
              </div>

              <div className="relative h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--border-subtle)]">
                <div
                  className="h-full w-full origin-left bg-[var(--accent-primary)] transition-transform duration-150"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, c.pKnown))})` }}
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-[40%] top-0 w-[1px] bg-[var(--bg-surface)]"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-[75%] top-0 w-[1px] bg-[var(--bg-surface)]"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Concept Parameters & Audit Log */}
      {selected && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
              <Info size={15} weight="regular" className="text-[var(--accent-primary)]" />
              <span>
                {pick(locale, "BKT parameters", "BKT-Parameter")} ·{" "}
                {selected.conceptTitle}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
              <span>P(known): {selected.pKnown.toFixed(3)}</span>
              <span>P(init): {selected.pInit.toFixed(2)}</span>
              <span>P(transit): {selected.pTransit.toFixed(2)}</span>
              <span>
                Slip / Guess: {selected.pSlip} / {selected.pGuess}
              </span>
            </div>
            <div className="pt-1">
              {selected.mastered ? (
                <StatusBadge
                  variant="mastered"
                  label={pick(
                    locale,
                    "Mastered (No-AI first attempt verified)",
                    "Gemeistert (No-AI Erstversuch bestätigt)"
                  )}
                />
              ) : (
                <StatusBadge
                  variant="locked"
                  label={pick(
                    locale,
                    "Mastery requires unassisted No-AI first attempt",
                    "Mastery erst durch unassistierten No-AI-Erstversuch"
                  )}
                />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
              <LockSimple size={15} weight="regular" className="text-[var(--accent-primary)]" />
              <span>
                {pick(locale, "Recent BKT audit log", "Letzte BKT-Audit-Einträge")}
              </span>
            </div>
            {selected.history.length === 0 ? (
              <p className="text-xs text-[var(--ink-secondary)]">
                {pick(
                  locale,
                  "No observations logged yet. Submit an unassisted attempt in the Lab or Exam Check.",
                  "Noch keine Beobachtungen protokolliert. Starte einen unassistierten Versuch im Labor oder Prüfungs-Check."
                )}
              </p>
            ) : (
              <ul className="max-h-24 space-y-1 overflow-y-auto text-xs">
                {selected.history.slice(0, 4).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 rounded-[4px] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono tabular-nums"
                  >
                    <span className="truncate text-[var(--ink-primary)]">
                      {entry.applied
                        ? `${entry.source}: ${entry.previousPKnown.toFixed(2)} -> ${entry.newPKnown.toFixed(2)}`
                        : pick(
                            locale,
                            `Skipped (${entry.skippedReason})`,
                            `Übersprungen (${entry.skippedReason})`
                          )}
                    </span>
                    <span className="shrink-0 text-[var(--ink-secondary)]">
                      {entry.correct
                        ? pick(locale, "correct", "korrekt")
                        : pick(locale, "incorrect", "fehlerhaft")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </motion.section>
  );
}
