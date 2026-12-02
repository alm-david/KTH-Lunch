// Shared protection for every endpoint that accepts input (busy reports,
// reviews, feedback).
//
// - Bodies must be small JSON objects sent with Content-Type: application/json.
//   A form on another site can't send that content type without a CORS
//   preflight, which this API never answers, so other sites can't post in a
//   visitor's name. A mismatched Origin header is refused as well.
// - Visitors are identified by salted hashes only (see clientId in busy.js).
//   Changing the user agent gives a new clientId, so the per-IP limits below
//   stop one machine from posting endlessly by rotating it.
// - Site-wide hourly caps bound database usage even under a spread-out attack.
// - Text is cleaned of control, bidi and zero-width characters and of piles of
//   combining marks. The page always inserts it with escaping (esc() in app.js).

import { createHash } from "node:crypto";
import { clientId } from "./busy.js";
import { BY_ID } from "./restaurants.js";
import { redis } from "./redis.js";

export const MAX_BODY_BYTES = 4096;

export class InputError extends Error {
  constructor(code, status = 400) {
    super(code);
    this.code = code; // the page translates these codes
    this.status = status;
  }
}

/** Parse a small JSON object body, refusing anything else. */
export async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? "")) throw new InputError("bad_request", 415);
  const origin = request.headers.get("origin");
  if (origin && !sameHost(origin, request.url)) throw new InputError("forbidden", 403);
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) throw new InputError("too_large", 413);
  const text = await request.text();
  if (Buffer.byteLength(text) > maxBytes) throw new InputError("too_large", 413);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new InputError("bad_request");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new InputError("bad_request");
  return body;
}

function sameHost(origin, url) {
  try {
    return new URL(origin).host === new URL(url).host;
  } catch {
    return false;
  }
}

/** Only real restaurant ids: plain `BY_ID[x]` would also accept "constructor" or "__proto__". */
export const isRestaurant = (id) => typeof id === "string" && Object.hasOwn(BY_ID, id);

/** {client: per browser, ipKey: per network address}. Both salted hashes; raw IPs are never kept. */
export function visitor(request) {
  const h = request.headers;
  // Vercel sets these from the connection. A client-sent value is not trusted
  // more than Vercel's own (x-vercel-forwarded-for, then x-real-ip).
  const ip = (h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "")
    .split(",")[0].trim() || "unknown";
  return { client: clientId(ip, h.get("user-agent") ?? ""), ipKey: clientId(ip, "") };
}

/** Remove invisible and disguising characters; keep line breaks. */
export function cleanText(text) {
  return String(text)
    .normalize("NFC")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F­؜᠎​-‏‪-‮⁠-⁩﻿￹-￻]/g, "")
    .replace(/(\p{M}{2})\p{M}+/gu, "$1") // "zalgo" text
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

// ------------------------------------------------------------ rate limits

const memory = new Map(); // key -> {count, until}

/**
 * Count one use of `key`; true while it stays within `max` per `seconds`.
 * Fixed windows: simple, and one Redis round trip.
 */
export async function withinLimit(key, max, seconds, now = Date.now()) {
  const db = redis();
  if (db) {
    const p = db.pipeline();
    p.incr(`lunch:limit:${key}`);
    p.expire(`lunch:limit:${key}`, seconds, "NX");
    const [count] = await p.exec();
    return count <= max;
  }
  const entry = memory.get(key);
  if (!entry || entry.until <= now) {
    memory.set(key, { count: 1, until: now + seconds * 1000 });
    return true;
  }
  entry.count++;
  return entry.count <= max;
}

/** Check limits in order; throws InputError("rate_limited" | "too_busy", 429) on the first one exceeded. */
export async function enforceLimits(limits) {
  for (const { key, max, seconds, code = "rate_limited" } of limits) {
    if (!(await withinLimit(key, max, seconds))) throw new InputError(code, 429);
  }
}

/** Hour bucket, so site-wide caps reset every hour. */
export const hourKey = (now = Date.now()) => Math.floor(now / 3600_000);

/** Short stable hash, used to keep keys free of user-chosen strings. */
export const shortHash = (s) => createHash("sha256").update(String(s)).digest("hex").slice(0, 16);

export const noStore = { "Cache-Control": "no-store" };

/** Turn an InputError into a JSON response; rethrow anything else. */
export function errorResponse(err) {
  if (!(err instanceof InputError)) throw err;
  return Response.json({ error: err.code }, { status: err.status, headers: noStore });
}
