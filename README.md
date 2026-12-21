# KTH Lunch

**What's for lunch at KTH Campus Valhallavägen today, and how long is the queue?**

**Live site: [kth-lunch.vercel.app](https://kth-lunch.vercel.app)**

KTH Lunch collects the lunch menus of the restaurants on and around KTH's main campus in Stockholm on one page, in English and Swedish. It also shows each place's opening hours, crowd reports from people standing in line, and ratings and reviews from visitors.

## Features

- **Menus for the whole week.** Menus are collected automatically from each restaurant's website. A day picker switches between Monday and Friday.
- **Opening hours.** Every place shows its full week, with live status such as "Lunch until 14:00", "Opens 13:00" and "Closed today".
- **Holiday closures.** When a restaurant's site says it is closed ("Stängt", "Julstängt 14/12 - 10/1", "Vi öppnar igen 7 januari"), its card shows "Closed" and the reopening date. On Swedish public holidays, bridge days, Christmas–New Year and in summer, a banner warns that places may be closed, and so does every card whose own site says nothing about that day.
- **Live crowd levels.** Four buttons (Quiet, Some queue, Busy, Packed) collect reports. Newer reports count more, and reports older than 45 minutes are dropped.
- **Ratings and reviews.** Visitors post 1–5 stars and an optional short comment, anonymously.
- **Walking distance.** Every place shows how far it is to walk from KTH Entré, with a link to the walking route in Google Maps. Distances follow footpaths in OpenStreetMap. Places can be sorted by distance.
- **Microwaves.** A filter shows the 8 microwave spots that [KTH lists](https://www.kth.se/en/student/kontakt/campus/pa-campus-1.1029956) as open to all students, with floor, room and walking distance. KTH doesn't publish how many microwaves each spot has.
- **Map.** Pins are coloured by crowd level. Phones get separate List and Map tabs.
- **Compact list.** Each place starts collapsed to one line with its crowd level and number of dishes. Tap it to see the menu, hours and reviews. A search opens the places whose dishes match.
- **Search, filters and sorting.** Search finds places and dishes in Swedish and English, with or without å, ä and ö. Filters cover open now, vegetarian, no gluten, no lactose, has a menu, type of place (including student pubs) and area (on campus or in the vicinity). Places are sorted by rating by default, or by distance, area, crowd level or name. The map shows only the places that match, and the search is kept in the URL (`?q=`) so it can be shared.
- **Can't decide?** Two ways to settle lunch, both under the filters:
  - **Spin the wheel.** Choose which places go on the wheel (by hand, or everything that matches your filters) and tap to spin. It ticks as it turns, ends with confetti and shows the winner's hours, walking time and first dish. "Not that one?" spins again without it.
  - **Vote together.** Pass one phone around. Each person picks an emoji and swipes through the places in secret: left to veto, right for Yes!, or OK. After everyone has voted, the result is revealed on a podium. A single veto knocks a place out, Yes! counts 2 points and OK 1, and a tie goes to the wheel.
  Both run only in the browser and nothing is sent anywhere. Sound can be turned off, and animations follow the reduced-motion setting.
- **Feedback box.** Visitors can send suggestions and report wrong information. Messages are private and go only to the maintainer.
- **English and Swedish.** Some restaurants publish their own English dish names, and those are shown in English mode. Otherwise dishes appear as the restaurant wrote them.
- **Lightweight.** There is no build step and no framework. The site is plain HTML, CSS and JavaScript, plus a few serverless functions.

## Restaurants

| Place | Menu source |
|---|---|
| Restaurang Nymble (THS) | [nymble.gastrogate.com](https://nymble.gastrogate.com/lunch/) |
| Taste by Nordrest | [nordrest.se](https://www.nordrest.se/restaurang/taste-by-nordrest-kth/) |
| Restaurang Brazilia | [restaurangbrazilia.se](https://restaurangbrazilia.se/veckans-lunch) |
| Syster O' Bror | [systerobror.se](https://www.systerobror.se/restaurang/dagens-lunch) |
| Restaurang Propellern | [nordrest.se](https://www.nordrest.se/restaurang/restaurang-propellern/) |
| Järnvägsrestaurangen Östra Station | [ostrastation.se](https://www.ostrastation.se/lunch) |
| Restaurang Oktav (KMH) | [oktav.nu](https://oktav.nu/meny-utbud/) |
| Restaurang AlbaNova | [fagelangenscatering.gastrogate.com](https://fagelangenscatering.gastrogate.com/lunch-restaurang-albanova/) |

These places are listed with opening hours only, because they publish no daily menu online: THS Café, Café Entré, Stories på KTH, The Coffice, La Campus, Bullens, Kebab Kitchen, Nopo 1988, Bullar & Bröd, Östra Bageriet and Best of India.

**Student pubs.** A filter shows the student pubs on campus that THS and the chapters run: Nymble, Meta, Tolvan, Gråttan, Bygget, Draget, T-centralen, Oasen, Issy, Smörjis, Hardox and Konsulatet. Venues, coordinates and beer prices come from [pubquery.se](https://pubquery.se/). Pub nights change from week to week, so the cards have no fixed hours and link to Pubquery for this week's pubs.

Missing a place, or are some hours wrong? [Open an issue](../../issues) or send a pull request (see [Contributing](#contributing)).

## How it works

```
public/              The website: index.html, style.css, app.js (EN/SV texts, Leaflet map),
                     pick.js ("Spin the wheel" and "Vote together", all in the browser)
api/menus.js         GET  /api/menus?date=YYYY-MM-DD      menus for one day (CDN-cached 30 min)
api/busy.js          GET  /api/busy                        crowd levels
                     POST /api/busy {restaurant, level}    report a crowd level (1–4)
api/reviews.js       GET  /api/reviews[?restaurant=id]     ratings, or one place's reviews
                     POST /api/reviews {restaurant, stars, text}   post a review
                     POST /api/reviews {action: "flag", restaurant, id}   report a review
api/feedback.js      POST /api/feedback {kind, text}       send private feedback (no GET)
lib/restaurants.js   Facts per place: address, coordinates, weekly hours, lunch hours, prices
lib/scrapers.js      One HTML parser per website → {week, days: {0..4: [dishes]}}
lib/menus.js         Picks the requested day, checks the week, reads closure notices
lib/holidays.js      Swedish public holidays, bridge days and holiday periods
lib/busy.js          Crowd-level maths and storage
lib/reviews.js       Review validation, moderation and storage
lib/feedback.js      Feedback validation and storage
lib/microwaves.js    Public microwave spots on campus (from KTH's student pages)
lib/guard.js         Input checks and rate limits shared by every POST endpoint
dev-server.js        Local stand-in for Vercel
```

- **Menus.** Each website has its own small parser, built on [cheerio](https://cheerio.js.org/). Responses are cached by the CDN for 30 minutes, so each restaurant's site is fetched only a few times an hour however many people visit.
- **When a site changes and a parser finds nothing, the card says "Couldn't fetch the menu"** and links to the restaurant's own page. It never shows a stale or wrong menu, and it shows "not published yet" when a site still shows last week's menu.
- **Crowd levels.** Reports are kept for 45 minutes and lose half their weight every 10 minutes. All reports live in one Redis sorted set, so reading every place costs a single command.
- **Privacy.** Busy reports and reviews are rate-limited per visitor using a salted hash of IP address and user agent. Raw IP addresses are never stored, and the hash is never stored together with a review.
- **Abuse protection** (`lib/guard.js`):
  - POST endpoints accept only small JSON bodies sent with `Content-Type: application/json`, and refuse a foreign `Origin`, so other websites can't post in a visitor's name.
  - Text is cleaned of control, bidirectional and zero-width characters. The page always inserts user text escaped, never as HTML.
  - Rate limits apply per browser, per network address (so switching browsers doesn't help) and site-wide per hour, which also bounds database usage.
  - Menu requests with extra URL parameters are redirected to the one cached URL, so they can't force fresh fetches from the restaurants' sites.
- **Moderation.** Reviews are limited to 280 characters. Comments containing links or words from a short blocklist are rejected. A comment is hidden after 3 different visitors report it, although its stars still count toward the rating. Each visitor can review each place once a day.

## Running locally

You need Node.js 20.12 or newer.

```bash
git clone https://github.com/alm-david/KTH-Lunch.git
cd KTH-Lunch
npm install
npm run dev        # http://localhost:3000
npm test           # offline tests for parsers, crowd levels and reviews
npm run scrape     # fetch this week's menus from the live sites and print them
npm run feedback   # print visitor feedback from the database in .env
npm run walking    # recompute walking distances from KTH Entré (OpenStreetMap routing)
```

Without any configuration the app runs fully, with busy reports and reviews kept in memory. To store them in a database, copy `.env.example` to `.env` and fill in the values:

| Variable | Used for |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | [Upstash Redis](https://upstash.com/) for crowd reports and reviews |
| `SECRET_KEY` | Salt for the anonymous visitor hash. Use any long random string, such as the output of `openssl rand -hex 32` |

URL parameters:
- `?date=YYYY-MM-DD` selects a day.
- `?lang=sv` or `?lang=en` forces a language.
- `?q=kyckling` opens the page with a search.
- `#map` opens the map tab on phones.

## Deploying your own

The app is made for [Vercel](https://vercel.com). Import the repository as a project and leave the framework preset at **Other**, because `vercel.json` covers the rest. Then:

1. Add an Upstash Redis database from the Vercel Marketplace and connect it to the project. This sets the `KV_REST_API_*` variables.
2. Add `SECRET_KEY` under *Settings → Environment Variables*, then redeploy.

The whole app runs within the free tiers of Vercel (Hobby) and Upstash.

## Contributing

Issues and pull requests are welcome, especially for:

- **A menu that stopped working.** Restaurants redesign their sites. The fix is usually a selector in the place's parser in `lib/scrapers.js`. Update its HTML snippet in `test/scrapers.test.js` and check the result with `npm run scrape`.
- **A new place.** Add an entry to `lib/restaurants.js`.
  - `hours` and `lunch` list `[open, close]` or `null` (closed) for each weekday, starting with Monday. The `weekdays()` and `week()` helpers keep entries short.
  - Set `scraper: null` if the place publishes no daily menu.
  - Otherwise add a parser to `SCRAPERS` in `lib/scrapers.js`, with a test that uses a trimmed copy of the page's HTML.
  - Take coordinates from [OpenStreetMap](https://www.openstreetmap.org).
  - Run `npm run walking` and paste its output over the `WALK` table in `lib/restaurants.js` (microwave spots keep theirs in `lib/microwaves.js`).
- **Opening hours** that have changed. Please link the source in the pull request.
- **Translations and text.** All interface text is in `STRINGS` in `public/app.js`.

Please run `npm test` before opening a pull request.

## Disclaimer

KTH Lunch is an independent student project. It is not affiliated with KTH, THS or any of the restaurants.

- Menus are collected automatically and may contain mistakes, so always check allergens with the staff.
- Opening hours can change during holidays and the summer.
- Reviews are the opinions of anonymous visitors.
- The design uses KTH's colour palette and the Figtree typeface, but not the KTH logo.
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Walking routes are computed with [OSRM](https://project-osrm.org/) on the FOSSGIS server.

## License

[MIT](LICENSE)
