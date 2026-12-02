// Walking distances from KTH Entré to every place, for the WALK table in
// lib/restaurants.js and the `walk` fields in lib/microwaves.js: `npm run walking`.
//
// Uses the public FOSSGIS OSRM server with OpenStreetMap's foot profile
// (https://routing.openstreetmap.de). Requests are spaced out to respect its
// usage policy; this is meant to be run by hand, rarely, never from the site.

import { MICROWAVES } from "../lib/microwaves.js";
import { KTH_ENTRE, RESTAURANTS } from "../lib/restaurants.js";

const lines = [];
for (const r of [...RESTAURANTS, ...MICROWAVES]) {
  const url = `https://routing.openstreetmap.de/routed-foot/route/v1/driving/${KTH_ENTRE.lng},${KTH_ENTRE.lat};${r.lng},${r.lat}?overview=false`;
  const res = await fetch(url, { headers: { "User-Agent": "kth-lunch (https://github.com/alm-david/KTH-Lunch)" } });
  const route = (await res.json()).routes?.[0];
  if (!route) {
    console.error(`${r.id}: no route`);
  } else {
    lines.push(`${r.id}: [${Math.round(route.distance / 10) * 10}, ${Math.round(route.duration)}]`);
    console.error(`${r.id.padEnd(14)} ${Math.round(route.distance)} m, ${Math.round(route.duration / 60)} min`);
  }
  await new Promise((done) => setTimeout(done, 1100));
}
console.log(`const WALK = {\n  ${lines.join(", ")},\n};`);
