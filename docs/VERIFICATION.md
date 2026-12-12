# GustAtlas review — 12 December 2026

## Provenance and architecture

Local Git history descends from codigoai-dev/starter-project-pern at 8822c67. The newer upstream e7f072a only changes the starter README. Application work is still uncommitted. The configured origin, aileensuarez/gustatlas, returned repository-not-found on fetch and 404 from the public GitHub API; its existence, public visibility and GitHub fork relationship are not yet verified.

Core owns locations, forecast storage/ingestion, overview/location pages and shared UI. Spread, windows and drift are optional modules. Registry/check and production build pass. Disposable copies built with all three modules disabled and then physically removed. Original manifests and feature folders were not modified by those tests. Product JSON-LD belongs to core/frontend/seo.ts; app composes it with route metadata.

## Checks performed

- 30 unit tests passed, including three indexing-policy tests.
- Production TypeScript/Vite build passed.
- Existing local PostgreSQL connected: 8 locations, 146 fetch-time model snapshots and 24,424 hourly values at review start. This is connection/read evidence, not a complete database concurrency audit.
- All 10 sitemap URLs (overview, location directory and eight maintained locations) returned server-rendered HTML with one h1, unique titles, descriptions, canonical URLs, social metadata, JSON-LD and author/source footer links.
- Models, drift, windows and profiles remain noindex and outside the sitemap. Custom locations are explicitly noindex.
- Branding assets returned 200; unknown location returned 404. Page-data navigation returned matching canonical metadata.
- Private local preview returned noindex, blocking robots and an empty sitemap. Public-mode checks used a second loopback server with a synthetic production origin, then stopped it; no public deployment was created.
- In demo mode, POST requests to locations, profiles and saved-windows returned 403. Browser-tab additions were not exhaustively tested in this review.
- Footer reviewed at desktop and 375px mobile width without horizontal overflow. Weather-provider attribution is retained.

## Before public deployment

Confirm/create the public repository and its relationship to the starter; review all staged files before the initial application commit. Public source links currently target the planned repository. Keep .env, .local, credentials and database files ignored.

Set the real SITE_URL and SITE_MODE=public, enable IS_DEMO=true, verify TLS/proxy configuration and production metadata again. Setting SITE_URL to a subpath alone does not rewrite assets, links or API routes: hosting under CodigoAi needs a separately reviewed host integration outside this repository.

Set a bounded forecast-retention policy and operational maintenance before sustained ingestion. Retained fetch times are not authoritative model issuance times. Forecast freshness, time-zone behavior, live provider failures, rate limits and data-use terms still need release review. Automated checks and these spot checks are not a full accessibility, security, performance or weather-accuracy audit. No commit, push or production deployment was performed during this review.

## In-place saving and profile layout

The New profile form now uses three desktop columns, two tablet columns and one phone column within the existing panel. The author/source footer sits below the weather credit on the right, and stacks on mobile. Production build passes.

Ranked-window Save progressively enhances the existing form with inline state and one shared, accessible five-second confirmation. Demo saves use session storage; normal saves use JSON POST with pending/error handling and preserve form fallback without JavaScript. The windows loader returns existing saved records in normal mode so saved indicators survive reloads. Storage refusal no longer claims a successful demo save.

Verified in the real browser: Save keeps URL and filters, marks the correct window Saved, exposes a pressed Saved toggle, shows confirmation, and retains Saved after reload. At 375px the toast stays above the bottom navigation and causes no horizontal overflow. All 30 unit tests and the production build passed. Normal-mode persistence and failure/limit UI branches still need their own integration coverage; these browser checks used demo mode.

The Saved toggle now removes a window in place and shows a removal confirmation. Verified demo unsave keeps the ranking URL/filters, restores Save, and remains unsaved after reload. Normal-mode saves now return the saved record ID so the toggle can call the existing delete endpoint, including records loaded from the database. Build and 30 unit tests pass; normal-mode toggle integration remains unverified.

## Nearby-location lookup

Browser permission does not guarantee the provider returns a position. The previous UI combined timeout and position-unavailable failures. It now distinguishes permission denial, timeout, unavailable position and unsupported browsers, allows 20 seconds for a coarse lookup, rejects invalid coordinates and ignores stale callbacks after navigation or manual selection. No IP-based location service was added.

