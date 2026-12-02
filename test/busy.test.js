import assert from "node:assert/strict";
import { test } from "node:test";
import { MemoryStore, RateLimited, summarize } from "../lib/busy.js";

const MIN = 60_000;

test("recent reports weigh more", () => {
  const now = 10_000_000;
  const s = summarize([{ at: now - 40 * MIN, level: 1 }, { at: now - MIN, level: 4 }, { at: now, level: 4 }], now);
  assert.equal(s.level, 4);
  assert.equal(s.count, 3);
  assert.equal(s.minutesAgo, 0);
});

test("reports older than the window are ignored", () => {
  assert.equal(summarize([{ at: 0, level: 3 }], 60 * MIN).level, null);
});

test("halfway rounds up", () => {
  const now = 10_000_000;
  assert.equal(summarize([{ at: now, level: 2 }, { at: now, level: 3 }], now).level, 3);
});

test("rate limit is per person and restaurant", async () => {
  const s = new MemoryStore();
  await s.add("nymble", 2, "a", 1_000_000);
  await assert.rejects(s.add("nymble", 3, "a", 1_030_000), RateLimited);
  await s.add("brazilia", 3, "a", 1_030_000);
  await s.add("nymble", 3, "a", 1_000_000 + 121_000);
});
