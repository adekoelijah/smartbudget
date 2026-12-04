import { describe, expect, it } from "vitest";
import { describeTimeToTarget, getNextSteps, parseForm, toFormValues } from "./emergencyFundView.js";

const money = (value) => `N${value}`;

describe("emergency fund view rules", () => {
  it("turns form text into the numbers the API expects", () => {
    const { plan, isValid } = parseForm({ ...toFormValues(null), monthlyEssentialExpenses: "150,000.50" });

    expect(isValid).toBe(true);
    expect(plan).toEqual({
      monthlyEssentialExpenses: 150000.5,
      currentFund: 0,
      monthlyContribution: 0,
      monthlyIncome: 0,
      targetMonths: 6,
    });
  });

  it("rejects missing expenses, negatives and fractions of a kobo", () => {
    const { errors } = parseForm({ ...toFormValues(null), currentFund: "-5", monthlyIncome: "1.005" });

    expect(Object.keys(errors)).toEqual(["monthlyEssentialExpenses", "currentFund", "monthlyIncome"]);
  });

  it("describes the time left", () => {
    expect(describeTimeToTarget(0)).toBe("Reached");
    expect(describeTimeToTarget(null)).toBe("Add a monthly amount");
    expect(describeTimeToTarget(1)).toBe("1 month");
    expect(describeTimeToTarget(100000)).toBe("More than 50 years");
  });

  it("suggests the one-month milestone first, without rounding drift", () => {
    const steps = getNextSteps(
      {
        plan: { monthlyEssentialExpenses: 0.3, currentFund: 0.1, monthlyContribution: 0 },
        snapshot: { isComplete: false, recommendedContribution: 5, targetMonths: 6 },
      },
      money
    );

    expect(steps[0]).toContain("N0.2 more");
    expect(steps[1]).toContain("N5 a month");
  });
});
