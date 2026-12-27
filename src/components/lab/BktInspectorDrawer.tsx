"use client";

import React from "react";
import { motion } from "framer-motion";
import { Brain, CheckCircle2, Info, Lock } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import {
  getScaffoldingModeLabel,
  selectScaffoldingMode,
} from "@/lib/bktModel";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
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
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={SPRING_UI}
      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            <Brain className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>
              {pick(
                locale,
                "Inspectable BKT Knowledge Model (outside the LLM)",
                "Inspektierbares BKT-Wissensmodell (außerhalb des LLM)"
              )}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {locale === "en" ? (
              <>
                P(known) is updated exclusively by{" "}
                <strong className="font-medium text-[var(--text-primary)]">
                  unassisted first attempts
                </strong>
                . Hints or AI assistance never trigger a mastery update.
              </>
            ) : (
              <>
                P(known) wird ausschließlich durch{" "}
                <strong className="font-medium text-[var(--text-primary)]">
                  unassistierte Erstversuche
                </strong>{" "}
                aktualisiert. Hinweise oder KI-Hilfe lösen niemals ein Update
                aus.
              </>
            )}
          </p>
        </div>

        {/* Manual Test Override for Scaffolding Modes */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
            {pick(locale, "Test Override:", "Test-Modus:")}
          </span>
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
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                manualModeOverride === opt.id
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Per-Concept P(known) Cards */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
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
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                isSelected
                  ? "border-[var(--accent)] bg-[var(--bg-canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 hover:border-[var(--text-secondary)]/50"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {c.conceptTitle}
                </span>
                {c.mastered ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                ) : (
                  <span className="font-mono text-xs font-medium text-[var(--text-primary)]">
                    {pct}%
                  </span>
                )}
              </div>

      {/* Precision BKT Mastery Track with 40% (Completion) & 75% (Transfer) Threshold Ticks */}
      <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-[2px] bg-[var(--border-hairline)]">
        <div
          className="h-full bg-[var(--accent)] transition-all"
          style={{ width: `${pct}%` }}
        />
        <span
          aria-hidden="true"
          title="40% Completion threshold"
          className="absolute bottom-0 top-0 left-[40%] w-[1px] bg-[var(--bg-canvas)]/80"
        />
        <span
          aria-hidden="true"
          title="75% Transfer threshold"
          className="absolute bottom-0 top-0 left-[75%] w-[1px] bg-[var(--bg-canvas)]/80"
        />
      </div>

              <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-secondary)]">
                <span>{modeMeta.badge}</span>
                <span>
                  {c.mastered
                    ? pick(locale, "Mastered", "Gemeistert")
                    : `P=${c.pKnown.toFixed(2)}`}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Parameter & Audit Log for Selected Concept */}
      {selected && (
        <div className="mt-4 grid gap-4 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--text-primary)]">
              <Info className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {pick(locale, "BKT Parameters", "BKT-Parameter")} ·{" "}
                {selected.conceptTitle}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
              <span>P(known): {selected.pKnown.toFixed(3)}</span>
              <span>P(init): {selected.pInit.toFixed(2)}</span>
              <span>P(transit): {selected.pTransit.toFixed(2)}</span>
              <span>
                P(slip) / P(guess): {selected.pSlip} / {selected.pGuess}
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
                    "Mastery erst durch unassistierten No-AI Erstversuch"
                  )}
                />
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--text-primary)]">
              <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {pick(
                  locale,
                  "Recent BKT Audit Log",
                  "Letzte BKT-Audit-Einträge"
                )}
              </span>
            </div>
            {selected.history.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                {pick(
                  locale,
                  "No observations logged yet. Submit an unassisted attempt in the Lab or No-AI Exam Check.",
                  "Noch keine Beobachtungen protokolliert. Starte einen unassistierten Versuch im Labor oder Prüfungs-Check."
                )}
              </p>
            ) : (
              <ul className="max-h-24 space-y-1 overflow-y-auto text-[11px]">
                {selected.history.slice(0, 4).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 font-mono"
                  >
                    <span className="truncate text-[var(--text-primary)]">
                      {entry.applied
                        ? `${entry.source}: ${entry.previousPKnown.toFixed(2)} → ${entry.newPKnown.toFixed(2)}`
                        : pick(
                            locale,
                            `Skipped (${entry.skippedReason})`,
                            `Übersprungen (${entry.skippedReason})`
                          )}
                    </span>
                    <span className="shrink-0 text-[var(--text-secondary)]">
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
