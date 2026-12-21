// Offline tests for the menu parsers, using trimmed copies of the real markup.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeGastrogate, parseBrazilia, parseCastit, parseGastrogate, parseOktav, parseOstraStation, parseSysterobror } from "../lib/scrapers.js";
import { todayMenu } from "../lib/menus.js";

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
<div class="menu-content highlight"><p>Pasta carbonara serveras med riven Grana padano</p></div></div></div>
<div class="et_pb_text_inner"><h3>Alltid på menyn</h3>
<p>Caesarsallad med kyckling &amp; bacon <strong>165kr</strong><br />Caesarsallad med halloumi <strong>165kr </strong>Caesarsallad med räkor <strong>169kr</strong><br />Halloumiburgare <strong>172kr </strong></p></div>`;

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
  assert.deepEqual(m.always.map((d) => [d.title, d.price]), [
    ["Caesarsallad med kyckling & bacon", "165 kr"],
    ["Caesarsallad med halloumi", "165 kr"],
    ["Caesarsallad med räkor", "169 kr"],
    ["Halloumiburgare", "172 kr"],
  ]);
  assert.equal(m.always[0].category, "Alltid på menyn");
  // Served alongside the day's dishes, but not on a day without a menu.
  const r = { scraper: "systerobror" };
  const today = todayMenu(r, { status: "fulfilled", value: m }, "2026-12-02");
  assert.equal(today.dishes.length, 1 + 4);
  assert.equal(todayMenu(r, { status: "fulfilled", value: m }, "2026-12-03").status, "not_published");
});

const CASTIT = `
<div class="castit-weekpanel is-active" data-week="49" data-menu-id="152">
 <section class="castit-day"><h3 class="castit-day__title">Måndag</h3>
  <div class="castit-dish"><div class="castit-dish__left">
   <div class="castit-dish__title" data-sv="Indonesisk Bami goreng" data-en="Indonesian Fried Noodles"><span>Indonesisk Bami goreng</span></div>
   <div class="castit-dish__desc" data-sv="med nudlar och krispig soyafärs" data-en="with noodles and crispy soy mince"><span>med nudlar</span></div>
   <div class="castit-dish__allergens" title="Gluten, Soja">Gluten • Soja</div></div></div>
  <div class="castit-dish"><div class="castit-dish__left">
   <div class="castit-dish__title" data-sv="Hot sweet and sour&quot; Sechuankyckling" data-en="&quot;Hot sweet and sour&quot; Szechuan chicken"><span>x</span></div>
   <div class="castit-dish__desc" data-sv="med jasminris" data-en="with jasmine rice"></div>
   <div class="castit-dish__allergens">Soja • Fågel</div></div></div>
 </section>
</div>
<div class="castit-weekpanel" data-week="50" data-menu-id="162">
 <section class="castit-day"><h3 class="castit-day__title">Tisdag</h3>
  <div class="castit-dish"><div class="castit-dish__title" data-sv="Stekt strömming" data-en="Fried herring"></div>
   <div class="castit-dish__allergens">Fisk</div></div>
 </section>
