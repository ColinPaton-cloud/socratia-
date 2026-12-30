import { describe, expect, it } from "vitest";
import {
  buildDeterministicIntakeStep,
  detectUploadIntent,
  enforceIntakeContract,
  matchTopicToCatalog,
  type IntakeCourseCatalogItem,
} from "@/lib/studyIntake";

const SAMPLE_CATALOG: IntakeCourseCatalogItem[] = [
  {
    id: "mikro-1",
    title: "Microeconomics I",
    profile: "quantitative",
    chunks: [
      {
        id: "mikro-p1",
        heading: "Own-Price Elasticity of Demand",
        sectionLabel: "Section 1 · p. 4",
        conceptId: "c-elast",
        conceptTitle: "Own-Price Elasticity",
      },
      {
        id: "mikro-p3",
        heading: "Tax Incidence & Harberger Triangle",
        sectionLabel: "Section 3 · p. 19",
        conceptId: "c-tax",
        conceptTitle: "Tax Incidence & Harberger Triangle",
      },
    ],
  },
];

describe("Conversational Study Session Intake Engine", () => {
  it("matches student topics cleanly to loaded courses and passages", () => {
    const hit = matchTopicToCatalog(
      "Tax incidence and Harberger triangle",
      SAMPLE_CATALOG
    );
    expect(hit.courseId).toBe("mikro-1");
    expect(hit.passageId).toBe("mikro-p3");

    const miss = matchTopicToCatalog("Quantum Field Theory", SAMPLE_CATALOG);
    expect(miss.courseId).toBeUndefined();
  });

  it("progresses through max 3 diagnostic questions and produces a tailored plan", () => {
    const q1 = buildDeterministicIntakeStep({
      topic: "Tax Incidence",
      messages: [{ role: "user", content: "Tax Incidence" }],
      catalog: SAMPLE_CATALOG,
      locale: "en",
    });
    expect(q1.ready).toBe(false);
    expect(q1.quickReplies.length).toBeGreaterThanOrEqual(2);

    const planRes = buildDeterministicIntakeStep({
      topic: "Tax Incidence",
      messages: [
        { role: "user", content: "Tax Incidence" },
        { role: "assistant", content: q1.question ?? "" },
        { role: "user", content: "45 min · Deep exam prep" },
        { role: "assistant", content: "Prior knowledge?" },
        { role: "user", content: "Know the basics, stuck on application" },
        { role: "assistant", content: "Script?" },
        { role: "user", content: "Start in the script + Socratic Tutor" },
      ],
      catalog: SAMPLE_CATALOG,
      locale: "en",
    });
    expect(planRes.ready).toBe(true);
    expect(planRes.plan?.totalMinutes).toBe(45);
    expect(planRes.plan?.matchedCourseId).toBe("mikro-1");
    expect(planRes.plan?.phases.length).toBe(4);
  });

  it("enforces anti-sycophancy and hard question cap on LLM payloads", () => {
    const res = enforceIntakeContract({
      raw: {
        ready: false,
        question: "Great question! How much time do you have today?",
        rationale: "Sets pacing.",
        quickReplies: ["15 min", "25 min"],
        plan: null,
      },
      topic: "Elasticity",
      messages: [{ role: "user", content: "Elasticity" }],
      catalog: SAMPLE_CATALOG,
      locale: "en",
    });
    expect(res.ready).toBe(false);
    expect(res.question?.toLowerCase()).not.toContain("great question");

    // Force final plan once past MAX_INTAKE_QUESTIONS even if LLM tried to keep asking
    const forced = enforceIntakeContract({
      raw: {
        ready: false,
        question: "One more question?",
        quickReplies: [],
        plan: null,
      },
      topic: "Elasticity",
      messages: [
        { role: "user", content: "Elasticity" },
        { role: "user", content: "25 min" },
        { role: "user", content: "Beginner" },
        { role: "user", content: "Script" },
      ],
      catalog: SAMPLE_CATALOG,
      locale: "en",
    });
    expect(forced.ready).toBe(true);
    expect(forced.plan).toBeTruthy();
  });

  it("pauses and requests script upload instead of inventing a random topic when student announces an upload", () => {
    expect(detectUploadIntent("Ich lade gleich ein Skript hoch")).toBe(true);
    expect(detectUploadIntent("Ich lade mein PDF-/Markdown-Skript hoch")).toBe(true);
    expect(detectUploadIntent("I'll upload my PDF script now")).toBe(true);
    expect(detectUploadIntent("Mikroökonomie Preiselastizität")).toBe(false);

    const paused = enforceIntakeContract({
      raw: {
        ready: true,
        plan: {
          title: "Random Invented Topic",
          summary: "Some random hallucinated plan",
          totalMinutes: 25,
          needsScriptUpload: false,
          recommendedStartTab: "courses",
          recommendedScaffolding: "worked_example",
          phases: [
            { id: "warmup", label: "Warmup", durationMinutes: 10, targetTab: "today", description: "Random warmup" },
            { id: "script", label: "Script", durationMinutes: 15, targetTab: "courses", description: "Random script" },
          ],
        },
      },
      topic: "Ich lade gleich ein Skript hoch",
      messages: [{ role: "user", content: "Ich lade gleich ein Skript hoch" }],
      catalog: [],
      locale: "de",
    });

    expect(paused.ready).toBe(false);
    expect(paused.requestUpload).toBe(true);
    expect(paused.plan).toBeNull();
  });
});
