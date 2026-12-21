// Builds the /api/menus payload: today's dishes for every restaurant.
//
// On Vercel, the response is cached by the CDN (see api/menus.js), so the
// restaurant sites are scraped roughly once per 30 minutes, not per visitor.
// The small in-memory cache below only helps when a function instance is reused.

import { isoWeek, resolveDate, weekdayIndex } from "./dates.js";
import { LEVELS } from "./busy.js";
import { holidayInfo } from "./holidays.js";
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

// ------------------------------------------------- closure notices
// Restaurants announce holiday closures inside their menus, e.g. "Stängt",
// "Vi har stängt för julledighet 23/12–6/1" or "Vi öppnar igen torsdagen den 7 januari!".

const CLOSED_RE = /stängt|stängd\b|julledig|ledighet|semester|öppnar (igen|åter)|återöppnar|ingen (lunch|servering)|\bclosed\b|\breopen/i;
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, maj: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dec: 12 };
const DAY = 864e5;
const addDays = (dateStr, n) => new Date(Date.parse(`${dateStr}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const pad = (x) => String(x).padStart(2, "0");

const dishText = (d) => `${d.title} ${d.description ?? ""}`.trim();
export const isClosureNotice = (d) => CLOSED_RE.test(dishText(d));

/** The year that puts day/month nearest to `ref` (notices don't say the year). */
function nearDate(day, month, ref) {
  const y = Number(ref.slice(0, 4));
  const options = [y - 1, y, y + 1].map((yy) => `${yy}-${pad(month)}-${pad(day)}`);
  const dist = (d) => Math.abs(Date.parse(`${d}T00:00:00Z`) - Date.parse(`${ref}T00:00:00Z`));
  return options.sort((a, b) => dist(a) - dist(b))[0];
}

/** The date of weekday `idx` (0 = Monday) in ISO week `week`, in the year nearest `ref`. */
function isoWeekDate(week, idx, ref) {
  const candidates = [-1, 0, 1].map((dy) => {
    const y = Number(ref.slice(0, 4)) + dy;
    const jan4 = Date.UTC(y, 0, 4);
    const monday1 = jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * DAY;
    return new Date(monday1 + ((week - 1) * 7 + idx) * DAY).toISOString().slice(0, 10);
  });
  const dist = (d) => Math.abs(Date.parse(d) - Date.parse(ref));
  return candidates.sort((a, b) => dist(a) - dist(b))[0];
}

/**
 * The closed date range a notice states, if any: { from, until } (inclusive).
 * `noticeDate` is the day the notice is listed under, the start of an open range.
 */
export function closureRange(text, noticeDate) {
  const t = text.toLowerCase();
  // "23/12–6/1", "23/12 - 6/1"
  let m = /(\d{1,2})\/(\d{1,2})\s*(?:-|–|—|till|t\.?o\.?m\.?)\s*(\d{1,2})\/(\d{1,2})/.exec(t);
  if (m) {
    const from = nearDate(+m[1], +m[2], noticeDate);
    let until = nearDate(+m[3], +m[4], from);
    if (until < from) until = nearDate(+m[3], +m[4], addDays(from, 180));
    return { from, until, explicit: true };
  }
  if (!noticeDate) return null;
  // "öppnar igen torsdagen den 7 januari", "öppnar igen 7/1", "åter öppet 7 jan"
  m = /(?:öppnar (?:igen|åter)|återöppnar|åter öppet|reopens?)\D{0,30}?(\d{1,2})(?::?e)?\s*(?:\/\s*(\d{1,2})|([a-zåäö]{3,}))/.exec(t);
  if (m) {
    const month = m[2] ? +m[2] : MONTHS[m[3].slice(0, 3)];
    if (!month) return null;
    const reopen = nearDate(+m[1], month, noticeDate);
    if (reopen <= noticeDate) return null;
    return { from: noticeDate, until: addDays(reopen, -1), explicit: false };
  }
  return null;
}

/** Pick the most informative notice; a bare "Stängt" adds nothing. */
function noticeNote(dishes) {
  const texts = dishes.map(dishText);
  const best = texts.find((x) => /\d/.test(x)) ?? texts.sort((a, b) => b.length - a.length)[0];
  return best && !/^(vi har |håller )?stängt[.!]*$/i.test(best) ? best : null;
}

const closedMenu = (note, until) => ({ status: "closed", note: note ?? null, reopens: until ? addDays(until, 1) : null, dishes: [] });

/**
 * A stated closure anywhere on the fetched page that covers `dateStr`:
 * { menu, explicit }. `explicit` when the notice gives both dates ("23/12–6/1");
 * otherwise it only knows the reopening date, and a day with dishes wins.
 */
function statedClosure(menu, dateStr) {
  if (menu.closure) {
    // A notice elsewhere on the page. "Öppnar igen 11 januari" holds from now on.
    const range = closureRange(menu.closure, dateStr);
    if (range && range.from <= dateStr && dateStr <= range.until) return { menu: closedMenu(menu.closure, range.until), explicit: range.explicit };
    // An undated notice counts only when the page has no menu at all.
    const anyDishes = Object.values(menu.days ?? {}).some((d) => d?.length);
    if (!range && !anyDishes) return { menu: closedMenu(menu.closure, null), explicit: false };
  }
  const weeks = menu.weeks
    ? Object.entries(menu.weeks).map(([w, days]) => ({ week: Number(w), days }))
    : [{ week: menu.week, days: menu.days }];
  for (const { week, days } of weeks) {
    for (const [idx, dishes] of Object.entries(days ?? {})) {
      const notices = (dishes ?? []).filter(isClosureNotice);
      if (!notices.length) continue;
      const noticeDate = week ? isoWeekDate(week, Number(idx), dateStr) : null;
      for (const d of notices) {
        const range = closureRange(dishText(d), noticeDate);
        if (range && range.from <= dateStr && dateStr <= range.until) return { menu: closedMenu(dishText(d), range.until), explicit: range.explicit };
      }
    }
  }
  return null;
}

/**
 * Today's dishes for one restaurant. `status` is a code the page translates:
 *   ok | none (no online menu) | no_lunch (no lunch served today) |
 *   closed (the menu says the place is closed; `note`, `reopens` when stated) |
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
  const always = menu.always ?? []; // dishes served every day the menu is on
  const week = isoWeek(dateStr);
  const stated = statedClosure(menu, dateStr);
  if (menu.weeks?.[week]) menu = { week, days: menu.weeks[week] }; // page lists several weeks
  if (menu.week && menu.week !== week) return stated?.menu ?? { status: "old_week", week: menu.week, dishes: [] };
  const dishes = (menu.days[weekday] ?? []).filter((d) => d.title);
  const notices = dishes.filter(isClosureNotice);
  if (notices.length) return closedMenu(noticeNote(notices), stated?.menu.reopens ? addDays(stated.menu.reopens, -1) : null);
  if (stated && (stated.explicit || !dishes.length)) return stated.menu;
  if (!dishes.length) {
    // An earlier day this week announced a closure and nothing is listed since.
    for (let i = weekday - 1; i >= 0; i--) {
      const earlier = (menu.days[i] ?? []).filter(isClosureNotice);
      if (earlier.length) return closedMenu(noticeNote(earlier), null);
    }
    return { status: weekday >= 5 ? "no_lunch" : "not_published", dishes: [] };
  }
  return { status: "ok", dishes: [...dishes, ...always] };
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
    holiday: holidayInfo(date),
    levels: LEVELS,
    fetchedAt: new Date().toISOString(),
    restaurants,
    microwaves: { source: MICROWAVE_SOURCE, places: MICROWAVES },
    hasErrors: restaurants.some((r) => r.menu.status === "error"),
  };
}
