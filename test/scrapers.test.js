// Offline tests for the menu parsers, using trimmed copies of the real markup.
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBrazilia, parseKvartersmenyn, parseSysterobror } from "../lib/scrapers.js";

const KVARTERSMENYN = `
<p><b>VECKA 49, 2026</b></p>
<div class="meny"><strong>Måndag</strong><br>Wok med hoisinbakat fläsk, serveras med ris och koriander<br>
Soja, gluten, sulfiter, sesam<br>Rostad kyckling med potatis<br><br>
<strong>Tisdag</strong><br>Korv Stroganoff med ris<i style="opacity: 0.1;">pogre</i><br>
Senap, laktos<i style="opacity: 0.1;">bda</i><br>
<strong>Torsdag</strong><br />Punschlunch – ärtsoppa med fläsk<br />(Vi erbjuder även vegansk soppa.)<br />
<strong>Fredag</strong><br />Krämig taco, serveras med tortilla,<br />sallad och nachochips<br />Gluten, fläsk<br /><br />
<strong>Veckans veganska</strong><br />Falafeltallrik med hummus<br />Baljväxter, sesam<br />PRIS 115:-<br />89:- för ths medlemmar</div>`;

const BRAZILIA = `
<p>Denna vecka · vecka 49</p>
<div><div><p>Dagens lunch</p><h3>Onsdag</h3><p>2 december</p></div></div>
<div class="mt-5"><section><svg><path/></svg><h4>Julbords-onsdag</h4>
<p>Onsdagen den 2 december dukar vi upp lunchbuffén med julbordstema i stället för tacobuffé.</p></section></div>
<ul>
 <li><div class="mb-1"><h3>Måndag</h3><p>30 november</p></div><div class="min-w-0"><ul class="lunch-dishes">
  <li class="lunch-dish-categorized"><p class="lunch-dish-category">Fläsk</p><div><h4 class="lunch-dish-title">Ost och baconfylld chorizo</h4>
   <p class="lunch-dish-description">serveras med basmatiris.</p></div></li>
  <li class="lunch-dish-categorized"><p class="lunch-dish-category">Vegetarisk</p><div><h4 class="lunch-dish-title">Asiatisk nudelwok med tofu.</h4></div></li>
 </ul></div></li>
 <li><div class="mb-1"><h3>Fredag</h3><p>4 december</p></div><div class="min-w-0"><p>Publiceras inom kort.</p></div></li>
</ul>`;

const SYSTEROBROR = `
<div class="meny-vecka"><h2>V.49</h2></div>
<div class="meny-item"><h3>Måndag</h3><div class="content-arrow-wrapper"><div class="menu-content">
<p><img src="x.png"/>ONE PLANET PLATE max 0,5 kgco2e: Tofustroganoff serveras med quinoa 155kr</p>
<p>Korvgryta serveras med ris samt vitlökskräm</p></div></div>
<h3 class="highlight">Onsdag</h3><div class="content-arrow-wrapper"><div class="highlight-content"><span>IDAG</span></div>
<div class="menu-content highlight"><p>Pasta carbonara serveras med riven Grana padano</p></div></div></div>`;

test("kvartersmenyn (Nymble)", () => {
  const m = parseKvartersmenyn(KVARTERSMENYN);
  assert.equal(m.week, 49);
  const mon = m.days[0];
  assert.equal(mon[0].title, "Wok med hoisinbakat fläsk");
  assert.equal(mon[0].description, "Serveras med ris och koriander");
  assert.deepEqual(mon[0].allergens, ["Soja", "Gluten", "Sulfiter", "Sesam"]);
  assert.equal(mon[1].title, "Rostad kyckling med potatis");
  // the weekly vegan dish is added to every day; price lines are dropped
  assert.equal(mon.at(-1).title, "Falafeltallrik med hummus");
  assert.equal(mon.at(-1).category, "Veckans veganska");
  assert.ok(mon.at(-1).veg);
  // hidden <i> noise is removed
  assert.equal(m.days[1][0].title, "Korv Stroganoff med ris");
  assert.deepEqual(m.days[1][0].allergens, ["Senap", "Laktos"]);
  // parenthesised notes become the description
  assert.match(m.days[3][0].description, /vegansk soppa/);
  // wrapped lines are joined
  assert.equal(m.days[4][0].description, "Serveras med tortilla, sallad och nachochips");
  assert.equal(m.days[2], undefined);
});

test("brazilia", () => {
  const m = parseBrazilia(BRAZILIA);
  assert.equal(m.week, 49);
  assert.deepEqual(m.days[0].map((d) => d.category), ["Fläsk", "Vegetarisk"]);
  assert.equal(m.days[0][0].description, "Serveras med basmatiris");
  assert.ok(m.days[0][1].veg);
  assert.ok(!m.days[0][0].veg);
  assert.equal(m.days[2][0].title, "Julbords-onsdag");
  assert.equal(m.days[4], undefined); // "Publiceras inom kort" = not published yet
});

test("syster o bror", () => {
  const m = parseSysterobror(SYSTEROBROR);
  assert.equal(m.week, 49);
  const plate = m.days[0][0];
  assert.equal(plate.category, "One Planet Plate");
  assert.equal(plate.title, "Tofustroganoff");
  assert.equal(plate.price, "155 kr");
  assert.ok(plate.veg);
  assert.equal(m.days[2][0].title, "Pasta carbonara");
});
