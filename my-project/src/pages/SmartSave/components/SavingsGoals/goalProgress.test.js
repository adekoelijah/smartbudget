import { describe, expect, it } from "vitest";

import { combineStatus, monthlyTotals, paceFromNet, paceMonthly, paceStatus, toEntry } from "./goalProgress";

const now = new Date("2026-12-06T10:00:00Z");
const entry = (type, amount, at, status = "completed") => toEntry({ id: `${type}${at}`, type, amount, occurredAt: at, status });

describe("monthlyTotals", () => {
  const entries = [
    entry("deposit", 70000, "2026-10-15T09:00:00Z"),
    entry("deposit", 80000, "2026-11-02T09:00:00Z"),
    entry("withdrawal", 10000, "2026-11-20T09:00:00Z"),
    entry("deposit", 15000, "2026-12-01T09:00:00Z"),
    entry("deposit", 999, "2026-11-03T09:00:00Z", "reversed"),
  ];

  it("nets withdrawals, ignores undone entries and ends on this month", () => {
    const totals = monthlyTotals(entries, now, 4);

    expect(totals.map((item) => item.amount)).toEqual([0, 70000, 70000, 15000]);
    expect(totals.at(-1)).toMatchObject({ label: "This month", isCurrent: true });
    expect(totals[0].label).toMatch(/^Sep\w* 2026$/);
  });

  it("never shows a negative month", () => {
    expect(monthlyTotals([entry("withdrawal", 500, "2026-12-02T09:00:00Z")], now, 1)[0].amount).toBe(0);
  });

  it("puts a late-evening entry in the user's calendar month, not UTC's", () => {
    // 23:30 UTC on 30 Nov is 00:30 on 1 Dec in Lagos.
    expect(monthlyTotals([entry("deposit", 100, "2026-11-30T23:30:00Z")], now, 1)[0].amount).toBe(100);
  });
});

describe("paceMonthly", () => {
  it("averages the last three months and rounds down", () => {
    const entries = [
      entry("deposit", 100000, "2026-10-01T09:00:00Z"),
      entry("deposit", 50000.01, "2026-11-01T09:00:00Z"),
      entry("deposit", 999999, "2026-01-01T09:00:00Z"),
    ];
    expect(paceMonthly(entries, "2026-01-01T00:00:00Z", now)).toBe(50000);
  });

  it("uses a shorter window for a young goal, but never less than a month", () => {
    const entries = [entry("deposit", 30000, "2026-12-02T09:00:00Z")];
    expect(paceMonthly(entries, "2026-12-01T00:00:00Z", now)).toBe(30000);
    expect(paceMonthly(entries, new Date(now - 2 * 30.4375 * 864e5).toISOString(), now)).toBe(15000);
  });

  it("is zero with no entries or only withdrawals", () => {
    expect(paceMonthly([], "2026-01-01T00:00:00Z", now)).toBe(0);
    expect(paceMonthly([entry("withdrawal", 5, "2026-12-01T09:00:00Z")], "2026-01-01T00:00:00Z", now)).toBe(0);
  });
});

describe("paceFromNet", () => {
  it("matches paceMonthly for the same money", () => {
    const created = "2026-01-01T00:00:00Z";
    const entries = [entry("deposit", 100000, "2026-10-01T09:00:00Z"), entry("deposit", 50000.01, "2026-11-01T09:00:00Z")];

    expect(paceFromNet(15000001, created, now)).toBe(paceMonthly(entries, created, now));
    expect(paceFromNet(-500, created, now)).toBe(0);
  });
});

describe("paceStatus", () => {
  // 1,200,000 over a year from 1 Jan 2026. By 6 Dec 2026, about 91.6% of the time has passed.
  const goal = (saved, extra = {}) => ({
    status: "active", remainingAmount: 1200000 - saved, currentAmount: saved, targetAmount: 1200000,
    createdAt: "2026-01-01T00:00:00Z", targetDate: "2027-01-01T00:00:00Z", ...extra,
  });
  const expected = 1200000 * ((now - new Date("2026-01-01T00:00:00Z")) / (new Date("2027-01-01T00:00:00Z") - new Date("2026-01-01T00:00:00Z")));

  it("buckets the gap to an even climb", () => {
    expect(paceStatus(goal(Math.ceil(expected * 1.06)), now)).toBe("ahead");
    expect(paceStatus(goal(Math.ceil(expected)), now)).toBe("on_track");
    expect(paceStatus(goal(Math.ceil(expected * 0.9)), now)).toBe("slightly_behind");
    expect(paceStatus(goal(Math.ceil(expected * 0.8)), now)).toBe("behind");
  });

  it("gives a new goal a month's grace", () => {
    expect(paceStatus(goal(0, { createdAt: "2026-11-20T00:00:00Z" }), now)).toBe("on_track");
  });

  it("says nothing for goals that are not being chased", () => {
    expect(paceStatus(goal(0, { status: "paused" }), now)).toBeNull();
    expect(paceStatus(goal(1200000), now)).toBeNull();
    expect(paceStatus(goal(0, { createdAt: null }), now)).toBeNull();
    expect(paceStatus(goal(0, { targetDate: "2025-01-01T00:00:00Z" }), now)).toBeNull();
  });
});

describe("combineStatus", () => {
  it("never calls a goal on track while saving is far too slow", () => {
    expect(combineStatus("on_track", 4000, 24999.67)).toBe("behind");
    expect(combineStatus("on_track", 22000, 24999.67)).toBe("slightly_behind");
    expect(combineStatus("on_track", 25000, 24999.67)).toBe("on_track");
  });

  it("keeps a worse balance status and the grace month", () => {
    expect(combineStatus("behind", 25000, 100)).toBe("behind");
    expect(combineStatus("on_track", 0, 100)).toBe("on_track");
    expect(combineStatus(null, 5, 100)).toBeNull();
  });
});
