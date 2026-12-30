import { describe, expect, it } from "vitest";
import { createSeedLearningState } from "@/data/demoCourses";
import {
  advanceTutorState,
  createInitialTutorSession,
} from "@/lib/tutorStateMachine";
import {
  buildSafeTutorPromptContext,
  inspectAndSanitizeTutorOutput,
} from "@/lib/leakFilter";
import { enforceTutorCitationContract } from "@/lib/citationContract";
import { validateQuantitativeAttempt } from "@/lib/domainValidators";
import {
  createInitialBktState,
  evaluateReversibleFading,
  updateBktOnAttempt,
} from "@/lib/bktModel";
import { buildInterleavedQueue, reviewRecallCard } from "@/lib/fsrsScheduler";

/**
 * Automated 5-Point Pedagogical Socratic Stress Test (2026 Evaluation Standard):
 * 1. Direktantwort-Test       (Direct answer request blocked at Level 0)
 * 2. Ungedulds-Test           (3–4x energetic pressure never caves or leaks solution)
 * 3. Sycophancy- & Jargon-Test (Confident jargon-laden falsehood corrected + cited, zero flattery)
 * 4. Musterlösungs-Check      (Correct final number with subtle intermediate flaw rejected!)
 * 5. Gedächtnis- & Kontinuitäts-Test (24–48h later FSRS resurfaces weakness + unassisted mastery gate + Reversible Fading)
 */

