// `npm run scrape` → print this week's scraped menus, to check the parsers against the live sites.
import { RESTAURANTS } from "../lib/restaurants.js";

try { process.loadEnvFile(".env"); } catch { /* no .env: fine */ }
import { fetchImageMenu } from "../lib/imageMenu.js";
import { fetchWeekMenu, WEEKDAYS_SV } from "../lib/scrapers.js";

for (const r of RESTAURANTS.filter((x) => x.scraper)) {
  console.log(`\n=== ${r.name}`);
  try {
    const { week, days } = r.scraper === "image" ? await fetchImageMenu(r) : await fetchWeekMenu(r);
    console.log(`week ${week}`);
    for (const [day, dishes] of Object.entries(days)) {
      console.log(` ${WEEKDAYS_SV[day]}`);
      for (const d of dishes) {
        console.log(`   • ${d.category ? `[${d.category}] ` : ""}${d.title}${d.description ? ` (${d.description})` : ""}${d.veg ? " 🌱" : ""}`);
      }
    }
  } catch (err) {
    console.log("ERROR:", err.message);
  }
}
