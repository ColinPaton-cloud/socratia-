import type {
  BktAuditEntry,
  BktConceptState,
  Locale,
  ScaffoldingMode,
} from "@/types/learning";

/**
 * Inspectable Bayesian Knowledge Tracing (BKT) Model outside the LLM (AGENTS.md §1).
 *
 * Immutable Invariants:
 * 1. P(known) is updated EXCLUSIVELY by unassisted first attempts
 *    (`isFirstAttempt === true && usedHints === false && aiAssisted === false`).
 * 2. Adaptive Scaffolding Fading is driven deterministically by P(known):
 *    - Low (< 0.40)        -> "worked_example"
 *    - Medium (0.40..0.74) -> "completion"
 *    - High (>= 0.75)      -> "transfer"
 * 3. Mastery ("Gemeistert") is awarded ONLY after an unassisted, correct first attempt
 *    in the No-AI Exam Check (`source === "exam_no_ai"`).
 */

export const DEFAULT_BKT_PARAMS = {
  pInit: 0.25,
  pTransit: 0.18,
  pSlip: 0.1,
  pGuess: 0.15,
} as const;

export const SCAFFOLDING_THRESHOLDS = {
  completionMin: 0.4,
  transferMin: 0.75,
} as const;

export interface BktEvidenceEvent {
  correct: boolean;
  isFirstAttempt: boolean;
  usedHints: boolean;
  aiAssisted: boolean;
  source: "practice_lab" | "tutor" | "exam_no_ai";
  timestamp?: string;
}

export function createInitialBktState(params: {
  conceptId: string;
  courseId: string;
  conceptTitle: string;
  initialPKnown?: number;
}): BktConceptState {
  const pInit = params.initialPKnown ?? DEFAULT_BKT_PARAMS.pInit;
  return {
    conceptId: params.conceptId,
    courseId: params.courseId,
    conceptTitle: params.conceptTitle,
    pKnown: clampProbability(pInit),
    pInit: clampProbability(pInit),
    pTransit: DEFAULT_BKT_PARAMS.pTransit,
    pSlip: DEFAULT_BKT_PARAMS.pSlip,
    pGuess: DEFAULT_BKT_PARAMS.pGuess,
    mastered: false,
    unassistedFirstAttempts: 0,
    unassistedCorrectFirstAttempts: 0,
    history: [],
  };
}

function clampProbability(value: number): number {
  return Math.max(0.01, Math.min(0.99, Math.round(value * 1000) / 1000));
}

/**
 * Pure Bayesian posterior + learning transition update for BKT.
 */
export function computeBktPosterior(
  state: Pick<BktConceptState, "pKnown" | "pTransit" | "pSlip" | "pGuess">,
  correct: boolean
): number {
  const { pKnown, pTransit, pSlip, pGuess } = state;

  let posterior: number;
  if (correct) {
    const numerator = pKnown * (1 - pSlip);
    const denominator = numerator + (1 - pKnown) * pGuess;
    posterior = denominator === 0 ? pKnown : numerator / denominator;
  } else {
    const numerator = pKnown * pSlip;
    const denominator = numerator + (1 - pKnown) * (1 - pGuess);
    posterior = denominator === 0 ? pKnown : numerator / denominator;
  }

  // Apply transition probability only on genuine observation
  const updated = posterior + (1 - posterior) * pTransit;
  return clampProbability(updated);
}

/**
 * Updates BKT state strictly enforcing the unassisted-first-attempt rule.
 */
