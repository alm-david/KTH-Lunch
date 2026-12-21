// Swedish public holidays and holiday periods, when restaurants on campus may be closed.
//
// Restaurants rarely publish their holiday hours in a form we can read, so the
// page warns on these days unless a place's own menu says otherwise.
//   severity "closed": a public holiday (or Christmas/New Year's/Midsummer Eve);
//     most places are closed.
//   severity "maybe": a bridge day, Maundy Thursday or a holiday period;
//     some places are closed or keep shorter hours.

const DAY = 864e5;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const utc = (y, m, d) => Date.UTC(y, m - 1, d);
const addDays = (dateStr, n) => iso(Date.parse(`${dateStr}T00:00:00Z`) + n * DAY);
const weekday = (dateStr) => (new Date(`${dateStr}T12:00:00Z`).getUTCDay() + 6) % 7; // 0 = Monday

/** Easter Sunday (Gregorian calendar), as a UTC timestamp. */
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(y, month, day);
}

const n = (en, sv, icon) => ({ name: { en, sv }, icon });

/** Days most places are closed, plus Maundy Thursday ("maybe"). Map of date → info. */
function fixedDays(y) {
  const e = easter(y);
  // Midsummer Eve: the Friday between 19 and 25 June.
  let mid = utc(y, 6, 19);
  while (new Date(mid).getUTCDay() !== 5) mid += DAY;
  const closed = (ms, info) => [iso(ms), { ...info, severity: "closed" }];
  return new Map([
    closed(utc(y, 1, 1), n("New Year's Day", "Nyårsdagen", "🎆")),
    closed(utc(y, 1, 6), n("Epiphany", "Trettondedag jul", "⭐")),
    [iso(e - 3 * DAY), { ...n("Maundy Thursday", "Skärtorsdagen", "🐣"), severity: "maybe" }],
    closed(e - 2 * DAY, n("Good Friday", "Långfredagen", "🐣")),
    closed(e + DAY, n("Easter Monday", "Annandag påsk", "🐣")),
    closed(utc(y, 5, 1), n("May Day", "Första maj", "🌷")),
    closed(e + 39 * DAY, n("Ascension Day", "Kristi himmelsfärdsdag", "🌤️")),
    closed(utc(y, 6, 6), n("National Day of Sweden", "Sveriges nationaldag", "🇸🇪")),
    closed(mid, n("Midsummer Eve", "Midsommarafton", "🌸")),
    closed(utc(y, 12, 24), n("Christmas Eve", "Julafton", "🎄")),
    closed(utc(y, 12, 25), n("Christmas Day", "Juldagen", "🎄")),
    closed(utc(y, 12, 26), n("Boxing Day", "Annandag jul", "🎄")),
    closed(utc(y, 12, 31), n("New Year's Eve", "Nyårsafton", "🎆")),
  ]);
}

const CHRISTMAS = { ...n("Christmas and New Year holidays", "Jul- och nyårshelgerna", "🎄"), severity: "maybe" };
const SUMMER = { ...n("Summer holidays", "Sommaruppehållet", "☀️"), severity: "maybe" };
const BRIDGE = { ...n("Bridge day between a holiday and the weekend", "Klämdag", "🌉"), severity: "maybe" };

/**
 * Holiday info for a date ("YYYY-MM-DD"), or null on an ordinary day:
 *   { severity: "closed" | "maybe", name: {en, sv}, icon }
 */
export function holidayInfo(dateStr) {
  const y = Number(dateStr.slice(0, 4));
  const days = fixedDays(y);
  const hit = days.get(dateStr);
  if (hit) return hit;

  // A bridge day ("klämdag"): a Monday before or a Friday after a public holiday.
  const wd = weekday(dateStr);
  const isClosed = (d) => days.get(d)?.severity === "closed";
  if ((wd === 0 && isClosed(addDays(dateStr, 1))) || (wd === 4 && isClosed(addDays(dateStr, -1)))) return BRIDGE;

  const md = dateStr.slice(5);
  if (md >= "12-21" || md <= "01-06") return CHRISTMAS;
  // From Midsummer Eve to mid-August, many campus restaurants close or shorten hours.
  const midsummer = [...days.entries()].find(([, v]) => v.name.en === "Midsummer Eve")[0];
  if (dateStr > midsummer && md <= "08-16") return SUMMER;
  return null;
}
