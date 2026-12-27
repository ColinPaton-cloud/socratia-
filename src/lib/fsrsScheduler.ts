import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from "ts-fsrs";
import type {
  FsrsSettings,
  Locale,
  RecallCard,
  SerializedFsrsCard,
} from "@/types/learning";

/**
 * Deterministic Spaced Repetition Engine using ts-fsrs (DSR Model) + Interleaving (AGENTS.md §1).
 *
 * Features:
 * - Configurable Desired Retention (0.70–0.97)
 * - Easy Days (deferral / lightened scheduling on designated weekdays)
 * - Interleaving short-sets: keeps newly introduced cards (reps === 0) coherent,
 *   then automatically interleaves related concepts (reps >= 1) so no two adjacent cards
 *   belong to the same concept when alternatives exist.
 */

export type FsrsRatingKey = "again" | "hard" | "good" | "easy";

export const RATING_MAP: Record<FsrsRatingKey, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

export const DEFAULT_FSRS_SETTINGS: FsrsSettings = {
  desiredRetention: 0.9,
  easyDays: [0], // Sunday as default gentle/easy day
};

export function clampRetention(value: number): number {
  return Math.max(0.7, Math.min(0.97, Math.round(value * 100) / 100));
}

export function serializeFsrsCard(card: Card): SerializedFsrsCard {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
  };
}

export function deserializeFsrsCard(serialized: SerializedFsrsCard): Card {
  return {
    due: new Date(serialized.due),
    stability: serialized.stability,
    difficulty: serialized.difficulty,
    elapsed_days: serialized.elapsed_days,
    scheduled_days: serialized.scheduled_days,
    reps: serialized.reps,
    lapses: serialized.lapses,
    state: serialized.state as State,
    last_review: serialized.last_review
      ? new Date(serialized.last_review)
      : undefined,
  };
}

export function createInitialSerializedFsrsCard(now = new Date()): SerializedFsrsCard {
  return serializeFsrsCard(createEmptyCard(now));
}

/**
 * If a scheduled multi-day interval lands on an Easy Day (and not all 7 days are easy days),
 * gently shifts the due date by +1..+3 days to the next standard study day.
 */
export function applyEasyDayShift(
  dueDate: Date,
  scheduledDays: number,
  easyDays: number[]
): Date {
  if (scheduledDays < 1 || easyDays.length === 0 || easyDays.length >= 7) {
    return dueDate;
  }

  const shifted = new Date(dueDate.getTime());
  let guard = 0;
  while (easyDays.includes(shifted.getDay()) && guard < 6) {
    shifted.setDate(shifted.getDate() + 1);
    guard += 1;
  }
  return shifted;
}

/**
 * Computes next FSRS state and preview intervals for all 4 ratings (Again/Hard/Good/Easy).
 */
export function previewCardRatings(
  serializedCard: SerializedFsrsCard,
  settings: FsrsSettings,
  now = new Date(),
  locale: Locale = "de"
): Record<FsrsRatingKey, { nextCard: SerializedFsrsCard; intervalLabel: string }> {
  const retention = clampRetention(settings.desiredRetention);
  const scheduler = fsrs(
    generatorParameters({
      request_retention: retention,
      enable_fuzz: false,
      enable_short_term: true,
    })
  );

  const card = deserializeFsrsCard(serializedCard);
  // Protect against client clock skew where last_review is slightly ahead of now
  const safeNow =
    card.last_review && card.last_review.getTime() > now.getTime()
      ? new Date(card.last_review.getTime() + 60_000)
      : now;
  const recordLog = scheduler.repeat(card, safeNow);

  const buildEntry = (key: FsrsRatingKey) => {
    const grade = RATING_MAP[key];
    const nextRaw = recordLog[grade].card;
    const adjustedDue = applyEasyDayShift(
      nextRaw.due,
      nextRaw.scheduled_days,
      settings.easyDays
    );
    const nextCard = serializeFsrsCard({
      ...nextRaw,
      due: adjustedDue,
    });
    return {
      nextCard,
      intervalLabel: formatIntervalLabel(now, adjustedDue, locale),
    };
  };

  return {
    again: buildEntry("again"),
    hard: buildEntry("hard"),
    good: buildEntry("good"),
    easy: buildEntry("easy"),
  };
}

