import { describe, expect, it } from "vitest";
import {
  advanceTutorState,
  createInitialTutorSession,
  isSubstantiveAttempt,
} from "@/lib/tutorStateMachine";

describe("tutorStateMachine — Attempt-Gate & 4-Stufen-Hint-Ladder", () => {
  it("blocks direct solution requests on Level 0 (Attempt-Gate)", () => {
    const session = createInitialTutorSession({
      taskId: "t1",
      courseId: "mikro-1",
      conceptId: "mikro-c-elastizitaet",
    });

    expect(isSubstantiveAttempt("Gib mir einfach die Lösung")).toBe(false);
    expect(isSubstantiveAttempt("keine Ahnung")).toBe(false);

    const res = advanceTutorState({
      session,
      studentMessage: "Gib mir einfach die Lösung!",
    });

    expect(res.gateBlocked).toBe(true);
    expect(res.shouldCallLlm).toBe(false);
    expect(res.targetHintLevel).toBe(0);
    expect(res.nextSession.hintLevel).toBe(0);
    expect(res.eligibleForBktUpdate).toBe(false);
  });

  it("advances strictly one level per turn (0 -> 1 -> 2 -> 3 -> 4) and forces Transfer Check at Level 4", () => {
    let session = createInitialTutorSession({
      taskId: "t1",
      courseId: "mikro-1",
      conceptId: "mikro-c-elastizitaet",
    });

    // Level 0 -> 1 on substantive wrong first attempt (eligible for BKT!)
    const t1 = advanceTutorState({
      session,
      studentMessage: "Ich rechne 50 / 200 = 0,25 als Elastizität",
      deterministicCorrect: false,
    });
    expect(t1.gateBlocked).toBe(false);
    expect(t1.targetHintLevel).toBe(1);
    expect(t1.eligibleForBktUpdate).toBe(true);
    expect(t1.bktCorrect).toBe(false);
    session = t1.nextSession;

    // Level 1 -> 2 (already used hint -> NOT eligible for BKT)
    const t2 = advanceTutorState({
      session,
      studentMessage: "Dann teile ich 0,10 durch 0,25 und bekomme 0,4",
      deterministicCorrect: false,
    });
    expect(t2.targetHintLevel).toBe(2);
    expect(t2.eligibleForBktUpdate).toBe(false);
    session = t2.nextSession;

    // Level 2 -> 3
    const t3 = advanceTutorState({
      session,
      studentMessage: "Ich bekomme +2,5 heraus, weil die Menge sinkt",
      deterministicCorrect: false,
    });
    expect(t3.targetHintLevel).toBe(3);
    expect(t3.nextSession.requiresTransferCheck).toBe(false);
    session = t3.nextSession;

    // Level 3 -> 4 (Bottom-Out) MUST activate mandatory Transfer Check
    const t4 = advanceTutorState({
      session,
      studentMessage: "Ich komme hier nicht weiter und hänge fest",
      requestNextHint: true,
      deterministicCorrect: false,
    });
    expect(t4.targetHintLevel).toBe(4);
    expect(t4.transitionReason).toBe("BOTTOM_OUT_UNLOCKED");
    expect(t4.nextSession.requiresTransferCheck).toBe(true);
    expect(t4.nextSession.solved).toBe(false);
    session = t4.nextSession;

    // Passing Transfer Control Task closes session WITHOUT updating BKT
    const t5 = advanceTutorState({
      session,
      studentMessage: "-1,5",
      transferCheckAttempt: true,
      transferCheckCorrect: true,
    });
    expect(t5.transitionReason).toBe("TRANSFER_CHECK_PASSED");
    expect(t5.nextSession.transferCheckPassed).toBe(true);
    expect(t5.nextSession.solved).toBe(true);
    expect(t5.eligibleForBktUpdate).toBe(false);
  });

  it("marks unassisted correct first attempt as eligible for BKT update", () => {
    const session = createInitialTutorSession({
      taskId: "t1",
      courseId: "mikro-1",
      conceptId: "mikro-c-elastizitaet",
    });

    const res = advanceTutorState({
      session,
      studentMessage: "(-50/200) / (0,20/2,00) = -2,5",
      deterministicCorrect: true,
    });

    expect(res.transitionReason).toBe("SOLVED_UNASSISTED_FIRST_TRY");
    expect(res.nextSession.solved).toBe(true);
    expect(res.eligibleForBktUpdate).toBe(true);
    expect(res.bktCorrect).toBe(true);
  });
});
