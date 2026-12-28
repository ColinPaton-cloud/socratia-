"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Brain,
  FlaskConical,
  MessageSquareQuote,
  Upload,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { createInitialBktState, selectScaffoldingMode } from "@/lib/bktModel";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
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
  const [manualOverride, setManualOverride] = useState<ScaffoldingMode | "auto">(
    "auto"
  );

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
      <div className="mx-auto flex min-h-[calc(100vh-11rem)] max-w-xl flex-col justify-center px-4 py-10 sm:px-6">
        <section className="atelier-sheet rounded-2xl p-8 text-center sm:p-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
            {pick(locale, "Practice Lab · Scaffolding & Feynman", "Übungslabor · Scaffolding & Feynman")}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {pick(
              locale,
              "Add a script to start practicing",
              "Importiere ein Skript zum Üben"
            )}
          </h1>
          <p className="mx-auto mt-2.5 max-w-[44ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            {pick(
              locale,
              "Once a script is loaded, Socratia adapts between Worked Examples, Completion tasks, and Feynman checks grounded in your material.",
              "Sobald ein Skript geladen ist, passt sich Socratia zwischen Worked Examples, Lücken-Übungen und Feynman-Checks an dein Vorwissen an."
            )}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{pick(locale, "Import Script", "Skript importieren")}</span>
            </button>
            <button
              type="button"
              onClick={loadDemoCourses}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {pick(locale, "Load Example Courses", "Beispielkurse laden")}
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
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      {/* Calm, Focused Header */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {pick(locale, "03 · Practice Lab", "03 · Übungslabor")}
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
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
        </div>

        <button
          type="button"
          onClick={() => setInspectorOpen((prev) => !prev)}
          aria-expanded={inspectorOpen}
          className="inline-flex items-center gap-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
        >
          <Brain className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="tabular-nums">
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
