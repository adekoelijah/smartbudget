import { describe, expect, it } from "vitest";
import { resolveHandoff } from "../SavingsPlan/planForm.js";
import { toPlans } from "../SavingsPlan/planView.js";
import { STRATEGIES, monthlyHistory, planLink, suggest } from "./strategyView.js";

const today = { y: 2026, m: 3, d: 10 };
const tx = (type, amount, date) => ({ type, amount, date: `${date}T12:00:00.000Z` });
const history = monthlyHistory(
  [
    tx("income", 100000, "2026-02-01"),
    tx("income", 100000, "2026-03-01"),
    tx("expense", 60250, "2026-02-10"),
    tx("expense", 39800, "2026-03-10"),
    tx("income", 999999, "2026-04-02"), // this month is not finished
  ],
  today
);
const goal = { id: "g", name: "Laptop", currency: "NGN", saved: 0, target: 120000, targetDate: "2027-03-31" };
const run = (id, choice, context = {}) => suggest(STRATEGIES.find((item) => item.id === id), choice, { goal, history, today, ...context });

describe("savings strategies", () => {
  it("averages only finished months since the first transaction", () => {
    expect(history).toMatchObject({ months: 2, income: 100000, expense: 50025, surplus: 49975 });
    expect(monthlyHistory([tx("income", 5, "2026-04-02")], today)).toBeNull();
    expect(monthlyHistory([tx("income", 5, "2025-01-02")], today)).toBeNull();
  });

  it("does not count savings transfers or refunds as spending or income", () => {
    const moved = monthlyHistory(
      [
        tx("income", 1000, "2026-03-01"),
        { ...tx("expense", 400, "2026-03-02"), category: "Savings" },
        { ...tx("income", 300, "2026-03-03"), category: "Refund" },
      ],
      today
    );
    expect(moved).toMatchObject({ income: 1000, expense: 0, surplus: 1000, expenses: [] });
  });

  it("suggests a monthly amount for each strategy", () => {
    expect(run("on_time").monthly).toBe(10000);
    expect(run("income", 10).monthly).toBe(10000);
    expect(run("surplus", 50).monthly).toBe(24987.5);
    // 250 and 200 are needed to reach the next 500.
    expect(run("round_up", 500).monthly).toBe(225);
  });

  it("says what the amount means for the goal and the budget", () => {
    expect(run("income", 5)).toMatchObject({ stretch: false, assessment: { kind: "short" } });
    expect(run("income", 20).assessment.kind).toBe("covers");
    expect(run("on_time", undefined, { goal: { ...goal, target: 1200000 } }).stretch).toBe(true);
  });

  it("explains why a strategy cannot be used", () => {
    expect(run("income", 10, { history: null }).reason).toMatch(/transactions/);
    expect(run("income", 10, { goal: { ...goal, currency: "USD" } }).reason).toMatch(/naira/);
    expect(run("on_time", undefined, { goal: undefined }).reason).toMatch(/goal/);
    expect(run("on_time", undefined, { goal: { ...goal, targetDate: "2026-01-01" } }).reason).toMatch(/passed/);
  });

  it("hands an amount to the plans page", () => {
    const goals = [{ _id: "g", name: "Laptop", status: "active", targetAmount: 120000 }];
    const params = new URLSearchParams(planLink("g", 225).split("?")[1]);

    expect(resolveHandoff(params, { goals, plans: [] })).toEqual({
      type: "create",
      prefill: { goalId: "g", name: "Laptop plan", amount: "225", frequency: "monthly" },
    });

    const plans = toPlans([{ _id: "p", goal: "g", status: "active", contribution: { frequency: "weekly", amount: 5 } }], goals);
    expect(resolveHandoff(params, { goals, plans })).toMatchObject({ type: "edit", plan: { id: "p" }, prefill: { amount: "225" } });
    expect(resolveHandoff(new URLSearchParams("goal=gone&amount=5"), { goals, plans })).toBeNull();
    expect(resolveHandoff(new URLSearchParams("goal=g&amount=-5"), { goals, plans })).toBeNull();
  });
});
