"use strict";
/* Two ways to settle lunch. Both run only on this device; nothing is sent anywhere.
   - Spin the wheel: choose places, spin, done.
   - Vote together: pass the phone around. Everyone swipes through the places in
     secret (Veto / OK / Yes!), then the result is revealed on a podium.
   Loaded after app.js and uses its globals (menus, ratings, evaluate, sortedRestaurants,
   openState, routeUrl, t, esc, loc, lang, gotoCard). */

Object.assign(STRINGS.en, {
  "pick.decide": "Can't decide?",
  "spin.open": "Spin the wheel",
  "vote.open": "Vote together",
  "pick.close": "Close",
  "pick.soundOn": "Sound on",
  "pick.soundOff": "Sound off",
  "pick.useFilters": "Match my filters",
  "pick.all": "All",
  "pick.none": "None",
  "pick.chosen": (n) => `${n} ${n === 1 ? "place" : "places"} chosen`,
  "pick.needTwo": "Choose at least 2 places.",
  "pick.showPlace": "Show the place",
  "pick.route": "Walk there ↗",
  "pick.edit": "Change places",
  "pick.dish": "Today: {dish}",
  "spin.title": "Spin the wheel",
  "spin.setupTitle": "What goes on the wheel?",
  "spin.setupIntro": "Tick the places you'd be happy with. The wheel picks one at random.",
  "spin.toWheel": "To the wheel",
  "spin.orVote": "Lunching with others? Vote together instead",
  "spin.tapHint": "Tap the wheel or press Spin!",
  "spin.spin": "Spin!",
  "spin.again": "Spin again",
  "spin.without": (name) => `Not ${name}? Spin without it`,
  "spin.messages": ["Consulting the lunch gods…", "Sniffing the kitchens…", "Checking the queues…",
    "Asking a hungry student…", "Round and round it goes…", "Weighing the meatballs…"],
  "spin.winner": "The wheel has spoken!",
  "vote.title": "Vote together",
  "vote.setupTitle": "What's on the ballot?",
  "vote.setupIntro": "Choose the places to vote on. Then pass the phone around: everyone swipes through them in secret, and the result is revealed at the end.",
  "vote.start": "Start voting",
  "vote.orSpin": "Just want a quick answer? Spin the wheel instead",
  "vote.whoFirst": "Who's voting first?",
  "vote.passPhone": "Pass the phone!",
  "vote.whoNext": "Next voter: pick your emoji. No peeking at the others!",
  "vote.pickAvatar": "Pick your emoji",
  "vote.name": "Name (optional)",
  "vote.go": "Start my vote",
  "vote.voted": (n) => `${n} voted so far`,
  "vote.reveal": "Everyone's done: reveal!",
  "vote.restart": "Start over",
  "vote.progress": "{i} of {n}",
  "vote.swipeHint": "Swipe left to veto, right for Yes!, or use the buttons.",
  "vote.veto": "Veto",
  "vote.ok": "OK",
  "vote.yes": "Yes!",
  "vote.undo": "Undo",
  "vote.voterN": (n) => `Voter ${n}`,
  "vote.counting": "Counting the votes…",
  "vote.winner": "The group has chosen!",
  "vote.tie": (n) => `It's a tie between ${n} places! The wheel decides.`,
  "vote.allVetoed": "Every place got vetoed 🙈 Add more places or talk it over.",
  "vote.allVotes": "See all the votes",
  "vote.points": (n) => `${n} ${n === 1 ? "point" : "points"}`,
  "vote.vetoed": "Vetoed",
  "vote.voters": (n) => `${n} ${n === 1 ? "voter" : "voters"}`,
  "vote.scoring": "A single veto knocks a place out. Yes! is worth 2 points, OK 1.",
  "vote.again": "Vote again",
});
Object.assign(STRINGS.sv, {
  "pick.decide": "Svårt att bestämma?",
  "spin.open": "Snurra hjulet",
  "vote.open": "Rösta tillsammans",
  "pick.close": "Stäng",
  "pick.soundOn": "Ljud på",
  "pick.soundOff": "Ljud av",
  "pick.useFilters": "Följ mina filter",
  "pick.all": "Alla",
  "pick.none": "Inga",
  "pick.chosen": (n) => `${n} ${n === 1 ? "ställe" : "ställen"} valda`,
  "pick.needTwo": "Välj minst 2 ställen.",
  "pick.showPlace": "Visa stället",
  "pick.route": "Gå dit ↗",
  "pick.edit": "Ändra ställen",
  "pick.dish": "I dag: {dish}",
  "spin.title": "Snurra hjulet",
  "spin.setupTitle": "Vad ska med på hjulet?",
  "spin.setupIntro": "Bocka för ställena du kan tänka dig. Hjulet väljer ett på måfå.",
  "spin.toWheel": "Till hjulet",
  "spin.orVote": "Äter ni flera? Rösta tillsammans i stället",
  "spin.tapHint": "Tryck på hjulet eller på Snurra!",
  "spin.spin": "Snurra!",
  "spin.again": "Snurra igen",
  "spin.without": (name) => `Inte ${name}? Snurra utan det`,
  "spin.messages": ["Frågar lunchgudarna…", "Nosar på köken…", "Kollar köerna…",
    "Frågar en hungrig student…", "Det snurrar och snurrar…", "Väger köttbullarna…"],
  "spin.winner": "Hjulet har talat!",
  "vote.title": "Rösta tillsammans",
  "vote.setupTitle": "Vad ska ni rösta om?",
  "vote.setupIntro": "Välj ställena ni ska rösta om. Skicka sedan runt telefonen: alla sveper igenom dem i hemlighet, och resultatet visas på slutet.",
  "vote.start": "Börja rösta",
  "vote.orSpin": "Vill du bara ha ett snabbt svar? Snurra hjulet i stället",
  "vote.whoFirst": "Vem röstar först?",
  "vote.passPhone": "Skicka telefonen vidare!",
  "vote.whoNext": "Nästa person: välj din emoji. Ingen tjuvkikar!",
  "vote.pickAvatar": "Välj din emoji",
  "vote.name": "Namn (valfritt)",
  "vote.go": "Börja min röstning",
  "vote.voted": (n) => `${n} har röstat`,
  "vote.reveal": "Alla har röstat: visa!",
  "vote.restart": "Börja om",
  "vote.progress": "{i} av {n}",
  "vote.swipeHint": "Svep åt vänster för veto, åt höger för Ja!, eller använd knapparna.",
  "vote.veto": "Veto",
  "vote.ok": "OK",
  "vote.yes": "Ja!",
  "vote.undo": "Ångra",
  "vote.voterN": (n) => `Röstare ${n}`,
  "vote.counting": "Räknar rösterna…",
  "vote.winner": "Gruppen har bestämt!",
  "vote.tie": (n) => `Oavgjort mellan ${n} ställen! Hjulet avgör.`,
  "vote.allVetoed": "Alla ställen fick veto 🙈 Lägg till fler ställen eller prata ihop er.",
  "vote.allVotes": "Se alla röster",
  "vote.points": (n) => `${n} poäng`,
  "vote.vetoed": "Veto",
  "vote.voters": (n) => `${n} röstare`,
  "vote.scoring": "Ett enda veto slår ut ett ställe. Ja! ger 2 poäng, OK 1.",
  "vote.again": "Rösta igen",
});
applyStaticText(); // the buttons' labels were drawn before these strings existed

