/* The public Credential Catalog (library/adopt/): every credential's CPL status, the colleges that award CPL for
 * each, the way to ask a college to add or evaluate one, and an analysis for faculty. Sam, Open Asks Sheet 147
 * (2026-10-31), and his asks of 2026-11-06 on the mock (https://claude.ai/artifact/2r9apBWRRiaYS6CNqYy3Ds): the
 * full width, a clickable matrix, a working adult's order (fields first, the exams last), multi-select pickers with
 * College and District as one and the two region schemes as one, a List view, three figure tiles that open what they
 * count, CPL status in public words with Show folded into it, A for a college that could adopt, a resizable side
 * panel, and no bare "MAP" in public strings. What a credential earns is CPL (Sam, 2026-12-31: "rather than credit, use
 * CPL"), and What is CPL? in the header says what that is (resource_links.js).
 *
 * Reads adopt_data.json (the settled credentials; kb/_build_adopt_page.py), then adopt_more.json (the other CPL
 * statuses: Being reviewed, Not yet evaluated, Known to a college with no CPL yet), and adopt_align.json when a
 * panel opens (kb/_build_adopt_align.py). Writes nothing and remembers no filter (Sam, 2026-10-21); the browser keeps
 * only the theme and the panel's width (layout). ?college=<name> opens on one college and the address follows a single
 * college pick, so a link can be sent. ?credential=<title>&issuer=<issuer> opens that credential on its request: the way
 * CPL Pathways sends a reader here (Sam, 2026-12-28; openLinked, below). Could adopt is the course a college already
 * teaches under the credential's identity, never the TOP or C-ID overlap (Sam, 2026-09-24).
 *
 * window.CPL_ADOPT exposes the pure parts (scope, stdOf, match, rows, cols, csv, groupKey) for tests/public_adopt.test.js.
 */
