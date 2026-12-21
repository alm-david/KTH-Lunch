"use strict";

const BUSY_COLORS = { 1: "#3f8f52", 2: "#c99400", 3: "#e07a2e", 4: "#d2402c", none: "#9a948d" };
const CAMPUS = [59.35, 18.0685];
const EMPTY_BUSY = { level: null, count: 0, minutesAgo: null };

let menus = null;     // /api/menus payload
let busy = {};        // restaurant id -> busy summary
let ratings = {};     // restaurant id -> {avg, count}
const reviewLists = {};       // restaurant id -> latest reviews, once loaded
const openReviews = new Set(); // review panels left open across re-renders
const expanded = new Set();    // cards the visitor opened (all start collapsed)
const drafts = {};            // restaurant id -> {stars, text} being written
const reported = new Set();   // review ids this visitor reported
const markers = {};   // restaurant id -> Leaflet marker
let map;

/* ---------- language ---------- */
// Dish names stay as each restaurant writes them (Swedish); everything else is translated.
const STRINGS = {
  en: {
    "page.title": "KTH Lunch",
    "hero.title": "What's for lunch on campus?",
    "hero.lede": "Today's menus and opening hours for the restaurants and cafés at KTH Valhallavägen, plus live crowd reports from people standing in line. Seen the queue? Tap a button to tell everyone else.",
    "filter.search": "Search places and dishes",
    "filter.clearSearch": "Clear search",
    "filter.open": "Open now",
    "filter.openDay": "Open that day",
    "filter.veg": "Vegetarian",
    "filter.noGluten": "No gluten",
    "filter.noLactose": "No lactose",
    "filter.menu": "Has a menu",
    "filter.restaurants": "Restaurants",
    "filter.cafes": "Cafés",
    "filter.fastfood": "Pizza & kebab",
    "filter.pubs": "Student pubs",
    "filter.microwaves": "Microwaves",
    "filter.mwCount": (n) => ` · ${n} microwave ${n === 1 ? "spot" : "spots"}`,
    "mw.title": "Microwaves for students",
    "mw.intro": "KTH lists these microwave ovens as open to all students. It doesn't say how many there are in each place. Many chapter halls (sektionslokaler) also have microwaves for their members.",
    "mw.source": "Source: KTH ↗",
    "filter.campus": "On campus",
    "filter.nearby": "In the vicinity",
    "filter.count": "{n} of {total} places",
    "filter.countAll": "{n} places",
    "filter.clear": "Clear filters",
    "filter.none": "Nothing matches your search and filters.",
    "filter.allergenNote": "Gluten and lactose filters only show dishes that list their allergens. Always check with the staff.",
    "sort.label": "Sort",
    "sort.area": "By area",
    "sort.rating": "Best rated",
    "sort.quiet": "Quietest now",
    "sort.name": "Name",
    "sort.near": "Nearest to KTH Entré",
    "tabs.list": "List",
    "tabs.map": "Map",
    "updated": "Menus checked {time}",
    "header.date": "{weekday} {date} · Week {week}",
    "stats.places": "<strong>{n}</strong> places",
    "stats.open": "<strong>{n}</strong> open now",
    "stats.lunch": "<strong>{n}</strong> serving lunch now",
    "stats.veg": "<strong>{n}</strong> vegetarian dishes today",
    "stats.quietest": "Quietest right now: <strong>{name}</strong>",
    "levels": { 1: "Quiet", 2: "Some queue", 3: "Busy", 4: "Packed" },
    "busy.none": "No recent reports",
    "busy.first": "Be the first to report",
    "busy.reports": (n) => `${n} report${n === 1 ? "" : "s"}`,
    "busy.latest": "latest {ago}",
    "busy.justNow": "just now",
    "busy.minAgo": "{n} min ago",
    "chip.lunchFrom": "Lunch from {time}",
    "chip.lunchUntil": "Lunch until {time}",
    "chip.lunchOver": "Lunch over · open until {time}",
    "chip.opensAt": "Opens {time}",
    "chip.openUntil": "Open until {time}",
    "chip.closedNow": "Closed now",
    "chip.closedToday": "Closed today",
    "chip.unknown": "Hours unknown",
    "chip.pub": "Pub nights vary",
    "menu.none": "No daily menu online.",
    "menu.noLunch": "No lunch menu today.",
    "menu.error": "Couldn't fetch the menu right now.",
    "menu.oldWeek": "This week's menu isn't published yet (the site still shows week {week}).",
    "menu.notPublished": "Today's menu hasn't been published yet.",
    "menu.checkSite": "Check their site",
    "dish.veg": "Veg",
    "dish.vegHint": "Detected from the menu text",
    "dish.contains": "Contains: {list}",
    "hours.title": "Opening hours",
    "hours.today": "today {range}",
    "hours.todayClosed": "closed today",
    "hours.closed": "Closed",
    "hours.lunch": "lunch {range}",
    "card.showMap": "Show on map",
    "card.expand": "Show menu, hours & reviews",
    "card.expandNoMenu": "Show hours & reviews",
    "card.collapse": "Hide details",
    "card.dishes": (n) => `${n} ${n === 1 ? "dish" : "dishes"} today`,
    "card.dishesDay": (n) => `${n} ${n === 1 ? "dish" : "dishes"}`,
    "card.vegCount": (n) => `${n} vegetarian`,
    "card.matching": (n) => `${n} matching`,
    "card.noMenu": "No online menu",
    "card.menuMissing": "Menu not available",
    "filter.expandAll": "Expand all",
    "filter.collapseAll": "Collapse all",
    "card.reportQ": "How busy is {name} right now?",
    "card.menuSource": "Menu source ↗",
    "card.website": "Website ↗",
    "walk.text": "{min} min walk ({m} m) from KTH Entré",
    "walk.inside": "Inside KTH Entré",
    "walk.route": "Route in Google Maps ↗",
    "walk.routeLabel": "Walking route from KTH Entré to {name} in Google Maps (opens in a new tab)",
    "popup.seeCard": "See details ↓",
    "legend.none": "No reports",
    "toast.thanks": ["Thanks, your report is in!", "Legend! Everyone behind you in line thanks you 🙌",
      "Got it. May your queue be short 🍀", "Noted! You're a true lunch hero 🦸"],
    "greet.soon": (min) => `Lunch starts in ${min}. Getting hungry? 🤤`,
    "greet.morning": "Good morning! ☕ Lunch starts at {time}.",
    "greet.lunch": (n) => `🍽️ It's lunch o'clock! ${n} ${n === 1 ? "place is" : "places are"} serving right now.`,
    "greet.after": "Lunch is over for today. Fika, anyone? ☕🥐",
    "greet.evening": "Evening already? 🌙 Pick a day above to plan tomorrow's lunch.",
    "greet.weekend": "It's the weekend 🎉 Most kitchens are resting. Next week's menus are above.",
    "greet.ahead": "Planning ahead for {weekday}? Smart move 📅",
    "footer.3": "Smaklig måltid! (That's Swedish for enjoy your meal.) 🍽️",
    "toast.cooldown": "Thanks! You can report {name} again in a couple of minutes.",
    "toast.error": "Something went wrong.",
    "toast.offline": "Couldn't send your report. Are you online?",
    "load.error": "Couldn't load the menus. Try reloading the page in a moment.",
    "footer.1": "Menus are collected automatically from each restaurant's website and may contain mistakes — check allergens with the staff. Opening hours can change during holidays and summer. Crowd levels are anonymous reports from visitors over the last 45 minutes.",
    "footer.2": "An independent student project; not affiliated with KTH, THS or the restaurants. Map data © OpenStreetMap contributors.",
    "days.label": "Show menus for",
    "days.today": "Today",
    "days.nextWeek": "Next week",
    "stats.openDay": "<strong>{n}</strong> open on {weekday}",
    "stats.vegDay": "<strong>{n}</strong> vegetarian dishes",
    "chip.lunchRange": "Lunch {range}",
    "chip.openRange": "Open {range}",
    "chip.closedDay": "Closed",
    "chip.holidayClosed": "Closed",
    "chip.probablyClosed": "Probably closed",
    "menu.closed": "Closed according to the restaurant's website.",
    "menu.reopens": "Reopens {date}.",
    "card.closed": "Closed",
    "card.closedUntil": "Closed · reopens {date}",
    "holiday.closed": "{icon} {name}: most places are probably closed, so check before you go.",
    "holiday.maybe": "{icon} {name}: some places may be closed or keep shorter hours. Check before you go.",
    "holiday.cardClosed": "⚠️ Probably closed for {name}. Check their site.",
    "holiday.cardMaybe": "⚠️ May be closed for {name}. Check their site.",
    "rating.none": "No ratings yet",
    "rating.count": (n) => `${n} rating${n === 1 ? "" : "s"}`,
    "rating.aria": "{avg} out of 5 stars",
    "reviews.title": "Ratings & reviews",
    "reviews.empty": "No written reviews yet.",
    "reviews.loading": "Loading reviews…",
    "reviews.yourRating": "Your rating",
    "reviews.star": (n) => `${n} star${n === 1 ? "" : "s"}`,
    "reviews.placeholder": "What did you think? (optional)",
    "reviews.hint": "Review the food and the place, not people. No links. Reviews are public and anonymous.",
    "reviews.submit": "Post",
    "reviews.report": "Report",
    "reviews.reported": "Reported",
    "reviews.inSwedish": "In Swedish",
    "reviews.inEnglish": "In English",
    "toast.reviewThanks": "Thanks for your review!",
    "toast.reportThanks": "Thanks, the review has been reported.",
    "review.err.invalid_stars": "Pick 1 to 5 stars first.",
    "review.err.rate_limited": "Too many reviews from your network right now. Try again later.",
    "review.err.too_busy": "Lots of reviews coming in right now. Please try again in a while.",
    "feedback.open": "Suggestions or problems? Tell us",
    "feedback.title": "Send feedback",
    "feedback.intro": "Missing a place, wrong opening hours, a broken menu or an idea? Your message goes only to the maintainer and is never shown on the site.",
    "feedback.kind": "What is it about?",
    "feedback.kind.suggestion": "A suggestion",
    "feedback.kind.wrong_info": "Wrong hours, menu or details",
    "feedback.kind.bug": "Something doesn't work",
    "feedback.kind.other": "Something else",
    "feedback.text": "Message",
    "feedback.privacy": "Please don't include personal details. If you'd like a reply, open a GitHub issue instead.",
    "feedback.github": "Open a GitHub issue",
    "feedback.send": "Send",
    "feedback.cancel": "Cancel",
    "feedback.thanks": "Thanks! Your message has been sent.",
    "feedback.err.too_short": "Please write a little more.",
    "feedback.err.too_long": "Please keep it under 1000 characters.",
    "feedback.err.rate_limited": "You've sent several messages already. Try again in an hour.",
    "feedback.err.too_busy": "Lots of messages coming in right now. Please try again later.",
    "review.err.too_long": "That's a bit long — please keep it under 280 characters.",
    "review.err.link": "Links aren't allowed in reviews.",
    "review.err.language": "Please keep it friendly — that review contains a blocked word.",
    "review.err.duplicate": "You've already reviewed this place today. Come back tomorrow!",
    "ago.minutes": (n) => (n < 1 ? "just now" : `${n} min ago`),
    "ago.hours": (n) => `${n} h ago`,
    "ago.days": (n) => (n === 1 ? "yesterday" : `${n} days ago`),
  },
  sv: {
    "page.title": "KTH Lunch",
    "hero.title": "Vad blir det till lunch på campus?",
    "hero.lede": "Dagens menyer och öppettider för restaurangerna och kaféerna på KTH Valhallavägen, plus rapporter i realtid om hur långa köerna är. Står du i kön? Tryck på en knapp och berätta för andra.",
    "filter.search": "Sök ställen och rätter",
    "filter.clearSearch": "Rensa sökningen",
    "filter.open": "Öppet nu",
    "filter.openDay": "Öppet den dagen",
    "filter.veg": "Vegetariskt",
    "filter.noGluten": "Glutenfritt",
    "filter.noLactose": "Laktosfritt",
    "filter.menu": "Har meny",
    "filter.restaurants": "Restauranger",
    "filter.cafes": "Kaféer",
    "filter.fastfood": "Pizza & kebab",
    "filter.pubs": "Studentpubar",
    "filter.microwaves": "Mikrovågsugnar",
    "filter.mwCount": (n) => ` · ${n} ${n === 1 ? "plats" : "platser"} med mikro`,
    "mw.title": "Mikrovågsugnar för studenter",
    "mw.intro": "Enligt KTH får alla studenter använda de här mikrovågsugnarna. KTH anger inte hur många det finns på varje plats. Många sektionslokaler har också mikrovågsugnar för sina medlemmar.",
    "mw.source": "Källa: KTH ↗",
    "filter.campus": "På campus",
    "filter.nearby": "I närheten",
    "filter.count": "{n} av {total} ställen",
    "filter.countAll": "{n} ställen",
    "filter.clear": "Rensa filter",
    "filter.none": "Inget matchar din sökning och dina filter.",
    "filter.allergenNote": "Gluten- och laktosfiltren visar bara rätter som anger allergener. Fråga alltid personalen.",
    "sort.label": "Sortera",
    "sort.area": "Per område",
    "sort.rating": "Bäst betyg",
    "sort.quiet": "Lugnast nu",
    "sort.name": "Namn",
    "sort.near": "Närmast KTH Entré",
    "tabs.list": "Lista",
    "tabs.map": "Karta",
    "updated": "Menyer hämtade {time}",
    "header.date": "{weekday} {date} · Vecka {week}",
    "stats.places": "<strong>{n}</strong> ställen",
    "stats.open": "<strong>{n}</strong> öppna nu",
    "stats.lunch": "<strong>{n}</strong> serverar lunch nu",
    "stats.veg": "<strong>{n}</strong> vegetariska rätter i dag",
    "stats.quietest": "Lugnast just nu: <strong>{name}</strong>",
    "levels": { 1: "Lugnt", 2: "Lite kö", 3: "Mycket folk", 4: "Fullt" },
    "busy.none": "Inga rapporter nyligen",
    "busy.first": "Bli först att rapportera",
    "busy.reports": (n) => `${n} ${n === 1 ? "rapport" : "rapporter"}`,
    "busy.latest": "senast {ago}",
    "busy.justNow": "nyss",
    "busy.minAgo": "för {n} min sedan",
    "chip.lunchFrom": "Lunch från {time}",
    "chip.lunchUntil": "Lunch till {time}",
    "chip.lunchOver": "Lunchen slut · öppet till {time}",
    "chip.opensAt": "Öppnar {time}",
    "chip.openUntil": "Öppet till {time}",
    "chip.closedNow": "Stängt nu",
    "chip.closedToday": "Stängt i dag",
    "chip.unknown": "Okända öppettider",
    "chip.pub": "Pubkvällar varierar",
    "menu.none": "Ingen dagsmeny på nätet.",
    "menu.noLunch": "Ingen lunchmeny i dag.",
    "menu.error": "Kunde inte hämta menyn just nu.",
    "menu.oldWeek": "Veckans meny är inte publicerad än (sidan visar fortfarande vecka {week}).",
    "menu.notPublished": "Dagens meny är inte publicerad än.",
    "menu.checkSite": "Kolla deras sida",
    "dish.veg": "Vego",
    "dish.vegHint": "Upptäckt utifrån menytexten",
    "dish.contains": "Innehåller: {list}",
    "hours.title": "Öppettider",
    "hours.today": "i dag {range}",
    "hours.todayClosed": "stängt i dag",
    "hours.closed": "Stängt",
    "hours.lunch": "lunch {range}",
    "card.showMap": "Visa på kartan",
    "card.expand": "Visa meny, öppettider och recensioner",
    "card.expandNoMenu": "Visa öppettider och recensioner",
    "card.collapse": "Dölj detaljer",
    "card.dishes": (n) => `${n} ${n === 1 ? "rätt" : "rätter"} i dag`,
    "card.dishesDay": (n) => `${n} ${n === 1 ? "rätt" : "rätter"}`,
    "card.vegCount": (n) => `${n} ${n === 1 ? "vegetarisk" : "vegetariska"}`,
    "card.matching": (n) => `${n} matchar`,
    "card.noMenu": "Ingen meny på nätet",
    "card.menuMissing": "Menyn saknas",
    "filter.expandAll": "Visa alla",
    "filter.collapseAll": "Dölj alla",
    "card.reportQ": "Hur mycket folk är det på {name} just nu?",
    "card.menuSource": "Menykälla ↗",
    "card.website": "Webbplats ↗",
    "walk.text": "{min} min promenad ({m} m) från KTH Entré",
    "walk.inside": "Inne i KTH Entré",
    "walk.route": "Vägen i Google Maps ↗",
    "walk.routeLabel": "Gångväg från KTH Entré till {name} i Google Maps (öppnas i en ny flik)",
    "popup.seeCard": "Visa mer ↓",
    "legend.none": "Inga rapporter",
    "toast.thanks": ["Tack, din rapport är skickad!", "Grymt! Alla bakom dig i kön tackar 🙌",
      "Tack! Må din kö bli kort 🍀", "Noterat! Du är en riktig lunchhjälte 🦸"],
    "greet.soon": (min) => `Lunchen börjar om ${min}. Börjar du bli hungrig? 🤤`,
    "greet.morning": "God morgon! ☕ Lunchen börjar {time}.",
    "greet.lunch": (n) => `🍽️ Nu är det lunch! ${n} ${n === 1 ? "ställe serverar" : "ställen serverar"} just nu.`,
    "greet.after": "Lunchen är slut för i dag. Någon som vill fika? ☕🥐",
    "greet.evening": "Redan kväll? 🌙 Välj en dag ovan och planera morgondagens lunch.",
    "greet.weekend": "Det är helg 🎉 De flesta kök vilar. Nästa veckas menyer finns ovan.",
    "greet.ahead": "Planerar du redan för {weekday}? Klokt 📅",
    "footer.3": "Smaklig måltid! 🍽️",
    "toast.cooldown": "Tack! Du kan rapportera {name} igen om ett par minuter.",
    "toast.error": "Något gick fel.",
    "toast.offline": "Kunde inte skicka rapporten. Är du uppkopplad?",
    "load.error": "Kunde inte ladda menyerna. Försök ladda om sidan om en stund.",
    "footer.1": "Menyerna hämtas automatiskt från restaurangernas webbplatser och kan innehålla fel — fråga personalen om allergener. Öppettiderna kan ändras under helger och sommar. Köläget bygger på anonyma rapporter från besökare de senaste 45 minuterna.",
    "footer.2": "Ett fristående studentprojekt utan koppling till KTH, THS eller restaurangerna. Kartdata © OpenStreetMaps bidragsgivare.",
    "days.label": "Visa menyer för",
    "days.today": "I dag",
    "days.nextWeek": "Nästa vecka",
    "stats.openDay": "<strong>{n}</strong> öppna på {weekday}",
    "stats.vegDay": "<strong>{n}</strong> vegetariska rätter",
    "chip.lunchRange": "Lunch {range}",
    "chip.openRange": "Öppet {range}",
    "chip.closedDay": "Stängt",
    "chip.holidayClosed": "Stängt",
    "chip.probablyClosed": "Troligen stängt",
    "menu.closed": "Stängt enligt restaurangens webbplats.",
    "menu.reopens": "Öppnar igen {date}.",
    "card.closed": "Stängt",
    "card.closedUntil": "Stängt · öppnar igen {date}",
    "holiday.closed": "{icon} {name}: de flesta ställen har troligen stängt, så kolla innan du går.",
    "holiday.maybe": "{icon} {name}: vissa ställen kan ha stängt eller kortare öppettider. Kolla innan du går.",
    "holiday.cardClosed": "⚠️ Troligen stängt ({name}). Kolla deras webbplats.",
    "holiday.cardMaybe": "⚠️ Kan ha stängt ({name}). Kolla deras webbplats.",
    "rating.none": "Inga betyg än",
    "rating.count": (n) => `${n} ${n === 1 ? "betyg" : "betyg"}`,
    "rating.aria": "{avg} av 5 stjärnor",
    "reviews.title": "Betyg och recensioner",
    "reviews.empty": "Inga skrivna recensioner än.",
    "reviews.loading": "Laddar recensioner…",
    "reviews.yourRating": "Ditt betyg",
    "reviews.star": (n) => `${n} ${n === 1 ? "stjärna" : "stjärnor"}`,
    "reviews.placeholder": "Vad tyckte du? (valfritt)",
    "reviews.hint": "Recensera maten och stället, inte personer. Inga länkar. Recensioner är offentliga och anonyma.",
    "reviews.submit": "Skicka",
    "reviews.report": "Anmäl",
    "reviews.reported": "Anmäld",
    "reviews.inSwedish": "På svenska",
    "reviews.inEnglish": "På engelska",
    "toast.reviewThanks": "Tack för din recension!",
    "toast.reportThanks": "Tack, recensionen är anmäld.",
    "review.err.invalid_stars": "Välj 1 till 5 stjärnor först.",
    "review.err.rate_limited": "För många recensioner från ditt nätverk just nu. Försök igen senare.",
    "review.err.too_busy": "Många recensioner kommer in just nu. Försök igen om en stund.",
    "feedback.open": "Förslag eller problem? Hör av dig",
    "feedback.title": "Skicka feedback",
    "feedback.intro": "Saknas ett ställe, fel öppettider, en meny som inte fungerar eller en idé? Meddelandet går bara till den som sköter sidan och visas aldrig på sajten.",
    "feedback.kind": "Vad gäller det?",
    "feedback.kind.suggestion": "Ett förslag",
    "feedback.kind.wrong_info": "Fel öppettider, meny eller uppgifter",
    "feedback.kind.bug": "Något fungerar inte",
    "feedback.kind.other": "Något annat",
    "feedback.text": "Meddelande",
    "feedback.privacy": "Skriv inga personuppgifter. Vill du ha svar kan du skapa ett ärende på GitHub i stället.",
    "feedback.github": "Skapa ett ärende på GitHub",
    "feedback.send": "Skicka",
    "feedback.cancel": "Avbryt",
    "feedback.thanks": "Tack! Ditt meddelande är skickat.",
    "feedback.err.too_short": "Skriv gärna lite mer.",
    "feedback.err.too_long": "Håll det under 1000 tecken.",
    "feedback.err.rate_limited": "Du har redan skickat flera meddelanden. Försök igen om en timme.",
    "feedback.err.too_busy": "Många meddelanden kommer in just nu. Försök igen senare.",
    "review.err.too_long": "Lite för långt — håll det under 280 tecken.",
    "review.err.link": "Länkar är inte tillåtna i recensioner.",
    "review.err.language": "Håll god ton — recensionen innehåller ett blockerat ord.",
    "review.err.duplicate": "Du har redan recenserat det här stället i dag. Välkommen tillbaka i morgon!",
    "ago.minutes": (n) => (n < 1 ? "nyss" : `för ${n} min sedan`),
    "ago.hours": (n) => `för ${n} h sedan`,
    "ago.days": (n) => (n === 1 ? "i går" : `för ${n} dagar sedan`),
  },
};

