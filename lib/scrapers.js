// Menu scrapers. Each parser turns a page's HTML into a week menu:
//   { week: 49 | null, days: { 0: [dish, ...], ... } }   (0 = Monday)
// and a dish is:
//   { title, description, category, allergens: [], price, veg }
// Parsers are pure functions of the HTML so they can be tested offline.

import * as cheerio from "cheerio";

const USER_AGENT = "Mozilla/5.0 (compatible; KTH-Lunch-Dashboard/1.0)";
const TIMEOUT_MS = 12_000;

export const WEEKDAYS_SV = ["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"];

const VEG_WORDS = ["vegan", "vegetar", "veggie", "tofu", "falafel", "quorn", "halloumi", "bönbiff",
  "grönsaksbiff", "grönsaksbull", "one planet plate", "veckans gröna"];
const MEAT_WORDS = ["kyckling", "fläsk", "korv", "bacon", "lax", "fisk", "räk", "kött", "oxfil",
  "nöt", "karré", "pork", "chorizo", "skinka", "viltfärs", "färsbiff", "tilapia", "pangasius",
  "kalkon", "lamm", "anka", "torsk", "sej", "tonfisk", "skaldjur"];

export class ScrapeError extends Error {}

// ------------------------------------------------------------- helpers

const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();

export function weekdayIndex(text) {
  const t = clean(text).toLowerCase();
  const i = WEEKDAYS_SV.findIndex((name) => t.startsWith(name));
  return i < 0 ? null : i;
}

export function isVeg(title, category = "") {
  const t = `${category} ${title}`.toLowerCase();
  if (!VEG_WORDS.some((w) => t.includes(w))) return false;
  const cat = category.toLowerCase();
  if (cat.includes("vegan") || cat.includes("vegetar")) return true;
  return !MEAT_WORDS.some((w) => title.toLowerCase().includes(w));
}

export const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Build a dish, splitting "X, serveras med Y" into title + description. */
export function makeDish(text, { category = "", description = "", allergens = [], price = "" } = {}) {
  let title = clean(text);
  const m = /,?\s+(serveras med|med tillbehör)\s+/i.exec(title);
  if (m && !description && m.index > 8) {
    description = title.slice(m.index).replace(/^[,\s]+/, "");
    title = title.slice(0, m.index).replace(/[,\s]+$/, "");
  }
  title = title.replace(/\.$/, "");
  description = capitalize(clean(description).replace(/\.$/, ""));
  category = clean(category);
  return { title, description, category, allergens: [...allergens], price, veg: isVeg(title, category) };
}

function weekFromText(text) {
  const m = /vecka\s*(\d{1,2})\b/i.exec(text) || /\bv\.?\s*(\d{1,2})\b/i.exec(text);
  return m ? Number(m[1]) : null;
}

// --------------------------------------------------------- brazilia.se

/**
 * brazilia.se/veckans-lunch. Each day has an <h3>Måndag</h3>; the dishes are in
 * the element after the heading's header block, as li.lunch-dish-categorized.
 * Today is shown separately at the top and may be a themed day with prose.
 */
export function parseBrazilia(html) {
  const $ = cheerio.load(html);
  $("svg").remove();

  const days = {};
  $("h3").each((_, h3) => {
    const idx = weekdayIndex($(h3).text());
    if (idx === null || days[idx]?.length) return;
    const content = nextContent($, h3);
    if (!content) return;
    let dishes = content.find("li.lunch-dish-categorized").map((_, li) => {
      const title = $(li).find(".lunch-dish-title").first();
      if (!title.length) return null;
      return makeDish(title.text(), {
        category: $(li).find(".lunch-dish-category").first().text(),
        description: $(li).find(".lunch-dish-description").first().text(),
      });
    }).get().filter(Boolean);
    if (!dishes.length) dishes = themedDay($, content);
    if (dishes.length) days[idx] = dishes;
  });

  if (!Object.keys(days).length) throw new ScrapeError("no weekday sections found");
  return { week: weekFromText($.root().text()), days };
}

