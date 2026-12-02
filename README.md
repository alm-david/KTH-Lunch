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

The code is on GitHub at [`alm-david/KTH-Lunch`](https://github.com/alm-david/KTH-Lunch). Everything below uses free plans and needs no build step.

### 1. Import the repository into Vercel

1. Log in at <https://vercel.com> with your GitHub account.
2. Click **Add New… → Project**.
3. Find `KTH-Lunch` under *Import Git Repository* and click **Import**.
   If it isn't listed, click **Adjust GitHub App Permissions** (or **Install**), give the Vercel app access to `KTH-Lunch`, and come back.
4. On the configure screen:
   - **Project Name:** `kth-lunch`. This becomes the URL `kth-lunch.vercel.app`, or a variant if that name is taken.
   - **Framework Preset:** `Other`. Leave *Root Directory*, *Build Command* and *Output Directory* alone, because `vercel.json` sets them.
   - **Environment Variables:** add `SECRET_KEY` with a long random string. To make one, run `openssl rand -hex 32` in a terminal.
     *This is required:* the repo is public, so the fallback salt in `lib/busy.js` is not secret.
5. Click **Deploy**. After about 30 seconds you have a live URL.

The site works now. Until you finish step 2, busy reports are only kept in memory, so different visitors may not see each other's reports.

### 2. Add the Redis database (for busy reports)

1. Open the project on Vercel, go to the **Storage** tab and click **Create Database**. (If there's no Storage tab, use **Marketplace** in the top bar.)
2. Choose **Upstash → Redis** (under *Marketplace Database Providers*) and click **Continue**.
3. Pick the **Free** plan and a region near Stockholm, such as *Frankfurt* (`eu-central-1`). Name it `kth-lunch` and create it.
4. **Connect** it to the `kth-lunch` project for all environments. Vercel then adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` to the project for you. Don't copy these values into the repo.
5. Go to **Deployments**, open the **⋯** menu on the latest deployment and click **Redeploy**. Environment variables only take effect on a new deployment.

### 3. Check that it works

- Open `https://<your-project>.vercel.app/api/menus`. You should get JSON with today's menus. On weekends it's empty, so add `?day=0` to the page URL to preview Monday.
- Report a busy level on the site, then open the site in another browser or on your phone. The same level should show there.
- If something fails, look at **Deployments → (latest) → Logs**.

### 4. Updates and the domain

- Every `git push` to `main` redeploys to production. Other branches and pull requests get their own preview URLs.
- To change the URL, go to **Settings → Domains** and edit the `*.vercel.app` name. You can also add your own domain there.
- If you change an environment variable later, **Redeploy** for it to take effect.
- **Visitor stats (optional):** open the **Analytics** and **Speed Insights** tabs and click **Enable** in each, then redeploy. The tracking scripts are already in `public/index.html`. Web Analytics uses no cookies, so the site needs no cookie banner.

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

The Redis setup (step 2) and `SECRET_KEY` are the same.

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
