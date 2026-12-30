"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  BookOpen,
  FileText,
  PanelRightClose,
  PanelRightOpen,
  Trash2,
  Upload,
} from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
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
  } = useLearning();

  const [tutorOpen, setTutorOpen] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadInitialMode, setUploadInitialMode] = useState<"new" | "append">(
    "new"
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    activeCourse?.tasks[0]?.id ?? ""
  );

  const { scrollYProgress } = useScroll();
  const smoothReadingProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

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
      <div className="mx-auto flex min-h-[calc(100vh-11rem)] max-w-xl flex-col justify-center px-4 py-10 sm:px-6">
        <section className="atelier-sheet rounded-2xl p-8 text-center sm:p-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
            {pick(locale, "Scripts & Socratic Tutor", "Skripte & Sokratischer Tutor")}
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {pick(locale, "Your reading desk is empty", "Dein Lesetisch ist noch leer")}
          </h1>
          <p className="mx-auto mt-2.5 max-w-[44ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            {pick(
              locale,
              "Import lecture PDFs, Markdown, or notes to read side-by-side with the Socratic Tutor, inline recall cards, and structure views.",
              "Importiere Vorlesungs-PDFs, Markdown oder Notizen — zum ruhigen Durcharbeiten mit Sokratischem Tutor, Abrufkarten und Struktur-Blick."
            )}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setUploadInitialMode("new");
                setUploadOpen(true);
              }}
              className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                {pick(locale, "Import Your First Script", "Erstes Skript importieren")}
              </span>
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Whisper-thin spring-smoothed reading progress thread (GPU scaleX only) */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothReadingProgress, transformOrigin: "left" }}
        className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2px] bg-[var(--accent)]/85"
      />
      {/* Editorial Monograph Course Ribbon */}
      <div className="folio-rule mb-8 flex flex-wrap items-center justify-between gap-4 pt-5">
        <div className="flex flex-wrap items-center gap-2">
          {localizedCourses.map((course) => {
            const active = course.id === activeCourse.id;
            return (
              <div
                key={course.id}
                className={`flex items-center gap-1 rounded-[6px] border transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    : "border-[var(--border-hairline)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveCourseId(course.id)}
                  className="px-3.5 py-2 text-left"
                >
                  <div className="font-serif text-sm font-medium">
                    {course.title}
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-muted)]">
                    {course.profile === "quantitative"
                      ? pick(
                          locale,
                          "QUANTITATIVE · STEM",
                          "QUANTITATIV · MINT"
                        )
                      : pick(
                          locale,
                          "ARGUMENTATIVE · LAW",
                          "ARGUMENTATIV · RECHT"
                        )}
                  </div>
                </button>
                <button
                  type="button"
                  title={pick(locale, "Remove course", "Kurs entfernen")}
                  aria-label={pick(
                    locale,
                    `Remove ${course.title}`,
                    `${course.title} entfernen`
                  )}
                  onClick={() => deleteCourse(course.id)}
                  className="mr-2 rounded-[4px] p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUploadInitialMode("new");
              setUploadOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>
              {pick(locale, "Import Script", "Skript importieren")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTutorOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {tutorOpen ? (
              <>
                <PanelRightClose className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {pick(locale, "Hide Tutor", "Tutor ausblenden")}
                </span>
              </>
            ) : (
              <>
                <PanelRightOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="hidden sm:inline">
                  {pick(locale, "Open Tutor", "Tutor öffnen")}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Split-Attention-Free 2-Column Workspace (~60% Script / ~40% Collapsible Tutor) */}
      <div
        className={`grid gap-6 ${
          tutorOpen ? "lg:grid-cols-12" : "lg:grid-cols-1"
        }`}
      >
        {/* Left Main Script Column (~60% -> 7/12 cols) */}
        <section
          className={
            tutorOpen
              ? "space-y-8 lg:col-span-7"
              : "mx-auto w-full max-w-3xl space-y-8"
          }
        >
          <div className="space-y-2 border-b border-[var(--border-hairline)] pb-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              02 · {activeCourse.semester} ·{" "}
              {activeCourse.profile === "quantitative"
                ? pick(locale, "Quantitative", "Quantitativ")
                : pick(locale, "Law / Humanities", "Recht & Geistesw.")}
            </p>
            <h1 className="font-serif text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
              {activeCourse.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {activeCourse.subtitle}
            </p>
            {activeCourse.sourceFiles && activeCourse.sourceFiles.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {activeCourse.sourceFiles.map((fileName) => (
                  <span
                    key={fileName}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                  >
                    <FileText className="h-3 w-3 text-[var(--accent)]" />
                    <span>{fileName}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-8">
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

        {/* Right Collapsible Socratic Tutor Column (~40% -> 5/12 cols) */}
        <AnimatePresence initial={false}>
          {tutorOpen && activeTask && (
            <motion.div
              key="tutor-column"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={SPRING_UI}
              className="lg:col-span-5"
            >
              <div className="lg:sticky lg:top-20 lg:h-[calc(100vh-6.5rem)]">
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
