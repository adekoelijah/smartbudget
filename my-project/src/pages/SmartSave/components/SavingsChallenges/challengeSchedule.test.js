import { describe, expect, it } from "vitest";

import { periodAmounts, periodStarts, scheduleState, stepUpTotal } from "./challengeSchedule";

const challenge = (extra = {}) => ({
  challengeType: "fixed_amount",
  startDate: "2026-12-01T00:00:00.000Z",
  endDate: "2026-12-28T00:00:00.000Z",
  frequency: { type: "weekly" },
  target: { targetAmount: 400 },
  ...extra,
});
const day = (y, m, d) => ({ y, m: m - 1, d });

describe("periodStarts", () => {
  it("counts weekly, daily and two-weekly periods up to and including the end date", () => {
    expect(periodStarts(challenge())).toHaveLength(4);
    expect(periodStarts(challenge({ frequency: { type: "daily" } }))).toHaveLength(28);
    expect(periodStarts(challenge({ frequency: { type: "biweekly" } }))).toHaveLength(2);
  });

  it("follows the calendar for monthly periods and clamps month ends", () => {
    const monthly = challenge({ startDate: "2027-01-31T00:00:00.000Z", endDate: "2027-04-30T00:00:00.000Z", frequency: { type: "monthly" } });
    expect(periodStarts(monthly)).toEqual([day(2027, 1, 31), day(2027, 2, 28), day(2027, 3, 31), day(2027, 4, 30)]);
  });

  it("has one period when it starts and ends on the same day", () => {
    expect(periodStarts(challenge({ endDate: "2026-12-01T00:00:00.000Z" }))).toHaveLength(1);
  });
});

describe("periodAmounts", () => {
  it("splits a fixed target evenly and puts odd kobo on the last period", () => {
    expect(periodAmounts(challenge())).toEqual([10000, 10000, 10000, 10000]);
    expect(periodAmounts(challenge({ target: { targetAmount: 100 } })).reduce((a, b) => a + b, 0)).toBe(10000);
    expect(periodAmounts(challenge({ target: { targetAmount: 0.1 }, frequency: { type: "biweekly" } }))).toEqual([5, 5]);
    expect(periodAmounts(challenge({ target: { targetAmount: 0.07 }, frequency: { type: "biweekly" } }))).toEqual([3, 4]);
  });

  it("steps up from the first amount when it adds up to the target", () => {
    const stepUp = challenge({ challengeType: "incremental", target: { targetAmount: 1000, startingAmount: 100, incrementAmount: 100 } });
    expect(periodAmounts(stepUp)).toEqual([10000, 20000, 30000, 40000]);
  });

  it("falls back to an even split when a step-up does not add up", () => {
    const off = challenge({ challengeType: "incremental", target: { targetAmount: 999, startingAmount: 100, incrementAmount: 100 } });
    expect(periodAmounts(off).reduce((a, b) => a + b, 0)).toBe(99900);
    expect(new Set(periodAmounts(off).slice(0, 3)).size).toBe(1);
  });

  it("adds up the step-up target", () => {
    expect(stepUpTotal(100, 100, 4)).toBe(1000);
    expect(stepUpTotal(500, 0.5, 52)).toBe(52 * 500 + (0.5 * 52 * 51) / 2);
    expect(stepUpTotal(1, 1, 1)).toBe(1);
  });
});

describe("scheduleState", () => {
  it("is not started before the start date", () => {
    expect(scheduleState(challenge(), 0, day(2026, 11, 20))).toMatchObject({ status: "not_started", dueNow: 0, nextAmount: 100 });
  });

  it("asks for the amount due so far, and counts what is saved", () => {
    // 8 Dec is in the second week: 200 is due by now.
    expect(scheduleState(challenge(), 0, day(2026, 12, 8))).toMatchObject({ dueNow: 200, status: "behind", currentAmount: 100 });
    expect(scheduleState(challenge(), 100, day(2026, 12, 8))).toMatchObject({ dueNow: 100, status: "due" });
    expect(scheduleState(challenge(), 200, day(2026, 12, 8))).toMatchObject({ dueNow: 0, status: "on_track" });
    expect(scheduleState(challenge(), 300, day(2026, 12, 8))).toMatchObject({ dueNow: 0, status: "ahead" });
  });

  it("is only due, not behind, in the first period", () => {
    expect(scheduleState(challenge(), 0, day(2026, 12, 2)).status).toBe("due");
  });

  it("marks each period paid, due, missed or upcoming", () => {
    const { rows } = scheduleState(challenge(), 100, day(2026, 12, 16));
    expect(rows.map((row) => row.state)).toEqual(["paid", "missed", "due", "upcoming"]);
  });

  it("has no next period once the last one has begun", () => {
    expect(scheduleState(challenge(), 0, day(2026, 12, 27))).toMatchObject({ nextDay: null, nextAmount: null, dueNow: 400 });
  });

  it("does not drift on awkward decimals", () => {
    const state = scheduleState(challenge({ target: { targetAmount: 0.3 }, frequency: { type: "daily" }, endDate: "2026-12-03T00:00:00.000Z" }), 0.1, day(2026, 12, 2));
    expect(state.dueNow).toBe(0.1);
  });
});
