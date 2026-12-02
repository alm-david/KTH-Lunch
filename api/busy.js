// GET  /api/busy                                  → busy level for every restaurant
// POST /api/busy {"restaurant": "nymble", "level": 1-4} → submit a report

import { clientId, getStore, LEVELS, RateLimited, summarize } from "../lib/busy.js";
import { BY_ID, RESTAURANTS } from "../lib/restaurants.js";

const IDS = RESTAURANTS.map((r) => r.id);

async function summaries(ids) {
  const now = Date.now();
  const reports = await getStore().reports(ids, now);
  return Object.fromEntries(ids.map((id) => [id, summarize(reports[id], now)]));
}

export async function GET() {
  return Response.json(await summaries(IDS), {
    // A few seconds of CDN caching keeps Redis usage tiny even with many visitors polling.
    headers: { "Cache-Control": "public, max-age=0, s-maxage=10, stale-while-revalidate=20" },
  });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const { restaurant, level } = body ?? {};
  const noStore = { headers: { "Cache-Control": "no-store" } };
  if (!BY_ID[restaurant]) return Response.json({ error: "Unknown restaurant." }, { status: 400, ...noStore });
  if (!Number.isInteger(level) || !LEVELS[level]) {
    return Response.json({ error: "Level must be 1–4." }, { status: 400, ...noStore });
  }

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()
    || request.headers.get("x-real-ip") || "unknown";
  const client = clientId(ip, request.headers.get("user-agent") ?? "");

  try {
    await getStore().add(restaurant, level, client);
  } catch (err) {
    if (!(err instanceof RateLimited)) throw err;
    return Response.json({
      error: `Thanks! You can report ${BY_ID[restaurant].short} again in a couple of minutes.`,
      retryAfter: err.retryAfter,
      busy: (await summaries([restaurant]))[restaurant],
    }, { status: 429, ...noStore });
  }
  return Response.json({ ok: true, busy: (await summaries([restaurant]))[restaurant] }, noStore);
}
