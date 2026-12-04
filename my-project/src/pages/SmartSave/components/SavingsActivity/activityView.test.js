import { describe, expect, it } from "vitest";
import { dayLabel, describeActivity, groupByDay, readFilters } from "./activityView.js";

const now = new Date(2026, 11, 4, 12);

describe("savings activity view rules", () => {
  it("labels days relative to now, across a month boundary", () => {
    expect(dayLabel(new Date(2026, 11, 4, 0, 1), now)).toBe("Today");
    expect(dayLabel(new Date(2026, 10, 30, 23), new Date(2026, 11, 1, 1))).toBe("Yesterday");
    expect(dayLabel("not a date", now)).toBe("Date unknown");
  });

  it("groups consecutive items by day", () => {
    const items = [4, 4, 3].map((day, id) => ({ id, occurredAt: new Date(2026, 11, day, 9) }));

    expect(groupByDay(items, now).map((group) => [group.label, group.items.length])).toEqual([
      ["Today", 2],
      ["Yesterday", 1],
    ]);
  });

  it("describes saved and unsuccessful money differently", () => {
    expect(describeActivity({ status: "completed", goal: { name: "Laptop" } })).toMatchObject({
      title: "Saved to Laptop",
      isSaved: true,
      isVoid: false,
    });
    expect(describeActivity({ status: "failed", goal: null })).toMatchObject({
      title: "Failed save to a deleted goal",
      isVoid: true,
    });
  });

  it("ignores unusable filters from the address bar", () => {
    expect(readFilters(new URLSearchParams("view=nope&page=-2"))).toEqual({ view: "all", page: 1 });
    expect(readFilters(new URLSearchParams("view=pending&page=3"))).toEqual({ view: "pending", page: 3 });
  });
});
