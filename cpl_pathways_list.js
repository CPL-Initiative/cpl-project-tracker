// cpl_pathways_list.js: the list to take along, one page to print or save and take to a counselor (Sam, 2026-12-27, on the
// mock of the nine views: "looks beautiful! yes, matching the mock is good").
//
// #cpl-pathways/college/<name>/record/<control number>/list
//   page(t)   the list, in the place of the program's courses. t is what the page hands over (kit in cpl_pathways_way.js).
//             The page it returns repaints itself (_paint) as a student adds or clears a training or a course.
//
// WHAT IT SAYS. Each training or course a student added, what it can count for here, and where to ask. A course two of
// them earn counts once. Units are the record's own. With nothing added it shows the credentials that count for the most
// courses. Nothing is stored and nothing is sent: a reload empties the list, and the page says so.
// Guarded by tests/cpl_pathways_list.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_LIST) return;

  var IN = "#tab-cpl-pathways .cplpy", MOST = 5, PRINTS = "body:has(#tab-cpl-pathways.active .cplpyl)";
  var CSS = [
    IN + " .cplpyl { flex:1 1 0; min-width:0; }",
    IN + " .cplpyl p { margin:0; }",
    IN + " .cplpyl table { width:100%; border-collapse:collapse; table-layout:fixed; color: var(--text-body); }",
    IN + " .cplpyl col.a { width:46%; } " + IN + " .cplpyl col.b { width:31%; } " + IN + " .cplpyl col.c { width:23%; }",
    IN + " .cplpyl th, " + IN + " .cplpyl td { padding:11px 14px 11px 0; text-align:left; vertical-align:top; font-weight:400; border-bottom:1px solid var(--border); overflow-wrap:anywhere; background:none; }",
    IN + " .cplpyl thead th { font-weight:600; color: var(--text-muted); font-size:.94rem; }",
    IN + " .cplpyl tbody th b { display:block; font-weight:700; color: var(--text-strong); }",
    IN + " .cplpyl small { display:block; font-size:.94rem; color: var(--text-muted); }",
    IN + " .cplpyl .codes { margin-top:4px; font-size:.94rem; color: var(--text-body); }",
    IN + " .cplpyl .codes[hidden] { display:none; }",
    IN + " .cplpyl .sum { margin-top:14px; color: var(--text-strong); }",
    IN + " .cplpyl .say { margin-top:10px; font-size:.94rem; color: var(--text-muted); }",
    "#tab-cpl-pathways .cplpyl h3 { margin:26px 0 6px; font-family:inherit; font-size:1rem; font-weight:700; color: var(--text-strong); }",
    IN + " .cplpyl .none { margin:0 0 12px; }",
    IN + " .cplpyl .steps { margin-top:12px; } " + IN + " .cplpyl .steps .cplpf-word { font-weight:600; }",
    IN + " .cplpyl .steps .cplpy-words { display:flex; flex-wrap:wrap; gap:0 28px; }",
    "@container cplpf (max-width:560px) { " + IN + " .cplpyl .steps .cplpy-words { display:block; } " + IN + " .cplpyl table, " + IN + " .cplpyl tbody, " + IN + " .cplpyl tr, " + IN + " .cplpyl tbody th { display:block; } " + IN + " .cplpyl thead, " + IN + " .cplpyl colgroup { display:none; } " +
      IN + " .cplpyl tr { padding:12px 0; border-top:1px solid var(--border); } " + IN + " .cplpyl tbody th, " + IN + " .cplpyl td { border:0; padding:0 0 6px; } " +
      IN + " .cplpyl td { display:grid; grid-template-columns:120px minmax(0, 1fr); } " + IN + " .cplpyl td::before { content:attr(data-label); color: var(--text-muted); font-size:.94rem; } }",
    // On paper: the list alone, with every course named and the address of each link, and without the site's own header.
    "@media print { " + IN + " .cplpyl .codes[hidden] { display:block; } " + IN + " .cplpyl td button, " + IN + " .cplpyl .steps, " + IN + " .cplpyl .leave { display:none; } " + IN + ".listing .cplpw-cside, " + IN + ".listing .cplpw-gbar-host { display:none; } " +
      IN + " .cplpyl col.a { width:28%; } " + IN + " .cplpyl col.b { width:50%; } " + IN + " .cplpyl col.c { width:22%; } " + IN + " .cplpyl tr { break-inside:avoid; } " + IN + " .cplpyl th, " + IN + " .cplpyl td { padding-top:7px; padding-bottom:7px; } " +
      IN + " .cplpyl table, " + IN + " .cplpyl .sum { font-size:.9rem; } " + IN + " .cplpyl small, " + IN + " .cplpyl .say { font-size:.85rem; } " + IN + " .cplpyl .codes { font-size:.8rem; } " + IN + " .cplpyl td a::after { content:attr(href); display:block; font-size:.8rem; color: var(--text-muted); } }",
    "@media print { " + PRINTS + " > .header, " + PRINTS + " > .cpl-hamburger, " + PRINTS + " .cpl-sidebar { display:none; } " + PRINTS + " .cpl-layout { display:block; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("cplpyl-css")) return;
    var s = document.createElement("style");
    s.id = "cplpyl-css"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  // A course's units on this program: its own row's, those of the row it may stand in for, or the state file's. null: none.
  function unitsOf(t, code) {
    var hit = null, area = t.areas.filter(function (a) { return a.code === code; })[0], own = t.info(code).units_from_state_file;
    ((t.rec.record || {}).blocks || []).forEach(function (b) {
      (b.courses || []).forEach(function (c) {
        [c].concat(c.alternatives || []).forEach(function (x) { if (!hit && x.code === code && x.units != null) hit = [Number(x.units), Number(x.units_max != null ? x.units_max : x.units)]; });
      });
    });
    return hit || (area && area.units != null ? [Number(area.units), Number(area.units)] : own != null ? [Number(own), Number(own)] : null);
  }
  // Every course once, however many trainings earn it: { n, units }, the units left out where one of them has none.
  function tally(t, codes) {
    var once = {}, lo = 0, hi = 0, whole = true;
    codes.forEach(function (c) {
      if (once[c]) return;
      once[c] = true;
      var u = unitsOf(t, c);
      if (!u) { whole = false; return; }
      lo += u[0]; hi += u[1];
    });
    return { n: Object.keys(once).length, units: whole && hi > 0 ? t.plain.amount(lo, hi, t.plain.unit) : "" };
  }

  function page(t) {
    ensureCss();
    var el = t.el, C = window.CPL_PATHWAYS_COURSE, short = t.plain.short, box = el("section", "cplpw-rmain cplpyl"), top = el("div"), student = t.k.student, seq = 0;
    box.setAttribute("aria-label", "Credit to ask for");
    function course(code) { return code + (t.title(code) ? ", " + t.title(code) : ""); }
    function cell(tag, label, kids) {
      var c = el(tag, null, tag === "td" ? [el("div", null, kids)] : kids);
      c.setAttribute("role", tag === "th" ? "rowheader" : "cell");
      if (tag === "th") c.setAttribute("scope", "row"); else c.setAttribute("data-label", label);
      return c;
    }
    function row(name, note, codes, at) {
      var sum = tally(t, codes), kids, tr;
      if (codes.length === 1) kids = [course(codes[0]), sum.units ? el("small", null, sum.units) : null];
      else {
        var list = el("p", "codes", codes.map(course).join("; ") + "."), word = t.F.word("Show the courses", function () { list.hidden = !list.hidden; word.textContent = list.hidden ? "Show the courses" : "Hide the courses"; word.setAttribute("aria-expanded", String(!list.hidden)); });
        list.hidden = true; list.id = "cplpyl-codes-" + (++seq);
        word.setAttribute("aria-expanded", "false"); word.setAttribute("aria-controls", list.id);
        kids = [t.plain.many(codes.length, "course"), sum.units ? el("small", null, sum.units) : null, word, list];
      }
      tr = el("tr", null, [cell("th", "", [el("b", null, name), el("small", null, note)]), cell("td", "It can count for", kids.filter(Boolean)), cell("td", "Ask at", [at])]);
      tr.setAttribute("role", "row");
      return tr;
    }
    // The college's own page comes first; Credit for Being You serves a student still choosing (Sam, 2026-12-29).
    function creditPage(words) {
      var w = t.opens(t.F.word(words, function () {
        t.P.bar({ college: t.rec.college, what: "", exhibits: [], opener: w, via: "Every course that earns credit at " + t.rec.college });
      }), true);
      return w;
    }
    function door(name) {
      var w = creditPage(t.plain.of(short) + " credit page");
      w.setAttribute("aria-label", w.textContent + ", for " + name);
      return w;
    }
    function paint() {
      var have = t.ticks(), any = have.groups.length + have.codes.length > 0, groups = any ? have.groups : t.creds.groups.slice(0, MOST), every = [], rows;
      t.F.clear(top);
      rows = groups.map(function (g) { every = every.concat(g.codes); return row(g.name, C.brings(t, g), g.codes, door(g.name)); })
        .concat(have.codes.map(function (c) { every.push(c); return row(t.title(c) ? t.title(c) + ", " + c : c, "Finished at " + t.rec.college + ".", [c], "Already on your record"); }));
      if (!any) top.appendChild(el("p", "none", rows.length ? (student ? "Nothing is on it yet. " : "") + "These count for the most courses here." : "Ask the college what your training and work can earn here."));
      if (rows.length) {
        var heads = ["Training or course", "It can count for", "Ask at"].map(function (w) { var h = el("th", null, w); h.setAttribute("scope", "col"); h.setAttribute("role", "columnheader"); return h; });
        var tr = el("tr", null, heads), tb = el("table", null, [el("colgroup", null, [el("col", "a"), el("col", "b"), el("col", "c")]), el("thead", null, [tr]), el("tbody", null, rows)]);
        tr.setAttribute("role", "row"); tb.setAttribute("role", "table"); tb.setAttribute("aria-label", "Credit to ask for");
        top.appendChild(tb);
      }
      if (any) {
        var sum = tally(t, every), left = t.left();
        top.appendChild(el("p", "sum", "Together they can count for " + t.plain.many(sum.n, "course") + (sum.units ? ", " + sum.units : "") + ". " + t.plain.many(left.n, "course") + " left " + left.goal + (left.rest ? ": " + left.rest.charAt(0).toLowerCase() + left.rest.slice(1) : ".")));
      }
      top.appendChild(el("p", "say", short + " decides each one. When two match the same course, it counts once."));
      if (student) top.appendChild(el("p", "say leave", "Nothing here is stored or sent. A reload empties the list, so print or save it before you leave."));
    }
    paint();
    box.appendChild(top);
    var add = student ? t.opens(t.F.word("Add a course or training you have", function () { t.add(add); })) : null;
    var open = creditPage("Open " + t.plain.of(short) + " credit page");
    var find = t.listed.length ? t.opens(t.F.word("Find an online class for a course still needed", function () { t.find(find); })) : null;
    var talk = t.opens(t.F.word("Ask a counselor", function () { t.contact(talk, "counselor"); }));
    box.appendChild(el("div", "steps", [add ? t.words([add]) : null, el("h3", null, "Next steps"),
      t.words([open, t.F.word("Print or save the page", t.print), find, talk]),
      el("p", "say", ["Still choosing a college? ", t.out(C.portal, "Credit for Being You"), " shows what every community college awards for what you know."])]));
    box._paint = paint;
    return box;
  }

  window.CPL_PATHWAYS_LIST = { page: page, _tally: tally };
})();