</div>`;

test("castit (Nordrest): both weeks, English text, veg from allergens", () => {
  const menu = parseCastit(CASTIT);
  assert.equal(menu.week, 49);
  assert.deepEqual(Object.keys(menu.weeks), ["49", "50"]);
  const [bami, chicken] = menu.days[0];
  assert.equal(bami.title, "Indonesisk Bami goreng");
  assert.equal(bami.description, "Med nudlar och krispig soyafärs");
  assert.deepEqual(bami.allergens, ["Gluten", "Soja"]);
  assert.equal(bami.veg, true); // no meat or fish allergen
  assert.equal(bami.en.title, "Indonesian Fried Noodles");
  assert.equal(chicken.title, '"Hot sweet and sour" Sechuankyckling');
  assert.equal(chicken.veg, false);
  assert.equal(menu.weeks[50][1][0].title, "Stekt strömming");
});

test("multi-week menus use the requested week", () => {
  const menu = parseCastit(CASTIT);
  const r = { scraper: "castit", lunch: null };
  const next = todayMenu(r, { status: "fulfilled", value: menu }, "2026-12-08"); // Tuesday, week 50
  assert.equal(next.status, "ok");
  assert.equal(next.dishes[0].title, "Stekt strömming");
  const sat = todayMenu(r, { status: "fulfilled", value: menu }, "2026-12-05");
  assert.equal(sat.status, "no_lunch");
});

const OSTRA = `
<div class="module text"><h2>Lunchmeny – svensk husmanskost</h2></div>
<div class="module text"><p class="headline"><span>LUNCHMENY Vecka 49<br></span></p><p class="smallsubtitle">Vardagar 10.00-14.30</p>
<p class="subtitle"><br>Måndag den 30 november</p><p class="bodytext"><em>Stekt salt sill med löksås<br>Fläsknoisette med stekt potatis</em></p>
<p class="bodytext"><em><br></em><span style="font-size: 24px;">Tisdag den 1 december<br></span><em>Raggmunk med stekt fläsk<br><br></em></p>
<p class="bodytext"><em>Fiskgratäng<br></em>korv stroganoff<br><br><span>Torsdag den 3 december</span></p>
<p class="bodytext">Flygande Jakob</p>
<p class="bodytext"><span>Gäller hela veckan<br></span>Dagens vegetariska<br>Bakad potatis med röra<br><br><span>Måltidsdryck, sallad, bröd, kaffe och kaka</span></p>
<p class="subtitle">Pris: 166 kr, gäller vardagar under lunchtid</p></div>`;

test("östra station: hand-edited day headings and weekly dish", () => {
  const menu = parseOstraStation(OSTRA);
  assert.equal(menu.week, 49);
  assert.deepEqual(menu.days[0].map((d) => d.title), ["Stekt salt sill med löksås", "Fläsknoisette med stekt potatis", "Bakad potatis med röra"]);
  // headings and dishes mixed inside one <p>
  assert.deepEqual(menu.days[1].map((d) => d.title), ["Raggmunk med stekt fläsk", "Fiskgratäng", "Korv stroganoff", "Bakad potatis med röra"]);
  assert.deepEqual(menu.days[3].map((d) => d.title), ["Flygande Jakob", "Bakad potatis med röra"]);
  const veg = menu.days[3][1];
  assert.equal(veg.category, "Dagens vegetariska");
  assert.equal(veg.veg, true);
});

const OKTAV = `
<div class="elementor-tab-content" data-tab="1"><p><b>Meny vecka 49</b></p>
<p><b>Lunchen serveras måndag till fredag mellan 11:00-14:00</b></p>
<p><b>Måndag</b><br> Dagens tallrik: Rostad potatis med paprikakräm<br> Vegetariskt: Dagens tallrik med zucchini och smörbönor<br> Fisk: Dagens tallrik med ugnsbakad kolja<br></p>
<p><b>Torsdag</b><br> Kött: Dagens tallrik med lammfärslimpa<br> Pannkakor med sylt och grädde</p>
<p>&nbsp;</p><p><b>Det vegetariska alternativet går alltid att få som veganskt</b></p></div>
<div class="elementor-tab-content" data-tab="2"><p>Förbeställning</p></div>`;

test("oktav: category lines per day", () => {
  const menu = parseOktav(OKTAV);
  assert.equal(menu.week, 49);
  assert.deepEqual(menu.days[0].map((d) => [d.category, d.title]), [
    ["Dagens tallrik", "Rostad potatis med paprikakräm"],
    ["Vegetariskt", "Zucchini och smörbönor"],
    ["Fisk", "Ugnsbakad kolja"],
  ]);
  assert.equal(menu.days[0][1].veg, true);
  assert.deepEqual(menu.days[3].map((d) => d.title), ["Lammfärslimpa", "Pannkakor med sylt och grädde"]);
});

const GASTROGATE = `
<table class="table lunch_menu animation">
 <thead class="lunch-day-header"><tr><th class="menu_header" colspan="3"><h3>Måndag 30 november</h3></th></tr></thead>
 <tbody class="lunch-day-content"><tr class="lunch-menu-item"><td class="td_title">
  Wok med hoisinbakat fläsk, serveras med ris och koriander<br> Rostad kyckling med potatis och röd stark sås </td>
  <td class="td_price"><strong class="price-tag">115 kr</strong></td></tr></tbody>
 <thead class="lunch-day-header"><tr><th class="menu_header" colspan="3"><h3>Torsdag 3 december</h3></th></tr></thead>
 <tbody class="lunch-day-content"><tr class="lunch-menu-item"><td class="td_title">
  Punschlunch – ärtsoppa med fläsk, pannkakor (Vi erbjuder även vegansk soppa.)<br>Falafel med hummus</td></tr></tbody>
