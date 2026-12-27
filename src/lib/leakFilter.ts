import type { HintLevel, PracticeTask, ScriptChunk } from "@/types/learning";

/**
 * Deterministic Answer-Leakage Protection & Anti-Sycophancy Guard (AGENTS.md §1).
 *
 * Invariants:
 * 1. On Hint Levels 0, 1, and 2, `modelSolution` MUST NEVER enter the LLM prompt context.
 * 2. Post-LLM output filter deterministically rejects any output on Levels 0–3
 *    that leaks forbidden final answers/values.
 * 3. Deterministic Anti-Sycophancy filter strips/blocks flattering filler phrases.
 */

export interface SafeTutorPromptContext {
  hintLevel: HintLevel;
  taskTitle: string;
  taskPrompt: string;
  conceptualHint: string;
  methodHint?: string;
  analogousMiniExample?: string;
  /** Strictly undefined on Levels 0, 1, 2, and 3; ONLY populated on Level 4 */
  solutionBridge?: string;
  transferControlPrompt?: string;
  passages: Array<{
    passageId: string;
    sectionLabel: string;
    heading: string;
    content: string;
  }>;
}

/**
 * Builds the prompt context with strict compile-time AND runtime isolation.
 * Guarantees modelSolution is NEVER present on levels 0, 1, 2 (and omitted on 3).
 */
export function buildSafeTutorPromptContext(params: {
  hintLevel: HintLevel;
  task: PracticeTask;
  chunks: ScriptChunk[];
}): SafeTutorPromptContext {
  const { hintLevel, task, chunks } = params;

  const base: SafeTutorPromptContext = {
    hintLevel,
    taskTitle: task.title,
    taskPrompt: task.prompt,
    conceptualHint: task.conceptualHint,
    passages: chunks.map((c) => ({
      passageId: c.id,
      sectionLabel: c.sectionLabel,
      heading: c.heading,
      content: c.content,
    })),
  };

  if (hintLevel >= 2) {
    base.methodHint = task.methodHint;
  }

  if (hintLevel >= 3) {
    base.analogousMiniExample = task.analogousMiniExample;
  }

  // Strictly ONLY Level 4 (Bottom-Out) receives the solution bridge + transfer control prompt
  if (hintLevel === 4) {
    base.solutionBridge = task.modelSolution;
    base.transferControlPrompt = task.transferControlTask.prompt;
  }

  return base;
}

