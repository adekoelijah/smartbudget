import { describe, expect, it } from "vitest";

import { resolveHandoff } from "../SavingsPlan/planForm.js";
import { advise, allocate, describeAssessment } from "./statementAdvice.js";
import { analyseStatement } from "./statementAnalysis.js";

const row = (date, type, amount, category, title = category) => ({ date, type, amount, category, title });
const rows = (income, rent) =>
  ["07", "08", "09", "10"].flatMap((m) => [
    row(`2026-${m}-25`, "income", income, "Salary", "SALARY"),
    row(`2026-${m}-02`, "expense", rent, "Rent"),
    row(`2026-${m}-10`, "expense", 20000, "Entertainment"),
    row(`2026-${m}-30`, "expense", 1000, "Bills"),
  ]);

const today = { y: 2026, m: 10, d: 5 };
const goal = (over) => ({ _id: "g1", name: "Laptop", status: "active", currency: "NGN", targetAmount: { $numberDecimal: "600000" }, currentAmount: 0, targetDate: "2027-10-31", priority: "medium", ...over });
const advice = advise(analyseStatement(rows(400000, 179000)));
const context = { goals: [goal()], emergencyFund: null, today };

describe("statement advice", () => {
  it("offers three round amounts from what is usually left", () => {
    expect(advice).toMatchObject({ status: "ready", spare: 200000, recommended: "balanced", payday: 26, essential: 180000 });
    expect(advice.options.map(({ amount }) => amount)).toEqual([60000, 100000, 140000]);
    expect(advice.cuts[0]).toEqual({ category: "Entertainment", monthly: 20000, frees: 2000 });
  });

  it("is careful when the history is short", () => {
    const short = advise(analyseStatement(rows(400000, 179000).filter(({ date }) => date >= "2026-09")));
    expect(short.recommended).toBe("careful");
  });

  it("says why it cannot suggest an amount", () => {
    expect(advise(analyseStatement(rows(150000, 179000)))).toMatchObject({ status: "no_surplus", gap: 50000 });
    expect(advise(analyseStatement(rows(400000, 179000).filter(({ type }) => type === "expense"))).status).toBe("no_income");
    expect(advise(analyseStatement([row("2026-10-01", "income", 5, "Salary")])).status).toBe("short_history");
    expect(advise(null).status).toBe("short_history");
  });

  it("builds the emergency buffer first, then funds goals by what they need", () => {
    const split = allocate(100000, advice, context);

    // Under a month saved, so 70% goes to the buffer; the goal takes the rest.
    expect(split.emergency).toMatchObject({ amount: 70000, target: 540000, months: 3, saved: false });
    expect(split.goals[0]).toMatchObject({ amount: 30000, required: 50000 });
    expect(split.goals[0].assessment.kind).toBe("short");
    expect(describeAssessment(split.goals[0])).toContain("50,000");
    expect(split.emergency.amount + split.goals[0].amount + split.unassigned).toBe(100000);
  });

  it("uses the saved emergency plan and gives a covered one nothing", () => {
    const emergencyFund = { plan: { monthlyEssentialExpenses: 100000, currentFund: 600000, targetMonths: 6 } };
    const split = allocate(100000, advice, { ...context, emergencyFund });

    expect(split.emergency).toMatchObject({ amount: 0, funded: true, saved: true });
    expect(split.goals[0].amount).toBe(100000);
  });

  it("serves higher priority goals first and ignores other currencies and paused goals", () => {
    const goals = [
      goal(),
      goal({ _id: "g2", name: "School", priority: "critical" }),
      goal({ _id: "g3", currency: "USD" }),
      goal({ _id: "g4", status: "paused" }),
    ];
    const split = allocate(100000, advice, { ...context, goals });

    expect(split.goals.map(({ id }) => id)).toEqual(["g2", "g1"]);
    expect(split.goals.map(({ amount }) => amount)).toEqual([30000, 0]);
  });

  it("never gives a goal or the buffer more than it needs", () => {
    const goals = [goal({ targetAmount: 10000 })];
    const emergencyFund = { plan: { monthlyEssentialExpenses: 5000, currentFund: 0, targetMonths: 3 } };
    const split = allocate(100000, advice, { goals, emergencyFund, today });

    expect([split.emergency.amount, split.goals[0].amount, split.unassigned]).toEqual([15000, 10000, 75000]);
  });

  it("hands the amount and payday to the plans page", () => {
    const split = allocate(100000, advice, context);
    const params = new URL(split.goals[0].link, "http://x").searchParams;
    const dialog = resolveHandoff(params, { goals: context.goals, plans: [] });

    expect(dialog.prefill).toMatchObject({ goalId: "g1", amount: "30000", dayOfMonth: "26" });
  });
});
