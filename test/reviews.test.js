import assert from "node:assert/strict";
import { test } from "node:test";
import { FLAG_LIMIT, MemoryReviewStore, newReview, summarizeRatings, validateReview } from "../lib/reviews.js";

test("valid reviews are cleaned", () => {
  assert.deepEqual(validateReview({ stars: 4, text: "  Bra   falafel!\n\n\n\nLång kö dock. " }), { stars: 4, text: "Bra falafel!\n\nLång kö dock." });
  assert.deepEqual(validateReview({ stars: 5 }), { stars: 5, text: "" }); // stars only is fine
  // bidi overrides could be used to disguise text
  assert.equal(validateReview({ stars: 3, text: "ok‮text" }).text, "oktext");
});

test("bad reviews are rejected with a code", () => {
  const code = (r) => { try { validateReview(r); return null; } catch (e) { return e.code; } };
  assert.equal(code({ stars: 0, text: "" }), "invalid_stars");
  assert.equal(code({ stars: 4.5, text: "" }), "invalid_stars");
  assert.equal(code({ stars: "5", text: "" }), "invalid_stars");
  assert.equal(code({ stars: 3, text: "x".repeat(281) }), "too_long");
  assert.equal(code({ stars: 3, text: "Billigare på www.example.com" }), "link");
  assert.equal(code({ stars: 3, text: "see https://x.y" }), "link");
  assert.equal(code({ stars: 1, text: "Fucking awful" }), "language");
  assert.equal(code({ stars: 1, text: "Vilken KUK" }), "language");
  // words that merely contain a blocked word are fine
  assert.equal(code({ stars: 4, text: "Scunthorpe-style cocktail sauce, Dickens would approve" }), null);
  assert.equal(code({ stars: 4, text: "Kukumbersallad var god" }), null);
});

test("one review per visitor per place per day; flags hide after the limit", async () => {
  const store = new MemoryReviewStore();
  const now = Date.parse("2026-12-02T11:00:00Z");
  const a = newReview({ stars: 5, text: "Toppen" }, "sv", now);
  await store.add("nymble", a, "visitor1", now);
  await assert.rejects(store.add("nymble", newReview({ stars: 1, text: "" }, "en"), "visitor1", now + 60_000), (e) => e.code === "duplicate");
  await store.add("taste", newReview({ stars: 2, text: "" }, "en"), "visitor1", now); // other place is fine
  await store.add("nymble", newReview({ stars: 3, text: "" }, "en", now), "visitor2", now);
  await store.add("nymble", newReview({ stars: 4, text: "Nästa dag" }, "sv", now), "visitor1", now + 21 * 3600_000);

  const ratings = summarizeRatings(await store.ratings(), ["nymble", "taste", "oktav"]);
  assert.deepEqual(ratings, { nymble: { count: 3, avg: 4 }, taste: { count: 1, avg: 2 }, oktav: { count: 0, avg: null } });
  assert.deepEqual((await store.list("nymble")).map((r) => r.text), ["Nästa dag", "Toppen"]); // stars-only not listed

  for (let i = 0; i < FLAG_LIMIT - 1; i++) await store.flag(a.id, `flagger${i}`, now);
  await store.flag(a.id, "flagger0", now); // the same person twice counts once
  assert.equal((await store.list("nymble")).length, 2);
  await store.flag(a.id, "flagger-last", now);
  assert.deepEqual((await store.list("nymble")).map((r) => r.text), ["Nästa dag"]);
});
