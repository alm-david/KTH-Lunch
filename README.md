# KTH Lunch

**What's for lunch at KTH Campus Valhallavägen today, and how long is the queue?**

**Live site: [kth-lunch.vercel.app](https://kth-lunch.vercel.app)**

KTH Lunch collects the lunch menus of the restaurants on and around KTH's main campus in Stockholm on one page, in English and Swedish. It also shows each place's opening hours, crowd reports from people standing in line, and ratings and reviews from visitors.

## Features

- **Menus for the whole week.** Menus are collected automatically from each restaurant's website. A day picker switches between Monday and Friday.
- **Menus published as images.** Restaurang Nymble posts its menu as a picture. Claude reads it once a week into structured data.
- **Opening hours.** Every place shows its full week, with live status such as "Lunch until 14:00", "Opens 13:00" and "Closed today".
- **Live crowd levels.** Four buttons (Quiet, Some queue, Busy, Packed) collect reports. Newer reports count more, and reports older than 45 minutes are dropped.
- **Ratings and reviews.** Visitors post 1–5 stars and an optional short comment, anonymously.
- **Map.** Pins are coloured by crowd level. Phones get separate List and Map tabs.
- **Filters.** "Open now" and "vegetarian dishes only".
- **English and Swedish.** Some restaurants publish their own English dish names, and those are shown in English mode. Otherwise dishes appear as the restaurant wrote them.
- **Lightweight.** There is no build step and no framework. The site is plain HTML, CSS and JavaScript, plus a few serverless functions.

## Restaurants

| Place | Menu source |
|---|---|
| Restaurang Nymble (THS) | Weekly menu image on [thskth.se](https://thskth.se/en/nymble-osqvik/restaurants), read by Claude |
| Taste by Nordrest | [nordrest.se](https://www.nordrest.se/restaurang/taste-by-nordrest-kth/) |
| Restaurang Brazilia | [restaurangbrazilia.se](https://restaurangbrazilia.se/veckans-lunch) |
| Syster O Bror | [systerobror.se](https://www.systerobror.se/restaurang/dagens-lunch) |
| Restaurang Propellern | [nordrest.se](https://www.nordrest.se/restaurang/restaurang-propellern/) |
| Järnvägsrestaurangen Östra Station | [ostrastation.se](https://www.ostrastation.se/lunch) |
| Restaurang Oktav (KMH) | [oktav.nu](https://oktav.nu/meny-utbud/) |

These places are listed with opening hours only, because they publish no daily menu online: THS Café, Café Entré, Stories på KTH, The Coffice, La Campus, Bullens, Kebab Kitchen, Nopo 1988, Bullar & Bröd and Östra Bageriet.

Missing a place, or are some hours wrong? [Open an issue](../../issues) or send a pull request (see [Contributing](#contributing)).

## How it works

```
public/              The website: index.html, style.css, app.js (EN/SV texts, Leaflet map)
api/menus.js         GET  /api/menus?date=YYYY-MM-DD      menus for one day (CDN-cached 30 min)
api/busy.js          GET  /api/busy                        crowd levels
                     POST /api/busy {restaurant, level}    report a crowd level (1–4)
api/reviews.js       GET  /api/reviews[?restaurant=id]     ratings, or one place's reviews
                     POST /api/reviews {restaurant, stars, text}   post a review
                     POST /api/reviews {action: "flag", restaurant, id}   report a review
lib/restaurants.js   Facts per place: address, coordinates, weekly hours, lunch hours, prices
lib/scrapers.js      One HTML parser per website → {week, days: {0..4: [dishes]}}
lib/imageMenu.js     Reads menus published as images with Claude (structured outputs)
lib/menus.js         Picks the requested day and checks the menu is for the right week
lib/busy.js          Crowd-level maths and storage
lib/reviews.js       Review validation, moderation and storage
dev-server.js        Local stand-in for Vercel
```

- **Menus.** Each website has its own small parser, built on [cheerio](https://cheerio.js.org/). Responses are cached by the CDN for 30 minutes, so each restaurant's site is fetched only a few times an hour however many people visit.
- **When a site changes and a parser finds nothing, the card says "Couldn't fetch the menu"** and links to the restaurant's own page. It never shows a stale or wrong menu, and it shows "not published yet" when a site still shows last week's menu.
- **Menus as images.** `lib/imageMenu.js` finds the newest menu image on THS's pages and sends the Swedish and English versions to Claude in a single request. Claude returns a schema-validated week of dishes. The result is cached per image URL, so Claude is called about once a week.
- **Crowd levels.** Reports are kept for 45 minutes and lose half their weight every 10 minutes. All reports live in one Redis sorted set, so reading every place costs a single command.
- **Privacy.** Busy reports and reviews are rate-limited per visitor using a salted hash of IP address and user agent. Raw IP addresses are never stored, and the hash is never stored together with a review.
- **Moderation.** Reviews are limited to 280 characters. Comments containing links or words from a short blocklist are rejected. A comment is hidden after 3 different visitors report it, although its stars still count toward the rating. Each visitor can review each place once a day.

## Running locally

You need Node.js 20.12 or newer.

```bash
git clone https://github.com/alm-david/KTH-Lunch.git
cd KTH-Lunch
npm install
npm run dev        # http://localhost:3000
npm test           # offline tests for parsers, crowd levels, reviews and image menus
npm run scrape     # fetch this week's menus from the live sites and print them
```

Without any configuration the app runs fully. Busy reports and reviews are then kept in memory, and the image-based menu shows "Couldn't fetch the menu". To enable everything, copy `.env.example` to `.env` and fill in the values:

| Variable | Used for |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | [Upstash Redis](https://upstash.com/) for crowd reports, reviews and the image-menu cache |
| `ANTHROPIC_API_KEY` | Reading menus published as images, with the [Claude API](https://docs.claude.com/) |
| `SECRET_KEY` | Salt for the anonymous visitor hash. Use any long random string, such as the output of `openssl rand -hex 32` |

URL parameters:
- `?date=YYYY-MM-DD` selects a day.
- `?lang=sv` or `?lang=en` forces a language.
- `#map` opens the map tab on phones.

## Deploying your own

The app is made for [Vercel](https://vercel.com). Import the repository as a project and leave the framework preset at **Other**, because `vercel.json` covers the rest. Then:

1. Add an Upstash Redis database from the Vercel Marketplace and connect it to the project. This sets the `KV_REST_API_*` variables.
2. Add `SECRET_KEY` and `ANTHROPIC_API_KEY` under *Settings → Environment Variables*, then redeploy.

The whole app fits within the free tiers of Vercel (Hobby) and Upstash. Claude is the only paid part: reading one menu image costs a few cents a week.

## Contributing

Issues and pull requests are welcome, especially for:

- **A menu that stopped working.** Restaurants redesign their sites. The fix is usually a selector in the place's parser in `lib/scrapers.js`. Update its HTML snippet in `test/scrapers.test.js` and check the result with `npm run scrape`.
- **A new place.** Add an entry to `lib/restaurants.js`.
  - `hours` and `lunch` list `[open, close]` or `null` (closed) for each weekday, starting with Monday. The `weekdays()` and `week()` helpers keep entries short.
  - Set `scraper: null` if the place publishes no daily menu.
  - Otherwise add a parser to `SCRAPERS` in `lib/scrapers.js`, with a test that uses a trimmed copy of the page's HTML.
  - Take coordinates from [OpenStreetMap](https://www.openstreetmap.org).
- **Opening hours** that have changed. Please link the source in the pull request.
- **Translations and text.** All interface text is in `STRINGS` in `public/app.js`.

Please run `npm test` before opening a pull request.

## Disclaimer

KTH Lunch is an independent student project. It is not affiliated with KTH, THS or any of the restaurants.

- Menus are collected automatically and may contain mistakes, so always check allergens with the staff.
- Opening hours can change during holidays and the summer.
- Reviews are the opinions of anonymous visitors.
- The design uses KTH's colour palette and the Figtree typeface, but not the KTH logo.
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

## License

[MIT](LICENSE)
