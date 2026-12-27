import { describe, expect, it } from "vitest";
import {
  createInitialBktState,
  selectScaffoldingMode,
  updateBktOnAttempt,
} from "@/lib/bktModel";

describe("bktModel — Unassisted First-Attempt Invariant & Scaffolding Fading", () => {
  it("NEVER updates P(known) when hints were used, AI assisted, or attempt is a retry", () => {
    const initial = createInitialBktState({
      conceptId: "c1",
      courseId: "mikro-1",
      conceptTitle: "Preiselastizität",
      initialPKnown: 0.3,
    });

    const afterHint = updateBktOnAttempt(initial, {
      correct: true,
      isFirstAttempt: true,
      usedHints: true,
      aiAssisted: false,
      source: "tutor",
    });
    expect(afterHint.pKnown).toBe(0.3);
    expect(afterHint.history[0].applied).toBe(false);

    const afterAi = updateBktOnAttempt(initial, {
      correct: true,
      isFirstAttempt: true,
      usedHints: false,
      aiAssisted: true,
      source: "practice_lab",
    });
    expect(afterAi.pKnown).toBe(0.3);

    const afterRetry = updateBktOnAttempt(initial, {
      correct: true,
      isFirstAttempt: false,
      usedHints: false,
      aiAssisted: false,
      source: "exam_no_ai",
    });
    expect(afterRetry.pKnown).toBe(0.3);
    expect(afterRetry.mastered).toBe(false);
  });

  it("updates P(known) on unassisted first attempt and awards Mastery ONLY in No-AI Exam Check", () => {
    const initial = createInitialBktState({
      conceptId: "c1",
      courseId: "mikro-1",
      conceptTitle: "Preiselastizität",
      initialPKnown: 0.3,
    });

    // Unassisted practice lab updates P(known) upward, but does NOT award Mastery yet
    const afterPractice = updateBktOnAttempt(initial, {
      correct: true,
      isFirstAttempt: true,
      usedHints: false,
      aiAssisted: false,
      source: "practice_lab",
    });
    expect(afterPractice.pKnown).toBeGreaterThan(0.3);
    expect(afterPractice.mastered).toBe(false);

    // Unassisted No-AI Exam first attempt awards Mastery
    const afterExam = updateBktOnAttempt(afterPractice, {
      correct: true,
      isFirstAttempt: true,
      usedHints: false,
      aiAssisted: false,
      source: "exam_no_ai",
    });
    expect(afterExam.pKnown).toBeGreaterThan(afterPractice.pKnown);
    expect(afterExam.mastered).toBe(true);
  });

  it("selects deterministic scaffolding mode from P(known)", () => {
    expect(selectScaffoldingMode(0.25)).toBe("worked_example");
    expect(selectScaffoldingMode(0.39)).toBe("worked_example");
    expect(selectScaffoldingMode(0.4)).toBe("completion");
    expect(selectScaffoldingMode(0.74)).toBe("completion");
    expect(selectScaffoldingMode(0.75)).toBe("transfer");
    expect(selectScaffoldingMode(0.95)).toBe("transfer");
  });
});
