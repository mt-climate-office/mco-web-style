# mco-web-style

The shared web house style of the [Montana Climate Office](https://climate.umt.edu):
design tokens, accessibility-first CSS, and framework-free JS helpers used across
the MCO web app family (Mesonet Explorer, Station Status, Photo Explorer, Snowpack
Explorer, and friends).

**Zero build. Zero runtime dependencies. Consumed as pinned, integrity-hashed CDN
files — the same way the apps already load MapLibre.**

- 📐 **[HOUSE-STYLE.md](HOUSE-STYLE.md)** — brand, UX, accessibility, and dev conventions (the rules)
- ✍️ **[CODE-STYLE.md](CODE-STYLE.md)** — how app code is written; shared Prettier and ESLint config in `tools/style/`
- 🤖 **[AGENTS.md](AGENTS.md)** — guardrails for developers, human or AI (the sideboards)
- 🗺 **[CONSUMERS.md](CONSUMERS.md)** — which MCO properties use the kit, per-app migration intel
- 🚚 **[MIGRATING.md](MIGRATING.md)** — the migration playbook (start here when converting an existing app)
- ✅ **[CONFORMANCE.md](CONFORMANCE.md)** — the per-app checklist; `node tools/conformance.mjs <repo>` scores the automatic half
- 🧪 **demo/** — a [living demo](demo/index.html) exercising every component (also a CI axe target)
- 🧭 **exemplar/** — a [complete single-page station map](exemplar/index.html) built the house way; **copy this directory to start a new MCO map app** — but swap its relative kit paths for the pinned + SRI CDN tags from `snippets/head.html` (and add `https://cdn.jsdelivr.net` to its CSP), since the exemplar deliberately loads the kit locally for in-repo development

## Quickstart

Copy from [`snippets/head.html`](snippets/head.html) (canonical `<head>` + script
tags), inline [`snippets/anti-flash.html`](snippets/anti-flash.html), and add
[`snippets/skip-link.html`](snippets/skip-link.html) as the first element in
`<body>`. Minimal form:

```html
<link rel="stylesheet"
      href="https://cdn.jsdelivr.net/gh/mt-climate-office/mco-web-style@2.0.0/theme/mco-theme.css"
      integrity="sha384-3NnxwFCsQtUxhjn1qkcZ8kWMVfCU1wQvygRG4Z5xev3LZYiO0CIT5DmlOYmrH0mn" crossorigin="anonymous">
<script src="https://cdn.jsdelivr.net/gh/mt-climate-office/mco-web-style@2.0.0/core/mco-core.js"
        integrity="sha384-YBQgnPZhSeirbH7ajuFarV2efwdF557Mc/TWaxk6Ir/y9/INZsBv5MiOEZEnwcQ6" crossorigin="anonymous"></script>
```

Everything lands on `window.MCO` (classic scripts — no bundler, no imports).
Apps that show station photos add `photos/mco-photos.js` after the core
(`MCO.photos`; CSP `connect-src` and `img-src` need
`https://data2.climate.umt.edu`). Its audience is chosen once, at
`MCO.photos.load()` / `parseSchedule()`, and everything built on that
schedule (slots, frames, `initPhotoControls`) follows it:

| Option | Directions | First date | For |
|---|---|---|---|
| *(none)* | N, E, S, W | 2026-10-22 (`PUBLIC_SINCE`) | the website's photo hero |
| `{fullHistory: true}` (0.15.0) | N, E, S, W, including pre-cutover N and S | the station's first archived month | the Photo Explorer, the Station Dashboard |
| `{internal: true}` | every view but PARK | the station's first archived month | staff (`?internal=1`) |

An explicit `since` (a date, an instant, ms, or `null`) sets the first date
under any of them. Only `fullHistory` and `internal` lift the block on
pre-cutover N and S (`REAIMED`); `since` alone never does. `fullHistory` with
`internal` is the same as `internal`.

Apps with a station search that should also find a town, county,
reservation or ZIP code add `places/mco-places.js` after the core
(`MCO.places`, 0.16.0). It fetches its Census gazetteer
(`places/mt-places.json`) from the same pinned tag, checked against a hash
the module carries, so CSP `connect-src` needs `https://cdn.jsdelivr.net`:

```js
const ps = MCO.places.initPlaceSearch({
  input, listbox,                                   // the kit's .mco-search markup
  items: () => stations.map((s) => ({ id: s.station, label: s.name, group: s.sub_network })),
  stations: () => stations,                         // /stations/ rows, for distances
  onSelect: (id) => openStation(id),                // a station was picked
  onPlace: (place, r) => r && showList(r.title, r.rows),   // r null: boundary still loading
});
nearMeButton.onclick = () => MCO.places.nearMe(stations).then(showNear, (e) => sayWhy(e.reason));
```

Stations list first; places list under them while typing, headed, at most
eight. A county lists its stations, a reservation the stations inside its
boundary (loaded on the first reservation pick), anything else the five
nearest, each with a great-circle distance. `MCO.places.nearest({lat, lon},
stations, n)`, `stationsFor()`, `announcement()` and `formatMiles()` are the
pieces, for an app that draws its own field. Location is asked for only by
`locate()` / `nearMe()`, which an app calls from a button press; a refusal
rejects with a `reason` (`denied`, `unavailable`, `timeout`, `unsupported`).

Maps of HydroMet stations also show the four NDAWN stations (NDSU) that fill
HydroMet cells in the northeast. Core has them (1.5.0):

```js
stations = catalog.concat(MCO.partnerStations());   // rows shaped like /stations/
MCO.isPartnerStation(s);   // true for those four
MCO.stationName(s);        // 'Froid (NDAWN)'; a Mesonet station's plain name
MCO.partnerLinks(s);       // [{label, href}] to NDAWN's pages; null for a Mesonet station
```

They count as HydroMet and have `ndawn-<name>` IDs. The Mesonet has no data
for them: keep them out of API calls by ID, latest values, health and counts,
and show `partnerLinks` instead of the dashboard and API links. NDAWN is
link-out only, so the CSP is unchanged.

Apps that show a station's current conditions in one sentence add
`summary/mco-summary.js` (`MCO.summary`, 0.17.0): "Partly cloudy tonight,
calm, no precipitation in 3 days." The sentence comes from the NWS
forecast's current period, the latest wind, the 24 h peak gust and the
precipitation record. The core is pure and needs nothing from core: pass the
readings, the Mountain wall-clock time and the display units.

```js
// Rows the app already holds (API JSON or the dashboard's CSV rows):
const input = MCO.summary.inputFrom({ latest, hourly, ppt, periods, units: 'us' });
line.textContent = input ? MCO.summary.summarize(input) : '';

// Or let the kit fetch them (four requests; any that fails is left out):
MCO.summary.forStation({ station: s.station, lat: s.latitude, lon: s.longitude,
  derivedPpt: s.sub_network === 'HydroMet', units: 'us' })
  .then((r) => { line.textContent = r.text; });   // '' when nothing is known; never rejects
```

`summarize()`, `skyPhrase()`, `windPhrase()`, `precipPhrase()`,
`daysSincePrecip()` and `peakGust()` are the pieces. Data stays US (in,
mph) and every threshold is tested in US units; `units: 'si'` changes only
how the two amounts print (mm, m/s). Rows may carry a Mountain wall-clock
string or epoch ms. The fetcher needs `connect-src`
`https://mesonet.climate.umt.edu https://api.weather.gov` (§ CSP notes).

Map apps add `map/mco-map.js` (targets MapLibre GL 6.x, which it imports for
you — `MCO.map.loadMapLibre()`; the import map in `snippets/head.html` carries
MapLibre's SRI hashes) and, for COG rasters,
`map/cog-protocol.js` (exposes `window.CogProtocol`). The API surface is
documented in the source headers and JSDoc-style comments of
`core/mco-core.js` and `map/mco-map.js` — read them for argument shapes
rather than guessing.

A surface that must keep one theme whatever the page theme, such as a photo
hero under a dark scrim, takes `data-theme` itself (a theme island, 0.18.0):

```html
<section class="hero" data-theme="dark">…</section>  <!-- dark tokens, text and color-scheme inside -->
```

Every theme token resolves to that theme inside it. The island paints no
background of its own; give it one. Descendant selectors on the root theme
(the `.mco-wordmark` pair among them), `MCO.getTheme()` and
`mco:themechange` still follow the page (HOUSE-STYLE §2).

### Testing against the kit in Node

A consumer's unit tests (vitest, `node:test`) use the same pinned bytes the
page loads, not a copy. The kit has no package, so:

1. Fetch the pinned files once, for example
   `https://cdn.jsdelivr.net/gh/mt-climate-office/mco-web-style@2.0.0/core/mco-core.js`
   and `…@0.19.0/photos/mco-photos.js`, into a cache directory, and check
   each against the `integrity` hash your `index.html` pins (sha384, base64)
   before using it. A mismatch fails the run.
2. Evaluate them **in order, core first**, as classic scripts with
   `vm.runInContext`, in a context whose `window` is the context itself.
   `mco-photos.js` touches nothing at load but `window.MCO`;
   `mco-places.js` also reads `document.currentScript` (absent in `vm`, so
   pass `{url}` to `MCO.places.load()` there, or test the pure helpers);
   `mco-summary.js` touches nothing at load but `window.MCO`, and its pure
   part runs without core;
   `mco-core.js`
   reads `matchMedia`, `document`, `location` and `history` when it loads, so
   the context needs stubs for those (jsdom provides all but `matchMedia`).
3. Read the API off `context.MCO`. Values cross a realm boundary, so compare
   objects and arrays structurally (`JSON.parse(JSON.stringify(x))`), not
   with `instanceof` or a strict deep-equal on the raw value.

[`tools/check-photos.mjs`](tools/check-photos.mjs) is the reference: its
sandbox (stub DOM, `fetch` hook) is what the kit's own photo tests run in.
Run such tests under more than one `TZ`; photo slots are Mountain wall-clock
times and must not depend on the machine's zone. The same goes for
`MCO.summary`, which reads epoch-ms rows as Mountain wall clock.

`MCO.versions` is not a version check. Every module reports `'0.1.0'`
(`photos` included, to match its siblings) whatever the tag. The pinned URL
and its hash are the version.

Non-vanilla consumers (React/Mantine, Tailwind, Quarto, email) read
[`tokens/tokens.json`](tokens/tokens.json) — the machine-readable mirror of the
CSS custom properties, kept in lockstep by CI.

## Files

| File | What | Who needs it |
|---|---|---|
| `theme/mco-theme.css` | Tokens (dark / light / high-contrast), z-index ladder, reset + a11y utilities, MapLibre control polish, component shells | every page |
| `core/mco-core.js` | `window.MCO`: storage, Mountain-time, fetch + promise cache, viewport, announcer (`announce`) + toast, notice, theme, modal, collapsible, sr-table twin, legend toggles, search combobox + model, URL state (replace / push / restore) | every page |
| `map/mco-map.js` | `window.MCO.map`: MapLibre 6 loader, Montana bounds, basemap URLs + failure watch, controls, zoom floor, DOM popups, cursor tooltip, hillshade, overlay paints | MapLibre apps |
| `map/cog-protocol.js` | `cog://` raster protocol (`window.CogProtocol`) | COG raster apps |
| `palette/mco-palette.js` | `window.MCO.palette`: approved data ramps (OKLab sampling, per-theme 3:1 spans), Tol categoricals, the station-network registry | apps that color data |
| `places/mco-places.js` | `window.MCO.places`: place search. A typed county, reservation, tribe, town or ZIP code → its point → the nearest stations with distances (haversine); `initPlaceSearch` on `MCO.initSearchBox`; Near me on an explicit press. Load after `mco-core.js` | apps with a station search |
| `places/mt-places.json` | The Montana gazetteer (US Census 2026 Gazetteer Files, public domain; 930 places). Fetched by `mco-places.js` from its own tag; `tools/vendor-places.mjs` regenerates it | — (data) |
| `summary/mco-summary.js` | `window.MCO.summary`: the plain-language conditions line ("Partly cloudy tonight, calm, no precipitation in 3 days."). Pure `summarize()` and its phrase rules, `inputFrom()` for API rows, and an optional fetcher (`forStation()`: mesonet + api.weather.gov) that never rejects | apps that show current conditions |
| `photos/mco-photos.js` | `window.MCO.photos`: Mesonet station photos from data2. Camera schedule, capture slots, Mountain wall clock ↔ UTC, frame and manifest URLs, the manifest reader, the public / staff view rules, and `initPhotoControls` (date, time, direction). Load after `mco-core.js` | apps that show station photos |
| `map/data/*.geojson` | Montana state / county / tribal boundaries (+ `data.R` provenance) — **vendor these into the app repo** (both migrated consumers do); cross-origin fetching just adds `cdn.jsdelivr.net` to `connect-src` for no benefit | map apps |
| `tokens/tokens.json` | Design tokens as JSON | non-vanilla consumers |
| `fonts/` | Outfit + Space Mono woff2 (latin + latin-ext; SIL OFL, license texts alongside), declared by `mco-theme.css` | every page (preload the two latin files — `snippets/head.html`) |
| `assets/` | The brand: badge (PNG, vendored in navbars; SVG), wordmark (`currentColor` + on-dark / on-light), favicon set, OG card, and the University of Montana mark (`um-mark-on-light` / `-on-dark`, drawn by `MCO.affiliation()`). Source of truth (HOUSE-STYLE §1) | every page |
| `snippets/` | Copy-paste blocks: anti-flash boot, `<head>`, skip link | every page |
| `exemplar/` | Reference station-map app — every HOUSE-STYLE convention composed, with §-cited comments | new-app template |
| `tools/` | CI gates (tokens, contrast, SRI, axe + keyboard probes), `conformance.mjs` (score a consumer), `consumer-verify.mjs` (verify-harness skeleton), `preview/` (live social card) | kit maintainers, migrators |

## SRI hashes — v2.0.0

```
theme/mco-theme.css      sha384-3NnxwFCsQtUxhjn1qkcZ8kWMVfCU1wQvygRG4Z5xev3LZYiO0CIT5DmlOYmrH0mn
core/mco-core.js         sha384-YBQgnPZhSeirbH7ajuFarV2efwdF557Mc/TWaxk6Ir/y9/INZsBv5MiOEZEnwcQ6
map/mco-map.js           sha384-e0qIyit6dZojkXI677UlnDsT21wfxDYDRH6tisxwamJWoUkFoM+T6A3YgkEs6KtE
map/cog-protocol.js      sha384-lwN2FaUyI4JiDktg2vvSnSVAZ0izKJ9v7Uz/b+p6Z0d3P73PYZFMJoCBVtu3VeU8
palette/mco-palette.js   sha384-mtdhOYFvyU0JAkjqYKGQdb01xBkaJEHn9EKyEXVFQw4TCdz3l0M+T/tYHlHhj6aJ
photos/mco-photos.js     sha384-hSCdglCTRDvhI6uURav/0deADiDAl+SPXF7WlYJoApm/QQSm1DB4HI5kQalK1Krn
places/mco-places.js     sha384-o466EG179AbHeGgIqShv/SOZJey7dpFZmoau7VQ/MndZu2FhUoTjRaHrBVBGnGxz
summary/mco-summary.js   sha384-8ocjMj/Q0eG+8OcQvyW3DxSgZ9wAr1M4PJGeU17CrJOYk/GMLGFSryyREjvfb62j
```

Recompute with `tools/sri.sh`. CI (`tools/check-sri.mjs`) fails if this table,
`snippets/head.html`, or `demo/cdn.html` ever drifts from the actual file bytes.

## Versioning

Semantic versioning, pinned URLs only:

- **PATCH** — visual/bug fix; no selector, token, signature, or observable-default change
- **MINOR** — additive (new token, class, or API)
- **MAJOR** — any rename, removal, or behavior-default change (a toast-duration change is MAJOR)

Rules that keep consumers safe:

- **Never use `@latest`** (or `@0.1`-style ranges). They float on a ~12 h CDN
  edge cache and SRI will hard-fail nondeterministically when content moves.
  Pin `@X.Y.Z` + hash, exactly like the apps pin `maplibre-gl@6.11.2`.
- **Never re-point a tag.** jsDelivr caches tag content permanently; a re-pointed
  tag produces split-brain edges forever. A bad release gets a new patch tag.
- Because SRI pins bytes, no consumer ever silently upgrades — version numbers
  exist for humans planning migrations. Every tag gets a [CHANGELOG](CHANGELOG.md) entry.

## Releasing

1. Make changes; keep `tokens/tokens.json` in sync with the CSS.
2. Run the gates locally:
   `node --check core/mco-core.js map/mco-map.js map/cog-protocol.js palette/mco-palette.js photos/mco-photos.js places/mco-places.js summary/mco-summary.js` ·
   `node tools/check-tokens.mjs` · `node tools/check-contrast.mjs` · `node tools/check-photos.mjs` ·
   `node tools/check-places.mjs` · `node tools/check-summary.mjs` ·
   `node tools/check-partners.mjs --live`
3. Eyeball `demo/` in all three themes: `python3 -m http.server 8000` from the
   repo root → `http://localhost:8000/demo/`.
4. **Freeze** the published css/js files (`tools/sri.sh` lists them). Bump the `@version` in
   `snippets/head.html`, `demo/cdn.html`, and this README.
5. `tools/sri.sh` → paste the hashes into the same three files.
   `node tools/check-sri.mjs` must pass. Any byte change after this restarts at 4.
6. Update `CHANGELOG.md`. Commit. Push, with the PR titled `vX.Y.Z: …`.
   Confirm ci, a11y and canary are green, with the canary and axe in **both**
   Chromium and WebKit (AGENTS.md § Releasing says how they are triggered).
7. `git tag vX.Y.Z && git push origin vX.Y.Z`.
8. After a few minutes (tag propagation), open `demo/cdn.html` locally — every
   row must be green; the browser's SRI enforcement is the definitive test.

## CSP notes for consumers

Pages that ship a `Content-Security-Policy` (see mesonet-explorer for the
GitHub-Pages meta-tag pattern) need:

- `style-src` and `script-src`: add `https://cdn.jsdelivr.net`
- `font-src`: `https://cdn.jsdelivr.net` — the house fonts are kit-hosted
  since 0.7.0. Google Fonts is no longer used: drop
  `https://fonts.googleapis.com` from `style-src` and
  `https://fonts.gstatic.com` from `font-src`.
- `img-src`: add `https://cdn.jsdelivr.net` if you hot-link kit assets
- `connect-src`: add `https://cdn.jsdelivr.net` for `mco-places.js`, which
  fetches its gazetteer and the reservation boundaries from the pinned tag
- `connect-src`: add `https://mesonet.climate.umt.edu https://api.weather.gov`
  if you call `MCO.summary.load()` / `forStation()`. The pure functions fetch
  nothing. A forecast URL that NWS hands back on any other host is never
  fetched, so no further origin is needed.
- **map apps** (MapLibre 6, since kit 0.8.0):
  - `script-src`: `https://unpkg.com` and the MapLibre import map's hash,
    `'sha256-NgHBdw+Nl6S2kTHNyvv5uFwHfytmfDJR39Y9qVPt/UI='`. An import map is
    an inline script as far as CSP is concerned. Because the snippet's map is
    one line, this hash is the same on every page that copies it byte for
    byte; `tools/check-sri.mjs` re-derives it, so a MapLibre bump that
    forgets to update it fails CI.
  - `worker-src`: `blob: https://unpkg.com`. **Both.** MapLibre 6 starts its
    worker from a `blob:` URL that then `import`s the worker chunk from
    unpkg, and a module worker's imports are checked against `worker-src`,
    not `script-src`. MapLibre's migration guide lists only `blob:`. With
    `blob:` alone the map draws its basemap and then nothing else, and the
    only console line is "Worker failed to load", with no mention of CSP.
- the inline anti-flash script's **sha256** in `script-src` — recompute it
  whenever that snippet changes (it did in 0.7.0, gaining the
  `.is-compact`/`.is-touch` stamp):

```sh
# ONLY for the standalone snippet file — see the warning below.
awk '/<script>/{f=1;next}/<\/script>/{f=0}f' snippets/anti-flash.html \
  | openssl dgst -sha256 -binary | openssl base64 -A
```

⚠️ **The hash is per-page, indentation included.** The `awk` recipe above only
works on the standalone snippet file; on a real `index.html` it drops bytes
and yields the wrong value. Never copy another app's `sha256-…` — recompute
from your own page with the python recipe in MIGRATING.md § Gotchas, and
treat a CSP console error on load as the telltale.

Why jsDelivr and not `data.climate.umt.edu`: the MCO data CDN resolves to a
private IP on the UMT campus network, and Chrome's Local Network Access policy
blocks public→private subresource fetches. jsDelivr serves the tagged GitHub
content globally with immutable caching.

## Development

No install. Edit, then serve the repo root (`python3 -m http.server 8000`) and
open `/demo/`. The a11y audit runs in CI; to run it locally:

```sh
npm init -y && npm i --no-save playwright@1.64.0 @axe-core/playwright@4.13.0
npx playwright install chromium
node tools/a11y-audit.mjs   # package.json / node_modules are gitignored
```

## License

MIT © Montana Climate Office. The MCO logo and name identify the Montana
Climate Office — use them only for MCO properties. The University of Montana
mark (`assets/um-mark-*.svg`) is a UM trademark, not covered by the MIT
license; it is here only for MCO properties, under umt.edu/brand.
