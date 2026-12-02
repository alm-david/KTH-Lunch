// Crowd-sourced "how busy is it" reports.
//
// Storage: Upstash Redis (free tier, added through the Vercel Marketplace),
// found via KV_REST_API_URL/KV_REST_API_TOKEN or UPSTASH_REDIS_REST_URL/TOKEN.
// Without those (local dev) reports are kept in memory.
//
// Each restaurant has a sorted set of reports scored by timestamp. The summary
// looks at the last WINDOW_MINUTES and weights newer reports more.

import { createHash } from "node:crypto";
import { redis } from "./redis.js";

export const LEVELS = { 1: "Quiet", 2: "Some queue", 3: "Busy", 4: "Packed" };
export const WINDOW_MINUTES = 45;
export const HALF_LIFE_MINUTES = 10;
export const COOLDOWN_SECONDS = 120; // one report per person per restaurant per 2 min

export class RateLimited extends Error {
  constructor(retryAfter) {
    super(`retry after ${retryAfter}s`);
    this.retryAfter = retryAfter;
  }
}

/** Anonymous, salted fingerprint of a visitor. Raw IPs are never stored. */
export function clientId(ip, userAgent) {
  const salt = process.env.SECRET_KEY || "kth-lunch-default-salt";
  return createHash("sha256").update(`${salt}|${ip}|${userAgent}`).digest("hex").slice(0, 24);
}

/** Turn [{level, at}] into what the UI shows. Pure, so it's easy to test. */
export function summarize(reports, now = Date.now()) {
  const recent = reports.filter((r) => now - r.at <= WINDOW_MINUTES * 60_000);
  if (!recent.length) return { level: null, label: "No recent reports", count: 0, minutesAgo: null };
  let total = 0;
  let weights = 0;
  for (const r of recent) {
    const w = 0.5 ** ((now - r.at) / 60_000 / HALF_LIFE_MINUTES);
    total += r.level * w;
    weights += w;
  }
  const score = total / weights;
  const level = Math.min(4, Math.max(1, Math.floor(score + 0.5)));
  const newest = Math.max(...recent.map((r) => r.at));
  return {
    level,
    score: Math.round(score * 100) / 100,
    label: LEVELS[level],
    count: recent.length,
    minutesAgo: Math.floor((now - newest) / 60_000),
  };
}

// ------------------------------------------------------------- stores

export class RedisStore {
  kind = "redis";
  constructor(redis) {
    this.redis = redis;
  }

  async add(restaurant, level, client, now = Date.now()) {
    const lockKey = `lunch:rl:${restaurant}:${client}`;
    const ok = await this.redis.set(lockKey, 1, { nx: true, ex: COOLDOWN_SECONDS });
    if (!ok) throw new RateLimited(Math.max(1, await this.redis.ttl(lockKey)));
    // One sorted set for all restaurants, so reading every busy level is one command.
    const key = "lunch:busy";
    const p = this.redis.pipeline();
    p.zadd(key, { score: now, member: `${now}:${level}:${client}:${restaurant}` });
    p.zremrangebyscore(key, 0, now - WINDOW_MINUTES * 60_000);
    p.expire(key, 2 * 3600);
    await p.exec();
  }

  async reports(ids, now = Date.now()) {
    const rows = await this.redis.zrange("lunch:busy", now - WINDOW_MINUTES * 60_000, "+inf", { byScore: true });
    const out = Object.fromEntries(ids.map((id) => [id, []]));
    for (const member of rows ?? []) {
      const r = parseMember(member);
      out[r.restaurant]?.push(r);
    }
    return out;
  }
}

/** "at:level:client:restaurant" → {at, level, restaurant} */
export function parseMember(member) {
  const [at, level, , restaurant] = String(member).split(":");
  return { at: Number(at), level: Number(level), restaurant };
}

export class MemoryStore {
  kind = "memory";
  constructor() {
    this.data = new Map(); // restaurant -> [{at, level, client}]
  }

  async add(restaurant, level, client, now = Date.now()) {
    const list = this.data.get(restaurant) ?? [];
    const mine = list.filter((r) => r.client === client).map((r) => r.at);
    const last = mine.length ? Math.max(...mine) : 0;
    if (now - last < COOLDOWN_SECONDS * 1000) {
      throw new RateLimited(Math.ceil((COOLDOWN_SECONDS * 1000 - (now - last)) / 1000));
    }
    list.push({ at: now, level, client });
    this.data.set(restaurant, list.filter((r) => now - r.at <= WINDOW_MINUTES * 60_000));
  }

  async reports(ids) {
    return Object.fromEntries(ids.map((id) => [id, this.data.get(id) ?? []]));
  }
}

let store;
export function getStore() {
  if (store) return store;
  if (redis()) {
    store = new RedisStore(redis());
  } else {
    console.warn("No Redis configured: busy reports are kept in memory only (fine for local dev).");
    store = new MemoryStore();
  }
  return store;
}
