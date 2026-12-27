import { describe, expect, it } from "vitest";
import {
  computeAmorosoRobinson,
  computeTaxIncidenceModel,
} from "@/lib/econModels";
import {
  buildConceptRetentionProfiles,
  computeBrierScore,
  computeDaysUntilRetention,
  computeFsrsRetrievability,
} from "@/lib/forgettingCurve";
import { buildAnkiCsv, buildCourseMarkdownHandout } from "@/lib/exportCards";
import { createSeedLearningState, DEMO_COURSES } from "@/data/demoCourses";

describe("Socratia v2 Engines — Dual-Coding Econ Math, FSRS Curve, Brier Score & Anki Export", () => {
  it("computes tax incidence accurately: inelastic demand shifts majority of burden to consumers, elastic demand increases DWL", () => {
    const inelastic = computeTaxIncidenceModel({
      tax: 10,
      demandElasticityMag: 0.4,
    });
    const elastic = computeTaxIncidenceModel({
      tax: 10,
      demandElasticityMag: 2.5,
    });

    expect(inelastic.consumerSharePct).toBeGreaterThan(70);
    expect(inelastic.consumerSharePct + inelastic.producerSharePct).toBe(100);
    expect(elastic.consumerSharePct).toBeLessThan(40);
    expect(elastic.deadweightLoss).toBeGreaterThan(inelastic.deadweightLoss);
  });

  it("computes Amoroso-Robinson marginal revenue crossing zero at |ε| = 1", () => {
    const elastic = computeAmorosoRobinson({ price: 80, elasticityMag: 2.0 });
    const unit = computeAmorosoRobinson({ price: 80, elasticityMag: 1.0 });
    const inelastic = computeAmorosoRobinson({ price: 80, elasticityMag: 0.5 });

    expect(elastic.marginalRevenue).toBe(40);
    expect(elastic.regime).toBe("elastic");
    expect(unit.marginalRevenue).toBe(0);
    expect(unit.regime).toBe("unit_elastic");
    expect(inelastic.marginalRevenue).toBe(-80);
    expect(inelastic.regime).toBe("inelastic");
  });

  it("matches FSRS power-law identity R(S, S) = 0.90 and computes accurate Brier Scores", () => {
    expect(computeFsrsRetrievability(5, 5)).toBeCloseTo(0.9, 5);
    expect(computeDaysUntilRetention(5, 0.9)).toBeCloseTo(5, 1);

    const seed = createSeedLearningState();
    const profiles = buildConceptRetentionProfiles(seed.cards, 0.9);
    expect(profiles.length).toBeGreaterThanOrEqual(3);

    const perfectBrier = computeBrierScore([
      {
        id: "1",
        questionId: "q1",
        courseId: "mikro-1",
        conceptId: "c1",
        timestamp: new Date().toISOString(),
        answerText: "-1.5",
        confidence: 5,
        isCorrect: true,
        isFirstAttempt: true,
        diagnosticNote: "ok",
      },
    ]);
    expect(perfectBrier).toBe(0);

    const overconfidentBrier = computeBrierScore([
      {
        id: "2",
        questionId: "q1",
        courseId: "mikro-1",
        conceptId: "c1",
        timestamp: new Date().toISOString(),
        answerText: "5",
        confidence: 5,
        isCorrect: false,
        isFirstAttempt: true,
        diagnosticNote: "err",
      },
    ]);
    expect(overconfidentBrier).toBe(1);
  });

  it("generates UTF-8 Anki CSV with tags and Markdown study handouts cleanly", () => {
    const seed = createSeedLearningState();
    const csv = buildAnkiCsv(seed.cards);
    expect(csv.startsWith("\uFEFF#separator:comma")).toBe(true);
    expect(csv).toContain("#columns:Front,Back,Tags");
    expect(csv).toContain("socratia mikro-1");

    const md = buildCourseMarkdownHandout(DEMO_COURSES[0], seed.cards, "de");
    expect(md).toContain("# Mikroökonomie I");
    expect(md).toContain("Verankerte FSRS-Abrufkarten");
  });
});
