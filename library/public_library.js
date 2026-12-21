// public_library.js — the public CPL Library page (library/index.html).
//
// Reads the listed pieces live through cpl_library_public() (anon, public fields
// only; kb/supabase_cpl_library_public.sql). A failed read says so and paints no
// list rather than a partial one. Each card says who the piece is made for (Sam,
// Open Asks Sheet 120 card 4, 2026-10-23), and For, beside the search, lists the
// names present, grouped by kind when there is more than one kind.
//
// Sam, 2026-10-24: Sort opens on Most recent; a card shows one line of its occasion
// and two of its summary, ending in an ellipsis (the whole text stays in the page for
// search and for screen readers). Nothing is remembered between visits.
//
// The hero (S815, 2026-12-15, Sam: "I want all public cobi views that use a hero to use the
// stories instead of static pics"): the My CPL Story students, read, framed and cycled by the
// shared story_hero.js; this file only names the page's elements. With no stories the arc stays
// empty and the hero is its wash and title.
// Test: tests/public_library.test.js
(function () {
  "use strict";
  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  var SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
  var RPC = SUPABASE_URL + "/rest/v1/rpc/cpl_library_public";
  var KIND = { visual: "Visual", deck: "Slides", film: "Film", document: "Document", spreadsheet: "Spreadsheet" };
  var OPEN = { visual: "Open the visual", deck: "Open the slides", film: "Watch the film", document: "Open the document", spreadsheet: "Open the spreadsheet" };
  var FOR_KIND = { colleges: "All colleges", college: "College", district: "District", agency: "Agency", vendor: "Vendor", co: "Chancellor's Office", community: "Student/Community", other: "Other" };
  var FOR_PLURAL = { colleges: "All colleges", college: "Colleges", district: "Districts", agency: "Agencies", vendor: "Vendors", co: "Chancellor's Office", community: "Students and community", other: "Other" };
  // Student/Community (Sam, S789, 2026-12-10: "add an audience choice \"Student/Community\""): a piece made for
  // students or the public at large; its name is optional (a cohort, a program, a community group).
  var FOR_ORDER = ["colleges", "college", "district", "agency", "vendor", "co", "community", "other"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var state = { rows: null, error: null, q: "", forName: "all", sort: "recent" };
  var hero = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? MONTHS[+m[2] - 1] + " " + (+m[3]) + ", " + m[1] : "";
  }
  function forWord(r) { return r.for_kind === "other" ? (r.for_category || "Other") : (FOR_KIND[r.for_kind] || ""); }
  function matches(r) {
    if (state.forName !== "all" && r.for_name !== state.forName) return false;
    var q = state.q.trim().toLowerCase();
    if (!q) return true;
    return [r.title, r.occasion, r.summary, (r.topics || []).join(" "), r.for_name, forWord(r), KIND[r.kind]].join(" ").toLowerCase().indexOf(q) !== -1;
  }
  // The date a card shows and sorts by: its newest version's (Sam, 2026-11-06: "date for ver 5 not updating"),
  // else the date it was made.
  function shownDate(r) { return r.revised_on || r.made_on || ""; }
  // Most recent first by that date; a piece with no date goes last.
  // Ties, and Title A–Z, read the title.
  function byTitle(a, b) { return String(a.title || "").localeCompare(String(b.title || ""), "en", { sensitivity: "base" }); }
  function sorted(list) {
    var by = state.sort;
    return list.slice().sort(function (a, b) {
      if (by === "title") return byTitle(a, b);
      var da = shownDate(a), db = shownDate(b);
      if (da !== db) {
        if (!da) return 1;
        if (!db) return -1;
        return (by === "oldest" ? da < db : da > db) ? -1 : 1;
      }
      return byTitle(a, b);
    });
  }
  // For: the names present, grouped by kind when the pieces are made for more than one
  // kind. It does not paint when no listed piece names who it is for.
  function renderFor() {
    var names = document.getElementById("lib-ent"), wrap = document.getElementById("lib-for-wrap");
    if (!names) return;
    var groups = {}, seen = {};
    (state.rows || []).forEach(function (r) {
      if (!r.for_kind || !r.for_name || seen[r.for_name]) return;
      seen[r.for_name] = true;
      (groups[r.for_kind] = groups[r.for_kind] || []).push(r.for_name);
    });
    var kinds = FOR_ORDER.filter(function (k) { return groups[k]; });
    function opt(n) { return '<option value="' + esc(n) + '"' + (state.forName === n ? " selected" : "") + ">" + esc(n) + "</option>"; }
    var body = kinds.length > 1
      ? kinds.map(function (k) { return '<optgroup label="' + esc(FOR_PLURAL[k]) + '">' + groups[k].sort().map(opt).join("") + "</optgroup>"; }).join("")
      : kinds.length ? groups[kinds[0]].sort().map(opt).join("") : "";
    names.innerHTML = '<option value="all"' + (state.forName === "all" ? " selected" : "") + ">Everyone</option>" + body;
    if (wrap) wrap.hidden = !kinds.length;
  }
  function render() {
    var grid = document.getElementById("lib-grid"), st = document.getElementById("lib-state");
    if (!grid || !st) return;
    if (state.error) { st.textContent = state.error; grid.innerHTML = ""; return; }
    if (!state.rows) { st.textContent = "Loading the library…"; grid.innerHTML = ""; return; }
    var list = sorted(state.rows.filter(matches));
    st.textContent = !state.rows.length ? "The library has no pieces listed yet."
      : list.length === state.rows.length ? state.rows.length + (state.rows.length === 1 ? " piece" : " pieces")
      : list.length + " of " + state.rows.length + " pieces match";
    grid.innerHTML = list.map(function (r) {
      var safe = /^https:\/\//.test(r.url || "");
      var madeFor = r.for_kind ? (r.for_name ? "For " + r.for_name : "Made for " + forWord(r)) : "";
      var title = esc(r.title);
      return '<article class="piece"><div class="meta">' + esc(KIND[r.kind] || r.kind) + (shownDate(r) ? " · " + esc(fmtDate(shownDate(r))) : "") +
        (r.version_label ? ' <span class="ver">' + esc(r.version_label) + "</span>" : "") + "</div>" +
        "<h2>" + (safe ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + title + '<span class="sr-only"> (opens in a new tab)</span></a>' : title) + "</h2>" +
        (madeFor ? '<div class="for">' + esc(madeFor) + "</div>" : "") +
        (r.occasion ? '<p class="occ">' + esc(r.occasion) + "</p>" : "") +
        (r.summary ? '<p class="sum">' + esc(r.summary) + "</p>" : "") +
        (safe ? '<span class="go" aria-hidden="true">' + esc(OPEN[r.kind] || "Open") + "</span>" : "") +
        "</article>";
    }).join("");
  }
  function paint() { renderFor(); render(); }

  // ── The hero: the My CPL Story students (library/story_hero.js) ─────────
  // The story hugs the photo's curve (Sam, S848, 2026-12-21, with a screenshot of the funding hero: "here's a
  // screenshot of how the hero story should wrap against the pic"). As hug() in funding-model/story_hero.js does: the
  // story's right edge moves to the photo's center, and a right float shaped to the photo's ellipse (the slides' clip,
  // ellipse(67% 60% at 75% 50%)) holds each line GAP px short of the curve and clear of the My CPL Story mark. Run after
  // every story change, logo load, resize and font load. Stacked (the photo above the story) it clears itself.
  var GAP = 36, STEP = 4, hugQueued = false, hugWatched = false;
  function hugCss() {
    if (document.getElementById("lib-hug-css")) return;
    var st = document.createElement("style");
    st.id = "lib-hug-css";
    st.textContent = ".hero-sig.lib-hug{display:block;max-width:none}" +
      ".hero-sig.lib-hug>p+p,.hero-sig.lib-hug>.sh-logo{margin-top:4px}" +
      ".hero-sig.lib-hug>.sh-logo{display:inline-block;vertical-align:top}" +
      ".lib-hugf{display:none}.hero-sig.lib-hug>.lib-hugf{display:block;float:right}";
    document.head.appendChild(st);
  }
  function hug() {
    var sec = document.querySelector("section.hero"), sig = document.getElementById("lib-sig"), ph = document.getElementById("lib-hero");
    if (!sec || !sig || !ph || sig.hidden) return;
    hugCss();
    var f = sig.querySelector(".lib-hugf");
    if (!f) {
      f = document.createElement("span");
      f.className = "lib-hugf";
      f.setAttribute("aria-hidden", "true");
      sig.insertBefore(f, sig.firstChild);
    }
    sig.classList.remove("lib-hug");
    sig.style.marginRight = sig.style.width = "";
    f.removeAttribute("style");
    f.removeAttribute("data-shape");
    var win = document.defaultView || window, pr = ph.getBoundingClientRect(), s0 = sig.getBoundingClientRect();
    if (!(pr.width > 0 && pr.height > 0)) return;  // no layout (a test DOM): the story keeps its straight edge
    if (s0.top >= pr.bottom - 1) return;           // stacked: the photo sits above the story
    var m0 = parseFloat(win.getComputedStyle(sig).marginRight) || 0, areaRight = s0.right + m0, left = sec.getBoundingClientRect().left;
    var mk = document.querySelector("#lib-hero-mark .hero-mark");
    sig.classList.add("lib-hug");
    for (var pass = 0; pass < 6; pass++) {
      pr = ph.getBoundingClientRect();
      var cx = pr.left + pr.width * 0.75, rx = pr.width * 0.67, cy = pr.top + pr.height / 2, ry = pr.height * 0.6;
      sig.style.width = Math.max(0, cx - left) + "px";
      sig.style.marginRight = (areaRight - cx) + "px";
      var sr = sig.getBoundingClientRect(), h = sr.height - (parseFloat(win.getComputedStyle(sig).paddingBottom) || 0);
      var mr = mk ? mk.getBoundingClientRect() : null;
      var edge = function (y) {
        var d = Math.min(1, Math.abs(y - cy) / ry), x = cx - rx * Math.sqrt(1 - d * d) - GAP;
        if (mr && mr.width && y >= mr.top - 8 && y <= mr.bottom) x = Math.min(x, mr.left - 16);  // and clear of the mark
        return x;
      };
      var minx = cx, y, pts = [];
      for (y = 0; y <= h; y += STEP) minx = Math.min(minx, edge(sr.top + y));
      var w = Math.max(0, cx - minx);
      for (y = 0; y <= h; y += STEP) pts.push(Math.max(0, edge(sr.top + y) - minx).toFixed(1) + "px " + y + "px");
      pts.push(w.toFixed(1) + "px " + h.toFixed(1) + "px", w.toFixed(1) + "px 0px");
      f.style.cssText = "width:" + w.toFixed(1) + "px;height:" + h.toFixed(1) + "px;shape-outside:polygon(" + pts.join(",") + ")";
      f.setAttribute("data-shape", pts.join(","));  // the same polygon, readable where a browser has no shapes (the test)
      var p2 = ph.getBoundingClientRect();
      if (Math.abs(sig.getBoundingClientRect().height - sr.height) <= 1 && Math.abs(p2.height - pr.height) <= 1) break;  // settled
    }
  }
  function hugLater() {
    if (hugQueued) return;
    hugQueued = true;
    var win = document.defaultView || window, go = function () { hugQueued = false; hug(); };
    if (win.requestAnimationFrame) win.requestAnimationFrame(go); else win.setTimeout(go, 16);
  }
  function hugWatch() {
    if (hugWatched) return;
    hugWatched = true;
    var win = document.defaultView || window, sec = document.querySelector("section.hero");
    win.addEventListener("resize", hugLater);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(hugLater);
    if (sec && win.ResizeObserver) new win.ResizeObserver(hugLater).observe(sec);  // Ask Sierra opening narrows the page
  }

  function heroInit() {
    var SH = window.CPL_STORY_HERO;
    if (!SH || !document.getElementById("lib-hero")) return null;
    return SH.mount({
      dir: "my-cpl-story/", photo: "#lib-hero", slide: "hero-slide", on: "is-on", pause: "#lib-hero-pause",
      name: "#lib-sig-name", cap: "#lib-sig-cap", head: "#lib-sig-head",
      ready: function () {
        var sec = document.querySelector("section.hero"), sig = document.getElementById("lib-sig"), mk = document.getElementById("lib-hero-mark");
        if (sec) { sec.classList.add("has-stories"); sec.style.setProperty("--sigmask", "url(my-cpl-story/assets/sam_signature.png)"); }
        if (sig) sig.hidden = false;
        if (mk) mk.hidden = false;
        hugWatch();
        hugLater();
      },
      shown: function () { hug(); }
    });
  }

  function load() {
    return window.fetch(RPC, {
      headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON }
    }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    }).then(function (rows) {
      state.rows = Array.isArray(rows) ? rows : []; state.error = null;
      paint();
    }).catch(function (e) {
      state.rows = null;
      state.error = "The library could not be loaded just now (" + (e && e.message ? e.message : "network") + "). Please try again shortly.";
      render();
    });
  }
  function init() {
    var q = document.getElementById("lib-q");
    if (q) q.addEventListener("input", function () { state.q = q.value; render(); });
    var ent = document.getElementById("lib-ent");
    if (ent) ent.addEventListener("change", function () { state.forName = ent.value; render(); });
    var sort = document.getElementById("lib-sort");
    if (sort) { sort.value = state.sort; sort.addEventListener("change", function () { state.sort = sort.value; render(); }); }
    hero = heroInit();
    return load();
  }
  window.CPL_PUBLIC_LIBRARY = { init: init, load: load, render: render, paint: paint, _state: state, _matches: matches, _sorted: sorted,
    _hero: function () { return hero; }, _hug: hug };
  if (typeof document !== "undefined" && document.readyState !== "loading") init();
  else if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
})();
