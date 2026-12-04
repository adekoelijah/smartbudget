import { describe, expect, it } from "vitest";
import {
  addMonths,
  defaultMonthly,
  forecastGoal,
  parseAmount,
  planMonthlyAmount,
  projectionPoints,
  summarize,
  toGoal,
} from "./forecast.js";

const today = { y: 2026, m: 11, d: 4 };
const goal = (extra = {}) => ({
  currency: "NGN",
  saved: 0,
  target: 100,
  targetDate: "2027-02-04T00:00:00.000Z",
  planAmount: 0,
  ...extra,
});

describe("savings forecast rules", () => {
  it("clamps month arithmetic to the end of shorter months", () => {
    expect(addMonths({ y: 2027, m: 0, d: 31 }, 1)).toEqual({ y: 2027, m: 1, d: 28 });
  });

  it("splits the remainder over the deposits left, rounding up", () => {
    // deposits on 4 Dec, 4 Jan and 4 Feb
    const result = forecastGoal(goal(), 33.33, today);

    expect(result).toMatchObject({ deposits: 3, required: 33.34, status: "behind", months: 4, shortfall: 0.01 });
    expect(forecastGoal(goal(), 33.34, today)).toMatchObject({ status: "on_track", months: 3 });
  });

  it("handles complete, overdue and no-amount goals", () => {
    expect(forecastGoal(goal({ saved: 100 }), 0, today).status).toBe("complete");
    expect(forecastGoal(goal({ targetDate: "2026-12-03" }), 10, today)).toMatchObject({ status: "overdue", required: null });
    expect(forecastGoal(goal(), 0, today)).toMatchObject({ status: "no_pace", finishDay: null });
    expect(forecastGoal(goal({ target: 1e9 }), 1, today).finishDay).toBeNull();
  });

  it("allows saving everything today when the target is today", () => {
    expect(forecastGoal(goal({ targetDate: "2026-12-04" }), 100, today)).toMatchObject({ deposits: 1, status: "on_track" });
  });

  it("reads goals and plans as the API sends them", () => {
    const plans = [{ goal: { _id: "g1" }, contribution: { frequency: "weekly", amount: { $numberDecimal: "1200" } } }];
    const result = toGoal({ _id: "g1", name: "Car", currentAmount: { $numberDecimal: "0.5" }, targetAmount: 10 }, plans);

    expect(result).toMatchObject({ id: "g1", saved: 0.5, target: 10, planAmount: 5200 });
    const own = toGoal({ _id: "g2", contributionFrequency: "monthly", plannedContributionAmount: { $numberDecimal: "300" } }, plans);
    expect(own.planAmount).toBe(300);
    expect(planMonthlyAmount({ contribution: { frequency: "custom", amount: 5 } })).toBe(0);
    expect(defaultMonthly(goal({ planAmount: 7 }), today)).toBe(7);
  });

  it("keeps the chart small and ends at the target", () => {
    const points = projectionPoints(goal({ target: 1000 }), 5, today);

    expect(points.length).toBeLessThanOrEqual(26);
    expect(points[0]).toMatchObject({ label: "Now", pace: 0 });
    expect(points.at(-1)).toMatchObject({ pace: 600, needed: 1000 });
  });

  it("totals naira goals only", () => {
    const totals = summarize([goal({ saved: 0.1 }), goal({ saved: 0.2 }), goal({ currency: "USD" })], today);

    expect(totals).toMatchObject({ saved: 0.3, target: 200, otherCurrencies: 1 });
  });

  it("accepts only sensible amounts", () => {
    expect(parseAmount("1,500.5")).toBe(1500.5);
    expect(parseAmount("-1")).toBeNull();
    expect(parseAmount("")).toBeNull();
  });
});
