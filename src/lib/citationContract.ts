import { z } from "zod";
import type { Locale, PassageCitation, ScriptChunk } from "@/types/learning";

/**
 * Strict Citation Contract & Abstention Path (AGENTS.md §1).
 *
 * Every LLM output must conform to a typed Zod schema with Passage-IDs
 * referencing actual chunks from the uploaded script.
 * If the validated citations array is empty, the Abstention path is FORCED.
 */

export const PassageCitationSchema = z.object({
  passageId: z.string().min(1),
  label: z.string().optional().default("Skript-Passage"),
  quoteSnippet: z.string().min(1).max(1200),
});

export const TutorResponseSchema = z.object({
  feedback: z.string().min(1),
  guidingQuestion: z.string().min(1),
  nextStepHint: z.string().optional(),
  citations: z.array(PassageCitationSchema),
  abstained: z.boolean().default(false),
});

export type TutorResponsePayload = z.infer<typeof TutorResponseSchema>;

export const FeynmanEvaluationSchema = z.object({
  korrektErfasst: z.array(z.string()),
  fehlendeKausalglieder: z.array(z.string()),
  konkreteDenkfehler: z.array(z.string()),
  praeziseRueckfrage: z.string().min(1),
  citations: z.array(PassageCitationSchema),
  abstained: z.boolean().default(false),
});

export type FeynmanEvaluationPayload = z.infer<typeof FeynmanEvaluationSchema>;

export const RubricCriterionSchema = z.object({
  erfuellt: z.enum(["vollstaendig", "teilweise", "fehlend"]),
  begruendung: z.string().min(1),
});

export const ArgumentativeRubricSchema = z.object({
  these: RubricCriterionSchema,
  beleg: RubricCriterionSchema,
  gegenargument: RubricCriterionSchema,
  quellenbindung: RubricCriterionSchema,
  praeziseRueckfrage: z.string().min(1),
  citations: z.array(PassageCitationSchema),
  abstained: z.boolean().default(false),
});

export type ArgumentativeRubricPayload = z.infer<
  typeof ArgumentativeRubricSchema
>;

export const ABSTENTION_MESSAGE_DE =
  "Diese Information ist in den hochgeladenen Skript-Passagen nicht belegt. Ich antworte ausschließlich auf Basis deines Skripts — prüfe bitte, ob das Thema im aktuellen Abschnitt vorkommt oder lade das zugehörige Kapitel hoch.";

export const ABSTENTION_MESSAGE_EN =
  "This information is not supported by the uploaded script passages. I answer strictly based on your script — please check whether this topic appears in the current section or upload the relevant chapter.";

export function getAbstentionMessage(locale: Locale = "de"): string {
  return locale === "en" ? ABSTENTION_MESSAGE_EN : ABSTENTION_MESSAGE_DE;
}

/**
 * Validates citations against actual ScriptChunks.
 * Strips hallucinated or non-existent passageIds and normalizes labels to the real sectionLabel.
 */
export function validateCitationsAgainstScript(
  citations: PassageCitation[],
  chunks: ScriptChunk[]
): PassageCitation[] {
  const chunkMap = new Map(chunks.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const valid: PassageCitation[] = [];

  for (const citation of citations) {
    const realChunk = chunkMap.get(citation.passageId);
    if (!realChunk || seen.has(realChunk.id)) continue;
    seen.add(realChunk.id);
    valid.push({
      passageId: realChunk.id,
      label: realChunk.sectionLabel,
      quoteSnippet: citation.quoteSnippet.trim().slice(0, 220),
    });
  }

  return valid;
}

/**
 * Enforces the strict Citation Contract for Tutor responses.
 * Empty valid citations ALWAYS trigger the Abstention path.
 */
export function enforceTutorCitationContract(
  raw: unknown,
  chunks: ScriptChunk[],
  locale: Locale = "de"
): TutorResponsePayload {
  const abstentionMsg = getAbstentionMessage(locale);
  const parsed = TutorResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      feedback: abstentionMsg,
      guidingQuestion:
        locale === "en"
          ? "Which specific section of your script would you like to anchor this question to?"
          : "Auf welchen konkreten Abschnitt im vorliegenden Skript möchtest du deine Frage beziehen?",
      citations: [],
      abstained: true,
    };
  }

  const validCitations = validateCitationsAgainstScript(
    parsed.data.citations,
    chunks
  );

  if (parsed.data.abstained || validCitations.length === 0) {
    return {
      feedback: abstentionMsg,
      guidingQuestion:
        locale === "en"
          ? "Which passage of your script forms the basis for your reasoning?"
          : "Welcher Abschnitt deines Skripts bildet die Grundlage für deine Überlegung?",
      citations: [],
      abstained: true,
    };
  }

  return {
    ...parsed.data,
    citations: validCitations,
    abstained: false,
  };
}