export function updateBktOnAttempt(
  state: BktConceptState,
  event: BktEvidenceEvent
): BktConceptState {
  const timestamp = event.timestamp ?? new Date().toISOString();
  const entryId = `bkt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // Hard guard: assisted attempts, hints, or retries NEVER update P(known)
  if (!event.isFirstAttempt || event.usedHints || event.aiAssisted) {
    const skippedReason = event.aiAssisted
      ? "KI-Unterstützung aktiv — kein BKT-Update"
      : event.usedHints
        ? "Hinweise genutzt — kein BKT-Update"
        : "Wiederholungsversuch — nur Erstversuche zählen";

    const audit: BktAuditEntry = {
      id: entryId,
      timestamp,
      source: event.source,
      correct: event.correct,
      isFirstAttempt: event.isFirstAttempt,
      usedHints: event.usedHints,
      aiAssisted: event.aiAssisted,
      previousPKnown: state.pKnown,
      newPKnown: state.pKnown,
      applied: false,
      skippedReason,
    };

    return {
      ...state,
      history: [audit, ...state.history].slice(0, 25),
    };
  }

  const newPKnown = computeBktPosterior(state, event.correct);

  // Mastery strictly requires an unassisted, correct first attempt in the No-AI Exam Check
  const earnedMastery =
    state.mastered || (event.source === "exam_no_ai" && event.correct);

  const audit: BktAuditEntry = {
    id: entryId,
    timestamp,
    source: event.source,
    correct: event.correct,
    isFirstAttempt: true,
    usedHints: false,
    aiAssisted: false,
    previousPKnown: state.pKnown,
    newPKnown,
    applied: true,
  };

  return {
    ...state,
    pKnown: newPKnown,
    mastered: earnedMastery,
    masteredAt:
      !state.mastered && earnedMastery ? timestamp : state.masteredAt,
    unassistedFirstAttempts: state.unassistedFirstAttempts + 1,
    unassistedCorrectFirstAttempts:
      state.unassistedCorrectFirstAttempts + (event.correct ? 1 : 0),
    history: [audit, ...state.history].slice(0, 25),
  };
}

/**
 * Deterministic Scaffolding & Fading selector driven by P(known).
 */
export function selectScaffoldingMode(pKnown: number): ScaffoldingMode {
  if (pKnown < SCAFFOLDING_THRESHOLDS.completionMin) {
    return "worked_example";
  }
  if (pKnown < SCAFFOLDING_THRESHOLDS.transferMin) {
    return "completion";
  }
  return "transfer";
}

export function getScaffoldingModeLabel(
  mode: ScaffoldingMode,
  locale: Locale = "de"
): {
  title: string;
  subtitle: string;
  badge: string;
} {
  if (locale === "en") {
    switch (mode) {
      case "worked_example":
        return {
          title: "Worked Example + Self-Explanation",
          subtitle:
            "Low prior mastery (P < 40%) · Step-by-step worked example with reflection checkpoints",
          badge: "Stage A · Example",
        };
      case "completion":
        return {
          title: "Completion Problem (Fading)",
          subtitle:
            "Medium prior mastery (40–74%) · Fill in partially faded intermediate steps",
          badge: "Stage B · Fading",
        };
      case "transfer":
        return {
          title: "Free Transfer Task",
          subtitle:
            "High prior mastery (P ≥ 75%) · Independent problem-solving without scaffolding",
          badge: "Stage C · Transfer",
        };
    }
  }

  switch (mode) {
    case "worked_example":
      return {
        title: "Worked Example + Selbsterklärung",
        subtitle:
          "Niedriges Vorwissen (P < 40 %) · Schrittweises Lösungsbeispiel mit Reflexionsfragen",
        badge: "Stufe A · Beispiel",
      };
    case "completion":
      return {
        title: "Completion Problem (Fading)",
        subtitle:
          "Mittleres Vorwissen (40–74 %) · Teilweise ausgeblendete Zwischenschritte selbst ergänzen",
        badge: "Stufe B · Fading",
      };
    case "transfer":
      return {
        title: "Freie Transferaufgabe",
        subtitle:
          "Hohes Vorwissen (P ≥ 75 %) · Eigenständige Anwendung ohne Vorlage",
        badge: "Stufe C · Transfer",
      };
  }
}
