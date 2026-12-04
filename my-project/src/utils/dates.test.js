import { afterEach, describe, expect, it, vi } from "vitest";
import { dateKey, isInReportRange, localDateString, previousMonthKey } from "./dates.js";
import { computeFinancials } from "../pages/dashboard/engine/FinancialEngine.js";

afterEach(() => vi.useRealTimers());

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

  it("treats month as the calendar month", () => {
    const now = new Date(2026, 2, 1, 12);
    expect(isInReportRange("2026-03-31", "month", now)).toBe(true);
    expect(isInReportRange("2026-02-28", "month", now)).toBe(false);
    expect(isInReportRange("2026-02-28", "week", now)).toBe(true);
    expect(isInReportRange("2020-01-01", "all", now)).toBe(true);
  });
});

describe("M-11: previous month across years", () => {
  it("rolls January back to December", () => {
    expect(previousMonthKey(new Date(2027, 0, 31))).toBe("2026-12");
    expect(previousMonthKey(new Date(2026, 2, 31))).toBe("2026-02");

    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 15, 12));
    const result = computeFinancials([
      { _id: "1", type: "income", amount: 100, date: "2026-12-10" },
      { _id: "2", type: "income", amount: 150, date: "2027-01-10" },
    ]);
    expect(result).toMatchObject({ monthlyIncome: 150, incomeTrend: 50 });
  });
});
