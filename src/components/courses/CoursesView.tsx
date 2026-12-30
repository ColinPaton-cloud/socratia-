"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  FileText,
  SidebarSimple,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { MOTION_OPEN } from "@/lib/motion";
import { ScriptChunkCard } from "./ScriptChunkCard";
import { ScriptUploadModal } from "./ScriptUploadModal";
import { SocraticTutorPanel } from "./SocraticTutorPanel";
import type { ScriptChunk } from "@/types/learning";

export function CoursesView() {
  const {
    locale,
    localizedCourses,
    activeCourse,
    setActiveCourseId,
    deleteCourse,
    loadDemoCourses,
    highlightedPassageId,
    studySession,
  } = useLearning();

  const [tutorOpen, setTutorOpen] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadInitialMode, setUploadInitialMode] = useState<"new" | "append">(
    "new"
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    activeCourse?.tasks[0]?.id ?? ""
  );

  useEffect(() => {
    if (!activeCourse) {
      setSelectedTaskId("");
      return;
    }
    if (!activeCourse.tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(activeCourse.tasks[0]?.id ?? "");
    }
  }, [activeCourse, selectedTaskId]);

  useEffect(() => {
    if (!highlightedPassageId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`passage-${highlightedPassageId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [highlightedPassageId, activeCourse?.id]);

  if (!activeCourse) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <section className="max-w-[66ch]">
          <h1 className="apple-display text-[1.75rem] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[2.125rem]">
            {pick(locale, "No scripts loaded yet", "Noch keine Skripte geladen")}
          </h1>
          <p className="mt-2.5 text-[1.0625rem] leading-[1.6] text-[var(--ink-secondary)]">
            {pick(
              locale,
              "Import lecture PDFs, Markdown, or text notes to read alongside the Socratic Tutor, inline recall checks, and structure views.",
              "Importiere Vorlesungs-PDFs, Markdown oder Notizen, um sie direkt neben dem Sokratischen Tutor, Inline-Abrufkarten und Struktur-Ansichten durchzuarbeiten."
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setUploadInitialMode("new");
                setUploadOpen(true);
              }}
              className="btn-accent pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-medium sm:min-h-[40px]"
            >
              <UploadSimple size={16} weight="regular" />
              <span>
                {pick(locale, "Import script", "Skript importieren")}
              </span>
            </button>
            <button
              type="button"
              onClick={loadDemoCourses}
              className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-medium sm:min-h-[40px]"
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

  const activeTask =
    activeCourse.tasks.find((t) => t.id === selectedTaskId) ??
    activeCourse.tasks[0];

  const handleAskTutorAboutChunk = (chunk: ScriptChunk) => {
    const matchingTask = activeCourse.tasks.find(
      (t) => t.passageId === chunk.id || t.conceptId === chunk.conceptId
    );
    if (matchingTask) {
      setSelectedTaskId(matchingTask.id);
    }
    setTutorOpen(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Course Switcher & Controls Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {localizedCourses.map((course) => {
            const active = course.id === activeCourse.id;
            return (
              <div
                key={course.id}
                className={`inline-flex items-center rounded-[14px] border ${
                  active
                    ? "apple-surface-quiet border-[var(--accent-primary)] text-[var(--ink-primary)]"
                    : "border-[var(--border-subtle)] bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveCourseId(course.id)}
                  className="pressable min-h-[44px] px-3.5 py-1.5 text-left sm:min-h-[40px]"
                >
                  <div className="text-sm font-medium">{course.title}</div>
                  <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
                    {course.profile === "quantitative"
                      ? pick(locale, "Quantitative · STEM", "Quantitativ · MINT")
                      : pick(
                          locale,
                          "Argumentative · Text",
                          "Text & Argumentation"
                        )}
                  </div>
                </button>
                <button
                  type="button"
                  title={pick(locale, "Delete course", "Kurs löschen")}
                  aria-label={pick(
                    locale,
                    `Delete course ${course.title}`,
                    `Kurs ${course.title} löschen`
                  )}
                  onClick={() => deleteCourse(course.id)}
                  className="pressable mr-1.5 inline-flex min-h-[44px] min-w-[40px] items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--feedback-warn)] sm:min-h-[40px]"
                >
                  <Trash size={15} weight="regular" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUploadInitialMode("append");
              setUploadOpen(true);
            }}
            className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm sm:min-h-[40px]"
          >
            <UploadSimple size={15} weight="regular" />
            <span>{pick(locale, "Import script", "Skript importieren")}</span>
          </button>

          <button
            type="button"
            onClick={() => setTutorOpen((prev) => !prev)}
            aria-expanded={tutorOpen}
            className="btn-secondary pressable inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm sm:min-h-[40px]"
          >
            <SidebarSimple
              size={16}
              weight={tutorOpen ? "fill" : "regular"}
              className={tutorOpen ? "text-[var(--accent-primary)]" : ""}
            />
            <span>
              {tutorOpen
                ? pick(locale, "Hide tutor", "Tutor ausblenden")
                : pick(locale, "Show tutor", "Tutor einblenden")}
            </span>
          </button>
        </div>
      </div>

      {/* Split-View: Left Script (~60%) | 1px Hairline Divider | Right Collapsible Tutor (~40%) */}
      <div
        className={`grid gap-8 ${
          tutorOpen ? "lg:grid-cols-12" : "lg:grid-cols-1"
        }`}
      >
        <section
          className={
            tutorOpen
              ? "min-w-0 lg:col-span-7"
              : "mx-auto w-full max-w-[66ch]"
          }
        >
          <header className="border-b border-[var(--border-subtle)] pb-5">
            <h1 className="apple-display text-[1.75rem] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[2.125rem]">
              {activeCourse.title}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              {activeCourse.subtitle} · {activeCourse.semester}
            </p>
            {activeCourse.sourceFiles && activeCourse.sourceFiles.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {activeCourse.sourceFiles.map((fileName) => (
                  <span
                    key={fileName}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-xs text-[var(--ink-secondary)]"
                  >
                    <FileText size={13} weight="regular" />
                    <span className="break-all">{fileName}</span>
                  </span>
                ))}
              </div>
            )}
          </header>

          <div className="divide-y divide-[var(--border-subtle)]">
            {activeCourse.chunks.map((chunk) => (
              <ScriptChunkCard
                key={chunk.id}
                course={activeCourse}
                chunk={chunk}
                isHighlighted={highlightedPassageId === chunk.id}
                onAskTutorAboutChunk={handleAskTutorAboutChunk}
              />
            ))}
          </div>
        </section>

        <AnimatePresence initial={false}>
          {tutorOpen && activeTask && (
            <motion.div
              key="tutor-column"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={MOTION_OPEN}
              className="min-w-0 border-t border-[var(--border-subtle)] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0"
            >
              <div
                className={
                  studySession?.active
                    ? "lg:sticky lg:top-28 lg:h-[calc(100vh-8rem)]"
                    : "lg:sticky lg:top-16 lg:h-[calc(100vh-5.5rem)]"
                }
              >
                <SocraticTutorPanel
                  course={activeCourse}
                  activeTask={activeTask}
                  onSelectTask={setSelectedTaskId}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ScriptUploadModal
        open={uploadOpen}
        initialMode={uploadInitialMode}
        onClose={() => setUploadOpen(false)}
      />
    </div>
  );
}
