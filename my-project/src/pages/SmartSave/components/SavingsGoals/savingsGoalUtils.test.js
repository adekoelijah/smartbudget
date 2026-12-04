import { describe, expect, it } from "vitest";

import {
  formatMoney,
  formatPercent,
  formatTargetDate,
  getDaysRemaining,
  getErrorMessage,
  getMinorDigits,
  normalizeGoal,
  normalizeGoals,
  summarizeGoals,
  toFiniteNumber,
  toMinorUnits,
} from "./savingsGoalUtils";

describe("toFiniteNumber", () => {
  it("handles every input shape the API can send", () => {
    expect(toFiniteNumber(12.5)).toBe(12.5);
    expect(toFiniteNumber(" 300 ")).toBe(300);
    expect(toFiniteNumber({ $numberDecimal: "1500.75" })).toBe(1500.75);
    expect(toFiniteNumber({ amount: "20" })).toBe(20);
  });

  it("returns 0 for junk instead of NaN", () => {
    expect(toFiniteNumber("abc")).toBe(0);
    expect(toFiniteNumber(NaN)).toBe(0);
    expect(toFiniteNumber(Infinity)).toBe(0);
    expect(toFiniteNumber(null)).toBe(0);
    expect(toFiniteNumber({})).toBe(0);
  });
});

describe("money in minor units", () => {
  it("avoids floating-point drift (0.1 + 0.2)", () => {
    expect(toMinorUnits(0.1) + toMinorUnits(0.2)).toBe(toMinorUnits(0.3));
  });

  it("respects currencies with no decimals", () => {
    expect(getMinorDigits("NGN")).toBe(2);
    expect(getMinorDigits("JPY")).toBe(0);
    expect(toMinorUnits(1500, "JPY")).toBe(1500);
  });

  it("formats from minor units and survives a bad currency code", () => {
    expect(formatMoney(150075, "NGN")).toContain("1,500.75");
    expect(formatMoney(150075, "not-a-code")).toContain("1,500.75");
    expect(formatMoney(NaN, "NGN")).toContain("0.00");
  });
});

describe("formatPercent", () => {
  it("never shows 100% before the goal is complete", () => {
    expect(formatPercent(99.6)).toBe("99%");
    expect(formatPercent(100)).toBe("100%");
    expect(formatPercent(-5)).toBe("0%");
    expect(formatPercent(NaN)).toBe("0%");
  });
});

describe("dates", () => {
  const now = new Date(2026, 11, 4, 18, 0); // 4 Dec 2026, 6pm local

  it("treats Mongo date-only values as calendar dates", () => {
    expect(getDaysRemaining("2026-12-31T00:00:00.000Z", now)).toBe(27);
    expect(getDaysRemaining("2026-12-31", now)).toBe(27);
    expect(formatTargetDate("2026-12-31T00:00:00.000Z")).toContain("31");
  });

  it("handles today, overdue, missing and invalid dates", () => {
    expect(getDaysRemaining("2026-12-04", now)).toBe(0);
    expect(getDaysRemaining("2026-12-01", now)).toBe(-3);
    expect(getDaysRemaining(null, now)).toBeNull();
    expect(getDaysRemaining("not a date", now)).toBeNull();
    expect(formatTargetDate(null)).toBe("No target date");
    expect(formatTargetDate("nope")).toBe("Invalid date");
  });

  it("counts correctly across a year boundary", () => {
    expect(getDaysRemaining("2027-01-01", now)).toBe(28);
  });
});

