// Microwave ovens on KTH Campus that every student may use.
//
// Source: KTH's student page "On KTH's campuses", section "Microwaves and
// kitchenettes on campus" (checked 2026-12-02; page last changed 2026-05-26).
// The page doesn't say how many microwaves each place has, so neither do we.
// Coordinates come from OpenStreetMap (building address points) and KTH Places.
// `walk` is [metres, seconds] from KTH Entré; regenerate with `npm run walking`.

export const MICROWAVE_SOURCE = {
  en: "https://www.kth.se/en/student/kontakt/campus/pa-campus-1.1029956",
  sv: "https://www.kth.se/student/kontakt/campus/pa-campus-1.1029956",
};

export const MICROWAVES = [
  {
    id: "mw-nymble",
    name: { en: "Nymble (student union building)", sv: "Kårhuset Nymble" },
    floor: { en: "Ground floor and floor 2", sv: "Bottenvåningen och plan 2" },
    address: "Drottning Kristinas väg 15–19",
    lat: 59.3471287, lng: 18.0705445,
    walk: [210, 171],
  },
  {
    id: "mw-e",
    name: { en: "E building", sv: "E-huset" },
    floor: { en: "Floor 3, room E1315", sv: "Plan 3, rum E1315" },
    address: "Lindstedtsvägen 3",
    lat: 59.346992, lng: 18.072964,
    // KTH Places, room E/1315: "Separat nyckel hämtas på kort expeditionen".
    note: {
      en: "KTH Places says a key for this room is collected at the card office.",
      sv: "Enligt KTH Places hämtas en nyckel till rummet på kortexpeditionen.",
    },
    walk: [40, 36],
  },
  {
    id: "mw-m",
    name: { en: "M building", sv: "M-huset" },
    floor: { en: "Floor 2", sv: "Plan 2" },
    address: "Brinellvägen 64B",
    lat: 59.3534056, lng: 18.0651983,
    walk: [920, 732],
  },
  {
    id: "mw-q",
    name: { en: "Q building", sv: "Q-huset" },
    floor: { en: "Floor 2", sv: "Plan 2" },
    address: "Malvinas väg 6",
    lat: 59.3501139, lng: 18.0670029,
    walk: [540, 431],
  },
  {
    id: "mw-u",
    name: { en: "U building", sv: "U-huset" },
    floor: { en: "Floor 3", sv: "Plan 3" },
    address: "Brinellvägen 26",
    lat: 59.3510457, lng: 18.0701498,
    walk: [550, 441],
  },
  {
    id: "mw-w",
    name: { en: "W building", sv: "W-huset" },
    floor: { en: "Floor 2", sv: "Plan 2" },
    address: "Teknikringen 78A",
    lat: 59.3507163, lng: 18.0704369, // building outline; the address point isn't in OpenStreetMap
    walk: [530, 423],
  },
  {
    id: "mw-v",
    name: { en: "V building", sv: "V-huset" },
    floor: { en: "Floor 3", sv: "Plan 3" },
    address: "Teknikringen 76",
    lat: 59.3510783, lng: 18.0712814,
    walk: [590, 471],
  },
  {
    id: "mw-albanova",
    name: { en: "AlbaNova", sv: "AlbaNova" },
    floor: { en: "Floor 4", sv: "Plan 4" },
    address: "Roslagstullsbacken 33",
    lat: 59.3523334, lng: 18.0584946,
    walk: [1250, 1000],
  },
].map(({ walk, ...m }) => ({ ...m, walk: { meters: walk[0], minutes: Math.max(1, Math.round(walk[1] / 60)) } }));
