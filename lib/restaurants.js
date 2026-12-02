// Static facts about the restaurants and cafés on and next to KTH Campus Valhallavägen.
//
// hours / lunch: one entry per weekday, Monday first; null = closed / no lunch.
//   Times are "HH:MM", Stockholm time. A closing time earlier than the opening
//   time means after midnight ("10:00"–"04:00").
//   lunch: null for the whole field means the lunch hours aren't known.
// scraper: name of a parser in lib/scrapers.js (SCRAPERS), or null if the place
//   publishes no daily menu online.
// kind, price, hoursNote: {en, sv}. area: "campus" or "valhallavagen".
// Coordinates: OpenStreetMap nodes (checked with Nominatim, December 2026).
// Sources for hours and prices are noted per entry; check them each term.

/** Same hours Monday–Friday, closed at the weekend. */
const weekdays = (open, close) => [...Array(5)].map(() => [open, close]).concat([null, null]);
/** Monday–Friday hours plus Saturday and Sunday ([open, close] or null). */
const week = ([open, close], sat = null, sun = null) => [...weekdays(open, close).slice(0, 5), sat, sun];

const KIND = {
  restaurant: { en: "Restaurant", sv: "Restaurang" },
  buffet: { en: "Lunch buffet", sv: "Lunchbuffé" },
  cafe: { en: "Café", sv: "Kafé" },
  pizzeria: { en: "Pizzeria", sv: "Pizzeria" },
  bar: { en: "Bar & restaurant", sv: "Bar & restaurang" },
  grill: { en: "Kebab & grill", sv: "Kebab & grill" },
  korean: { en: "Korean restaurant", sv: "Koreansk restaurang" },
  bakery: { en: "Bakery & café", sv: "Bageri & kafé" },
};
const OSM_HOURS = {
  en: "Opening hours from OpenStreetMap; not confirmed by the place itself.",
  sv: "Öppettider från OpenStreetMap; inte bekräftade av stället självt.",
};

