import { test } from "node:test";
import assert from "node:assert/strict";
import { monthKey, previousMonthKey, safeTimezone } from "../src/utils/period.js";

test("month boundaries follow the user's timezone", () => {
  // 23:30 UTC on 30 November is already December in Lagos.
  const instant = "2026-11-30T23:30:00.000Z";
  assert.equal(monthKey(instant, "Africa/Lagos"), "2026-12");
  assert.equal(monthKey(instant, "America/New_York"), "2026-11");
});

test("date-only entries stay in their calendar month everywhere", () => {
  assert.equal(monthKey("2026-12-01", "America/New_York"), "2026-12");
});

test("previous month rolls over the year", () => {
  assert.equal(previousMonthKey("2026-01"), "2025-12");
  assert.equal(previousMonthKey("2026-03"), "2026-02");
});

test("unknown timezones fall back", () => {
  assert.equal(safeTimezone("Not/AZone"), "Africa/Lagos");
});
