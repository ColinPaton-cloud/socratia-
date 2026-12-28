import type { ExamAttemptRecord, RecallCard } from "@/types/learning";

/**
 * Pure FSRS Power-Law Forgetting Curve & Metacognitive Brier Score Calculations.
 *
 * FSRS v4/v5 Retrievability formula:
 *   R(t, S) = (1 + (FACTOR * t) / S) ^ DECAY
 * Standard FSRS-4.5 power-law approximation:
 *   R(t, S) = (1 + t / (9 * S)) ^ (-1)
 * where R(S, S) = (1 + 1/9)^(-1) = 0.90 (90% retention at t = S days!).
 */

export function computeFsrsRetrievability(
  elapsedDays: number,
  stabilityDays: number
): number {
  const s = Math.max(0.25, stabilityDays);
  const t = Math.max(0, elapsedDays);
  const r = Math.pow(1 + t / (9 * s), -1);
  return Math.max(0, Math.min(1, r));
}

/**
 * Solves R(t, S) = targetRetention for t (days until concept drops below Desired Retention).
 */
export function computeDaysUntilRetention(
  stabilityDays: number,
  targetRetention: number
): number {
  const s = Math.max(0.25, stabilityDays);
  const r = Math.max(0.5, Math.min(0.99, targetRetention));
  const days = 9 * s * (1 / r - 1);
  return Math.round(days * 10) / 10;
}

export interface ConceptRetentionProfile {
  conceptId: string;
  conceptTitle: string;
  courseId: string;
  passageId: string;
  cardCount: number;
  avgStabilityDays: number;
  currentRetrievability: number; // 0..1 right now
  daysUntilThreshold: number; // days remaining before hitting desiredRetention
}

export function buildConceptRetentionProfiles(
  cards: RecallCard[],
  desiredRetention: number,
  now: Date | null = new Date()
): ConceptRetentionProfile[] {
  const grouped = new Map<string, RecallCard[]>();
  for (const card of cards) {
    const list = grouped.get(card.conceptId) ?? [];
    list.push(card);
    grouped.set(card.conceptId, list);
  }

  const profiles: ConceptRetentionProfile[] = [];
  for (const [conceptId, list] of grouped.entries()) {
    const sample = list[0];
    const stabilities = list.map((c) => Math.max(0.4, c.fsrs.stability || 0.5));
    const avgStability =
      stabilities.reduce((a, b) => a + b, 0) / stabilities.length;

    const currentRs = list.map((c) => {
      if (!now) return 1;
      const refTime = c.fsrs.last_review
        ? new Date(c.fsrs.last_review).getTime()
        : new Date(c.createdAt).getTime();
      const elapsedDays = Math.max(
        0,
        (now.getTime() - refTime) / (1000 * 60 * 60 * 24)
      );
      return computeFsrsRetrievability(
        elapsedDays,
        Math.max(0.4, c.fsrs.stability || 0.5)
      );
    });
    const avgCurrentR =
      currentRs.reduce((a, b) => a + b, 0) / currentRs.length;

    const thresholdDaysTotal = computeDaysUntilRetention(
      avgStability,
      desiredRetention
    );
    const avgElapsed = !now
      ? 0
      : list.reduce((sum, c) => {
          const refTime = c.fsrs.last_review
            ? new Date(c.fsrs.last_review).getTime()
            : new Date(c.createdAt).getTime();
          return (
            sum + Math.max(0, (now.getTime() - refTime) / (1000 * 60 * 60 * 24))
          );
        }, 0) / list.length;

    profiles.push({
      conceptId,
      conceptTitle: sample.conceptTitle,
      courseId: sample.courseId,
      passageId: sample.passageId,
      cardCount: list.length,
      avgStabilityDays: Math.round(avgStability * 10) / 10,
      currentRetrievability: Math.round(avgCurrentR * 1000) / 1000,
      daysUntilThreshold:
        Math.round(Math.max(0, thresholdDaysTotal - avgElapsed) * 10) / 10,
    });
  }

  // Sort most fragile (lowest current retrievability, then lowest stability) first
  return profiles.sort(
    (a, b) =>
      a.currentRetrievability - b.currentRetrievability ||
      a.avgStabilityDays - b.avgStabilityDays ||
      a.conceptId.localeCompare(b.conceptId)
  );
}

/**
 * Computes statistical Brier Score for metacognitive calibration in No-AI Exam Check:
 *   BS = (1/N) * sum((p_i - y_i)^2)
 * where p_i = confidence * 0.2 in [0.2, 1.0] and y_i in {0, 1}.
 * 0.00 = perfect calibration, <= 0.15 = strong calibration, >= 0.25 = uncalibrated.
 */
export function computeBrierScore(attempts: ExamAttemptRecord[]): number | null {
  if (attempts.length === 0) return null;
  const sumSq = attempts.reduce((acc, a) => {
    const p = a.confidence * 0.2;
    const y = a.isCorrect ? 1 : 0;
    return acc + Math.pow(p - y, 2);
  }, 0);
  return Math.round((sumSq / attempts.length) * 1000) / 1000;
}
