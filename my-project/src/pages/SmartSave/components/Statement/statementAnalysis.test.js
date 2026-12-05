import { describe, expect, it } from "vitest";

import { analyseStatement } from "./statementAnalysis.js";

const row = (date, type, amount, category, title = category) => ({ date, type, amount, category, title });

const month = (m, spend = 0) => [
  row(`2026-${m}-01`, "income", 400000, "Salary", `SALARY ${m} ACME`),
  row(`2026-${m}-03`, "expense", 120000, "Rent", "LANDLORD RENT"),
  row(`2026-${m}-12`, "expense", 60000.1 + spend, "Food", `POS SHOPRITE ${m}`),
  row(`2026-${m}-15`, "expense", 50000, "Savings", "PIGGYVEST"),
  row(`2026-${m}-29`, "expense", 0.2, "Bills", "SMS charge"),
];

const steady = ["07", "08", "09", "10"].flatMap((m) => month(m));

describe("statement analysis", () => {
  it("describes a usual month without counting savings as spending", () => {
    const result = analyseStatement(steady);

    expect(result.basis).toEqual({ months: 4, full: true });
    expect(result.typical).toEqual({ income: 400000, expense: 180000.3, saved: 50000, surplus: 219999.7 });
    expect(result.totals).toMatchObject({ income: 1600000, saved: 200000 });
    expect(result.confidence.level).toBe("high");
    expect(result.categories.map(({ category }) => category)).toEqual(["Rent", "Food", "Bills"]);
    expect(result.categories[0]).toMatchObject({ monthly: 120000, share: 67, change: 0 });
  });

  it("leaves refunds and savings withdrawals out of income", () => {
    const result = analyseStatement([...steady, row("2026-10-20", "income", 9000, "Refund"), row("2026-10-21", "income", 70000, "Savings")]);

    expect(result.typical.income).toBe(400000);
    expect(result.months.at(-1).saved).toBe(-20000);
  });

  it("keeps a part month out of the averages", () => {
    const result = analyseStatement([...steady, row("2026-11-02", "expense", 999999, "Shopping")]);

    expect(result.months.at(-1)).toMatchObject({ key: "2026-11", full: false });
    expect(result.basis.months).toBe(4);
    expect(result.typical.expense).toBe(180000.3);
  });

  it("leans on recent months and gives a range", () => {
    const rising = ["07", "08", "09"].flatMap((m, i) => month(m, i * 30000));
    const { forecast, typical } = analyseStatement(rising);

    expect(forecast.expense).toBeGreaterThan(typical.expense);
    expect(forecast.low).toBeLessThan(forecast.expense);
    expect(forecast.high).toBeGreaterThan(forecast.expense);
  });

  it("finds payments that come back each month", () => {
    const { recurring, forecast } = analyseStatement(steady);

    expect(recurring.find(({ kind }) => kind === "income")).toMatchObject({ amount: 400000, day: 1, months: 4 });
    expect(recurring.filter(({ kind }) => kind === "expense").map(({ category }) => category)).toEqual(["Rent", "Food", "Bills"]);
    expect(forecast.committed).toBe(180000.3);
  });

  it("does not call a stopped or frequent payment regular", () => {
    const stopped = [row("2026-07-02", "expense", 5000, "Bills", "OLD GYM"), row("2026-08-02", "expense", 5000, "Bills", "OLD GYM")];
    const often = [1, 3, 5, 7, 9, 11].map((d) => row(`2026-10-0${Math.min(d, 9)}`, "expense", 500, "Food", "KIOSK"));
    const titles = analyseStatement([...steady, ...stopped, ...often]).recurring.map(({ title }) => title);

    expect(titles).not.toContain("OLD GYM");
    expect(titles).not.toContain("KIOSK");
  });

  it("will not forecast from a few days", () => {
    const result = analyseStatement([row("2026-10-01", "income", 100, "Salary"), row("2026-10-09", "expense", 40, "Food")]);

    expect(result.enough).toBe(false);
    expect(result.forecast).toBeUndefined();
    expect(analyseStatement([])).toBeNull();
  });

  it("scales a period without a full month and calls it rough", () => {
    const result = analyseStatement([row("2026-10-10", "income", 100000, "Salary"), row("2026-11-12", "expense", 34000, "Food")]);

    expect(result.basis.full).toBe(false);
    expect(result.confidence.level).toBe("low");
    expect(result.typical.income).toBeCloseTo(89529.41, 0);
  });
});
