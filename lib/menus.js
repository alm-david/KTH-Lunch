// Builds the /api/menus payload: today's dishes for every restaurant.
//
// On Vercel, the response is cached by the CDN (see api/menus.js), so the
// restaurant sites are scraped roughly once per 30 minutes, not per visitor.
// The small in-memory cache below only helps when a function instance is reused.

import { isoWeek, resolveDate, weekdayIndex, WEEKDAYS_EN } from "./dates.js";
import { LEVELS } from "./busy.js";
import { RESTAURANTS } from "./restaurants.js";
import { fetchWeekMenu } from "./scrapers.js";

const TTL_MS = 30 * 60 * 1000;
const memo = new Map(); // `${id}:${week}` -> { at, menu }

async function weekMenu(restaurant, week) {
  const key = `${restaurant.id}:${week}`;
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.menu;
  const menu = await fetchWeekMenu(restaurant);
  memo.set(key, { at: Date.now(), menu });
  return menu;
}

export function todayMenu(result, dateStr) {
  const weekday = weekdayIndex(dateStr);
  if (weekday >= 5) return { status: "weekend", dishes: [], message: "No lunch service on weekends." };
  if (result.status === "rejected") {
    console.warn("menu fetch failed:", result.reason?.message ?? result.reason);
    return { status: "error", dishes: [], message: "Couldn't fetch the menu right now." };
  }
  const menu = result.value;
  if (menu.week && menu.week !== isoWeek(dateStr)) {
    return {
      status: "not_published",
      dishes: [],
      message: `This week's menu isn't published yet (the site still shows week ${menu.week}).`,
    };
  }
  const dishes = menu.days[weekday] ?? [];
  if (!dishes.length) return { status: "not_published", dishes: [], message: "Today's menu hasn't been published yet." };
  return { status: "ok", dishes, message: null };
}

export async function getMenus(requestedDate) {
  const date = resolveDate(requestedDate);
  const week = isoWeek(date);
  const results = await Promise.allSettled(RESTAURANTS.map((r) => weekMenu(r, week)));
  const restaurants = RESTAURANTS.map((r, i) => ({
    id: r.id,
    name: r.name,
    short: r.short,
    address: r.address,
    lat: r.lat,
    lng: r.lng,
    lunchHours: r.lunchHours,
    price: r.price,
    website: r.website,
    menuUrl: r.menuUrl,
    menu: todayMenu(results[i], date),
  }));
  return {
    date,
    weekday: WEEKDAYS_EN[weekdayIndex(date)],
    weekdayIndex: weekdayIndex(date),
    week,
    levels: LEVELS,
    fetchedAt: new Date().toISOString(),
    restaurants,
    hasErrors: restaurants.some((r) => r.menu.status === "error"),
  };
}
