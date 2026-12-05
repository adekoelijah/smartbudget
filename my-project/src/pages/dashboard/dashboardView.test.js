import { describe, expect, it } from "vitest";
import {
  cashFlowBuckets,
  categoryBreakdown,
  formatSpan,
  highlights,
  inRange,
  normalizeTransactions,
  percentChange,
  periodRange,
  readPeriod,
  recentTransactions,
  summarize,
} from "./dashboardView.js";

const tx = (type, amount, date, extra = {}) => ({ type, amount, date, title: "t", category: "Food", ...extra });

describe("periods", () => {
  it("compares a running month with the same days of the month before", () => {
    expect(periodRange("this-month", "2026-03-31")).toEqual({
      from: "2026-03-01",
      to: "2026-03-31",
      previous: { from: "2026-02-01", to: "2026-02-28" },
    });
  });

  it("rolls across years", () => {
    expect(periodRange("last-month", "2027-01-15")).toMatchObject({ from: "2026-12-01", previous: { from: "2026-11-01" } });
    expect(periodRange("3-months", "2027-01-15")).toEqual({
      from: "2026-11-01",
      to: "2027-01-31",
      previous: { from: "2026-08-01", to: "2026-10-15" },
    });
  });

  it("writes a comparison span briefly", () => {
    expect(formatSpan({ from: "2026-11-01", to: "2026-11-05" })).toBe("1–5 Nov 2026");
    expect(formatSpan({ from: "2026-11-01", to: "2026-11-01" })).toBe("1 Nov 2026");
    expect(formatSpan({ from: "2026-08-01", to: "2026-10-15" })).toBe("1 Aug 2026 – 15 Oct 2026");
  });

  it("falls back to this month for an unknown value", () => {
    expect(readPeriod("nonsense")).toBe("this-month");
    expect(readPeriod("all")).toBe("all");
  });
});

describe("totals", () => {
  const list = normalizeTransactions([
    tx("income", 0.3, "2026-03-02"),
    tx("expense", 0.1, "2026-03-03"),
    tx("expense", 0.2, "2026-03-04", { category: "food" }),
    tx("expense", 99, "2026-02-04"),
  ]);

  it("stays exact and respects the period", () => {
    const march = inRange(list, periodRange("this-month", "2026-03-10"));
    expect(summarize(march)).toMatchObject({ income: 0.3, expense: 0.3, net: 0, count: 3 });
    expect(summarize(list).count).toBe(4);
  });

  it("does not invent a change or a rate when there is nothing to divide by", () => {
    expect(percentChange(100, 0)).toBeNull();
    expect(percentChange(150, 100)).toBe(50);
    expect(summarize([]).savingsRate).toBeNull();
  });

  it("merges categories that differ only in case", () => {
    const march = inRange(list, periodRange("this-month", "2026-03-10"));
    expect(categoryBreakdown(march)).toEqual([{ name: "Food", count: 2, amount: 0.3, share: 100 }]);
  });

  it("folds the long tail into one row", () => {
    const many = normalizeTransactions("abcdefg".split("").map((c, i) => tx("expense", 10 - i, "2026-03-01", { category: c })));
    const rows = categoryBreakdown(many);
    expect(rows).toHaveLength(6);
    expect(rows[5]).toMatchObject({ name: "2 other categories", amount: 9 });
  });
});

describe("cash flow", () => {
  it("splits a month into weeks covering every day", () => {
    const list = normalizeTransactions([tx("expense", 5, "2026-03-29")]);
    const { buckets, unit } = cashFlowBuckets(list, "this-month", "2026-03-31");
    expect(unit).toBe("week");
    expect(buckets.map((b) => b.label)).toEqual(["1–7", "8–14", "15–21", "22–28", "29–31"]);
    expect(buckets[4].expense).toBe(5);
  });

  it("shows months since the first record, and says when older ones are left out", () => {
    const recent = cashFlowBuckets(normalizeTransactions([tx("income", 1, "2026-01-05")]), "all", "2026-03-10");
    expect(recent.buckets.map((b) => b.name)).toEqual(["Jan 2026", "Feb 2026", "Mar 2026"]);
    expect(recent.truncated).toBe(false);

    const old = cashFlowBuckets(normalizeTransactions([tx("income", 1, "2020-01-05")]), "all", "2026-03-10");
    expect(old.buckets).toHaveLength(12);
    expect(old.truncated).toBe(true);
  });
});

describe("lists and notes", () => {
  it("orders recent transactions by their date, not by when they were entered", () => {
    const list = normalizeTransactions([
      tx("expense", 1, "2026-03-01", { _id: "old", createdAt: "2026-03-09T00:00:00Z" }),
      tx("expense", 1, "2026-03-05", { _id: "new", createdAt: "2026-03-05T00:00:00Z" }),
    ]);
    expect(recentTransactions(list).map((item) => item.id)).toEqual(["new", "old"]);
  });

  it("flags overspending and says nothing about an empty period", () => {
    const money = (value) => `N${value}`;
    expect(highlights([], money)).toEqual([]);
    const [first] = highlights(normalizeTransactions([tx("income", 10, "2026-03-01"), tx("expense", 25, "2026-03-01")]), money);
    expect(first).toMatchObject({ tone: "bad", detail: "You spent N15 more than you recorded coming in." });
  });
});
