// Builds the /api/menus payload: today's dishes for every restaurant.
//
// On Vercel, the response is cached by the CDN (see api/menus.js), so the
// restaurant sites are scraped roughly once per 30 minutes, not per visitor.
// The small in-memory cache below only helps when a function instance is reused.

import { isoWeek, resolveDate, weekdayIndex } from "./dates.js";
import { LEVELS } from "./busy.js";
import { RESTAURANTS } from "./restaurants.js";
import { fetchImageMenu } from "./imageMenu.js";
import { fetchWeekMenu } from "./scrapers.js";

const TTL_MS = 30 * 60 * 1000;
const memo = new Map(); // `${id}:${week}` -> { at, menu }

async function weekMenu(restaurant, week) {
  if (!restaurant.scraper) return null; // no menu published online
  const key = `${restaurant.id}:${week}`;
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.menu;
  const menu = restaurant.scraper === "image" ? await fetchImageMenu(restaurant) : await fetchWeekMenu(restaurant);
  memo.set(key, { at: Date.now(), menu });
  return menu;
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
  const results = await Promise.allSettled(RESTAURANTS.map((r) => weekMenu(r, week)));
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
    hasErrors: restaurants.some((r) => r.menu.status === "error"),
  };
}
