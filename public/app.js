"use strict";

const BUSY_COLORS = { 1: "#3f8f52", 2: "#c99400", 3: "#e07a2e", 4: "#d2402c", none: "#9a948d" };
const CAMPUS = [59.35, 18.0685];
const EMPTY_BUSY = { level: null, label: "No recent reports", count: 0, minutesAgo: null };

let menus = null;     // /api/menus payload
let busy = {};        // restaurant id -> busy summary
const markers = {};   // restaurant id -> Leaflet marker
let map;

/* ---------- time (always Stockholm) ---------- */
function stockholmNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** Date to show. `?day=0..4` previews another weekday of this week (handy on weekends). */
function targetDate() {
  const { date } = stockholmNow();
  const day = new URLSearchParams(location.search).get("day");
  if (day === null || !/^[0-6]$/.test(day)) return date;
  const d = new Date(`${date}T12:00:00Z`);
  const today = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() + Number(day) - today);
  return d.toISOString().slice(0, 10);
}

function lunchState(r) {
  const [start, end] = r.lunchHours;
  const { time } = stockholmNow();
  if (menus.weekdayIndex >= 5) return { cls: "closed", text: "Closed today", open: false };
  if (time < start) return { cls: "later", text: `Lunch from ${start}`, open: false };
  if (time < end) return { cls: "open", text: `Serving until ${end}`, open: true };
  return { cls: "over", text: `Lunch over (${start}–${end})`, open: false };
}

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const busyOf = (id) => busy[id] ?? EMPTY_BUSY;
const colorOf = (b) => BUSY_COLORS[b.level ?? "none"];

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 3200);
}

/* ---------- card pieces ---------- */
function busyBlock(b) {
  const meta = b.count
    ? `${b.count} report${b.count === 1 ? "" : "s"} · latest ${b.minutesAgo === 0 ? "just now" : `${b.minutesAgo} min ago`}`
    : "Be the first to report";
  return `
    <div class="busy" data-level="${b.level ?? ""}">
      <div class="busy-top">
        <span class="busy-label">${esc(b.level ? b.label : "No recent reports")}</span>
        <span class="busy-meta">${esc(meta)}</span>
      </div>
      <div class="meter" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    </div>`;
}

function dishItem(d) {
  const tags = [
    d.category ? `<span class="tag">${esc(d.category)}</span>` : "",
    d.veg ? `<span class="tag veg" title="Detected from the menu text">Veg</span>` : "",
  ].join("");
  return `
    <li class="dish ${d.veg ? "is-veg" : ""}">
      ${tags ? `<div class="tags">${tags}</div>` : ""}
      <div class="dish-top">
        <span class="dish-title">${esc(d.title)}</span>
        ${d.price ? `<span class="dish-price">${esc(d.price)}</span>` : ""}
      </div>
      ${d.description ? `<span class="dish-desc">${esc(d.description)}</span>` : ""}
      ${d.allergens.length ? `<span class="allergens">Contains: ${esc(d.allergens.join(", "))}</span>` : ""}
    </li>`;
}

function menuBlock(r) {
  const m = r.menu;
  const body = m.status === "ok"
    ? `<ul class="dishes">${m.dishes.map(dishItem).join("")}</ul>
       <p class="no-veg">No vegetarian dish found on today's menu.</p>`
    : `<div class="notice">${esc(m.message)} <a href="${esc(r.menuUrl)}" target="_blank" rel="noopener">Check their site</a>.</div>`;
  return `${body}<p class="price-line">${esc(r.price)}</p>`;
}

function reportBlock(r) {
  const btns = Object.entries(menus.levels).map(([lvl, label]) => `
      <button type="button" data-report="${esc(r.id)}" data-level="${lvl}">
        <i style="background:${BUSY_COLORS[lvl]}"></i>${esc(label)}
      </button>`).join("");
  return `
    <div class="report">
      <p class="report-q">How busy is ${esc(r.short)} right now?</p>
      <div class="report-btns">${btns}</div>
      <div class="card-links">
        <a href="${esc(r.menuUrl)}" target="_blank" rel="noopener">Menu source ↗</a>
        <a href="${esc(r.website)}" target="_blank" rel="noopener">Restaurant website ↗</a>
      </div>
    </div>`;
}

