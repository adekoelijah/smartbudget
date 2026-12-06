import { describe, expect, it } from "vitest";

import { goalAdvice, overviewAdvice } from "./goalCoach";
import { analyzeGoal, planHealth } from "./goalEngine";

const today = { y: 2026, m: 11, d: 6 };
const money = (value) => `₦${value}`;
const goal = (extra = {}) => ({
  name: "Laptop", priority: "medium", targetAmount: 1200000, currentAmount: 200000, remainingAmount: 1000000,
  targetDate: "2027-12-31T00:00:00.000Z", ...extra,
});
const engine = (g, free) => analyzeGoal({ target: g.targetAmount, saved: g.currentAmount, targetDate: g.targetDate }, today, free);
const surplus = { averageSurplus: 90000, topCategories: [{ category: "Food", monthlyAverage: 45000 }] };

describe("goalAdvice", () => {
  it("congratulates a finished goal and has nothing more to say", () => {
    expect(goalAdvice({ goal: goal({ remainingAmount: 0 }), analysis: {}, pace: 0, entriesCount: 3, today, money }).tips).toEqual([]);
  });

  it("asks for a new date when the goal is overdue", () => {
    const g = goal({ targetDate: "2026-12-01T00:00:00.000Z" });
    const { headline, tips } = goalAdvice({ goal: g, analysis: engine(g, 1), pace: 0, entriesCount: 0, today, money });
    expect(headline).toContain("has passed");
    expect(tips[0]).toContain("new target date");
  });

  it("says how much more a month closes the gap", () => {
    const g = goal();
    const { headline } = goalAdvice({ goal: g, analysis: engine(g, 84603), pace: 75000, entriesCount: 4, surplus, today, money });
    expect(headline).toContain("₦75000 a month");
    expect(headline).toContain("extra ₦1923.08 a month");
  });

  it("is happy when the pace is enough", () => {
    const g = goal();
    expect(goalAdvice({ goal: g, analysis: engine(g, 200000), pace: 80000, entriesCount: 4, today, money }).headline).toContain("on time");
  });

  it("explains an out-of-reach goal with a date and target that fit", () => {
    const g = goal();
    const { tips } = goalAdvice({ goal: g, analysis: engine(g, 50000), pace: 10000, entriesCount: 1, surplus, today, money });
    expect(tips[0]).toMatch(/months would make it comfortable, or lower the target to ₦/);
  });

  it("asks for a statement when spending is unknown", () => {
    const g = goal();
    expect(goalAdvice({ goal: g, analysis: engine(g, null), pace: 1, entriesCount: 1, today, money }).tips[0]).toContain("Import a bank statement");
  });
});

describe("overviewAdvice", () => {
  const rows = [
    { goal: goal({ name: "Rent", priority: "high" }), analysis: { required: 101230 } },
    { goal: goal({ name: "Laptop" }), analysis: { required: 78064 } },
  ];

  it("returns nothing without open goals", () => {
    expect(overviewAdvice({ rows: [], neededTotal: 0, health: planHealth(0, 1), surplus, today, money })).toBeNull();
  });

  it("compares need with spare money and puts the top priority first", () => {
    const health = planHealth(179294, 190000);
    const result = overviewAdvice({ rows, neededTotal: 179294, health, surplus: { ...surplus, averageSurplus: 190000 }, today, money });

    expect(result.headline).toContain("94%");
    expect(result.tips[0]).toContain("Fund Rent first");
    expect(result.tips.length).toBeLessThanOrEqual(3);
  });

  it("does not guess when there is no spending data", () => {
    const result = overviewAdvice({ rows, neededTotal: 100, health: planHealth(100, null), surplus: null, today, money });
    expect(result.headline).toContain("Import a bank statement");
  });
});
