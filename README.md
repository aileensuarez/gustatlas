# GustAtlas: Multi-Model Weather Forecast Comparison

Live multi-model weather: hourly forecasts from four weather models side by side, how much they disagree, the best windows for outdoor activities, and how forecasts drift between runs. Real data from [Open-Meteo](https://open-meteo.com) (no API key). Built on the PERN starter: PostgreSQL, Express, React (Vite, TypeScript), Node.js 24+.

The public /about page explains model spread, fetch-time history, freshness checks and tab storage.

## Run

Needs Node.js 24+ and PostgreSQL.

```bash
npm install
cp .env.example .env      # set DATABASE_URL to your PostgreSQL database
npm run migrate           # creates tables, seeds 9 real locations and 5 activities
npm run dev               # http://localhost:3000
```

Demo mode is enabled by default (`IS_DEMO=true` in `.env.example`): visitors can still add places, profiles and saved windows, but these stay in their own browser tab (never the database) and vanish when it closes. The starter places and profiles stay for everyone. Saving a ranked window keeps the current page and filters, shows a brief confirmation, and marks the window Saved. Click Saved again to remove it without leaving the ranking page. Demo saves survive reloads in the same tab; a blocked browser store reports an error instead of claiming success.

The collector checks forecast freshness and normally fetches hourly (`REFRESH_MINUTES`, minimum 15; `INGEST=off` stops it). Production: `npm run build`, then `npm run start`. Tests: `npm test`.

Forecast summaries use the median and range of available models. Agreement requires usable comparisons for the core weather measures. The forecast archive stores changed snapshots and when each was last observed. A missing model is left out of the newest batch. Activity rankings skip data older than three hours and hours below the coverage requirement. Source timestamps describe GustAtlas fetches.

## What is where

| Page | What it shows |
| --- | --- |
| `/` Overview | Next 24 hours per location, best windows this week |
| `/locations`, `/locations/<slug>` | Find cities, add or remove your own locations; 72-hour chart with the model range and each model's numbers |
| `/windows` | Window ranker with your own limits (wind, gusts, rain, temperature, cloud, daylight) |
| `/models` | Spread between the four models, hour by hour |
| `/drift` | How the same hour was forecast by older vs newer stored runs |
| `/profiles` | Activity profiles (ready-made and custom) and saved windows |

- `core/`: locations, forecast storage, Open-Meteo client, ingestion, overview and location pages.
- `features/spread`, `features/windows`, `features/drift`: the three add-ons, each removable (`npm run remove`).
- Schema: `locations`, `forecast_runs` (one row per model run, unique per location, model and issue time), `hourly_forecasts` (unique per run and hour), `activity_profiles`, `saved_windows`. Migrations are in each folder's `backend/db/migrations`.
- API: `GET /api/cities?q=city`, `GET /api/locations`, `GET /api/forecast/<slug>`, `GET /api/spread`, `GET /api/windows`, `GET /api/drift`, `GET/POST /api/profiles`, `POST /api/saved-windows`.

## Find weather for your location

Use **Use my location** on Overview to fetch weather for the browser-provided coordinates, rounded to two decimals. It does not substitute the nearest starter city. Browser permission and device Location Services must both be available; city search works when geolocation cannot obtain a position.

Search by city name (optionally followed by a country), then select the matching city/region. Search is also available on Locations; manual coordinate entry remains available there.

In demo mode, additions and the selected location stay in sessionStorage for that tab. Forecasts are fetched using the existing transient weather cache, not inserted into PostgreSQL. City names and rounded/device or selected-city coordinates travel to the server and Open-Meteo for lookup; this is disclosed in the UI. Personal location URLs stay noindex and out of the sitemap. Clear selection removes the highlighted choice; remove an added location from Locations to remove its tab entry. Normal shared mode adds new selections through the existing location API instead.

City search uses [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api), based on GeoNames, with bounded results, input length, timeout, cache and in-process rate limits. No new runtime package or IP-based geolocation service is used. Production request logging should omit personal location query strings; transient cache entries last up to 15 minutes or until bounded-cache eviction.

## How it works

- A run is one model's forecast at fetch time. Identical data adds no run, so storage grows only when a model publishes something new.
- Fetches are sequential, with pauses and backoff on rate limits.
- Spread is the gap between the highest and lowest model per hour. Window scores use the median of the models, the weakest limit, a penalty where models disagree, and daylight.
- Drift needs time: it appears once a model has published a newer run covering an hour already stored. History is not backfilled.
- With IS_DEMO=false, additions and removals affect the shared database without sign-in. Use IS_DEMO=true for the public showcase; add authorization before exposing shared editing.

## Data and credit

Forecasts by Open-Meteo.com, licensed CC BY 4.0, free for non-commercial use (shown in the site footer). Models: ECMWF IFS, NOAA GFS, DWD ICON, Environment Canada GEM.

## Origin and public release

Derived from [CodigoAi’s PERN starter](https://github.com/codigoai-dev/starter-project-pern), with the original Git history retained. [PERN starter details](https://codigoai.dev/library/stacks/pern). Built by [Aileen Suarez](https://aileensuarez.dev).

Public source: [GustAtlas on GitHub](https://github.com/aileensuarez/gustatlas). [Try the multi-model weather demo](https://gustatlas.codigoai.dev) or read the [GustAtlas case study](https://codigoai.dev/notes/building-a-multi-model-weather-forecast-app).

Set `SITE_URL` to the domain origin and `SITE_MODE=public` when publishing. Maintained location pages are indexable; custom locations and personal/filter tools are excluded. Metadata, social cards, structured data and sitemap URLs are server-rendered. Localhost and `.test` previews remain noindex automatically.

For deployment below a domain, set `BASE_PATH` to the same absolute prefix during **build and runtime**, such as `/weather`. Leave it empty for a standalone site. The HTTP server binds `HOST=127.0.0.1` by default; change it explicitly when your hosting platform requires another interface. Host-specific showcase controls are maintained outside this repository.

History is pruned at startup and once a day during ingestion. `FORECAST_RETENTION_DAYS` defaults to 7, accepts 2–30, and keeps each model's newest snapshot even during an outage. Fetch-time snapshots are not the models' authoritative publication times. Demo interactions stay in the browser tab; background ingestion alone maintains the shared forecast data. See [verification](docs/VERIFICATION.md) for checked behavior and limits.

Project rules for agents are in `AGENTS.md`.

## Browser security

Security headers cover pages, APIs, static assets and errors. The production CSP permits same-origin scripts, styles and browser requests, plus inline style attributes for score graphics. Development also permits Vite's inline scripts/styles and WebSocket connection. Geolocation remains available to this origin; camera and microphone are disabled. HTTPS requests get one-year HSTS when Express recognises the secure connection. Set `TRUST_PROXY=loopback` only behind a trusted loopback TLS proxy forwarding the original protocol. HSTS does not automatically cover other subdomains, and cross-origin isolation is not required by this application.

The shared public footer is rendered by `core/frontend/shell/ProjectFooter.tsx` on all public pages. It groups project links, the CodigoAi portfolio and Aileen’s profiles.

The footer’s Contact engineer link opens [CodigoAi’s enquiry form](https://codigoai.dev/contact?project=gustatlas) with GustAtlas preselected. Form handling remains on CodigoAi; no contact form or email configuration is copied into this application.
