// Menus published only as an image: Restaurang Nymble (THS) posts its weekly
// lunch menu as a picture, in Swedish and in English, on thskth.se.
//
// We find the two image URLs on THS's restaurant pages and ask Claude to read
// both at once into structured JSON. The result is cached by image URL (in
// Redis when configured), and THS uploads a new image each week, so Claude is
// called about once a week. Needs ANTHROPIC_API_KEY; without it the card says
// "Couldn't fetch the menu" and links to THS.

import { createHash } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as cheerio from "cheerio";
import { z } from "zod";
import { redis } from "./redis.js";
import { makeDish, ScrapeError } from "./scrapers.js";

const USER_AGENT = "Mozilla/5.0 (compatible; KTH-Lunch-Dashboard/1.0)";
const MODEL = "claude-opus-5-5";
const CACHE_SECONDS = 8 * 24 * 3600;
const HEADINGS = /^(veckans meny|this week'?s menu)$/i;

// ------------------------------------------------- finding the image URLs

/**
 * The weekly menu image on a THS restaurant page: the first image after a
 * "Veckans meny" / "This week's menu" heading. Images are lazy-loaded, so the
 * real URL is in data-lazy-srcset / data-lazy-src (or a <noscript> copy).
 * Picks the largest size up to `maxWidth` px, which is plenty for reading text.
 */
export function findMenuImage(html, baseUrl, maxWidth = 1100) {
  const $ = cheerio.load(html);
  const heading = $("h2, h3, h4").filter((_, h) => HEADINGS.test($(h).text().trim())).toArray()
    .find((h) => imageAfter($, h));
  if (!heading) throw new ScrapeError("could not find the weekly menu image");
  const img = imageAfter($, heading);

  const srcset = img.attr("data-lazy-srcset") || img.attr("srcset") || "";
  const sizes = srcset.split(",").map((s) => s.trim().split(/\s+/))
    .map(([url, w]) => ({ url, width: parseInt(w, 10) || 0 }))
    .filter((s) => s.url && s.width);
  const fitting = sizes.filter((s) => s.width <= maxWidth).sort((a, b) => b.width - a.width);
  const url = fitting[0]?.url || img.attr("data-lazy-src") || noscriptSrc($, img) || img.attr("src");
  if (!url || url.startsWith("data:")) throw new ScrapeError("menu image has no usable URL");
  return new URL(url, baseUrl).href;
}

/** The first real <img> in the elements that follow the heading's widget. */
function imageAfter($, heading) {
  let widget = $(heading).closest(".elementor-element");
  if (!widget.length) widget = $(heading);
  for (let el = widget.next(); el.length; el = el.next()) {
    const img = el.find("img").filter((_, i) => /uploads/.test(`${$(i).attr("data-lazy-src")} ${$(i).attr("src")}`)).first();
    if (img.length) return img;
    if (el.find("h2, h3, h4").length) return null; // reached the next section
  }
  return null;
}

function noscriptSrc($, img) {
  const html = img.parent().find("noscript").html() ?? "";
  return /src="([^"]+)"/.exec(html)?.[1];
}

// ------------------------------------------------------- reading the image

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"];

const MenuSchema = z.object({
  week: z.number().int().nullable().describe("The week number printed on the menu, or null if none"),
  days: z.array(z.object({
    day: z.enum(DAYS),
    dishes: z.array(z.object({
      title_sv: z.string().describe("Dish name in Swedish, sentence case (not ALL CAPS)"),
      description_sv: z.string().describe("Swedish description line, or empty string"),
      title_en: z.string().describe("The same dish's name on the English menu, sentence case"),
      description_en: z.string().describe("English description line, or empty string"),
      allergens: z.array(z.string()).describe("Allergens as printed on the Swedish menu"),
      vegan: z.boolean().describe("True if the dish is marked vegan/vegetarian (e.g. a VEGAN badge)"),
    })),
  })),
});

const PROMPT = `These are the Swedish and English versions of one restaurant's weekly lunch menu.
Read every weekday and every dish exactly as printed. Do not invent, translate or correct dishes:
copy the Swedish text from the Swedish image and the English text from the English image, matching
dishes by position. Write dish names in sentence case. Leave out prices and general notes.`;

/** Turn Claude's structured output into the parser format used everywhere else. */
export function toWeekMenu(parsed) {
  const days = {};
  for (const { day, dishes } of parsed.days) {
    const idx = DAYS.indexOf(day);
    if (idx < 0) continue;
    days[idx] = dishes.filter((d) => d.title_sv.trim()).map((d) => {
      const dish = makeDish(d.title_sv, { description: d.description_sv, allergens: d.allergens });
      if (d.vegan) dish.veg = true;
      if (d.title_en.trim() && d.title_en.trim() !== dish.title) {
        dish.en = { title: d.title_en.trim().replace(/\.$/, ""), description: d.description_en.trim().replace(/\.$/, "") };
      }
      return dish;
    });
  }
  if (!Object.keys(days).length) throw new ScrapeError("no dishes found in the menu image");
  return { week: parsed.week, days };
}

async function fetchImage(url) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new ScrapeError(`image HTTP ${res.status}`);
  const type = (res.headers.get("content-type") ?? "").split(";")[0];
  const mediaType = ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(type) ? type : "image/png";
  return { type: "image", source: { type: "base64", media_type: mediaType, data: Buffer.from(await res.arrayBuffer()).toString("base64") } };
}

/** Ask Claude to read the menu images. `client` is injectable for tests. */
export async function readMenuImages(imageUrls, client = new Anthropic()) {
  const images = await Promise.all(imageUrls.map(fetchImage));
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    // Reading a menu is easy: low effort keeps it fast enough for a serverless function.
    output_config: { effort: "low", format: betaZodOutputFormat(MenuSchema) },
    // If a request is ever declined by a safety classifier, retry on a fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages: [{ role: "user", content: [...images, { type: "text", text: PROMPT }] }],
  });
  if (response.stop_reason === "refusal") throw new ScrapeError("the model declined to read the menu");
  if (!response.parsed_output) throw new ScrapeError(`could not read the menu (stop reason ${response.stop_reason})`);
  return toWeekMenu(response.parsed_output);
}

// ------------------------------------------------------------- caching

const memory = new Map(); // key -> Promise<menu>, for local dev and warm instances

async function cached(key, compute) {
  if (memory.has(key)) return memory.get(key);
  const db = redis();
  const promise = (async () => {
    const hit = db ? await db.get(key) : null;
    if (hit) return typeof hit === "string" ? JSON.parse(hit) : hit;
    const menu = await compute();
    if (db) await db.set(key, JSON.stringify(menu), { ex: CACHE_SECONDS });
    return menu;
  })();
  memory.set(key, promise);
  promise.catch(() => memory.delete(key)); // let a failed read be retried
  return promise;
}

// ---------------------------------------------------------------- entry

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, "Accept-Language": "sv-SE,sv;q=0.9,en;q=0.5" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new ScrapeError(`HTTP ${res.status}`);
  return res.text();
}

/** restaurant.menuUrl is the Swedish page, restaurant.menuUrlEn the English one. */
export async function fetchImageMenu(restaurant) {
  const pages = [restaurant.menuUrl, restaurant.menuUrlEn].filter(Boolean);
  const urls = await Promise.all(pages.map(async (page) => findMenuImage(await fetchHtml(page), page)));
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    throw new ScrapeError("ANTHROPIC_API_KEY is not set, so the menu image can't be read");
  }
  const key = `lunch:menu-image:${createHash("sha256").update(urls.join("|")).digest("hex").slice(0, 32)}`;
  return cached(key, () => readMenuImages(urls));
}
