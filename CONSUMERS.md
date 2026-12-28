# Consumers

Adoption status of every MCO web property, from the 2026-08 org-wide census.
Update this file as apps migrate. **Returning to this after a break? Read
"Pick up here" below first.** Migration mechanics are at the bottom.

Consumer repos move without this file noticing — the 2026-08-16 audit found two
mesonet_app maps and mesonet-explorer already wearing the house style by hand,
none of it recorded here (all three have since migrated). **Before trusting a
row, check the repo.** "Looks like the house style" and "consumes the kit" are
different states, and the first one silently forks the tokens.

---

## Pick up here (state as of 2026-12-28)

**2026-12-24: kit 3.0.1 (a patch): one step per tap** (mco-web-style#105).
On touch, `MCO.initStepper` stepped twice per tap. Touch fires
`pointerleave` after `pointerup` and before `click`, and the leave handler
cleared the flag that tells a tap's own click from a keyboard one, so the
click stepped again. Reported on iOS Safari in the Photo Explorer;
reproduced in WebKit (iPhone 15) and Chromium (Pixel 7) touch profiles. The
same flag also swallowed the next Enter after a mouse press dragged off the
button (Chromium) and after a click that disabled the button at its bound
(WebKit). Eight of the nine consumers moved the same day (mesonet-aq,
hands-off, stays on 0.16.2), each checked live after its deploy, plain and
gzip. The dashboard and the website went through their CI; the six without
CI were held to their manual pre-push checks at the merged commit.
Separately, mesonet-photo-explorer#32 (app-local, 2026-12-28) makes the
open station panel follow the date, time and direction; it had kept
showing the slot it opened on.

**2026-12-20: kit 3.0.0 (a major) is tagged: the University of Montana
affiliation.** The help modal closes with the UM mark and "The Montana
Climate Office is a service of the University of Montana."
(`initInfoModal({ affiliation: true })`), the credit line names the
University of Montana, and the website footer carries the same block.
MAJOR because the `MCO.credit` default changed. The mark is the Wikimedia
Commons SVG of the UM academic mark, in Griz Maroon and in white for dark
themes. Eight of the nine consumers moved the same day (mesonet-aq,
hands-off, stays on 0.16.2): the five Mesonet map tools, Snowpack, the dashboard and the
website, each checked live after its deploy. CloudFront held the
dashboard's gzip copy of the old page until its 10-minute `max-age` ran
out; the uncompressed copy was new at once.

**2026-12-20: Snowpack is on 2.0.0** (mco-snowpack-explorer#25), from
1.4.0, so it no longer trails by a major. Between those tags the only file
it loads that changed is `core/mco-core.js` (1.5.0's partner stations,
which it does not use), and it uses no Mesonet host, so the move was the
pins and the core SRI. Each hash was recomputed from jsDelivr and matches
`snippets/head.html` at v2.0.0; its `og-preview` call is at `@v2.0.0`.

**2026-12-15: kit 2.0.0 (a major) is tagged: the Mesonet host is
`mesonet.climate.umt.edu` again.** UM IT pointed it at the mesonet2
CloudFront distribution that day, so both names serve the same bytes.
`MCO.summary`'s API default, HOUSE-STYLE §4 and the exemplar moved to it,
and the one-origin conformance check now fails a hard-coded `/dash` or
`/api` link on either host. MAJOR only because a default changed; only
`summary/mco-summary.js` changed bytes. All seven tool consumers set
`MESONET_ORIGIN`, CSP `connect-src` and README to mesonet and pin 2.0.0.
mesonet2 keeps serving; nothing in a browser app points at it now. The
back-end clients followed the same afternoon (the broker's `post_url`,
mesonet-alerts, mesonet-compliance, mesonet-db-rds defaults, pluvio,
mco-website; list in mesonet-db-rds `docs/cutover-plan.md`, "Clients").
mesonet-aq (hands-off) already named mesonet: its CSP reaches only data2.
Snowpack uses no Mesonet host and stays on 1.4.0.

**2026-12-09: kit 1.5.0 (a minor) is tagged.** `MCO.partnerStations()`
returns the four NDAWN stations in northeastern Montana (Dooley, Redstone,
Dagmar, Froid) in the `/stations/` row shape, with a `partner` block of
NDAWN links; `MCO.isPartnerStation`, `MCO.stationName` ("Froid (NDAWN)")
and `MCO.partnerLinks` go with it. They count as HydroMet, link out to
NDAWN, and stay out of every count and API call. On 1.5.0 and showing
them: HydroMet Build, Status, Maintenance, Explorer, the dashboard, the
Photo Explorer (gray cells: no photos, now or ever) and the website. The
website's homepage map change is mco-website-next#55. Snowpack stays on
1.4.0 (SNOTEL only); mesonet-aq is untouched.

**2026-11-24: kit 1.4.0 (a minor) is tagged, and six map apps are on it:**
status, photos, build, maintenance, explorer and snowpack. Each now deploys
through `.github/workflows/pages.yml`, which calls the kit's `og-preview.yml`.
It redeploys every 6 hours with a fresh screenshot in `assets/og-card.jpg`,
and the `og:image` URL is stamped `?v=<time>`. The image is never committed,
and each repo's Pages source is now "GitHub Actions". The old nightly bots
and committed PNGs are gone. Explorer and snowpack had used the generic card
until now. No published CSS or JS changed. Verified: every deploy run passed
with a valid screenshot; both hosts serve the stamped tag and a 200
`image/jpeg`; all six live pages re-render with data. Not yet seen: a
scheduled run, and the monthly keepalive, which first fires on 1 December.
mesonet-dashboard, mesonet-aq and mco-website-next are still on 1.2.0 or
older and keep their cards.

**2026-11-23: kit 1.3.0 (a minor) is tagged; the Photo Explorer is on it,
the other six stay on 1.2.0** (they may trail by a minor, D3; only
`photos/mco-photos.js` changed, and only the Photo Explorer calls
`initPhotoControls`). `allViews` offers every view at every slot; picking
one the slot did not shoot moves the time to the nearest slot that day
that did (mco-web-style#92). The Photo Explorer's staff view uses it, with
its direction menu edge moved to 1700px (mesonet-photo-explorer#25). After
the merge both photo URLs served the 1.3.0 page and the staff flow ran in
Chromium and WebKit on each. Not yet seen on a real phone.

**2026-11-19: kit 1.2.0 (a minor) is tagged and the same seven consumers
are on it.** In landscape on an iPhone the rail pads only the side the
camera is on (`--safe-l` / `--safe-r`, `html.mco-cam-left` / `.mco-cam-right`),
and its top group (☰, search) no longer clips or scrolls. Only the theme
and core hashes changed. After the merges, all seven live pages returned
200 and served only `@1.2.0`, except mesonet2 `/dash/`: CloudFront kept
its 17 Nov copy of that one path (1.1.1) well past the page's `max-age=600`,
though `/dash/index.html` and the Pages origin were on 1.2.0. Invalidate
`/dash/*` or let it expire. Not yet seen on a real phone. App-owned side
paddings still read `env(safe-area-inset-left/right)` directly: explorer
`index.html:310`, and the dashboard's `app.css`, `picker.css` and
`drawer.css`.

**2026-11-16: kit 1.1.1 (a patch) is tagged and the same seven consumers
are on it.** The help `<details>` summary style is in the theme, so
explorer, photos, status, maintenance and snowpack dropped their
`kit-override` for it. A docked station panel no longer leaves the
attribution over a bottom-left legend on a tablet (found on UMRB). Every
published file's hash changed, because the comments were cleaned up in all
eight. After the merges, all seven live pages returned 200 and served only
`@1.1.1`.

**2026-11-16: kit 1.1.0 (bar tools) is tagged and seven consumers are on
it.** Theme, share, export and help sit in a `.mco-bar-tools` group that
stays in the folded bar while it fits (HOUSE-STYLE §3, CHANGELOG `[1.1.0]`).
Explorer, photos, status, maintenance, umrb and snowpack adopted the group.
The dashboard pins @1.1.0 and keeps its own bar (Kyle, 2026-11-16). After the
merges, all seven live pages returned 200 and served only `@1.1.0`. The fold
has not yet been checked on a real phone.

**2026-11-14: kit 1.0.0 is tagged** (the phone layout: station panel in one
state, the rail at the right edge, the bottom control bar, `MCO.keyboard`,
the legend in the drawer, ← / → date stepping). The seven consumers moved
from @0.21.2 to @1.0.0 the same day (MIGRATING.md, *0.21.2 → 1.0.0*).

Not moved: **mesonet-aq** is on @0.16.2 and **mco-website-next** on @0.21.1.

**2026-11-04: family conformance (kit 0.21.0, then 0.21.1).** Seven
consumers moved from @0.20.0 to **@0.21.0** in one PR each (the family
conformance rules in CONFORMANCE.md and the owner rulings recorded with
them), then to **@0.21.1** the same day, which dropped their stopgaps:

- the map-control offsets in photos, maintenance and snowpack (the kit's
  `--sheet-end` does it now);
- status's two-row tablet bar (the compact bar now folds wherever the full
  bar would wrap).

(1.0.0 note: the `--chrome-h` observe no longer serves the phone sheet,
which is full height under the bar and measures the bar itself; keep it
only where something else reads `--chrome-h`.)

`tools/verify/family-audit.mjs` against production after the rollout, with
all seven live pages serving only `@0.21.1`: 91 pass, 0 fail, 0 invalid. That
total covers two runs. The network dropped during the first, and status,
maintenance and umrb were re-run. Before the 0.21.1 re-pin, production failed
the one-row sweep at 641–1024 px in five tools (the bar was 94–147 px).

Not moved: **mesonet-aq** stays on @0.16.2 (Kyle's own overhaul; see "mesonet-aq:
conformance handoff" below). **mco-website-next** is on @0.20.0 and moves in
its own repo. The dashboard's three dev `web/src/ui/*/demo.html` pages still
pin @0.20.0; they are not deployed.

**2026-10-25:** **climate.umt.edu (`mco-website-next`) is in the canary**,
the ninth consumer: its repo went public (website DECISIONS D20), which is what
D3 was waiting for. The canary builds it (Astro, Node 24) and loads the
homepage. It pins **@0.18.0**, the first release with theme islands (#73),
which its photo hero uses. The navbar exceptions it takes are in HOUSE-STYLE
(#74).

**2026-10-23:** every consumer above is on **@0.16.2** (website DECISIONS D19):
tribal labels use a font stack CARTO still serves (0.15.1), search rows read
"label, meta" to screen readers (0.16.1), and the verify harness retries a
failed scenario once (0.16.2). mesonet-aq and mesonet-umrb-build also moved
their own label layers off 'Open Sans Semibold'. **mesonet-aq is now in the
canary.** Still open: Snowpack's `hyparquet@1` from esm.sh is unpinned and
has no SRI; Snowpack errors on a day whose SNODAS file isn't published yet.

**2026-10-23:** `MCO.summary` (the conditions line, D9 extraction #3)
shipped in 0.17.0. mesonet-dashboard's Now hero is the first consumer and
climate.umt.edu's homepage conditions card the second (mesonet-dashboard
#116, mco-website-next #25; both merged).

**2026-10-22:** `MCO.places` (place search, D9 extraction #2) shipped in
0.16.0. mesonet-dashboard's retrofit is the first consumer (#114, merged);
climate.umt.edu's conditions card is the second (mco-website-next #17).

**2026-10-22:** `MCO.photos` shipped in 0.14.0 and gained the `fullHistory`
opt-in in 0.15.0 (website DECISIONS D16). **mesonet-photo-explorer** (PR #9)
and **mesonet-dashboard** (PR #113) are on @0.15.0 and pass
`fullHistory: true`, so their public photo history is unchanged; the
climate.umt.edu hero will use the clamped default. The canary builds the
dashboard from `web/` (PR #62). mesonet-aq (2026-10-23) and the website (2026-10-25) have
since joined the canary.

**All six consumers are on MapLibre 6.11.2, deployed and verified live
2026-10-10** (Chromium and WebKit, every production URL: the map paints,
0 CSP violations). status, maintenance and umrb are on @0.12.0 (roma);
explorer, snow and photos are on @0.11.3. That closes GHSA-jrc7-96c5-q579
in those six. **mesonet-dashboard** closed it in its PR #101 (merged
2026-10-10): web-next is on kit 0.11.3 (bumped from 0.11.2 the same day) with
MapLibre 6.11.2 from the import map, and the live frozen `web/` is on MapLibre 6.11.2. web-next is in the
canary as the seventh consumer. **mesonet-ogc** still loads MapLibre 3.6.2
on an unexposed page; that is tracked in mesonet-ogc#1.

- **Each app had two PRs, both merged by 2026-10-10.** The security
  re-point (PR A) came first. The cleanup PR (PR B) deletes local copies of what the kit now owns, one item
  per commit, plus the 0.10/0.11 opt-ins: the landscape rail in all six,
  the 3-state theme, and the export wordmark (snow, photos, explorer). PR B
  was status #2, explorer #2, maintenance #2, umrb #2, snow #2, photos #8,
  all merged to `main` and re-verified in both engines. status, maintenance
  and umrb landed on @0.12.0 (roma), the other three on @0.11.3. None of the
  six has an open PR.
- **Follow-ups decided 2026-10-09, shipped in PR B:**
  - status and umrb shed at the 1400 rung (HOUSE-STYLE §3);
  - explorer and photos adopt clean-URL defaults and `pushUrlState`, so
    Back closes the drill-down.
- **Decided 2026-10-09:**
  - **Status ramps stay on Crameri roma** (Kyle: "I like it the best"). A
    Crameri/ColorBrewer study (lajolla, batlow; YlGnBu, Purples for umrb's
    stages) is on record, and roma's known costs were accepted with it:
    lightness isn't monotonic across status's time-since bins, and the
    fills alone fall under 3:1 on the light map. The dot strokes carry the
    edge. No kit recency ramp.
  - **2026-10-10: real roma, from the kit (option B).** The status hexes
    were hand-tuned look-alikes, not points on roma. 0.12.0 ships
    `MCO.palette` `roma`, and status and maintenance now take
    `sample('roma', 5, {from: .1, to: .9, reverse: true})`: blue for fresh to
    brown for stale. White pill text clears 6:1 on both ends. umrb keeps its
    lightness-remapped stage hexes, whose hues match roma within about 1°
    (3° at its darkest stop); its comment cites the kit ramp. **Two marker
    collisions PR B left, fixed, merged and verified live in Chromium and
    WebKit (2026-10-10):**
    - **AgriMet ring (status #4):** a warm fill touched the orange ring
      directly (stale brown 1.60:1 on the light ring; the 6–24 h gold OKLab
      ΔE 2.8 from the dark ring under deuteranopia). A `--dot-stroke` gap
      now separates them, via a decorative `*-fill` layer (`kit-override`;
      kit issue #56 covers `markerPaint` hollow + `fill`).
    - **No-data grey (status #4, maintenance #3):** the recorded pair was
      the 3–6 month mint, which measures ΔE 20 and is fine. The real
      collision is the **cyan bin against `#9aa3b3`**: 1.04:1, ΔE ≈ 4 under
      protanopia or deuteranopia. No neutral grey clears all five roma bins,
      because the ramp runs dark → light → dark, so no-data markers are now
      **hollow** (a 2px `--dot-stroke` edge). Shape, not color, carries it.
    - Not changed: maintenance trip type's Ground Game `#5aaee8` against
      "Other / none" `#9aa3b3` (1.05:1, ΔE 9.5). That's a categorical
      choice, and "Other" is a real category.
  - Apps with a nightly preview bot keep their live `og:image` (HOUSE-STYLE
    §1).
- **Found during the re-points and fixed in the kit:**
  - 0.11.1: rail inset; keyboard.mjs timeouts; a canary with no route().
  - 0.11.2: WebKit date focus ring, stepper focus, setSocialMeta canonical,
    harness fixes.
  - 0.11.3: cog `emptyTile` (the "[cog] OffscreenCanvas" errors snow logged
    were the kit's), drawer at compact load, overlay focus fallback,
    stepper hold flag, busy chips, conformance/lint-css agreement.
- #45 (autolift vs app corner panels) is fixed in 0.13.0 by `data-autolift`,
  and 0.13.1 caps the lift at the top of each lifted element's container.
  Of the kit-consuming apps only mesonet-aq is on 0.13.x. Found while fixing it: at 390 the
  status legend sat over the expanded map attribution at rest, hiding part
  of "© CARTO"; status #3 (merged) moved it clear. Adopting `data-autolift`
  on the status legend is an optional follow-up.

**History, 2026-09-30: all six consumers were on @0.7.1 (first paint + metric-matched fallback
fonts), deployed and verified live 2026-09-30.** Each followed the MIGRATING.md § "0.6.x → 0.7.0" checklist (tags
+ SRI, font preloads, CSP `font-src`, new anti-flash body + recomputed
sha256) and was checked against its own pre-change HEAD, then again in
production: theme applied in every theme (hash valid), fonts from
cdn.jsdelivr.net, 0 CSP violations, axe 0 serious/critical at 1440 and 390px.
The CSP error every consumer logged during axe runs (axe fetching the Google
Fonts stylesheet) is gone with the stylesheet.

- mesonet-explorer additionally deleted its self-hosted `assets/fonts/` and
  its `#sb-brand .brand` un-clip (both the kit's now), and keys its
  first-paint hold on `.is-compact` instead of a duplicated media query.
- **0.7.1 (same day) added metric-matched fallback faces**, removing the
  navbar shift when the fonts land after first paint (16.6px → 0.1px;
  maintenance 11.9px → 5.2px, its uppercase title being wider than the
  subtitle). mesonet-explorer (12 rules) and mco-snowpack-explorer (2) had
  hard-coded `'Space Mono', monospace` in their CSS, which skipped the
  fallback; both now use `var(--font-mono)`.
- **Pre-existing, not from 0.7.0:** mco-snowpack-explorer logs ~16
  `[cog] OffscreenCanvas has no rendering context` errors at 390px in both its
  old and new versions. *(2026-10-09: a kit bug in `cog-protocol.js`
  `emptyTile()`, fixed in 0.11.3.)*
- **Drift noted, not fixed:** mco-snowpack-explorer hides `.brand` +
  `.nav-divider` with `display: none` at ≤1060px — earlier than the kit's
  750px collapse and by the method the kit avoids (it would drop an `<h1>`;
  snowpack's title is a `<span>`, so nothing is lost today). Reconcile on its
  next pass.

### 0a. 0.10.0 (2026-10-09)

0.10.0 is the navbar release: the rail (#38), the sticky bar (#4),
`aria-current` and the 3-state toggle (#3), display numerals (#36) and the
legible lockup and glass (#37). Its anti-flash snippet is unchanged from
0.9.0, so an app on 0.9.0 re-points with a tag bump and a check of its
navbar wrap points. The six consumers are being re-pointed to 0.9.0 first,
one PR per app, because the MapLibre 6 fix can't wait on this release.
#27 (logo) shipped in 0.11.0 the same day: Kyle settled that the brand lives
in mco-web-style, so the kit's `assets/` is now the source of truth for the
badge and wordmark.

### 0. 0.9.0 shipped the same day (2026-10-08)

The 0.9.0 set (#5–#7, #9–#11, #13, #14, #17, #18, #22, #23, #25, #26, #28,
#29, #31, #33, #34) is in: drawer, sheet, overlay focus/Esc, loading, cards,
chips, stepper, palette module, chart tokens, title/social helpers, footer,
marker paints, and `tools/verify/`. Consumers can go **straight from 0.7.1 to
0.9.0** by doing both MIGRATING re-point sections' pass 1 together: MapLibre 6
plus a re-copied anti-flash snippet, so one CSP hash change instead of two.
MapLibre 6 stays the urgent part.

### 1. Re-point the six consumers to 0.8.0 (cut 2026-10-08)

0.8.0 shipped everything that was planned for it, plus the dashboard
proposals' 0.8.0 set (#1, #2, #8, #12, #15, #16, #19–#21, #24, #30, #32, #35).
**The urgent half is MapLibre 6**: every map consumer still runs 5.18.0, which
carries the critical attribution-control XSS (GHSA-jrc7-96c5-q579). Exposure
is CARTO's attribution strings, so all of them are affected, not only those
that call `setHTML`. Follow MIGRATING § 0.7.x → 0.8.0: **pass 1** (tags, import
map, CSP `worker-src blob: https://unpkg.com`, `loadMapLibre`) for all six
first, then **pass 2** one deletion at a time.

- **maint first in pass 2**: its raw `p.thumb` in a `style=` string is
  attribute injection from an API response, not a kit-blocked change.
- **status, maint and umrb** fix a shipped WCAG 1.4.3 failure by moving to
  `.mco-legend-row` (their `.legend-row.off { opacity }`).
- **explorer** deletes both 0.8.0-tagged kit-overrides (attribution underline,
  long-modal header/shade), `#sidebar-scrim`, its local zoom-floor guards, and
  `color: #fff` on `--accent` (`#scale-apply` → `.nav-btn.is-primary`).
- Record each app's `tools/conformance.mjs` score before and after.

Nothing is still open from the 0.8.x line: **#27 logo assets** shipped in
0.11.0 (§ 0a).

### 2. Next migrations, in the order I would take them

| Property | Why it is next | Shape of the work |
|---|---|---|
| **mesonet_app Leaflet pages** | Same repo, momentum, and the deploy path is already understood | `latest` (1479 lines, the real one), `stations`, `funding`. All Leaflet 1.9.4, no framework. ⚠️ Settle first whether `progress` and `Sensor_Map` should exist at all — both are unmounted dead directories, and `Sensor_Map` is the Leaflet ancestor of the UMRB build map. |
| **mesonet-ogc** | Small, mechanical | Token swap + MapLibre bump; confirm it is actually deployed first. (mesonet-aq: rebuilt 2026-10-10, see Migrated.) |

### 3. Not kit work — owned outside this repo

- 🔑 **Revoke the Stadia and MapTiler keys.** They are out of
  mco-snowpack-explorer's working tree but remain in its **public git history**.
  Removing them from HEAD does not retire them. This is the only item here with
  a security clock on it.
- **`ppt` in daily mode** still fails server-side on the exact call every other
  variable now succeeds with — see the API note below.
- **`acesfork`** is tagged cell `E-9`; the drawn grid stops at `E-6`.
- **`drought.climate.umt.edu`** CNAME collision, open since the census.

### 4. Process lessons worth not relearning

- **Kit-owned is a per-selector fact, not a per-section one.** Deleting a CSS
  section wholesale because "the kit owns this" has now broken three apps —
  palette tokens, tooltip line classes, a modal's positioning, and a navbar that
  went 52px → 150px. Diff the selectors an app *emits* against the ones the kit
  *styles*. An orphan-class scan helps but is not sufficient; it found four of
  six the last time. A computed-layout dump found the rest.
- **Replace a doc section by matching its own boundaries**, never by splicing
  between one heading and whatever heading follows. That deleted three sections
  of this file once already.
- **Establish a baseline before touching anything**, and re-run it against a
  pristine checkout before calling a failure a regression. Two "new" test
  failures on mesonet-explorer turned out to fail *more often* at baseline.
- **Verify by running, not by reading.** Every real defect this month —
  the `escapeRe` deletion, the CSP-blocked DEM, the blocked AirTable photos,
  the 150px navbar — was invisible in the diff and obvious on screen.


## Migrated

**Conformance** is `node tools/conformance.mjs <repo>` (CONFORMANCE.md): the
automatic checks, measured 2026-10-09 by each re-point agent (baseline on
@0.7.1 → after PR A → after PR B) and re-measured on `main` 2026-10-10. Earlier: 2026-10-08 on @0.7.1. Most
misses are 0.8.0 adoptions waiting on the re-point (announcer, twin, basemap
watch, DOM popups, clean URLs, MapLibre 6). Re-measure after each pass.

| Property | Kit version | Conformance | Notes |
|---|---|---|---|
| **mesonet-status** | **@3.0.1** (2026-12-24, mesonet-status#21, one step per tap; @3.0.0 2026-12-20, mesonet-status#20, UM affiliation; @2.0.0 2026-12-15, mesonet-status#19, Mesonet host; @1.5.0 2026-12-09, mesonet-status#18, NDAWN partner stations; @1.4.0 2026-11-24, mesonet-status#17, live social card; @1.2.0 2026-11-19, mesonet-status#16; @1.1.1 2026-11-16, mesonet-status#15; @1.1.0 2026-11-16, mesonet-status#14; @1.0.0 2026-11-14, mesonet-status#10; @0.21.2 2026-11-13; @0.21.1 2026-11-04, mesonet-status#8; @0.21.0 2026-11-04, family conformance, mesonet-status#6; @0.20.0 before it; @0.16.2 2026-10-23, D19 sweep; @0.12.0 2026-10-10; @0.11.2 2026-10-09; @0.7.1 2026-09-30; @0.6.0 2026-08-04) | 17 → 21/30 (PR A) → 27/30 (PR B) | First consumer; the proof-of-concept migration. All checklist WCAG fixes applied; adopted hillshade, counties, high-contrast, MT time, CSP; back-ported the animated collapse, aria-atomic regions, fetchJSON cache option, tribal 0.10 fill, and the lockup-divider rhythm into the kit (v0.3.0/v0.3.1). **Header now mirrors mesonet-photos (2026-08-04):** dropped its "branding at all widths" override for the kit brand collapse (safe now that the kit hides the lockup visually, so its `<h1>` survives), and adopted the collapsible search — becoming the second consumer is what admitted that component to the kit in v0.5.0. Keeps its controls break at 1200px, not photos' 1060px: this bar needs ~1120px for one row. Its three-row band at 461-527px is what moved the kit's search collapse to the 640px compact edge in v0.6.0 — the wrap point had been drifting with its live chip counts. ⚠️ Its data path is **not verifiable from the UMT campus network** — github.io is a public origin and the API resolves to a private IP, so Chrome LNA blocks it (it degrades gracefully with an error toast). Decision record in its migration commits. |
| **mesonet-photo-explorer** (was mesonet-photos until 2026-09-20) | **@3.0.1** (2026-12-24, mesonet-photo-explorer#33, one step per tap; #32 makes the station panel follow the slot; @3.0.0 2026-12-20, mesonet-photo-explorer#31, UM affiliation; @2.0.0 2026-12-15, mesonet-photo-explorer#30, Mesonet host; @1.5.0 2026-12-09, mesonet-photo-explorer#28, gray NDAWN cells; #29 adds them to the PNG export, NDAWN partner stations; @1.4.0 2026-11-24, mesonet-photo-explorer#26, live social card; @1.3.0 2026-11-23, mesonet-photo-explorer#25, staff view `allViews`; @1.2.0 2026-11-19, mesonet-photo-explorer#24; @1.1.1 2026-11-16, mesonet-photo-explorer#22; @1.1.0 2026-11-16, mesonet-photo-explorer#21; @1.0.0 2026-11-14, mesonet-photo-explorer#16; @0.21.2 2026-11-13; @0.21.1 2026-11-04, mesonet-photo-explorer#12; @0.21.0 2026-11-04, family conformance, mesonet-photo-explorer#11; @0.20.0 before it; @0.16.2 2026-10-23, D19 sweep; @0.15.0 2026-10-22, PR #9: adopts `MCO.photos` with `fullHistory: true`; @0.11.3 2026-10-10; @0.11.2 2026-10-09; @0.7.1 2026-09-30; @0.6.0 2026-08-04) | 19 → 24/30 → 28/30 → 30/30 | Second consumer; first migration run straight from MIGRATING.md with no kit release needed. App code extracted to `docs/app.js` under a meta CSP; adopted kit tokens/shells/selectors, high-contrast, MT stamps, `?kbd=off`, skip link + `<main>`, a live region, an sr-table twin (one row per grid cell), 30px `.seg-btn`, and the kit's subtitle-only 750px shed. **Kit-overrides: no hillshade** (opaque photo rasters are the figure; relief would only show in the untiled west) and a ≤750px navbar that wraps + lifts `.nav-meta` beside the brand instead of shedding it. Kept app-local per § kit-deferred: photo mosaic, gallery/lightbox, date stepper, direction `<select>` fallback, `updateSocialMeta`, branded PNG export. Fixed in flight: focus-restore `.focus();.blur()`, unprefixed `mco-info-seen` (shimmed), mouse-only photo enlarge (now a real button), untappable 15px date steppers, `src=""` re-requesting the page, and the stale D3 docs. Later same day: prototyped the collapsible search that became kit v0.5.0, then refactored onto the shared component; added a landing-slot fallback (the newest timestep is often unmirrored, so it probes and steps back rather than showing a blank mosaic). Its nameless date/time controls below 1400px drove the v0.5.1 `.control-label` fix. On the v0.6.0 bump its width ladder caught a mis-bounded edit from its own 0.5.0 refactor that had duplicated ~84 CSS lines and left a local `#btn-search-toggle { display: none }` — an ID selector outbidding the kit class, which would have stranded search between 461-640px. Decision record in its migration commits. |
| **mesonet-hydromet-build** (HydroMet Build Status at `/build/`; was mesonet-umrb-build, UMRB Build Status at `/umrb/`, until 2026-11-18, and `mesonet_app/static/status/` before that) | **@3.0.1** (2026-12-24, mesonet-hydromet-build#30, one step per tap; @3.0.0 2026-12-20, mesonet-hydromet-build#29, UM affiliation; @2.0.0 2026-12-15, mesonet-hydromet-build#28, Mesonet host; @1.5.0 2026-12-09, mesonet-hydromet-build#24, NDAWN rows moved into the kit, NDAWN partner stations; @1.4.0 2026-11-24, mesonet-hydromet-build#22, live social card; @1.2.0 2026-11-19, mesonet-hydromet-build#21; @1.1.1 2026-11-16, mesonet-umrb-build#15; @1.1.0 2026-11-16, mesonet-umrb-build#14; @1.0.0 2026-11-14, mesonet-umrb-build#9; @0.21.2 2026-11-13; @0.21.1 2026-11-04, mesonet-umrb-build#6; @0.21.0 2026-11-04, family conformance, mesonet-umrb-build#5; @0.20.0 before it; @0.16.2 2026-10-23, D19 sweep; @0.12.0 2026-10-10; @0.11.2 2026-10-09; @0.7.1 2026-09-30; @0.6.0 2026-08-16) | 14 → 18/30 → 27/30 | Third consumer. **Moved to its own GitHub Pages repo on 2026-09-29** — `main` root, proxied at `mesonet.climate.umt.edu/umrb/` (Caddy + mesonet-gateway), so pushing `main` now deploys like the other Pages consumers; the frozen copy in `mesonet_app` still serves at `/api/v2/map/status/` for now and the mesonet-db-rds API 301s that path here. Reads its live AirTable feed cross-origin from `mesonet2.climate.umt.edu` (`connect-src` carries the host). Migrated to the kit while still FastAPI-served (`StaticFiles`, image rebuild to deploy). Renamed from "UMRB Station Status" at migration. Inline module → `app.js` under a meta CSP; adopted kit tokens/shells/selectors, high-contrast (new to this page), hillshade, the kit tribal treatment + `TRIBAL_LABEL_LAYOUT`, shared `mco-theme`, MT stamps, `?kbd=off`, skip link + `<main>`, sr-table twin (one row per grid cell), collapsible search, and clean-URL default elision. **Fixed in flight:** `--text-dim: #6b7a90` (AA fail), `--c-warn` at 2.2:1 on the light navbar → `#7d5a0e`, two `outline: none` focus kills, the `=== 'dark'` basemap bug, and the intro modal writing its seen-key on *close* (so anyone who navigated away without closing saw it every visit). **Station dots became first-class:** click and hover resolved through `cellById` and dead-ended for any station whose `ace_grid` names no drawn cell — `?station=` now opens a station popup, and the one orphan (`acesfork`, tagged `E-9`; the E row stops at E-6 and its point falls outside the grid entirely) says so explicitly. That is a **registry/geometry data defect, not a display one** — worth fixing at source. Kept app-local per § kit-deferred: cell-status ramp, search combobox, legend rendering. Verified: 33 checks, axe 0 serious/critical in all three themes, against a capture of the live 311-record feed. |
| **mesonet-maintenance** (Station Maintenance; was `mesonet_app/static/maintenance/`) | **@3.0.1** (2026-12-24, mesonet-maintenance#21, one step per tap; @3.0.0 2026-12-20, mesonet-maintenance#20, UM affiliation; @2.0.0 2026-12-15, mesonet-maintenance#19, Mesonet host; @1.5.0 2026-12-09, mesonet-maintenance#18, NDAWN partner stations; @1.4.0 2026-11-24, mesonet-maintenance#17, live social card; @1.2.0 2026-11-19, mesonet-maintenance#16; @1.1.1 2026-11-16, mesonet-maintenance#15; @1.1.0 2026-11-16, mesonet-maintenance#14; @1.0.0 2026-11-14, mesonet-maintenance#9; @0.21.2 2026-11-13; @0.21.1 2026-11-04, mesonet-maintenance#7; @0.21.0 2026-11-04, family conformance, mesonet-maintenance#6; @0.20.0 before it; @0.16.2 2026-10-23, D19 sweep; @0.12.0 2026-10-10; @0.11.2 2026-10-09; @0.7.1 2026-09-30; @0.6.0 2026-08-16) | 14 → 18/30 → 29/30 | Fourth consumer; near-identical twin of the build-status map, migrated in the same pass. **Moved to its own GitHub Pages repo on 2026-09-29** alongside it — `main` root, proxied at `mesonet.climate.umt.edu/maintenance/`; the frozen `mesonet_app` copy still serves at `/api/v2/map/maintenance/` for now and mesonet-db-rds 301s it here. Live AirTable feed read cross-origin from `mesonet2.climate.umt.edu` — 524 of that map's 571 CSS lines had been byte-identical to this file's. Same adoptions. Its tribal paints and `TRIBAL_LABEL_LAYOUT` were **byte-identical to the kit's already** (this page is where those values came from), so consuming them back was pure deletion. **Fixed in flight:** three popup pills failed WCAG 1.4.3 — `new` at 2.43:1, `as_needed` 3.46:1, `visited` 4.14:1, all white-on-light; text color is now per-pill with the measured ratio recorded. An axe scan never caught them because the popup only exists after a click. Also `src=""` on the lightbox image (re-requests the page), and a `map(escapeHTML)` reference the migration's own sweep missed because it had no paren. ⚠️ **Visit photos are AirTable attachments on `*.airtableusercontent.com`** — those URLs appear only in the API response, never in the HTML, so the first CSP cut allowed `'self' data: blob:` and every thumbnail died silently (a blocked CSS `background-image` renders as an empty box, not an error). `img-src` now carries the wildcarded attachment host. Kept app-local: compliance model, colocation/spider, photo gallery + lightbox, trip-type chips. Verified: 33 checks, axe 0 serious/critical in all three themes, against captures of the live 231-station / 179-record feeds. |
| **mesonet-explorer** | **@3.0.1** (2026-12-24, mesonet-explorer#27, one step per tap; @3.0.0 2026-12-20, mesonet-explorer#25, UM affiliation; @2.0.0 2026-12-15, mesonet-explorer#24, Mesonet host; @1.5.0 2026-12-09, mesonet-explorer#23, NDAWN partner stations; @1.4.0 2026-11-24, mesonet-explorer#21, live social card; @1.2.0 2026-11-19, mesonet-explorer#19; @1.1.1 2026-11-16, mesonet-explorer#18; @1.1.0 2026-11-16, mesonet-explorer#17; @1.0.0 2026-11-14, mesonet-explorer#13; @0.21.2 2026-11-13; @0.21.1 2026-11-04, mesonet-explorer#9; @0.21.0 2026-11-04, family conformance, mesonet-explorer#7; @0.20.0 before it; @0.16.2 2026-10-23, D19 sweep; @0.11.3 2026-10-10; @0.11.2 2026-10-09; @0.7.1 2026-09-30; @0.6.0 2026-08-16) | 14 → 19/30 → 26/30 → 29/30 | Fifth consumer and the closest to the house style already: **all 55 tokens it defined that the kit also defines were byte-identical**, so the palette was pure deletion, and 24 CSS rules matched the kit exactly. index.html 1801 → 1588 (CSS 1299 → ~1040). Adopted high-contrast (no values existed here at all), hillshade, `MCO.viewport` — which retires a documented "KEEP THE QUERY IN SYNC" hazard, since the breakpoint was duplicated between its JS and its CSS — the MT time helpers, skip link, and the §1 page-title rule. **Fixed in flight:** `shiftDate` ended in `toISOString()`, so the date stepper did nothing at UTC+13/+14 and skipped two days at UTC−12 (reproduced; correct in MT, which is why it hid); info-modal prose links were colour-only; the dimmed legend row put its label at 2.69:1 — the fix had to move the dim onto the swatch, because parent `opacity` composites the whole subtree and a child cannot undo it; the AgriMet chip hardcoded `#fff` on `--accent` (2.22:1 once high-contrast existed). **Daily mode never rendered at all** — see the API note below; the client half is fixed and uniform. `Spectral` left the ramp picker (HOUSE-STYLE §6) with its ramp data kept so shared links still render. **Kit-overrides, both marked for deletion at 0.7.0:** underlined attribution links, and the long-modal sticky header + scroll shade. Its `#sidebar-scrim` is deliberately NOT `.mco-scrim` (absolute inside the map, not viewport-fixed). Verified against a pristine pre-migration checkout rather than assumption: its own suite 149–152/152 across four runs with every failure traced to two flakes that are **worse at baseline**, plus a separate axe pass clean in all three themes, then re-verified live. ⚠️ Pages deploys from `main` root — a push IS the deploy. |
| **mco-snowpack-explorer** | **@3.0.1** (2026-12-24, mco-snowpack-explorer#27, one step per tap; @3.0.0 2026-12-20, mco-snowpack-explorer#26, UM affiliation; @2.0.0 2026-12-20, mco-snowpack-explorer#25, pins and core SRI only; @1.4.0 2026-11-24, mco-snowpack-explorer#18, live social card; @1.2.0 2026-11-19, mco-snowpack-explorer#17; @1.1.1 2026-11-16, mco-snowpack-explorer#16; @1.1.0 2026-11-16, mco-snowpack-explorer#15; @1.0.0 2026-11-14, mco-snowpack-explorer#12; @0.21.2 2026-11-13; @0.21.1 2026-11-04, mco-snowpack-explorer#7; @0.21.0 2026-11-04, family conformance, mco-snowpack-explorer#6; @0.20.0 before it; @0.16.2 2026-10-23, D19 sweep, from @0.13.1, which this row had missed; @0.11.3 2026-10-10; @0.11.2 2026-10-09; @0.7.1 2026-09-30; @0.6.0 2026-08-16) | 10 → 15/29 → 21/29 | Sixth consumer and the least-migrated starting point: no CSP, SRI, favicon, skip link, `<main>`, `.sr-only`, reduced-motion gate or high-contrast, and 894 lines of app JS inline. index.html 1536 → ~460; the JS is now `app.js` (kept an ES module — it imports hyparquet from esm.sh at runtime). Its local `cog-protocol.js` was **byte-identical** to the kit's and is deleted in favour of it. 🔑 **Both API keys are gone**: moving to keyless CARTO and the kit's terrarium hillshade retired `STADIA_API_KEY` and `MAPTILER_KEY`, so this static site ships no credential. ⚠️ **They remain in git history on a public repo and must be revoked at both vendors** — removing them from HEAD does not retire them. **Fixed in flight:** `--text-dim` #6b7a90/#7a8190 (the fourth app carrying that AA failure); the gridded raster was reachable by **hover only** — no touch path and nothing for AT — so a click/tap now pins a reading and announces it through a live region; `role="tooltip"` on a permanently-nameless element (it was *hurting*, promising a name and trigger that do not exist); the SNODAS ramp is hue-only, so **USDM category names are now printed in the legend** as the WCAG 1.4.1 redundant channel — they had lived only in code comments; a hard-coded `animate: true`; and no touch targets. `flatgeobuf@3` was a **floating major** — SRI against a floating version hard-fails the day the CDN moves — pinned to 3.38.0. **Migration defect worth recording:** deleting the navbar CSS section wholesale took four app-owned rules with it (`.control-group`, `.date-stepper`, `.nav-actions`, `.nav-btn.date-step`), which let the kit's 34px `.nav-btn` minimum apply to the date steppers and inflated the navbar 52px → 150px. An orphan-class scan caught only four of six; the computed-layout dump found the rest. Restoring `.nav-btn.date-step` verbatim would have restored a 15px touch target, so the mesonet-photos precedent applies (row of 40px targets on `hover: none`). Verified: 20 checks, axe clean at serious/critical in all three themes, COG raster confirmed painting on a winter date rather than trusted from a summer screenshot. ⚠️ Pages deploys from `main` root to **snow.climate.umt.edu** — a push IS the deploy. |
| **mesonet-dashboard** (`web/`; renamed from `web-next/` 2026-10-12, b2a1cf9e) | **@3.0.1** (2026-12-24, mesonet-dashboard#148, one step per tap; @3.0.0 2026-12-20, mesonet-dashboard#147, UM affiliation; @2.0.0 2026-12-15, mesonet-dashboard#142, Mesonet host; @1.5.0 2026-12-09, mesonet-dashboard#141, NDAWN partner stations; @1.2.0 2026-11-19, mesonet-dashboard#133; @1.1.1 2026-11-16, mesonet-dashboard#132; @1.1.0 2026-11-16, mesonet-dashboard#129, pin only; @1.0.0 2026-11-14, mesonet-dashboard#124; @0.21.2 2026-11-13; @0.21.1 2026-11-04, mesonet-dashboard#121; @0.21.0 2026-11-04, family conformance, mesonet-dashboard#120; @0.20.0 before it; @0.16.2 2026-10-23, D19 sweep; @0.15.0 2026-10-22, PR #113: adopts `MCO.photos` with `fullHistory: true`, tests load the pinned file; @0.11.3 2026-10-10; @0.11.2 earlier the same day) | 17/29 automatic, **not comparable** — `tools/conformance.mjs` reads only the page's local `<script src>`, and web-next's map, URL and selection code lives in TypeScript modules under `src/` (it does call `watchBasemap`, `addNavigation`, `--selection-ring`, `pushUrlState`) | Seventh consumer and the first that is not a hand-written vanilla page: a rebuild on the kit with Alpine.js, ECharts and TypeScript under Vite (started 2026-10-01), previewed at `/mesonet-dashboard/next/` and replacing `web/` at cutover. The earlier React 19 + Mantine plan (inject `tokens.json` into a Mantine theme) was dropped. MapLibre 6.11.2 from the import map in web-next and in the frozen `web/` (PR #101, GHSA-jrc7-96c5-q579). In the canary. Its own `npm run verify` covers kit-consumer checks, the axe matrix and keyboard walks. What it wants from the kit is in `web-next/KIT-PROPOSALS.md` and `KIT-NOTES.md`; its deliberate departures are in `DIVERGENCES.md`. |
| **mesonet-aq** | **@0.16.2** (2026-10-23, D19 sweep; @0.13.1 2026-10-10, mesonet-aq#6) | 30/30 | Eighth consumer. Rebuilt from the exemplar rather than migrated: the old page read a bucket that went private and 403'd. MapLibre map plus an `MCO.initSheet` detail with an **ECharts 6** chart (lazy, SRI; dispose/re-init on `mco:themechange`, axes pre-shifted to Mountain Time under `useUTC`). It is the second ECharts consumer after the dashboard. **App-local role, kit-override:** EPA/AirNow AQI category colors (hue-coded), with the AQI number printed on every dot and category names in the legend, tooltip, sheet and sr-table (Kyle, 2026-10-10). Reads Parquet with a vendored hyparquet + fzstd bundle served from `'self'` (no `wasm-unsafe-eval`). The `MCO.srTable` chart twin is rebuilt when the columns change, because srTable columns are fixed at creation. **Found at go-live:** the pipeline's `latest/latest.json` carried bare `NaN` for stations with missing values (`np.float32` NaN slipped past a `float` check). `jq` tolerates `NaN`; `JSON.parse` rejects the whole file, so the map rendered nothing. The dry run had no gaps, so every check passed against it. Fixed at source (mesonet-aq#8, `allow_nan=False`). **Lesson: run the matrix against live data before calling a data-driven page done.** Verified against live data: conformance 30/30, head 15/15, axe-matrix 90/90 and keyboard 10/10 in Chromium **and** WebKit. ⚠️ Pages deploys from `main` `/docs`, so a push IS the deploy. It is proxied at `mesonet.climate.umt.edu/air/` (and `mesonet2.`; mesonet-gateway#4), live on both names since the 2026-12-15 DNS flip. |
| **mco-website-next** (climate.umt.edu, before cutover) | **@3.0.1** (2026-12-24, mco-website-next#59, one step per tap; @3.0.0 2026-12-20, mco-website-next#57, UM affiliation; @2.0.0 2026-12-15, mco-website-next#56, Mesonet host; @1.5.0 2026-12-09, mco-website-next#54; @1.3.0 2026-11-23, 8e95ff5, which this row had missed; @0.21.1 when read 2026-11-16; @0.20.0 when read 2026-11-04; @0.18.0 2026-10-24, mco-website-next #32; @0.13.1 first, 2026-10-22) | not measured (Astro; its own CI runs this kit's verify harness at the pinned tag, both engines, every page) | Ninth consumer, the flagship site's rebuild. Astro, static, GitHub Pages; the second bundled consumer after the dashboard, so the canary builds it. Pinned tag + SRI in `src/kit/kit.ts`; the build loads `core` and `photos` in `node:vm` after an SRI check to render the photo hero's build-time set. Uses `MCO.photos` (default, clamped audience), `MCO.places`, `MCO.summary`, `srTable`, search, drawer, theme toggle. **Theme island:** the homepage hero is `data-theme="dark"` (high-contrast on a high-contrast page) and the header follows it while over the hero (0.18.0). **Site layer above the kit:** `src/styles/site.css`, frameless, every override marked `kit-override:`. HOUSE-STYLE §1/§3 navbar exceptions recorded in #74. Repo public since 2026-10-23 (its D20). |

## House-styled, not kit-consuming

**Empty as of 2026-08-16** — mesonet-explorer was the last one and has migrated.
The category exists because it is a real state and will recur: an app that
*looks* right while carrying its own inline copy of the tokens, with zero
`MCO.*` calls and no pinned kit `<link>`. It silently forks the palette. If a
survey turns up another, add it back here rather than filing it under "Adopt
now" — the distinction is what tells you the work is mostly deletion.

## Adopt now

| Property | What it is | Notes for migration |
|---|---|---|
| mco-drought-dashboard ⛔ **hands-off** | Vanilla OpenLayers SPA (docs/) | **Do not touch unless Kyle asks for this repo by name** (2026-08-16) — it is deliberately different and must be excluded from every cross-cutting sweep (title standardization, token reconciliation, bulk kit adoption). Read-only surveys are fine. Original notes: Most token-mature, deliberately drifted (bg-deep #10141d etc.) — reconcile to kit tokens or record as sanctioned overrides. Its high-contrast theme is now the kit's (with fixed accent tints — its own lines 121-125 still carry stale rgba values). Replace the 25-selector focus-visible list with the universal rule. Fold in `docs/legacy/` copies and the unbranded `methods.html`. |
| mco-data-cdn (storage browser) | React + Vite | Already drift-free; swap `--mco-*`-prefixed theme.css for kit tokens (or keep the prefix as a local alias of tokens.json values). Natural home stays as-is — the kit ships via jsDelivr because this CDN resolves to a private IP on campus. |
| mesonet_app Leaflet pages | FastAPI `StaticFiles` mounts: `latest`, `stations`, `funding` — 3 unstyled Leaflet pages | The two MapLibre maps moved to the section above (`status` converted 2026-08-15). The census's "1 MapLibre + 6 Leaflet" is really **2 MapLibre + 3 Leaflet served**: `main.py:372` has `progress` commented out and `Sensor_Map` is never mounted, so both are dead directories on disk — confirm before styling, and consider deleting them. These three: adopt theme/core now; MapLibre migration opportunistically (house library — HOUSE-STYLE §7). |
| mesonet-db-rds static maps | Active rewrite carrying a stale fork of the same map suite | Adopt the kit here rather than re-forking unstyled pages; its `status/` diverged and `maintenance/` is missing from the copy. |
| mesonet-ogc | Single MapLibre 3.6 landing map | Smallest file, biggest visual win per line. Bump MapLibre to the family pin (6.x, ESM via `MCO.map.loadMapLibre`) while in there. Confirm it's actually deployed (nothing references it from the Docker/pygeoapi config). |
| mco-mailing-lists | Listmonk templates + MJML newsletter | Branding is pending anyway ("NOT yet applied" is its blocking item) — apply the email-safe hex table (HOUSE-STYLE §8): accent #1a6faf, links #114f80, inlined hexes, no webfonts. Corrects the #52adc8 drift. |

## Adopt later

| Property | Why later |
|---|---|
| mco-website (climate.umt.edu) | Flagship, Jekyll + remote theme; highest-effort migration. Its `$primary-color: #08729e` becomes kit `#1a6faf` when it goes (one SCSS variable, but the retheme deserves its own effort). |
| ecorestore | Deliberate, contrast-audited sub-brand (maroon/coral Tailwind) — adopt only the structural layer (footer/logo lockup, a11y utilities); do not overwrite its palette. Its Playwright-a11y setup predates the kit's and is the model it followed. |
| cskt-air-quality | Tiny jQuery DataTables page, stale, likely embedded in mco-website. Cheap win when touched. |
| mt-normals | Leaflet atlas mid-migration to the `normals` repo — restyle once its home settles. |
| pluvio | Observable Framework + Quarto with a deliberate distinct palette; migrate after the operational apps. |
| technical-guides / MCA / mesonet-qc docs | Quarto properties — wait for a kit Quarto/SCSS brand flavor (v0.2+ candidate). |
| mesonet-one-pagers | Trivial static gallery; cheap when touched. |

## Retire instead of styling

| Property | Action |
|---|---|
| mco-drought-indicators | Superseded by mco-drought-dashboard. Real task: resolve the `drought.climate.umt.edu` CNAME collision (this repo holds the CNAME; the dashboard's README claims the domain). |
| mco-drought-conus storage-browser | Pre-refactor Amplify sibling of mco-data-cdn's browser — consolidate, don't style. Also fix/remove its 404ing `climate.umt.edu/img/MCO_logo_white.svg` reference. |
| native-drought-website | Unmodified third-party template from 2019 ("Design studio one page template") with no drought content — archive or delete. |
| mtdrought newsletters, frozen report HTMLs, dormant Sphinx docs | Archival fidelity beats restyling. |

## Page titles

`<Short name> · <Family>` — rule and reasoning in HOUSE-STYLE §1 Naming.
Decided 2026-08-16 across a family that had drifted to four separators.
**All six migrated consumers now carry it** (applied 2026-08-16 — the rule
post-dated four of the migrations, so they were swept afterwards). Rows marked
✅ are live-correct; unmarked ones apply it when they migrate.

**The family half has two forms and the surface picks one:** the tab gets the
abbreviation (it truncates at ~15 characters and is read by someone who already
knows what they opened); the link card gets the full name (Slack and social,
read by someone who may never have heard of the office). The short app name is
identical in both. `og:site_name` takes the **long family alone** — every app had been setting it
to its own title, which is what that field is not for.

| Property | `<title>` (tab) | `og:title` / `twitter:title` (card) | `og:site_name` |
|---|---|---|---|
| mesonet-explorer ✅ applied | **Explorer · MT Mesonet** | Explorer · Montana Mesonet | Montana Mesonet |
| mesonet-status ✅ applied | **Status · MT Mesonet** | Status · Montana Mesonet | Montana Mesonet |
| mesonet-photo-explorer ✅ applied | **Photos · MT Mesonet** | Photos · Montana Mesonet | Montana Mesonet |
| mesonet-maintenance ✅ applied | **Maintenance · MT Mesonet** | Maintenance · Montana Mesonet | Montana Mesonet |
| mesonet-hydromet-build ✅ applied | **HydroMet Build · MT Mesonet** | HydroMet Build · Montana Mesonet | Montana Mesonet |
| mesonet-aq ✅ applied | **Air Quality · MT Mesonet** | Air Quality · Montana Mesonet | Montana Mesonet |
| mesonet-ogc | **Map · MT Mesonet** | Map · Montana Mesonet | Montana Mesonet |
| mco-snowpack-explorer ✅ applied | **Snowpack · MCO** | Snowpack · Montana Climate Office | Montana Climate Office |

⛔ `mco-drought-dashboard` is **excluded** — hands-off, see its row above.

## Live social cards (1.4.0)

Map apps deploy through the kit's `og-preview.yml`, which puts a fresh
screenshot in `assets/og-card.jpg` every 6 hours (HOUSE-STYLE §1). Adopting
it, per app:

1. Copy `tools/preview/pages.yml` to `.github/workflows/pages.yml` and fill
   in the URL, `image_url`, ready selector and intro key.
2. Point the `og:image`, `og:image:secure_url` and `twitter:image` tags at
   `og-card.jpg`, with `og:image:type` set to `image/jpeg`.
3. Delete the old `preview.yml`, `scripts/generate_preview.py` and the
   committed PNG.
4. Before the merge, check for files starting with `_`. Branch deploys run
   Jekyll, which hides them; an Actions deploy publishes them.
5. After the merge, set Pages to deploy from Actions
   (`gh api -X PUT repos/<repo>/pages -f build_type=workflow`), then run the
   workflow and check the live card.

Not on it: mesonet-dashboard (its card is a manual `npm run og-card`),
mesonet-aq (hands-off) and mco-website-next (a content site).

## Cutover to mesonet.climate.umt.edu

**Done 2026-12-15 (kit 2.0.0).** UM IT pointed `mesonet.climate.umt.edu` at
the mesonet2 CloudFront distribution; every app's `MESONET_ORIGIN` (HOUSE-STYLE
§4), CSP `connect-src` and README `## Data` now name it.

- [x] **mesonet-explorer** #24 · [x] **mesonet-photo-explorer** #30 ·
  [x] **mesonet-status** #19 · [x] **mesonet-maintenance** #19 ·
  [x] **mesonet-hydromet-build** #28 · [x] **mesonet-dashboard** #142 ·
  [x] **mco-website-next** #56
- [x] **The kit:** `summary/mco-summary.js` `S.API` (mco-web-style#99, 2.0.0).
- **mesonet-gateway:** nothing to change. The distribution carries both
  aliases, and its redirects are relative to the request's host.
- **mco-snowpack-explorer:** uses no Mesonet host.
- **mesonet-aq** (hands-off): nothing to change. Its links and canonical
  URL name mesonet, and its `connect-src` reaches only data2, not the API.
- **Back-end clients:** moved 2026-12-15 too (see the note above).

## mesonet-aq: conformance handoff

mesonet-aq is Kyle's own overhaul, so the 2026-11-04 conformance rollout left
it alone. This is the list for whoever takes it to 0.21.x, read from
`origin/main` at `741d6a4` (2026-11-04) by grepping `docs/app.js` and
`docs/index.html`. Behavior was not tested. CONFORMANCE.md is the full
checklist; the owner rulings are in HOUSE-STYLE.

**Already there:** `MCO.initSheet` for the detail, `MCO.onUrlState`,
`initInfoModal` with `MCO.credit`, and a `--chrome-h` observe on the in-flow
navbar (from kit 1.0.0 the phone panel measures the bar itself, so the
observe is no longer needed for it).

**To do, in the order the other seven took:**

1. **Pin.** @0.16.2 → @0.21.1: every kit tag, favicon and font preload, with the
   SRI from `snippets/head.html`, and the anti-flash body and its CSP hash
   brought up to date.
2. **One-row bar.** Add `data-rail="compact"` to `#navbar` and `MCO.initNavRail`:
   badge left, 1–2 hot controls, search, ☰ right opening a right-side drawer.
   It must hold one row ≤ 64 px at every width (CONFORMANCE §2), with no
   app-local `order` or `flex-basis` row swaps.
3. **Control height.** Every bar control, the app's own selects included, is
   `height: var(--control-h)` (34 px desktop, 40 px touch). Use `height`, not
   `min-height`: WebKit ignores `min-height` on a native select.
4. **Deep link.** `?station=` opens the sheet through `MCO.map.flyToAndOpen`,
   and Back closes it. A plain `flyTo` + `once('moveend')` never opens under
   reduced motion: that is the bug 0.21.1 fixed in the kit.
5. **Freshness stamp.** The stamp currently reads "updated …" or "updated
   nightly". It should be `MCO.formatUpdatedMT` of the data's own time
   ("Updated 2:45 PM MST", with the date when it isn't today). Stale is ≥ 2 h.
6. **Toggles.** Every on/off filter or layer is `.mco-chip[aria-pressed]`.
7. **Markers.** One `MCO.map.stationPaint` circle per station with no network
   encoding, and colocated sites through `MCO.map.colocation` (count badge and
   spider), if aq has any.
8. **Colors: keep the AQI scale.** Owner ruling (2026-11-04): every app keeps
   its original category colors. Do not adopt the deprecated
   `MCO.palette.categorySet`.
9. **Verify.** Run `tools/verify/family-audit.mjs --only aq` and `axe-matrix.mjs`
   in both engines. aq is already in the canary.
10. **Kit 1.0.0** (if aq goes straight to 1.0.0, do these too; MIGRATING.md,
    *0.21.2 → 1.0.0*): the station panel is one state (drop `open('peek')`,
    grip, `data-peek`; keep a 44 px `[data-close-sheet]`), the landscape
    rail is at the right edge, `MCO.initLegendDrawer` for the legend on a
    phone, `arrowKeys` on any date stepper, and aq has no time controls
    unless it adds a date (then a `.mco-controlbar`).

## Migration mechanics

**Start with [MIGRATING.md](MIGRATING.md)** — the full playbook (process,
settled precedents, step-by-step, gotchas, verification recipe), written for
a session starting fresh in the consumer's repo. The tables below are the
quick reference it links back to.

**Selector map** (kit classes replace per-app IDs):

| App selector | Kit selector |
|---|---|
| `#navbar` | `.mco-navbar` |
| `#toast` | `.mco-toast` |
| `#tooltip` | `.mco-tooltip` |
| `#info-modal` | `.mco-modal` |
| `#btn-info` | `.nav-btn.mco-btn-info` |
| legend/panel shells | `.mco-panel` + `MCO.initCollapsible` |
| drawer scrim | `.mco-scrim` |

**Checklist per app:**

1. Replace the inline token block + control-polish + shared component CSS with
   the pinned kit `<link>` (snippets/head.html); delete the local copies.
2. Replace duplicated JS (`showToast`, `lsSet`, `escapeHTML`, time helpers,
   `basemapStyleUrl`, fit control, snapback, `pushState` camera precision…)
   with `MCO.*` / `MCO.map.*` calls.
3. Apply the selector map; keep app-specific layout CSS local.
4. Reconcile canonical values (toast 2800 ms, `showCompass: false`,
   `--text-dim`, accent borders → `--accent-line`).
5. Fix the app's a11y items listed in its row above; verify the six a11y
   quick-checks: skip link, `viewport-fit=cover`, `?kbd=off` where `/` exists,
   live region, reduced-motion gates, touch targets.
6. If the page ships a CSP: add `https://cdn.jsdelivr.net` to `style-src` +
   `script-src`; recompute the anti-flash sha256 if the snippet changed.
7. Add the house-style pointer block (AGENTS.md § consuming) to the app's
   CLAUDE.md, and note the kit version pinned.
8. Diff screenshots in all themes; run the app's tests; update this file's row.

## Flagged during the census (not kit work — do not lose these)

- ~~**Security:** `mco-data-cdn` has a TLS private key, CSR/cert and
  `terraform.tfstate`/`tfvars` committed at repo root.~~ **Resolved** (verified
  2026-08-16): nothing matching is tracked, nothing matching appears in history,
  and `137c2e0` moved state to a shared S3 backend. Only
  `terraform/terraform.tfvars.example` remains, which is fine. Re-check before
  trusting this line — it was stale for a while.
- `drought.climate.umt.edu` CNAME collision (see retire table).
- The photos repo has now been renamed three times — `mesonet-photo-explorer` →
  `mco-mesonet-photos` → `mesonet-photos` (2026-08-05) → back to
  **`mesonet-photo-explorer`** (2026-09-20, once it stopped managing photos; its
  canonical URL is `mesonet.climate.umt.edu/photos/`). Its `terraform.tfvars`
  and `.example` were re-pointed both times. Each rename strands the old absolute
  path in that repo's `.venv` shebangs; harmless, recreate the venv.
- **Deferred to the next kit release (0.7.0):** `core/mco-core.js` still names
  `mco-mesonet-photos` in two comments (lines 8, 71). Left alone deliberately —
  it is one of the four SRI-pinned published files, so changing a byte fails
  `tools/check-sri.mjs` in three documents and would force a version bump for a
  comment. 0.7.0 is now scheduled (see CHANGELOG § Planned), so fold it in there.
- **API issue — Kyle's, not kit work (characterized 2026-08-16):**
  mesonet-explorer's **daily mode never renders**. The client is behaving: it
  issues the request at ~3.4 s and allows 150 s. The endpoint hangs ~90 s and
  the browser gives up with `net::ERR_FAILED`.

  Probed `/observations/daily/` directly. **Any range that includes today
  times out**; past ranges answer, slowly:

  | Query | Result |
  |---|---|
  | `elements=air_temp` (no range) | 200, 0.4–11.7 s |
  | `elements=air_temp&rm_na=true&tz=…` | 200, 0.4 s |
  | `…&start_time=2026-08-10&end_time=2026-08-11` (past) | 200, 30.6 s |
  | `…&start_time=2026-08-10&end_time=2026-08-10` (past, same day) | **404** |
  | `…&start_time=<today>&end_time=<tomorrow>` ← **what the map sends** | **timeout** |
  | `…&start_time=<today>&end_time=<today>` | **timeout** |
  | no `elements=` at all (every element) | **timeout** |

  Two independent triggers, either alone enough: **a range covering today**,
  and **omitting `elements=`**. `fetchObs` does both. Timings are erratic
  run-to-run, so these are indicative, not benchmarks.

  Client-side observation for whoever fixes this: `fetchObs` is the only
  fetcher in the file still on `/observations/grouped/?day=true`; `fetchExtra`
  and `fetchDerived` already use the dedicated `/observations/daily/` and
  `/derived/daily/`. But switching endpoints alone would NOT have fixed it —
  the dedicated one times out on the same parameters. The date range covering
  today is the real trigger, and that is server-side.

  **Client side is fixed and uniform (2026-08-16).** `fetchObs` now sends
  `elements=<the active variable's els>` and omits `start_time`/`end_time` for
  today, for **every** daily variable — no per-variable special-casing. Daily
  air temperature went from never rendering to **3.5 s**; latest and hourly are
  unchanged. `ppt` still fails on the identical call (request at 2.7 s, dead at
  92.9 s), so the remainder is server-side and Kyle is fixing it there.
  Deliberately still `/observations/grouped/`, NOT `/observations/daily/`:
  "grouped" is what merges multi-height sensors into the one column the
  variable registry resolves against (`Wind Speed [mi/h]` vs `@ 10 m` AND
  `@ 8 ft`), so swapping endpoints would silently break every multi-height
  variable.

  This is also what the explorer suite's one failing check
  (`exports: daily precipitation — NO DOWNLOAD`) reports: the export waits on a
  first render that never lands. **Not a migration regression** — it predates
  the migration. (An earlier version of this note said no request was issued at
  all; that was wrong, from counting `response` events, which a hanging request
  never produces.)
- **Data defect, not kit work:** station `acesfork` ("S Fork Smith") is tagged
  `ace_grid = E-9`, but the drawn grid's E row stops at **E-6** and the station's
  coordinates fall outside the UMRB grid entirely. The build-status map now
  surfaces this in the station popup instead of rendering an unexplained floating
  dot, but the fix belongs in the registry or the grid geometry.
- **Live bug in mesonet-explorer (fixed by its migration, 2026-08-16):** its
  local `shiftDate` is the pre-v0.4.0 form, ending in `toISOString().slice(0,10)`
  — so the date stepper **does nothing** at UTC+13/+14 (Kiritimati; Auckland
  during NZDT) and **skips two days** at UTC-12. Reproduced before the fix.
  Correct in Mountain Time, which is why it went unnoticed. Its
  `lastCompleteHourMT` calls `shiftDate` and inherited it. This is the third
  place that bug has been found, and the reason the kit owns these helpers.
- **Consumer cleanup:** the `MCO.shiftDate` / `MCO.lastCompleteHourMT` UTC bug
  found in the photos migration was **fixed and shipped in v0.4.0**
  (CHANGELOG § 0.4.0; `core/mco-core.js:72` now formats from local getters).
  mesonet-photos still keeps the local copy it wrote while the kit was broken
  and deliberately does not call the kit helper — it is on @0.6.0, so that
  local copy can be deleted in favor of `MCO.shiftDate` whenever that repo is
  next touched.
