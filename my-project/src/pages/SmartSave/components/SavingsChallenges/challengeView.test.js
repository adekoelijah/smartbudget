import { describe, expect, it } from "vitest";
import {
  amountPerPeriod,
  availableActions,
  describeTiming,
  filterByTab,
  newForm,
  parseForm,
  summarize,
} from "./challengeView.js";

const now = new Date(2026, 11, 4, 12);
const challenge = (extra = {}) => ({
  status: "active",
  currency: "NGN",
  target: { targetAmount: 100 },
  progress: { contributedAmount: 0 },
  frequency: { type: "weekly" },
  startDate: "2026-12-04T00:00:00.000Z",
  endDate: "2026-12-24T00:00:00.000Z",
  ...extra,
});

describe("savings challenge view rules", () => {
  it("counts the end date as part of the challenge", () => {
    expect(describeTiming(challenge({ endDate: "2026-12-04T00:00:00.000Z" }), now)).toBe("Ends today");
    expect(describeTiming(challenge({ endDate: "2026-12-03T00:00:00.000Z" }), now)).toBe("End date passed");
  });

  it("splits what is left across the remaining periods, rounding up", () => {
    // 21 days is 3 weeks
    expect(amountPerPeriod(challenge(), now)).toEqual({ amount: 33.34, unit: "week" });
    expect(amountPerPeriod(challenge({ progress: { contributedAmount: 100 } }), now)).toBeNull();
  });

  it("offers only actions the server will accept", () => {
    expect(availableActions(challenge({ status: "draft", endDate: "2026-12-01" }), now)).toEqual(["delete"]);
    expect(availableActions(challenge({ allowEarlyCompletion: false }), now)).toEqual(["pause", "cancel"]);
    expect(availableActions(challenge({ status: "cancelled" }), now)).toEqual(["delete"]);
  });

  it("totals only running naira challenges, without rounding drift", () => {
    const items = [
      challenge({ progress: { contributedAmount: 0.1 } }),
      challenge({ status: "paused", progress: { contributedAmount: 0.2 } }),
      challenge({ status: "cancelled", progress: { contributedAmount: 50 } }),
      challenge({ currency: "USD" }),
    ];

    expect(summarize(items)).toMatchObject({ active: 2, saved: 0.3, target: 200, otherCurrencies: 1 });
    expect(filterByTab(items, "finished")).toHaveLength(1);
  });

  it("sends the extra fields that percentage and step-up challenges require", () => {
    const base = { ...newForm(now), name: " Step up ", targetAmount: "10,000" };

    expect(parseForm({ ...base, challengeType: "incremental" }, now).errors).toHaveProperty("startingAmount");
    expect(parseForm({ ...base, challengeType: "percentage", percentage: "101" }, now).isValid).toBe(false);
    expect(parseForm({ ...base, challengeType: "percentage", percentage: "10" }, now).payload).toMatchObject({
      name: "Step up",
      target: { targetAmount: 10000, percentage: 10 },
    });
  });

  it("rejects an end date in the past", () => {
    const form = { ...newForm(now), name: "Old", targetAmount: "5", startDate: "2026-11-01", endDate: "2026-11-30" };
    expect(parseForm(form, now).errors.endDate).toBe("The end date cannot be in the past.");
  });
});
