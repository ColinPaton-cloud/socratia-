import { describe, expect, it } from "vitest";
import { DEMO_COURSES } from "@/data/demoCourses";
import {
  ABSTENTION_MESSAGE_DE,
  enforceFeynmanCitationContract,
  enforceTutorCitationContract,
} from "@/lib/citationContract";

const chunks = DEMO_COURSES[0].chunks;

describe("citationContract — Anti-Hallucination & Forced Abstention", () => {
  it("forces Abstention when citations array is empty", () => {
    const res = enforceTutorCitationContract(
      {
        feedback: "Die Quantenmechanik beschreibt Wellenfunktionen.",
        guidingQuestion: "Was denkst du darüber?",
        citations: [],
        abstained: false,
      },
      chunks
    );

    expect(res.abstained).toBe(true);
    expect(res.citations).toEqual([]);
    expect(res.feedback).toBe(ABSTENTION_MESSAGE_DE);
  });

  it("rejects hallucinated Passage-IDs and forces Abstention if no real ID remains", () => {
    const res = enforceTutorCitationContract(
      {
        feedback: "Laut Abschnitt 99 gilt etwas ganz anderes.",
        guidingQuestion: "Welche Formel passt?",
        citations: [
          {
            passageId: "hallucinated-p99",
            label: "Abschnitt 99 · S. 99",
            quoteSnippet: "Erfundenes Zitat",
          },
        ],
        abstained: false,
      },
      chunks
    );

    expect(res.abstained).toBe(true);
    expect(res.citations).toHaveLength(0);
  });

  it("keeps valid Passage-IDs and normalizes labels to the real script sectionLabel", () => {
    const res = enforceTutorCitationContract(
      {
        feedback: "Prüfe die Definition der Elastizität.",
        guidingQuestion: "Welche Größe steht im Zähler?",
        citations: [
          {
            passageId: "mikro-p1",
            label: "Irgendein falscher Titel",
            quoteSnippet: "Die direkte Preiselastizität misst...",
          },
        ],
        abstained: false,
      },
      chunks
    );

    expect(res.abstained).toBe(false);
    expect(res.citations).toHaveLength(1);
    expect(res.citations[0].label).toBe("Abschnitt 1 · S. 1");
  });

  it("enforces Abstention in Feynman evaluations when citations are missing", () => {
    const res = enforceFeynmanCitationContract(
      {
        korrektErfasst: ["Gut erklärt"],
        fehlendeKausalglieder: [],
        konkreteDenkfehler: [],
        praeziseRueckfrage: "Und weiter?",
        citations: [],
        abstained: false,
      },
      chunks
    );

    expect(res.abstained).toBe(true);
    expect(res.korrektErfasst).toEqual([]);
  });

  it("truncates long quoteSnippets cleanly instead of triggering false Abstention", () => {
    const longSnippet = "Die direkte Preiselastizität ".repeat(15);
    const res = enforceFeynmanCitationContract(
      {
        korrektErfasst: ["Verhältnis der relativen Änderungen korrekt benannt."],
        fehlendeKausalglieder: [],
        konkreteDenkfehler: [],
        praeziseRueckfrage: "Wann ist die Nachfrage elastisch?",
        citations: [
          {
            passageId: "mikro-p1",
            label: "Abschnitt 1 · S. 1",
            quoteSnippet: longSnippet,
          },
        ],
        abstained: false,
      },
      chunks
    );

    expect(res.abstained).toBe(false);
    expect(res.citations).toHaveLength(1);
    expect(res.citations[0].quoteSnippet.length).toBeLessThanOrEqual(220);
  });
});
