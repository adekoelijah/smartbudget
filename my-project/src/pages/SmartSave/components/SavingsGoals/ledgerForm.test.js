import { describe, expect, it } from "vitest";
import { describeActivity, timeLabel, dayLabel } from "../SavingsActivity/activityView.js";
import { getMoneyActions, newEntryValues, parseEntryForm } from "./ledgerForm.js";

const now = new Date(2026, 11, 5, 14);
const goal = { status: "active", currency: "NGN", currentAmount: 500 };
const parse = (changes, type = "deposit") => parseEntryForm({ ...newEntryValues(now), ...changes }, { type, goal }, now);

describe("recording money on a goal", () => {
  it("offers only what the goal allows", () => {
    expect(getMoneyActions(goal)).toEqual({ canDeposit: true, canWithdraw: true });
    expect(getMoneyActions({ ...goal, status: "completed" })).toEqual({ canDeposit: false, canWithdraw: true });
    expect(getMoneyActions({ ...goal, currentAmount: 0 }).canWithdraw).toBe(false);
    expect(getMoneyActions({ ...goal, currency: "USD" })).toEqual({ canDeposit: false, canWithdraw: false });
  });

  it("sends the date only when it is not today", () => {
    expect(parse({ amount: "1,200.50" }).payload).toEqual({ type: "deposit", amount: 1200.5, note: "" });
    expect(parse({ amount: "5", date: "2026-11-30" }).payload.date).toBe("2026-11-30");
  });

  it("refuses bad amounts, future dates and overdrawing", () => {
    expect(parse({ amount: "0" }).errors).toHaveProperty("amount");
    expect(parse({ amount: "5", date: "2026-12-06" }).errors).toHaveProperty("date");
    expect(parse({ amount: "501" }, "withdrawal").errors).toHaveProperty("amount");
    expect(parse({ amount: "500" }, "withdrawal").isValid).toBe(true);
  });

  it("shows a withdrawal as money going out, and a chosen day without a time", () => {
    expect(describeActivity({ type: "withdrawal", status: "completed", goal: { name: "Rent" } })).toMatchObject({
      title: "Withdrawn from Rent",
      sign: "−",
      isSaved: false,
    });
    expect(timeLabel("2026-11-30T00:00:00.000Z")).toBe("");
    expect(dayLabel("2026-12-05T00:00:00.000Z", now)).toBe("Today");
  });
});
