#!/usr/bin/env node
/* Unit tests for the partner stations in core/mco-core.js
   (MCO.partnerStations, isPartnerStation, stationName, partnerLinks).
   Zero dependencies: node:test + node:assert, with core and places loaded
   as classic scripts in a node:vm context over a stub DOM, as
   tools/check-places.mjs does.

     node tools/check-partners.mjs          # the suite (CI)
     node tools/check-partners.mjs --live   # also: every NDAWN link answers
                                            # 200 and names its station, and
                                            # no ID is in the live catalog */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = process.argv.includes('--live');
const read = (f) => readFileSync(join(root, f), 'utf8');

/* ── Load the kit into a sandbox ─────────────────────────────────────────── */

function el(tag) {
  return {
    tagName: String(tag).toUpperCase(), className: '', style: {}, dataset: {}, children: [],
    attributes: {}, textContent: '',
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; },
    removeAttribute(k) { delete this.attributes[k]; },
    appendChild(c) { this.children.push(c); return c; },
    append(...c) { this.children.push(...c); },
    addEventListener() {}, removeEventListener() {},
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    querySelector() { return null; }, querySelectorAll() { return []; },
  };
}
const sandbox = {
  console, setTimeout, clearTimeout, AbortSignal, Response, URLSearchParams, Map, Set, Promise,
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  location: { search: '', pathname: '/', hash: '', href: 'http://localhost/' },
  history: { state: null, replaceState() {}, pushState() {} },
  addEventListener() {}, removeEventListener() {},
  fetch: () => { throw new Error('fetch not stubbed'); },
};
sandbox.document = {
  documentElement: el('html'), body: el('body'), head: el('head'),
  createElement: el, addEventListener() {}, removeEventListener() {},
  querySelector() { return null; }, querySelectorAll() { return []; },
};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ['core/mco-core.js', 'places/mco-places.js']) vm.runInContext(read(f), sandbox, { filename: f });
const MCO = sandbox.MCO;
// Values cross a realm boundary; compare them as plain JSON.
const plain = (x) => JSON.parse(JSON.stringify(x));

/* ── Fixtures ────────────────────────────────────────────────────────────── */

const registry = JSON.parse(read('tools/fixtures/stations.json'));
const counties = JSON.parse(read('map/data/mt_counties_simple.geojson'));
const state = JSON.parse(read('map/data/mt_state_simple.geojson'));

