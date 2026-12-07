import { describe, expect, it } from "vitest";

import { availableActions, describeOutcome, describeTiming, effectiveStatus, filterByTab, summarize } from "./challengeView.js";

const now = new Date(2026, 11, 7, 12);
const challenge = (extra = {}) => ({
  status: "active",
  currency: "NGN",
  challengeType: "fixed_amount",
  target: { targetAmount: 400 },
  progress: { contributedAmount: 0, percentage: 0 },
  frequency: { type: "weekly" },
  startDate: "2026-12-01T00:00:00.000Z",
  endDate: "2026-12-28T00:00:00.000Z",
  ...extra,
});
const money = (value) => `₦${value}`;

describe("a challenge whose date has passed", () => {
  it("is shown as ended even before the server has closed it", () => {
    expect(effectiveStatus(challenge({ endDate: "2026-12-06T00:00:00.000Z" }), now)).toBe("expired");
    expect(effectiveStatus(challenge({ status: "paused", endDate: "2026-12-06T00:00:00.000Z" }), now)).toBe("expired");
    expect(effectiveStatus(challenge({ status: "draft", endDate: "2026-12-06T00:00:00.000Z" }), now)).toBe("expired");
  });

  it("still counts the end date as part of the challenge", () => {
    expect(effectiveStatus(challenge({ endDate: "2026-12-07T00:00:00.000Z" }), now)).toBe("active");
    expect(describeTiming(challenge({ endDate: "2026-12-07T00:00:00.000Z" }), now)).toBe("Ends today");
    expect(describeTiming(challenge({ endDate: "2026-12-06T00:00:00.000Z" }), now)).toBe("Ended 6 Dec 2026");
  });

  it("says what it came to, and is not called completed", () => {
    const ended = challenge({ endDate: "2026-12-06T00:00:00.000Z", progress: { contributedAmount: 120, percentage: 30.4 } });
    expect(describeOutcome(ended, money, now)).toBe("The end date passed with ₦120 of ₦400 saved (30%). The challenge was not completed.");
    expect(describeOutcome(challenge({ status: "completed", progress: { contributedAmount: 400, percentage: 100 } }), money, now)).toContain("reached the target");
    expect(describeOutcome(challenge(), money, now)).toBeNull();
  });

  it("offers a fresh start instead of resuming", () => {
    expect(availableActions(challenge({ endDate: "2026-12-06T00:00:00.000Z" }), now)).toEqual(["repeat", "delete"]);
    expect(availableActions(challenge({ status: "completed" }), now)).toEqual(["repeat", "delete"]);
  });
});

describe("actions", () => {
  it("offers only what the server will accept", () => {
    expect(availableActions(challenge({ status: "draft" }), now)).toEqual(["activate", "delete"]);
    expect(availableActions(challenge({ allowEarlyCompletion: false }), now)).toEqual(["pause", "cancel"]);
    expect(availableActions(challenge({ allowEarlyCompletion: false, progress: { contributedAmount: 400 } }), now)).toEqual(["pause", "complete", "cancel"]);
    expect(availableActions(challenge({ status: "paused" }), now)).toEqual(["resume", "complete", "cancel"]);
  });
});

describe("summaries", () => {
  it("totals only running naira challenges, without rounding drift", () => {
    const items = [
      challenge({ progress: { contributedAmount: 0.1 } }),
      challenge({ status: "paused", progress: { contributedAmount: 0.2 } }),
      challenge({ status: "cancelled", progress: { contributedAmount: 50 } }),
      challenge({ currency: "USD" }),
      challenge({ endDate: "2026-12-06T00:00:00.000Z", progress: { contributedAmount: 9 } }),
    ];
    const totals = summarize(items, now);

    expect(totals).toMatchObject({ active: 2, saved: 0.3, target: 800, otherCurrencies: 1 });
  });

  it("adds up what is due now and counts challenges that are behind", () => {
    // 7 Dec is in week 1 of the first two, so 100 is due. The third began on 16 Nov, so 400 is due.
    const items = [
      challenge(),
      challenge({ progress: { contributedAmount: 200, percentage: 50 } }),
      challenge({ startDate: "2026-11-16T00:00:00.000Z", target: { targetAmount: 700 } }),
    ];
    expect(summarize(items, now)).toMatchObject({ dueNow: 500, behind: 1 });
  });

  it("filters by effective status", () => {
    const items = [challenge(), challenge({ endDate: "2026-12-06T00:00:00.000Z" }), challenge({ status: "completed" }), challenge({ status: "cancelled" })];

    expect(filterByTab(items, "active", now)).toHaveLength(1);
    expect(filterByTab(items, "ended", now)).toHaveLength(2);
    expect(filterByTab(items, "completed", now)).toHaveLength(1);
    expect(filterByTab(items, "all", now)).toHaveLength(4);
  });
});
