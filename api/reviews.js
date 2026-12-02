// GET  /api/reviews                         → {id: {avg, count}} for every place
// GET  /api/reviews?restaurant=nymble       → latest visible reviews for one place
// POST /api/reviews {restaurant, stars, text, lang}     → add a rating / review
// POST /api/reviews {action: "flag", restaurant, id}    → report a review

import { clientId } from "../lib/busy.js";
import { BY_ID, RESTAURANTS } from "../lib/restaurants.js";
import { getReviewStore, newReview, ReviewError, summarizeRatings, validateReview } from "../lib/reviews.js";

const IDS = RESTAURANTS.map((r) => r.id);
const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  const restaurant = new URL(request.url).searchParams.get("restaurant");
  const store = getReviewStore();
  if (restaurant) {
    if (!BY_ID[restaurant]) return Response.json({ error: "unknown_restaurant" }, { status: 400, headers: noStore });
    return Response.json(await store.list(restaurant), {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=20, stale-while-revalidate=60" },
    });
  }
  return Response.json(summarizeRatings(await store.ratings(), IDS), {
    headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" },
  });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const { restaurant } = body ?? {};
  if (!BY_ID[restaurant]) return Response.json({ error: "unknown_restaurant" }, { status: 400, headers: noStore });

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()
    || request.headers.get("x-real-ip") || "unknown";
  const client = clientId(ip, request.headers.get("user-agent") ?? "");
  const store = getReviewStore();

  try {
    if (body.action === "flag") {
      if (typeof body.id !== "string" || !/^[a-f0-9]{12}$/.test(body.id)) throw new ReviewError("invalid_id");
      await store.flag(body.id, client);
      return Response.json({ ok: true }, { headers: noStore });
    }
    const review = newReview(validateReview({ stars: body.stars, text: body.text }), body.lang);
    await store.add(restaurant, review, client);
    const ratings = summarizeRatings(await store.ratings(), [restaurant]);
    return Response.json({ ok: true, review: review.text ? review : null, rating: ratings[restaurant] }, { headers: noStore });
  } catch (err) {
    if (!(err instanceof ReviewError)) throw err;
    return Response.json({ error: err.code }, { status: err.status, headers: noStore });
  }
}