function nextContent($, h3) {
  let node = $(h3).parent();
  for (let i = 0; i < 3 && node.length; i++) {
    const sib = node.next();
    if (sib.length) return sib;
    node = node.parent();
  }
  return null;
}

function themedDay($, content) {
  const heads = content.find("h2, h3, h4, h5").map((_, h) => clean($(h).text())).get()
    .filter((h) => h && weekdayIndex(h) === null);
  const paras = content.find("p").map((_, p) => clean($(p).text())).get().filter((p) => p.length > 40);
  if (!heads.length && !paras.length) return [];
  return [makeDish(heads.at(-1) ?? "Dagens buffé", { category: "Tema", description: paras.join(" ") })];
}

// ------------------------------------------------------ systerobror.se

/**
 * systerobror.se/restaurang/dagens-lunch. <div class="meny-item"> holds
 * alternating <h3>Day</h3> and <div class="content-arrow-wrapper"> with
 * <div class="menu-content"><p>dish</p>...
 */
export function parseSysterobror(html) {
  const $ = cheerio.load(html);
  const container = $("div.meny-item").first();
  if (!container.length) throw new ScrapeError("could not find div.meny-item");

  const days = {};
  container.find("h3").each((_, h3) => {
    const idx = weekdayIndex($(h3).text());
    if (idx === null) return;
    const content = $(h3).nextAll("div").first().find(".menu-content").first();
    if (!content.length) return;
    days[idx] = content.find("p").map((_, p) => {
      let line = clean($(p).text());
      if (!line) return null;
      let category = "";
      let price = "";
      const cm = /^([A-ZÅÄÖ][A-ZÅÄÖ ]{3,})\b[^:]{0,40}:\s*(.+)$/.exec(line);
      if (cm) {
        category = cm[1].trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
        line = cm[2];
      }
      const pm = /\s*(\d+)\s*kr\.?$/.exec(line);
      if (pm) {
        price = `${pm[1]} kr`;
        line = line.slice(0, pm.index);
      }
      return makeDish(line, { category, price });
    }).get().filter(Boolean);
  });

  if (!Object.keys(days).length) throw new ScrapeError("no weekday sections found");
  return { week: weekFromText($(".meny-vecka").text()), days, always: alwaysOnMenu($) };
}

/**
 * The "Alltid på menyn" block: dishes served every day, each followed by its
 * price ("Caesarsallad med halloumi <strong>165kr</strong>"), not always on
 * a line of its own.
 */
function alwaysOnMenu($) {
  const h3 = $("h3").filter((_, el) => /^alltid på menyn$/i.test(clean($(el).text()))).first();
  if (!h3.length) return [];
  const text = clean(h3.nextAll("p").map((_, p) => $(p).text()).get().join(" "));
  return [...text.matchAll(/(.+?)\s*(\d+)\s*kr(?![a-zåäö])/g)]
    .map((m) => makeDish(m[1].replace(/^[\s,.;:]+/, ""), { category: "Alltid på menyn", price: `${m[2]} kr` }))
    .filter((d) => d.title);
}

// ------------------------------------------------------ gastrogate.com

const MONTHS_SV = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];

/** ISO week of "30 november", taking the year that puts the date nearest to `now`. */
export function weekOfDayMonth(text, now = new Date()) {
  const m = /(\d{1,2})\s+([a-zåäö]+)/i.exec(text);
  const month = m ? MONTHS_SV.indexOf(m[2].toLowerCase()) : -1;
  if (month < 0) return null;
  const candidates = [-1, 0, 1].map((dy) => Date.UTC(now.getUTCFullYear() + dy, month, Number(m[1])));
  const t = candidates.sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
  const d = new Date(t);
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)); // Thursday of that week
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
}

const isShouting = (s) => /\p{L}{3}/u.test(s) && s === s.toUpperCase();

