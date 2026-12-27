import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { isGeminiConfigured } from "@/lib/geminiClient";
import type { Course, Locale } from "@/types/learning";

/**
 * Zod-validated server-side Gemini enrichment for uploaded university PDFs/Markdown scripts.
 * Transforms raw uploaded chunks into real domain-specific starter FSRS recall cards,
 * sharper practice tasks, and tailored No-AI exam questions — strictly grounded in the
 * uploaded passage IDs, with 100% graceful fallback to deterministic parsing.
 */

const EnrichedCardSchema = z.object({
  passageId: z.string().min(1),
  front: z.string().min(8).max(260),
  back: z.string().min(8).max(420),
});

const EnrichedTaskSchema = z.object({
  passageId: z.string().min(1),
  title: z.string().min(4).max(120),
  prompt: z.string().min(15).max(600),
  conceptualHint: z.string().min(10).max(320),
  methodHint: z.string().min(10).max(320),
  analogousMiniExample: z.string().min(10).max(360),
  selfExplanationQuestion: z.string().min(10).max(260),
  selfExplanationModelAnswer: z.string().min(10).max(320),
  expectedKeywords: z.array(z.string().min(2)).min(1).max(6),
});

const EnrichedExamSchema = z.object({
  passageId: z.string().min(1),
  title: z.string().min(4).max(120),
  prompt: z.string().min(15).max(500),
  referenceExplanation: z.string().min(15).max(460),
  expectedKeywords: z.array(z.string().min(2)).min(2).max(6),
});

const ScriptEnrichmentSchema = z.object({
  starterCards: z.array(EnrichedCardSchema).max(6),
  tasks: z.array(EnrichedTaskSchema).max(3),
  examQuestions: z.array(EnrichedExamSchema).max(3),
});

export interface StarterRecallCardDraft {
  passageId: string;
  sectionLabel: string;
  conceptId: string;
  conceptTitle: string;
  front: string;
  back: string;
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) return JSON.parse(fenced[1].trim());
    const s = trimmed.indexOf("{");
    const e = trimmed.lastIndexOf("}");
    if (s !== -1 && e > s) return JSON.parse(trimmed.slice(s, e + 1));
    throw new Error("Invalid JSON from enrichment model");
  }
}