</table>`;

test("gastrogate (Nymble): days from headings, week from the dates", () => {
  const menu = parseGastrogate(GASTROGATE, new Date("2026-12-02T10:00:00Z"));
  assert.equal(menu.week, 49);
  assert.deepEqual(menu.days[0].map((d) => [d.title, d.description]), [
    ["Wok med hoisinbakat fläsk", "Serveras med ris och koriander"],
    ["Rostad kyckling med potatis och röd stark sås", ""],
  ]);
  assert.equal(menu.days[3][0].title, "Punschlunch – ärtsoppa med fläsk, pannkakor");
  assert.equal(menu.days[3][0].description, "Vi erbjuder även vegansk soppa");
  assert.equal(menu.days[3][1].veg, true);
});

test("gastrogate (AlbaNova): a capitalised name, then its sides, with the row's own price", () => {
  const html = `<table class="table lunch_menu animation">
   <thead class="lunch-day-header"><tr><th><h3>Måndag 14 december</h3></th></tr></thead>
   <tbody class="lunch-day-content">
    <tr class="lunch-menu-item"><td class="td_title">CHICKEN KOREAN BBQ<br />
rice, "kimchesalad", limedip</td><td class="td_price"><strong class="price-tag">150 kr</strong></td></tr>
    <tr class="lunch-menu-item"><td class="td_title">PUMPAKRISPIGA GRÖNSAKSBULLAR<br />Rostade rotfrukter</td>
     <td class="td_price"><strong class="price-tag">130 kr</strong></td></tr>
   </tbody></table>`;
  const menu = parseGastrogate(html, new Date("2026-12-13T10:00:00Z"));
  assert.equal(menu.week, 51);
  assert.deepEqual(menu.days[0].map((d) => [d.title, d.description, d.price, d.veg]), [
    ["CHICKEN KOREAN BBQ", 'Rice, "kimchesalad", limedip', "150 kr", false],
    ["PUMPAKRISPIGA GRÖNSAKSBULLAR", "Rostade rotfrukter", "130 kr", true],
  ]);
});

test("gastrogate: an empty page (AlbaNova at the weekend) falls back to the second page", () => {
  const empty = `<table class="table lunch_menu animation"></table>`;
  const next = GASTROGATE.replaceAll("30 november", "7 december").replaceAll("3 december", "10 december");
  const menu = mergeGastrogate([empty, next], new Date("2026-12-06T10:00:00Z"));
  assert.equal(menu.week, null);
  assert.deepEqual(Object.keys(menu.weeks), ["50"]);
  assert.equal(menu.weeks[50][0][0].title, "Wok med hoisinbakat fläsk");
  assert.throws(() => mergeGastrogate([empty, ""]), /no weekday sections/);
});

test("gastrogate: pages for the same week are merged, the first page winning", () => {
  const firstOnlyThursday = GASTROGATE.replace(/<thead[^]*?<\/tbody>/, ""); // drops Monday
  const menu = mergeGastrogate([firstOnlyThursday, GASTROGATE], new Date("2026-12-02T10:00:00Z"));
  assert.equal(menu.week, 49);
  assert.deepEqual(Object.keys(menu.days), ["0", "3"]);
});

test("week numbers from dates around new year", async () => {
  const { weekOfDayMonth } = await import("../lib/scrapers.js");
  assert.equal(weekOfDayMonth("Måndag 29 december", new Date("2027-01-02T10:00:00Z")), 53); // 2026 has 53 weeks
  assert.equal(weekOfDayMonth("Måndag 4 januari", new Date("2026-12-31T10:00:00Z")), 1);
  assert.equal(weekOfDayMonth("Måndag", new Date()), null);
});