const WHEEL_COLORS = ["#004791", "#6298d2", "#000061", "#4da061", "#0029ed", "#c99400", "#e07a2e", "#3f8f52"];
const CONFETTI_COLORS = ["#004791", "#6298d2", "#4da061", "#c99400", "#e07a2e", "#d2402c", "#def0ff"];
const AVATARS = ["🍕", "🍔", "🌮", "🍣", "🥗", "🍜", "🥙", "🍝", "🌯", "🥟", "🍛", "🧆", "🥨", "🍩", "🦊", "🐼"];
const POINTS = { veto: 0, ok: 1, yes: 2 };
const MODE_HEAD = { spin: ["🎡", "spin.title"], vote: ["🗳️", "vote.title"] };
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const pick = {
  mode: "spin",   // spin | vote
  step: "setup",  // setup | wheel (spin); setup | who | card | counting | result (vote)
  selected: null, // Set of restaurant ids in the running (null until first opened)
  wheelIds: [],   // places on the wheel being shown
  winner: null,
  spinning: false,
  angle: 0,       // wheel rotation in radians
  voteIds: [],    // places on the ballot
  ballots: [],    // finished ballots: [{who: {emoji, name}, votes: {id: "veto"|"ok"|"yes"}}]
  who: null,      // the voter whose turn it is
  votes: {},      // their votes so far
  card: 0,        // index of the card they're looking at
  flying: false,  // a card is animating away
};

const pickDialog = document.getElementById("pick");
const pickBody = document.getElementById("pick-body");
const placeById = (id) => menus.restaurants.find((r) => r.id === id);
const placeName = (id) => placeById(id)?.name ?? id;
const placeShort = (id) => placeById(id)?.short ?? id;

/** Ids that pass the current search and filters, in the list's order. */
function filteredIds() {
  const res = evaluate();
  return sortedRestaurants().filter((r) => res[r.id].show).map((r) => r.id);
}
/** The chosen places in the list's order, so the wheel and ballot read the same way. */
const selectedIds = () => sortedRestaurants().map((r) => r.id).filter((id) => pick.selected.has(id));

