// GET  /api/busy                                  → busy level for every restaurant
// POST /api/busy {"restaurant": "nymble", "level": 1-4} → submit a report

import { getStore, LEVELS, RateLimited, summarize } from "../lib/busy.js";
import { errorResponse, enforceLimits, InputError, isRestaurant, readJson, visitor } from "../lib/guard.js";
import { RESTAURANTS } from "../lib/restaurants.js";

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
  const noStore = { headers: { "Cache-Control": "no-store" } };
  let body;
  try {
    body = await readJson(request, 512);
    if (!isRestaurant(body.restaurant)) throw new InputError("unknown_restaurant");
    if (!Number.isInteger(body.level) || !Object.hasOwn(LEVELS, body.level)) throw new InputError("invalid_level");
  } catch (err) {
    return errorResponse(err);
  }
  const { restaurant, level } = body;
  const { client, ipKey } = visitor(request);

  try {
    // One report per browser per place every 2 minutes (in the store), and a
    // per-network cap so rotating user agents can't flood one place.
    await enforceLimits([{ key: `busy:ip:${ipKey}`, max: 40, seconds: 600 }]);
    await getStore().add(restaurant, level, client);
  } catch (err) {
    if (err instanceof InputError) return errorResponse(err);
    if (!(err instanceof RateLimited)) throw err;
    return Response.json({
      error: "cooldown",
      retryAfter: err.retryAfter,
      busy: (await summaries([restaurant]))[restaurant],
    }, { status: 429, ...noStore });
  }
  return Response.json({ ok: true, busy: (await summaries([restaurant]))[restaurant] }, noStore);
}