/** Lines of one td.td_title as dishes. */
function gastrogateDishes(lines) {
  const dishes = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // "CHICKEN KOREAN BBQ" + "rice, kimchisalad, limedip" (AlbaNova): name, then sides
    if (isShouting(line) && lines[i + 1] && !isShouting(lines[i + 1])) {
      dishes.push(makeDish(line, { description: lines[++i] }));
      continue;
    }
    // "Dish (Vi erbjuder även vegansk soppa.)" → the parenthesis becomes the description
    const p = /^(.{8,}?)\s*\(([^()]{8,})\)\.?$/.exec(line);
    dishes.push(p ? makeDish(p[1], { description: p[2] }) : makeDish(line));
  }
  return dishes;
}

/**
 * Restaurant pages on gastrogate.com (Nymble, AlbaNova). One table.lunch_menu
 * with a thead per day (<h3>Måndag 30 november</h3>) followed by a tbody whose
 * td.td_title holds the dishes, one per <br>-separated line. There is no week
 * number, so it comes from the dates.
 */
export function parseGastrogate(html, now = new Date()) {
  const $ = cheerio.load(html);
  const days = {};
  let week = null;
  $("table.lunch_menu thead.lunch-day-header").each((_, head) => {
    const heading = clean($(head).find("h3").first().text());
    const idx = weekdayIndex(heading);
    if (idx === null) return;
    week ??= weekOfDayMonth(heading, now);
    const body = $(head).next("tbody");
    days[idx] = body.find("tr").toArray().flatMap((row) => {
      const dishes = $(row).find("td.td_title").toArray().flatMap((td) => gastrogateDishes(textLines($, td)));
      // A row with one dish (AlbaNova) carries that dish's own price.
      const price = clean($(row).find(".price-tag").first().text());
      if (dishes.length === 1 && price) dishes[0].price = price;
      return dishes;
    });
  });
  if (!Object.keys(days).length) throw new ScrapeError("no weekday sections found");
  return { week, days };
}

// --------------------------------------------------- shared: text lines

const BLOCK_TAGS = new Set(["p", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "section", "table", "tr"]);

/** The visible text of an element as lines, split at <br> and block elements. */
function textLines($, el) {
  const lines = [];
  let buf = "";
  const flush = () => {
    const line = clean(buf.replace(/\u00a0/g, " "));
    if (line) lines.push(line);
    buf = "";
  };
  const walk = (node) => {
    for (const child of node.children ?? []) {
      if (child.type === "text") buf += child.data;
      else if (child.type !== "tag" || ["script", "style"].includes(child.name)) continue;
      else if (child.name === "br") flush();
      else if (BLOCK_TAGS.has(child.name)) { flush(); walk(child); flush(); }
      else walk(child);
    }
  };
  walk($(el).get(0));
  flush();
  return lines;
}

// ------------------------------------------- nordrest.se (Castit plugin)

/**
 * Nordrest restaurants (Taste by Nordrest KTH, Propellern). Each week is a
 * div.castit-weekpanel[data-week]; days are section.castit-day with an
 * h3.castit-day__title; dishes are .castit-dish with __title, __desc and
 * __allergens ("Gluten • Ägg • …"). Titles carry data-sv / data-en attributes,
 * so we keep the restaurant's own English text alongside the Swedish.
 * The page holds this week and next week, returned as `weeks`.
 */