export function reviewRecallCard(
  card: RecallCard,
  ratingKey: FsrsRatingKey,
  settings: FsrsSettings,
  now = new Date()
): RecallCard {
  const previews = previewCardRatings(card.fsrs, settings, now);
  return {
    ...card,
    fsrs: previews[ratingKey].nextCard,
  };
}

export function formatIntervalLabel(
  now: Date,
  due: Date,
  locale: Locale = "de"
): string {
  const diffMs = Math.max(0, due.getTime() - now.getTime());
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 60) {
    return locale === "en"
      ? `${Math.max(1, diffMin)} min`
      : `${Math.max(1, diffMin)} Min.`;
  }
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) {
    return locale === "en" ? `${diffHours} hr` : `${diffHours} Std.`;
  }
  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) return locale === "en" ? "1 day" : "1 Tag";
  if (diffDays < 30) {
    return locale === "en" ? `${diffDays} days` : `${diffDays} Tage`;
  }
  const diffMonths = Math.round(diffDays / 30);
  if (locale === "en") {
    return diffMonths === 1 ? "1 mo" : `${diffMonths} mos`;
  }
  return diffMonths === 1 ? "1 Monat" : `${diffMonths} Monate`;
}

export function isCardDue(card: RecallCard, now = new Date()): boolean {
  return new Date(card.fsrs.due).getTime() <= now.getTime();
}

export interface InterleavedQueueResult {
  cards: RecallCard[];
  isInterleaved: boolean;
  interleavedConceptCount: number;
  isEasyDayToday: boolean;
  deferredByEasyDayCount: number;
}

/**
 * Builds an evidence-based review queue:
 * 1. Filters to currently due cards.
 * 2. On an Easy Day, limits queue gently (min 3 cards or 40% of due cards) to prevent burnout.
 * 3. Separates introductory cards (`reps === 0`) from consolidation cards (`reps >= 1`).
 * 4. Interleaves consolidation cards across concepts using greedy max-remaining-count selection
 *    so two consecutive cards never share the same concept when another concept is available.
 */
export function buildInterleavedQueue(
  allCards: RecallCard[],
  settings: FsrsSettings,
  now = new Date(),
  maxSetSize = 12
): InterleavedQueueResult {
  const dueCards = allCards
    .filter((c) => isCardDue(c, now))
    .sort(
      (a, b) => new Date(a.fsrs.due).getTime() - new Date(b.fsrs.due).getTime()
    );

  const isEasyDayToday = settings.easyDays.includes(now.getDay());
  let effectiveLimit = maxSetSize;
  let deferredByEasyDayCount = 0;

  if (isEasyDayToday && dueCards.length > 3) {
    effectiveLimit = Math.max(3, Math.ceil(dueCards.length * 0.4));
    deferredByEasyDayCount = Math.max(0, dueCards.length - effectiveLimit);
  }

  const introCards = dueCards.filter((c) => c.fsrs.reps === 0);
  const reviewCards = dueCards.filter((c) => c.fsrs.reps >= 1);

  // Interleave review cards across concepts (max-heap greedy round-robin)
  const buckets = new Map<string, RecallCard[]>();
  for (const card of reviewCards) {
    const list = buckets.get(card.conceptId) ?? [];
    list.push(card);
    buckets.set(card.conceptId, list);
  }

  const interleavedReviews: RecallCard[] = [];
  let lastConceptId: string | null = null;

  while (interleavedReviews.length < reviewCards.length) {
    const candidates = Array.from(buckets.entries())
      .filter(([, list]) => list.length > 0)
      .sort((a, b) => b[1].length - a[1].length);

    if (candidates.length === 0) break;

    const preferred =
      candidates.find(([conceptId]) => conceptId !== lastConceptId) ??
      candidates[0];
    const [chosenConceptId, list] = preferred;
    const nextCard = list.shift();
    if (nextCard) {
      interleavedReviews.push(nextCard);
      lastConceptId = chosenConceptId;
    }
  }

  // Place interleaved consolidation cards first (warm-up across concepts),
  // followed by a small coherent batch of newly introduced cards.
  const combined = [...interleavedReviews, ...introCards].slice(
    0,
    effectiveLimit
  );

  const distinctReviewConcepts = new Set(
    interleavedReviews.map((c) => c.conceptId)
  );

  return {
    cards: combined,
    isInterleaved: distinctReviewConcepts.size >= 2,
    interleavedConceptCount: distinctReviewConcepts.size,
    isEasyDayToday,
    deferredByEasyDayCount,
  };
}
