// Shared Upstash Redis client, or null when no database is configured (local dev).
// Vercel's Upstash integration sets KV_REST_API_URL / KV_REST_API_TOKEN.

import { Redis } from "@upstash/redis";

let client;
export function redis() {
  if (client !== undefined) return client;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}
