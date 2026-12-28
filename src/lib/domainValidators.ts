import type { Locale, QuantitativeCheckSpec } from "@/types/learning";

export interface QuantitativeDiagnostic {
  isCorrect: boolean;
  parsedValue: number | null;
  parsedUnit: string | null;
  numericMatch: boolean;
  unitMatch: boolean;
  signError: boolean;
  percentScaleError: boolean;
  matchedSteps: string[];
  missingSteps: string[];
  diagnosticCode:
    | "CORRECT"
    | "NO_NUMBER_FOUND"
    | "SIGN_ERROR"
    | "UNIT_MISMATCH"
    | "PERCENT_SCALE_ERROR"
    | "INTERMEDIATE_LOGIC_ERROR"
    | "NUMERIC_MISMATCH";
  intermediateFlawDetail?: string;
  summaryDe: string;
}

const UNIT_ALIASES: Record<string, string> = {
  "%": "%",
  prozent: "%",
  pct: "%",
  "€": "€",
  eur: "€",
  euro: "€",
  ge: "ge",
  geldeinheiten: "ge",
  me: "me",
  mengeneinheiten: "me",
  "€/me": "€/me",
  "eur/me": "€/me",
  "ge/me": "ge/me",
};

function normalizeUnit(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase().replace(/\.$/, "");
  return UNIT_ALIASES[cleaned] ?? cleaned;
}

/**
 * Extracts all numeric expressions (supports German comma decimals like -2,5,
 * fractions like -5/2, percentages like 25 %, and units like € or GE).
 */
export function extractNumericCandidates(
  input: string
): Array<{ value: number; unit: string | null; raw: string }> {
  const results: Array<{ value: number; unit: string | null; raw: string }> = [];

  // Normalize unicode minus signs
  const normalized = input.replace(/[−–—]/g, "-");

  // 1. Fractions like -5/2 or -10 / 4
  const fractionRegex =
    /(?<![\w])(-?\d+(?:[.,]\d+)?)\s*\/\s*(-?\d+(?:[.,]\d+)?)\s*(%|prozent|€|eur|euro|ge\/me|€\/me|ge|me)?/gi;
  for (const match of normalized.matchAll(fractionRegex)) {
    const num = Number(match[1].replace(",", "."));
    const den = Number(match[2].replace(",", "."));
    if (!Number.isNaN(num) && !Number.isNaN(den) && den !== 0) {
      results.push({
        value: num / den,
        unit: normalizeUnit(match[3] ?? null),
        raw: match[0].trim(),
      });
    }
  }

  // 2. Standard signed numbers (with optional unit)
  const numberRegex =
    /(?<![\w/])(-?\d+(?:[.,]\d+)?)\s*(%|prozent|€|eur|euro|ge\/me|€\/me|ge|me)?/gi;
  for (const match of normalized.matchAll(numberRegex)) {
    const value = Number(match[1].replace(",", "."));
    if (!Number.isNaN(value)) {
      results.push({
        value,
        unit: normalizeUnit(match[2] ?? null),
        raw: match[0].trim(),
      });
    }
  }

  return results;
}

/**
 * Deterministic step-level reasoning checker (5-Point Stress Test #4).
 * Catches subtle logical or arithmetic flaws in the student's written steps
 * even when the final numerical answer happens to be right.
 */
