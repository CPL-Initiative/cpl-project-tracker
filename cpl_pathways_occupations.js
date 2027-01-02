// cpl_pathways_occupations.js: a college's occupations, on CPL Pathways' List (Sam, 2026-09-17, for the Bay Area's Strong
// Workforce consortium; on the college's own page since 2027-01-01).
//
// #cpl-pathways/college/<name>/occupations[/<filter>], for the college's staff. A row is one occupation of the college's
// Strong Workforce region with the college's own programs and courses for it, and the credentials MAP has an exhibit for.
// Its name opens what stands behind it beside the page.
//
// THE ROWS ARE MATCHED BY COMPUTER, AND A MATCH LOOKS LIKE A RULING (kb/_build_regional_cpl_opportunity.py). So the List's
// lead says faculty confirm each one, and a row's panel says what it was matched on, with the measured score behind it.
//
// AN OCCUPATION IT DID NOT MATCH IS NAMED, AND NEVER READS AS A GAP. The matcher finds well under half of what a reviewer
// finds: a college with an active Culinary Arts degree can stand here with no program matched for its cooks. So "Not matched"
// is the one word for it, in the filter, the row, the title and the Word file; the lead says in plain sight what the word
// means and how much the match finds, in the file's own measured words; and every lead says the newest day of the data that
// was matched. What MAP holds for one still differs (an exhibit; an exhibit the college is on already; none matched), and
// stands under Credentials. An exhibit is matched by its title too, so no sentence says that MAP has none.
//
// The data is regional_cpl_opportunity_<region>.js (kb/_emit_regional_opps_data.py), one file a region, read when the List
// opens. cpl_pathways.js keeps the address, the title and the lead, and hands over what opens:
//   list(o)            { spec, lead(filter) }: the List's spec, and the lead over it, counted from the same rows.
//                      o: { college, block, meta, state(), render(), open(row) }
//   rows(block, meta)  those rows
//   steps(block, meta) [filter, next step, its occupations' names], with the ones not matched last, for the staff's briefing
//   panel(row, o)      the nodes behind one. o: { meta, program(name), credential(title), links(title), adopt(titles) }, the
//                      first two a step to take, or null where the page holds no such thing
// Test: tests/cpl_pathways_occupations.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_OCCUPATIONS) return;
  /* By the matcher's tier: the filter's id, the word (the register's own), and what it says of the college. The order is the
     one a college works in. */
  var STEPS = [
    ["P1", "adopt-now", "Adopt now", "The college teaches it, and MAP has an exhibit ready to adopt."],
    ["P3", "check-the-fit", "Check the fit", "The courses look close, and MAP has an exhibit ready to adopt."],
    ["P2", "build-first-in-state", "Build first-in-state", "The college teaches it, and no exhibit in MAP was matched."],
    ["P4", "build-later", "Build later", "The courses look close, and no exhibit in MAP was matched."],
    ["P0", "already-yours", "Already yours", "The college teaches it and is on its exhibit in MAP."]
  ];
  var NONE = ["not-matched", "Not matched"], NO_FIELD = "No CIP assigned yet";
  // The three kinds of it, by the list that names them: what MAP holds, in a word for the row and a sentence for its panel.
  var OFF = [
    ["not_teaching", "Exhibit in MAP", "MAP has an exhibit for it. No program was matched."],
    ["adopted_no_program", "Already on its exhibit", "The college is on its exhibit in MAP. No program was matched."],
    ["unmatched", "No exhibit matched", "No program and no exhibit was matched."]
  ];
  var FILTERS = [["", "All"]].concat(STEPS.map(function (s) { return [s[1], s[2]]; }), [NONE]);

  function uniq(a) { return (a || []).filter(function (x, i, all) { return x && all.indexOf(x) === i; }); }
  // "NR 28 — Environmental Management (3 units)", as the page writes a course.
  function course(s) {
    var m = /^(.+?) — (.+?)(?: \(([\d.]+) units?\))?$/.exec(s);
    return m ? { code: m[1], t: m[1] + ": " + m[2] + (m[3] ? ", " + m[3] + (m[3] === "1" ? " unit" : " units") : "") } : { code: s, t: s };
  }
  function rows(block, meta) {
    var by = {}, names = meta.cip_sector_labels || {}, out = [];
    STEPS.forEach(function (s, i) { by[s[0]] = { f: s[1], step: s[2], says: s[3], rank: STEPS.length - i }; });
    (block.rows || []).forEach(function (r) {
      var s = by[r.priority] || { f: "", step: "", says: "", rank: 0 }, programs = uniq(r.programs), courses = uniq(r.courses).map(course), held = {};
      (r.exhibits_adopted || []).forEach(function (t) { held[t] = true; });
      var ex = (r.exhibit_detail && r.exhibit_detail.length ? r.exhibit_detail : uniq(r.exhibits).map(function (t) { return { cer: t, adopted: held[t] }; }))
        .filter(function (x) { return x.cer; }).map(function (x) { return { t: x.cer, sw: !!x.statewide, on: !!x.adopted, recs: x.recs || null }; });
      out.push({ t: r.occupation, f: s.f, step: s.step, rank: s.rank, soc: r.soc || "", education: r.education || "", on: r.program_evidence || "",
        says: s.f === "check-the-fit" && r.exhibit_status === "on_it" ? "The courses look close, and the college is on an exhibit for it." : s.says,
        field: uniq((r.cip_sectors || []).map(function (c) { return names[c] || "CIP " + c; })).join("; ") || (programs.length ? NO_FIELD : ""),
        programs: programs, courses: courses, ex: ex,
        asks: s.f === "adopt-now" || s.f === "check-the-fit" ? ex.filter(function (x) { return !x.on; }).map(function (x) { return x.t; }) : [] });
    });
    OFF.forEach(function (o) {
      (block[o[0]] || []).forEach(function (t) { out.push({ t: t, f: NONE[0], step: NONE[1], holds: o[1], says: o[2], rank: 0, off: true, soc: "", education: "", on: "", field: "", programs: [], courses: [], ex: [], asks: [] }); });
    });
    return out;
  }

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  // The newest day of the data that was matched, by the file's own stamp: " as of September 30, 2026", or nothing where it holds none.
  function asOf(meta) {
    var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(meta.source_generated_at || meta.generated_at || "");
    return m && MONTHS[m[2] - 1] ? " as of " + MONTHS[m[2] - 1] + " " + Number(m[3]) + ", " + m[1] : "";
  }
  function list(o) {
    var all = rows(o.block, o.meta), many = window.CPL_PATHWAYS_WAY.words.many, num = window.CPL_PATHWAYS_SEARCH.rows.num;
    function names(list) { return list.map(function (x) { return x.t; }).join("; "); }
    function count(f) { return all.filter(function (r) { return r.f === f; }).length; }
    // Each lead: how many, the day, and what the match misses, which no reader can tell from the rows.
    function lead(f) {
      var n = all.filter(function (r) { return !r.off; }).length, k = count(f || "adopt-now"), at = " at " + o.college + asOf(o.meta) + ".",
        finds = " The match finds " + ((o.meta.accuracy || {}).recall || "only part") + " of what a college teaches",
        rest = " Faculty confirm each match." + finds + ". \u201c" + NONE[1] + "\u201d means no program was matched, and the college may still have one.";
      if (f === NONE[0]) return many(k, "occupation") + " of " + o.meta.region + (k === 1 ? " is" : " are") + " not matched to a program" + at + finds + ", so the college may still have one.";
      if (f) return num(k) + " of " + many(n, "occupation") + at + rest;
      return many(n, "occupation") + (n === 1 ? " lines" : " line") + " up with programs or courses" + at + (k ? " " + num(k) + (k === 1 ? " has" : " have") + " CPL to adopt now." : "") + rest;
    }
    var spec = {
      prefix: "cplpwo-", frPrefix: "cplpwo-fr-", fixedRows: true, findWords: true,
      noun: { many: "occupations", region: o.college + ": occupations", keyHeader: "", file: "cpl-occupations-" + o.college.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        placeholder: "Occupation, program, course or credential", findLabel: "Find an occupation" },
      state: o.state, rows: function () { return all; }, render: o.render,
      key: function (r) { return r.t; }, title: function (r) { return r.t; },
      hay: function (r) {
        return [r.t, r.soc, r.on].concat(r.programs, names(r.courses), r.ex.map(function (x) {
          return x.t + " " + (x.recs || []).map(function (c) { return (c.course || "") + " " + (c.credit || ""); }).join(" ");
        })).join(" ");
      },
      cols: function () {
        return [{ h: "Occupation", w: 22, v: function (r) { return r.t; } },
          { h: "Next step", w: 12, v: function (r) { return r.step; }, sortBy: function (r) { return r.rank; }, firstDir: -1 },
          { h: "Field", w: 16, v: function (r) { return r.field; } },
          { h: "Programs", w: 18, v: function (r) { return r.programs.join("; "); } },
          { h: "Courses", w: 12, v: function (r) { return r.courses.map(function (c) { return c.code; }).join(", "); } },
          { h: "Credentials", w: 20, v: function (r) { return r.holds || names(r.ex); } }];
      },
      filters: FILTERS, filterPass: function (r, L) { return L.f ? r.f === L.f : !r.off; },
      sortFor: function () { return [{ col: 1, dir: -1 }]; },   // what a college can act on first
      openLabel: "open it beside the list", open: o.open
    };
    return { spec: spec, lead: lead };
  }
  function steps(block, meta) {
    var all = rows(block, meta);
    return FILTERS.slice(1).map(function (f) { return [f[0], f[1], all.filter(function (r) { return r.f === f[0]; }).map(function (r) { return r.t; })]; });
  }

  /* ── What stands behind a row, in the page's side panel ── */
  function score(meta, off) {
    var a = meta.accuracy || {};
    if (!a.precision) return "";
    return (off ? "The list finds " + a.recall + " of what a reviewer finds." : "About " + a.precision.replace(/^about /, "") + " of these matches hold up, and the list finds " + a.recall + " of what a reviewer finds.") +
      " Checked against " + a.rulings + " occupations reviewed by hand at " + a.scored_at + ((meta.colleges || []).indexOf(a.scored_at) < 0 ? ", outside " + meta.region : "") + ".";
  }
  function panel(r, o) {
    var F = window.CPL_PATHWAYS_FRAME, el = F.el, kids = [el("p", null, r.says)], ask, line;
    function part(title, list) { if (list.length) kids.push(el("h3", null, title), el("ul", "cplps-rows", list)); }
    function named(t, go) { return go ? F.word(t, go) : el("strong", null, t); }
    if (r.asks.length) {
      ask = F.word(r.asks.length > 1 ? "Request Adopt (" + r.asks.length + ")" : "Request Adopt", function () { o.adopt(r.asks); });
      ask.setAttribute("aria-haspopup", "dialog");
      kids.push(el("p", null, [ask]));
    }
    part("Credentials", r.ex.map(function (x) {
      var tags = [x.sw ? "Statewide" : "", x.on ? "Already on it" : ""].filter(Boolean).join(", "), li = el("li", null, [named(x.t, o.credential(x.t)), tags ? el("p", null, tags) : null]), links = x.on ? null : o.links(x.t);
      if (x.recs && x.recs.length) li.appendChild(el("ul", null, x.recs.map(function (c) { return el("li", null, [c.course, c.credit].filter(Boolean).join(": ")); })));
      else if (x.recs) li.appendChild(el("p", "cplpm-quiet", "No credit recommendation on file."));
      if (links) li.appendChild(links);
      return li;
    }));
    part(r.programs.length === 1 ? "Program" : "Programs", r.programs.map(function (t) { return el("li", null, [named(t, o.program(t))]); }));
    part(r.courses.length === 1 ? "Course" : "Courses", r.courses.map(function (c) { return el("li", null, c.t); }));
    line = el("p", null, r.off ? "Someone who knows the catalog can say whether a program here teaches it."
      : (r.on ? "Matched on " + r.on.split("; ").map(function (w) { return "\u201c" + w + "\u201d"; }).join(", ") + " in the college\u2019s catalog." : "Matched on its courses alone.") + " Faculty confirm it before the college acts.");
    line.title = score(o.meta, r.off);
    kids.push(line);
    if (r.soc || r.education) kids.push(el("p", "cplpm-quiet", [r.education && r.education !== "N/A" ? "Typical entry education: " + r.education.charAt(0).toLowerCase() + r.education.slice(1) + "." : "", r.soc ? "SOC " + r.soc + "." : ""].filter(Boolean).join(" ")));
    return kids;
  }

  window.CPL_PATHWAYS_OCCUPATIONS = { list: list, rows: rows, steps: steps, panel: panel, FILTERS: FILTERS };
})();
