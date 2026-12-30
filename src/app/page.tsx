"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLearning } from "@/context/LearningContext";
import { SPRING_UI } from "@/lib/motion";
import { FloatingHeader } from "@/components/layout/FloatingHeader";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { SessionBanner } from "@/components/layout/SessionBanner";
import { ArchitectureModal } from "@/components/layout/ArchitectureModal";
import { AtelierDeskLight } from "@/components/shared/AtelierDeskLight";
import { TodayView } from "@/components/today/TodayView";
import { CoursesView } from "@/components/courses/CoursesView";
import { PracticeLabView } from "@/components/lab/PracticeLabView";
import { ExamCheckView } from "@/components/exam/ExamCheckView";

export default function HomePage() {
  const { activeTab } = useLearning();
  const [archOpen, setArchOpen] = useState(false);

  return (
    <div className="relative flex min-h-screen flex-col bg-transparent text-[var(--text-primary)]">
      <AtelierDeskLight />
      <FloatingHeader onOpenArchitecture={() => setArchOpen(true)} />
      <SessionBanner />
      <CommandPalette />
      <ArchitectureModal open={archOpen} onClose={() => setArchOpen(false)} />

      <main className="flex-1 pb-28">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_UI}
          >
            {activeTab === "today" && (
              <TodayView onOpenArchitecture={() => setArchOpen(true)} />
            )}
            {activeTab === "courses" && <CoursesView />}
            {activeTab === "lab" && <PracticeLabView />}
            {activeTab === "exam" && <ExamCheckView />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