/* ---------- rendering ---------- */
function renderCards() {
  document.getElementById("cards").innerHTML = menus.restaurants.map((r) => `
    <article class="card" id="r-${esc(r.id)}">
      <div class="card-head">
        <div>
          <h2>${esc(r.name)}</h2>
          <p class="addr">${esc(r.address)} · <button type="button" data-focus="${esc(r.id)}">Show on map</button></p>
        </div>
        <span data-chip="${esc(r.id)}"></span>
      </div>
      <div data-busy="${esc(r.id)}">${busyBlock(busyOf(r.id))}</div>
      ${menuBlock(r)}
      ${reportBlock(r)}
    </article>`).join("");
  renderChips();
}

function renderChips() {
  for (const r of menus.restaurants) {
    const s = lunchState(r);
    const el = document.querySelector(`[data-chip="${CSS.escape(r.id)}"]`);
    if (el) el.innerHTML = `<span class="chip ${s.cls}">${esc(s.text)}</span>`;
  }
}

function renderStats() {
  const rs = menus.restaurants;
  const serving = rs.filter((r) => lunchState(r).open).length;
  const reported = rs.filter((r) => busyOf(r.id).level);
  const quietest = reported.sort((a, b) => busyOf(a.id).score - busyOf(b.id).score)[0];
  const vegCount = rs.reduce((n, r) => n + r.menu.dishes.filter((d) => d.veg).length, 0);
  const stats = [
    `<strong>${rs.length}</strong> restaurants`,
    `<strong>${serving}</strong> serving lunch now`,
    `<strong>${vegCount}</strong> vegetarian dishes today`,
  ];
  if (quietest) stats.push(`Quietest right now: <strong>${esc(quietest.short)}</strong>`);
  document.getElementById("stats").innerHTML = stats.map((s) => `<span class="stat">${s}</span>`).join("");
}

