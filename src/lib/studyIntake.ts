import { z } from "zod";
import { stripSycophancy } from "@/lib/leakFilter";
import type {
  Course,
  Locale,
  NavigationTab,
  StudySessionPhase,
} from "@/types/learning";

/**
 * Deterministic Study-Session Context Intake Contract & Fallback Engine.
 *
 * The LLM asks up to MAX_INTAKE_QUESTIONS focused diagnostic questions to gather
 * the exact context needed for an optimal study session (goal/deadline, prior
 * knowledge/hurdle, available time & materials), then emits a structured,
 * actionable StudyIntakePlan that directly launches Socratia's workspace.
 */

export const MAX_INTAKE_QUESTIONS = 3;

export interface IntakeMessage {
  role: "user" | "assistant";
  content: string;
}

export interface IntakeCourseCatalogItem {
  id: string;
  title: string;
  profile: "quantitative" | "argumentative";
  chunks: Array<{
    id: string;
    heading: string;
    sectionLabel: string;
    conceptId: string;
    conceptTitle: string;
  }>;
}

export const IntakePlanPhaseSchema = z.object({
  id: z.enum(["warmup", "script", "tutor", "feynman"]),
  label: z.string().min(2).max(60),
  durationMinutes: z.number().int().min(2).max(45),
  targetTab: z.enum(["today", "courses", "lab", "exam"]),
  description: z.string().min(6).max(200),
});

export const StudyIntakePlanSchema = z.object({
  title: z.string().min(3).max(120),
  summary: z.string().min(10).max(320),
  totalMinutes: z.number().int().min(10).max(120),
  matchedCourseId: z.string().optional().nullable(),
  matchedPassageId: z.string().optional().nullable(),
  needsScriptUpload: z.boolean().default(false),
  recommendedStartTab: z.enum(["today", "courses", "lab", "exam"]),
  recommendedLabSubMode: z.enum(["scaffolding", "feynman"]).optional().nullable(),
  recommendedScaffolding: z
    .enum(["worked_example", "completion", "free_transfer"])
    .default("worked_example"),
  phases: z.array(IntakePlanPhaseSchema).min(2).max(4),
});

export const StudyIntakeResponseSchema = z.object({
  ready: z.boolean(),
  requestUpload: z.boolean().optional().default(false),
  question: z.string().max(320).optional().nullable(),
  rationale: z.string().max(220).optional().nullable(),
  quickReplies: z.array(z.string().min(1).max(70)).max(4).optional().default([]),
  plan: StudyIntakePlanSchema.optional().nullable(),
});

export type StudyIntakePlan = z.infer<typeof StudyIntakePlanSchema>;
export type StudyIntakeResponse = z.infer<typeof StudyIntakeResponseSchema>;

/**
 * Deterministically detects when the student says they want to upload/import
 * a script, PDF, slides, or notes — so the planner pauses and opens the upload
 * dialog instead of inventing a random topic or plan without their file.
 */
export function detectUploadIntent(text: string): boolean {
  const normalized = text.toLowerCase().trim();
  if (!normalized) return false;
  const hasUploadVerb =
    /\b(hochlad\w*|lade\b.*\bhoch|hochlade|importier\w*|anhäng\w*|einreich\w*|upload\w*|import\b|attach\w*)/i.test(
      normalized
    );
  const hasDocumentNoun =
    /\b(skript\w*|pdf\w*|datei\w*|folien|unterlagen|mitschrift\w*|vorlesung\w*|notizen|markdown|script\w*|file\w*|slides|notes|document\w*)/i.test(
      normalized
    );
  if (hasUploadVerb && hasDocumentNoun) return true;
  if (
    /\b(lade\s+(gleich|jetzt|kurz|erstmal)?\s*(noch\s*)?(ein|mein|das)\s+(skript|pdf|datei|dokument))/i.test(
      normalized
    )
  ) {
    return true;
  }
  if (
    /\b(gleich|erstmal|jetzt)\s+(ein|mein)\s+(skript|pdf)\b/i.test(normalized)
  ) {
    return true;
  }
  return false;
}

