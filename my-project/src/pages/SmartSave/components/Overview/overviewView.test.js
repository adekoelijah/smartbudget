import { describe, expect, it } from "vitest";
import { findAttention, mergeSections, pendingSections, settleSection, summarizeOverview } from "./overviewView.js";

const today = { y: 2026, m: 0, d: 1 };
const money = (value) => ({ $numberDecimal: String(value) });
const goal = (id, saved, extra = {}) => ({
  _id: id, name: id, status: "active", currency: "NGN",
  targetAmount: money(1000), currentAmount: money(saved), targetDate: "2026-12-31T00:00:00.000Z", ...extra,
});

describe("smart save overview", () => {
  it("totals decimal amounts from the API, in naira only", () => {
    const summary = summarizeOverview(
      [goal("a", 250.1), goal("b", 250.2), goal("usd", 900, { currency: "USD" }), goal("gone", 500, { status: "cancelled" })],
      [{ _id: "p", goal: "a", status: "active", target: { currency: "NGN" }, contribution: { frequency: "monthly", amount: money(75) } }],
      today
    );

    expect(summary).toMatchObject({ saved: 500.3, target: 2000, percent: 25, otherCurrencies: 1, openCount: 3, plannedMonthly: 75 });
  });

  it("does not report a planned total when plans failed to load", () => {
    expect(summarizeOverview([goal("a", 1)], undefined, today).plannedMonthly).toBeNull();
  });

  it("lists open goals, soonest first", () => {
    const goals = [goal("later", 0), goal("done", 1000, { status: "completed" }), goal("soon", 0, { targetDate: "2026-02-01" })];

    expect(summarizeOverview(goals, [], today).goals.map(({ id }) => id)).toEqual(["soon", "later"]);
  });

  it("keeps earlier data when a section fails to reload", () => {
    const first = mergeSections(null, ["goals", "fund"], [{ status: "fulfilled", value: [1] }, { status: "rejected", reason: {} }]);
    const second = mergeSections(first, ["goals", "fund"], [{ status: "rejected", reason: {} }, { status: "fulfilled", value: null }]);

    expect(first.fund.data).toBeUndefined();
    expect(second.goals).toEqual({ data: [1], error: "This could not be loaded." });
    expect(second.fund).toEqual({ data: null, error: "" });
  });

  it("flags goals from insights and from plans that fall short", () => {
    const goals = [goal("a", 0), goal("b", 0), goal("c", 0)];
    const plan = (goalId, amount) => ({
      _id: goalId, name: `${goalId} plan`, goal: goalId, status: "active", target: { currency: "NGN" },
      contribution: { frequency: "monthly", amount: money(amount) },
    });
    const insights = {
      goals: [
        { standing: "at_risk", goal: { id: "a", name: "a", status: "active" }, insights: [{ message: "Late." }] },
        { standing: "on_track", goal: { id: "b", name: "b", status: "active" }, insights: [{ message: "Fine." }] },
      ],
    };
    const items = findAttention({ goals, plans: [plan("a", 1), plan("b", 10), plan("c", 500)], insights }, today);

    expect(items.map(({ goalId }) => goalId)).toEqual(["a", "b"]);
    expect(items[1].step.to).toBe("/app/smart-save/plans?goal=b&amount=83.34");
    expect(findAttention({ goals, plans: undefined, insights: undefined }, today)).toEqual([]);
  });

  it("settles one section at a time and starts with all pending", () => {
    expect(pendingSections(["a"])).toEqual({ a: { data: undefined, error: "", pending: true } });
    expect(settleSection(undefined, { status: "fulfilled", value: 5 })).toEqual({ data: 5, error: "" });
    expect(settleSection({ data: 5 }, { status: "rejected", reason: { response: { data: { message: "Down" } } } })).toEqual({ data: 5, error: "Down" });
  });
});