(function () {
  "use strict";

  var DATA_URL = "./adopt_data.json", MORE_URL = "./adopt_more.json", ALIGN_URL = "./adopt_align.json", AI_URL = "./adopt_ai.json";
  var SKILLS_URL = "./credential_skills.json";  // skills the issuer publishes, keyed on issuer + credential name (kb/_build_credential_skills_panel.py)
  var SHARD_URL = "../../kb/cpl_ai/hosted/shards/";  // CPL-AI's whole recommendations, hosted frozen (kb/cpl_ai/hosted/)
  var TIER = { 1: "Strong evidence", 2: "Faculty interpretation", 3: "Limited evidence" };
  var MAP_PAGE = "https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses";  // map_links.js MAP_PAGE
  var MAP_VIEW = "&View=Non-Military";
  var HANDOUT = "../cpl-opportunity/?college=";
  var FIND_COLLEGE = "https://map.rccd.edu/cpllandingpages/";
  var PORTAL = "https://creditforbeingyou.org/";
  // The statewide route (Sam, Open Asks Sheet 162, 2026-11-06): a public request to prioritize review of a credential,
  // never an evaluation promise. One INSERT-only function takes it; one aggregate returns the count beside each credential
  // (kb/migrations/2026-11-06_credential_priority_requests.sql). The public anon key reads nothing else.
  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  var SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
  var ASK_URL = SUPABASE_URL + "/rest/v1/rpc/credential_priority_request";
  var COUNTS_URL = SUPABASE_URL + "/rest/v1/rpc/credential_priority_counts";
  // Add your credential (Sam, 2026-11-06: "yes, build the add your credential route"; DR-32): when the search finds
  // nothing, a visitor names the credential, its issuer, its kind and a link. One INSERT-only function takes it; nothing
  // shows until a reviewer verifies it, and the one read returns verified rows only
  // (kb/migrations/2026-11-06_credential_submissions.sql).
  var ADD_URL = SUPABASE_URL + "/rest/v1/rpc/credential_submission_add";
  // A form that has taken its limit for the day answers 429 (rows_in_a_day in the database).
  function dayFull(e) { return !!e && e.message === "429"; }
  var VERIFIED_URL = SUPABASE_URL + "/rest/v1/rpc/credential_submissions_verified";
  var KINDS = [["license", "License"], ["certification", "Certification"], ["badge", "Badge"]];
  // Labels alone on the page (Sam, 2026-12-29: "Stop overexplaining in COBI's UI"); a button's spoken name adds what it acts on.
  var ASK = "Request review", QUICK = "Request Quick Adopt from", WAIT = "Loading\u2026", UNREAD = "Not loaded. Reload the page.";
  var PAGE = 72;       // cards or rows drawn at a time
  var CHIPS = 6;       // Request Quick Adopt chips before "and N more"
  var ROW_H = 44;      // the matrix row height, px (CSS .mx tbody tr)
  var OVERSCAN = 12;   // rows drawn past the viewport, each side
  var PANEL_MIN = 360, PANEL_MAX = 1200, PANEL_DEFAULT = 560;

  // CPL status, in the public's words. The Commons keeps the curation words: awarded = Awarded somewhere,
  // inmap = In MAP, no articulation yet, held = Held for title review, harvested = Harvested, no exhibit yet.
  var STD = { awarded: "Earns CPL", here: "Earns CPL here", open: "Earns CPL elsewhere",
    inmap: "Known to a college, no CPL yet", held: "Being reviewed", harvested: "Not yet evaluated" };
  var STD_ORDER = ["awarded", "inmap", "held", "harvested"];
  var STD_ORDER_SCOPED = ["here", "open", "inmap", "held", "harvested"];
  var EXAM_ISSUERS = { "College Board": 1, "International Baccalaureate Organization (IBO)": 1,
    "Defense Activity for Non-Traditional Education Support (DANTES)": 1 };
  var EXAM_KEY = "exams", EXAM_LABEL = "High school and college exams (AP, IB, CLEP, DSST)";
  var NONE_KEY = "none", NONE_LABEL = "No field assigned yet";

  var D = null, A = null, R = [], AI = null;
  var f = { q: "", colleges: {}, regions: {}, areas: {}, sectors: {}, types: {}, rec: {}, standing: { awarded: true }, sort: "field" };
  var FOLD_KEY = "cpl_catalog_folds";
  var folds = (function () {
    var d = { review: true, grp: {}, rvView: "cards" };
    try { var v = JSON.parse(localStorage.getItem(FOLD_KEY) || "null"); if (v && typeof v === "object") {
      if (typeof v.review === "boolean") d.review = v.review;
      if (v.grp && typeof v.grp === "object") d.grp = v.grp; if (v.rvView === "list") d.rvView = "list"; } } catch (e) { /* private window */ }
    return d;
  })();
  var state = { view: "list", shown: PAGE, rows: [], cols: [], groups: [], flat: [], mxRows: [], sel: null, sc: null, other: {}, asks: {}, asksRead: false, skillsOpen: {} };
  var pickers = {};

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* The issuer's page: a link, or, when kb/_check_credential_links.py found it broken (lk), plain words that say
     when it was checked and no link (2026-12-02). cls names the link's class, if any. */
  function issuerPage(x, cls) {
    if (!x || !x.u) return "";
    if (x.lk === "broken") return '<span class="lk-broken">Issuer’s page not found' + (x.lc ? " on " + esc(x.lc) : "") + "</span>";
    return "<a" + (cls ? ' class="' + cls + '"' : "") + ' href="' + esc(x.u) + '" target="_blank" rel="noopener">Issuer’s page</a>';
  }
  // A settled credential's own page on CPL Pathways: the classes toward it, the credit and the degree, for the college in
  // hand. The rest of this list has no page there. The whole window follows it, so a bar it was opened in closes with it.
  function degreeRoute(c, at) {
    var one = Object.keys(state.sc || {}), i = at != null ? at : one.length === 1 ? one[0] : null;
    return D.credentials.indexOf(c) < 0 ? "" : '<a href="../../index.html#cpl-pathways/' + (i == null ? "" : "college/" + encodeURIComponent(D.colleges[i][0]) + "/")
      + "credential/" + encodeURIComponent(c.t) + '" target="_top">Degree route<span class="sr-only"> for ' + esc(c.t) + "</span></a>";
  }
  function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }
  function units(u) { u = Number(u || 0); return (Math.round(u * 10) / 10).toString(); }
  function unitWords(u) { u = units(u); return u + (u === "1" ? " unit" : " units"); }
  function plural(n, one, many) { return fmt(n) + " " + (n === 1 ? one : many); }
  function mapUrl(id) { return MAP_PAGE + "?Exhibit=" + encodeURIComponent(id) + MAP_VIEW; }
  function keys(o) { return Object.keys(o || {}).filter(function (k) { return o[k]; }); }
  function any(o) { return keys(o).length > 0; }

  /* ── The pure parts ─────────────────────────────────────────────────────────────── */

  function isExam(c) { return EXAM_ISSUERS[c.i] === 1 || /^(AP|CLEP|IB|DSST) /.test(c.t || ""); }
  function groupKey(c) { return isExam(c) ? EXAM_KEY : (c.s || NONE_KEY); }
  function groupLabel(data, k) { return k === EXAM_KEY ? EXAM_LABEL : k === NONE_KEY ? NONE_LABEL : ((data.sectors || {})[k] || k); }

  // The colleges the college filters leave, as a set of indexes; null when no college filter is set.
  function scope(data, f) {
    if (!any(f.colleges) && !any(f.regions) && !any(f.areas)) return null;
    var out = {};
    data.colleges.forEach(function (c, i) {
      if (any(f.colleges) && !f.colleges[i]) return;
      if (any(f.regions) && !f.regions[c[3]]) return;
      if (any(f.areas) && !f.areas[c[4]]) return;
      out[i] = true;
    });
    return out;
  }

  // A row's CPL status as the picked scope sees it: an awarded credential is "here" or "open" inside a scope.
  function stdOf(c, sc) {
    if (c.std !== "awarded" || !sc) return c.std;
    return c.a.some(function (a) { return sc[a[0]]; }) ? "here" : "open";
  }

  // The words a search reads on a row; each typed word must start one of them: "aws" finds AWS, never "chainsaws".
  function hay(c) { return (c.t + " " + (c.aka || []).join(" ") + " " + (c.i || "") + " " + (c.k || "") + " " + (c.c || []).map(function (x) { return x[1] || ""; }).join(" ")).toLowerCase(); }
  function starts(q) { return q.toLowerCase().split(/\s+/).filter(Boolean).map(function (w) { return new RegExp("(^|[^a-z0-9])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); }); }
  function match(c, f, sc, anyStanding) {
    if (!anyStanding && any(f.standing) && !f.standing[stdOf(c, sc)]) return false;  // no status picked: every status
    if (f.q) { var h = hay(c); if (!starts(f.q).every(function (re) { return re.test(h); })) return false; }
    if (any(f.sectors) && !f.sectors[groupKey(c)]) return false;
    if (any(f.types)) { if (!(c.y || []).some(function (y) { return f.types[y]; })) return false; }
    if (f.rec && any(f.rec) && !((f.rec.sw && c.sw) || (f.rec.ai && c.ai))) return false;
    return true;
  }

  function cmpTitle(x, y) { return x.t.localeCompare(y.t, "en", { sensitivity: "base", numeric: true }); }
  function cmpMost(x, y) { return (y.a.length - x.a.length) || cmpTitle(x, y); }
  function sorter(f, sc) {
    var inner = (f.sort === "field-most" || f.sort === "most") ? cmpMost : cmpTitle;
    return function (x, y) {
      if (sc) {  // a college's own course first (it teaches a matching course)
        var cx = (x.c || []).some(function (c) { return sc[c[0]]; }) ? 1 : 0;
        var cy = (y.c || []).some(function (c) { return sc[c[0]]; }) ? 1 : 0;
        if (cx !== cy) return cy - cx;
      }
      return inner(x, y);
    };
  }
  function grouped(f) { return f.sort === "field" || f.sort === "field-most"; }

  // Field order: the largest fields first, the exams last, so a working adult meets their trade before the AP list.
  function fieldOrder(data, all) {
    var n = {};
    (data.credentials || []).forEach(function (c) { var k = groupKey(c); n[k] = (n[k] || 0) + 1; });
    (all || []).forEach(function (c) { var k = groupKey(c); if (!n[k]) n[k] = 0; });
    var ks = Object.keys(n).filter(function (k) { return k !== EXAM_KEY && k !== NONE_KEY; });
    ks.sort(function (a, b) { return (n[b] - n[a]) || groupLabel(data, a).localeCompare(groupLabel(data, b)); });
    if (n[NONE_KEY] != null) ks.push(NONE_KEY);
    if (n[EXAM_KEY] != null) ks.push(EXAM_KEY);
    return { keys: ks, n: n };
  }

  function rows(data, all, f) {
    var sc = scope(data, f);
    var list = all.filter(function (c) { return match(c, f, sc); });
    list.sort(sorter(f, sc));
    return list;
  }

  function cols(data, f) {
    var sc = scope(data, f), out = [];
    data.colleges.forEach(function (c, i) { if (!sc || sc[i]) out.push(i); });
    return out;
  }

  function csvCell(v) {
    v = String(v == null ? "" : v);
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function csvList(data, list) {
    var lines = [["Credential", "Issuer", "Type", "Field", "CPL status", "Colleges awarding", "Median units",
      "Colleges and units", "Already teach a matching course", "Request Quick Adopt"].map(csvCell).join(",")];
    list.forEach(function (c) {
      lines.push([
        c.t, c.i || "", (c.y || []).map(function (i) { return data.types[i]; }).join("; "), groupLabel(data, groupKey(c)),
        STD[c.std] || "", c.a.length, c.p != null ? units(c.p) : "",
        c.a.map(function (a) { return data.colleges[a[0]][0] + " (" + units(a[1]) + ")"; }).join("; "),
        (c.c || []).map(function (x) { return data.colleges[x[0]][0] + (x[1] ? " (" + x[1] + ")" : ""); }).join("; "),
        (c.m || []).map(function (m) { return m[0] + " " + mapUrl(m[0]); }).join("; ")
      ].map(csvCell).join(","));
    });
    return lines.join("\r\n");
  }
  function csvMatrix(data, list, columns) {
    var lines = [["Credential"].concat(columns.map(function (i) { return data.colleges[i][0]; })).map(csvCell).join(",")];
    list.forEach(function (c) {
      if (!c.a.length && !(c.c || []).length) return;
      var art = {}, could = {};
      c.a.forEach(function (a) { art[a[0]] = a[1]; });
      (c.c || []).forEach(function (x) { could[x[0]] = true; });
      lines.push([c.t].concat(columns.map(function (i) {
        return art[i] != null ? units(art[i]) : could[i] ? "A" : "";
      })).map(csvCell).join(","));
    });
    return lines.join("\r\n");
  }

  /* ── State ──────────────────────────────────────────────────────────────────────── */

  function scopeName() {
    var cs = keys(f.colleges);
    if (cs.length === 1) return D.colleges[Number(cs[0])][0];
    if (cs.length > 1) return plural(cs.length, "college", "colleges");
    return keys(f.regions).concat(keys(f.areas).map(function (a) { return "ASCCC Area " + a; })).join(", ");
  }

  // A scope arriving opens the page on what that scope could add; a scope leaving returns to what earns credit.
  function syncStandingToScope() {
    var has = !!scope(D, f);
    if (has === !!state.hadScope) return;
    state.hadScope = has;
    if (has) { if (f.standing.awarded) { delete f.standing.awarded; f.standing.open = true; } }
    else if (f.standing.here || f.standing.open) { delete f.standing.here; delete f.standing.open; f.standing.awarded = true; }
  }

  function compute() {
    var sc = scope(D, f);
    var list = rows(D, R, f);
    state.sc = sc;
    state.cols = cols(D, f);
    state.other = {};
    if ((f.q || any(f.rec)) && any(f.standing)) R.forEach(function (c) { var k = stdOf(c, sc); if (!f.standing[k] && match(c, f, sc, true)) state.other[k] = (state.other[k] || 0) + 1; });
    if (grouped(f)) {
      var by = {};
      list.forEach(function (c) { var k = groupKey(c); (by[k] = by[k] || []).push(c); });
      var ks = state.order.keys.filter(function (k) { return by[k]; });
      Object.keys(by).forEach(function (k) { if (ks.indexOf(k) < 0) ks.splice(ks.length - (by[EXAM_KEY] ? 1 : 0), 0, k); });
      state.groups = ks.map(function (k) { return { key: k, label: groupLabel(D, k), items: by[k] }; });
      state.flat = [];
      state.groups.forEach(function (g) { state.flat.push({ head: g }); g.items.forEach(function (c) { state.flat.push({ c: c }); }); });
    } else {
      state.groups = [{ key: "all", label: "", items: list }];
      state.flat = list.map(function (c) { return { c: c }; });
    }
    state.rows = list;
    state.mxRows = state.flat.filter(function (r) { return r.head || (r.c.a.length || (r.c.c || []).length); });
  }

  /* ── Pickers: one control, several picks, headings where they help ──────────────── */

  function picker(id, label, groups, read, write, every) {
    var host = $(id), open = false, qs = "";
    function sum() {
      var picked = keys(read());
      if (!picked.length) return [every, ""];
      var names = [];
      groups.forEach(function (g) { g.items.forEach(function (it) { if (read()[it.key]) names.push(it.label); }); });
      return [names.join(", "), String(picked.length)];
    }
    function row(it, sub) {
      return '<label class="pp-row' + (sub ? " sub" : "") + (it.count === 0 ? " off" : "") + '"><input type="checkbox" data-key="' + esc(it.key) + '" '
        + (read()[it.key] ? "checked" : "") + '><span>' + esc(it.label) + "</span>" + (it.count != null ? '<span class="cnt">' + fmt(it.count) + "</span>" : "") + "</label>";
    }
    function draw() {
      var s = sum();
      host.innerHTML = '<span class="lab" id="' + id + '-lab">' + esc(label) + '</span>'
        + '<button type="button" class="pick-btn" aria-haspopup="true" aria-expanded="' + open + '" aria-labelledby="' + id + '-lab ' + id + '-sum">'
        + '<span class="sum" id="' + id + '-sum">' + esc(s[0]) + '</span>' + (s[1] ? '<span class="n">' + s[1] + '</span>' : "") + "</button>"
        + '<div class="pick-pop" ' + (open ? "" : "hidden") + '><div class="pp-top"><input type="search" placeholder="Search" aria-label="Search the '
        + esc(label) + ' list" value="' + esc(qs) + '"></div><div class="pp-list"></div><div class="pp-foot"><button type="button" class="word pp-clear">Clear</button>'
        + '<button type="button" class="word pp-done">Done</button></div></div>';
      var list = host.querySelector(".pp-list"), q = qs.toLowerCase(), html = "";
      groups.forEach(function (g) {
        var items = g.items.filter(function (it) { return !q || it.label.toLowerCase().indexOf(q) >= 0 || (g.head && g.head.toLowerCase().indexOf(q) >= 0); });
        if (!items.length) return;
        if (g.section) html += '<div class="pp-head">' + esc(g.section) + "</div>";
        if (g.head) {
          var all = items.every(function (it) { return read()[it.key]; });
          html += '<div class="pp-grp"><label class="pp-row"><input type="checkbox" data-grp="' + esc(g.headKey) + '" ' + (all ? "checked" : "")
            + '><span>' + esc(g.head) + '</span><span class="cnt">' + plural(items.length, "college", "colleges") + "</span></label>";
          items.forEach(function (it) { html += row(it, true); });
          html += "</div>";
        } else items.forEach(function (it) { html += row(it, false); });
      });
      list.innerHTML = html || '<p class="empty">No matches</p>';
      host.querySelector(".pick-btn").addEventListener("click", function () { open = !open; draw(); if (open) host.querySelector(".pp-top input").focus(); });
      host.querySelector(".pp-top input").addEventListener("input", function (e) {
        qs = e.target.value; var pos = e.target.selectionStart; draw();
        var inp = host.querySelector(".pp-top input"); inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (x) { /* fine */ }
      });
      list.addEventListener("change", function (e) {
        var t = e.target, cur = read();
        if (t.hasAttribute("data-grp")) {
          var g = groups.filter(function (g) { return g.headKey === t.getAttribute("data-grp"); })[0];
          g.items.forEach(function (it) { cur[it.key] = t.checked; });
        } else cur[t.getAttribute("data-key")] = t.checked;
        write(cur); draw(); redraw(true);
      });
      host.querySelector(".pp-clear").addEventListener("click", function () { write({}); draw(); redraw(true); });
      host.querySelector(".pp-done").addEventListener("click", function () { open = false; draw(); host.querySelector(".pick-btn").focus(); });
    }
    document.addEventListener("click", function (e) {
      var path = e.composedPath ? e.composedPath() : [];
      if (open && path.indexOf(host) < 0 && !host.contains(e.target)) { open = false; draw(); }
    });
    host.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) { open = false; draw(); host.querySelector(".pick-btn").focus(); } });
    draw();
    return { draw: draw };
  }

  function buildPickers() {
    // College: one alphabetical list; a district heads its colleges only where it has more than one.
    var byDist = {};
    D.colleges.forEach(function (c, i) { (byDist[c[2]] = byDist[c[2]] || []).push(i); });
    var entries = [];
    Object.keys(byDist).forEach(function (d) {
      var idx = byDist[d];
      if (idx.length > 1) {
        entries.push({ sortKey: d.replace(/ Community College District| Unified School District/i, ""), head: d, headKey: d,
          items: idx.map(function (i) { return { key: String(i), label: D.colleges[i][0] }; }).sort(function (a, b) { return a.label.localeCompare(b.label); }) });
      } else entries.push({ sortKey: D.colleges[idx[0]][0], head: null, items: [{ key: String(idx[0]), label: D.colleges[idx[0]][0] }] });
    });
    entries.sort(function (a, b) { return a.sortKey.localeCompare(b.sortKey); });
    pickers.college = picker("pk-college", "College", entries, function () { return f.colleges; }, function (v) { f.colleges = v; }, "Every college");
    // Region: the Strong Workforce regions and the ASCCC Areas under two headings.
    var regs = {}, areas = {};
    D.colleges.forEach(function (c) { regs[c[3]] = (regs[c[3]] || 0) + 1; areas[c[4]] = (areas[c[4]] || 0) + 1; });
    var sw = Object.keys(regs).filter(Boolean).sort(function (a, b) {
      var na = Number((a.match(/Region (\d+)/) || [])[1] || 99), nb = Number((b.match(/Region (\d+)/) || [])[1] || 99);
      return na - nb || a.localeCompare(b);
    });
    pickers.region = picker("pk-region", "Region", [
      { section: "Strong Workforce", head: null, items: sw.map(function (r) { return { key: "r:" + r, label: r, count: regs[r] }; }) },
      { section: "ASCCC", head: null, items: Object.keys(areas).filter(Boolean).sort().map(function (a) { return { key: "a:" + a, label: "Area " + a, count: areas[a] }; }) }
    ], function () {
      var o = {}; keys(f.regions).forEach(function (r) { o["r:" + r] = true; }); keys(f.areas).forEach(function (a) { o["a:" + a] = true; }); return o;
    }, function (v) {
      f.regions = {}; f.areas = {};
      keys(v).forEach(function (k) { if (k.slice(0, 2) === "r:") f.regions[k.slice(2)] = true; else f.areas[k.slice(2)] = true; });
    }, "Every region");
    pickers.sector = picker("pk-sector", "Field", [{ head: null, items: state.order.keys.map(function (k) { return { key: k, label: groupLabel(D, k), count: state.order.n[k] }; }) }],
      function () { return f.sectors; }, function (v) { f.sectors = v; }, "Every field");
    var tn = {}; D.credentials.forEach(function (c) { (c.y || []).forEach(function (y) { tn[y] = (tn[y] || 0) + 1; }); });
    pickers.type = picker("pk-type", "Type", [{ head: null, items: D.types.map(function (t, i) { return { key: String(i), label: t, count: tn[i] || 0 }; }) }],
      function () { return f.types; }, function (v) { f.types = v; }, "Every type");
    buildStanding();
  }
  function buildStanding() {
    var sc = scope(D, f), n = {};
    R.forEach(function (c) { var k = stdOf(c, sc); n[k] = (n[k] || 0) + 1; });
    var order = sc ? STD_ORDER_SCOPED : STD_ORDER;
    pickers.standing = picker("pk-standing", "CPL status", [{ head: null, items: order.map(function (k) { return { key: k, label: STD[k], count: n[k] || 0 }; }) }],
      function () { return f.standing; }, function (v) { f.standing = v; }, "Every status");
  }
  function redrawPickers() { Object.keys(pickers).forEach(function (k) { pickers[k].draw(); }); }

  function drawSel() {
    var out = [];
    keys(f.colleges).forEach(function (i) { out.push([D.colleges[Number(i)][1], function () { delete f.colleges[i]; }]); });
    keys(f.regions).forEach(function (r) { out.push([r, function () { delete f.regions[r]; }]); });
    keys(f.areas).forEach(function (a) { out.push(["ASCCC Area " + a, function () { delete f.areas[a]; }]); });
    keys(f.sectors).forEach(function (s) { out.push([groupLabel(D, s), function () { delete f.sectors[s]; }]); });
    keys(f.types).forEach(function (y) { out.push([D.types[Number(y)], function () { delete f.types[y]; }]); });
    keys(f.standing).forEach(function (s) { out.push([STD[s], function () { delete f.standing[s]; }]); });
    var host = $("ad-sel");
    host.innerHTML = out.map(function (o, i) {
      return '<span class="ch">' + esc(o[0]) + '<button type="button" data-i="' + i + '" aria-label="Remove ' + esc(o[0]) + '">✕</button></span>';
    }).join("");
    Array.prototype.forEach.call(host.querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () { out[Number(b.getAttribute("data-i"))][1](); redrawPickers(); redraw(true); });
    });
  }

  /* ── Cards ──────────────────────────────────────────────────────────────────────── */

  function quickAdopt(c, sc, from) {
    var ms = (c.m || []).slice();
    if (!ms.length) return "";
    var seen = {}, chips = [];
    ms.forEach(function (m) {  // one chip per building college; the scope's own colleges are never offered to themselves
      if (sc && m[1] >= 0 && sc[m[1]]) return;
      var who = m[1] >= 0 ? D.colleges[m[1]][1] : (m[2] || "MAP");
      if (seen[who]) return;
      seen[who] = true;
      chips.push('<a class="chip" href="' + esc(mapUrl(m[0])) + '" target="_blank" rel="noopener">' + esc(who)
        + '<span class="sr-only"> built exhibit ' + esc(m[0]) + ", Request Quick Adopt</span></a>");
    });
    if (!chips.length) return "";
    var more = chips.length - CHIPS;
    return '<div class="chips"><span class="lbl">' + (from || QUICK) + "</span>" + chips.slice(0, CHIPS).join("")
      + (more > 0 ? '<span class="more">and ' + fmt(more) + " more</span>" : "") + "</div>";
  }

  // A card says what changes a choice: the kind, new or retired, and the colleges behind a name still being confirmed. Where
  // the record comes from waits in the panel, whose line under the name already holds the kind, and on the List row's hover.
  function evidence(c, full) {
    var e = [], src = c.src || [];
    if (c.k && !full) e.push(c.k);
    if (c.st) e.push(c.st === "new" ? "new this year" : c.st);
    if (c.std === "held" && c.n) e.push(plural(c.n, "college awards", "colleges award") + " CPL under this name");
    if (full) {
      if (c.std === "held") e.push("name being confirmed");
      if (c.ct) e.push("in the Credential Engine Registry");
      if (c.sk) e.push(plural(c.sk, "issuer skill area", "issuer skill areas"));
      if (src.indexOf("ca") >= 0) e.push("California license");
      if (src.indexOf("iss") >= 0) e.push("read from the issuer’s page");
      if (src.indexOf("public") >= 0) e.push("added by the public, checked by the team");
    }
    return e.join(" · ");
  }

  /* A certification whose issuer asks for a graduate or professional degree first (gr, from kb/_cert_fields.py asks_first();
     gl where the issuer's page is still to be read): the Catalog keeps it, says what comes first, and offers no request. */
  function needs(c) { return esc(String(c.gr).replace(/'/g, "\u2019")); }
  function needsFirst(c) { return (c.gl ? "Likely needs " : "Needs ") + needs(c) + " first"; }
  function needsBlock(c) {
    return '<h3 id="pn-req">Needed before this certification</h3><div class="req"><p class="rt">The issuer '
      + (c.gl ? "likely asks for " : "asks for ") + needs(c) + " first. Requests are for certifications a community college course can lead to.</p></div>";
  }
  function reqWord(c) { return c.gr ? '<div class="chips"><span class="lbl">' + needsFirst(c) + "</span></div>" : '<div class="chips"><button type="button" class="word" data-open="' + c._i + '" data-req="1" aria-label="' + ASK + " of " + esc(c.t) + '">' + ASK + '</button>' + askedWord(c) + "</div>"; }
  // How many have asked us to prioritize a credential: the signal, shown wherever the credential is (Sam, Sheet 162).
  /* Request review goes only where no college has articulated the credential (Sam, 2026-11-06: "only the ones that
     have NOT been articulated by at least one college need the link"); an articulated one offers Request Quick Adopt. Being
     reviewed counts as articulated: a college awards credit for it under a title being confirmed. */
  function articulated(c) { return (c.a || []).length > 0 || c.std === "held"; }
  function asked(c) { return state.asks[String(c.t || "").toLowerCase()] || 0; }
  function askedWord(c) { var n = asked(c); return n ? ' <span class="askn">' + fmt(n) + " asked</span>" : ""; }

  /* A not-yet-evaluated credential CPL-AI already rated by folded title (#3405, Sam 2026-11-16): one named course, the
     scoped college's strongest when it has one, as a suggestion for faculty review; the college decides. */
  var AI_CAVEAT = "A suggestion for faculty review; the college decides.";
  function aiChip(c) {
    if (!c.ax || c.std !== "harvested") return "";
    var sc = state.sc, pick = null;
    if (sc && c.ab) Object.keys(sc).forEach(function (k) { var x = c.ab[k]; if (x && (!pick || x[2] < pick[3])) pick = [Number(k), x[0], x[1], x[2]]; });
    var x = pick || c.ax, col = typeof x[0] === "number" && D.colleges[x[0]] ? D.colleges[x[0]][1] : String(x[0]);
    var others = pick ? 0 : Math.max(0, (c.ax[4] || 1) - 1);
    return '<div class="chips aichip"><button type="button" class="chip" data-open="' + c._i + '" data-sec="pn-ai">CPL-AI course match: '
      + esc(col + " " + x[1] + " " + x[2]) + "</button>"
      + '<span class="more">' + esc(TIER[x[3]] || "") + (others ? ", " + plural(others, "more college matches", "more colleges match") : "") + "</span></div>"
      + '<p class="meta aicav">' + esc(AI_CAVEAT) + "</p>";
  }
  function otherCard(c) {
    return '<article class="cred"><h3><button type="button" data-open="' + c._i + '">' + esc(c.t) + "</button></h3>"
      + (c.i ? '<p class="meta">' + esc(c.i) + "</p>" : "") + '<div class="pills"><span class="pill ' + (c.std === "harvested" ? "harv" : "std") + '">' + esc(STD[c.std]) + "</span>" + badgeBtns(c, false) + "</div>"
      + aiChip(c) + (evidence(c) ? '<p class="ev">' + esc(evidence(c)) + "</p>" : "") + (articulated(c) ? "" : reqWord(c)) + "</article>";
  }

  /* Its credential family (Sam, 2026-11-11: each ASE bundle stays its own title and carries the family), a quiet line:
     the family, how many of its titles are listed, and a word that searches for the family. */
  function famLine(c) {
    if (!c.fam) return "";
    var n = (D.families || {})[c.fam] || 0;
    return '<p class="meta fam">' + esc(c.fam) + ", " + plural(n, "title", "titles") + ". "
      + '<button type="button" class="word dd" data-q="' + esc(c.fam) + '" aria-label="Show all in ' + esc(c.fam) + '">Show all</button></p>';
  }

  // How many colleges award CPL, and their units: one college's own, or the median of several.
  function creditLine(c) {
    var n = c.a.length, u = n === 1 ? c.a[0][1] : c.p;
    return n ? plural(n, "college", "colleges") + (u ? ", " + (n > 1 ? "median " : "") + unitWords(u) : "") : "No college awards CPL yet";
  }
  function matching(names) { return "Matching course" + (/[,;]/.test(names) ? "s" : "") + ": "; }

  function card(c, sc) {
    if (c.std !== "awarded") return otherCard(c);
    var types = (c.y || []).map(function (i) { return D.types[i]; }).join(", ");
    var meta = [c.i, types].filter(Boolean).join(" · ");
    var n = c.a.length;
    var mine = sc ? (c.c || []).filter(function (x) { return sc[x[0]]; }).map(function (x) { return D.colleges[x[0]][1] + (x[1] ? " " + x[1] : ""); }).join("; ") : "";
    var here = sc ? c.a.filter(function (a) { return sc[a[0]]; }) : [];
    var pills = "";
    if (here.length) pills += '<span class="pill here">Earns CPL here: ' + esc(here.map(function (a) { return D.colleges[a[0]][1] + " (" + units(a[1]) + ")"; }).join(", ")) + "</span>";
    if (mine) pills += '<span class="pill could">' + matching(mine) + esc(mine) + "</span>";
    return '<article class="cred"><h3><button type="button" data-open="' + c._i + '">' + esc(c.t) + "</button></h3>"
      + (meta ? '<p class="meta">' + esc(meta) + "</p>" : "") + famLine(c) + badges(c, false) + '<p class="says">' + creditLine(c) + "</p>"
      + (pills ? '<div class="pills">' + pills + "</div>" : "") + (here.length ? "" : quickAdopt(c, sc)) + (n ? "" : reqWord(c)) + "</article>";
  }

  function drawList() {
    var sc = state.sc, budget = state.shown, html = "", total = 0, drawn = 0;
    state.groups.forEach(function (g) {
      total += g.items.length;
      if (budget <= 0) return;
      var slice = g.items.slice(0, budget); budget -= slice.length; drawn += slice.length;
      var shut = !!(g.label && folds.grp[g.label]), gid = "ad-grp-" + drawn;
      if (g.label) html += '<section class="grp"><h3 class="grp-h"><button type="button" class="fold-h" data-grp="' + esc(g.label) + '" aria-expanded="' + !shut + '" aria-controls="' + gid + '" data-word="' + (shut ? "Show" : "Hide") + '">' + esc(g.label) + '<span class="cnt">' + plural(g.items.length, "credential", "credentials") + "</span></button></h3>";
      html += '<div class="list" id="' + gid + '"' + (shut ? " hidden" : "") + ">" + slice.map(function (c) { return card(c, sc); }).join("") + "</div>";
      if (g.label) html += "</section>";
    });
    if (drawn < total) html += '<p class="sentinel" id="ad-list-sentinel">Loading more…</p>';
    $("ad-list").innerHTML = html;
    $("ad-empty").hidden = total > 0;
    var more = $("ad-more");
    more.hidden = lazy.ok || drawn >= total;
    more.textContent = "Show " + fmt(total - drawn) + " more";
    lazy.watch("list");
  }

  /* ── Recommendations: the badges, the college's first view, CPL-AI's evidence (Sam, 2026-11-06) ─────────── */

  /* Sam: "like badges on the credential", the first attributes of the next credential registry. A statewide credit
     recommendation recorded in MAP (the Fact Sheet's list), and the courses CPL-AI rated against a certification, as
     evidence for faculty review. Each badge is a word that opens its section of the panel. */
  function badgeBtns(c, compact) {
    var out = "";
    if (c.sw) out += '<button type="button" class="badge sw" data-open="' + c._i + '" data-sec="pn-sw" title="Statewide credit recommendation">' + (compact ? "Statewide" : "Statewide recommendation") + "</button>";
    if (c.ai) out += '<button type="button" class="badge ai" data-open="' + c._i + '" data-sec="pn-ai" title="CPL-AI course match, for faculty review">' + (compact ? "CPL-AI" : "CPL-AI course match") + "</button>";
    return out;
  }
  function badges(c, compact) { var b = badgeBtns(c, compact); return b ? '<div class="badges">' + b + "</div>" : ""; }

  function drawRecFilter() {
    var sw = $("f-sw"), ai = $("f-ai");
    if (!sw || !ai || !D) return;
    var n = D.counts || {}, ns = n.statewide || 0, na = n.cplai || 0;  // the header figures since #3405; a press still filters
    sw.querySelector("b").textContent = fmt(ns);
    sw.querySelector("span").textContent = ns === 1 ? "Statewide recommendation" : "Statewide recommendations";
    ai.querySelector("b").textContent = fmt(na);
    ai.querySelector("span").textContent = na === 1 ? "CPL-AI course match" : "CPL-AI course matches";
    sw.setAttribute("aria-pressed", String(!!f.rec.sw)); ai.setAttribute("aria-pressed", String(!!f.rec.ai));
  }

  function loadAI() {
    if (AI || state.aiLoading) return;
    state.aiLoading = true;
    fetch(AI_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (a) { AI = a; })
      .catch(function () { state.aiFailed = true; })
      .then(function () {
        state.aiLoading = false;
        drawAdoptable();
        if ($("pn-ai-wait") && $("ad-panel").classList.contains("open") && state.open) panelAgain(false);
      });
  }
  function aiCerts(c) { return (AI && AI.by_exhibit && AI.by_exhibit[c.t]) || []; }
  // A college's courses CPL-AI rated against a credential's certifications, strongest first: [cert, course row].
  function aiCourses(c, k, maxTier) {
    var out = [];
    aiCerts(c).forEach(function (cert) {
      ((cert.by_college || {})[String(k)] || []).forEach(function (r) { if (r[2] <= (maxTier || 3)) out.push([cert, r]); });
    });
    return out.sort(function (x, y) { return x[1][2] - y[1][2] || (y[1][3] / (y[1][4] || 1)) - (x[1][3] / (x[1][4] || 1)); });
  }
  function awardsAt(c, k) { return (c.a || []).some(function (a) { return a[0] === k; }); }

  /* A college's first view (Sam, 2026-11-06: "If you're Allan Hancock College and you open the cred catalog and select
     Allan Hancock filter, you should immediately be presented with any statewide or AI recommended exhibits with
     Request Adopt buttons on all their local aligned courses"; "before we show those, we list the statewides and AIs
     that the college could adopt"). A credential is listed when it carries a statewide recommendation or a CPL-AI
     match, the college does not award it yet, and the college teaches an aligned course: the course mapped to the
     credential, or one CPL-AI rated Strong evidence or Faculty interpretation. */
  function adoptable(data, all, k, filters) {
    var out = [];
    all.forEach(function (c) {
      if (!(c.sw || c.ai) || awardsAt(c, k)) return;
      if (filters && !match(c, filters, null, true)) return;
      var mine = (c.c || []).filter(function (x) { return x[0] === k; });
      var ai = aiCourses(c, k, 2);
      if (!mine.length && !ai.length) return;
      out.push({ c: c, mine: mine, ai: ai, qa: (c.m || []).some(function (m) { return m[1] !== k; }) });
    });
    return out.sort(function (x, y) {
      return (y.qa - x.qa) || ((y.mine.length ? 1 : 0) - (x.mine.length ? 1 : 0))
        || ((x.ai[0] ? x.ai[0][1][2] : 9) - (y.ai[0] ? y.ai[0][1][2] : 9)) || cmpTitle(x.c, y.c);
    });
  }
  function adoptCard(x, k, sc) {
    var c = x.c, lines = [];
    x.mine.forEach(function (m) { lines.push("<li><b>" + esc(m[1] || "A course") + "</b>: mapped to this credential</li>"); });
    x.ai.forEach(function (p) {
      var r = p[1];
      lines.push("<li><b>" + esc(r[0] + " " + r[1]) + "</b>: " + esc(TIER[r[2]]) + " (CPL-AI), " + r[3] + " of " + r[4]
        + ' skill areas. <button type="button" class="word" data-rep="' + esc(p[0].code + "_" + r[5]) + '" data-code="' + esc(p[0].code) + '" data-from="' + c._i + '">Show the recommendation</button></li>');
    });
    var qa = quickAdopt(c, sc);
    return '<article class="cred"><h3><button type="button" data-open="' + c._i + '">' + esc(c.t) + "</button></h3>"
      + (c.i ? '<p class="meta">' + esc(c.i) + "</p>" : "") + badges(c, false)
      + '<p class="says">' + creditLine(c) + '</p><p class="lines">Aligned courses</p><ul class="aligned">' + lines.join("") + "</ul>"
      + (qa || (articulated(c) ? "" : reqWord(c))) + "</article>";
  }
  function drawAdoptable() {
    var sec = $("adoptable");
    if (!sec || !D) return;
    var picked = keys(f.colleges);
    if (picked.length !== 1) { sec.hidden = true; return; }
    var k = Number(picked[0]), sc = state.sc;
    if (state.adoptFor !== k) { state.adoptFor = k; state.adoptAll = false; }
    var list = adoptable(D, R, k, f);
    sec.hidden = false;
    $("ad-adopt-h").textContent = "Recommended for " + D.colleges[k][0];
    var cap = state.adoptAll ? list.length : Math.min(list.length, 12);
    $("ad-adopt-state").textContent = list.length ? plural(list.length, "credential", "credentials") : AI || state.aiFailed ? "None yet. See the credentials below." : WAIT;
    $("ad-adopt").innerHTML = list.slice(0, cap).map(function (x) { return adoptCard(x, k, sc); }).join("");
    var more = $("ad-adopt-more");
    more.hidden = cap >= list.length;
    more.textContent = "Show all " + fmt(list.length);
  }

  function swBlock(c) {
    if (!c.sw || !c.sw.length) return "";
    var total = 0, exact = true;
    c.sw.forEach(function (x) { var u = parseFloat(x.u); if (isNaN(u) || /[–-]/.test(String(x.u))) exact = false; else total += u; });
    return '<h3 id="pn-sw">Statewide credit recommendation</h3><p class="lines">' + plural(c.sw.length, "course", "courses")
      + (exact ? ", " + unitWords(total) : "") + ". Each college decides.</p>"
      + '<table><thead><tr><th scope="col">Course</th><th scope="col" class="u">Units</th><th scope="col">C-ID</th><th scope="col">Exhibit</th></tr></thead><tbody>'
      + c.sw.map(function (x) { return "<tr><td>" + esc(x.t) + '</td><td class="u">' + esc(x.u) + "</td><td>" + esc(x.cid || "") + "</td><td>" + (x.id ? '<a href="' + esc(mapUrl(x.id)) + '" target="_blank" rel="noopener">' + esc(x.id) + "</a>" : "") + "</td></tr>"; }).join("")
      + "</tbody></table>";
  }

  // Beside a Strong evidence course at a college that does not award the credential: Request Quick Adopt, opening the
  // exhibit a college already built in MAP, so faculty who agree with the rating can ask to adopt it from the line
  // that makes the case (SkyBeacon's handoff, cer-procedures Next). A college MAP does not know, or a credential no
  // college has built, offers nothing.
  function adoptBeside(c, at, code) {
    if (String(at) === "NaN" || !D.colleges[at]) return "";
    var m = (c.m || []).filter(function (x) { return x[1] !== at; })[0];
    if (!m) return "";
    var from = m[1] >= 0 ? D.colleges[m[1]][1] : (m[2] || "MAP");
    return ' <a class="word" href="' + esc(mapUrl(m[0])) + '" target="_blank" rel="noopener" title="' + esc(from)
      + "’s exhibit, no sign-in needed\">Request Quick Adopt<span class=\"sr-only\"> for " + esc(D.colleges[at][1] + " " + code)
      + ", from " + esc(from) + "</span></a>";
  }
  function collegeName(key) { var n = Number(key); return String(n) === String(key) && D.colleges[n] ? D.colleges[n][0] : String(key); }
  function aiBlock(c) {
    if (!c.ai) return "";
    var html = '<h3 id="pn-ai">CPL-AI course matches</h3>';
    if (!AI) return html + '<p class="lines" id="pn-ai-wait">' + (state.aiFailed ? UNREAD : WAIT) + "</p>";
    var one = keys(f.colleges).length === 1 ? keys(f.colleges)[0] : null;
    aiCerts(c).forEach(function (cert, j) {
      var t = cert.by_tier || {}, byc = cert.by_college || {}, ks = Object.keys(byc);
      ks.sort(function (x, y) { return collegeName(x).localeCompare(collegeName(y)); });
      var strongOf = function (key) { return (byc[key] || []).some(function (r) { return r[2] === 1; }); };
      var pickKey = [state.aiCollege, one].filter(function (x) { return x != null && byc[x]; })[0] || ks.filter(strongOf)[0] || ks[0];
      var mine = byc[pickKey] || [], kNum = Number(pickKey);
      var aw = String(kNum) === pickKey && awardsAt(c, kNum);
      if (aiCerts(c).length > 1) html += '<p class="lines"><b>' + esc(cert.title) + "</b></p>";
      if (cert.d && j === 0) html += '<p class="lines">' + esc(cert.d) + (cert.d.length >= 420 ? "…" : "") + "</p>";
      html += '<p class="lines">Courses at ' + plural(cert.colleges, "college", "colleges") + ": " + fmt(t["1"]) + " strong evidence, "
        + fmt(t["2"]) + " faculty interpretation, " + fmt(t["3"]) + " limited evidence.</p>"
        + '<div class="aipick"><label for="pn-aic-' + j + '">College</label><select id="pn-aic-' + j + '" data-aipick="1">'
        + ks.map(function (key) { return '<option value="' + esc(key) + '"' + (key === pickKey ? " selected" : "") + ">" + esc(collegeName(key)) + "</option>"; }).join("") + "</select></div>"
        + '<ul class="aligned">' + mine.map(function (r) {
          return "<li><b>" + esc(r[0] + " " + r[1]) + '</b>: <span class="tier">' + esc(TIER[r[2]]) + "</span>, " + r[3] + " of " + r[4]
            + ' skill areas. <button type="button" class="word" data-rep="' + esc(cert.code + "_" + r[5]) + '" data-code="' + esc(cert.code) + '">Show the recommendation</button>'
            + (r[2] === 1 && !aw ? adoptBeside(c, kNum, r[0]) : "") + "</li>";
        }).join("") + "</ul>"
        + '<p class="lines">' + esc(collegeName(pickKey)) + (aw ? " awards CPL." : " does not award CPL yet.") + "</p>";
      var leads = ks.filter(function (key) { return String(Number(key)) === key && strongOf(key) && !awardsAt(c, Number(key)); });
      if (leads.length) html += "<details><summary>" + plural(leads.length, "college", "colleges") + " with strong evidence, no CPL yet</summary><ul>"
        + leads.map(function (key) {
          return "<li>" + esc(D.colleges[Number(key)][1]) + ": " + byc[key].filter(function (r) { return r[2] === 1; }).map(function (r) {
            return '<button type="button" class="word" data-rep="' + esc(cert.code + "_" + r[5]) + '" data-code="' + esc(cert.code) + '" aria-label="Show the recommendation for ' + esc(D.colleges[Number(key)][1] + " " + r[0]) + '">' + esc(r[0]) + "</button>";
          }).join(", ") + "</li>";
        }).join("") + "</ul></details>";
    });
    return html + '<p class="lines">AI-supported evidence summary for faculty review; not a CPL determination. ' + esc(AI.credit || "") + " " + esc(AI.caveat || "") + "</p>";
  }

  /* The CPL-AI recommendation, read from our hosted copy and shown in the panel, so the reader stays on the page
     (Sam: "trying to keep them on the main page and not have to hop around"). */
  var SHARDS = {};
  function decode(buf) {
    var b = new Uint8Array(buf);
    if (b.length > 1 && b[0] === 0x1f && b[1] === 0x8b) {
      if (typeof DecompressionStream !== "function") return Promise.reject(new Error("this browser cannot unpack the file"));
      return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text().then(JSON.parse);
    }
    return Promise.resolve(JSON.parse(new TextDecoder("utf-8").decode(b)));
  }
  function shard(code) {
    if (!SHARDS[code]) SHARDS[code] = fetch(SHARD_URL + encodeURIComponent(code) + ".json.gz")
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer ? r.arrayBuffer().then(decode) : r.json(); })
      .catch(function (e) { delete SHARDS[code]; throw e; });
    return SHARDS[code];
  }
  function reportUrl(id) { return ((AI && AI.page) || "https://map.rccd.edu/CPL-AI/") + "?report=" + encodeURIComponent(id) + "#recommendations"; }
  function liList(items) { return items && items.length ? "<ul>" + items.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : ""; }
  function openReport(code, pid) {
    var from = state.open ? R[state.open[0]] : null, p = $("ad-panel");
    var back = from ? '<p><button type="button" class="word" id="pn-back">Back to ' + esc(from.t) + "</button></p>" : "";
    $("pn-kicker").textContent = "CPL-AI recommendation";
    $("pn-body").innerHTML = back + '<p class="lines" role="status">' + WAIT + "</p>";
    p.classList.add("open"); p.setAttribute("aria-hidden", "false"); document.body.classList.add("panel-open");
    shard(code).then(function (sh) {
      var pr = (sh.pairs || []).filter(function (x) { return x.id === pid; })[0];
      if (!pr) throw new Error("not in the file");
      var co = (sh.courses || {})[pr.course] || {};
      var rel = String(pr.relevance || "");
      var html = back + "<h2>" + esc([co.college, (co.code || "") + " " + (co.title || "")].filter(Boolean).join(", ")) + '</h2><p class="meta">' + esc((sh.credential || {}).title || "") + "</p>"
        + '<div class="conf-box"><p><b>' + esc(TIER[pr.tier] || "") + "</b>: " + bar(pr.ratio || 0) + " alignment, similarity " + esc(String(pr.cosine)) + "</p>"
        + '<p class="lines">Alignment: the share of skill areas covered. Similarity: how closely the wording matches.</p></div>'
        + '<dl class="rep"><dt>Skill areas</dt><dd>' + pr.matched_n + " of " + pr.domains_n + "</dd><dt>Relevance</dt><dd>" + esc(rel.charAt(0) + rel.slice(1).toLowerCase()) + "</dd>"
        + "<dt>Units</dt><dd>" + esc((co.units && co.units.display) || "") + "</dd><dt>Discipline</dt><dd>" + esc(co.discipline || "") + "</dd></dl>"
        + (pr.snapshot && pr.snapshot.length ? liList(pr.snapshot) : "")
        + (pr.domains && pr.domains.length ? '<h3>Evidence by skill area</h3><div class="tblx" role="region" aria-label="Skill area evidence" tabindex="0"><table class="dom"><thead><tr><th scope="col">Skill area</th><th scope="col">Course</th><th scope="col">Certification</th><th scope="col">Course evidence</th><th scope="col">Certification evidence</th></tr></thead><tbody>'
          + pr.domains.map(function (dm) { return '<tr><th scope="row">' + esc(dm.name) + "</th><td>" + (dm.courseCovered ? "Covered" : "Not covered") + "</td><td>" + (dm.credentialCovered ? "Covered" : "Not covered") + "</td><td>" + liList(dm.courseEvidence) + "</td><td>" + liList(dm.credentialEvidence) + "</td></tr>"; }).join("")
          + "</tbody></table></div>" : "")
        + (pr.scope_note ? '<p class="lines">' + esc(pr.scope_note) + "</p>" : "")
        + (co.description ? "<details><summary>Course outline</summary><p class=\"lines\">" + esc(co.description) + "</p>" + (co.outcomes && co.outcomes.length ? "<p class=\"lines\"><b>Outcomes</b></p>" + liList(co.outcomes) : "") + "</details>" : "")
        + '<p class="lines">' + esc(pr.disclaimer || "AI-supported evidence summary for faculty review; not a CPL determination.") + " " + esc((AI && AI.credit) || "") + " " + esc((AI && AI.caveat) || "") + "</p>"
        + '<p class="lines"><a href="' + esc(reportUrl(pid)) + '" target="_blank" rel="noopener">Open on CPL-AI</a></p>';
      $("pn-body").innerHTML = html;
      p.scrollTop = 0;
      var b = $("pn-back"); if (b) b.focus(); else $("pn-close").focus();
    }).catch(function (e) {
      $("pn-body").innerHTML = back + '<p class="lines">Not loaded (' + esc(e.message) + ').</p><p class="lines"><a href="' + esc(reportUrl(pid)) + '" target="_blank" rel="noopener">Open on CPL-AI</a></p>';
    });
  }

  /* ── The List ───────────────────────────────────────────────────────────────────── */

  // One line a credential (Sam, 2026-11-06): the CPL status is its own column, the ask its own column on the right, and
  // a cell too long for its column ends in an ellipsis with the whole text in its title.
  var TBL_COLS = 9;
  function drawTable() {
    var budget = state.shown, html = "", total = 0, drawn = 0, sc = state.sc;
    state.groups.forEach(function (g) {
      total += g.items.length;
      if (budget <= 0) return;
      var slice = g.items.slice(0, budget); budget -= slice.length; drawn += slice.length;
      if (g.label) html += '<tr class="band"><th scope="rowgroup" colspan="' + TBL_COLS + '">' + esc(g.label) + '<span class="cnt">' + plural(g.items.length, "credential", "credentials") + "</span></th></tr>";
      html += slice.map(function (c) {
        var n = c.a.length, field = groupLabel(D, groupKey(c));
        var status = STD[stdOf(c, sc)] || "", ev = c.std !== "awarded" ? evidence(c, true) : "";
        var types = (c.y || []).map(function (i) { return D.types[i]; });
        var typeCells = (c.y || []).map(function (i) { return '<button type="button" class="word dd" data-type="' + i + '" title="Filter to this type">' + esc(D.types[i]) + "</button>"; }).join(", ") || esc(c.k || "");
        var ask = c.gr && !n ? '<span class="askn" title="' + needsFirst(c) + '">' + (c.gl ? "Likely graduate" : "Graduate level") + "</span>" : (n ? "" : '<button type="button" class="word req-w" data-open="' + c._i + '" data-req="1" title="' + ASK + '" aria-label="' + ASK + " of " + esc(c.t) + '">Request</button>') + askedWord(c);
        return '<tr><td title="' + esc(c.t) + '"><button type="button" class="word" data-open="' + c._i + '">' + esc(c.t) + "</button></td>"
          + '<td title="' + esc(c.i || "") + '">' + (c.i ? '<button type="button" class="word dd" data-q="' + esc(c.i) + '" title="Search this issuer">' + esc(c.i) + "</button>" : "") + "</td>"
          + '<td title="' + esc(field) + '"><button type="button" class="word dd" data-sector="' + esc(groupKey(c)) + '" title="Filter to this field">' + esc(field) + "</button></td>"
          + '<td title="' + esc(types.join(", ") || c.k || "") + '">' + typeCells + "</td>"
          + '<td class="st" title="' + esc([status, ev].filter(Boolean).join(" · ")) + '">' + esc(status) + "</td>"
          + '<td class="rec">' + badges(c, true) + "</td>"
          + '<td class="num">' + (n ? '<button type="button" class="word" data-open="' + c._i + '" data-sec="pn-awards" title="Colleges and units">' + fmt(n) + "</button>" : "0") + "</td>"
          + '<td class="num">' + (n && c.p != null ? '<button type="button" class="word" data-open="' + c._i + '" data-sec="pn-awards">' + esc(units(c.p)) + "</button>" : "") + "</td>"
          + '<td class="ask">' + ask + "</td></tr>";
      }).join("");
    });
    if (drawn < total) html += '<tr class="sentinel" id="ad-tbl-sentinel"><td colspan="' + TBL_COLS + '">Loading more…</td></tr>';
    $("ad-tbl-body").innerHTML = html;
    $("ad-tbl-empty").hidden = total > 0;
    var more = $("ad-more-t");
    more.hidden = lazy.ok || drawn >= total;
    more.textContent = "Show " + fmt(total - drawn) + " more";
    lazy.watch("table");
  }

  // Lazy loading (Sam, 2026-11-06): the next batch draws as the reader nears the end, in place of Show more. The List
  // scrolls inside its own box, so its sentinel is watched against that box; the cards against the window. Where the
  // browser has no IntersectionObserver, Show more stays.
  var lazy = {
    ok: typeof window !== "undefined" && typeof window.IntersectionObserver === "function",
    obs: null,
    watch: function (view) {
      if (!lazy.ok) return;
      if (lazy.obs) { lazy.obs.disconnect(); lazy.obs = null; }
      var el = $(view === "table" ? "ad-tbl-sentinel" : "ad-list-sentinel");
      if (!el) return;
      lazy.obs = new window.IntersectionObserver(function (es) {
        if (!es.some(function (e) { return e.isIntersecting; })) return;
        lazy.obs.disconnect(); lazy.obs = null;
        state.shown += PAGE;
        if (state.view === "table") drawTable(); else if (state.view === "list") drawList();
      }, { root: view === "table" ? $("ad-tbl-wrap") : null, rootMargin: "0px 0px 400px 0px" });
      lazy.obs.observe(el);
    }
  };

  /* ── The College matrix: a window over the rows ─────────────────────────────────── */

  var mx = { first: -1, last: -1 };

  function cellOf(c, col) {
    for (var i = 0; i < c.a.length; i++) if (c.a[i][0] === col) return { kind: "art", a: c.a[i] };
    var cs = c.c || [];
    for (var j = 0; j < cs.length; j++) if (cs[j][0] === col) return { kind: "could", c: cs[j] };
    return null;
  }

  function buildMatrix() {
    var wrap = $("ad-mx-wrap"), cs = state.cols;
    var head = '<tr><th class="corner" scope="col">Credential</th>' + cs.map(function (i) {
      return '<th class="ch" scope="col"><button type="button" data-col="' + i + '" title="Filter to ' + esc(D.colleges[i][0]) + '">' + esc(D.colleges[i][1]) + "</button></th>";
    }).join("") + "</tr>";
    wrap.innerHTML = '<table class="mx" style="width:max(100%, calc(clamp(180px,22vw,320px) + ' + (cs.length * 34) + 'px))"><colgroup><col style="width:clamp(180px,22vw,320px)">'
      + cs.map(function () { return "<col>"; }).join("") + "</colgroup><thead>" + head + '</thead><tbody id="ad-mx-body"></tbody></table>';
    mx.first = mx.last = -1;
    drawWindow(true);
  }

  function drawWindow(force) {
    var wrap = $("ad-mx-wrap"), body = $("ad-mx-body");
    if (!body) return;
    var rws = state.mxRows, n = rws.length, cs = state.cols;
    var top = Math.max(0, wrap.scrollTop - 170);
    var first = Math.max(0, Math.floor(top / ROW_H) - OVERSCAN);
    var last = Math.min(n, Math.ceil((top + (wrap.clientHeight || 600)) / ROW_H) + OVERSCAN);
    if (!force && first === mx.first && last === mx.last) return;
    mx.first = first; mx.last = last;
    var span = cs.length + 1, html = first > 0 ? '<tr class="spacer" style="height:' + (first * ROW_H) + 'px"><td colspan="' + span + '"></td></tr>' : "";
    for (var r = first; r < last; r++) {
      var row = rws[r];
      if (row.head) { html += '<tr class="grp-row"><th scope="row">' + esc(row.head.label) + '<span class="cnt">' + fmt(row.head.items.length) + '</span></th><td colspan="' + cs.length + '"></td></tr>'; continue; }
      var c = row.c;
      html += '<tr><th scope="row"><button type="button" data-open="' + c._i + '" title="' + esc(c.t) + '">' + esc(c.t) + "</button></th>";
      for (var k = 0; k < cs.length; k++) {
        var cell = cellOf(c, cs[k]);
        var sel = state.sel && state.sel[0] === c._i && state.sel[1] === cs[k] ? " sel" : "";
        if (!cell) { html += "<td" + (sel ? ' class="sel"' : "") + '><span class="sr-only">none</span></td>'; continue; }
        if (cell.kind === "art") {
          html += '<td class="art' + sel + '"><button type="button" data-open="' + c._i + '" data-at="' + cs[k] + '" aria-label="' + esc(D.colleges[cs[k]][0]) + ", " + unitWords(cell.a[1]) + '">' + esc(units(cell.a[1])) + "</button></td>";
        } else {
          html += '<td class="could' + sel + '"><button type="button" data-open="' + c._i + '" data-at="' + cs[k] + '" aria-label="' + esc(D.colleges[cs[k]][0]) + ' could adopt, teaches a matching course">A</button></td>';
        }
      }
      html += "</tr>";
    }
    if (last < n) html += '<tr class="spacer" style="height:' + ((n - last) * ROW_H) + 'px"><td colspan="' + span + '"></td></tr>';
    if (!n) html = '<tr><td colspan="' + span + '" class="empty">No matches. Change or clear the filters.</td></tr>';
    body.innerHTML = html;
  }

  /* ── The side panel ─────────────────────────────────────────────────────────────── */

  function requestBlock(c) {
    var picked = keys(f.colleges), pre = picked.length === 1 ? Number(picked[0]) : -1;
    var college = pre >= 0 ? D.colleges[pre][0] : "";
    return '<h3 id="pn-req">' + ASK + askedWord(c) + '</h3><div class="req">'
      + '<p class="rt"><b>At ' + (college ? esc(college) : "your college") + '.</b> Ask its contact, listed on <a href="' + FIND_COLLEGE + '" target="_blank" rel="noopener">Find your college</a>.'
      + ' Students can request CPL at <a href="' + PORTAL + '" target="_blank" rel="noopener">Credit for Being You</a>.</p>'
      + seeBox(c)
      + '<p class="rt"><b>Statewide.</b> Ask the Credit for Prior Learning Initiative and the Academic Senate (ASCCC) to prioritize this credential for review. Each college’s faculty decide.</p>'
      + '<form id="pn-ask-form" class="ask-form" data-cred="' + esc(c.t) + '" data-issuer="' + esc(c.i || "") + '"' + (c.k ? ' data-key="' + esc(c.k) + '"' : "") + '>'
      + '<label for="pn-ask-college">Your college <span class="opt">(optional)</span></label><input id="pn-ask-college" name="college" type="text" maxlength="120" autocomplete="organization" value="' + esc(college) + '">'
      + '<label for="pn-ask-email">Email <span class="opt">(optional; for the Initiative’s records, no reply)</span></label><input id="pn-ask-email" name="email" type="email" maxlength="200" autocomplete="email">'
      + '<div class="ask-row"><button type="submit" class="word" aria-label="' + ASK + " of " + esc(c.t) + '">' + ASK + '</button></div>'
      + '</form><p class="lines" id="pn-ask-msg" aria-live="polite"></p>'
      + "</div>";
  }

  /* Evidence for the college (Sam, 2026-12-28: "the request would be strong if it came to the college showing the skill and
     slo/objective alignment and confidence score"): the evidence page (evidence/, evidence.js) small, for one of the picked
     college's courses, with the link the person puts in their own message. It stands in both requests, Ask us to
     prioritize and Ask a college to add it. Nothing is sent from here. evidence.js is read once, the first time a request
     names a college whose course CPL-AI compared. */
  function seeBox(c) {
    var picked = keys(f.colleges), at = picked.length === 1 ? Number(picked[0]) : -1;
    return at >= 0 && c.ai && !awardsAt(c, at) ? '<div class="rt see" id="pn-see" data-at="' + at + '"></div>' : "";
  }
  function loadEvidence() {
    if (window.CPL_EVIDENCE) return Promise.resolve(window.CPL_EVIDENCE);
    if (!state.evLoad) state.evLoad = new Promise(function (done, no) {
      var s = document.createElement("script");
      s.src = "./evidence.js"; s.onload = function () { done(window.CPL_EVIDENCE); }; s.onerror = function () { state.evLoad = null; no(new Error("not read")); };
      document.head.appendChild(s);
    });
    return state.evLoad;
  }
  // One course's code however it is written: AJ 162, AJ-162, and MA 010 where the college's page says MA 10.
  function codeText(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]+/g, "").replace(/([A-Z])0+(?=\d)/g, "$1"); }
  function drawSee(c) {
    var box = $("pn-see"), k = box && Number(box.getAttribute("data-at")), courses, at, link = state.link;
    if (!box || box._for === c || (!AI && !state.aiFailed)) return;
    courses = aiCourses(c, k, 3).filter(function (x, i, all) { return all.map(function (y) { return y[1][0]; }).indexOf(x[1][0]) === i; });  // a course rated twice stands once, at its strongest
    if (!courses.length) { box.hidden = true; return; }
    box._for = c;
    at = link && link.on === c ? link.c : "";  // the course named in the address, else the strongest
    at = Math.max(0, courses.map(function (x) { return x[1][0]; }).indexOf(at), courses.map(function (x) { return codeText(x[1][0]); }).indexOf(codeText(at)));
    box.innerHTML = '<p><b>Evidence for the college.</b> The certification beside the course, skill by skill. Put its link in your message to ' + esc(D.colleges[k][0]) + '.</p>'
      + (courses.length > 1 ? '<p class="see-pick"><label for="pn-see-course">Course</label> <select id="pn-see-course">' + courses.map(function (x, i) {
        return '<option value="' + i + '"' + (i === at ? " selected" : "") + ">" + esc(x[1][0] + ", " + x[1][1]) + "</option>"; }).join("") + "</select></p>" : "")
      + '<div id="pn-see-mini" aria-live="polite"><p class="lines">Reading the comparison…</p></div>'
      + '<p class="see-acts"><button type="button" class="word" id="pn-see-open" aria-label="Open page: evidence for the college">Open page</button><span><button type="button" class="word" id="pn-see-copy" aria-label="Copy link to the evidence">Copy link</button> <span id="pn-see-copied" role="status" aria-live="polite"></span></span></p>';
    function ask() { return { credential: c.t, issuer: c.i || "", college: D.colleges[k][0], course: courses[at][1][0] }; }
    function draw(E) {
      var q = ask();
      E.ensureCss();
      return E.load(q).then(function (m) {
        var p = $("ad-panel"), there = state.link && state.link.on === c && Math.abs(p.scrollTop - state.link.top) < 2;
        if (q.course !== ask().course || !box.isConnected) return;
        $("pn-see-mini").innerHTML = E.preview(m);
        if (there) linkedRequest(p);  // the block grew under a reader who has not moved: the request's own heading comes to the top
      });
    }
    function show() { loadEvidence().then(draw).catch(function () { $("pn-see-mini").innerHTML = '<p class="lines">The comparison did not load.</p>'; }); }
    if ($("pn-see-course")) $("pn-see-course").onchange = function () { at = Number(this.value); $("pn-see-copied").textContent = ""; show(); };
    $("pn-see-open").onclick = function () { var b = this; loadEvidence().then(function (E) { openSourceBar(E.address(ask()), b, "Evidence for the college"); }); };
    $("pn-see-copy").onclick = function () { loadEvidence().then(function (E) { E.copy(E.address(ask()), $("pn-see-copied")); }); };
    show();
  }

  // The one public write: the credential, an optional college and email; the reply is the count so far.
  function sendAsk(form) {
    var msg = $("pn-ask-msg"), btn = form.querySelector("button[type=submit]");
    var cred = form.getAttribute("data-cred") || "", key = cred.toLowerCase();
    var email = (form.querySelector("[name=email]") || {}).value || "", college = (form.querySelector("[name=college]") || {}).value || "";
    if (!cred) return;
    if (btn) btn.disabled = true;
    if (msg) msg.textContent = "Sending\u2026";
    return fetch(ASK_URL, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON },
      body: JSON.stringify({ p_credential: cred, p_issuer: form.getAttribute("data-issuer") || null, p_college: college.trim() || null, p_email: email.trim() || null,
        p_note: window.CPL_REVIEW && form.getAttribute("data-key") ? window.CPL_REVIEW.note(form.getAttribute("data-key")) : null, p_source: "catalog" }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (n) {
        n = Number(n) || (state.asks[key] || 0) + 1;
        state.asks[key] = n;
        form.hidden = true;
        if (msg) msg.textContent = "Request sent. " + fmt(n) + " asked so far.";
        var h = $("pn-req"); if (h) h.innerHTML = ASK + ' <span class="askn">' + fmt(n) + " asked</span>";
        if (state.view === "table") drawTable();
      })
      .catch(function (e) {
        if (btn) btn.disabled = false;
        if (msg) msg.textContent = dayFull(e) ? "Today's requests are full. Send it again tomorrow, or ask your college." : "Not sent. Try again, or ask your college.";
      });
  }
  function loadAsks() {
    return fetch(COUNTS_URL, { cache: "no-cache", headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) {
        if (!Array.isArray(rows)) return;
        var asks = {};
        rows.forEach(function (x) { if (x && x.credential && x.n > 0) asks[String(x.credential).toLowerCase()] = Number(x.n); });
        state.asks = asks; state.asksRead = true;
        if (state.view === "table") drawTable(); else if (state.view === "list") drawList();
        drawReview();
      })
      .catch(function () { /* the page stands without the counts */ });
  }

  // A bar and its number are one piece: neither goes to a line of its own.
  function scored(pct, n) { return '<span class="conf-n"><span class="conf" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' + n + "</span>"; }
  function bar(x) { return scored(Math.round(x * 100), x.toFixed(2)); }

  function analysisBlock(c) {
    var html = '<h3>Analysis for faculty</h3>';
    if (!A) return html + '<p class="lines" id="pn-align-wait">' + (state.alignFailed ? UNREAD : WAIT) + "</p>";
    var a = A.align && A.align[c.t];
    if (!a) return html + '<p class="lines">None yet.</p>';
    var se = SK && SK[skillsKey(c)];
    var dup = !!(se && (se.t === "A" || se.t === "B"));
    if (!dup) html += '<p class="lines">Skills (' + esc(a.issuer_skills_kind || "skill areas") + (a.source ? ', <a href="' + esc(a.source) + '" target="_blank" rel="noopener">source</a>' : "") + ')</p><ul class="skl">'
      + a.skills.map(function (s) { return "<li>" + esc(s.domain) + (s.weight ? ' <span class="w">' + esc(String(s.weight)) + (/%/.test(String(s.weight)) ? "" : "%") + "</span>" : "") + "</li>"; }).join("") + "</ul>";
    if (!a.courses.length) {
      return html + '<p class="lines">No course outcomes yet from the colleges that award it.</p>';
    }
    var rws = [];
    a.courses.forEach(function (co) { co.slos.forEach(function (s) { if (s.score >= 0.2) rws.push({ co: co, s: s }); }); });
    rws.sort(function (x, y) { return y.s.score - x.s.score; });
    var shortOf = function (name) { var c = D.colleges.filter(function (x) { return x[0] === name; })[0]; return c ? c[1] : name; };
    html += '<p class="lines">Aligned course outcomes</p><table class="al"><thead><tr><th scope="col">Course</th><th scope="col">Outcome</th><th scope="col">Skill area</th><th scope="col">Confidence</th></tr></thead><tbody>'
      + rws.slice(0, 10).map(function (r) {
        return "<tr><td>" + esc(shortOf(r.co.college)) + " " + esc(r.co.code) + '</td><td class="o">' + esc(r.s.text) + '</td><td class="o">' + esc(r.s.skill) + '</td><td class="sc">' + bar(r.s.score) + "</td></tr>";
      }).join("") + "</tbody></table>";
    var best = a.courses[0], ustr = "";
    c.a.forEach(function (x) { if (D.colleges[x[0]][0] === best.college) ustr = unitWords(x[1]); });
    html += '<div class="verdict"><b>Recommendation to adopt or adapt:</b> ' + esc(best.college) + "’s " + esc(best.code) + (best.title ? " (" + esc(best.title) + ")" : "")
      + (ustr ? ", " + ustr : "") + ". Outcomes cover " + a.covered + " of " + a.of + " skill areas; confidence " + bar(a.confidence || 0)
      + '.<div class="lines">Illustrative: a word-overlap score, until the Foundation and ASCCC skills-to-outcomes method replaces it. Faculty verify every alignment before it counts.</div></div>';
    return html;
  }

  // ── Skills the issuer publishes (the Credentials team's sidebar dataset, rebuilt 2026-12-15) ──
  // credential_skills.json is keyed on normalized issuer + credential name, the same normalization the dataset uses
  // (lower case, & read as and, ® ™ © dropped, every other run of characters outside a-z 0-9 + # read as one space).
  // The file is read once, when the first panel opens, so the list never waits on it.
  var SK = null, SK_SHOW = 8;
  function skillsKey(c) {
    var n = function (x) {
      return String(x || "").toLowerCase().replace(/&/g, "and").replace(/[\u00ae\u2122\u00a9]/g, "")
        .replace(/[^a-z0-9+#]+/g, " ").trim().replace(/\s+/g, " ");
    };
    return n(c.i) + "|" + n(c.t);
  }
  function loadSkills(ci, at) {
    if (state.skillsLoading || SK || state.skillsFailed) return;
    state.skillsLoading = true;
    fetch(SKILLS_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { if (d && d.skills && typeof d.skills === "object") SK = d.skills; else state.skillsFailed = true; })
      .catch(function () { state.skillsFailed = true; })
      .then(function () {
        state.skillsLoading = false;
        var act = document.activeElement, wasWait = !!(act && act.id === "pn-skills-wait");
        if ($("ad-panel").classList.contains("open") && state.open) panelAgain(true); else reviewSkills();
        if (wasWait && act && document.contains(act)) act.focus();
      });
  }
  function isPdf(u) { return /\.pdf(\?|#|$)/i.test(String(u || "")); }
  function sourceLabel(u) { return "issuer\u2019s " + (isPdf(u) ? "document (PDF)" : "page"); }
  function sourceHost(u) { var m = String(u || "").match(/^https?:\/\/([^/]+)/); return m ? m[1].replace(/^www\./, "") : ""; }
  function skillItems(list) {
    return list.map(function (x) {
      return "<li>" + esc(x[0]) + (x[2] ? ' <span class="sk-w">(' + esc(x[2]) + " of the exam)</span>" : "") + "</li>";
    }).join("");
  }
  function skillsBlock(c) {
    var key = skillsKey(c);
    var html = '<section class="sk-sec" id="pn-skills" aria-labelledby="pn-skills-h"><h3 id="pn-skills-h">Skills</h3>';
    if (!SK) {
      return html + '<p class="lines" id="pn-skills-wait">' + (state.skillsFailed ? UNREAD : WAIT) + "</p></section>";
    }
    var e = SK[key];
    if (!e || (e.t !== "A" && e.t !== "B" && e.t !== "C")) {
      return html + '<p class="lines">None from the issuer yet.</p></section>';
    }
    if (e.t === "C") {
      var f = e.f || [];
      return html + '<p class="lines">None from the issuer yet. The U.S. Department of Labor has a competency model for this field; the issuer does not link it.</p>'
        + '<p class="sk-src"><button type="button" class="word sk-open" data-sk-src="' + esc(f[1]) + '">' + esc(f[0]) + "</button></p></section>";
    }
    var lines = e.s || [], stmts = lines.filter(function (x) { return x[1] === "statement"; }), doms = lines.filter(function (x) { return x[1] !== "statement"; });
    html += '<p class="lines">Quoted from the issuer.</p>';
    var open = !!state.skillsOpen[key];
    var shown = 0;
    [["Abilities", stmts], ["Areas covered", doms]].forEach(function (g) {
      if (!g[1].length) return;
      if (stmts.length && doms.length) html += '<p class="sk-sub">' + g[0] + "</p>";
      var room = open ? g[1].length : Math.max(0, SK_SHOW - shown);
      var part = g[1].slice(0, room);
      shown += part.length;
      if (part.length) html += '<ul class="sk-list">' + skillItems(part) + "</ul>";
    });
    if (lines.length > SK_SHOW) {
      html += '<p class="sk-more"><button type="button" class="word" data-sk-more="' + esc(key) + '" aria-expanded="' + (open ? "true" : "false") + '">'
        + (open ? "Show fewer" : "Show all " + lines.length) + "</button></p>";
    }
    if (e.u) {
      html += '<p class="sk-src">Source: <button type="button" class="word sk-open" data-sk-src="' + esc(e.u) + '" aria-label="' + esc(sourceLabel(e.u) + " on " + sourceHost(e.u)) + '">' + esc(sourceLabel(e.u)) + "</button></p>";
    }
    if (e.v === "some" || e.v === "unchecked") {
      html += '<p class="sk-note">Some lines come from a saved copy. They did not match the issuer\u2019s page on December 15, 2026.</p>';
    }
    return html + "</section>";
  }
  // A source opens in a bottom bar on this page (2026-12-02), with the address, a Copy link control and a plain
  // link for a reader whose browser will not frame the issuer's site. A PDF source shows no frame: many browsers
  // will not show a PDF inside another page.
  // ours: the title of a page of this library, in place of an issuer's page and its address (evidence.js).
  function openSourceBar(u, back, ours) {
    var bar = $("sk-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "sk-bar"; bar.className = "sk-bar"; bar.setAttribute("role", "dialog"); document.body.appendChild(bar);
    }
    bar.setAttribute("aria-label", ours || "Source page"); bar.classList.toggle("ours", !!ours);   // evidence.js sizes a page of ours
    state.skBack = back || null;
    bar.innerHTML = '<div class="sk-bar-top"><span class="sk-bar-title">' + (ours ? esc(ours) : "Source: " + esc(sourceHost(u))) + '</span>'
      + '<span class="sk-bar-url">' + (ours ? "" : esc(u)) + '</span>'
      + '<button type="button" class="word" id="sk-copy">Copy link</button><span class="sk-copied" id="sk-copied" role="status" aria-live="polite"></span>'
      + '<a href="' + esc(u) + '" target="_blank" rel="noopener">Open in new tab</a>'
      + '<button type="button" class="word" id="sk-bar-close">Close</button></div>'
      + (isPdf(u) ? '<p class="sk-bar-pdf">This is a PDF. Open it in a new tab.</p>'
        : '<iframe class="sk-bar-frame" title="' + (ours ? esc(ours) : "Source page on " + esc(sourceHost(u))) + '" src="' + esc(u) + '" referrerpolicy="no-referrer"></iframe>'
        + (ours ? "" : '<p class="sk-note sk-bar-foot">If the page is blank, open it in a new tab.</p>'));
    bar.classList.add("open"); document.body.classList.add("sk-bar-open");
    $("sk-copy").onclick = function () {
      if (ours) { window.CPL_EVIDENCE.copy(u, $("sk-copied")); return; }   // no address shows above for a page of ours
      var done = function () { $("sk-copied").textContent = "Link copied"; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function () { $("sk-copied").textContent = "Not copied. Select the address."; });
      else $("sk-copied").textContent = "Not copied. Select the address.";
    };
    $("sk-bar-close").onclick = closeSourceBar;
    $("sk-bar-close").focus();
  }
  function closeSourceBar() {
    var bar = $("sk-bar");
    if (!bar || !bar.classList.contains("open")) return;
    bar.classList.remove("open"); bar.innerHTML = ""; document.body.classList.remove("sk-bar-open");
    if (state.skBack && document.contains(state.skBack)) state.skBack.focus();
    state.skBack = null;
  }
  function wireSkills(p) {
    Array.prototype.forEach.call(p.querySelectorAll("[data-sk-more]"), function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-sk-more"); state.skillsOpen[k] = !state.skillsOpen[k];
        if (state.open) openPanel(state.open[0], state.open[1], false, null, true); else reviewSkills();
        var again = p.querySelector("[data-sk-more]"); if (again) again.focus();
      };
    });
    Array.prototype.forEach.call(p.querySelectorAll("[data-sk-src]"), function (b) {
      b.onclick = function () { openSourceBar(b.getAttribute("data-sk-src"), b); };
    });
  }

  // One press asks her about the credential on screen, at the college in hand.
  function askWord(title, at) {
    var one = Object.keys(state.sc || {}), i = at != null ? at : one.length === 1 ? one[0] : null;
    return '<button type="button" class="word" data-ask-sierra="' + esc("How do I get credit for " + title + (i == null ? "" : " at " + D.colleges[i][0]) + "?") + '" aria-label="Ask Sierra about ' + esc(title) + '">Ask Sierra</button>';
  }
  function openPanel(ci, at, toReq, toSec, keepScroll) {
    var keepTop = keepScroll ? $("ad-panel").scrollTop : 0;
    var c = R[ci], sc = state.sc, p = $("ad-panel");
    if (state.link && state.link.on !== c) unlink();
    state.sel = at != null ? [ci, at] : null;
    var types = (c.y || []).map(function (i) { return D.types[i]; }).join(", "), ways = [degreeRoute(c, at), issuerPage(c), askWord(c.t, at)].filter(Boolean);
    var html = "<h2>" + esc(c.t) + '</h2><p class="meta">' + esc([c.i, types || c.k, groupLabel(D, groupKey(c))].filter(Boolean).join(" · ")) + "</p>"
      + '<div class="pills"><span class="pill ' + (c.std === "harvested" ? "harv" : c.std === "awarded" ? "here" : "std") + '">' + esc(STD[stdOf(c, sc)]) + "</span>" + badgeBtns(c, false) + "</div>"
      + (c.std !== "awarded" && evidence(c, true) ? '<p class="ev">' + esc(evidence(c, true)) + "</p>" : "")
      + (ways.length ? '<p class="lines">' + ways.join(" · ") + "</p>" : "");
    html += skillsBlock(c);
    if (at != null) {
      var cell = cellOf(c, at), who = D.colleges[at][0];
      if (cell && cell.kind === "art") html += '<div class="focus"><b>' + esc(who) + "</b> awards <b>" + unitWords(cell.a[1]) + "</b>." + (cell.a[2] ? '<div class="lines">' + esc(cell.a[2]) + "</div>" : "") + "</div>";
      else if (cell) html += '<div class="focus could"><b>' + esc(who) + "</b> could adopt it" + (cell.c[1] ? ". " + matching(cell.c[1]) + "<b>" + esc(cell.c[1]) + "</b>" : ", and teaches a matching course") + ". " + quickAdoptFor(c, at) + "</div>";
    }
    html += swBlock(c);
    var n = c.a.length;
    if (c.std === "awarded" || n) {
      html += '<h3 id="pn-awards">' + (n ? "CPL at " : "") + creditLine(c) + "</h3>";
      if (n) {
        var a = c.a.slice().sort(function (x, y) { return y[1] - x[1] || D.colleges[x[0]][0].localeCompare(D.colleges[y[0]][0]); });
        html += '<table><thead><tr><th scope="col">College</th><th scope="col" class="u">Units</th><th scope="col">Credit lines</th></tr></thead><tbody>'
          + a.map(function (r) { return '<tr><td><button type="button" class="word" data-pick="' + r[0] + '">' + esc(D.colleges[r[0]][1]) + '</button></td><td class="u">' + esc(units(r[1])) + '</td><td class="lines">' + esc(r[2] || "") + "</td></tr>"; }).join("") + "</tbody></table>";
      }
    }
    var could = (c.c || []).filter(function (x) { return !sc || sc[x[0]]; });
    if (could.length) html += "<h3>Could adopt, with a matching course</h3><ul>" + could.map(function (x) { return "<li>" + esc(D.colleges[x[0]][1]) + (x[1] ? ": " + esc(x[1]) : "") + "</li>"; }).join("") + "</ul>";
    var qa = quickAdopt(c, sc, "From");
    if (qa) html += '<h3 id="pn-qa">Request Quick Adopt</h3>' + qa + '<p class="lines">Opens the college’s exhibit in the Mapping Articulated Pathways (MAP) platform. No sign-in needed.</p>' + seeBox(c);
    if (c.m && c.m.length) html += "<h3>College records (MAP exhibits)</h3><ul>" + c.m.map(function (m) {
      return '<li><a href="' + esc(mapUrl(m[0])) + '" target="_blank" rel="noopener">' + esc(m[0]) + "</a>" + (m[1] >= 0 ? " · " + esc(D.colleges[m[1]][1]) : m[2] ? " · " + esc(m[2]) : "") + "</li>";
    }).join("") + "</ul>";
    html += aiBlock(c) + (articulated(c) ? "" : c.gr ? needsBlock(c) : requestBlock(c)) + analysisBlock(c);
    state.open = [ci, at];
    $("pn-kicker").textContent = at != null ? "Credential at " + D.colleges[at][1] : "Credential";
    $("pn-body").innerHTML = html;
    p.classList.add("open"); p.setAttribute("aria-hidden", "false"); document.body.classList.add("panel-open");
    var linked = !!(toReq && state.link);
    if (!keepScroll && !linked) $("pn-close").focus();
    if (linked) linkedRequest(p);
    else if (toReq) { var h = $("pn-req"); if (h) h.scrollIntoView(); }
    else if (toSec) { var h2 = $(toSec); if (h2) h2.scrollIntoView(); else p.scrollTop = 0; }
    else p.scrollTop = 0;
    if (keepScroll) p.scrollTop = keepTop;
    wireSkills(p);
    if (state.view === "matrix") drawWindow(true);
    if (!A && !state.alignFailed) loadAlign();
    if (!SK && !state.skillsFailed) loadSkills(ci, at);
    if (c.ai && !AI && !state.aiFailed) loadAI();
    drawSee(c);
  }
  function quickAdoptFor(c, at) {
    var ms = (c.m || []).filter(function (m) { return m[1] !== at; });
    if (!ms.length) return "";
    var seen = {}, chips = [];
    ms.forEach(function (m) { var who = m[1] >= 0 ? D.colleges[m[1]][1] : (m[2] || "MAP"); if (seen[who]) return; seen[who] = true; chips.push('<a class="chip" href="' + esc(mapUrl(m[0])) + '" target="_blank" rel="noopener">' + esc(who) + "</a>"); });
    return '<div class="chips"><span class="lbl">' + QUICK + "</span>" + chips.slice(0, CHIPS).join("") + "</div>";
  }
  function closePanel() {
    var p = $("ad-panel");
    p.classList.remove("open"); p.setAttribute("aria-hidden", "true"); document.body.classList.remove("panel-open");
    state.sel = null;
    if (state.rev != null) { state.rev = null; address(); }
    unlink();
    if (state.view === "matrix") drawWindow(true);
  }
  function loadAlign() {
    state.alignLoading = true;
    fetch(ALIGN_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (a) { A = a; })
      .catch(function () { state.alignFailed = true; })
      .then(function () {
        state.alignLoading = false;
        var w = $("pn-align-wait"), pTop = $("ad-panel").scrollTop;
        if (w && $("ad-panel").classList.contains("open")) panelAgain(pTop > 0);  // keep a reader who scrolled; otherwise stay at the top, where the skills section is
      });
  }

  /* ── A credential named in the address ──
     ?credential=<title>&issuer=<issuer>[&college=<name>[&course=<code>]] opens that credential on its request: Request review, or,
     where a college already credits it, Request Quick Adopt. The credentials arrive in three reads. The first opens
     only the same title from the same issuer; once the Catalog's own two files are in, the one credential of that title
     will do; and one it does not hold, when every read is in, opens Add a credential with its name filled in. The address
     keeps it while its panel stands. A reader who closes it, or opens another, has moved on. In another page's frame (the
     bar in CPL Pathways) the credential fills the frame, and the reader's place stays where it is until they come in. */
  function framed() { return window.top !== window.self; }
  function sameText(a, b) { function n(x) { return String(x || "").toLowerCase().replace(/&[a-z]+;/g, " ").replace(/[^a-z0-9+#]+/g, ""); } return n(a) === n(b); }
  function openLinked(reads) {
    var link = state.link, all, c;
    if (!link || link.on) return;
    all = R.filter(function (x) { return sameText(x.t, link.t); });
    if (!all.length && (D.review || []).some(function (r, i) { if (sameText(r.t, link.t)) c = i; return c === i; })) { link.on = "review"; return openReview(c); }
    c = all.filter(function (x) { return sameText(x.i, link.i); })[0] || (reads > 1 && (all.length === 1 || !link.i) ? all[0] : null);
    if (!c && reads < 3) return;
    document.documentElement.classList.toggle("in-frame", framed());
    link.on = c || "add";
    if (c) openPanel(c._i, null, true); else openAdd(link.t, link.i);
  }
  function unlink() {
    if (!state.link) return;
    state.link = null; document.documentElement.classList.remove("in-frame"); address();
  }
  // From the credential's name down where the whole request fits under it, else from the request's own heading.
  function linkedRequest(p) {
    var h = $("pn-req") || $("pn-qa"), block = h && h.nextElementSibling, name = $("pn-body").querySelector("h2");
    p.scrollTop = 0;
    if (block && block.getBoundingClientRect().bottom > p.getBoundingClientRect().bottom) h.scrollIntoView();
    state.link.top = p.scrollTop;
    name.tabIndex = -1;
    if (!p.contains(document.activeElement) && (!framed() || document.hasFocus())) name.focus({ preventScroll: true });
  }
  /* The open panel, drawn again because a file landed. A linked request stays in sight while the reader has not moved from
     it, and the request itself is the same one: what they have typed, or sent, stands, and so does what the college will see. */
  function panelAgain(keepScroll) {
    var body = $("pn-body"), same = body.querySelector(".req") ? ".req" : "#pn-see", was = body.querySelector(same), at = document.activeElement, now;
    var there = !!(state.link && state.link.on === R[state.open[0]] && Math.abs($("ad-panel").scrollTop - state.link.top) < 2);
    openPanel(state.open[0], state.open[1], there, null, keepScroll && !there);
    now = body.querySelector(same);
    if (was && now) { now.parentNode.replaceChild(was, now); if (was.contains(at)) at.focus({ preventScroll: true }); drawSee(R[state.open[0]]); }
  }

  // The panel's width: drag its left edge or press the arrow keys on it; the browser keeps the width (layout, never a filter).
  function panelWidth() {
    var grip = $("pn-grip"), drag = null, cur = PANEL_DEFAULT;
    function max() { return Math.max(PANEL_MIN, Math.min(PANEL_MAX, Math.round(window.innerWidth * 0.9))); }
    function setW(w, keep) {
      w = Math.max(PANEL_MIN, Math.min(max(), Math.round(w)));
      document.documentElement.style.setProperty("--panel-w", "min(" + w + "px, 100vw)");
      grip.setAttribute("aria-valuenow", String(w)); grip.setAttribute("aria-valuemax", String(max()));
      if (keep) { try { localStorage.setItem("cpl_catalog_panel_w", String(w)); } catch (e) { /* private window */ } }
      return w;
    }
    try { cur = Number(localStorage.getItem("cpl_catalog_panel_w")) || PANEL_DEFAULT; } catch (e) { cur = PANEL_DEFAULT; }
    cur = setW(cur, false);
    grip.addEventListener("pointerdown", function (e) {
      drag = { x: e.clientX, w: cur }; document.body.classList.add("panel-resizing");
      try { grip.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
      e.preventDefault();
    });
    grip.addEventListener("pointermove", function (e) { if (drag) cur = setW(drag.w + (drag.x - e.clientX), false); });
    function end() { if (!drag) return; drag = null; document.body.classList.remove("panel-resizing"); setW(cur, true); }
    grip.addEventListener("pointerup", end); grip.addEventListener("pointercancel", end);
    grip.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 96 : 24;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") { cur = setW(cur + step, true); e.preventDefault(); }
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") { cur = setW(cur - step, true); e.preventDefault(); }
      else if (e.key === "Home") { cur = setW(max(), true); e.preventDefault(); }
      else if (e.key === "End") { cur = setW(PANEL_MIN, true); e.preventDefault(); }
    });
    window.addEventListener("resize", function () { cur = setW(cur, false); });
  }

  // The faculty review's height, kept by the browser as the panel's width is: layout, never a filter.
  var REVIEW_MIN = 112, REVIEW_DEFAULT = 300;
  function reviewHeight() {
    var grip = $("ad-review-grip"), box = $("ad-review-box"), drag = null, cur = REVIEW_DEFAULT;
    function max() { return Math.max(REVIEW_MIN, Math.round(window.innerHeight * 0.85)); }
    function setH(h, keep) {
      h = Math.max(REVIEW_MIN, Math.min(max(), Math.round(h)));
      box.style.setProperty("--review-h", h + "px");
      grip.setAttribute("aria-valuemin", String(REVIEW_MIN)); grip.setAttribute("aria-valuemax", String(max())); grip.setAttribute("aria-valuenow", String(h));
      if (keep) { try { localStorage.setItem("cpl_catalog_review_h", String(h)); } catch (e) { /* private window */ } }
      return h;
    }
    try { cur = Number(localStorage.getItem("cpl_catalog_review_h")) || REVIEW_DEFAULT; } catch (e) { cur = REVIEW_DEFAULT; }
    cur = setH(cur, false);
    grip.addEventListener("pointerdown", function (e) {
      drag = { y: e.clientY, h: cur }; document.body.classList.add("review-resizing");
      try { grip.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
      e.preventDefault();
    });
    grip.addEventListener("pointermove", function (e) { if (drag) cur = setH(drag.h + (e.clientY - drag.y), false); });
    function end() { if (!drag) return; drag = null; document.body.classList.remove("review-resizing"); setH(cur, true); }
    grip.addEventListener("pointerup", end); grip.addEventListener("pointercancel", end);
    grip.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 96 : 24, to = { ArrowDown: cur + step, ArrowUp: cur - step, End: max(), Home: REVIEW_MIN }[e.key];
      if (to != null) { cur = setH(to, true); e.preventDefault(); }
    });
    window.addEventListener("resize", function () { cur = setH(cur, false); });
  }

  /* ── Worth a faculty review: the search and the field apply; a college scope does not. ─── */
  var REGISTRY = "https://credentialengineregistry.org/resources/";

  function reviewMatch(r, f) {
    if (f.q) {
      var hay = (r.t + " " + (r.i || "") + " " + (r.f || "")).toLowerCase();
      var words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var w = 0; w < words.length; w++) if (hay.indexOf(words[w]) < 0) return false;
    }
    return !any(f.sectors) || !!f.sectors[r.s || NONE_KEY];
  }
  function reviewRows(data, f) { return (data.review || []).filter(function (r) { return reviewMatch(r, f); }); }
  // The common course whose outcomes best match the issuer's skills (review_matches.json), or null until one is read.
  function bestCourse(r) { return window.CPL_REVIEW ? window.CPL_REVIEW.best(r.k) : null; }
  function matchOf(r) { var c = bestCourse(r); return c ? c.match : -1; }
  function matchBar(n) { return scored(n, n); }
  function reviewWord(r) { return '<button type="button" class="word" data-review="' + r._k + '" aria-label="Review ' + esc(r.t) + '">Review</button>' + askedWord(r); }
  // One press on the title or on Review opens the whole review; the card itself says only what helps to choose.
  function reviewCard(r) {
    var c = bestCourse(r);
    return '<article class="cred rv"><h3><button type="button" data-review="' + r._k + '">' + esc(r.t) + "</button></h3>"
      + (r.i ? '<p class="meta">' + esc(r.i) + "</p>" : "")
      + (c ? '<p class="says">' + esc(c.id + " " + c.t) + " " + matchBar(c.match) + "</p>" : "")
      + '<div class="chips">' + reviewWord(r) + "</div></article>";
  }
  function reviewTable(rows) {
    return '<table class="tbl rvt"><thead><tr><th scope="col">Credential</th><th scope="col">Issuer</th><th scope="col">Course</th><th scope="col">Match</th><th scope="col">Action</th></tr></thead><tbody>'
      + rows.map(function (r) { var c = bestCourse(r);
        return '<tr><td><button type="button" class="word" data-review="' + r._k + '">' + esc(r.t) + "</button></td><td>" + esc(r.i || "") + "</td><td>" + (c ? esc(c.id + " " + c.t) : "") + "</td><td>" + (c ? matchBar(c.match) : "") + "</td><td>" + reviewWord(r) + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  /* A Worth a faculty review credential has no college articulating it, so its panel carries the request (Sam, 2026-11-06). */
  function reviewFacts(r) {
    var tags = [["Occupations", r.o && r.o.join(", ") + (r.on ? ", and " + fmt(r.on) + " more" : "")], ["Industry", r.n && r.n.join(", ") + (r.nn ? ", and " + fmt(r.nn) + " more" : "")],
      ["Field", r.f], ["Level", r.l], ["Related credential with CPL", r.r]].filter(function (t) { return t[1]; });
    return tags.length ? '<h3>Details</h3><dl class="tags">' + tags.map(function (t) { return "<dt>" + esc(t[0]) + "</dt><dd>" + esc(t[1]) + "</dd>"; }).join("") + "</dl>" : "";
  }
  function openReview(k) {
    var r = (D.review || [])[k], p = $("ad-panel");
    if (!r) return;
    unlink();
    state.sel = null; state.open = null; state.rev = k;
    var html = "<h2>" + esc(r.t) + '</h2><p class="meta">' + esc([r.i, r.f].filter(Boolean).join(" · ")) + "</p>"
      + '<div class="pills"><span class="pill harv">Worth a faculty review</span></div>'
      + '<p class="lines">No college awards CPL yet. <a href="' + esc(REGISTRY + r.k) + '" target="_blank" rel="noopener">Credential Engine Registry</a>'
      + (r.u ? " · " + issuerPage(r) : "") + "</p>"
      + '<div id="rv-at"></div>' + requestBlock({ t: r.t, i: r.i, k: r.k }) + skillsBlock({ t: r.t, i: r.i }) + reviewFacts(r);
    $("pn-kicker").textContent = "Credential";
    $("pn-body").innerHTML = html;
    p.classList.add("open"); p.setAttribute("aria-hidden", "false"); document.body.classList.add("panel-open");
    $("pn-close").focus();
    p.scrollTop = 0;
    drawMatch(); wireSkills(p); loadSkills(); address();
  }
  // The course match beside the credential, for the college picked in the filters when one is.
  function drawMatch() {
    var r = (D.review || [])[state.rev], at = $("rv-at"), picked = keys(f.colleges);
    if (r && at && window.CPL_REVIEW) window.CPL_REVIEW.wire(at, { k: r.k, t: r.t, i: r.i, sector: D.sectors[r.s] || "" }, picked.length === 1 ? D.colleges[Number(picked[0])][0] : "");
  }
  // The issuer's skills once they are read, in the review's own panel.
  function reviewSkills() {
    var r = (D.review || [])[state.rev], was = $("pn-skills");
    if (!r || !was || !$("rv-at")) return;
    was.outerHTML = skillsBlock({ t: r.t, i: r.i }); wireSkills($("ad-panel"));
  }
  function drawReview() {
    var sec = $("review");
    if (!sec) return;
    var all = D.review || [];
    sec.hidden = all.length === 0;
    if (!all.length) return;
    var asList = folds.rvView === "list", rows = reviewRows(D, f);
    all.forEach(function (r, k) { r._k = k; });
    rows = rows.map(function (r, i) { return [r, i]; }).sort(function (x, y) { return matchOf(y[0]) - matchOf(x[0]) || x[1] - y[1]; }).map(function (x) { return x[0]; });
    $("ad-review").className = asList ? "" : "list";
    $("ad-review").innerHTML = asList && rows.length ? reviewTable(rows) : rows.map(reviewCard).join("");
    Array.prototype.forEach.call(document.querySelectorAll("[data-rvv]"), function (b) { b.setAttribute("aria-pressed", String((b.getAttribute("data-rvv") === "list") === asList)); });
    $("ad-review-empty").hidden = rows.length > 0;
    $("ad-review-state").textContent = rows.length === all.length ? plural(all.length, "credential", "credentials") : fmt(rows.length) + " of " + plural(all.length, "credential", "credentials");
  }

  /* ── Drawing ────────────────────────────────────────────────────────────────────── */

  // The address follows a single college pick, and a credential it named while that one is open, so a link can be sent; nothing is stored.
  function address() {
    var picked = keys(f.colleges), link = state.link, rev = state.rev != null && (D.review || [])[state.rev], q = rev ? window.CPL_REVIEW && window.CPL_REVIEW.query() || [] : link ? [["credential", link.t], ["issuer", link.i]] : [];
    if (rev && !q.length) q = [["credential", rev.t], ["issuer", rev.i]];
    if (picked.length === 1 && !q.some(function (x) { return x[0] === "college"; })) q.push(["college", D.colleges[Number(picked[0])][0]]);
    if (link && picked.length === 1) q.push(["course", link.c]);
    q = q.filter(function (x) { return x[1]; }).map(function (x) { return x[0] + "=" + encodeURIComponent(x[1]); }).join("&");
    try { history.replaceState(null, "", q ? "?" + q : location.pathname); } catch (e) { /* the page still works */ }
  }
  function redraw(reset) {
    f.q = ($("ad-q").value || "").trim();
    syncStandingToScope();
    var sk = JSON.stringify([f.colleges, f.regions, f.areas]);
    if (state.lastScopeKey !== sk) { state.lastScopeKey = sk; buildStanding(); }
    if (said && said !== pickedNow()) { said = ""; $("ad-asked").hidden = true; }   // the filters moved on from her question
    if (reset) state.shown = PAGE;
    compute();
    drawSel();
    var name = scopeName(), n = state.rows.length, ks = keys(f.standing);
    var what = name && ks.length === 1 && ks[0] === "open" ? " " + name + " could add"
      : name && ks.length === 1 && ks[0] === "here" ? " with CPL at " + name : "";
    $("ad-state").textContent = plural(n, "credential", "credentials") + what + (n && grouped(f) ? " in " + plural(state.groups.length, "field", "fields") : "");
    var oth = Object.keys(state.other), o = $("ad-other");
    o.hidden = !oth.length;
    if (oth.length) {
      o.innerHTML = "Also found: " + oth.map(function (k) { return '<button type="button" class="word" data-std="' + k + '">' + fmt(state.other[k]) + " " + esc((STD[k].charAt(0).toLowerCase() + STD[k].slice(1)).replace(/^earns/, state.other[k] === 1 ? "earns" : "earn")) + "</button>"; }).join(", ");
      Array.prototype.forEach.call(o.querySelectorAll("[data-std]"), function (b) { b.addEventListener("click", function () { f.standing[b.getAttribute("data-std")] = true; redrawPickers(); redraw(true); }); });
    }
    var hiddenRows = state.flat.length - state.mxRows.length;
    $("ad-mx-note").textContent = hiddenRows > 0 ? fmt(hiddenRows) + " not shown here. See List." : "";
    var picked = keys(f.colleges), h = $("ad-handout");
    h.hidden = picked.length !== 1;
    if (picked.length === 1) h.href = HANDOUT + encodeURIComponent(D.colleges[Number(picked[0])][0]);
    address();
    drawAddOffer(n, oth.length);
    if (state.view === "list") drawList(); else if (state.view === "table") drawTable(); else { state.sel = state.sel; buildMatrix(); }
    drawReview();
    drawAdoptable();
    drawRecFilter();
    tiles();
  }

  function setView(v) {
    state.view = v;
    Array.prototype.forEach.call(document.querySelectorAll("[data-view]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === v)); });
    $("ad-list-view").hidden = v !== "list"; $("ad-table-view").hidden = v !== "table"; $("ad-matrix-view").hidden = v !== "matrix";
    redraw(false);
  }
  function setSort(s) {
    f.sort = s;
    Array.prototype.forEach.call(document.querySelectorAll("[data-sort]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-sort") === s)); });
    redraw(true);
  }
  function clearAll() {
    f.q = ""; $("ad-q").value = ""; f.colleges = {}; f.regions = {}; f.areas = {}; f.sectors = {}; f.types = {}; f.rec = {}; f.standing = { awarded: true }; state.hadScope = false;
    redrawPickers(); redraw(true);
  }
  function startWith(k) {
    f.sectors = {}; f.types = {}; f.q = ""; $("ad-q").value = "";
    var typeIdx = function (name) { return String(D.types.indexOf(name)); };
    if (k === "cert") f.types[typeIdx("Industry Certification")] = true;
    if (k === "safety") f.sectors["43"] = true;
    if (k === "military") f.types[typeIdx("Military")] = true;
    if (k === "job") f.types[typeIdx("Portfolio Review")] = true;
    if (k === "exam") f.sectors[EXAM_KEY] = true;
    redrawPickers(); redraw(true);
    $("results").scrollIntoView();
  }

  function download(name, text) {
    var blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }
  function slug() {
    var n = scopeName();
    return "credential-catalog" + (n ? "-" + n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "");
  }

  /* ── The hero: the My CPL Story students (../story_hero.js, S815) ────────────────────── */
  var hero = null;
  function heroInit() {
    var SH = window.CPL_STORY_HERO;
    if (!SH || !$("ad-hero-slides")) return;
    hero = SH.mount({
      dir: "../my-cpl-story/", photo: "#ad-hero-slides", slide: "hero-slide", on: "is-on", pause: "#ad-hero-pause",
      name: "#ad-sig-name", cap: "#ad-sig-cap", head: "#ad-sig-head",
      ready: function () {
        var sec = document.querySelector("section.hero"), sig = $("ad-sig");
        if (sec) sec.classList.add("has-stories");
        if (sig) sig.hidden = false;
      }
    });
  }

  /* ── Folds (#3405): layout, remembered; filters never are ───────────────────────── */
  function foldSave() {
    try { localStorage.setItem(FOLD_KEY, JSON.stringify({ review: folds.review, grp: folds.grp, rvView: folds.rvView })); } catch (e) { /* private window */ }
  }
  function paintFolds() {
    var rb = document.querySelector('[data-fold="review"]');
    if (rb) { rb.setAttribute("aria-expanded", String(folds.review)); rb.setAttribute("data-word", folds.review ? "Hide" : "Show"); $("ad-review-body").hidden = !folds.review; }
  }
  function wireFolds() {
    paintFolds();
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-fold],[data-grp],[data-rvv]") : null;
      if (!b) return;
      if (b.hasAttribute("data-fold")) { var k = b.getAttribute("data-fold"); folds[k] = !folds[k]; paintFolds(); }
      else if (b.hasAttribute("data-grp")) {
        var g = b.getAttribute("data-grp"), shut = !folds.grp[g];
        if (shut) folds.grp[g] = true; else delete folds.grp[g];
        b.setAttribute("aria-expanded", String(!shut)); b.setAttribute("data-word", shut ? "Show" : "Hide");
        var l = $(b.getAttribute("aria-controls")); if (l) l.hidden = shut;
      } else {
        folds.rvView = b.getAttribute("data-rvv"); drawReview();
      }
      foldSave();
    });
  }

  /* ── Wiring ─────────────────────────────────────────────────────────────────────── */

  // The three figures follow the filters (Sam, 2026-11-06): every filter but CPL status, since each tile is a status
  // and opens it. Without a college pick they count the state; with one, what earns credit at the colleges picked.
  function tileCounts() {
    var sc = state.sc, colsAw = {}, n = { awarded: 0, harvested: 0 };
    R.forEach(function (c) {
      if (!match(c, f, sc, true)) return;
      if (c.std === "harvested") { n.harvested++; return; }
      if (c.std !== "awarded") return;
      var mine = sc ? c.a.filter(function (a) { return sc[a[0]]; }) : c.a;
      if (sc && !mine.length) return;
      n.awarded++;
      mine.forEach(function (a) { colsAw[a[0]] = true; });
    });
    n.colleges = Object.keys(colsAw).length;
    return n;
  }
  // Clear all filters shows whenever the filters differ from what clearAll() restores; filtered() misses CPL status.
  function atDefault() {
    var ks = keys(f.standing);
    return !f.q && !any(f.colleges) && !any(f.regions) && !any(f.areas) && !any(f.sectors) && !any(f.types) && !any(f.rec)
      && ks.length === 1 && ks[0] === "awarded";
  }
  function filtered() { return !!(f.q || any(f.colleges) || any(f.regions) || any(f.areas) || any(f.sectors) || any(f.types) || any(f.rec)); }
  function tiles() {
    if (!D) return;
    var n = tileCounts(), sc = state.sc;
    $("kpi-awarded").querySelector("b").textContent = fmt(n.awarded);
    $("kpi-awarded").querySelector("span").textContent = (n.awarded === 1 ? "Credential" : "Credentials") + " with CPL" + (sc ? " here" : "");
    $("kpi-colleges").querySelector("b").textContent = fmt(n.colleges);
    $("kpi-colleges").querySelector("span").textContent = n.colleges === 1 ? "College" : "Colleges";
    $("kpi-harvested").querySelector("b").textContent = fmt(n.harvested);
    $("kpi-harvested").hidden = !state.hasHarvested;
    $("kpi-scope").hidden = !filtered();
    $("ad-clear-top").hidden = atDefault();
    var on = tileInUse();
    ["kpi-awarded", "kpi-colleges", "kpi-harvested"].forEach(function (id) { $(id).setAttribute("aria-pressed", String(id === on)); });
  }
  // The figure in use (Sam, 2026-12-31: figures "clickable as filters"): the one CPL status the list is held to, or
  // the colleges' own view of it.
  function tileInUse() {
    var ks = keys(f.standing), one = ks.length === 1 ? ks[0] : "";
    if (one === (state.sc ? "here" : "awarded")) return state.view === "matrix" ? "kpi-colleges" : "kpi-awarded";
    return one === "harvested" ? "kpi-harvested" : "";
  }
  // A tile opens what it counts: the filters stay, the CPL status becomes the tile's. A second press lets go of it.
  function wireTiles() {
    function wireOne(id, status, view, after) {
      $(id).addEventListener("click", function () {
        var off = tileInUse() === id, std = off ? after() : status();
        f.standing = {}; if (std) f.standing[std] = true;
        state.hadScope = !!state.sc; redrawPickers();
        setView(off && view === "matrix" ? "list" : view);
        if (!off) $("results").scrollIntoView();
      });
    }
    var credit = function () { return state.sc ? "here" : "awarded"; };
    wireOne("kpi-awarded", credit, "list", function () { return ""; });
    wireOne("kpi-colleges", credit, "matrix", credit);
    wireOne("kpi-harvested", function () { return "harvested"; }, "table", credit);
  }

  /* ── Sierra (Sam, 2026-12-31: "incorporate sierra as we've done with pathways") ──
     A question asked here opens her beside the page and the list follows it: the credential and the college it names become
     the filters. Her panel hands each later question to CPL_SIERRA_HEARD, so a follow-up moves the list too. Words that name
     nothing in the list leave it as it stands, and her answer goes on either way. */
  var sent = "", said = "";
  function plainWords(q) { return String(q || "").replace(/\s+/g, " ").trim(); }
  function pickedNow() { return JSON.stringify([f.q, f.colleges, f.regions, f.areas, f.sectors, f.types, f.rec, f.standing]); }
  function heard(q) {
    var S = window.CPL_PATHWAYS_SAY;
    if (!D || !S) return false;
    var names = D.colleges.map(function (c) { return c[0]; });
    function carried(words) { var res = starts(words); return R.filter(function (c) { var h = c._h || (c._h = hay(c)); return res.every(function (re) { return re.test(h); }); }); }
    function forReview(words) { return reviewRows(D, { q: words }); }   // no college credits these yet, and faculty may be asked to
    var r = S.read(q, { colleges: names, finds: function (words) { return carried(words).length + forReview(words).length; } }), at = r.college ? names.indexOf(r.college) : -1, words = r.have || r.want;
    // the words as they were typed: EMT, never emt
    var typed = words && new RegExp(words.split(" ").map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("[^A-Za-z0-9]+"), "i").exec(q);
    if (!words && at < 0) return false;
    var sc = null, rows = words ? carried(words) : R, best;
    if (at >= 0) { sc = {}; sc[at] = true; }
    best = sc ? "here" : "awarded";
    f.q = typed ? typed[0] : words; $("ad-q").value = f.q;
    f.colleges = sc || {}; f.regions = {}; f.areas = {}; f.sectors = {}; f.types = {}; f.rec = {}; f.standing = {};
    if (rows.some(function (c) { return stdOf(c, sc) === best; })) f.standing[best] = true;   // else every status: what could earn credit
    state.hadScope = !!sc;
    redrawPickers();
    if (state.view !== "list") setView("list");
    redraw(true);
    said = pickedNow(); $("ad-asked-q").textContent = "\u201C" + q + "\u201D"; $("ad-asked").hidden = false;
    $(!rows.length && !$("review").hidden ? "review" : "results").scrollIntoView();
    return true;
  }
  function askSierra(q, from) {
    var B = window.CPL_SIERRA_BAR;
    q = plainWords(q); if (!q) return;
    heard(q); sent = q;
    if (B) B.ask(q, from); else window.location.href = "../../sierra/?ask=" + encodeURIComponent(q);
  }
  window.CPL_SIERRA_HEARD = function (q) {
    q = plainWords(q); if (!q) return;
    if (sent.indexOf(q) === 0) { sent = ""; return; }   // the page's own question comes back once, and is read already
    heard(q);
  };

  function wire() {
    var t = null;
    $("ad-ask").addEventListener("submit", function (e) {
      e.preventDefault(); e.stopPropagation();
      var box = $("ad-ask-q"), q = box.value; if (!plainWords(q)) { box.focus(); return; }
      box.value = ""; askSierra(q, box);
    });
    $("ad-asked-clear").addEventListener("click", clearAll);
    $("ad-q").addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { redraw(true); }, 160); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-view]"), function (b) { b.addEventListener("click", function () { setView(b.getAttribute("data-view")); }); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-sort]"), function (b) { b.addEventListener("click", function () { setSort(b.getAttribute("data-sort")); }); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-start]"), function (b) { b.addEventListener("click", function () { startWith(b.getAttribute("data-start")); }); });
    $("ad-clear").addEventListener("click", clearAll);
    $("ad-clear-top").addEventListener("click", clearAll);
    wireFolds();
    $("ad-more").addEventListener("click", function () { state.shown += PAGE; drawList(); });
    $("ad-more-t").addEventListener("click", function () { state.shown += PAGE; drawTable(); });
    $("ad-csv").addEventListener("click", function () { download(slug() + ".csv", csvList(D, state.rows)); });
    $("ad-csv-mx").addEventListener("click", function () { download(slug() + "-matrix.csv", csvMatrix(D, state.rows, state.cols)); });
    $("pn-close").addEventListener("click", closePanel);
    document.addEventListener("submit", function (e) {
      var fm = e.target;
      if (fm && fm.id === "pn-ask-form") { e.preventDefault(); sendAsk(fm); }
      else if (fm && fm.id === "pn-add-form") { e.preventDefault(); sendAdd(fm); }
    });
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-add]") : null;
      if (b) { e.preventDefault(); openAdd(f.q); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && $("sk-bar") && $("sk-bar").classList.contains("open")) { closeSourceBar(); return; }
    if (e.key === "Escape" && $("ad-panel").classList.contains("open")) closePanel(); });
    document.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b) return;
      if (b.hasAttribute("data-rep")) { if (b.hasAttribute("data-from")) state.open = [Number(b.getAttribute("data-from")), null]; openReport(b.getAttribute("data-code"), b.getAttribute("data-rep")); return; }
      if (b.id === "pn-back") { if (state.open) openPanel(state.open[0], state.open[1], false, "pn-ai"); return; }
      if (b.hasAttribute("data-rec")) { var rk = b.getAttribute("data-rec"); if (f.rec[rk]) delete f.rec[rk]; else f.rec[rk] = true; redraw(true); return; }
      if (b.id === "ad-adopt-more") { state.adoptAll = true; drawAdoptable(); return; }
      if (b.hasAttribute("data-open")) { var at = b.getAttribute("data-at"); openPanel(Number(b.getAttribute("data-open")), at == null ? null : Number(at), b.hasAttribute("data-req"), b.getAttribute("data-sec")); }
      else if (b.hasAttribute("data-review")) openReview(Number(b.getAttribute("data-review")));
      else if (b.hasAttribute("data-ask-sierra")) askSierra(b.getAttribute("data-ask-sierra"), b);
      else if (b.hasAttribute("data-col")) { f.colleges = {}; f.colleges[b.getAttribute("data-col")] = true; redrawPickers(); redraw(true); }
      else if (b.hasAttribute("data-pick")) { f.colleges = {}; f.colleges[b.getAttribute("data-pick")] = true; redrawPickers(); redraw(true); }
      else if (b.hasAttribute("data-q")) { $("ad-q").value = b.getAttribute("data-q"); redraw(true); }
      else if (b.hasAttribute("data-sector")) { f.sectors = {}; f.sectors[b.getAttribute("data-sector")] = true; redrawPickers(); redraw(true); }
      else if (b.hasAttribute("data-type")) { f.types = {}; f.types[b.getAttribute("data-type")] = true; redrawPickers(); redraw(true); }
    });
    document.addEventListener("change", function (e) {
      var t = e.target;
      if (t && t.hasAttribute && t.hasAttribute("data-aipick") && state.open) {
        state.aiCollege = t.value; var id = t.id;
        openPanel(state.open[0], state.open[1], false, "pn-ai");
        var again = $(id); if (again) again.focus();
      }
    });
    var wrap = $("ad-mx-wrap"), raf = 0;
    wrap.addEventListener("scroll", function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; drawWindow(false); }); });
    window.addEventListener("resize", function () { if (state.view === "matrix") drawWindow(true); });
    wireTiles();
    panelWidth();
    reviewHeight();
    heroInit();
  }

  /* ── Add your credential (Sam, 2026-11-06; DR-32) ─────────────────────────────────── */

  // The offer: a search that finds nothing, in any CPL status, offers Add it with the search words filled in.
  function drawAddOffer(n, otherN) {
    var box = $("ad-add");
    if (!box) return;
    var q = f.q || "";
    var show = n === 0 && !otherN && q.length >= 2;
    box.hidden = !show;
    if (!show) { box.innerHTML = ""; return; }
    box.innerHTML = "<p><b>" + esc(q) + '</b> is not listed. <button type="button" class="word" data-add="1" aria-label="Add it, ' + esc(q) + '">Add it</button></p>';
  }
  function addForm(q, issuer) {
    var picked = keys(f.colleges), college = picked.length === 1 ? D.colleges[Number(picked[0])][0] : "";
    return '<h2 id="pn-add">Add a credential</h2>'
      + '<p class="lines">The team checks it before it shows here. Each college’s faculty decide on CPL.</p>'
      + '<form id="pn-add-form" class="ask-form">'
      + '<label for="pn-add-name">Credential</label><input id="pn-add-name" name="name" type="text" required minlength="2" maxlength="200" value="' + esc(q || "") + '">'
      + '<label for="pn-add-issuer">Issuer</label><input id="pn-add-issuer" name="issuer" type="text" required minlength="2" maxlength="160" autocomplete="off" value="' + esc(issuer || "") + '">'
      + '<fieldset class="add-kind"><legend>Type</legend>' + KINDS.map(function (k, i) {
        return '<label><input type="radio" name="kind" value="' + k[0] + '"' + (i === 1 ? " checked" : "") + "> " + k[1] + "</label>"; }).join("") + "</fieldset>"
      + '<label for="pn-add-link">Link <span class="opt">(issuer’s page, license lookup or badge)</span></label><input id="pn-add-link" name="link" type="url" required maxlength="500" placeholder="https://">'
      + '<label for="pn-add-college">Your college <span class="opt">(optional)</span></label><input id="pn-add-college" name="college" type="text" maxlength="120" autocomplete="organization" value="' + esc(college) + '">'
      + '<label for="pn-add-email">Email <span class="opt">(optional; for the Initiative’s records, never shown, no reply)</span></label><input id="pn-add-email" name="email" type="email" maxlength="200" autocomplete="email">'
      + '<div class="ask-row"><button type="submit" class="word">Add it</button></div>'
      + '</form><p class="lines" id="pn-add-msg" aria-live="polite"></p>';
  }
  function openAdd(q, issuer) {
    var p = $("ad-panel");
    if (state.link && state.link.on !== "add") unlink();
    state.open = null; state.sel = null;
    $("pn-kicker").textContent = "Credential";
    $("pn-body").innerHTML = addForm(q, issuer);
    p.classList.add("open"); p.setAttribute("aria-hidden", "false"); document.body.classList.add("panel-open");
    p.scrollTop = 0;
    if (state.link && framed() && !document.hasFocus()) return;
    var first = $("pn-add-issuer"); if (first && q) first.focus(); else { var nm = $("pn-add-name"); if (nm) nm.focus(); }
  }
  function val(form, name) { var x = form.querySelector("[name=" + name + "]"); return x ? String(x.value || "").trim() : ""; }
  function sendAdd(form) {
    var msg = $("pn-add-msg"), btn = form.querySelector("button[type=submit]");
    var kindEl = form.querySelector("[name=kind]:checked");
    var body = { p_name: val(form, "name"), p_issuer: val(form, "issuer"), p_kind: kindEl ? kindEl.value : "", p_link: val(form, "link"),
      p_college: val(form, "college") || null, p_email: val(form, "email") || null, p_note: null };
    var wrong = body.p_name.length < 2 ? "Name the credential." : body.p_issuer.length < 2 ? "Name the issuer."
      : !/^https?:\/\/\S+$/i.test(body.p_link) ? "Give a link that starts with https://." : !body.p_kind ? "Pick a type." : "";
    if (wrong) { if (msg) msg.textContent = wrong; return; }
    if (btn) btn.disabled = true;
    if (msg) msg.textContent = "Sending\u2026";
    var hdr = { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON };
    return fetch(ADD_URL, { method: "POST", headers: hdr, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (added) {
        form.hidden = true;
        if (added === false) {
          // Already waiting or already in: the visitor's word counts as a request to prioritize it instead.
          return fetch(ASK_URL, { method: "POST", headers: hdr, body: JSON.stringify({ p_credential: body.p_name, p_issuer: body.p_issuer, p_college: body.p_college,
            p_email: body.p_email, p_note: null, p_source: "catalog" }) }).catch(function () { return null; }).then(function () {
            if (msg) msg.textContent = "It was already added, so yours counts as a request for review. It shows here once the team checks it.";
          });
        }
        if (msg) msg.textContent = "Received. It shows here once the team checks it.";
      })
      .catch(function (e) {
        if (btn) btn.disabled = false;
        if (msg) msg.textContent = dayFull(e) ? "Today's additions are full. Send it again tomorrow." : "Not sent. Try again.";
      });
  }
  // Verified submissions join the Catalog as Not yet evaluated, with their asks counted. One already held is skipped.
  function loadVerified() {
    return fetch(VERIFIED_URL, { method: "POST", cache: "no-cache", headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON }, body: "{}" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) return;
        var held = {};
        R.forEach(function (c) { held[String(c.t || "").toLowerCase()] = true; });
        var add = [];
        rows.forEach(function (x) {
          var key = String(x && x.name || "").toLowerCase();
          if (!key || held[key]) return;
          held[key] = true;
          add.push({ t: x.name, i: x.issuer || "", k: x.kind || null, s: null, src: ["public"], u: /^https?:\/\//i.test(x.link || "") ? x.link : null });
          if (Number(x.asks) > (state.asks[key] || 0)) state.asks[key] = Number(x.asks);
        });
        if (add.length) addMore({ harvested: add });
      })
      .catch(function () { /* the page stands without them */ });
  }

  function addMore(more) {
    (more.harvested || []).forEach(function (h) { h.std = h.ms === "inmap" ? "inmap" : "harvested"; h.a = []; h.c = []; h.m = []; h.y = []; R.push(h); });
    (more.held || []).forEach(function (h) { h.std = "held"; h.a = []; h.c = []; h.m = []; h.y = []; R.push(h); });
    R.forEach(function (c, i) { c._i = i; });
    state.order = fieldOrder(D, R);
    pickers.sector = null; delete pickers.sector;
    state.hasHarvested = R.some(function (c) { return c.std === "harvested"; });
    buildPickers();
    redraw(false);
  }

  function init(data) {
    D = data;
    R = D.credentials.slice();
    R.forEach(function (c, i) { c.std = "awarded"; c._i = i; });
    state.order = fieldOrder(D, R);
    buildPickers();
    var asked = null, named = null, by = null, course = null;
    try { var given = new URLSearchParams(location.search); asked = given.get("college"); named = given.get("credential"); by = given.get("issuer"); course = given.get("course"); if (given.get("review")) state.given = { review: given.get("review"), met: given.get("met"), units: given.get("units") }; } catch (e) { asked = null; }
    if (asked) D.colleges.forEach(function (c, i) { if (c[0] === asked) f.colleges[i] = true; });
    if (named && named.trim()) state.link = { t: named.trim().slice(0, 200), i: (by || "").trim().slice(0, 160), c: (course || "").trim().slice(0, 40), on: null, top: 0 };
    if (D.written_at) $("ad-asof").textContent = "updated " + new Date(D.written_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    wire();
    redrawPickers();
    redraw(true);
    openLinked(1);
    var both = false;
    fetch(MORE_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (more) { addMore(more); both = true; openLinked(2); })
      .catch(function () { /* the page stands on the settled credentials alone */ })
      .then(function () { if (D.counts && D.counts.cplai) loadAI(); return loadVerified(); })
      .then(function () { openLinked(both ? 3 : 1); });
    loadAsks();
    if (window.CPL_REVIEW) {
      window.CPL_REVIEW.changed = address;
      window.CPL_REVIEW.load().then(function (d) {
        var r = (D.review || [])[state.rev];
        if (d && r && state.given) window.CPL_REVIEW.restore(r.k, state.given);
        state.given = null;
        if (d) { drawReview(); drawMatch(); }
      });
    }
  }

  window.CPL_ADOPT = { scope: scope, stdOf: stdOf, match: match, rows: rows, cols: cols, csvList: csvList, csvMatrix: csvMatrix, mapUrl: mapUrl,
    groupKey: groupKey, fieldOrder: fieldOrder, reviewRows: reviewRows, reviewCard: reviewCard, STD: STD, ASK: ASK, asked: asked,
    adoptable: adoptable, aiCourses: aiCourses, openAdd: openAdd, _hero: function () { return hero; } };

  if (typeof document === "undefined" || !document.getElementById("ad-list")) return;
  fetch(DATA_URL, { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch(function () { $("ad-state").textContent = "Credentials not loaded. Reload the page."; });
})();
