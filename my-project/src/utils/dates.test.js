import { describe, expect, it } from "vitest";
import { dateKey, localDateString, previousMonthKey } from "./dates.js";
import { inRange, normalizeTransactions, percentChange, periodRange, summarize } from "../pages/dashboard/dashboardView.js";

describe("M-12: local calendar days", () => {
  it("uses the local day, not the UTC day", () => {
    expect(localDateString(new Date(2026, 2, 1, 0, 30))).toBe("2026-03-01");
    expect(dateKey(new Date(2026, 2, 1, 0, 30))).toBe("2026-03-01");
  });

  it("keeps the picked day for date-input values", () => {
    expect(dateKey("2026-03-01")).toBe("2026-03-01");
    expect(dateKey("2026-03-01T00:00:00.000Z")).toBe("2026-03-01");
    expect(dateKey("not a date")).toBe("");
  });
});

describe("M-11: previous month across years", () => {
  it("rolls January back to December", () => {
    expect(previousMonthKey(new Date(2027, 0, 31))).toBe("2026-12");
    expect(previousMonthKey(new Date(2026, 2, 31))).toBe("2026-02");

    const list = normalizeTransactions([
      { _id: "1", type: "income", amount: 100, date: "2026-12-10" },
      { _id: "2", type: "income", amount: 150, date: "2027-01-10" },
    ]);
    const range = periodRange("this-month", "2027-01-15");
    const now = summarize(inRange(list, range));
    const before = summarize(inRange(list, range.previous));
    expect(now.income).toBe(150);
    expect(percentChange(now.income, before.income)).toBe(50);
  });
});
