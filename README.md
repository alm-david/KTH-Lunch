# KTH Lunch

A public web app showing lunch on KTH Campus Valhallavägen:

- **Today's menus**, scraped automatically from each restaurant's website
- **How busy it is right now**, from anonymous visitor reports (Quiet → Packed)
- **A campus map** with pins coloured by crowd level
- A "vegetarian only" filter, live "serving now" status and prices

It runs for free on **Vercel** (website and API) with **Upstash Redis** (busy reports).

| Restaurant | Menu source |
|---|---|
| Restaurang Nymble | [kvartersmenyn.se](https://www.kvartersmenyn.se/index.php/rest/12247) (the THS site doesn't publish it as text) |
| Restaurang Brazilia | [brazilia.se/veckans-lunch](https://brazilia.se/veckans-lunch) |
| Syster O Bror | [systerobror.se/restaurang/dagens-lunch](https://www.systerobror.se/restaurang/dagens-lunch) |

---

## Deploy it for free (Vercel + Upstash)

You need a GitHub account. Everything below is on free plans: no credit card, and no build step.

### 1. Put the code on GitHub

Create an **empty** repository on GitHub (e.g. `kth-lunch`), then run this in the project folder:

```bash
git init
git add .
git commit -m "KTH Lunch"
git branch -M main
git remote add origin https://github.com/<your-username>/kth-lunch.git
git push -u origin main
```

### 2. Create the Vercel project

1. Go to <https://vercel.com/signup> and choose **Continue with GitHub**. Pick the **Hobby** (free) plan.
2. Click **Add New… → Project** and **Import** your `kth-lunch` repository.
3. Leave the defaults: *Framework Preset* = **Other**, no build command. `vercel.json` already sets everything.
4. Click **Deploy**. After about 30 s you get a URL like `https://kth-lunch.vercel.app`.

The site works at this point. Busy reports are only kept in memory, so they won't be shared reliably between visitors until you finish step 3.

### 3. Add the free Redis database (for busy reports)

1. In your project on Vercel, open the **Storage** tab and click **Create Database**. (If you don't see it, use **Marketplace** in the top menu.)
2. Choose **Upstash → Redis**, then **Continue**.
3. Choose the **Free** plan and a region close to Stockholm (e.g. *Frankfurt* / `eu-central-1`, or Stockholm if offered). Name it `kth-lunch`.
4. **Connect** it to your `kth-lunch` project (all environments). Vercel adds the `KV_REST_API_URL` and `KV_REST_API_TOKEN` environment variables for you.
5. Go to **Deployments**, open the **⋯** menu on the latest deployment and click **Redeploy**, so it picks up the new variables.

### 4. (Recommended) Set a secret salt

Busy reports are rate-limited per visitor using a salted hash of their IP address; raw IPs are never stored. To set your own salt:

1. Go to **Settings → Environment Variables**.
2. Add `SECRET_KEY` with any long random string. One way to make one: `openssl rand -hex 16`.
3. **Redeploy**.

### 5. Updates and the domain

- Every `git push` to `main` redeploys automatically. Pull requests get their own preview URLs.
- To change the URL, go to **Settings → Domains** and edit the `*.vercel.app` name (e.g. `kthlunch.vercel.app`). You can also add your own domain there.

### Do I stay within the free tiers?

Yes, comfortably for a campus app. The app is built to use very little:

- **Menus** are cached by Vercel's CDN for 30 minutes, so the restaurant sites are scraped a few times an hour, not once per visitor.
- **Busy levels** are cached for 10 seconds, so Redis sees at most a few requests a minute however many people have the page open. The page also stops polling when its tab is in the background.
- Vercel Hobby and the Upstash free tier allow far more requests than this uses. Check their pricing pages for the current limits.

Note that Vercel's Hobby plan is for **non-commercial** use, which fits a student project.

### Alternative: deploy from the terminal

```bash
npm i -g vercel
vercel          # first time: log in, link/create the project → preview URL
vercel --prod   # production URL
```

The Redis setup (step 3) is the same.

---

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev      # http://localhost:3000 (busy reports in memory unless Redis env vars are set)
npm test         # parser, busy-level and date tests
npm run scrape   # print this week's scraped menus from the live sites
```

Add `?day=0` … `?day=4` to the URL to preview Monday–Friday of this week (handy on weekends).

To use your Upstash database locally, copy the two `KV_REST_API_*` values from Vercel (*Settings → Environment Variables*) into your shell before `npm run dev`. Or run `vercel env pull` and use `vercel dev`.

## How it works

```
public/              The website: index.html, style.css, app.js (Leaflet map, no build step)
api/menus.js         GET  /api/menus?date=YYYY-MM-DD → today's menus (CDN-cached 30 min)
api/busy.js          GET  /api/busy → busy levels;  POST /api/busy {restaurant, level 1-4}
lib/restaurants.js   Restaurant facts: address, coordinates, hours, prices, menu URL
lib/scrapers.js      One parser per website → {week, days: {0..4: [dishes]}}
lib/menus.js         Picks today's dishes, checks the menu is for the current week
lib/busy.js          Busy-level maths + Upstash Redis store (in-memory fallback)
dev-server.js        Local stand-in for Vercel (not used in production)
```

**Busy levels.** The level is a weighted average of the last 45 minutes of reports, where a report loses half its weight every 10 minutes. Each visitor can report each restaurant once every 2 minutes.

**When a restaurant changes its website**, its parser stops finding the menu. The card then says *"Couldn't fetch the menu"* and links to their site instead of showing wrong food. The fix is usually a CSS selector in `lib/scrapers.js`. Update the matching snippet in `test/scrapers.test.js` and run `npm run scrape` to check.

**Adding a restaurant.** Add an entry in `lib/restaurants.js` and a parser in `SCRAPERS` in `lib/scrapers.js`. For coordinates, right-click the spot on [openstreetmap.org](https://www.openstreetmap.org) and choose "Show address".

**Map tiles.** The map uses standard OpenStreetMap tiles, which are fine for light use with attribution. If the site gets popular, switch the tile URL in `public/app.js` to a provider with a free API key, such as MapTiler or Stadia Maps.

## Disclaimer

This is an independent student project, not affiliated with KTH, THS or the restaurants. Menus are scraped automatically and may contain mistakes, so always check allergens with the staff. The design uses KTH's colour palette and the Figtree typeface, but not the KTH logo.