A nearby-location selector works without device geolocation and labels a manual choice as selected rather than detected. In the browser, selecting Málaga moved it first and survived refresh; clearing restored the automatic lookup control. Test selection was cleared afterward. Six provider-adapter tests cover rounded success, the three browser error codes, unsupported providers and invalid coordinates. All 36 tests and the production build passed. Actual OS/browser geolocation acquisition on the user’s device was not verified.

## Actual-location weather and city search

Overview now fetches forecast data for the rounded device coordinates instead of ranking the nearest maintained city. City search returns up to eight named city/region/country choices through the fixed Open-Meteo geocoding endpoint. The same search component is available on Locations. Demo additions and selection use tab sessionStorage; forecasts use the existing bounded transient cache. UI privacy copy now explains that lookup sends coordinates to the server and provider. The obsolete localStorage nearest-city setting is retired.

Verified with live provider data: Granada, Spain search returned distinct city and airport results; selecting Granada loaded its forecast, placed its card first and persisted across reload. A separately opened tab showed only the nine maintained locations. An HTTP test fetched live weather for arbitrary 37.19, -3.61 coordinates under My location, returned transient location ID 0, and showed a noindex detail page. The shared database still had nine location rows afterward. Invalid city query lengths returned 400. Mobile 375px layout had no horizontal overflow. Actual acquisition of the visitor’s GPS/device location remains dependent on their browser/OS and was not claimed as verified.

## Final demo review

Demo is now the safe default unless IS_DEMO=false is explicitly configured. The example environment and ignored local environment both enable demo mode. Three policy tests cover missing, explicit and invalid settings. All 43 unit tests and the production build passed.

A loopback public-mode test server exposed 11 maintained sitemap pages after Málaga was added. Every listed page returned one h1, a distinct server-rendered title, description, canonical/social metadata and parseable JSON-LD. The four personal/filter tools stayed noindex. Favicon/social assets returned 200. This is implementation verification, not proof of Google indexing/ranking or an exhaustive accessibility audit.

All 24 POST/PUT/PATCH/DELETE attempts across location/activity/saved-window creation and deletion endpoints returned 403 in demo mode. Locations, activities, saved windows, forecast snapshots and hourly row counts were unchanged before/after. Visitor-supplied coordinate forecasts use the bounded memory cache and provider requests, not database writes. The background ingestion task intentionally still writes maintained forecast data independently; INGEST=off was used for these mutation checks.

Core/Features ownership checks and the public-repository ignore rules passed. Public source publishing, final hosting URL/subpath integration, production verification and forecast retention remain release tasks. No production deployment or Git push has been performed for GustAtlas.

## Production preview preparation, 12 December 2026

Added generic BASE_PATH support for server routes, Vite assets, links, forms, browser API requests, metadata, structured data and sitemaps. Host adapter and deployment controls remain outside this repository. Standalone and mounted production builds passed; all 48 tests passed. A real PostgreSQL temporary-table check confirmed retention removes old runs, cascades hourly rows and preserves the newest snapshot during provider outages. Cleanup runs at startup and once a day during ingestion, default seven days (bounded 2–30).

Mounted browser navigation from overview to Málaga, Windows and Models kept the prefix. Save and Unsave both stayed on the ranking page with tab-only confirmation. Model comparison at 375px had no horizontal overflow. A mounted HTTP review found correct canonical URLs for maintained locations, noindex on personal/filter tools, prefixed static/API links and a working nested sitemap. Public deployment checks are recorded separately by the host; this entry does not claim production completion.

## Security-header and field-contrast fix, 12 December 2026

Added app-wide security middleware before static assets and routes: same-origin production CSP, framing protection, MIME-sniffing protection, referrer policy and permissions policy retaining same-origin geolocation. HSTS is sent for recognised HTTPS connections only, with trusted loopback-proxy handling; other subdomains are not implicitly covered. Development retains Vite inline/HMR allowances. Production allows inline style attributes for existing score rings without enabling inline executable scripts. Optional cross-origin isolation was not introduced.

The shared input/select border now uses a dedicated token. Chromium checks passed at 375, 768 and 1280px in light/dark mode, with no overflow or CSP violations. Observed home search-field boundary contrast was 3.52:1 in light mode and 4.66:1 in dark mode. All six detail/tool routes rendered, the host-owned dock loaded, browser geolocation worked with a simulated position, live city search returned results, and demo writes remained blocked. Production build and all 51 tests passed. These checks used local servers with ingestion disabled; they do not claim a production deployment or a full accessibility audit.
