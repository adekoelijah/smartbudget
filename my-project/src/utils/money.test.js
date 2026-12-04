import { describe, expect, it } from "vitest";
import { addMoney, subtractMoney, sumMoney } from "./money.js";
import { computeFinancialInsights } from "./financeAI.js";
import { computeFinancials } from "../pages/dashboard/engine/FinancialEngine.js";
import { enrichBudget } from "../pages/budgets/budgetMath.js";

describe("H-16: money arithmetic", () => {
  it("does not drift", () => {
    expect(addMoney(0.1, 0.2)).toBe(0.3);
    expect(subtractMoney(0.3, 0.1)).toBe(0.2);
    expect(sumMoney([{ a: "1.10" }, { a: 2.2 }, { a: null }], (x) => x.a)).toBe(3.3);
    expect(sumMoney([])).toBe(0);
  });

  it("keeps report and dashboard totals exact", () => {
    const date = new Date().toISOString();
    const items = [
      { _id: "1", type: "income", amount: 0.3, date },
      { _id: "2", type: "expense", amount: 0.1, date },
      { _id: "3", type: "expense", amount: 0.2, date },
    ];
    expect(computeFinancialInsights(items, []).net).toBe(0);
    expect(computeFinancials(items)).toMatchObject({ expense: 0.3, balance: 0 });
  });
});

describe("H-10: budget cards use server spending", () => {
  it("derives remaining and status", () => {
    expect(enrichBudget({ limit: 100, spent: 69.9 })).toMatchObject({ remaining: 30.1, status: "safe" });
    expect(enrichBudget({ limit: 100, spent: 70 }).status).toBe("warning");
    expect(enrichBudget({ limit: 100, spent: 90 }).status).toBe("critical");
    expect(enrichBudget({ limit: 0 })).toMatchObject({ spent: 0, percent: 0 });
  });
});
