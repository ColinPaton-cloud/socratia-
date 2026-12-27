"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Brain, FlaskConical, MessageSquareQuote } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { createInitialBktState, selectScaffoldingMode } from "@/lib/bktModel";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import { BktInspectorDrawer } from "./BktInspectorDrawer";
import { AdaptiveTaskWorkspace } from "./AdaptiveTaskWorkspace";
import { FeynmanWorkspace } from "./FeynmanWorkspace";
import type { ScaffoldingMode } from "@/types/learning";

export function PracticeLabView() {
  const {
    locale,
    localizedCourses,
    localizedBktStates,
    activeCourse,
    setActiveCourseId,
    activeLabSubMode,
    setActiveLabSubMode,
  } = useLearning();

  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [selectedConceptId, setSelectedConceptId] = useState<string>(
    activeCourse.concepts[0]?.id ?? ""
  );
  const [manualOverride, setManualOverride] = useState<ScaffoldingMode | "auto">(
    "auto"
  );

  useEffect(() => {
    if (!activeCourse.concepts.some((c) => c.id === selectedConceptId)) {
      setSelectedConceptId(activeCourse.concepts[0]?.id ?? "");
    }
  }, [activeCourse, selectedConceptId]);

  const courseBktStates = useMemo(() => {
    return activeCourse.concepts.map(
      (c) =>
        localizedBktStates[c.id] ??
        createInitialBktState({
          conceptId: c.id,
          courseId: activeCourse.id,
          conceptTitle: c.title,
        })
    );
  }, [activeCourse, localizedBktStates]);

  const selectedConcept =
    activeCourse.concepts.find((c) => c.id === selectedConceptId) ??
    activeCourse.concepts[0];

  const selectedBkt =
    courseBktStates.find((b) => b.conceptId === selectedConcept?.id) ??
    courseBktStates[0];

  const activeTask =
    activeCourse.tasks.find((t) => t.conceptId === selectedConcept?.id) ??
    activeCourse.tasks[0];

  const computedMode = selectedBkt
    ? selectScaffoldingMode(selectedBkt.pKnown)
    : "worked_example";
  const effectiveMode: ScaffoldingMode =
    manualOverride === "auto" ? computedMode : manualOverride;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      {/* Editorial Monograph Masthead */}
      <section className="folio-rule pt-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
              <span className="accent-rule" />
              <span>
                {pick(
                  locale,
                  "Folio 03 · Adaptive Scaffolding, Fading & Feynman Mode",
                  "Folio 03 · Adaptives Scaffolding, Fading & Feynman-Modus"
                )}
              </span>
            </div>
            <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-[44px] sm:leading-[1.08]">
              {locale === "en" ? (
                <>
                  Practice <em className="font-normal italic text-[var(--accent)]">Lab</em>
                </>
              ) : (
                <>
                  Übungs<em className="font-normal italic text-[var(--accent)]">labor</em>
                </>
              )}
            </h1>
            <p className="mt-2.5 max-w-[60ch] text-sm text-[var(--text-secondary)]">
              {pick(
                locale,
                "The inspectable BKT knowledge model adapts task support automatically to your prior mastery — from Worked Examples to free Transfer problems.",
                "Das BKT-Wissensmodell passt die Aufgabenunterstützung automatisch an dein Vorwissen an — vom Worked Example bis zur freien Transferaufgabe."
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setInspectorOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <Brain className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>
              {inspectorOpen
                ? pick(locale, "Hide BKT Inspector", "BKT-Inspektor ausblenden")
                : pick(locale, "Open BKT Inspector", "BKT-Inspektor öffnen")}
            </span>
          </button>
        </div>
      </section>

      {/* Course Selector + Lab Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {localizedCourses.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => setActiveCourseId(course.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                course.id === activeCourse.id
                  ? "border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {course.title}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
          {(
            [
              {
                id: "scaffolding",
                label: pick(
                  locale,
                  "Adaptive Scaffolding",
                  "Adaptives Scaffolding"
                ),
                icon: FlaskConical,
              },
              {
                id: "feynman",
                label: pick(locale, "Feynman Mode", "Feynman-Erklärmodus"),
                icon: MessageSquareQuote,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeLabSubMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveLabSubMode(tab.id)}
                className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="lab-submode-indicator"
                    transition={SPRING_UI}
                    className="absolute inset-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Transparent BKT Inspector Drawer */}
      <AnimatePresence>
        {inspectorOpen && (
          <BktInspectorDrawer
            concepts={courseBktStates}
            selectedConceptId={selectedConcept?.id ?? ""}
            onSelectConcept={setSelectedConceptId}
            manualModeOverride={manualOverride}
            onChangeManualOverride={setManualOverride}
          />
        )}
      </AnimatePresence>

      {/* Main Lab Workspace */}
      {activeLabSubMode === "scaffolding" && activeTask && selectedBkt ? (
        <AdaptiveTaskWorkspace
          course={activeCourse}
          task={activeTask}
          bktState={selectedBkt}
          activeMode={effectiveMode}
          isManualOverride={manualOverride !== "auto"}
        />
      ) : (
        selectedConcept && (
          <FeynmanWorkspace
            course={activeCourse}
            selectedConcept={selectedConcept}
          />
        )
      )}
    </div>
  );
}
