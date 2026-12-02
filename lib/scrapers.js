// Menu scrapers. Each parser turns a page's HTML into a week menu:
//   { week: 49 | null, days: { 0: [dish, ...], ... } }   (0 = Monday)
// and a dish is:
//   { title, description, category, allergens: [], price, veg }
// Parsers are pure functions of the HTML so they can be tested offline.

import * as cheerio from "cheerio";

const USER_AGENT = "Mozilla/5.0 (compatible; KTH-Lunch-Dashboard/1.0)";
const TIMEOUT_MS = 12_000;

export const WEEKDAYS_SV = ["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"];

const ALLERGENS = new Set([
  "gluten", "laktos", "mjölk", "ägg", "fisk", "skaldjur", "kräftdjur", "blötdjur",
  "nötter", "jordnötter", "soja", "sesam", "selleri", "senap", "lupin",
  "sulfiter", "sulfit", "citrus", "baljväxter", "fläsk", "vete", "råg", "korn",
]);
const VEG_WORDS = ["vegan", "vegetar", "tofu", "falafel", "quorn", "halloumi", "bönbiff",
  "grönsaksbiff", "one planet plate", "veckans gröna"];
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

const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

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

/** The allergens if `line` looks like an allergen list, else null. */
function allergenList(line) {
  const tokens = line.split(/[,/]| och /).map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (!tokens.length || tokens.some((t) => t.split(/\s+/).length > 2)) return null;
  const known = tokens.filter((t) => ALLERGENS.has(t)).length;
  if (known === 0 || known < tokens.length / 2) return null;
  return tokens.map(capitalize);
}

const isPriceLine = (line) => /\d+\s*(?::-|kr\b)/i.test(line) && line.length < 60;

function weekFromText(text) {
  const m = /vecka\s*(\d{1,2})\b/i.exec(text) || /\bv\.?\s*(\d{1,2})\b/i.exec(text);
  return m ? Number(m[1]) : null;
}

// -------------------------------------------------- kvartersmenyn.se

/**
 * Restaurant page on kvartersmenyn.se (used for Nymble).
 * One <div class="meny"> with <strong>Day</strong> headings and <br>-separated
 * lines: a dish, optionally followed by an allergen line. The site sprinkles
 * invisible <i> noise into the text, which we drop.
 */
export function parseKvartersmenyn(html) {
  const $ = cheerio.load(html);
  const block = $("div.meny").first();
  if (!block.length) throw new ScrapeError("could not find the menu block (div.meny)");
  block.find("i").remove();

  const sections = [{ heading: "", lines: [] }];
  let buf = "";
  const flush = () => {
    const line = clean(buf);
    if (line) sections.at(-1).lines.push(line);
    buf = "";
  };
  const walk = (node) => {
    for (const child of node.children ?? []) {
      if (child.type === "text") buf += child.data;
      else if (child.type === "tag" && child.name === "br") flush();
      else if (child.type === "tag" && child.name === "strong") {
        flush();
        sections.push({ heading: clean($(child).text()), lines: [] });
      } else if (child.type === "tag") walk(child);
    }
  };
  walk(block.get(0));
  flush();

  const days = {};
  const weekly = [];
  for (const { heading, lines } of sections) {
    const idx = weekdayIndex(heading);
    const dishes = linesToDishes(lines, idx === null ? heading : "");
    if (idx !== null) days[idx] = dishes;
    else if (heading) weekly.push(...dishes);
  }
  for (const idx of Object.keys(days)) {
    if (idx < 5) days[idx] = [...days[idx], ...weekly.map((d) => ({ ...d }))];
  }
  return { week: weekFromText($.root().text()), days };
}

function linesToDishes(lines, category) {
  // Re-join dish names wrapped onto two lines ("..., serveras med tortilla,")
  const merged = [];
  let carry = "";
  for (let line of lines) {
    if (carry) line = `${carry} ${line}`;
    carry = "";
    if (line.endsWith(",")) carry = line;
    else merged.push(line);
  }
  if (carry) merged.push(carry.replace(/,$/, ""));

  const dishes = [];
  for (const line of merged) {
    const allergens = allergenList(line);
    const last = dishes.at(-1);
    if (last && allergens) last.allergens = allergens;
    else if (last && line.startsWith("(")) {
      last.description = clean(`${last.description} ${line.replace(/^[(\s]+|[)\s]+$/g, "")}`);
    } else if (isPriceLine(line)) continue; // prices are shown per restaurant instead
    else dishes.push(makeDish(line, { category }));
  }
  return dishes;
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
  return { week: weekFromText($(".meny-vecka").text()), days };
}

// ----------------------------------------------------------- fetching

export const SCRAPERS = {
  kvartersmenyn: parseKvartersmenyn,
  brazilia: parseBrazilia,
  systerobror: parseSysterobror,
};

export async function fetchWeekMenu(restaurant) {
  const res = await fetch(restaurant.menuUrl, {
    headers: { "User-Agent": USER_AGENT, "Accept-Language": "sv-SE,sv;q=0.9,en;q=0.5" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new ScrapeError(`HTTP ${res.status}`);
  return SCRAPERS[restaurant.scraper](await res.text());
}
