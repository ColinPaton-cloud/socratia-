"use client";

import React, { useState } from "react";
import { useLearning } from "@/context/LearningContext";
import { FloatingHeader } from "@/components/layout/FloatingHeader";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { SessionBanner } from "@/components/layout/SessionBanner";
import { ArchitectureModal } from "@/components/layout/ArchitectureModal";
import { OfflineBanner } from "@/components/shared/OfflineBanner";
import { TodayView } from "@/components/today/TodayView";
import { CoursesView } from "@/components/courses/CoursesView";
import { PracticeLabView } from "@/components/lab/PracticeLabView";
import { ExamCheckView } from "@/components/exam/ExamCheckView";

export default function HomePage() {
  const { activeTab } = useLearning();
  const [archOpen, setArchOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <FloatingHeader onOpenArchitecture={() => setArchOpen(true)} />
      <OfflineBanner />
      <SessionBanner />
      <CommandPalette />
      <ArchitectureModal open={archOpen} onClose={() => setArchOpen(false)} />

      <main className="flex-1 pb-16">
        {activeTab === "today" && (
          <TodayView onOpenArchitecture={() => setArchOpen(true)} />
        )}
        {activeTab === "courses" && <CoursesView />}
        {activeTab === "lab" && <PracticeLabView />}
        {activeTab === "exam" && <ExamCheckView />}
      </main>
    </div>
  );
}
