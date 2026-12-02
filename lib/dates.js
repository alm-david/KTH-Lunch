// Date helpers. Everything is in Stockholm time, wherever the server runs.

const TZ = "Europe/Stockholm";
export const WEEKDAYS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Today's date in Stockholm as "YYYY-MM-DD". */
export function stockholmToday(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
}

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The date to show menus for. The page sends its own Stockholm date (so the CDN
 * cache is per day); we only accept dates within a week of today.
 */
export function resolveDate(requested, now = new Date()) {
  const today = stockholmToday(now);
  if (!requested || !DATE_RE.test(requested)) return today;
  const diff = Math.abs(Date.parse(`${requested}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`));
  return Number.isFinite(diff) && diff <= 7 * 864e5 ? requested : today;
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(dateStr) {
  return (new Date(`${dateStr}T12:00:00Z`).getUTCDay() + 6) % 7;
}

/** ISO-8601 week number. */
export function isoWeek(dateStr) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)); // Thursday of this week
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
}
