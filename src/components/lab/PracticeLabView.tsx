"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SPRING_FLUID } from "@/lib/motion";
import {
  BookOpen,
  Brain,
  ChatCenteredText,
  Flask,
  UploadSimple,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { createInitialBktState, selectScaffoldingMode } from "@/lib/bktModel";
import { pick } from "@/lib/i18n";
import { ScriptUploadModal } from "@/components/courses/ScriptUploadModal";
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
    loadDemoCourses,
    activeLabSubMode,
    setActiveLabSubMode,
  } = useLearning();

  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedConceptId, setSelectedConceptId] = useState<string>(
    activeCourse?.concepts[0]?.id ?? ""
  );
  const [manualOverride, setManualOverride] = useState<
    ScaffoldingMode | "auto"
  >("auto");

  useEffect(() => {
    if (!activeCourse) {
      setSelectedConceptId("");
      return;
    }
    if (!activeCourse.concepts.some((c) => c.id === selectedConceptId)) {
      setSelectedConceptId(activeCourse.concepts[0]?.id ?? "");
    }
  }, [activeCourse, selectedConceptId]);

  const courseBktStates = useMemo(() => {
    if (!activeCourse) return [];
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

  if (!activeCourse) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <section className="max-w-[66ch]">
          <h1 className="text-[1.563rem] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[1.953rem]">
            {pick(
              locale,
              "Import a script to start practicing",
              "Skript importieren, um im Übungslabor zu starten"
            )}
          </h1>
          <p className="mt-2.5 text-[1.0625rem] leading-[1.6] text-[var(--ink-secondary)]">
            {pick(
              locale,
              "Once a script is loaded, Socratia adapts between Worked Examples, Completion tasks, free transfer, and Feynman rubric checks based on your BKT mastery state.",
              "Sobald ein Skript geladen ist, passt sich das Übungslabor über das BKT-Wissensmodell an dein Vorwissen an (Worked Example, Completion, Transfer und Feynman-Rubrik)."
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
            >
              <UploadSimple size={16} weight="regular" />
              <span>{pick(locale, "Import script", "Skript importieren")}</span>
            </button>
            <button
              type="button"
              onClick={loadDemoCourses}
              className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
            >
              <BookOpen size={16} weight="regular" />
              <span>
                {pick(locale, "Load example courses", "Beispielkurse laden")}
              </span>
            </button>
          </div>
        </section>

        <ScriptUploadModal
          open={uploadOpen}
          initialMode="new"
          onClose={() => setUploadOpen(false)}
        />
      </div>
    );
  }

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
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="text-[1.563rem] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[1.953rem]">
            {pick(locale, "Practice Lab", "Übungslabor")}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {pick(
              locale,
              "Adaptive scaffolding driven by BKT P(known) and structured Feynman checks.",
              "Adaptives Scaffolding nach BKT P(known) und strukturierte Feynman-Prüfung."
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setInspectorOpen((prev) => !prev)}
          aria-expanded={inspectorOpen}
          className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-3.5 text-sm sm:min-h-[40px]"
        >
          <Brain
            size={16}
            weight={inspectorOpen ? "fill" : "regular"}
            className="text-[var(--accent-primary)]"
          />
          <span className="font-mono text-xs tabular-nums">
            BKT · {Math.round((selectedBkt?.pKnown ?? 0) * 100)}%
          </span>
        </button>
      </section>

      {/* Course Selector + Lab Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {localizedCourses.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => setActiveCourseId(course.id)}
              className={`pressable min-h-[44px] rounded-[6px] border px-3.5 text-sm font-medium sm:min-h-[40px] ${
                course.id === activeCourse.id
                  ? "border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                  : "border-[var(--border-subtle)] bg-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {course.title}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
          {(
            [
              {
                id: "scaffolding",
                label: pick(
                  locale,
                  "Adaptive scaffolding",
                  "Adaptives Scaffolding"
                ),
                icon: Flask,
              },
              {
                id: "feynman",
                label: pick(locale, "Feynman mode", "Feynman-Modus"),
                icon: ChatCenteredText,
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
                className={`pressable relative inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium sm:min-h-[40px] ${
                  active
                    ? "text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="lab-submode-pill"
                    transition={SPRING_FLUID}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[4px] bg-[var(--bg-surface)]"
                  />
                )}
                <Icon
                  size={15}
                  weight={active ? "fill" : "regular"}
                  className={`relative z-10 ${active ? "text-[var(--accent-primary)]" : ""}`}
                />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inspectable BKT Drawer */}
      <AnimatePresence initial={false}>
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
          onReversibleStepBack={(targetMode) => setManualOverride(targetMode)}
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
