"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Info, RotateCcw } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import { FloatingHeader } from "@/components/layout/FloatingHeader";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { SessionBanner } from "@/components/layout/SessionBanner";
import { ArchitectureModal } from "@/components/layout/ArchitectureModal";
import { TodayView } from "@/components/today/TodayView";
import { CoursesView } from "@/components/courses/CoursesView";
import { PracticeLabView } from "@/components/lab/PracticeLabView";
import { ExamCheckView } from "@/components/exam/ExamCheckView";

export default function HomePage() {
  const {
    locale,
    localizedCourses,
    activeTab,
    focusMode,
    loadDemoCourses,
    clearWorkspace,
  } = useLearning();
  const [archOpen, setArchOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <FloatingHeader onOpenArchitecture={() => setArchOpen(true)} />
      <SessionBanner />
      <CommandPalette />
      <ArchitectureModal open={archOpen} onClose={() => setArchOpen(false)} />

      <main className="flex-1 pb-16">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_UI}
          >
            {activeTab === "today" && <TodayView />}
            {activeTab === "courses" && <CoursesView />}
            {activeTab === "lab" && <PracticeLabView />}
            {activeTab === "exam" && <ExamCheckView />}
          </motion.div>
        </AnimatePresence>
      </main>

      {!focusMode && (
        <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[var(--text-secondary)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif font-medium text-[var(--text-primary)]">
                Socratia
              </span>
              <span>·</span>
              <span>
                {pick(
                  locale,
                  "Evidence-based learning workspace · All progress stored locally in your browser (IndexedDB)",
                  "Evidenzbasierte Lernumgebung · Alle Lernstände bleiben lokal im Browser (IndexedDB)"
                )}
              </span>
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setArchOpen(true)}
                className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
              >
                <Info className="h-3 w-3 text-[var(--accent)]" />
                <span>
                  {pick(locale, "Architecture & Tour", "Architektur & Tour")}
                </span>
              </button>
              {localizedCourses.length === 0 ? (
                <button
                  type="button"
                  onClick={loadDemoCourses}
                  className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                >
                  <BookOpen className="h-3 w-3 text-[var(--accent)]" />
                  <span>
                    {pick(
                      locale,
                      "Load Example Courses",
                      "Beispielkurse laden"
                    )}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void clearWorkspace()}
                  className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>
                    {pick(locale, "Clear Workspace", "Arbeitsbereich leeren")}
                  </span>
                </button>
              )}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