function initialLang() {
  const fromUrl = new URLSearchParams(location.search).get("lang"); // ?lang=sv for shareable links
  if (fromUrl in STRINGS) return fromUrl;
  try {
    const saved = localStorage.getItem("lang");
    if (saved in STRINGS) return saved;
  } catch { /* storage blocked */ }
  return (navigator.language || "").toLowerCase().startsWith("sv") ? "sv" : "en";
}
let lang = initialLang();

function t(key, params = {}) {
  const s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  return typeof s === "string" ? s.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? "") : s;
}
/** Pick the right language from a {en, sv} object (or return a plain string as is). */
const loc = (v) => (v && typeof v === "object" ? v[lang] ?? v.en : v ?? "");
const levelLabel = (lvl) => t("levels")[lvl];
const LEVEL_EMOJI = { 1: "😌", 2: "🙂", 3: "😬", 4: "🥵" };

function applyStaticText() {
  document.documentElement.lang = lang;
  document.title = t("page.title");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
}

function setLang(next) {
  if (!(next in STRINGS) || next === lang) return;
  lang = next;
  try { localStorage.setItem("lang", lang); } catch { /* ignore */ }
  applyStaticText();
  renderDayPicker();
  if (menus) {
    renderHeader();
    renderCards();
    renderStats();
    renderLegend();
    map?.closePopup();
  }
}

