/* ============================================================================
   mco-web-style · core/mco-core.js
   Framework-free shared utilities for Montana Climate Office web apps.

   Classic script (no ESM, no build, zero dependencies) — load it with a
   pinned, SRI-hashed <script> tag BEFORE your app script; everything lands
   on window.MCO. Canonical behaviors are documented in HOUSE-STYLE.md.

   Contents: constants · storage · strings · Mountain-time helpers · fetch ·
   reduced motion (live) · viewport (compact/touch) · keyboard · live-region
   plumbing · toast · theme · tokens from JS · page title, social meta,
   credit · UM affiliation · announcements · notice · hidden-table twin ·
   legend toggles · first-paint hold · overlay metrics · overlays (focus,
   inert, Esc) ·
   drawer · nav rail · bottom control bar · legend in the drawer · station
   panel (sheet) · loading · stepper · segmented fallback · info modal ·
   over-map panel height cap · collapsible panel · collapsible search ·
   search model · search combobox · partner stations · URL state.
   ========================================================================== */
(function () {
  'use strict';

  var MCO = window.MCO = window.MCO || {};
  MCO.versions = Object.assign(MCO.versions || {}, { core: '0.1.0' });

  /* ── Constants ─────────────────────────────────────────────────────────── */

  // Every MCO product reports in Mountain Time regardless of the viewer's zone.
  MCO.TZ = 'America/Denver';

  // Deliberately shared across MCO apps on the same origin: a theme choice in
  // one app follows the user into the others. App-private keys must be
  // app-prefixed ('mco-<app>-*') and re-validated on read like URL params —
  // another app (or an old version) may have written something unexpected.
  MCO.THEME_KEY = 'mco-theme';

  // The kit root this file was loaded from ("…/mco-web-style@X.Y.Z/"), so
  // kit assets (the UM mark) come from the same tag. Null when it cannot be
  // known (a module bundle, node:vm): pass {base} to MCO.affiliation then.
  MCO.KIT_BASE = (function () {
    var s = typeof document !== 'undefined' && document.currentScript && document.currentScript.src;
    var m = s && /^(.*\/)core\/mco-core\.js(?:[?#].*)?$/.exec(s);
    return m ? m[1] : null;
  })();

  /* ── Storage (throw-safe: Safari private mode, disabled storage, etc.) ─── */

  MCO.lsGet = function (key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  };
  MCO.lsSet = function (key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  };

  /* ── Strings ───────────────────────────────────────────────────────────── */

  MCO.escapeHTML = function (str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  MCO.escapeRe = function (str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };

  /* ── Mountain-time helpers ─────────────────────────────────────────────── */

  MCO.pad2 = function (n) { return String(n).padStart(2, '0'); };

  // Today's date in MT as 'YYYY-MM-DD' (en-CA locale gives ISO ordering).
  MCO.todayMT = function () {
    return new Date().toLocaleDateString('en-CA', { timeZone: MCO.TZ });
  };
  MCO.currentHourMT = function () {
    return parseInt(new Intl.DateTimeFormat('en-US',
      { timeZone: MCO.TZ, hour: 'numeric', hourCycle: 'h23' }).format(new Date()), 10);
  };
  MCO.hhmmNowMT = function () {
    return new Intl.DateTimeFormat('en-GB',
      { timeZone: MCO.TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
  };
  // Shift a 'YYYY-MM-DD' string by whole days. The noon anchor sidesteps DST
  // edges; the result is formatted from LOCAL getters, not toISOString(), which
  // would re-project to UTC and land a day off for viewers at UTC+13/+14 and
  // UTC-12.
  MCO.shiftDate = function (dateStr, deltaDays) {
    var d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() + deltaDays);
    return d.getFullYear() + '-' + MCO.pad2(d.getMonth() + 1) + '-' + MCO.pad2(d.getDate());
  };
  MCO.formatStampMT = function (ms) {
    return new Date(ms).toLocaleString('en-US', {
      timeZone: MCO.TZ,
      month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
    });
  };
  /* The freshness stamp: one wording for the family, in Mountain
     time whatever the viewer's zone, the zone abbreviation from Intl.
       MCO.formatUpdatedMT(ms)  → 'Updated 2:45 PM MST'          (ms is today in MT)
                                → 'Updated Nov 2, 2:45 PM MST'   (any other day)
       MCO.formatUpdatedMT(ms, {into: el}) also fills el, DOM-built:
         <span class="refresh-word">Updated</span> <time datetime="…">2:45 PM MST</time>
     ms is the DATA's time (the newest observation); fall back to the fetch
     time only when the feed carries none. In the navbar the kit hides the
     word visually at ≤1400px (.refresh-status .refresh-word), so put `into`
     on the text span beside the dot, never on .refresh-status itself. A
     missing or invalid ms returns '' and empties el. */
  MCO.formatUpdatedMT = function (ms, o) {
    var el = o && o.into;
    var d = new Date(ms);
    if (ms == null || ms === '' || !isFinite(d.getTime())) {
      if (el) el.textContent = '';
      return '';
    }
    // Date and time formatted apart and joined with ', ': one combined
    // toLocaleString reads "Nov 2 at 2:45 PM" in WebKit, "Nov 2, 2:45 PM" in Chromium.
    var when = d.toLocaleTimeString('en-US',
      { timeZone: MCO.TZ, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
    if (d.toLocaleDateString('en-CA', { timeZone: MCO.TZ }) !== MCO.todayMT()) {
      when = d.toLocaleDateString('en-US', { timeZone: MCO.TZ, month: 'short', day: 'numeric' }) + ', ' + when;
    }
    if (el) {
      var word = document.createElement('span');
      word.className = 'refresh-word';
      word.textContent = 'Updated';
      var time = document.createElement('time');
      time.dateTime = d.toISOString();
      time.textContent = when;
      el.textContent = '';
      el.append(word, ' ', time);
    }
    return 'Updated ' + when;
  };
  MCO.formatDateMT = function (ms) {
    return new Date(ms).toLocaleDateString('en-US', {
      timeZone: MCO.TZ, year: 'numeric', month: 'short', day: 'numeric',
    });
  };
  MCO.formatDateStr = function (dateStr) {
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
      month: 'long', day: 'numeric', year: 'numeric',
    });
  };
  // The last complete clock hour, as {date, hour} in MT.
  MCO.lastCompleteHourMT = function () {
    var t = MCO.todayMT();
    var h = MCO.currentHourMT() - 1;
    if (h < 0) return { date: MCO.shiftDate(t, -1), hour: 23 };
    return { date: t, hour: h };
  };

  /* ── Fetch ─────────────────────────────────────────────────────────────── */

  MCO.fetchJSON = function (url, opts) {
    var timeoutMs = (opts && opts.timeoutMs) || 60000;
    var init = { signal: AbortSignal.timeout(timeoutMs) };
    // Cache mode passthrough — polling loops want 'no-store'.
    if (opts && opts.cache) init.cache = opts.cache;
    return fetch(url, init).then(function (res) {
      if (!res.ok) throw new Error('API error ' + res.status);
      return res.json();
    });
  };

  // Promise cache: key → Promise. Storing promises dedupes concurrent
  // identical requests; failed promises evict themselves so a retry refetches.
  MCO.promiseCache = function () {
    var cache = new Map();
    return {
      cached: function (key, maker) {
        if (!cache.has(key)) {
          var p = Promise.resolve().then(maker).catch(function (err) {
            cache.delete(key); throw err;
          });
          cache.set(key, p);
        }
        return cache.get(key);
      },
      invalidate: function (substr) {
        Array.from(cache.keys()).forEach(function (key) {
          if (key.includes(substr)) cache.delete(key);
        });
      },
      clear: function () { cache.clear(); },
    };
  };

  /* ── Reduced motion — LIVE, not a boot snapshot ────────────────────────────
     Call MCO.reducedMotion() at animation time so toggling the OS setting
     mid-session takes effect. CSS transitions are clamped by the blanket rule
     in mco-theme.css; this gate is for JS-driven animation (map camera moves,
     timeouts that pace a reveal). */
  var _rmMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var _rm = _rmMq.matches;
  _rmMq.addEventListener('change', function (e) { _rm = e.matches; });
  MCO.reducedMotion = function () { return _rm; };

  /* ── Viewport: compact + touch, as a tiny pub-sub ──────────────────────────
     "Compact" = a viewport where a ~320px anchored popup can't be shown whole
     inside the map: narrow phones AND short/landscape ones. Layout stays in
     real @media rules (no flash before deferred JS runs); these flags drive
     the choices JS has to make — sheet vs. anchored popup, panel auto-collapse.
     KEEP THE QUERY IN SYNC in three places: here, the breakpoint comment in
     mco-theme.css §6, and snippets/anti-flash.html.
     Stamps .is-compact / .is-touch on <html> for CSS hooks. The inline
     anti-flash snippet stamps them first, so CSS keyed on them is
     right from first paint; this script — loaded at the end of <body> —
     re-stamps on load and keeps them live across resizes. */
  var COMPACT_MQ = '(max-width: 640px), (max-height: 560px)';
  var _compactMq = window.matchMedia(COMPACT_MQ);
  var _touchMq = window.matchMedia('(hover: none)');
  // The short-landscape rail, at the RIGHT edge: the landscape half of
  // COMPACT_MQ.
  var RAIL_MQ = '(max-height: 560px) and (orientation: landscape)';
  var _railMq = window.matchMedia(RAIL_MQ);
  var _vpSubs = new Set();

  /* The typing hold. A phone keyboard can turn a portrait viewport into a
     short "landscape" one (390x664 becomes 390x374 in a browser that
     resizes the layout viewport), which matches RAIL_MQ. Unheld, the bar
     would rebuild itself as the rail under the visitor's thumb, and the
     drawer holding the field they are typing in would close. So while
     someone is typing (a text field has focus on a touch screen, or
     MCO.keyboard reports a keyboard) the bar does not ENTER the rail:
     html.mco-bar-hold switches the rail CSS off and the folded bar stays
     put. The hold lifts when typing ends; the rail then takes over and the
     fold is measured afresh, so a hold never leaves a stale layout behind.
     Only that direction is held: a viewport can stop matching RAIL_MQ only
     by a real rotation, which rebuilds the bar. isRail() reports the bar as
     shown. */
  var _kbOpen = false;
  var _barHold = false;
  var _railShown = _railMq.matches;
  var _TEXT_TYPES = /^(text|search|email|url|tel|number|password)$/;
  function _isTextField(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    if (el.disabled || el.readOnly) return false;
    if (el.tagName === 'TEXTAREA') return true;
    return el.tagName === 'INPUT' && _TEXT_TYPES.test((el.getAttribute('type') || 'text').toLowerCase());
  }
  function _typing() {
    return _kbOpen || (_touchMq.matches && _isTextField(document.activeElement));
  }
  function _evalHold() {
    var hold = _railMq.matches && _typing() && (_barHold || !_railShown);
    _barHold = hold;
    _railShown = _railMq.matches && !hold;
    document.documentElement.classList.toggle('mco-bar-hold', hold);
    document.documentElement.classList.toggle('is-rail', _railShown);
  }
  function _emitViewport() {
    document.documentElement.classList.toggle('is-compact', _compactMq.matches);
    document.documentElement.classList.toggle('is-touch', _touchMq.matches);
    _evalHold();
    _vpSubs.forEach(function (fn) {
      try { fn(); } catch (e) { console.error(e); }
    });
  }
  /* The camera's side, for the side safe areas (--safe-l / --safe-r in
     mco-theme.css). iOS reports equal left and right insets in landscape
     wherever the camera is, so only when the two are equal and non-zero is
     the side read from window.orientation: 90 is the phone turned
     anticlockwise, camera on the left; -90 the other way. Unequal insets are
     already real; then neither class is set. */
  var _safeProbe = null;
  function _camSide() {
    var root = document.documentElement;
    var side = null;
    var o = window.orientation;
    if (document.body && (o === 90 || o === -90)) {
      if (!_safeProbe) {
        _safeProbe = document.createElement('div');
        _safeProbe.setAttribute('aria-hidden', 'true');
        _safeProbe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
          'padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)';
      }
      document.body.appendChild(_safeProbe);
      var cs = getComputedStyle(_safeProbe);
      var l = parseFloat(cs.paddingLeft) || 0, r = parseFloat(cs.paddingRight) || 0;
      _safeProbe.remove();
      if (l > 0 && Math.abs(l - r) < 1) side = o === 90 ? 'left' : 'right';
    }
    root.classList.toggle('mco-cam-left', side === 'left');
    root.classList.toggle('mco-cam-right', side === 'right');
  }
  _camSide();
  // iOS fires orientationchange before the insets settle; resize after.
  window.addEventListener('orientationchange', function () { setTimeout(_camSide, 0); });
  window.addEventListener('resize', _camSide);

  _compactMq.addEventListener('change', _emitViewport);
  _touchMq.addEventListener('change', _emitViewport);
  _railMq.addEventListener('change', _emitViewport);
  _emitViewport(); // re-stamp (the snippet did first paint) and notify

  // Typing ended (focus left the field, the keyboard went down): lift a held
  // rail and let every folded bar measure again. Checked a task later, so
  // moving from one field to the next is not an end.
  var _foldSubs = new Set();
  var _wasTyping = false, _typingTimer = 0;
  function _onTyping() {
    clearTimeout(_typingTimer);
    _typingTimer = setTimeout(function () {
      var t = _typing();
      if (t === _wasTyping) return;
      _wasTyping = t;
      if (t) return;
      if (_barHold || _railShown !== _railMq.matches) _emitViewport();
      _foldSubs.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    }, 0);
  }
  document.addEventListener('focusin', _onTyping, true);
  document.addEventListener('focusout', _onTyping, true);

  MCO.viewport = {
    COMPACT_MQ: COMPACT_MQ,
    isCompact: function () { return _compactMq.matches; },
    isTouch: function () { return _touchMq.matches; },
    RAIL_MQ: RAIL_MQ,
    // The rail as SHOWN: RAIL_MQ, unless the typing hold keeps the folded
    // bar while someone types. Also compact.
    isRail: function () { return _railShown; },
    // Subscribe to compact/touch/rail flips. Returns an unsubscribe function.
    onChange: function (fn) {
      _vpSubs.add(fn);
      return function () { _vpSubs.delete(fn); };
    },
  };

  /* ── Keyboard ──────────────────────────────────────────────────────────────
     Keeps bottom-docked surfaces above an on-screen keyboard, ported from
     mesonet-dashboard (web/src/ui/layout/keyboard.ts, core/keyboardInset.ts),
     names unchanged. iOS Safari shrinks the VISUAL viewport when the keyboard
     opens but leaves the layout viewport (what position: fixed; bottom: 0
     anchors to) as it was, so a fixed panel ends up under the keyboard. On
     every visualViewport resize or scroll this publishes on <html>:
       --kb-inset   px the keyboard covers (0 under KEYBOARD_MIN_PX: a toolbar
                    showing or hiding is browser chrome, not a keyboard)
       --vv-h       the visible height
       .kb-open     while --kb-inset > 0
     and fires 'mco:keyboard' ({detail: {open, inset}}) on document. The kit's
     CSS lifts the nav drawer and drawers, shortens search lists, pads the
     sheet body and hides the bottom control bar under .kb-open. MCO.ready()
     starts it; start() is idempotent and returns stop(). Without
     visualViewport (old browsers) nothing changes.
       MCO.keyboard.isOpen()   MCO.keyboard.inset()   // current px
       MCO.keyboard.keyboardInset(layoutH, vvH, vvOffsetTop)   // pure */
  var KEYBOARD_MIN_PX = 80;
  var _kbInset = -1, _kbOn = false;
  function keyboardInset(layoutHeight, vvHeight, vvOffsetTop) {
    var inset = Math.round(layoutHeight - vvHeight - vvOffsetTop);
    return inset >= KEYBOARD_MIN_PX ? inset : 0;
  }
  // A search list open while the keyboard is up keeps to the room between
  // its field and the keyboard line (--list-room; mco-theme.css under
  // .kb-open), never under the keyboard. With less than one option's room
  // there (44px + padding) and more over the field, it opens upward
  // (.is-above) into that room instead. At least one 44px option shows.
  var LIST_MIN = 52;
  function _sizeList(list) {
    var vv = window.visualViewport;
    if (!vv || !_kbOpen || list.hidden) {
      list.style.removeProperty('--list-room');
      list.classList.remove('is-above');
      return;
    }
    var field = (list.parentElement || list).getBoundingClientRect();
    var below = vv.offsetTop + vv.height - field.bottom - 4 - 8;
    var above = field.top - vv.offsetTop - 4 - 8;
    var up = below < LIST_MIN && above > below;
    list.classList.toggle('is-above', up);
    list.style.setProperty('--list-room', Math.max(44, Math.floor(up ? above : below)) + 'px');
  }
  function _kbUpdate() {
    var vv = window.visualViewport;
    var root = document.documentElement;
    // A pinch zoom shrinks the visual viewport too. That is not a keyboard,
    // and reading it as one would hide the control bar. The dashboard's
    // helper has no such test.
    var inset = vv.scale > 1.05 ? 0 : keyboardInset(root.clientHeight, vv.height, vv.offsetTop);
    root.style.setProperty('--vv-h', Math.round(vv.height) + 'px');
    Array.prototype.forEach.call(document.querySelectorAll('.mco-search-list'), _sizeList);
    if (inset === _kbInset) return;
    _kbInset = inset;
    _kbOpen = inset > 0;
    root.style.setProperty('--kb-inset', inset + 'px');
    root.classList.toggle('kb-open', _kbOpen);
    Array.prototype.forEach.call(document.querySelectorAll('.mco-search-list'), _sizeList);
    document.dispatchEvent(new CustomEvent('mco:keyboard', { detail: { open: _kbOpen, inset: inset } }));
    _onTyping();
  }
  MCO.keyboard = {
    KEYBOARD_MIN_PX: KEYBOARD_MIN_PX,
    keyboardInset: keyboardInset,
    start: function () {
      var vv = window.visualViewport;
      if (!vv) return function () {};
      if (!_kbOn) {
        _kbOn = true;
        vv.addEventListener('resize', _kbUpdate);
        vv.addEventListener('scroll', _kbUpdate);
        _kbUpdate();
      }
      return MCO.keyboard.stop;
    },
    stop: function () {
      var vv = window.visualViewport;
      if (!vv || !_kbOn) return;
      _kbOn = false;
      vv.removeEventListener('resize', _kbUpdate);
      vv.removeEventListener('scroll', _kbUpdate);
    },
    isOpen: function () { return _kbOpen; },
    inset: function () { return Math.max(0, _kbInset); },
  };
  // Started at load as well as by MCO.ready(): an app that calls ready()
  // after its data arrives would otherwise miss a keyboard opened before
  // that, and a search list would take its no-keyboard height.
  MCO.keyboard.start();

  /* ── Live-region plumbing ──────────────────────────────────────────────────
     Two defects a hand-made region has:
     1. Setting the same text twice is no DOM change, so a repeated message
        ("Link copied", twice) is not re-read. Clear first, then set the text
        a beat later, as a separate mutation.
     2. A region inserted at the moment of its first message is often not
        read at all: screen readers watch regions that already exist. So the
        kit's regions (and the toast) are created when this script loads,
        not on first use. */
  var ANNOUNCE_GAP_MS = 50;      // clear → set; long enough to be two mutations
  function clearThenSet(el, text, state) {
    clearTimeout(state.timer);
    el.textContent = '';
    state.timer = setTimeout(function () { el.textContent = text; }, ANNOUNCE_GAP_MS);
  }
  // Run fn once <body> exists. The kit's scripts load at the end of <body>, so
  // this is normally immediate; a page loading them in <head> waits a tick.
  function onBody(fn) {
    if (document.body) fn();
    else document.addEventListener('DOMContentLoaded', fn, { once: true });
  }

  /* ── Toast ─────────────────────────────────────────────────────────────── */

  // createToast({element?, duration?}) → {show, hide, element}. With no
  // element, one is created and appended to <body> (class .mco-toast, styled
  // by mco-theme.css, announced politely via role="status").
  //
  // show(msg, ms?, {announce: false}) keeps the toast out of the
  // accessibility tree for that message — for an app that has already said
  // the same thing through MCO.announce, so screen readers don't hear it
  // twice.
  MCO.createToast = function (opts) {
    opts = opts || {};
    var duration = opts.duration || 2800;
    var el = opts.element;
    if (!el) {
      el = document.createElement('div');
      el.className = 'mco-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      onBody(function () { document.body.appendChild(el); });
    }
    var timer;
    var live = {};
    return {
      element: el,
      show: function (msg, ms, o) {
        clearTimeout(timer);
        if (o && o.announce === false) {
          clearTimeout(live.timer);
          el.setAttribute('aria-hidden', 'true');
          el.textContent = msg;
        } else {
          el.removeAttribute('aria-hidden');
          clearThenSet(el, msg, live);
        }
        el.classList.add('visible');
        timer = setTimeout(function () { el.classList.remove('visible'); }, ms || duration);
      },
      hide: function () {
        clearTimeout(timer);
        el.classList.remove('visible');
      },
    };
  };

  // Singleton convenience — most pages want exactly one toast. Created at
  // load so its live region exists before the first message.
  var _toast = MCO.createToast();
  MCO.showToast = function (msg, ms, opts) {
    _toast.show(msg, ms, opts);
  };

  /* ── Theme ─────────────────────────────────────────────────────────────── */

  MCO.getTheme = function () {
    return document.documentElement.dataset.theme || 'dark';
  };
  // The theme a visitor with no saved or URL choice gets: the OS preference,
  // as the anti-flash snippet resolves it. Compare against it to keep a
  // default theme out of the URL — write ?theme= only when the current theme
  // differs.
  MCO.osTheme = function () {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  // The same, after the page's own default: <html data-theme-default="light">
  // wins over the OS preference, as the anti-flash snippet resolves it.
  // Compare URL writes against this one.
  MCO.defaultTheme = function () {
    var def = document.documentElement.getAttribute('data-theme-default');
    return ['dark', 'light', 'high-contrast'].indexOf(def) !== -1 ? def : MCO.osTheme();
  };
  // Fires `mco:themechange` on document with detail {theme, previous},
  // so a chart, a canvas export or a map re-style listens once
  // instead of every toggle call site remembering it.
  MCO.setTheme = function (theme, opts) {
    var previous = MCO.getTheme();
    document.documentElement.dataset.theme = theme;
    if (!opts || opts.persist !== false) MCO.lsSet(MCO.THEME_KEY, theme);
    if (theme !== previous) {
      document.dispatchEvent(new CustomEvent('mco:themechange', { detail: { theme: theme, previous: previous } }));
    }
  };

  /* ── Tokens from JS ────────────────────────────────────────────────────────
     MCO.cssVar('--text-primary') — the trimmed computed value.
     MCO.chartTokens() — the chrome a chart or a canvas export needs, read
     live from the current theme. CHROME only: data
     colors come from MCO.palette. On a theme change, re-read them; for
     ECharts, dispose and re-init the chart (carrying zoom and legend state)
     rather than setTheme/setOption, which lose state and mis-draw dual-axis
     charts. ECharts' default legend dim (--border, ≈1.6:1) fails: use
     textMuted as inactiveColor. */
  MCO.cssVar = function (name, el) {
    return getComputedStyle(el || document.documentElement).getPropertyValue(name).trim();
  };
  MCO.chartTokens = function () {
    var v = MCO.cssVar;
    return {
      text: v('--text-primary'), textSecondary: v('--text-secondary'), textMuted: v('--text-muted'),
      grid: v('--border'), surface: v('--bg-surface'), background: v('--bg-deep'),
      tooltipBg: v('--glass'), tooltipBorder: v('--border'),
      accentLine: v('--accent-line'), selection: v('--selection-ring'),
      fontUi: v('--font-ui'), fontMono: v('--font-mono'),
    };
  };

  /* ── Page title, social meta, credit ───────────────────────────────────────
     HOUSE-STYLE §1. Tab: "<Detail> · <Short> · <Family>" with the short
     family (MT Mesonet | MCO). Card: "<Detail> · <Short> · <Long family>"
     (Montana Mesonet | Montana Climate Office); og:site_name the long family
     alone. Detail is optional plain text — one station or one date.
     setSocialMeta({short, detail, family, description, image, url,
     canonical}): url → og:url only; canonical (rarely needed: it belongs in
     the HTML, on the production host) → <link rel=canonical>. */
  var LONG_FAMILY = { 'MT Mesonet': 'Montana Mesonet', 'MCO': 'Montana Climate Office' };
  function titleParts(o, family) {
    return [o.detail, o.short, family].filter(function (x) { return x != null && String(x).trim() !== ''; }).join(' · ');
  }
  MCO.setPageTitle = function (o) {
    if (!o || !o.short) throw new Error('MCO.setPageTitle: short is required');
    document.title = titleParts(o, o.family || 'MT Mesonet');
    return document.title;
  };
  function upsertMeta(attr, key, content) {
    var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
    el.setAttribute('content', content);
  }
  MCO.setSocialMeta = function (o) {
    if (!o || !o.short) throw new Error('MCO.setSocialMeta: short is required');
    var fam = o.family || 'MT Mesonet';
    var long = LONG_FAMILY[fam] || fam;
    var title = titleParts(o, long);
    upsertMeta('property', 'og:title', title);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('property', 'og:site_name', long);
    if (o.description) { upsertMeta('property', 'og:description', o.description); upsertMeta('name', 'twitter:description', o.description); }
    // og:url follows the shared state; the canonical link is the page's
    // stable production address and moves only when asked.
    if (o.url) upsertMeta('property', 'og:url', o.url);
    if (o.canonical) {
      var c = document.head.querySelector('link[rel="canonical"]');
      if (!c) { c = document.createElement('link'); c.rel = 'canonical'; document.head.appendChild(c); }
      c.href = o.canonical;
    }
    if (o.image) {
      upsertMeta('property', 'og:image', o.image);
      upsertMeta('name', 'twitter:image', o.image);
      upsertMeta('name', 'twitter:card', 'summary_large_image');
      if (o.imageWidth) upsertMeta('property', 'og:image:width', String(o.imageWidth));
      if (o.imageHeight) upsertMeta('property', 'og:image:height', String(o.imageHeight));
      var alt = o.imageAlt || 'Montana Climate Office';
      upsertMeta('property', 'og:image:alt', alt);
      upsertMeta('name', 'twitter:image:alt', alt);
    }
    return title;
  };
  // The one credit string — info modal Data sections, footers and every
  // export draw from it, so the wording is identical everywhere. Separator
  // is the middot, never a pipe.
  MCO.credit = function (o) {
    var source = o && o.source;
    return (source ? source + ' · ' : '') + 'Montana Climate Office · University of Montana · climate.umt.edu';
  };

  /* ── UM affiliation (3.0.0) ────────────────────────────────────────────────
     The one statement of where the office sits, with the University of
     Montana mark. Help modals carry it at the bottom (MCO.initInfoModal
     {affiliation: true}); a site footer can place MCO.affiliation() itself.
     The mark is a fixed-color pair, one per surface, like the MCO wordmark:
     maroon on light, white on dark and high contrast. UM rules: never
     recolor, stretch, box or redraw the mark (umt.edu/brand). */
  MCO.AFFILIATION = 'The Montana Climate Office is a service of the University of Montana.';
  // → <div class="mco-affiliation">: the mark pair and the statement. Without
  // a kit base (MCO.KIT_BASE or {base}) it is the statement alone.
  MCO.affiliation = function (opts) {
    var base = (opts && opts.base) || MCO.KIT_BASE;
    var el = document.createElement('div');
    el.className = 'mco-affiliation';
    if (base) {
      [['on-light', 'is-on-light'], ['on-dark', 'is-on-dark']].forEach(function (v) {
        var img = document.createElement('img');
        img.className = 'mco-um-mark ' + v[1];
        img.src = base + 'assets/um-mark-' + v[0] + '.svg';
        img.alt = 'University of Montana';
        img.width = 175; img.height = 32;   // the mark is 1359 × 248
        el.appendChild(img);
      });
    }
    var p = document.createElement('p');
    p.textContent = MCO.AFFILIATION;
    el.appendChild(p);
    return el;
  };
  // The order the 3-state toggle steps through.
  MCO.THEME_CYCLE = ['dark', 'light', 'high-contrast'];
  var THEME_NAMES = { dark: 'dark', light: 'light', 'high-contrast': 'high contrast' };
  function nextTheme(cycle) {
    var cur = MCO.getTheme();
    if (!cycle) return cur === 'dark' ? 'light' : 'dark';
    var i = MCO.THEME_CYCLE.indexOf(cur);
    return MCO.THEME_CYCLE[(i + 1) % MCO.THEME_CYCLE.length];
  }
  // dark ↔ light; {cycle: true} steps dark → light → high contrast → dark.
  MCO.toggleTheme = function (opts) {
    var next = nextTheme(opts && opts.cycle);
    MCO.setTheme(next);
    return next;
  };

  // Wire a theme toggle button. The icon shown is the theme a press switches
  // TO: iconSun in dark ("switch to light"), iconMoon in light. Map
  // re-styling, pushState, etc. go in onChange — e.g.:
  //   MCO.initThemeToggle({ button, iconSun, iconMoon, onChange: (t) => {
  //     map.setStyle(MCO.map.cartoStyleUrl());
  //     map.once('style.load', addCustomLayers);   // setStyle wipes sources
  //   }});
  // cycle: true makes it a 3-state toggle, dark → light → high
  // contrast, so high contrast is reachable from the page and not only from
  // ?theme= or storage. iconContrast shows in light (next: high contrast;
  // the moon is used if it is absent), the moon in high contrast (next:
  // dark). The aria-label always names the next theme.
  MCO.initThemeToggle = function (opts) {
    var button = opts.button;
    var iconSun = opts.iconSun || null;
    var iconMoon = opts.iconMoon || null;
    var cycle = !!opts.cycle;
    var iconContrast = cycle ? (opts.iconContrast || null) : null;
    var setAriaLabel = opts.setAriaLabel !== false;
    var onChange = opts.onChange || null;

    function sync() {
      var next = nextTheme(cycle);
      var show = next === 'light' ? iconSun
        : next === 'high-contrast' ? (iconContrast || iconMoon) : iconMoon;
      [iconSun, iconMoon, iconContrast].forEach(function (ic) {
        if (ic) ic.style.display = ic === show ? '' : 'none';
      });
      if (setAriaLabel) button.setAttribute('aria-label', 'Switch to ' + THEME_NAMES[next] + ' theme');
    }
    function toggle() {
      var next = MCO.toggleTheme({ cycle: cycle });
      sync();
      if (onChange) onChange(next);
      return next;
    }
    button.addEventListener('click', toggle);
    sync();
    return { sync: sync, toggle: toggle };
  };

  /* ── Screen-reader announcements ───────────────────────────────────────────
     MCO.announce(text, {politeness}) is the page's ONE announcer:
     what just changed on a canvas or WebGL surface a screen reader can't see
     ("42 stations shown", "Station X opened"). HOUSE-STYLE §5.1 lists what
     must be announced. Pair with the hidden-table twin (§5.2).

     - Its two regions (polite, assertive) exist from script load.
     - Each message clears the region and is set a beat later, so repeating
       the same text is re-read.
     - The same text at the same politeness within 500 ms is dropped: two
       code paths reporting one change (a filter handler and a render) are
       heard once.
     - 'assertive' interrupts. Reserve it for failures the user must hear
       now; everything else is 'polite' (the default). */
  var ANNOUNCE_DEDUPE_MS = 500;
  function makeRegion(politeness) {
    var el = document.createElement('div');
    el.className = 'sr-only';
    el.setAttribute('aria-live', politeness);
    el.setAttribute('aria-atomic', 'true');   // announce replacements whole
    onBody(function () { document.body.appendChild(el); });
    return el;
  }
  var _regions = { polite: makeRegion('polite'), assertive: makeRegion('assertive') };
  var _regionState = { polite: {}, assertive: {} };
  var _lastAnnounce = { text: null, politeness: null, at: 0 };

  MCO.announce = function (text, opts) {
    var politeness = opts && opts.politeness === 'assertive' ? 'assertive' : 'polite';
    text = String(text);
    var now = Date.now();
    if (text === _lastAnnounce.text && politeness === _lastAnnounce.politeness &&
        now - _lastAnnounce.at < ANNOUNCE_DEDUPE_MS) return;
    _lastAnnounce = { text: text, politeness: politeness, at: now };
    clearThenSet(_regions[politeness], text, _regionState[politeness]);
  };

  // A separate polite region, for the rare page that needs more than one
  // (prefer MCO.announce). Its announce() clears before setting, like
  // MCO.announce, so a repeated message is re-read.
  MCO.createLiveRegion = function () {
    var el = makeRegion('polite');
    var state = {};
    return {
      element: el,
      announce: function (text) { clearThenSet(el, String(text), state); },
    };
  };

  /* ── Notice ────────────────────────────────────────────────────────────────
     A persistent banner that can hold an action: load failures with Retry,
     data caveats, outages (.mco-notice in mco-theme.css). The toast is for
     transient status; a notice stays until it is resolved or dismissed.

       var n = MCO.notice({
         tone: 'danger',                     // info (default) | warning | danger | success
         text: 'Station data failed to load.',
         action: { label: 'Retry', onClick: function () { n.close(); load(); } },
         container: mapWrap, place: 'over',  // float over a map; omit to stay in flow
         dismissKey: 'mco-explorer-outage-2026-10',  // optional; remembered for the session
       });

     - The tone word ("Error", "Warning", …) is visible text, so color is
       never the only channel. Pass toneLabel to change it.
     - The text is announced through MCO.announce (assertive for danger,
       polite otherwise; opts.politeness overrides, e.g. a warning-toned load
       failure) rather than by giving the element a live role: a role=status
       inserted together with its message is often not read.
     - dismissible (default true) adds a × button. dismissKey remembers a
       dismissal in sessionStorage; it must be app-prefixed (mco-<app>-…). A
       notice already dismissed this session is not shown: the handle's
       element is null.
     - Dismissing moves focus to opts.returnFocus or #main when focus was in
       the notice, so it never falls to <body>.
     Returns {element, close()}. close() runs opts.onClose. */
  var NOTICE_TONES = { info: 'Note', warning: 'Warning', danger: 'Error', success: 'Done' };
  var NOTICE_ICONS = {
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.01"/>',
    warning: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17v.01"/>',
    danger: '<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6"/><path d="M9 9l6 6"/>',
    success: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5L16 9.5"/>',
  };
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function ssGet(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function ssSet(key, v) { try { sessionStorage.setItem(key, v); } catch (e) {} }

  MCO.notice = function (opts) {
    opts = opts || {};
    var tone = NOTICE_TONES[opts.tone] ? opts.tone : 'info';
    var dismissKey = opts.dismissKey || null;
    if (dismissKey && !/^mco-[a-z0-9]+(-[a-z0-9]+)*-/.test(dismissKey)) {
      throw new Error('MCO.notice: dismissKey must be app-prefixed, mco-<app>-…');
    }
    if (dismissKey && ssGet(dismissKey) === '1') {
      return { element: null, close: function () {} };
    }

    var el = document.createElement('div');
    el.className = 'mco-notice';
    el.dataset.tone = tone;
    if (opts.place === 'over') el.dataset.place = 'over';

    var icon = document.createElementNS(SVG_NS, 'svg');
    icon.setAttribute('class', 'mco-notice-icon');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '2');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = NOTICE_ICONS[tone];     // static, kit-authored markup

    var p = document.createElement('p');
    p.className = 'mco-notice-text';
    var word = document.createElement('strong');
    word.className = 'mco-notice-tone';
    var toneLabel = opts.toneLabel || NOTICE_TONES[tone];
    word.textContent = toneLabel;
    // A real space, not a margin: AT reads the word and the text as one line.
    p.append(word, ' ', String(opts.text || ''));
    el.append(icon, p);

    if (opts.action) {
      var actions = document.createElement('div');
      actions.className = 'mco-notice-actions';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-btn';
      btn.textContent = opts.action.label;
      btn.addEventListener('click', opts.action.onClick);
      actions.appendChild(btn);
      el.appendChild(actions);
    }

    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      var hadFocus = el.contains(document.activeElement);
      el.remove();
      if (hadFocus) {
        var to = opts.returnFocus || document.getElementById('main');
        if (to && to.focus) to.focus();
      }
      if (opts.onClose) opts.onClose();
    }

    if (opts.dismissible !== false) {
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'modal-close';
      x.setAttribute('aria-label', 'Dismiss ' + toneLabel.toLowerCase());
      x.textContent = '×';
      x.addEventListener('click', function () {
        if (dismissKey) ssSet(dismissKey, '1');
        close();
      });
      el.appendChild(x);
    }

    var host = opts.container || document.getElementById('main') || document.body;
    host.insertBefore(el, host.firstChild);
    MCO.announce(toneLabel + ': ' + (opts.text || ''),
      { politeness: opts.politeness || (tone === 'danger' ? 'assertive' : 'polite') });

    return { element: el, close: close };
  };

  /* ── Hidden-table twin ─────────────────────────────────────────────────────
     The screen-reader twin of a canvas or WebGL layer (HOUSE-STYLE §5.2): one
     row per drawn feature, rebuilt from the same features the canvas drew,
     never wired to a live region (MCO.announce says what changed; the table
     is what's there).

       var twin = MCO.srTable({
         container: mapFrame,                 // the kit adds <div class="sr-only"><table>
         caption: 'Stations shown on the map',
         columns: [{ key: 'name', label: 'Station', rowHeader: true },
                   { key: 'net', label: 'Network' }],
         maxRows: 500, overflowText: function (n) { return '…and ' + n + ' more rows; download for the full data.'; },
         rowKey: function (row) { return row.id; },   // default row.id
         selectable: false,   // true → each row header is a button: one Tab stop
                              // (roving tabindex), arrows/Home/End move, Enter
                              // selects (onSelect), focus previews (onFocus),
                              // aria-current marks the selection
       });
       twin.render(rows, { selected: id });

     - The wrapper div carries .sr-only, not the <table>: a table ignores
       height: 1px, so .sr-only on it leaks a visible sliver.
     - Cells take textContent only. A column's value is row[key], or
       column.value(row); null or '' reads as "—".
     - render() rebuilds the rows only when the set of row keys (or a
       non-selectable row's content) changes, so focus survives a selection.
     - The caption ends with the row count.
     - Pair the canvas with role="img" (or role="application" for a map) and
       an aria-label ending "…The data is in the table that follows."
     Returns {element, render}. */
  MCO.srTable = function (opts) {
    var columns = opts.columns || [];
    var maxRows = opts.maxRows || 500;
    var overflowText = opts.overflowText || function (n) {
      return '…and ' + n + ' more ' + (n === 1 ? 'row' : 'rows') + '.';
    };
    var rowKey = opts.rowKey || function (r) { return r.id; };
    var selectable = opts.selectable === true;

    var wrap = document.createElement('div');
    wrap.className = 'sr-only';
    var table = document.createElement('table');
    var caption = document.createElement('caption');
    var thead = document.createElement('thead');
    var hr = document.createElement('tr');
    columns.forEach(function (c) {
      var th = document.createElement('th');
      th.scope = 'col';
      th.textContent = c.label;
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    var tbody = document.createElement('tbody');
    table.append(caption, thead, tbody);
    wrap.appendChild(table);
    (opts.container || document.getElementById('main') || document.body).appendChild(wrap);

    var shown = null;       // signature of the rendered set
    var rowsByKey = new Map();

    function text(c, row) {
      var v = c.value ? c.value(row) : row[c.key];
      return v == null || v === '' ? '—' : String(v);
    }
    function buttons() { return Array.prototype.slice.call(tbody.querySelectorAll('button[data-key]')); }
    function setRoving(selected) {
      var all = buttons();
      var current = all.filter(function (b) { return b.dataset.key === selected; })[0] || all[0];
      all.forEach(function (b) {
        b.tabIndex = b === current ? 0 : -1;
        if (selected != null && b.dataset.key === selected) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
    }

    if (selectable) {
      tbody.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-key]');
        if (b && opts.onSelect) opts.onSelect(rowsByKey.get(b.dataset.key));
      });
      tbody.addEventListener('focusin', function (e) {
        var b = e.target.closest('button[data-key]');
        if (b && opts.onFocus) opts.onFocus(rowsByKey.get(b.dataset.key));
      });
      table.addEventListener('focusout', function (e) {
        if (!table.contains(e.relatedTarget) && opts.onFocus) opts.onFocus(null);
      });
      tbody.addEventListener('keydown', function (e) {
        var all = buttons();
        var i = all.indexOf(document.activeElement);
        if (i < 0) return;
        var to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        var next = all[Math.max(0, Math.min(all.length - 1, to))];
        all.forEach(function (b) { b.tabIndex = b === next ? 0 : -1; });
        next.focus();
      });
    }

    function render(rows, o) {
      rows = rows || [];
      var selected = o && o.selected != null ? String(o.selected) : null;
      caption.textContent = (opts.caption || 'Data shown') + ' (' + rows.length + ')';
      var kept = rows.slice(0, maxRows);
      // Selectable twins key on row identity alone (focus must survive);
      // read-only twins also notice content changes (a value that updated).
      var sig = kept.map(function (r) {
        return selectable ? String(rowKey(r)) : columns.map(function (c) { return text(c, r); }).join('\u0001');
      }).join('\u0002') + '\u0003' + rows.length;
      if (sig !== shown) {
        shown = sig;
        var active = document.activeElement;
        var focusedKey = active && table.contains(active) ? active.dataset.key : undefined;
        rowsByKey = new Map();
        var trs = kept.map(function (r) {
          var key = String(rowKey(r));
          rowsByKey.set(key, r);
          var tr = document.createElement('tr');
          columns.forEach(function (c) {
            var cell = document.createElement(c.rowHeader ? 'th' : 'td');
            if (c.rowHeader) cell.scope = 'row';
            if (selectable && c.rowHeader) {
              var b = document.createElement('button');
              b.type = 'button';
              b.dataset.key = key;
              b.textContent = text(c, r);
              cell.appendChild(b);
            } else {
              cell.textContent = text(c, r);
            }
            tr.appendChild(cell);
          });
          return tr;
        });
        if (rows.length > kept.length) {
          var more = document.createElement('tr');
          var td = document.createElement('td');
          td.colSpan = columns.length;
          td.textContent = overflowText(rows.length - kept.length);
          more.appendChild(td);
          trs.push(more);
        }
        tbody.replaceChildren.apply(tbody, trs);
        if (selectable && focusedKey !== undefined) {
          var again = buttons().filter(function (b) { return b.dataset.key === focusedKey; })[0];
          // Removing the focused button fires no focusout in Chrome.
          if (again) again.focus();
          else if (opts.onFocus) opts.onFocus(null);
        }
      }
      if (selectable) setRoving(selected);
    }

    return { element: wrap, render: render };
  };

  /* ── Legend toggles ────────────────────────────────────────────────────────
     Click a legend row to show/hide its category; double-click isolates it
     (double-click the isolated row again to show everything). Shift+Enter is
     the keyboard twin of the double-click (§5.8). Rows are buttons styled by
     .mco-legend-row; aria-pressed is kept in sync and drives the styling.

       var legend = MCO.initLegendToggles({
         rows: legendEl.querySelectorAll('.mco-legend-row'),   // each with data-key
         visible: ['fresh', 'stale'],          // initial; default every row
         onChange: function (visibleSet, change) { render(); },
         noun: 'categories',                   // "Fresh hidden, 3 of 4 categories shown"
         showAll: showAllButton,               // optional; shown while anything is hidden
       });

     A mouse click waits out the double-click window (250 ms) so an isolate
     doesn't flash two toggles first; keyboard activation (click with
     detail 0) applies at once. Each change is announced once through
     MCO.announce. change = {key, action: 'toggle'|'isolate'|'all'}.
     Returns {visible(), set(keys), showAll(), dispose()}. */
  var DBLCLICK_MS = 250;
  MCO.initLegendToggles = function (opts) {
    var rows = Array.prototype.slice.call(opts.rows || []);
    var keys = rows.map(function (r) { return r.dataset.key; });
    var noun = opts.noun || 'categories';
    var showAllBtn = opts.showAll || null;
    var vis = new Set(opts.visible ? Array.from(opts.visible) : keys);
    var timer = null;

    function labelOf(key) {
      var row = rows[keys.indexOf(key)];
      var l = row && row.querySelector('.mco-legend-label');
      return (l ? l.textContent : key).trim();
    }
    function sync() {
      rows.forEach(function (r) { r.setAttribute('aria-pressed', String(vis.has(r.dataset.key))); });
      if (showAllBtn) showAllBtn.hidden = vis.size === keys.length;
    }
    function changed(change, lead) {
      sync();
      MCO.announce(change.action === 'all' ? lead + '.'
        : lead + ', ' + vis.size + ' of ' + keys.length + ' ' + noun + ' shown.');
      if (opts.onChange) opts.onChange(new Set(vis), change);
    }
    function toggle(key) {
      if (vis.has(key)) vis.delete(key); else vis.add(key);
      changed({ key: key, action: 'toggle' }, labelOf(key) + (vis.has(key) ? ' shown' : ' hidden'));
    }
    function isolate(key) {
      if (vis.size === 1 && vis.has(key)) { showAll(); return; }
      vis = new Set([key]);
      changed({ key: key, action: 'isolate' }, 'Only ' + labelOf(key));
    }
    function showAll() {
      vis = new Set(keys);
      changed({ key: null, action: 'all' }, 'All ' + noun + ' shown');
    }

    function onClick(e) {
      var key = e.currentTarget.dataset.key;
      if (e.detail === 0) { toggle(key); return; }        // keyboard: no dblclick to wait for
      if (e.detail > 1) return;                             // the dblclick handler owns it
      clearTimeout(timer);
      timer = setTimeout(function () { timer = null; toggle(key); }, DBLCLICK_MS);
    }
    function onDbl(e) {
      clearTimeout(timer); timer = null;
      isolate(e.currentTarget.dataset.key);
    }
    function onKey(e) {
      if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault();
        isolate(e.currentTarget.dataset.key);
      }
    }
    rows.forEach(function (r) {
      r.addEventListener('click', onClick);
      r.addEventListener('dblclick', onDbl);
      r.addEventListener('keydown', onKey);
    });
    if (showAllBtn) showAllBtn.addEventListener('click', showAll);
    sync();

    return {
      visible: function () { return new Set(vis); },
      // Set the visible keys silently (state restored from the URL): no
      // announcement, no onChange.
      set: function (k) { vis = new Set(Array.from(k).filter(function (x) { return keys.indexOf(x) !== -1; })); sync(); },
      showAll: showAll,
      dispose: function () {
        clearTimeout(timer);
        rows.forEach(function (r) {
          r.removeEventListener('click', onClick);
          r.removeEventListener('dblclick', onDbl);
          r.removeEventListener('keydown', onKey);
        });
        if (showAllBtn) showAllBtn.removeEventListener('click', showAll);
      },
    };
  };

  /* ── First-paint hold ──────────────────────────────────────────────────────
     The anti-flash snippet adds html.mco-booting before first paint; while it
     is on, [data-hold] elements keep their layout but don't paint
     (visibility, so nothing shifts), and [data-skeleton] placeholders show.
     Call MCO.ready() once the app's first meaningful state is applied — data
     drawn, URL state restored. The snippet's own 3 s timeout releases the
     hold regardless, so a failed script never strands a page. Returns a
     promise (also MCO.whenReady()) that later code can wait on. Never put
     data-hold on <main> or the skip link. */
  var _readyResolve;
  var _readyP = new Promise(function (r) { _readyResolve = r; });
  MCO.ready = function () {
    document.documentElement.classList.remove('mco-booting');
    MCO.keyboard.start();
    _readyResolve();
    return _readyP;
  };
  MCO.whenReady = function () { return _readyP; };

  /* ── Overlay metrics ───────────────────────────────────────────────────────
     Layout measurements published as custom properties on <html>, so CSS can
     keep floating things clear of each other: --chrome-h (sticky navbar →
     scroll-padding-top), --sheet-h (a bottom-docked sheet; 0 from the kit's
     sheet, which is full height on compact), --sheet-end (the open
     end-docked sheet's width), --tabbar-h (the bottom control bar, or an
     app's own tab bar), --controlbar-h (the control bar while it sits in
     the rail). They are layout metrics, not theme tokens (tokens.json lists
     them under `metrics`). html.mco-autolift opts into lifting the toast
     and MapLibre's bottom corners above --sheet-h + --tabbar-h; a page with
     a kit control bar turns it on.
       MCO.metrics.observe('--chrome-h', navbarEl)   // ResizeObserver; returns stop()
       MCO.metrics.set('--sheet-h', 212)             // px
       MCO.metrics.get('--sheet-h')                  // → 212 */
  MCO.metrics = {
    set: function (name, px) {
      var was = name === '--sheet-end' ? MCO.metrics.get(name) : 0;
      document.documentElement.style.setProperty(name, Math.max(0, Math.round(px || 0)) + 'px');
      if (name === '--sheet-h' || name === '--tabbar-h') _clampLift();
      if (name === '--sheet-end') _foldAttrib(MCO.metrics.get(name) - was);
    },
    get: function (name) {
      return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
    },
    observe: function (name, el) {
      var set = function () { MCO.metrics.set(name, el.getBoundingClientRect().height); };
      set();
      if (typeof ResizeObserver === 'undefined') return function () {};
      var ro = new ResizeObserver(set);
      ro.observe(el);
      return function () { ro.disconnect(); };
    },
  };
  /* Autolift clamp. html.mco-autolift lifts MapLibre's bottom
     corners and [data-autolift] panels by --overlay-bottom. A panel taller
     than the room left above the sheet would ride off the top of the map (a
     234px legend in the 750x342 rail would sit at -153px), so each lifted
     element gets its own --lift: the overlay height, capped at the room
     between its resting top and its container's top, less 8px. Its resting
     top is
     offsetTop, which transforms and `translate` don't move. A fixed element
     (no offsetParent) measures from the viewport. Without JS, CSS falls back
     to the uncapped --overlay-bottom.
     A control group above it counts too: a MapLibre top corner
     (zoom, fit) in the same container that overlaps the element across is
     a ceiling, so an attribution or panel under a zoom group on the same
     side stops 8px below it instead of riding over it. */
  // An end-docked panel moves the map's right-hand corners left by its
  // width. On a tablet that can put the open attribution text over a
  // bottom-left legend. Where it would, the attribution folds to its ⓘ
  // button, as MapLibre folds it on the first map move. `shift` is how far
  // the corner is about to move: its CSS transition has not run yet. The
  // text can wrap taller once it has less room, which only the settled
  // layout shows, so the check runs again after the transition.
  var _foldTid = 0;
  function _foldAttrib(shift) {
    if (shift > 0) { clearTimeout(_foldTid); _foldTid = setTimeout(function () { _foldAttrib(0); }, 300); }
    if (shift < 0) return;
    var open = document.querySelectorAll('.maplibregl-ctrl-attrib.maplibregl-compact.maplibregl-compact-show');
    if (!open.length) return;
    var panels = document.querySelectorAll('.mco-panel');
    Array.prototype.forEach.call(open, function (a) {
      var ar = a.getBoundingClientRect();
      var hit = Array.prototype.some.call(panels, function (p) {
        if (!p.getClientRects().length) return false;
        var pr = p.getBoundingClientRect();
        return ar.left - shift < pr.right && ar.right - shift > pr.left && ar.top < pr.bottom && ar.bottom > pr.top;
      });
      if (!hit) return;
      a.classList.remove('maplibregl-compact-show');
      a.removeAttribute('open');
    });
  }
  var _LIFTED = '[data-autolift], .maplibregl-ctrl-bottom-left, .maplibregl-ctrl-bottom-right';
  var _CEILINGS = '.maplibregl-ctrl-top-left, .maplibregl-ctrl-top-right';
  var _liftRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function () { _clampLift(); }) : null;
  var _liftSeen = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  // New targets are observed on the next frame, never inside a delivery:
  // _clampLift runs from this observer's own callback, and a target observed
  // there (a top corner that became a ceiling) is a notification WebKit
  // cannot deliver in that pass, so it logs "ResizeObserver loop completed
  // with undelivered notifications". A timer backs the frame (WebKit runs no
  // frames while a page loads).
  var _liftQueue = [], _liftRaf = 0, _liftTid = 0;
  function _flushLift() {
    cancelAnimationFrame(_liftRaf); clearTimeout(_liftTid);
    _liftRaf = _liftTid = 0;
    var q = _liftQueue; _liftQueue = [];
    q.forEach(function (el) { _liftRO.observe(el); });
  }
  function _observeLift(el) {
    if (!_liftRO || !_liftSeen || _liftSeen.has(el)) return;
    _liftSeen.add(el);
    _liftQueue.push(el);
    if (!_liftRaf) { _liftRaf = requestAnimationFrame(_flushLift); _liftTid = setTimeout(_flushLift, 100); }
  }
  // The lowest bottom (viewport px) of a non-empty top corner inside host
  // that overlaps el across; -Infinity when there is none.
  function _ceilingFor(el, host) {
    var er = el.getBoundingClientRect(), best = -Infinity;
    Array.prototype.forEach.call(host.querySelectorAll(_CEILINGS), function (c) {
      if (!c.firstElementChild) return;
      var cr = c.getBoundingClientRect();
      if (!cr.height || cr.right <= er.left || cr.left >= er.right) return;
      _observeLift(c);
      best = Math.max(best, cr.bottom);
    });
    return best;
  }
  // A map made after the bars have published their heights has no corners
  // to clamp yet. Watch for the first one, clamp once it is there, and stop.
  var _cornerMO = null;
  function _awaitCorners() {
    if (_cornerMO || typeof MutationObserver === 'undefined') return;
    _cornerMO = new MutationObserver(function () {
      if (!document.querySelector('.maplibregl-ctrl-bottom-right')) return;
      _cornerMO.disconnect();
      _clampLift();
    });
    _cornerMO.observe(document.documentElement, { childList: true, subtree: true });
  }
  function _clampLift() {
    var root = document.documentElement;
    if (!root.classList.contains('mco-autolift')) return;
    if (!document.querySelector('.maplibregl-ctrl-bottom-right')) _awaitCorners();
    var lift = MCO.metrics.get('--sheet-h') + MCO.metrics.get('--tabbar-h');
    var els = document.querySelectorAll(_LIFTED), room = [], i;
    for (i = 0; i < els.length; i++) {
      var el = els[i], top, r;
      if (el.offsetParent) {
        var host = el.offsetParent;
        top = el.offsetTop;
        r = Math.max(0, top - 8);
        var ceil = _ceilingFor(el, host);
        if (ceil > -Infinity) {
          // Resting top in viewport px: the container's padding edge + offsetTop.
          var hr = host.getBoundingClientRect();
          r = Math.min(r, Math.max(0, hr.top + host.clientTop + top - ceil - 8));
        }
      } else {
        // Fixed: the viewport top, less whatever lift is applied right now.
        var t = (getComputedStyle(el).translate || '').split(' ')[1];
        top = el.getBoundingClientRect().top - (parseFloat(t) || 0) - MCO.metrics.get('--chrome-h');
        r = Math.max(0, top - 8);
      }
      room.push(r);
      _observeLift(el);
    }
    // Written only when it changes, so a measure settles in one pass.
    for (i = 0; i < els.length; i++) {
      var v = Math.round(Math.min(lift, room[i])) + 'px';
      if (els[i].style.getPropertyValue('--lift') !== v) els[i].style.setProperty('--lift', v);
    }
  }
  window.addEventListener('resize', _clampLift);

  // A sticky navbar publishes its own height, so scroll-padding-top
  // keeps anchor targets and focused elements out from under it (WCAG 2.4.11).
  var _stickyBar = document.querySelector('.mco-navbar.is-sticky');
  if (_stickyBar) MCO.metrics.observe('--chrome-h', _stickyBar);

  /* ── Overlays: focus, inert, Esc ───────────────────────────────────────────
     Native <dialog> (MCO.initInfoModal) handles focus itself. Everything else
     that floats — drawers, sheets, popups, flyouts — gets it from here:

       var ov = MCO.overlay({
         el: panel,
         opener: function () { return btn; },  // default: whatever had focus at open()
         initialFocus: '#panel-title',         // element/selector; default: el's
                                               // [tabindex="-1"] heading, else its first
                                               // focusable, else el itself
         inert: [mapEl],                       // made inert while open ([] = non-modal);
                                               // a function is called at open()
         escape: true,                         // joins the shared Esc stack
         onClose: function () {},              // after Esc / close()
       });
       ov.open(); ov.close({ restoreFocus: true });

     ONE Esc order for the family: the topmost registered overlay handles Esc.
     A native <dialog> always wins — an overlay under an open dialog ignores
     Esc unless it lives inside the dialog. A handler that already consumed
     Esc (preventDefault — the search combobox does) stops it here too. So:
     dialog > flyout > sheet > drawer > popup, by opening
     order. Inert roots are reference-counted, so two overlays sharing a root
     release it symmetrically. Focus returns to the opener, or to
     opts.fallbackFocus / #main when the opener has left the DOM.
     MCO.overlay.isBlocking() is true while an inert-making overlay or a modal
     dialog is open: single-key shortcuts check it and stand down. */
  var _escStack = [];
  MCO.escStack = {
    push: function (fn, el) { MCO.escStack.pop(fn); _escStack.push({ fn: fn, el: el || null }); },
    pop: function (fn) { _escStack = _escStack.filter(function (e) { return e.fn !== fn; }); },
    size: function () { return _escStack.length; },
  };
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented || !_escStack.length) return;
    var top = _escStack[_escStack.length - 1];
    var dlg = document.querySelector('dialog[open]');
    if (dlg && !(top.el && dlg.contains(top.el))) return;   // the dialog owns this Esc
    e.preventDefault();
    top.fn(e);
  });

  var _inertCount = new Map();
  var _blocking = 0;
  function inertOn(el) {
    var n = _inertCount.get(el) || 0;
    if (n === 0) el.dataset.mcoWasInert = el.inert ? '1' : '0';
    _inertCount.set(el, n + 1);
    el.inert = true;
  }
  function inertOff(el) {
    var n = (_inertCount.get(el) || 0) - 1;
    if (n > 0) { _inertCount.set(el, n); return; }
    _inertCount.delete(el);
    el.inert = el.dataset.mcoWasInert === '1';
    delete el.dataset.mcoWasInert;
  }
  // Everything beside el's ancestor chain, up to <body> — the inert scope a
  // modal surface needs without inerting itself (inerting <main> when the
  // drawer lives in <main> would inert the drawer too). Live regions, the
  // toast and anything in `keep` stay live: an inert announcer can't speak.
  MCO.overlay = function (opts) {
    var el = opts.el;
    var isOpen = false;
    var opener = null;
    var roots = [];
    var blocks = false;

    function focusables(root) {
      return Array.prototype.filter.call(root.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
        'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'), function (n) {
        return !n.hidden && n.getClientRects().length > 0;
      });
    }
    function target() {
      var f = opts.initialFocus;
      if (typeof f === 'string') f = el.querySelector(f);
      if (f) return f;
      return el.querySelector('[tabindex="-1"]') || focusables(el)[0] || el;
    }
    function onEsc() { close({ restoreFocus: true, viaEsc: true }); }
    function open(o) {
      if (isOpen) return;
      isOpen = true;
      opener = (o && o.opener) || (opts.opener ? opts.opener() : document.activeElement);
      var r = typeof opts.inert === 'function' ? opts.inert() : (opts.inert || []);
      roots = Array.prototype.slice.call(r).filter(function (n) { return n && !n.contains(el); });
      roots.forEach(inertOn);
      blocks = roots.length > 0;
      if (blocks) _blocking++;
      if (opts.escape !== false) MCO.escStack.push(onEsc, el);
      if (!(o && o.focus === false)) {
        var t = target();
        if (t === el && !el.hasAttribute('tabindex')) el.tabIndex = -1;
        t.focus({ preventScroll: true });
      }
    }
    function close(o) {
      if (!isOpen) return;
      isOpen = false;
      MCO.escStack.pop(onEsc);
      roots.forEach(inertOff);
      roots = [];
      if (blocks) { _blocking--; blocks = false; }
      if (!o || o.restoreFocus !== false) {
        // <body> (a deep-link or programmatic open) and a hidden opener
        // can't take focus usefully: use the fallback.
        var usable = opener && opener !== document.body && opener.isConnected && !opener.inert &&
          opener.getClientRects().length > 0;
        var back = usable ? opener : (opts.fallbackFocus || document.getElementById('main'));
        if (back && back.focus) back.focus({ preventScroll: true });
      }
      opener = null;
      if (opts.onClose) opts.onClose(o || {});
    }
    // Retarget inertness when the scope changes (a breakpoint flip).
    function setInert(next) {
      if (!isOpen) return;
      roots.forEach(inertOff);
      if (blocks) { _blocking--; blocks = false; }
      roots = Array.prototype.slice.call(next || []).filter(function (n) { return n && !n.contains(el); });
      roots.forEach(inertOn);
      blocks = roots.length > 0;
      if (blocks) _blocking++;
    }
    return { open: open, close: close, isOpen: function () { return isOpen; }, setInert: setInert };
  };
  MCO.overlay.siblingsOf = function (el, keep) {
    keep = keep || [];
    var out = [];
    for (var node = el; node && node !== document.body && node.parentElement; node = node.parentElement) {
      Array.prototype.forEach.call(node.parentElement.children, function (sib) {
        if (sib === node || /^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(sib.tagName)) return;
        if (sib.hasAttribute('aria-live') || sib.classList.contains('mco-toast')) return;
        if (keep.some(function (k) { return k && (k === sib || sib.contains(k)); })) return;
        out.push(sib);
      });
    }
    return out;
  };
  MCO.overlay.isBlocking = function () {
    return _blocking > 0 || !!document.querySelector('dialog[open]');
  };
  /* A modal <dialog> opened from inside an open drawer or panel: the
     overlay has made the rest of the page inert, the dialog included, so
     it would open unusable (an "About this data" dialog in a legend that
     lives in the ☰ drawer). A modal dialog makes everything outside it
     inert itself, so while one is open the overlay's inert roots on its
     ancestor chain are lifted, and put back when it closes. Focus goes
     into the dialog (its close button, as MCO.initInfoModal does), and the
     browser returns it to the opener in the drawer on close. */
  var _dlgLifted = new Map();   // dialog -> [roots lifted for it]
  // Only a MODAL dialog (showModal) inerts the page itself; a non-modal one
  // (show(), an open attribute) does not, so lifting roots for it would let
  // the page behind a drawer go live. An engine without :modal lifts
  // nothing. :modal is already true when the observer runs after
  // showModal(), in Chromium and WebKit.
  function _isModal(d) { try { return d.matches(':modal'); } catch (e) { return false; } }
  function _syncDialogs() {
    Array.prototype.forEach.call(document.querySelectorAll('dialog'), function (d) {
      if (d.open && !_dlgLifted.has(d) && _isModal(d)) {
        var lifted = [];
        for (var n = d; n && n !== document.documentElement; n = n.parentElement) {
          if (_inertCount.has(n) && n.inert) { n.inert = false; lifted.push(n); }
        }
        if (!lifted.length) return;
        _dlgLifted.set(d, lifted);
        if (!d.contains(document.activeElement)) {
          var t = d.querySelector('[autofocus], .modal-close, [data-close-modal]') || d;
          if (t === d && !d.hasAttribute('tabindex')) d.tabIndex = -1;
          t.focus();
        }
      } else if (!d.open && _dlgLifted.has(d)) {
        _dlgLifted.get(d).forEach(function (n) { if (_inertCount.has(n)) n.inert = true; });
        _dlgLifted.delete(d);
      }
    });
  }
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(_syncDialogs).observe(document.documentElement,
      { subtree: true, attributes: true, attributeFilter: ['open'] });
  }
  // The chrome that stays live over a phone panel: the top bar and the
  // bottom control bar.
  function _chrome() {
    return [document.querySelector('.mco-navbar'), document.querySelector('.mco-controlbar')].filter(Boolean);
  }
  // roots, less everything in keep: a root inside (or equal to) a kept
  // element is dropped, and one that CONTAINS a kept element is replaced by
  // its children, recursively, so a wrapper around the bar and the map
  // still inerts the map. Live regions and the toast are never inerted.
  function _withoutKeep(roots, keep) {
    var out = [];
    function add(n) {
      if (!n || n.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(n.tagName)) return;
      if (n.hasAttribute('aria-live') || n.classList.contains('mco-toast')) return;
      if (keep.some(function (k) { return k.contains(n); })) return;   // n is (inside) a kept element
      if (keep.some(function (k) { return n.contains(k); })) { Array.prototype.forEach.call(n.children, add); return; }
      out.push(n);
    }
    Array.prototype.forEach.call(roots || [], add);
    return out;
  }

  /* ── Off-canvas drawer ─────────────────────────────────────────────────────
     The sanctioned home for a control-dense bar on a phone (HOUSE-STYLE §3).

       <button class="nav-btn icon-only" id="btn-drawer" aria-label="Filters"
               aria-expanded="false" aria-controls="drawer">…</button>
       <aside class="mco-drawer" id="drawer" data-side="start" aria-labelledby="drawer-title" hidden>
         <div class="mco-drawer-head"><h2 id="drawer-title" class="mco-panel-title">Filters</h2>
           <button class="modal-close" data-close-drawer aria-label="Close filters">×</button></div>
         <div class="mco-drawer-body">…</div>
       </aside>
       <div class="mco-scrim" data-scope="container" aria-hidden="true" hidden></div>

       var drawer = MCO.initDrawer({
         drawer: el, toggle: btn, scrim: scrimEl,   // scrim optional
         modal: 'compact',     // 'always' | 'compact' (off-canvas on compact, a docked
                               // column otherwise) | 'never' (off-canvas, non-modal)
         inertRoots: null,     // default: everything beside the drawer's ancestor chain;
                               // an array, or a function called each time
         initialFocus: null,   // default: first focusable inside
         onChange: function (open, docked) { map.resize(); },
       });
       → {open, close, toggle, isOpen, isDocked, destroy}

     A labelled <aside>, not role=dialog: a disclosure that, while modal-open,
     makes the rest of the page inert — so Tab can only cycle inside it and
     no focus trap is needed. Open moves focus in; close (Esc, ×, scrim, the
     toggle) returns it to the toggle or the shortcut's opener. Closed, it
     carries [hidden] after the slide-out, so nothing off-screen stays in the
     tab order or the accessibility tree. */
  MCO.initDrawer = function (opts) {
    var drawer = opts.drawer;
    var toggle = opts.toggle || null;
    var scrim = opts.scrim || null;
    var mode = opts.modal || 'compact';
    var onChange = opts.onChange || null;
    var openState = false;
    var docked = false;
    var hideTimer = null;
    var SLIDE_MS = 300;

    function modalNow() { return mode === 'always' || (mode === 'compact' && MCO.viewport.isCompact()); }
    function inertRoots() {
      if (!modalNow()) return [];
      if (typeof opts.inertRoots === 'function') return opts.inertRoots();
      return opts.inertRoots || MCO.overlay.siblingsOf(drawer, [scrim, toggle && mode === 'never' ? toggle : null]);
    }
    var ov = MCO.overlay({
      el: drawer,
      opener: function () { return document.activeElement && document.activeElement !== document.body ? document.activeElement : toggle; },
      initialFocus: opts.initialFocus,
      inert: inertRoots,
      fallbackFocus: toggle,
      onClose: function () { hide(); },
    });

    function show() {
      clearTimeout(hideTimer);
      drawer.hidden = false;
      if (scrim && modalNow()) scrim.hidden = false;
      void drawer.offsetWidth;            // reflow so the slide starts from closed
      drawer.classList.add('is-open');
    }
    function hide() {
      if (!openState) return;
      openState = false;
      drawer.classList.remove('is-open');
      if (scrim) scrim.hidden = true;
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { if (!openState && !docked) drawer.hidden = true; },
        MCO.reducedMotion() ? 0 : SLIDE_MS);
      if (onChange) onChange(false, docked);
    }
    function open() {
      if (docked || openState) return;
      openState = true;
      show();
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
      ov.open();
      if (onChange) onChange(true, docked);
    }
    function close(o) {
      if (!openState) return;
      ov.close({ restoreFocus: !o || o.restoreFocus !== false });
    }
    function toggleIt() { if (openState) close(); else open(); }

    function applyMode() {
      var shouldDock = mode === 'compact' && !MCO.viewport.isCompact();
      if (shouldDock === docked) { if (openState) ov.setInert(inertRoots()); return; }
      if (shouldDock) {
        if (openState) ov.close({ restoreFocus: false });
        docked = true;
        clearTimeout(hideTimer);
        drawer.dataset.docked = '';
        drawer.hidden = false;
        drawer.classList.remove('is-open');
        if (scrim) scrim.hidden = true;
        if (toggle) toggle.hidden = true;
      } else {
        docked = false;
        delete drawer.dataset.docked;
        drawer.hidden = true;
        if (toggle) { toggle.hidden = false; toggle.setAttribute('aria-expanded', 'false'); }
      }
      if (onChange) onChange(openState, docked);
    }

    function onDrawerClick(e) { if (e.target.closest('[data-close-drawer]')) close(); }
    function onScrim() { close(); }
    if (toggle) toggle.addEventListener('click', toggleIt);
    drawer.addEventListener('click', onDrawerClick);
    if (scrim) scrim.addEventListener('click', onScrim);
    var unsub = MCO.viewport.onChange(applyMode);
    applyMode();
    // A page that loads already off-canvas never flips docked state, so
    // without this the markup's drawer would stay visible to Tab until first
    // opened.
    if (!docked && !openState) {
      drawer.hidden = true;
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }

    return {
      open: open, close: close, toggle: toggleIt,
      isOpen: function () { return openState; },
      isDocked: function () { return docked; },
      destroy: function () {
        close({ restoreFocus: false });
        unsub();
        if (toggle) toggle.removeEventListener('click', toggleIt);
        drawer.removeEventListener('click', onDrawerClick);
        if (scrim) scrim.removeEventListener('click', onScrim);
      },
    };
  };

  /* ── Short-landscape nav rail ──────────────────────────────────────────────
     The bar becomes a rail at the RIGHT edge of a landscape phone
     (.mco-navbar[data-rail], markup in mco-theme.css §6): the whole bar on
     its side, badge, ☰, the search button, then the time controls (a
     .mco-controlbar sits at the foot of the rail). This wires its drawer,
     which opens from the right, beside the rail. The same disclosure
     model as MCO.initDrawer: while open, everything beside the drawer and
     the rail is inert, Esc / the scrim / the toggle close it and focus
     returns to the toggle. Closed it is display:none, so nothing off-screen
     is reachable; outside rail mode it is display:contents and this is idle.

       var rail = MCO.initNavRail({
         toggle: menuBtn, drawer: navDrawerEl, scrim: scrimEl,   // scrim optional
         search: { toggle: searchBtn, input: searchInput },      // optional
         onChange: function (open) {},
       });
       → {open(focusEl?, {opener}?), close({restoreFocus}), toggle, isOpen,
          isRail, isDrawerMode, destroy}

     Compact drawer (opt-in): data-rail="compact" ALSO keeps the bar one
     row — at portrait compact (MCO.viewport.COMPACT_MQ minus the rail's
     short landscape; the query is in mco-theme.css §6) and at any width
     where the full bar would wrap (.is-folded, fold-to-fit below) — in
     this order:
       logo badge (always the left edge) · the rest of .mco-rail (hot
       controls, in a row) · .mco-search-toggle (LAST in .mco-rail, pushed
       right) · ☰ (.mco-rail's FIRST child, moved to the right edge).
     .mco-nav-drawer (brand, .controls, .nav-meta) is then an off-canvas
     RIGHT drawer under the bar, opening from ☰, on the same contract: the rest of the page
     AND the rest of the bar inert (only ☰ stays live); Esc, the scrim or ☰
     close it; focus back to whichever button opened it. isDrawerMode() is
     true there, and open() works in both modes. Plain data-rail (no value)
     is a rail at short landscape and the normal bar elsewhere.

     search: the bar's .mco-search-toggle, last in .mco-rail, whose search
     field lives in the drawer. It shows in the folded bar and in the rail.
     A press opens the drawer on the input, and focus comes back to the
     search button. Don't also hand that button to
     MCO.initSearchCollapse: in a compact bar ≤640px is always rail or
     drawer mode, so the field never collapses to an overlay.

     Typing hold: while someone types (MCO.viewport's hold, above) the bar
     does not flip into the rail, and a mode change does not close an open
     drawer: it is re-anchored for the new mode instead, so the field keeps
     its focus. The bottom control bar stays live beside an open drawer, as
     the rail's own controls do.

     Focus on open: ☰ and open() with no element focus the drawer
     itself (tabindex=-1, named after ☰ while open), never its first field,
     so a phone keyboard doesn't rise over a drawer opened to browse.
     open(input) and the search button focus the field; an initialFocus
     option still wins.

     App side: a "/" shortcut checks rail.isRail() || rail.isDrawerMode()
     first and calls rail.open(searchInput); choosing a search result closes
     with {restoreFocus: false} and hands the toggle to whatever opens next;
     a drawer button that opens a dialog closes the drawer first. */
  /* Fold-to-fit: one row at every width. A compact bar
     (data-rail="compact") is .is-folded — the compact layout of mco-theme.css
     §6 — on portrait compact, AND wherever the full bar would wrap: it is
     measured unfolded, and folds when taller than FOLD_H. Never in the rail.
     Once folded it stays folded at every narrower width: at 750px and under,
     where the brand lockup collapses and could let the full bar fit again,
     it also folds if it would wrap at 751px with the lockup showing.
     Core watches every compact bar present at load (core loads at the end of
     <body>, so before first paint in practice); initNavRail watches its own.
     Re-measured on resize, on the bar's own size changes, on changes inside
     it and once web fonts land. A change fires 'mco:fold' ({detail:
     {folded}}) on the bar.

     Bar tools (opt-in): the page's own single buttons (theme, share, export,
     help) in one group, the bar's last child, after .mco-nav-drawer:
       <div class="mco-bar-tools" role="group" aria-label="Page tools">
         <button class="nav-btn" aria-label="Copy shareable link">
           <svg …/><span class="btn-label">Share</span></button>
         …
         <button class="nav-btn mco-btn-info" aria-label="Help">
           <span aria-hidden="true">?</span><span class="btn-label">Help</span></button>
       </div>
     Every child is one tool; the help button is the .mco-btn-info, named
     "Help". In the bar they are icon-only; each word must be part of the
     button's name. The row shows whatever .btn-label the app wrote: a
     button with none shows its icon alone.
     The drawer keeps its .nav-meta, even empty: it holds the right edge.
     A bar with the group folds in steps, each measured at natural widths:
       1. the full bar would wrap: it folds, the tools stay in the bar;
       2. the folded bar would wrap: every tool but help moves, together,
          into a row at the top of the drawer, where the words show;
       3. it would still wrap: help joins them.
     In the rail help stays in the column and the rest are in the drawer.
     The row is the kit's: <div class="mco-drawer-tools" role="group"
     aria-label="Page tools">, the drawer's first child while it holds
     anything. The buttons themselves move, so listeners and focus go with
     them; a focused tool that lands in a closed drawer hands focus to ☰.
     The bar carries data-tools: 'bar' (all in the bar), 'help' (help
     alone) or 'drawer' (none). 'mco:fold' carries detail.tools, and
     'mco:tools' ({detail: {tools}}) fires on the bar when it changes. A bar
     without the group is untouched. */
  var FOLD_H = 64;
  var _pcMq = window.matchMedia('(max-width: 640px) and (orientation: portrait), (max-width: 640px) and (height > 560px)');
  var _folding = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  // Typing in this bar (its drawer's search field) or with the keyboard up:
  // the fold holds (the typing hold). A trial unfold would rebuild the drawer
  // under the field; the end of typing measures again (_foldSubs).
  function _foldHeld(bar) {
    return _barHold || _kbOpen || (_touchMq.matches && _isTextField(document.activeElement) && bar.contains(document.activeElement));
  }
  var _hasWeak = typeof WeakMap !== 'undefined';
  var _toolOrder = _hasWeak ? new WeakMap() : null, _toolSeq = 0;
  var _toolRows = _hasWeak ? new WeakMap() : null;
  var _foldRoom = _hasWeak ? new WeakMap() : null;
  var _foldWatch = _hasWeak ? new WeakMap() : null;
  // The bar's tools, in the order the app wrote them, wherever they sit now.
  function _barTools(bar) {
    var group = _hasWeak && bar.querySelector(':scope > .mco-bar-tools');
    var drawer = group && bar.querySelector('.mco-nav-drawer');
    if (!drawer) return null;
    var row = _toolRows.get(bar);
    if (!row) {
      row = document.createElement('div');
      row.className = 'mco-drawer-tools';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Page tools');
      _toolRows.set(bar, row);
    }
    Array.prototype.forEach.call(group.children, function (n) {
      if (!_toolOrder.has(n)) _toolOrder.set(n, ++_toolSeq);
    });
    var items = Array.prototype.slice.call(group.children).concat(Array.prototype.slice.call(row.children));
    items.sort(function (a, b) { return _toolOrder.get(a) - _toolOrder.get(b); });
    return { group: group, drawer: drawer, row: row, items: items };
  }
  function _fillTools(parent, nodes) {
    nodes.forEach(function (n, i) {
      if (parent.children[i] !== n) parent.insertBefore(n, parent.children[i] || null);
    });
  }
  // where: 'bar' (every tool in the bar), 'help' (help alone) or 'drawer'.
  function _placeTools(t, where) {
    var inBar = [], inRow = [];
    t.items.forEach(function (n) {
      var stays = where === 'bar' || (where === 'help' && n.classList.contains('mco-btn-info'));
      (stays ? inBar : inRow).push(n);
    });
    _fillTools(t.group, inBar);
    _fillTools(t.row, inRow);
    // An empty group would still take a gap in the bar.
    t.group.hidden = !inBar.length && inRow.length > 0;
    if (!inRow.length) { if (t.row.parentNode) t.row.parentNode.removeChild(t.row); }
    else if (t.drawer.firstElementChild !== t.row) t.drawer.insertBefore(t.row, t.drawer.firstChild);
  }
  // Would the bar as it stands need a second row? Wrapping is switched on
  // for the reading, so every control is measured at its natural width.
  function _wraps(bar) {
    var keep = bar.style.flexWrap;
    bar.style.flexWrap = 'wrap';
    var tall = bar.getBoundingClientRect().height > FOLD_H;
    bar.style.flexWrap = keep;
    return tall;
  }
  // At 750px and under the brand lockup collapses. A bar that folds just
  // above that must not unfold below it, so it is measured once more with
  // the lockup showing (.is-fold-probe), at the width its contents ask for.
  var BRAND_W = 750;
  var _brandMq = window.matchMedia('(max-width: ' + BRAND_W + 'px)');
  function _foldsWider(bar) {
    if (!_brandMq.matches) return false;
    var keep = bar.style.width;
    bar.classList.add('is-fold-probe');
    bar.style.width = 'max-content';
    var wide = bar.getBoundingClientRect().width > BRAND_W + 1;
    bar.style.width = keep;
    bar.classList.remove('is-fold-probe');
    return wide;
  }
  function _roomKey(bar) {
    return bar.clientWidth + ':' + window.innerWidth + ':' + _pcMq.matches + ':' + _railShown;
  }
  // lazy: a window resize. A tools bar with the room it had last time is
  // left alone, so a phone's URL bar sliding away moves no buttons.
  function _fold(bar, lazy) {
    var was = bar.classList.contains('is-folded');
    var next;
    if (_foldHeld(bar)) return;
    var t = _barTools(bar);
    if (t && lazy && _foldRoom.get(bar) === _roomKey(bar)) return;
    var hadTools = t && (bar.getAttribute('data-tools') || 'bar');
    var active = document.activeElement;
    var focused = t && t.items.filter(function (n) { return n.contains(active); })[0] ? active : null;
    if (t) _placeTools(t, _railShown ? 'help' : 'bar');
    if (_railShown) next = false;
    else if (_pcMq.matches) next = true;
    else {
      bar.classList.remove('is-folded');
      next = bar.getBoundingClientRect().height > FOLD_H || _foldsWider(bar);
    }
    bar.classList.toggle('is-folded', next);
    if (!t) {
      if (next !== was) bar.dispatchEvent(new CustomEvent('mco:fold', { detail: { folded: next } }));
      return;
    }
    if (next && _wraps(bar)) {
      _placeTools(t, 'help');
      if (_wraps(bar)) _placeTools(t, 'drawer');
    }
    var inBar = t.group.children.length;
    var tools = inBar === t.items.length ? 'bar' : inBar ? 'help' : 'drawer';
    bar.setAttribute('data-tools', tools);
    _foldRoom.set(bar, _roomKey(bar));
    // The moves above are not the app's changes: the watcher skips them.
    var watch = _foldWatch.get(bar);
    if (watch) watch.takeRecords();
    if (focused && document.activeElement !== focused) {
      focused.focus({ preventScroll: true });
      var menu = bar.querySelector('.mco-rail > :first-child');
      if (document.activeElement !== focused && menu) menu.focus({ preventScroll: true });
    }
    if (next !== was) bar.dispatchEvent(new CustomEvent('mco:fold', { detail: { folded: next, tools: tools } }));
    if (tools !== hadTools) bar.dispatchEvent(new CustomEvent('mco:tools', { detail: { tools: tools } }));
  }
  function _watchFold(bar) {
    if (!bar || bar.getAttribute('data-rail') !== 'compact') return;
    if (_folding) { if (_folding.has(bar)) return; _folding.add(bar); }
    var raf = 0, tid = 0, lazy = true;
    // Deferred a frame: refolding inside a ResizeObserver callback would
    // resize what it observes and log a loop error. A timer backs the frame
    // up: WebKit runs no frames while a page is still loading, so a fold
    // taken before fonts and sheds would hold until the first one, seconds
    // later.
    function later(e) {
      if (!e || e.type !== 'resize') lazy = false;
      if (raf) return;
      raf = requestAnimationFrame(run);
      tid = setTimeout(run, 100);
    }
    function run() {
      if (!raf) return;
      cancelAnimationFrame(raf); clearTimeout(tid);
      raf = 0;
      var l = lazy;
      lazy = true;
      _fold(bar, l);
    }
    // The fold must be a function of the bar's content and width alone.
    // Every measure trial-unfolds (_fold), but folded, the bar's text sits
    // in the closed drawer, and a browser loads a web font only for text it
    // renders. Left alone, the faces the full bar needs would never load,
    // every trial would measure fallback widths, and the same page would
    // fold on some loads and not others. So core loads the faces the bar's
    // text uses (only
    // those; a page that shows the full bar loads them anyway) and measures
    // again when they land, or fail. Window load and changes inside the bar
    // (an app's sheds, a segmented group swapped for its <select>) measure
    // too. The bar's own class is _fold's, and an open drawer is left alone.
    var fontsSeen = {};
    function loadBarFonts() {
      if (!document.fonts || !document.fonts.load) return;
      var loads = [];
      Array.prototype.forEach.call(bar.querySelectorAll('*'), function (el) {
        var text = /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName);
        for (var n = el.firstChild; n && !text; n = n.nextSibling) text = n.nodeType === 3 && /\S/.test(n.nodeValue);
        if (!text) return;
        var cs = getComputedStyle(el);
        var f = cs.fontStyle + ' ' + cs.fontWeight + ' 16px ' + cs.fontFamily;
        if (fontsSeen[f]) return;
        fontsSeen[f] = 1;
        loads.push(document.fonts.load(f).catch(function () {}));
      });
      if (loads.length) Promise.all(loads).then(later);
    }
    function measure() { _fold(bar); }
    measure();
    loadBarFonts();
    window.addEventListener('resize', later);
    _vpSubs.add(later);
    _foldSubs.add(later);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(later).observe(bar);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
    window.addEventListener('load', later);
    if (typeof MutationObserver === 'undefined') return;
    var watch = new MutationObserver(function (recs) {
      if (bar.querySelector('.mco-nav-drawer.is-open')) return;
      // Measured now, not a frame later: this runs before the browser paints,
      // so content that would wrap the bar (live filters arriving) never shows
      // as a second row. _fold's own class change on the bar is skipped.
      for (var i = 0; i < recs.length; i++) if (recs[i].target !== bar) { loadBarFonts(); _fold(bar); return; }
    });
    watch.observe(bar, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    if (_foldWatch) _foldWatch.set(bar, watch);
  }
  Array.prototype.forEach.call(document.querySelectorAll('.mco-navbar[data-rail="compact"]'), _watchFold);

  MCO.initNavRail = function (opts) {
    var drawer = opts.drawer;
    var toggle = opts.toggle;
    var scrim = opts.scrim || null;
    var search = opts.search && opts.search.toggle ? opts.search : null;
    var onChange = opts.onChange || null;
    var bar = drawer.closest('.mco-navbar');
    var compactBar = !!bar && bar.getAttribute('data-rail') === 'compact';
    var openState = false;
    var openMode = null;
    if (compactBar) _watchFold(bar);
    // Drawer mode is the folded bar (fold-to-fit above), never the rail.
    function isDrawerMode() {
      return compactBar && bar.classList.contains('is-folded') && !MCO.viewport.isRail();
    }
    function mode() { return MCO.viewport.isRail() ? 'rail' : isDrawerMode() ? 'drawer' : null; }
    // ☰ focuses the drawer itself, not its first field: on a phone a focused
    // search field raises the keyboard over the drawer the visitor opened to
    // browse. The search button and open(input) still focus the field; an
    // explicit initialFocus is still honoured.
    var named = { role: false, label: false };
    function nameDrawer(on) {
      if (on) {
        named.role = !drawer.hasAttribute('role');
        if (named.role) drawer.setAttribute('role', 'group');
        named.label = !drawer.hasAttribute('aria-label') && !drawer.hasAttribute('aria-labelledby');
        if (named.label) drawer.setAttribute('aria-label', toggle.getAttribute('aria-label') || 'Menu');
      } else {
        if (named.role) drawer.removeAttribute('role');
        if (named.label) drawer.removeAttribute('aria-label');
        named.role = named.label = false;
      }
    }
    function inertSet(m) {
      var cbar = document.querySelector('.mco-controlbar');
      var help = bar && bar.querySelector(':scope > .mco-bar-tools > *');
      return m === 'drawer'
        ? MCO.overlay.siblingsOf(toggle, [drawer, scrim, cbar])
        : MCO.overlay.siblingsOf(drawer, [toggle, scrim, cbar, help]);
    }
    var ov = MCO.overlay({
      el: drawer,
      opener: function () { return toggle; },
      initialFocus: opts.initialFocus || drawer,
      // Rail: the rail column stays live beside the drawer, its help button
      // included. Drawer: only ☰ does; the hot controls, the search button
      // and the bar tools share its row. The bottom control bar stays live
      // in both, as part of the rail.
      inert: function () { return inertSet(openMode); },
      fallbackFocus: toggle,
      onClose: function () { hide(); },
    });
    // The drawer hangs under the bar (fixed, so measured, not assumed).
    function anchor(m) {
      if (m === 'drawer') {
        drawer.style.setProperty('--nav-drawer-top',
          Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) + 'px');
      }
    }
    function setExpanded(v) {
      toggle.setAttribute('aria-expanded', String(v));
      if (search) search.toggle.setAttribute('aria-expanded', String(v));
    }
    function hide() {
      if (!openState) return;
      openState = false;
      openMode = null;
      drawer.classList.remove('is-open');
      nameDrawer(false);
      setExpanded(false);
      if (scrim) scrim.hidden = true;
      if (onChange) onChange(false);
    }
    function open(focusEl, o) {
      var m = mode();
      if (openState || !m) return;
      openState = true;
      openMode = m;
      anchor(m);
      // display flips with the class, so the target is focusable right away.
      drawer.classList.add('is-open');
      nameDrawer(true);
      setExpanded(true);
      if (scrim) scrim.hidden = false;
      ov.open({ focus: !focusEl, opener: o && o.opener });
      if (focusEl) focusEl.focus({ preventScroll: true });
      if (onChange) onChange(true);
    }
    function close(o) {
      if (!openState) return;
      ov.close({ restoreFocus: !o || o.restoreFocus !== false });
    }
    function toggleIt() { if (openState) close(); else open(); }
    function onScrim() { close(); }
    function onSearch() {
      if (openState) close();
      else open(search.input || null, { opener: search.toggle });
    }
    function onMode() {
      if (!openState) return;
      var m = mode();
      if (m === openMode) { if (m === 'drawer') anchor(m); return; }
      // Typing hold: never close the drawer under someone typing in it. Still
      // a drawer in the new mode, it is re-anchored and keeps its focus.
      if (m && _typing()) {
        openMode = m;
        anchor(m);
        ov.setInert(inertSet(m));
        return;
      }
      close({ restoreFocus: false });
    }
    var unsub = MCO.viewport.onChange(onMode);
    if (bar) bar.addEventListener('mco:fold', onMode);
    setExpanded(false);
    toggle.addEventListener('click', toggleIt);
    if (scrim) scrim.addEventListener('click', onScrim);
    if (search) search.toggle.addEventListener('click', onSearch);
    return {
      open: open, close: close, toggle: toggleIt,
      isOpen: function () { return openState; },
      isRail: MCO.viewport.isRail,
      isDrawerMode: isDrawerMode,
      destroy: function () {
        close({ restoreFocus: false });
        unsub();
        if (bar) bar.removeEventListener('mco:fold', onMode);
        toggle.removeEventListener('click', toggleIt);
        if (scrim) scrim.removeEventListener('click', onScrim);
        if (search) search.toggle.removeEventListener('click', onSearch);
      },
    };
  };

  /* ── Bottom control bar ────────────────────────────────────────────────────
     The time controls of a map tool on a phone, and only those: a date
     stepper, photos' direction. The app owns the
     markup, a direct child of <body>; the kit owns where it sits and how
     it behaves:
       <div class="mco-controlbar" role="group" aria-label="Date">
         <button class="nav-btn mco-step" aria-label="Previous day">‹</button>
         <span class="mco-controlbar-readout" role="status">Nov 12</span>
         <button class="nav-btn mco-step" aria-label="Next day">›</button>
       </div>
     - Wherever the compact bar is folded (a portrait phone; a tablet or a
       window too narrow for the full bar), it docks at the bottom of the
       screen, clear of the home indicator (safe-area-inset-bottom).
     - In the rail (short landscape) it sits at the foot of the rail column
       at the right edge, so the same controls are in the same place in
       the bar. Above both it is hidden: the full bar carries the controls.
     - Hidden while a keyboard is up (.kb-open, MCO.keyboard).
     - Live while the station panel is open (the panel stops above it) and
       while the ☰ drawer is open (the drawer stops above it too).
     - Publishes --tabbar-h (its height while bottom-docked, else 0), so the
       toast, MapLibre's bottom corners, [data-autolift] panels and the
       station panel clear it, and --controlbar-h (its height while in the
       rail, else 0), which the rail column stops above. It turns on
       html.mco-autolift.
     Core wires every .mco-controlbar present at load; call
     MCO.initControlBar({bar}) for one added later. → {measure, destroy} */
  MCO.initControlBar = function (opts) {
    var bar = opts && opts.bar ? opts.bar : opts;
    if (!bar || bar._mcoControlBar) return bar && bar._mcoControlBar;
    document.documentElement.classList.add('mco-autolift');
    var raf = 0;
    // In the rail the control bar never covers the rail's top group.
    // --rail-top-h is what that group needs (badge, ☰, search
    // and any hot controls, at full size); the bar's max-height is the rest
    // of the screen. Short of room, the readouts go first (.is-tight,
    // visually hidden, still read), then the bar scrolls (.is-scroll, with
    // edge shadows as the affordance).
    function railTop() {
      var nav = document.querySelector('body > .mco-navbar[data-rail]');
      if (!nav || !_railShown) return 0;
      var cs = getComputedStyle(nav), rail = nav.querySelector('.mco-rail');
      var logo = nav.querySelector(':scope > .logo-link');
      var h = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0), n = 0;
      // Fractional heights, then a pixel spare: offsetHeight and
      // scrollHeight round, and a group short by half a pixel clips its
      // last button and scrolls (iPhone, 3x).
      if (logo && logo.getClientRects().length) { h += logo.getBoundingClientRect().height; n++; }
      if (rail && rail.getClientRects().length) { h += Math.max(rail.scrollHeight, rail.getBoundingClientRect().height); n++; }
      var tools = nav.querySelector(':scope > .mco-bar-tools');
      if (tools && tools.getClientRects().length) { h += tools.getBoundingClientRect().height + (parseFloat(getComputedStyle(tools).marginTop) || 0); n++; }
      return Math.ceil(h + (parseFloat(cs.rowGap) || 0) * Math.max(0, n - 1)) + 1;
    }
    // What the column's contents need. Not scrollHeight: for a frame after
    // the readouts come back, WebKit reports the clamped height, and the bar
    // then flips between tight and not on every frame.
    function need() {
      var cs = getComputedStyle(bar), n = 0;
      var h = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      Array.prototype.forEach.call(bar.children, function (k) {
        if (!k.getClientRects().length || getComputedStyle(k).position === 'absolute') return;
        h += k.getBoundingClientRect().height; n++;
      });
      return Math.ceil(h + (parseFloat(cs.rowGap) || 0) * Math.max(0, n - 1));
    }
    function fit() {
      var top = railTop();
      if (!top) {
        bar.classList.remove('is-tight', 'is-scroll');
        document.documentElement.style.removeProperty('--rail-top-h');
        return;
      }
      document.documentElement.style.setProperty('--rail-top-h', top + 'px');
      // The room is measured in the box the rail and bar are fixed to (the
      // bar sits at its bottom), as the CSS max-height is. Not innerHeight
      // or 100dvh: iOS Safari's can differ from it.
      var room = bar.getBoundingClientRect().bottom - top;
      bar.classList.remove('is-tight', 'is-scroll');
      if (need() > room) bar.classList.add('is-tight');
      if (need() > room) bar.classList.add('is-scroll');
    }
    function measure() {
      raf = 0;
      fit();
      var r = bar.getBoundingClientRect();
      var shown = r.height > 0 && r.width > 0;
      var inRail = shown && r.height > r.width;   // a column at the right edge
      MCO.metrics.set('--tabbar-h', shown && !inRail ? r.height : 0);
      MCO.metrics.set('--controlbar-h', inRail ? r.height : 0);
    }
    function later() { if (!raf) raf = requestAnimationFrame(measure); }
    measure();
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(later) : null;
    if (ro) ro.observe(bar);
    window.addEventListener('resize', later);
    var unsub = MCO.viewport.onChange(later);
    document.addEventListener('mco:keyboard', later);
    document.addEventListener('mco:fold', later, true);
    document.addEventListener('mco:tools', later, true);
    var api = {
      measure: measure,
      destroy: function () {
        if (ro) ro.disconnect();
        window.removeEventListener('resize', later);
        unsub();
        document.removeEventListener('mco:keyboard', later);
        document.removeEventListener('mco:fold', later, true);
        document.removeEventListener('mco:tools', later, true);
        MCO.metrics.set('--tabbar-h', 0);
        MCO.metrics.set('--controlbar-h', 0);
        bar._mcoControlBar = null;
      },
    };
    bar._mcoControlBar = api;
    return api;
  };
  Array.prototype.forEach.call(document.querySelectorAll('.mco-controlbar'), function (b) { MCO.initControlBar({ bar: b }); });

  /* ── Legend in the drawer ──────────────────────────────────────────────────
     On a phone (MCO.viewport.isCompact()) a floating legend traps the map:
     a 549px one is taller than a 320x568 screen. There it moves into a
     "Legend" group at the end of the ☰ drawer, and a small "Legend" button
     takes its place on the map, opening the drawer at that group. Above
     compact the floating .mco-panel stays, and the height cap applies.
       var legend = MCO.initLegendDrawer({
         panel: legendPanel,          // the floating .mco-panel
         rail: rail,                  // MCO.initNavRail's handle
         drawer: navDrawer,           // optional; default: the rail's .mco-nav-drawer
         slot: null,                  // optional element in the drawer to hold it;
                                      // default: a group the kit appends to the drawer
         button: null,                // optional; default: a .nav-btn.mco-legend-btn the
                                      // kit puts on the map where the panel sat
         label: 'Legend',
       });
       → {isInDrawer, open, place, destroy}
     The panel itself moves (its listeners, collapse and toggles come with
     it), and back to where it was above compact. The button's name is its
     visible label. open() expands a collapsed panel, opens the drawer with
     focus on the panel's title, and returns focus to the button on close. */
  var _legendSeq = 0;
  MCO.initLegendDrawer = function (opts) {
    var panel = opts.panel;
    var rail = opts.rail;
    var label = opts.label || 'Legend';
    var drawer = opts.drawer || document.querySelector('.mco-nav-drawer');
    var home = { parent: panel.parentNode, next: panel.nextSibling };
    var made = { slot: !opts.slot, button: !opts.button };
    var slot = opts.slot;
    if (!slot) {
      slot = document.createElement('section');
      slot.className = 'mco-drawer-group mco-legend-slot';
      slot.setAttribute('aria-label', label);
      drawer.appendChild(slot);
    }
    var btn = opts.button;
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-btn mco-legend-btn';
      btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
        '<path d="M9 6h11M9 12h11M9 18h11"/><rect x="3" y="4.5" width="3" height="3" rx="0.5"/><rect x="3" y="10.5" width="3" height="3" rx="0.5"/><rect x="3" y="16.5" width="3" height="3" rx="0.5"/></svg>';
      btn.appendChild(document.createTextNode(label));
      // Lifts with the map's corners over a bottom control bar (autolift).
      btn.setAttribute('data-autolift', '');
      home.parent.insertBefore(btn, panel);
    }
    if (!drawer.id) drawer.id = 'mco-nav-drawer-' + (++_legendSeq);
    btn.setAttribute('aria-controls', drawer.id);
    var inDrawer = false;
    function title() {
      var t = panel.querySelector('.mco-panel-title') || panel;
      if (!t.hasAttribute('tabindex')) t.tabIndex = -1;
      return t;
    }
    // The button takes the panel's corner as it sits on compact: the nearer
    // of top/bottom and of left/right, at the panel's distance from that
    // edge of its container. (Computed insets of a positioned box are all
    // used px values, so they can't say which side anchors it.) A panel
    // lifted by autolift is measured at rest.
    var base = null;   // the panel's corner: {v, y, h, x}
    function corner() {
      if (!made.button) return;
      var host = panel.offsetParent;
      if (!host || !panel.offsetWidth) { base = base || { v: 'bottom', y: 12, h: 'left', x: 12 }; track(); return; }
      var top = panel.offsetTop, left = panel.offsetLeft;
      var bottom = host.clientHeight - top - panel.offsetHeight;
      var right = host.clientWidth - left - panel.offsetWidth;
      base = { v: bottom <= top ? 'bottom' : 'top', y: Math.max(0, Math.round(Math.min(bottom, top))),
        h: left <= right ? 'left' : 'right', x: Math.max(0, Math.round(Math.min(left, right))) };
      track();
    }
    // Keep clear of the map's own bottom-corner controls: the attribution,
    // a scale, whatever MapLibre or the app puts in a
    // .maplibregl-ctrl-bottom-* corner, as they appear, wrap or resize, and
    // as autolift moves them. Measured live, so a corner lifted over the
    // control bar and the button lifted with it compare in place.
    var trackRaf = 0, trackTid = 0;
    function track() {
      cancelAnimationFrame(trackRaf); clearTimeout(trackTid);
      trackRaf = trackTid = 0;
      if (!made.button || !base) return;
      btn.style.top = btn.style.right = btn.style.bottom = btn.style.left = '';
      btn.style[base.h] = base.x + 'px';
      btn.style[base.v] = base.y + 'px';
      if (btn.hidden || base.v !== 'bottom' || !btn.offsetParent) return;
      var host = btn.offsetParent, br = btn.getBoundingClientRect(), push = 0;
      Array.prototype.forEach.call(host.querySelectorAll('.maplibregl-ctrl-bottom-left > *, .maplibregl-ctrl-bottom-right > *'), function (c) {
        var cr = c.getBoundingClientRect();
        if (!cr.height || cr.right <= br.left || cr.left >= br.right) return;
        if (br.bottom > cr.top - 8 && br.top < cr.bottom) push = Math.max(push, br.bottom - cr.top + 8);
      });
      if (push) btn.style.bottom = Math.round(base.y + push) + 'px';
    }
    // A frame, backed by a timer: WebKit runs no frames while a page loads.
    function retrack() {
      if (trackRaf || trackTid) return;
      trackRaf = requestAnimationFrame(track);
      trackTid = setTimeout(track, 100);
    }
    var trackRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(retrack) : null;
    var watched = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
    function watchCorners() {
      var host = btn.parentElement;
      if (!host || !trackRO) return;
      Array.prototype.forEach.call(host.querySelectorAll('.maplibregl-ctrl-bottom-left, .maplibregl-ctrl-bottom-right'), function (c) {
        if (watched && watched.has(c)) return;
        if (watched) watched.add(c);
        trackRO.observe(c);
      });
    }
    var trackMO = typeof MutationObserver !== 'undefined' ? new MutationObserver(function () { watchCorners(); retrack(); }) : null;
    if (made.button && trackMO) {
      // Corners and their controls arrive after the map loads.
      trackMO.observe(btn.parentElement, { childList: true, subtree: true });
      btn.parentElement.addEventListener('transitionend', retrack);
      window.addEventListener('resize', retrack);
      window.addEventListener('load', retrack);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(retrack);
      watchCorners();
    }
    function place() {
      var want = MCO.viewport.isCompact();
      if (want === inDrawer && panel.isConnected) { btn.hidden = !want; slot.hidden = !want; return; }
      if (want) {
        corner();
        slot.appendChild(panel);
        panel.classList.add('is-in-drawer');
      } else {
        var next = home.next && home.next.parentNode === home.parent ? home.next : null;
        home.parent.insertBefore(panel, next);
        panel.classList.remove('is-in-drawer');
      }
      inDrawer = want;
      btn.hidden = !want;
      slot.hidden = !want;
      retrack();
    }
    function open() {
      if (!inDrawer) return;
      var toggle = panel.querySelector('.mco-panel-toggle[aria-expanded="false"]');
      if (toggle) toggle.click();
      var t = title();
      rail.open(t, { opener: btn });
      // Bring the group to the top of the drawer, scrolling the drawer only.
      var dr = drawer.getBoundingClientRect(), sr = slot.getBoundingClientRect();
      drawer.scrollTop += sr.top - dr.top - 8;
    }
    btn.addEventListener('click', open);
    var unsub = MCO.viewport.onChange(place);
    place();
    return {
      isInDrawer: function () { return inDrawer; },
      open: open,
      place: place,
      destroy: function () {
        unsub();
        if (trackMO) trackMO.disconnect();
        if (trackRO) trackRO.disconnect();
        window.removeEventListener('resize', retrack);
        btn.removeEventListener('click', open);
        if (inDrawer) {
          var next = home.next && home.next.parentNode === home.parent ? home.next : null;
          home.parent.insertBefore(panel, next);
          panel.classList.remove('is-in-drawer');
          inDrawer = false;
        }
        if (made.button) btn.remove(); else btn.hidden = true;
        if (made.slot) slot.remove(); else slot.hidden = true;
      },
    };
  };

  /* ── Station panel: MCO.initSheet ──────────────────────────────────────────
     The detail surface at every width. Above compact it docks at the end
     edge, full height under the bar, and the map stays live beside it. On
     compact it is a full-height panel under the bar: from the bar's
     bottom (the top, beside a rail) to the bottom of the screen, or the top
     of the bottom control bar, and the whole width left of a rail. One
     state, no peek, no drag, no grip; the bar and the control bar stay live,
     and everything else is inert. There is no dock option:
     MCO.viewport.isCompact() decides, live across resizes.

       <section class="mco-sheet" id="sheet" aria-labelledby="sheet-title" data-state="closed" hidden>
         <div class="mco-sheet-head">
           <h2 class="mco-sheet-title" id="sheet-title" tabindex="-1">…</h2>
           <button class="modal-close" data-close-sheet aria-label="Close details">×</button>
         </div>
         <div class="mco-sheet-body">…</div>
       </section>

       var sheet = MCO.initSheet({
         sheet: el,
         publishMetric: true,  // --sheet-end (end-docked width) and --sheet-h (0) on <html>
         inertRoots: null,     // made inert while open on compact (modal there);
                               // default: everything beside the sheet's ancestor chain.
                               // An array, or a function called each time. The
                               // bar and the control bar are taken out of it whatever
                               // you pass. To keep a <dialog> the sheet opens
                               // usable (a lightbox):
                               //   () => MCO.overlay.siblingsOf(el, [lightboxDialog])
         onState: function (state) {},   // 'full' | 'closed' (never 'peek')
       });
       sheet.open({ opener: dotButton });   // → {open, close, setState, state, destroy}

     - The close button is required at every width: a visible 44px
       [data-close-sheet] in .mco-sheet-head, top right (the kit styles it;
       a console warning names a sheet without one). It is the only way to
       close on a touch screen; Esc and Back (the app's history entry) close
       it too.
     - Deprecated shims, kept until the next major release: open('peek' |
       'full', o), setState('peek') and a peekHeight option are accepted.
       Every open is the one state; state() is 'full' or 'closed'. A
       .mco-sheet-grip in old markup is hidden and inert to the kit;
       data-peek means nothing.
     - Focus: open moves it to the title (tabindex=-1); close returns it to the
       opener, else the fallback (opts.fallbackFocus, e.g. the map canvas).
     - --sheet-h stays 0 (the panel is not a bottom strip), so autolift never
       pushes the toast or a legend up under it. --z-detail tier. */
  MCO.initSheet = function (opts) {
    var sheet = opts.sheet;
    var body = sheet.querySelector('.mco-sheet-body');
    var publish = opts.publishMetric !== false;
    var state = 'closed';
    var hideTimer = null;
    var MS = 220;
    if (!sheet.querySelector('.mco-sheet-head [data-close-sheet]')) {
      console.warn('MCO.initSheet: no close button. Since 1.0.0 every .mco-sheet-head needs a visible ' +
        '[data-close-sheet] button (44px, top right) at every width.', sheet);
    }

    function compact() { return MCO.viewport.isCompact(); }
    function inertRoots() {
      if (state === 'closed' || !compact()) return [];
      var r = typeof opts.inertRoots === 'function' ? opts.inertRoots()
        : opts.inertRoots || MCO.overlay.siblingsOf(sheet);
      // The bar and the control bar stay live over the panel, even
      // when the app names its own roots: search in the bar swaps the
      // station, the time controls keep working.
      return _withoutKeep(r, _chrome());
    }
    var ov = MCO.overlay({
      el: sheet,
      initialFocus: opts.initialFocus || '.mco-sheet-title',
      inert: [],
      fallbackFocus: opts.fallbackFocus || null,
      onClose: function () { finishClose(); },
    });

    // The panel hangs under the navbar wherever it is: --chrome-h is only
    // published for a sticky bar, and an in-flow bar would cover the head.
    // Beside the rail there is nothing above it. --sheet-end is the width an
    // end-docked panel covers, so the right-hand map controls can step clear
    // of it (mco-theme.css).
    function topNow() {
      var bar = document.querySelector('.mco-navbar');
      if (!bar || !bar.getClientRects().length) return MCO.metrics.get('--chrome-h');
      if (bar.hasAttribute('data-rail') && MCO.viewport.isRail()) return 0;
      return Math.max(0, Math.round(bar.getBoundingClientRect().bottom));
    }
    function metric() {
      var shown = state !== 'closed';
      if (shown) sheet.style.setProperty('--sheet-top', topNow() + 'px');
      if (!publish) return;
      MCO.metrics.set('--sheet-h', 0);
      MCO.metrics.set('--sheet-end', shown && !compact() ? sheet.getBoundingClientRect().width : 0);
    }
    function onResize() { if (state !== 'closed') metric(); }
    window.addEventListener('resize', onResize);
    function apply() {
      state = 'full';
      sheet.dataset.state = 'full';
      if (ov.isOpen()) ov.setInert(inertRoots());
      metric();
      setTimeout(metric, MCO.reducedMotion() ? 0 : MS + 20);
      if (opts.onState) opts.onState('full');
    }
    // open(o) — or, deprecated, open('peek' | 'full', o).
    function open(st, o) {
      if (st && typeof st === 'object') { o = st; st = null; }
      clearTimeout(hideTimer);
      var wasOpen = state !== 'closed';
      sheet.hidden = false;
      sheet.classList.remove('is-leaving');
      if (!wasOpen) {
        sheet.classList.add('is-entering');
        void sheet.offsetWidth;
        requestAnimationFrame(function () { sheet.classList.remove('is-entering'); });
      }
      apply();
      if (!wasOpen) { ov.open({ opener: o && o.opener }); ov.setInert(inertRoots()); }
      else if (!o || o.focus !== false) {
        var t = sheet.querySelector('.mco-sheet-title');
        if (t) t.focus({ preventScroll: true });
      }
      if (body) body.scrollTop = 0;
    }
    function finishClose() {
      sheet.classList.add('is-leaving');
      state = 'closed';
      sheet.dataset.state = 'closed';
      metric();
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        if (state !== 'closed') return;
        sheet.hidden = true;
        sheet.classList.remove('is-leaving');
      }, MCO.reducedMotion() ? 0 : MS);
      if (opts.onState) opts.onState('closed');
    }
    function close(o) {
      if (state === 'closed') return;
      ov.close({ restoreFocus: !o || o.restoreFocus !== false });
    }
    // 'closed' closes; anything else ('full', or the deprecated 'peek') opens.
    function setState(s) {
      if (s === 'closed') { close(); return; }
      if (state === 'closed') open();
    }
    function onClick(e) { if (e.target.closest('[data-close-sheet]')) close(); }

    sheet.addEventListener('click', onClick);
    sheet.addEventListener('transitionend', function (e) { if (e.target === sheet) metric(); });
    // A flip re-applies the open state (and tells onState).
    var unsub = MCO.viewport.onChange(function () {
      if (state === 'closed') metric(); else apply();
    });

    return {
      open: open, close: close, setState: setState,
      state: function () { return state; },
      destroy: function () {
        close({ restoreFocus: false });
        unsub();
        window.removeEventListener('resize', onResize);
        sheet.removeEventListener('click', onClick);
      },
    };
  };

  /* ── Loading ───────────────────────────────────────────────────────────────
     var load = MCO.loading(mapWrap, { label: 'Loading stations', place: 'over' });
     load.start();  … load.done();  or  load.fail('Station data failed to load.', { retry: boot });
     - aria-busy on the container while loading.
     - The .mco-progress bar appears only after 300 ms, so a fast load never
       flashes it. The container must be positioned (the bar pins to its top).
     - Starting is never announced (noise). A load past 8 s announces "Still
       loading…" once; fail() announces through its danger notice, with a
       Retry button when you pass retry. */
  MCO.loading = function (container, opts) {
    opts = opts || {};
    var label = opts.label || 'Loading';
    var bar = document.createElement('div');
    bar.className = 'mco-progress';
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', label);
    bar.hidden = true;
    container.appendChild(bar);
    var showTimer = null, slowTimer = null, notice = null;
    function clear() { clearTimeout(showTimer); clearTimeout(slowTimer); bar.hidden = true; container.removeAttribute('aria-busy'); }
    return {
      element: bar,
      start: function () {
        clear();
        if (notice) { notice.close(); notice = null; }
        container.setAttribute('aria-busy', 'true');
        showTimer = setTimeout(function () { bar.hidden = false; }, opts.delayMs != null ? opts.delayMs : 300);
        slowTimer = setTimeout(function () { MCO.announce('Still loading. ' + label + '…'); }, opts.slowMs || 8000);
      },
      progress: function (pct) {
        bar.setAttribute('aria-valuenow', String(Math.round(pct)));
        bar.style.setProperty('--progress', String(Math.max(0, Math.min(100, pct))));
      },
      done: function () { clear(); if (notice) { notice.close(); notice = null; } },
      fail: function (msg, o) {
        clear();
        var retry = o && o.retry;
        notice = MCO.notice({
          tone: 'danger', text: msg, container: container, place: opts.place,
          action: retry ? { label: 'Retry', onClick: function () { notice.close(); notice = null; retry(); } } : null,
        });
        return notice;
      },
    };
  };

  /* ── Stepper ───────────────────────────────────────────────────────────────
     Prev/next buttons for a date or hour:
       var step = MCO.initStepper({ prev, next,
         onStep: function (d) { date = MCO.shiftDate(date, d); render(); },
         canStep: function (d) { return d < 0 ? date > MIN : date < MAX; },
         arrowKeys: true,      // ← / → step it too (default false)
         unit: 'day' });       // 'second' | 'minute' | 'hour' | 'day' |
                               // 'week' | 'month' | 'year' | ms
     Click and Enter/Space step once; a held pointer repeats (400 ms, then
     every 80 ms — a steady rate, no acceleration). Buttons are disabled at
     the bounds (refresh() after outside changes). Pair with a role=status
     readout of the new value. Buttons: .nav-btn.mco-step.

     ← / → (the house rule for every date stepper in the family). With
     arrowKeys, the left and right arrow keys step it from anywhere on the
     page, and its buttons carry aria-keyshortcuts="ArrowLeft" / "ArrowRight".
     ONE stepper takes the keys: of the arrowKeys steppers whose buttons are
     showing, the finest unit wins (an hour stepper beside a day stepper),
     then the first made. So two copies of one date stepper (the bar's and
     the drawer's) are safe, and an app whose arrows should drive the day,
     not the hour, leaves arrowKeys off the hour stepper. Arrows keep their
     own meaning, and nothing steps, when:
       - a modifier is held (Shift, Ctrl, Alt, Meta), or a handler already
         took the key (preventDefault: a sheet that steps stations, a frame
         stepper);
       - focus is in a field (input, select, textarea, contenteditable) or a
         video, or in a radio group, slider, spinbutton, listbox, tablist,
         menu, menubar, grid, tree, treegrid or toolbar (role or native);
         a radio a pointer just clicked steps, one reached by keyboard
         moves its choice;
       - a dialog or a blocking overlay is open (MCO.overlay.isBlocking());
       - focus is on a map that the keyboard reached (Tab): its arrows pan.
         On a map a pointer focused, ← / → step until ↑ / ↓, + / − or Tab
         show the visitor is on the keyboard after all;
       - the URL carries ?kbd=off (WCAG 2.1.4; the app's "/" too);
       - canStep says no.
     The info modal's help should say so ("step one day with ‹ and › or the
     ← and → keys; on a map you reached with Tab, the arrows pan it"). */
  var UNIT_MS = { second: 1e3, minute: 6e4, hour: 3.6e6, day: 8.64e7, week: 6.048e8, month: 2.6298e9, year: 3.15576e10 };
  var _arrowSteppers = [];
  var _arrowOn = false;
  var _ptrAt = -Infinity, _ptrFocused = null;
  var _ARROW_OWNERS = '[role="radiogroup"],[role="radio"],[role="slider"],[role="spinbutton"],[role="listbox"],' +
    '[role="tablist"],[role="menu"],[role="menubar"],[role="grid"],[role="tree"],[role="treegrid"],[role="toolbar"]';
  function _kbdOff() { return MCO.getParamLower('kbd') === 'off'; }
  function _shown(el) { return !!el && el.getClientRects().length > 0 && !el.closest('[inert]'); }
  function _arrowTarget() {
    var best = null;
    _arrowSteppers.forEach(function (s) {
      if (!_shown(s.prev) && !_shown(s.next)) return;
      if (!best || s.unit < best.unit) best = s;
    });
    return best;
  }
  function _byPointer(t) { return !!_ptrFocused && (_ptrFocused === t || _ptrFocused.contains(t)); }
  function _arrowDelta(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return 0;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return 0;
    if (MCO.overlay.isBlocking() || _kbdOff()) return 0;
    return e.key === 'ArrowLeft' ? -1 : 1;
  }
  function _arrowStep(e, d) {
    var s = _arrowTarget();
    if (!s || !s.canStep(d)) return false;
    e.preventDefault();
    s.step(d);
    return true;
  }
  function _installArrows() {
    if (_arrowOn) return;
    _arrowOn = true;
    // Focus a click, tap or pen gave is a pointer user's; Tab and assistive
    // technology fire no pointerdown. A key that moves focus (↓ in a radio
    // group) is the keyboard's.
    document.addEventListener('pointerdown', function (e) {
      if (e.isTrusted && e.pointerType) _ptrAt = e.timeStamp;
    }, true);
    document.addEventListener('focusin', function (e) {
      _ptrFocused = e.timeStamp - _ptrAt < 1000 ? e.target : null;
    }, true);
    document.addEventListener('keydown', function (e) {
      _ptrAt = -Infinity;
      if (['Tab', 'ArrowUp', 'ArrowDown', '+', '-', '='].indexOf(e.key) !== -1) _ptrFocused = null;
      // A map a pointer focused: take ← / → before MapLibre's handler (below
      // the map's container) can pan.
      var t = e.target;
      if (!t || t.nodeType !== 1 || !t.closest('.maplibregl-map') || !_byPointer(t)) return;
      var d = _arrowDelta(e);
      if (d && _arrowStep(e, d)) e.stopPropagation();
    }, true);
    window.addEventListener('keydown', function (e) {
      var d = _arrowDelta(e);
      if (!d) return;
      var t = e.target;
      if (t && t.nodeType === 1) {
        var radio = t.tagName === 'INPUT' && t.type === 'radio';
        if (radio ? !_byPointer(t) : /^(INPUT|TEXTAREA|SELECT|VIDEO|AUDIO)$/.test(t.tagName) || t.isContentEditable) return;
        if (!radio && t.closest(_ARROW_OWNERS)) return;
        if (t.closest('.maplibregl-map')) return;   // the capture handler's call
      }
      _arrowStep(e, d);
    });
  }

  MCO.initStepper = function (opts) {
    var canStep = opts.canStep || function () { return true; };
    var repeat = opts.repeat !== false;
    var holdTimer = null, held = false;
    function refresh() {
      var had = document.activeElement;
      if (opts.prev) opts.prev.disabled = !canStep(-1);
      if (opts.next) opts.next.disabled = !canStep(1);
      // Disabling the focused button would drop keyboard focus to <body>:
      // hand it to the other button, the way back from the bound.
      if (had && had.disabled && (had === opts.prev || had === opts.next)) {
        var other = had === opts.prev ? opts.next : opts.prev;
        if (other && !other.disabled) other.focus();
      }
    }
    function step(d) {
      if (!canStep(d)) { stop(); return; }
      opts.onStep(d);
      refresh();
    }
    function stop() { clearTimeout(holdTimer); holdTimer = null; }
    function wire(btn, d) {
      if (!btn) return;
      var pressing = false;
      btn.addEventListener('click', function (e) {
        // A pointer press stepped on pointerdown; this is its click, so it
        // doesn't step again. A keyboard click (detail 0) always steps, so a
        // press that never clicked (dragged off, or the bound disabled the
        // button under it) can't swallow the next Enter / Space.
        var own = held && e.detail !== 0;
        held = false;
        if (!own) step(d);
      });
      if (!repeat) return;
      btn.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || btn.disabled) return;
        held = true; pressing = true;
        step(d);
        var tick = function () { if (btn.disabled) { stop(); return; } step(d); holdTimer = setTimeout(tick, 80); };
        holdTimer = setTimeout(tick, 400);
      });
      btn.addEventListener('pointerup', function () { stop(); pressing = false; });
      // A mouse dragged off while down never clicks: drop the flag. Touch
      // fires pointerleave AFTER pointerup and before its click (the pointer
      // leaves as the finger lifts), so a leave after the release keeps it;
      // clearing it there made every tap step twice (3.0.1).
      btn.addEventListener('pointerleave', function () {
        stop();
        if (pressing) { held = false; pressing = false; }
      });
      // Scrolling took the touch over: no click follows.
      btn.addEventListener('pointercancel', function () { stop(); held = false; pressing = false; });
    }
    wire(opts.prev, -1);
    wire(opts.next, 1);
    refresh();
    var entry = null;
    if (opts.arrowKeys) {
      var u = opts.unit == null ? 'day' : opts.unit;
      entry = { prev: opts.prev, next: opts.next, canStep: canStep, step: step,
        unit: typeof u === 'number' ? u : UNIT_MS[u] || UNIT_MS.day };
      _arrowSteppers.push(entry);
      if (!_kbdOff()) {
        if (opts.prev) opts.prev.setAttribute('aria-keyshortcuts', 'ArrowLeft');
        if (opts.next) opts.next.setAttribute('aria-keyshortcuts', 'ArrowRight');
      }
      _installArrows();
    }
    return {
      refresh: refresh,
      // Stops answering ← / → (the buttons keep working).
      destroy: function () {
        if (!entry) return;
        _arrowSteppers = _arrowSteppers.filter(function (s) { return s !== entry; });
        if (opts.prev) opts.prev.removeAttribute('aria-keyshortcuts');
        if (opts.next) opts.next.removeAttribute('aria-keyshortcuts');
        entry = null;
      },
    };
  };

  // Chips and other multi-selects: a copy of arr with v added or removed.
  MCO.toggleIn = function (arr, v) {
    var i = arr.indexOf(v);
    return i === -1 ? arr.concat([v]) : arr.slice(0, i).concat(arr.slice(i + 1));
  };

  /* ── Segmented fallback ────────────────────────────────────────────────────
     A segmented group that doesn't fit below 1060px becomes a <select>,
     with one source of truth:
       MCO.initSegmentedFallback({ group, select, onChange: function (v) {} });
     group: a .seg-btns.is-radio fieldset (radios) or .seg-btns of
     [data-value][aria-pressed] buttons. Each mirrors the other, [hidden] goes
     on whichever isn't in use, and focus moves across when a breakpoint flip
     hides the focused one. Breakpoints come from the ladder only (§3).
     Returns {value, set, destroy}. */
  MCO.initSegmentedFallback = function (opts) {
    var group = opts.group, select = opts.select;
    var mq = window.matchMedia(opts.mq || '(max-width: 1060px)');
    function radios() { return Array.prototype.slice.call(group.querySelectorAll('input[type="radio"]')); }
    function buttons() { return Array.prototype.slice.call(group.querySelectorAll('[data-value]')); }
    function value() {
      var r = radios().filter(function (x) { return x.checked; })[0];
      if (r) return r.value;
      var b = buttons().filter(function (x) { return x.getAttribute('aria-pressed') === 'true'; })[0];
      return b ? b.dataset.value : select.value;
    }
    function set(v, notify) {
      radios().forEach(function (x) { x.checked = x.value === v; });
      buttons().forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.value === v)); });
      select.value = v;
      if (notify && opts.onChange) opts.onChange(v);
    }
    function onGroup(e) {
      var t = e.target.closest('input[type="radio"], [data-value]');
      if (!t) return;
      set(t.value || t.dataset.value, true);
    }
    function onSelect() { set(select.value, true); }
    function layout() {
      var narrow = mq.matches;
      var hadFocus = (narrow ? group : select).contains(document.activeElement);
      group.hidden = narrow;
      select.hidden = !narrow;
      if (hadFocus) {
        if (narrow) select.focus();
        else {
          var v = value();
          var to = radios().filter(function (x) { return x.value === v; })[0] ||
                   buttons().filter(function (x) { return x.dataset.value === v; })[0];
          if (to) to.focus();
        }
      }
    }
    group.addEventListener(radios().length ? 'change' : 'click', onGroup);
    select.addEventListener('change', onSelect);
    mq.addEventListener('change', layout);
    set(value(), false);
    layout();
    return {
      value: value,
      set: function (v) { set(v, false); },
      destroy: function () {
        group.removeEventListener('change', onGroup);
        group.removeEventListener('click', onGroup);
        select.removeEventListener('change', onSelect);
        mq.removeEventListener('change', layout);
      },
    };
  };

  /* ── Info modal (native <dialog>) ──────────────────────────────────────────
     Opener-captured focus restore (works with multiple openers), backdrop
     click to close, [data-close-modal] delegation for close buttons. Open
     puts focus on the close button (.modal-close / [data-close-modal]),
     whichever way the dialog opened.

     The UM affiliation (opt-in, 3.0.0; every help modal turns it on):
       MCO.initInfoModal({ dialog, trigger, affiliation: true })
     appends MCO.affiliation() as the box's last child. Pass {base} in place
     of true when MCO.KIT_BASE is null (a bundle).

     First-visit intro (opt-in):
       var modal = MCO.initInfoModal({ dialog, trigger,
         intro: { key: 'mco-<app>-intro', skip: hasDeepLink } });
     auto-opens the dialog once per key, at init. It stands down when skip
     is true (or a function returning true: the app knows its deep-link
     params), once focus has left <body> (the visitor has started; HOUSE-
     STYLE §4), while another dialog or a blocking overlay is open, and when
     storage is unavailable (it could not keep "once"). The seen flag is
     written as it opens. {defer: true} skips the init attempt; call
     modal.intro() later (after the map loads, say). intro() → true if it
     opened. */
  MCO.initInfoModal = function (opts) {
    var dialog = opts.dialog;
    var trigger = opts.trigger;
    var intro = opts.intro || null;
    var opener = null;

    // {affiliation: true}: the UM block goes last in the box (HOUSE-STYLE §1).
    if (opts.affiliation) {
      var box = dialog.querySelector('.info-modal-box') || dialog;
      if (!box.querySelector(':scope > .mco-affiliation')) {
        box.appendChild(MCO.affiliation(typeof opts.affiliation === 'object' ? opts.affiliation : null));
      }
    }

    // e: the trigger's click. WebKit does not focus a tapped button, so the
    // active element is then whatever held focus before (a drawer); the
    // trigger itself is the opener focus returns to.
    function open(e) {
      var a = document.activeElement;
      opener = e && e.currentTarget && e.currentTarget.focus && a !== e.currentTarget ? e.currentTarget : a;
      dialog.showModal();
      var closeBtn = dialog.querySelector('.modal-close, [data-close-modal]');
      if (closeBtn && closeBtn.focus) closeBtn.focus();
    }
    function maybeIntro() {
      if (!intro || !intro.key || dialog.open) return false;
      if (typeof intro.skip === 'function' ? intro.skip() : intro.skip) return false;
      var a = document.activeElement;
      if (a && a !== document.body && a !== document.documentElement) return false;
      if (MCO.overlay.isBlocking()) return false;
      try {
        if (localStorage.getItem(intro.key) !== null) return false;
        localStorage.setItem(intro.key, '1');
      } catch (e) { return false; }
      open();
      return true;
    }
    if (trigger) trigger.addEventListener('click', open);
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog || e.target.dataset.closeModal !== undefined) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (opener && opener.focus) opener.focus();  // a11y: return focus to the opener
      opener = null;
    });
    if (intro && !intro.defer) maybeIntro();
    return { open: open, close: function () { dialog.close(); }, intro: maybeIntro };
  };

  /* ── Over-map panel height cap ─────────────────────────────────────────────
     On a phone a legend belongs in the ☰ drawer (MCO.initLegendDrawer).
     This cap guards every floating panel at every width.
     A bottom-anchored .mco-panel (a legend) grows upward, and one taller than
     its map would push its own head, collapse toggle included, off the top
     of the screen or under the bar, where nothing could close it. A MapLibre
     control group above it on the same side (zoom, top-left by default)
     is a ceiling as well, so the legend never covers it. Core watches
     every .mco-panel present at load. When a bottom-anchored one would rise
     past the top of the room it has (its container's top, or the bottom of
     a top bar over it, whichever is lower, plus 8px),
     it gets .is-capped and --panel-max-h: it scrolls inside, with its head
     pinned (mco-theme.css). A panel that fits is never touched. If nothing
     inside it can take focus, the capped panel takes tabindex=0 so a
     keyboard can scroll it (WCAG 2.1.1). */
  var PANEL_GAP = 8;
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
    'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function _uncapPanel(panel) {
    if (!panel.classList.contains('is-capped')) return;
    panel.classList.remove('is-capped');
    panel.style.removeProperty('--panel-max-h');
    if (panel.hasAttribute('data-mco-cap-tab')) { panel.removeAttribute('tabindex'); panel.removeAttribute('data-mco-cap-tab'); }
  }
  function _capPanel(panel) {
    var cs = getComputedStyle(panel);
    if (cs.display === 'none' || cs.bottom === 'auto' || (cs.position !== 'absolute' && cs.position !== 'fixed')) {
      _uncapPanel(panel);
      return;
    }
    // The room is the container's, not the viewport's: a demo's map frame
    // lower down a scrolling page is not short of room.
    var host = cs.position === 'fixed' ? null : panel.offsetParent;
    var top = host ? host.getBoundingClientRect().top : 0;
    // A top bar over the container (a full-viewport tool's map under its
    // bar). Not on a scrolling page, where a sticky bar only passes over it,
    // nor the landscape rail, which runs beside it.
    var bar = document.querySelector('.mco-navbar');
    var scrolls = document.documentElement.scrollHeight > window.innerHeight + 1;
    if (bar && !scrolls) {
      var br = bar.getBoundingClientRect();
      if (br.height < window.innerHeight / 2 && br.bottom > top) top = br.bottom;
    }
    // A MapLibre control group above it on the same side (zoom, top-left
    // by default) is a ceiling too: the legend stops under it.
    var pr = panel.getBoundingClientRect();
    Array.prototype.forEach.call((host || document).querySelectorAll(_CEILINGS), function (c) {
      if (!c.firstElementChild) return;
      var cr = c.getBoundingClientRect();
      if (!cr.height || cr.right <= pr.left || cr.left >= pr.right || cr.bottom > pr.bottom) return;
      if (cr.bottom > top) top = cr.bottom;
    });
    var bottom = pr.bottom;
    var room = Math.max(0, Math.floor(bottom - top - PANEL_GAP));
    var natural = panel.scrollHeight + panel.offsetHeight - panel.clientHeight;
    if (natural > room + 1) {
      panel.style.setProperty('--panel-max-h', room + 'px');
      panel.classList.add('is-capped');
      if (!panel.hasAttribute('tabindex') && !panel.querySelector(FOCUSABLE)) {
        panel.tabIndex = 0;
        panel.setAttribute('data-mco-cap-tab', '');
      }
    } else {
      _uncapPanel(panel);
    }
  }
  function _watchPanel(panel) {
    var raf = 0, tid = 0;
    function run() {
      if (!raf) return;
      cancelAnimationFrame(raf); clearTimeout(tid);
      raf = 0;
      _capPanel(panel);
    }
    // A frame, backed by a timer: WebKit runs no frames while loading.
    function later() { if (raf) return; raf = requestAnimationFrame(run); tid = setTimeout(run, 100); }
    later();
    window.addEventListener('resize', later);
    window.addEventListener('load', later);
    _vpSubs.add(later);
    panel.addEventListener('transitionend', later);   // the collapse, an autolift
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(later);
      ro.observe(panel);
      Array.prototype.forEach.call(panel.children, function (c) { ro.observe(c); });
      if (panel.offsetParent) ro.observe(panel.offsetParent);
    }
    // The map's control corners arrive after this runs: re-cap when they do.
    if (typeof MutationObserver !== 'undefined' && panel.offsetParent) {
      new MutationObserver(function (recs) {
        for (var i = 0; i < recs.length; i++) {
          var t = recs[i].target;
          if (t.nodeType === 1 && /maplibregl-ctrl|maplibregl-control-container/.test(t.className)) { later(); return; }
        }
      }).observe(panel.offsetParent, { childList: true, subtree: true });
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.mco-panel'), _watchPanel);

  /* ── Collapsible panel ─────────────────────────────────────────────────────
     Wires a toggle button (gets aria-expanded) to a body element (gets
     [hidden]). Optional persistence and compact-viewport auto-collapse: on a
     phone the panel starts collapsed unless the user has expressed a
     preference — persisted or URL-driven state should win, so pass
     startCollapsed explicitly when you have one. */
  MCO.initCollapsible = function (opts) {
    var toggle = opts.toggle;
    var body = opts.body;
    var storageKey = opts.storageKey || null;
    var onChange = opts.onChange || null;

    var collapsed = false;
    if (typeof opts.startCollapsed === 'boolean') {
      collapsed = opts.startCollapsed;
    } else if (storageKey && MCO.lsGet(storageKey) != null) {
      collapsed = MCO.lsGet(storageKey) === '1';
    } else if (opts.autoCollapseOnCompact && MCO.viewport.isCompact()) {
      collapsed = true;
    }

    // Collapse animates (slide + fade via .is-collapsing in mco-theme.css),
    // THEN sets [hidden] so collapsed content leaves the tab order and the
    // accessibility tree. The timeout is a fallback in case transitionend
    // never fires (display flips, interrupted transitions).
    var ANIM_FALLBACK_MS = 300;
    function apply(persist, animate) {
      toggle.setAttribute('aria-expanded', String(!collapsed));
      if (persist && storageKey) MCO.lsSet(storageKey, collapsed ? '1' : '0');
      if (collapsed) {
        body.classList.add('is-collapsing');
        if (animate) {
          var done = false;
          var finish = function () {
            if (done) return;
            done = true;
            if (collapsed) body.hidden = true;   // unless re-expanded mid-animation
          };
          body.addEventListener('transitionend', function h(e) {
            if (e.target !== body) return;
            body.removeEventListener('transitionend', h);
            finish();
          });
          setTimeout(finish, ANIM_FALLBACK_MS);
        } else {
          body.hidden = true;
        }
      } else {
        body.hidden = false;
        if (animate) {
          body.classList.add('is-collapsing');
          void body.offsetHeight;                // reflow: start from collapsed
        }
        body.classList.remove('is-collapsing');
      }
      if (onChange) onChange(collapsed);
    }
    toggle.addEventListener('click', function () {
      collapsed = !collapsed;
      apply(true, true);
    });
    apply(false, false);

    return {
      isCollapsed: function () { return collapsed; },
      collapse: function () { collapsed = true; apply(true, true); },
      expand: function () { collapsed = false; apply(true, true); },
    };
  };

  /* ── Collapsible search ────────────────────────────────────────────────────
     Below MCO.SEARCH_COLLAPSE_MQ a navbar search field collapses into a
     disclosure button and expands as an overlay bar (styling in mco-theme.css
     §5). Keep this string in sync with the 640px block there. It matches the
     ladder's compact edge but is width-only: MCO.viewport.COMPACT_MQ also fires
     on short landscape windows, which are still wide enough for the field.

       var searchCtl = MCO.initSearchCollapse({
         wrap: document.getElementById('search-wrap'),
         toggle: document.getElementById('btn-search-toggle'),
         input: searchInput,
         onClose: hideSearchDropdown,      // app clears its own suggestions
       });

     The app keeps control of Esc precedence and of its `/` shortcut:
       if (searchCtl.isCollapsed()) searchCtl.open(); else input.focus();
     Returns {isCollapsed, isOpen, open, close, destroy}. */
  MCO.SEARCH_COLLAPSE_MQ = '(max-width: 640px)';

  MCO.initSearchCollapse = function (opts) {
    var wrap = opts.wrap;
    var toggle = opts.toggle;
    var input = opts.input;
    var onClose = opts.onClose || null;
    var mq = window.matchMedia(opts.mq || MCO.SEARCH_COLLAPSE_MQ);

    function isOpen() { return wrap.classList.contains('is-open'); }

    function open() {
      wrap.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      if (input) { input.focus(); if (input.select) input.select(); }
    }

    // restoreFocus: false when something else is about to take focus (a dialog
    // opening), so we don't yank it back to the toggle first.
    function close(o) {
      if (!isOpen()) return;
      wrap.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (onClose) onClose();
      if (input) input.value = '';
      if (!o || o.restoreFocus !== false) toggle.focus();
    }

    function onToggle() { if (isOpen()) close(); else open(); }
    // Pointerdown outside the overlay dismisses it (map, another control).
    function onDocDown(e) {
      if (!isOpen()) return;
      if (wrap.contains(e.target) || toggle.contains(e.target)) return;
      close({ restoreFocus: false });
    }
    // Widening past the breakpoint puts the field back in the bar — drop the
    // overlay state so aria-expanded can't go stale on a now-hidden toggle.
    function onMq() { close({ restoreFocus: false }); }

    toggle.addEventListener('click', onToggle);
    document.addEventListener('pointerdown', onDocDown);
    mq.addEventListener('change', onMq);

    return {
      isCollapsed: function () { return mq.matches; },
      isOpen: isOpen,
      open: open,
      close: close,
      destroy: function () {
        toggle.removeEventListener('click', onToggle);
        document.removeEventListener('pointerdown', onDocDown);
        mq.removeEventListener('change', onMq);
      },
    };
  };

  /* ── Search model ──────────────────────────────────────────────────────────
     Pure filtering + ranking for MCO.initSearchBox, ported from the
     mesonet-dashboard's comboboxModel (unit-tested there). No DOM.
       items: [{id, label, group?, keywords?, meta?}]
       MCO.searchModel.filter(items, q, limit) → {groups, flat, total, best}
     Matching is case-, accent- and apostrophe-blind ("Apsáalooke", "Rocky
     Boy's" match plain typing). Rank, best first: exact label/id/keyword ·
     label starts with the query as a whole word · label prefix · a later
     word starts with it · id/keyword prefix · label substring · id/keyword
     substring · a typo (1 edit from 5 letters, 2 from 8; numbers never).
     With no query, every item in its group, groups in first-appearance
     order; with a query, one ranked list (shorter label, then alphabetical,
     breaks ties). `best` indexes the top match in `flat`.
     Sections (also from the dashboard's model), for one field over
     two kinds of thing, such as stations and places (MCO.places):
       items: [{…, section?, queryOnly?}]
       MCO.searchModel.filter(items, q, limit, sectionLimits)
     With a query, matches sort by section (first-appearance order) before
     rank, so a weaker station still lists above a stronger place; a section
     is headed (a group named for it) only when more than one has matches;
     `best` is still the top rank (an earlier section wins a tie);
     sectionLimits ({Places: 8}) caps a section, and `total` still counts
     every match. queryOnly items are left out of the no-query list. Items
     with neither field are not affected. */
  var SM = MCO.searchModel = {};
  SM.normalize = function (s) {
    return String(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/['’`]/g, '').toLowerCase();
  };
  // Optimal-string-alignment distance, or max + 1 as soon as it must exceed max.
  SM.typoDistance = function (a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = [];
    var prev = [];
    for (var j = 0; j <= b.length; j++) prev.push(j);
    for (var i = 1; i <= a.length; i++) {
      var cur = [i];
      var rowMin = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur.push(v);
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev2 = prev;
      prev = cur;
    }
    return prev[b.length];
  };
  function typoMatch(q, texts) {
    if (q.length < 4 || /^[\d\s]+$/.test(q)) return false;
    var max = q.length >= 8 ? 2 : 1;
    var prefixes = q.length >= 5;
    return texts.some(function (t) {
      if (SM.typoDistance(q, t, max) <= max) return true;
      return prefixes && t.length > q.length && SM.typoDistance(q, t.slice(0, q.length), max) <= max;
    });
  }
  SM.matchRank = function (item, q) {
    if (q === '') return 0;
    var label = SM.normalize(item.label);
    var codes = [item.id].concat(item.keywords || []).map(SM.normalize);
    if (label === q || codes.indexOf(q) !== -1) return 0;
    if (label.indexOf(q) === 0) return /[\p{L}\p{N}]/u.test(label.charAt(q.length)) ? 2 : 1;
    var words = label.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (words.some(function (w) { return w.indexOf(q) === 0; })) return 3;
    if (codes.some(function (c) { return c.indexOf(q) === 0; })) return 4;
    if (label.indexOf(q) !== -1) return 5;
    if (codes.some(function (c) { return c.indexOf(q) !== -1; })) return 6;
    if (typoMatch(q, words.concat([label], codes))) return 7;
    return Infinity;
  };
  SM.filter = function (items, query, limit, sectionLimits) {
    limit = limit == null ? 200 : limit;
    sectionLimits = sectionLimits || {};
    var q = SM.normalize(String(query || '').trim());
    var groupIndex = new Map();
    var sectionIndex = new Map();
    items.forEach(function (it) {
      if (!groupIndex.has(it.group)) groupIndex.set(it.group, groupIndex.size);
      if (!sectionIndex.has(it.section)) sectionIndex.set(it.section, sectionIndex.size);
    });
    var matches = items.map(function (item, index) {
      return {
        item: item, index: index,
        rank: q === '' && item.queryOnly ? Infinity : SM.matchRank(item, q),
        group: groupIndex.get(item.group), section: sectionIndex.get(item.section),
      };
    }).filter(function (m) { return m.rank !== Infinity; });
    matches.sort(function (a, b) {
      if (q === '') return a.group - b.group || a.index - b.index;
      return a.section - b.section || a.rank - b.rank || a.item.label.length - b.item.label.length ||
        a.item.label.localeCompare(b.item.label) || a.index - b.index;
    });
    var perSection = new Map();
    var kept = matches.filter(function (m) {
      var cap = m.item.section == null ? undefined : sectionLimits[m.item.section];
      var n = (perSection.get(m.item.section) || 0) + 1;
      perSection.set(m.item.section, n);
      return cap == null || n <= cap;
    }).slice(0, Math.max(0, limit));
    var flat = kept.map(function (m) { return m.item; });
    var best = kept.length ? 0 : -1;
    kept.forEach(function (m, i) { if (m.rank < kept[best].rank) best = i; });
    var headed = q !== '' && new Set(flat.map(function (it) { return it.section; })).size > 1;
    var groups = [];
    flat.forEach(function (item) {
      var name = q === '' ? (item.group != null ? item.group : null)
        : headed && item.section != null ? item.section : null;
      var last = groups[groups.length - 1];
      if (last && last.name === name) last.items.push(item);
      else groups.push({ name: name, items: [item] });
    });
    return { groups: groups, flat: flat, total: matches.length, best: best };
  };
  // Next active index for a navigation key over `length` options.
  SM.stepIndex = function (current, key, length) {
    if (length <= 0) return -1;
    if (key === 'ArrowDown') return current < 0 || current >= length - 1 ? 0 : current + 1;
    if (key === 'ArrowUp') return current <= 0 ? length - 1 : current - 1;
    if (key === 'Home') return 0;
    if (key === 'End') return length - 1;
    return current;
  };
  SM.summary = function (shown, total) {
    if (total === 0) return 'No results';
    if (shown < total) return 'Showing ' + shown + ' of ' + total + ' results; type to narrow';
    return total === 1 ? '1 result' : total + ' results';
  };

  /* ── Search combobox ───────────────────────────────────────────────────────
     The APG editable combobox with list autocomplete, on the dashboard's
     model.

       <div class="mco-search">
         <span class="mco-search-icon" aria-hidden="true"></span>
         <label for="q" class="sr-only">Search stations</label>
         <input id="q" class="mco-search-input" type="search" placeholder="Search…">
         <div class="mco-search-list" hidden></div>
       </div>

       var sb = MCO.initSearchBox({
         input: q, listbox: list,             // the kit wires role/aria-* on both
         items: function () { return stations.map(function (s) {
           return { id: s.station, label: s.name, group: s.network }; }); },
         onSelect: function (id) { openStation(id); },
         value: function () { return selectedId; },   // marks the current item ✓
         label: 'Stations', limit: 200, announce: true,
         sectionLimits: { Places: 8 },        // see the search model
       });

     Keys: Down/Up open the list and wrap (Alt+Down opens in place);
     Home/End move only while navigating; Enter selects the active option;
     Esc closes and restores the text from before the list opened, or clears
     the text when the list is already closed, and stops propagation so an
     enclosing dialog or detail doesn't close too — a third Esc passes
     through. Typing makes the best match active. Focus leaving closes it.
     renderRow(item, el) customizes an option; use textContent only (the
     default is the label plus a mono item.meta || item.id). Counts are
     announced politely, debounced. After a selection the field empties
     (fillOnSelect: true leaves the label in it).
     Returns {open, close, refresh, destroy}. Composes with
     MCO.initSearchCollapse unchanged: pass sb.close as its onClose. */
  var _sbSeq = 0;
  MCO.initSearchBox = function (opts) {
    var input = opts.input;
    var list = opts.listbox;
    var limit = opts.limit || 200;
    var label = opts.label || 'Search';
    var announce = opts.announce !== false;
    var getItems = typeof opts.items === 'function' ? opts.items : function () { return opts.items || []; };
    var value = opts.value || function () { return null; };
    var base = list.id || ('mco-search-' + (++_sbSeq));
    list.id = base;

    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', base);
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('spellcheck', 'false');
    list.setAttribute('role', 'listbox');
    if (!list.hasAttribute('aria-label') && !list.hasAttribute('aria-labelledby')) list.setAttribute('aria-label', label);
    list.hidden = true;

    var isOpen = false;
    var active = -1;
    var result = { groups: [], flat: [], total: 0, best: -1 };
    var textBeforeOpen = '';
    var announceTimer = null;

    function optionId(i) { return base + '-opt-' + i; }
    function compute() { result = SM.filter(getItems(), input.value, limit, opts.sectionLimits); }

    function render() {
      list.textContent = '';
      var cur = value();
      var idx = 0;
      result.groups.forEach(function (g, gi) {
        var host = list;
        if (g.name != null) {
          host = document.createElement('div');
          host.setAttribute('role', 'group');
          var head = document.createElement('div');
          head.className = 'mco-search-group';
          head.id = base + '-g-' + gi;
          head.setAttribute('role', 'presentation');
          head.textContent = g.name;
          host.setAttribute('aria-labelledby', head.id);
          host.appendChild(head);
          list.appendChild(host);
        }
        g.items.forEach(function (item) {
          var el = document.createElement('div');
          el.className = 'mco-search-option';
          el.id = optionId(idx);
          el.setAttribute('role', 'option');
          el.setAttribute('aria-selected', String(idx === active));
          el.dataset.index = String(idx);
          if (cur != null && item.id === cur) el.classList.add('is-current');
          if (opts.renderRow) {
            opts.renderRow(item, el);
          } else {
            var l = document.createElement('span');
            l.className = 'mco-search-label';
            l.textContent = item.label;
            var m = document.createElement('span');
            m.className = 'mco-search-meta';
            m.textContent = item.meta != null ? item.meta : item.id;
            // A separator for the accessible name only: without it
            // the name and textContent run together ("Bozeman" + "HydroMet").
            // sr-only is absolutely positioned, so it is not a flex item and
            // the row's layout is unchanged.
            var sep = document.createElement('span');
            sep.className = 'sr-only';
            sep.textContent = ', ';
            el.append(l, sep, m);
          }
          host.appendChild(el);
          idx++;
        });
      });
      // The empty row and the truncation note are disabled OPTIONS, not bare
      // rows: a listbox may only own options and groups.
      var note = result.total === 0 ? 'No matches'
        : result.flat.length < result.total ? 'Showing ' + result.flat.length + ' of ' + result.total + '; type to narrow' : '';
      if (note) {
        var n = document.createElement('div');
        n.className = 'mco-search-note';
        n.setAttribute('role', 'option');
        n.setAttribute('aria-disabled', 'true');
        n.setAttribute('aria-selected', 'false');
        n.textContent = note;
        list.appendChild(n);
      }
      _sizeList(list);   // under the keyboard: the room above it
      syncActive();
    }
    function syncActive() {
      var opts_ = list.querySelectorAll('.mco-search-option');
      Array.prototype.forEach.call(opts_, function (el) {
        el.setAttribute('aria-selected', String(Number(el.dataset.index) === active));
      });
      var el = active >= 0 ? document.getElementById(optionId(active)) : null;
      if (isOpen && el) {
        input.setAttribute('aria-activedescendant', el.id);
        // Scroll the listbox only. scrollIntoView also scrolls every
        // scrolling ancestor and the page, which on a phone drags the field
        // under the keyboard or out of a drawer.
        var lr = list.getBoundingClientRect(), er = el.getBoundingClientRect();
        var top = lr.top + list.clientTop, bottom = top + list.clientHeight;
        if (er.top < top) list.scrollTop -= top - er.top;
        else if (er.bottom > bottom) list.scrollTop += Math.min(er.bottom - bottom, er.top - top);
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    }
    function say() {
      if (!announce) return;
      clearTimeout(announceTimer);
      announceTimer = setTimeout(function () {
        if (isOpen) MCO.announce(SM.summary(result.flat.length, result.total));
      }, 400);
    }
    function open(at) {
      if (!isOpen) textBeforeOpen = input.value;
      isOpen = true;
      compute();
      var cur = value();
      var curIdx = -1;
      result.flat.forEach(function (it, i) { if (curIdx < 0 && it.id === cur) curIdx = i; });
      var n = result.flat.length;
      // Typed text: the best match. Empty field: the current item, else the first.
      active = !n || at === 'none' ? -1 : at === 'last' ? n - 1 : input.value ? result.best : Math.max(0, curIdx);
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      render();
      say();
    }
    function close() {
      if (!isOpen) return;
      isOpen = false;
      active = -1;
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      clearTimeout(announceTimer);
    }
    function select(i) {
      var item = result.flat[i];
      if (!item) return;
      close();
      input.value = opts.fillOnSelect ? item.label : '';
      if (opts.onSelect) opts.onSelect(item.id);
    }

    function onInput() {
      if (!isOpen) { textBeforeOpen = ''; isOpen = true; list.hidden = false; input.setAttribute('aria-expanded', 'true'); }
      compute();
      active = result.best;
      render();
      say();
    }
    function onKeydown(e) {
      var n = result.flat.length;
      switch (e.key) {
        case 'ArrowDown':
        case 'ArrowUp':
          e.preventDefault();
          if (!isOpen) open(e.altKey ? 'none' : e.key === 'ArrowUp' ? 'last' : 'current');
          else if (!e.altKey) { active = SM.stepIndex(active, e.key, n); syncActive(); }
          return;
        case 'Home':
        case 'End':
          if (!isOpen || active < 0) return;      // leave the text caret alone
          e.preventDefault();
          active = SM.stepIndex(active, e.key, n);
          syncActive();
          return;
        case 'Enter':
          if (!isOpen || active < 0) return;
          e.preventDefault();
          select(active);
          return;
        case 'Escape':
          if (isOpen) {
            input.value = textBeforeOpen;
            close();
          } else if (input.value !== '') {
            input.value = '';
          } else {
            return;                               // pass: the enclosing surface closes
          }
          e.preventDefault();
          e.stopPropagation();
          return;
        default:
      }
    }
    function onListDown(e) { e.preventDefault(); }   // keep focus in the field
    function onListClick(e) {
      var el = e.target.closest('.mco-search-option');
      if (el) select(Number(el.dataset.index));
    }
    function onFocusOut(e) {
      var to = e.relatedTarget;
      if (to && (to === input || list.contains(to))) return;
      close();
    }

    input.addEventListener('input', onInput);
    input.addEventListener('keydown', onKeydown);
    input.addEventListener('focusout', onFocusOut);
    list.addEventListener('mousedown', onListDown);
    list.addEventListener('click', onListClick);

    return {
      open: function () { input.focus(); open('current'); },
      close: close,
      // Items changed while the list is open (data arrived): re-filter.
      refresh: function () { if (isOpen) { compute(); active = Math.min(active, result.flat.length - 1); render(); } },
      destroy: function () {
        close();
        input.removeEventListener('input', onInput);
        input.removeEventListener('keydown', onKeydown);
        input.removeEventListener('focusout', onFocusOut);
        list.removeEventListener('mousedown', onListDown);
        list.removeEventListener('click', onListClick);
      },
    };
  };

  /* ── Partner stations ──────────────────────────────────────────────────────
     Stations another network runs that fill HydroMet cells, so the maps of
     HydroMet stations show them. Today the four NDAWN stations (the North
     Dakota Agricultural Weather Network, NDSU) in northeastern Montana, in
     cells S-2, R-2, S-3 and S-4. They have no row in the Mesonet's station
     registry and no data in its API.

     Read from each station's NDAWN page (station-info.html?station=<id>:
     location, elevation, period of record) on 2026-11-18. Elevation is in
     meters, as the registry's is. County is the one the point falls in on
     map/data/mt_counties_simple.geojson. NDAWN has no public API, sends no
     CORS headers and forbids framing: a page links out and reads nothing,
     so no CSP change is needed.

     MCO.partnerStations() returns fresh rows shaped like the API's
     /stations/ rows, so dots, search, tooltips and ?station= take them
     unchanged. They count as HydroMet. Each also carries `partner`, and
     MCO.isPartnerStation(s) tests for it. An app appends them to its
     catalog and then keeps them out of anything made from Mesonet data:
     API calls by ID, latest values, health, counts. The 'ndawn-' prefix
     keeps the IDs apart from registry IDs. MCO.summary.forStation rejects
     them by design. */

  var NDAWN_BASE = 'https://ndawn.ndsu.nodak.edu';
  var NDAWN_STATIONS = [
    { id: 101, slug: 'dooley',   name: 'Dooley',   cell: 'S-2', county: 'Sheridan',  latitude: 48.83369, longitude: -104.38458, elevation: 783, since: '2017-04-13' },
    { id: 100, slug: 'redstone', name: 'Redstone', cell: 'R-2', county: 'Sheridan',  latitude: 48.82451, longitude: -104.84179, elevation: 731, since: '2017-04-12' },
    { id: 99,  slug: 'dagmar',   name: 'Dagmar',   cell: 'S-3', county: 'Sheridan',  latitude: 48.55549, longitude: -104.34760, elevation: 642, since: '2017-04-12' },
    { id: 90,  slug: 'froid',    name: 'Froid',    cell: 'S-4', county: 'Roosevelt', latitude: 48.25794, longitude: -104.49668, elevation: 656, since: '2015-09-17' },
  ];

  // New objects on every call: an app may add fields to its rows.
  MCO.partnerStations = function () {
    return NDAWN_STATIONS.map(function (n) {
      return {
        station: 'ndawn-' + n.slug,
        name: n.name,
        sub_network: 'HydroMet',
        status: 'active',
        ace_grid: n.cell,
        county: n.county,
        latitude: n.latitude,
        longitude: n.longitude,
        elevation: n.elevation,
        date_installed: n.since,
        partner: {
          network: 'NDAWN',
          operator: 'NDSU',
          id: n.id,
          homeUrl: NDAWN_BASE + '/',
          stationUrl: NDAWN_BASE + '/station-info.html?station=' + n.id,
          currentUrl: NDAWN_BASE + '/current/' + n.slug + '.html',
        },
      };
    });
  };

  MCO.isPartnerStation = function (s) { return !!(s && s.partner); };

  // A station's name as a page shows it. A partner's says whose it is,
  // since its dot looks like every other: 'Froid (NDAWN)'.
  MCO.stationName = function (s) {
    if (!s) return '';
    var name = s.name || s.station;
    return s.partner ? name + ' (' + s.partner.network + ')' : name;
  };

  // The links a partner's detail shows in place of the dashboard and API
  // links, as [{label, href}]; null for a Mesonet station.
  MCO.partnerLinks = function (s) {
    if (!s || !s.partner) return null;
    return [
      { label: 'Current conditions', href: s.partner.currentUrl },
      { label: s.partner.network + ' station page', href: s.partner.stationUrl },
    ];
  };

  /* ── URL state ─────────────────────────────────────────────────────────────
     Convention (HOUSE-STYLE.md §4): read once at boot with precedence
     URL param > localStorage > default, validating every value; mirror state
     back on every mutation and map moveend. Two writers:
       replaceUrlState — view adjustments: camera, filters, theme, date.
       pushUrlState    — drill-down, where Back should undo: a station detail
                         opening from a "no detail" state, a section switch.
     onUrlState(fn) is the read side for Back/Forward. */

  MCO.urlParams = function () { return new URLSearchParams(location.search); };

  MCO.getParamLower = function (key, params) {
    var v = (params || MCO.urlParams()).get(key);
    return v == null ? null : v.toLowerCase();
  };

  // Split a list param on commas/whitespace ('+' arrives as a space).
  MCO.splitTokens = function (raw) {
    return raw == null ? null
      : raw.split(/[,\s]+/).filter(Boolean).map(function (s) { return s.toLowerCase(); });
  };

  // The URL for params: a clean pathname (no '?') when params is empty, so an
  // all-defaults view has a tidy URL. keepHash carries the current #fragment
  // over (a tab kept in the hash); without it the hash is dropped. Flipping
  // that default is a major change.
  function urlFor(params, opts) {
    var qs = new URLSearchParams(params).toString();
    return location.pathname + (qs ? '?' + qs : '') + (opts && opts.keepHash ? location.hash : '');
  }

  // Mirror state into the query string without adding a history entry.
  // history.state is kept, so a replace while a
  // pushed detail is open doesn't erase what pushUrlState stored. Pass
  // {state} to set it.
  MCO.replaceUrlState = function (params, opts) {
    var state = opts && 'state' in opts ? opts.state : history.state;
    history.replaceState(state, '', urlFor(params, opts));
  };

  // A new history entry, so Back undoes it. For drill-down only: push
  // on the FIRST step from a "no detail" state and replace while the detail
  // stays open, or every station click floods the history (§4). {state} is
  // stored on the entry — mark it ({mcoDetail: id}) so a close button can
  // tell it may history.back() instead of leaving a dead entry behind.
  MCO.pushUrlState = function (params, opts) {
    history.pushState(opts && 'state' in opts ? opts.state : null, '', urlFor(params, opts));
  };

  // Back/Forward: fn(URLSearchParams, hash, state) whenever the URL changes
  // under the app — popstate, and hashchange for a hand-edited fragment. One
  // navigation fires both events in some browsers; fn runs once per distinct
  // URL. The app re-applies its state from the params, closes or opens its
  // detail, and announces the restored view (§5.1). Note the skip link
  // changes the hash to #main: ignore hashes that aren't yours. Returns an
  // unsubscribe function.
  MCO.onUrlState = function (fn) {
    // A fragment navigation fires popstate, then hashchange, for one URL:
    // remember what popstate delivered and skip only that paired hashchange.
    var popped = null;
    function deliver() {
      fn(new URLSearchParams(location.search), location.hash, history.state);
    }
    function onPop() { popped = location.href; deliver(); }
    function onHash() {
      var paired = popped === location.href;
      popped = null;
      if (!paired) deliver();
    }
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHash);
    return function () {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onHash);
    };
  };
})();
