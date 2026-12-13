// Builds the /api/menus payload: today's dishes for every restaurant.
//
// On Vercel, the response is cached by the CDN (see api/menus.js), so the
// restaurant sites are scraped roughly once per 30 minutes, not per visitor.
// The small in-memory cache below only helps when a function instance is reused.

import { isoWeek, resolveDate, weekdayIndex } from "./dates.js";
import { LEVELS } from "./busy.js";
import { MICROWAVE_SOURCE, MICROWAVES } from "./microwaves.js";
import { RESTAURANTS } from "./restaurants.js";
import { fetchWeekMenu } from "./scrapers.js";

const TTL_MS = 30 * 60 * 1000;
// A failed site is retried after this long, not on every request: otherwise one
// broken site makes every page load wait for it again.
const FAIL_TTL_MS = 2 * 60 * 1000;
// Keyed by restaurant only: each site shows one page whatever date is asked
// for, so asking for many dates must not mean many fetches. Requests that
// arrive while a fetch is running share it.
const memo = new Map(); // id -> { at, ttl, promise }

function weekMenu(restaurant) {
  if (!restaurant.scraper) return Promise.resolve(null); // no menu published online
  const hit = memo.get(restaurant.id);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.promise;
  const promise = fetchWeekMenu(restaurant);
  const entry = { at: Date.now(), ttl: TTL_MS, promise };
  memo.set(restaurant.id, entry);
  promise.catch(() => { entry.ttl = FAIL_TTL_MS; });
  return promise;
}

/**
 * Today's dishes for one restaurant. `status` is a code the page translates:
 *   ok | none (no online menu) | no_lunch (no lunch served today) |
 *   error (fetch/parse failed) | old_week (site still shows `week`) | not_published
 */
export function todayMenu(restaurant, result, dateStr) {
  const weekday = weekdayIndex(dateStr);
  if (!restaurant.scraper) return { status: "none", dishes: [] };
  if (restaurant.lunch && !restaurant.lunch[weekday]) return { status: "no_lunch", dishes: [] };
  if (result.status === "rejected") {
    console.warn(`menu fetch failed (${restaurant.id}):`, result.reason?.message ?? result.reason);
    return { status: "error", dishes: [] };
  }
  let menu = result.value;
  const week = isoWeek(dateStr);
  if (menu.weeks?.[week]) menu = { week, days: menu.weeks[week] }; // page lists several weeks
  if (menu.week && menu.week !== week) return { status: "old_week", week: menu.week, dishes: [] };
  const dishes = menu.days[weekday] ?? [];
  if (!dishes.length) return { status: weekday >= 5 ? "no_lunch" : "not_published", dishes: [] };
  return { status: "ok", dishes };
}

export async function getMenus(requestedDate) {
  const date = resolveDate(requestedDate);
  const week = isoWeek(date);
  const results = await Promise.allSettled(RESTAURANTS.map((r) => weekMenu(r)));
  const restaurants = RESTAURANTS.map((r, i) => {
    const { scraper, ...facts } = r; // everything except internal parser config
    return { ...facts, menu: todayMenu(r, results[i], date) };
  });
  return {
    date,
    weekdayIndex: weekdayIndex(date),
    week,
    levels: LEVELS,
    fetchedAt: new Date().toISOString(),
    restaurants,
    microwaves: { source: MICROWAVE_SOURCE, places: MICROWAVES },
    hasErrors: restaurants.some((r) => r.menu.status === "error"),
  };
}
