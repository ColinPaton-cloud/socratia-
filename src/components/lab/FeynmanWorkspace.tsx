"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  MessageSquareQuote,
  Send,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type {
  ConceptDefinition,
  Course,
  FeynmanEvaluationResult,
} from "@/types/learning";

interface FeynmanWorkspaceProps {
  course: Course;
  selectedConcept: ConceptDefinition;
}

export function FeynmanWorkspace({
  course,
  selectedConcept,
}: FeynmanWorkspaceProps) {
  const { locale, scrollToPassage } = useLearning();
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FeynmanEvaluationResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!explanation.trim() || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/feynman", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "feynman",
          conceptTitle: selectedConcept.title,
          submission: explanation,
          preferredPassageId: selectedConcept.passageId,
          chunks: course.chunks,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Auswertung fehlgeschlagen.");
        return;
      }
      setResult(data.result as FeynmanEvaluationResult);
    } catch {
      setError("Netzwerkfehler beim Prüfen deiner Feynman-Erklärung.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
          <MessageSquareQuote className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>
            {pick(
              locale,
              "Feynman Explanation Mode · Atomic JSON Rubric",
              "Feynman-Erklärmodus · Atomare JSON-Rubrik"
            )}
          </span>
        </div>
        <h2 className="mt-2 font-serif text-2xl font-medium text-[var(--text-primary)]">
          {pick(
            locale,
            `Explain "${selectedConcept.title}" freely in your own words`,
            `Erkläre „${selectedConcept.title}“ frei in eigenen Worten`
          )}
        </h2>
        <p className="mt-1.5 max-w-[62ch] text-sm text-[var(--text-secondary)]">
          {pick(
            locale,
            "Imagine teaching this concept to a peer without looking at the script. Socratia audits your explanation strictly against the script passages — zero flattery, followed by a sharp follow-up question.",
            "Stell dir vor, du erklärst dieses Konzept einer Kommilitonin ohne Skript vor dir. Socratia prüft deine Erklärung strikt gegen die Skript-Passagen — ohne Schmeichelei, mit präziser Rückfrage."
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <textarea
          rows={5}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder={pick(
            locale,
            `Explain the definition, causal mechanism, and a concrete implication of "${selectedConcept.title}"…`,
            `Erkläre Definition, Kausalmechanismus und eine typische Folge von „${selectedConcept.title}“…`
          )}
          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 font-serif text-base leading-relaxed text-[var(--text-primary)] placeholder:font-sans placeholder:text-sm placeholder:text-[var(--text-secondary)]"
        />

        {error && (
          <p className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--text-primary)]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
            {pick(
              locale,
              "Citation contract active · Unsupported topics trigger abstention",
              "Quellen-Vertrag aktiv · Unbelegte Themen lösen Abstention aus"
            )}
          </span>
          <button
            type="submit"
            disabled={loading || !explanation.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>
              {loading
                ? pick(locale, "Auditing against script…", "Prüfe gegen Skript…")
                : pick(locale, "Evaluate Explanation", "Erklärung prüfen")}
            </span>
          </button>
        </div>
      </form>

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_UI}
          className="mt-6 space-y-4 border-t border-[var(--border-hairline)] pt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge
              variant={result.abstained ? "warning" : "accent"}
              label={
                result.abstained
                  ? pick(
                      locale,
                      "Abstention · Not supported in script",
                      "Abstention · Nicht im Skript belegt"
                    )
                  : pick(
                      locale,
                      "Structured Rubric Evaluation",
                      "Strukturierte Rubrik-Auswertung"
                    )
              }
            />
            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
              {result.mode === "gemini" ? "Gemini JSON-Schema" : "Demo-Fallback"}
            </span>
          </div>

          {!result.abstained && (
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
                  <span>
                    {pick(locale, "Accurately Captured", "Korrekt erfasst")}
                  </span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {result.korrektErfasst.length === 0 ? (
                    <li>
                      {pick(
                        locale,
                        "No clearly verified points detected.",
                        "Keine eindeutig belegten Punkte erkannt."
                      )}
                    </li>
                  ) : (
                    result.korrektErfasst.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <CircleDot className="h-4 w-4 text-[var(--accent)]" />
                  <span>
                    {pick(
                      locale,
                      "Missing Causal Links",
                      "Fehlende Kausalglieder"
                    )}
                  </span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {result.fehlendeKausalglieder.length === 0 ? (
                    <li>
                      {pick(
                        locale,
                        "No major causal gaps identified.",
                        "Keine wesentlichen Lücken festgestellt."
                      )}
                    </li>
                  ) : (
                    result.fehlendeKausalglieder.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <AlertTriangle className="h-4 w-4 text-[var(--accent)]" />
                  <span>
                    {pick(locale, "Specific Misconceptions", "Konkrete Denkfehler")}
                  </span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {result.konkreteDenkfehler.length === 0 ? (
                    <li>
                      {pick(
                        locale,
                        "No direct contradictions to the script found.",
                        "Keine direkten Widersprüche zum Skript erkannt."
                      )}
                    </li>
                  ) : (
                    result.konkreteDenkfehler.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              {pick(
                locale,
                "Targeted Socratic Follow-Up",
                "Präzise sokratische Rückfrage"
              )}
            </p>
            <p className="mt-1.5 font-serif text-base italic text-[var(--text-primary)]">
              {result.praeziseRueckfrage}
            </p>

            {result.citations.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.citations.map((cit) => (
                  <button
                    key={cit.passageId}
                    type="button"
                    onClick={() => scrollToPassage(cit.passageId, course.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--highlight-border)] bg-[var(--highlight)]/70 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-primary)]"
                  >
                    <span>{cit.label}</span>
                    <ArrowUpRight className="h-2.5 w-2.5" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