function randomIndex(n) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % n;
}

/* ---------- sound, haptics, confetti ---------- */
let soundOn = (() => { try { return localStorage.getItem("pickSound") !== "off"; } catch { return true; } })();
let audio;

function beep(freq, dur, when = 0, vol = 0.05, type = "square") {
  if (!soundOn) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audio.currentTime + when;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* no Web Audio */ }
}
const buzz = (pattern) => { try { navigator.vibrate?.(pattern); } catch { /* not supported */ } };
const fanfare = () => {
  [523, 659, 784, 1047].forEach((f, i) => beep(f, i === 3 ? 0.5 : 0.14, i * 0.12, 0.07, "triangle"));
  buzz([30, 40, 70]);
};
const drumroll = () => { for (let i = 0; i < 14; i++) beep(90 + i * 6, 0.05, i * 0.1, 0.05); };

function confetti() {
  if (reducedMotion()) return;
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  pickDialog.append(canvas); // inside the dialog, so it draws above the backdrop
  const dpr = devicePixelRatio || 1;
  const w = innerWidth;
  const h = innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const bits = Array.from({ length: 160 }, (_, i) => ({
    x: w / 2 + (Math.random() - 0.5) * w * 0.3, y: h * 0.4,
    vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
    size: 6 + Math.random() * 6, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  }));
  const t0 = performance.now();
  const frame = (now) => {
    const age = now - t0;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, 1 - age / 3000);
    for (const b of bits) {
      b.vy += 0.35; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.r);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      ctx.restore();
    }
    if (age < 3000 && canvas.isConnected) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
const celebrate = () => { fanfare(); confetti(); };
/** In sync with the podium's gold block appearing (see .podium-spot.p1 in style.css). */
const celebrateWithPodium = () => setTimeout(celebrate, reducedMotion() ? 0 : 1500);

/* ---------- opening and drawing ---------- */
function openPick(mode) {
  if (!menus) return;
  // Forget places that aren't on the list any more.
  const ids = new Set(menus.restaurants.map((r) => r.id));
  if (pick.selected) pick.selected = new Set([...pick.selected].filter((id) => ids.has(id)));
  if (!pick.selected?.size) pick.selected = new Set(filteredIds());
  // Closing the dialog mid-vote keeps the vote, so a stray tap doesn't lose everyone's ballots.
  const resume = mode === "vote" && pick.mode === "vote" && ["who", "card"].includes(pick.step);
  pick.mode = mode;
  if (!resume) { pick.step = "setup"; pick.winner = null; }
  renderPick();
  pickDialog.showModal();
}

function closePick() {
  pick.spinning = false;
  pickDialog.close();
}

function renderPick() {
  const views = { setup: setupView, wheel: wheelView, who: whoView, card: cardView, counting: countingView, result: resultView };
  pickDialog.dataset.mode = pick.mode;
  pickBody.innerHTML = header() + `<div class="pick-content" data-step="${pick.step}">${views[pick.step]()}</div>`;
  pickDialog.scrollTop = 0;
  if (document.getElementById("wheel")) drawWheel();
  // Re-rendering removed the focused button: keep focus in the dialog (and arrow keys working).
  if (pickDialog.open) pickBody.querySelector("#vote-card, #wheel, .pick-go, .pick-content button")?.focus({ preventScroll: true });
}

function header() {
  const [emoji, key] = MODE_HEAD[pick.mode];
  const sound = t(soundOn ? "pick.soundOn" : "pick.soundOff");
  return `
    <header class="pick-head">
      <span class="pick-head-emoji" aria-hidden="true">${emoji}</span>
      <h2 id="pick-title">${esc(t(key))}</h2>
      <button type="button" class="pick-icon" data-pick-sound aria-pressed="${soundOn}" aria-label="${esc(sound)}" title="${esc(sound)}">${soundOn ? "🔊" : "🔇"}</button>
      <button type="button" class="pick-icon" data-pick-close aria-label="${esc(t("pick.close"))}" title="${esc(t("pick.close"))}">×</button>
    </header>`;
}

/** Status, walking time and rating as a row of small badges. */
function placeMeta(r) {
  const s = openState(r);
  const walk = r.walk && r.id !== "entre" ? `🚶 ${r.walk.minutes} min` : "";
  const rating = ratings[r.id]?.count ? `★ ${ratings[r.id].avg.toFixed(1)}` : "";
  return `<p class="place-meta"><span class="chip ${s.cls}">${esc(s.text)}</span>${walk ? `<span>${esc(walk)}</span>` : ""}${rating ? `<span class="place-rating">${esc(rating)}</span>` : ""}</p>`;
}

