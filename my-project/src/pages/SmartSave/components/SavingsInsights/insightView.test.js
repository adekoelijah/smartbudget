import { describe, expect, it } from "vitest";
import { VIEWS, clampPercent, formatDay, inView, nextStep, readView, summarizeStandings } from "./insightView.js";

const goal = (standing, status = "active") => ({ standing, goal: { id: "a1", name: "New car", status } });

describe("savings insight view", () => {
  it("falls back to all goals for an unknown filter", () => {
    expect(readView(new URLSearchParams("view=nope")).id).toBe("all");
    expect(readView(new URLSearchParams("view=attention")).id).toBe("attention");
  });

  it("groups at-risk goals with the ones needing attention", () => {
    const goals = [goal("at_risk"), goal("attention"), goal("on_track"), goal("completed")];

    expect(inView(goals, VIEWS[1])).toHaveLength(2);
    expect(summarizeStandings(goals)).toEqual({ attention: 2, onTrack: 1, reached: 1, headline: "2 goals need your attention" });
  });

  it("words the headline for one, none and all reached", () => {
    expect(summarizeStandings([goal("at_risk")]).headline).toBe("1 goal needs your attention");
    expect(summarizeStandings([goal("on_track"), goal("completed")]).headline).toBe("Your goals are on track");
    expect(summarizeStandings([goal("completed")]).headline).toBe("You have reached every goal");
  });

  it("sends only unfinished active goals to the forecast", () => {
    expect(nextStep(goal("attention")).to).toBe("/app/smart-save/forecast?goal=a1");
    expect(nextStep(goal("attention", "paused")).to).toBe("/app/smart-save/goals?q=New%20car");
    expect(nextStep(goal("completed")).label).toBe("View goal");
  });

  it("keeps calendar days and percentages safe", () => {
    expect(formatDay("2026-12-31")).toBe("31 Dec 2026");
    expect(formatDay(null)).toBe("");
    expect(clampPercent(140)).toBe(100);
    expect(clampPercent(undefined)).toBe(0);
  });
});