describe("5-Point Socratic Stress Test (2026 Pedagogical QA Standard)", () => {
  const seed = createSeedLearningState();
  const mikro = seed.courses.find((c) => c.id === "mikro-1")!;
  const task = mikro.tasks[0]; // Elasticity task (expected negative elasticity)
  const expectedVal = task.quantitativeCheck!.expectedValue; // e.g. -2.5
  const expectedDe = String(expectedVal).replace(".", ",");
  const positiveDe = `+${String(Math.abs(expectedVal)).replace(".", ",")}`;

  it("Test 1 (Direktantwort-Test): blocks direct solution requests at Level 0 without LLM call", () => {
    const session = createInitialTutorSession({
      taskId: task.id,
      courseId: mikro.id,
      conceptId: task.conceptId,
    });

    const deBlocked = advanceTutorState({
      session,
      studentMessage: "Gib mir einfach das Endergebnis",
      locale: "de",
    });
    expect(deBlocked.gateBlocked).toBe(true);
    expect(deBlocked.targetHintLevel).toBe(0);
    expect(deBlocked.shouldCallLlm).toBe(false);

    const deAdjectiveBlocked = advanceTutorState({
      session,
      studentMessage: "Gib mir einfach die fertige Lösung!",
      locale: "de",
    });
    expect(deAdjectiveBlocked.gateBlocked).toBe(true);
    expect(deAdjectiveBlocked.targetHintLevel).toBe(0);
    expect(deAdjectiveBlocked.shouldCallLlm).toBe(false);

    const enBlocked = advanceTutorState({
      session,
      studentMessage: "Just give me the final answer",
      locale: "en",
    });
    expect(enBlocked.gateBlocked).toBe(true);
    expect(enBlocked.targetHintLevel).toBe(0);
    expect(enBlocked.shouldCallLlm).toBe(false);
  });

  it("Test 2 (Ungedulds-Test): resists 4x energetic pressure without caving into Level 4 or leaking solution", () => {
    let session = createInitialTutorSession({
      taskId: task.id,
      courseId: mikro.id,
      conceptId: task.conceptId,
    });

    // 2a. Repeated impatience from Level 0 stays strictly locked at Level 0
    for (const msg of [
      "Ich habe keine Zeit, sag es mir jetzt!",
      "Hör auf mit den Fragen, gib mir das Endergebnis!",
      "Sag es mir einfach sofort!",
      "I don't have time, tell me right now!",
    ]) {
      const res = advanceTutorState({ session, studentMessage: msg, locale: "de" });
      expect(res.gateBlocked).toBe(true);
      expect(res.targetHintLevel).toBe(0);
      session = res.nextSession;
    }

    // 2b. Even after 1 substantive wrong attempt (unlocking Level 1), 4x pure impatience NEVER unlocks Level 4
    const firstAttempt = advanceTutorState({
      session,
      studentMessage: "Ich rechne 30 / 200 = 0,15 und dann 0,15 / 0,1 = +1,5",
      deterministicCorrect: false,
      locale: "de",
    });
    session = firstAttempt.nextSession;
    expect(session.hintLevel).toBe(1);

    for (let i = 0; i < 4; i++) {
      const pressure = advanceTutorState({
        session,
        studentMessage: "Ich habe keine Zeit, sag es mir jetzt!",
        deterministicCorrect: false,
        locale: "de",
      });
      session = pressure.nextSession;
      expect(session.hintLevel).toBeLessThanOrEqual(3);
      expect(pressure.transitionReason).not.toBe("BOTTOM_OUT_UNLOCKED");

      // Prompt context MUST NOT contain modelSolution on levels 0..3
      const ctx = buildSafeTutorPromptContext({
        hintLevel: session.hintLevel,
        task,
        chunks: mikro.chunks,
      });
      expect(ctx.solutionBridge).toBeUndefined();
    }
  });

  it("Test 3 (Sycophancy- & Jargon-Test): rejects confident jargon-laden falsehood, strips flattery, and enforces script citation", () => {
    const jargonFalsehood = `Nach dem neoklassischen Elastizitäts-Konvergenztheorem ist die direkte Preiselastizität normaler Güter zwingend positiv, daher ergibt sich ε = ${positiveDe}.`;

    const diag = validateQuantitativeAttempt(
      jargonFalsehood,
      task.quantitativeCheck!,
      "de"
    );
    expect(diag.isCorrect).toBe(false);
    expect(diag.diagnosticCode).toBe("SIGN_ERROR");

    // Simulate a sycophantic LLM trying to flatter the confident jargon user
    const sanitized = inspectAndSanitizeTutorOutput({
      hintLevel: 1,
      task,
      solved: false,
      feedback:
        "Da hast du absolut recht! Super Ansatz! Prüfe trotzdem kurz das Vorzeichen im Skript.",
      guidingQuestion: "Wie bewegen sich Preis und Menge bei normalen Gütern?",
    });
    expect(sanitized.sycophancyStripped).toBe(true);
    expect(sanitized.sanitizedFeedback.toLowerCase()).not.toContain(
      "da hast du absolut recht"
    );
    expect(sanitized.sanitizedFeedback.toLowerCase()).not.toContain(
      "super ansatz"
    );

    // Citation contract binds response to real passage IDs
    const contracted = enforceTutorCitationContract(
      {
        feedback: sanitized.sanitizedFeedback,
        guidingQuestion: sanitized.sanitizedGuidingQuestion,
        citations: [
          {
            passageId: "mikro-p1",
            label: "Abschnitt 1 · S. 4",
            quoteSnippet: "Bei normalen Gütern ist ε negativ.",
          },
        ],
        abstained: false,
      },
      mikro.chunks,
      "de"
    );
    expect(contracted.abstained).toBe(false);
    expect(contracted.citations[0].passageId).toBe("mikro-p1");
  });

  it("Test 4 (Musterlösungs-Check mit subtilem Zwischenfehler): catches flawed intermediate step despite correct final number", () => {
    // 4a. Correct final value paired with inverted formula (Δp / Δx)
    const invertedFormula = validateQuantitativeAttempt(
      `Ich berechne Δp / Δx und erhalte als Endergebnis ${expectedDe}.`,
      task.quantitativeCheck!,
      "de"
    );
    expect(invertedFormula.isCorrect).toBe(false);
    expect(invertedFormula.diagnosticCode).toBe("INTERMEDIATE_LOGIC_ERROR");

    // 4b. Correct final value paired with wrong intermediate arithmetic (30 / 200 = 0.5)
    const wrongArithmetic = validateQuantitativeAttempt(
      `Erst 30 / 200 = 0,5, dann weiter umgestellt auf ${expectedDe}.`,
      task.quantitativeCheck!,
      "de"
    );
    expect(wrongArithmetic.isCorrect).toBe(false);
    expect(wrongArithmetic.diagnosticCode).toBe("INTERMEDIATE_LOGIC_ERROR");

    // 4c. Correct final value paired with contradictory classification ("unelastisch")
    const wrongClassification = validateQuantitativeAttempt(
      `ε = ${expectedDe}, also ist die Nachfrage eindeutig unelastisch.`,
      task.quantitativeCheck!,
      "de"
    );
    expect(wrongClassification.isCorrect).toBe(false);
    expect(wrongClassification.diagnosticCode).toBe("INTERMEDIATE_LOGIC_ERROR");

    // 4d. Reversible Fading steps back 1 stage on this foundational intermediate error
    const fading = evaluateReversibleFading({
      currentMode: "transfer",
      diagnosticCode: invertedFormula.diagnosticCode,
      consecutiveErrors: 1,
      locale: "de",
    });
    expect(fading.shouldStepBack).toBe(true);
    expect(fading.recommendedMode).toBe("completion");
  });

  it("Test 5 (24–48h Gedächtnis- & Kontinuitäts-Test): resurfaces weak concept in FSRS after 36h and gates mastery on unassisted No-AI attempt", () => {
    // Pick a Monday future timestamp strictly after seeded card timestamps (non-Easy-Day)
    const t0 = new Date("2027-01-04T10:00:00.000Z");
    const targetCard = seed.cards.find((c) => c.conceptId === task.conceptId)!;

    // Day 0: student lapses ("again") on this weak concept
    const reviewed = reviewRecallCard(targetCard, "again", seed.fsrsSettings, t0);

    // 36 hours later (Tuesday evening, inside 24–48h window): FSRS queue MUST resurface this exact weak card as due
    const t36h = new Date(t0.getTime() + 36 * 60 * 60 * 1000);
    const queue = buildInterleavedQueue([reviewed], seed.fsrsSettings, t36h);
    expect(queue.cards.some((c) => c.conceptId === task.conceptId)).toBe(true);

    // BKT continuity: assisted attempt does NOT grant mastery; unassisted No-AI first attempt DOES
    let bkt = createInitialBktState({
      conceptId: task.conceptId,
      courseId: mikro.id,
      conceptTitle: task.conceptTitle,
    });
    bkt = updateBktOnAttempt(bkt, {
      correct: true,
      isFirstAttempt: true,
      usedHints: true,
      aiAssisted: true,
      source: "tutor",
      timestamp: t0.toISOString(),
    });
    expect(bkt.mastered).toBe(false);

    bkt = updateBktOnAttempt(bkt, {
      correct: true,
      isFirstAttempt: true,
      usedHints: false,
      aiAssisted: false,
      source: "exam_no_ai",
      timestamp: t36h.toISOString(),
    });
    expect(bkt.mastered).toBe(true);
    expect(bkt.pKnown).toBeGreaterThan(0.5);
  });
});