export function detectIntermediateReasoningFlaw(
  studentInput: string,
  spec: QuantitativeCheckSpec,
  locale: Locale = "de"
): string | null {
  const normalized = studentInput.replace(/[−–—]/g, "-");
  const lower = normalized.toLowerCase();

  // 1. Check explicit inline arithmetic equations like "50 / 200 = 0.5" or "10 * 4 = 25"
  const eqRegex =
    /(?<![\w])(-?\d+(?:[.,]\d+)?)\s*([/*+-])\s*(-?\d+(?:[.,]\d+)?)\s*=\s*(-?\d+(?:[.,]\d+)?)\s*(%)?/g;
  for (const match of normalized.matchAll(eqRegex)) {
    const left = Number(match[1].replace(",", "."));
    const op = match[2];
    const right = Number(match[3].replace(",", "."));
    let claimed = Number(match[4].replace(",", "."));
    const rhsIsPct = Boolean(match[5]);
    if (rhsIsPct) claimed = claimed / 100;

    if (Number.isNaN(left) || Number.isNaN(right) || Number.isNaN(claimed)) {
      continue;
    }
    if (op === "/" && right === 0) continue;

    const actual =
      op === "/"
        ? left / right
        : op === "*"
          ? left * right
          : op === "+"
            ? left + right
            : left - right;

    const absTol = Math.max(0.02, Math.abs(actual) * 0.03);
    if (Math.abs(actual - claimed) > absTol) {
      const expr = match[0].trim();
      return locale === "en"
        ? `Your final value matches, but your intermediate step "${expr}" contains an arithmetic error. Verify this intermediate step before concluding.`
        : `Dein Endergebnis stimmt zwar numerisch, aber der Zwischenschritt „${expr}“ ist rechnerisch fehlerhaft. Prüfe diesen Teilschritt, bevor du das Ergebnis übernimmst.`;
    }
  }

  // 2. Check inverted elasticity formula (Δp / Δx instead of Δx / Δp) for dimensionless negative elasticities
  const isElasticitySpec =
    !spec.unitRequired &&
    spec.acceptedUnits.length === 0 &&
    spec.signMatters &&
    spec.expectedValue < 0;

  if (isElasticitySpec) {
    const hasInvertedFormula =
      /(Δp\s*\/\s*Δ[xq]|dp\s*\/\s*d[xq]|preis[aä]nderung\s*(durch|geteilt\s+durch|\/)\s*mengen[aä]nderung|price\s+change\s*(divided\s+by|\/)\s*quantity\s+change)/i.test(
        lower
      );
    if (hasInvertedFormula) {
      return locale === "en"
        ? "Your final number matches, but your stated formula is inverted (Δp / Δx instead of Δx / Δp). Price elasticity puts relative quantity change in the numerator."
        : "Dein Zahlenwert passt zwar, aber deine angegebene Formel ist invertiert (Δp / Δx statt Δx / Δp). Bei der Preiselastizität steht die relative Mengenänderung im Zähler.";
    }

    // 3. Check elastic vs. inelastic classification contradiction
    const absExpected = Math.abs(spec.expectedValue);
    if (absExpected > 1.05 && /\b(unelastisch|inelastic)\b/i.test(lower) && !/\b(nicht\s+unelastisch|not\s+inelastic)\b/i.test(lower)) {
      return locale === "en"
        ? `Your numerical value matches, but calling |ε| = ${absExpected} "inelastic" contradicts the threshold |ε| > 1 (elastic demand).`
        : `Dein Zahlenwert passt zwar, aber die Einordnung als „unelastisch“ widerspricht |ε| = ${absExpected} > 1 (elastische Nachfrage).`;
    }
    if (absExpected < 0.95 && /\b(elastisch|elastic)\b/i.test(lower) && !/\b(unelastisch|inelastic|nicht\s+elastisch|not\s+elastic)\b/i.test(lower)) {
      return locale === "en"
        ? `Your numerical value matches, but calling |ε| = ${absExpected} "elastic" contradicts the threshold |ε| < 1 (inelastic demand).`
        : `Dein Zahlenwert passt zwar, aber die Einordnung als „elastisch“ widerspricht |ε| = ${absExpected} < 1 (unelastische Nachfrage).`;
    }
  }

  return null;
}

/**
 * Deterministic quantitative validator executed OUTSIDE the LLM (AGENTS.md + MINT-Profil).
 * Verifies numerical accuracy, sign, percentage scaling, unit, and step-level reasoning.
 */
export function validateQuantitativeAttempt(
  studentInput: string,
  spec: QuantitativeCheckSpec,
  locale: Locale = "de"
): QuantitativeDiagnostic {
  const candidates = extractNumericCandidates(studentInput);
  const normalizedAcceptedUnits = spec.acceptedUnits
    .map((u) => normalizeUnit(u))
    .filter((u): u is string => Boolean(u));

  // Evaluate optional intermediate steps first
  const matchedSteps: string[] = [];
  const missingSteps: string[] = [];
  if (spec.intermediateSteps && spec.intermediateSteps.length > 0) {
    for (const step of spec.intermediateSteps) {
      const hit = candidates.some(
        (c) => Math.abs(c.value - step.expectedValue) <= step.tolerance
      );
      if (hit) {
        matchedSteps.push(step.label);
      } else {
        missingSteps.push(step.label);
      }
    }
  }

  if (candidates.length === 0) {
    return {
      isCorrect: false,
      parsedValue: null,
      parsedUnit: null,
      numericMatch: false,
      unitMatch: !spec.unitRequired,
      signError: false,
      percentScaleError: false,
      matchedSteps,
      missingSteps,
      diagnosticCode: "NO_NUMBER_FOUND",
      summaryDe:
        locale === "en"
          ? "No concrete numerical value was detected in your attempt. Include your calculated value (with sign and unit if required)."
          : "Es wurde kein konkreter Zahlenwert im Lösungsversuch erkannt. Gib deinen berechneten Wert (ggf. mit Vorzeichen und Einheit) an.",
    };
  }

  // Prefer the final candidate (usually the conclusion) or an exact numeric match
  const exactMatch = candidates.find(
    (c) => Math.abs(c.value - spec.expectedValue) <= spec.tolerance
  );
  const chosen = exactMatch ?? candidates[candidates.length - 1];

  const numericMatch =
    Math.abs(chosen.value - spec.expectedValue) <= spec.tolerance;

  // Check sign error (correct magnitude, wrong sign)
  const signError =
    !numericMatch &&
    spec.signMatters &&
    spec.expectedValue !== 0 &&
    candidates.some(
      (c) => Math.abs(c.value + spec.expectedValue) <= spec.tolerance
    );

  // Check 100x percent scale error (e.g., 0.25 instead of 25% or vice versa)
  const percentScaleError =
    !numericMatch &&
    !signError &&
    spec.expectedValue !== 0 &&
    candidates.some(
      (c) =>
        Math.abs(c.value * 100 - spec.expectedValue) <= spec.tolerance ||
        Math.abs(c.value / 100 - spec.expectedValue) <= spec.tolerance
    );

  // Check unit
  let unitMatch = true;
  if (spec.unitRequired) {
    unitMatch =
      chosen.unit !== null && normalizedAcceptedUnits.includes(chosen.unit);
  } else if (
    normalizedAcceptedUnits.length === 0 &&
    chosen.unit !== null &&
    chosen.unit !== ""
  ) {
    // Dimensionless quantity (e.g., elasticity) given with a currency/unit
    unitMatch = false;
  }

  if (numericMatch && unitMatch) {
    const intermediateFlaw = detectIntermediateReasoningFlaw(
      studentInput,
      spec,
      locale
    );
    if (intermediateFlaw) {
      return {
        isCorrect: false,
        parsedValue: chosen.value,
        parsedUnit: chosen.unit,
        numericMatch: true,
        unitMatch: true,
        signError: false,
        percentScaleError: false,
        matchedSteps,
        missingSteps,
        diagnosticCode: "INTERMEDIATE_LOGIC_ERROR",
        intermediateFlawDetail: intermediateFlaw,
        summaryDe: intermediateFlaw,
      };
    }

    return {
      isCorrect: true,
      parsedValue: chosen.value,
      parsedUnit: chosen.unit,
      numericMatch: true,
      unitMatch: true,
      signError: false,
      percentScaleError: false,
      matchedSteps,
      missingSteps,
      diagnosticCode: "CORRECT",
      summaryDe:
        locale === "en"
          ? "Numerical value, sign, and unit match the deterministic verification."
          : "Zahlenwert, Vorzeichen und Einheit stimmen mit der deterministischen Prüfung überein.",
    };
  }

  if (numericMatch && !unitMatch) {
    return {
      isCorrect: false,
      parsedValue: chosen.value,
      parsedUnit: chosen.unit,
      numericMatch: true,
      unitMatch: false,
      signError: false,
      percentScaleError: false,
      matchedSteps,
      missingSteps,
      diagnosticCode: "UNIT_MISMATCH",
      summaryDe:
        normalizedAcceptedUnits.length === 0
          ? locale === "en"
            ? "The magnitude is right, but the target quantity is dimensionless (no currency or % unit)."
            : "Der Betrag ist korrekt, aber die gesuchte Größe ist dimensionslos (ohne Einheit wie € oder %)."
          : locale === "en"
            ? "The numerical value matches, but the required unit is missing or does not match the economic quantity."
            : "Der Zahlenwert passt, aber die Einheit fehlt oder passt nicht zur gesuchten ökonomischen Größe.",
    };
  }

  if (signError) {
    return {
      isCorrect: false,
      parsedValue: chosen.value,
      parsedUnit: chosen.unit,
      numericMatch: false,
      unitMatch,
      signError: true,
      percentScaleError: false,
      matchedSteps,
      missingSteps,
      diagnosticCode: "SIGN_ERROR",
      summaryDe:
        locale === "en"
          ? "The magnitude is plausible, but the sign is flipped. Check the direction between price and quantity changes."
          : "Der Betrag ist plausibel, aber das Vorzeichen ist umgekehrt. Prüfe die Wirkungsrichtung zwischen Preis- und Mengenänderung.",
    };
  }

  if (percentScaleError) {
    return {
      isCorrect: false,
      parsedValue: chosen.value,
      parsedUnit: chosen.unit,
      numericMatch: false,
      unitMatch,
      signError: false,
      percentScaleError: true,
      matchedSteps,
      missingSteps,
      diagnosticCode: "PERCENT_SCALE_ERROR",
      summaryDe:
        locale === "en"
          ? "Factor-of-100 scaling discrepancy detected: verify consistency between percentages and decimals."
          : "Faktor-100-Abweichung erkannt: Prüfe, ob du Prozentpunkte und Dezimalanteile konsistent umgerechnet hast.",
    };
  }

  return {
    isCorrect: false,
    parsedValue: chosen.value,
    parsedUnit: chosen.unit,
    numericMatch: false,
    unitMatch,
    signError: false,
    percentScaleError: false,
    matchedSteps,
    missingSteps,
    diagnosticCode: "NUMERIC_MISMATCH",
    summaryDe:
      matchedSteps.length > 0
        ? locale === "en"
          ? `Intermediate step recognized (${matchedSteps.join(", ")}), but the final value still differs.`
          : `Zwischenschritt erkannt (${matchedSteps.join(", ")}), aber das Endergebnis weicht noch ab.`
        : locale === "en"
          ? "The calculated value still differs from the expected result. Recheck numerator, denominator, and initial values."
          : "Der berechnete Wert weicht noch vom korrekten Ergebnis ab. Prüfe Zähler, Nenner und Ausgangswerte.",
  };
}

/**
 * Deterministic keyword rubric check for conceptual / argumentative No-AI Exam questions
 * and self-explanation checkpoints.
 */
export function evaluateKeywordChecklist(
  studentInput: string,
  checklist: { id: string; criterion: string; expectedKeywords: string[] }[]
): {
  passed: boolean;
  scoreRatio: number;
  matchedCriteria: string[];
  missingCriteria: string[];
} {
  const normalized = studentInput.toLowerCase();
  const matchedCriteria: string[] = [];
  const missingCriteria: string[] = [];

  for (const item of checklist) {
    const hit = item.expectedKeywords.some((kw) =>
      normalized.includes(kw.toLowerCase())
    );
    if (hit) {
      matchedCriteria.push(item.criterion);
    } else {
      missingCriteria.push(item.criterion);
    }
  }

  const scoreRatio =
    checklist.length === 0 ? 1 : matchedCriteria.length / checklist.length;
  // Require at least 75% of rubric criteria for mastery credit
  const passed = scoreRatio >= 0.75;

  return {
    passed,
    scoreRatio,
    matchedCriteria,
    missingCriteria,
  };
}

/**
 * Pre-check for argumentative (Geistes-/Rechtswissenschaften) submissions before LLM rubric evaluation.
 */
export function evaluateArgumentativePrecheck(
  studentInput: string,
  taskPrompt: string
): { isSubstantive: boolean; reason?: string } {
  const trimmed = studentInput.trim();
  if (trimmed.length < 30 || trimmed.split(/\s+/).length < 6) {
    return {
      isSubstantive: false,
      reason:
        "Bitte formuliere eine kurze eigene Argumentation (mindestens These und ersten Begründungsansatz), bevor eine Rückmeldung erfolgt.",
    };
  }
  if (trimmed.toLowerCase() === taskPrompt.trim().toLowerCase()) {
    return {
      isSubstantive: false,
      reason:
        "Die Eingabe entspricht der Aufgabenstellung. Formuliere bitte deine eigene juristische oder ökonomische Einschätzung.",
    };
  }
  return { isSubstantive: true };
}