function firstDish(r) {
  const d = r.menu.status === "ok" ? r.menu.dishes[0] : null;
  if (!d) return "";
  return `<p class="place-dish">${esc(t("pick.dish", { dish: (lang === "en" && d.en?.title) || d.title }))}</p>`;
}

function winnerCard(id, kicker) {
  const r = placeById(id);
  if (!r) return "";
  const route = r.walk && r.id !== "entre" ? `<a href="${esc(routeUrl(r))}" target="_blank" rel="noopener">${esc(t("pick.route"))}</a>` : "";
  return `
    <div class="winner">
      <p class="winner-kicker">${esc(kicker)}</p>
      <p class="winner-name">${esc(r.name)}</p>
      ${placeMeta(r)}
      ${firstDish(r)}
      <p class="winner-links"><button type="button" class="link-btn" data-pick-show="${esc(id)}">${esc(t("pick.showPlace"))}</button>${route}</p>
    </div>`;
}

/* ---------- choosing the places (both modes) ---------- */
function setupView() {
  const spin = pick.mode === "spin";
  const res = evaluate();
  const items = sortedRestaurants().map((r) => `
      <label class="pick-place ${res[r.id].show ? "" : "is-filtered"}">
        <input type="checkbox" data-pick-place="${esc(r.id)}" ${pick.selected.has(r.id) ? "checked" : ""}>
        <span class="pick-place-name">${esc(r.name)}</span>
        <span class="pick-place-meta">${esc(loc(r.kind))}${r.walk && r.id !== "entre" ? ` · ${r.walk.minutes} min` : ""}</span>
      </label>`).join("");
  const n = pick.selected.size;
  return `
    <h3 class="pick-sub">${esc(t(spin ? "spin.setupTitle" : "vote.setupTitle"))}</h3>
    <p class="muted">${esc(t(spin ? "spin.setupIntro" : "vote.setupIntro"))}</p>
    <div class="pick-quick">
      <button type="button" class="link-btn" data-pick-select="filters">${esc(t("pick.useFilters"))}</button>
      <button type="button" class="link-btn" data-pick-select="all">${esc(t("pick.all"))}</button>
      <button type="button" class="link-btn" data-pick-select="none">${esc(t("pick.none"))}</button>
      <span class="pick-count" id="pick-count">${esc(t("pick.chosen")(n))}</span>
    </div>
    <div class="pick-places">${items}</div>
    <p class="pick-warn" id="pick-warn" ${n >= 2 ? "hidden" : ""}>${esc(t("pick.needTwo"))}</p>
    <div class="pick-actions">
      <button type="button" class="pick-go" data-pick-go ${n < 2 ? "disabled" : ""}>${esc(t(spin ? "spin.toWheel" : "vote.start"))} →</button>
    </div>
    <p class="pick-switch"><button type="button" class="link-btn" data-pick-mode="${spin ? "vote" : "spin"}">${esc(t(spin ? "spin.orVote" : "vote.orSpin"))}</button></p>`;
}

function updateSetupCount() {
  const n = pick.selected.size;
  document.getElementById("pick-count").textContent = t("pick.chosen")(n);
  document.getElementById("pick-warn").hidden = n >= 2;
  pickBody.querySelector("[data-pick-go]").disabled = n < 2;
}

/* ---------- the wheel ---------- */
function wheelBlock() {
  return `
    <div class="wheel-wrap">
      <div class="wheel-pointer" id="wheel-pointer" aria-hidden="true"></div>
      <canvas id="wheel" width="600" height="600" tabindex="0" role="button"
        aria-label="${esc(t("spin.spin"))} ${esc(pick.wheelIds.map(placeName).join(", "))}"></canvas>
    </div>`;
}

function wheelView() {
  const canDrop = pick.winner && pick.wheelIds.length > 2;
  return `
    ${wheelBlock()}
    <div class="wheel-result" id="wheel-result" aria-live="polite">
      ${pick.winner ? winnerCard(pick.winner, t("spin.winner")) : `<p class="muted">${esc(t("spin.tapHint"))}</p>`}
    </div>
    <div class="pick-actions">
      <button type="button" class="secondary" data-pick-edit>${esc(t("pick.edit"))}</button>
      ${canDrop ? `<button type="button" class="secondary" data-pick-without>${esc(t("spin.without")(placeShort(pick.winner)))}</button>` : ""}
      <button type="button" class="pick-go" data-pick-spin>${esc(t(pick.winner ? "spin.again" : "spin.spin"))}</button>
    </div>`;
}

