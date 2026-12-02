// GET  /api/reviews                         → {id: {avg, count}} for every place
// GET  /api/reviews?restaurant=nymble       → latest visible reviews for one place
// POST /api/reviews {restaurant, stars, text, lang}     → add a rating / review
// POST /api/reviews {action: "flag", restaurant, id}    → report a review
//
// Input checks and rate limits: see lib/guard.js.

import { enforceLimits, errorResponse, hourKey, InputError, isRestaurant, noStore, readJson, visitor } from "../lib/guard.js";
import { RESTAURANTS } from "../lib/restaurants.js";
import { getReviewStore, newReview, summarizeRatings, validateReview } from "../lib/reviews.js";

const IDS = RESTAURANTS.map((r) => r.id);

export async function GET(request) {
  const restaurant = new URL(request.url).searchParams.get("restaurant");
  const store = getReviewStore();
  if (restaurant !== null) {
    if (!isRestaurant(restaurant)) return Response.json({ error: "unknown_restaurant" }, { status: 400, headers: noStore });
    return Response.json(await store.list(restaurant), {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=20, stale-while-revalidate=60" },
    });
  }
  return Response.json(summarizeRatings(await store.ratings(), IDS), {
    headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" },
  });
}

export async function POST(request) {
  try {
    const body = await readJson(request);
    const { restaurant } = body;
    if (!isRestaurant(restaurant)) throw new InputError("unknown_restaurant");
    const { client, ipKey } = visitor(request);
    const store = getReviewStore();

    if (body.action === "flag") {
      if (typeof body.id !== "string" || !/^[a-f0-9]{12}$/.test(body.id)) throw new InputError("invalid_id");
      await enforceLimits([{ key: `flag:ip:${ipKey}`, max: 20, seconds: 3600 }]);
      await store.flag(body.id, ipKey);
      return Response.json({ ok: true }, { headers: noStore });
    }

    const review = newReview(validateReview({ stars: body.stars, text: body.text }), body.lang);
    // The per-browser lock in the store allows one review per place a day. These
    // per-network limits stop one machine from stuffing ratings by switching
    // browsers, while leaving room for many students behind the same campus NAT.
    await enforceLimits([
      { key: `rv:ip:${ipKey}:${restaurant}`, max: 8, seconds: 20 * 3600 },
      { key: `rv:ip:${ipKey}`, max: 20, seconds: 3600 },
      { key: `rv:all:${hourKey()}`, max: 300, seconds: 3600, code: "too_busy" },
    ]);
    await store.add(restaurant, review, client);
    const ratings = summarizeRatings(await store.ratings(), [restaurant]);
    return Response.json({ ok: true, review: review.text ? review : null, rating: ratings[restaurant] }, { headers: noStore });
  } catch (err) {
    return errorResponse(err);
  }
}