describe("normalizeGoal", () => {
  it("returns null without an id", () => {
    expect(normalizeGoal({ name: "x" })).toBeNull();
    expect(normalizeGoal(null)).toBeNull();
  });

  it("derives remaining and progress from the amounts", () => {
    const goal = normalizeGoal({
      _id: "a1",
      targetAmount: { $numberDecimal: "1000.00" },
      currentAmount: "250.50",
      remainingAmount: 9999, // stale server value must be ignored
      progressPercentage: 80, // stale server value must be ignored
    });

    expect(goal.targetMinor).toBe(100000);
    expect(goal.savedMinor).toBe(25050);
    expect(goal.remainingMinor).toBe(74950);
    expect(goal.progress).toBeCloseTo(25.05);
    expect(goal.targetAmount).toBe(1000);
  });

  it("caps over-saved goals at 100% and 0 remaining", () => {
    const goal = normalizeGoal({ id: 1, targetAmount: 100, savedAmount: 150 });
    expect(goal.progress).toBe(100);
    expect(goal.remainingMinor).toBe(0);
  });

  it("handles a zero target without dividing by zero", () => {
    const goal = normalizeGoal({ id: 2, targetAmount: 0, savedAmount: 50 });
    expect(goal.progress).toBe(0);
  });

  it("falls back to 'active' for unknown statuses and defaults currency", () => {
    const goal = normalizeGoal({ id: 3, status: "WEIRD", currency: "" });
    expect(goal.status).toBe("active");
    expect(goal.currency).toBe("NGN");
  });

  it("drops duplicate ids", () => {
    expect(normalizeGoals([{ id: 1 }, { _id: "1" }, { id: 2 }])).toHaveLength(2);
  });
});

describe("summarizeGoals", () => {
  const goals = normalizeGoals([
    { id: 1, status: "active", targetAmount: 1000, savedAmount: 500 },
    { id: 2, status: "completed", targetAmount: 1000, savedAmount: 1500 },
    { id: 3, status: "cancelled", targetAmount: 5000, savedAmount: 0 },
  ]);

  it("excludes cancelled goals from money totals", () => {
    const summary = summarizeGoals(goals);
    expect(summary.totalGoals).toBe(3);
    expect(summary.activeGoals).toBe(1);
    expect(summary.completedGoals).toBe(1);
    expect(summary.totalTargetMinor).toBe(200000);
    expect(summary.totalSavedMinor).toBe(200000);
  });

  it("doesn't let one over-saved goal hide another that is behind", () => {
    // 500 of 1000 + 1000 (capped) of 1000 = 75%, not 100%
    expect(summarizeGoals(goals).overallProgress).toBe(75);
  });

  it("refuses to add different currencies together", () => {
    const mixed = normalizeGoals([
      { id: 1, currency: "NGN", targetAmount: 100, savedAmount: 50 },
      { id: 2, currency: "USD", targetAmount: 100, savedAmount: 100 },
    ]);
    const summary = summarizeGoals(mixed);
    expect(summary.hasSingleCurrency).toBe(false);
    expect(summary.totalTargetMinor).toBeNull();
    expect(summary.overallProgress).toBe(75);
  });

  it("handles no goals", () => {
    const summary = summarizeGoals([]);
    expect(summary.totalGoals).toBe(0);
    expect(summary.overallProgress).toBe(0);
    expect(summary.currency).toBe("NGN");
  });

  it("stays exact and fast at scale (10,000 goals)", () => {
    const many = normalizeGoals(
      Array.from({ length: 10000 }, (_, i) => ({ id: i, targetAmount: "0.10", savedAmount: "0.10" }))
    );
    const start = performance.now();
    const summary = summarizeGoals(many);
    const elapsed = performance.now() - start;

    expect(summary.totalSavedMinor).toBe(100000); // exactly ₦1,000.00 — no float drift
    expect(elapsed < 50).toBe(true);
  });
});

describe("getErrorMessage", () => {
  it("prefers the API message and never returns an empty error", () => {
    expect(getErrorMessage({ response: { data: { message: "Goal limit reached" } } })).toBe("Goal limit reached");
    expect(getErrorMessage(new Error("Network Error"))).toBe("Network Error");
    expect(getErrorMessage({ message: "" })).toBe("Something went wrong. Please try again.");
    expect(getErrorMessage(null)).toBe("");
  });
});
