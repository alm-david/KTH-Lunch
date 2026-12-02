// Offline tests for reading a menu published as an image. No network, no API calls:
// fetch is stubbed and the Claude client is a fake that returns parsed output.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { findMenuImage, readMenuImages, toWeekMenu } from "../lib/imageMenu.js";

// Trimmed copy of thskth.se's markup: heading widget, then a lazy-loaded image widget.
const THS_PAGE = `
<div class="elementor-element"><div class="elementor-widget-container"><h3>Veckans meny</h3></div></div>
<div class="elementor-element"><h3>Bistro</h3><p>Liten kaffe 10 kr</p></div>
<div class="elementor-element elementor-widget-heading"><div class="elementor-widget-container">
  <h4 class="elementor-heading-title">Veckans meny</h4></div></div>
<div class="elementor-element elementor-widget-image"><div class="elementor-widget-container">
  <img src="data:image/svg+xml,%3Csvg%3E%3C/svg%3E"
    data-lazy-srcset="https://thskth.se/wp-content/uploads/2026/11/svenska-3-768x1086.png 768w, https://thskth.se/wp-content/uploads/2026/11/svenska-3-1086x1536.png 1086w, https://thskth.se/wp-content/uploads/2026/11/svenska-3.png 1414w"
    data-lazy-src="https://thskth.se/wp-content/uploads/2026/11/svenska-3-768x1086.png" />
  <noscript><img src="https://thskth.se/wp-content/uploads/2026/11/svenska-3-768x1086.png" /></noscript>
</div></div>`;

test("finds the weekly menu image after its heading, at a readable size", () => {
  const url = findMenuImage(THS_PAGE, "https://thskth.se/sv/nymble");
  assert.equal(url, "https://thskth.se/wp-content/uploads/2026/11/svenska-3-1086x1536.png");
  // The first "Veckans meny" heading has no image after it before the next section, so it is skipped.
  assert.equal(findMenuImage(THS_PAGE, "https://thskth.se/", 800), "https://thskth.se/wp-content/uploads/2026/11/svenska-3-768x1086.png");
});

test("a page without the image is an error, not an empty menu", () => {
  assert.throws(() => findMenuImage("<h4>Veckans meny</h4><p>Kommer snart</p>", "https://thskth.se/"), /could not find/);
});

const PARSED = {
  week: 49,
  days: [
    {
      day: "monday",
      dishes: [
        { title_sv: "Falafeltallrik", description_sv: "med grönsaker, quinoa och hummus", title_en: "Falafel plate", description_en: "with vegetables, quinoa and hummus", allergens: ["Baljväxter", "Sesam"], vegan: true },
        { title_sv: "Rostad kyckling", description_sv: "med potatis och röd stark sås", title_en: "Roast chicken", description_en: "with potatoes and hot red sauce", allergens: ["Sulfiter"], vegan: false },
      ],
    },
    { day: "friday", dishes: [{ title_sv: "Fiskgryta", description_sv: "", title_en: "", description_en: "", allergens: [], vegan: false }] },
  ],
};

test("structured output becomes the usual week menu", () => {
  const menu = toWeekMenu(PARSED);
  assert.equal(menu.week, 49);
  const [falafel, chicken] = menu.days[0];
  assert.equal(falafel.title, "Falafeltallrik");
  assert.equal(falafel.description, "Med grönsaker, quinoa och hummus");
  assert.equal(falafel.veg, true);
  assert.deepEqual(falafel.allergens, ["Baljväxter", "Sesam"]);
  assert.deepEqual(falafel.en, { title: "Falafel plate", description: "with vegetables, quinoa and hummus" });
  assert.equal(chicken.veg, false);
  assert.equal(menu.days[4][0].en, undefined); // no English text → stays Swedish
  assert.throws(() => toWeekMenu({ week: 49, days: [] }), /no dishes/);
});

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

test("readMenuImages sends both images and handles refusals", async () => {
  globalThis.fetch = async () => new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "content-type": "image/png" } });
  let request;
  const fake = (response) => ({ beta: { messages: { parse: async (params) => { request = params; return response; } } } });

  const menu = await readMenuImages(["https://x/sv.png", "https://x/en.png"], fake({ stop_reason: "end_turn", parsed_output: PARSED }));
  assert.equal(menu.days[0].length, 2);
  const images = request.messages[0].content.filter((b) => b.type === "image");
  assert.equal(images.length, 2);
  assert.equal(images[0].source.media_type, "image/png");
  assert.equal(request.output_config.format.type, "json_schema");

  await assert.rejects(readMenuImages(["https://x/sv.png"], fake({ stop_reason: "refusal", parsed_output: null })), /declined/);
});
