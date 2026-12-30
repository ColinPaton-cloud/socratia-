import { z } from "zod";
import type { PersistedLearningState } from "@/types/learning";

/**
 * Zod runtime validation for persisted browser storage state (IndexedDB / LocalStorage).
 * Rejects corrupted, truncated, or tampered local state cleanly instead of crashing the app.
 */

const FsrsSettingsSchema = z.object({
  desiredRetention: z.number().min(0.7).max(0.97),
  easyDays: z.array(z.number().int().min(0).max(6)).max(7),
});

const PersistedCardSchema = z
  .object({
    id: z.string().min(1),
    courseId: z.string().min(1),
    conceptId: z.string().min(1),
    conceptTitle: z.string(),
    passageId: z.string(),
    sectionLabel: z.string(),
    front: z.string(),
    back: z.string(),
    fsrs: z
      .object({
        due: z.string(),
        stability: z.number(),
        difficulty: z.number(),
        reps: z.number(),
        lapses: z.number(),
        state: z.number(),
      })
      .passthrough(),
  })
  .passthrough();

const PersistedCourseSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string(),
    semester: z.string(),
    profile: z.enum(["quantitative", "argumentative"]),
    chunks: z.array(
      z
        .object({
          id: z.string().min(1),
          heading: z.string(),
          content: z.string(),
          conceptId: z.string(),
          conceptTitle: z.string(),
          sectionLabel: z.string(),
        })
        .passthrough()
    ),
    concepts: z.array(z.object({ id: z.string(), title: z.string() }).passthrough()),
    tasks: z.array(z.object({ id: z.string(), title: z.string() }).passthrough()),
    examQuestions: z.array(
      z.object({ id: z.string(), title: z.string() }).passthrough()
    ),
  })
  .passthrough();

const BktStateSchema = z
  .object({
    conceptId: z.string().min(1),
    courseId: z.string().min(1),
    conceptTitle: z.string(),
    pKnown: z.number().min(0).max(1),
    mastered: z.boolean(),
  })
  .passthrough();

const ExamAttemptSchema = z
  .object({
    id: z.string().min(1),
    questionId: z.string().min(1),
    courseId: z.string().min(1),
    conceptId: z.string().min(1),
    confidence: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
    ]),
    isCorrect: z.boolean(),
    isFirstAttempt: z.boolean(),
  })
  .passthrough();

export const PersistedLearningStateSchema = z.object({
  version: z.number().int().min(1).max(20),
  courses: z.array(PersistedCourseSchema).max(100),
  cards: z.array(PersistedCardSchema).max(5000),
  bktStates: z.record(z.string(), BktStateSchema),
  examAttempts: z.array(ExamAttemptSchema).max(5000),
  fsrsSettings: FsrsSettingsSchema,
  activeCourseId: z.string(),
  theme: z.enum(["light", "dark"]),
  readingFont: z.enum(["sans", "serif"]).optional(),
  locale: z.enum(["en", "de"]).optional(),
});

export function parsePersistedLearningState(
  raw: unknown
): PersistedLearningState | null {
  const parsed = PersistedLearningStateSchema.safeParse(raw);
  if (!parsed.success) return null;
  return parsed.data as unknown as PersistedLearningState;
}
