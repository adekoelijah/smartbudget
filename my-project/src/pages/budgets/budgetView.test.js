import { describe, expect, it } from "vitest";
import { normalizeTransactions } from "../../utils/transactions.js";
import { initialBudgetForm, toBudgetPayload, validateBudget } from "./budgetForm.js";
import {
  budgetOverview,
  categoryHistory,
  dailyAllowance,
  enrichBudget,
  expensesFor,
  filterBudgets,
  headline,
  monthPace,
  unbudgeted,
} from "./budgetView.js";

const budget = (name, limit, spent, extra = {}) => ({ _id: name, name, category: "expense", limit, spent, ...extra });
const expense = (category, amount, date = "2026-03-05") => ({ type: "expense", category, amount, date, title: "t" });

describe("status", () => {
  it("never calls an overspent page healthy", () => {
    const overview = budgetOverview([budget("Rent", 1000, 100), budget("Shoes", 30, 38)]);
    expect(overview.items.map((item) => item.name)).toEqual(["Shoes", "Rent"]);
    expect(headline(overview)).toEqual({ tone: "critical", text: "1 budget over the limit" });
    expect(overview).toMatchObject({ overAmount: 8, remaining: 892 });
  });

  it("shows a percentage that agrees with the label", () => {
    expect(enrichBudget(budget("a", 30, 38))).toMatchObject({ shownPercent: 127, label: "Over budget" });
    expect(enrichBudget(budget("a", 1000, 999.99))).toMatchObject({ shownPercent: 99, label: "Almost spent" });
    expect(enrichBudget(budget("a", 100, 100.01))).toMatchObject({ shownPercent: 101, label: "Over budget" });
    expect(enrichBudget(budget("a", 0, 5))).toMatchObject({ over: true, label: "Over budget", status: "critical" });
  });

  it("ranks budgets by how much is used", () => {
    const result = budgetOverview([budget("A", 100, 10), budget("B", 100, 120)]);
    expect(result.items.map((item) => item.label)).toEqual(["Over budget", "On track"]);
    expect(result).toMatchObject({ limit: 200, spent: 130, over: 1 });
  });

  it("counts shared spending once when two budgets track one category", () => {
    const overview = budgetOverview([budget("Food", 100, 40), budget("Meals", 50, 40, { category: "food" })]);
    expect(overview.spent).toBe(40);
    expect(overview.duplicated).toHaveLength(2);
  });
});

describe("month", () => {
  it("counts today among the days left", () => {
    expect(monthPace("2028-02-29")).toMatchObject({ name: "February 2028", days: 29, left: 1, elapsed: 100 });
    expect(monthPace("2026-03-01").left).toBe(31);
  });

  it("rounds the daily allowance down", () => {
    expect(dailyAllowance(100, 3)).toBe(33.33);
    expect(dailyAllowance(-5, 3)).toBe(0);
  });

  it("matches expenses by category without regard to case", () => {
    const list = normalizeTransactions([expense("FOOD", 1), expense("Fuel", 2), expense("fuel", 3)]);
    expect(expensesFor(budget("Food", 10, 1), list)).toHaveLength(1);
    expect(unbudgeted(list, [budget("Food", 10, 1)])).toEqual([{ key: "fuel", category: "Fuel", count: 2, amount: 5 }]);
  });

  it("reports last month across a year boundary", () => {
    const list = normalizeTransactions([expense("Food", 7, "2026-12-31"), expense("Food", 2, "2027-01-01")]);
    expect(categoryHistory(list, "food", "2027-01-15")).toEqual({ thisMonth: 2, lastMonth: 7 });
  });
});

describe("filtering", () => {
  const { items } = budgetOverview([budget("Rent", 500, 10), budget("Shoes", 30, 38), budget("Bills", 90, 85)]);

  it("keeps the budgets that need attention", () => {
    expect(filterBudgets(items, { show: "attention" }).map((item) => item.name)).toEqual(["Shoes", "Bills"]);
  });

  it("searches and sorts", () => {
    expect(filterBudgets(items, { query: "ren" })).toHaveLength(1);
    expect(filterBudgets(items, { sort: "limit" })[0].name).toBe("Rent");
  });
});

describe("form", () => {
  const existing = [budget("Food", 100, 0)];

  it("saves the category, which is what spending is matched on", () => {
    const form = { category: " Transport ", name: "", limit: "45,000" };
    expect(validateBudget(form, existing)).toEqual({});
    expect(toBudgetPayload(form)).toEqual({ name: "Transport", category: "Transport", limit: 45000 });
  });

  it("refuses a second budget on a category, but lets the first be edited", () => {
    const form = { category: "food", name: "", limit: "10" };
    expect(validateBudget(form, existing).category).toBe('"Food" already tracks this category.');
    expect(validateBudget(form, existing, existing[0])).toEqual({});
  });

  it("reads a budget that never had a category", () => {
    expect(initialBudgetForm(existing[0])).toEqual({ category: "Food", name: "", limit: "100" });
  });

  it("refuses unusable amounts", () => {
    for (const limit of ["", "0", "-1", "1.005", "abc"]) {
      expect(validateBudget({ category: "Rent", name: "", limit }, []).limit).toBeTruthy();
    }
  });
});
