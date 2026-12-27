import { z } from "zod";
import type { PassageCitation, ScriptChunk } from "@/types/learning";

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
  chunks: ScriptChunk[]
): TutorResponsePayload {
  const parsed = TutorResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      feedback: ABSTENTION_MESSAGE_DE,
      guidingQuestion:
        "Auf welchen konkreten Abschnitt im vorliegenden Skript möchtest du deine Frage beziehen?",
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
      feedback: ABSTENTION_MESSAGE_DE,
      guidingQuestion:
        "Welcher Abschnitt deines Skripts bildet die Grundlage für deine Überlegung?",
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
  chunks: ScriptChunk[]
): FeynmanEvaluationPayload {
  const parsed = FeynmanEvaluationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      korrektErfasst: [],
      fehlendeKausalglieder: [],
      konkreteDenkfehler: [],
      praeziseRueckfrage: ABSTENTION_MESSAGE_DE,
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
      praeziseRueckfrage: ABSTENTION_MESSAGE_DE,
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
  chunks: ScriptChunk[]
): ArgumentativeRubricPayload {
  const parsed = ArgumentativeRubricSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      these: { erfuellt: "fehlend", begruendung: ABSTENTION_MESSAGE_DE },
      beleg: { erfuellt: "fehlend", begruendung: "Kein Skriptbeleg gefunden." },
      gegenargument: {
        erfuellt: "fehlend",
        begruendung: "Kein Skriptbeleg gefunden.",
      },
      quellenbindung: {
        erfuellt: "fehlend",
        begruendung: "Keine gültige Passage referenziert.",
      },
      praeziseRueckfrage:
        "Auf welche konkrete Textstelle oder Norm im Skript stützt sich deine Argumentation?",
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
      these: { erfuellt: "fehlend", begruendung: ABSTENTION_MESSAGE_DE },
      beleg: { erfuellt: "fehlend", begruendung: "Nicht im Skript belegt." },
      gegenargument: {
        erfuellt: "fehlend",
        begruendung: "Nicht im Skript belegt.",
      },
      quellenbindung: {
        erfuellt: "fehlend",
        begruendung: "Keine gültige Skript-Passage verknüpft.",
      },
      praeziseRueckfrage:
        "Welche Passage aus dem hochgeladenen Skript möchtest du als Grundlage heranziehen?",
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
