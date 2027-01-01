// cpl_pathways_taught.js: what adult schools, ROPs and noncredit programs teach toward, on CPL Pathways' Credentials list
// (Sam, 2026-12-28: "are the adult ed and noncredit credentials also on the credentials table of the pathways?").
//
// A row's label, Also taught in, reads Adult ed, Noncredit or both, with how many programs stand behind it, and opens them
// beside the list. A certification those programs teach toward that no California community college gives credit for yet is
// a row of its own, with the certifications' own word, Request, which opens the Credential Catalog's form in the bar below.
//
// Everything is read from what the Adult Ed page (Adult education and noncredit: CPL starting points) publishes, once, when Credentials
// first opens (library/adult-ed-cpl-starting-points/caep_core.json; the online catalog listings are in none of it):
//   fams        68 credentials the programs lead to, each with its programs and the exhibits colleges built
//   noncredit   the colleges' own noncredit programs with a course that earns exam credit through its credit version
// and from the list's own file: an exhibit MAP codes N came from noncredit (Mode of Learning N, never a title's word), and
// an ROP's or adult school's own course names it as the issuer. A figure is counted from these; none is typed.
//
// THE JOIN ties a group of programs to the rows that are the same certification, and guesses nothing: a row it cannot tie
// keeps no label, and a group it cannot tie stands as its own row (as the Commons does, commons_canonical_lists.js). Two
// names are one when the words that tell a certification from others are the same (words every certificate has set aside),
// or its letters or its code are; a college's exhibit ties where its title names it; and the rest of a series comes with
// one of its own (ASE A2 with ASE A1). tests/cpl_pathways_taught_join.test.js scores it against a list read by hand.
//
//   read()                  the file, once          join(rows, fams)   the join alone, for its test
//   of(D)                   what D, the list's own file, holds of it; null until both are read:
//     asks, rest            the rows of their own; the groups of programs that match no single row
//     label(r), sum(r)      the column's words, and what it sorts by; cell and under, the button that says them
//     passes(r, f)          the three filters; foot(f, o), the programs a filter's rows leave out
//     panel(r, h, o)        the programs behind a row; request(r, o, opener), the Catalog's form for one of its own
//                           o: { college, bar(o) }, the college the list is for and the page's bottom bar
// It writes nothing, and asks the database for nothing. Test: tests/cpl_pathways_taught.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_TAUGHT) return;
  var PAGE = "library/adult-ed-cpl-starting-points/", PAGE_NAME = "Adult education and noncredit: CPL starting points", CATALOG = "library/adopt/";
  var SURE = 70;   // a noncredit course and its credit version are a public pair from here (kb/_build_noncredit_mirror_pairs.py)

  /* ── The join ── */
  function set(s) { var o = {}; s.split(" ").forEach(function (w) { o[w] = 1; }); return o; }
  function uniq(a) { var had = {}; return a.filter(function (x) { return had.hasOwnProperty(x) ? false : (had[x] = true); }); }
  // Words any certification's name may hold, which tell no two apart; and the words a name may give or leave out, which must
  // agree where both give one (Pharmacy technician is Certified Pharmacy Technician (CPhT)).
  var SHARED = set("certification certificate certified license licensed licensure card credential permit registration exam qualification qualified accredited california the a an of and or for in to with on");
  var SOFT = set("technician operator user professional"), FORMAL = /licen[cs]|certificat/i, SMALL = /^(the|a|an|of|and|or|for|in|to|with)$/;
  var GRADE = /\b(?:level|grade)s?\s+[a-z]?\d+(?:(?:\s*,\s*(?:or\s+)?|\s+or\s+)[a-z]?\d+)*(?:\s+or\s+higher)?/gi;
  var ASIDE = /\([^)]*\)/g, LETTERS = /\b[A-Z][A-Z0-9.+&]*[A-Z0-9+]/g, CODE = /^(?:[a-z]\d[\w.]*|(?:part|section) \d+)$/, SERIES = /(?:^|: )([A-Z]{2,} [A-Z])\d/;
  var UNNAMED = /\b(?:not named|no single)\b/i;   // programs that name no one certification

  function plain(s) { return String(s || "").normalize("NFKD").replace(/[\u0300-\u036f'\u2019]/g, "").replace(/\b([A-Za-z])-(\d)/g, "$1$2"); }
  function one(w) { w = w.replace(/\.+$/, ""); return w.length > 3 && /[^su]s$/.test(w) ? w.slice(0, -1) : w; }   // drivers, driver
  function words(s) { return (plain(s).replace(GRADE, " ").replace(/\S+-accredited\b/gi, " ").toLowerCase().match(/[a-z0-9][a-z0-9.+&]*/g) || []).map(one); }
  function letters(s) { return (plain(s).match(LETTERS) || []).map(function (w) { return one(w.toLowerCase()); }); }   // what is written in capitals
  function initials(s) { return words(s.replace(ASIDE, " ")).filter(function (w) { return !SMALL.test(w); }).map(function (w) { return w.charAt(0); }).join(""); }
  function acronym(s) { return s.toLowerCase().replace(/ (i{1,3})$/, function (m, i) { return i.length; }); }   // CPT I is CPT1

  // One name as the join reads it. own: the issuer's short name, set aside on both sides (Cisco CCNA).
  function name(s, own) {
    var n = { t: [], s: [], formal: FORMAL.test(s) }, caps = letters(s);
    uniq(words(s)).forEach(function (w) { if (!SHARED[w] && !own[w]) (SOFT[w] ? n.s : n.t).push(w); });
    n.key = n.t.slice().sort().join(" "); n.soft = n.s.slice().sort().join(" ");
    n.lone = n.t.length === 1 && /^[a-z]+$/.test(n.key) && caps.indexOf(n.key) < 0;   // one everyday word tells little by itself
    n.course = n.t.some(function (w) { return /^\d$/.test(w); });                       // Water Distribution 1: a course's own number
    return n;
  }
  function same(a, b) {
    if (a.key !== b.key || (a.soft && b.soft || a.course) && a.soft !== b.soft) return false;
    return a.key && !a.lone || !!a.soft && a.soft === b.soft || !!a.key && a.formal && b.formal;
  }
  function meet(as, bs) { return as.some(function (a) { return bs.some(function (b) { return same(a, b); }); }); }
  // The issuer's short name: the letters in its parentheses, or a company of one word.
  function shortName(i) {
    var o = {}, m = /\(([A-Z][A-Za-z]*)\)/.exec(i || "") || /^(\w+)$/.exec(i || "");
    if (m) o[m[1].toLowerCase()] = 1;
    return o;
  }
  // A certification of the list by every name it has: its title and those filed under it, each whole, up to its colon, and
  // by what its parentheses name where they end it. part: one name out of a title that lists several.
  function known(r, part) {
    var own = shortName(r.i), k = { own: own, whole: [], aside: [], letters: [] }, list;
    [r.t].concat(r.aka || []).forEach(function (t) {
      var at = t.indexOf(":"), m = /\(([^()]*)\)([^()]*)$/.exec(t);
      k.whole.push(name(t.replace(ASIDE, " "), own));
      if (at > 0) k.whole.push(name(t.slice(0, at).replace(ASIDE, " "), own));
      if (m && words(m[2]).every(function (w) { return SHARED[w]; })) { k.aside.push(name(m[1], own)); k.letters.push(acronym(m[1])); }
    });
    if (part) return k;
    k.words = words(r.t); k.run = " " + k.words.join(" ") + " "; k.caps = letters(r.t); k.initials = initials(r.t);
    k.any = uniq(k.letters.concat(k.initials, words([r.t].concat(r.aka || []).join(" "))));
    k.head = r.t.indexOf(":") > 0 ? words(r.t.split(":")[0]).join(" ") : "";
    k.series = (SERIES.exec(r.t) || [])[1];
    k.numbered = k.whole[0].course ? k.words.map(function (w) { return /^\d$/.test(w) ? "#" : w; }).filter(function (w) { return !SHARED[w]; }).join(" ") : "";
    list = r.t.split(/\s*,\s*(?:and\s+)?|\s+and\s+/).filter(Boolean);
    k.list = list.length > 1 ? list.map(function (p) { return known({ t: p, i: r.i }, true); }) : null;
    return k;
  }
  // What a group of programs teaches toward, by every name in its own: whole, and each certification it joins (CPR, BLS and
  // first aid; Water distribution and treatment operator).
  function wanted(group, own) {
    var bare = group.replace(ASIDE, " ").trim(), parts = bare.split(/\s*,\s*|\s*\/\s*|\s+and\s+/).filter(Boolean), formal = FORMAL.test(bare);
    var w = { whole: [name(bare, own)], letters: [], codes: [] }, first = words(parts[0]), last = words(parts[parts.length - 1]).pop();
    if (parts.length > 1) parts.forEach(function (p, i) {
      var n = name(p + (formal ? " certificate" : ""), own);
      if (n.t.length > 1 || !n.lone || formal) w.whole.push(n);
      if (i) w.whole.push(name(first[0] + " " + p, own)); else if (first.length > 1) w.whole.push(name(p + " " + last, own));
    });
    (group.match(ASIDE) || []).forEach(function (m) {
      m.slice(1, -1).split(/\s*[,\/]\s*/).forEach(function (p) {
        var n = name(p, own), k = words(p).join(" "), code = CODE.test(k);
        if (code) w.codes.push(k);
        if (/^[A-Z][A-Z0-9]+$/.test(p) && !code) w.letters.push(p.toLowerCase());
        else if (code || /&/.test(p) || n.t.length + n.s.length > 1) w.whole.push(n);
      });
    });
    return w;
  }
  function lettered(w, k) { return w.letters.some(function (a) { return k.letters.indexOf(a) >= 0; }); }
  function named(w, k) { return meet(w.whole, k.whole) || meet(w.whole, k.aside) || lettered(w, k); }

  /* rows: the list's credentials ({ t, i, aka, m }). fams: the groups of programs. Each group's rows, by its id. */
  function join(rows, fams) {
    var K = rows.map(function (r) { return known(r); }), at = {}, holds = {}, out = {};
    rows.forEach(function (r, i) { (r.m || []).forEach(function (x) { (at[x[0]] = at[x[0]] || []).push(i); }); });
    K.forEach(function (k, i) { k.any.forEach(function (w) { if (!SHARED[w]) (holds[w] = holds[w] || []).push(i); }); });
    fams.forEach(function (f) {
      var own = words(f.name), first = initials(f.name), said = letters(f.name), mark = (f.name.match(/\b[A-Z]{2,}\b/) || [""])[0], got = {}, by = {}, built = {}, stated = [], raw;
      // Only a row that shares a word, or letters, with the group's own name is ever compared.
      var near = uniq([].concat.apply([], own.concat(first).map(function (w) { return holds[w] || []; })));
      function take(test) { near.forEach(function (i) { if (!got[i] && test(K[i], i)) got[i] = true; }); }
      if (UNNAMED.test(f.name)) {   // a row of the very same words, or none
        raw = words(f.name.replace(ASIDE, " ")).join(" ");
        take(function (k) { return k.words.join(" ") === raw; });
      } else {
        (f.builders || []).forEach(function (b) { (at[b[4]] || []).forEach(function (i) { built[i] = true; }); });
        (f.progs || []).forEach(function (p) {
          var m = mark && p[7] && new RegExp("\\b" + mark + "\\b[^;,]*?\\b([A-Z]\\d+)\\b").exec(p[7]);
          said = said.concat(letters(p[1]), letters(p[7]));
          if (m) stated.push(mark + " " + m[1] + ":");
        });
        take(function (k, i) {
          var set = own.filter(function (w) { return k.own[w]; }).join(" "), w = by[set] || (by[set] = wanted(f.name, k.own));
          return named(w, k) || k.letters.indexOf(first) >= 0 || w.whole.some(function (n) { return n.t.length === 1 && !n.lone && n.key === k.initials; })
            || w.codes.some(function (c) { return k.run.indexOf(" " + c + " ") === 0; }) || w.codes.length > 1 && w.codes.every(function (c) { return k.run.indexOf(" " + c + " ") >= 0; })
            || k.list && k.list.filter(function (p) { return named(w, p); }).length * 2 > k.list.length
            // A college's own exhibit: its title holds the group's words, and no letters the programs never say (IBEW).
            || built[i] && (w.whole.some(function (n) { return n.t.length && n.t.every(function (x) { return k.words.indexOf(x) >= 0; }); }) && k.caps.every(function (c) { return said.indexOf(c) >= 0; })
              || mark && k.series && k.series.indexOf(mark + " ") === 0 && rows[i].t.indexOf(mark) === 0);
        });
        // The rest of a series: the same words before the colon, the same letters and kind of code, or another grade of it.
        var heads = {}, series = {}, numbers = {}, names = [];
        Object.keys(got).forEach(function (i) {
          var k = K[i];
          if (k.head) heads[k.head] = true;
          if (k.series) series[k.series] = true;
          if (k.numbered && !/\d/.test(f.name)) numbers[k.numbered] = true;
          names.push(k.whole[0]);
        });
        take(function (k) { return heads[k.head] || series[k.series] || numbers[k.numbered] || k.whole[0].key && !k.whole[0].lone && meet(names, [k.whole[0]]); });
        take(function (k, i) { return stated.some(function (s) { return rows[i].t.indexOf(s) === 0; }); });   // a program that states one: ASE G1
      }
      out[f.id] = Object.keys(got).map(function (i) { return rows[i].t; });
    });
    return out;
  }

  /* Where a group of the Adult Ed page opens, given its titles in the list and how many colleges give credit for each (n):
     { cred }, the credential it is tied to, or the one that leads the rest two to one; else { words }, the list searched for
     the words its credentials share (ASE, OSHA 30); and where they share none, the one most colleges give credit for. own
     says it stands in the list under its own name. Null for a group that names no one certification. */
  function opensAt(name, titles, n, own) {
    var tied = titles.slice().sort(function (a, b) { return n[b] - n[a]; }), each, said;
    if (!tied.length) return own ? { cred: name } : null;
    if (tied.length > 1 && n[tied[0]] < 2 * n[tied[1]]) {
      each = tied.map(words);
      said = uniq((tied[0].match(/[A-Za-z0-9+&]+/g) || []).filter(function (w) { return !SMALL.test(w) && each.every(function (e) { return e.indexOf(one(w.toLowerCase())) >= 0; }); }));
      if (said.length) return { words: said.join(" ") };
    }
    return { cred: tied[0] };
  }

  /* ── The file, and what the list holds of it ── */
  var reading = null, core = null, made = null;
  function read() {
    if (!reading) reading = new Promise(function (done) { done(typeof window.fetch === "function" ? window.fetch(PAGE + "caep_core.json", { cache: "no-cache" }) : null); })
      .then(function (r) { return r && r.ok ? r.json() : null; }).then(function (d) { core = d && Array.isArray(d.fams) ? d : null; }).catch(function () { core = null; });
    return reading;
  }
  // Mt. San Antonio, Mt. San Antonio College: one key for the names the two files give a college.
  function collegeKey(n) { return String(n || "").toLowerCase().replace(/\b(college|community|the|of)\b/g, "").replace(/[^a-z]/g, ""); }
  /* What stands behind each row, by its title: { programs: [{ adult, school, name, region, course, sure }], adult, nc: how
     many of each; groups: the groups it is tied to; noncredit: colleges where noncredit training earns it; teaches: the
     ROP or adult school whose course it is }. asks: the rows of their own. rest: the groups that match no single row. */
  function of(D) {
    if (!core || !D) return null;
    if (made && made.D === D) return made;
    var full = {}, regions = {}, joints = {}, rows = {}, known = {}, exhibits = {}, asks = [], rest = [], ties = join(D.credentials, core.fams), schools = (core.noncredit || {}).colleges || {};
    function college(n) { return full[collegeKey(n)] || n; }
    function tally(w) { w.adult = w.programs.filter(function (p) { return p.adult; }).length; w.nc = w.programs.length - w.adult; return w; }
    function at(t) { return rows[t] || (rows[t] = { programs: [], groups: [], noncredit: [], had: {} }); }
    function put(w, p) {
      var k = p.adult + "|" + p.school + "|" + p.name.toLowerCase().replace(/^ae:/, "").replace(/[^a-z0-9]+/g, ""), was = w.had[k];
      if (was && (was.course || !p.course)) return;
      if (was) w.programs[w.programs.indexOf(was)] = p; else w.programs.push(p);
      w.had[k] = p;
    }
    (D.colleges || []).forEach(function (c) { full[collegeKey(c[0])] = full[collegeKey(c[1])] = c[0]; });
    Object.keys(core.regionColleges || {}).forEach(function (g) { core.regionColleges[g].forEach(function (n) { regions[collegeKey(college(n))] = g; }); });
    D.credentials.forEach(function (c) {
      known[c.t] = true;
      (c.m || []).forEach(function (x) {
        var n = /^MAP[A-Z]*N-/i.test(x[0]) && x[1] >= 0 && D.colleges[x[1]][0];
        exhibits[x[0]] = true;
        if (n && at(c.t).noncredit.indexOf(n) < 0) at(c.t).noncredit.push(n);
      });
      if (/\bROP\b|\bRegional Occupational Program\b|\bAdult (?:School|Education)\b/i.test(c.i || "")) at(c.t).teaches = { who: c.i, credit: (c.a || []).map(function (x) { return D.colleges[x[0]][0]; }) };
    });
    core.fams.forEach(function (f) {
      var tied = ties[f.id], programs = (f.progs || []).map(function (p) {
        var adult = p[15] !== "nc";
        return { adult: adult, school: adult ? p[0] : college(p[0]), name: p[1] || "", region: p[3] === "Other" && p[2] ? p[2] + " County" : p[3] || "", county: p[2] || "", joint: p[4] || "" };
      });
      programs.forEach(function (p) { if (!p.adult && p.joint) joints[p.school] = p.joint; });
      if (!tied.length) {
        // A college's exhibit the list does not hold is still being reviewed. A group that names no single certification, or
        // that a college already gives credit for under a title the join could not tie, is no request.
        var built = f.builders || [], review = built.filter(function (b) { return !exhibits[b[4]]; })[0];
        if (UNNAMED.test(f.name) || built.length && !review) { rest.push(tally({ name: f.name.replace(ASIDE, "").trim(), programs: programs })); return; }
        asks.push(asked(f, D, review));
        tied = [f.name];
      }
      tied.forEach(function (t) { at(t).groups.push({ id: f.id, name: f.name, of: tied.length }); programs.forEach(function (p) { put(at(t), p); }); });
    });
    Object.keys(schools).forEach(function (n) {
      (schools[n].programs || []).forEach(function (p) {
        (p[2] || []).forEach(function (x) {
          if (known[x[5]] && x[6] >= SURE) put(at(x[5]), { adult: false, school: college(n), name: p[0] || "", region: schools[n].region || "", course: x[1], sure: x[6] });
        });
      });
    });
    Object.keys(rows).forEach(function (t) { delete tally(rows[t]).had; });
    function page(name) {
      var f = core.fams.filter(function (x) { return x.name === name; })[0], n = {};
      D.credentials.forEach(function (c) { n[c.t] = (c.a || []).length; });
      return f ? opensAt(name, ties[f.id], n, asks.some(function (c) { return c.t === name; })) : null;
    }
    ensureCss();
    return (made = { D: D, rows: rows, asks: asks, rest: rest, page: page, region: function (c) { return regions[collegeKey(c)] || ""; }, joint: function (c) { return joints[c] || ""; },
      label: label, sum: sum, passes: passes, cell: cell, under: under, panel: panel, request: request, foot: foot });
  }
  /* A certification no college gives credit for: its row, and what a request for it names. The Credential Catalog's own
     record of it is the one a request opens, and its issuer stands on the row where one body alone gives it: a license, or
     the letters the group's name gives (RBT, a Registered Behavior Technician). */
  function asked(f, D, review) {
    var fields = {}, top, card = [], sure = false;
    (f.progs || []).forEach(function (p) { var s = String(p[9] || "").slice(0, 2); if (s) fields[s] = (fields[s] || 0) + 1; });
    top = Object.keys(fields).sort(function (a, b) { return fields[b] - fields[a]; })[0];
    (f.catalog || []).forEach(function (c) {
      var own = shortName(c[1]), w = wanted(f.name, own), k = known({ t: c[0], i: c[1] }, true);
      var l = lettered(w, k) || w.letters.indexOf(initials(c[0].replace(/ (?:licen[cs]e|certificat)\w*$/i, ""))) >= 0;
      if (!sure && (l || !card.length && named(w, k))) { card = c; sure = l; }
    });
    return { t: f.name, i: sure || card[2] === "license" ? card[1] : "", f: (D.sectors || {})[top] || "", rw: "", n: review ? null : 0, u: null, could: null, course: "", st: review ? "Being reviewed" : "Request",
      ask: { credential: review ? review[3] : card[0] || f.name, issuer: review ? "" : card[1] || "", review: !!review } };
  }

  /* ── The label ── */
  function tag(name, attrs, kids) {
    var e = document.createElement(name);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k === "cls" ? "class" : k, attrs[k]); });
    (kids || []).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function many(n, one) { return n.toLocaleString("en-US") + " " + one + (n === 1 ? "" : "s"); }
  function behind(r) { return made && made.rows[r.t] || null; }
  function has(w, f) { return f === "adult-ed" ? w.adult > 0 || !!w.teaches : w.nc > 0 || w.noncredit.length > 0; }
  function parts(w) {
    var a = has(w, "adult-ed"), n = has(w, "noncredit");
    return [a && n ? "Adult ed and noncredit" : a ? "Adult ed" : "Noncredit", w.programs.length ? many(w.programs.length, "program") : w.teaches ? "1 course" : many(w.noncredit.length, "college")];
  }
  function label(r) { var w = behind(r); return w ? parts(w).join(", ") : ""; }
  function sum(r) { var w = behind(r); return w ? w.programs.length || .5 : null; }   // the most programs first, then a course of its own
  // no-credit: a certification those programs teach toward that no college gives credit for yet, a row of its own.
  function passes(r, f) { var w = f && behind(r); return !f || (f === "no-credit" ? !!r.ask : !!w && has(w, f)); }
  // press(r, from) opens the programs beside the list, or closes them. from: the label's own selector, for the focus.
  function word(r, open, press, from) {
    var w = behind(r), b, s;
    if (!w) return null;
    s = parts(w);
    b = tag("button", { type: "button", cls: "cplpwc-act cplpt-label", "data-of": r.t, "aria-controls": "cplpwc-panel", "aria-expanded": open ? "true" : "false", "aria-label": s.join(", ") + ": " + r.t + (open ? ", close it" : ", open it beside the list") },
      [s[0] + ", ", tag("span", { cls: "cplpt-n", text: s[1] })]);
    b.addEventListener("click", function () { press(r, from); });
    return b;
  }
  function cell(r, open, press) { return [word(r, open, press, ".cplpwc-cell > .cplpt-label") || ""]; }
  // A phone shows a credential's name and little else until the table is moved, so the label stands under the name there.
  function under(r, open, press) { var b = word(r, open, press, ".cplpt-under > .cplpt-label"); return b ? [tag("div", { cls: "cplpt-under" }, [b])] : []; }

  /* ── The programs behind it, beside the list ── */
  function listed(names) { return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1]; }
  // Request, or the review of one a college has sent: the Credential Catalog's own page on it, in the bar below.
  function asking(r, o) {
    var says = r.ask.review ? "See its review" : "Request", b = tag("button", { type: "button", cls: "cplpwc-act", "aria-label": says + ": " + r.t }, [says]);
    b.addEventListener("click", function () { request(r, o, b); });
    return b;
  }
  function request(r, o, opener) {
    var a = r.ask, q = [["credential", a.credential], ["issuer", a.issuer], ["college", o.college]].filter(function (x) { return x[1]; }).map(function (x) { return x[0] + "=" + encodeURIComponent(x[1]); }).join("&");
    return o.bar({ college: o.college, what: r.t, exhibits: [], opener: opener, url: CATALOG + "?" + q, heading: a.review ? "In the Credential Catalog" : "Request",
      via: a.review ? "Under review." : "Faculty decide.", frameTitle: "The Credential Catalog on " + r.t });
  }
  // A credential's place on the Adult Ed page, in the same bar; a new tab is the reader's own choice.
  function place(el, o, at, name) {
    var a = el("a", { cls: "cplpwc-act", href: PAGE + at, text: name + " starting points" });
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      if (o.bar({ college: o.college, what: name, exhibits: [], opener: a, url: PAGE + at, heading: PAGE_NAME, via: "Schools, nearby colleges and first steps.", frameTitle: PAGE_NAME })) e.preventDefault();
    });
    return a;
  }
  function panel(r, h, o) {
    var w = behind(r), out = [], el = h.el, all = w.programs, shared = w.groups.filter(function (g) { return g.of > 1; }), exam = all.filter(function (p) { return p.course; });
    var region = o.college ? made.region(o.college) : "", near = all.filter(function (p) { return region && p.region === region; });
    function say(kids) { out.push(el("p", { cls: "cplpt-p" }, [].concat(kids))); }
    // here: the rows are all of one region, which their heading names.
    function table(id, label, rows, here) {
      out.push(h.table({ id: id, label: label + " that teach toward " + r.t, rows: rows, sort: { col: 0, dir: 1 },
        cols: [["school", "School or college", false, false, here ? "52%" : "37%"], ["name", "Program", false, false, here ? "48%" : "35%"]].concat(here ? [] : [["region", "Region", false, false, "28%"]]),
        text: function (p, k) { return k === "name" && p.course ? p.name + " " + p.course : p[k]; },
        cell: function (p, k) {
          if (k === "region" && p.region.indexOf("/") > 0) return el("span", null, [].concat.apply([], p.region.split("/").map(function (x, i) { return i ? ["/", el("wbr"), x] : [x]; })));
          return k === "name" && p.course ? el("span", null, [p.name, el("span", { cls: "cplpt-c", text: "Its course" + (p.sure < 100 ? ", confidence " + p.sure : "") + ": " + p.course })]) : p[k];
        } }));
    }
    out.push(h.title(r.t));
    if (all.length) say(listed([w.adult ? many(w.adult, "adult ed program") : "", w.nc ? many(w.nc, "noncredit program") : ""].filter(Boolean)) + (all.length === 1 ? " teaches toward " : " teach toward ")
      + (shared.length ? listed(shared.map(function (g) { return g.name; })) + ". This is one of " + (shared.length === 1 ? shared[0].of + " credentials under that name." : "the credentials under those names.") : "it."));
    if (r.ask) say([r.ask.review ? "A college\u2019s record of it is being reviewed. " : "No California community college gives CPL for it yet. ", asking(r, o)]);
    if (w.teaches) say(w.teaches.who + " teaches this course, and " + listed(w.teaches.credit) + (w.teaches.credit.length === 1 ? " gives" : " give") + " CPL for it.");
    if (w.noncredit.length) say("At " + listed(w.noncredit) + ", noncredit training earns this CPL.");
    if (exam.length) say("A course named under a program has a credit version with exam credit in MAP. A student who completes the noncredit course can ask the college for that credit.");
    if (near.length && near.length < all.length) {
      out.push(h.heading("In " + region + " (" + near.length + ")"));
      table("near", "Programs in " + region, near, true);
      out.push(h.heading("In other regions (" + (all.length - near.length) + ")"));
      table("rest", "Programs in other regions", all.filter(function (p) { return near.indexOf(p) < 0; }));
    } else if (all.length) table("all", "Programs", all);
    w.groups.forEach(function (g) { say(place(el, o, "#credential-" + g.id, g.name)); });
    if (!w.groups.length && (w.nc || w.noncredit.length)) say(place(el, o, "#noncredit", "College noncredit"));
    return out;
  }
  // The programs a filter's rows leave out, in one line under the list.
  function foot(f, o) {
    if (f === "no-credit") return null;
    var on = f === "adult-ed" ? "adult" : "nc", left = made.rest.filter(function (x) { return x[on]; }), n = left.reduce(function (sum, x) { return sum + x[on]; }, 0);
    return n ? tag("p", { cls: "cplpt-p" }, ["Another " + many(n, on === "adult" ? "adult ed program" : "noncredit program") + (n === 1 ? " matches" : " match") + " no single credential here: " + listed(left.map(function (x) { return x.name; })) + ". ", place(tag, o, "", "Their")]) : null;
  }

  // Its words to press are the list's own (.cplpwc-act, cpl_pathways.js).
  function ensureCss() {
    if (document.getElementById("cplpt-css")) return;
    var IN = ".cplpw-list ";
    document.head.appendChild(tag("style", { id: "cplpt-css", text: [
      IN + "td.cplpwc-box { padding-left:2px; padding-right:2px; }",   // the box fits its column where the panel narrows the list
      IN + ".cplpwc-pn-fin { padding:2px 6px; border:1px solid var(--border-strong); border-radius:4px; background:var(--surface-opaque); color:var(--text-body); }",
      IN + ".cplpwc-cell > .cplpt-label { margin-left:12px; }",   // clear of the number in the column before it
      IN + ".cplpt-n { white-space:nowrap; }",
      IN + ".cplpt-under { display:none; }",
      "@media (max-width:560px) { " + IN + ".cplpt-under { display:block; } }",
      IN + ".cplpt-p { margin:0 0 10px; line-height:1.5; color:var(--text-body); }",
      IN + "#cplpwc-host + .cplpt-p { margin:12px 0 0; }",
      IN + ".cplpt-c { display:block; color:var(--text-muted); }"
    ].join("\n") }));
  }

  /* Related credit, for a certification no college credits yet: the Catalog's own course credentials in the same work, picked by
     reading each course's outcomes (2026-12-30). The college, courses and units are read from the Catalog, so they follow MAP. */
  var RELATED = {
    "Medical assistant (CCMA)": ["Medical Assisting Administrative Procedures", "Medical Assisting Clinical Procedures", "Medical Assisting Laboratory Procedures", "Medical Assisting Practicum", "Medical Terminology"],
    "Medical administrative and office assistant": ["Medical Assisting Administrative Procedures", "Medical Insurance Billing and Coding"],
    "Phlebotomy technician (CPT1)": ["Medical Assisting Laboratory Procedures"],
    "Dental assistant (RDA)": ["Basic Dental Sciences", "Oral Radiology", "Dental Office Procedures", "Dental Assisting Orientation"],
    "Veterinary assistant": ["Introduction to Veterinary Technology", "Preparation for Veterinary Surgical and Dental Assistance", "Veterinary Assistance and Nursing: Animal Handling", "Veterinary Assistance and Nursing: Emergency Procedures", "Veterinary Equipment, Operation, Instrumentation and Safety", "Veterinary Laboratory Procedures", "Veterinary Medical Office Procedures"],
    "Landscaping contractor (C-27)": ["Landscape Installation and Maintenance 1", "Landscape Irrigation Systems", "Landscape and Turfgrass Management", "Landscape Design"],
    "Forklift operator": ["Forklift Fundamentals", "Apprenticeship Forklift Orientation Initial"],
    "Radiologic and X-ray technician": ["Introduction to Radiologic Technology", "Fundamentals of Radiologic Technology"],
    "Physical therapy aide": ["Preparing for Careers in Physical Therapy"]
  };
  window.CPL_PATHWAYS_TAUGHT = { read: read, of: of, join: join, opensAt: opensAt, RELATED: RELATED };
})();
