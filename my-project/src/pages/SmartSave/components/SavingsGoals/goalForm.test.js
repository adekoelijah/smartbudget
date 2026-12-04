import { describe, expect, it } from "vitest";
import { parseGoalForm, toFormValues, tomorrow } from "./goalForm.js";
import { findGoals, neededPerMonth, toGoal } from "./goalView.js";

const now = new Date(2026, 11, 4, 12);
const record = (extra = {}) => ({
  _id: "a",
  name: "Laptop",
  targetAmount: { $numberDecimal: "900" },
  currentAmount: { $numberDecimal: "0.3" },
  targetDate: "2027-02-04T00:00:00.000Z",
  ...extra,
});

describe("goal form rules", () => {
  it("builds a new goal", () => {
    const values = { ...toFormValues(), name: " Car ", targetAmount: "1,500.50", targetDate: "2027-01-01" };

    expect(parseGoalForm(values, undefined, now)).toMatchObject({
      isValid: true,
      payload: { name: "Car", targetAmount: 1500.5, plannedContributionAmount: 0, currency: "NGN" },
    });
  });

  it("rejects today as a new target date, and bad amounts", () => {
    const values = { ...toFormValues(), name: "Car", targetAmount: "1.005", targetDate: "2026-12-04", plannedAmount: "-1" };

    expect(Object.keys(parseGoalForm(values, undefined, now).errors)).toEqual([
      "targetAmount",
      "targetDate",
      "plannedAmount",
    ]);
    expect(tomorrow(now)).toBe("2026-12-05");
  });

  it("sends only what changed, so an overdue goal can be renamed", () => {
    const goal = toGoal(record({ targetDate: "2026-01-01T00:00:00.000Z" }));
    const result = parseGoalForm({ ...toFormValues(goal), name: "New laptop" }, goal, now);

    expect(result).toMatchObject({ isValid: true });
    expect(result.payload).toEqual({ name: "New laptop" });
  });
});

describe("goal list rules", () => {
  it("reads Decimal128 amounts without rounding drift", () => {
    expect(toGoal(record())).toMatchObject({ targetAmount: 900, currentAmount: 0.3, remainingAmount: 899.7 });
  });

  it("works out the monthly amount only for goals still being saved for", () => {
    // deposits on 4 Dec, 4 Jan and 4 Feb
    expect(neededPerMonth(toGoal(record()), now)).toBe(299.9);
    expect(neededPerMonth(toGoal(record({ status: "cancelled" })), now)).toBeNull();
  });

  it("searches and sorts without changing the original list", () => {
    const goals = [
      toGoal(record({ _id: "1", name: "Rent", priority: "low", targetDate: "2027-01-01" })),
      toGoal(record({ _id: "2", name: "Trip", priority: "critical", category: "travel", targetDate: "2028-01-01" })),
    ];

    expect(findGoals(goals, { sort: "priority" }).map(({ name }) => name)).toEqual(["Trip", "Rent"]);
    expect(findGoals(goals, { query: "TRAVEL" })).toHaveLength(1);
    expect(goals[0].name).toBe("Rent");
  });
});
