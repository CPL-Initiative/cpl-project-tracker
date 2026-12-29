// commons_list.js — the Catalog Commons' List view, one engine for every common reference.
//
// Sam, 2026-11-01, after the first List, the Exhibits tab's (S540-S542): "This new list view is so helpful that I want
// one now for each of our Catalog Commons groups." And the Commons' standing ask (2026-10-18): "as we make changes to
// one, keep the other related dashes aligned." So the List lives here once, and each tab hands it a spec: its rows, its
// columns, its filters and its drawers. A change to the List is a change to every List.
//
// Four pages draw it: the Courses List (coci_lookup.js), the Programs List (program_requirements.js), the Library
// (library.js) and CPL Pathways' two lists (cpl_pathways.js). The Exhibits, CR and Subjects Lists are College
// Collections' lists now. Editing in the table, find and replace, the flag, the AI sort's groups, the suggestion and the
// visit's changed set left with them (S880): an exhibit's title is edited, or replaced across titles, in a round there
// (#commons/lists/exhibits/job/title/<title>, #commons/lists/exhibits/job/replace).
//
// What the engine draws: a finder and filter words; every row in small type, sortable on any column (Shift and press
// adds a level), a filter box under each header, resizable columns (drag, or the arrow keys on a header's edge), Wrap
// text, a select box per row, a drawer under a row when a cell is pressed, and Download as a spreadsheet. The engine
// itself saves nothing; a save is the tab's own, in its panel.
//
// The spec (every hook optional unless marked):
//   state()            REQUIRED. The view's state object, kept by the tab (so a new visit can drop it).
//   rows()             REQUIRED. Every row, unfiltered.
//   cols()             REQUIRED. [{ h, w (percent), n (numeric), v(r), suffix }]; the first column is the title.
//                      Columns are found by name, never by position (S541).
//   key(r)             The row's key (default r.ut). title(r): the title shown (default the first column's value).
//   render()           REQUIRED. The tab's own repaint.
//   prefix             Class and id prefix (default "cl-"). A page may still hand frPrefix too; nothing reads it.
//   noun               { many: "credentials", region, keyHeader, file, placeholder, findLabel }.
//   keyOut(r)          The key in a reader's words, for the spreadsheet's first column (default the key itself). A
//                      noun whose keyHeader is "" leaves that column out: the title already says it.
//   head(wrap, api)    Draws above the finder; return false to stop (still loading, or an error).
//   filters            [[id, label]]; filterPass(r, L) says whether a row stays; onFilter(id, api) may return a promise.
//   filterGroups       [{ label, ids }] (optional): the filter words drawn in named groups, in each group's order.
//   hay(r)             The words the finder searches.
//   titleSubs(r, L)    Nodes after a row's title (the Library's tag, kind and keywords).
//   drawer(r, name, h) fills a cell's drawer; h = { line, list, box, word, el, filterBy, colIndex, L, LIMIT }.
//   bands              { key(r), by, label, on, none, order(key, members), name(key, members), facts(key, members),
//                      acts(key, members, h), select(key, members), after(key, members, h) }: select puts a box on the
//                      band that ticks its rows' select boxes; after returns a node drawn full width after the band's
//                      last shown row (h adds sel(r) and redraw). Otherwise: the List norms' groupOf(r), bands by a
//                      value the row carries itself, read only (the Courses List bands its local courses by M-ID, the
//                      common course). A key two or more rows share gets a band over its run, with its name, its facts
//                      and the spec's words (h = { el, word, fmt }); a row whose key no other row shares, or with none,
//                      sits under none (default "Not in a group"). Keys run A to Z (on order(key, members) where the
//                      spec hands one: the text the band sorts by, when the key is an internal one), rows without one
//                      last; inside a band the rows keep the sort, so a header press sorts within the bands. The word
//                      label (default "Bands") turns them off and on; on: false starts them off. Members count every
//                      row, filtered or not.
//   cols()[i].cell(r, el): the nodes a cell shows in place of its text (the Courses List's identity chips); v(r) still
//                      sorts, filters and names the cell to a screen reader.
//   cols()[i].sortBy(r): a number the column sorts by where that differs from v(r), which still shows, filters and
//                      downloads; the column then sorts as a number whatever v(r) is (the Courses List's Closest M-ID
//                      shows and downloads words, and sorts by the exhibits the M-ID would unlock).
//   cols()[i].firstDir: -1 where a column's first press sorts high to low (a date column: newest first, the Library's
//                      Last edited, Sam, 2026-12-14); left out, a first press sorts low to high.
//   cols()[i].sortWords: { asc: "...", desc: "..." }, optional, quiet lists only: the words under a sorted column in
//                      place of "Sorted ascending" or "Sorted descending" (the Library's Last edited reads "newest
//                      first", mock 2 note 1); aria-sort and the screen-reader words stay as they are.
//   sortFor(L)         The sort levels the List opens on for its state (the Courses List's Needs an M-ID pile opens on
//                      the exhibits each closest M-ID would unlock), until a person presses a header or Clear the sort;
//                      their choice then holds for the visit. Null or [] keeps L.sort.
//   findWords          true: the finder keeps a row holding every word typed, in any order ("american river engl"),
//                      not only the phrase. hayFolded: true when hay(r) is already folded (listFold), so it is not again.
//   fixedRows          true when rows() hands back the same rows all visit (a read-only List) and filterPass reads only
//                      L.f: the engine sorts once per sort, keys each column once, bands once and folds each row's finder
//                      words once, so a keystroke only filters, and a finder that only grew filters what it kept. A List
//                      whose rows change in place (a save in the panel) leaves it out.
//   findDelay          milliseconds the finder waits after the last keystroke before it filters (the Courses List: 160,
//                      the delay COCI Lookup's own finder had); left out, every keystroke filters.
//   counts             Each filter word carries its count (the List norms: "each with its count"): the rows its filter
//                      keeps over every row, the finder and the column boxes aside. Left out, the engine counts every
//                      filter by its own pass. counts() -> { id: n } hands the tab's own, from a build that already
//                      counted them (Program Requirements, Courses); an id it leaves out or nulls shows no count, and the
//                      engine still counts "selected", its own. counts: false shows none.
//   panel              { label(r) -> the bar's words, body(r, h) -> nodes }: a side panel for one row (Sam, 2026-11-03:
//                      "build the side panel into the Exhibits List", after SkyView's course outline). Pressing a row's
//                      title opens it beside the table, in place of the title's drawer; another title swaps it, and Close
//                      or Escape shuts it and returns focus to the row. h = { el, word, fmt, stamp, close } and the
//                      panel's shared parts, so every List's panel reads alike (the List norms: one renderer):
//                      h.title(text), h.meta(parts) (one line of what the row is, parts joined by a middle dot),
//                      h.heading(text), h.table(o) (a sortable table of the row's members: o = { id, label, cols:
//                      [[key, header, numeric, fixed]] (fixed: a column of controls, its header no sort), rows,
//                      cell(row, key) -> text or node, note, sort: { col, dir } to open on a column other than the
//                      first, A to Z }; its sort lasts the visit in L.pnSort[id]), h.fold(id, summary, kids) (a fold
//                      that stays open or shut as the reader left it, L.pnFold[id]) and h.open(key) (show another
//                      row's panel). L.panel holds the open row's key. panel.below draws it as a bottom bar under the
//                      List; panel.tabs(r) -> [[id, label]] and panel.tab(r, id, h) give it tabs (the first is body).
//   trail              { home: [[words, href]], name }: the panel's trail (Sam's Commons rulings, 2026-11-08, #2921;
//                      COBIx's filter contract): above the panel's bar, home's links, then the List's name, then the open
//                      filter's word when one is on, then the row, separated by " / ". The List's word (or the filter's,
//                      when one is on) is the underlined return: it closes the panel and leaves the filter, the finder and
//                      the row's place as they were. The row's crumb is the current page and no control.
// The line (api.line, the List norms' norm 1; Sam, 2026-11-03: "incorporating the list view below the action/metric cards
// and make that top level collapsible while keeping the one-line action/metric links like we do elsewhere"): one line of
// the reference's Commons row over its List, each count a control where the tab says where it opens, and the word that
// folds the tab's cards for the visit. o = { row, error, folded, onToggle(), control(open, text, liCls, wCls) -> node or null,
// foldId, top }. CPL_COMMONS_LIST.readCommons(fresh) reads kb/status/commons.json once a visit for every List, and
// lineItems(row) turns a row into the line's counts: the pair's count with "of N" and its words up to the first
// parenthesis, semicolon or colon, the confirmed count, then each known issue.
//   open(r)            The title's press runs open(r) in place of a drawer or panel: the row's own view opens (CPL
//                      Pathways: a program opens its pathway at full width, Sam's call 2 of 2026-11-06). openLabel: the
//                      words after the title for a screen reader (default "open it"). With no drawer hook, the other
//                      cells are plain text.
//   uncounted(id)      true while a filter's data is unread (the Courses List's jobs before their file): its word shows
//                      no count, never a 0 a reader takes for empty (S343).
//   quiet, noSelect, plainTitle, filterSelect: the Library's quieter List (Sam's approved mock, 2026-12-02). quiet
//                      draws the count alone over the table (no sort line or tool words), no filter box under each
//                      header, and an up or down arrow on the sorted column; noSelect drops the select box per row;
//                      plainTitle makes the title bold text and every cell plain (the row's words from titleSubs act);
//                      filterSelect ({ label }) draws the filter words as one labelled select.
// The engine owns one filter id whatever the spec: "selected", the rows ticked this visit. The filter words refresh with
// the table, so a tick or a save moves their counts.
//
// The sort: the rows are filtered first, then sorted on ranks (each level's distinct values sorted once with
// localeCompare, so a comparison is two numbers), the same order comparing the values pairwise gave (S542: on the
// 141,738-row Courses List a sort on a column already ranked measured 70 ms in Chromium).
//
// jsdom guard: tests/commons_list_engine.test.js (the List's own rules, on the Programs List), commons_list_counts and
// commons_list_headers, program_requirements_list and tests/coci_list.test.js (the bands, the cell hook, the finder's
// words, fixedRows).
(function () {
  "use strict";
  var LIST_LIMIT = 400, LIST_MIN_W = 48, LIST_STEP = 24, MIN_PX_PER_W = 12;

  function create(S) {
    var P = S.prefix || "cl-";
    var CL = { w: "cl-w", muted: "cl-muted", small: "cl-small", note: "cl-note", search: "cl-search",
      on: "cl-on", vh: "cl-vh", empty: "cl-empty" };
    var N = Object.assign({ many: "rows", region: "Every row, A to Z", keyHeader: "Key", file: "list",
      placeholder: "Find", findLabel: "Find in the list" }, S.noun || {});
    // noSelect: no select box per row (the Library, Sam's mock of 2026-12-02). NBOX: the columns before the title's.
    var SEL = !S.noSelect, NBOX = SEL ? 1 : 0;

    function el(tag, attrs, kids) {
      var e = document.createElement(tag);
      if (attrs) for (var k in attrs) {
        if (attrs[k] == null || attrs[k] === false) continue;
        if (k === "text") e.textContent = attrs[k];
        else if (k === "cls") e.className = attrs[k];
        else e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
      }
      (kids || []).forEach(function (c) {
        if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
      return e;
    }
    function word(text, onClick, attrs) {
      var b = el("button", Object.assign({ type: "button", cls: CL.w }, attrs || {}), [text]);
      b.addEventListener("click", onClick);
      return b;
    }
    function fmt(n) { return n == null ? "" : Number(n).toLocaleString("en-US"); }
    function stamp(v) {
      var m = /^(\d{4}-\d\d-\d\d)T(\d\d:\d\d)/.exec(v || "");
      return m ? m[1] + " " + m[2] + "Z" : (v || "");
    }
    function render() { S.render(); }
    function K(r) { return S.key ? S.key(r) : r.ut; }
    function listCols() { return S.cols(); }
    function listTitle(r) { return S.title ? S.title(r) : String(listCols()[0].v(r) == null ? "" : listCols()[0].v(r)); }
    function span() { return listCols().length + NBOX; }

    var DEFAULTS = { q: "", f: "", limit: LIST_LIMIT, note: "", sort: [{ col: 0, dir: 1 }], cf: {}, wrap: false,
      widths: null, sel: {}, open: null };
    function listState() {
      var L = S.state();
      for (var k in DEFAULTS) if (L[k] === undefined) L[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
      // A tab that resets the page with a null limit gets the first page, never an empty table (slice(0, null) is []).
      if (!(L.limit > 0)) L.limit = LIST_LIMIT;
      return L;
    }
    function listColIndex(h) {
      var C = listCols();
      for (var i = 0; i < C.length; i++) if (C[i].h === h) return i;
      return 0;
    }
    /* Case and accents aside, so "canada" finds Cañada College. */
    function listFold(s) {
      s = String(s == null ? "" : s);
      if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return s.toLowerCase();
    }
    /* localeCompare with no locale: the order every List had. V8 takes a fast path here that a bound Intl.Collator
       compare does not (measured on 82,577 course titles: 54 ms against 151). */
    function cmpText(a, b) { return a.localeCompare(b); }
    var NONE = 0x7fffffff;
    /* Each value's place among the values, sorted once: equal under the collation share a place. With blankLast, a
       blank is -1, which the comparison sends last in either direction. Typed arrays: a plain new Array(n) past
       100,000 slots is a slow dictionary in V8, and the Courses List sorts 141,738 rows. */
    function textRanks(vals, blankLast) {
      var n = vals.length, at = new Map(), uniq = [], i, out = new Int32Array(n);
      for (i = 0; i < n; i++) if (!(blankLast && !vals[i]) && !at.has(vals[i])) { at.set(vals[i], 0); uniq.push(vals[i]); }
      uniq.sort(cmpText);
      for (var j = 0, rank = 0; j < uniq.length; j++) { if (j && cmpText(uniq[j - 1], uniq[j]) !== 0) rank++; at.set(uniq[j], rank); }
      for (i = 0; i < n; i++) out[i] = blankLast && !vals[i] ? -1 : at.get(vals[i]);
      return out;
    }
    /* A column's sort key for each row: ranks for text, a number and a null mark for a numeric column. A fixed List
       keeps each column's keys for the visit, so a second sort on it (the other direction, a Shift level) skips this. */
    var keyMemo = null;
    function colKeys(rows, ci, isTitle) {
      var memo = S.fixedRows ? (keyMemo && keyMemo.all === rows && keyMemo.n === rows.length ? keyMemo : (keyMemo = { all: rows, n: rows.length, k: {} })) : null;
      var id = isTitle ? "title" : String(ci);
      if (memo && memo.k[id]) return memo.k[id];
      var n = rows.length, i, out, sc = isTitle ? null : (listCols()[ci] || listCols()[0]);
      if (sc && (sc.n || sc.sortBy)) {
        var nul = new Uint8Array(n), num = new Float64Array(n);
        for (i = 0; i < n; i++) { var x = sc.sortBy ? sc.sortBy(rows[i]) : sc.v(rows[i]); if (x == null) nul[i] = 1; else num[i] = +x || 0; }
        out = { n: true, nul: nul, num: num };
      } else {
        var vals = [];
        for (i = 0; i < n; i++) vals.push(isTitle ? listTitle(rows[i]).toLowerCase() : String(sc.v(rows[i]) || "").toLowerCase());
        out = { n: false, rank: textRanks(vals, !isTitle) };
      }
      if (memo) memo.k[id] = out;
      return out;
    }
    // Custom sort (Sam, 2026-11-01: "first by title then by issuer or vice versa ... like Excel Custom sort"): the
    // levels apply in order; a press on a header sorts by it alone, Shift and a press adds it as the next level. Blanks
    // and empty numbers run last either way; the title breaks a tie, then the order the spec gave.
    function sortRows(rows, levels, bi) {
      var n = rows.length, i;
      var lv = levels.map(function (x) { var k = colKeys(rows, x.col, false); return { n: k.n, dir: x.dir, nul: k.nul, num: k.num, rank: k.rank }; });
      var tr = colKeys(rows, 0, true).rank, gr = null, nl = lv.length;
      if (bi) { gr = new Int32Array(n); for (i = 0; i < n; i++) { var g = bi.rank.get(bandKey(rows[i])); gr[i] = g == null ? NONE : g; } }
      var idx = [];
      for (i = 0; i < n; i++) idx.push(i);
      idx.sort(function (a, b) {
        if (gr && gr[a] !== gr[b]) return gr[a] < gr[b] ? -1 : 1;
        for (var l = 0; l < nl; l++) {
          var L1 = lv[l], c;
          if (L1.n) {
            if (L1.nul[a] !== L1.nul[b]) return L1.nul[a] ? 1 : -1;
            c = L1.dir * (L1.num[a] - L1.num[b]);
          } else {
            var x = L1.rank[a], y = L1.rank[b];
            if (x !== y && (x < 0 || y < 0)) return x < 0 ? 1 : -1;
            c = L1.dir * (x - y);
          }
          if (c) return c;
        }
        return tr[a] - tr[b] || a - b;
      });
      var out = [];
      for (i = 0; i < n; i++) out.push(rows[idx[i]]);
      return out;
    }
    /* Bands by a value the row carries (spec.bands): every key's members across all rows, and the keys' order. */
    function bandsOn() {
      var L = listState();
      if (!S.bands) return false;
      if (L.bands === undefined) L.bands = S.bands.on !== false;
      return !!L.bands;
    }
    function bandKey(r) { return String(S.bands.key(r) || ""); }
    var bandMemo = null;
    function bandIndex() {
      var all = S.rows() || [];
      if (S.fixedRows && bandMemo && bandMemo.all === all && bandMemo.n === all.length) return bandMemo;
      var members = new Map(), keys = [];
      all.forEach(function (r) {
        var k = bandKey(r);
        if (!k) return;
        var m = members.get(k);
        if (!m) { members.set(k, m = []); keys.push(k); }
        m.push(r);
      });
      // Bands run A to Z on spec.bands.order, else on the key; two keys that read alike
      // still take two places, so their rows never interleave into alternating bands.
      var B = S.bands, ord = keys.map(function (k) { return String((B.order && B.order(k, members.get(k))) || k).toLowerCase(); });
      var idx = keys.map(function (k, i) { return i; }).sort(function (a, b) {
        return cmpText(ord[a], ord[b]) || (keys[a] < keys[b] ? -1 : keys[a] > keys[b] ? 1 : 0);
      });
      var rank = new Map();
      idx.forEach(function (i, at) { rank.set(keys[i], at); });
      bandMemo = { all: all, n: all.length, members: members, rank: rank };
      return bandMemo;
    }
    var sortMemo = null, hayMemo = null, narrowMemo = null, findTimer = null;
    /* The filter word's own test, the finder and the column boxes aside: the engine's one id, then the spec's pass. */
    function filterOk(r, L) {
      if (L.f === "selected" && !L.sel[K(r)]) return false;
      return !S.filterPass || S.filterPass(r, L);
    }
    /* Each filter's count over every row: the tab's where it hands them, the engine's own pass otherwise. */
    function listFilterCounts() {
      var out = {};
      if (S.counts === false || !S.filters || !S.filters.length) return out;
      var L = listState(), all = S.rows() || [], given = typeof S.counts === "function" ? (S.counts() || {}) : null, was = L.f;
      try {
        S.filters.forEach(function (f) {
          var id = f[0];
          if (S.uncounted && S.uncounted(id)) return;
          if (given && id !== "selected") { if (given[id] != null) out[id] = given[id]; return; }
          L.f = id;
          for (var i = 0, n = 0; i < all.length; i++) if (filterOk(all[i], L)) n++;
          out[id] = n;
        });
      } finally { L.f = was; }
      return out;
    }
    function listFilterBar() {
      var L = listState(), n = listFilterCounts();
      // filterSelect: the filter words as one labelled select (the Library's quieter top, Sam's mock of 2026-12-02).
      if (S.filterSelect) {
        var sid = P + "fsel", sel = el("select", { id: sid, cls: P + "in" });
        S.filters.forEach(function (f) {
          var o = el("option", { value: f[0], text: f[1] + (n[f[0]] != null ? " (" + fmt(n[f[0]]) + ")" : "") });
          if (f[0] === L.f) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener("change", function () {
          L.f = sel.value; L.limit = LIST_LIMIT;
          var p = S.onFilter ? S.onFilter(L.f, api) : null;
          var again = function () { render(); var x = document.getElementById(sid); if (x) x.focus(); };
          if (p && p.then) p.then(again, again); else again();
        });
        return el("div", { cls: P + "filters " + P + "fselwrap", id: P + "filters" }, [el("label", { "for": sid, text: S.filterSelect.label || "Filter" }), sel]);
      }
      var fl = el("div", { cls: P + "filters", id: P + "filters", role: "group", "aria-label": "Show" });
      // The address names this filter and it is the one shown: the arrival landed (the click-through test reads it).
      var arr0 = arrivalFilter();
      if (arr0 && arr0.f === L.f) fl.setAttribute("data-arrived", arr0.f);
      var one = function (f, into) {
        var label = f[1] + (n[f[0]] != null ? " (" + fmt(n[f[0]]) + ")" : "");
        if (f[0] === L.f) into.appendChild(el("span", { cls: CL.on, "aria-current": "true", text: label }));
        else into.appendChild(word(label, function () {
          L.f = f[0]; L.limit = LIST_LIMIT;
          var p = S.onFilter ? S.onFilter(f[0], api) : null;
          if (p && p.then) p.then(render, render); else render();
        }));
      };
      // filterGroups: the words in named groups, each on its own line and in the order the group gives (Sam,
      // 2026-11-09, on the Courses List: "put them in order of priority for me to act on ... categorize the ones that
      // need action and the others that are just convenient filters"). A word no group names follows, ungrouped.
      if (S.filterGroups && S.filterGroups.length) {
        var seen = {};
        S.filterGroups.forEach(function (g) {
          var box = el("span", { cls: P + "fgroup", role: "group", "aria-label": g.label });
          box.appendChild(el("span", { cls: P + "fglabel", text: g.label }));
          (g.ids || []).forEach(function (id) {
            var f = S.filters.filter(function (x) { return x[0] === id; })[0];
            if (f && !seen[id]) { seen[id] = true; one(f, box); }
          });
          if (box.childNodes.length > 1) fl.appendChild(box);
        });
        S.filters.forEach(function (f) { if (!seen[f[0]]) one(f, fl); });
      } else S.filters.forEach(function (f) { one(f, fl); });
      // The unit each count is in, said once beside the counts (#3510 B2): the Courses List counts local courses while
      // the Commons counts common courses, so the same label can read 42,787 here and 12,540 there.
      if (S.filterUnit) fl.appendChild(el("span", { cls: CL.small + " " + P + "funit", "data-unit": "", text: typeof S.filterUnit === "function" ? S.filterUnit() : S.filterUnit }));
      return fl;
    }
    /* The sort in force: the spec's opening order for this state (sortFor) until a person picks one (L.sortMine). */
    function sortLevels(L) {
      var d = !L.sortMine && S.sortFor ? S.sortFor(L) : null;
      return d && d.length ? d : L.sort.length ? L.sort : [{ col: 0, dir: 1 }];
    }
    function listRows() {
      var L = listState(), q = listFold(L.q.trim());
      var levels = sortLevels(L);
      var bi = bandsOn() ? bandIndex() : null;
      var all = S.rows() || [], cols = listCols(), cfs = [];
      for (var k in L.cf) {
        var want = String(L.cf[k] || "").trim().toLowerCase();
        if (want) cfs.push([cols[+k], want]);
      }
      var words = q && S.findWords ? q.split(/\s+/).filter(Boolean) : null;
      if (S.fixedRows && (!hayMemo || hayMemo.all !== all || hayMemo.n !== all.length)) hayMemo = { all: all, n: all.length, m: new Map() };
      function hayOf(r) {
        if (S.hayFolded) return S.hay(r);
        var h;
        if (hayMemo && (h = hayMemo.m.get(r)) !== undefined) return h;
        h = listFold(S.hay ? S.hay(r) : cols.map(function (c) { return c.v(r); }).join(" "));
        if (hayMemo) hayMemo.m.set(r, h);
        return h;
      }
      function keep(r) {
        if (!filterOk(r, L)) return false;
        for (var i = 0; i < cfs.length; i++) if (String(cfs[i][0].v(r)).toLowerCase().indexOf(cfs[i][1]) === -1) return false;
        if (!q) return true;
        var h = hayOf(r);
        if (!words) return h.indexOf(q) !== -1;
        for (var w = 0; w < words.length; w++) if (h.indexOf(words[w]) === -1) return false;
        return true;
      }
      // A fixed List sorts every row once per sort and keeps the order, so a keystroke walks it and only filters;
      // any other List filters first and sorts what is left. Both give the same order.
      if (S.fixedRows) {
        var sig = JSON.stringify(levels) + (bi ? "|bands" : "");
        if (!sortMemo || sortMemo.all !== all || sortMemo.n !== all.length || sortMemo.sig !== sig) sortMemo = { all: all, n: all.length, sig: sig, rows: sortRows(all, levels, bi) };
        // Typing on: a finder that only grew keeps a subset of what it kept, so it filters that (every other filter
        // the same).
        var base = sig + "|" + L.f + "|" + JSON.stringify(L.cf) + "|" + (L.f === "selected" ? Object.keys(L.sel).join("\u0001") : ""),
          pool = sortMemo.rows, N0 = narrowMemo;
        if (N0 && N0.from === sortMemo.rows && N0.base === base && N0.q && q.indexOf(N0.q) === 0) pool = N0.rows;
        var kept = pool.filter(keep);
        narrowMemo = { from: sortMemo.rows, base: base, q: q, rows: kept };
        return kept;
      }
      return sortRows(all.filter(keep), levels, bi);
    }

    function renderList(wrap) {
      var L = listState();
      ensureListCss();
      if (S.head && S.head(wrap, api) === false) return;
      var bar = el("div", { cls: P + "bar" });
      var q = el("input", { cls: CL.search + " " + P + "q", id: P + "find", type: "search", autocomplete: "off",
        placeholder: N.placeholder, "aria-label": N.findLabel });
      q.value = L.q;
      q.addEventListener("input", function () {
        L.q = q.value; L.limit = LIST_LIMIT;
        if (!S.findDelay) { redrawList(); return; }
        clearTimeout(findTimer); findTimer = setTimeout(redrawList, S.findDelay);
      });
      bar.appendChild(q);
      if (S.filters && S.filters.length) bar.appendChild(listFilterBar());
      wrap.appendChild(bar);
      // The arrival's filter in view: once per address, after the page has drawn, the selected filter word scrolls into
      // view and takes focus' place in the reading order (it is not focused, so a screen reader is not moved).
      var arr = arrivalFilter();
      if (arr && arr.key !== arrivedAt && L.f === arr.f && S.filters && S.filters.length) {
        arrivedAt = arr.key;
        setTimeout(function () {
          var fl = document.getElementById(P + "filters"), cur = fl && (fl.querySelector("[aria-current]") || fl);
          if (cur && typeof cur.scrollIntoView === "function") cur.scrollIntoView({ block: "center" });
        }, 0);
      }
      if (L.note) wrap.appendChild(el("p", { cls: CL.note, role: "status", text: L.note }));
      wrap.appendChild(el("div", { id: P + "host" }, [listTable()]));
      listSyncGrips();
    }
    function redrawList() {
      var host = document.getElementById(P + "host");
      if (!host) { render(); return; }
      while (host.firstChild) host.removeChild(host.firstChild);
      host.appendChild(listTable());
      // The filter words' counts follow the table (a save or a tick moves them); focus is in the table here.
      var fl = document.getElementById(P + "filters");
      if (fl && S.filters && S.filters.length && !fl.contains(document.activeElement)) fl.parentNode.replaceChild(listFilterBar(), fl);
      listSyncGrips();
    }
    /* A redraw asked for from outside (a save in the panel) leaves the list where the reader had it (Sam, 2026-11-09,
       issue 2995: "the list view shifts focus to the top row every time you take action in the sidebar"). A fresh
       table opens at its top, so the scroll is put back; a current row that the redraw moved out of sight is brought in. */
    function redrawKeep() {
      var y = listScrollTop();
      redrawList();
      listScrollTop(y);
      var w = document.querySelector("." + P + "wrap"), cur = w && w.querySelector("tr." + P + "cur");
      if (cur && w.clientHeight && (cur.offsetTop < w.scrollTop || cur.offsetTop + cur.offsetHeight > w.scrollTop + w.clientHeight) &&
        typeof cur.scrollIntoView === "function") cur.scrollIntoView({ block: "nearest" });
    }
    function listTable() {
      var L = listState(), rows = listRows(), shown = rows.slice(0, L.limit);
      var C = listCols(), boxW = 32 * NBOX;
      // The full width with a sideways scroll when needed (Sam, 2026-11-01: "for exhibit and all other list views,
      // adjust table and tab to full screen width and allow for a horizontal scroll bar when needed"). The columns share
      // what the select box leaves; and the table never narrows below MIN_PX_PER_W pixels per unit of width, so a narrower
      // window scrolls the table inside its own box and the columns stay readable.
      var sumW = C.reduce(function (a, c) { return a + c.w; }, 0) || 1;
      var share = (100 - 3 * NBOX) / sumW;
      var minPx = Math.round(sumW * MIN_PX_PER_W) + boxW;
      var cols = el("colgroup", null, (SEL ? [el("col", { style: "width:32px" })] : []).concat(C.map(function (c, i) {
        return el("col", { style: "width:" + (L.widths ? L.widths[i] + "px" : (Math.round(c.w * share * 100) / 100) + "%") }); })));
      var allBox = el("input", { type: "checkbox", id: P + "selall", "aria-label": "Select every row shown" });
      allBox.checked = shown.length > 0 && shown.every(function (r) { return L.sel[K(r)]; });
      allBox.addEventListener("change", function () {
        shown.forEach(function (r) { if (allBox.checked) L.sel[K(r)] = true; else delete L.sel[K(r)]; });
        redrawList(); var b = document.getElementById(P + "selall"); if (b) b.focus();
      });
      var headRow = el("tr", null, (SEL ? [el("th", { scope: "col", cls: P + "box" }, [allBox])] : []).concat(C.map(function (c, i) {
        var lvs = sortLevels(L), lvIdx = -1; lvs.forEach(function (x, k) { if (x.col === i) lvIdx = k; });
        var on = lvIdx > -1, up = on && lvs[lvIdx].dir > 0;
        var sortWords = !on ? "" : (lvs.length > 1 ? " (" + (lvIdx + 1) + ")" : "") + ((c.n || c.sortBy) ? (up ? ", low to high" : ", high to low") : (up ? ", A to Z" : ", Z to A"));
        // quiet (the Team Library, Sam's mock of 2026-12-11): the header is an underlined word with no arrow; the sorted
        // column says "Sorted ascending" or "Sorted descending" under it, and a screen reader hears what a press does.
        var dirWord = up ? "ascending" : "descending";
        var b = el("button", S.quiet ? { type: "button", cls: P + "sort" } : { type: "button", cls: P + "sort", title: "Press to sort by this column; Shift and press to sort within the sort already set" },
          S.quiet ? [c.h, el("span", { cls: CL.vh, text: ", sort " + (on ? (up ? "descending" : "ascending") : (c.firstDir < 0 ? "descending" : "ascending")) })]
            // The approved header (Sam, 2026-12-16): the column's word, one small arrow on a sorted column (its level
            // number where two or more are set), and the direction words for a screen reader only.
            // The words come before the arrow, so a header still reads "<name>, A to Z" (tests find a column by it).
            : [c.h, on ? el("span", { cls: CL.vh, text: sortWords }) : null,
               // The arrow is drawn by CSS from data-d, so it stays out of the header's text.
               on ? el("span", { cls: P + "dir", "aria-hidden": "true", "data-d": (lvs.length > 1 ? (lvIdx + 1) + " " : "") + (up ? "\u25B2" : "\u25BC") }) : null]);
        b.addEventListener("click", function (e) {
          // A press makes the sort the person's own: it starts from the sort on screen and holds for the visit.
          L.sort = JSON.parse(JSON.stringify(lvs)); L.sortMine = true;
          if (e.shiftKey) {
            if (on) L.sort[lvIdx].dir = -L.sort[lvIdx].dir; else L.sort.push({ col: i, dir: c.firstDir < 0 ? -1 : 1 });
          } else {
            // Three presses a column (Sam, 2026-12-16): the column's first direction, the other, then no sort (the
            // List's own order, as Clear the sort sets it). A quiet List keeps its two-press header (Sam's mock of
            // 2026-12-11).
            var first = c.firstDir < 0 ? -1 : 1;
            if (!on || L.sort.length !== 1) L.sort = [{ col: i, dir: first }];
            else if (L.sort[0].dir === first || S.quiet) L.sort = [{ col: i, dir: -L.sort[0].dir }];
            else L.sort = [{ col: 0, dir: 1 }];
          }
          redrawList();
          var nb2 = document.querySelectorAll("." + P + "sort")[i]; if (nb2) nb2.focus();
        });
        if (S.quiet) return el("th", lvIdx === 0 ? { scope: "col", "aria-sort": dirWord } : { scope: "col" },
          [b, lvIdx === 0 ? el("span", { cls: P + "sortstate", "aria-hidden": "true", text: c.sortWords && c.sortWords[up ? "asc" : "desc"] ? c.sortWords[up ? "asc" : "desc"] : "Sorted " + dirWord }) : null, listGrip(i, c.h)]);
        return el("th", { scope: "col", cls: P + "hd", "aria-sort": lvIdx === 0 ? (up ? "ascending" : "descending") : "none" }, [b, listGrip(i, c.h)]);
      })));
      var filterRow = el("tr", { cls: P + "cf" }, (SEL ? [el("td")] : []).concat(C.map(function (c, i) {
        var inp = el("input", { type: "search", cls: P + "in " + P + "cfin", id: P + "cf-" + i, autocomplete: "off",
          "aria-label": "Filter " + c.h, placeholder: "Filter" });
        inp.value = L.cf[i] || "";
        inp.addEventListener("input", function () {
          L.cf[i] = inp.value; L.limit = LIST_LIMIT; redrawList();
          var n = document.getElementById(P + "cf-" + i); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (e) {} }
        });
        return el("td", null, [inp]);
      })));
      // quiet: no filter box under each header; the finder and the one filter carry it.
      var thead = el("thead", null, S.quiet ? [headRow] : [headRow, filterRow]);
      var body = el("tbody");
      var bi = bandsOn() ? bandIndex() : null;
      var lastKey = null, lastLone = false, lastBand = null;
      /* bands.after(key, members, h): a full-width row after a band's last shown row (the Courses List's Move panel). */
      var shownKeys = bi && S.bands.after ? shown.map(function (x) { return bandKey(x); }) : null;
      shown.forEach(function (r, ri) {
        var rk = K(r), bandsBefore = body.childNodes.length;
        // Every run of rows gets its band (Sam, 2026-11-01, on 832 Arrest: three titles that stood alone read as members,
        // because only groups of two or more had one).
        if (bi) {
          var bk = bandKey(r), bm = bk ? bi.members.get(bk) : null, inBand = !!(bm && bm.length > 1);
          if (inBand) { if (bk !== lastKey) body.appendChild(listColumnBand(bk, bm)); }
          else if (!lastLone) body.appendChild(listPlainBand(S.bands.none || "Not in a group"));
          lastKey = bk; lastLone = !inBand;
        }
        if (body.childNodes.length > bandsBefore) lastBand = body.lastChild;
        var titleTd = el("td", { cls: P + "title", title: listTitle(r), "data-key": rk }, [listTitle(r)]);
        (S.titleSubs ? S.titleSubs(r, L) : []).forEach(function (n) { if (n) titleTd.appendChild(n); });
        var selBox = el("input", { type: "checkbox", "aria-label": "Select " + listTitle(r) });
        selBox.checked = !!L.sel[rk];
        selBox.addEventListener("change", function () {
          if (selBox.checked) L.sel[rk] = true; else delete L.sel[rk];
          if (bi && S.bands.after) { var y = listScrollTop(); redrawList(); listScrollTop(y); var b = document.querySelector('[aria-label="Select ' + listTitle(r).replace(/"/g, '\\"') + '"]'); if (b) b.focus(); }
          else listCountSel();
        });
        var open = L.open && L.open.ut === rk ? L.open.col : -1;
        titleTd.insertBefore(listOpener(r, 0, listTitle(r), open === 0), titleTd.firstChild);
        titleTd.removeChild(titleTd.childNodes[1]);
        /* The row whose panel is open stays marked, and so does its band (Sam, 2026-11-09, issue 2995: "the listview
           is not obviously highlighted as to which row you're acting on"). */
        var isCur = !!S.panel && L.panel === rk;
        if (isCur && lastBand && bi && !lastLone) lastBand.className += " " + P + "bandcur";
        var rowTr = el("tr", { cls: [L.sel[rk] ? P + "sel" : "", isCur ? P + "cur" : ""].filter(Boolean).join(" ") || null,
          "aria-current": isCur ? "true" : null },
          (SEL ? [el("td", { cls: P + "box" }, [selBox])] : []).concat([titleTd]).concat(C.slice(1).map(function (c, k) {
          var v = c.v(r), t = c.n ? (v == null ? "" : fmt(v) + (c.suffix || "")) : v;
          var td = el("td", { cls: c.n ? P + "n" : null, title: t ? String(t) : null });
          td.appendChild(listOpener(r, k + 1, t == null ? "" : String(t), open === k + 1));
          return td;
        })));
        body.appendChild(rowTr);
        if (open > -1) body.appendChild(listDrawer(r, open));
        if (shownKeys && shownKeys[ri] && shownKeys[ri] !== shownKeys[ri + 1]) {
          var abm = bi.members.get(shownKeys[ri]);
          var after = abm && abm.length > 1 ? S.bands.after(shownKeys[ri], abm, bandHelp()) : null;
          if (after) body.appendChild(el("tr", { cls: P + "editrow " + P + "bandafter" }, [el("td", { colspan: String(span()) }, [after])]));
        }
      });
      var region = el("div", { cls: P + "wrap", role: "region", "aria-label": N.region, tabindex: "0" }, [
        el("table", { cls: P + "table" + (L.wrap ? "" : " " + P + "nowrap"),
          style: "--" + P + "minw:" + minPx + "px" + (L.widths ? ";width:" + (L.widths.reduce(function (a, w) { return a + w; }, 0) + boxW) + "px" : "") }, [cols, thead, body])]);
      var dl = word("Download these " + fmt(rows.length) + " as a spreadsheet", function () { listDownload(rows); });
      // Wrap text (Sam, 2026-11-01: "a toggle to wrap or unwrap all fields and set it to default unwrapped ... that tight
      // scrollable, scannable view I need"). Unwrapped, each cell keeps one line and shows the rest on hover.
      var wrapBtn = word("Wrap text", function () { L.wrap = !L.wrap; redrawList(); var b = document.getElementById(P + "wrap"); if (b) b.focus(); },
        { id: P + "wrap", "aria-pressed": L.wrap ? "true" : "false" });
      var countWords = el("span", { cls: CL.muted + " " + CL.small, id: P + "countline", text: fmt(rows.length) + " " + N.many +
        (rows.length > shown.length ? ", the first " + fmt(shown.length) + " shown" : "") });
      // quiet (the Library, Sam's mock of 2026-12-02): the count alone above the table, no row of tool words.
      var out = S.quiet ? el("div", null, [el("div", { cls: P + "count" }, [countWords]),
        splitRow(region)])
        : el("div", null, [el("div", { cls: P + "count" }, [countWords,
        el("span", { cls: CL.muted + " " + CL.small, id: P + "selcount", text: listSelWords() }),
        el("span", { cls: CL.muted + " " + CL.small, id: P + "sortline",
          text: (bi ? "In bands by " + (S.bands.by || "group") + "; inside each, sorted by " : "Sorted by ") + sortLevels(L).map(function (x) {
          var c = listCols()[x.col]; return c.h + ((c.n || c.sortBy) ? (x.dir > 0 ? ", low to high" : ", high to low") : (x.dir > 0 ? ", A to Z" : ", Z to A")); }).join(", then ")
          + ". Shift and press a header to add a level." }),
        S.bands ? word(S.bands.label || "Bands", function () {
          L.bands = !bandsOn(); L.limit = LIST_LIMIT; redrawList(); var b = document.getElementById(P + "bands"); if (b) b.focus();
        }, { id: P + "bands", "aria-pressed": bandsOn() ? "true" : "false" }) : null,
        sortLevels(L).length > 1 || sortLevels(L)[0].col !== 0 || sortLevels(L)[0].dir !== 1 ? word("Clear the sort", function () { L.sort = [{ col: 0, dir: 1 }]; L.sortMine = true; redrawList(); }) : null,
        // Offered once a row is ticked (listCountSel shows it then); its press leaves the keyboard on its neighbor. An inline
        // style, since a view's own "all: unset" on its words would show a hidden one.
        word("Clear the selection", function () { L.sel = {}; redrawList(); var b = document.getElementById(P + "wrap"); if (b) b.focus(); },
          { id: P + "selclear", style: listSelWords() ? null : "display:none" }), wrapBtn, dl]),
        splitRow(region)]);
      if (rows.length > shown.length) out.appendChild(word("Show " + fmt(Math.min(LIST_LIMIT, rows.length - shown.length)) + " more",
        function () { L.limit += LIST_LIMIT; redrawList(); }));
      return out;
    }
    /* A band over a run of rows that share a key (spec.bands): its name, what its members hold, and the spec's words. */
    function bandHelp() { var L = listState(); return { el: el, word: word, fmt: fmt, sel: function (r) { return !!L.sel[K(r)]; }, redraw: redrawList }; }
    function listColumnBand(key, members) {
      var B = S.bands, h = bandHelp(), L = listState();
      /* bands.select(key, members) (S724, Sam, 2026-11-24: "add a selector box to each and one on the mid, which if
         selected, selects all the folded courses"): a box on the band ticks or clears every course under it. */
      var box = null;
      if (B.select && B.select(key, members)) {
        var nOn = members.filter(function (r) { return L.sel[K(r)]; }).length, label = "Select every course under " + (B.name ? B.name(key, members) : key);
        box = el("input", { type: "checkbox", cls: P + "bandbox", "aria-label": label });
        box.checked = nOn === members.length; box.indeterminate = nOn > 0 && nOn < members.length;
        box.addEventListener("change", function () {
          var on = box.checked;
          members.forEach(function (r) { if (on) L.sel[K(r)] = true; else delete L.sel[K(r)]; });
          var y = listScrollTop(); redrawList(); listScrollTop(y);
          var b = document.querySelector('[aria-label="' + label.replace(/"/g, '\\"') + '"]'); if (b) b.focus();
        });
      }
      var th = el("th", { scope: "rowgroup", colspan: String(span()), "data-bkey": key }, (box ? [box] : []).concat([
        el("span", { text: B.name ? B.name(key, members) : key })]));
      th.appendChild(el("span", { cls: CL.muted, text: B.facts ? B.facts(key, members) : fmt(members.length) + " in this group" }));

      var acts = B.acts ? (B.acts(key, members, h) || []).filter(Boolean) : [];
      if (acts.length) th.appendChild(el("span", { cls: P + "gacts" }, acts));
      return el("tr", { cls: P + "band" }, [th]);
    }
    function listPlainBand(name) {
      return el("tr", { cls: P + "band " + P + "band-plain" }, [el("th", { scope: "rowgroup", colspan: String(span()) }, [el("span", { text: name })])]);
    }
    function listScrollTop(y) {
      var w = document.querySelector("." + P + "wrap");
      if (!w) return 0;
      if (y != null) w.scrollTop = y;
      return w.scrollTop;
    }
    /* Focus back on the row's title after a repaint; a row that has left the List keeps focus where it was. */
    function listFocusTitle(rk) {
      var tds = document.querySelectorAll("." + P + "title");
      for (var i = 0; i < tds.length; i++) if (tds[i].getAttribute("data-key") === rk) {
        var b = tds[i].querySelector("." + P + "open");
        if (b) b.focus();
        return;
      }
    }
    function listSelWords() {
      var n = Object.keys(listState().sel).length;
      return n ? fmt(n) + " selected" : "";
    }
    function listCountSel() {
      var n = document.getElementById(P + "selcount"), clear = document.getElementById(P + "selclear"), fl = document.getElementById(P + "filters");
      if (n) n.textContent = listSelWords();
      if (clear) clear.style.display = listSelWords() ? "" : "none";
      if (fl && !fl.contains(document.activeElement)) fl.parentNode.replaceChild(listFilterBar(), fl);
    }
    /* The panel's shared parts (the hook's h): what every List's panel draws the same way. */
    /* A panel table's column grip: drag the header's right edge, or focus it and use the arrow keys. */
    function pnGrip(id, i, name, WD) {
      // A focusable separator is a widget and must say its value (axe aria-required-attr; the List's own grips do).
      var g = el("span", { cls: P + "pn-grip", role: "separator", "aria-orientation": "vertical", tabindex: "0", "aria-label": "Resize the " + name + " column",
        "aria-valuemin": "48", "aria-valuemax": "1200", "aria-valuenow": String(WD[i] || 120) });
      function set(px) { WD[i] = Math.max(48, Math.round(px)); redrawList(); var n = document.querySelectorAll("#" + P + "pn-" + id + " ." + P + "pn-grip")[i]; if (n) n.focus(); }
      g.addEventListener("keydown", function (e) {
        var th = g.parentNode, w = WD[i] || (th && th.getBoundingClientRect().width) || 120;
        if (e.key === "ArrowRight") { e.preventDefault(); set(w + 16); } else if (e.key === "ArrowLeft") { e.preventDefault(); set(w - 16); }
      });
      g.addEventListener("pointerdown", function (e) {
        var th = g.parentNode, x0 = e.clientX, w0 = th.getBoundingClientRect().width, last = w0;
        if (g.setPointerCapture) g.setPointerCapture(e.pointerId);
        function mv(ev) { last = Math.max(48, w0 + ev.clientX - x0); th.style.width = last + "px"; }
        function up() { g.removeEventListener("pointermove", mv); g.removeEventListener("pointerup", up); WD[i] = Math.round(last); redrawList(); }
        g.addEventListener("pointermove", mv); g.addEventListener("pointerup", up);
      });
      return g;
    }
    function panelHelp(close) {
      var L = listState();
      function focusId(id) { var n = document.getElementById(id); if (n) n.focus(); }
      return { el: el, word: word, fmt: fmt, stamp: stamp, close: close,
        title: function (text) { return el("h2", { cls: P + "pn-h", text: text }); },
        meta: function (parts) { return el("p", { cls: CL.muted + " " + CL.small + " " + P + "pn-meta", text: (parts || []).filter(Boolean).join(" \u00b7 ") }); },
        heading: function (text) { return el("h3", { cls: P + "pn-q", text: text }); },
        table: function (o) {
          var sorts = L.pnSort || (L.pnSort = {}), S2 = sorts[o.id] || (sorts[o.id] = { col: o.sort ? o.sort.col : 0, dir: o.sort ? o.sort.dir : 1 });
          var cols = o.cols, k = cols[S2.col] ? cols[S2.col][0] : cols[0][0], num = !!(cols[S2.col] || [])[2];
          /* Sam, S724, 2026-11-24: "as with all our list views make the columns sortable, resizable, filterable". A
             filter row under the headers (words a cell must hold, per column, for the visit) and a grip on each header's
             right edge (drag, or the arrow keys) join the sort. */
          var FT = (L.pnFilt || (L.pnFilt = {}))[o.id] || (L.pnFilt[o.id] = {}), WD = (L.pnW || (L.pnW = {}))[o.id] || (L.pnW[o.id] = {});
          var hay = function (row, c) { var v = o.text ? o.text(row, c[0]) : row[c[0]]; return v == null || typeof v === "object" ? "" : String(v).toLowerCase(); };
          var rows = (o.rows || []).filter(function (row) {
            return cols.every(function (c, i) { var w = String(FT[i] || "").trim().toLowerCase(); return !w || c[3] || hay(row, c).indexOf(w) >= 0; });
          }).sort(function (a, b) {
            var x = a[k], y = b[k], c = num ? (+x || 0) - (+y || 0) : String(x == null ? "" : x).localeCompare(String(y == null ? "" : y));
            return c * S2.dir;
          });
          var head = el("tr", null, cols.map(function (c, i) {
            // A column marked fixed (c[3]) holds controls, not values: its header is plain words, never a sort.
            if (c[3]) return el("th", { scope: "col", text: c[1] });
            var on = S2.col === i, up = on && S2.dir > 0;
            var b = word(c[1] + (on ? (c[2] ? (up ? ", low to high" : ", high to low") : (up ? ", A to Z" : ", Z to A")) : ""), function () {
              S2.dir = S2.col === i ? -S2.dir : 1; S2.col = i; redrawList();
              var nb = document.querySelectorAll("#" + P + "pn-" + o.id + " th button")[i]; if (nb) nb.focus();
            });
            var th = el("th", { scope: "col", "aria-sort": on ? (up ? "ascending" : "descending") : "none" }, [b]);
            th.appendChild(pnGrip(o.id, i, c[1], WD));
            return th;
          }));
          var frow = el("tr", { cls: P + "pn-f" }, cols.map(function (c, i) {
            if (c[3]) return el("td");
            var fid = P + "pnf-" + o.id + "-" + i, inp = el("input", { type: "search", id: fid, cls: P + "pn-fin", placeholder: "Filter", "aria-label": "Filter " + c[1] });
            inp.value = FT[i] || "";
            inp.addEventListener("input", function () { var at = inp.selectionStart; FT[i] = inp.value; redrawList(); var n = document.getElementById(fid); if (n) { n.focus(); try { n.setSelectionRange(at, at); } catch (e) {} } });
            inp.addEventListener("keydown", function (e) { e.stopPropagation(); });
            return el("td", null, [inp]);
          }));
          var cg = el("colgroup", null, cols.map(function (c, i) { return el("col", WD[i] ? { style: "width:" + WD[i] + "px" } : (c[4] ? { style: "width:" + c[4] } : null)); }));
          var body = el("tbody", null, rows.map(function (row) {
            return el("tr", o.rowAttrs ? o.rowAttrs(row) : null, cols.map(function (c) {
              var v = o.cell ? o.cell(row, c[0]) : row[c[0]];
              var td = el("td", { cls: c[2] ? P + "pn-n" : null });
              if (v != null && typeof v === "object") td.appendChild(v); else td.textContent = v == null ? "" : (c[2] ? fmt(v) : String(v));
              return td;
            }));
          }));
          var kids = [];
          if (o.note) kids.push(el("p", { cls: CL.muted + " " + CL.small, text: o.note }));
          kids.push(el("div", { id: P + "pn-" + o.id, cls: P + "pn-wrap", role: "region", tabindex: "0", "aria-label": o.label },
            [el("table", { cls: P + "pn-table" + (Object.keys(WD).length || cols.some(function (c) { return c[4]; }) ? " " + P + "pn-fixed" : "") }, [cg, el("thead", null, [head, frow]), body])]));
          if (o.rows && o.rows.length && !rows.length) kids.push(el("p", { cls: CL.muted + " " + CL.small, role: "status", text: "No row holds the words in the filters." }));
          return el("div", null, kids);
        },
        fold: function (id, summary, kids) {
          var F = L.pnFold || (L.pnFold = {});
          var dt = el("details", { cls: P + "pn-fold " + P + "pn-" + id }, [el("summary", { text: summary }), el("div", { cls: P + "pn-fbody" }, kids)]);
          if (F[id]) dt.open = true;
          dt.addEventListener("toggle", function () { F[id] = dt.open; });
          return dt;
        },
        open: function (k) { L.panel = k; L.open = null; redrawList(); focusId(P + "panel-t"); }
      };
    }
    /* The table and its side panel share one flex row. Where the row cannot hold the panel's minimum and VIEW_MIN of
       the list, the row stacks (the panel takes the full row width under the table), as below 900px (COBIx on #4336,
       S782); fitSplit sets it once the row is on the page, on each window resize, and whenever the row's own width
       changes without one (the hand-over panel opening beside the page narrows it; COBIx on #4369). */
    function splitRow(region) {
      var pn = listPanel();
      if (!pn) return region;
      if (S.panel.below) return el("div", { cls: P + "stackb" }, [region, pn]);
      var row = el("div", { cls: P + "split", "data-cl-split": P }, [region, pn]);
      setTimeout(function () { fitSplit(row); }, 0);
      watchSplit(row);
      return row;
    }
    function coverCss(at) {
      return at + "." + P + "panel{flex:1 1 100% !important;width:auto !important;max-width:none !important;position:relative;max-height:none}" +
        at + "." + P + "panel > ." + P + "pbody{overflow-y:visible}" + at + "." + P + "panel > ." + P + "pgrip{display:none}";
    }
    /* The side panel for the row L.panel names, or null when none is open or its row has left the List. */
    function listPanel() {
      var L = listState();
      if (!S.panel || L.panel == null) return null;
      var r = (S.rows() || []).filter(function (x) { return K(x) === L.panel; })[0];
      if (!r) { L.panel = null; return null; }
      var key = L.panel;
      function close() { L.panel = null; redrawList(); listFocusTitle(key); }
      var body = el("div", { cls: P + "pbody" }, S.panel.body(r, panelHelp(close)) || []);
      // The title's drawer moves into the panel, so nothing the List showed under its title is lost.
      if (S.drawer) {
        var dbox = el("div", { cls: P + "pdrawer" });
        var line = function (text, cls) { dbox.appendChild(el("p", { cls: P + "dl" + (cls ? " " + P + cls : ""), text: text })); };
        var list = function (items) { dbox.appendChild(el("ul", { cls: P + "dul" }, items.map(function (x) { return el("li", null, typeof x === "string" ? [x] : x); }))); };
        S.drawer(r, listCols()[0].h, { line: line, list: list, box: dbox, word: word, el: el, filterBy: listFilterBy,
          colIndex: listColIndex, L: L, LIMIT: LIST_LIMIT, fmt: fmt, stamp: stamp });
        // Before the panel's first fold among its own children: a fold nested deeper (a checks list's details) is no anchor.
        if (dbox.firstChild) body.insertBefore(dbox, Array.prototype.filter.call(body.children, function (c) { return c.tagName === "DETAILS"; })[0] || null);
      }
      /* panel.below + panel.tabs(r) (Sam, S724, 2026-11-24, r-sidebar-narrow-bottom-bar-wide and
         r-bottom-bar-tabs-act-and-inform): the selected row's views in a bar under the List at its full width, as tall as
         its content, one tab per view; each tab acts as well as informs. The tab chosen stays as the reader steps from
         row to row (L.ptab), and the first tab (panel.body and the title's drawer) is the row's details. */
      var tabs = S.panel.tabs ? (S.panel.tabs(r) || []) : null, tablist = null;
      var focusId = function (id) { var n = document.getElementById(id); if (n) n.focus(); };
      if (tabs && tabs.length) {
        var ids = tabs.map(function (t) { return t[0]; });
        if (ids.indexOf(L.ptab) < 0) L.ptab = ids[0];
        tablist = el("div", { cls: P + "ptabs", role: "tablist", "aria-label": "Views of " + listTitle(r) }, tabs.map(function (t, i) {
          var on = L.ptab === t[0], b = el("button", { type: "button", role: "tab", id: P + "ptab-" + t[0], cls: P + "ptab", "aria-selected": on ? "true" : "false",
            "aria-controls": P + "pbody", tabindex: on ? "0" : "-1", text: t[1] });
          b.addEventListener("click", function () { L.ptab = t[0]; redrawList(); focusId(P + "ptab-" + t[0]); });
          b.addEventListener("keydown", function (e) {
            var j = e.key === "ArrowRight" ? (i + 1) % ids.length : e.key === "ArrowLeft" ? (i + ids.length - 1) % ids.length : e.key === "Home" ? 0 : e.key === "End" ? ids.length - 1 : -1;
            if (j < 0) return; e.preventDefault(); L.ptab = ids[j]; redrawList(); focusId(P + "ptab-" + ids[j]);
          });
          return b;
        }));
        if (L.ptab !== ids[0]) body = el("div", { cls: P + "pbody" }, S.panel.tab(r, L.ptab, panelHelp(close)) || []);
        body.id = P + "pbody"; body.setAttribute("role", "tabpanel"); body.setAttribute("aria-labelledby", P + "ptab-" + L.ptab);
      }
      var aside = el(S.panel.below ? "section" : "aside", { id: P + "panel", cls: P + "panel" + (S.panel.below ? " " + P + "below" : ""), "aria-labelledby": P + "panel-t" }, [
        panelTrail(r, close),
        el("div", { cls: P + "pbar" }, [el("span", { id: P + "panel-t", cls: P + "pt", tabindex: "-1", text: S.panel.label ? S.panel.label(r) : listTitle(r) }),
          word("Close", close, { "aria-label": "Close the panel for " + listTitle(r) })]),
        tablist, body]);
      aside.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); close(); } });
      if (S.panel.below) return aside;
      panelSize(aside);
      aside.insertBefore(panelGrip(aside), aside.firstChild);
      return aside;
    }
    /* The panel's trail (S.trail): where the reader is, and the way back to the List as they left it. */
    function panelTrail(r, close) {
      var T = S.trail;
      if (!T || !T.name) return null;
      var L = listState();
      var f = L.f ? (S.filters || []).filter(function (x) { return x[0] === L.f; })[0] : null;
      var kids = [];
      (T.home || []).forEach(function (h) { kids.push(el("a", { href: h[1], text: h[0] }), " / "); });
      if (f) {
        kids.push(el("span", { text: T.name }), " / ",
          word(f[1], close, { "aria-label": "Back to " + T.name + ", " + f[1] }));
      } else {
        kids.push(word(T.name, close, { "aria-label": "Back to " + T.name }));
      }
      kids.push(" / ", el("span", { cls: P + "trail-here", "aria-current": "page", text: listTitle(r) }));
      return el("nav", { cls: P + "trail", "aria-label": "Trail" }, kids);
    }
    /* The side panel resizes from its left edge (Sam, 2026-11-05: "make all the sidebars horizontal resizable"): drag it
       by mouse, pen or finger, or focus it and use the arrow keys (Left widens, Right narrows, Home returns the panel to
       its own width). One width for every Commons List, kept across visits (a width is no filter). */
    function panelSize(aside) {
      var w = panelW();
      if (w) w = Math.min(w, panelMax(aside));
      if (w) { aside.style.flex = "0 0 " + w + "px"; aside.style.maxWidth = "none"; aside.style.width = w + "px"; }
      else { aside.style.flex = ""; aside.style.maxWidth = ""; aside.style.width = ""; }
    }
    function panelGrip(aside) {
      var g = el("span", { cls: P + "pgrip", role: "separator", tabindex: "0", "aria-orientation": "vertical",
        "aria-label": "Resize the panel", "aria-valuemin": String(PANEL_MIN), "aria-valuemax": String(panelMax(aside)),
        "aria-valuenow": String(panelW() || Math.round(aside.getBoundingClientRect().width) || 420) });
      function set(w) {
        var cap = panelMax(aside);
        w = Math.max(PANEL_MIN, Math.min(cap, Math.round(w)));
        setPanelW(w); panelSize(aside); g.setAttribute("aria-valuenow", String(w)); g.setAttribute("aria-valuemax", String(cap));
      }
      function now() { return panelW() || Math.round(aside.getBoundingClientRect().width) || 420; }
      g.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") set(now() + LIST_STEP);
        else if (e.key === "ArrowRight") set(now() - LIST_STEP);
        else if (e.key === "Home") { setPanelW(null); panelSize(aside); g.setAttribute("aria-valuenow", String(now())); }
        else return;
        e.preventDefault(); e.stopPropagation();
      });
      g.addEventListener("pointerdown", function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        var startX = e.clientX, startW = now();
        try { g.setPointerCapture(e.pointerId); } catch (err) {}
        // The grip sits on the panel's left edge, so a drag to the left widens it.
        function move(ev) { if (ev.pointerId === e.pointerId) set(startW - (ev.clientX - startX)); }
        function up(ev) {
          if (ev && ev.pointerId !== undefined && ev.pointerId !== e.pointerId) return;
          g.removeEventListener("pointermove", move); document.removeEventListener("pointermove", move);
          ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { g.removeEventListener(t, up); document.removeEventListener(t, up); });
        }
        g.addEventListener("pointermove", move); document.addEventListener("pointermove", move);
        ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { g.addEventListener(t, up); document.addEventListener(t, up); });
      });
      g.addEventListener("click", function (e) { e.stopPropagation(); });
      return g;
    }
    /* A cell opens its drill-down in a drawer under the row (Sam, 2026-11-01: "how many of these fields can you make
       drill downs for on click?"; "build the open in detail as you propose"). A second press closes it. */
    function listOpener(r, col, text, isOpen) {
      var L = listState();
      // plainTitle: the title is bold text and no cell is a control; the row's own words act (the Library's Open,
      // Publish and Replace with a new version, from titleSubs; Sam's mock of 2026-12-02: "Title is bold and is not
      // clickable").
      if (S.plainTitle) {
        var cc = listCols()[col].cell ? (listCols()[col].cell(r, el) || [text]) : [text];
        return col === 0 ? el("b", { cls: P + "tplain" }, cc) : el("span", { cls: P + "cell" }, cc);
      }
      // open(r): the title opens the row's own view (CPL Pathways: a program opens its pathway full width), and a List
      // with no drawer hook shows its other cells as plain text.
      if (S.open && col === 0) {
        var ob = el("button", { type: "button", cls: P + "open", "aria-label": (text || "none") + ", " + (S.openLabel || "open it") },
          listCols()[0].cell ? (listCols()[0].cell(r, el) || [text]) : [text]);
        ob.addEventListener("click", function () { S.open(r); });
        return ob;
      }
      if (S.open && !S.drawer) return el("span", { cls: P + "cell" }, listCols()[col].cell ? (listCols()[col].cell(r, el) || [text]) : [text]);
      var b = el("button", { type: "button", cls: P + "open", "aria-expanded": isOpen ? "true" : "false",
        "aria-label": listCols()[col].h + ": " + (text || "none") + ", details" },
        listCols()[col].cell ? (listCols()[col].cell(r, el) || [text || "—"]) : [text || "—"]);
      if (col === 0 && S.panel) {
        var on = L.panel === K(r);
        if (S.titleLink) b.className += " " + P + "tlink";
        b.setAttribute("aria-expanded", on ? "true" : "false");
        b.setAttribute("aria-controls", P + "panel");
        b.setAttribute("aria-label", (text || "none") + ", " + (on ? "close its panel" : "open its panel"));
        b.addEventListener("click", function () {
          L.panel = on ? null : K(r); L.open = null; redrawList();
          var t = document.getElementById(on ? "" : P + "panel-t");
          if (t) t.focus(); else listFocusTitle(K(r));
        });
        return b;
      }
      b.addEventListener("click", function () {
        L.open = isOpen ? null : { ut: K(r), col: col }; redrawList();
        var again = document.querySelector("." + P + 'open[aria-expanded="true"]'); if (again) again.focus();
      });
      return b;
    }
    function listFilterBy(col, value) {
      var L = listState();
      L.cf = {}; L.cf[col] = value; L.open = null; L.limit = LIST_LIMIT; render();
    }
    function listDrawer(r, col) {
      var L = listState(), C = listCols(), box = el("div", { cls: P + "drawer" });
      box.appendChild(el("p", { cls: P + "dh" }, [C[col].h + ", " + listTitle(r)]));
      function line(text, cls) { box.appendChild(el("p", { cls: P + "dl" + (cls ? " " + P + cls : ""), text: text })); }
      function list(items) { box.appendChild(el("ul", { cls: P + "dul" }, items.map(function (x) { return el("li", null, typeof x === "string" ? [x] : x); }))); }
      // Each drawer answers its column by name: the Confidence column, added after the drawers, had shifted every one
      // after it by a place (S541).
      if (S.drawer) S.drawer(r, C[col].h, { line: line, list: list, box: box, word: word, el: el, filterBy: listFilterBy,
        colIndex: listColIndex, L: L, LIMIT: LIST_LIMIT, fmt: fmt, stamp: stamp });
      box.appendChild(word("Close", function () { L.open = null; redrawList(); }));
      return el("tr", { cls: P + "editrow" }, [el("td", { colspan: String(span()) }, [box])]);
    }
    /* Resizable columns (Sam, 2026-11-01: "make the columns resizable"). Each header's right edge is a separator: drag
       it, or focus it and use the arrow keys (Home narrows to the least). The first resize fixes every column at its
       drawn width in pixels, so the table may grow wider and scroll inside its own box. Widths last the visit; a column
       width is not a filter (CLAUDE.md, tabs never remember a filter). */
    function listFixWidths() {
      var L = listState();
      if (L.widths) return L.widths;
      var cols = Array.prototype.slice.call(document.querySelectorAll("." + P + "table col"), NBOX);
      L.widths = cols.map(function (c) {
        var w = c.getBoundingClientRect ? Math.round(c.getBoundingClientRect().width) : 0;
        return w > 0 ? w : 120;
      });
      return L.widths;
    }
    function listSetWidth(i, w) {
      var L = listState(), W = listFixWidths();
      W[i] = Math.max(LIST_MIN_W, Math.round(w));
      var col = document.querySelectorAll("." + P + "table col")[i + NBOX];
      if (col) col.style.width = W[i] + "px";
      var t = document.querySelector("." + P + "table");
      if (t) t.style.width = (W.reduce(function (a, x) { return a + x; }, 0) + 32 * NBOX) + "px";
      var g = document.getElementById(P + "grip-" + i);
      if (g) g.setAttribute("aria-valuenow", String(W[i]));
      return L;
    }
    // Each separator reports its column's drawn width once the table is on the page.
    function listSyncGrips() {
      var cols = Array.prototype.slice.call(document.querySelectorAll("." + P + "table col"), NBOX);
      Array.prototype.forEach.call(document.querySelectorAll("." + P + "grip"), function (g, i) {
        var w = cols[i] && cols[i].getBoundingClientRect ? Math.round(cols[i].getBoundingClientRect().width) : 0;
        if (w > 0) g.setAttribute("aria-valuenow", String(w));
      });
    }
    function listGrip(i, label) {
      var L = listState();
      var g = el("span", { cls: P + "grip", id: P + "grip-" + i, role: "separator", tabindex: "0", "aria-orientation": "vertical",
        "aria-label": "Resize " + label, "aria-valuemin": String(LIST_MIN_W), "aria-valuemax": "1200",
        "aria-valuenow": L.widths ? String(L.widths[i]) : "120" });
      g.addEventListener("keydown", function (e) {
        var W = listFixWidths();
        if (e.key === "ArrowRight") listSetWidth(i, W[i] + LIST_STEP);
        else if (e.key === "ArrowLeft") listSetWidth(i, W[i] - LIST_STEP);
        else if (e.key === "Home") listSetWidth(i, LIST_MIN_W);
        else return;
        e.preventDefault();
      });
      /* A drag by mouse, pen or finger (Sam on his phone, 2026-11-01: "trying to resize the first column but not having
         luck"). The grip captures the pointer, so a finger that leaves the strip keeps resizing, and touch-action:none
         keeps the phone from taking the drag as a scroll. */
      g.addEventListener("pointerdown", function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        var startX = e.clientX, startW = listFixWidths()[i];
        try { g.setPointerCapture(e.pointerId); } catch (err) {}
        function move(ev) { if (ev.pointerId === e.pointerId) listSetWidth(i, startW + (ev.clientX - startX)); }
        function up(ev) {
          if (ev && ev.pointerId !== undefined && ev.pointerId !== e.pointerId) return;
          g.removeEventListener("pointermove", move); document.removeEventListener("pointermove", move);
          ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { g.removeEventListener(t, up); document.removeEventListener(t, up); });
        }
        g.addEventListener("pointermove", move); document.addEventListener("pointermove", move);
        ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { g.addEventListener(t, up); document.addEventListener(t, up); });
      });
      g.addEventListener("click", function (e) { e.stopPropagation(); });
      return g;
    }
    /* The rows as they are filtered and sorted, as a CSV Excel opens (a byte-order mark keeps é and – intact). */
    function listCsv(rows) {
      var C = listCols(), keyed = !!N.keyHeader;
      var q = function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var lines = [(keyed ? [N.keyHeader] : []).concat(C.map(function (c) { return c.h; })).map(q).join(",")];
      // A column whose cell draws more than its word (cell) says the same in words here (out).
      rows.forEach(function (r) { lines.push((keyed ? [(S.keyOut || K)(r)] : []).concat(C.map(function (c) { return (c.out || c.v)(r); })).map(q).join(",")); });
      return "\ufeff" + lines.join("\r\n") + "\r\n";
    }
    function listDownload(rows) {
      var csv = listCsv(rows), L = listState();
      try {
        var url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        var a = el("a", { href: url, download: N.file + "-" + new Date().toISOString().slice(0, 10) + ".csv" });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
        L.note = "Downloaded " + fmt(rows.length) + " rows. Edits made in the spreadsheet do not come back here.";
      } catch (e) { L.note = "This browser could not make the file (" + (e && e.message || "no answer") + ")."; }
      render();
    }
    function ensureListCss() {
      if (document.getElementById(P + "css")) return;
      var p = "." + P, w = "." + CL.w, m = "." + CL.muted;
      var rules = [
        p + "bar{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:8px 0}",
        p + "q{flex:1 1 280px;max-width:520px}",
        p + "filters{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.8125rem}",
        p + "fgroup{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;flex:1 1 100%}",
        p + "fglabel{font-weight:600;color:var(--text-strong)}",
        p + "in{font:inherit;font-size:.8125rem;padding:2px 6px;border:1px solid var(--border);border-radius:4px;background:var(--surface-opaque);color:var(--text-body)}",
        "#" + P + "host{min-width:0;max-width:100%}",
        // While a List is on screen its tab spans the window: COBI's main column stops at 1400px for prose, and a
        // List is a sheet to scan. Another view of the tab drops the host, and the cap comes back.
        ".main-container:has(#" + P + "host){max-width:none;padding-left:16px;padding-right:16px}",
        p + "wrap{width:100%;max-width:100%;box-sizing:border-box;overflow-x:auto;max-height:75vh;overflow-y:auto;border:1px solid var(--border);border-radius:6px}",
        p + "table{width:100%;min-width:var(--" + P + "minw,1100px);table-layout:fixed;border-collapse:collapse;font-size:.75rem;line-height:1.3}",
        p + "table th{position:sticky;top:0;background:var(--surface-opaque);color:var(--text-strong);text-align:left;font-weight:600;padding:3px 6px;border-bottom:1px solid var(--border)}",
        p + "table td{padding:2px 6px;border-bottom:1px solid var(--border);vertical-align:top;color:var(--text-body);overflow-wrap:anywhere}",
        p + "title{color:var(--text-strong)}",
        p + "box{text-align:center;padding-left:2px;padding-right:2px}",
        p + "box input{width:24px;height:24px;margin:0;accent-color:var(--accent-link)}",
        p + "open{background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;cursor:pointer;min-height:24px;width:100%;overflow:hidden;text-overflow:ellipsis;display:block}",
        p + "nowrap " + p + "open{white-space:nowrap}",
        p + "open:hover," + p + "open:focus-visible{text-decoration:underline;text-decoration-color:var(--accent-link);text-underline-offset:2px}",
        p + "open[aria-expanded='true']{font-weight:600}",
        /* titleLink: a title that opens the row's side panel is underlined at rest, as a control is (Sam, 2026-10-09). */
        p + "tlink{color:var(--accent-link);text-decoration:underline;text-underline-offset:2px}",
        p + "sel td{background:var(--surface-opaque)}",
        p + "cur td{background:var(--surface-opaque);box-shadow:inset 0 2px 0 var(--accent-link),inset 0 -2px 0 var(--accent-link)}",
        p + "cur td:first-child{box-shadow:inset 4px 0 0 var(--accent-link),inset 0 2px 0 var(--accent-link),inset 0 -2px 0 var(--accent-link)}",
        p + "table tr" + p + "bandcur th{box-shadow:inset 4px 0 0 var(--accent-link)}",
        p + "drawer{display:flex;flex-direction:column;gap:4px;padding:6px 4px;max-width:960px;white-space:normal}",
        p + "dh{margin:0;font-weight:600;color:var(--text-strong)}",
        p + "dl{margin:0}",
        p + "dul{margin:0;padding-left:18px}",
        p + "table th{position:sticky}",
        p + "grip{position:absolute;top:0;right:0;width:24px;height:100%;min-height:24px;cursor:col-resize;z-index:3;touch-action:none}",
        p + "grip::after{content:'';position:absolute;top:20%;bottom:20%;right:0;width:1px;background:var(--border)}",
        p + "grip:hover::after," + p + "grip:focus-visible::after{width:3px;background:var(--accent-link)}",
        // On a touch screen the handle shows at rest, a finger's width to find (Sam on his phone, 2026-11-01). It lay over
        // the words of a narrow column, so a press on Courses dragged it instead of sorting: the words come first, and a
        // strip under them stays the handle's own.
        "@media (pointer:coarse){" + p + "grip{width:32px}" + p + "grip::after{width:3px;top:auto;bottom:4px;height:20px;background:var(--text-muted)}" +
          p + "table thead th{padding-bottom:28px}" + p + "table thead " + p + "sort{position:relative;z-index:4}}",
        p + "grip:focus-visible{outline:2px solid var(--focus-ring);outline-offset:-2px}",
        p + "nowrap td{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
        p + "nowrap " + p + "editrow td," + p + "nowrap " + p + "cf td{white-space:normal;overflow:visible}",
        p + "count " + w + "[aria-pressed='true']{font-weight:600}",
        p + "n{text-align:right;font-variant-numeric:tabular-nums}",
        p + "table " + w + "{font-size:.75rem;min-height:24px;min-width:24px;padding:0 2px}",
        p + "editrow td{background:var(--surface-opaque)}",
        p + "table tr" + p + "band th{position:static;text-align:left;font-weight:600;color:var(--text-strong);background:var(--surface-opaque);padding:8px 6px 2px;border-top:1px solid var(--border);border-bottom:0;white-space:normal}",
        p + "band " + m + "{font-weight:400;margin-left:8px}",
        p + "table tr" + p + "band-plain th{color:var(--text-muted);font-weight:400}",
        p + "band " + p + "gacts{display:inline-flex;gap:12px;margin-left:12px;font-weight:400}",
        // A link a spec puts in a band or a drawer (Open in SkyView) reads as the List's words do: underlined, 24px tall.
        p + "gacts a," + p + "drawer a{color:var(--accent-link);text-decoration:underline;text-underline-offset:3px;min-height:24px;display:inline-flex;align-items:center}",
        p + "gacts a:focus-visible," + p + "drawer a:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px}",
        // The Courses List's Move tab (coci_lookup.js) draws in this box.
        p + "move{position:sticky;bottom:0;z-index:3;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:flex-end;margin:6px 0;padding:8px;border:1px solid var(--border);border-radius:6px;background:var(--surface-opaque)}",
        p + "count{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:baseline;margin:2px 0 4px}",
        p + "sort{background:none;border:0;padding:0;font:inherit;font-weight:600;color:var(--text-strong);text-align:left;cursor:pointer;text-decoration:underline;text-underline-offset:2px;min-height:24px}",
        // The approved table header on a List that is not quiet (Sam, 2026-12-16, S823: "maybe no bold on headers"):
        // centered, the light blue band, plain dark blue words at normal weight, gentle gray lines, no gold.
        p + "table th" + p + "hd{text-align:center;background:var(--lib-head-bg);color:var(--seal-blue-text);font-weight:400;border-left:1px solid var(--border);border-right:1px solid var(--border)}",
        p + "table th" + p + "hd " + p + "sort{font-weight:400;color:inherit;text-align:center;text-decoration:none}",
        p + "dir{font-size:.6rem;margin-left:5px}" + p + "dir::after{content:attr(data-d)}",
        p + "cf td{background:var(--surface-opaque);padding:5px 4px 4px;border-bottom:1px solid var(--border)}",
        p + "cfin{width:100%;min-width:24px;box-sizing:border-box;font-size:.6875rem;min-height:24px}",
        "." + CL.vh + "{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
        // A phone keeps the fixed layout, so the column widths a drag sets apply; automatic layout sized the Title
        // column to its longest title, past the screen's edge, and ignored the grip (Sam on his phone, 2026-11-01).
        "@media (max-width:560px){" + p + "table{min-width:900px}}"
      ];
      // The side panel (S.panel): the table and the panel share the row, and on a narrow window the panel wraps below.
      rules = rules.concat([
        "." + P + "split{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}",
        "." + P + "split > ." + P + "wrap{flex:999 1 480px;min-width:0}",
        // The bottom bar (panel.below): under the List at its full width, as tall as its content; the page scrolls.
        "." + P + "stackb{display:grid;gap:14px}",
        "." + P + "panel." + P + "below{position:static;max-height:none;max-width:none;flex:none;width:auto;overflow:visible;border-top:2px solid var(--border-strong)}",
        "." + P + "panel." + P + "below > ." + P + "pbody{overflow:visible}",
        "." + P + "ptabs{display:flex;flex-wrap:wrap;gap:4px 20px;padding:0 16px;border-bottom:1px solid var(--border)}",
        "." + P + "ptab{font:inherit;background:none;border:0;border-bottom:3px solid transparent;margin-bottom:-1px;padding:6px 0;min-height:32px;color:var(--cobalt);cursor:pointer}",
        "." + P + "ptab[aria-selected=true]{color:var(--text-strong);font-weight:700;border-bottom-color:var(--cobalt)}",
        "." + P + "ptab:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px}",
        // The panel holds its place in the window while the page scrolls, and its top (the trail and the bar with Close)
        // stays put while its body scrolls inside it: one scroller (Sam, 2026-11-22, r-sidebars-resize-and-frozen-top-sam-2026-11-22:
        // "Side bar top rows all need to be frozen so the close button doesn't get lost on scroll").
        "." + P + "panel{position:sticky;top:8px;display:flex;flex-direction:column;max-height:calc(100vh - 16px);flex:1 1 420px;max-width:760px;min-width:0;box-sizing:border-box;background:var(--surface-opaque);border:1px solid var(--border-strong);border-radius:10px;overflow:hidden}",
        "." + P + "panel > ." + P + "pbody{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}",
        "." + P + "panel > ." + P + "trail, ." + P + "panel > ." + P + "pbar{flex:0 0 auto}",
        // The panel's left-edge grip: a 12px strip, quiet until hovered or focused.
        "." + P + "pgrip{position:absolute;left:0;top:0;bottom:0;width:12px;cursor:col-resize;touch-action:none;z-index:2}",
        "." + P + "pgrip:hover,." + P + "pgrip:focus-visible{background:var(--border-strong)}",
        "." + P + "pgrip:focus-visible{outline:2px solid var(--seal-blue);outline-offset:-2px}",
        // On a narrow window the panel wraps below the table at the full width, so a stored width never scrolls the page.
        // A row too narrow for the panel's minimum beside 360px of list stacks the same way (P + "cover", fitSplit).
        "@media (max-width: 900px){" + coverCss("") + "}", coverCss("." + P + "cover > "),
        "." + P + "trail{padding:6px 12px 0;font-size:.82rem;color:var(--text-muted);overflow-wrap:anywhere}",
        "." + P + "trail a{display:inline-block;min-height:24px;line-height:24px;color:var(--cobalt);text-underline-offset:3px}",
        "." + P + "trail-here{color:var(--text-strong)}",
        "." + P + "pbar{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 12px;border-bottom:1px solid var(--border);background:var(--surface-subtle)}",
        "." + P + "pt{font-weight:600;font-size:.85rem;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
        "." + P + "pt:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px}",
        "." + P + "pbody{padding:12px 16px 16px}",
        "." + P + "pdrawer{margin:12px 0 0;padding:10px 0 0;border-top:1px solid var(--border)}",
        // The panel's shared parts (panelHelp): the title, one line of facts, headings, a members table, folds.
        "." + P + "pn-h{margin:0 0 4px;font-family:'Playfair Display',Georgia,serif;font-size:clamp(1.25rem,2.1vw,1.7rem);line-height:1.15;color:var(--text-strong);overflow-wrap:anywhere}",
        "." + P + "pn-meta{margin:0 0 12px}",
        "." + P + "pn-q{margin:14px 0 4px;font-size:1.02rem;color:var(--text-strong)}",
        "." + P + "pn-wrap{overflow-x:auto;border:1px solid var(--border);border-radius:8px}",
        "." + P + "pn-table{width:100%;border-collapse:collapse;font-size:.86rem}",
        "." + P + "pn-table th{text-align:left;padding:6px 8px;background:var(--surface-subtle);border-bottom:1px solid var(--border-strong)}",
        "." + P + "pn-table th{position:relative}",
        "." + P + "pn-fixed{table-layout:fixed}",
        "." + P + "pn-grip{position:absolute;right:0;top:0;bottom:0;width:8px;cursor:col-resize;touch-action:none}",
        "." + P + "pn-grip:hover,." + P + "pn-grip:focus-visible{background:var(--border-strong)}",
        "." + P + "pn-f td{padding:4px 6px;background:var(--surface-opaque);border-bottom:1px solid var(--border)}",
        "." + P + "pn-fin{width:100%;box-sizing:border-box;min-height:24px;font:inherit;font-size:.78rem}",
        "." + P + "pn-table td{padding:6px 8px;border-bottom:1px solid var(--border);vertical-align:top;color:var(--text-body);overflow-wrap:anywhere}",
        "." + P + "pn-n{text-align:right;font-variant-numeric:tabular-nums}",
        "." + P + "pn-fold{margin-top:16px}",
        "." + P + "pn-fold > summary{cursor:pointer;min-height:24px;color:var(--cobalt);text-decoration:underline;text-underline-offset:3px;font-size:.9rem}",
        "." + P + "pn-fold > summary:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px}",
        "." + P + "pn-fbody{display:grid;gap:8px;margin-top:10px;min-width:0}",
        "." + P + "pn-fbody p{margin:0}",
        // The line over the List (api.line) and the fold of the tab's cards.
        "." + P + "linebar{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:baseline;justify-content:space-between;margin:12px 0 10px}",
        "." + P + "line{margin:0;display:flex;flex-wrap:wrap;gap:4px 0;align-items:baseline;color:var(--text-strong)}",
        "." + P + "sep{color:var(--text-muted);margin:0 .55em}",
        "." + P + "sepitem{display:flex;align-items:baseline;min-width:0;max-width:100%}",
        "." + P + "fold[hidden]{display:none}",
        // The tab's introduction folds with the summary (line's o.top); one rule for every Commons view.
        "[data-cmn-top-folded]{display:none !important}"
      ]);
      // The base every List shares: underlined words, muted and small text, the finder's box, the current filter
      // underlined.
      rules = rules.concat([
        "button" + w + "{all:unset;cursor:pointer;min-height:24px;color:var(--cobalt);text-decoration:underline;text-underline-offset:3px}",
        "button" + w + ":focus-visible{outline:2px solid var(--seal-blue);outline-offset:2px}",
        m + "{color:var(--text-muted)}",
        "." + CL.small + "{font-size:.88rem}",
        "." + CL.empty + "{color:var(--text-muted);margin:0}",
        "." + CL.search + "{min-width:0;padding:8px 12px;border:1px solid var(--border-strong);border-radius:6px;background:var(--surface);color:var(--text-body);font:inherit}",
        "." + CL.search + ":focus-visible{outline:2px solid var(--seal-blue);outline-offset:1px}",
        "." + CL.on + "{color:var(--text-strong);font-weight:600;text-decoration:underline;text-decoration-thickness:3px;text-decoration-color:var(--seal-blue-text);text-underline-offset:3px}"
      ]);
      document.head.appendChild(el("style", { id: P + "css", text: rules.join("\n") }));
    }

    /* The Commons stores a count's words in the plural, and its history keys a stall by them (kb/_build_commons_status.py
       WORDS_BEFORE), so one card is said here. */
    function oneCard(w) {
      return String(w || "").replace(/^common courses \(cards\) carry\b/, "common course (card) carries")
        .replace(/^common courses \(cards\) whose (.*) they carry\b/, "common course (card) whose $1 it carries")
        .replace(/^common courses \(cards\)/, "common course (card)");
    }
    /* The line of the reference's counts and the word that folds its cards (see the header). */
    function line(o) {
      var C = { bar: P + "linebar", line: P + "line", sep: P + "sep", li: P + "li", w: CL.w };
      var foldId = o.foldId || P + "fold", items = [];
      if (o.row) {
        lineItems(o.row).forEach(function (it) {
          if (it.n == null) { items.push(el("span", { text: "Could not be read: " + it.words })); return; }
          var text = fmt(it.n) + " " + (it.n === 1 ? oneCard(it.words) : it.words);
          items.push((o.control && o.control(it.open, text, C.li, C.w)) || el("span", { text: text }));
        });
      } else {
        // error: null while the read is out; "" or its words once it failed.
        items.push(el("span", { text: o.error != null ? "The Commons' figures could not be read" + (o.error ? " (" + o.error + ")" : "") : "Reading the Commons' figures" }));
      }
      var p = el("p", { cls: C.line });
      // A dot and the item after it are one piece, so a wrapped line never leaves the dot alone (phone, 2026-12-24).
      items.forEach(function (n, k) {
        if (!k) { p.appendChild(n); return; }
        p.appendChild(el("span", { cls: P + "sepitem" }, [el("span", { cls: C.sep, "aria-hidden": "true", text: "\u00b7" }), n]));
      });
      // The top of the page folds as one (Sam, 2026-11-05: "make the top cards section collapsible for all commons views.
      // that maximizes my focus on the list"): the summary's cards and the tab's introduction (o.top, CSS selectors).
      if (o.top && o.top.length) setTimeout(function () {
        o.top.forEach(function (sel) {
          Array.prototype.forEach.call(document.querySelectorAll(sel), function (n) {
            if (o.folded) n.setAttribute("data-cmn-top-folded", ""); else n.removeAttribute("data-cmn-top-folded");
          });
        });
      }, 0);
      var tid = foldId + "-w";
      var tog = word(o.folded ? "Show the top" : "Hide the top", function () {
        setTopFolded(!o.folded);
        if (o.onToggle) o.onToggle();
        var b = document.getElementById(tid); if (b) b.focus();
      }, { cls: C.w + " " + foldId + "-w", id: tid, "aria-expanded": o.folded ? "false" : "true", "aria-controls": foldId });
      return el("div", { cls: C.bar, role: "group", "aria-label": "The reference at a glance" }, [p, tog]);
    }

    var api = {
      render: renderList, redraw: redrawKeep, line: line, topFolded: topFolded, setTopFolded: setTopFolded, state: listState, rows: listRows, csv: listCsv, fold: listFold,
      filterBy: listFilterBy, colIndex: listColIndex,
      // Each filter's count as the filter bar shows it; a filter whose data is unread has none (never a 0).
      filterCounts: listFilterCounts,
      word: word, el: el, fmt: fmt, stamp: stamp, LIMIT: LIST_LIMIT
    };
    return api;
  }

  /* Whether the top of every Commons view is folded: one choice for all five (a fold is no filter, so it lasts across
     visits, CLAUDE.md "Tabs never remember a filter"). Storage may be blocked; the fold then lasts the page. */
  var arrivedAt = null;   // the List-filter address whose filter was last scrolled into view (once per arrival)
  var PANEL_KEY = "cplCommonsPanelW", panelMem, PANEL_MIN = 300, PANEL_MAX = 1100, VIEW_MIN = 360;
  /* A resize stops where VIEW_MIN of the list is left beside the panel (Sam, 2026-11-24: "sidebar should not cover the
     lower main window when resized. this is a rule for sidbars"); below 900px the window less a margin. */
  function panelMax(aside) {
    var vw = window.innerWidth || 1280, row = aside && aside.parentNode;
    if (vw < 900 || (row && row.classList && row.classList.contains((row.getAttribute("data-cl-split") || "cl-") + "cover"))) {
      return Math.max(PANEL_MIN, Math.min(PANEL_MAX, vw - 24));
    }
    var rw = row && row.getBoundingClientRect ? Math.round(row.getBoundingClientRect().width) : 0;
    return rw > 0 ? Math.max(PANEL_MIN, Math.min(PANEL_MAX, rw - VIEW_MIN)) : PANEL_MAX;
  }
  /* Stack the row where its width less the panel's minimum leaves under VIEW_MIN of list (fitSplit, S782). */
  function fitSplit(row) {
    if (!row || !row.isConnected || !row.getBoundingClientRect) return;
    var rw = Math.round(row.getBoundingClientRect().width);
    row.classList.toggle((row.getAttribute("data-cl-split") || "cl-") + "cover", rw > 0 && rw - PANEL_MIN < VIEW_MIN);
  }
  window.addEventListener("resize", function () {
    Array.prototype.forEach.call(document.querySelectorAll("[data-cl-split]"), fitSplit);
  });
  /* One ResizeObserver for every split row: a row narrowed by something other than the window (the hand-over panel
     taking its width beside the page) re-stacks too. Where the browser has none (jsdom), the window resize carries it. */
  var splitObs = typeof window.ResizeObserver === "function" ? new window.ResizeObserver(function (entries) {
    entries.forEach(function (e) { fitSplit(e.target); });
  }) : null;
  var splitRows = [];
  function watchSplit(row) {
    if (!splitObs) return;
    // A redraw replaces the row: drop the ones that have left the page, so the observer holds only live rows.
    splitRows = splitRows.filter(function (r) { if (r.isConnected) return true; splitObs.unobserve(r); return false; });
    splitObs.observe(row); splitRows.push(row);
  }
  function panelW() {
    if (panelMem === undefined) { try { panelMem = parseInt(window.localStorage.getItem(PANEL_KEY), 10) || null; } catch (e) { panelMem = null; } }
    return panelMem;
  }
  function setPanelW(w) {
    panelMem = w || null;
    try { if (panelMem) window.localStorage.setItem(PANEL_KEY, String(panelMem)); else window.localStorage.removeItem(PANEL_KEY); } catch (e) { /* storage blocked */ }
  }
  var TOP_KEY = "cplCommonsTopFolded", topMem = null, topTouched = false;
  /* A link that names a List filter (#coci-lookup/list/seedless, #program-requirements/list/unread) opens with the top folded, so the named filter and its rows are on the first screen
     (Commons Clarity's walk, #3447 item 6e; #3510 B1). The arrival folds for the visit only: nothing is stored, and the
     reader's own Show the top or Hide the top wins from then on. */
  var ARRIVE_RE = /^#([a-z0-9-]+)\/list\/([a-z0-9-]+)/i;
  function arrivalFilter() { var m = ARRIVE_RE.exec(String(location.hash || "")); return m ? { tab: m[1], f: m[2], key: m[0] } : null; }
  function topFolded() {
    if (!topTouched && arrivalFilter()) return true;
    if (topMem == null) { try { topMem = window.localStorage.getItem(TOP_KEY) === "1"; } catch (e) { topMem = false; } }
    return topMem;
  }
  function setTopFolded(v) {
    topMem = !!v; topTouched = true;
    try { window.localStorage.setItem(TOP_KEY, topMem ? "1" : "0"); } catch (e) { /* storage blocked */ }
  }
  /* The Commons' figures for every List: kb/status/commons.json, read once a visit (fresh reads it again). A failed read
     rejects with its words, and the line says it could not be read (S343), never a zero. */
  var COMMONS_URL = "kb/status/commons.json", commonsRead = null;
  function readCommons(fresh) {
    if (commonsRead && !fresh) return commonsRead;
    /* A read that never answers fails with words past its deadline instead of leaving "Reading the Commons' figures"
       up for good (COBIx #2921, S604). window.CPL_READ_TIMEOUT_MS overrides the 30 seconds (the tests use it). */
    var ms = Number(window.CPL_READ_TIMEOUT_MS) > 0 ? Number(window.CPL_READ_TIMEOUT_MS) : 30000;
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    commonsRead = new Promise(function (resolve, reject) {
      var timer = setTimeout(function () {
        if (ctl) { try { ctl.abort(); } catch (e) { /* already settled */ } }
        reject(new Error(COMMONS_URL + " did not answer within " + Math.round(ms / 1000) + " seconds"));
      }, ms);
      fetch(COMMONS_URL, { cache: "no-store", signal: ctl ? ctl.signal : undefined }).then(function (r) {
        if (!r.ok) throw new Error(COMMONS_URL + " answered " + r.status);
        return r.json();
      }).then(function (d) { clearTimeout(timer); resolve(d); }, function (e) { clearTimeout(timer); reject(e); });
    }).then(function (d) {
      if (!d || !Array.isArray(d.rows)) throw new Error(COMMONS_URL + " is not the Commons' status file");
      return d;
    });
    commonsRead.catch(function () { commonsRead = null; });
    return commonsRead;
  }
  function commonsRow(d, key) { return (d && Array.isArray(d.rows) ? d.rows : []).filter(function (r) { return r && r.key === key; })[0] || null; }
  /* A row's line: [{n, words, open}], the pair's count of its whole, the confirmed count, then each known issue. */
  function lineItems(row) {
    function fmt(n) { return Number(n).toLocaleString("en-US"); }
    function cut(w, re) { var s = String(w || ""), m = re.exec(s); return (m ? s.slice(0, m.index) : s).trim(); }
    var out = [], pairs = Array.isArray(row && row.pair) ? row.pair : [], p = pairs[0], c = pairs[1];
    if (p) out.push({ n: p.n, open: p.open, words: (p.of != null ? "of " + fmt(p.of) + " " : "") + cut(p.words, /\s*[(;:]/) });
    if (c) out.push({ n: c.n, open: c.open, words: cut(c.words, /\s*[,(;]/) });
    (Array.isArray(row && row.issues) ? row.issues : []).forEach(function (i) { out.push({ n: i.n, open: i.open, words: i.words }); });
    return out;
  }
  /* Check alignment's shared text tests (Sam, 2026-11-04: "We could use that feature on all our commons list views"):
     a name folded for comparison, and how close two names are (the words they share over the words either has).
     Program Requirements reads alignClose, to set a program's title beside COCI's. */
  function alignNorm(t) {
    return String(t == null ? "" : t).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9+#]+/g, " ")
      .replace(/\b(the|of|and|in|to|for|a|an)\b/g, " ").replace(/\s+/g, " ").trim();
  }
  function alignClose(a, b) {
    var A = alignNorm(a).split(" ").filter(function (w) { return w.length > 1; }), B = alignNorm(b).split(" ").filter(function (w) { return w.length > 1; });
    if (!A.length || !B.length) return 0;
    var inB = {}; B.forEach(function (w) { inB[w] = 1; });
    var seen = {}, both = 0;
    A.forEach(function (w) { if (inB[w] && !seen[w]) { both++; seen[w] = 1; } });
    var all = {}; A.concat(B).forEach(function (w) { all[w] = 1; });
    return both / Object.keys(all).length;
  }
  window.CPL_COMMONS_LIST = { create: create, topFolded: topFolded, setTopFolded: setTopFolded, LIMIT: LIST_LIMIT, readCommons: readCommons, commonsRow: commonsRow, lineItems: lineItems,
    alignNorm: alignNorm, alignClose: alignClose };
})();
