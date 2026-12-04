import { describe, expect, it } from "vitest";
import { normalizeSavingsChallenge } from "./savingsNormalizers.js";

// The shape returned by smartbudget-backend/src/models/SavingsChallenge.js
const apiChallenge = {
  _id: "abc",
  name: "Save 100",
  status: "active",
  target: { targetAmount: 100 },
  progress: { contributedAmount: 40, successfulPeriods: 2 },
  streak: { current: 3, longest: 5, missedPeriods: 1 },
};

describe("challenge normalization", () => {
  it("reads the nested fields the API sends", () => {
    expect(normalizeSavingsChallenge(apiChallenge)).toMatchObject({
      targetAmount: 100,
      currentAmount: 40,
      progress: 40,
      currentStreak: 3,
      longestStreak: 5,
      successfulPeriods: 2,
      missedPeriods: 1,
    });
  });

  it("keeps those values when normalized twice", () => {
    const twice = normalizeSavingsChallenge(normalizeSavingsChallenge(apiChallenge));

    expect(twice).toMatchObject({ targetAmount: 100, currentAmount: 40, currentStreak: 3 });
  });
});
