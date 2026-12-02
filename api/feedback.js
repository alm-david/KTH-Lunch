// POST /api/feedback {kind, text, lang, website}  → store a suggestion or problem report
//
// There is deliberately no GET: feedback is private. Read it with `npm run feedback`.

import { enforceLimits, errorResponse, hourKey, noStore, readJson, visitor } from "../lib/guard.js";
import { getFeedbackStore, newFeedback, validateFeedback } from "../lib/feedback.js";

export async function POST(request) {
  try {
    const body = await readJson(request);
    // Honeypot: a field people never see. Bots that fill every field get a fake "ok".
    if (body.website) return Response.json({ ok: true }, { headers: noStore });
    const entry = validateFeedback(body);
    const { ipKey } = visitor(request);
    await enforceLimits([
      { key: `fb:ip:${ipKey}`, max: 5, seconds: 3600 },
      { key: `fb:all:${hourKey()}`, max: 100, seconds: 3600, code: "too_busy" },
    ]);
    await getFeedbackStore().add(newFeedback(entry, body.lang));
    return Response.json({ ok: true }, { headers: noStore });
  } catch (err) {
    return errorResponse(err);
  }
}
