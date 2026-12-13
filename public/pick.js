"use strict";
/* "Pick for me": spin a wheel, or let a group vote by passing one device around.
   Loaded after app.js and uses its globals (menus, filters, evaluate, t, esc, gotoCard…).
   Everything happens on this device; nothing is sent to the server. */

Object.assign(STRINGS.en, {
  "pick.open": "Pick for me",
  "pick.title": "Can't decide?",
  "pick.intro": "Choose the places that are in the running, then spin the wheel or vote as a group.",
  "pick.useFilters": "Match my filters",
  "pick.all": "All",
  "pick.none": "None",
  "pick.chosen": (n) => `${n} ${n === 1 ? "place" : "places"} chosen`,
  "pick.needTwo": "Choose at least 2 places.",
  "pick.spinMode": "Spin the wheel",
  "pick.voteMode": "Vote as a group",
  "pick.close": "Close",
  "pick.back": "Back",
  "pick.spin": "Spin!",
  "pick.spinAgain": "Spin again",
  "pick.spinning": "Spinning…",
  "pick.winner": "Lunch is at",
  "pick.showPlace": "Show the place",
  "pick.voter": (n) => `Voter ${n}`,
  "pick.voteHelp": "Mark every place: Veto if you won't go there, OK if it's fine, Yes! if you'd like it most. Then pass the device on. Nobody sees your votes.",
  "pick.veto": "Veto",
  "pick.ok": "OK",
  "pick.pref": "Yes!",
  "pick.doneVoting": "Done",
  "pick.handoffTitle": (n) => `Thanks! ${n} ${n === 1 ? "person has" : "people have"} voted.`,
  "pick.handoffText": "Pass the device to the next person, or show the result if everyone has voted.",
  "pick.nextVoter": "Next person",
  "pick.showResult": "Show result",
  "pick.resultTitle": "The group picked",
  "pick.tie": (n) => `It's a tie between ${n} places. Spin to settle it.`,
  "pick.allVetoed": "Every place got vetoed. Add more places or talk it over.",
  "pick.startOver": "Vote again",
  "pick.score": (pref, ok) => `${pref} × Yes! · ${ok} × OK`,
  "pick.vetoed": "Vetoed",
  "pick.voters": (n) => `${n} ${n === 1 ? "voter" : "voters"}`,
  "pick.howScored": "Places with a veto are out. Yes! counts 2 points, OK counts 1.",
});
Object.assign(STRINGS.sv, {
  "pick.open": "Välj åt mig",
  "pick.title": "Svårt att bestämma?",
  "pick.intro": "Välj vilka ställen som är med, och snurra hjulet eller rösta tillsammans.",
  "pick.useFilters": "Följ mina filter",
  "pick.all": "Alla",
  "pick.none": "Inga",
  "pick.chosen": (n) => `${n} ${n === 1 ? "ställe" : "ställen"} valda`,
  "pick.needTwo": "Välj minst 2 ställen.",
  "pick.spinMode": "Snurra hjulet",
  "pick.voteMode": "Rösta tillsammans",
  "pick.close": "Stäng",
  "pick.back": "Tillbaka",
  "pick.spin": "Snurra!",
  "pick.spinAgain": "Snurra igen",
  "pick.spinning": "Snurrar…",
  "pick.winner": "Det blir lunch på",
  "pick.showPlace": "Visa stället",
  "pick.voter": (n) => `Röstare ${n}`,
  "pick.voteHelp": "Markera varje ställe: Veto om du inte vill gå dit, OK om det går bra, Ja! om du helst vill dit. Skicka sedan vidare enheten. Ingen ser hur du röstar.",
  "pick.veto": "Veto",
  "pick.ok": "OK",
  "pick.pref": "Ja!",
  "pick.doneVoting": "Klar",
  "pick.handoffTitle": (n) => `Tack! ${n} ${n === 1 ? "person har" : "personer har"} röstat.`,
  "pick.handoffText": "Ge enheten till nästa person, eller visa resultatet om alla har röstat.",
  "pick.nextVoter": "Nästa person",
  "pick.showResult": "Visa resultatet",
  "pick.resultTitle": "Gruppen valde",
  "pick.tie": (n) => `Det är oavgjort mellan ${n} ställen. Snurra för att avgöra.`,
  "pick.allVetoed": "Alla ställen fick veto. Lägg till fler ställen eller prata ihop er.",
  "pick.startOver": "Rösta igen",
  "pick.score": (pref, ok) => `${pref} × Ja! · ${ok} × OK`,
  "pick.vetoed": "Veto",
  "pick.voters": (n) => `${n} ${n === 1 ? "röstare" : "röstare"}`,
  "pick.howScored": "Ställen med veto är borta. Ja! ger 2 poäng, OK ger 1.",
});
applyStaticText(); // the toolbar button's label was drawn before these strings existed

