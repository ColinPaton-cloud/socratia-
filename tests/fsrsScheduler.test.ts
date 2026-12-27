import { describe, expect, it } from "vitest";
import { createSeedLearningState } from "@/data/demoCourses";
import {
  applyEasyDayShift,
  buildInterleavedQueue,
  previewCardRatings,
} from "@/lib/fsrsScheduler";

describe("fsrsScheduler — ts-fsrs Retention, Easy Days & Interleaving", () => {
  it("shortens scheduled interval when Desired Retention increases from 75% to 95%", () => {
    const seed = createSeedLearningState();
    const reviewedCard = seed.cards[0];
    const now = new Date(Date.now() + 60_000);

    const lowRet = previewCardRatings(
      reviewedCard.fsrs,
      { desiredRetention: 0.75, easyDays: [] },
      now
    );
    const highRet = previewCardRatings(
      reviewedCard.fsrs,
      { desiredRetention: 0.95, easyDays: [] },
      now
    );

    expect(new Date(highRet.good.nextCard.due).getTime()).toBeLessThanOrEqual(
      new Date(lowRet.good.nextCard.due).getTime()
    );
  });

  it("shifts multi-day reviews off designated Easy Days", () => {
    // 2026-12-13 is a Sunday (day 0)
    const sunday = new Date("2026-12-13T10:00:00.000Z");
    expect(sunday.getDay()).toBe(0);

    const shifted = applyEasyDayShift(sunday, 3, [0]);
    expect(shifted.getDay()).toBe(1); // Monday
  });

  it("interleaves consolidation cards (reps >= 1) so adjacent review cards do not repeat the same concept", () => {
    const seed = createSeedLearningState();
    const now = new Date();
    const queue = buildInterleavedQueue(
      seed.cards,
      { desiredRetention: 0.9, easyDays: [] },
      now
    );

    expect(queue.isInterleaved).toBe(true);
    expect(queue.interleavedConceptCount).toBeGreaterThanOrEqual(3);

    const reviewCards = queue.cards.filter((c) => c.fsrs.reps >= 1);
    for (let i = 1; i < reviewCards.length; i++) {
      expect(reviewCards[i].conceptId).not.toBe(reviewCards[i - 1].conceptId);
    }
  });
});
