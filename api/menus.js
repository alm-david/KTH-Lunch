// GET /api/menus?date=YYYY-MM-DD  → today's menus for all restaurants.
//
// Cached by Vercel's CDN for 30 minutes per date, so the restaurant websites are
// scraped at most a couple of times an hour no matter how many people visit.

import { getMenus } from "../lib/menus.js";

export async function GET(request) {
  const date = new URL(request.url).searchParams.get("date");
  const data = await getMenus(date);
  // If a site failed, retry sooner instead of caching the failure for half an hour.
  const maxAge = data.hasErrors ? 300 : 1800;
  return Response.json(data, {
    headers: { "Cache-Control": `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=300` },
  });
}