const WHEEL_COLORS = ["#004791", "#6298d2", "#000061", "#4da061", "#0029ed", "#c99400", "#e07a2e", "#3f8f52"];
const VOTE_POINTS = { veto: 0, ok: 1, pref: 2 };

const pick = {
  selected: null, // Set of restaurant ids in the running (null until first opened)
  step: "setup",  // setup | wheel | vote | handoff | result
  wheelIds: [],   // ids on the wheel being shown
  winner: null,
  spinning: false,
  angle: 0,       // current wheel rotation in radians
  ballots: [],    // finished ballots: [{id: "veto"|"ok"|"pref"}]
  ballot: {},     // the ballot being filled in
  voteIds: [],    // the places being voted on
};

const pickDialog = document.getElementById("pick");
const pickBody = document.getElementById("pick-body");
const placeById = (id) => menus.restaurants.find((r) => r.id === id);
const placeName = (id) => placeById(id)?.name ?? id;

/** Ids that pass the current search and filters, in the list's order. */
function filteredIds() {
  const res = evaluate();
  return sortedRestaurants().filter((r) => res[r.id].show).map((r) => r.id);
}

function openPick() {
  if (!menus) return;
  // Forget places that aren't on today's list any more.
  const ids = new Set(menus.restaurants.map((r) => r.id));
  if (pick.selected) pick.selected = new Set([...pick.selected].filter((id) => ids.has(id)));
  if (!pick.selected?.size) pick.selected = new Set(filteredIds());
  if (pick.step !== "vote" && pick.step !== "handoff") pick.step = "setup";
  renderPick();
  pickDialog.showModal();
}

function closePick() {
  pick.spinning = false;
  pickDialog.close();
}

function renderPick() {
  const views = { setup: setupView, wheel: wheelView, vote: voteView, handoff: handoffView, result: resultView };
  pickBody.innerHTML = views[pick.step]();
  pickDialog.scrollTop = 0;
  if (pick.step === "wheel" || (pick.step === "result" && pick.wheelIds.length)) drawWheel();
}

/* ---------- step 1: choose the places ---------- */
function setupView() {
  const res = evaluate();
  const items = sortedRestaurants().map((r) => `
      <label class="pick-place ${res[r.id].show ? "" : "is-filtered"}">
        <input type="checkbox" data-pick-place="${esc(r.id)}" ${pick.selected.has(r.id) ? "checked" : ""}>
        <span class="pick-place-name">${esc(r.name)}</span>
        <span class="pick-place-meta">${esc(loc(r.kind))}${r.walk && r.id !== "entre" ? ` · ${r.walk.minutes} min` : ""}</span>
      </label>`).join("");
  const n = pick.selected.size;
  return `
    <h2 id="pick-title">${esc(t("pick.title"))}</h2>
    <p class="muted">${esc(t("pick.intro"))}</p>
    <div class="pick-quick">
      <button type="button" class="link-btn" data-pick-select="filters">${esc(t("pick.useFilters"))}</button>
      <button type="button" class="link-btn" data-pick-select="all">${esc(t("pick.all"))}</button>
      <button type="button" class="link-btn" data-pick-select="none">${esc(t("pick.none"))}</button>
      <span class="pick-count" id="pick-count">${esc(t("pick.chosen")(n))}</span>
    </div>
    <div class="pick-places">${items}</div>
    <p class="pick-warn" id="pick-warn" ${n >= 2 ? "hidden" : ""}>${esc(t("pick.needTwo"))}</p>
    <div class="pick-actions">
      <button type="button" class="secondary" data-pick-close>${esc(t("pick.close"))}</button>
      <button type="button" class="secondary" data-pick-go="vote" ${n < 2 ? "disabled" : ""}>${esc(t("pick.voteMode"))}</button>
      <button type="button" data-pick-go="wheel" ${n < 2 ? "disabled" : ""}>${esc(t("pick.spinMode"))}</button>
    </div>`;
}