/** Short label that fits a slice. */
function sliceLabel(id, n) {
  const r = placeById(id);
  const name = (n > 10 ? r?.short : r?.name.replace(/^restaurang\s+/i, "")) ?? id;
  const max = n > 14 ? 12 : 18;
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

function drawWheel() {
  const canvas = document.getElementById("wheel");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const ids = pick.wheelIds;
  const n = ids.length;
  const size = canvas.width;
  const c = size / 2;
  const radius = c - 10;
  const slice = (2 * Math.PI) / n;
  ctx.clearRect(0, 0, size, size);
  // Rim with light bulbs
  ctx.beginPath();
  ctx.arc(c, c, c - 1, 0, 2 * Math.PI);
  ctx.fillStyle = "#000061";
  ctx.fill();
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(pick.angle);
  ids.forEach((id, i) => {
    // Avoid two neighbours with the same colour where the wheel wraps around.
    let color = WHEEL_COLORS[i % WHEEL_COLORS.length];
    if (i === n - 1 && n > 1 && color === WHEEL_COLORS[0]) color = WHEEL_COLORS[3];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, i * slice, (i + 1) * slice);
    ctx.closePath();
    ctx.fillStyle = id === pick.winner && !pick.spinning ? "#e3a90b" : color;
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    ctx.rotate((i + 0.5) * slice);
    ctx.fillStyle = id === pick.winner && !pick.spinning ? "#000061" : "#fff";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${n > 14 ? 18 : n > 8 ? 22 : 26}px Figtree, system-ui, sans-serif`;
    ctx.fillText(sliceLabel(id, n), radius - 18, 0);
    ctx.restore();
  });
  const bulbs = Math.max(12, Math.min(24, n * 2));
  for (let i = 0; i < bulbs; i++) {
    const a = (i / bulbs) * 2 * Math.PI;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (c - 5), Math.sin(a) * (c - 5), 3.5, 0, 2 * Math.PI);
    ctx.fillStyle = i % 2 ? "#fff1a8" : "#ffffff";
    ctx.fill();
  }
  ctx.restore();
  // Hub
  ctx.beginPath();
  ctx.arc(c, c, 34, 0, 2 * Math.PI);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#000061";
  ctx.stroke();
  ctx.font = "30px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🍴", c, c + 2);
}

/** Index of the slice under the pointer at the top. */
function sliceAtPointer() {
  const slice = (2 * Math.PI) / pick.wheelIds.length;
  const a = (((-Math.PI / 2 - pick.angle) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return Math.floor(a / slice);
}

function tick() {
  beep(1500, 0.025, 0, 0.035);
  buzz(4);
  const ptr = document.getElementById("wheel-pointer");
  if (!ptr) return;
  ptr.classList.remove("flick");
  void ptr.offsetWidth; // restart the animation
  ptr.classList.add("flick");
}

/** Spin so that a random slice stops under the pointer. */
function spin(onDone) {
  const ids = pick.wheelIds;
  const n = ids.length;
  if (pick.spinning || n < 2 || !document.getElementById("wheel")) return;
  const target = randomIndex(n);
  const slice = (2 * Math.PI) / n;
  const offset = (0.15 + 0.7 * (randomIndex(1000) / 1000)) * slice; // not always dead centre
  const start = pick.angle;
  let end = -Math.PI / 2 - (target * slice + offset);
  const reduced = reducedMotion();
  end -= 2 * Math.PI * Math.ceil((end - start) / (2 * Math.PI)); // first stop clockwise of start
  end += 2 * Math.PI * (reduced ? 1 : 5 + randomIndex(3));
  const duration = reduced ? 600 : 4600;
  pick.spinning = true;
  pick.winner = null;
  pickBody.querySelectorAll(".pick-actions button").forEach((b) => { b.disabled = true; });
  const result = document.getElementById("wheel-result");
  const messages = t("spin.messages");
  let m = randomIndex(messages.length);
  const say = () => { if (result) result.innerHTML = `<p class="spin-msg">${esc(messages[m++ % messages.length])}</p>`; };
  say();
  const sayTimer = setInterval(say, 1100);
  let last = sliceAtPointer();
  const t0 = performance.now();
  const ease = (x) => 1 - Math.pow(1 - x, 4);
  const frame = (now) => {
    if (!pick.spinning) { clearInterval(sayTimer); return; } // dialog closed mid-spin
    const p = Math.min(1, (now - t0) / duration);
    pick.angle = start + (end - start) * ease(p);
    drawWheel();
    const at = sliceAtPointer();
    if (at !== last) { last = at; tick(); }
    if (p < 1) return requestAnimationFrame(frame);
    clearInterval(sayTimer);
    pick.angle %= 2 * Math.PI;
    pick.spinning = false;
    pick.winner = ids[target];
    onDone();
  };
  requestAnimationFrame(frame);
}

function spinNow() {
  spin(() => {
    renderPick();
    if (pick.mode === "spin") celebrate();
    else celebrateWithPodium();
  });
}

/* ---------- voting ---------- */
function startVote() {
  pick.voteIds = selectedIds();
  pick.ballots = [];
  pick.who = null;
  pick.winner = null;
  pick.step = "who";
}

function whoView() {
  const first = !pick.ballots.length;
  const taken = new Set(pick.ballots.map((b) => b.who.emoji));
  const emoji = pick.who?.emoji ?? AVATARS.find((a) => !taken.has(a)) ?? "🙂";
  pick.who = { emoji, name: pick.who?.name ?? "" };
  const avatars = AVATARS.map((a) => `<button type="button" class="avatar" data-pick-avatar="${a}"
      aria-pressed="${a === emoji}" ${taken.has(a) ? "disabled" : ""}>${a}</button>`).join("");
  const voted = pick.ballots.map((b) => `<span class="voted-avatar">${b.who.emoji}</span>`).join("");
  return `
    ${first ? "" : `
      <div class="handoff">
        <div class="handoff-phone" aria-hidden="true">📱</div>
        <h3 class="pick-sub">${esc(t("vote.passPhone"))}</h3>
        <p class="voted-row">${voted}<span class="muted">${esc(t("vote.voted")(pick.ballots.length))}</span></p>
      </div>`}
    <h3 class="pick-sub">${esc(t(first ? "vote.whoFirst" : "vote.whoNext"))}</h3>
    <div class="avatars" role="group" aria-label="${esc(t("vote.pickAvatar"))}">${avatars}</div>
    <label class="voter-name"><span>${esc(t("vote.name"))}</span>
      <input type="text" maxlength="20" autocomplete="off" spellcheck="false" data-pick-name value="${esc(pick.who.name)}"></label>
    <div class="pick-actions">
      ${first
        ? `<button type="button" class="secondary" data-pick-edit>${esc(t("pick.edit"))}</button>`
        : `<button type="button" class="secondary" data-pick-reveal>${esc(t("vote.reveal"))}</button>`}
      <button type="button" class="pick-go" data-pick-begin>${esc(t("vote.go"))} →</button>
    </div>
    ${first ? "" : `<p class="pick-switch"><button type="button" class="link-btn" data-pick-restart>${esc(t("vote.restart"))}</button></p>`}`;
}

function cardView() {
  const n = pick.voteIds.length;
  const r = placeById(pick.voteIds[pick.card]);
  const who = `${pick.who.emoji} ${pick.who.name.trim() || t("vote.voterN")(pick.ballots.length + 1)}`;
  return `
    <div class="card-progress"><span class="card-who">${esc(who)}</span><span>${esc(t("vote.progress", { i: pick.card + 1, n }))}</span></div>
    <div class="progress" aria-hidden="true"><span style="width:${(pick.card / n) * 100}%"></span></div>
    <div class="deck">
      ${pick.card + 1 < n ? '<div class="vote-card behind" aria-hidden="true"></div>' : ""}
      <article class="vote-card" id="vote-card" tabindex="-1" aria-live="polite">
        <span class="stamp stamp-veto" aria-hidden="true">${esc(t("vote.veto"))}</span>
        <span class="stamp stamp-yes" aria-hidden="true">${esc(t("vote.yes"))}</span>
        <p class="vote-card-kind">${esc(loc(r.kind))}</p>
        <h3 class="vote-card-name">${esc(r.name)}</h3>
        ${placeMeta(r)}
        ${firstDish(r)}
      </article>
    </div>
    <p class="hint center">${esc(t("vote.swipeHint"))}</p>
    <div class="vote-btns">
      <button type="button" class="vote-btn veto" data-pick-vote="veto"><span aria-hidden="true">🙅</span>${esc(t("vote.veto"))}</button>
      <button type="button" class="vote-btn ok" data-pick-vote="ok"><span aria-hidden="true">👍</span>${esc(t("vote.ok"))}</button>
      <button type="button" class="vote-btn yes" data-pick-vote="yes"><span aria-hidden="true">😍</span>${esc(t("vote.yes"))}</button>
    </div>
    ${pick.card > 0 ? `<p class="pick-switch"><button type="button" class="link-btn" data-pick-undo>↩ ${esc(t("vote.undo"))}</button></p>` : ""}`;
}

const FLY_OUT = {
  veto: "translate(-150%, 30px) rotate(-28deg)",
  yes: "translate(150%, 30px) rotate(28deg)",
  ok: "translate(0, 70%) scale(.85)",
};

function castVote(value) {
  if (pick.flying || pick.step !== "card") return;
  pick.votes[pick.voteIds[pick.card]] = value;
  beep({ veto: 196, ok: 440, yes: 880 }[value], 0.1, 0, 0.05, "triangle");
  buzz(10);
  const card = document.getElementById("vote-card");
  if (card) {
    card.dataset.lean = value;
    card.style.transform = FLY_OUT[value];
    card.style.opacity = "0";
  }
  pick.flying = true;
  setTimeout(() => {
    pick.flying = false;
    pick.card++;
    if (pick.card >= pick.voteIds.length) {
      pick.ballots.push({ who: pick.who, votes: pick.votes });
      pick.who = null;
      pick.step = "who";
    }
    renderPick();
  }, reducedMotion() ? 0 : 260);
}

function undoVote() {
  if (pick.card === 0 || pick.flying) return;
  pick.card--;
  delete pick.votes[pick.voteIds[pick.card]];
  renderPick();
}

/** Any veto knocks a place out; Yes! is 2 points and OK 1. Ties on points go to the most Yes! votes. */
function tally() {
  const rows = pick.voteIds.map((id) => {
    const votes = pick.ballots.map((b) => b.votes[id]);
    const count = (v) => votes.filter((x) => x === v).length;
    const vetoes = count("veto");
    return { id, vetoes, yes: count("yes"), ok: count("ok"),
      score: vetoes ? -1 : votes.reduce((s, v) => s + POINTS[v], 0) };
  });
  rows.sort((a, b) => b.score - a.score || b.yes - a.yes);
  const best = rows[0];
  const top = !best || best.score < 0 ? [] : rows.filter((r) => r.score === best.score && r.yes === best.yes);
  return { rows, top };
}

function reveal() {
  pick.step = "counting";
  renderPick();
  drumroll();
  setTimeout(() => {
    if (pick.step !== "counting") return; // closed or restarted meanwhile
    const { top } = tally();
    pick.wheelIds = top.length > 1 ? top.map((r) => r.id) : [];
    pick.winner = top.length === 1 ? top[0].id : null;
    pick.angle = 0;
    pick.step = "result";
    renderPick();
    if (pick.winner) celebrateWithPodium();
  }, reducedMotion() ? 200 : 1700);
}

function countingView() {
  return `
    <div class="counting">
      <div class="ballot-box" aria-hidden="true">🗳️</div>
      <h3 class="pick-sub">${esc(t("vote.counting"))}</h3>
      <div class="dots" aria-hidden="true"><span></span><span></span><span></span></div>
    </div>`;
}

function podium(rows) {
  const alive = rows.filter((r) => !r.vetoes);
  const order = [alive.find((r) => r.id === pick.winner), ...alive.filter((r) => r.id !== pick.winner)].filter(Boolean).slice(0, 3);
  const spot = (r, place) => (r ? `
      <div class="podium-spot p${place}">
        <span class="podium-name">${esc(placeShort(r.id))}</span>
        <span class="podium-pts">${esc(t("vote.points")(r.score))}</span>
        <div class="podium-block"><span aria-hidden="true">${["🥇", "🥈", "🥉"][place - 1]}</span></div>
      </div>` : "");
  return `<div class="podium">${spot(order[1], 2)}${spot(order[0], 1)}${spot(order[2], 3)}</div>`;
}

function resultView() {
  const { rows, top } = tally();
  const tieOpen = top.length > 1 && !pick.winner;
  let head;
  if (!top.length) head = `<p class="pick-warn center">${esc(t("vote.allVetoed"))}</p>`;
  else if (tieOpen) head = `<h3 class="pick-sub center">${esc(t("vote.tie")(top.length))}</h3>${wheelBlock()}<div id="wheel-result" class="wheel-result" aria-live="polite"></div>`;
  else head = `${podium(rows)}<div class="winner-reveal">${winnerCard(pick.winner, t("vote.winner"))}</div>`;
  const list = rows.map((r) => `
      <li class="${r.vetoes ? "is-vetoed" : ""} ${r.id === pick.winner ? "is-winner" : ""}">
        <span class="tally-name">${esc(placeName(r.id))}</span>
        <span class="tally-score">${r.vetoes
          ? `🙅 ${esc(t("vote.vetoed"))}`
          : `${esc(t("vote.points")(r.score))} · 😍×${r.yes} 👍×${r.ok}`}</span>
      </li>`).join("");
  const voters = pick.ballots.map((b) => b.who.emoji).join(" ");
  return `
    ${head}
    <div class="pick-actions">
      <button type="button" class="secondary" data-pick-restart>${esc(t("vote.again"))}</button>
      ${tieOpen
        ? `<button type="button" class="pick-go" data-pick-spin>${esc(t("spin.spin"))}</button>`
        : `<button type="button" class="pick-go" data-pick-close>${esc(t("pick.close"))}</button>`}
    </div>
    <details class="tally-wrap">
      <summary>${esc(t("vote.allVotes"))}</summary>
      <ol class="tally">${list}</ol>
      <p class="hint">${voters} · ${esc(t("vote.voters")(pick.ballots.length))}. ${esc(t("vote.scoring"))}</p>
    </details>`;
}

/* ---------- events ---------- */
document.getElementById("spin-open").addEventListener("click", () => openPick("spin"));
document.getElementById("vote-open").addEventListener("click", () => openPick("vote"));

pickBody.addEventListener("change", (e) => {
  const box = e.target.closest("[data-pick-place]");
  if (!box) return;
  if (box.checked) pick.selected.add(box.dataset.pickPlace);
  else pick.selected.delete(box.dataset.pickPlace);
  updateSetupCount();
});

pickBody.addEventListener("input", (e) => {
  if (e.target.matches("[data-pick-name]") && pick.who) pick.who.name = e.target.value;
});

pickBody.addEventListener("click", (e) => {
  if (e.target.id === "wheel") return spinNow();
  const el = e.target.closest("button");
  if (!el || el.disabled) return;
  const d = el.dataset;
  if ("pickClose" in d) return closePick();
  if ("pickSound" in d) {
    soundOn = !soundOn;
    try { localStorage.setItem("pickSound", soundOn ? "on" : "off"); } catch { /* ignore */ }
    const label = t(soundOn ? "pick.soundOn" : "pick.soundOff");
    el.textContent = soundOn ? "🔊" : "🔇";
    el.setAttribute("aria-pressed", String(soundOn));
    el.setAttribute("aria-label", label);
    el.title = label;
    if (soundOn) beep(880, 0.08, 0, 0.05, "triangle");
    return;
  }
  if (d.pickSelect) {
    pick.selected = new Set(d.pickSelect === "all" ? menus.restaurants.map((r) => r.id)
      : d.pickSelect === "filters" ? filteredIds() : []);
    return renderPick();
  }
  if (d.pickMode) { pick.mode = d.pickMode; pick.step = "setup"; return renderPick(); }
  if ("pickGo" in d) {
    if (pick.mode === "vote") startVote();
    else { pick.wheelIds = selectedIds(); pick.winner = null; pick.step = "wheel"; }
    return renderPick();
  }
  if ("pickEdit" in d) { pick.spinning = false; pick.step = "setup"; return renderPick(); }
  if ("pickSpin" in d) return spinNow();
  if ("pickWithout" in d) {
    pick.wheelIds = pick.wheelIds.filter((id) => id !== pick.winner);
    pick.winner = null;
    renderPick();
    return spinNow();
  }
  if (d.pickShow) { const id = d.pickShow; closePick(); return gotoCard(id); }
  if (d.pickAvatar) {
    pick.who.emoji = d.pickAvatar;
    pickBody.querySelectorAll("[data-pick-avatar]").forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
    return beep(660, 0.06, 0, 0.04, "triangle");
  }
  if ("pickBegin" in d) { pick.votes = {}; pick.card = 0; pick.step = "card"; return renderPick(); }
  if (d.pickVote) return castVote(d.pickVote);
  if ("pickUndo" in d) return undoVote();
  if ("pickReveal" in d) return reveal();
  if ("pickRestart" in d) { startVote(); return renderPick(); }
});

// Swipe the card: left is Veto, right is Yes!
let drag = null;
pickBody.addEventListener("pointerdown", (e) => {
  const card = e.target.closest("#vote-card");
  if (!card || pick.flying) return;
  drag = { x: e.clientX, y: e.clientY, dx: 0, card, id: e.pointerId };
  card.setPointerCapture(e.pointerId);
  card.classList.add("dragging");
});
pickBody.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.dx = e.clientX - drag.x;
  const dy = (e.clientY - drag.y) * 0.2;
  drag.card.style.transform = `translate(${drag.dx}px, ${dy}px) rotate(${drag.dx / 16}deg)`;
  drag.card.dataset.lean = drag.dx > 40 ? "yes" : drag.dx < -40 ? "veto" : "";
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { card, dx } = drag;
  drag = null;
  card.classList.remove("dragging");
  if (Math.abs(dx) > 90) return castVote(dx > 0 ? "yes" : "veto");
  card.style.transform = "";
  card.dataset.lean = "";
};
pickBody.addEventListener("pointerup", endDrag);
pickBody.addEventListener("pointercancel", endDrag);

pickDialog.addEventListener("keydown", (e) => {
  if (e.target.closest("input")) return;
  if (pick.step === "card") {
    const vote = { ArrowLeft: "veto", ArrowRight: "yes", ArrowDown: "ok", ArrowUp: "ok" }[e.key];
    if (vote) { e.preventDefault(); castVote(vote); }
    else if (e.key === "Backspace") { e.preventDefault(); undoVote(); }
  } else if (e.target.id === "wheel" && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    spinNow();
  }
});

pickDialog.addEventListener("click", (e) => { if (e.target === pickDialog && !pick.spinning) closePick(); });
pickDialog.addEventListener("close", () => { pick.spinning = false; });
