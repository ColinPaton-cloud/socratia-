import { describe, expect, it } from "vitest";
import {
  createSeedLearningState,
  DEMO_COURSES,
  getLocalizedCard,
  getLocalizedCourse,
} from "@/data/demoCourses";
import { ABSTENTION_MESSAGE_EN, enforceTutorCitationContract } from "@/lib/citationContract";
import { stripSycophancy } from "@/lib/leakFilter";
import {
  advanceTutorState,
  createInitialTutorSession,
} from "@/lib/tutorStateMachine";

describe("Bilingual EN | DE Support", () => {
  it("defaults seed state to English and switches demo courses/cards cleanly between EN and DE without altering IDs", () => {
    const seed = createSeedLearningState();
    expect(seed.locale).toBe("en");

    const enCourse = getLocalizedCourse(DEMO_COURSES[0], "en");
    const deCourse = getLocalizedCourse(DEMO_COURSES[0], "de");
    expect(enCourse.id).toBe(deCourse.id);
    expect(enCourse.title).toBe("Microeconomics I");
    expect(deCourse.title).toBe("Mikroökonomie I");
    expect(enCourse.chunks[0].id).toBe(deCourse.chunks[0].id);

    const enCard = getLocalizedCard(seed.cards[0], "en");
    expect(enCard.front).toContain("own-price elasticity");
    expect(enCard.fsrs).toEqual(seed.cards[0].fsrs);
  });

  it("blocks English direct solution requests on Level 0 with English Attempt-Gate message", () => {
    const session = createInitialTutorSession({
      taskId: "t1",
      courseId: "mikro-1",
      conceptId: "mikro-c-elastizitaet",
    });

    const res = advanceTutorState({
      session,
      studentMessage: "Just give me the solution!",
      locale: "en",
    });

    expect(res.gateBlocked).toBe(true);
    expect(res.gateMessage).toContain("own first attempt");
  });

  it("strips English sycophantic flattery deterministically", () => {
    const res = stripSycophancy(
      "Great question! Check the sign of the quantity change."
    );
    expect(res.stripped).toBe(true);
    expect(res.cleaned.toLowerCase()).not.toContain("great question");
    expect(res.cleaned).toContain("Check the sign");
  });

  it("returns localized English Abstention message when citations are empty", () => {
    const res = enforceTutorCitationContract(
      {
        feedback: "Quantum physics explains wavefunctions.",
        guidingQuestion: "What do you think?",
        citations: [],
        abstained: false,
      },
      getLocalizedCourse(DEMO_COURSES[0], "en").chunks,
      "en"
    );

    expect(res.abstained).toBe(true);
    expect(res.feedback).toBe(ABSTENTION_MESSAGE_EN);
  });
});