export const RESTAURANTS = [
  // ------------------------------------------------------------ on campus
  {
    // thskth.se/sv/nymble-och-osqvik/restaurang-och-cafe: lunch 11:30–14, bistro 13–15
    id: "nymble",
    name: "Restaurang Nymble",
    short: "Nymble",
    area: "campus",
    kind: KIND.restaurant,
    address: "Drottning Kristinas väg 15–19 (Nymble)",
    lat: 59.3471287,
    lng: 18.0705445,
    hours: weekdays("11:30", "15:00"),
    lunch: weekdays("11:30", "14:00"),
    hoursNote: { en: "Bistro menu 13:00–15:00.", sv: "Bistromeny 13:00–15:00." },
    price: {
      en: "115 kr · 95 kr students · 89 kr THS members (salad, bread and coffee included)",
      sv: "115 kr · 95 kr studenter · 89 kr THS-medlemmar (sallad, bröd och kaffe ingår)",
    },
    website: "https://thskth.se/en/nymble-osqvik/restaurants",
    // THS publishes the weekly menu only as an image; Gastrogate has it as text.
    menuUrl: "https://nymble.gastrogate.com/lunch/",
    scraper: "gastrogate",
  },
  {
    // nordrest.se/restaurang/taste-by-nordrest-kth: 08–15, lunch 10:30–13:30
    id: "taste",
    name: "Taste by Nordrest",
    short: "Taste",
    area: "campus",
    kind: KIND.buffet,
    address: "Malvinas väg 4",
    lat: 59.3502327,
    lng: 18.0674615,
    hours: weekdays("08:00", "15:00"),
    lunch: weekdays("10:30", "13:30"),
    price: {
      en: "139 kr · 129 kr with loyalty card (salad buffet, bread, coffee and soft-serve included)",
      sv: "139 kr · 129 kr med stammiskort (salladsbuffé, bröd, kaffe och mjukglass ingår)",
    },
    website: "https://www.nordrest.se/restaurang/taste-by-nordrest-kth/",
    menuUrl: "https://www.nordrest.se/restaurang/taste-by-nordrest-kth/",
    scraper: "castit",
  },
  {
    // restaurangbrazilia.se (incl. its JSON-LD): Mon–Thu 9–20, Fri 9–22, lunch 10:30–13:30
    id: "brazilia",
    name: "Restaurang Brazilia",
    short: "Brazilia",
    area: "campus",
    kind: KIND.buffet,
    address: "Brinellvägen 64A",
    lat: 59.3532748,
    lng: 18.0654241,
    hours: [["09:00", "20:00"], ["09:00", "20:00"], ["09:00", "20:00"], ["09:00", "20:00"], ["09:00", "22:00"], null, null],
    lunch: weekdays("10:30", "13:30"),
    hoursNote: { en: "After work from 16:00.", sv: "After work från 16:00." },
    price: {
      en: "Buffet 152 kr · 143 kr students · 134 kr takeaway",
      sv: "Buffé 152 kr · 143 kr studenter · 134 kr avhämtning",
    },
    website: "https://restaurangbrazilia.se/",
    menuUrl: "https://restaurangbrazilia.se/veckans-lunch",
    scraper: "brazilia",
  },
  {
    // systerobror.se/restaurang/dagens-lunch: lunch 10:30–14 (only hours published)
    id: "systerobror",
    name: "Syster O Bror",
    short: "Syster O Bror",
    area: "campus",
    kind: KIND.restaurant,
    address: "Drottning Kristinas väg 24",
    lat: 59.3485849,
    lng: 18.0709291,
    hours: weekdays("10:30", "14:00"),
    lunch: weekdays("10:30", "14:00"),
    price: { en: "From 130 kr before 11:30, from 135 kr after", sv: "Från 130 kr före 11:30, från 135 kr efter" },
    website: "https://www.systerobror.se/",
    menuUrl: "https://www.systerobror.se/restaurang/dagens-lunch",
    scraper: "systerobror",
  },
  {
    // nordrest.se/restaurang/restaurang-propellern: Mon–Thu 7:30–16, Fri 7:30–15; lunch hours not published
    id: "propellern",
    name: "Restaurang Propellern",
    short: "Propellern",
    area: "campus",
    kind: KIND.restaurant,
    address: "Drottning Kristinas väg 37 (Försvarshögskolan)",
    lat: 59.3489081,
    lng: 18.0696958,
    hours: week(["07:30", "16:00"]).map((h, i) => (i === 4 ? ["07:30", "15:00"] : h)),
    lunch: null,
    price: null,
    website: "https://www.nordrest.se/restaurang/restaurang-propellern/",
    menuUrl: "https://www.nordrest.se/restaurang/restaurang-propellern/",
    scraper: "castit",
  },
  {
    // thskth.se restaurant pages: 07:30–15:30, soup lunch 11:30–13:30
    id: "thscafe",
    name: "THS Café",
    short: "THS Café",
    area: "campus",
    kind: KIND.cafe,
    address: "Drottning Kristinas väg 15–19 (Nymble)",
    lat: 59.3476061,
    lng: 18.0705257,
    hours: weekdays("07:30", "15:30"),
    lunch: weekdays("11:30", "13:30"),
    hoursNote: { en: "Breakfast 07:45–10:00. Soup lunch.", sv: "Frukost 07:45–10:00. Soppunch." },
    price: { en: "Soup 59 kr · salads and bowls 102–110 kr", sv: "Soppa 59 kr · sallader och bowls 102–110 kr" },
    website: "https://thskth.se/en/nymble-osqvik/restaurants",
    menuUrl: null,
    scraper: null,
  },
  {
    // THS lists Café Entré 07:30–17:30; it is in the KTH Entré building (KTH Places)
    id: "entre",
    name: "Café Entré",
    short: "Entré",
    area: "campus",
    kind: KIND.cafe,
    address: "Drottning Kristinas väg 4 (KTH Entré)",
    lat: 59.3472868,
    lng: 18.0718245,
    hours: weekdays("07:30", "17:30"),
    lunch: null,
    price: null,
    website: "https://thskth.se/en/nymble-osqvik/restaurants",
    menuUrl: null,
    scraper: null,
  },
  {
    // storiescafe.se/pa-kth: Mon–Thu 8–17, Fri 8–15, lunch 10:30–13:30
    id: "stories",
    name: "Stories på KTH",
    short: "Stories",
    area: "campus",
    kind: KIND.cafe,
    address: "Osquars backe 31 (KTH Library)",
    lat: 59.3478198,
    lng: 18.0728004,
    hours: [["08:00", "17:00"], ["08:00", "17:00"], ["08:00", "17:00"], ["08:00", "17:00"], ["08:00", "15:00"], null, null],
    lunch: weekdays("10:30", "13:30"),
    price: { en: "Lunch dishes 98–138 kr · soup 77 kr", sv: "Lunchrätter 98–138 kr · soppa 77 kr" },
    website: "https://storiescafe.se/pa-kth",
    menuUrl: "https://storiescafe.se/pa-kth",
    scraper: null,
  },
  {
    // thecoffice.se has no hours; OSM: Mon–Fri 7–18, Sat–Sun 10–15
    id: "coffice",
    name: "The Coffice",
    short: "Coffice",
    area: "campus",
    kind: KIND.cafe,
    address: "Drottning Kristinas väg 36",
    lat: 59.3506501,
    lng: 18.0682438,
    hours: week(["07:00", "18:00"], ["10:00", "15:00"], ["10:00", "15:00"]),
    lunch: null,
    hoursNote: OSM_HOURS,
    price: null,
    website: "https://thecoffice.se/",
    menuUrl: null,
    scraper: null,
  },
  {
    // lacampus.se/kontakt: Mon–Fri 10–21, Sat–Sun 11–20
    id: "lacampus",
    name: "La Campus",
    short: "La Campus",
    area: "campus",
    kind: KIND.pizzeria,
    address: "Drottning Kristinas väg 13",
    lat: 59.3468307,
    lng: 18.071528,
    hours: week(["10:00", "21:00"], ["11:00", "20:00"], ["11:00", "20:00"]),
    lunch: null,
    price: null,
    website: "https://www.lacampus.se/",
    menuUrl: "https://www.lacampus.se/",
    scraper: null,
  },

  // --------------------------------------------- Valhallavägen, next to campus
  {
    // ostrastation.se: Mon 10–21, Tue–Fri 10–22, Sat 12–20; lunch weekdays 10–14:30
    id: "ostrastation",
    name: "Järnvägsrestaurangen Östra Station",
    short: "Östra Station",
    area: "valhallavagen",
    kind: KIND.restaurant,
    address: "Valhallavägen 77",
    lat: 59.346092,
    lng: 18.0713793,
    hours: [["10:00", "21:00"], ["10:00", "22:00"], ["10:00", "22:00"], ["10:00", "22:00"], ["10:00", "22:00"], ["12:00", "20:00"], null],
    lunch: weekdays("10:00", "14:30"),
    price: {
      en: "166 kr (drink, salad, bread, coffee and cake included) · 141 kr takeaway",
      sv: "166 kr (måltidsdryck, sallad, bröd, kaffe och kaka ingår) · 141 kr avhämtning",
    },
    website: "https://www.ostrastation.se/",
    menuUrl: "https://www.ostrastation.se/lunch",
    scraper: "ostrastation",
  },
  {
    // oktav.nu/meny-utbud: lunch Mon–Fri 11–14. Full hours: OSM Mon–Fri 8–18
    id: "oktav",
    name: "Restaurang Oktav (KMH)",
    short: "Oktav",
    area: "valhallavagen",
    kind: KIND.restaurant,
    address: "Valhallavägen 105 (Royal College of Music)",
    lat: 59.3444675,
    lng: 18.0817243,
    hours: weekdays("08:00", "18:00"),
    lunch: weekdays("11:00", "14:00"),
    hoursNote: {
      en: "Lunch hours from oktav.nu; other opening hours from OpenStreetMap, not confirmed.",
      sv: "Lunchtider från oktav.nu; övriga öppettider från OpenStreetMap, inte bekräftade.",
    },
    price: {
      en: "Vegetarian 115 kr · meat 125 kr · fish 130 kr",
      sv: "Vegetariskt 115 kr · kött 125 kr · fisk 130 kr",
    },
    website: "https://oktav.nu/",
    menuUrl: "https://oktav.nu/meny-utbud/",
    scraper: "oktav",
  },
  {
    // bullens.nu: Mon–Sat 11–23
    id: "bullens",
    name: "Bullens Bar & Restaurang",
    short: "Bullens",
    area: "valhallavagen",
    kind: KIND.bar,
    address: "Valhallavägen 71",
    lat: 59.3462421,
    lng: 18.0700457,
    hours: week(["11:00", "23:00"], ["11:00", "23:00"], null),
    lunch: null,
    price: { en: "Burgers from 149 kr", sv: "Burgare från 149 kr" },
    website: "https://www.bullens.nu/",
    menuUrl: "https://www.bullens.nu/var-meny/",
    scraper: null,
  },
  {
    // kebabkitchen.se: Mon–Thu 10–21:30, Fri 10–04, Sat 13–04, Sun 13–21:30
    id: "kebabkitchen",
    name: "Kebab Kitchen",
    short: "Kebab Kitchen",
    area: "valhallavagen",
    kind: KIND.grill,
    address: "Valhallavägen 69",
    lat: 59.346387,
    lng: 18.069639,
    hours: [["10:00", "21:30"], ["10:00", "21:30"], ["10:00", "21:30"], ["10:00", "21:30"], ["10:00", "04:00"], ["13:00", "04:00"], ["13:00", "21:30"]],
    lunch: null,
    price: { en: "Dishes 129–179 kr", sv: "Rätter 129–179 kr" },
    website: "https://kebabkitchen.se/",
    menuUrl: null,
    scraper: null,
  },
  {
    // nopo1988.se mentions a lunch; hours from OSM
    id: "nopo",
    name: "Nopo 1988",
    short: "Nopo",
    area: "valhallavagen",
    kind: KIND.korean,
    address: "Valhallavägen 67",
    lat: 59.3464847,
    lng: 18.0693649,
    hours: [["11:00", "14:00"], ["11:00", "20:00"], ["11:00", "20:00"], ["11:00", "20:00"], ["11:00", "21:00"], ["12:00", "21:00"], ["12:00", "20:00"]],
    lunch: null,
    hoursNote: OSM_HOURS,
    price: null,
    website: "https://www.nopo1988.se/",
    menuUrl: null,
    scraper: null,
  },
  {
    // bullarochbrod.se: weekdays 7–18, Sat 8–17, Sun 9–17
    id: "bullarochbrod",
    name: "Bullar & Bröd",
    short: "Bullar & Bröd",
    area: "valhallavagen",
    kind: KIND.bakery,
    address: "Valhallavägen 65",
    lat: 59.3466497,
    lng: 18.0688879,
    hours: week(["07:00", "18:00"], ["08:00", "17:00"], ["09:00", "17:00"]),
    lunch: null,
    price: null,
    website: "https://www.bullarochbrod.se/",
    menuUrl: null,
    scraper: null,
  },
  {
    // ostrabageriet.com has no hours; OSM: Mon–Fri 6–18, Sat 6:30–15
    id: "ostrabageriet",
    name: "Östra Bageriet",
    short: "Östra Bageriet",
    area: "valhallavagen",
    kind: KIND.bakery,
    address: "Drottning Kristinas väg 1 (Östra station)",
    lat: 59.3459727,
    lng: 18.0714639,
    hours: week(["06:00", "18:00"], ["06:30", "15:00"], null),
    lunch: null,
    hoursNote: OSM_HOURS,
    price: null,
    website: "https://www.ostrabageriet.com/",
    menuUrl: null,
    scraper: null,
  },
];

// Walking distance from KTH Entré's street entrance (Drottning Kristinas väg 4),
// along footpaths in OpenStreetMap, routed with the FOSSGIS OSRM foot profile.
// Regenerate with `npm run walking` after adding a place or moving a pin.
export const KTH_ENTRE = { lat: 59.346919, lng: 18.0722004 };
const WALK = {
  nymble: [210, 171], taste: [550, 445], brazilia: [870, 697], systerobror: [230, 185],
  propellern: [280, 227], thscafe: [140, 112], entre: [50, 41], stories: [130, 107],
  coffice: [500, 398], lacampus: [60, 47], ostrastation: [140, 112], oktav: [820, 660],
  bullens: [230, 188], kebabkitchen: [260, 210], nopo: [280, 226], bullarochbrod: [320, 252],
  ostrabageriet: [130, 104],
}; // id -> [metres (rounded to 10), seconds]
for (const r of RESTAURANTS) {
  const w = WALK[r.id];
  r.walk = w ? { meters: w[0], minutes: Math.max(1, Math.round(w[1] / 60)) } : null;
}

export const BY_ID = Object.fromEntries(RESTAURANTS.map((r) => [r.id, r]));