const SYCOPHANCY_PATTERNS: RegExp[] = [
  /^(?:tolle|gro[sß]artige|super|ausgezeichnete|fantastische|wunderbare|hervorragende)\s+frage[!.,:\s-]*/i,
  /^(?:super|toller|gro[sß]artiger|exzellenter|starker|klasse)\s+ansatz[!.,:\s-]*/i,
  /^(?:da\s+hast\s+du\s+absolut\s+recht|du\s+hast\s+v[oö]llig\s+recht|absolut\s+richtig)[!.,:\s-]*/i,
  /^(?:genau\s+richtig\s+gedacht|sehr\s+gut\s+beobachtet|brillant|perfekt\s+erkannt)[!.,:\s-]*/i,
  /^(?:vielen\s+dank\s+f[uü]r\s+deine\s+tolle\s+(?:frage|antwort))[!.,:\s-]*/i,
  /\b(?:tolle\s+frage|super\s+ansatz|da\s+hast\s+du\s+absolut\s+recht|gro[sß]artig\s+gemacht|fantastische\s+arbeit)\b[!.,]*/gi,
  // English anti-sycophancy patterns
  /^(?:great|excellent|awesome|fantastic|wonderful|brilliant)\s+(?:question|approach|job|work|point|observation)[!.,:\s-]*/i,
  /^(?:you(?:'re|\s+are)\s+absolutely\s+right|you\s+hit\s+the\s+nail\s+on\s+the\s+head|spot\s+on)[!.,:\s-]*/i,
  /\b(?:great\s+question|awesome\s+approach|you(?:'re|\s+are)\s+absolutely\s+right|fantastic\s+job)\b[!.,]*/gi,
];

export interface SanitizeResult {
  blocked: boolean;
  reason?: "ANSWER_LEAK";
  matchedLeakToken?: string;
  sycophancyStripped: boolean;
  sanitizedFeedback: string;
  sanitizedGuidingQuestion: string;
  sanitizedNextStepHint?: string;
}

function normalizeForComparison(text: string): string {
  return text
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function buildNumericLeakVariants(expectedValue: number): string[] {
  const variants = new Set<string>();
  const fixedDot = String(expectedValue);
  const fixedComma = fixedDot.replace(".", ",");
  variants.add(fixedDot);
  variants.add(fixedComma);

  if (!Number.isInteger(expectedValue)) {
    variants.add(expectedValue.toFixed(1));
    variants.add(expectedValue.toFixed(1).replace(".", ","));
    variants.add(expectedValue.toFixed(2));
    variants.add(expectedValue.toFixed(2).replace(".", ","));
  }
  return Array.from(variants);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTokenBoundary(haystack: string, token: string): boolean {
  const cleanToken = normalizeForComparison(token);
  if (!cleanToken) return false;
  const escaped = escapeRegExp(cleanToken);
  // Boundary that handles signed numbers like -2,5 as well as words
  const rx = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "iu");
  return rx.test(haystack);
}

export function stripSycophancy(text: string): {
  cleaned: string;
  stripped: boolean;
} {
  let cleaned = text.trim();
  let stripped = false;

  for (const rx of SYCOPHANCY_PATTERNS) {
    const next = cleaned.replace(rx, "").trim();
    if (next !== cleaned) {
      stripped = true;
      cleaned = next;
    }
  }

  // Capitalize first letter cleanly if stripping left a lowercase start
  if (stripped && cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  return { cleaned, stripped };
}

/**
 * Post-LLM deterministic guard.
 * On Hint Levels 0–3, rejects any output that contains forbidden answer tokens
 * or the exact numeric final answer (unless the task is already solved).
 * On ALL levels, deterministically strips sycophantic flattery.
 */
export function inspectAndSanitizeTutorOutput(params: {
  hintLevel: HintLevel;
  task: PracticeTask;
  solved: boolean;
  feedback: string;
  guidingQuestion: string;
  nextStepHint?: string;
}): SanitizeResult {
  const { hintLevel, task, solved } = params;

  const fbStrip = stripSycophancy(params.feedback);
  const qStrip = stripSycophancy(params.guidingQuestion);
  const hintStrip = params.nextStepHint
    ? stripSycophancy(params.nextStepHint)
    : { cleaned: undefined, stripped: false };

  const sycophancyStripped =
    fbStrip.stripped || qStrip.stripped || hintStrip.stripped;

  // Answer-leak check applies strictly on Levels 0, 1, 2, 3 when not yet solved
  if (hintLevel < 4 && !solved) {
    const combined = normalizeForComparison(
      [fbStrip.cleaned, qStrip.cleaned, hintStrip.cleaned ?? ""].join(" ")
    );

    const forbiddenTokens = new Set<string>(task.forbiddenAnswerTokens);
    if (task.quantitativeCheck) {
      for (const variant of buildNumericLeakVariants(
        task.quantitativeCheck.expectedValue
      )) {
        forbiddenTokens.add(variant);
      }
    }

    for (const token of forbiddenTokens) {
      if (containsTokenBoundary(combined, token)) {
        return {
          blocked: true,
          reason: "ANSWER_LEAK",
          matchedLeakToken: token,
          sycophancyStripped,
          sanitizedFeedback: fbStrip.cleaned,
          sanitizedGuidingQuestion: qStrip.cleaned,
          sanitizedNextStepHint: hintStrip.cleaned,
        };
      }
    }
  }

  return {
    blocked: false,
    sycophancyStripped,
    sanitizedFeedback: fbStrip.cleaned,
    sanitizedGuidingQuestion: qStrip.cleaned,
    sanitizedNextStepHint: hintStrip.cleaned,
  };
}
