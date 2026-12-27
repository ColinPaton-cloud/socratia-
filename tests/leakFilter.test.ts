import { describe, expect, it } from "vitest";
import { DEMO_COURSES } from "@/data/demoCourses";
import {
  buildSafeTutorPromptContext,
  inspectAndSanitizeTutorOutput,
  stripSycophancy,
} from "@/lib/leakFilter";

const mikroCourse = DEMO_COURSES[0];
const elasticityTask = mikroCourse.tasks[0];

describe("leakFilter — Context Isolation, Answer-Leak Guard & Anti-Sycophancy", () => {
  it("strictly strips modelSolution from prompt context on Hint Levels 0, 1, 2, and 3", () => {
    for (const level of [0, 1, 2, 3] as const) {
      const ctx = buildSafeTutorPromptContext({
        hintLevel: level,
        task: elasticityTask,
        chunks: mikroCourse.chunks,
      });
      expect(ctx.solutionBridge).toBeUndefined();
      expect(JSON.stringify(ctx)).not.toContain("-2,5");
    }

    // Level 4 unlocks solution bridge together with transfer control prompt
    const ctx4 = buildSafeTutorPromptContext({
      hintLevel: 4,
      task: elasticityTask,
      chunks: mikroCourse.chunks,
    });
    expect(ctx4.solutionBridge).toBe(elasticityTask.modelSolution);
    expect(ctx4.transferControlPrompt).toBe(
      elasticityTask.transferControlTask.prompt
    );
  });

  it("blocks LLM output that leaks the numeric final answer on Levels 0–3", () => {
    const res = inspectAndSanitizeTutorOutput({
      hintLevel: 2,
      task: elasticityTask,
      solved: false,
      feedback: "Du bist nah dran, das richtige Ergebnis ist -2,5.",
      guidingQuestion: "Warum ist die Nachfrage elastisch?",
    });

    expect(res.blocked).toBe(true);
    expect(res.reason).toBe("ANSWER_LEAK");
  });

  it("allows the final answer on Level 4 Bottom-Out or once solved", () => {
    const res = inspectAndSanitizeTutorOutput({
      hintLevel: 4,
      task: elasticityTask,
      solved: false,
      feedback: "Lösungsbrücke: Der Quotient ergibt -2,5.",
      guidingQuestion: "Bearbeite nun die Transferaufgabe.",
    });

    expect(res.blocked).toBe(false);
  });

  it("deterministically strips sycophantic filler phrases", () => {
    const s1 = stripSycophancy(
      "Tolle Frage! Schau dir bitte das Vorzeichen der Mengenänderung an."
    );
    expect(s1.stripped).toBe(true);
    expect(s1.cleaned.toLowerCase()).not.toContain("tolle frage");
    expect(s1.cleaned).toContain("Schau dir bitte das Vorzeichen");

    const s2 = stripSycophancy(
      "Da hast du absolut recht! Prüfe dennoch den Nenner."
    );
    expect(s2.stripped).toBe(true);
    expect(s2.cleaned.toLowerCase()).not.toContain("absolut recht");
  });
});
