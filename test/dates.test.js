import assert from "node:assert/strict";
import { test } from "node:test";
import { isoWeek, resolveDate, stockholmToday, weekdayIndex } from "../lib/dates.js";

test("iso week", () => {
  assert.equal(isoWeek("2026-12-02"), 49);
  assert.equal(isoWeek("2027-01-01"), 53); // Friday → last week of 2026
  assert.equal(isoWeek("2025-12-29"), 1);
});

test("weekday index is Monday-based", () => {
  assert.equal(weekdayIndex("2026-11-30"), 0);
  assert.equal(weekdayIndex("2026-12-06"), 6);
});

test("Stockholm date even late in UTC", () => {
  assert.equal(stockholmToday(new Date("2026-12-02T23:30:00Z")), "2026-12-03");
});

test("requested dates must be close to today", () => {
  const now = new Date("2026-12-02T10:00:00Z");
  assert.equal(resolveDate("2026-12-04", now), "2026-12-04");
  assert.equal(resolveDate("2030-01-01", now), "2026-12-02");
  assert.equal(resolveDate("garbage", now), "2026-12-02");
});