function renderHeader() {
  const d = new Date(`${menus.date}T12:00:00Z`);
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  document.getElementById("today-date").textContent = `${menus.weekday} ${date} · Week ${menus.week}`;
  const fetched = new Date(menus.fetchedAt).toLocaleTimeString("sv-SE", {
    timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" });
  document.getElementById("updated").textContent = `Menus checked ${fetched}`;
}

/* ---------- map ---------- */
function pinIcon(r) {
  return L.divIcon({
    className: "",
    html: `<div class="pin" style="background:${colorOf(busyOf(r.id))}"><span>${esc(r.short.charAt(0))}</span></div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 40],
    popupAnchor: [0, -38],
  });
}

function popupHtml(r) {
  const b = busyOf(r.id);
  const first = r.menu.dishes.slice(0, 2).map((d) => `<p>• ${esc(d.title)}</p>`).join("");
  return `<div class="popup">
      <h3>${esc(r.name)}</h3>
      <p><strong style="color:${colorOf(b)}">${esc(b.level ? b.label : "No recent reports")}</strong>
         · lunch ${esc(r.lunchHours[0])}–${esc(r.lunchHours[1])}</p>
      ${first}
      <p><button type="button" data-goto="${esc(r.id)}">See full menu ↓</button></p>
    </div>`;
}

function initMap() {
  map = L.map("map", { scrollWheelZoom: false }).setView(CAMPUS, 16);
  // Standard OSM tiles: free for light use with attribution. For heavy traffic,
  // switch to a keyed provider (e.g. MapTiler or Stadia), see README.
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  // Leaflet stops click propagation inside popups, so wire popup buttons directly.
  map.on("popupopen", (e) => {
    const btn = e.popup.getElement()?.querySelector("[data-goto]");
    if (btn) btn.addEventListener("click", () => gotoCard(btn.dataset.goto));
  });
  document.getElementById("legend").innerHTML =
    Object.entries(menus.levels).map(([lvl, label]) => `<li><i style="background:${BUSY_COLORS[lvl]}"></i>${esc(label)}</li>`).join("") +
    `<li><i style="background:${BUSY_COLORS.none}"></i>No reports</li>`;
}

function renderMap() {
  if (!map) initMap();
  for (const r of menus.restaurants) {
    if (markers[r.id]) markers[r.id].setIcon(pinIcon(r)).setPopupContent(popupHtml(r));
    else markers[r.id] = L.marker([r.lat, r.lng], { icon: pinIcon(r), title: r.name, alt: r.name }).addTo(map).bindPopup(popupHtml(r));
  }
  if (!renderMap.fitted) {
    map.invalidateSize();
    map.fitBounds(menus.restaurants.map((r) => [r.lat, r.lng]), { padding: [40, 40], maxZoom: 17, animate: false });
    renderMap.fitted = true;
  }
}

function applyBusy(id, summary) {
  busy[id] = summary;
  if (!menus) return;
  const r = menus.restaurants.find((x) => x.id === id);
  if (!r) return;
  const slot = document.querySelector(`[data-busy="${CSS.escape(id)}"]`);
  if (slot) slot.innerHTML = busyBlock(summary);
  if (markers[id]) markers[id].setIcon(pinIcon(r)).setPopupContent(popupHtml(r));
}

/* ---------- data ---------- */
async function loadMenus() {
  try {
    const res = await fetch(`/api/menus?date=${targetDate()}`);
    if (!res.ok) throw new Error(String(res.status));
    menus = await res.json();
    renderHeader();
    renderCards();
    renderMap();
    renderStats();
  } catch {
    if (!menus) {
      document.getElementById("cards").innerHTML =
        `<div class="notice warn">Couldn't load the menus. Try reloading the page in a moment.</div>`;
    }
  }
}

async function loadBusy() {
  if (document.hidden) return;
  try {
    const res = await fetch("/api/busy");
    if (!res.ok) return;
    const all = await res.json();
    // Don't let a briefly cached poll overwrite the result of a report you just sent.
    for (const [id, s] of Object.entries(all)) {
      if (Date.now() - (loadBusy.sentAt?.[id] ?? 0) > 15_000) applyBusy(id, s);
    }
    if (menus) renderStats();
  } catch { /* offline: try again next tick */ }
}
loadBusy.sentAt = {};

async function report(id, level, btn) {
  const group = btn.closest(".report-btns");
  group.querySelectorAll("button").forEach((b) => (b.disabled = true));
  try {
    const res = await fetch("/api/busy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurant: id, level: Number(level) }),
    });
    const body = await res.json();
    if (body.busy) {
      applyBusy(id, body.busy);
      loadBusy.sentAt[id] = Date.now();
      renderStats();
    }
    if (res.ok) {
      btn.classList.add("sent");
      toast("Thanks, your report is in!");
    } else {
      toast(body.error || "Something went wrong.");
    }
  } catch {
    toast("Couldn't send your report. Are you online?");
  } finally {
    setTimeout(() => group.querySelectorAll("button").forEach((b) => (b.disabled = false)), 1500);
  }
}

function focusRestaurant(id) {
  const m = markers[id];
  if (!m) return;
  document.querySelector(".map-col").scrollIntoView({ behavior: "smooth", block: "start" });
  map.setView(m.getLatLng(), 17, { animate: true });
  m.openPopup();
}

function gotoCard(id) {
  const card = document.getElementById(`r-${id}`);
  if (!card) return;
  card.scrollIntoView({ behavior: "smooth", block: "start" });
  card.classList.add("flash");
  setTimeout(() => card.classList.remove("flash"), 1600);
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const rep = e.target.closest("[data-report]");
  if (rep) return report(rep.dataset.report, rep.dataset.level, rep);
  const f = e.target.closest("[data-focus]");
  if (f) return focusRestaurant(f.dataset.focus);
  const g = e.target.closest("[data-goto]");
  if (g) return gotoCard(g.dataset.goto);
});

const vegToggle = document.getElementById("veg-only");
try { vegToggle.checked = localStorage.getItem("vegOnly") === "1"; } catch { /* storage blocked */ }
const applyVeg = () => {
  document.getElementById("cards").classList.toggle("hide-meat", vegToggle.checked);
  try { localStorage.setItem("vegOnly", vegToggle.checked ? "1" : "0"); } catch { /* ignore */ }
};
vegToggle.addEventListener("change", applyVeg);
applyVeg();

function tick() {
  document.getElementById("clock").textContent = stockholmNow().time;
  if (menus) {
    renderChips();
    renderStats();
    if (menus.date !== targetDate()) loadMenus(); // the day changed while the tab was open
  }
}

Promise.all([loadBusy(), loadMenus()]).then(() => { if (menus) renderMap(); });
tick();
setInterval(tick, 30_000);
setInterval(loadBusy, 30_000);          // crowd levels change quickly
setInterval(loadMenus, 15 * 60_000);    // menus change slowly
document.addEventListener("visibilitychange", () => { if (!document.hidden) loadBusy(); });