/* ---------- time (always Stockholm) ---------- */
function stockholmNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/* ---------- which day to show ---------- */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const addDays = (date, n) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekdayOf = (date) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;

/** Monday–Friday to offer in the day picker: this week, or next week at the weekend. */
function pickerDays() {
  const today = stockholmNow().date;
  const wd = weekdayOf(today);
  const monday = addDays(today, wd >= 5 ? 7 - wd : -wd);
  return [0, 1, 2, 3, 4].map((i) => addDays(monday, i));
}

/** The chosen date (?date=YYYY-MM-DD, kept in the URL so it can be shared), else today. */
let chosenDate = (() => {
  const q = new URLSearchParams(location.search).get("date");
  const today = stockholmNow().date;
  return q && DATE_RE.test(q) && (q === today || pickerDays().includes(q)) ? q : null;
})();
const targetDate = () => chosenDate ?? stockholmNow().date;
/** True when showing another day than today: "now" statuses make no sense then. */
const isOtherDay = () => menus && menus.date !== stockholmNow().date;
const nowTime = () => stockholmNow().time;

function chooseDate(date) {
  chosenDate = date === stockholmNow().date ? null : date;
  const url = new URL(location.href);
  if (chosenDate) url.searchParams.set("date", chosenDate);
  else url.searchParams.delete("date");
  url.searchParams.delete("day");
  history.replaceState(null, "", url);
  renderDayPicker();
  document.getElementById("cards").classList.add("loading");
  loadMenus();
}

function renderDayPicker() {
  const today = stockholmNow().date;
  const days = pickerDays();
  const current = targetDate();
  const locale = lang === "sv" ? "sv-SE" : "en-GB";
  const label = (date) => {
    const s = new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", timeZone: "UTC" });
    return s[0].toUpperCase() + s.slice(1); // "mån 30" → "Mån 30"
  };
  const btn = (date, text) => `<button type="button" data-date="${date}" aria-pressed="${date === current}"
      ${date === today ? 'class="is-today"' : ""}>${esc(text)}</button>`;
  const nextWeek = weekdayOf(today) >= 5;
  document.getElementById("days").innerHTML = [
    nextWeek ? btn(today, t("days.today")) : "",
    nextWeek ? `<span class="days-sep">${esc(t("days.nextWeek"))}</span>` : "",
    ...days.map((d) => btn(d, d === today ? t("days.today") : label(d))),
  ].join("");
}

const range = (h) => `${h[0]}–${h[1]}`;
const weekdayName = (i, style = "long") =>
  new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(lang === "sv" ? "sv-SE" : "en-GB", { weekday: style, timeZone: "UTC" });

/** Is `time` inside [open, close)? A close before open means after midnight. */
const within = (time, [open, close]) => (close > open ? time >= open && time < close : time >= open);

