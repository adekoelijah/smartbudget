import { describe, expect, it } from "vitest";

import { applyStarter, draftChallenge, endDateFor, lengthInDays, newForm, parseForm, repeatForm, STARTERS, targetSuggestions } from "./challengeForm";

const now = new Date(2026, 11, 7, 12);
const filled = (extra = {}) => ({ ...newForm(now), name: "Laptop push", goalId: "goal1", targetAmount: "40,000", ...extra });

describe("dates", () => {
  it("counts both the first and last day", () => {
    expect(endDateFor("2026-12-07", 30)).toBe("2027-01-05");
    expect(lengthInDays("2026-12-07", "2027-01-05")).toBe(30);
    expect(endDateFor("2026-12-07", 1)).toBe("2026-12-07");
  });

  it("starts from the 30-day boost today", () => {
    expect(newForm(now)).toMatchObject({ startDate: "2026-12-07", endDate: "2027-01-05", frequency: "weekly", starter: "boost" });
  });

  it("applies a starter without losing what was typed", () => {
    const form = applyStarter(filled({ name: "Mine" }), STARTERS[2], now);
    expect(form).toMatchObject({ name: "Mine", challengeType: "incremental", frequency: "weekly", endDate: endDateFor("2026-12-07", 56) });
  });
});

describe("parseForm", () => {
  it("builds the request, tied to the goal, and never allows early completion", () => {
    const result = parseForm(filled(), now);

    expect(result.isValid).toBe(true);
    expect(result.payload).toMatchObject({
      name: "Laptop push", savingGoal: "goal1", target: { targetAmount: 40000 }, frequency: { type: "weekly" }, allowEarlyCompletion: false,
    });
  });

  it("works out a step-up target from the first amount and the step", () => {
    const form = filled({ challengeType: "incremental", frequency: "weekly", endDate: endDateFor("2026-12-07", 28), startingAmount: "1,000", incrementAmount: "500" });
    // 4 weeks: 1,000 + 1,500 + 2,000 + 2,500
    expect(parseForm(form, now).payload.target).toEqual({ targetAmount: 7000, startingAmount: 1000, incrementAmount: 500 });
  });

  it("explains each problem next to its field", () => {
    const { errors, payload } = parseForm(filled({ name: "a", goalId: "", targetAmount: "0", startDate: "2026-12-01" }), now);

    expect(Object.keys(errors).sort()).toEqual(["goalId", "name", "startDate", "targetAmount"]);
    expect(payload).toBeNull();
    expect(parseForm(filled({ challengeType: "incremental" }), now).errors).toHaveProperty("startingAmount");
  });

  it("rejects an end date that is too early, too late or leaves fewer than two periods", () => {
    expect(parseForm(filled({ endDate: "2026-12-06" }), now).errors.endDate).toMatch(/before the start/);
    expect(parseForm(filled({ endDate: "2028-01-01" }), now).errors.endDate).toMatch(/up to a year/);
    expect(parseForm(filled({ endDate: "2026-12-10", frequency: "weekly" }), now).errors.endDate).toMatch(/at least 2/);
  });
});

describe("repeatForm", () => {
  it("starts a copy today that lasts as long", () => {
    const old = {
      name: "Rainy day", savingGoal: "g9", challengeType: "fixed_amount", frequency: { type: "daily" }, difficulty: "beginner",
      startDate: "2026-10-01T00:00:00.000Z", endDate: "2026-10-30T00:00:00.000Z", target: { targetAmount: 30000 },
    };
    expect(repeatForm(old, now)).toMatchObject({ name: "Rainy day", goalId: "g9", targetAmount: "30000", startDate: "2026-12-07", endDate: "2027-01-05", frequency: "daily" });
  });

  it("falls back to a fixed amount for types that cannot be created any more", () => {
    const old = { name: "x", challengeType: "no_spend", frequency: { type: "weekly" }, startDate: "2026-10-01", endDate: "2026-10-30", target: { targetAmount: 5 } };
    expect(repeatForm(old, now).challengeType).toBe("fixed_amount");
  });
});

describe("helpers", () => {
  it("has no usable draft while the dates are wrong", () => {
    expect(draftChallenge(filled({ endDate: "2026-12-01" }))).toBeNull();
    expect(draftChallenge(filled()).target.targetAmount).toBe(40000);
  });

  it("suggests quarter, half and all of what a goal still needs", () => {
    expect(targetSuggestions(10000.01).map((item) => item.amount)).toEqual([2500.01, 5000.01, 10000.01]);
    expect(targetSuggestions(0)).toEqual([]);
  });
});