export async function enrichUploadedCourseWithGemini(params: {
  course: Course;
  locale: Locale;
  forceSkip?: boolean;
}): Promise<{
  course: Course;
  starterCards: StarterRecallCardDraft[];
  aiEnriched: boolean;
}> {
  const { course, locale, forceSkip = false } = params;

  // Always build deterministic baseline starter cards from inline recalls
  const fallbackCards: StarterRecallCardDraft[] = course.chunks
    .slice(0, 3)
    .filter((c) => Boolean(c.inlineRecall))
    .map((c) => ({
      passageId: c.id,
      sectionLabel: c.sectionLabel,
      conceptId: c.conceptId,
      conceptTitle: c.conceptTitle,
      front: c.inlineRecall!.question,
      back: c.inlineRecall!.answer,
    }));

  if (forceSkip || !isGeminiConfigured()) {
    return { course, starterCards: fallbackCards, aiEnriched: false };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const ai = new GoogleGenAI(
      process.env.GOOGLE_GENAI_USE_VERTEXAI === "true"
        ? { apiKey, vertexai: true }
        : { apiKey }
    );

    // Send up to the first 6 chunks (capped length) for fast, focused extraction
    const sampleChunks = course.chunks.slice(0, 6).map((c) => ({
      passageId: c.id,
      sectionLabel: c.sectionLabel,
      heading: c.heading,
      content: c.content.slice(0, 1100),
    }));

    const langDirective =
      locale === "en"
        ? "Write all generated cards, tasks, hints, and exam questions in ENGLISH (or match the exact language of the uploaded script if it is clearly German)."
        : "Formuliere alle generierten Karten, Aufgaben, Hinweise und Prüfungsfragen auf DEUTSCH (oder in der Sprache des hochgeladenen Skripts).";

    const prompt = [
      "You are an evidence-based university instructional designer for Socratia.",
      langDirective,
      "Generate strictly script-grounded study materials from the supplied lecture chunks.",
      "RULES:",
      "- Use ONLY exact `passageId` values provided in the input.",
      "- Preserve any LaTeX math using $...$.",
      "- Create 3 to 5 crisp active-recall flashcards (`starterCards`) testing causal mechanisms, definitions, or formulas (never trivia).",
      "- Create 2 to 3 realistic application tasks (`tasks`) with conceptualHint, methodHint, analogousMiniExample, selfExplanationQuestion, selfExplanationModelAnswer, and expectedKeywords.",
      "- Create 2 to 3 delayed-transfer No-AI exam questions (`examQuestions`) with referenceExplanation and expectedKeywords.",
      "- Output ONLY valid JSON matching: { starterCards: [{passageId, front, back}], tasks: [{passageId, title, prompt, conceptualHint, methodHint, analogousMiniExample, selfExplanationQuestion, selfExplanationModelAnswer, expectedKeywords}], examQuestions: [{passageId, title, prompt, referenceExplanation, expectedKeywords}] }.",
      `COURSE: ${course.title} (Profile: ${course.profile})`,
      `CHUNKS: ${JSON.stringify(sampleChunks)}`,
    ].join("\n\n");

    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", temperature: 0.25 },
    });

    const raw = extractJson(response.text ?? "");
    const parsed = ScriptEnrichmentSchema.safeParse(raw);
    if (!parsed.success) {
      return { course, starterCards: fallbackCards, aiEnriched: false };
    }

    const chunkMap = new Map(course.chunks.map((c) => [c.id, c]));

    const starterCards: StarterRecallCardDraft[] = parsed.data.starterCards
      .map((card) => {
        const chunk = chunkMap.get(card.passageId);
        if (!chunk) return null;
        return {
          passageId: chunk.id,
          sectionLabel: chunk.sectionLabel,
          conceptId: chunk.conceptId,
          conceptTitle: chunk.conceptTitle,
          front: card.front,
          back: card.back,
        };
      })
      .filter((x): x is StarterRecallCardDraft => Boolean(x));

    const enrichedTasks = parsed.data.tasks
      .map((t, idx) => {
        const chunk = chunkMap.get(t.passageId);
        if (!chunk) return null;
        return {
          id: `${chunk.id}-ai-task-${idx + 1}`,
          courseId: course.id,
          conceptId: chunk.conceptId,
          conceptTitle: chunk.conceptTitle,
          passageId: chunk.id,
          profile: course.profile,
          title: t.title,
          prompt: t.prompt,
          modelSolution: t.selfExplanationModelAnswer,
          forbiddenAnswerTokens: t.expectedKeywords.slice(0, 2),
          analogousMiniExample: t.analogousMiniExample,
          transferControlTask: {
            prompt:
              locale === "en"
                ? `Transfer Check: How does your conclusion in "${t.title}" change if the key assumption from ${chunk.sectionLabel} is reversed?`
                : `Transfer-Kontrollaufgabe: Wie ändert sich deine Schlussfolgerung in „${t.title}“, wenn sich die zentrale Annahme aus ${chunk.sectionLabel} umkehrt?`,
            expectedKeywords: t.expectedKeywords,
            modelAnswer: t.selfExplanationModelAnswer,
          },
          workedExampleSteps: [
            {
              stepNumber: 1,
              title:
                locale === "en"
                  ? "Identify core script mechanism"
                  : "Kernmechanismus im Skript isolieren",
              body: `${chunk.sectionLabel}: ${chunk.keyTerms.join(", ") || chunk.heading}.`,
            },
            {
              stepNumber: 2,
              title:
                locale === "en"
                  ? "Apply causal reasoning"
                  : "Kausalzusammenhang anwenden",
              body: t.selfExplanationModelAnswer,
              selfExplanationQuestion: t.selfExplanationQuestion,
              selfExplanationExpectedKeywords: t.expectedKeywords,
              selfExplanationModelAnswer: t.selfExplanationModelAnswer,
            },
          ],
          completionSteps: [
            {
              stepNumber: 1,
              title:
                locale === "en"
                  ? "Script foundation (given)"
                  : "Skript-Grundlage (vorgegeben)",
              prompt: chunk.sectionLabel,
              prefilled: chunk.heading,
              isBlank: false,
            },
            {
              stepNumber: 2,
              title:
                locale === "en"
                  ? "Complete key reasoning step"
                  : "Zentralen Zwischenschritt ergänzen",
              prompt: t.selfExplanationQuestion,
              isBlank: true,
              expectedKeywords: t.expectedKeywords,
            },
          ],
          conceptualHint: t.conceptualHint,
          methodHint: t.methodHint,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const enrichedExams = parsed.data.examQuestions
      .map((q, idx) => {
        const chunk = chunkMap.get(q.passageId);
        if (!chunk) return null;
        return {
          id: `${chunk.id}-ai-exam-${idx + 1}`,
          courseId: course.id,
          conceptId: chunk.conceptId,
          conceptTitle: chunk.conceptTitle,
          passageId: chunk.id,
          profile: course.profile,
          title: q.title,
          prompt: q.prompt,
          rubricChecklist: [
            {
              id: "ai-k1",
              criterion:
                locale === "en"
                  ? "Core domain concepts from script accurately applied"
                  : "Zentrale Fachbegriffe aus dem Skript korrekt angewendet",
              expectedKeywords: q.expectedKeywords,
            },
            {
              id: "ai-k2",
              criterion:
                locale === "en"
                  ? "Causal mechanism / implication articulated"
                  : "Kausaler Zusammenhang / Folge begründet",
              expectedKeywords: [
                "because",
                "therefore",
                "leads",
                "causes",
                "increases",
                "decreases",
                "weil",
                "daher",
                "führt",
                "sinkt",
                "steigt",
                "folge",
              ],
            },
          ],
          referenceExplanation: q.referenceExplanation,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      course: {
        ...course,
        tasks: enrichedTasks.length > 0 ? enrichedTasks : course.tasks,
        examQuestions:
          enrichedExams.length > 0 ? enrichedExams : course.examQuestions,
      },
      starterCards: starterCards.length > 0 ? starterCards : fallbackCards,
      aiEnriched: true,
    };
  } catch (err) {
    console.warn("[scriptEnricher] fallback to deterministic parser:", err);
    return { course, starterCards: fallbackCards, aiEnriched: false };
  }
}
