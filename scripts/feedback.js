// Print visitor feedback: `npm run feedback` (reads KV_REST_API_* from .env).
// Pass a number to limit how many: `npm run feedback -- 20`.

import { getFeedbackStore } from "../lib/feedback.js";
import { redis } from "../lib/redis.js";

try { process.loadEnvFile(".env"); } catch { /* no .env */ }
if (!redis()) {
  console.error("No database configured. Put KV_REST_API_URL and KV_REST_API_TOKEN in .env (vercel env pull .env).");
  process.exit(1);
}
const entries = await getFeedbackStore().list(Number(process.argv[2]) || 50);
if (!entries.length) console.log("No feedback yet.");
for (const f of entries.reverse()) {
  // Stored text is already cleaned; strip escape characters again so nothing can drive the terminal.
  const text = String(f.text).replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, "");
  console.log(`\n[${new Date(f.at).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" })}] ${f.kind} (${f.lang}) ${f.id}\n${text}`);
}
