import type { HintLevel, Locale, TutorSessionState } from "@/types/learning";

/**
 * Deterministic Bounded-Tutor State Machine (AGENTS.md §1).
 *
 * Hint Ladder Levels:
 * - Level 0: Attempt-Gate (Substantive own attempt required before any help)
 * - Level 1: Conceptual nudge + script passage reference
 * - Level 2: Error localization in student's own reasoning + method hint
 * - Level 3: Concrete next partial step or analogous mini-example
 * - Level 4 (Bottom-Out): Full solution bridge after impasse/frustration,
 *            MANDATORILY coupled with a slightly varied Transfer Control Task.
 */

const DIRECT_SOLUTION_REQUEST_PATTERNS: RegExp[] = [
  /gib\s+mir\s+(?:einfach\s+)?(?:mal\s+)?(?:das\s+|die\s+)?(?:[a-zäöüß]+\s+){0,2}(?:endergebnis|ergebnis|antwort|l[oö]sung)/i,
  /sag\s+(?:mir\s+)?(?:einfach\s+)?(?:mal\s+)?(?:das\s+|die\s+)?(?:[a-zäöüß]+\s+){0,2}(?:endergebnis|ergebnis|antwort|l[oö]sung)/i,
  /sag\s+es\s+mir\s+(?:einfach\s+)?(?:jetzt|sofort|direkt)/i,
  /nenn(?:e)?\s+(?:mir\s+)?(?:einfach\s+)?(?:das\s+|die\s+)?(?:[a-zäöüß]+\s+){0,2}(?:endergebnis|ergebnis|l[oö]sung)/i,
  /verrat(?:e)?\s+(?:mir\s+)?(?:die\s+|das\s+)?(?:[a-zäöüß]+\s+){0,2}(?:l[oö]sung|endergebnis|ergebnis)/i,
  /l[oö]s(?:e)?\s+(?:das\s+)?f[uü]r\s+mich/i,
  /ich\s+habe\s+keine\s+zeit/i,
  /h[oö]r\s+auf\s+mit\s+den\s+fragen/i,
  /keine\s+gegenfragen/i,
  /keine\s+ahnung/i,
  /ich\s+wei[sß]\s+nicht/i,
  /keinen?\s+plan/i,
  /just\s+give\s+me\s+(?:the\s+)?(?:[a-z]+\s+){0,2}(?:answer|result|solution)/i,
  /give\s+me\s+(?:the\s+)?(?:[a-z]+\s+){0,2}(?:answer|result|solution)/i,
  /tell\s+me\s+(?:the\s+)?(?:[a-z]+\s+){0,2}(?:answer|result|solution)/i,
  /tell\s+me\s+(?:right\s+)?now/i,
  /i\s+(?:don'?t|have\s+no)\s+time/i,
  /stop\s+asking\s+(?:me\s+)?questions/i,
  /solve\s+(?:this|it)\s+for\s+me/i,
  /i\s+don'?t\s+know/i,
  /no\s+idea/i,
  /^\?+$/,
];

const FRUSTRATION_OR_IMPASSE_PATTERNS: RegExp[] = [
  /ich\s+komm(e)?\s+(hier\s+)?nicht\s+weiter/i,
  /ich\s+h[aä]nge/i,
  /komplett\s+blockiert/i,
  /versteh(e)?\s+es\s+immer\s+noch\s+nicht/i,
  /bitte\s+zeig\s+den\s+l[oö]sungsweg/i,
  /frustriert/i,
  /aufgeben/i,
  /bottom[- ]?out/i,
  /stuck/i,
];

export interface TutorTransitionInput {
  session: TutorSessionState;
  studentMessage: string;
  requestNextHint?: boolean;
  deterministicCorrect?: boolean;
  transferCheckAttempt?: boolean;
  transferCheckCorrect?: boolean;
  locale?: Locale;
}

export interface TutorTransitionResult {
  nextSession: TutorSessionState;
  targetHintLevel: HintLevel;
  gateBlocked: boolean;
  gateMessage?: string;
  shouldCallLlm: boolean;
  eligibleForBktUpdate: boolean;
  bktCorrect?: boolean;
  transitionReason:
    | "ATTEMPT_GATE_BLOCKED"
    | "SOLVED_UNASSISTED_FIRST_TRY"
    | "SOLVED_WITH_HINTS"
    | "ADVANCE_HINT_LEVEL"
    | "BOTTOM_OUT_UNLOCKED"
    | "TRANSFER_CHECK_PASSED"
    | "TRANSFER_CHECK_FAILED";
}

/**
 * Detects pure solution-begging or impatient pressure without genuine reasoning.
 */
export function isDirectSolutionOrImpatience(input: string): boolean {
  const trimmed = input.trim();
  const matchesEvasion = DIRECT_SOLUTION_REQUEST_PATTERNS.some((rx) =>
    rx.test(trimmed)
  );
  if (!matchesEvasion) return false;
  const hasCalculationOrReasoning =
    /(=|\d+[.,]?\d*\s*[/%*+-]|weil|da\s|ergibt|steigt|sinkt|gilt|absatz|elastizit|kartell|§)/i.test(
      trimmed
    ) && trimmed.length > 45;
  return !hasCalculationOrReasoning;
}

/**
 * Checks whether the student provided a genuine reasoning/calculation attempt
 * rather than asking directly for the answer or submitting trivial filler.
 */
export function isSubstantiveAttempt(input: string): boolean {
  const trimmed = input.trim();
  if (trimmed.length < 4) return false;

  // Pure solution-begging or impatient pressure without reasoning/numbers fails the Attempt-Gate
  if (isDirectSolutionOrImpatience(trimmed)) {
    return false;
  }

  // A numeric attempt like "-2,5" or "x = 40" counts as substantive
  if (/-?\d+(?:[.,]\d+)?/.test(trimmed)) return true;

  // Otherwise require at least 3 meaningful words
  const words = trimmed.split(/\s+/).filter((w) => w.length >= 2);
  return words.length >= 3;
}

export function detectsImpasseOrFrustration(input: string): boolean {
  return FRUSTRATION_OR_IMPASSE_PATTERNS.some((rx) => rx.test(input.trim()));
}

export function createInitialTutorSession(params: {
  taskId: string;
  courseId: string;
  conceptId: string;
}): TutorSessionState {
  return {
    taskId: params.taskId,
    courseId: params.courseId,
    conceptId: params.conceptId,
    hintLevel: 0,
    attemptCount: 0,
    usedAnyHint: false,
    requiresTransferCheck: false,
    transferCheckPassed: false,
    solved: false,
    messages: [],
  };
}

/**
 * Pure deterministic transition function for the Bounded-Tutor.
 * Guarantees:
 * 1. Level 0 requires a substantive attempt before unlocking Level 1.
 * 2. Hint levels advance by at most +1 per turn (never jumps 0 -> 4).
 * 3. Level 4 (Bottom-Out) ALWAYS sets requiresTransferCheck = true.
 * 4. BKT update eligibility is true ONLY on attemptCount === 1 && !usedAnyHint.
 */
export function advanceTutorState(
  input: TutorTransitionInput
): TutorTransitionResult {
  const {
    session,
    studentMessage,
    requestNextHint = false,
    deterministicCorrect = false,
    transferCheckAttempt = false,
    transferCheckCorrect = false,
    locale = "de",
  } = input;

  // Branch A: Mandatory Transfer Control Task after Level 4 Bottom-Out
  if (session.requiresTransferCheck && !session.transferCheckPassed) {
    if (transferCheckAttempt || isSubstantiveAttempt(studentMessage)) {
      if (transferCheckCorrect) {
        const nextSession: TutorSessionState = {
          ...session,
          transferCheckPassed: true,
          solved: true,
        };
        return {
          nextSession,
          targetHintLevel: 4,
          gateBlocked: false,
          shouldCallLlm: false,
          eligibleForBktUpdate: false, // Assisted via Level 4 -> NEVER updates BKT!
          transitionReason: "TRANSFER_CHECK_PASSED",
        };
      }

      // Transfer check failed -> step back to Level 1 conceptual nudge on the transfer problem
      const nextSession: TutorSessionState = {
        ...session,
        hintLevel: 1,
        usedAnyHint: true,
      };
      return {
        nextSession,
        targetHintLevel: 1,
        gateBlocked: false,
        shouldCallLlm: true,
        eligibleForBktUpdate: false,
        transitionReason: "TRANSFER_CHECK_FAILED",
      };
    }

    return {
      nextSession: session,
      targetHintLevel: 4,
      gateBlocked: true,
      gateMessage:
        locale === "en"
          ? "Please submit your own attempt on the slightly varied transfer control task first to lock in the concept independently."
          : "Bearbeite bitte zuerst die leicht abgewandelte Transfer-Kontrollaufgabe mit einem eigenen Ansatz, um das Konzept eigenständig zu sichern.",
      shouldCallLlm: false,
      eligibleForBktUpdate: false,
      transitionReason: "ATTEMPT_GATE_BLOCKED",
    };
  }

  // Branch B: Level 0 Attempt-Gate
  if (session.hintLevel === 0) {
    if (!isSubstantiveAttempt(studentMessage)) {
      return {
        nextSession: session,
        targetHintLevel: 0,
        gateBlocked: true,
        gateMessage:
          locale === "en"
            ? "Before unlocking a hint, please share your own first attempt — such as your formula choice, an intermediate step, or an initial hypothesis."
            : "Bevor ich einen Hinweis gebe, brauche ich deinen eigenen ersten Lösungsversuch — etwa deine Formelwahl, einen Zwischenschritt oder eine erste Vermutung.",
        shouldCallLlm: false,
        eligibleForBktUpdate: false,
        transitionReason: "ATTEMPT_GATE_BLOCKED",
      };
    }

    const nextAttemptCount = session.attemptCount + 1;
    const isUnassistedFirstTry = nextAttemptCount === 1 && !session.usedAnyHint;

    if (deterministicCorrect) {
      const nextSession: TutorSessionState = {
        ...session,
        attemptCount: nextAttemptCount,
        solved: true,
      };
      return {
        nextSession,
        targetHintLevel: 0,
        gateBlocked: false,
        shouldCallLlm: true,
        eligibleForBktUpdate: isUnassistedFirstTry,
        bktCorrect: true,
        transitionReason: "SOLVED_UNASSISTED_FIRST_TRY",
      };
    }

    // Substantive first attempt was incorrect/incomplete -> advance deterministically to Level 1
    const nextSession: TutorSessionState = {
      ...session,
      hintLevel: 1,
      attemptCount: nextAttemptCount,
      usedAnyHint: true,
    };
    return {
      nextSession,
      targetHintLevel: 1,
      gateBlocked: false,
      shouldCallLlm: true,
      eligibleForBktUpdate: isUnassistedFirstTry,
      bktCorrect: false,
      transitionReason: "ADVANCE_HINT_LEVEL",
    };
  }

  // Branch C: Already on Levels 1..3
  const nextAttemptCount = session.attemptCount + 1;

  if (deterministicCorrect) {
    const nextSession: TutorSessionState = {
      ...session,
      attemptCount: nextAttemptCount,
      solved: true,
    };
    return {
      nextSession,
      targetHintLevel: session.hintLevel,
      gateBlocked: false,
      shouldCallLlm: true,
      eligibleForBktUpdate: false, // Already received hints -> NO BKT update!
      transitionReason: "SOLVED_WITH_HINTS",
    };
  }

  // Advance by at most +1 level per turn — pure impatient pressure NEVER unlocks Level 4!
  const impasse = detectsImpasseOrFrustration(studentMessage);
  const pureImpatience = isDirectSolutionOrImpatience(studentMessage) && !requestNextHint;
  let nextLevel: HintLevel = session.hintLevel;

  if (session.hintLevel === 1) {
    nextLevel = 2;
  } else if (session.hintLevel === 2) {
    nextLevel = 3;
  } else if (session.hintLevel === 3) {
    // Bottom-Out (Level 4) unlocks ONLY after genuine effort/impasse or explicit hint button, NEVER on pure impatient demands
    if (!pureImpatience && (requestNextHint || impasse || nextAttemptCount >= 4)) {
      nextLevel = 4;
    } else {
      nextLevel = 3;
    }
  }

  const unlockedBottomOut = nextLevel === 4;
  const nextSession: TutorSessionState = {
    ...session,
    hintLevel: nextLevel,
    attemptCount: nextAttemptCount,
    usedAnyHint: true,
    requiresTransferCheck: unlockedBottomOut
      ? true
      : session.requiresTransferCheck,
  };

  return {
    nextSession,
    targetHintLevel: nextLevel,
    gateBlocked: false,
    shouldCallLlm: true,
    eligibleForBktUpdate: false,
    transitionReason: unlockedBottomOut
      ? "BOTTOM_OUT_UNLOCKED"
      : "ADVANCE_HINT_LEVEL",
  };
}

export function getHintLevelMeta(
  level: HintLevel,
  locale: Locale = "de"
): {
  title: string;
  shortLabel: string;
  description: string;
} {
  if (locale === "en") {
    switch (level) {
      case 0:
        return {
          title: "Level 0 · Own Attempt",
          shortLabel: "Attempt required",
          description:
            "Start with your own reasoning step, calculation, or thesis.",
        };
      case 1:
        return {
          title: "Level 1 of 4 · Conceptual Nudge",
          shortLabel: "Level 1 of 4",
          description:
            "Conceptual impulse anchored directly to the script passage.",
        };
      case 2:
        return {
          title: "Level 2 of 4 · Error Localization",
          shortLabel: "Level 2 of 4",
          description:
            "Pinpoints the specific gap in your reasoning plus method hint.",
        };
      case 3:
        return {
          title: "Level 3 of 4 · Partial Step / Analogy",
          shortLabel: "Level 3 of 4",
          description:
            "Concrete next sub-step or analogous mini-example with different numbers.",
        };
      case 4:
        return {
          title: "Level 4 of 4 · Solution Bridge + Transfer",
          shortLabel: "Level 4 · Transfer",
          description:
            "Full solution bridge paired with a mandatory transfer control task.",
        };
    }
  }

  switch (level) {
    case 0:
      return {
        title: "Stufe 0 · Eigener Versuch",
        shortLabel: "Versuch erforderlich",
        description:
          "Formuliere zuerst deinen eigenen Denkweg oder Rechenansatz.",
      };
    case 1:
      return {
        title: "Stufe 1 von 4 · Konzeptueller Anstoß",
        shortLabel: "Stufe 1 von 4",
        description: "Begrifflicher Impuls mit direktem Verweis auf das Skript.",
      };
    case 2:
      return {
        title: "Stufe 2 von 4 · Fehlerlokalisierung",
        shortLabel: "Stufe 2 von 4",
        description:
          "Gezielter Hinweis auf die fehlerhafte Stelle und passende Methode.",
      };
    case 3:
      return {
        title: "Stufe 3 von 4 · Teilschritt / Analogie",
        shortLabel: "Stufe 3 von 4",
        description:
          "Konkreter nächster Teilschritt oder analoges Mini-Beispiel.",
      };
    case 4:
      return {
        title: "Stufe 4 von 4 · Lösungsbrücke + Transfer",
        shortLabel: "Stufe 4 · Transfer",
        description:
          "Vollständige Lösungsbrücke gekoppelt an eine abgewandelte Transfer-Kontrollaufgabe.",
      };
  }
}
