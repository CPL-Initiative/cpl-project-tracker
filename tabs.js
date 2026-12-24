// Sidebar tab router + rail auth badge + hamburger toggle.
//
// Replaces the inline tab-router that used to live at the bottom of
// CPL_Dashboard.html and the hardcoded VALID_TABS whitelist that caused
// PRs #117 and #118 (curator tabs added but never reached because the
// router wasn't updated). VALID_TABS is now DERIVED from the rendered
// nav so adding a tab is purely:
//   1) drop a <button class="cpl-tab" data-tab="..."> in the rail,
//   2) drop a <div class="cpl-tab-pane" data-tab="..."> in the main column,
//   3) ship the script.
//
// Exposes window.CPL_TABS.activate(tab) so other modules (quickstart.js)
// can route without touching location.hash directly.
(function () {
  var _currentTab = null;
  function navButtons() {
    return Array.prototype.slice.call(
      document.querySelectorAll('nav.cpl-tabs .cpl-tab[data-tab]')
    );
  }
  function validTabs() {
    return navButtons().map(function (b) { return b.getAttribute('data-tab'); });
  }
  /* Where a link that matches no page lands.
   *
   * Was `valid[0] || 'dashboard'` — the FIRST button in DOM order — and that is
   * wrong in two directions now.
   *
   * It is the CPL dashboard for every site, so a C&I visitor following a stale
   * link lands on CPL KPIs that their own menu deliberately hides. And DOM order
   * became curator-editable when the Admin tab shipped, so dragging any tab
   * above Dashboard silently moves the fallback with it — a menu edit quietly
   * changing routing.
   *
   * Every site already declares its own `home` (cobi_orgs.js). Ask for that.
   * DOM order stays as the last resort, because the org layer is optional and a
   * router that depends on it would fail closed — with no page at all. */
  function homeTab(valid) {
    try {
      var org = window.CPL_ORGS && window.CPL_ORGS.current && window.CPL_ORGS.current();
      var home = org && org.home;
      if (home && valid.indexOf(home) !== -1) return home;
    } catch (e) { /* never let the org layer cost the router */ }
    return valid[0] || 'dashboard';
  }
  // A tab folded into another keeps its old links: #knowledge-base opens the
  // Library's Knowledge Base view (Sam, Open Asks Sheet 121 card 1, 2026-10-23).
  // The Commons' collection view lives at #collect inside the CPL Commons tab (#3533), and the old College Data
  // Collection addresses, #commons/data[/...], are rewritten to it in place, so the ~34 files that link there keep
  // working and the address bar shows the new one.
  var FOLDED = { 'knowledge-base': ['library', 'knowledge-base'], 'collect': ['commons', 'collect'] };
  function redirectOld() {
    var h = (location.hash || '').replace(/^#/, '');
    var m = /^commons\/data(\/.*)?$/.exec(h);
    if (!m) return;
    var to = '#collect' + (m[1] && m[1] !== '/' ? m[1] : '');
    try { history.replaceState(history.state, '', location.pathname + location.search + to); }
    catch (e) { location.replace(to); }
  }
  /* Wave 2 PR 7: Common Subjects Reference retired into #commons/lists/subjects. Old hashes
     (#canonical-subj4, /list, /progress, /local, /open, …) rewrite in place so a bookmark lands. */
  function redirectCsr() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h !== 'canonical-subj4' && h.indexOf('canonical-subj4/') !== 0) return;
    var to = '#commons/lists/subjects';
    try { history.replaceState(history.state, '', location.pathname + location.search + to); }
    catch (e) { location.replace(to); }
  }
  /* Wave 2 PR 9: Common CR Reference retired into #commons/lists/crs. A queue address
     (#cr-reference/open, /names, /auto, …) keeps that filter. Progress, the list, and the
     old worklist open the list. */
  function redirectCcrr() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h !== 'cr-reference' && h.indexOf('cr-reference/') !== 0) return;
    var part = h.slice('cr-reference'.length).replace(/^\//, '').split('/')[0];
    var filters = { todo: 1, suggested: 1, auto: 1, held: 1, done: 1, open: 1, names: 1, solo: 1, flagged: 1 };
    var to = '#commons/lists/crs' + (filters[part] ? '/' + part : '');
    try { history.replaceState(history.state, '', location.pathname + location.search + to); }
    catch (e) { location.replace(to); }
  }
  /* Wave 3 item 10: the Common Course Reference tab retired into the Courses List (Sam, 2026-12-23). Every old address
     (#unified-courses, /list, /map) opens it, so a bookmark or a link in an old message still lands. */
  function redirectCcr() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h !== 'unified-courses' && h.indexOf('unified-courses/') !== 0) return;
    var to = '#coci-lookup/courses';
    try { history.replaceState(history.state, '', location.pathname + location.search + to); }
    catch (e) { location.replace(to); }
  }
  /* Wave 3 item 11: the titles waiting for a name, and Another look, are worked on the Commons Exhibits list. The
     Exhibits tab keeps its other views. */
  function redirectExhibits() {
    var m = /^#exhibits\/(held|conflict|another-look|renamed|rename-batch)(?:\/|$)/.exec(location.hash || '');
    if (!m) return;
    var to = '#commons/lists/exhibits/' + ({ 'another-look': 'look', renamed: 'renamed', 'rename-batch': 'rename' }[m[1]] || 'titles');
    try { history.replaceState(history.state, '', location.pathname + location.search + to); }
    catch (e) { location.replace(to); }
  }
  function parseHash() {
    redirectOld();
    redirectExhibits();
    redirectCsr();
    redirectCcr();
    redirectCcrr();
    var h = (location.hash || '').replace(/^#/, '');
    var parts = h.split('/');
    if (FOLDED[parts[0]]) parts = FOLDED[parts[0]].concat(parts.slice(1));
    return { tab: parts[0] || '', section: parts[1] || '' };
  }
  function fromHash() {
    var p = parseHash();
    var valid = validTabs();
    return (p.tab && valid.indexOf(p.tab) !== -1) ? p.tab : homeTab(valid);
  }
  function activate(tabName, opts) {
    var valid = validTabs();
    if (!tabName || valid.indexOf(tabName) === -1) tabName = homeTab(valid);
    navButtons().forEach(function (b) {
      var on = b.getAttribute('data-tab') === tabName;
      b.classList.toggle('active', on);
      // The side menu is navigation, not a tablist (S494: axe found tabs, group heads and
      // section links mixed in one role="tablist"), so the open tab is the current page.
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    var activePane = null;
    document.querySelectorAll('.cpl-tab-pane').forEach(function (p) {
      var on = p.getAttribute('data-tab') === tabName;
      p.classList.toggle('active', on);
      if (on) activePane = p;
    });
    // A link to a tab kept every pane hidden while the page parsed, so the home tab never
    // painted first (the #cpl-deeplink guard in the <head> of both HTMLs). Routed: lift it.
    var guard = document.getElementById('cpl-deeplink');
    if (guard && guard.parentNode) guard.parentNode.removeChild(guard);
    // Render the section TOC under the active rail item BEFORE the scroll
    // happens, so the TOC click handlers are wired by the time a sub-section
    // hash lands here.
    renderSectionToc(activePane, tabName);
    // Section scroll: if the hash carries a section slug AND the pane
    // declares it, scroll to that section instead of jumping to top.
    var sectionSlug = (opts && opts.section) || '';
    var sectionEl = sectionSlug ? sectionElementBySlug(activePane, sectionSlug) : null;
    if (sectionEl) {
      // Defer one frame so the pane's display:block has applied + layout has
      // settled before we measure scroll offsets.
      requestAnimationFrame(function () { sectionEl.scrollIntoView({ behavior: 'instant' in window ? 'instant' : 'auto', block: 'start' }); });
      setActiveTocItem(sectionSlug);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    }
    setupScrollSpy(activePane);
    // Mobile: close the slide-over after picking a tab.
    closeRail();
    // Refresh auth badge — sign-in state may have changed since last render.
    renderRailAuth();
    // Announce the activation so heavy per-tab modules (CCR/EACR/CER) can lazy-
    // load their data payload + do their first render only when their tab is
    // actually opened (perf — the ~17 MB of tab data is no longer eager). See
    // onActivate / loadScript below + the consumers' boot wiring.
    _currentTab = tabName;
    try {
      window.dispatchEvent(new CustomEvent('cpl-tab-activated', { detail: { tab: tabName } }));
    } catch (e) { /* CustomEvent unsupported — onActivate's current() check still fires */ }
  }
  function navigate(tabName, sectionSlug) {
    var hash = (tabName === 'dashboard' && !sectionSlug)
      ? '' : ('#' + tabName + (sectionSlug ? '/' + sectionSlug : ''));
    if (hash) location.hash = hash;
    else history.replaceState(null, '', location.pathname + location.search);
    activate(tabName, { section: sectionSlug || '' });
  }

  // -- Section TOC + scroll-spy (PR-Sidebar-B) --------------------------
  // Each tab pane optionally declares its sub-sections via a JSON
  // data-sections attribute: [{"slug","id","label"}, …]. When the tab is
  // active, those sections render as a nested <ul> under the active rail
  // item; clicking a TOC item smooth-scrolls + updates the URL hash to
  // "#<tab>/<slug>"; an IntersectionObserver highlights whichever section
  // is currently in view.
  var _scrollSpyObserver = null;
  function readSections(pane) {
    if (!pane) return [];
    var raw = pane.getAttribute('data-sections');
    if (!raw) return [];
    try { return JSON.parse(raw) || []; } catch (e) { return []; }
  }
  function sectionElementBySlug(pane, slug) {
    var defs = readSections(pane);
    for (var i = 0; i < defs.length; i++) {
      if (defs[i].slug === slug) {
        return document.getElementById(defs[i].id);
      }
    }
    return null;
  }
  function renderSectionToc(pane, tabName) {
    // Tear down any TOC from the previously-active tab.
    document.querySelectorAll('.cpl-sidebar-toc').forEach(function (el) { el.remove(); });
    var defs = readSections(pane);
    if (!defs.length) return;
    var navBtn = document.querySelector('nav.cpl-tabs .cpl-tab[data-tab="' + tabName + '"]');
    if (!navBtn) return;
    var ul = document.createElement('ul');
    ul.className = 'cpl-sidebar-toc';
    defs.forEach(function (def) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + tabName + '/' + def.slug;
      a.textContent = def.label;
      a.setAttribute('data-section-slug', def.slug);
      a.addEventListener('click', function (e) {
        e.preventDefault();
        navigate(tabName, def.slug);
      });
      li.appendChild(a);
      ul.appendChild(li);
    });
    // Insert AFTER the active rail button so the TOC nests visually under it.
    navBtn.parentNode.insertBefore(ul, navBtn.nextSibling);
  }
  function setActiveTocItem(slug) {
    document.querySelectorAll('.cpl-sidebar-toc a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-section-slug') === slug);
    });
  }
  function setupScrollSpy(pane) {
    if (_scrollSpyObserver) { _scrollSpyObserver.disconnect(); _scrollSpyObserver = null; }
    if (!('IntersectionObserver' in window)) return;
    var defs = readSections(pane);
    if (!defs.length) return;
    var slugByEl = {};
    var elements = [];
    defs.forEach(function (def) {
      var el = document.getElementById(def.id);
      if (el) { slugByEl[def.id] = def.slug; elements.push(el); }
    });
    if (!elements.length) return;
    // rootMargin biases the "active" band toward the top of the viewport
    // (header at ≈0, want the section currently being read, not the next one
    // peeking in at the bottom).
    var visible = {};
    _scrollSpyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting;
      });
      // Pick the topmost visible section as active.
      var bestEl = null, bestTop = Infinity;
      elements.forEach(function (el) {
        if (!visible[el.id]) return;
        var top = el.getBoundingClientRect().top;
        if (top < bestTop) { bestTop = top; bestEl = el; }
      });
      if (bestEl) setActiveTocItem(slugByEl[bestEl.id]);
    }, { rootMargin: '-80px 0px -55% 0px', threshold: 0 });
    elements.forEach(function (el) { _scrollSpyObserver.observe(el); });
  }

  // -- Rail auth badge --------------------------------------------------
  // The sidebar-footer indicator. It now speaks through COBI_IDENTITY — the
  // same reader and the same sentence the masthead chip uses — so the two
  // surfaces cannot disagree about whether you are signed in.
  //
  // THIS BADGE WAS HALF-BLIND FROM THE DAY IT WAS WRITTEN. It read only
  // sessionStorage.cpl_sb, the magic-link session, so a team-phrase holder
  // curating happily was told "not signed in" on every tab. Reading one of two
  // credentials and reporting the answer as the whole truth is the same shape
  // as a capped list rendering as a census.
  //
  // And "use a curator tab to sign in" was an instruction with no door: it
  // named no tab, and the tab it meant is reviewer-ONLY, so the phrase could
  // never have opened it either. The masthead chip carries the controls; this
  // points at it rather than at a tab that cannot help.
  function readSession() {
    try {
      var s = JSON.parse(sessionStorage.getItem('cpl_sb') || 'null');
      if (s && typeof s.access_token === 'string') return s;
    } catch (e) {}
    return null;
  }
  function renderRailAuth() {
    var el = document.getElementById('cpl-rail-auth');
    if (!el) return;
    var ID = window.COBI_IDENTITY;
    el.innerHTML = '';
    // The magic-link-only reading survives ONLY as the fallback for when the
    // shared module is absent. Half an answer beats a blank footer; it is never
    // the preferred one.
    var g = (ID && ID.greeting) ? ID.greeting() : null;
    var on = g ? g.tone !== 'none' : !!readSession();
    var row = document.createElement('div');
    row.className = on ? 'cpl-rail-auth-on' : 'cpl-rail-auth-off';
    row.textContent = on ? '\u2713 ' + (g ? g.short : 'signed in') : '\u2014 not unlocked';
    el.appendChild(row);
    var sub = document.createElement('span');
    sub.className = 'cpl-rail-auth-email';
    if (g) {
      sub.textContent = on ? g.text : 'Sign in or unlock at the top right.';
    } else {
      var s = readSession();
      sub.textContent = (s && s.email) ? s.email : 'Sign in or unlock at the top right.';
    }
    el.appendChild(sub);
  }

  // -- Hamburger / slide-over -------------------------------------------
  function openRail() { document.body.classList.add('cpl-rail-open'); }
  function closeRail() { document.body.classList.remove('cpl-rail-open'); }
  function toggleRail() { document.body.classList.toggle('cpl-rail-open'); }
  function wireHamburger() {
    var btn = document.getElementById('cpl-hamburger');
    if (btn) btn.addEventListener('click', toggleRail);
    // Click outside the rail closes it (the overlay pseudo-element captures
    // clicks on body in the narrow-screen state).
    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('cpl-rail-open')) return;
      var rail = document.querySelector('.cpl-sidebar');
      var hbg = document.getElementById('cpl-hamburger');
      if (rail && (rail.contains(e.target) || (hbg && hbg.contains(e.target)))) return;
      closeRail();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeRail();
    });
  }

  // -- Wire it all up ---------------------------------------------------
  function init() {
    navButtons().forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-tab'));
      });
    });
    // The sidebar brand link is not a .cpl-tab (it's the rail header), but it
    // carries data-tab="dashboard" so clicking the brand returns home.
    document.querySelectorAll('.cpl-sidebar-brand a[data-tab]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        navigate(a.getAttribute('data-tab'));
      });
    });
    window.addEventListener('hashchange', function () {
      var p = parseHash();
      activate(fromHash(), { section: p.section });
    });
    window.addEventListener('storage', function (e) {
      if (!e.key || e.key === 'cpl_sb') renderRailAuth();
    });
    window.addEventListener('focus', renderRailAuth);
    window.addEventListener('cpl-auth-change', renderRailAuth);
    // cpl_session.js dispatches THIS name, not cpl-auth-change. Listening for
    // only one of the two is why the keeper's announcements — a renewal, a
    // sign-out, another browser tab signing in — never reached the rail.
    window.addEventListener('cpl-session-changed', renderRailAuth);
    window.addEventListener('cpl-team-pass-unlocked', renderRailAuth);
    wireHamburger();
    var p0 = parseHash();
    activate(fromHash(), { section: p0.section });
    renderRailAuth();
  }

  // -- Lazy per-tab boot helpers (perf) ---------------------------------
  // onActivate(tab, cb): run cb ONCE, the first time `tab` is activated. Covers
  // the deep-link / refresh-onto-this-tab case where the tab is already active
  // by the time the consumer registers (tabs.js init() runs before the
  // consumers' top-level code finishes wiring, so we also check _currentTab).
  function onActivate(tabName, cb) {
    var done = false;
    function go() { if (done) return; done = true; cb(); }
    window.addEventListener('cpl-tab-activated', function (e) {
      if (e && e.detail && e.detail.tab === tabName) go();
    });
    if (_currentTab === tabName) go();
  }
  // loadScript(src, globalName, cb): inject `src` once (idempotent by src) and
  // invoke cb when it's loaded — or immediately if `globalName` is already on
  // window. Fails soft (cb still fires on error so the consumer's own
  // missing-data guard can render a graceful empty state). Used to pull the
  // heavy per-tab data files (statewide_data.js, unified_courses_data.js, …) on
  // demand rather than eagerly at page load.
  /* name -> "name?v=<hash>" when the deploy stamped a manifest for it.
   * Exposed on CPL_TABS so any other runtime loader can opt in without growing a
   * second copy of this logic — the repo already pays for one assistant living in
   * three files. */
  function assetUrl(src) {
    try {
      var m = window.CPL_ASSET_V;
      if (m && typeof src === 'string' && m[src]) return src + '?v=' + m[src];
    } catch (e) { /* fail open — see loadScript */ }
    return src;
  }

  function loadScript(src, globalName, cb) {
    if (globalName && window[globalName]) { cb(); return; }
    var existing = document.querySelector('script[data-lazy-src="' + src + '"]');
    if (existing) {
      var st = existing.getAttribute('data-lazy-loaded');
      if (st === '1') { cb(); return; }
      if (st === 'error') {
        // The first injection failed — a tag stuck in this state used to
        // swallow every later loadScript call for the same src (the 'load'
        // event on a failed script never fires). Drop it and re-inject.
        existing.parentNode.removeChild(existing);
      } else {
        existing.addEventListener('load', function () { cb(); });
        existing.addEventListener('error', function () { cb(); });
        return;
      }
    }
    var s = document.createElement('script');
    /* Cache-bust from the deploy-time manifest (scripts/stamp_asset_versions.py).
     * COBI lazy-loads 34 tab modules through here, so this ONE line is what keeps
     * a reader from sitting on a stale tab after a deploy — the <script> tags in
     * the HTML are the shell, these are the substance.
     *
     * ⚠ THE DEDUPE KEY STAYS THE UNVERSIONED NAME. `data-lazy-src` is how the
     * idempotency check above finds an existing tag; keying it on the stamped URL
     * would make a second loadScript('college_briefing.js') miss the tag it just
     * injected and load the module twice.
     *
     * ⚠ AND IT FAILS OPEN. No manifest (a local file:// open, an older deploy, a
     * page that never got one) means the plain name, i.e. exactly today's
     * behavior — never a broken src. */
    s.src = assetUrl(src);
    s.setAttribute('data-lazy-src', src);
    s.onload = function () { s.setAttribute('data-lazy-loaded', '1'); cb(); };
    s.onerror = function () { s.setAttribute('data-lazy-loaded', 'error'); cb(); };
    document.head.appendChild(s);
  }

  window.CPL_TABS = {
    activate: activate,
    navigate: navigate,
    valid: validTabs,
    current: function () { return _currentTab; },
    onActivate: onActivate,
    loadScript: loadScript,
    assetUrl: assetUrl,
    openRail: openRail,
    closeRail: closeRail,
    renderRailAuth: renderRailAuth
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
