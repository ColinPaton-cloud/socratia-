import { describe, expect, it } from "vitest";
import { DEMO_COURSES } from "@/data/demoCourses";
import { validateQuantitativeAttempt } from "@/lib/domainValidators";

const elasticitySpec = DEMO_COURSES[0].tasks[0].quantitativeCheck!;
const amorosoSpec = DEMO_COURSES[0].tasks[1].quantitativeCheck!;

describe("domainValidators — Deterministic MINT/VWL Quantitative Checker", () => {
  it("accepts German comma decimal and fractions for dimensionless elasticity", () => {
    expect(
      validateQuantitativeAttempt("ε = -2,5", elasticitySpec).isCorrect
    ).toBe(true);
    expect(
      validateQuantitativeAttempt("-5/2", elasticitySpec).isCorrect
    ).toBe(true);
  });

  it("detects sign errors distinctly from numeric mismatches", () => {
    const res = validateQuantitativeAttempt("2,5", elasticitySpec);
    expect(res.isCorrect).toBe(false);
    expect(res.signError).toBe(true);
    expect(res.diagnosticCode).toBe("SIGN_ERROR");
  });

  it("detects unwanted unit on a dimensionless quantity and missing unit on currency quantity", () => {
    const dimErr = validateQuantitativeAttempt("-2,5 €", elasticitySpec);
    expect(dimErr.isCorrect).toBe(false);
    expect(dimErr.diagnosticCode).toBe("UNIT_MISMATCH");

    const missingEuro = validateQuantitativeAttempt("40", amorosoSpec);
    expect(missingEuro.isCorrect).toBe(false);
    expect(missingEuro.diagnosticCode).toBe("UNIT_MISMATCH");

    const validEuro = validateQuantitativeAttempt("R'(x) = 40 €", amorosoSpec);
    expect(validEuro.isCorrect).toBe(true);
  });

  it("recognizes valid intermediate steps even when final result is still wrong", () => {
    const res = validateQuantitativeAttempt(
      "Δp/p = 0,10 und Δx/x = -0,25, also komme ich auf -0,4",
      elasticitySpec
    );
    expect(res.isCorrect).toBe(false);
    expect(res.matchedSteps.length).toBe(2);
  });
});