/** Keep the order of the list, so the wheel and ballot read the same way. */
const selectedIds = () => sortedRestaurants().map((r) => r.id).filter((id) => pick.selected.has(id));

function updateSetupCount() {
  const n = pick.selected.size;
  document.getElementById("pick-count").textContent = t("pick.chosen")(n);
  document.getElementById("pick-warn").hidden = n >= 2;
  pickBody.querySelectorAll("[data-pick-go]").forEach((b) => { b.disabled = n < 2; });
}

/* ---------- the wheel ---------- */
function wheelView() {
  return `
    <h2 id="pick-title">${esc(t("pick.spinMode"))}</h2>
    ${wheelBlock()}
    <div class="pick-actions">
      <button type="button" class="secondary" data-pick-back>${esc(t("pick.back"))}</button>
      ${pick.winner ? `<button type="button" class="secondary" data-pick-show="${esc(pick.winner)}">${esc(t("pick.showPlace"))}</button>` : ""}
      <button type="button" data-pick-spin>${esc(t(pick.winner ? "pick.spinAgain" : "pick.spin"))}</button>
    </div>`;
}

function wheelBlock() {
  return `
    <div class="wheel-wrap">
      <div class="wheel-pointer" aria-hidden="true"></div>
      <canvas id="wheel" width="600" height="600" role="img" aria-label="${esc(pick.wheelIds.map(placeName).join(", "))}"></canvas>
    </div>
    <p class="wheel-result" id="wheel-result" aria-live="polite">${pick.winner
      ? `${esc(t("pick.winner"))} <strong>${esc(placeName(pick.winner))}</strong>`
      : "&nbsp;"}</p>`;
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
  const radius = c - 6;
  const slice = (2 * Math.PI) / n;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(pick.angle);
  ids.forEach((id, i) => {
    // Avoid two neighbours with the same colour when the count doesn't divide evenly.
    let color = WHEEL_COLORS[i % WHEEL_COLORS.length];
    if (i === n - 1 && n > 1 && color === WHEEL_COLORS[0]) color = WHEEL_COLORS[3];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, i * slice, (i + 1) * slice);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    ctx.rotate((i + 0.5) * slice);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${n > 14 ? 18 : n > 8 ? 22 : 26}px Figtree, system-ui, sans-serif`;
    ctx.fillText(sliceLabel(id, n), radius - 18, 0);
    ctx.restore();
  });
  ctx.restore();
  // Hub
  ctx.beginPath();
  ctx.arc(c, c, 26, 0, 2 * Math.PI);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#000061";
  ctx.stroke();
}

function randomIndex(n) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % n;
}

/** Spin so that a random slice stops under the pointer at the top. */
function spin(onDone) {
  if (pick.spinning) return;
  const ids = pick.wheelIds;
  const n = ids.length;
  const target = randomIndex(n);
  const slice = (2 * Math.PI) / n;
  // Land somewhere inside the slice, not always dead centre.
  const offset = (0.15 + 0.7 * (randomIndex(1000) / 1000)) * slice;
  const pointer = -Math.PI / 2;
  const start = pick.angle;
  let end = pointer - (target * slice + offset);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const turns = reduced ? 1 : 5 + randomIndex(3);
  end -= 2 * Math.PI * Math.ceil((end - start) / (2 * Math.PI)); // first stop clockwise of start
  end += 2 * Math.PI * turns;
  const duration = reduced ? 600 : 4200;
  const t0 = performance.now();
  pick.spinning = true;
  pick.winner = null;
  const btn = pickBody.querySelector("[data-pick-spin]");
  if (btn) { btn.disabled = true; btn.textContent = t("pick.spinning"); }
  const result = document.getElementById("wheel-result");
  if (result) result.innerHTML = "&nbsp;";
  const ease = (x) => 1 - Math.pow(1 - x, 4);
  const frame = (now) => {
    if (!pick.spinning) return; // dialog closed mid-spin
    const p = Math.min(1, (now - t0) / duration);
    pick.angle = start + (end - start) * ease(p);
    drawWheel();
    if (p < 1) return requestAnimationFrame(frame);
    pick.angle %= 2 * Math.PI;
    pick.spinning = false;
    pick.winner = ids[target];
    onDone();
  };
  requestAnimationFrame(frame);
}

/* ---------- group vote ---------- */
function startVote() {
  pick.voteIds = selectedIds();
  pick.ballots = [];
  newBallot();
  pick.step = "vote";
}

function newBallot() {
  pick.ballot = Object.fromEntries(pick.voteIds.map((id) => [id, "ok"]));
}

function voteView() {
  const rows = pick.voteIds.map((id) => {
    const r = placeById(id);
    const choice = pick.ballot[id];
    const btn = (value) => `<button type="button" class="vote-${value}" data-pick-vote="${esc(id)}" data-value="${value}"
        aria-pressed="${choice === value}">${esc(t(`pick.${value}`))}</button>`;
    return `
      <div class="ballot-row" data-choice="${choice}">
        <span class="ballot-name">${esc(r?.name ?? id)}</span>
        <div class="ballot-btns" role="group" aria-label="${esc(r?.name ?? id)}">${btn("veto")}${btn("ok")}${btn("pref")}</div>
      </div>`;
  }).join("");
  return `
    <h2 id="pick-title">${esc(t("pick.voter")(pick.ballots.length + 1))}</h2>
    <p class="muted">${esc(t("pick.voteHelp"))}</p>
    <div class="ballot">${rows}</div>
    <div class="pick-actions">
      <button type="button" class="secondary" data-pick-back>${esc(t("pick.back"))}</button>
      <button type="button" data-pick-cast>${esc(t("pick.doneVoting"))}</button>
    </div>`;
}

function handoffView() {
  const n = pick.ballots.length;
  return `
    <div class="handoff">
      <div class="handoff-icon" aria-hidden="true">🤝</div>
      <h2 id="pick-title">${esc(t("pick.handoffTitle")(n))}</h2>
      <p class="muted">${esc(t("pick.handoffText"))}</p>
    </div>
    <div class="pick-actions">
      <button type="button" class="secondary" data-pick-result>${esc(t("pick.showResult"))}</button>
      <button type="button" data-pick-next>${esc(t("pick.nextVoter"))}</button>
    </div>`;
}

/** Tally the ballots: any veto knocks a place out; Yes! is 2 points and OK 1. */
function tally() {
  const rows = pick.voteIds.map((id) => {
    const votes = pick.ballots.map((b) => b[id]);
    const count = (v) => votes.filter((x) => x === v).length;
    const vetoes = count("veto");
    return { id, vetoes, pref: count("pref"), ok: count("ok"),
      score: vetoes ? -1 : votes.reduce((s, v) => s + VOTE_POINTS[v], 0) };
  });
  rows.sort((a, b) => b.score - a.score || b.pref - a.pref);
  const best = rows[0]?.score ?? -1;
  const top = best < 0 ? [] : rows.filter((r) => r.score === best && r.pref === rows[0].pref);
  return { rows, top };
}

function showResult() {
  const { top } = tally();
  pick.wheelIds = top.length > 1 ? top.map((r) => r.id) : [];
  pick.winner = top.length === 1 ? top[0].id : null;
  pick.angle = 0;
  pick.step = "result";
}

function resultView() {
  const { rows, top } = tally();
  const list = rows.map((r) => `
      <li class="${r.vetoes ? "is-vetoed" : ""} ${r.id === pick.winner ? "is-winner" : ""}">
        <span class="tally-name">${esc(placeName(r.id))}</span>
        <span class="tally-score">${r.vetoes ? esc(t("pick.vetoed")) : esc(t("pick.score")(r.pref, r.ok))}</span>
      </li>`).join("");
  let head;
  if (!top.length) head = `<p class="pick-warn">${esc(t("pick.allVetoed"))}</p>`;
  else if (top.length > 1) head = `<p class="muted">${esc(t("pick.tie")(top.length))}</p>${wheelBlock()}`;
  else head = `<p class="wheel-result">${esc(t("pick.resultTitle"))} <strong>${esc(placeName(pick.winner))}</strong></p>`;
  const tieUnsettled = top.length > 1 && !pick.winner;
  return `
    <h2 id="pick-title">${esc(t("pick.resultTitle"))}</h2>
    ${head}
    <div class="pick-actions">
      <button type="button" class="secondary" data-pick-restart>${esc(t("pick.startOver"))}</button>
      ${pick.winner ? `<button type="button" class="secondary" data-pick-show="${esc(pick.winner)}">${esc(t("pick.showPlace"))}</button>` : ""}
      ${top.length > 1 ? `<button type="button" data-pick-spin ${tieUnsettled ? "" : "hidden"}>${esc(t("pick.spin"))}</button>` : ""}
      ${!top.length || !tieUnsettled ? `<button type="button" data-pick-close>${esc(t("pick.close"))}</button>` : ""}
    </div>
    <ol class="tally">${list}</ol>
    <p class="hint">${esc(t("pick.voters")(pick.ballots.length))} · ${esc(t("pick.howScored"))}</p>`;
}

/* ---------- events ---------- */
document.getElementById("pick-open").addEventListener("click", openPick);

pickBody.addEventListener("change", (e) => {
  const box = e.target.closest("[data-pick-place]");
  if (!box) return;
  if (box.checked) pick.selected.add(box.dataset.pickPlace);
  else pick.selected.delete(box.dataset.pickPlace);
  updateSetupCount();
});

pickBody.addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (!el || el.disabled) return;
  const d = el.dataset;
  if ("pickClose" in d) return closePick();
  if (d.pickSelect) {
    pick.selected = new Set(d.pickSelect === "all" ? menus.restaurants.map((r) => r.id)
      : d.pickSelect === "filters" ? filteredIds() : []);
    return renderPick();
  }
  if (d.pickGo === "wheel") {
    pick.wheelIds = selectedIds();
    pick.winner = null;
    pick.step = "wheel";
    return renderPick();
  }
  if (d.pickGo === "vote") { startVote(); return renderPick(); }
  if ("pickBack" in d) { pick.spinning = false; pick.step = "setup"; return renderPick(); }
  if ("pickSpin" in d) return spin(() => renderPick());
  if (d.pickShow) { const id = d.pickShow; closePick(); return gotoCard(id); }
  if (d.pickVote) {
    pick.ballot[d.pickVote] = d.value;
    const row = el.closest(".ballot-row");
    row.dataset.choice = d.value;
    row.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
    return;
  }
  if ("pickCast" in d) { pick.ballots.push(pick.ballot); pick.step = "handoff"; return renderPick(); }
  if ("pickNext" in d) { newBallot(); pick.step = "vote"; return renderPick(); }
  if ("pickResult" in d) { showResult(); return renderPick(); }
  if ("pickRestart" in d) { startVote(); return renderPick(); }
});

pickDialog.addEventListener("click", (e) => { if (e.target === pickDialog && !pick.spinning) closePick(); });
pickDialog.addEventListener("close", () => { pick.spinning = false; });