const MEAT_ALLERGENS = new Set(["fläsk", "fågel", "nötkött", "kött", "lamm", "vilt", "fisk", "skaldjur", "blötdjur", "kräftdjur"]);
/** 'Hot sweet and sour" Sechuankyckling' → '"Hot sweet and sour" Sechuankyckling' */
const fixQuotes = (s) => ((s.match(/"/g) ?? []).length === 1 && !s.startsWith('"') ? `"${s}` : s);

export function parseCastit(html) {
  const $ = cheerio.load(html);
  const weeks = {};
  let active = null;
  $("div.castit-weekpanel").each((_, panel) => {
    const week = Number($(panel).attr("data-week"));
    if (!week || weeks[week]) return;
    const days = {};
    $(panel).find("section.castit-day").each((_, day) => {
      const idx = weekdayIndex($(day).find(".castit-day__title").first().text());
      if (idx === null) return;
      days[idx] = $(day).find(".castit-dish").map((_, dish) => {
        const t = $(dish).find(".castit-dish__title").first();
        const d = $(dish).find(".castit-dish__desc").first();
        const title = (t.attr("data-sv") ?? t.text()).replace(/^"|[,\s]+$/g, "");
        if (!clean(title)) return null;
        const allergens = clean($(dish).find(".castit-dish__allergens").first().text())
          .split("•").map(clean).filter(Boolean);
        const out = makeDish(fixQuotes(title), { description: capitalize(clean(d.attr("data-sv") ?? d.text())), allergens });
        // Castit lists meat and fish as allergens, which is a better veg signal than keywords.
        if (allergens.length && !allergens.some((a) => MEAT_ALLERGENS.has(a.toLowerCase()))
          && !MEAT_WORDS.some((w) => `${out.title} ${out.description}`.toLowerCase().includes(w))) out.veg = true;
        const enTitle = clean(t.attr("data-en")).replace(/^"|[,\s]+$/g, "");
        const enDesc = clean(d.attr("data-en"));
        if (enTitle && enTitle !== clean(title)) out.en = { title: fixQuotes(enTitle), description: capitalize(enDesc) };
        return out;
      }).get().filter(Boolean);
    });
    if (!Object.keys(days).length) return;
    weeks[week] = days;
    if (active === null || $(panel).hasClass("is-active")) active = week;
  });
  if (active === null) throw new ScrapeError("no castit week panels found");
  return { week: active, days: weeks[active], weeks };
}

// ------------------------------------------------------ ostrastation.se

/**
 * Järnvägsrestaurangen Östra Station. Hand-edited text block starting with
 * "LUNCHMENY Vecka 49", then "Måndag den 30 november" headings each followed by
 * one dish per line, then a "Gäller hela veckan" section (added to every day)
 * and price lines, where we stop.
 */
export function parseOstraStation(html) {
  const $ = cheerio.load(html);
  const block = $("div.module.text").filter((_, el) => /lunchmeny\s+vecka\s*\d+/i.test($(el).text())).first();
  if (!block.length) throw new ScrapeError("could not find the LUNCHMENY block");

  const days = {};
  const weekly = [];
  let current = null; // array the next dish goes into
  let category = "";
  for (const line of textLines($, block)) {
    if (/^(måltidsdryck|pris\b|take ?away|välkommen)/i.test(line)) break;
    const idx = weekdayIndex(line);
    if (idx !== null && /\bden\b|\d/.test(line)) { current = days[idx] = []; continue; }
    if (/^gäller hela veckan/i.test(line)) { current = weekly; continue; }
    if (!current) continue; // heading lines before Monday
    if (current === weekly && /^dagens\s+\w+$/i.test(line)) { category = line; continue; }
    current.push(makeDish(capitalize(line), { category: current === weekly ? category : "" }));
  }
  if (!Object.keys(days).length) throw new ScrapeError("no weekday sections found");
  for (const idx of Object.keys(days)) days[idx].push(...weekly.map((d) => ({ ...d, allergens: [...d.allergens] })));
  return { week: weekFromText(textLines($, block).join("\n")), days };
}

// ----------------------------------------------------------- oktav.nu

/**
 * Restaurang Oktav (KMH). The first elementor tab holds "Meny vecka 49" and one
 * <p> per day: <b>Måndag</b><br>Dagens tallrik: …<br>Vegetariskt: …<br>Fisk: …
 * "Category: text" lines become categorised dishes.
 */
export function parseOktav(html) {
  const $ = cheerio.load(html);
  const tab = $("div.elementor-tab-content").filter((_, el) => /meny\s+vecka\s*\d+/i.test($(el).text())).first();
  if (!tab.length) throw new ScrapeError("could not find the 'Meny vecka' tab");

  const days = {};
  let current = null;
  for (const line of textLines($, tab)) {
    const idx = weekdayIndex(line);
    if (idx !== null && line.split(/\s+/).length === 1) { current = days[idx] = []; continue; }
    if (!current) continue;
    if (/^det vegetariska alternativet|^lunchen serveras/i.test(line)) { current = null; continue; }
    const m = /^([A-ZÅÄÖ][\wåäöé ]{2,25}):\s*(.+)$/.exec(line);
    let title = m ? m[2] : line;
    // "Dagens tallrik med X" under a category reads better as just "X".
    if (m && !/^dagens tallrik$/i.test(m[1])) title = capitalize(title.replace(/^dagens tallrik med\s+/i, ""));
    current.push(makeDish(title, { category: m ? m[1] : "" }));
  }
  if (!Object.keys(days).length) throw new ScrapeError("no weekday sections found");
  return { week: weekFromText(textLines($, tab).join("\n")), days };
}

// ----------------------------------------------------------- fetching

export const SCRAPERS = {
  brazilia: parseBrazilia,
  systerobror: parseSysterobror,
  castit: parseCastit,
  ostrastation: parseOstraStation,
  oktav: parseOktav,
  gastrogate: parseGastrogate,
};

async function getHtml(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, "Accept-Language": "sv-SE,sv;q=0.9,en;q=0.5" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new ScrapeError(`HTTP ${res.status}`);
  return res.text();
}

/**
 * Merge Gastrogate pages into one menu keyed by week. Pages drop days that have
 * passed (AlbaNova's is empty at the weekend) and the second page (…/1/) holds
 * another view: next week, or the full current week. The week of each page
 * comes from its dates, so pages can be combined whatever they show.
 * `week`/`days` are the first page's week, or null/{} when that page is empty.
 */
export function mergeGastrogate(pages, now = new Date()) {
  const weeks = {};
  let active = null;
  pages.forEach((html, i) => {
    let menu;
    try { menu = parseGastrogate(html, now); } catch (err) {
      if (err instanceof ScrapeError) return; // an empty page
      throw err;
    }
    if (!menu.week) return;
    if (i === 0) active = menu.week;
    weeks[menu.week] = { ...menu.days, ...weeks[menu.week] }; // earlier pages win for the same day
  });
  if (!Object.keys(weeks).length) throw new ScrapeError("no weekday sections found");
  return { week: active, days: active ? weeks[active] : {}, weeks };
}

// A page-wide holiday notice, for when a site swaps its menu for one
// ("Vi har stängt över jul och nyår. Vi öppnar igen måndag 11 januari 2027.").
const PAGE_CLOSED_RE = /(jul|sommar|semester|påsk)stängt|(stängt|stänger|stängd\b|closed).{0,60}(jul|nyår|sommar|semester|ledig|påsk|holiday|christmas|summer)|öppnar (igen|åter)|återöppnar|\breopen/i;

/** Short texts on the page that announce a closure, joined; null if none. */
export function closureFromPage(html) {
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, nav, footer").remove();
  const found = [];
  $("h1, h2, h3, h4, h5, p, li, td, strong, span").each((_, el) => {
    if ($(el).children("p, li, h1, h2, h3, h4, h5").length) return; // leaf-ish blocks only
    const text = clean($(el).text());
    if (text.length < 8 || text.length > 200 || !PAGE_CLOSED_RE.test(text)) return;
    if (!found.some((f) => f.includes(text) || text.includes(f))) found.push(text);
  });
  return found.length ? found.slice(0, 2).join(" ") : null;
}

export async function fetchWeekMenu(restaurant) {
  let pages;
  let parse;
  if (restaurant.scraper === "gastrogate") {
    const second = new URL("1/", restaurant.menuUrl).href;
    pages = await Promise.all([getHtml(restaurant.menuUrl), getHtml(second).catch(() => "")]);
    parse = () => mergeGastrogate(pages);
  } else {
    pages = [await getHtml(restaurant.menuUrl)];
    parse = () => SCRAPERS[restaurant.scraper](pages[0]);
  }
  const closure = closureFromPage(pages[0]);
  let menu;
  try {
    menu = parse();
  } catch (err) {
    // No menu found: maybe the site replaced it with a holiday notice.
    if (closure) return { week: null, days: {}, closure };
    throw err;
  }
  return closure ? { ...menu, closure } : menu;
}
