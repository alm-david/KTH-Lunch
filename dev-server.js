// Local development server: `npm run dev` → http://localhost:3000
// Serves public/ and runs the files in api/ the same way Vercel does
// (exported GET/POST functions taking a Request and returning a Response).
// Not used in production; Vercel handles all of this itself.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
// Load .env if present (Node's built-in loader; Vercel sets variables itself).
try { process.loadEnvFile(".env"); } catch { /* no .env: fine */ }

const PORT = Number(process.env.PORT) || 3000;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };

async function handleApi(req, res, pathname) {
  const name = pathname.replace(/^\/api\//, "").replace(/\/$/, "");
  if (!/^[a-z0-9-]+$/.test(name)) return send(res, 404, "Not found");
  let mod;
  try {
    mod = await import(join(ROOT, "api", `${name}.js`));
  } catch {
    return send(res, 404, "Not found");
  }
  const handler = mod[req.method];
  if (!handler) return send(res, 405, "Method not allowed");

  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 1_000_000) return send(res, 413, "Too large"); // Vercel's own limit is 4.5 MB
    chunks.push(c);
  }
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  // Like Vercel: the connection decides the client IP, not headers the client sent.
  for (const h of ["x-forwarded-for", "x-real-ip", "x-vercel-forwarded-for"]) headers.set(h, req.socket.remoteAddress ?? "");
  const request = new Request(`http://localhost:${PORT}${req.url}`, {
    method: req.method,
    headers,
    body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
  });

  const response = await handler(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function handleStatic(res, pathname) {
  const file = normalize(join(ROOT, "public", pathname === "/" ? "index.html" : pathname));
  if (!file.startsWith(join(ROOT, "public"))) return send(res, 403, "Forbidden");
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    send(res, 404, "Not found");
  }
}

function send(res, status, text) {
  res.writeHead(status, { "Content-Type": "text/plain" });
  res.end(text);
}

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, "http://localhost"); // throws on e.g. "//": answer 500, don't crash
    if (pathname.startsWith("/api/")) await handleApi(req, res, pathname);
    else await handleStatic(res, decodeURIComponent(pathname));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) send(res, 500, "Internal error");
  }
}).listen(PORT, () => console.log(`KTH Lunch running at http://localhost:${PORT}`));
