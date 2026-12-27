/* ===========================================================================
   CPL Fact Sheet — "Curate" editable overlay (standalone)
   ---------------------------------------------------------------------------
   Lets an allowed reviewer edit / hide / add / delete / reorder content boxes
   (and images) on the public Fact Sheet — without a code change. The baked HTML
   in index.html is ALWAYS the fallback: an empty overrides table = the page
   exactly as authored.

   Section policy
   --------------
   • EXCLUDE_SECTIONS  — no boxes, no Add, no box order:
       #statewide-exhibits  — the Statewide CRs section (owned by statewide_recs_render.js).
                              Its own prose (the section-level <p> and the .note) IS
                              editable (PROSE_ONLY_SECTIONS); the program-area grid
                              and its exhibit lists stay the renderer's.
       #contents            — the table of contents (chrome). Each Contents label is
                              a text-only block (Sam, 2026-10-30: "the content and its
                              Contents labels, never the section headings or the
                              links"): the words change, the href never does.
   • MOVE_ONLY_SECTIONS — boxes are MOVEABLE + DELETABLE but NOT text-editable:
       #progress            — the live, data-bound headline KPI grid. Editing a
                              live number makes no sense, but a reviewer can
                              reorder the cards / hide one. The section's own
                              prose (its lede) is editable.
   • Links and headings — a save keeps every link's address (lockLinks), and no
       box holds a section's <h2> (sanitize drops one), so neither is in reach.
   • everything else      — full edit + move + hide/delete + ＋Add box (per grid)
       This now INCLUDES the live Veteran-Sprint outcome stats: a reviewer can
       edit them (an edit replaces the live binding with static text) and move /
       add boxes around them.
   • data tables (#funding's budget table) — HIDE-ONLY (a single ✕ to hide it),
       since it mirrors the Budget tab and isn't hand-edited here.

   Whole-section hide
   ------------------
   Each reorderable section gets a "🙈 Hide section" toggle in curate mode
   (top-right, beside the ⠿ move handle). Hiding writes a reserved
   "<sectionId>|__hidden" override and marks the section + its Contents link
   .fs-ov-hidden, so it's display:none for visitors, ghosted+un-hideable in
   curate mode, and suppressed in BOTH reports (Print + the ⬇ Word export).

   Stable keys
   -----------
   Every box gets a STABLE key at load by walking the DOM (`data-fsk`), derived
   from its section id + a slug of its STATIC text — text inside [data-bind] live
   elements is excluded, so a KPI / Vet-Sprint key doesn't churn when the daily
   metric value changes. Keys are computed BEFORE any override is applied, so they
   don't drift when a box is edited. → index.html needs NO per-box markup.

   Trust model: override `html` is injected as innerHTML for all visitors, but
   ONLY allowed reviewers can write it (RLS via is_allowed_reviewer()) — the same
   reviewer-trust boundary as item_updates / curator notes. The anon key can read,
   never write. All reviewer HTML is allowlist-sanitized before display.

   Button visibility
   -----------------
   The ✎ Curate button is shipped HIDDEN and revealed only for a signed-in
   reviewer (or via ?curate=1). That is a PRESENTATION choice, not a security
   one — the RLS above is the gate, and always was. See the "Who sees the Curate
   button" block below for the two entry paths and why both are needed.
   =========================================================================== */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://hvuwhnbuahrtptokpqfh.supabase.co';
  var SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM';
  var REST = SUPABASE_URL + '/rest/v1';
  var PAGE = 'fact-sheet';

  // Sections hands-off entirely.
  var EXCLUDE_SECTIONS = { 'statewide-exhibits': 1, 'contents': 1 };
  // Sections whose boxes are moveable + deletable but NOT text-editable.
  var MOVE_ONLY_SECTIONS = { 'progress': 1 };
  // Excluded sections whose own prose (section-level p/ul/ol and .note) is still
  // editable; everything else in them stays hands-off.
  var PROSE_ONLY_SECTIONS = { 'statewide-exhibits': 1 };
  // The "box" units a reviewer can edit (outermost wins; section-level p/ul/ol
  // added separately below). `.kpi` is included so the KPI cards become move/
  // delete blocks (MOVE_ONLY_SECTIONS keeps them non-editable).
  var BOX_SEL = '.card, .res, .stat, .kpi, .note, .person, .strategy, figcaption';

  var API = {
    _blocks: [],          // [{ el, key, sectionId, baked, label, live, noEdit, isTable, movable, gridSig, added }]
    _byEl: null,          // Map el -> block
    _overrides: {},       // key -> { html, hidden }
    _curating: false,
    _justAuthed: false,
    _editing: null        // block currently open in the dock
  };

  // ── Grids: a box's parent flex/grid container ──────────────────────────────
  // A box inside one of these is "grid-managed" (draggable + part of the saved
  // order + its grid gets a ＋Add box button). A box whose parent is the <section>
  // itself is a section-level box (editable + hideable, but not in any grid order).
  var GRID_CONTAINER_SEL = '.cols-2, .stat-grid, .res-grid, .team-grid, .kpi-grid';
  var GRID_BOX_SEL_ANY = '.res, .card, .stat, .note, .person, .strategy, .kpi';
  function gridContainers(sec) {
    var out = [], els = sec ? sec.querySelectorAll(GRID_CONTAINER_SEL) : [];
    for (var i = 0; i < els.length; i++) out.push(els[i]);
    return out;
  }
  function closestGrid(el, sec) {
    var g = el && el.closest && el.closest(GRID_CONTAINER_SEL);
    return (g && sec && sec.contains(g)) ? g : null;
  }
  function gridForSig(sec, sig) {
    var m = /^g(\d+)$/.exec(sig || '');
    if (!m) return null;
    return gridContainers(sec)[+m[1]] || null;
  }
  function firstBoxIn(grid) { return grid && grid.querySelector ? grid.querySelector(GRID_BOX_SEL_ANY) : null; }
  // A block a reviewer can open in the text editor: not a move-only KPI, not a
  // table (hide-only), not an image (its own bar).
  function canEditHtml(bl) { return !!bl && !bl.noEdit && !bl.isTable && !isImgBlock(bl); }
  // A section-level prose element: a <p>/<ul>/<ol>, or a .note, whose parent is
  // the <section> itself.
  function isSectionProse(el, sec) {
    if (!el || el.parentElement !== sec) return false;
    var tag = el.tagName;
    return tag === 'P' || tag === 'UL' || tag === 'OL' || !!(el.classList && el.classList.contains('note'));
  }

  // ── Contents labels ────────────────────────────────────────────────────────
  // Each link in #contents nav.toc is a text-only block keyed by its href
  // ("contents|toc|<slug>"), so the key holds when the label changes. Its
  // override html is plain text, applied with textContent: no markup, and the
  // href is never written.
  var TOC_PREFIX = 'contents|toc|';
  function isTocKey(k) { return (k || '').indexOf(TOC_PREFIX) === 0; }
  function tocSlug(href) {
    href = String(href || '');
    if (href.charAt(0) === '#') return slug(href.slice(1)) || 'link';
    var path = href.split(/[?#]/)[0].replace(/\/+$/, '');
    return slug(path.split('/').pop().replace(/\.[a-z0-9]+$/i, '')) || 'link';
  }
  function plainText(s) { return norm(String(s == null ? '' : s).replace(/<[^>]*>/g, ' ')); }

  // ── Add / delete / reorder boxes ───────────────────────────────────────────
  // Net-new boxes a reviewer inserts + a section's drag order ride the SAME
  // factsheet_overrides table via reserved key namespaces — no schema migration:
  //   added box    "<sectionId>|add|<kind>|<gridSig>|<token>"  (html = its innerHTML)
  //   box order    "<sectionId>|__order"                       (html = JSON array of keys)
  // The <gridSig> ("g0","g1",…) records WHICH grid in the section the box belongs
  // to, so a section with several grids (e.g. #what-is-cpl: the cols-2 cards AND
  // the CPL-Bump stat-grid) materializes each added box into the right grid. An
  // older "<sectionId>|add|<kind>|<token>" key (no gridSig) falls back to grid 0.
  var GRID_KINDS = ['res', 'card', 'stat', 'note', 'person', 'strategy'];
  var _addCounter = 0;
  function isAddedKey(k) { return /\|add\|/.test(k || ''); }
  function isOrderKey(k) { return /\|__order$/.test(k || ''); }
  // Whole-section drag order — a reserved PAGE-level key (a single token, NOT a
  // "<sid>|__order" box-order key), so isOrderKey / isAddedKey / isImgKey /
  // materializeAdded all ignore it. html = JSON array of section ids, top→bottom.
  // Only applySectionOrder / persistSectionOrder touch it (see the section-reorder
  // block). It's re-applied for EVERY visitor on load; dragging is reviewer-only.
  var SECTION_ORDER_KEY = '__section_order__';
  // Whole-section HIDE — a reserved per-section key "<sectionId>|__hidden"
  // (hidden=true|false; html unused), parallel to "<sectionId>|__order". Inert to
  // the box/order/img machinery (isAddedKey / isOrderKey / isImgKey / materializeAdded
  // all ignore it). A hidden section is marked with .fs-ov-hidden — the same class a
  // hidden box uses — so it is display:none for every visitor (ghosted + un-hideable
  // in curate mode), AND it is stripped from the Word export + hidden in Print. So a
  // section hidden here is suppressed in EVERY reporting path with no extra plumbing.
  // Applied for every visitor on load (applySectionHidden); the button is reviewer-only.
  var SECTION_HIDDEN_SUFFIX = '|__hidden';
  function sectionHiddenKey(sid) { return sid + SECTION_HIDDEN_SUFFIX; }
  function isSectionHiddenKey(k) { return /\|__hidden$/.test(k || ''); }
  function genToken() { return 'b' + Date.now().toString(36) + (_addCounter++).toString(36); }
  function primaryKind(el) {
    for (var i = 0; i < GRID_KINDS.length; i++)
      if (el && el.classList && el.classList.contains(GRID_KINDS[i])) return GRID_KINDS[i];
    return 'res';
  }
  function boxContainer(sec) { return gridContainers(sec)[0] || sec; }
  // Clone a section's representative box and swap its visible text for sample
  // placeholders, so a new box always matches that section's exact format.
  function sampleInner(tpl) {
    var clone = tpl.cloneNode(true);
    // The template is a LIVE box — in curate mode it carries chrome; strip any
    // copied chrome so the new box's saved HTML is clean content only.
    var chrome = clone.querySelectorAll ? clone.querySelectorAll('.fs-del, .fs-add, .fs-add-img, .fs-imgbar') : [];
    for (var d = 0; d < chrome.length; d++) {
      if (chrome[d].remove) chrome[d].remove();
      else if (chrome[d].parentNode) chrome[d].parentNode.removeChild(chrome[d]);
    }
    try {
      var w = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT, null, false), n, first = true, list = [];
      while ((n = w.nextNode())) list.push(n);
      for (var i = 0; i < list.length; i++) {
        if (!norm(list[i].nodeValue)) continue;
        list[i].nodeValue = first ? 'New item' : 'Sample text — click to edit.';
        first = false;
      }
    } catch (e) {}
    var as = clone.querySelectorAll ? clone.querySelectorAll('a') : [];
    for (var a = 0; a < as.length; a++) as[a].setAttribute('href', '#');
    return clone.innerHTML;
  }

  // ── Images: a reviewer-managed <figure> layer ──────────────────────────────
  // Bytes go to the PUBLIC Supabase Storage bucket 'factsheet-images' (writes
  // gated by is_allowed_reviewer()); the override stores the URL. A reviewer-added
  // figure rides the SAME factsheet_overrides table keyed "<sectionId>|img|<token>"
  // (html = its inner HTML); a baked <figure> gets a stable "<sectionId>|fig|<sig>"
  // key for resize/replace/hide. Resize = the <img width> attribute (frame follows).
  var IMG_BUCKET = 'factsheet-images';
  var IMG_PUBLIC = SUPABASE_URL + '/storage/v1/object/public/' + IMG_BUCKET + '/';
  var IMG_WIDTHS = [['S', 220], ['M', 360], ['L', 540], ['Full', 0]];
  var IMG_MIME = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
  function isImgKey(k) { return /\|img\|/.test(k || ''); }
  function isFigKey(k) { return /\|fig\|/.test(k || ''); }
  function isImgBlock(bl) { return !!(bl && (bl.isImg || isImgKey(bl.key) || isFigKey(bl.key))); }

  // ─── JWT helpers ───────────────────────────────────────────────────────────
  function b64urlJson(seg) {
    try { return JSON.parse(atob(seg.replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { return null; }
  }
  function jwtPayload(t) {
    if (typeof t !== 'string') return null;
    var p = t.split('.'); return p.length === 3 ? b64urlJson(p[1]) : null;
  }
  function isValidJwt(t) { return !!jwtPayload(t); }
  function jwtExp(t) { var p = jwtPayload(t); return (p && p.exp) ? p.exp : 0; }
  function jwtEmail(t) { var p = jwtPayload(t); return (p && p.email) ? p.email : ''; }

  // ─── Auth (shared cpl_sb session) ──────────────────────────────────────────
  function getSession() {
    try {
      var s = JSON.parse(sessionStorage.getItem('cpl_sb') || 'null');
      if (s && isValidJwt(s.access_token)) return s;
    } catch (e) {}
    return null;
  }
  function isReviewer() { return !!getSession(); }

  /* ─── Who sees the Curate button ────────────────────────────────────────────
   *
   * Sam, 2026-08-20: "hide the Curate button so the public doesn't see it… but
   * I would like it to be available somehow for the MAP team to curate."
   *
   * THIS IS PRESENTATION, NOT SECURITY, and the distinction is worth writing
   * down where the next person will read it. The button was never the gate:
   * every write to factsheet_overrides is RLS'd to is_allowed_reviewer(), the
   * anon key can read and never write, and THIS FILE IS SERVED PUBLICLY — so
   * anyone who opens it learns the reveal switch below. What hiding buys is that
   * a visitor stops being offered a control they cannot use, and stops being
   * asked for a "reviewer email" they do not have. Nothing here should ever be
   * mistaken for a second line of defence, and no future change should start
   * relying on it as one.
   *
   * Two ways in, checked in this order:
   *
   *   1. A LIVE REVIEWER SESSION — the normal path, and the one to prefer.
   *      cpl_session.js (loaded ahead of this file) shares the COBI session
   *      across every browser tab of this origin — localStorage canonical,
   *      mirrored into each tab's sessionStorage, which is where getSession()
   *      already looks. So a curator who signed in on COBI (About → reviewer
   *      sign-in) and opened the Fact Sheet from the Share menu simply finds the
   *      button here, with nothing new to learn.
   *
   *   2. ?curate=1 — the escape hatch, and the reason the session path alone is
   *      not enough. Hiding the button ALSO hides the only way to START signing
   *      in, which strands a curator on a new laptop or one past the keeper's
   *      30-day cap. The param is stripped from the address bar the moment it is
   *      read (the same treatment captureHash() gives an access token, for the
   *      same reason: the URL a curator copies out of their own bar should be
   *      the public one) and remembered per browser. ?curate=0 forgets it.
   *
   * The in-memory flag is deliberate: a browser with localStorage unavailable
   * (private mode) still honours ?curate=1 for that pageview.
   */
  var REVEAL_KEY = 'cpl_fs_curate';
  var _revealed = false;

  function stripCurate(search) {
    try {
      var qs = new URLSearchParams(search || '');
      qs.delete('curate');
      var out = qs.toString();
      return out ? '?' + out : '';
    } catch (e) { return search || ''; }
  }

  function captureReveal() {
    var v = null;
    try { v = new URLSearchParams(location.search || '').get('curate'); } catch (e) {}
    if (v === null) {                       // no switch in the URL — use what this browser remembers
      try { _revealed = localStorage.getItem(REVEAL_KEY) === '1'; } catch (e) {}
      return;
    }
    _revealed = (v === '1');
    try {
      if (_revealed) localStorage.setItem(REVEAL_KEY, '1');
      else localStorage.removeItem(REVEAL_KEY);
    } catch (e) {}
    try {
      if (history.replaceState) {
        history.replaceState(null, '', location.pathname + stripCurate(location.search) + (location.hash || ''));
      }
    } catch (e) {}
  }

  // A signed-in reviewer always sees it; everyone else needs the switch.
  function isRevealed() { return _revealed || isReviewer(); }

  // Mint the session if we landed from a magic link (standalone — no COBI app to
  // process the callback for us). Idempotent with the other curator tabs.
  function captureHash() {
    try {
      var h = location.hash || '';
      if (h.indexOf('access_token=') === -1) return;
      var p = new URLSearchParams(h.replace(/^#/, ''));
      var at = p.get('access_token');
      if (!at) return;
      var sess = { access_token: at, refresh_token: p.get('refresh_token') || '', email: jwtEmail(at) };
      sessionStorage.setItem('cpl_sb', JSON.stringify(sess));
      API._justAuthed = true;
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    } catch (e) {}
  }

  // Refresh a near-expired access token BEFORE a write (the StarPort fix —
  // a format-valid-but-expired JWT 401s saves silently). See
  // docs/kb-notes/methodology-refresh-token-before-write.md.
  /* ONE REFRESHER (2026-12-04). GoTrue rotates refresh tokens, and a second exchange of a rotated one revokes the
   * whole session (a reviewer session revoked Dec 4, 8:02 AM PT: refresh_token_already_used). When the
   * cpl_session.js keeper is on the page, it alone exchanges; this module keeps its own exchange only as the
   * fallback for a page without the keeper. tests/session_one_refresher.test.js guards it. */
  function keeper() { var K = window.CPL_SESSION; return K && typeof K.ensureFresh === 'function' ? K : null; }
  function ensureFresh() {
    var s = getSession();
    if (!s) return Promise.resolve(null);
    var exp = jwtExp(s.access_token);
    if (exp && (exp * 1000 - Date.now() > 60000)) return Promise.resolve(s);
    if (!s.refresh_token) return Promise.resolve(s);
    var K = keeper();
    if (K) {
      // This page dates a token by its JWT; the keeper dates it by `exp` and reads an undated session as fresh.
      // Hand the keeper the JWT's date first, so it renews what this page judged expiring, but ONLY when the
      // keeper's own record (after it syncs with the shared copy) holds this same, undated token. This tab's
      // copy can be stale: a sibling tab may have rotated it, and adopting it would overwrite the rotated
      // shared record with a consumed token (COBIx on #4192). shared_since rides along, so the cap holds.
      if (typeof K.sync === 'function') K.sync();
      var cur = typeof K.get === 'function' ? K.get() : null;
      if (!s.exp && exp && cur && !cur.exp && cur.refresh_token === s.refresh_token && typeof K.adopt === 'function') {
        K.adopt({ access_token: cur.access_token, refresh_token: cur.refresh_token, email: cur.email,
          shared_since: cur.shared_since,
          expires_in: String(Math.floor((exp * 1000 - Date.now()) / 1000)) });
      }
      return Promise.resolve(K.ensureFresh());
    }
    return fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (tok) {
      if (tok && tok.access_token) {
        s.access_token = tok.access_token;
        s.refresh_token = tok.refresh_token || s.refresh_token;
        if (tok.access_token) s.email = jwtEmail(tok.access_token) || s.email;
        try { sessionStorage.setItem('cpl_sb', JSON.stringify(s)); } catch (e) {}
        return s;
      }
      try { sessionStorage.removeItem('cpl_sb'); } catch (e) {}
      return null;
    }).catch(function () { return s; });
  }

  function signIn() {
    var email = window.prompt('Curator sign-in — enter your reviewer email for a magic link:');
    if (!email) return;
    var redirect = encodeURIComponent(location.origin + location.pathname);
    fetch(SUPABASE_URL + '/auth/v1/otp?redirect_to=' + redirect, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, create_user: false })
    }).then(function (r) {
      window.alert(r.ok ? 'Check your email for the magic link, then reopen this page from it.'
                        : 'Sign-in failed (are you an allowed reviewer?).');
    }).catch(function () { window.alert('Sign-in request failed.'); });
  }

  function signOut() {
    try { sessionStorage.removeItem('cpl_sb'); } catch (e) {}
    setCurating(false);
    updateButton();
  }

  function authHeaders(s) {
    return { apikey: SUPABASE_ANON, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' };
  }

  // ─── Stable per-box keys ───────────────────────────────────────────────────
  function norm(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  function slug(s) {
    return norm(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  }
  // Text of the box EXCLUDING any [data-bind] live values, so the stable key
  // doesn't churn when the daily metric value changes (KPI cards / Vet-Sprint
  // stats key off their static label/caption, not the live number).
  function stableText(el) {
    if (!el) return '';
    if (el.hasAttribute && el.hasAttribute('data-bind')) return '';
    if (!el.querySelector || !el.querySelector('[data-bind]')) return el.textContent || '';
    var clone = el.cloneNode(true);
    var live = clone.querySelectorAll ? clone.querySelectorAll('[data-bind]') : [];
    for (var i = 0; i < live.length; i++) { if (live[i].parentNode) live[i].parentNode.removeChild(live[i]); }
    return clone.textContent || '';
  }
  function blockSig(el) { return slug((stableText(el) || '').slice(0, 80)) || 'blk'; }

  function isLive(el) {
    if (el.hasAttribute && el.hasAttribute('data-bind')) return true;
    return !!(el.querySelector && el.querySelector('[data-bind]'));
  }

  // Walk every non-excluded main > section and collect its outermost editable
  // boxes (+ the budget table as a hide-only block, + image figures). Pure of
  // side effects except stamping data-fsk + caching baked HTML.
  function collectBlocks() {
    var blocks = [], counts = {};
    var secs = document.querySelectorAll('main > section');
    for (var i = 0; i < secs.length; i++) {
      var sec = secs[i];
      var sid = sec.id || ('sec' + i);
      var proseOnly = !!PROSE_ONLY_SECTIONS[sid];
      if (EXCLUDE_SECTIONS[sid] && !proseOnly) continue;
      if (sec.classList && sec.classList.contains('no-print')) continue;
      var moveOnly = !!MOVE_ONLY_SECTIONS[sid];
      var grids = proseOnly ? [] : gridContainers(sec);

      // Candidate boxes + section-level prose/lists. A prose-only section gives
      // only its section-level prose.
      var cand = [], seen = [];
      var push = function (el) { if (seen.indexOf(el) === -1) { seen.push(el); cand.push(el); } };
      var boxes = proseOnly ? [] : sec.querySelectorAll(BOX_SEL);
      for (var b = 0; b < boxes.length; b++) push(boxes[b]);
      var kids = sec.children;
      for (var k = 0; k < kids.length; k++) {
        if (isSectionProse(kids[k], sec)) push(kids[k]);
      }
      // Keep only outermost (drop any candidate nested inside another candidate).
      var outer = cand.filter(function (el) {
        return !cand.some(function (o) { return o !== el && o.contains(el); });
      });

      for (var c = 0; c < outer.length; c++) {
        var el = outer[c];
        // A figcaption inside a <figure> is managed AS PART OF its figure (image
        // block below), not as a separate text box — avoids overlapping overrides.
        if (el.tagName === 'FIGCAPTION' && el.closest && el.closest('figure')) continue;
        var grid = proseOnly ? null : closestGrid(el, sec);
        var key;
        var pre = el.getAttribute('data-fsk');
        if (pre && isAddedKey(pre)) {
          // A reviewer-added box keeps its stable add-key (set at materialize
          // time), so it isn't re-keyed by text slug and survives edits.
          key = pre;
        } else {
          var txt = norm(el.textContent || '');
          if (!txt) continue;
          var base = sid + '|' + blockSig(el);
          var n = (counts[base] = (counts[base] || 0) + 1);
          key = n > 1 ? base + '~' + n : base;
          el.setAttribute('data-fsk', key);
        }
        blocks.push({
          el: el, key: key, sectionId: sid, baked: el.innerHTML,
          label: norm(el.textContent || '').slice(0, 46),
          live: isLive(el), noEdit: moveOnly && !isSectionProse(el, sec), isTable: false,
          movable: !!grid, gridSig: grid ? 'g' + grids.indexOf(grid) : null,
          added: isAddedKey(key)
        });
      }

      if (proseOnly) continue;
      // Data tables (the #funding budget table) — HIDE-ONLY blocks. The whole
      // .tbl-wrap (scroll frame) hides as a unit.
      var tables = sec.querySelectorAll('table.data');
      for (var t = 0; t < tables.length; t++) {
        var wrap = (tables[t].closest && tables[t].closest('.tbl-wrap')) || tables[t];
        if (isLive(wrap)) continue;
        var th = tables[t].querySelector('th');
        var tbase = sid + '|tbl|' + (slug(th ? th.textContent : '') || 'table');
        var tn = (counts[tbase] = (counts[tbase] || 0) + 1);
        var tkey = tn > 1 ? tbase + '~' + tn : tbase;
        wrap.setAttribute('data-fsk', tkey);
        blocks.push({ el: wrap, key: tkey, sectionId: sid, baked: wrap.innerHTML,
          label: 'table', live: false, noEdit: true, isTable: true, movable: false, gridSig: null });
      }

      // Image layer: each <figure> is its own image block (resize/replace/hide).
      // Added figures keep their |img| add-key; baked ones get a stable |fig| key
      // from the image basename so it survives reloads.
      var figs = sec.querySelectorAll('figure');
      for (var f = 0; f < figs.length; f++) {
        var fg = figs[f];
        if (isLive(fg)) continue;
        var fpre = fg.getAttribute('data-fsk');
        var fkey;
        if (fpre && isImgKey(fpre)) { fkey = fpre; }
        else {
          var fim = fg.querySelector('img');
          var fbase = fim ? slug(((fim.getAttribute('src') || '').split('/').pop() || '').slice(0, 40)) : '';
          var fb = sid + '|fig|' + (fbase || blockSig(fg));
          var fn = (counts[fb] = (counts[fb] || 0) + 1);
          fkey = fn > 1 ? fb + '~' + fn : fb;
        }
        fg.setAttribute('data-fsk', fkey);
        blocks.push({ el: fg, key: fkey, sectionId: sid, baked: fg.innerHTML,
          label: 'image', isImg: true, added: isImgKey(fkey) });
      }
    }
    return blocks.concat(collectTocBlocks());
  }

  function collectTocBlocks() {
    var out = [], counts = {};
    var links = document.querySelectorAll('#contents nav.toc a[href]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var base = TOC_PREFIX + tocSlug(a.getAttribute('href'));
      var n = (counts[base] = (counts[base] || 0) + 1);
      var key = n > 1 ? base + '~' + n : base;
      a.setAttribute('data-fsk', key);
      var text = norm(a.textContent || '');
      out.push({ el: a, key: key, sectionId: 'contents', baked: text, label: text.slice(0, 46),
        isToc: true, live: false, noEdit: false, isTable: false, movable: false, gridSig: null });
    }
    return out;
  }

  function indexBlocks() {
    API._byEl = (typeof Map === 'function') ? new Map() : null;
    if (API._byEl) for (var i = 0; i < API._blocks.length; i++) API._byEl.set(API._blocks[i].el, API._blocks[i]);
  }
  function blockByEl(el) {
    if (API._byEl && API._byEl.has(el)) return API._byEl.get(el);
    for (var i = 0; i < API._blocks.length; i++) if (API._blocks[i].el === el) return API._blocks[i];
    return null;
  }

  // ─── Overrides: read (anon) + apply ────────────────────────────────────────
  function fetchOverrides() {
    if (typeof fetch !== 'function') return Promise.resolve({});
    var url = REST + '/factsheet_overrides?select=block_key,html,hidden&page=eq.' + PAGE;
    return fetch(url, { headers: { apikey: SUPABASE_ANON, Authorization: 'Bearer ' + SUPABASE_ANON } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        var map = {};
        (rows || []).forEach(function (row) { map[row.block_key] = { html: row.html, hidden: !!row.hidden }; });
        return map;
      })
      .catch(function () { return {}; });
  }

  // Defense-in-depth: although only allowed reviewers can WRITE an override
  // (is_allowed_reviewer() RLS), it is rendered as innerHTML on a PUBLIC page, so
  // it is sanitized before display with a strict ALLOWLIST (not a blocklist). An
  // allowlist closes the whole foreign-content / mutation-XSS class a blocklist
  // can't: every element outside the HTML namespace (SVG/MathML) or off the tag
  // list is removed wholesale, every attribute off the attr list is dropped, and
  // href is scheme-checked — so the serialized output we re-assign to innerHTML
  // contains only inert, formatting-only HTML. Covers what a fact-sheet box needs
  // (links, bold/italic, lists, the .res-desc / res-title divs+spans).
  var XHTML_NS = 'http://www.w3.org/1999/xhtml';
  var ALLOW_TAGS = { A: 1, ABBR: 1, B: 1, BLOCKQUOTE: 1, BR: 1, CODE: 1, DIV: 1, EM: 1,
    FIGCAPTION: 1, FIGURE: 1, H3: 1, H4: 1, H5: 1, H6: 1, I: 1, IMG: 1, LI: 1, OL: 1, P: 1,
    SMALL: 1, SPAN: 1, STRONG: 1, SUB: 1, SUP: 1, U: 1, UL: 1 };
  var ALLOW_ATTR = { href: 1, target: 1, rel: 1, title: 1, 'class': 1, lang: 1, dir: 1,
    src: 1, alt: 1, width: 1, loading: 1, referrerpolicy: 1 };
  function safeUrl(v) {
    v = String(v || '');
    if (/^\s*(javascript|vbscript|data):/i.test(v)) return false;
    return /^\s*(https?:|mailto:|tel:|#|\/|\.|[\w.\-]+(\/|$))/i.test(v) || v.indexOf(':') === -1;
  }
  // <img src> allowlist on the PUBLIC render path (reviewer-write only, but still
  // injected for everyone): our Storage bucket, the Supabase public-object path,
  // map.rccd.edu (existing baked story photos), and same-origin ./img/. NO data:.
  function safeImgSrc(v) {
    v = String(v || '');
    if (/^\s*data:/i.test(v)) return false;
    if (v.indexOf(IMG_PUBLIC) === 0) return true;
    if (/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i.test(v)) return true;
    if (/^https:\/\/([a-z0-9-]+\.)*map\.rccd\.edu\//i.test(v)) return true;
    if (/^(\.\/|\/)?img\//i.test(v)) return true;
    return false;
  }
  function sanitize(html) {
    try {
      var tpl = document.createElement('template');
      tpl.innerHTML = String(html == null ? '' : html);
      var nodes = tpl.content.querySelectorAll('*');
      for (var i = 0; i < nodes.length; i++) {
        var node = nodes[i];
        if (!tpl.content.contains(node)) continue;            // dropped with an ancestor already
        var tag = node.tagName ? node.tagName.toUpperCase() : '';
        if ((node.namespaceURI && node.namespaceURI !== XHTML_NS) || !ALLOW_TAGS[tag]) {
          node.remove(); continue;                            // SVG/MathML/unknown → remove subtree
        }
        // <img> must carry an allowlisted https src, else the whole element goes.
        if (tag === 'IMG' && !safeImgSrc(node.getAttribute('src'))) { node.remove(); continue; }
        var attrs = Array.prototype.slice.call(node.attributes);
        for (var a = 0; a < attrs.length; a++) {
          var nm = attrs[a].name.toLowerCase();
          if (!ALLOW_ATTR[nm]) { node.removeAttribute(attrs[a].name); continue; }
          if (nm === 'href' && !safeUrl(attrs[a].value)) node.removeAttribute(attrs[a].name);
          if (nm === 'src' && tag !== 'IMG') node.removeAttribute(attrs[a].name);   // src only on <img>
          if (nm === 'width') { var w = parseInt(attrs[a].value, 10);
            if (!(w > 0 && w <= 900)) node.removeAttribute(attrs[a].name); else node.setAttribute('width', String(w)); }
        }
        if (tag === 'A' && node.getAttribute('target')) node.setAttribute('rel', 'noopener noreferrer');
        if (tag === 'IMG') { node.setAttribute('loading', 'lazy'); node.setAttribute('referrerpolicy', 'no-referrer'); }
      }
      return tpl.innerHTML;
    } catch (e) { return ''; }
  }

  // Apply one block's current override state (idempotent).
  //  • editable static box   — restore baked when no html override; inject sanitized html when present.
  //  • editable LIVE box      — when no html override, leave innerHTML alone (preserve the data binding);
  //                             when an html override exists, it wins (the box goes static).
  //  • move-only / table block — never touch innerHTML; just toggle the hidden class.
  function applyBlock(bl) {
    var ov = API._overrides[bl.key];
    if (bl.isToc) {
      // Words only. The section hide owns this link's visibility; the href is
      // never touched.
      var text = (ov && ov.html) ? plainText(ov.html) : bl.baked;
      if (bl.el.textContent !== text) bl.el.textContent = text;
      return;
    }
    bl.el.classList.remove('fs-ov-hidden');
    if (canEditHtml(bl)) {
      if (ov && ov.html != null && ov.html !== '') {
        var clean = sanitize(ov.html);
        if (bl.el.innerHTML !== clean) bl.el.innerHTML = clean;
      } else if (!bl.live) {
        if (bl.el.innerHTML !== bl.baked) bl.el.innerHTML = bl.baked;
      }
    }
    if (ov && ov.hidden) bl.el.classList.add('fs-ov-hidden');
  }
  function applyOverrides() { for (var i = 0; i < API._blocks.length; i++) applyBlock(API._blocks[i]); }

  // ─── Writes (reviewer) ─────────────────────────────────────────────────────
  function saveOverride(key, patch) {
    return ensureFresh().then(function (s) {
      if (!s) { signIn(); return Promise.reject(new Error('no-session')); }
      var body = { block_key: key, page: PAGE, edited_by: s.email || 'reviewer', edited_at: new Date().toISOString() };
      if ('html' in patch) body.html = patch.html;
      if ('hidden' in patch) body.hidden = patch.hidden;
      return fetch(REST + '/factsheet_overrides?on_conflict=block_key', {
        method: 'POST',
        headers: Object.assign(authHeaders(s), { Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(body)
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return true; });
    });
  }
  function deleteOverride(key) {
    return ensureFresh().then(function (s) {
      if (!s) { signIn(); return Promise.reject(new Error('no-session')); }
      return fetch(REST + '/factsheet_overrides?block_key=eq.' + encodeURIComponent(key), {
        method: 'DELETE', headers: Object.assign(authHeaders(s), { Prefer: 'return=minimal' })
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return true; });
    });
  }

  // ─── Added boxes + drag order ──────────────────────────────────────────────
  // Insert each reviewer-added box into its section from its override row. Runs
  // after fetch, before the re-collect, so collectBlocks() then adopts them.
  function materializeAdded(map) {
    Object.keys(map).forEach(function (key) {
      var parts = key.split('|');
      var sid = parts[0];
      if (EXCLUDE_SECTIONS[sid] || MOVE_ONLY_SECTIONS[sid]) return;
      var sec = document.getElementById(sid);
      if (!sec || sec.querySelector('[data-fsk="' + key + '"]')) return;   // already present
      // Reviewer-added image figure.
      if (isImgKey(key)) {
        var fig = document.createElement('figure');
        fig.className = 'cpl-img-added';
        fig.setAttribute('data-fsk', key);
        fig.innerHTML = sanitize((map[key] && map[key].html) || '');
        if (fig.querySelector('img')) sec.appendChild(fig);            // append at section end
        return;
      }
      if (!isAddedKey(key)) return;
      var kind = parts[2] || 'res';                                    // <sid>|add|<kind>|<gridSig>|<token>
      var gsig = /^g\d+$/.test(parts[3] || '') ? parts[3] : null;      // (absent in the older 4-part key)
      var grid = gridForSig(sec, gsig) || boxContainer(sec);
      var box = document.createElement('div');
      box.className = kind;
      box.setAttribute('data-fsk', key);
      box.innerHTML = sanitize((map[key] && map[key].html) || '');
      grid.appendChild(box);
    });
  }
  // Reorder a section's grid boxes to the saved order. Appends each box to ITS
  // OWN parent in the saved sequence, so a section with several grids keeps each
  // grid's boxes within that grid (a box never jumps grids).
  function applyOrder(map) {
    Object.keys(map).forEach(function (key) {
      if (!isOrderKey(key)) return;
      var sid = key.split('|')[0];
      var sec = document.getElementById(sid);
      if (!sec || EXCLUDE_SECTIONS[sid]) return;
      var order;
      try { order = JSON.parse((map[key] && map[key].html) || '[]'); } catch (e) { return; }
      if (!Array.isArray(order) || !order.length) return;
      order.forEach(function (k) {
        var el = sec.querySelector('[data-fsk="' + k + '"]');
        if (el && el.parentElement) el.parentElement.appendChild(el);   // append in order
      });
    });
  }
  // Persist the current DOM order of a section's GRID boxes (after a drag / add /
  // delete). Scoped to the grid containers, so a section-level intro <p> that
  // lives outside any grid is never pulled into the order. One order key per
  // section; applyOrder re-homes each box to its own parent.
  function persistOrder(sid) {
    var sec = document.getElementById(sid);
    if (!sec) return Promise.resolve();
    var conts = gridContainers(sec), keys = [];
    conts.forEach(function (cont) {
      var kids = cont.children;
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i].getAttribute && kids[i].getAttribute('data-fsk');
        if (k && !isOrderKey(k)) keys.push(k);
      }
    });
    var ok = sid + '|__order', payload = JSON.stringify(keys);
    API._overrides[ok] = { html: payload, hidden: false };
    return saveOverride(ok, { html: payload }).catch(function () {});
  }

  // ─── Curate UI ─────────────────────────────────────────────────────────────
  function currentHtml(bl) {
    var ov = API._overrides[bl.key];
    return (ov && ov.html != null && ov.html !== '') ? ov.html : bl.baked;
  }

  function setCurating(on) {
    API._curating = !!(on && isReviewer());
    if (document.body) document.body.classList.toggle('fs-curating', API._curating);
    if (API._curating) {
      for (var i = 0; i < API._blocks.length; i++) decorateBox(API._blocks[i]);
      renderAddButtons();
      renderSectionHandles();
    } else {
      for (var j = 0; j < API._blocks.length; j++) { undecorateBox(API._blocks[j]); API._blocks[j].el.classList.remove('fs-target'); }
      clearAddButtons();
      clearSectionHandles();
      closeDock();
    }
    updateButton();
  }

  // A ✕ button (delete an added box / image, or hide a baked one / table).
  function mkDel(title, onClick) {
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'fs-del no-print'; x.textContent = '✕'; x.title = title;
    x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); onClick(); });
    return x;
  }

  // Per-box curate chrome: a ✕ + (for grid boxes) the drag handle. The ✕ is
  // appended INSIDE the box AFTER any innerHTML write (never persisted — saves
  // read the editor textarea / override map, not live innerHTML).
  function decorateBox(bl) {
    if (!bl || !bl.el) return;
    if (bl.isToc) { bl.el.classList.add('fs-curatable', 'fs-editable'); return; }   // a label: no ✕, no drag
    if (isImgBlock(bl)) return decorateImg(bl);     // image blocks get the image bar
    if (bl.isTable) return decorateTable(bl);       // tables get a single hide ✕
    bl.el.classList.add('fs-curatable');
    if (canEditHtml(bl)) bl.el.classList.add('fs-editable');
    if (bl.movable) { bl.el.setAttribute('draggable', 'true'); bl.el.classList.add('fs-movable'); }
    if (!bl.el.querySelector('.fs-del')) {
      bl.el.appendChild(mkDel(isAddedKey(bl.key) ? 'Delete this box' : 'Hide this box',
        function () { deleteBox(bl); }));
    }
  }
  // The budget/data table: a single hide ✕, no drag, no text editor.
  function decorateTable(bl) {
    if (!bl || !bl.el) return;
    bl.el.classList.add('fs-curatable', 'fs-tableblock');
    if (!bl.el.querySelector('.fs-del'))
      bl.el.appendChild(mkDel('Hide this table', function () { deleteBox(bl); }));
  }
  function undecorateBox(bl) {
    if (!bl || !bl.el) return;
    bl.el.classList.remove('fs-editable', 'fs-curatable', 'fs-movable', 'fs-imgblock', 'fs-tableblock');
    bl.el.removeAttribute('draggable');
    var bar = bl.el.querySelector('.fs-imgbar'); if (bar) bar.remove();
    var x = bl.el.querySelector('.fs-del'); if (x) x.remove();
  }

  // Toggle a baked box / KPI / table hidden=true|false (the move-only un-hide path).
  function toggleHidden(bl, hidden) {
    return saveOverride(bl.key, { hidden: hidden }).then(function () {
      var ov = API._overrides[bl.key] || {};
      API._overrides[bl.key] = { html: ('html' in ov ? ov.html : null), hidden: hidden };
      applyBlock(bl);
      if (API._curating) decorateBox(bl);
    }).catch(function () { window.alert('Update failed — are you a signed-in reviewer?'); });
  }

  // ✕ on a box/image/table: delete an added one (true removal), or hide a baked one.
  function deleteBox(bl) {
    if (!bl) return;
    if (isAddedKey(bl.key) || isImgKey(bl.key)) {
      if (!window.confirm('Delete this ' + (isImgBlock(bl) ? 'image' : 'box') + '? It will be removed from the page for everyone.')) return;
      deleteOverride(bl.key).then(function () {
        delete API._overrides[bl.key];
        var sid = bl.sectionId, el = bl.el;
        API._blocks = API._blocks.filter(function (b) { return b !== bl; });
        if (API._byEl) API._byEl['delete'](el);
        if (API._editing === bl) closeDock();
        if (el.parentNode) el.parentNode.removeChild(el);
        persistOrder(sid);
      }).catch(function () { window.alert('Delete failed — are you a signed-in reviewer?'); });
    } else {
      toggleHidden(bl, true);
    }
  }

  // ＋ Add box: clone the grid's representative box with sample text, insert,
  // persist, and open it in the editor.
  function addBox(sid, gridEl) {
    var sec = document.getElementById(sid); if (!sec) return;
    if (EXCLUDE_SECTIONS[sid] || MOVE_ONLY_SECTIONS[sid]) return;
    var grids = gridContainers(sec);
    gridEl = gridEl || grids[0];
    if (!gridEl) { window.alert('No grid in this section to add a box to.'); return; }
    var tpl = firstBoxIn(gridEl);
    if (!tpl) { window.alert('No box in this grid to model a new one on.'); return; }
    var kind = primaryKind(tpl);
    var gsig = 'g' + Math.max(0, grids.indexOf(gridEl));
    var key = sid + '|add|' + kind + '|' + gsig + '|' + genToken();
    var box = document.createElement('div');
    box.className = kind; box.setAttribute('data-fsk', key);
    box.innerHTML = sampleInner(tpl);
    var addBtn = gridEl.querySelector('.fs-add');
    if (addBtn) gridEl.insertBefore(box, addBtn); else gridEl.appendChild(box);
    var bl = { el: box, key: key, sectionId: sid, baked: box.innerHTML,
      label: norm(box.textContent).slice(0, 46), added: true, live: false, noEdit: false,
      isTable: false, movable: true, gridSig: gsig };
    API._blocks.push(bl); if (API._byEl) API._byEl.set(box, bl);
    var inner = box.innerHTML;                       // sample HTML, no ✕ chrome yet
    API._overrides[key] = { html: inner, hidden: false };
    saveOverride(key, { html: inner, hidden: false }).then(function () { persistOrder(sid); }).catch(function () {});
    if (API._curating) decorateBox(bl);
    editBlock(bl);
    return bl;
  }

  // Per-grid ＋Add box (one per grid container) + per-section 🖼 Add image.
  function renderAddButtons() {
    var secs = document.querySelectorAll('main > section');
    for (var i = 0; i < secs.length; i++) {
      var sec = secs[i], sid = sec.id || '';
      if (EXCLUDE_SECTIONS[sid] || MOVE_ONLY_SECTIONS[sid]) continue;
      if (sec.classList && sec.classList.contains('no-print')) continue;
      var grids = gridContainers(sec);
      grids.forEach(function (cont) {
        if (cont.querySelector('.fs-add')) return;
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'fs-add no-print'; btn.textContent = 'Add box';
        btn.addEventListener('click', function (e) { e.preventDefault(); addBox(sid, cont); });
        cont.appendChild(btn);
      });
      if (!sec.querySelector('.fs-add-img')) {
        var ib = document.createElement('button');
        ib.type = 'button'; ib.className = 'fs-add-img no-print'; ib.textContent = 'Add image';
        (function (id) { ib.addEventListener('click', function (e) { e.preventDefault(); addImage(id); }); })(sid);
        sec.appendChild(ib);
      }
    }
  }
  function clearAddButtons() {
    var adds = document.querySelectorAll('.fs-add, .fs-add-img');
    for (var i = 0; i < adds.length; i++) if (adds[i].parentNode) adds[i].parentNode.removeChild(adds[i]);
  }

  // ── Image management: upload to Storage, add / resize / replace ─────────────
  function uploadImage(file) {
    return ensureFresh().then(function (s) {
      if (!s) { signIn(); return Promise.reject(new Error('no-session')); }
      if (!file || !IMG_MIME[file.type]) { window.alert('Pick a PNG, JPG, WEBP, or GIF image.'); return Promise.reject(new Error('bad-type')); }
      if (file.size > 5 * 1024 * 1024) { window.alert('Image is over 5 MB — please use a smaller file.'); return Promise.reject(new Error('too-big')); }
      var path = 'fs-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.' + IMG_MIME[file.type];
      return fetch(SUPABASE_URL + '/storage/v1/object/' + IMG_BUCKET + '/' + encodeURIComponent(path), {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON, Authorization: 'Bearer ' + s.access_token, 'Content-Type': file.type },
        body: file
      }).then(function (r) { if (!r.ok) throw new Error('upload HTTP ' + r.status); return IMG_PUBLIC + path; });
    });
  }
  function pickImageFile() {
    return new Promise(function (resolve) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp,image/gif'; inp.style.display = 'none';
      inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; if (inp.parentNode) inp.remove(); resolve(f); });
      document.body.appendChild(inp); inp.click();
    });
  }
  // A figure's inner HTML with curate chrome stripped (for persisting).
  function figureInner(fig) {
    var c = fig.cloneNode(true);
    var chrome = c.querySelectorAll ? c.querySelectorAll('.fs-imgbar, .fs-del, .fs-add, .fs-add-img') : [];
    for (var i = 0; i < chrome.length; i++) { if (chrome[i].remove) chrome[i].remove(); }
    return c.innerHTML;
  }
  function saveFigure(bl) {
    var html = figureInner(bl.el);
    var hidden = !!(API._overrides[bl.key] && API._overrides[bl.key].hidden);
    API._overrides[bl.key] = { html: html, hidden: hidden };
    return saveOverride(bl.key, { html: html, hidden: hidden });
  }
  function setImgWidth(bl, w) {
    var img = bl.el.querySelector('img'); if (!img) return;
    if (w > 0) img.setAttribute('width', String(w)); else img.removeAttribute('width');
    saveFigure(bl).then(function () { if (API._curating) decorateImg(bl); })
      .catch(function () { window.alert('Resize failed — are you a signed-in reviewer?'); });
  }
  function replaceImg(bl) {
    pickImageFile().then(function (file) {
      if (!file) return;
      uploadImage(file).then(function (url) {
        var img = bl.el.querySelector('img');
        if (!img) { img = document.createElement('img'); bl.el.insertBefore(img, bl.el.firstChild); }
        img.setAttribute('src', url);
        if (!img.getAttribute('alt')) img.setAttribute('alt', 'CPL Fact Sheet image');
        saveFigure(bl).then(function () { if (API._curating) decorateImg(bl); });
      }).catch(function () {});
    });
  }
  function addImage(sid) {
    var sec = document.getElementById(sid); if (!sec || EXCLUDE_SECTIONS[sid]) return;
    pickImageFile().then(function (file) {
      if (!file) return;
      uploadImage(file).then(function (url) {
        var key = sid + '|img|' + genToken();
        var fig = document.createElement('figure');
        fig.className = 'cpl-img-added'; fig.setAttribute('data-fsk', key);
        var img = document.createElement('img');
        img.setAttribute('src', url); img.setAttribute('alt', 'CPL Fact Sheet image'); img.setAttribute('width', '360');
        fig.appendChild(img);
        sec.appendChild(fig);
        var bl = { el: fig, key: key, sectionId: sid, baked: fig.innerHTML, label: 'image', isImg: true, added: true };
        API._blocks.push(bl); if (API._byEl) API._byEl.set(fig, bl);
        var inner = figureInner(fig);
        API._overrides[key] = { html: inner, hidden: false };
        saveOverride(key, { html: inner, hidden: false });
        if (API._curating) decorateImg(bl);
      }).catch(function () {});
    });
  }
  // Image curate chrome: a size bar (S/M/L/Full) + ⤢ Replace + ✕. Appended INSIDE
  // the figure but stripped by figureInner() before persisting.
  function decorateImg(bl) {
    if (!bl || !bl.el) return;
    bl.el.classList.add('fs-curatable', 'fs-imgblock');
    if (bl.el.querySelector('.fs-imgbar')) return;
    var bar = document.createElement('div'); bar.className = 'fs-imgbar no-print';
    IMG_WIDTHS.forEach(function (w) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'fs-imgw'; b.textContent = w[0];
      b.title = 'Resize to ' + w[0]; (function (px) { b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setImgWidth(bl, px); }); })(w[1]);
      bar.appendChild(b);
    });
    var rep = document.createElement('button'); rep.type = 'button'; rep.className = 'fs-imgrep'; rep.textContent = '⤢ Replace';
    rep.title = 'Replace this image'; rep.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); replaceImg(bl); });
    bar.appendChild(rep);
    var x = mkDel(isImgKey(bl.key) ? 'Delete this image' : 'Hide this image', function () { deleteBox(bl); });
    bar.appendChild(x);
    bl.el.appendChild(bar);
  }

  // ─── Drag-to-reorder (within a section's container) ────────────────────────
  var _dragEl = null;
  function onDragStart(e) {
    if (!API._curating) return;
    var el = e.target.closest && e.target.closest('[data-fsk]');
    if (!el || el.getAttribute('draggable') !== 'true') return;
    _dragEl = el; el.classList.add('fs-dragging');
    if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', el.getAttribute('data-fsk') || ''); } catch (x) {} }
  }
  function onDragOver(e) {
    if (!API._curating || !_dragEl) return;
    var el = e.target.closest && e.target.closest('[data-fsk]');
    if (!el || el === _dragEl || el.parentElement !== _dragEl.parentElement) return;
    e.preventDefault();
    var r = el.getBoundingClientRect();
    var after = (e.clientY - r.top) > r.height / 2;
    el.parentElement.insertBefore(_dragEl, after ? el.nextSibling : el);
  }
  function onDrop(e) { if (API._curating && _dragEl) e.preventDefault(); }
  function onDragEnd() {
    if (!_dragEl) return;
    _dragEl.classList.remove('fs-dragging');
    var bl = blockByEl(_dragEl), sid = bl && bl.sectionId;
    _dragEl = null;
    if (sid) persistOrder(sid);
  }

  // ─── Whole-section drag-to-reorder ─────────────────────────────────────────
  // A reviewer can reorder the page's top-level <section>s (e.g. move the Vision
  // 2030 section above the KPI grid). Each reorderable section gets a draggable
  // handle in curate mode; the new order persists to SECTION_ORDER_KEY and is
  // re-applied for EVERY visitor on load. Chrome sections (.no-print, e.g. the
  // table of contents) are PINNED — never draggable, always keep their place.
  // Parallel to the box drag handlers above and mutually exclusive with them:
  // each guards on its own drag state (_dragSec vs _dragEl), so only one fires.
  function mainEl() { return document.querySelector('main'); }
  function eachSection(fn) {
    var main = mainEl(); if (!main) return;
    var kids = main.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].tagName === 'SECTION') fn(kids[i], i);
  }
  function isReorderableSection(sec) {
    return !!(sec && sec.tagName === 'SECTION' && sec.id &&
      sec.parentElement && sec.parentElement.tagName === 'MAIN' &&
      !(sec.classList && sec.classList.contains('no-print')));
  }
  function reorderableSectionIds() {
    var ids = []; eachSection(function (sec) { if (isReorderableSection(sec)) ids.push(sec.id); });
    return ids;
  }
  // Inject the per-section drag handle (curate mode only).
  function renderSectionHandles() {
    eachSection(function (sec) {
      if (!isReorderableSection(sec)) return;
      sec.classList.add('fs-sec-reorder');
      var h2 = sec.querySelector('h2');
      var label = norm(h2 ? h2.textContent : sec.id).slice(0, 60) || sec.id;
      if (!sec.querySelector('.fs-sec-handle')) {
        var h = document.createElement('div');
        h.className = 'fs-sec-handle no-print';
        h.setAttribute('draggable', 'true');
        h.setAttribute('role', 'button');
        h.setAttribute('tabindex', '0');
        h.setAttribute('title', 'Drag to reorder this section');
        h.setAttribute('aria-label', 'Drag to reorder the “' + label + '” section');
        h.innerHTML = '⠿ <span>Move section</span>';
        sec.insertBefore(h, sec.firstChild);
      }
      // Per-section Hide/Show toggle (top-right). Reuses the box-hide override
      // lane, so a hidden section is suppressed on the page + in every report.
      if (!sec.querySelector('.fs-sec-hide')) {
        var hb = document.createElement('button');
        hb.type = 'button';
        hb.className = 'fs-sec-hide no-print';
        (function (id) {
          hb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleSectionHidden(id); });
        })(sec.id);
        updateSecHideBtn(hb, isSectionHidden(sec.id));
        sec.insertBefore(hb, sec.firstChild);
      }
    });
  }
  function clearSectionHandles() {
    var hs = document.querySelectorAll('.fs-sec-handle, .fs-sec-hide');
    for (var i = 0; i < hs.length; i++) if (hs[i].parentNode) hs[i].parentNode.removeChild(hs[i]);
    var rs = document.querySelectorAll('.fs-sec-reorder');
    for (var j = 0; j < rs.length; j++) rs[j].classList.remove('fs-sec-reorder');
  }
  // Reorder <main>'s sections to the saved sequence (append each in order). A
  // pinned chrome section not in the list keeps its place — so the TOC stays on
  // top while the content sections fold in beneath it.
  function applySectionOrder(map) {
    var rec = map && map[SECTION_ORDER_KEY];
    if (!rec || rec.html == null) return;
    var order; try { order = JSON.parse(rec.html || '[]'); } catch (e) { return; }
    if (!Array.isArray(order) || !order.length) return;
    var main = mainEl(); if (!main) return;
    order.forEach(function (sid) {
      var sec = document.getElementById(sid);
      if (sec && isReorderableSection(sec) && sec.parentElement === main) main.appendChild(sec);
    });
  }
  // Persist the current top-level section order (after a drag). One page-level key.
  function persistSectionOrder() {
    var payload = JSON.stringify(reorderableSectionIds());
    API._overrides[SECTION_ORDER_KEY] = { html: payload, hidden: false };
    return saveOverride(SECTION_ORDER_KEY, { html: payload }).catch(function () {});
  }

  // ─── Whole-section hide (curate button) ────────────────────────────────────
  // Contents links that jump to this section — hidden alongside it so the TOC
  // never points at a section that isn't shown.
  function tocLinksFor(sid) {
    return document.querySelectorAll('#contents a[href="#' + sid + '"]');
  }
  function isSectionHidden(sid) {
    var ov = API._overrides[sectionHiddenKey(sid)];
    return !!(ov && ov.hidden);
  }
  // Sync the curate button's label/state to the section's current hidden state.
  function updateSecHideBtn(btn, hidden) {
    if (!btn) return;
    var sec = btn.closest && btn.closest('section');
    var h2 = sec && sec.querySelector('h2');
    var label = norm(h2 ? h2.textContent : (sec ? sec.id : 'section')).slice(0, 60) || 'section';
    btn.textContent = hidden ? 'Show section' : 'Hide section';
    btn.title = hidden
      ? 'This section is hidden from the public page, Print, and the Word export — click to show it'
      : 'Hide this whole section from the public page, Print, and the Word export';
    btn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
    btn.setAttribute('aria-label', (hidden ? 'Show the “' : 'Hide the “') + label + '” section');
    btn.classList.toggle('is-hidden', hidden);
  }
  // Toggle the .fs-ov-hidden class on the <section> + its Contents link(s) and
  // refresh the button. Pure DOM — no network (applySectionHidden / toggle call it).
  function setSectionHiddenDom(sid, hidden) {
    var sec = document.getElementById(sid);
    if (sec) {
      sec.classList.toggle('fs-ov-hidden', hidden);
      updateSecHideBtn(sec.querySelector('.fs-sec-hide'), hidden);
    }
    var links = tocLinksFor(sid);
    for (var i = 0; i < links.length; i++) links[i].classList.toggle('fs-ov-hidden', hidden);
  }
  // Apply every saved section-hidden override on load (all visitors, no sign-in).
  function applySectionHidden(map) {
    Object.keys(map || {}).forEach(function (key) {
      if (!isSectionHiddenKey(key)) return;
      var sid = key.slice(0, key.length - SECTION_HIDDEN_SUFFIX.length);
      setSectionHiddenDom(sid, !!(map[key] && map[key].hidden));
    });
  }
  // Reviewer toggle from the per-section curate button.
  function toggleSectionHidden(sid, force) {
    var key = sectionHiddenKey(sid);
    var next = (typeof force === 'boolean') ? force : !isSectionHidden(sid);
    return saveOverride(key, { hidden: next }).then(function () {
      API._overrides[key] = { html: null, hidden: next };
      setSectionHiddenDom(sid, next);
    }).catch(function () { window.alert('Update failed — are you a signed-in reviewer?'); });
  }

  var _dragSec = null;
  function onSecDragStart(e) {
    if (!API._curating) return;
    var h = e.target.closest && e.target.closest('.fs-sec-handle');
    if (!h) return;                                       // not a section-handle drag → leave to box handler
    var sec = h.closest && h.closest('section');
    if (!sec || !isReorderableSection(sec)) return;
    _dragSec = sec; sec.classList.add('fs-sec-dragging');
    if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', sec.id || ''); } catch (x) {} }
  }
  function onSecDragOver(e) {
    if (!API._curating || !_dragSec) return;
    var sec = e.target.closest && e.target.closest('section');
    if (!sec || sec === _dragSec || !isReorderableSection(sec)) return;
    if (sec.parentElement !== _dragSec.parentElement) return;
    e.preventDefault();
    var r = sec.getBoundingClientRect();
    var after = (e.clientY - r.top) > r.height / 2;
    sec.parentElement.insertBefore(_dragSec, after ? sec.nextSibling : sec);
  }
  function onSecDrop(e) { if (API._curating && _dragSec) e.preventDefault(); }
  function onSecDragEnd() {
    if (!_dragSec) return;
    _dragSec.classList.remove('fs-sec-dragging');
    _dragSec = null;
    persistSectionOrder();
  }

  // ─── Links stay out of reach ───────────────────────────────────────────────
  // An edit may change a box's words, a link's words included, but every link
  // keeps the address it had when the editor opened: lockLinks copies each
  // original <a>'s href/target/rel onto the edited <a> in the same position. An
  // edit that adds or removes a link is refused (ok:false). A reviewer-added box
  // is the reviewer's own and is not locked.
  function linksOf(html) {
    var tpl = document.createElement('template');
    tpl.innerHTML = String(html == null ? '' : html);
    return { tpl: tpl, links: Array.prototype.slice.call(tpl.content.querySelectorAll('a')) };
  }
  function lockLinks(edited, original) {
    var e = linksOf(edited), o = linksOf(original);
    if (e.links.length !== o.links.length) return { ok: false, html: edited };
    for (var i = 0; i < e.links.length; i++) {
      ['href', 'target', 'rel'].forEach(function (at) {
        var v = o.links[i].getAttribute(at);
        if (v == null) e.links[i].removeAttribute(at); else e.links[i].setAttribute(at, v);
      });
    }
    return { ok: true, html: e.tpl.innerHTML };
  }

  var dock = null, dEls = null;
  function ensureDock() {
    if (dock) return;
    dock = document.createElement('div');
    dock.className = 'fs-dock no-print';
    dock.innerHTML =
      '<div class="fs-dock-inner">' +
        '<div class="fs-dock-head"><strong>Edit box</strong> <span class="fs-dock-key"></span>' +
          '<span class="fs-dock-auth"></span></div>' +
        '<textarea class="fs-dock-ta" spellcheck="true" rows="5"></textarea>' +
        '<div class="fs-dock-actions">' +
          '<button type="button" class="fs-btn fs-primary fs-save">Save</button>' +
          '<button type="button" class="fs-btn fs-hide">Hide box</button>' +
          '<button type="button" class="fs-btn fs-reset">Reset to original</button>' +
          '<button type="button" class="fs-btn fs-cancel">Cancel</button>' +
          '<span class="fs-dock-msg"></span>' +
        '</div>' +
        '<div class="fs-dock-hint">Edits the box’s HTML. Links keep their addresses; keep tags like &lt;strong&gt;. ' +
          'Saved edits are visible to everyone; “Reset” restores the original.</div>' +
      '</div>';
    document.body.appendChild(dock);
    dEls = {
      head: dock.querySelector('.fs-dock-head strong'), hint: dock.querySelector('.fs-dock-hint'),
      key: dock.querySelector('.fs-dock-key'), auth: dock.querySelector('.fs-dock-auth'),
      ta: dock.querySelector('.fs-dock-ta'), msg: dock.querySelector('.fs-dock-msg'),
      save: dock.querySelector('.fs-save'), hide: dock.querySelector('.fs-hide'),
      reset: dock.querySelector('.fs-reset'), cancel: dock.querySelector('.fs-cancel')
    };
    dEls.cancel.addEventListener('click', closeDock);
    dEls.save.addEventListener('click', onSave);
    dEls.hide.addEventListener('click', onToggleHide);
    dEls.reset.addEventListener('click', onReset);
  }

  function busy(b) {
    if (!dEls) return;
    [dEls.save, dEls.hide, dEls.reset, dEls.cancel].forEach(function (btn) { btn.disabled = b; });
    dEls.msg.textContent = b ? 'Saving…' : '';
  }
  function fail(e) {
    if (dEls) dEls.msg.textContent = (e && e.message === 'no-session') ? 'Please sign in.' : 'Save failed — try again.';
    busy(false);
  }

  function editBlock(bl) {
    if (!bl || !canEditHtml(bl)) return;
    ensureDock();
    API._editing = bl;
    var ov = API._overrides[bl.key] || {};
    dEls.key.textContent = bl.sectionId + ' · “' + bl.label + (bl.label.length >= 46 ? '…' : '') + '”';
    dEls.ta.value = bl.isToc ? (ov.html ? plainText(ov.html) : bl.baked) : currentHtml(bl);
    dEls.hide.textContent = ov.hidden ? 'Unhide box' : 'Hide box';
    // A Contents label edits its words only; its section's Hide controls it.
    dEls.hide.hidden = !!bl.isToc;
    dEls.head.textContent = bl.isToc ? 'Edit Contents label' : 'Edit box';
    dEls.hint.textContent = bl.isToc
      ? 'Edits the label’s words. The link and the section heading stay as they are.'
      : 'Edits the box’s HTML. Links keep their addresses; keep tags like <strong>. ' +
        'Saved edits are visible to everyone; “Reset” restores the original.';
    var s = getSession();
    dEls.auth.innerHTML = '';
    if (s) {
      dEls.auth.appendChild(document.createTextNode('signed in as ' + (s.email || 'reviewer') + ' · '));
      var out = document.createElement('a'); out.href = '#'; out.textContent = 'sign out';
      out.addEventListener('click', function (e) { e.preventDefault(); signOut(); closeDock(); });
      dEls.auth.appendChild(out);
    }
    dEls.msg.textContent = '';
    busy(false);
    dock.classList.add('open');
    for (var i = 0; i < API._blocks.length; i++) API._blocks[i].el.classList.remove('fs-target');
    bl.el.classList.add('fs-target');
    try { bl.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
  }
  function closeDock() {
    if (dock) dock.classList.remove('open');
    if (API._editing) API._editing.el.classList.remove('fs-target');
    API._editing = null;
  }

  function onSave() {
    var bl = API._editing; if (!bl) return;
    var val = dEls.ta.value;
    if (bl.isToc) {
      val = plainText(val);
      if (!val) { dEls.msg.textContent = 'A label needs words.'; return; }
    } else if (!bl.added) {
      var locked = lockLinks(val, currentHtml(bl));
      if (!locked.ok) { dEls.msg.textContent = 'Each link keeps its place and address; edit the words around them.'; return; }
      val = locked.html;
    }
    var hidden = !!(API._overrides[bl.key] && API._overrides[bl.key].hidden);
    busy(true);
    saveOverride(bl.key, { html: val, hidden: hidden }).then(function () {
      API._overrides[bl.key] = { html: val, hidden: hidden };
      applyBlock(bl);
      if (API._curating) decorateBox(bl);
      busy(false); closeDock();
    }).catch(fail);
  }
  function onToggleHide() {
    var bl = API._editing; if (!bl) return;
    var ov = API._overrides[bl.key] || {};
    var nextHidden = !ov.hidden;
    busy(true);
    saveOverride(bl.key, { hidden: nextHidden }).then(function () {
      API._overrides[bl.key] = { html: ('html' in ov ? ov.html : null), hidden: nextHidden };
      applyBlock(bl);
      if (API._curating) decorateBox(bl);
      busy(false); closeDock();
    }).catch(fail);
  }
  function onReset() {
    var bl = API._editing; if (!bl) return;
    if (!window.confirm('Reset this box to its original text? Your saved edit will be removed.')) return;
    busy(true);
    deleteOverride(bl.key).then(function () {
      delete API._overrides[bl.key];
      if (bl.isToc) { applyBlock(bl); if (API._curating) decorateBox(bl); busy(false); closeDock(); return; }
      // Explicit revert (live boxes too) — applyBlock leaves live innerHTML alone.
      if (bl.el.innerHTML !== bl.baked) bl.el.innerHTML = bl.baked;
      bl.el.classList.remove('fs-ov-hidden');
      if (API._curating) decorateBox(bl);
      busy(false); closeDock();
    }).catch(fail);
  }

  // One delegated, capture-phase click handler: in curate mode, clicking a box
  // opens the editor (and is suppressed from navigating any link inside it). A
  // move-only / table block opens no editor — a click on its ghosted (hidden)
  // state un-hides it.
  function onDocClick(e) {
    if (!API._curating) return;
    var t = e.target;
    if (t.closest && t.closest('.fs-dock')) return;       // clicks inside the editor
    if (t.id === 'btn-curate' || (t.closest && t.closest('#btn-curate'))) return;
    // The ✕ delete/hide button runs its OWN click handler (deleteBox). Let it
    // through: otherwise this capture-phase handler stops propagation before the
    // button's bubble-phase listener fires, so the ✕ silently does nothing on a
    // move-only KPI / table (and opens the editor on an editable box). Image ✕s
    // live inside .fs-imgbar, already excluded below — this covers the rest.
    if (t.closest && t.closest('.fs-del')) return;
    if (t.closest && t.closest('.fs-sec-handle')) return; // section drag handle — not a box click
    if (t.closest && t.closest('.fs-sec-hide')) return;   // section hide/show toggle — handles itself
    if (t.closest && t.closest('.fs-imgbar')) return;     // image bar buttons handle themselves
    if (t.closest && t.closest('.fs-add, .fs-add-img')) return; // add buttons handle themselves
    var el = t.closest && t.closest('[data-fsk]');
    if (!el) return;
    var bl = blockByEl(el);
    if (!bl) return;
    if (isImgBlock(bl)) { e.preventDefault(); e.stopPropagation(); return; }   // image controls are inline
    if (!canEditHtml(bl)) {                                 // KPI / table: no editor
      e.preventDefault(); e.stopPropagation();
      var ov = API._overrides[bl.key];
      if (ov && ov.hidden) toggleHidden(bl, false);        // click the ghost → restore
      return;
    }
    e.preventDefault(); e.stopPropagation();
    editBlock(bl);
  }

  // ─── Curate button ─────────────────────────────────────────────────────────
  function updateButton() {
    var btn = document.getElementById('btn-curate');
    if (!btn) return;
    // The public sees no button at all. Re-evaluated on every call, so the
    // keeper picking up a sign-in in another tab reveals it without a reload —
    // and a sign-out hides it again.
    btn.hidden = !isRevealed();
    if (API._curating) { btn.textContent = 'Done'; btn.title = 'Finish editing'; btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); }
    else { btn.textContent = 'Curate'; btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false');
           btn.title = isReviewer() ? 'Edit boxes on this page' : 'Sign in to edit this fact sheet'; }
  }
  function wireButton() {
    var btn = document.getElementById('btn-curate');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (!isReviewer()) { signIn(); return; }
      setCurating(!API._curating);
    });
    updateButton();
  }

  // ─── CSS ───────────────────────────────────────────────────────────────────
  function injectCss() {
    if (document.getElementById('fs-edit-css')) return;
    var css =
      '#btn-curate.on{background:var(--seal-blue);color:var(--on-seal);border-color:var(--seal-blue);}' +
      // Base curate affordance — every reviewer-managed box (editable, KPI, table).
      'body.fs-curating [data-fsk].fs-curatable{position:relative;border-radius:6px;' +
        'outline:1px dashed var(--border-strong);outline-offset:3px;transition:outline-color .12s,background .12s;}' +
      'body.fs-curating [data-fsk].fs-movable[draggable="true"]{cursor:grab;}' +
      // Editable boxes: click to edit + a ✎ hover badge.
      'body.fs-curating [data-fsk].fs-editable{cursor:pointer;}' +
      'body.fs-curating [data-fsk].fs-editable:hover{outline:2px solid var(--cobalt);background:rgba(0,71,171,.05);}' +
      'body.fs-curating [data-fsk].fs-editable::after{content:"\\270E edit";position:absolute;top:-9px;right:6px;' +
        'font:600 11px var(--font-data);background:var(--cobalt);color:var(--on-accent);padding:1px 6px;border-radius:6px;' +
        'opacity:0;transition:opacity .12s;pointer-events:none;z-index:2;}' +
      'body.fs-curating [data-fsk].fs-editable:hover::after{opacity:1;}' +
      // Move-only (KPI) boxes: a move/remove hint instead of "edit".
      'body.fs-curating [data-fsk].fs-curatable.fs-movable:not(.fs-editable):hover{outline:2px solid var(--mustard-text);background:rgba(139,104,0,.05);}' +
      'body.fs-curating [data-fsk].fs-curatable.fs-movable:not(.fs-editable)::after{content:"\\21C5 move \\00b7 \\2715 remove";position:absolute;top:-9px;right:6px;' +
        'font:600 11px var(--font-data);background:var(--mustard-text);color:var(--on-seal);padding:1px 6px;border-radius:6px;' +
        'opacity:0;transition:opacity .12s;pointer-events:none;z-index:2;}' +
      'body.fs-curating [data-fsk].fs-curatable.fs-movable:not(.fs-editable):hover::after{opacity:1;}' +
      // Table block: a hide hint; allow its ✕ to escape the scroll frame.
      'body.fs-curating [data-fsk].fs-tableblock{overflow:visible;}' +
      'body.fs-curating [data-fsk].fs-tableblock:hover{outline:2px solid var(--crimson);}' +
      'body.fs-curating [data-fsk].fs-tableblock::after{content:"\\2715 hide table";position:absolute;top:-9px;left:6px;' +
        'font:600 11px var(--font-data);background:var(--crimson);color:var(--on-accent);padding:1px 6px;border-radius:6px;' +
        'opacity:0;transition:opacity .12s;pointer-events:none;z-index:2;}' +
      'body.fs-curating [data-fsk].fs-tableblock:hover::after{opacity:1;}' +
      'body.fs-curating [data-fsk].fs-target{outline:2px solid var(--mustard-fill) !important;}' +
      '.fs-ov-hidden{display:none !important;}' +
      'body.fs-curating .fs-ov-hidden{display:revert !important;opacity:.45;outline:2px dashed var(--crimson);}' +
      '.fs-dock{position:fixed;left:0;right:0;bottom:0;z-index:60;background:var(--surface);' +
        'border-top:2px solid var(--seal-blue);box-shadow:0 -8px 28px rgba(28,28,26,.16);' +
        'display:none;font-family:var(--font-data);}' +
      '.fs-dock.open{display:block;}' +
      '.fs-dock-inner{max-width:var(--maxw);margin:0 auto;padding:12px 22px 14px;}' +
      '.fs-dock-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:6px;font-size:.9rem;}' +
      '.fs-dock-key{color:var(--muted);}' +
      '.fs-dock-auth{margin-left:auto;color:var(--faint);font-size:.82rem;}' +
      '.fs-dock-ta{width:100%;min-height:96px;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;' +
        'padding:8px 10px;border:1px solid var(--border-strong);border-radius:var(--radius-sm);' +
        'background:var(--surface-subtle);color:var(--ink);resize:vertical;}' +
      '.fs-dock-actions{display:flex;align-items:center;gap:6px 18px;flex-wrap:wrap;margin-top:8px;}' +
      /* Controls are blue words (Sam, 2026-10-09: no border, no fill, 24px tall; 2026-12-27: "take off the underlines on the links and just rely on the
         blue to indicate clickable"). The line returns under the pointer and at keyboard focus. */
      '.fs-btn{font:600 13px var(--font-data);padding:2px 0;min-height:24px;border:0;border-radius:2px;' +
        'background:none;color:var(--cobalt);cursor:pointer;' +
        'text-decoration:none;text-underline-offset:3px;}' +
      '.fs-btn:is(:hover,:focus-visible){text-decoration:underline;}' +
      '.fs-btn:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}' +
      '.fs-btn[disabled]{opacity:.5;cursor:default;}' +
      '.fs-primary{font-weight:700;}' +
      '.fs-dock-msg{color:var(--muted);font-size:.85rem;}' +
      '.fs-dock-hint{margin-top:6px;color:var(--faint);font-size:.8rem;}' +
      '.fs-del{position:absolute;top:-10px;right:-9px;width:21px;height:21px;line-height:19px;' +
        'text-align:center;padding:0;border-radius:50%;border:1px solid var(--crimson);' +
        'background:var(--surface);color:var(--crimson);font:700 12px var(--font-data);' +
        'cursor:pointer;z-index:3;display:none;}' +
      'body.fs-curating [data-fsk].fs-curatable:hover>.fs-del,body.fs-curating .fs-del:hover{display:block;}' +
      '.fs-del:hover{background:var(--crimson);color:var(--on-accent);}' +
      '.fs-add{grid-column:1 / -1;justify-self:start;display:inline-flex;align-items:center;gap:6px;' +
        'margin:10px 0 0;padding:7px 14px;border:1px dashed var(--cobalt);border-radius:var(--radius-sm);' +
        'background:rgba(0,71,171,.06);color:var(--cobalt);font:600 13px var(--font-data);cursor:pointer;}' +
      '.fs-add:hover{background:var(--cobalt);color:var(--on-accent);}' +
      '.fs-add-img{display:inline-flex;align-items:center;gap:6px;margin:10px 8px 0 0;padding:7px 14px;' +
        'border:1px dashed var(--seal-blue);border-radius:var(--radius-sm);background:rgba(10,34,64,.05);' +
        'color:var(--seal-blue-text,var(--seal-blue));font:600 13px var(--font-data);cursor:pointer;}' +
      '.fs-add-img:hover{background:var(--seal-blue);color:var(--on-seal);}' +
      'body.fs-curating [data-fsk].fs-imgblock{position:relative;display:inline-block;}' +
      '.fs-imgbar{position:absolute;top:6px;right:6px;display:none;gap:4px;align-items:center;' +
        'background:rgba(28,28,26,.82);border-radius:7px;padding:3px 5px;z-index:3;}' +
      'body.fs-curating [data-fsk].fs-imgblock:hover>.fs-imgbar,.fs-imgbar:hover{display:inline-flex;}' +
      '.fs-imgbar button{font:600 11px var(--font-data);color:var(--on-seal);background:transparent;border:1px solid rgba(255,255,255,.35);' +
        'border-radius:5px;padding:2px 7px;cursor:pointer;line-height:1.3;}' +
      '.fs-imgbar button:hover{background:rgba(255,255,255,.18);}' +
      '.fs-imgbar .fs-del{position:static;width:auto;height:auto;border-radius:5px;border:1px solid rgba(255,255,255,.35);' +
        'background:transparent;color:var(--on-seal);font:700 12px var(--font-data);padding:2px 7px;}' +
      '.fs-imgbar .fs-del:hover{background:var(--crimson);}' +
      'body.fs-curating [data-fsk].fs-dragging{opacity:.4;outline:2px dashed var(--cobalt) !important;}' +
      // Whole-section drag handle (curate mode). Floats above the section's top-left
      // corner; the section's own 38px top margin gives it room (no overlap above).
      'body.fs-curating main>section.fs-sec-reorder{position:relative;}' +
      '.fs-sec-handle{position:absolute;top:-13px;left:10px;z-index:5;display:inline-flex;align-items:center;gap:5px;' +
        'padding:2px 10px;border-radius:8px;cursor:grab;border:1px solid var(--cobalt);background:var(--surface);' +
        'color:var(--cobalt);font:700 11px var(--font-data);box-shadow:0 1px 5px rgba(28,28,26,.14);' +
        '-webkit-user-select:none;user-select:none;}' +
      '.fs-sec-handle:hover{background:var(--cobalt);color:var(--on-accent);}' +
      '.fs-sec-handle:active{cursor:grabbing;}' +
      // Per-section Hide/Show toggle — top-right, crimson when it will hide, blue
      // when the section is already hidden (label reads "Show section").
      '.fs-sec-hide{position:absolute;top:-13px;right:10px;z-index:6;display:inline-flex;align-items:center;gap:5px;' +
        'padding:2px 10px;border-radius:8px;cursor:pointer;border:1px solid var(--crimson);background:var(--surface);' +
        'color:var(--crimson);font:700 11px var(--font-data);box-shadow:0 1px 5px rgba(28,28,26,.14);' +
        '-webkit-user-select:none;user-select:none;}' +
      '.fs-sec-hide:hover{background:var(--crimson);color:var(--on-accent);}' +
      '.fs-sec-hide.is-hidden{border-color:var(--seal-blue);color:var(--seal-blue-text,var(--seal-blue));}' +
      '.fs-sec-hide.is-hidden:hover{background:var(--seal-blue);color:var(--on-seal);}' +
      // Keep the handle + hide toggle visible even when its section is collapsed (the
      // collapse rule hides every non-h2 child) so a collapsed page is easiest to curate.
      'body.fs-curating main>section.collapsed>.fs-sec-handle,' +
      'body.fs-curating main>section.collapsed>.fs-sec-hide{display:inline-flex !important;}' +
      'body.fs-curating main>section.fs-sec-dragging{opacity:.5;outline:2px dashed var(--cobalt) !important;outline-offset:6px;}' +
      '@media print{#btn-curate,.fs-dock,.fs-del,.fs-add,.fs-add-img,.fs-imgbar,.fs-sec-handle,.fs-sec-hide{display:none !important;}' +
        'body.fs-curating [data-fsk]::after{display:none !important;}' +
        'body.fs-curating .fs-ov-hidden{display:none !important;}' +
        'body.fs-curating [data-fsk].fs-curatable{outline:none !important;}}';
    var st = document.createElement('style');
    st.id = 'fs-edit-css';
    st.appendChild(document.createTextNode(css));
    document.head.appendChild(st);
  }

  // ─── Boot ──────────────────────────────────────────────────────────────────
  function boot() {
    injectCss();
    captureHash();
    captureReveal();
    // The keeper announces a session arriving (another tab signed in) or ending.
    // Cheap, and it means the button appears where the curator is already looking.
    try { window.addEventListener('cpl-session-changed', updateButton); } catch (e) {}
    API._blocks = collectBlocks();      // sync: baked boxes (callers may read blocks() now)
    indexBlocks();
    document.addEventListener('click', onDocClick, true);
    document.addEventListener('dragstart', onDragStart, false);
    document.addEventListener('dragover', onDragOver, false);
    document.addEventListener('drop', onDrop, false);
    document.addEventListener('dragend', onDragEnd, false);
    // Section-level drag-reorder — parallel handlers, guarded on _dragSec so they
    // never cross-fire with the box handlers above (which guard on _dragEl).
    document.addEventListener('dragstart', onSecDragStart, false);
    document.addEventListener('dragover', onSecDragOver, false);
    document.addEventListener('drop', onSecDrop, false);
    document.addEventListener('dragend', onSecDragEnd, false);
    wireButton();
    fetchOverrides().then(function (map) {
      API._overrides = map;
      materializeAdded(map);            // insert reviewer-added boxes into the DOM
      API._blocks = collectBlocks();    // re-collect so they get blocks (add-keys kept)
      indexBlocks();
      applyOrder(map);                  // honor the saved box drag order (within grids)
      applySectionOrder(map);           // honor the saved SECTION drag order (within main)
      applySectionHidden(map);          // honor saved whole-section hides (section + TOC link)
      applyOverrides();                 // overlay html/hidden onto every block
      if (API._justAuthed) setCurating(true);
    });
  }

  // Test/inspection surface.
  window.CPL_FACTSHEET_EDIT = {
    collectBlocks: collectBlocks,
    applyOverrides: applyOverrides,
    blockSig: blockSig,
    stableText: stableText,
    blocks: function () { return API._blocks; },
    overrides: function () { return API._overrides; },
    setOverrides: function (m) { API._overrides = m || {}; },
    boot: boot,
    EXCLUDE_SECTIONS: EXCLUDE_SECTIONS,
    MOVE_ONLY_SECTIONS: MOVE_ONLY_SECTIONS,
    PROSE_ONLY_SECTIONS: PROSE_ONLY_SECTIONS,
    lockLinks: lockLinks,
    tocSlug: tocSlug,
    // section / grid model:
    gridContainers: gridContainers,
    canEditHtml: canEditHtml,
    // add/delete/reorder boxes:
    materializeAdded: materializeAdded,
    applyOrder: applyOrder,
    persistOrder: persistOrder,
    // section reorder:
    reorderableSectionIds: reorderableSectionIds,
    isReorderableSection: isReorderableSection,
    renderSectionHandles: renderSectionHandles,
    clearSectionHandles: clearSectionHandles,
    applySectionOrder: applySectionOrder,
    persistSectionOrder: persistSectionOrder,
    SECTION_ORDER_KEY: SECTION_ORDER_KEY,
    // section hide:
    sectionHiddenKey: sectionHiddenKey,
    isSectionHiddenKey: isSectionHiddenKey,
    isSectionHidden: isSectionHidden,
    applySectionHidden: applySectionHidden,
    setSectionHiddenDom: setSectionHiddenDom,
    toggleSectionHidden: toggleSectionHidden,
    addBox: addBox,
    deleteBox: deleteBox,
    toggleHidden: toggleHidden,
    setCurating: setCurating,
    // curate-button visibility:
    isRevealed: isRevealed,
    isReviewer: isReviewer,
    captureReveal: captureReveal,
    stripCurate: stripCurate,
    updateButton: updateButton,
    REVEAL_KEY: REVEAL_KEY,
    blockByEl: blockByEl,
    sampleInner: sampleInner,
    isAddedKey: isAddedKey,
    isOrderKey: isOrderKey,
    // images:
    sanitize: sanitize,
    safeImgSrc: safeImgSrc,
    decorateImg: decorateImg,
    setImgWidth: setImgWidth,
    figureInner: figureInner,
    isImgKey: isImgKey,
    isImgBlock: isImgBlock,
    IMG_PUBLIC: IMG_PUBLIC
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
