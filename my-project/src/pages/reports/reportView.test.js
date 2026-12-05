import { describe, expect, it } from "vitest";

import { normalizeTransactions } from "../../utils/transactions.js";
import { buildReport, describePeriod, readFilters, reportRange } from "./reportView.js";

const TODAY = "2026-03-15";
const list = normalizeTransactions([
  { _id: "1", type: "income", amount: 1000, category: "Salary", title: "Pay", date: "2026-03-01" },
  { _id: "2", type: "expense", amount: 0.1, category: "food", title: "Bread", date: "2026-03-15" },
  { _id: "3", type: "expense", amount: 0.2, category: "Food", title: "Milk", date: "2026-03-09" },
  { _id: "4", type: "expense", amount: 500, category: "Rent", title: "Rent", date: "2026-02-10" },
  { _id: "5", type: "expense", amount: 70, category: "Bills", title: "Next year", date: "2027-01-05" },
  { _id: "6", type: "expense", amount: 40, category: "Bills", title: "Old", date: "2023-06-01" },
]);
const filters = (search = "") => readFilters(new URLSearchParams(search));
const report = (search) => buildReport(list, filters(search), TODAY);
const ids = (search) => report(search).list.map((item) => item.id);

describe("report periods", () => {
  it("leaves records dated after the period out of week and year reports", () => {
    expect(ids("period=7-days")).toEqual(["2", "3"]);
    expect(ids("period=this-year")).toEqual(["1", "2", "3", "4"]);
  });

  it("compares with the stretch just before", () => {
    expect(reportRange(filters("period=7-days"), TODAY).previous).toEqual({ from: "2026-03-02", to: "2026-03-08" });
    expect(reportRange(filters("period=this-year"), "2028-02-29").previous).toEqual({ from: "2027-01-01", to: "2027-02-28" });
    expect(reportRange(filters("period=custom&from=2026-03-11&to=2026-03-20"), TODAY).previous).toEqual({
      from: "2026-03-01",
      to: "2026-03-10",
    });
    expect(reportRange(filters("period=custom&from=2026-03-11"), TODAY).previous).toBeNull();
    expect(reportRange(filters("period=all"), TODAY).previous).toBeNull();
  });

  it("names the period", () => {
    expect(describePeriod(filters("period=custom&to=2026-03-01"), TODAY)).toBe("Up to 1 Mar 2026");
    expect(describePeriod(filters("period=7-days"), TODAY)).toBe("9 Mar 2026 to 15 Mar 2026");
  });
});

describe("report figures", () => {
  it("sizes chart columns to the period without losing money", () => {
    for (const [search, unit, count] of [
      ["period=7-days", "day", 7],
      ["period=this-month", "week", 5],
      ["period=this-year", "month", 12],
      ["period=all", "year", 5],
      ["period=custom&from=0001-01-01&to=2026-03-15", "year", 4],
    ]) {
      const { chart, summary } = report(search);
      expect([chart.unit, chart.buckets.length]).toEqual([unit, count]);
      const total = chart.buckets.reduce((sum, item) => sum + Math.round(item.expense * 100), 0);
      expect(total).toBe(Math.round(summary.expense * 100));
    }
  });

  it("compares each category once whatever its capitals", () => {
    const { expenses, income } = report("period=this-month");
    expect(expenses).toEqual([{ name: "Food", count: 2, amount: 0.3, share: 100, previous: 0, difference: 0.3, change: null }]);
    expect(income.map((item) => item.name)).toEqual(["Salary"]);
  });

  it("has nothing to draw for an empty open period", () => {
    expect(report("period=custom&from=2030-01-01").chart.buckets).toEqual([]);
  });
});