/** "Thu 7 Jan" in the page's language. */
const shortDate = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString(lang === "sv" ? "sv-SE" : "en-GB",
  { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * On a holiday, places whose own site says nothing about that day may be closed:
 * returns the holiday's severity ("closed" | "maybe") for such a place, or null.
 * A published menu for the day, or a stated closure, beats the guess.
 */
function holidayWarning(r) {
  const h = menus.holiday;
  if (!h || !r.hours?.[menus.weekdayIndex]) return null; // not a holiday, or closed that day anyway
  if (r.menu.status === "ok" || r.menu.status === "closed") return null;
  return h.severity;
}

/** A line on the card about a closure: stated by the place, or guessed from a holiday. */
function closureLine(r) {
  if (r.menu.status === "closed") {
    const text = r.menu.reopens ? t("card.closedUntil", { date: shortDate(r.menu.reopens) }) : t("card.closed");
    return `<p class="closure-line is-closed">🔒 ${esc(text)}</p>`;
  }
  const warn = holidayWarning(r);
  if (!warn) return "";
  return `<p class="closure-line">${esc(t(warn === "closed" ? "holiday.cardClosed" : "holiday.cardMaybe", { name: loc(menus.holiday.name) }))}</p>`;
}

/** Status for the chip: lunch first, then general opening hours. */
function openState(r) {
  const wd = menus.weekdayIndex;
  const open = r.hours?.[wd];
  const lunch = r.lunch?.[wd];
  const time = nowTime();
  if (r.menu.status === "closed") return { cls: "closed", text: t("chip.holidayClosed"), isOpen: false, lunchNow: false };
  if (holidayWarning(r) === "closed") return { cls: "closed", text: t("chip.probablyClosed"), isOpen: false, lunchNow: false };
  if (!r.hours) return { cls: "unknown", text: t(kindGroup(r) === "pub" ? "chip.pub" : "chip.unknown"), isOpen: false, lunchNow: false };
  if (isOtherDay()) {
    // Another day: show that day's hours; "open" means open at some point that day.
    if (lunch) return { cls: "later", text: t("chip.lunchRange", { range: range(lunch) }), isOpen: true, lunchNow: false };
    if (open) return { cls: "later", text: t("chip.openRange", { range: range(open) }), isOpen: true, lunchNow: false };
    return { cls: "closed", text: t("chip.closedDay"), isOpen: false, lunchNow: false };
  }
  // Still open from yesterday evening (e.g. Friday 10:00–04:00, now Saturday 01:00)?
  const prev = r.hours[(wd + 6) % 7];
  if (prev && prev[1] < prev[0] && time < prev[1]) {
    return { cls: "open-soft", text: t("chip.openUntil", { time: prev[1] }), isOpen: true, lunchNow: false };
  }
  const isOpen = !!open && within(time, open);
  if (lunch && time >= lunch[0] && time < lunch[1]) {
    return { cls: "open", text: t("chip.lunchUntil", { time: lunch[1] }), isOpen: true, lunchNow: true };
  }
  if (lunch && time < lunch[0]) {
    return { cls: isOpen ? "open-soft" : "later", text: t("chip.lunchFrom", { time: lunch[0] }), isOpen, lunchNow: false };
  }
  if (isOpen) {
    return { cls: "open-soft", text: lunch ? t("chip.lunchOver", { time: open[1] }) : t("chip.openUntil", { time: open[1] }), isOpen, lunchNow: false };
  }
  if (open && time < open[0]) return { cls: "later", text: t("chip.opensAt", { time: open[0] }), isOpen, lunchNow: false };
  return { cls: "closed", text: open ? t("chip.closedNow") : t("chip.closedToday"), isOpen, lunchNow: false };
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
  const ago = b.minutesAgo === 0 ? t("busy.justNow") : t("busy.minAgo", { n: b.minutesAgo });
  const meta = b.count ? `${t("busy.reports")(b.count)} · ${t("busy.latest", { ago })}` : t("busy.first");
  return `
    <div class="busy" data-level="${b.level ?? ""}">
      <div class="busy-top">
        <span class="busy-label">${b.level ? `${LEVEL_EMOJI[b.level]} ${esc(levelLabel(b.level))}` : esc(t("busy.none"))}</span>
        <span class="busy-meta">${esc(meta)}</span>
      </div>
      <div class="meter" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    </div>`;
}

function dishItem(dish, index) {
  // Some restaurants publish their own English text; otherwise dishes stay in Swedish.
  const d = lang === "en" && dish.en ? { ...dish, ...dish.en } : dish;
  const tags = [
    d.category ? `<span class="tag">${esc(d.category)}</span>` : "",
    d.veg ? `<span class="tag veg" title="${esc(t("dish.vegHint"))}">${esc(t("dish.veg"))}</span>` : "",
  ].join("");
  return `
    <li class="dish ${d.veg ? "is-veg" : ""}" data-dish="${index}">
      ${tags ? `<div class="tags">${tags}</div>` : ""}
      <div class="dish-top">
        <span class="dish-title" data-text="${esc(d.title)}">${esc(d.title)}</span>
        ${d.price ? `<span class="dish-price">${esc(d.price)}</span>` : ""}
      </div>
      ${d.description ? `<span class="dish-desc">${esc(d.description)}</span>` : ""}
      ${d.allergens.length ? `<span class="allergens">${esc(t("dish.contains", { list: d.allergens.join(", ") }))}</span>` : ""}
    </li>`;
}

const MENU_MESSAGES = {
  none: "menu.none", no_lunch: "menu.noLunch", error: "menu.error",
  old_week: "menu.oldWeek", not_published: "menu.notPublished",
};

function menuBlock(r) {
  const m = r.menu;
  let body;
  if (m.status === "ok") {
    body = `<ul class="dishes">${m.dishes.map(dishItem).join("")}</ul>`;
  } else if (m.status === "none") {
    body = `<p class="menu-none">${esc(t("menu.none"))}</p>`;
  } else if (m.status === "closed") {
    const link = r.menuUrl || r.website;
    body = `<div class="notice warn">${esc(t("menu.closed"))}
      ${m.reopens ? esc(t("menu.reopens", { date: shortDate(m.reopens) })) : ""}
      ${m.note ? `<q class="closure-note">${esc(m.note)}</q>` : ""}
      ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">${esc(t("menu.checkSite"))}</a>.` : ""}</div>`;
  } else {
    const link = r.menuUrl || r.website;
    body = `<div class="notice">${esc(t(MENU_MESSAGES[m.status] ?? "menu.error", { week: m.week }))}
      ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">${esc(t("menu.checkSite"))}</a>.` : ""}</div>`;
  }
  const price = loc(r.price);
  return `${body}${price ? `<p class="price-line">${esc(price)}</p>` : ""}`;
}

function hoursBlock(r) {
  if (!r.hours) {
    const note = loc(r.hoursNote);
    return note ? `<p class="hours-note">${esc(note)}</p>` : "";
  }
  const wd = menus.weekdayIndex;
  const today = r.hours[wd];
  const rows = r.hours.map((h, i) => {
    const lunch = r.lunch?.[i];
    return `<tr class="${i === wd ? "is-today" : ""}">
        <th scope="row">${esc(weekdayName(i))}</th>
        <td>${h ? esc(range(h)) : esc(t("hours.closed"))}</td>
        <td class="lunch-col">${lunch ? esc(t("hours.lunch", { range: range(lunch) })) : ""}</td>
      </tr>`;
  }).join("");
  const note = loc(r.hoursNote);
  return `
    <details class="hours">
      <summary>${esc(t("hours.title"))} · <span>${esc(today ? t("hours.today", { range: range(today) }) : t("hours.todayClosed"))}</span></summary>
      <table>${rows}</table>
      ${note ? `<p class="hours-note">${esc(note)}</p>` : ""}
    </details>`;
}

function reportBlock(r) {
  const btns = [1, 2, 3, 4].map((lvl) => `
      <button type="button" data-report="${esc(r.id)}" data-level="${lvl}">
        <span class="lvl-emoji" aria-hidden="true">${LEVEL_EMOJI[lvl]}</span>${esc(levelLabel(lvl))}
      </button>`).join("");
  const links = [
    r.menuUrl ? `<a href="${esc(r.menuUrl)}" target="_blank" rel="noopener">${esc(t("card.menuSource"))}</a>` : "",
    r.website ? `<a href="${esc(r.website)}" target="_blank" rel="noopener">${esc(t("card.website"))}</a>` : "",
  ].join("");
  return `
    <div class="report">
      <p class="report-q">${esc(t("card.reportQ", { name: r.short }))}</p>
      <div class="report-btns">${btns}</div>
      ${links ? `<div class="card-links">${links}</div>` : ""}
    </div>`;
}

/* ---------- ratings & reviews ---------- */
const starsText = (n) => "★".repeat(n) + "☆".repeat(5 - n);

function ratingBadge(id) {
  const r = ratings[id];
  if (!r?.count) return `<span class="rating-none">${esc(t("rating.none"))}</span>`;
  return `<span class="rating-stars" aria-label="${esc(t("rating.aria", { avg: r.avg }))}">★ ${r.avg.toFixed(1)}</span>
    <span class="rating-count">· ${esc(t("rating.count")(r.count))}</span>`;
}

function reviewsBlock(r) {
  const open = openReviews.has(r.id);
  return `
    <details class="reviews" data-reviews="${esc(r.id)}" ${open ? "open" : ""}>
      <summary>${esc(t("reviews.title"))}</summary>
      <div data-reviews-body="${esc(r.id)}">${open && reviewLists[r.id] ? reviewsBody(r.id) : `<p class="muted">${esc(t("reviews.loading"))}</p>`}</div>
    </details>`;
}

function ago(at) {
  const min = Math.round((Date.now() - at) / 60_000);
  if (min < 60) return t("ago.minutes")(min);
  if (min < 24 * 60) return t("ago.hours")(Math.round(min / 60));
  return t("ago.days")(Math.round(min / (24 * 60)));
}

function reviewsBody(id) {
  const draft = drafts[id] ?? { stars: 0, text: "" };
  const stars = [1, 2, 3, 4, 5].map((n) => `
      <label class="star" title="${esc(t("reviews.star")(n))}">
        <input type="radio" name="stars-${esc(id)}" value="${n}" ${draft.stars === n ? "checked" : ""}>
        <span aria-hidden="true">★</span><span class="sr-only">${esc(t("reviews.star")(n))}</span>
      </label>`).join("");
  const list = (reviewLists[id] ?? []).filter((rv) => !reported.has(rv.id));
  const items = list.length
    ? list.map((rv) => `
      <li class="review">
        <div class="review-top">
          <span class="review-stars" aria-label="${esc(t("reviews.star")(rv.stars))}">${starsText(rv.stars)}</span>
          <span class="review-meta">${esc(ago(rv.at))}${rv.lang !== lang ? ` · ${esc(t(rv.lang === "sv" ? "reviews.inSwedish" : "reviews.inEnglish"))}` : ""}</span>
          <button type="button" class="review-flag" data-flag="${esc(rv.id)}" data-flag-for="${esc(id)}">${esc(t("reviews.report"))}</button>
        </div>
        <p class="review-text">${esc(rv.text)}</p>
      </li>`).join("")
    : `<li class="muted">${esc(t("reviews.empty"))}</li>`;
  return `
    <form class="review-form" data-review-form="${esc(id)}">
      <fieldset class="stars-input"><legend>${esc(t("reviews.yourRating"))}</legend>${stars}</fieldset>
      <textarea name="text" maxlength="280" rows="2" placeholder="${esc(t("reviews.placeholder"))}">${esc(draft.text)}</textarea>
      <div class="review-form-foot">
        <span class="hint">${esc(t("reviews.hint"))}</span>
        <span class="counter">${draft.text.length}/280</span>
        <button type="submit">${esc(t("reviews.submit"))}</button>
      </div>
    </form>
    <ul class="review-list">${items}</ul>`;
}

function renderReviews(id) {
  const body = document.querySelector(`[data-reviews-body="${CSS.escape(id)}"]`);
  if (body) body.innerHTML = reviewsBody(id);
}

function renderRatings() {
  for (const el of document.querySelectorAll("[data-rating]")) el.innerHTML = ratingBadge(el.dataset.rating);
}

async function loadRatings() {
  try {
    ratings = await getJson("ratings", "/api/reviews");
    // Ratings decide the default order: sort once when they first arrive, not on every refresh.
    const resort = filters.sort === "rating" && !loadRatings.sorted;
    loadRatings.sorted = true;
    if (menus && resort) renderCards();
    else renderRatings();
  } catch { /* offline */ }
}

async function loadReviews(id) {
  try {
    const res = await fetch(`/api/reviews?restaurant=${encodeURIComponent(id)}`);
    if (res.ok) { reviewLists[id] = await res.json(); renderReviews(id); }
  } catch { /* offline */ }
}

async function submitReview(form) {
  const id = form.dataset.reviewForm;
  const draft = drafts[id] ?? { stars: 0, text: "" };
  const button = form.querySelector("button[type=submit]");
  if (!draft.stars) return toast(t("review.err.invalid_stars"));
  button.disabled = true;
  try {
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurant: id, stars: draft.stars, text: draft.text, lang }),
    });
    const body = await res.json().catch(() => ({})); // e.g. a proxy's HTML error page
    if (!res.ok) return toast(t(`review.err.${body.error}`) === `review.err.${body.error}` ? t("toast.error") : t(`review.err.${body.error}`));
    delete drafts[id];
    ratings[id] = body.rating;
    if (body.review) reviewLists[id] = [body.review, ...(reviewLists[id] ?? [])];
    renderRatings();
    renderReviews(id);
    toast(t("toast.reviewThanks"));
  } catch {
    toast(t("toast.offline"));
  } finally {
    button.disabled = false;
  }
}