export function buildUploadPauseResponse(locale: Locale): StudyIntakeResponse {
  const isEn = locale === "en";
  return {
    ready: false,
    requestUpload: true,
    question: isEn
      ? "Upload your lecture script (.pdf, .md, or .txt) now. Once imported, we will tailor your study session directly to your material."
      : "Lade dein Skript (.pdf, .md oder .txt) jetzt hoch. Sobald es importiert ist, planen wir deine Lerneinheit direkt auf Basis deiner Datei.",
    rationale: isEn
      ? "Pauses session planning until your actual source material is available — no invented topics."
      : "Pausiert die Planung, bis dein echtes Material vorliegt – keine erfundenen Themen.",
    quickReplies: [],
    plan: null,
  };
}

export function buildCourseCatalogSummary(
  courses: Course[]
): IntakeCourseCatalogItem[] {
  return courses.map((c) => ({
    id: c.id,
    title: c.title,
    profile: c.profile,
    chunks: c.chunks.slice(0, 8).map((ch) => ({
      id: ch.id,
      heading: ch.heading,
      sectionLabel: ch.sectionLabel,
      conceptId: ch.conceptId,
      conceptTitle: ch.conceptTitle,
    })),
  }));
}

/**
 * Matches a free-text student topic against loaded courses/passages deterministically.
 */
export function matchTopicToCatalog(
  topicText: string,
  catalog: IntakeCourseCatalogItem[]
): { courseId?: string; passageId?: string } {
  const lower = topicText.toLowerCase();
  let bestCourse: IntakeCourseCatalogItem | undefined;
  let bestPassageId: string | undefined;
  let bestScore = 0;

  for (const course of catalog) {
    let courseScore = 0;
    for (const word of course.title.toLowerCase().split(/\W+/)) {
      if (word.length >= 4 && lower.includes(word)) courseScore += 3;
    }
    for (const chunk of course.chunks) {
      let chunkScore = courseScore;
      const hay = `${chunk.heading} ${chunk.conceptTitle}`.toLowerCase();
      for (const token of hay.split(/\W+/)) {
        if (token.length >= 4 && lower.includes(token)) chunkScore += 4;
      }
      if (chunkScore > bestScore) {
        bestScore = chunkScore;
        bestCourse = course;
        bestPassageId = chunk.id;
      }
    }
  }

  return bestScore >= 3
    ? { courseId: bestCourse?.id, passageId: bestPassageId }
    : {};
}

function extractRequestedMinutes(messages: IntakeMessage[]): number {
  const combined = messages.map((m) => m.content).join(" ");
  const m = combined.match(/\b(15|20|25|30|40|45|60|90)\s*(min|m\b|minuten)/i);
  if (m) return Number(m[1]);
  if (/kurz|short|quick|15/i.test(combined)) return 15;
  if (/lang|deep|ausführlich|45|60/i.test(combined)) return 45;
  return 25;
}

function inferScaffoldingFromConversation(
  messages: IntakeMessage[]
): "worked_example" | "completion" | "free_transfer" {
  const combined = messages.map((m) => m.content.toLowerCase()).join(" ");
  if (
    /(klausur|exam|prüfung|sicher|fortgeschritten|advanced|transfer|wiederholen|test)/i.test(
      combined
    )
  ) {
    return "free_transfer";
  }
  if (/(grundlagen|teilweise|etwas|medium|some|unsicher|lücken)/i.test(combined)) {
    return "completion";
  }
  return "worked_example";
}

function scalePhaseDurations(totalMinutes: number): [number, number, number, number] {
  if (totalMinutes <= 18) return [3, 6, 4, 2];
  if (totalMinutes >= 40) return [8, 16, 14, 7];
  return [5, 10, 7, 3];
}

/**
 * Deterministic fallback intake state machine (used when offline, rate-limited,
 * or if an LLM returns malformed JSON). Guarantees crisp 3-question context
 * gathering and a grounded StudyIntakePlan.
 */
