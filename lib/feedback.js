// Suggestions and problem reports from visitors.
//
// Private: they are never shown on the site. The maintainer reads them with
// `npm run feedback` or in the Upstash console. Nothing that identifies the
// sender is stored (no IP, no hash), only what they typed.
//
// Redis: lunch:feedback  list, newest first, JSON entries, capped at MAX_STORED.

import { randomBytes } from "node:crypto";
import { cleanText, InputError } from "./guard.js";
import { redis } from "./redis.js";

export const KINDS = ["suggestion", "wrong_info", "bug", "other"];
export const MIN_TEXT = 5;
export const MAX_TEXT = 1000;
const MAX_STORED = 500;
const KEY = "lunch:feedback";

/** Check and clean a submission. Returns {kind, text} or throws InputError. */
export function validateFeedback({ kind, text }) {
  if (typeof kind !== "string" || !KINDS.includes(kind)) throw new InputError("invalid_kind");
  if (typeof text !== "string") throw new InputError("bad_request");
  const clean = cleanText(text);
  if (clean.length < MIN_TEXT) throw new InputError("too_short");
  if (clean.length > MAX_TEXT) throw new InputError("too_long");
  return { kind, text: clean };
}

export function newFeedback({ kind, text }, lang, now = Date.now()) {
  return { id: randomBytes(6).toString("hex"), kind, text, lang: lang === "sv" ? "sv" : "en", at: now };
}

export class RedisFeedbackStore {
  constructor(db) {
    this.db = db;
  }

  async add(entry) {
    const p = this.db.pipeline();
    p.lpush(KEY, JSON.stringify(entry));
    p.ltrim(KEY, 0, MAX_STORED - 1);
    await p.exec();
  }

  async list(n = MAX_STORED) {
    return ((await this.db.lrange(KEY, 0, n - 1)) ?? []).map((r) => (typeof r === "string" ? JSON.parse(r) : r));
  }
}

export class MemoryFeedbackStore {
  constructor() {
    this.entries = [];
  }

  async add(entry) {
    this.entries.unshift(entry);
    this.entries.length = Math.min(this.entries.length, MAX_STORED);
  }

  async list(n = MAX_STORED) {
    return this.entries.slice(0, n);
  }
}

let store;
export function getFeedbackStore() {
  store ??= redis() ? new RedisFeedbackStore(redis()) : new MemoryFeedbackStore();
  return store;
}
