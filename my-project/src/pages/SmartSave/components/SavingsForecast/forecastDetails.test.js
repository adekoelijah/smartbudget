import { describe, expect, it } from "vitest";

import { daysAfterTarget, describeDays, describeFinish, describeVsTarget, milestones, sliderMax, statusCounts, targetOutlook } from "./forecastDetails";
import { forecastGoal, projectionPoints } from "./forecast";

const today = { y: 2026, m: 11, d: 4 };
const goal = (extra = {}) => ({ currency: "NGN", saved: 0, target: 100, targetDate: "2027-02-04T00:00:00.000Z", planAmount: 0, ...extra });

describe("targetOutlook", () => {
  it("shows how far the target date balance is from the target", () => {
    // deposits on 4 Dec, 4 Jan and 4 Feb
    expect(targetOutlook(goal(), 30, today)).toEqual({ deposits: 3, projected: 90, difference: -10, isShort: true });
    expect(targetOutlook(goal({ saved: 10 }), 50, today)).toMatchObject({ projected: 160, difference: 60, isShort: false });
  });

  it("does not drift on awkward decimals", () => {
    expect(targetOutlook(goal({ saved: 0.1 }), 0.2, today).projected).toBe(0.7);
  });

  it("has nothing to deposit once the date has passed", () => {
    expect(targetOutlook(goal({ targetDate: "2026-12-01" }), 50, today)).toMatchObject({ deposits: 0, projected: 0, isShort: true });
  });
});

describe("milestones", () => {
  it("dates each quarter, counting the first deposit as today", () => {
    const list = milestones(goal({ target: 400 }), 100, today);

    expect(list.map((item) => item.percent)).toEqual([25, 50, 75, 100]);
    expect(list[0].day).toEqual({ y: 2026, m: 11, d: 4 });
    expect(list[3].day).toEqual({ y: 2027, m: 2, d: 4 });
  });

  it("marks quarters already saved and ends at the finish date", () => {
    const list = milestones(goal({ target: 400, saved: 250 }), 100, today);
    const finish = forecastGoal(goal({ target: 400, saved: 250 }), 100, today).finishDay;

    expect(list.map((item) => item.reached)).toEqual([true, true, false, false]);
    expect(list[3].day).toEqual(finish);
  });

  it("has no dates when nothing is saved each month, or it would take over 50 years", () => {
    expect(milestones(goal(), 0, today).every((item) => item.day === null)).toBe(true);
    expect(milestones(goal({ target: 1e9 }), 1, today)[3].day).toBeNull();
  });
});

describe("comparison with the target date", () => {
  it("counts days and words them", () => {
    const late = { finishDay: { y: 2027, m: 2, d: 4 }, targetDay: { y: 2027, m: 1, d: 4 } };

    expect(daysAfterTarget(late)).toBe(28);
    expect(describeVsTarget(late)).toBe("4 weeks after your target date");
    expect(describeVsTarget({ finishDay: { y: 2027, m: 1, d: 4 }, targetDay: { y: 2027, m: 1, d: 4 } })).toBe("On your target date");
    expect(describeVsTarget({ finishDay: { y: 2027, m: 0, d: 4 }, targetDay: { y: 2027, m: 1, d: 4 } })).toBe("4 weeks before your target date");
    expect(describeVsTarget({ finishDay: null, targetDay: { y: 2027, m: 1, d: 4 } })).toBeNull();
  });

  it("uses days, weeks or months by size", () => {
    expect([1, 5, 20, 59, 61, 400].map(describeDays)).toEqual(["1 day", "5 days", "3 weeks", "8 weeks", "2 months", "13 months"]);
  });
});

describe("slider and chart", () => {
  it("reaches at least twice what is needed, in whole thousands", () => {
    expect(sliderMax(24999.67, 0)).toBe(50000);
    expect(sliderMax(null, 0)).toBe(10000);
    expect(sliderMax(100, 30000)).toBe(60000);
  });

  it("marks the last deposit before the target date on the chart", () => {
    const points = projectionPoints(goal({ target: 1000 }), 5, today);
    const marked = points.filter((point) => point.isTarget);

    expect(marked).toHaveLength(1);
    expect(marked[0].count).toBe(3);
    expect(points.map((point) => point.count)).toEqual([...points.map((point) => point.count)].sort((a, b) => a - b));
  });
});

describe("statusCounts", () => {
  it("counts goals by status at their starting amount", () => {
    const counts = statusCounts([goal({ planAmount: 40 }), goal({ planAmount: 10 }), goal({ saved: 100 })], today);
    expect(counts).toEqual({ on_track: 1, behind: 1, complete: 1 });
  });
});

describe("describeFinish", () => {
  it("says when, or why not", () => {
    expect(describeFinish({ status: "complete" })).toBe("Reached");
    expect(describeFinish({ status: "behind", finishDay: { y: 2027, m: 1, d: 4 } })).toBe("4 Feb 2027");
    expect(describeFinish({ status: "no_pace", finishDay: null, months: null })).toBe("—");
    expect(describeFinish({ status: "behind", finishDay: null, months: 900 })).toBe("Over 50 years");
  });
});