export function buildDeterministicIntakeStep(params: {
  topic: string;
  messages: IntakeMessage[];
  catalog: IntakeCourseCatalogItem[];
  locale: Locale;
  forcePlan?: boolean;
}): StudyIntakeResponse {
  const { topic, messages, catalog, locale, forcePlan = false } = params;
  const isEn = locale === "en";
  const userMessages = messages.filter((m) => m.role === "user");
  const latestUserMessage =
    userMessages[userMessages.length - 1]?.content ?? topic;

  // Deterministic guard: if the student says they want to upload a script, pause and request upload
  if (!forcePlan && detectUploadIntent(latestUserMessage)) {
    return buildUploadPauseResponse(locale);
  }

  // Count follow-up answers after the initial topic
  const userTurns = userMessages.length;

  if (!forcePlan && userTurns <= 1) {
    return {
      ready: false,
      requestUpload: false,
      question: isEn
        ? `What is your main goal with "${topic}" today, and how much time do you have?`
        : `Was ist dein genaues Ziel für „${topic}“ heute, und wie viel Zeit hast du eingeplant?`,
      rationale: isEn
        ? "Aligns pacing and depth to your time budget."
        : "Passt Tempo und Tiefe exakt an dein Zeitfenster an.",
      quickReplies: isEn
        ? [
            "25 min · Understand core mechanism",
            "45 min · Deep exam prep",
            "15 min · Quick active recall",
          ]
        : [
            "25 Min. · Kernmechanismus verstehen",
            "45 Min. · Intensive Klausurvorbereitung",
            "15 Min. · Schneller Active-Recall-Check",
          ],
      plan: null,
    };
  }

  if (!forcePlan && userTurns === 2) {
    return {
      ready: false,
      requestUpload: false,
      question: isEn
        ? "Where do you currently stand on this topic — brand new, partial intuition, or ready for exam-style transfer?"
        : "Wo stehst du bei diesem Thema gerade — ganz neu, grobes Verständnis mit Lücken oder schon klausurfit?",
      rationale: isEn
        ? "Calibrates scaffolding between Worked Examples, Completion, and Free Transfer."
        : "Steuert das Scaffolding zwischen Worked Example, Lücken-Übung und freiem Transfer.",
      quickReplies: isEn
        ? [
            "Brand new — start step by step",
            "Know the basics, stuck on application",
            "Ready to test under exam conditions",
          ]
        : [
            "Ganz neu — Schritt für Schritt starten",
            "Grundlagen da, aber unsicher beim Anwenden",
            "Bereit für Prüfungs- und Transferaufgaben",
          ],
      plan: null,
    };
  }

  if (!forcePlan && userTurns === 3) {
    const matched = matchTopicToCatalog(topic, catalog);
    return {
      ready: false,
      requestUpload: false,
      question: matched.courseId
        ? isEn
          ? "We found a matching script already loaded in Socratia. Do you want to work directly with it, or focus mainly on Socratic practice / Feynman explanation?"
          : "Zu diesem Thema liegt bereits ein passendes Skript in Socratia vor. Möchtest du direkt am Skript starten oder lieber direkt im Tutor / Feynman-Modus üben?"
        : isEn
          ? "Do you have a lecture PDF or notes you want to import for this topic, or should we start with structured active recall & Feynman practice?"
          : "Hast du ein Vorlesungsskript (PDF/Markdown) zum Hochladen dabei, oder starten wir direkt mit aktivem Abruf & Feynman-Übung?",
      rationale: isEn
        ? "Selects the best starting workspace without split attention."
        : "Wählt den passenden Einstieg ohne unnötige Umwege.",
      quickReplies: matched.courseId
        ? isEn
          ? [
              "Start in the script + Socratic Tutor",
              "Jump into Practice Lab & Feynman",
              "Test myself in Exam Check (No-AI)",
            ]
          : [
              "Direkt am Skript + Sokratischer Tutor",
              "Ins Übungslabor & Feynman-Modus",
              "Direkt im Prüfungs-Check (No-AI) testen",
            ]
        : isEn
          ? [
              "I'll import my PDF / Markdown script",
              "Start with existing courses for now",
            ]
          : [
              "Ich lade mein PDF-/Markdown-Skript hoch",
              "Erstmal mit den vorhandenen Kursen starten",
            ],
      plan: null,
    };
  }

  // Build grounded personalized study plan
  const combinedText = `${topic} ${messages.map((m) => m.content).join(" ")}`;
  const matched = matchTopicToCatalog(combinedText, catalog);
  const totalMinutes = extractRequestedMinutes(messages);
  const [d1, d2, d3, d4] = scalePhaseDurations(totalMinutes);
  const scaffolding = inferScaffoldingFromConversation(messages);

  const wantsExam = /(exam check|prüfungs-check|no-ai|klausurtest)/i.test(
    combinedText
  );
  const wantsLab = /(feynman|übungslabor|practice lab|anwenden)/i.test(
    combinedText
  );
  const wantsUpload = /(pdf|hochladen|import|eigenes skript)/i.test(combinedText);

  const recommendedStartTab: NavigationTab = wantsExam
    ? "exam"
    : wantsLab
      ? "lab"
      : matched.courseId
        ? "courses"
        : "courses";

  const phases: StudySessionPhase[] = isEn
    ? [
        {
          id: "warmup",
          label: "FSRS Warmup",
          durationMinutes: d1,
          targetTab: "today",
          description: `Prime memory with quick active retrieval around "${topic}".`,
        },
        {
          id: "script",
          label: "Focused Script",
          durationMinutes: d2,
          targetTab: "courses",
          description: matched.courseId
            ? "Read the matched passage, toggle Structure View, and anchor 1–2 recall cards."
            : "Import your lecture script (.pdf/.md) or inspect the related core passage.",
        },
        {
          id: "tutor",
          label:
            scaffolding === "worked_example"
              ? "Worked Example"
              : scaffolding === "completion"
                ? "Completion Lab"
                : "Transfer Practice",
          durationMinutes: d3,
          targetTab: wantsExam ? "exam" : "lab",
          description:
            scaffolding === "worked_example"
              ? "Step through a worked example with self-explanation checkpoints."
              : scaffolding === "completion"
                ? "Fill in the key intermediate steps without jumping to solutions."
                : "Solve an unassisted transfer problem and verify calibration.",
        },
        {
          id: "feynman",
          label: "Feynman Wrap-Up",
          durationMinutes: d4,
          targetTab: "lab",
          description: `Explain "${topic}" in your own words to expose any remaining causal gaps.`,
        },
      ]
    : [
        {
          id: "warmup",
          label: "FSRS-Warmup",
          durationMinutes: d1,
          targetTab: "today",
          description: `Gedächtnis mit kurzem aktivem Abruf rund um „${topic}“ aktivieren.`,
        },
        {
          id: "script",
          label: "Skript fokussiert",
          durationMinutes: d2,
          targetTab: "courses",
          description: matched.courseId
            ? "Passende Skriptstelle lesen, Struktur-Blick prüfen und 1–2 Karten verankern."
            : "Eigenes Skript (.pdf/.md) importieren oder verwandten Kernabschnitt öffnen.",
        },
        {
          id: "tutor",
          label:
            scaffolding === "worked_example"
              ? "Worked Example"
              : scaffolding === "completion"
                ? "Lücken-Übung"
                : "Transfer-Übung",
          durationMinutes: d3,
          targetTab: wantsExam ? "exam" : "lab",
          description:
            scaffolding === "worked_example"
              ? "Geleitetes Musterbeispiel mit Self-Explanation-Zwischenfragen durcharbeiten."
              : scaffolding === "completion"
                ? "Zentrale Zwischenschritte eigenständig ergänzen statt nur zu lesen."
                : "Eigenständige Transferaufgabe lösen und Sicherheit kalibrieren.",
        },
        {
          id: "feynman",
          label: "Feynman-Abschluss",
          durationMinutes: d4,
          targetTab: "lab",
          description: `„${topic}“ frei in eigenen Worten erklären, um letzte Kausallücken zu schließen.`,
        },
      ];

  return {
    ready: true,
    requestUpload: false,
    question: null,
    rationale: null,
    quickReplies: [],
    plan: {
      title: isEn
        ? `${totalMinutes}-Min Session · ${topic}`
        : `${totalMinutes}-Min-Einheit · ${topic}`,
      summary: isEn
        ? `Tailored ${totalMinutes}-minute session calibrated to your current level (${scaffolding.replace("_", " ")}), moving from targeted script grounding into active transfer and Feynman synthesis.`
        : `Maßgeschneiderte ${totalMinutes}-Minuten-Einheit passend zu deinem Stand (${
            scaffolding === "worked_example"
              ? "Schritt-für-Schritt-Einstieg"
              : scaffolding === "completion"
                ? "geführte Anwendung"
                : "Prüfungstransfer"
          }) — von gezielter Skriptarbeit über aktive Übung bis zum Feynman-Abschluss.`,
      totalMinutes,
      matchedCourseId: matched.courseId ?? null,
      matchedPassageId: matched.passageId ?? null,
      needsScriptUpload: !matched.courseId || wantsUpload,
      recommendedStartTab,
      recommendedLabSubMode: wantsLab ? "feynman" : "scaffolding",
      recommendedScaffolding: scaffolding,
      phases,
    },
  };
}