function inRing(p, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function inGeom(p, g) {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  return polys.some((poly) => inRing(p, poly[0]) && !poly.slice(1).some((h) => inRing(p, h)));
}

/* ── The rows ────────────────────────────────────────────────────────────── */

const rows = plain(MCO.partnerStations());

test('four NDAWN stations, in the cells HydroMet Build assigns them', () => {
  assert.deepStrictEqual(
    rows.map((s) => [s.station, s.name, s.ace_grid, s.partner.id]),
    [['ndawn-dooley', 'Dooley', 'S-2', 101], ['ndawn-redstone', 'Redstone', 'R-2', 100],
     ['ndawn-dagmar', 'Dagmar', 'S-3', 99], ['ndawn-froid', 'Froid', 'S-4', 90]]);
});

test('rows are shaped like /stations/ rows and count as HydroMet', () => {
  for (const s of rows) {
    assert.equal(s.sub_network, 'HydroMet', s.station);
    assert.equal(s.status, 'active', s.station);
    assert.equal(typeof s.latitude, 'number', s.station);
    assert.equal(typeof s.longitude, 'number', s.station);
    assert.equal(typeof s.elevation, 'number', s.station);
    assert.match(s.date_installed, /^\d{4}-\d{2}-\d{2}$/, s.station);
    assert.match(s.station, /^ndawn-[a-z]+$/, s.station);
    assert.equal(s.partner.network, 'NDAWN');
    assert.equal(s.partner.homeUrl, 'https://ndawn.ndsu.nodak.edu/');
    assert.match(s.partner.stationUrl, /^https:\/\/ndawn\.ndsu\.nodak\.edu\/station-info\.html\?station=\d+$/);
    assert.match(s.partner.currentUrl, /^https:\/\/ndawn\.ndsu\.nodak\.edu\/current\/[a-z]+\.html$/);
  }
});

test('each point is in Montana and in the county its row names', () => {
  for (const s of rows) {
    const p = [s.longitude, s.latitude];
    assert.ok(state.features.some((f) => inGeom(p, f.geometry)), `${s.station} outside Montana`);
    const hits = counties.features.filter((f) => inGeom(p, f.geometry)).map((f) => f.properties.NAME);
    assert.deepStrictEqual(hits, [`${s.county} County`], s.station);
  }
});

test('no ID collides with a registry ID', () => {
  const ids = new Set(registry.map((s) => s.station));
  for (const s of rows) assert.ok(!ids.has(s.station), s.station);
  assert.equal(new Set(rows.map((s) => s.station)).size, rows.length);
});

test('every call returns new objects', () => {
  const a = MCO.partnerStations(), b = MCO.partnerStations();
  assert.notEqual(a, b);
  assert.notEqual(a[0], b[0]);
  assert.notEqual(a[0].partner, b[0].partner);
  a[0].name = 'changed';
  a[0].partner.id = -1;
  assert.equal(MCO.partnerStations()[0].name, 'Dooley');
  assert.equal(MCO.partnerStations()[0].partner.id, 101);
});

/* ── The helpers ─────────────────────────────────────────────────────────── */

const froid = rows.find((s) => s.station === 'ndawn-froid');
const bozeman = registry.find((s) => s.station === 'acebozem');

test('isPartnerStation', () => {
  assert.equal(MCO.isPartnerStation(froid), true);
  assert.equal(MCO.isPartnerStation(bozeman), false);
  assert.equal(MCO.isPartnerStation(null), false);
  assert.equal(MCO.isPartnerStation(undefined), false);
});

test('stationName says whose a partner station is', () => {
  assert.equal(MCO.stationName(froid), 'Froid (NDAWN)');
  assert.equal(MCO.stationName(bozeman), bozeman.name);
  assert.equal(MCO.stationName({ station: 'noname' }), 'noname');
  assert.equal(MCO.stationName(null), '');
});

test('partnerLinks gives the two NDAWN pages, or null for a Mesonet station', () => {
  assert.deepStrictEqual(plain(MCO.partnerLinks(froid)), [
    { label: 'Current conditions', href: 'https://ndawn.ndsu.nodak.edu/current/froid.html' },
    { label: 'NDAWN station page', href: 'https://ndawn.ndsu.nodak.edu/station-info.html?station=90' },
  ]);
  assert.equal(MCO.partnerLinks(bozeman), null);
  assert.equal(MCO.partnerLinks(null), null);
});

/* ── With MCO.places ─────────────────────────────────────────────────────── */

test('places finds them by county and by distance', () => {
  const all = registry.concat(MCO.partnerStations());
  const sheridan = { kind: 'county', name: 'Sheridan County', lat: 48.72, lon: -104.5 };
  const forSheridan = plain(MCO.places.stationsFor(sheridan, all));
  assert.equal(forSheridan.inside, true);
  const inSheridan = forSheridan.rows.map((r) => r.station);
  for (const id of ['ndawn-dooley', 'ndawn-redstone', 'ndawn-dagmar']) assert.ok(inSheridan.includes(id), id);
  const near = plain(MCO.places.nearest({ lat: 48.25794, lon: -104.49668 }, all, 1));
  assert.equal(near[0].station, 'ndawn-froid');
});

/* ── Live ────────────────────────────────────────────────────────────────── */

if (LIVE) {
  test('live: every NDAWN link answers 200 and names its station', async () => {
    for (const s of rows) {
      for (const url of [s.partner.stationUrl, s.partner.currentUrl]) {
        const r = await fetch(url, { headers: { 'user-agent': 'mco-web-style-check' } });
        const body = await r.text();
        assert.equal(r.status, 200, `INVALID ${r.status} ${url}`);
        assert.ok(body.length > 1000, `INVALID ${body.length}B ${url}`);
        assert.ok(body.includes(s.name), `INVALID: ${url} does not name ${s.name}`);
      }
    }
  });
  test('live: no ID is in the Mesonet station catalog', async () => {
    const r = await fetch('https://mesonet2.climate.umt.edu/api/v2/stations/?type=json');
    assert.equal(r.status, 200, `INVALID ${r.status}`);
    const cat = await r.json();
    assert.ok(Array.isArray(cat) && cat.length > 100, `INVALID catalog of ${cat.length}`);
    const ids = new Set(cat.map((s) => s.station));
    for (const s of rows) assert.ok(!ids.has(s.station), s.station);
  });
}
