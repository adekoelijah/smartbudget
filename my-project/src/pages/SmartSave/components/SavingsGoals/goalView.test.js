import { describe, expect, it } from "vitest";
import {
  describeTimeRemaining,
  formatTargetDate,
  getDaysRemaining,
  getGoalActions,
  groupGoals,
  summarizeGoals,
} from "./goalView.js";

const goal = (overrides) => ({
  currency: "NGN",
  status: "active",
  targetAmount: 0,
  currentAmount: 0,
  progress: 0,
  ...overrides,
});

describe("savings goal view rules", () => {
  it("offers only actions the API accepts", () => {
    expect(getGoalActions("active")).toMatchObject({ canDelete: false, canPause: true });
    expect(getGoalActions("paused")).toMatchObject({ canDelete: true, canResume: true });
    expect(getGoalActions("completed")).toMatchObject({ canEdit: false, canDelete: true });
  });

  it("counts calendar days to the target date", () => {
    const now = new Date(2026, 11, 3, 23, 30);

    expect(getDaysRemaining("2026-12-03T00:00:00.000Z", now)).toBe(0);
    expect(getDaysRemaining("2026-12-04T00:00:00.000Z", now)).toBe(1);
    expect(getDaysRemaining("2026-12-02T00:00:00.000Z", now)).toBe(-1);
    expect(getDaysRemaining("not a date", now)).toBeNull();
    expect(describeTimeRemaining(-1)).toBe("1 day overdue");
    expect(describeTimeRemaining(5)).toBe("5 days");
  });

  it("formats the stored calendar day", () => {
    expect(formatTargetDate("2027-01-01T00:00:00.000Z")).toContain("2027");
    expect(formatTargetDate(null)).toBe("No target date");
  });

  it("totals without floating point drift", () => {
    const summary = summarizeGoals([
      goal({ targetAmount: 0.1, currentAmount: 0.1, progress: 100, status: "completed" }),
      goal({ targetAmount: 0.2, currentAmount: 0.2, progress: 50 }),
    ]);

    expect(summary).toMatchObject({ totalTarget: 0.3, totalSaved: 0.3, averageProgress: 75, active: 1, completed: 1 });
  });

  it("groups goals by status and drops empty groups", () => {
    const groups = groupGoals([
      goal({ status: "expired" }),
      goal({ status: "active" }),
      goal({ status: "cancelled" }),
    ]);

    expect(groups.map((group) => [group.key, group.goals.length])).toEqual([
      ["active", 1],
      ["closed", 2],
    ]);
  });

  it("measures overall progress against the combined target", () => {
    const summary = summarizeGoals([
      goal({ targetAmount: 900, currentAmount: 0, remainingAmount: 900 }),
      goal({ targetAmount: 100, currentAmount: 100, remainingAmount: 0, progress: 100 }),
    ]);

    expect(summary).toMatchObject({ overallProgress: 10, averageProgress: 50, totalRemaining: 900 });
  });

  it("leaves cancelled and expired goals out of the totals", () => {
    const summary = summarizeGoals([
      goal({ targetAmount: 100, currentAmount: 40, remainingAmount: 60 }),
      goal({ targetAmount: 500, remainingAmount: 500, status: "cancelled" }),
      goal({ targetAmount: 900, remainingAmount: 900, status: "expired", currency: "USD" }),
    ]);

    expect(summary).toMatchObject({
      total: 1,
      excluded: 2,
      isMixedCurrency: false,
      totalTarget: 100,
      totalSaved: 40,
      totalRemaining: 60,
    });
  });

  it("does not add up different currencies", () => {
    const summary = summarizeGoals([goal(), goal({ currency: "USD" })]);

    expect(summary).toMatchObject({ isMixedCurrency: true, totalTarget: null, totalSaved: null });
  });
});