/**
 * Sanitizes and enforces deterministic invariants on any LLM intake payload:
 * - Anti-sycophancy stripping on questions/summaries
 * - Hard cap at MAX_INTAKE_QUESTIONS so the LLM never loops indefinitely
 * - Validates matchedCourseId / matchedPassageId against the real catalog
 */
export function enforceIntakeContract(params: {
  raw: unknown;
  topic: string;
  messages: IntakeMessage[];
  catalog: IntakeCourseCatalogItem[];
  locale: Locale;
  forcePlan?: boolean;
}): StudyIntakeResponse {
  const { raw, topic, messages, catalog, locale, forcePlan = false } = params;
  const userMessages = messages.filter((m) => m.role === "user");
  const latestUserMessage =
    userMessages[userMessages.length - 1]?.content ?? topic;

  // Deterministic override: never let the LLM invent a random topic when user says they are uploading a script
  if (!forcePlan && detectUploadIntent(latestUserMessage)) {
    return buildUploadPauseResponse(locale);
  }

  const userTurns = userMessages.length;
  const mustFinish = forcePlan || userTurns > MAX_INTAKE_QUESTIONS;

  const parsed = StudyIntakeResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return buildDeterministicIntakeStep({
      topic,
      messages,
      catalog,
      locale,
      forcePlan: mustFinish,
    });
  }

  const data = parsed.data;

  if (data.requestUpload && !forcePlan) {
    return buildUploadPauseResponse(locale);
  }

  // Enforce hard question cap
  if (mustFinish && (!data.ready || !data.plan)) {
    return buildDeterministicIntakeStep({
      topic,
      messages,
      catalog,
      locale,
      forcePlan: true,
    });
  }

  if (!data.ready) {
    const cleanQ = stripSycophancy(data.question ?? "").cleaned.trim();
    if (!cleanQ) {
      return buildDeterministicIntakeStep({
        topic,
        messages,
        catalog,
        locale,
        forcePlan: false,
      });
    }
    return {
      ready: false,
      requestUpload: false,
      question: cleanQ,
      rationale: data.rationale
        ? stripSycophancy(data.rationale).cleaned.trim()
        : null,
      quickReplies: (data.quickReplies ?? []).slice(0, 4),
      plan: null,
    };
  }

  // Validate matchedCourseId / matchedPassageId against real loaded courses
  if (!data.plan) {
    return buildDeterministicIntakeStep({
      topic,
      messages,
      catalog,
      locale,
      forcePlan: true,
    });
  }

  const validCourse = catalog.find((c) => c.id === data.plan?.matchedCourseId);
  const validPassage = validCourse?.chunks.find(
    (ch) => ch.id === data.plan?.matchedPassageId
  );
  const fallbackMatch = validCourse
    ? { courseId: validCourse.id, passageId: validPassage?.id ?? validCourse.chunks[0]?.id }
    : matchTopicToCatalog(
        `${topic} ${messages.map((m) => m.content).join(" ")}`,
        catalog
      );

  return {
    ready: true,
    requestUpload: false,
    question: null,
    rationale: null,
    quickReplies: [],
    plan: {
      ...data.plan,
      title: stripSycophancy(data.plan.title).cleaned.trim() || data.plan.title,
      summary:
        stripSycophancy(data.plan.summary).cleaned.trim() || data.plan.summary,
      matchedCourseId: fallbackMatch.courseId ?? null,
      matchedPassageId: fallbackMatch.passageId ?? null,
      needsScriptUpload:
        data.plan.needsScriptUpload || !fallbackMatch.courseId,
    },
  };
}
