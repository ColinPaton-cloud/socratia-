import { z } from "zod";

/**
 * Strict, bounded Zod schemas for all public API route payloads (AGENTS.md §4).
 * Replaces loose `z.any()` definitions to prevent oversized/malformed payloads
 * and untrusted structure injection.
 */

export const ScriptChunkApiSchema = z
  .object({
    id: z.string().min(1).max(120),
    order: z.number().int().min(0).max(500).optional().default(1),
    sectionLabel: z.string().max(160),
    pageNumber: z.number().int().min(0).max(10000).optional().default(1),
    heading: z.string().max(240),
    conceptId: z.string().min(1).max(120),
    conceptTitle: z.string().max(240),
    content: z.string().max(15_000),
    keyTerms: z.array(z.string().max(80)).max(25).optional().default([]),
  })
  .passthrough();

export const TutorSessionApiSchema = z
  .object({
    taskId: z.string().min(1).max(120),
    courseId: z.string().min(1).max(120),
    conceptId: z.string().min(1).max(120),
    hintLevel: z.union([
      z.literal(0),
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
    ]),
    attemptCount: z.number().int().min(0).max(500),
    usedAnyHint: z.boolean(),
    requiresTransferCheck: z.boolean(),
    transferCheckPassed: z.boolean(),
    solved: z.boolean(),
    messages: z
      .array(
        z
          .object({
            id: z.string().max(120),
            role: z.enum(["student", "tutor"]),
            content: z.string().max(4000),
          })
          .passthrough()
      )
      .max(80),
  })
  .passthrough();

export const PracticeTaskApiSchema = z
  .object({
    id: z.string().min(1).max(120),
    courseId: z.string().min(1).max(120),
    conceptId: z.string().min(1).max(120),
    conceptTitle: z.string().max(240),
    passageId: z.string().min(1).max(120),
    profile: z.enum(["quantitative", "argumentative"]),
    title: z.string().min(1).max(240),
    prompt: z.string().min(1).max(3000),
    modelSolution: z.string().max(4000),
    forbiddenAnswerTokens: z.array(z.string().max(100)).max(30).default([]),
    conceptualHint: z.string().max(1500),
    methodHint: z.string().max(1500),
    analogousMiniExample: z.string().max(1500),
    transferControlTask: z
      .object({
        prompt: z.string().max(2000),
        modelAnswer: z.string().max(2000).optional(),
        expectedKeywords: z.array(z.string().max(80)).max(20).optional(),
      })
      .passthrough(),
  })
  .passthrough();

export const IntakeCatalogItemApiSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(200),
  profile: z.enum(["quantitative", "argumentative"]),
  chunks: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        heading: z.string().max(240),
        sectionLabel: z.string().max(160),
        conceptId: z.string().min(1).max(120),
        conceptTitle: z.string().max(240),
      })
    )
    .max(20),
});
