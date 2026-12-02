// Static facts about the campus restaurants.
// To add one: add an entry here and a parser in lib/scrapers.js (SCRAPERS).
// Coordinates are from OpenStreetMap.

export const RESTAURANTS = [
  {
    id: "nymble",
    name: "Restaurang Nymble",
    short: "Nymble",
    address: "Drottning Kristinas väg 15–19",
    lat: 59.34727,
    lng: 18.07057,
    lunchHours: ["11:30", "13:30"],
    price: "115 kr · 95 kr students · 89 kr THS members",
    website: "https://thskth.se/en/nymble-osqvik/restaurants",
    menuUrl: "https://www.kvartersmenyn.se/index.php/rest/12247",
    scraper: "kvartersmenyn",
  },
  {
    id: "brazilia",
    name: "Restaurang Brazilia",
    short: "Brazilia",
    address: "Brinellvägen 64A",
    lat: 59.35327,
    lng: 18.06542,
    lunchHours: ["10:30", "13:30"],
    price: "Buffet 152 kr · 143 kr students · 134 kr takeaway",
    website: "https://brazilia.se/",
    menuUrl: "https://brazilia.se/veckans-lunch",
    scraper: "brazilia",
  },
  {
    id: "systerobror",
    name: "Syster O Bror",
    short: "Syster O Bror",
    address: "Drottning Kristinas väg 24",
    lat: 59.34858,
    lng: 18.07093,
    lunchHours: ["10:30", "14:00"],
    price: "From 130 kr before 11:30, from 135 kr after",
    website: "https://www.systerobror.se/",
    menuUrl: "https://www.systerobror.se/restaurang/dagens-lunch",
    scraper: "systerobror",
  },
];

export const BY_ID = Object.fromEntries(RESTAURANTS.map((r) => [r.id, r]));
