// GET /api/menus?date=YYYY-MM-DD  → today's menus for all restaurants.
//
// Cached by Vercel's CDN for 30 minutes per date, so the restaurant websites are
// scraped at most a couple of times an hour no matter how many people visit.

import { DATE_RE } from "../lib/dates.js";
import { getMenus } from "../lib/menus.js";

export async function GET(request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date");
  // Extra or repeated parameters would each get their own CDN cache entry, and so
  // fresh fetches from every restaurant site. Send them to the one canonical URL.
  const keys = [...url.searchParams.keys()];
  if (keys.some((k) => k !== "date") || keys.length > 1) {
    const clean = date && DATE_RE.test(date) ? `/api/menus?date=${date}` : "/api/menus";
    return new Response(null, { status: 308, headers: { Location: clean, "Cache-Control": "public, max-age=3600" } });
  }
  const data = await getMenus(date);
  // If a site failed, retry sooner instead of caching the failure for half an hour.
  const maxAge = data.hasErrors ? 300 : 1800;
  // After that, the CDN keeps answering with the last copy for up to an hour while it
  // fetches a fresh one in the background, so visitors don't wait for a full scrape
  // (several seconds when one restaurant site is slow).
  return Response.json(data, {
    headers: { "Cache-Control": `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=3600` },
  });
}
