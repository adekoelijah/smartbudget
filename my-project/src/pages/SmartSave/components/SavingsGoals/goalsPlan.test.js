import { describe, expect, it } from "vitest";

import { buildPlan } from "./goalsPlan";

const today = { y: 2026, m: 11, d: 6 };
const goal = (id, target, saved, extra = {}) => ({
  id, name: id, status: "active", currency: "NGN", priority: "medium", targetAmount: target, currentAmount: saved,
  remainingAmount: target - saved, targetDate: "2027-12-31T00:00:00.000Z", createdAt: null, ...extra,
});

describe("buildPlan", () => {
  it("adds up what the open goals need and rates them together", () => {
    const plan = buildPlan([goal("a", 1300000, 0), goal("b", 1300000, 0)], { averageSurplus: 250000 }, today);

    expect(plan.needed).toBe(200000);
    expect(plan.health).toMatchObject({ status: "tight", spare: 50000 });
  });

  it("judges each goal on what the others leave", () => {
    const plan = buildPlan([goal("a", 1300000, 0), goal("b", 1300000, 0)], { averageSurplus: 250000 }, today);

    expect(plan.byId.get("a").analysis.free).toBe(150000);
    expect(plan.byId.get("a").analysis.status).toBe("tight");
  });

  it("leaves out paused, finished and foreign-currency goals", () => {
    const plan = buildPlan(
      [goal("a", 1300000, 0), goal("p", 5000, 0, { status: "paused" }), goal("u", 5000, 0, { currency: "USD" }), goal("d", 100, 100, { status: "completed" })],
      null,
      today
    );

    expect(plan.rows.map((row) => row.goal.id)).toEqual(["a"]);
    expect(plan.needed).toBe(100000);
  });

  it("says unknown, not fine, without spending data", () => {
    const plan = buildPlan([goal("a", 1300000, 0)], null, today);

    expect(plan.health.status).toBe("unknown");
    expect(plan.byId.get("a").analysis.status).toBe("unknown");
  });

  it("copes with no open goals", () => {
    expect(buildPlan([], { averageSurplus: 10 }, today)).toMatchObject({ needed: 0, rows: [] });
  });
});

describe("buildPlan pace", () => {
  const now = new Date("2026-12-06T10:00:00Z");
  const old = (id) => goal(id, 1300000, 600000, { createdAt: "2026-01-01T00:00:00Z", targetDate: "2027-12-31T00:00:00.000Z" });

  it("stops calling a goal on track when recent saving is far too slow", () => {
    const slow = buildPlan([old("a")], null, today, new Map([["a", 12000]]), now);
    const fast = buildPlan([old("a")], null, today, new Map([["a", 300000]]), now);

    expect(slow.byId.get("a").pace).toBe("behind");
    expect(fast.byId.get("a").pace).not.toBe("behind");
  });

  it("falls back to the balance alone when recent saving is unknown", () => {
    const withoutPace = buildPlan([old("a")], null, today, null, now).byId.get("a").pace;
    expect(withoutPace).toBe(buildPlan([old("a")], null, today, undefined, now).byId.get("a").pace);
  });
});