async function flagReview(reviewId, restaurant) {
  reported.add(reviewId);
  renderReviews(restaurant);
  toast(t("toast.reportThanks"));
  try {
    await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "flag", restaurant, id: reviewId }),
    });
  } catch { /* best effort */ }
}

// <details> toggle events don't bubble, so listen in the capture phase.
document.addEventListener("toggle", (e) => {
  const el = e.target;
  if (!(el instanceof HTMLDetailsElement) || !el.dataset.reviews) return;
  const id = el.dataset.reviews;
  if (el.open) { openReviews.add(id); loadReviews(id); } else openReviews.delete(id);
}, true);

document.addEventListener("input", (e) => {
  const form = e.target.closest("[data-review-form]");
  if (!form) return;
  const id = form.dataset.reviewForm;
  const draft = (drafts[id] ??= { stars: 0, text: "" });
  if (e.target.type === "radio") draft.stars = Number(e.target.value);
  if (e.target.name === "text") {
    draft.text = e.target.value;
    form.querySelector(".counter").textContent = `${draft.text.length}/280`;
  }
});

document.addEventListener("submit", (e) => {
  const form = e.target.closest("[data-review-form]");
  if (!form) return;
  e.preventDefault();
  submitReview(form);
});

/* ---------- rendering ---------- */
const AREAS = {
  campus: { en: "On campus", sv: "På campus" },
  nearby: { en: "In the vicinity", sv: "I närheten" },
};

function microwaveCard(m) {
  return `
    <article class="card mw-card" id="${esc(m.id)}" data-mw="${esc(m.id)}">
      <div class="mw-head">
        <div>
          <h3>${esc(loc(m.name))}</h3>
          <p class="addr">${esc(loc(m.floor))} · ${esc(m.address)} ·
            <button type="button" data-focus="${esc(m.id)}">${esc(t("card.showMap"))}</button></p>
          ${walkLine(m)}
          ${m.note ? `<p class="mw-note">${esc(loc(m.note))}</p>` : ""}
        </div>
        <span class="mw-icon" aria-hidden="true">${MW_SVG}</span>
      </div>
    </article>`;
}

const MW_SVG = `<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2"/><rect x="5.5" y="8" width="10" height="8" rx="1"/><path d="M18.5 8.5v1M18.5 12v3.5"/></svg>`;

function microwaveSection() {
  const mw = menus.microwaves;
  if (!mw?.places.length) return "";
  const places = [...mw.places].sort((a, b) => a.walk.meters - b.walk.meters);
  return `
    <section class="mw-section" id="mw-section" hidden>
      <h2 class="mw-title">${esc(t("mw.title"))}</h2>
      <p class="mw-intro">${esc(t("mw.intro"))} <a href="${esc(loc(mw.source))}" target="_blank" rel="noopener">${esc(t("mw.source"))}</a></p>
      ${places.map(microwaveCard).join("")}
    </section>`;
}

function renderCards() {
  let lastArea = null;
  const byArea = filters.sort === "area";
  document.getElementById("cards").innerHTML = sortedRestaurants().map((r) => {
    const heading = byArea && r.area !== lastArea && AREAS[r.area] ? `<h2 class="area-title">${esc(loc(AREAS[r.area]))}</h2>` : "";
    lastArea = r.area;
    return heading + card(r);
  }).join("") + microwaveSection();
  renderChips();
  applyFilters();
}

function card(r) {
  return `
    <article class="card ${r.menu.status === "none" ? "no-menu" : ""}" id="r-${esc(r.id)}" data-card="${esc(r.id)}">
      <div class="card-head">
        <div>
          <h3>${esc(r.name)}</h3>
          <span class="rating" data-rating="${esc(r.id)}">${ratingBadge(r.id)}</span>
          <p class="addr">${esc(loc(r.kind))}${r.kind ? " · " : ""}${esc(r.address)} ·
            <button type="button" data-focus="${esc(r.id)}">${esc(t("card.showMap"))}</button></p>
          ${walkLine(r)}
          ${closureLine(r)}
        </div>
        <span data-chip="${esc(r.id)}"></span>
      </div>
      <p class="card-summary" data-summary="${esc(r.id)}"></p>
      <div class="card-body" id="body-${esc(r.id)}" hidden>
        <div data-busy="${esc(r.id)}">${busyBlock(busyOf(r.id))}</div>
        ${menuBlock(r)}
        ${hoursBlock(r)}
        ${reviewsBlock(r)}
        ${reportBlock(r)}
      </div>
      <button type="button" class="card-toggle" data-toggle="${esc(r.id)}" aria-expanded="false" aria-controls="body-${esc(r.id)}">
        <span class="card-toggle-label"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>
    </article>`;
}

// Must match KTH_ENTRE in lib/restaurants.js.
const ENTRE = "59.346919,18.0722004";

/** Google Maps walking directions from KTH Entré to the place. */
const routeUrl = (r) => `https://www.google.com/maps/dir/?api=1&origin=${ENTRE}&destination=${r.lat},${r.lng}&travelmode=walking`;

function walkLine(r) {
  if (!r.walk) return "";
  const inside = r.id === "entre";
  const text = inside ? t("walk.inside") : t("walk.text", { min: r.walk.minutes, m: r.walk.meters });
  return `<p class="walk"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4" r="2"/><path d="m9 21 2.5-6.5L14 17v4M7.5 12.5 9 9l4-1.5 2.5 3 2.5 1M11.5 14.5 13 8"/></svg>
    <span>${esc(text)}</span>${inside ? "" : ` · <a href="${esc(routeUrl(r))}" target="_blank" rel="noopener" aria-label="${esc(t("walk.routeLabel", { name: loc(r.name) }))}">${esc(t("walk.route"))}</a>`}</p>`;
}

const miniBusy = (b) =>
  `<span class="mini-busy"><i style="background:${colorOf(b)}"></i>${esc(b.level ? levelLabel(b.level) : t("busy.none"))}</span>`;

/** One line under the card head: crowd level and what's on the menu. */
function summaryHtml(r, view) {
  const crowd = miniBusy(busyOf(r.id));
  let menu;
  if (r.menu.status === "none") menu = t("card.noMenu");
  else if (r.menu.status === "closed") menu = t("card.closed");
  else if (r.menu.status !== "ok") menu = t("card.menuMissing");
  else {
    const visible = r.menu.dishes.filter((_, i) => view.dishes.has(i));
    const filtering = filters.q.trim() || dishFiltersOn();
    const veg = visible.filter((d) => d.veg).length;
    menu = filtering
      ? t("card.matching")(visible.length)
      : `${t(isOtherDay() ? "card.dishesDay" : "card.dishes")(visible.length)}${veg ? ` · ${t("card.vegCount")(veg)}` : ""}`;
  }
  return `${crowd}<span class="mini-menu">${esc(menu)}</span>`;
}

