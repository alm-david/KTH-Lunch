import assert from "node:assert/strict";
import { test } from "node:test";
import { holidayInfo } from "../lib/holidays.js";
import { closureRange, todayMenu } from "../lib/menus.js";
import { closureFromPage } from "../lib/scrapers.js";

const sev = (d) => holidayInfo(d)?.severity ?? null;
const en = (d) => holidayInfo(d)?.name.en ?? null;

test("public holidays and eves", () => {
  assert.equal(en("2026-12-24"), "Christmas Eve");
  assert.equal(sev("2026-12-25"), "closed");
  assert.equal(en("2027-01-06"), "Epiphany");
  assert.equal(en("2027-03-26"), "Good Friday"); // Easter 2027: 28 March
  assert.equal(en("2027-03-29"), "Easter Monday");
  assert.equal(en("2027-05-06"), "Ascension Day");
  assert.equal(en("2027-06-25"), "Midsummer Eve");
  assert.equal(sev("2027-03-25"), "maybe"); // Maundy Thursday
});

test("bridge days and holiday periods", () => {
  assert.equal(en("2027-05-07"), "Bridge day between a holiday and the weekend"); // Friday after Ascension
  assert.equal(sev("2026-12-28"), "maybe");
  assert.equal(sev("2027-07-14"), "maybe");
  assert.equal(sev("2027-08-20"), null);
  assert.equal(sev("2027-02-10"), null);
});

test("closure ranges in notices", () => {
  assert.deepEqual(closureRange("Vi har stängt för julledighet 23/12–6/1", "2026-12-23"),
    { from: "2026-12-23", until: "2027-01-06", explicit: true });
  assert.deepEqual(closureRange("God Jul! Vi öppnar igen torsdagen den 7 januari!", "2026-12-23"),
    { from: "2026-12-23", until: "2027-01-06", explicit: false });
  assert.equal(closureRange("Stängt", "2026-12-24"), null);
});

const dish = (title) => ({ title, description: "", category: "", allergens: [], price: "", veg: false });
const place = { id: "x", scraper: "x", lunch: [...Array(5)].map(() => ["11:00", "14:00"]).concat([null, null]) };
const ok = (value) => ({ status: "fulfilled", value });

test("menus that announce a closure", () => {
  const week = { week: 52, days: {
    0: [dish("Pannbiff")],
    2: [dish("STÄNGT"), dish("GOD JUL")],
  } };
  assert.equal(todayMenu(place, ok(week), "2026-12-21").status, "ok");
  const wed = todayMenu(place, ok(week), "2026-12-23");
  assert.equal(wed.status, "closed");
  assert.equal(wed.note, null); // a bare "Stängt" says nothing more
  assert.equal(todayMenu(place, ok(week), "2026-12-24").status, "closed"); // nothing listed after the notice

  const reopen = { week: 52, days: { 0: [dish("Pannbiff")], 2: [dish("Vi öppnar igen torsdagen den 7 januari!")] } };
  const later = todayMenu(place, ok(reopen), "2027-01-04"); // the site still shows week 52
  assert.equal(later.status, "closed");
  assert.equal(later.reopens, "2027-01-07");
  assert.equal(todayMenu(place, ok(reopen), "2027-01-07").status, "old_week");
});

test("page-wide notices", () => {
  const html = `<main><h2>Vi har stängt över jul och nyår</h2><p>Vi öppnar igen måndag 11 januari 2027.</p>
    <table><tr><td>Julstängt 14/12 - 10/1</td></tr></table></main>`;
  assert.match(closureFromPage(html), /öppnar igen måndag 11 januari/);
  assert.equal(closureFromPage("<p>Lunch 11–14. Stängt lördag och söndag.</p>"), null);

  const page = { week: null, days: {}, closure: "Vi öppnar igen måndag 11 januari 2027." };
  const m = todayMenu(place, ok(page), "2026-12-28");
  assert.equal(m.status, "closed");
  assert.equal(m.reopens, "2027-01-11");
  // A reopening date alone doesn't beat a published menu for the day.
  const withMenu = { week: 52, days: { 0: [dish("Pannbiff")] }, closure: "Vi öppnar igen 7 januari" };
  assert.equal(todayMenu(place, ok(withMenu), "2026-12-21").status, "ok");
});
