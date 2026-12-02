import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanText, isRestaurant, readJson, visitor, withinLimit } from "../lib/guard.js";
import { validateFeedback } from "../lib/feedback.js";
import { validateReview } from "../lib/reviews.js";
import { POST as postFeedback } from "../api/feedback.js";
import { POST as postReview } from "../api/reviews.js";
import { POST as postBusy } from "../api/busy.js";

const req = (body, headers = {}, url = "https://kth-lunch.vercel.app/api/reviews") => new Request(url, {
  method: "POST",
  headers: { "content-type": "application/json", "x-real-ip": "10.0.0.1", "user-agent": "test", ...headers },
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const codeOf = async (p) => { try { await p; return null; } catch (e) { return e.code; } };

test("only small JSON objects from this site are accepted", async () => {
  assert.deepEqual(await readJson(req({ a: 1 })), { a: 1 });
  assert.deepEqual(await readJson(req({ a: 1 }, { origin: "https://kth-lunch.vercel.app" })), { a: 1 });
  // a form on another site (text/plain avoids a CORS preflight) or a foreign Origin
  assert.equal(await codeOf(readJson(req({ a: 1 }, { "content-type": "text/plain" }))), "bad_request");
  assert.equal(await codeOf(readJson(req({ a: 1 }, { origin: "https://evil.example" }))), "forbidden");
  assert.equal(await codeOf(readJson(req({ t: "x".repeat(5000) }))), "too_large");
  for (const bad of ["[1,2]", "null", "\"text\"", "{not json"]) assert.equal(await codeOf(readJson(req(bad))), "bad_request", bad);
});

test("restaurant ids must be real, not inherited object keys", () => {
  assert.ok(isRestaurant("nymble"));
  for (const id of ["constructor", "__proto__", "toString", "hasOwnProperty", "", null, 5, ["nymble"], { toString: () => "nymble" }]) {
    assert.equal(isRestaurant(id), false, String(id));
  }
});

test("text is stripped of invisible and disguising characters", () => {
  assert.equal(cleanText("a‮b​c⁦d﻿e\u0007f"), "abcdef");
  assert.equal(cleanText("x̀́̂̃̄y"), "x̀́y".normalize("NFC")); // zalgo
  assert.equal(cleanText("a\r\n\r\n\r\n\r\nb"), "a\n\nb");
  // HTML is kept as text: the page escapes it when showing it
  assert.equal(cleanText("<img src=x onerror=alert(1)>"), "<img src=x onerror=alert(1)>");
});

test("non-string fields are refused, not coerced", () => {
  const code = (f) => { try { f(); return null; } catch (e) { return e.code; } };
  assert.equal(code(() => validateReview({ stars: 4, text: { toString: () => "hi" } })), "bad_request");
  assert.equal(code(() => validateReview({ stars: 4, text: ["a"] })), "bad_request");
  assert.equal(code(() => validateFeedback({ kind: "bug", text: 123 })), "bad_request");
  assert.equal(code(() => validateFeedback({ kind: "__proto__", text: "hello there" })), "invalid_kind");
  assert.equal(code(() => validateFeedback({ kind: "bug", text: " ​​ " })), "too_short");
  assert.equal(code(() => validateFeedback({ kind: "bug", text: "y".repeat(1001) })), "too_long");
  assert.deepEqual(validateFeedback({ kind: "wrong_info", text: "  Nymble closes 15:00 on Fridays  " }), { kind: "wrong_info", text: "Nymble closes 15:00 on Fridays" });
});

test("the visitor hash ignores spoofable headers in favour of Vercel's", () => {
  const a = visitor(req({}, { "x-vercel-forwarded-for": "1.2.3.4", "x-forwarded-for": "9.9.9.9" }));
  const b = visitor(req({}, { "x-vercel-forwarded-for": "1.2.3.4", "x-forwarded-for": "8.8.8.8" }));
  assert.equal(a.ipKey, b.ipKey);
  const c = visitor(req({}, { "x-vercel-forwarded-for": "1.2.3.4", "user-agent": "other" }));
  assert.equal(a.ipKey, c.ipKey); // same network, different browser
  assert.notEqual(a.client, c.client);
});

test("rate limits count per key and reset after the window", async () => {
  const now = 1_000_000;
  for (let i = 0; i < 3; i++) assert.ok(await withinLimit("t:x", 3, 60, now));
  assert.equal(await withinLimit("t:x", 3, 60, now), false);
  assert.ok(await withinLimit("t:y", 3, 60, now));
  assert.ok(await withinLimit("t:x", 3, 60, now + 61_000));
});

test("endpoints: rotating user agents can't stuff ratings; bad input gets a code", async () => {
  const ip = { "x-vercel-forwarded-for": "5.5.5.5" };
  const statuses = [];
  for (let i = 0; i < 12; i++) {
    const res = await postReview(req({ restaurant: "oktav", stars: 5, text: "", lang: "en" }, { ...ip, "user-agent": `bot ${i}` }));
    statuses.push(res.status);
  }
  assert.equal(statuses.filter((s) => s === 200).length, 8);
  assert.equal((await (await postReview(req({ restaurant: "oktav", stars: 5 }, { ...ip, "user-agent": "bot 99" }))).json()).error, "rate_limited");

  const r = await postReview(req({ restaurant: "constructor", stars: 5 }));
  assert.equal(r.status, 400);
  assert.equal((await postBusy(req({ restaurant: "nymble", level: "__proto__" }))).status, 400);
  assert.equal((await postBusy(req({ restaurant: "toString", level: 2 }))).status, 400);
  assert.equal((await postBusy(req({ restaurant: "nymble", level: 2 }, { "content-type": "text/plain" }))).status, 415);

  const fb = (body, h = {}) => postFeedback(req(body, { "x-vercel-forwarded-for": "7.7.7.7", ...h }, "https://kth-lunch.vercel.app/api/feedback"));
  assert.equal((await fb({ kind: "bug", text: "The map doesn't load" })).status, 200);
  assert.equal((await fb({ kind: "bug", text: "spam", website: "http://spam" })).status, 200); // honeypot: silently dropped
  for (let i = 0; i < 4; i++) await fb({ kind: "other", text: `message number ${i}` }, { "user-agent": `ua${i}` });
  assert.equal((await (await fb({ kind: "other", text: "one too many" })).json()).error, "rate_limited");
});
