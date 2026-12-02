// Star ratings and short reviews.
//
// Anyone can post 1–5 stars and an optional comment (max 280 characters),
// anonymously, once per place per day. Comments with links or abusive words are
// rejected. A comment is hidden for good after FLAG_LIMIT different visitors
// report it; the star rating still counts. Visitors are identified only by the
// same salted hash as busy reports (lib/busy.js), and it is never stored with
// the review.
//
// Redis layout (one or two commands per request):
//   lunch:ratings            hash  "<id>:sum" / "<id>:count"
//   lunch:reviews:<id>       list  newest first, JSON reviews, capped at MAX_STORED
//   lunch:review-flags       hash  review id -> number of reports
//   lunch:reviews-hidden     set   hidden review ids
//   lunch:review-lock:...    keys  one review per visitor per place per day,
//                                  one report per visitor per review

import { randomBytes } from "node:crypto";
import { redis } from "./redis.js";

export const MAX_TEXT = 280;
export const FLAG_LIMIT = 3;
export const REVIEW_COOLDOWN_SECONDS = 20 * 3600; // "once a day", forgiving about the clock
const MAX_STORED = 200;
const LIST_LENGTH = 30;

export class ReviewError extends Error {
  constructor(code, status = 400) {
    super(code);
    this.code = code; // the page translates these: invalid_stars, too_long, link, language, duplicate, ...
    this.status = status;
  }
}

// ------------------------------------------------------------ moderation

// Deliberately short: catches the obvious cases, and reports handle the rest.
// Case-insensitive. Extend as needed.
const BLOCKED = [
  "fuck", "shit", "cunt", "bitch", "whore", "slut", "dick", "cock", "asshole", "bastard",
  "nigger", "nigga", "faggot", "retard", "kike", "spic",
  "fitta", "kuk", "hora", "horunge", "jävla idiot", "cp-skadad", "neger", "blatte", "fjolla",
];
// Whole words plus a few inflections ("fucking", "horor"), so "Dickens" or "cocktail" pass.
const BLOCKED_RE = new RegExp(`(^|[^\\p{L}])(${BLOCKED.join("|")})(s|y|ing|ed|er|ar|or|en|na)?(?![\\p{L}])`, "iu");
const LINK_RE = /(https?:\/\/|www\.|\b[\w-]+\.(com|se|nu|net|org|io|ly|me|app|link|xyz|ru)\b|@\w{2,}\.)/i;

/** Clean and check a review. Returns {stars, text} or throws ReviewError. */
export function validateReview({ stars, text }) {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new ReviewError("invalid_stars");
  const clean = String(text ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, "") // control & bidi chars
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .trim();
  if (clean.length > MAX_TEXT) throw new ReviewError("too_long");
  if (LINK_RE.test(clean)) throw new ReviewError("link");
  if (BLOCKED_RE.test(clean)) throw new ReviewError("language");
  return { stars, text: clean };
}

// ------------------------------------------------------------- storage

export class RedisReviewStore {
  constructor(db) {
    this.db = db;
  }

  async add(restaurant, review, client) {
    const lock = `lunch:review-lock:${restaurant}:${client}`;
    if (!(await this.db.set(lock, 1, { nx: true, ex: REVIEW_COOLDOWN_SECONDS }))) throw new ReviewError("duplicate", 429);
    const p = this.db.pipeline();
    p.hincrby("lunch:ratings", `${restaurant}:sum`, review.stars);
    p.hincrby("lunch:ratings", `${restaurant}:count`, 1);
    if (review.text) {
      p.lpush(`lunch:reviews:${restaurant}`, JSON.stringify(review));
      p.ltrim(`lunch:reviews:${restaurant}`, 0, MAX_STORED - 1);
    }
    await p.exec();
  }

  async ratings() {
    return (await this.db.hgetall("lunch:ratings")) ?? {};
  }

  async list(restaurant) {
    const p = this.db.pipeline();
    p.lrange(`lunch:reviews:${restaurant}`, 0, LIST_LENGTH * 2);
    p.smembers("lunch:reviews-hidden");
    const [rows, hidden] = await p.exec();
    const hiddenSet = new Set(hidden ?? []);
    return (rows ?? [])
      .map((r) => (typeof r === "string" ? JSON.parse(r) : r))
      .filter((r) => !hiddenSet.has(r.id))
      .slice(0, LIST_LENGTH);
  }

  async flag(reviewId, client) {
    const lock = `lunch:review-lock:flag:${reviewId}:${client}`;
    if (!(await this.db.set(lock, 1, { nx: true, ex: 30 * 24 * 3600 }))) return; // already reported
    const count = await this.db.hincrby("lunch:review-flags", reviewId, 1);
    if (count >= FLAG_LIMIT) await this.db.sadd("lunch:reviews-hidden", reviewId);
  }
}

/** Same behaviour in memory, for local development and tests. */
export class MemoryReviewStore {
  constructor() {
    this.ratingsMap = {};
    this.reviews = {};
    this.locks = new Map();
    this.flags = {};
    this.hidden = new Set();
  }

  lock(key, seconds, now) {
    if ((this.locks.get(key) ?? 0) > now) return false;
    this.locks.set(key, now + seconds * 1000);
    return true;
  }

  async add(restaurant, review, client, now = Date.now()) {
    if (!this.lock(`${restaurant}:${client}`, REVIEW_COOLDOWN_SECONDS, now)) throw new ReviewError("duplicate", 429);
    this.ratingsMap[`${restaurant}:sum`] = (this.ratingsMap[`${restaurant}:sum`] ?? 0) + review.stars;
    this.ratingsMap[`${restaurant}:count`] = (this.ratingsMap[`${restaurant}:count`] ?? 0) + 1;
    if (review.text) (this.reviews[restaurant] ??= []).unshift(review);
  }

  async ratings() {
    return { ...this.ratingsMap };
  }

  async list(restaurant) {
    return (this.reviews[restaurant] ?? []).filter((r) => !this.hidden.has(r.id)).slice(0, LIST_LENGTH);
  }

  async flag(reviewId, client, now = Date.now()) {
    if (!this.lock(`flag:${reviewId}:${client}`, 30 * 24 * 3600, now)) return;
    this.flags[reviewId] = (this.flags[reviewId] ?? 0) + 1;
    if (this.flags[reviewId] >= FLAG_LIMIT) this.hidden.add(reviewId);
  }
}

let store;
export function getReviewStore() {
  store ??= redis() ? new RedisReviewStore(redis()) : new MemoryReviewStore();
  return store;
}

// ------------------------------------------------------------- helpers

export function newReview({ stars, text }, lang, now = Date.now()) {
  return { id: randomBytes(6).toString("hex"), stars, text, lang: lang === "sv" ? "sv" : "en", at: now };
}

/** {"nymble:sum": "12", "nymble:count": "3"} → {nymble: {avg: 4, count: 3}} */
export function summarizeRatings(raw, ids) {
  return Object.fromEntries(ids.map((id) => {
    const count = Number(raw[`${id}:count`] ?? 0);
    const sum = Number(raw[`${id}:sum`] ?? 0);
    return [id, { count, avg: count ? Math.round((sum / count) * 10) / 10 : null }];
  }));
}
