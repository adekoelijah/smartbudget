import { describe, expect, it } from "vitest";

import { analyzeGoal, deadlineForMonths, feasibilityOf, freeAfterOthers, planHealth } from "./goalEngine";
import { forecastGoal, localDay } from "../SavingsForecast/forecast";

const today = { y: 2026, m: 11, d: 6 }; // 6 Dec 2026

describe("deadlineForMonths", () => {
  it("gives exactly one deposit per month, from 1 to 60 months, on any start day", () => {
    for (const start of [today, { y: 2026, m: 0, d: 31 }, { y: 2027, m: 7, d: 29 }, { y: 2028, m: 1, d: 29 }]) {
      for (let months = 1; months <= 60; months += 1) {
        const deadline = deadlineForMonths(start, months);
        const { deposits } = forecastGoal({ target: 100, saved: 0, targetDate: deadline }, 0, start);
        expect(deposits, `${deadline} from ${JSON.stringify(start)}`).toBe(months);
      }
    }
  });

  it("is the day before the next deposit would fall", () => {
    expect(deadlineForMonths(today, 13)).toBe("2028-01-05");
  });
});

describe("analyzeGoal", () => {
  it("splits what is left over the deposits, rounding up", () => {
    const result = analyzeGoal({ target: 1200000, saved: 200000, targetDate: "2027-12-31" }, today);

    expect(result.remaining).toBe(1000000);
    expect(result.deposits).toBe(13);
    expect(result.daysLeft).toBe(390);
    expect(result.required).toBe(76923.08);
    expect(result.weekly).toBe(17691.61);
    expect(result.daily).toBe(2527.25);
    expect(result.status).toBe("unknown");
  });

  it("rounds up so the deposits reach the target", () => {
    const { required, deposits } = analyzeGoal({ target: 100, saved: 0, targetDate: "2027-01-31" }, today);
    expect(required * deposits).toBeGreaterThanOrEqual(100);
  });

  it("judges affordability against free money", () => {
    const goal = { target: 1200000, saved: 200000, targetDate: "2027-12-31" };
    expect(analyzeGoal(goal, today, 200000).status).toBe("comfortable");
    expect(analyzeGoal(goal, today, 84603).status).toBe("tight");
    expect(analyzeGoal(goal, today, 50000).status).toBe("unrealistic");
  });

  it("offers ways to fit a tight goal that really do fit", () => {
    const goal = { target: 1200000, saved: 200000, targetDate: "2027-12-31" };
    const { alternatives, free } = analyzeGoal(goal, today, 84603);

    expect(alternatives.extendToMonths).toBeGreaterThan(13);
    const extended = analyzeGoal({ ...goal, targetDate: deadlineForMonths(today, alternatives.extendToMonths) }, today, free);
    expect(extended.status).toBe("comfortable");

    const started = analyzeGoal({ ...goal, saved: goal.saved + alternatives.startWith }, today, free);
    expect(started.status).toBe("comfortable");

    const reduced = analyzeGoal({ ...goal, target: alternatives.reduceTargetTo }, today, free);
    expect(reduced.ratio).toBeLessThanOrEqual(1);
  });

  it("has no alternatives when nothing is free", () => {
    const result = analyzeGoal({ target: 1000, saved: 0, targetDate: "2027-12-31" }, today, 0);
    expect(result.status).toBe("unrealistic");
    expect(result.alternatives).toBeNull();
  });

  it("handles done, overdue and due-today goals", () => {
    expect(analyzeGoal({ target: 1000, saved: 1000, targetDate: "2027-01-01" }, today, 10).status).toBe("completed");
    expect(analyzeGoal({ target: 1000, saved: 1500, targetDate: "2027-01-01" }, today, 10).remaining).toBe(0);

    const overdue = analyzeGoal({ target: 1000, saved: 0, targetDate: "2026-12-01" }, today, 500);
    expect(overdue).toMatchObject({ isOverdue: true, required: null, status: "unknown" });

    expect(analyzeGoal({ target: 1000, saved: 0, targetDate: "2026-12-06" }, today, 5000).required).toBe(1000);
  });

  it("handles very large amounts without drifting", () => {
    const result = analyzeGoal({ target: 10_000_000_000, saved: 0, targetDate: "2027-12-31" }, today, 1e9);
    expect(result.required).toBe(769230769.24);
  });

  it("copes with leap years and month ends", () => {
    expect(analyzeGoal({ target: 100, saved: 0, targetDate: "2028-02-29" }, { y: 2028, m: 0, d: 31 }).deposits).toBe(2);
    expect(analyzeGoal({ target: 100, saved: 0, targetDate: "2028-03-31" }, { y: 2028, m: 0, d: 31 }).deposits).toBe(3);
  });

  it("reads today from the local calendar", () => {
    expect(localDay(new Date(2026, 11, 6))).toEqual(today);
  });
});

describe("feasibilityOf", () => {
  it("never divides by zero", () => {
    expect(feasibilityOf({ remaining: 10, required: 5, free: 0 }).status).toBe("unrealistic");
    expect(feasibilityOf({ remaining: 10, required: 5, free: -3 }).status).toBe("unrealistic");
    expect(feasibilityOf({ remaining: 10, required: 5, free: null }).status).toBe("unknown");
  });

  it("uses the boundaries from the plan: half is comfortable, all is tight", () => {
    expect(feasibilityOf({ remaining: 1, required: 50, free: 100 }).status).toBe("comfortable");
    expect(feasibilityOf({ remaining: 1, required: 100, free: 100 }).status).toBe("tight");
    expect(feasibilityOf({ remaining: 1, required: 100.01, free: 100 }).status).toBe("unrealistic");
  });
});

describe("free money and plan health", () => {
  it("takes the other goals off the surplus", () => {
    expect(freeAfterOthers(240000, [54167.5, 101230.25])).toBe(84602.25);
    expect(freeAfterOthers(null, [1])).toBeNull();
  });

  it("rates all open goals together", () => {
    expect(planHealth(233461, 240000)).toMatchObject({ status: "tight", spare: 6539 });
    expect(planHealth(0, 240000).status).toBe("comfortable");
    expect(planHealth(100, null).status).toBe("unknown");
    expect(planHealth(100, -5).status).toBe("unrealistic");
  });
});
