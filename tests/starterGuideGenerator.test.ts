import { describe, expect, it } from "vitest";
import {
  buildFallbackStarterGuide,
  materializeStarterGuideCourse,
  StarterGuidePayloadSchema,
} from "@/lib/starterGuideGenerator";

describe("AI Starter Guide Generator & Materializer", () => {
  it("validates and materializes a full Course + starter FSRS cards for any arbitrary topic", () => {
    const raw = buildFallbackStarterGuide({
      topic: "Zellatmung & ATP-Synthese",
      locale: "de",
    });

    const parsed = StarterGuidePayloadSchema.safeParse(raw);
    expect(parsed.success).toBe(true);

    const { course, starterCards } = materializeStarterGuideCourse({
      payload: raw,
      locale: "de",
      isAiGenerated: true,
    });

    expect(course.title).toBe("Zellatmung & ATP-Synthese");
    expect(course.chunks.length).toBeGreaterThanOrEqual(2);
    expect(course.tasks.length).toBeGreaterThanOrEqual(1);
    expect(course.examQuestions.length).toBeGreaterThanOrEqual(1);
    expect(starterCards.length).toBe(course.chunks.length);
    // Transparently marks the generated source so students verify against lecture notes
    expect(course.sourceFiles?.[0]).toContain("KI-Starter-Leitfaden");
    // Every task & starter card is bound to a real passageId inside the course
    const validIds = new Set(course.chunks.map((c) => c.id));
    for (const card of starterCards) {
      expect(validIds.has(card.passageId)).toBe(true);
    }
    for (const task of course.tasks) {
      expect(validIds.has(task.passageId)).toBe(true);
    }
  });
});
