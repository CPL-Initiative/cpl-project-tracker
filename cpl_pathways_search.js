// cpl_pathways_search.js: a search of CPL Pathways, one row a pathway (Sam, 2026-12-27, on the mock of the nine views:
// "looks beautiful! yes, matching the mock is good").
//
// #cpl-pathways/search/<words>, and inside one college #cpl-pathways/college/<name>/search/<words>
// Each row is one pathway, or a program that stands alone, the one with the most credit first. A pathway gathers the
// programs a catalog prints apart. Pathways that name the work only among their careers come second, under their own
// heading; then the credentials of that name, each leading to the colleges that award credit for it. The List, with its
// filters, columns and spreadsheet, is one press away (#cpl-pathways/search/<words>/programs).
//
// cpl_pathways.js keeps the rows, the words and every address. It calls draw(ctx) when this view is on screen and again
// whenever its rows change. Of ctx this file reads:
//   words, college            what was typed, and the college it is asked of, or ""
//   rows                      [{ college, control, title, award, here, adopt, courses, low }], one a program of the list,
//                             the general education patterns left out; a count is null until it is known
//   absent                    the programs a college's current catalog does not print
//   find(words)               the List's own test of a row, so a search and its List never disagree
//   file()                    a promise of kb/status/program_ladders/search.json: every program once, in its pathway or
//                             alone, with the careers its record names. Without it each program stands alone.
//   hand(college, control)    what is written by hand for a pathway (cpl_pathways_data.js, `way`), or null
//   credentials, grantors     the Credential Catalog's own rows (library/adopt/adopt_data.json) and who awards each
//   reading, counting, failed the state of the list's read; trail, tools, go(to)
//
// `rows` here is the row a search and a college's page (cpl_pathways_college.js) both draw. What a row says of its credit
// is one program's own figure, never a sum over programs that share courses. A program nobody has counted says so.
// Test: tests/cpl_pathways_search.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_SEARCH) return;
  var FEW = 10, FEW_CAREERS = 5, FEW_CREDENTIALS = 3;
  var IN = "#tab-cpl-pathways .cplpf";
  var CSS = [
    /* The last word of the page scrolls clear of the floating Ask Sierra button. */
    "#tab-cpl-pathways .cplps, #tab-cpl-pathways .cplpc { padding-bottom:64px; }",
    IN + " .cplps-rows { list-style:none; margin:0; padding:0; }",
    IN + " .cplps-rows > li { display:grid; grid-template-columns:minmax(0, 1.6fr) minmax(0, 1fr) 190px; gap:4px 24px; align-items:center; padding:15px 0; border-top:1px solid var(--border); }",
    IN + " .cplps-rows > li:first-child { border-top:0; padding-top:2px; }",
    IN + " .cplps-rows > li:last-child { padding-bottom:0; }",
    IN + " .cplps-rows p { margin:0; overflow-wrap:anywhere; }",
    IN + " .cplps-rows b { color:var(--text-strong); white-space:nowrap; }",
    IN + " .cplps-t { font-weight:700; font-size:1.08rem; color:var(--text-strong); overflow-wrap:anywhere; }",
    IN + " .cplps-t.cplpf-word { color:var(--cobalt); }",
    IN + " .cplps-rows > li > .cplpf-word { justify-self:end; font-weight:700; font-size:1.08rem; }",
    IN + " .cplps-rows > li > .cplpf-go { justify-self:end; white-space:nowrap; }",
    IN + " .cplps-rows > li > .cplps-acts { justify-self:end; display:flex; flex-wrap:wrap; align-items:center; gap:8px 18px; }",
    IN + " .cplps-tags { list-style:none; display:flex; flex-wrap:wrap; gap:4px 6px; margin:5px 0 0; padding:0; }",
    IN + " .cplps-tags li { padding:1px 10px; border:1px solid var(--cobalt-on-dark); border-radius:14px; font-size:.9rem; color:var(--seal-blue-text); overflow-wrap:anywhere; }",
    IN + " .cplps-rows .cplps-low { grid-column:1 / -1; margin-top:2px; font-size:.94rem; color:var(--text-muted); }",
    IN + " .cplps-rows .cplps-names { grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:2px 18px; margin-top:6px; }",
    IN + " .cplps-rows .cplps-names[hidden] { display:none; }",
    IN + " .cplps-more { margin:20px 0 0; display:flex; flex-wrap:wrap; gap:2px 22px; }",
    // a card's heading with its buttons at the other end; on a narrow screen they stand under it
    IN + " .cplps-top { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px 28px; margin:0 0 8px; }",
    IN + " .cplps-top > :first-child { margin:0; }",
    IN + " .cplps-top .cplps-more { align-items:center; margin:0; gap:10px 16px; }",
    IN + " .cplps-top .cplpf-go { width:auto; }",   // side by side on a narrow screen too, where a button on its own takes the line
    IN + " .cplps-foot { margin:12px 0 0; }",
    IN + " .cplps-again { display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:12px; align-items:end; max-width:640px; margin-top:16px; }",
    IN + " .cplps-gone { margin:20px 0 0; }",
    IN + " .cplps-gone > summary { min-height:24px; font-weight:700; color:var(--cobalt); cursor:pointer; }",
    IN + " .cplps-gone > summary:hover, " + IN + " .cplps-gone > summary:focus-visible { text-decoration:underline; text-underline-offset:3px; }",
    IN + " .cplps-gone .cplps-rows { margin-top:8px; }",
    IN + " .cplps-gone .cplps-rows > li { grid-template-columns:minmax(0, 1fr); }",
    /* One column where the page is narrow, whatever the window, the row's control last. */
    "@container cplpf (max-width:760px) { " + IN + " .cplps-rows > li { grid-template-columns:minmax(0, 1fr); gap:6px; } " + IN + " .cplps-rows > li > .cplpf-word, " + IN + " .cplps-rows > li > .cplps-acts, " + IN + " .cplps-rows > li > .cplpf-go { justify-self:start; order:1; } " + IN + " .cplps-rows .cplps-names { order:2; } " + IN + " .cplps-rows > li > .cplpf-go { width:100%; } " + IN + " .cplps-again { grid-template-columns:minmax(0, 1fr); } }"
  ].join("\n");
  function kit() { return window.CPL_PATHWAYS_FRAME; }
  function words() { return window.CPL_PATHWAYS_WAY.words; }
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }
  // The programs a credential counts toward, under its row and as wide as it: the program, its courses, the way in.
  var AT = "#tab-cpl-pathways .cplps-in";
  var HERE = [
    AT + " { grid-column:1 / -1; margin-top:12px; padding:12px 16px 4px; border-radius:10px; background:color-mix(in srgb, var(--cobalt-on-dark) 16%, var(--surface-opaque)); }",
    AT + " > p { margin:0 0 4px; }",
    AT + " ul { list-style:none; margin:0; padding:0; }",
    AT + " li { display:grid; grid-template-columns:minmax(0, 1.1fr) minmax(0, 1fr) auto; gap:4px 20px; align-items:center; padding:10px 0; border-top:1px solid var(--border); }",
    AT + " li p { margin:0; }",
    "@container cplpf (max-width:760px) { " + AT + " li { grid-template-columns:minmax(0, 1fr); } }"
  ].join("\n");
  function ensureCss() {
    kit().ensureCss();
    if (document.getElementById("cplps-css")) return;
    var st = document.createElement("style");
    st.id = "cplps-css"; st.textContent = CSS + "\n" + HERE;
    document.head.appendChild(st);
  }

  /* ── The pathways ──
     A pathway: { college, id, name, title, hand, stops }. name is the file's title and title what a reader sees, the
     hand-drawn one where there is one. A stop: { level, control, title, careers, note, row }, row the list's own. */
  var LEVELS = ["before", "certificate", "other", "associate", "bachelor"];
  var ONE = { before: "noncredit program", certificate: "certificate", other: "program", associate: "associate degree", bachelor: "bachelor’s degree" };
  function made(college, id, name, stops, hand) { return { college: college, id: String(id), name: name || "", title: hand ? hand.title : name || "", hand: hand || null, stops: stops }; }
  /* ways: [{ college, id, title, stops: [{ level, control, title, careers, note }] }], a level by its name in the files.
     Every program of `rows` is in one row and no more: a bachelor's that several pathways reach counts in the first, one
     the files do not hold yet stands alone. A stop the list does not hold is no stop, except the bachelor's degree a
     pathway reaches. */
  function gather(ways, rows, hand) {
    var W = words(), byId = {}, used = {}, out = [];
    function key(college, control) { return college + "|" + control; }
    function level(row, said) { var l = row ? W.level(row.award) : said === "noncredit" ? "before" : said; return ONE[l] ? l : "other"; }
    rows.forEach(function (r) { byId[key(r.college, r.control)] = r; });
    (ways || []).forEach(function (w) {
      var stops = [], live = false;
      w.stops.forEach(function (s) {
        var k = key(w.college, s.control), row = s.control ? byId[k] : null, l = level(row, s.level);
        if (row && used[k] || !row && l !== "bachelor") return;
        if (row) { used[k] = true; live = true; }
        stops.push({ level: l, control: s.control || null, title: row ? row.title : s.title || "", careers: s.careers || [], note: s.note || "", row: row });
      });
      if (live) out.push(made(w.college, w.id, stops.length > 1 && w.title || stops[0].title, stops, stops.length > 1 && hand ? hand(w.college, w.id) : null));
    });
    rows.forEach(function (r) {
      if (!used[key(r.college, r.control)]) out.push(made(r.college, r.control, r.title, [{ level: level(r), control: r.control, title: r.title, careers: [], note: "", row: r }]));
    });
    return out;
  }
  /* The one figure a row prints, and the record it opens: of the pathway's programs with a course that counts (key "here")
     or one to open ("adopt"), the one that lists the most courses; with neither, the longest. */
  function figure(p, key) {
    var on = [], all = [];
    p.stops.forEach(function (s) { var r = s.row; if (r && r[key] != null && r.courses > 0) { all.push(r); if (r[key] > 0) on.push(r); } });
    return (on.length ? on : all).slice().sort(function (a, b) { return b.courses - a.courses; })[0] || null;
  }
  function counts(p, key) { var r = figure(p, key); return r ? r[key] : 0; }
  // Most first; of as many, the larger share of its courses. Where no course earns credit yet, the most another college credits.
  function most(key) {
    return function (a, b) {
      var x = figure(a, key), y = figure(b, key), n = x ? x[key] : -1, m = y ? y[key] : -1;
      return m - n || (n > 0 ? m / y.courses - n / x.courses : n < 0 || key === "adopt" ? 0 : counts(b, "adopt") - counts(a, "adopt")) || a.title.localeCompare(b.title) || a.college.localeCompare(b.college);
    };
  }
  function opens(p, key) {
    var r = figure(p, key), first = p.stops.filter(function (s) { return s.row; })[0];
    return { college: p.college, control: p.hand ? p.hand.control : r ? r.control : first ? first.control : p.id };
  }

  /* ── A row's words ── */
  function an(t) { return (/^[aeiou]/i.test(t) ? "an " : "a ") + t; }
  // "High school to a bachelor's degree and a career", as it is written by hand; else what the pathway holds, counted.
  function holds(p) {
    var W = words(), n = {}, list = [];
    if (p.hand && p.hand.lead) return W.upper(p.hand.lead.replace(/^from /, "").replace(/,.*$/, ""));
    p.stops.forEach(function (s) { n[s.level] = (n[s.level] || 0) + 1; });
    LEVELS.forEach(function (l) { if (n[l]) list.push(n[l] === 1 ? an(ONE[l]) : W.lower(W.spell(n[l])) + " " + ONE[l] + "s"); });
    return W.upper(W.said(list));
  }
  // A program that stands alone, by its award: "certificate", "A.A.-T degree".
  function kind(p) {
    var s = p.stops[0], short = s.row ? words().award(s.row.award) : "";
    return short ? short + " degree" : ONE[s.level];
  }
  // The same of an award alone, at the start of a line.
  function called(award) { var short = words().award(award); return short ? short + " degree" : words().upper(ONE[words().level(award)] || ONE.other); }
  /* The stops of the first row, a word each: "Reinforcing certificate", the part of its title the pathway's does not say. */
  function tags(p) {
    var by = {}, out = [];
    p.stops.forEach(function (s) { (by[s.level] = by[s.level] || []).push(s); });
    function own(s) {
      var t = s.title, rest = t.toLowerCase().indexOf(p.name.toLowerCase()) === 0 ? t.slice(p.name.length).replace(/^[\s,:;–—-]+/, "") : t;
      return rest ? rest + (/certificate$/i.test(rest) ? "" : " certificate") : "Certificate";
    }
    LEVELS.forEach(function (l) {
      var list = by[l] || [], when = null;
      if (l === "certificate" && list.length && list.length < 4) list.forEach(function (s) { out.push(own(s)); });
      else if (list.length > 1) out.push(num(list.length) + " " + ONE[l] + "s");
      else if (list.length) {
        if (l === "bachelor") when = /\b(Spring|Summer|Fall|Winter) \d{4}\b/.exec(list[0].note + " " + ((p.hand && (p.hand.stops || {}).bachelor || {}).text || ""));
        out.push(words().upper(ONE[l]) + (when ? ", " + when[0] : ""));
      }
    });
    return out;
  }
  function courses(n, all) { return n < all ? num(n) + " of " + num(all) + " courses" : all === 1 ? "Its one course" : "All " + num(all) + " courses"; }
  /* key: "here", what earns credit now; "adopt", what a college could open; "there", for a student where nothing counts
     yet, what earns credit at another college. */
  function credit(p, key, counting) {
    var F = kit(), by = key === "here" ? "here" : "adopt", r = figure(p, by), n = r ? r[by] : 0;
    if (!r) return [p.stops.some(function (s) { return s.row && s.row[by] == null; }) ? counting ? "Counting CPL" : "CPL not counted yet" : "No courses listed"];
    if (n) return [F.el("b", null, courses(n, r.courses)), key === "here" ? (n === 1 ? " has CPL" : " have CPL") : key === "there" ? (n === 1 ? " has" : " have") + " CPL at another college" : (r.here * 2 > r.courses ? " could take another credential" : " could take CPL")];
    return key === "adopt" && r.here ? credit(p, "here", counting) : ["No course has CPL yet"];
  }
  /* A record whose confidence bar is low says so on its row (Sam, 2026-11-28: a bar and a public flag). A pathway shows its
     lowest, by the program's own title, or its award where that is the pathway's title too. What the checks found is the
     college's to read; a student or a partner reads who has the final word (Sam, 2026-12-31: "so they consult their college
     catalog and counselors for authoritative info"). */
  function low(p) {
    var F = kit(), at = null;
    p.stops.forEach(function (s) { if (s.row && s.row.low && (!at || s.row.low.bar < at.row.low.bar)) at = s; });
    if (!at) return null;
    var says = F.say.view === "college" && !F.say.partner ? at.row.low.says.join(" ") : "Confirm with the college's catalog and a counselor.";
    return F.el("p", "cplps-low", [p.stops.length > 1 ? (at.title === p.title ? words().upper(ONE[at.level]) : at.title) + ": " : null, bar(at.row.low.bar), says ? ". " + says : null]);
  }
  function bar(n) { return window.CPL_PATHWAYS_TAB.parts.confidence(n); }
  /* o: go(to); key, the figure it prints; where, the college's name leads its line; first, its control is the page's next
     step; tags, its stops as words; more, a line of its own; control, the control's words where they are not the row's;
     kind, what one program is, where its award does not say it. */
  function row(p, o) {
    var F = kit(), several = p.stops.length > 1, to = opens(p, o.key === "here" ? "here" : "adopt"), line = [], list;
    function open() { o.go(to); }
    var t = F.word(p.title, open), go = o.control || (several ? "Open the pathway" : o.first ? "Open the program" : "Open");
    t.className += " cplps-t";
    if (o.where) line.push(F.word(p.college, function () { o.go({ college: p.college }); }), ". ");
    line.push((several ? holds(p) : o.where ? "One " + kind(p) : o.kind || words().upper(kind(p))) + (o.among && several ? ", " + o.among + " among them" : "") + (o.where ? "." : ""));
    if (o.tags && several) { list = F.el("ul", "cplps-tags", tags(p).map(function (x) { return F.el("li", null, x); })); list.setAttribute("aria-label", "Its stops"); }
    go = (o.first ? F.next : F.word)(go, open);
    go.setAttribute("aria-label", go.textContent + ": " + p.title + (o.where ? ", " + p.college : ""));
    return F.el("li", null, [F.el("div", null, [t, F.el("p", null, line), o.more ? F.el("p", null, o.more) : null, list]), F.el("p", null, credit(p, o.key, o.counting)), go, low(p)]);
  }
  /* A list of rows: the first `few`, and a word that brings the next where the reader is, or, with `all`, the rest. */
  function listed(items, few, draw, all) {
    var F = kit(), ul = F.el("ul", "cplps-rows"), at = 0, more = F.el("p", "cplps-more"), b = F.word("", function () { var n = at; add(all ? items.length : 20); var t = ul.children[n].querySelector("button, a"); if (t) t.focus(); });
    function add(n) {
      items.slice(at, at + n).forEach(function (x, i) { ul.appendChild(draw(x, at + i)); });
      at = Math.min(items.length, at + n);
      b.hidden = at >= items.length;
      b.textContent = b.hidden ? "" : all || "Show " + num(Math.min(20, items.length - at)) + " more of " + num(items.length);
    }
    more.appendChild(b);
    add(few);
    return { ul: ul, more: more, left: function () { return items.length - at; } };
  }
  /* The programs a college's current catalog does not print (Sam, 2026-11-28): in no count, each with its low bar and the
     reason. Only the college's word says that a program is taught out, so nothing here does. */
  function gone(list, where) {
    if (!list.length) return null;
    var F = kit(), l = listed(list, FEW, function (a) {
      var what = [called(a.award), where ? a.college : ""].filter(Boolean).join(", ");
      return F.el("li", null, [F.el("div", null, [F.el("span", "cplps-t", a.title), F.el("p", null, what + ", control number " + a.control + "."), F.el("p", "cplps-low", [bar(a.bar), ". " + a.says.join(" ")])])]);
    });
    var head = F.el("summary", null, "Not in current catalog (" + num(list.length) + ")");
    head.title = "Active on the state’s list, and in no figure on this page.";
    return F.el("details", "cplps-gone", [head, F.el("p", "cplpf-quiet", "Ask the college before you plan on " + (list.length === 1 ? "it." : "one.")), l.ul, l.more]);
  }

  /* ── The search ── */
  // search.json's rows: [college, id, title, [[level, control number, title, careers?], ...], reaches?], a college and a level by place.
  // A title COCI prints in capitals reads in title case here too, by the tab's one rule; the file keeps COCI's print.
  function shown(title) { var tab = window.CPL_PATHWAYS_TAB || {}; return tab._shownTitle ? tab._shownTitle(title) : title; }
  function waysIn(file, college) {
    if (!file || !Array.isArray(file.rows)) return [];
    var at = college ? file.colleges.indexOf(college) : -1;
    return file.rows.filter(function (r) { return at < 0 ? !college : r[0] === at; }).map(function (r) {
      return { college: file.colleges[r[0]], id: r[1], title: shown(r[2]), stops: r[3].map(function (s) { return { level: file.levels[s[0]] || "other", control: s[1], title: shown(s[2]), careers: s[3] }; }) };
    });
  }
  /* What the words find: { named, programs, all, work }. named: the pathways that hold a program of that name, most credit
     first; programs: how many, the rows the List shows for the same words; all: how many programs those pathways hold;
     work: the pathways that name it only among their careers. */
  var split = Object.create(null);   // a title or a college once cut into its words: the next search reads the same ones
  function cut(t) { return split[t] || (split[t] = kit().wordsOf(t)); }
  function found(ctx, file) {
    var F = kit(), has = ctx.find(ctx.words), S = F.seek(ctx.words), named = [], work = [], n = 0, all = 0;
    function carries(title, college) { return S.finds({ words: cut(title), whole: cut(college) }); }
    gather(waysIn(file, ctx.college), ctx.rows.filter(function (r) { return !ctx.college || r.college === ctx.college; }), ctx.hand).forEach(function (p) {
      var mine = p.stops.filter(function (s) { return s.row && has(s.row); });
      if (mine.length || carries(p.title, p.college) || p.stops.some(function (s) { return !s.row && carries(s.title, p.college); })) {
        p.among = mine.length && !carries(p.title, p.college) ? mine[0].title : "";
        n += mine.length; all += p.stops.filter(function (s) { return s.row; }).length;
        named.push(p);
        return;
      }
      var seen = {};
      p.stops.forEach(function (s) { (s.careers || []).forEach(function (c) { if (carries(c, p.college)) seen[String(c).toLowerCase()] = c; }); });
      p.work = Object.keys(seen).map(function (k) { return seen[k]; });
      if (p.work.length) work.push(p);
    });
    return { named: named.sort(most("here")), programs: n, all: all, work: work.sort(most("here")) };
  }
  function lead(ctx, got, creds) {
    var W = words(), at = {}, on = {}, n, h;
    if (ctx.failed) return "";
    if (!got) return "Reading the programs…";
    if (credentialLeads(ctx, creds) && !here(creds[0])) return creds[0].t + " earns no CPL at " + ctx.college + " yet. " + W.many(creds[0].n, "college") + (creds[0].n === 1 ? " awards it." : " award it.");
    if (credentialLeads(ctx, creds)) return creds[0].t + " earns " + (creds[0].u ? "up to " + W.amount(creds[0].u, null, "units") : "credit") + " at " + ctx.college + ".";
    got.named.forEach(function (p) { at[p.college] = true; if (counts(p, "here")) on[p.college] = true; });
    n = Object.keys(at).length; h = Object.keys(on).length;
    if (ctx.college || n === 1 && got.named.length > 1) {
      n = got.named.length; h = got.named.filter(function (p) { return counts(p, "here"); }).length;
      if (n) return W.many(n, "pathway") + " at " + (ctx.college || got.named[0].college) + "." + (h ? " CPL counts in " + (h < n ? num(h) + " of them." : n === 1 ? "it." : "all of them.") : "");
    }
    if (n) return n === 1 ? "One college offers it." + (h ? " CPL counts there." : "") : num(n) + " colleges offer it." + (h ? " CPL counts at " + (h < n ? num(h) + " of them." : n === 2 ? "both." : "all of them.") : "");
    if (creds && creds.length) return W.many(creds.length, "credential") + " by that name" + (creds.length === 1 ? " earns" : " earn") + " CPL" + (ctx.college ? " at a California community college." : ".");
    return "";
  }

  var V = null, now = null, file, got = null;   // file: undefined while it is read, null where it could not be
  function make() {
    var F = kit();
    ensureCss();
    V = { box: F.el("section", "cplpf-box"), foot: F.el("p", "cplpf-quiet cplps-foot"), work: F.el("section", "cplpf-box"), creds: F.el("section", "cplpf-box"), schools: F.el("section", "cplpf-box"), gone: F.el("div") };
    V.page = F.el("div", "cplpf cplps", [V.box, V.foot, V.work, V.creds, V.schools, V.gone]);
  }
  function fill(host, kids) {
    kit().clear(host);
    kids.forEach(function (k) { if (k) host.appendChild(typeof k === "string" ? document.createTextNode(k) : k); });
    host.hidden = !host.firstChild;
  }
  function heading(t) { return kit().el("h3", "cplpf-h2", t); }
  function here(c) { return c.st === "Earns CPL here" ? 1 : 0; }
  // The credentials the words name, by title or issuer, the ones most colleges award first.
  function credentialsOf(ctx) {
    var c = ctx.credentials(ctx.college), has;
    if (!c) return null;
    has = ctx.carries(ctx.words);
    // At a college, what earns credit there comes before what could.
    return c.here.concat(c.could).filter(has).sort(function (a, b) { return (ctx.college ? here(b) - here(a) : 0) || b.n - a.n || a.t.localeCompare(b.t); });
  }
  /* The words found no program by name: one sentence, then what carries them, or each word alone with what it finds, then
     another try. A short number alone names nothing: it is in every award's range of units. */
  function paintNone(ctx, creds) {
    var F = kit(), p = F.el("p", "cplpf-big", "No program" + (ctx.college ? " at " + ctx.college : "") + " is named “" + ctx.words + "”. "), parts = ctx.words.split(/\s+/), any = got.work.length || creds && creds.length;
    p.setAttribute("role", "status");
    if (any) p.appendChild(document.createTextNode((got.work.length ? "These pathways lead to it." : "Credentials carry that name.") + " "));
    else if (parts.length > 1) parts.forEach(function (w) {
      var has = ctx.find(w), n = /^\d{1,4}$/.test(w) ? 0 : ctx.rows.filter(function (r) { return (!ctx.college || r.college === ctx.college) && has(r); }).length;
      if (!n) return;
      any = true;
      p.appendChild(F.word(ctx.titled(w) + " (" + num(n) + ")", function () { ctx.go({ college: ctx.college, words: w }); }));
      p.appendChild(document.createTextNode(" "));
    });
    if (ctx.college) p.appendChild(F.word("Search every college", function () { ctx.go({ words: ctx.words }); }));
    else if (!any) p.appendChild(document.createTextNode("Try a shorter word or the field’s name."));
    var input = F.el("input"), label = F.el("label", null, ["Career, program or credential", input]), go = F.next("Find pathways"), form = F.el("form", "cplps-again", [label, go]);
    input.type = "search"; input.value = ctx.words; input.autocomplete = "off"; input.setAttribute("enterkeyhint", "search");
    go.type = "submit";
    if (credentialLeads(ctx, creds)) { go.classList.add("second"); p = null; }   // the page's answer and its next step are the credential's
    form.setAttribute("role", "search"); form.setAttribute("aria-label", "Search again");
    form.addEventListener("submit", function (e) { e.preventDefault(); var t = input.value.replace(/\s+/g, " ").trim(); if (t) ctx.go({ college: ctx.college, words: t }); else input.focus(); });
    fill(V.box, [p, form]);
  }
  /* What a reader holds comes before the programs that only share its words: POST at Chaffey College is a certificate
     that earns 9 courses there, and a program in Post Production (Sam, 2026-12-29). */
  function credentialLeads(ctx, creds) {
    if (!(ctx.college && creds && creds.length)) return false;
    if (here(creds[0])) return !!(ctx.have || got && !got.named.some(function (p) { return counts(p, "here") > 0; }));
    // A credential the college could award credit for leads where no program there carries the words (POST at Fresno City).
    return !!(creds[0].course && creds[0].n && (ctx.have || got && !got.named.length));
  }
  function paint(ctx, creds) {
    var led = credentialLeads(ctx, creds);
    V.page.insertBefore(V.creds, led ? V.box : V.gone);
    var F = kit(), W = words(), key = F.say.view === "college" ? "adopt" : "here", where = !ctx.college;
    function list(host, items, few, more) {
      var out = listed(items, few, function (p, i) {
        return row(p, { go: ctx.go, key: key, where: where, counting: ctx.counting, control: "Open the pathway", first: !led && !more && !i, tags: !more && !i, among: p.among, more: more ? more(p) : null });
      });
      fill(host, [more ? heading("Pathways to this career") : null, out.ul, out.left() ? out.more : null]);
    }
    if (got.named.length) list(V.box, got.named, FEW); else paintNone(ctx, creds);
    // The List the word opens holds this many programs. A pathway gathers several, and its hover says so.
    var every = F.word(got.programs > 1 ? "See all " + num(got.programs) + " programs" : got.programs ? "See as a list" : "See all programs", function () { ctx.go(got.programs ? { college: ctx.college, words: ctx.words, list: true } : { college: ctx.college, list: true }); });
    if (got.programs > 1 && got.all > got.named.length) every.title = "The catalogs print " + num(got.programs) + " programs by this name. A pathway gathers several.";
    fill(V.foot, [every]);
    if (got.work.length) list(V.work, got.work, FEW_CAREERS, function (p) { return "Careers: " + W.said(p.work.slice(0, 3)) + "."; }); else fill(V.work, []);
    var S = F.seek(ctx.words);
    fill(V.gone, [gone(ctx.absent.filter(function (a) { return (!ctx.college || a.college === ctx.college) && S.finds({ words: F.wordsOf(a.title), whole: F.wordsOf(a.college + " " + a.control) }); }), where)]);
  }
  /* A credential leads to the colleges that award credit for it. The file names no program for a credential statewide, so
     none is claimed. */
  // A credential's name opens its page (cpl_pathways_credential.js).
  function named(c, ctx) { var b = kit().word(c.t, function () { ctx.go({ college: ctx.college, cred: c.t }); }); b.classList.add("cplps-t"); return b; }
  function paintCredentials(ctx, creds) {
    var F = kit(), W = words();
    if (!creds || !creds.length) { fill(V.creds, []); return; }
    var led = credentialLeads(ctx, creds);
    var l = listed(creds, FEW_CREDENTIALS, function (c, i) {
      if (ctx.college && here(c)) return earnsHere(c, ctx, led && !i);
      var by = grantors(c, ctx), names = by.names, b = by.see;
      if (led && !i) return couldEarn(c, ctx, by);
      return F.el("li", null, [F.el("div", null, [named(c, ctx), c.i ? F.el("p", null, c.i) : null]),
        F.el("p", null, [ctx.college ? (c.st === "Earns CPL here" ? "It earns CPL here. " : W.short(ctx.college) + " teaches " + taught(c.course) + ". ") : null, F.el("b", null, W.many(c.n, "college")), c.n === 1 ? " gives CPL." : " give CPL."]),
        c.n ? b : null, names]);
    });
    var as = F.word("See all credentials", function () { ctx.go({ college: ctx.college, words: ctx.words, lens: "creds" }); });
    l.more.appendChild(as);
    fill(V.creds, [heading(ctx.college && !creds.some(here) ? "Credentials" : "Credentials that earn CPL"), l.ul, l.more]);
  }
  // The adult schools and noncredit programs the words name, each opening its own page (cpl_pathways_school.js).
  function paintSchools(ctx) {
    var S = window.CPL_PATHWAYS_SCHOOL, F = kit(), found = S && S.named && !ctx.college && ctx.words ? S.named(ctx.words) : [];
    if (!found) S.load().then(function (ok) { if (ok && now === ctx) paintSchools(ctx); });
    if (!found || !found.length) { fill(V.schools, []); return; }
    var l = listed(found, FEW_CREDENTIALS, function (s) {
      var b = F.word(s.school, function () { ctx.go({ college: "", site: s.school }); });
      b.classList.add("cplps-t");
      return F.el("li", null, [F.el("div", null, [b]), F.el("p", null, s.adult ? "Adult school" : "Noncredit program"), F.el("p", null, s.region)]);
    });
    fill(V.schools, [heading("Adult schools and noncredit programs"), l.ul, l.more]);
  }
  // The colleges that award credit for a credential, opened in its own row.
  function grantors(c, ctx) {
    var F = kit(), names = F.el("p", "cplps-names"), b = F.word("See the colleges", function () {
      var open = b.getAttribute("aria-expanded") !== "true";
      if (open && !names.firstChild) ctx.grantors(c.t).forEach(function (n) { names.appendChild(F.word(n, function () { ctx.go({ college: n }); })); });
      names.hidden = !open;
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
    names.hidden = true; names.id = "cplps-by-" + (++ids);
    b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", names.id); b.setAttribute("aria-label", "See the colleges that give CPL for " + c.t);
    return { see: b, names: names };
  }
  /* The credential that leads where the college awards no credit for it yet: the courses it could earn there, the programs
     that list them, the request, and the colleges that award it now. */
  function couldEarn(c, ctx, by) {
    var F = kit(), W = words(), codes = String(c.course).split(/\s*,\s*/).filter(Boolean).sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); }), box = F.el("div", "cplps-in"), ask = F.next("Request Adopt", function () { ctx.adopt(c, ask); });
    ask.setAttribute("aria-label", "Request Adopt: " + c.t + " at " + ctx.college);
    fill(box, [F.el("p", "cplpf-quiet", "Reading the programs\u2026")]);
    ctx.listing(codes).then(function (list) { fill(box, list.length ? programsList(list, ctx, false, "Could count in " + W.many(list.length, "program")) : []); },
      function () { fill(box, [F.el("p", null, "The programs did not load. Reload to try again.")]); });
    return F.el("li", "cplps-here", [F.el("div", null, [named(c, ctx), c.i ? F.el("p", null, c.i) : null]),
      F.el("p", null, [F.el("b", null, "Could earn " + W.many(codes.length, "course")), ": " + W.said(codes.length > 6 ? codes.slice(0, 5).concat(num(codes.length - 5) + " more") : codes)]),
      F.el("p", "cplps-acts", [ask, by.see]), by.names, box]);
  }
  // The programs of the college on screen that hold some courses, each with the way into its pathway.
  function programsList(list, ctx, first, says) {
    var F = kit(), W = words();
    return [F.el("p", null, says || W.many(list.length, "program") + " at " + ctx.college), F.el("ul", null, list.map(function (p, i) {
      var go = function () { ctx.go({ college: ctx.college, control: p.control }); }, way = first && !i ? F.next("Open the pathway", go) : F.word("Open the pathway", go);
      way.setAttribute("aria-label", "Open the pathway: " + p.title + ", " + p.award);
      return F.el("li", null, [F.el("div", null, [F.el("b", null, p.title), F.el("p", null, W.award(p.award) || p.award)]), F.el("p", null, [F.el("b", null, W.many(p.codes.length, "course") + ": "), W.said(p.codes)]), way]);
    }))];
  }
  /* A credential that earns credit at the college on screen: how much, in which courses, and the programs those courses
     count toward, each with the way into its pathway. The first one opens by itself when it leads the page. */
  function earnsHere(c, ctx, open) {
    var F = kit(), W = words(), e = earned(c.course), box = F.el("div", "cplps-in"), b = F.word("See programs", function () { show(b.getAttribute("aria-expanded") !== "true"); });
    b.setAttribute("aria-label", "See programs that count " + c.t); box.hidden = true; box.id = "cplps-in-" + (++ids);
    b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", box.id);
    function show(on) {
      box.hidden = !on; b.setAttribute("aria-expanded", on ? "true" : "false"); b.textContent = on ? "Hide programs" : "See programs"; b.setAttribute("aria-label", b.textContent + " that count " + c.t);
      if (!on || box.firstChild) return;
      fill(box, [F.el("p", "cplpf-quiet", "Reading the programs\u2026")]);
      ctx.countsIn(c.t).then(function (list) {
        if (!list.length) return fill(box, [F.el("p", null, "No program on file at " + ctx.college + " lists these courses. Ask the college how the units count.")]);
        fill(box, programsList(list, ctx, open));
      }, function () { fill(box, [F.el("p", null, "The programs did not load. Reload to try again.")]); });
    }
    if (open) show(true);
    return F.el("li", "cplps-here", [F.el("div", null, [named(c, ctx), c.i ? F.el("p", null, c.i) : null]),
      F.el("p", null, [F.el("b", null, c.u ? "Up to " + W.amount(c.u, null, "units") : "Earns CPL"), e.n ? ", " + (e.more ? W.many(e.n, "course") : W.said(e.codes)) : null]), b, box]);
  }
  // "CJ 4: 3 hours in Community Relations; CJ 51: 3 hours in Introduction to Corrections; and 6 more", as the Catalog lists them.
  function earned(list) {
    var codes = [], more = 0;
    String(list || "").split(/\s*;\s*/).forEach(function (x) { var m = /^and (\d+) more$/.exec(x); if (m) more = Number(m[1]); else if (x) codes.push(x.split(":")[0].trim()); });
    return { codes: codes, more: more, n: codes.length + more };
  }
  var ids = 0;
  // The Catalog's list of a college's courses for a credential: "CIS 101, CIS 170A and CIS 170B".
  function taught(list) {
    var a = String(list || "").split(/\s*,\s*/).filter(Boolean);
    return !a.length ? "a matching course" : words().said(a.length > 4 ? a.slice(0, 3).concat(num(a.length - 3) + " more courses") : a);
  }
  function draw(ctx) {
    var F = kit(), sum = [0, 0, 0], creds, rows, key;
    if (!V) make();
    now = ctx;
    if (file === undefined && !V.asked) {
      V.asked = true;
      ctx.file().then(function (f) { file = f || null; V.asked = false; if (F.onScreen(V.page)) now.again(); });
    }
    /* The programs and the credentials land apart, and each draws its own part of the page. The same rows again leave it as
       it is: a list a reader opened, and the place a finger or the keyboard holds. */
    ctx.rows.forEach(function (r) { sum[0] += r.here || 0; sum[1] += r.adopt || 0; if (r.here == null) sum[2]++; });
    rows = JSON.stringify([ctx.words, ctx.college, ctx.rows.length, sum, file === undefined, !!file, ctx.reading, ctx.failed]);
    if (V.rows !== rows) { V.rows = rows; got = ctx.reading || ctx.failed || file === undefined ? null : found(ctx, file); }
    creds = got && credentialsOf(ctx);
    key = JSON.stringify([rows, F.say.view, ctx.counting, got && !got.named.length && creds ? creds.length : -1]);
    if (V.key !== key) {
      V.key = key;
      if (got) paint(ctx, creds);
      else {
        [V.foot, V.work, V.gone].forEach(function (n) { fill(n, []); });
        fill(V.box, [F.el("p", "cplpf-big", ctx.failed ? "The live record did not load. Reload to try again." : "Reading the pathways…")]);
      }
    }
    key = JSON.stringify([ctx.words, ctx.college, !!creds]);
    if (V.credKey !== key) { V.credKey = key; paintCredentials(ctx, creds); }
    paintSchools(ctx);
    if (!ctx.credentials(ctx.college)) ctx.loadCredentials().then(function () { if (F.onScreen(V.page) && now.credentials(now.college)) now.again(); });
    F.set({ shape: "small", trail: ctx.trail, title: ctx.titled(ctx.words), lead: lead(ctx, got, creds), views: true, ask: true, tools: ctx.tools });
    return V.page;
  }

  window.CPL_PATHWAYS_SEARCH = { draw: draw, page: function () { return V && V.page; }, found: found, waysIn: waysIn,
    rows: { ensureCss: ensureCss, gather: gather, figure: figure, counts: counts, most: most, holds: holds, tags: tags, row: row, listed: listed, gone: gone, called: called, taught: taught, num: num, fill: fill, heading: heading } };
})();
