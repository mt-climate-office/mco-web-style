# The MCO House Style

Brand, UX, accessibility, and engineering conventions for Montana Climate Office
web properties — one document, because in this family they are not separable:
the accent color is also a WCAG contract, the breakpoint is also a JS constant,
and the legend is also a screen-reader surface.

Operational guardrails (the do/don't list for contributors, human or AI) live in
[AGENTS.md](AGENTS.md). Per-app adoption status lives in [CONSUMERS.md](CONSUMERS.md).
How app code is written lives in [CODE-STYLE.md](CODE-STYLE.md).

---

## 1. Identity

**Accent.** The MCO web accent is **`#1a6faf`** (with light/dark/high-contrast
companions in the tokens). This was decided in 2026-08 over two competitors
still in the wild: the climate.umt.edu Jekyll skin ships `#08729e` (one SCSS
variable, to be migrated), and the mailing-list templates ship `#52adc8`
(a drift to be corrected — its own README claims it matches the website, and it
doesn't). New work uses the tokens; never introduce a fourth blue.

**Logo.** The brand assets live here, in `assets/` (0.11.0). This repo is
their source of truth; a copy anywhere else is a copy of these.

| File | What | Use |
|---|---|---|
| `mco-logo.png` | the badge, 300 px | the navbar (vendored) |
| `mco-logo.svg` | the same badge as a vector: the centered square crop of the mark, pixel-identical to the PNG | badges drawn larger than 40 px, exports |
| `mco-wordmark.svg` | the badge mark and "Montana Climate Office", text in `currentColor` | inline, where it inherits the theme's text color |
| `mco-wordmark-on-dark.svg` / `-on-light.svg` | fixed-color twins: white text / the artwork's `#1A1919` | `<img>` and canvas exports, where `currentColor` doesn't exist |

The source artwork leaves the swoosh and highlights **unfilled**. They are
white only because the paper is, so on a dark surface the mark went dark. Every
kit asset backs the mark with white, as the PNG badge always has.

- **Badge in the navbar, wordmark in footers and exports.** In a navbar the
  badge is 40×40, wrapped in a link to `https://climate.umt.edu`, with
  `aria-label="Montana Climate Office"` on the link and empty `alt` on the
  image. It stays vendored, so it paints with no CDN hop.
- **A footer** uses the `.mco-wordmark` pair (`is-on-dark` + `is-on-light`)
  and lets the theme show one, or inlines `mco-wordmark.svg`. Inside a theme
  island (§2), inline it: the pair follows the page theme.
- **Exports draw from the kit,** never from `climate.umt.edu`. Load the
  fixed-color twin from the pinned tag with `crossOrigin = 'anonymous'`.
  jsDelivr sends CORS, so the canvas stays exportable. `img-src` already
  allows `https://cdn.jsdelivr.net`. Pick the twin by the export's
  background, not the page theme.
- **Clear space** on every side is at least the badge's corner radius:
  15% of the mark's height, 6 px at 40 px.
- **Minimum size:** the badge is 24 px, and the wordmark is 40 px tall, below
  which "Office" stops reading.
- **Never recolor the mark,** stretch it, or set the text in a font: the
  wordmark is outlined artwork.

**Naming.** App title in the navbar brand block, uppercase, `--text-muted`;
beneath it the subtitle line, italic, `--text-dim`:
**“A service of the Montana Climate Office.”** Every public MCO app carries this.

**The website is the exception** (decided 2026-10-22). On `climate.umt.edu`
itself the navbar carries no subtitle, because the site is the office, and the
badge links to the site's own home in the same tab. The website
(`mt-climate-office/mco-website-next`) owns this exception and its second
one, the section links (§3).

**Page title.** `<Short name> · <Family>` — one middot, spaces either side.
Decided 2026-08 across a family that had drifted to four separators (`·`, `—`,
`|`, none) and two orderings.

- **Short name** is the *shortest distinctive* word or phrase — the thing that
  tells this app apart from its siblings, not a description of it. “Explorer”,
  not “Mesonet Explorer”; “Photos”, not “Photo Explorer”. Keep a qualifier only
  where it carries meaning rather than repeating the family: **“UMRB Build”**
  keeps UMRB because that is a distinct project; nothing keeps “Mesonet”,
  because the family half already says it.
- **Family** has a short and a long form, and *which one you use depends on
  where the text lands*:

  | | Family form | Used in |
  |---|---|---|
  | **Tab** | `MT Mesonet` · `MCO` | `<title>` |
  | **Card** | `Montana Mesonet` · `Montana Climate Office` | `og:title`, `twitter:title`, `og:site_name` |

  A tab is read at a glance by someone who already knows what they opened, and
  truncates at ~fifteen characters — so the family half is abbreviated there.
  A link card is read in Slack or on social by someone who may never have heard
  of the office, has room for the full name, and is the one surface where an
  initialism costs you. The **short app name is the same in both**; only the
  family half changes.

- `og:site_name` takes the **long family alone**, not the app name — that is
  what the field means, and every app currently gets it wrong by repeating its
  own title.

Why so short: a tab bar truncates to roughly fifteen characters, and the old
titles collapsed to near-identical prefixes there (“Station Stat…” vs “Station
Main…”). The distinctive word has to come first to survive — and with the tab's
family half abbreviated too, most titles now fit whole.

**State in the title** (0.9.0): `<Detail> · <Short> · <Family>`, with the
detail first, because the tab truncates and the detail is what tells two tabs
apart. Use exactly one middot between parts. The detail is one station name or
one date, never both. Set it with `MCO.setPageTitle({short, detail})` and the
card form with `MCO.setSocialMeta({short, detail, image, url})`, which also
writes `og:site_name` as the long family alone.

**Head assets** (decided 2026-10-08): favicons and the social card's
`og-card.png` are **hot-linked from the pinned kit tag**, so they version with
the kit and can't drift. **Map apps use a live card instead (1.4.0):** the
kit's `og-preview.yml` workflow screenshots the live map every 6 hours and
deploys it as `assets/og-card.jpg`, stamped `?v=<time>`. A real map beats the
generic card. The image never goes into git. Caller:
`tools/preview/pages.yml`. The kit card is the default for every other app,
and the fallback when a screenshot fails. The navbar logo stays vendored. The canonical URL is
the production host, never github.io.

Target titles per app live in CONSUMERS.md; apply on migration.
⛔ `mco-drought-dashboard` is excluded from this and every other family-wide
sweep — see its CONSUMERS.md row.

**Typography.** `--font-ui` — **Outfit** (400/500/600/700) for UI text.
`--font-mono` — **Space Mono** for numerals, station IDs, timestamps, scale
labels, `<kbd>`. **One exception (0.10.0): display-size readings**, the hero
and tile values at ≥ 1.75 rem, use `.mco-num-display` (`--font-display-num`:
Outfit with tabular figures and slightly tightened tracking). Space Mono's
monospaced advance spreads big digits ("8 4 7 . 0") and reads as a terminal.
Tabular figures keep the digits from jittering as a value ticks. Below the
threshold every numeral stays mono. Kit-hosted in `fonts/` and declared by `mco-theme.css` with
`font-display: block`; pages preload the two latin files (`snippets/head.html`)
so the first frame is already in Outfit — no system-font flash, no swap. The tokens
carry system fallbacks. Don't add other families — the drought dashboard's Inter
is drift, not precedent.

**Voice.** Plain, confident, unhedged. Help is short: see *Help and docs*
below. Footers and exports credit
`Montana Climate Office · University of Montana · climate.umt.edu`, always
through `MCO.credit({source})` (0.9.0; the university since 3.0.0), so the
wording and the `·` separator (never `|`) are identical everywhere. Pages with room carry a `.mco-footer`. Full-viewport map apps put
the credit in the info modal's Data section and their exports instead.

**University of Montana.** The office is a service of the University of
Montana, and every product says so the same way (Kyle, 2026-12-20). Three places, nowhere else:
the help modal (the mark and `MCO.AFFILIATION`, below), the credit line
(text only), and a site footer (`MCO.affiliation()`). Never in the bar.
The mark is UM's: use only the pair in `assets/` (maroon on light, white on
dark and high contrast). Never recolor, stretch, box or redraw it
(umt.edu/brand).

**Help and docs: how to write them.** Kyle, 2026-11-14: "Humans need quick
and easy." `mco-website-next/docs/VOICE.md` binds all copy. Read it first,
with its banned constructions and words. `tools/conformance.mjs` checks the
counts below.

*Who reads it.* Someone using the tool for the first time, on a phone, for
ten seconds. Write for them.

*Help modal.* The heading is the app's brand title, the same words as
`.brand-title`. Then these sections, each an `.info-section` with an `<h3>`,
in this order: **What this shows**, **How to use it**, **Share or bookmark**,
**Data**. No others. Leave out a section with nothing true to say.

- 150 words or fewer of always-visible text, title to credit line. Hard limit 200.
- **What this shows:** one or two sentences. Then one short line per legend
  category or mode, only where its label does not explain itself.
- **How to use it:** five bullets at most, one line each. Start with the verb.
  Name a control by its on-screen label, in bold. Say "tap", not "click or
  tap". Leave out what a person finds by looking: zoom, pan, theme, close,
  Back. Do not describe the layout per device.
- The last bullet is the keys, on one line: "Keys: `/` search, `←` `→`
  change the day, `Esc` close. Add `?kbd=off` to the address to turn off `/`
  and the arrows." Name every single-key shortcut the app has. Say what
  `?kbd=off` really turns off: never `Esc`. §5.9 has the opt-out rule.
- **Share or bookmark:** one or two sentences. "The address holds this view.
  Copy it to share." Add one clause for a Share or Export button.
- **Data:** each source as a link and how often it updates. End with the
  credit line from `MCO.credit({source})`, never hand-typed. No method here.
- Reference some readers need goes in a collapsed `<details>` at the end of
  its section. Its `<summary>` says what is inside. Two at most, 80 words
  each. They do not count toward the 150. Longer than that is a page: link
  to it.
- Until the theme ships it in 1.0.1, style the summary with this rule,
  marked `kit-override`. It is 40px tall, with text the size of the body.

  ```css
  .info-section summary { cursor: pointer; font-size: 0.85rem; font-weight: 600; color: var(--text-secondary); padding: 0.6rem 0; min-height: 40px; box-sizing: border-box; }
  .info-section code, .info-section kbd { white-space: nowrap; }
  ```
- A first-visit intro is the same modal. No separate intro copy.
- **The UM affiliation closes every help modal** (Kyle, 2026-12-20). Pass
  `affiliation: true` to `MCO.initInfoModal`. The kit adds the University
  of Montana mark and one sentence, `MCO.AFFILIATION`, after the Data
  section. Never hand-write it. It is not a section and does not count
  toward the 150 words.

*Sentences.* 15 words or fewer, one idea each. No parentheses, no
semicolons. Present tense, second person or imperative. Say what it is, not
how it is built: no API names, element names, versions or history. No counts
or dates that will change. No "simply", "just", "note that", "please",
"allows you to", "in order to". If a sentence can go and nobody is stuck,
cut it.

*README.* One screen, 250 words or fewer of prose. Tables and code blocks
don't count. These headings, in order, each only where it applies:

1. `# <App name>`, one sentence saying what it is, the live URL on its own line.
2. `## Run it`: the commands in a code block, one line of prose at most.
3. `## Deploy`: three lines or fewer.
4. `## URL parameters`: a table of parameter, values, what it does.
5. `## Data`: the sources with their endpoints.
6. `## Tests`: the commands in a code block.
7. `## Kit`: the pinned version and "Design rules: mco-web-style/HOUSE-STYLE.md".

Keep every fact needed to run, deploy, test or link to the app. Cut
narrative, rationale, history and feature tours. Git keeps them.

*Example: mesonet-status, as the app shows it.*

> **Mesonet Station Status**
>
> **What this shows**
> Every Montana Mesonet station, colored by how recently it reported.
> - **Status:** reported in the last 2 hours, or not.
> - **Time since:** time since the last report.
> - **Health:** whether every expected sensor is reporting.
>
> A hollow dot has no record. A numbered dot is several stations at one site.
>
> ▸ What the Health categories mean
>
> **How to use it**
> - Pick a mode in the bar.
> - Tap a station for its details and a dashboard link.
> - Tap a legend row to hide that category. Double-tap to show only it.
> - Tap **HydroMet** or **AgriMet** to show or hide that network.
> - Keys: `/` search, `Esc` close. Add `?kbd=off` to the address to turn off `/`.
>
> **Share or bookmark**
> The address holds this view. Copy it to share. Times are Mountain Time.
>
> **Data**
> Montana Mesonet API, checked every 5 minutes.
> Montana Mesonet · Montana Climate Office · University of Montana · climate.umt.edu
>
> *(the UM mark and the affiliation statement, added by the kit)*

---

## 2. Tokens

The tokens in `theme/mco-theme.css` (mirrored in `tokens/tokens.json`) are the
only place colors live. **A hard-coded hex in app code is a review-blocker**
unless it is data-encoding (a color ramp) or carries a contrast comment (§5.10).

The contrast contract, enforced by CI (`tools/check-contrast.mjs`):

| Foreground | Permitted on | Guarantee |
|---|---|---|
| `--text-primary`, `--text-secondary` | deep, surface, raised | ≥ 4.5:1 |
| `--text-muted`, `--text-dim` | deep, surface **only** | ≥ 4.5:1 |
| `--accent-line` | deep, surface, raised | ≥ 3:1 |
| `--text-on-accent` | `--accent` and `--accent-fill-hover` fills | ≥ 4.5:1 |
| `--danger`, `--warning`, `--success` | deep, surface, raised, and their own `--*-fill` | ≥ 4.5:1 (so ≥ 3:1 as lines) |
| `--text-on-danger`, `-warning`, `-success` | the matching `--*-fill` | ≥ 4.5:1 |
| `--text-*` (muted and dim too) | `--band-sky`, `--band-prairie`, `--band-sage` | ≥ 4.5:1 |
| `--accent-line` | every `--band-*` | ≥ 3:1 |
| `--prairie-line`, `--sage-line`, `--rust-line` | deep, surface, raised, every band | ≥ 4.5:1 |
| `--text-on-prairie` | `--prairie` | ≥ 4.5:1 |

Hard-won rules encoded here:

- **`--accent` is a fill color.** Against dark surfaces it only reaches
  ~2.3–2.9:1. Use it behind `--text-on-accent`; for borders, icons, or text use
  `--accent-line`. (All four original apps shipped accent borders that failed
  WCAG 1.4.11 — the kit's `.nav-btn` fixes this.)
- **`--text-muted` on `--bg-raised` fails (~4.2:1).** That pair is excluded from
  the contract on purpose; use `--text-secondary` there. (An older in-code
  comment cites “~4.4:1 on --bg-surface” — that number doesn't reproduce;
  surface pairs pass. Raised is the real trap.)
- **`--text-dim` is `#8494ab`** (dark). mesonet-status drifted to `#6b7a90`,
  which fails AA at subtitle size — the single clearest argument for these
  tokens being shared. Fix on migration.
- `--selection-ring` tokenizes the map selection-halo color that apps hard-coded.
- **Status tones are chrome, not data** (0.8.0). `--danger` / `--warning` /
  `--success` and their `-fill` / `text-on-` companions are for form errors,
  notices (`.mco-notice`) and failure banners. They replace the per-app
  `--c-warn` / `--warn-bg` copies (maint, umrb) and explorer's uncommented
  `.scale-hint` hexes. A station's "dead" or "stale" **category is data**: it
  takes a data palette under §6, never a status token. Tone never stands
  alone. Always pair it with a word ("Error", "Warning") or an icon.
- **Landscape tones are chrome, not data** (0.19.0). Sampled from the
  station cameras for climate.umt.edu, admitted with one consumer by owner
  decision (website D29). `--band-sky`, `--band-prairie` and `--band-sage`
  are section grounds on content pages: a band marks a real boundary, and
  two adjacent sections never share one. `--prairie` is a fill behind
  `--text-on-prairie`, for a page's one primary call to action.
  `--prairie-line`, `--sage-line` and `--rust-line` are for eyebrows, ticks
  and icons. None is ever a legend or a category: anything with a legend
  takes `MCO.palette` (§6). In high contrast every band is black, so a band
  never carries meaning on its own.

**Type & spacing scale** (0.9.0). Font sizes come from `--fs-2xs` … `--fs-2xl`
(0.55 → 2rem: subtitle, meta, captions, buttons, prose, titles, stat readouts,
hero numbers), line heights from `--lh-tight` / `--lh-body`, weights from
`--fw-regular` … `--fw-bold`, and padding and gaps from `--space-1` …
`--space-7` (0.25 → 2rem, with `--space-2` = 0.4rem, the house rhythm). New app
CSS uses them instead of literal rems. They are theme-invariant, so they live
in `:root` only. The kit's own rules adopt them in a later MAJOR (not 1.0.0, which was kept to the phone layout).

**Theming.** Three themes: `dark` (default), `light`, `high-contrast`, switched
by `data-theme` on `<html>`. The high-contrast theme is a first-class citizen
(promoted from the drought dashboard): pure-black surfaces, brightened accent,
`--text-on-accent` flips to black. Any new token must be defined in **all
three** blocks — CI enforces parity.

A visitor with no `?theme=` and no saved choice gets the OS preference,
unless the page sets **`data-theme-default`** on `<html>` (0.19.0), which
the anti-flash snippet reads first. Use it for a site that should open in
one theme whatever the OS says (climate.umt.edu's content pages open light,
website D29); a map tool keeps the OS default. The toggle and `?theme=`
still win, and `mco-theme` stays shared. Compare URL writes against
`MCO.defaultTheme()`.

**Theme islands** (0.18.0). `data-theme` on any element below `<html>` gives
that subtree one theme's tokens, whatever the page theme, plus its
`--text-primary` as `color` and a matching `color-scheme`. Use one only for a
surface that has to keep one theme: a photo hero under a dark scrim, a map
or an export preview. It is not a second theme switch, and nothing writes it
but the app's markup. The island's contrast is its own theme's against its
own surfaces, so it paints its own background (`--bg-deep`, a scrim from it,
or a photo under a scrim that clears 4.5:1). Three things still follow the
page, not the island: descendant selectors written against the root
(`[data-theme="light"] .x`, including the `.mco-wordmark` pair — inline
`mco-wordmark.svg` inside an island), `MCO.getTheme()` and
`mco:themechange`, and so the basemap style and palette spans an app picks
from them.

---

## 3. Layout, chrome & responsive

**Navbar** (`.mco-navbar`): glass bar, 52 px min-height, brand-gradient
underline via `::after`. Order: logo → divider → brand → `.controls` →
`.nav-meta` (right-aligned). Buttons are `.nav-btn` (34 px, `.icon-only`
variant), segmented groups `.seg-btns > .seg-btn`, info button `.mco-btn-info`.
**One primary action per view** is `.nav-btn.is-primary` (0.8.0): a filled
`--accent` with `--text-on-accent`. Never hand-roll `color: #fff` on the
accent, which is 2.2:1 in high contrast.

**One control height in the bar** (0.21.0). Inside `.mco-navbar` and its
nav drawer, every control stands `--control-h`: 34 px, and 40 px under
`(hover: none)`. That covers `.nav-btn` (steppers included), `.seg-btn`,
`.mco-chip` and `.mco-search-input`. Before 0.21.0 they were 34, 30, 28 and
32 px, so a bar that mixed them read as four sizes. An app's own control in
the bar (a `<select>`, a date input) takes `height: var(--control-h)` too.
Outside the bar, chips, segmented buttons and legend rows keep their own,
smaller sizes. The bar stays 52 px min-height.

**The website's section links are the second exception** (decided
2026-10-24, website decision D21). `climate.umt.edu` is a long-form public
site that sits above the kit (its `docs/VISUAL-SYSTEM.md`), not an
instrument tool, so its header section links are plain 15 px text, not
`.nav-btn` pills: no border, background or radius. The current page is
marked by a 2 px `--accent-line` bottom border plus `aria-current="page"`,
and a link underlines on hover. Search, theme and menu stay kit buttons.
It lives in the website as a `kit-override`, not in the kit. The tools keep
`.nav-btn`.

**Long-scrolling pages** add `.is-sticky` (0.10.0): the bar sticks at the
top on `--z-chrome-top`, clears the notch, and the kit publishes its height
as `--chrome-h` so `scroll-padding-top` keeps anchors and focus out from under
it. A sticky bar costs height on every screen of the page, so on compact it
must stay **one row** (≤ 64 px): put the view tabs and the overflow controls
in an `MCO.initDrawer` drawer, or shed labels to icon-only buttons, rather
than letting the bar wrap. Two rows (the dashboard's 92 px at 390 px) is 11%
of a phone screen, permanently. Full-viewport map apps keep the in-flow bar,
and on a phone it is one row too (the compact drawer, below).

The lockup is 12 px title / 11 px subtitle (0.10.0). Don't shrink it to buy
a row: shed controls into a drawer or the rail instead.

**One interface at every width** (Kyle, 2026-11-12: "consistency across
interfaces is important to me"). Only size and docking change between a
phone, a tablet and a desktop; the controls, their labels, their order and
the station panel's header do not. This table is the reference every app
and every kit change is checked against (`tools/verify/family-audit.mjs`
asserts the drawer and panel rows across 390, 768 and 1440):

| Pattern | Phone (compact) | Tablet | Desktop |
|---|---|---|---|
| Bar | Always folded: badge, hot controls, search, help, ☰ right; the other bar tools too when they fit. Short landscape: the same bar on its side, a rail at the right edge, help in it | Folded when it won't fit, same folded layout | Full bar |
| Help | In the bar, or in the rail | In the bar | In the bar |
| Time controls | Bottom control bar (portrait); the foot of the rail (landscape) | Bottom control bar wherever the bar folds | In the full bar |
| ☰ drawer | Right, under the bar (beside the rail in landscape); focus on the drawer, not search. Bar tools that left the bar are its top row | Same | n/a |
| Station panel | Full height under the bar, map hidden, bar live | Side-docked at the end edge, map live | Same as tablet |
| Panel header | Title + 44 px close button, top right; no grip | Identical | Identical |
| Legend | A "Legend" group in the ☰ drawer, a Legend button on the map | Floating panel | Floating panel |
| Dashboard picker | Full height under the bar | Left drawer | Inline left drawer |
| Picker internals | Search pinned above a scrolling list; bar live | Identical | Identical |
| Keyboard handling | `MCO.keyboard` on | On (iPad keyboard) | On (no-op without a keyboard) |
| ← / → | Step the date (`MCO.initStepper` `arrowKeys`) | Same | Same |

The phone rule is the compact rule, `width ≤ 640px or height ≤ 560px`, for
every app, so a short, wide desktop window gets the phone layout. Accepted
exceptions: photos keeps a direction `<select>` on desktop where phones
get the cycle button; the dashboard's Download, dates and About sheets, and
its picker opening from the left, where its trigger sits.

**Glass panels** (`.mco-panel`): floating surfaces over the map (legend,
filters). Head + collapsible body; wire with `MCO.initCollapsible`.
**Legibility never depends on the blur** (0.10.0): `--glass` is near-opaque
(0.92 dark, 0.94 light, 0.96 high contrast) and `backdrop-filter` only
softens what shows through. Engines and modes that drop the blur get the
bare fill, and `prefers-reduced-transparency: reduce` makes every glass
surface solid `--bg-surface`. An app-local glass surface follows the same
rule: never a translucent fill that is only readable when blurred.

**Z-index ladder**: add to a tier, never invent a number. Tiers (from
`--z-map-ctrl: 2` to `--z-toast: 400`) are documented in the CSS. MapLibre's
vendor controls are z-index 2; map popups ship with none — anything above the
controls must use a tier.

**Breakpoint ladder** — layout in real `@media` rules, behavior via
`MCO.viewport`:

| Width | What sheds |
|---|---|
| ≤ 1400px | button/control text labels (`.btn-label`, `.control-label`) — the buttons then square to 34px (40px on touch) so they match `.icon-only` neighbours; `.mco-btn-info` keeps its circle; the word "Updated" in `.refresh-status` (visually; the time stays, 0.21.0) |
| ≤ 1060px | chrome padding and gaps tighten |
| ≤ 750px | the whole brand lockup — title, subtitle, and divider; the logo badge remains |
| ≤ 640px | `.refresh-status`; a navbar search field collapses to a disclosure (`.mco-search-collapse` + `MCO.initSearchCollapse`) and reopens as an overlay bar; **compact mode** begins |
| compact, not short landscape — and any width where the bar would wrap (0.21.1) | opt-in **compact drawer** (`.mco-navbar[data-rail="compact"]`, 0.21.0): one row, logo · hot controls · search · bar tools · ☰; the rest in a right drawer; the time controls in the **bottom control bar** (1.0.0) |
| height ≤ 560px, landscape | opt-in **rail** (`.mco-navbar[data-rail]`, 0.10.0): the bar becomes a 56px column at the **right** edge (1.0.0; the left until then): badge, ☰, search, help, time controls; also compact |

Because `.btn-label` sheds below 1400 px, **any button that relies on it for
its name must carry a permanent `aria-label`** — otherwise the button becomes
nameless at laptop widths (the kit's axe audit fails exactly this).

`.control-label` is different: it is normally a `<label for>` naming a real
control, so the kit hides it **visually** below 1400 px rather than removing it.
`display: none` would strip the name from the input it labels — mesonet-photos
shipped exactly that, with a nameless date input and time select at every width
below 1400 px, until v0.5.1. **Run axe at a narrow viewport, not just at desktop:**
a shed label is invisible to a 1440 px-only audit.

The brand collapse at ≤750 px is the rule for map tools (0.21.0). A
full-viewport map tool's phone bar is one row (the compact drawer, below),
so it no longer opts out of the collapse to keep its branding by wrapping;
the brand moves into the drawer instead. The earlier opt-out (restoring the
lockup and the divider at ≤750 px, mesonet-status's old override) is retired
for map tools. The website and the station dashboard are not map tools and
keep their recorded exceptions (the website's in §1 and above; the
dashboard's in CONSUMERS.md).

The lockup is *visually* hidden, not removed, so the brand title may be the
page's `<h1>` (status does this; good for document outline) as long as it
carries `.brand-title` — the outline survives the mobile collapse, and screen
readers keep the app name at every width. Panel collapse (`.mco-panel-body` + `MCO.initCollapsible`)
animates by default and then removes collapsed content from the tab order.

**Compact** is `(max-width: 640px), (max-height: 560px)` — note the height
clause: a short landscape phone is compact too. This string exists in exactly
two places (CSS §6 comment and `MCO.viewport.COMPACT_MQ`) and they must stay in
sync. Compact drives JS decisions: the full-height station panel instead of an
anchored popup, panel auto-collapse, the legend and the bar's controls
moving into the ☰ drawer.

**First-paint hold** (0.9.0). The anti-flash snippet adds `html.mco-booting`.
Until the app calls `MCO.ready()`, `[data-hold]` elements keep their layout
but don't paint, and `[data-skeleton]` placeholders show. The snippet's own
3 s timeout lifts the hold regardless. Hold the parts that would otherwise
flash a wrong state (a default view before URL state is applied). Never hold
`<main>`, the skip link, or a loading message.

**Which overlay is which** (0.9.0). Every non-dialog overlay is built on
`MCO.overlay`, so the family shares one focus rule and one Esc order:

| Surface | Kit | Modal? | Esc order |
|---|---|---|---|
| Info, gallery, lightbox | native `<dialog>` + `MCO.initInfoModal` | yes (top layer) | always first |
| Flyout: search list, menu | `MCO.initSearchBox` | no | 2 |
| Station panel on compact (full height, 1.0.0) | `MCO.initSheet` | yes: rest of page inert, the bar and the control bar live | 3 |
| Off-canvas drawer | `MCO.initDrawer` (`.mco-drawer`) | yes on compact: rest inert | 4 |
| Nav drawer (rail, compact drawer) | `MCO.initNavRail` (`.mco-nav-drawer`) | yes: rest inert, ☰ (and the rail, the control bar) live | 4 |
| Station panel end-docked (above compact); **station detail at every width** | `MCO.initSheet` | no; the map stays usable | 5 |
| Map popup, non-station features only (a reservation, a county) | `MCO.map.popupContent` | no | 6 |
| Cursor tooltip | `MCO.map.initCursorTooltip` | decoration (`aria-hidden`) | n/a |

Open moves focus in, and close returns it to the opener (or `#main` if the
opener is gone). A drawer is a labelled `<aside>`, not `role=dialog`: while
modal-open it makes everything else `inert`, so no focus trap is needed. Inert
roots are reference-counted, and live regions and the toast are never inerted.
Single-key shortcuts check `MCO.overlay.isBlocking()` and stand down.

**Station detail is `MCO.initSheet` at every width** (0.21.0): end-docked
above compact, a full-height panel under the bar on compact (1.0.0). A
station never opens an anchored
popup; popups remain for non-station features. **`?station=` always opens
the sheet via `MCO.map.flyToAndOpen`, and Back closes it** (push on the first
open from a no-detail state, replace while it stays open; §4).

**Mobile patterns** (kit components since 0.9.0, after mesonet-explorer):
- Off-canvas drawer: `.mco-drawer` + `MCO.initDrawer({modal: 'compact'})`,
  off-canvas with `.mco-scrim` on compact and a docked column above it.
- **The station panel** (`.mco-sheet` + `MCO.initSheet`; one state from
  1.0.0, Kyle 2026-11-12). Above compact it docks at the end edge, full
  height under the bar, and the map stays live beside it. **On compact it is
  a full-height panel under the bar**: from the bar's bottom (the top, beside
  the rail) to the bottom of the screen or the top of the bottom control
  bar, the whole width left of the rail. No peek, no drag, no grip. The bar
  and the control bar stay live (search in the bar swaps the station without
  closing), and everything else is inert, even when the app passes its own
  `inertRoots`. Picking another marker takes one tap on the close button
  first, which Kyle accepted. **The header is the same at every width**: the
  title, then a visible 44 px `[data-close-sheet]` button at the top right
  (the kit styles it and warns in the console when it is missing). It
  publishes `--sheet-end` end-docked and keeps `--sheet-h` at 0, so autolift
  never pushes a toast up under it. `open('peek')` and `setState('peek')`
  are deprecated aliases for open until 2.0; `state()` is `'full'` or
  `'closed'`.
- **The bottom control bar** (`.mco-controlbar`, 1.0.0): the time controls
  of a map tool on a phone (a date stepper; photos' direction), and nothing
  else (Kyle: "time controls only"). The app owns the markup, a direct child
  of `<body>`; the kit docks it at the bottom wherever the bar is folded,
  clear of the home indicator, at the foot of the rail in short landscape,
  and hides it above that and while a keyboard is up. It publishes
  `--tabbar-h`, which the toast, MapLibre's bottom corners, `[data-autolift]`
  panels, the ☰ drawer and the station panel clear, and it turns on
  `html.mco-autolift`. It stays live under the station panel and beside an
  open drawer, as the top bar does. Status, maintenance and UMRB have no
  time controls and no control bar. **In the rail it never covers the top
  group** (badge, ☰, search): short of room its readouts go first, then it
  scrolls in its own area with shadows at the scrolled edges, so no app
  hand-tunes it. Write a readout in parts (`<span>`s) and it breaks between
  them, never inside one. The end-docked panel stops above it too.
- **Autolift** (`html.mco-autolift`, opt-in, on wherever there is a control
  bar): the toast and MapLibre's bottom corners clear `--sheet-h +
  --tabbar-h`. **An app panel that shares a bottom corner (a legend) takes
  `data-autolift`** (0.13.0) and lifts with it; otherwise the corner's
  attribution rides up over the panel. Before turning on `mco-autolift`,
  mark every bottom-docked panel. The lift stops 8px below the top of the
  element's container (0.13.1) or, from 1.0.0, below a MapLibre control
  group above it on the same side (zoom over the attribution), so no app
  needs its own cap.
- **Legends on a phone go in the drawer** (1.0.0, `MCO.initLegendDrawer`):
  on compact the floating `.mco-panel` moves into a "Legend" group at the
  end of the ☰ drawer, as mesonet-explorer's does, and a small "Legend"
  button takes its corner on the map, opening the drawer at that group. The
  button keeps clear of the map's bottom-corner controls (the attribution,
  a scale) as they appear and wrap, so no app positions it.
- **A dialog opened from inside a drawer or panel works** (1.0.0): while a
  modal `<dialog>` is open the overlay lifts its inert roots around it, and
  focus returns into the drawer when it closes. Don't close the drawer
  first just to open a dialog.
  Above compact it floats as before, under the 0.21.2 height cap.
- **`MCO.keyboard`** (1.0.0, after mesonet-dashboard): started by
  `MCO.ready()`, it publishes `--kb-inset`, `--vv-h` and `.kb-open` from the
  visual viewport (a change under 80 px is browser chrome, not a keyboard).
  Under `.kb-open` the ☰ drawer and drawers stop above the keyboard, a search
  list keeps to the room above it, the station panel's body pads for it and
  the control bar hides. **While someone types the bar does not flip** (K7):
  a text field in use on a touch screen, or a keyboard up, holds the folded
  bar where a resize would make it the rail (`html.mco-bar-hold`), and a mode
  change never closes a drawer under the field. The hold lifts when typing
  ends, and the fold is measured again.
- Full-viewport apps use `100dvh` (never `100vh`) and `overflow: hidden` on body.
- **Phone text fields are 16 px** (0.21.2): the kit sets it on touch ∧
  compact, because iOS zooms into a smaller field on focus. Tablets and
  desktops keep the app's own size, so a full bar doesn't fold on them.
  Don't shrink a field back under 16 px on a phone.
- **`viewport-fit=cover` is required** for the safe-area insets in the kit CSS
  to be live — without the meta, `env()` silently resolves to 0 (two apps
  shipped exactly this bug). Use `max(1rem, env(safe-area-inset-top|bottom))`
  padding on edge-hugging chrome, and `var(--safe-l)` / `var(--safe-r)` for
  the sides: iOS reports both side insets in landscape, and the kit zeroes the
  one away from the camera.
- Segmented button groups that don't fit under 1060 px get a `<select>`
  fallback via `MCO.initSegmentedFallback` (0.9.0; the photo explorer
  pattern). Single-choice groups are `.seg-btns.is-radio` radio fieldsets,
  which give arrow keys and one Tab stop for free. **Breakpoints come from the
  ladder only.** A bar that needs 1200 or 1280 sheds at a ladder rung, never
  at its own number.
  - **When one row can't fit at 1060, shed at 1400** (decided 2026-10-09):
    segmented → select, search narrowed, and `.refresh-status` down to its
    dot and time (the kit drops the word "Updated" visually there, 0.21.0;
    §4 *Freshness stamp*). The sheds run first; a compact bar that still
    would not fit one row folds to the ☰ bar at that width (0.21.1, *The
    one-row bar* below), so no width ever shows two rows.
  - **Focus across the fallback** works only if the kit's `[hidden]` is what
    hides the losing side. An app rule that also hides the wrapper at that
    breakpoint makes Chromium drop focus before the kit can move it.

  **Short labels must be contained in the accessible name** (WCAG
  2.5.3): "Now" can't be the visible label of a button named "Latest", and
  "NS" can't stand for "North Sky" unless the name starts with it.
  **No ARIA tablists:** every in-family "tab" so far is either navigation
  (links + `aria-current`) or a single choice (radio segmented).
- **Search is `MCO.initSearchBox`** (0.8.0) on `.mco-search`: the APG
  combobox with `aria-activedescendant`, a disabled `role=option` for “No
  matches”, polite result counts, and Esc that closes, then clears, then passes
  through (stopping propagation, so the next layer out only closes on a later
  press). Ranking is the dashboard's model (`MCO.searchModel`). Accent- and
  typo-tolerant, so “bozman” finds Bozeman. Five hand-rolled copies retire
  with it. Items may carry a `section` and `queryOnly` (0.16.0): with more
  than one section matching, each is headed, and `sectionLimits` caps one.
  `MCO.places.initPlaceSearch` is this box with places added (§4).
- A navbar **search field collapses to a disclosure** at compact widths (≤640 px)
  rather than being hidden: `MCO.initSearchCollapse` moves focus into the field on open and
  back to the button on close, and the app keeps control of Esc precedence and
  of its own `/` shortcut. Hiding search outright strands the only keyboard
  route to a named feature — don't.
- **A control-dense bar still wraps on a phone even with search collapsed.**
  For a full-viewport map tool the answer is the **compact drawer** below
  (0.21.0): the bar stays one row and `.controls` move into a right drawer.
  An app-specific drawer (`MCO.initDrawer`) remains the answer for panels
  that are not the bar's own controls.

  mesonet-explorer is the working reference for the *pattern*. A scrim that
  should dim the map but not the navbar above it is
  `<div class="mco-scrim" data-scope="container" aria-hidden="true">` inside
  the positioned map frame (0.8.0). It replaces explorer's hand-rolled
  `absolute` `#sidebar-scrim`; the dashboard's compact drawer was the second
  consumer that brought the option into the kit. The default stays
  viewport-`fixed`.

**Short landscape: the rail at the right edge** (0.10.0; right edge 1.0.0,
Kyle 2026-11-12: "Right rail"). A landscape phone (≈ 750×342) has width to
spare and no height, and Montana's ≈ 1.75:1 fit is height-limited. Every
pixel of a wrapped two-row bar costs map: photo-explorer's was 100 px, 30%
of the screen. Map apps opt in with `data-rail` on `.mco-navbar`: at
`MCO.viewport.RAIL_MQ` (the landscape half of the compact query) the bar is
**the whole bar turned on its side**, a fixed 56 px column at the right
edge, clear of the right safe area, and the body is padded clear of it.
- **Top to bottom:** the logo badge, ☰, the search button, `.mco-rail`'s
  hot controls, the help button (*Bar tools*, below), then the time
  controls in the `.mco-controlbar`, which sits at the foot of the column.
  Every rail button is 44 px on touch.
- **Everything else** sits in `.mco-nav-drawer`, which opens **from the
  right, beside the rail**. It is `display: contents` outside rail mode, so
  the normal bar is unchanged.
- **Zoom is in the map's TOP-LEFT corner, in every app, at every width**
  (Kyle, 2026-11-13: "I don't like how they sit right next to the rail";
  this reverses the 12 Nov top-right ruling). It is on the map in both
  orientations, never in the rail (Kyle: it would read as the time
  steppers), padded for the left safe area where a landscape notch sits.
  It stays at all: WCAG 2.1 SC 2.5.1 needs a single-pointer alternative to
  pinch, and fullscreen lives there. The map's right-hand corner (the
  attribution) sits just left of the rail, which already covers the right
  safe area, so it doesn't pad for it again.
- **`--rail-inset`** is what the rail covers, a **right-hand** inset (it was
  the left until 1.0.0): the end-side `.mco-drawer`, the station panel and
  the toast's centre read it. It is unset, so 0, outside rail mode.
- **`MCO.initNavRail`** wires the drawer with the drawer contract: focus in
  on open, the rest of the page inert (the rail and the control bar stay
  live), Esc, the scrim or the toggle to close, and focus back to the
  toggle. `isRail()` and `RAIL_MQ` are real APIs, not shims.
- **The app owns three hand-offs.** `/` checks `rail.isRail()` before
  `isCollapsed()` and opens the drawer on the search field. Choosing a
  search result closes it with `{restoreFocus: false}`. A drawer button that
  opens a dialog can leave the drawer open, because the dialog wins Esc and
  returns focus inside it.
- **Don't hide a drawer with `visibility`.** A child with its own transition
  flips a frame late, and `focus()` in the same task silently fails. The kit
  uses `display: none` plus `@starting-style`.
- **The rail never takes over under a typing thumb** (K7, 1.0.0): see
  `MCO.keyboard` above.

**The one-row bar** (0.21.0; every width from 0.21.1). A full-viewport map
tool's bar is **one row, ≤ 64 px, at every width** (Kyle, 2026-11-04): the
rail (a column) at short landscape, and the compact bar wherever the full
bar would wrap. It never wraps to a second row. The opt-in is `data-rail="compact"`
on `.mco-navbar`, which keeps the rail and adds the drawer. Plain
`data-rail` still means the rail alone.
- **Fold-to-fit** (0.21.1). The compact layout applies on portrait compact
  (a CSS query, so first paint is right) and, through `.is-folded`, at any
  width where the bar measured unfolded is taller than 64 px. Core sets it
  for every compact bar at load and keeps it live across resizes, font
  loads, the bar's own size changes and changes inside it (0.21.2), and
  `'mco:fold'` fires on a change.
  So a tablet, or a desktop window too narrow for the app's controls, gets
  the ☰ bar rather than a second row. **Apps write no row swaps**
  (`order` / `flex-basis` at 1060 or 1400): the sheds still apply first, so
  the bar folds only when they are not enough. **Once folded, it stays
  folded at every narrower width**: at 750 px and under, where the brand
  collapses, the bar also folds if it would wrap at 751 px with the brand
  showing. It unfolds again when the window is wide enough for the full bar.
- **The row, left to right:** the logo badge (it always holds the left
  edge), the rest of `.mco-rail` (one hot control at most: a mode or variable
  select; the time controls go in the bottom control bar, 1.0.0),
  `.mco-search-toggle` (the last child of `.mco-rail`), and ☰ (the first
  child of `.mco-rail`, moved to the right edge). The search button shows
  wherever the bar folds, at any width (0.21.2), and in the rail (1.0.0).
  The same `.mco-rail` children make the column at short landscape.
- **Bar tools** (`.mco-bar-tools`, opt-in). The page's own single buttons
  (theme, share, export, help) go in one group, the bar's last child, after
  `.mco-nav-drawer`. Keep `.nav-meta` in the drawer, even empty: it holds
  the right edge. In the bar the tools are icon-only at every width,
  between search and ☰. Each has a `.btn-label` word that is part of its
  accessible name. **The help button is named "Help"**, and its word is
  "Help" (Kyle, 2026-11-16). The row shows the word the app wrote; a button
  with no `.btn-label` shows its icon alone. The fold then runs in steps,
  each one measured:
  1. The full bar would wrap: it folds, and the tools stay in the bar.
  2. The tools do not fit: all but help move together to the top of the
     drawer, as one centred row named "Page tools", icon over word.
  3. Help joins them only when badge, hot controls, search, help and ☰
     will not fit one row.

  In the rail, help is in the column and the rest are in the drawer.
  **Help stays in the bar in every layout that has room for it.** The kit
  moves the buttons themselves, so Tab order matches the screen and
  listeners stay. The bar carries `data-tools` (`bar`, `help` or `drawer`)
  and fires `'mco:tools'` when it changes. A bar without the group is
  unchanged. This revises the 12 Nov 2026 phone bar of badge, search, ☰.
- **Everything in `.mco-nav-drawer`** (brand, `.controls`, `.nav-meta`)
  opens as a right drawer under the bar, from ☰. The kit undoes the bar's sheds
  there, so the lockup, button labels, the "Updated" word and
  `.refresh-status` (hidden in the bar ≤ 640 px) all show.
- **`MCO.initNavRail`** runs both modes on one contract. While the drawer is
  open, the page and the rest of the bar are inert, and only ☰ stays live.
  Esc, the scrim or ☰ close it, and focus returns to the button that opened
  it. ☰ focuses the drawer itself, never its first field (0.21.2): a
  focused field raises a phone keyboard over the drawer. `isDrawerMode()`
  tells the app which mode it is in, and `open()` works in both.
- **Search:** pass `search: {toggle, input}`. The bar's search button then
  opens the drawer on the field. Don't also give that button to
  `MCO.initSearchCollapse`, because a compact bar never shows the overlay
  field. The `/` shortcut checks `rail.isRail() || rail.isDrawerMode()` and
  calls `rail.open(input)`.
- **Hot controls** are actions the visitor repeats on the map. Time controls
  (a date stepper, photos' direction) go in the **bottom control bar**
  (1.0.0), which is the rail's foot in landscape; the top bar keeps at most
  a mode or variable select. They are at full control height
  (`--control-h`, 44 px in the control bar and the rail on touch), and they
  also exist in the drawer or the desktop bar, because `.mco-rail` and the
  control bar are hidden above compact.
- **← / → step the date** (1.0.0, Kyle 2026-11-13) on every date stepper:
  `MCO.initStepper({…, arrowKeys: true, unit: 'day'})`. One stepper takes
  the keys: the finest-grained one showing (an hour stepper beside a day
  stepper), so an app whose arrows should drive the day leaves `arrowKeys`
  off its hour stepper. Fields, keyboard-reached radio groups, sliders,
  listboxes, tablists, menus, grids, open dialogs and blocking overlays keep
  their arrows; on the map the arrows step only when a pointer gave it
  focus (Tab-reached focus pans); modifiers are ignored; `canStep` is
  respected; `?kbd=off` turns them off with the `/` shortcut. The buttons
  carry `aria-keyshortcuts`, and the info modal says so.

The website and the station dashboard are not full-viewport map tools and
keep their own recorded bar exceptions.

**Navbar gap.** Tighten `.mco-navbar` spacing through its `--nav-gap` custom
property, never `gap` directly: the brand lockup's divider margin is derived
from it (`calc(0.4rem - var(--nav-gap))`), so setting `gap` alone desynchronises
them and squeezes logo/divider/title together. That was a real bug at ≤1060 px,
fixed in v0.5.0.

---

## 4. Interaction conventions

**URL is the primary state.** Read once at boot with precedence
**URL param > localStorage > default**, validating every value against a
whitelist (helpers: `MCO.getParamLower`, `MCO.splitTokens`). Mirror state back
on every mutation and on map `moveend`. Share buttons copy `location.href`, so
the URL must already be the complete view.

**Replace vs push** (0.8.0):
- **`MCO.replaceUrlState(params)`** is for *view adjustments*: camera,
  filters, theme, variable, date scrubbing.
- **`MCO.pushUrlState(params, {state})`** is for *drill-down*, where a user
  expects Back to undo it: opening a station detail or sheet, switching a
  top-level section, opening a shareable gallery item. Push only on the
  **first** step from a "no detail" state, and replace while the detail stays
  open. Pushing on every station click floods the history.
- **Back closes the detail.** It does not re-open the previous station's
  camera. A close button on a pushed detail calls `history.back()` (mark the
  entry with `{state: {mcoDetail: id}}` so it can tell), and
  `MCO.onUrlState(fn)` applies the result. On Back/Forward the app announces
  the restored view (“Station closed”, “Ag tab”, §5.1) and moves focus to the
  restored surface's heading, or to `#main`.
- Name app wrappers for what they do (`writeUrl`). Three apps called a
  `replaceUrlState` wrapper `pushState`, which is now a different thing.
- **Clean URLs:** an all-defaults view has no query string. Write the camera
  with `MCO.map.cameraParamsIfDefault(map)` (it returns `{}` at the default
  extent) and `theme` only when it differs from `MCO.defaultTheme()` (0.19.0;
  the same as `MCO.osTheme()` unless the page sets `data-theme-default`).
- Write the URL at most once per task. A hash that carries state (a tab) needs
  `{keepHash: true}` on both writers (a later MAJOR may make it the default;
  1.0.0 did not).
- `?kbd=off` is re-emitted by both writers and stays out of share links
  (§5.9).

**localStorage namespace.** `mco-theme` is deliberately shared org-wide on an
origin — a theme choice follows the user between apps. Everything else is
app-prefixed (`mco-<app>-*`). Persisted values are re-validated on read exactly
like URL params: another app, or last year's version of yours, may have written
them.

**Theme switching** re-styles the map (`map.setStyle(...)` wipes custom
sources/layers — re-add them in `map.once('style.load', …)`). Use
`MCO.initThemeToggle`; it maintains the icon swap and the button's
`aria-label`, which names the theme a press switches **to**. Prefer
`{cycle: true}` (0.10.0): dark → light → high contrast, so high contrast is
one press away instead of hidden behind `?theme=`. A cycling toggle passes an
`iconContrast` for the light state.

**Notices** (`MCO.notice`, `.mco-notice`, 0.8.0; over the map they keep
clear of both top corners' control columns, 1.0.0) for anything that must
persist or offer an action: a failed load with Retry, a data caveat, an
outage. `data-tone` is info, warning, danger or success, built on the status
tokens (§2), and the tone word is always visible text. Over a map, use
`place: 'over'` (`data-place="over"`), which sits on the `--z-map-notice` tier.
Never invent a `calc(var(--z-map-notice) + 1)`. `.mco-empty` is the same shell
for an empty state. `role=alert` semantics (an assertive announcement) are for
failures only. Dismissal keys are app-prefixed and session-scoped.

**Toasts** (`MCO.showToast`) for transient status, 2800 ms default (canonical —
three apps had drifted to 2200/2400/2800). Longer explicit per-call durations
for errors (e.g. 6000 ms) are fine; don't change the default. **Dialogs** are native `<dialog>`
via `MCO.initInfoModal`: backdrop click closes, focus returns to the opener.
First-visit info modals auto-open once, gated by an app-prefixed localStorage
key, **and never once the visitor has started using the page** (focus has
moved off `<body>`). An auto-open that lands after the map loads otherwise
yanks focus from someone already tabbing (WCAG 3.2.1/3.2.2). Use
`MCO.initInfoModal({…, intro: {key: 'mco-<app>-intro', skip}})` (0.21.0)
rather than a hand-rolled check. **Never over a deep link:** `skip` is true
when the URL names a view (a station, a date, a layer), because a visitor
who followed a shared link came for that view, and the app knows its own
params. The kit writes the seen flag as the dialog opens, not on close (umrb
wrote it on close, so a visitor who left without closing saw it every time).
It stands down when storage is unavailable, and it never opens over another
dialog or a blocking overlay. Pass `defer: true` and call `modal.intro()` to
run it later, after the map loads, under the same rules. Every open, from
the trigger or the intro, puts focus on the dialog's close button.

**Freshness stamp** (0.21.0). A view's "last updated" reads one way
everywhere: **"Updated 2:45 PM MST"** when it is today in Mountain time,
**"Updated Nov 2, 2:45 PM MST"** on any other day. Build it with
`MCO.formatUpdatedMT(ms)`, never by hand. The time is the **data's** time
(the newest observation in the feed). Use the fetch time only when the feed
carries none. In the bar it goes in `.refresh-status`, with the text span
filled by `MCO.formatUpdatedMT(ms, {into: span})`:
`<span class="refresh-word">Updated</span> <time datetime="…">2:45 PM MST</time>`.
At ≤ 1400 px the kit hides "Updated" visually, so the stamp shrinks to its
dot and time and screen readers still hear the whole phrase. No "as of",
"Last refresh", or "Data through" variants. **`?export=` convention**: a URL param that forces a theme and triggers
the app's export path — keeps branded-PNG generation headless-scriptable.

**One Mesonet origin.** Kyle, 2026-11-14: one place to change the host.
Every app declares one constant near the top of its main script:

```js
// The Mesonet host for the dashboard and the API. Change it here, and in the
// CSP and README.
const MESONET_ORIGIN = 'https://mesonet.climate.umt.edu';
```

Since the cutover (2026-12-15, kit 2.0.0) the host is `mesonet.climate.umt.edu`.
`mesonet2.climate.umt.edu` serves the same CloudFront distribution and keeps
working, but nothing new points at it.

- A station's dashboard link is `${MESONET_ORIGIN}/dash/?s=<id>`. No `/dash/next/`,
  no `/dash/<id>`.
- The API base is `${MESONET_ORIGIN}/api/v2`, or `/api` where the app already calls
  the unversioned routes. Its docs are `/api/v2/docs`.
- The host appears only on that line, in the CSP `connect-src` and under README
  `## Data`. Set links from script. A static `href` that must stay is listed in the PR.
- No hard-coded `/dash` or `/api` link on either host. The app's own canonical
  address is not a link to either and stays.
- Other hosts, such as data2, are not covered by this rule.
- CONSUMERS.md lists where each app keeps it. `tools/conformance.mjs` checks the constant.

**Station photos** (0.14.0; full history 0.15.0) come from `MCO.photos`, which reads the camera
schedule and manifests on data2. Rules every app inherits from it:
- **The schedule is data.** Slots, views and dates come from
  `schedule.json`. No app, page or sentence states the capture times.
- **The public sees North, East, South and West**, North by default, and
  the most recent capture when nothing else is asked for. The list is an
  allowlist in the kit. Snow, Pluvio, Solar and the snow stakes are staff
  views behind an explicit internal option, reached by URL and never
  persisted. PARK is the camera's rest position, never a view. The sky views
  (NS, SS) are retired history.
- **Before 2026-10-21 16:00 MDT, "N" was the pluviometer and "S" the snow
  stake.** Two public audiences follow from that (website DECISIONS D16):
  - **The website's photo hero keeps the kit's default.** It starts on
    2026-10-22 in every direction. Do not pass `since` or `fullHistory`.
    (If `since` alone ever widens it, the kit still never shows an old N or
    S as a public direction.)
  - **The tools that browse the archive** (the Photo Explorer, the Station
    Dashboard's photo tile) **pass `{fullHistory: true}`**: the whole public
    archive, all four directions, pre-cutover North and South included,
    exactly as those tools showed it before 0.14.0. It is still public:
    staff views stay behind `{internal: true}`.

  Every audience labels the old frames "North" and "South", as the files
  are named.
- **A move the visitor did not ask for is said in words**: a time that day
  never offered, a slot not in yet, a direction nobody shot. The kit
  returns the reason; the app announces or toasts it once, after stepping
  settles.
- **Directions follow the slot, unless the view leads** (1.3.0). By default
  only the views shot at the selected time are offered. A staff tool whose
  views keep different hours (the sky views are 9:00 only) may pass
  `allViews` to `initPhotoControls`: every view is offered at every time,
  and picking one moves the time to the nearest slot that day that shot
  it, said in words like any other move. Picking a time still wins over
  the view: one that did not shoot it falls back to North.
- Times are Mountain wall-clock times everywhere a person reads them;
  archive keys are UTC. Convert with `MCO.photos.toUtcMs` / `toWallClock`,
  never with the viewer's zone.

**Place search** (0.16.0) is `MCO.places`, on the kit's search box:
- **One field finds stations and places.** Stations list first; places
  (county, reservation, tribe, town, ZIP code) list under them only while
  typing, headed "Places", at most eight, so a station name still wins its
  own search and Enter never jumps to a town.
- **A place answers with stations.** A county lists the stations in it, a
  reservation the stations inside its boundary, anything else the five
  nearest. Every row shows its distance (`formatMiles`), and the count is
  announced in words ("5 stations near Bozeman").
- **Near me asks once, on a press.** Never request a position on load, on
  focus, or in a retry loop. A refusal or a failure is said in words beside
  the button, with a way forward (search by name); the button stays.
- **The gazetteer is the kit's.** Place names come from the Census file at
  the pinned tag, never typed into an app. Station counts in a list are
  data, like every count (website VOICE).

**The conditions line** (0.17.0) is `MCO.summary`, one sentence from the
NWS period, the latest wind, the 24 h peak gust and the precipitation
record ("Partly cloudy tonight, calm, no precipitation in 3 days."):
- **The words are the kit's.** An app never writes its own sky, wind or
  dry-spell phrases, and never edits the sentence after the kit returns
  it. The phrase rules follow the website's VOICE.md (lead with the
  measurement, plain verbs, no em-dash asides); a change to them is a kit
  change.
- **Leave out what is not known.** A part with no data drops out of the
  sentence; nothing known is `''`, and the app shows no line rather than a
  placeholder or an error string. No observation, no sentence.
- **Thresholds are US, display is the visitor's.** Calm is under 1 mph,
  "calm after gusts" needs 25 mph, a wet day 0.01 in, in either unit
  system; only the amounts print in mm or m/s.
- **Mountain time.** "Tonight" (18:00 to 05:59) and the precipitation day
  are Mountain wall clock, never the viewer's zone.
- **Announce it with the card, once.** The line is part of the station's
  readings, not a live region of its own.

---

## 5. Accessibility standards

These are mandates, not suggestions. Each has a working reference
implementation in the family; CI runs axe over the kit demo in all three
themes.

1. **Live region for canvas changes.** Anything a sighted user learns from the
   map/canvas re-render is announced through **`MCO.announce(text)`**, the
   page's one announcer (0.8.0). Don't hand-make an `#sr-announce`: the kit's
   regions exist from script load (a region created with its first message is
   often not read), clear before setting (so a repeat is re-read), and drop
   duplicates within 500 ms. **What must be announced:**
   - filter or count changes (“42 stations shown: HydroMet”)
   - a selection opened or closed (“Bozeman opened”, “Station closed”)
   - load failures (`{politeness: 'assertive'}`; the only assertive case)
   - tab, section or view changes, including Back/Forward (“Ag tab”)

   A toast is itself `role=status`. When the same words already went through
   `MCO.announce`, show the toast with `MCO.showToast(msg, ms, {announce:
   false})` or screen readers hear it twice.
2. **Hidden-table twin.** Every canvas/WebGL data layer has a hidden table
   rebuilt per render from the same features the canvas drew, with a caption,
   `scope`d headers, a row-header column and textual state (“no data”,
   “(stale)”). Build it with **`MCO.srTable`** (0.8.0). It puts `.sr-only` on a
   wrapping `div` (a `<table>` ignores `height: 1px`), uses textContent
   only, caps at 500 rows with a closing “…and N more” row, and rebuilds only
   when the rows change. `selectable: true` makes the twin the map's keyboard
   route: one Tab stop, arrows/Home/End, Enter selects, `aria-current` on the
   selection *(the dashboard's map twin)*. Give the canvas an `aria-label`
   ending “The data is in the table that follows.” Never wire the table to a
   live region: announcements say what changed (rule 1), and the table is
   what is there.
3. **Reduced motion, two layers.** The CSS blanket comes with the kit; JS
   camera moves and paced reveals gate on `MCO.reducedMotion()` — which is
   live, not a boot snapshot.
4. **One universal focus ring.** `:focus-visible` ships in the kit. Never
   write per-selector focus rules; a control added later would ship without one.
5. **Touch targets** ≥ 40 px (44 px for close buttons) under
   `@media (hover: none)` — kit components comply; match them in app CSS.
6. **Skip link** (`snippets/skip-link.html`) on every page; target container
   gets `id="main" tabindex="-1"`.
7. **`aria-pressed` is the styling source of truth** for toggles — CSS keys off
   `[aria-pressed="true"]`, so the accessible state can never drift from the
   visual state. Pair with swapped `aria-label`s where the action inverts.
   A tab that is a **link** to a view is not a toggle: it carries
   `aria-current="page"`, which `.nav-btn` styles the same way (0.10.0).
   **On/off filters and layers are chips** (0.21.0): every independent on/off
   filter or map layer is a `.mco-chip[aria-pressed]`, in the bar or out of
   it, so a pressed chip always means "this is showing". **Actions are
   `.nav-btn`**: share, export, step, open a panel. A single choice among
   several is a segmented group (`.seg-btns`, radio when it fits), not
   chips. A legend's own on/off list stays legend rows (next).
   **Legend rows** are `.mco-legend-row` buttons wired by
   `MCO.initLegendToggles` (0.8.0). "Off" dims the swatch and strikes the label
   through. **Never put opacity on the row**: parent opacity composites the
   label too, and no child rule can win it back. Three apps shipped a 2.7:1
   label that way, a 1.4.3 failure.
8. **Keyboard twin for every pointer gesture.** Double-click-to-isolate gets
   Shift+Enter; hover-only reads get a click/focus path. A hover tooltip over
   canvas is `aria-hidden` decoration — the same content must reach AT another
   way (rule 1 or 2).
9. **Single-character shortcuts require an opt-out** (WCAG 2.1.4): support
   `?kbd=off`, disclose it in the info modal, and re-emit it on pushState so a
   user who needs it doesn't re-add it every visit — but exclude it from shared
   links (it's the sharer's input preference, not part of the view).
   The kit's ← / → date stepping (`MCO.initStepper` `arrowKeys`, 1.0.0)
   honours the same `?kbd=off`, so one opt-out covers every key the page
   adds.
   *(mesonet-explorer)*
10. **Contrast comments.** Any color that can't be a token (map strokes over a
    basemap) carries a one-line comment naming the surface it was measured
    against and the WCAG criterion. *(mesonet-explorer `mutedStrokeColor()`)*
11. **Decorative elements are `aria-hidden`** — legend swatches, icon SVGs,
    dividers. The adjacent text carries the meaning.
12. **Dialogs**: `aria-labelledby`, Esc closes, focus restores to the opener
    (handled by `MCO.initInfoModal`).

---

## 6. Color & CVD policy

Brand tokens are for chrome. **Data always gets its own palette**, chosen under
these rules:

- **Approved ramps**: Crameri scientific colour maps (CVD-safe by
  construction; `batlow` is the default sequential) and the
  colorblind-safe ColorBrewer set (`RdBu`, `BrBG`, `YlGnBu`, `YlOrRd`,
  `Blues`, `PuRd`). **`Spectral` is banned** — it traverses red→green and is
  explicitly not colorblind-safe (it survives in one ramp picker as legacy;
  remove on migration).
- **Station and cell category colors stay app-local** (Kyle, 2026-11-04,
  after previewing the 0.21.0 sets on the live tools). Each map tool keeps
  its own category colors, orange and brown included, and the overlap with
  the tribal-lands fill is accepted. See *Station and cell categories* below.
- **Diverging ramps require a labeled midpoint** (freezing, 0, 50%). Cyclic
  ramps (`romaO`) only for cyclic quantities (wind direction), labeled N…S…N.
- **Color is never the sole channel** (WCAG 1.4.1). Redundancy options, in
  preference order: text labels in the legend, numeric readouts in
  tooltip/popup, shape (mesonet-explorer's filled/hollow dot forms survive
  grayscale entirely), position, live-region announcements.
- **Prefer lightness-monotonic sequential ramps** — they survive grayscale and
  every CVD type.

**`MCO.palette`** (`palette/mco-palette.js`, 0.9.0) holds the approved ramps,
ported from the dashboard's tested module (so its samples match the
dashboard's exactly):
- the ramps: batlow, roma, romaO, RdBu, BrBG, YlGnBu, YlOrRd, Blues, PuRd, and Tol
  bright/muted/high-contrast
- `sample()` / `colorAt()`, interpolated in OKLab
- `span(name, theme)`: the part of a sequential ramp whose every color
  clears 3:1 on that theme's `--bg-surface`, so it can draw lines, markers and
  bars. Diverging and cyclic ramps have no span. They are for fills, with the
  `midpoint` labelled.
- `categorical(n, theme)`, `contrast()`, and `isBanned('Spectral')`
- `toOklch(hex)` (0.21.0); `CATEGORY_SETS` / `categorySet(name, theme)`,
  `RESERVED_HUE` and `isReservedHue(hex)` are **deprecated** (0.21.1, below)

CI gates every span. **Roles stay app-local**: "air temperature is rose" is
domain knowledge. Each app keeps **one role registry**, with per-theme values
and a contrast test, as the dashboard's `roles.ts` does. The one cross-app
role set is the station networks,
`MCO.palette.NETWORK` / `network(name, theme)`.
**Station markers carry no network encoding** (Kyle, kit 0.21.0):
HydroMet and AgriMet draw the same, and the marker's fill is free for the
data value. Networks are filters (chips) and detail text (the sheet, the
tooltip, the sr-table twin), never a marker shape or ring. The palette's
per-network `shape` and marker `color` are deprecated with
`MCO.map.markerPaint` (kept working until 2.0); `label` is current.

**Station and cell categories** (0.21.1). They are app-local, like every
other role. 0.21.0 proposed shared named sets kept off the tribal fill's
orange/brown band. Kyle previewed them on the tools and kept the originals
(2026-11-04). So `CATEGORY_SETS`, `categorySet()`, `RESERVED_HUE` and
`isReservedHue()` are **deprecated**: they stay working until 2.0, and no
app adopts them. CI still measures them while they ship. The category rules
that do hold:

- **Category names stay printed.** Every legend row carries its label, and
  popups and sheets name the category in words: tone never stands alone
  (WCAG 1.4.1).
- **Each app's category colors live in its one role registry**, with per-theme
  values, never as hexes scattered through the code.
- `demo/palette-proposal.html` keeps the 0.21.0 proposal for the record.

Known issues in fielded palettes (fix on migration, tracked in CONSUMERS.md):
the status map's roma-sampled bins put its two semantic extremes at nearly the
same lightness (fresh teal L≈0.20 vs dead red L≈0.14, indistinguishable in
grayscale); the snowpack/drought USDM ramp is hue-only by design (D4 drought
and W4 wet are the same gray in print — always pair it with the D/W category
names in the legend, as the drought dashboard does), and its yellow/white
boundary needs an outline on light basemaps.

---

## 7. Maps

- **MapLibre GL 6.x is the house map library**, pinned + SRI'd from CDN
  (currently `6.11.2`; moved from 5.18.0 in kit 0.8.0 for the critical
  attribution-control XSS GHSA-jrc7-96c5-q579, fixed only in 6.4.1+). 6.x is
  ES-modules only, so pages no longer load it with `<script src>`:
  `MCO.map.loadMapLibre()` imports the pin and resolves with the namespace
  (also published as `window.maplibregl`), and the page's import map
  (`snippets/head.html`) carries the SRI hashes for the entry and shared
  chunks. **Known gap:** MapLibre re-imports the worker and shared chunks
  inside its web worker from a `blob:` URL, where no import map reaches, so
  those two fetches are pinned by the exact version in the URL (unpkg
  serves version paths immutably) but not by hash. It is the one place in the
  family where CDN code runs without SRI; revisit if MapLibre ships a way to
  pass integrity to its worker. WebGL2 is required (MapLibre 6 dropped
  WebGL1; the `Map` constructor throws `GPUInitializationError` without it).
  Leaflet pages adopt the theme/core layers now and migrate opportunistically;
  the kit will not ship Leaflet support.
- Basemaps: `MCO.map.cartoStyleUrl()` (CARTO Dark Matter / Positron — neutral,
  keyless, data stays the primary read). Other providers via
  `MCO.map.themedStyleUrl({dark, light})` — **API keys live in the consuming
  app, never in shared code**, and must be domain-restricted at the provider.
  CARTO's tiles are OSM data frozen for weeks per build, so OSM vandalism
  outlives its revert. `MCO.map.LABEL_CORRECTIONS` (applied by
  `watchBasemap`) rewrites a known-bad label exactly; add an entry and ship
  a patch when it happens.
- Controls: `MCO.map.addNavigation` (no compass — rotation is off in these
  apps; **top-left by default since 1.0.0**, `{position}` to choose another
  corner), `MCO.map.addFitControl` fused into the same group,
  `MCO.map.installZoomFloor` so the region always fills the viewport. Since
  0.8.0 the floor ignores chrome-only resizes (a phone URL bar) and takes
  `onBeforeSnap` for app policy ("not while a detail is open").
- **Basemap failure is handled, not hoped away** (0.8.0). Every map calls
  `MCO.map.watchBasemap(map)`. If the style 404s or hangs, the watch retries
  once after 5 s and then falls back to `MCO.map.blankStyle()`, a background in
  `--bg-deep`. That style does load, so `style.load` adds the data and
  boundaries and the map is useful without streets. A notice with Retry stays
  over the map. Start data loading from `style.load` (or from `load`, which
  the fallback also fires), never from a basemap-specific signal.
- **Popup, tooltip, sheet and table content is DOM-built** (0.8.0, M4). Use DOM
  APIs and `textContent`: `MCO.map.popupContent({title, subtitle, facts,
  actions})` with `popup.setDOMContent(…)`, `MCO.map.initCursorTooltip` for
  hover, `MCO.srTable` for the twin. `setHTML` and `innerHTML` take only
  static, author-written strings, never one with an API value in it, escaped
  or not. A URL from an API goes through `MCO.map.safeUrl(u)` (`https:` only)
  and is set as `img.src`/`a.href`, or as
  `` el.style.backgroundImage = `url(${JSON.stringify(u)})` ``. Never build it
  into a `style="…"` string: that is attribute and CSS injection (maint's
  `p.thumb`). The kit styles the popup shell from tokens on the `--z-detail`
  tier, so apps delete their local popup CSS.
- **Topography**: `MCO.map.addHillshade(map)` — live-shaded from the keyless
  AWS terrain DEM, `igor` method, themed paints (highlights carry the relief
  on dark; exaggeration 0.70 dark / 0.50 light / 0.80 high-contrast). Chosen
  2026-08 over Esri World Hillshade Dark and USGS 3DEP.
- **Map layer order** (the WebGL counterpart of the z-index ladder): basemap
  → hillshade → **basemap labels** → app boundaries → data. Full-coverage
  layers (hillshade, rasters, fills) insert beneath the basemap's first
  symbol layer — `addHillshade` does this by default;
  `MCO.map.firstSymbolLayerId(map)` exposes the hook for anything else.
  Thin boundary/data layers may sit above labels (family convention).
- Montana framing: `MCO.map.MT_FIT_BOUNDS` / `FIT_OPTS`. Overlays: the shared
  boundary GeoJSONs (`map/data/`) painted by `MCO.map.overlayPaints()` +
  `TRIBAL_LABEL_LAYOUT`; re-apply after every `setStyle`. Apps that draw the
  county layer must hide the CARTO basemap's own `boundary_county` layer
  (dashed, appears at z9 — pale orange on Positron) in `addCustomLayers()`:
  `map.setLayoutProperty('boundary_county', 'visibility', 'none')` — otherwise
  the map shows two county treatments above zoom 9.
- **Station markers** (0.21.0): **no network encoding.** Every station is
  `MCO.map.stationPaint({fill, radius, stroke, strokeWidth})`, one circle
  with a `--dot-stroke` edge; `fill` carries the data value. Networks are
  filter chips and detail text. `MCO.map.markerPaint(network)` (the 0.9.0
  filled / hollow / ring shapes) and `colocatedHaloPaint` are deprecated and
  keep working until 2.0. The selected station ring is
  `MCO.map.selectionPaint()` (`--selection-ring` read at paint time, never a
  literal). Keyboard focus is `MCO.map.focusPaint()` (`--accent-line`,
  distinct from selection). Add an invisible `MCO.map.hitPaint()` layer
  (≥ 22 px across) as the click/tap target.
- **Partner stations** (1.5.0): a map of HydroMet stations also shows
  `MCO.partnerStations()`, the four NDAWN stations that fill HydroMet cells.
  They are dots like any other and count as HydroMet. Their names say whose
  they are (`MCO.stationName`: "Froid (NDAWN)"). Their detail links out with
  `MCO.partnerLinks`, never to the dashboard or the API. The Mesonet has no
  data for them, so they stay out of every value, health state and count, and
  no request is made by their IDs.
- **Colocated stations** (0.21.0): stations at one site (lat/lon equal to 4
  decimals, ~11 m) are **one marker with a count badge and a spider**, through
  `MCO.map.colocation(map, {source, rank, visible, properties, anchorLayers,
  spiderLayers, onSelect})`. The anchor is the best-ranked visible member, so
  hiding a network resolves a pair to a plain dot. The badge
  (`colocation.badgeLayers`) is `--text-on-accent` on an `--accent` disc.
  Hover fans the members out around the anchor, with a 250 ms grace so the
  cursor can reach a foot. A click or tap on the anchor opens the spider and
  the anchor's sheet, so touch needs no hover. Esc closes the spider. The
  canvas spider is pointer-only: the keyboard path is the selectable sr-table
  twin and an "Also at this site" list in the sheet
  (`coloc.siblings(id)`). The app keeps its own source, properties, paints and
  sheet.
- **Fly, then open** (0.21.0): a `?station=` deep link, a search pick and an
  sr-table row all call `MCO.map.flyToAndOpen(map, {center, zoom,
  ensureVisible, open, signal})`. It re-enables a hidden network first, opens
  at once if the station is already in view at the zoom, and otherwise flies
  (jumps under reduced motion) and opens when the map is idle with the
  station in view, with a timeout so the detail always opens. Never open on
  the first `moveend`: it can fire before the camera arrives.
- **Charts** read chrome from `MCO.chartTokens()` and data colors from
  `MCO.palette`. They listen for `mco:themechange` (fired by `MCO.setTheme`)
  and dispose and re-init on it rather than `setOption`.
- The map container gets `role="application"` and an `aria-label`.
- Vendoring exception: `data.climate.umt.edu` resolves to a private IP on
  campus (Chrome LNA blocks public→private fetches) — vendor data files into
  the app repo when they must come from that host.

---

## 8. Process

- **Kit-first.** Style fixes land in mco-web-style, get a version, and flow to
  apps by tag bump — never patch a copy in one app. If an app needs something
  the kit doesn't have, it becomes a kit proposal when a second property wants
  it (**admission rule: ≥ 2 MCO properties**), and stays app-local until then.
- **SemVer + pinned URLs + SRI** (see README). Never `@latest`, never retag.
- **CI is the constitution**: token parity, contrast matrix, SRI freshness,
  HTML validity, axe (serious/critical = failure) — all must be green to merge.
- Canonical reconciliations of past drift (do not re-litigate): toast 2800 ms ·
  `NavigationControl({showCompass: false})` · `--text-dim: #8494ab` · theme
  buttons set `aria-label` · explorer token superset wins.
- Email flavor: use the token hexes inlined (no custom properties, no
  webfonts) — accent `#1a6faf` on white, `--accent-dk` `#114f80` for links.
  A full email template lands in a future minor.