/** Open or close a card. Search matches open it without remembering that. */
function setCardOpen(el, open) {
  const id = el.dataset.card;
  const r = menus.restaurants.find((x) => x.id === id);
  el.classList.toggle("is-open", open);
  el.querySelector(".card-body").hidden = !open;
  const btn = el.querySelector(".card-toggle");
  btn.setAttribute("aria-expanded", String(open));
  btn.querySelector(".card-toggle-label").textContent =
    open ? t("card.collapse") : t(r?.menu.status === "none" ? "card.expandNoMenu" : "card.expand");
}

function toggleCard(id) {
  const el = document.getElementById(`r-${id}`);
  if (!el) return;
  const open = !el.classList.contains("is-open");
  if (open) expanded.add(id);
  else expanded.delete(id);
  autoOpened.delete(id);
  setCardOpen(el, open);
  renderExpandAll();
}

let autoOpened = new Set(); // opened because the search matched dishes inside

function renderExpandAll() {
  const btn = document.getElementById("expand-all");
  if (!btn || !menus) return;
  const visible = [...document.querySelectorAll(".card[data-card]:not([hidden])")];
  const allOpen = visible.length > 0 && visible.every((c) => c.classList.contains("is-open"));
  btn.textContent = t(allOpen ? "filter.collapseAll" : "filter.expandAll");
  btn.dataset.mode = allOpen ? "collapse" : "expand";
}

function expandAll(open) {
  document.querySelectorAll(".card[data-card]:not([hidden])").forEach((el) => {
    if (open) expanded.add(el.dataset.card);
    else { expanded.delete(el.dataset.card); autoOpened.delete(el.dataset.card); }
    setCardOpen(el, open);
  });
  renderExpandAll();
}

function renderChips() {
  for (const r of menus.restaurants) {
    const s = openState(r);
    const el = document.querySelector(`[data-chip="${CSS.escape(r.id)}"]`);
    if (el) el.innerHTML = `<span class="chip ${s.cls}">${esc(s.text)}</span>`;
    document.querySelector(`[data-card="${CSS.escape(r.id)}"]`)?.classList.toggle("is-closed", !s.isOpen);
  }
  if (filters.open) applyFilters(); // places open and close as time passes
}

function renderStats() {
  const rs = menus.restaurants;
  const states = rs.map(openState);
  const reported = rs.filter((r) => busyOf(r.id).level);
  const quietest = reported.sort((a, b) => busyOf(a.id).score - busyOf(b.id).score)[0];
  const vegCount = rs.reduce((n, r) => n + r.menu.dishes.filter((d) => d.veg).length, 0);
  const open = states.filter((s) => s.isOpen).length;
  const stats = isOtherDay()
    ? [
      t("stats.places", { n: rs.length }),
      t("stats.openDay", { n: open, weekday: esc(weekdayName(menus.weekdayIndex)) }),
      t("stats.vegDay", { n: vegCount }),
    ]
    : [
      t("stats.places", { n: rs.length }),
      t("stats.open", { n: open }),
      t("stats.lunch", { n: states.filter((s) => s.lunchNow).length }),
      t("stats.veg", { n: vegCount }),
    ];
  if (quietest && !isOtherDay()) stats.push(t("stats.quietest", { name: esc(quietest.short) }));
  document.getElementById("stats").innerHTML = stats.map((s) => `<span class="stat">${s}</span>`).join("");
  renderGreeting(states);
}

const toMinutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const duration = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`);

/** A line above the heading that fits the time of day. */
function renderGreeting(states) {
  const el = document.getElementById("greeting");
  const wd = menus.weekdayIndex;
  let text = "";
  if (isOtherDay()) text = t("greet.ahead", { weekday: weekdayName(wd) });
  else if (wd >= 5) text = t("greet.weekend");
  else {
    const lunches = menus.restaurants.map((r) => r.lunch?.[wd]).filter(Boolean);
    const now = toMinutes(nowTime());
    const start = Math.min(...lunches.map((l) => toMinutes(l[0])));
    const end = Math.max(...lunches.map((l) => toMinutes(l[1])));
    const serving = states.filter((s) => s.lunchNow).length;
    if (!lunches.length) text = "";
    else if (serving) text = t("greet.lunch")(serving);
    else if (now < start) {
      const hhmm = `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`;
      text = start - now <= 90 ? t("greet.soon")(duration(start - now)) : t("greet.morning", { time: hhmm });
    } else if (now >= end && now < 17 * 60) text = t("greet.after");
    else if (now >= 17 * 60) text = t("greet.evening");
  }
  el.textContent = text;
  el.hidden = !text;
  const banner = document.getElementById("holiday");
  const h = menus.holiday;
  banner.textContent = h ? t(h.severity === "closed" ? "holiday.closed" : "holiday.maybe", { icon: h.icon, name: loc(h.name) }) : "";
  banner.hidden = !h;
}

/** The logo is a plate clock: the fork is the minute hand and the knife the hour hand. */
function renderLogoClock() {
  const [h, m] = nowTime().split(":").map(Number);
  document.querySelector("#logo-clock .hand-min")?.style.setProperty("--angle", `${m * 6}deg`);
  document.querySelector("#logo-clock .hand-hour")?.style.setProperty("--angle", `${(h % 12) * 30 + m / 2}deg`);
}

function renderHeader() {
  applyStaticText();
  const d = new Date(`${menus.date}T12:00:00Z`);
  const date = d.toLocaleDateString(lang === "sv" ? "sv-SE" : "en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  const weekday = weekdayName(menus.weekdayIndex);
  document.getElementById("today-date").textContent =
    t("header.date", { weekday: weekday[0].toUpperCase() + weekday.slice(1), date, week: menus.week });
  const fetched = new Date(menus.fetchedAt).toLocaleTimeString("sv-SE", {
    timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" });
  document.getElementById("updated").textContent = t("updated", { time: fetched });
}

/* ---------- map ---------- */
function pinIcon(r) {
  const open = openState(r).isOpen;
  const bg = `background:${colorOf(busyOf(r.id))}`;
  // Places with a daily menu get a lettered pin; the rest a small dot, so the
  // cluster around Östra station stays readable.
  if (r.menu.status === "none") {
    return L.divIcon({
      className: "",
      html: `<div class="dot ${open ? "" : "pin-closed"}" style="${bg}"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
      popupAnchor: [0, -8],
    });
  }
  return L.divIcon({
    className: "",
    html: `<div class="pin ${open ? "" : "pin-closed"}" style="${bg}"><span>${esc(r.short.charAt(0))}</span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 30],
    popupAnchor: [0, -28],
  });
}

function popupHtml(r) {
  const b = busyOf(r.id);
  const s = openState(r);
  const first = r.menu.dishes.slice(0, 2)
    .map((d) => `<p>• ${esc(lang === "en" && d.en ? d.en.title : d.title)}</p>`).join("");
  return `<div class="popup">
      <h3>${esc(r.name)}</h3>
      <p>${esc(s.text)}</p>
      <p><strong style="color:${colorOf(b)}">${esc(b.level ? levelLabel(b.level) : t("busy.none"))}</strong></p>
      ${first}
      ${walkLine(r)}
      <p><button type="button" data-goto="${esc(r.id)}">${esc(t("popup.seeCard"))}</button></p>
    </div>`;
}

function renderLegend() {
  document.getElementById("legend").innerHTML =
    [1, 2, 3, 4].map((lvl) => `<li><i style="background:${BUSY_COLORS[lvl]}"></i>${esc(levelLabel(lvl))}</li>`).join("") +
    `<li><i style="background:${BUSY_COLORS.none}"></i>${esc(t("legend.none"))}</li>`;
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
  renderLegend();
}

function fitMap() {
  map.invalidateSize();
  map.fitBounds(menus.restaurants.map((r) => [r.lat, r.lng]), { padding: [30, 30], maxZoom: 17, animate: false });
}

/** Resolves once Leaflet (loaded async by index.html) is available. */
const leafletReady = window.L ? Promise.resolve() : new Promise((resolve) =>
  document.getElementById("leaflet-js")?.addEventListener("load", resolve, { once: true }));

function renderMap() {
  if (!window.L) return; // leafletReady renders it later
  if (!map) initMap();
  for (const r of menus.restaurants) {
    if (markers[r.id]) markers[r.id].setIcon(pinIcon(r));
    else markers[r.id] = L.marker([r.lat, r.lng], { icon: pinIcon(r), title: r.name, alt: r.name, zIndexOffset: r.menu.status === "none" ? 0 : 1000 }).addTo(map).bindPopup(() => popupHtml(r)); // content built when opened
  }
  for (const m of menus.microwaves?.places ?? []) {
    markers[m.id] ??= L.marker([m.lat, m.lng], {
      icon: L.divIcon({ className: "", html: `<div class="mw-pin">${MW_SVG}</div>`, iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -13] }),
      title: loc(m.name), alt: loc(m.name),
    }).bindPopup(() => `<div class="popup"><h3>${esc(loc(m.name))}</h3><p>${esc(loc(m.floor))} · ${esc(m.address)}</p>${walkLine(m)}</div>`);
  }
  applyFilters();
  if (!renderMap.fitted && isMapVisible()) {
    fitMap();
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
  const mini = document.querySelector(`[data-summary="${CSS.escape(id)}"] .mini-busy`);
  if (mini) mini.outerHTML = miniBusy(summary);
  if (markers[id]) markers[id].setIcon(pinIcon(r));
}

/* ---------- mobile list / map tabs ---------- */
const mobileQuery = matchMedia("(max-width: 960px)");
const isMapVisible = () => !mobileQuery.matches || document.body.classList.contains("view-map");

function setView(view) {
  document.body.classList.toggle("view-map", view === "map");
  history.replaceState(null, "", view === "map" ? "#map" : location.pathname + location.search);
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === view)));
  if (view === "map" && map) {
    // The map was hidden, so Leaflet has to re-measure it.
    requestAnimationFrame(() => {
      if (renderMap.fitted) map.invalidateSize();
      else { fitMap(); renderMap.fitted = true; }
    });
  }
  if (mobileQuery.matches) document.querySelector(".view-tabs")?.scrollIntoView({ block: "start" });
}
mobileQuery.addEventListener("change", () => { if (map) requestAnimationFrame(() => map.invalidateSize()); });

/* ---------- data ---------- */
/** GET a JSON endpoint, reusing the request index.html started early (once) when it asked for the same URL. */
function getJson(key, url) {
  const early = window.prefetch?.[key];
  if (early && (key !== "menus" || window.prefetch.menusUrl === url)) {
    window.prefetch[key] = null;
    return early;
  }
  return fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
}

async function loadMenus() {
  try {
    const data = await getJson("menus", `/api/menus?date=${targetDate()}`);
    if (data.date !== targetDate()) return; // a newer day was picked meanwhile
    menus = data;
    document.getElementById("cards").classList.remove("loading");
    renderHeader();
    renderCards();
    renderMap();
    renderStats();
  } catch {
    if (!menus) {
      document.getElementById("cards").innerHTML = `<div class="notice warn">${esc(t("load.error"))}</div>`;
    }
  }
}

async function loadBusy() {
  if (document.hidden) return;
  try {
    const all = await getJson("busy", "/api/busy");
    // Don't let a briefly cached poll overwrite the result of a report you just sent.
    for (const [id, s] of Object.entries(all)) {
      if (Date.now() - (loadBusy.sentAt?.[id] ?? 0) > 15_000) applyBusy(id, s);
    }
    if (menus) renderStats();
    // Sort once when the first crowd data arrives; later polls don't reorder cards under your thumb.
    if (filters.sort === "quiet" && !loadBusy.sorted) { loadBusy.sorted = true; if (menus) renderCards(); }
  } catch { /* offline: try again next tick */ }
}
loadBusy.sentAt = {};

async function report(id, level, btn) {
  const group = btn.closest(".report-btns");
  const name = menus.restaurants.find((r) => r.id === id)?.short ?? "";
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
      const thanks = t("toast.thanks");
      toast(thanks[Math.floor(Math.random() * thanks.length)]);
    } else {
      toast(res.status === 429 ? t("toast.cooldown", { name }) : t("toast.error"));
    }
  } catch {
    toast(t("toast.offline"));
  } finally {
    setTimeout(() => group.querySelectorAll("button").forEach((b) => (b.disabled = false)), 1500);
  }
}

function focusRestaurant(id) {
  const m = markers[id];
  if (!m) return;
  if (mobileQuery.matches) setView("map");
  else document.querySelector(".map-col").scrollIntoView({ behavior: "smooth", block: "start" });
  requestAnimationFrame(() => {
    map.setView(m.getLatLng(), 17, { animate: true });
    m.openPopup();
  });
}

function gotoCard(id) {
  if (mobileQuery.matches) setView("list");
  const card = document.getElementById(`r-${id}`);
  if (!card) return;
  if (card.hidden) clearFilters(); // the map can link to a place the filters hide
  expanded.add(id);
  setCardOpen(card, true);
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
  const fl = e.target.closest("[data-flag]");
  if (fl) return flagReview(fl.dataset.flag, fl.dataset.flagFor);
  const g = e.target.closest("[data-goto]");
  if (g) return gotoCard(g.dataset.goto);
  const v = e.target.closest("[data-view]");
  if (v) return setView(v.dataset.view);
  const l = e.target.closest("[data-lang]");
  if (l) return setLang(l.dataset.lang);
  const day = e.target.closest("[data-date]");
  if (day) return chooseDate(day.dataset.date);
  const fc = e.target.closest("[data-filter]");
  if (fc) return toggleFilter(fc.dataset.filter);
  if (e.target.closest("#clear-filters")) return clearFilters();
  if (e.target.closest("[data-feedback]")) return openFeedback();
  const tg = e.target.closest("[data-toggle]");
  if (tg) return toggleCard(tg.dataset.toggle);
  const ea = e.target.closest("#expand-all");
  if (ea) return expandAll(ea.dataset.mode !== "collapse");
  // The card head works as a toggle too, except for its own buttons and links.
  const head = e.target.closest(".card-head");
  if (head && !e.target.closest("button, a") && !getSelection().toString()) return toggleCard(head.closest(".card").dataset.card);
  if (e.target.closest("#clear-search")) { searchInput.value = ""; filters.q = ""; saveFilters(); applyFilters(); searchInput.focus(); }
});

/* ---------- search, filters & sorting ---------- */
// All client-side: the page already has every place and today's dishes.

const KIND_GROUP = {
  "Restaurant": "restaurant", "Lunch buffet": "restaurant", "Korean restaurant": "restaurant", "Bar & restaurant": "restaurant", "Indian restaurant": "restaurant",
  "Café": "cafe", "Bakery & café": "cafe",
  "Pizzeria": "fastfood", "Kebab & grill": "fastfood",
  "Student pub": "pub",
};
const kindGroup = (r) => KIND_GROUP[r.kind?.en] ?? "restaurant";
const GLUTEN = /gluten|vete|råg|korn|dinkel|havre/i;
const LACTOSE = /laktos|mjölk/i;

/** Lowercase without accents, so "kottbullar" finds "köttbullar". */
const norm = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const SORTS = ["rating", "near", "area", "quiet", "name"];
const FILTER_DEFAULTS = { open: false, veg: false, menu: false, noGluten: false, noLactose: false, types: [], areas: [], sort: "rating" };
const filters = (() => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("filters") ?? "{}"); } catch { /* storage blocked or bad JSON */ }
  const f = { ...FILTER_DEFAULTS, ...saved, q: new URLSearchParams(location.search).get("q") ?? "" };
  if (!SORTS.includes(f.sort)) f.sort = FILTER_DEFAULTS.sort; // "default" was the old name for "area"
  if (Array.isArray(f.areas)) f.areas = f.areas.map((a) => (a === "valhallavagen" ? "nearby" : a)); // old name
  // Older versions stored these two on their own.
  try {
    if (localStorage.getItem("vegOnly") === "1") f.veg = true;
    if (localStorage.getItem("openOnly") === "1") f.open = true;
    localStorage.removeItem("vegOnly");
    localStorage.removeItem("openOnly");
  } catch { /* ignore */ }
  return f;
})();

function saveFilters() {
  const { q, ...rest } = filters;
  try { localStorage.setItem("filters", JSON.stringify(rest)); } catch { /* ignore */ }
  const url = new URL(location.href);
  if (q.trim()) url.searchParams.set("q", q.trim());
  else url.searchParams.delete("q");
  history.replaceState(null, "", url);
}

const dishFiltersOn = () => filters.veg || filters.noGluten || filters.noLactose;
const anyFilterOn = () => filters.q.trim() || filters.open || filters.menu || dishFiltersOn()
  || filters.types.length || filters.areas.length;

function dishPasses(d) {
  if (filters.veg && !d.veg) return false;
  // Allergen filters only trust dishes that list their allergens.
  if (filters.noGluten && (!d.allergens.length || d.allergens.some((a) => GLUTEN.test(a)))) return false;
  if (filters.noLactose && (!d.allergens.length || d.allergens.some((a) => LACTOSE.test(a)))) return false;
  return true;
}

const dishText = (d) => norm([d.title, d.description, d.category, d.en?.title, d.en?.description].join(" "));
const placeText = (r) => norm([r.name, r.short, r.kind?.en, r.kind?.sv, r.address].join(" "));

/** Which places and dishes to show: {id: {show, dishes: Set of visible dish indexes, matches: Set}} */
function evaluate() {
  const terms = norm(filters.q).split(/\s+/).filter(Boolean);
  const result = {};
  for (const r of menus.restaurants) {
    const place = placeText(r);
    const placeHit = terms.every((t) => place.includes(t));
    const dishes = new Set();
    const matches = new Set();
    r.menu.dishes.forEach((d, i) => {
      if (!dishPasses(d)) return;
      const text = dishText(d);
      const hit = terms.length && terms.every((t) => place.includes(t) || text.includes(t)) && terms.some((t) => text.includes(t));
      if (hit) matches.add(i);
      if (!terms.length || placeHit || hit) dishes.add(i);
    });
    let show = !terms.length || placeHit || matches.size > 0;
    if (filters.open && !openState(r).isOpen) show = false;
    if ((filters.menu || dishFiltersOn()) && r.menu.status !== "ok") show = false;
    if (dishFiltersOn() && !dishes.size) show = false;
    if (filters.types.length && !filters.types.includes(kindGroup(r))) show = false;
    if (filters.areas.length && !filters.areas.includes(r.area)) show = false;
    result[r.id] = { show, dishes, matches };
  }
  return result;
}

const mwText = (m) => norm([m.name.en, m.name.sv, m.floor.en, m.floor.sv, m.address, "microwave mikrovågsugn mikro"].join(" "));

/** Microwave spots show only when their chip is on, and never with menu filters. */
function microwaveVisible(m) {
  if (!filters.types.includes("microwave")) return false;
  if (filters.menu || dishFiltersOn()) return false;
  if (filters.areas.length && !filters.areas.includes("campus")) return false;
  const text = mwText(m);
  return norm(filters.q).split(/\s+/).filter(Boolean).every((term) => text.includes(term));
}

/** Wrap the search terms in <mark>, on escaped text. */
function highlight(text) {
  const terms = norm(filters.q).split(/\s+/).filter(Boolean);
  const safe = esc(text);
  if (!terms.length) return safe;
  // Match on the accent-free form but mark the original characters (same length after NFD-stripping per char).
  const plain = [...text].map((c) => norm(c));
  const hits = new Array(plain.length).fill(false);
  const joined = plain.join("");
  const offsets = []; // index in joined → index in text
  plain.forEach((c, i) => { for (let k = 0; k < c.length; k++) offsets.push(i); });
  for (const term of terms) {
    for (let at = joined.indexOf(term); at !== -1; at = joined.indexOf(term, at + 1)) {
      for (let k = at; k < at + term.length; k++) hits[offsets[k]] = true;
    }
  }
  let out = "";
  [...text].forEach((c, i) => {
    const e = esc(c);
    if (hits[i] && !hits[i - 1]) out += "<mark>";
    out += e;
    if (hits[i] && !hits[i + 1]) out += "</mark>";
  });
  return out;
}

function sortedRestaurants() {
  const rs = [...menus.restaurants];
  const name = (r) => r.name.replace(/^restaurang\s+/i, "");
  switch (filters.sort) {
    case "rating":
      // Unrated places last; ties keep the area order (sort is stable).
      return rs.sort((a, b) => (ratings[b.id]?.avg ?? -1) - (ratings[a.id]?.avg ?? -1)
        || (ratings[b.id]?.count ?? 0) - (ratings[a.id]?.count ?? 0));
    case "quiet": {
      const key = (r) => (openState(r).isOpen ? 0 : 10) + (busyOf(r.id).level ?? 5);
      return rs.sort((a, b) => key(a) - key(b));
    }
    case "name":
      return rs.sort((a, b) => name(a).localeCompare(name(b), "sv"));
    case "near":
      return rs.sort((a, b) => (a.walk?.meters ?? Infinity) - (b.walk?.meters ?? Infinity));
    default:
      return rs; // "area": campus first, then the vicinity, as listed in lib/restaurants.js
  }
}

function applyFilters() {
  renderFilterChips();
  if (!menus) return;
  const res = evaluate();
  let shown = 0;
  for (const r of menus.restaurants) {
    const { show, dishes, matches } = res[r.id];
    const el = document.getElementById(`r-${r.id}`);
    if (!el) continue;
    el.hidden = !show;
    if (show) shown++;
    el.querySelector("h3").innerHTML = highlight(r.name);
    el.querySelector(".card-summary").innerHTML = summaryHtml(r, res[r.id]);
    // While searching, open cards whose dishes match, so the matches are visible.
    const auto = Boolean(filters.q.trim()) && matches.size > 0;
    if (auto && !expanded.has(r.id)) autoOpened.add(r.id);
    if (!auto) autoOpened.delete(r.id);
    setCardOpen(el, expanded.has(r.id) || autoOpened.has(r.id));
    el.querySelectorAll(".dish").forEach((li) => {
      const i = Number(li.dataset.dish);
      li.hidden = !dishes.has(i);
      li.classList.toggle("is-match", matches.has(i));
      const title = li.querySelector(".dish-title");
      title.innerHTML = highlight(title.dataset.text);
    });
    // Show pins only for places in the list.
    const m = markers[r.id];
    if (m && map) {
      if (show && !map.hasLayer(m)) m.addTo(map);
      if (!show && map.hasLayer(m)) m.remove();
    }
  }
  let mwShown = 0;
  for (const m of menus.microwaves?.places ?? []) {
    const el = document.getElementById(m.id);
    if (!el) continue;
    const show = microwaveVisible(m);
    el.hidden = !show;
    if (show) mwShown++;
    el.querySelector("h3").innerHTML = highlight(loc(m.name));
    const mk = markers[m.id];
    if (mk && map) {
      if (show && !map.hasLayer(mk)) mk.addTo(map);
      if (!show && map.hasLayer(mk)) mk.remove();
    }
  }
  const section = document.getElementById("mw-section");
  if (section) section.hidden = !mwShown;
  // Area headings only make sense in the default order, and only above visible cards.
  document.querySelectorAll(".area-title").forEach((h) => {
    let next = h.nextElementSibling;
    let any = false;
    while (next && !next.classList.contains("area-title")) { if (next.matches(".card:not([hidden])")) any = true; next = next.nextElementSibling; }
    h.hidden = !any || filters.sort !== "area";
  });
  const total = menus.restaurants.length;
  const onlyMicrowaves = filters.types.length === 1 && filters.types[0] === "microwave";
  const placesText = shown === total ? t("filter.countAll", { n: total }) : t("filter.count", { n: shown, total });
  document.getElementById("result-count").textContent = onlyMicrowaves && mwShown
    ? t("filter.mwCount")(mwShown).replace(/^ · /, "")
    : placesText + (mwShown ? t("filter.mwCount")(mwShown) : "");
  document.getElementById("no-results").hidden = shown + mwShown > 0;
  document.getElementById("clear-filters").hidden = !anyFilterOn();
  renderExpandAll();
}

const FILTER_CHIPS = [
  ["open", () => t(isOtherDay() ? "filter.openDay" : "filter.open")],
  ["veg", () => t("filter.veg")],
  ["noGluten", () => t("filter.noGluten")],
  ["noLactose", () => t("filter.noLactose")],
  ["menu", () => t("filter.menu")],
  ["types:restaurant", () => t("filter.restaurants")],
  ["types:cafe", () => t("filter.cafes")],
  ["types:fastfood", () => t("filter.fastfood")],
  ["types:pub", () => t("filter.pubs")],
  ["types:microwave", () => t("filter.microwaves")],
  ["areas:campus", () => t("filter.campus")],
  ["areas:nearby", () => t("filter.nearby")],
];

function chipOn(key) {
  const [group, value] = key.split(":");
  return value ? filters[group].includes(value) : filters[group];
}

function renderFilterChips() {
  document.getElementById("filter-chips").innerHTML = FILTER_CHIPS.map(([key, label]) =>
    `<button type="button" class="fchip" data-filter="${key}" aria-pressed="${chipOn(key)}">${esc(label())}</button>`).join("");
  const sort = document.getElementById("sort");
  sort.innerHTML = SORTS.map((k) =>
    `<option value="${k}" ${filters.sort === k ? "selected" : ""}>${esc(t(`sort.${k}`))}</option>`).join("");
  document.getElementById("q").placeholder = t("filter.search");
  const note = document.getElementById("filter-note");
  note.hidden = !(filters.noGluten || filters.noLactose);
  note.textContent = t("filter.allergenNote");
}

function toggleFilter(key) {
  const [group, value] = key.split(":");
  if (value) {
    const list = filters[group];
    filters[group] = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  } else {
    filters[group] = !filters[group];
  }
  saveFilters();
  applyFilters();
}

function clearFilters() {
  Object.assign(filters, { ...FILTER_DEFAULTS, sort: filters.sort, q: "" });
  document.getElementById("q").value = "";
  saveFilters();
  applyFilters();
}

const searchInput = document.getElementById("q");
searchInput.value = filters.q;
let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { filters.q = searchInput.value; saveFilters(); applyFilters(); }, 120);
});
document.getElementById("sort").addEventListener("change", (e) => {
  filters.sort = e.target.value;
  saveFilters();
  renderCards();
});
/* ---------- feedback ---------- */
const feedbackDialog = document.getElementById("feedback");
const feedbackForm = document.getElementById("feedback-form");

function openFeedback() {
  const kinds = ["suggestion", "wrong_info", "bug", "other"];
  const select = feedbackForm.elements.kind;
  const current = select.value || "suggestion";
  select.innerHTML = kinds.map((k) => `<option value="${k}" ${k === current ? "selected" : ""}>${esc(t(`feedback.kind.${k}`))}</option>`).join("");
  feedbackDialog.showModal();
  feedbackForm.elements.text.focus();
}

feedbackForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (e.submitter?.value === "cancel") return feedbackDialog.close();
  const f = feedbackForm.elements;
  const button = feedbackForm.querySelector('button[value="send"]');
  button.disabled = true;
  try {
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: f.kind.value, text: f.text.value, lang, website: f.website.value }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const key = `feedback.err.${body.error}`;
      return toast(t(key) === key ? t("toast.error") : t(key));
    }
    feedbackForm.reset();
    feedbackDialog.close();
    toast(t("feedback.thanks"));
  } catch {
    toast(t("toast.offline"));
  } finally {
    button.disabled = false;
  }
});
feedbackForm.elements.text.addEventListener("input", (e) => {
  document.getElementById("feedback-count").textContent = `${e.target.value.length}/1000`;
});
// Clicking the backdrop closes the dialog.
feedbackDialog.addEventListener("click", (e) => { if (e.target === feedbackDialog) feedbackDialog.close(); });

// "/" jumps to the search box, as on many sites.
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !e.target.closest("input, textarea, select")) { e.preventDefault(); searchInput.focus(); }
});

function tick() {
  document.getElementById("clock").textContent = stockholmNow().time;
  renderLogoClock();
  if (menus) {
    renderChips();
    renderStats();
    for (const r of menus.restaurants) markers[r.id]?.setIcon(pinIcon(r));
    if (menus.date !== targetDate()) { renderDayPicker(); loadMenus(); } // the day changed while the tab was open
  }
}

applyStaticText();
renderDayPicker();
applyFilters(); // draws the chips before the menus arrive
if (location.hash === "#map") setView("map");
Promise.all([loadBusy(), loadMenus(), loadRatings(), leafletReady]).then(() => { if (menus) renderMap(); });
setInterval(loadRatings, 5 * 60_000);
tick();
setInterval(tick, 30_000);
setInterval(loadBusy, 30_000);          // crowd levels change quickly
setInterval(loadMenus, 15 * 60_000);    // menus change slowly
document.addEventListener("visibilitychange", () => { if (!document.hidden) loadBusy(); });