/**
 * Enforces the strict Citation Contract for Feynman evaluations.
 */
export function enforceFeynmanCitationContract(
  raw: unknown,
  chunks: ScriptChunk[],
  locale: Locale = "de"
): FeynmanEvaluationPayload {
  const abstentionMsg = getAbstentionMessage(locale);
  const parsed = FeynmanEvaluationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      korrektErfasst: [],
      fehlendeKausalglieder: [],
      konkreteDenkfehler: [],
      praeziseRueckfrage: abstentionMsg,
      citations: [],
      abstained: true,
    };
  }

  const validCitations = validateCitationsAgainstScript(
    parsed.data.citations,
    chunks
  );

  if (parsed.data.abstained || validCitations.length === 0) {
    return {
      korrektErfasst: [],
      fehlendeKausalglieder: [],
      konkreteDenkfehler: [],
      praeziseRueckfrage: abstentionMsg,
      citations: [],
      abstained: true,
    };
  }

  return {
    ...parsed.data,
    citations: validCitations,
    abstained: false,
  };
}

/**
 * Enforces the strict Citation Contract for Argumentative (Law/Humanities) rubric evaluations.
 */
export function enforceArgumentativeCitationContract(
  raw: unknown,
  chunks: ScriptChunk[],
  locale: Locale = "de"
): ArgumentativeRubricPayload {
  const abstentionMsg = getAbstentionMessage(locale);
  const parsed = ArgumentativeRubricSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      these: { erfuellt: "fehlend", begruendung: abstentionMsg },
      beleg: {
        erfuellt: "fehlend",
        begruendung:
          locale === "en" ? "No script evidence found." : "Kein Skriptbeleg gefunden.",
      },
      gegenargument: {
        erfuellt: "fehlend",
        begruendung:
          locale === "en" ? "No script evidence found." : "Kein Skriptbeleg gefunden.",
      },
      quellenbindung: {
        erfuellt: "fehlend",
        begruendung:
          locale === "en"
            ? "No valid passage referenced."
            : "Keine gültige Passage referenziert.",
      },
      praeziseRueckfrage:
        locale === "en"
          ? "Which specific passage or statutory rule in the script supports your argument?"
          : "Auf welche konkrete Textstelle oder Norm im Skript stützt sich deine Argumentation?",
      citations: [],
      abstained: true,
    };
  }

  const validCitations = validateCitationsAgainstScript(
    parsed.data.citations,
    chunks
  );

  if (parsed.data.abstained || validCitations.length === 0) {
    return {
      these: { erfuellt: "fehlend", begruendung: abstentionMsg },
      beleg: {
        erfuellt: "fehlend",
        begruendung:
          locale === "en" ? "Not supported in script." : "Nicht im Skript belegt.",
      },
      gegenargument: {
        erfuellt: "fehlend",
        begruendung:
          locale === "en" ? "Not supported in script." : "Nicht im Skript belegt.",
      },
      quellenbindung: {
        erfuellt: "fehlend",
        begruendung:
          locale === "en"
            ? "No valid script passage linked."
            : "Keine gültige Skript-Passage verknüpft.",
      },
      praeziseRueckfrage:
        locale === "en"
          ? "Which passage from the uploaded script do you want to base your claim on?"
          : "Welche Passage aus dem hochgeladenen Skript möchtest du als Grundlage heranziehen?",
      citations: [],
      abstained: true,
    };
  }

  return {
    ...parsed.data,
    citations: validCitations,
    abstained: false,
  };
}
