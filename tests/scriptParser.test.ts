import { describe, expect, it } from "vitest";
import {
  buildCourseFromRawScript,
  mergeParsedContentIntoCourse,
} from "@/lib/scriptParser";

describe("scriptParser — Multi-File Upload & Merging into Existing Course", () => {
  it("parses multiple source files into one coherent course with file-anchored citation labels", () => {
    const course = buildCourseFromRawScript({
      title: "Makroökonomie II",
      profile: "quantitative",
      files: [
        {
          fileName: "VL1_Geldmarkt.pdf",
          pages: [
            {
              pageNumber: 1,
              text: "## Geldangebotsmultiplikator\nDer **Geldschöpfungsmultiplikator** bestimmt das Geldangebot als $m = \\frac{1}{r}$.",
            },
          ],
        },
        {
          fileName: "VL2_ISLM.pdf",
          pages: [
            {
              pageNumber: 3,
              text: "## IS-Kurve\nDie **IS-Kurve** beschreibt alle Kombinationen aus Zinssatz und Einkommen im Gütermarktgleichgewicht.",
            },
          ],
        },
      ],
    });

    expect(course.sourceFiles).toEqual(["VL1_Geldmarkt.pdf", "VL2_ISLM.pdf"]);
    expect(course.chunks).toHaveLength(2);
    expect(course.chunks[0].sectionLabel).toBe("VL1_Geldmarkt.pdf · S. 1");
    expect(course.chunks[1].sectionLabel).toBe("VL2_ISLM.pdf · S. 3");
    expect(course.chunks[0].keyTerms).toContain("Geldschöpfungsmultiplikator");
    expect(course.chunks[0].keyTerms).not.toContain("Geldschö");
    expect(course.concepts[0].relatedConceptIds).toContain(
      course.concepts[1].id
    );
  });

  it("merges newly uploaded files into an existing course without overwriting existing passages", () => {
    const base = buildCourseFromRawScript({
      title: "Makroökonomie II",
      profile: "quantitative",
      files: [
        {
          fileName: "VL1.pdf",
          pages: [
            {
              pageNumber: 1,
              text: "## Geldmarkt\nDas Geldangebot wird durch die **Zentralbank** gesteuert.",
            },
          ],
        },
      ],
    });

    const addition = buildCourseFromRawScript({
      title: "Makroökonomie II",
      profile: "quantitative",
      files: [
        {
          fileName: "VL2.pdf",
          pages: [
            {
              pageNumber: 2,
              text: "## Gütermarkt\nSinkende Zinsen erhöhen die **Investitionen** und damit die gesamtwirtschaftliche Nachfrage.",
            },
          ],
        },
      ],
    });

    const merged = mergeParsedContentIntoCourse(base, addition);

    expect(merged.id).toBe(base.id);
    expect(merged.sourceFiles).toEqual(["VL1.pdf", "VL2.pdf"]);
    expect(merged.chunks).toHaveLength(2);
    expect(merged.chunks[0].order).toBe(1);
    expect(merged.chunks[1].order).toBe(2);
    expect(merged.chunks[1].sectionLabel).toBe("VL2.pdf · S. 2");
    expect(merged.concepts).toHaveLength(2);
    expect(merged.concepts[1].courseId).toBe(base.id);
  });
});
