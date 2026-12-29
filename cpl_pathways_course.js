// cpl_pathways_course.js: a course beside its program's page, and Get credit below it (Sam, 2026-12-27, on the mock of the
// nine views: "looks beautiful! yes, matching the mock is good").
//
// #cpl-pathways/college/<name>/record/<control number>/course/<code>[/credit], and /credit for the whole program.
//   panel(t, code, opener)    the course, in the sidebar beside the page: what it teaches, what earns it, the same course
//                             at other colleges.
//   credit(t, code, opener)   the list to bring, the last steps and the college's own credit page, in the bar below.
// t is what the page hands over (kit in cpl_pathways_way.js); t.P holds the tab's readers (PARTS in cpl_pathways.js).
//
// WHAT IT SAYS. Learning outcomes are the newest read of the college's outline; a read that fails says so and never passes
// for none collected. A course with a common course number or a C-ID shows the official description word for word (Sam,
// 2026-12-27). The same course elsewhere shows only where another college is on its shared ID, and an M-ID carries no
// transfer guarantee. An exhibit whose code MAP cannot open keeps its line, and the rest still open the page.
// Guarded by tests/cpl_pathways_course.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_COURSE) return;

  var IN = "#tab-cpl-pathways .cplpy", FIRST = 3;
  var CSS = [
    IN + " .cplpyc { gap:22px; }",
    IN + " .cplpyc section { min-width:0; }",
    IN + " .cplpyc h4, " + IN + " .cplpyc-bar h4 { margin:0 0 8px; font-family:inherit; font-size:1rem; font-weight:700; color: var(--text-strong); }",
    IN + " .cplpyc p { margin:0; }",
    IN + " .cplpyc p + p, " + IN + " .cplpyc ul + p, " + IN + " .cplpyc p + ul { margin-top:8px; }",
    IN + " .cplpyc-plain { margin:0; padding-left:18px; color: var(--text-body); }",
    IN + " .cplpyc-plain li { margin:0 0 5px; overflow-wrap:anywhere; }",
    IN + " .cplpyc h4.cplpyc-sister { margin-top:16px; }",
    // Where the outcomes are printed: a word of its sentence, blue and a little bolder, with its underline on hover and focus alone.
    IN + " .cplpyc .src a { color:var(--link-text, var(--cobalt)); font-weight:600; text-decoration:none; }",
    IN + " .cplpyc .src a:hover, " + IN + " .cplpyc .src a:focus-visible { text-decoration:underline; }",
    IN + " .cplpyc .src, " + IN + " .cplpyc .sid, " + IN + " .cplpyc .grp { font-size:.92rem; color: var(--text-muted); overflow-wrap:anywhere; }",
    IN + " .cplpyc .cplpw-rgot { color: var(--seal-blue-text); font-weight:700; }",
    IN + " .cplpyc-rows { list-style:none; margin:0; padding:0; display:block; }",
    IN + " .cplpyc-rows > li { display:block; padding:9px 0; border:0; border-top:1px solid var(--border); overflow-wrap:anywhere; }",
    IN + " .cplpyc-rows > li[hidden] { display:none; }",
    IN + " .cplpyc-rows b { display:block; font-weight:600; color: var(--text-strong); }",
    IN + " .cplpyc-rows span { display:block; font-size:.94rem; color: var(--text-muted); }",
    IN + " .cplpyc-rows .cv { color: var(--text-body); }",
    IN + " .cplpyc-rows.two > li { display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:2px 12px; align-items:baseline; }",
    IN + " .cplpyc-go { margin-top:10px; }",
    IN + " .cplpyc-go .cplpf-go, " + IN + " .cplpyc .ask .cplpf-go { width:100%; }",
    // The head's line: the title, then the units, as the mock prints them.
    IN + " .cplpyc-side { border-width:0 0 0 1px; border-radius:0; }",
    IN + " .cplpyc-side .cplpw-cside-head { flex-wrap:wrap; gap:2px 12px; padding:0 0 10px 26px; border-bottom:0; }",
    "#tab-cpl-pathways .cplpyc-side .cplpw-cside-head h3 { font-size:1.25rem; }",
    IN + " .cplpyc-side .cplpw-cside-body { padding:10px 4px 18px 26px; }",
    IN + " .cplpyc-sub, " + IN + " .cplpw-cside-head .cplpyc-sub .u { font-size:1rem; color: var(--text-body); }",
    IN + " .cplpyc-sub { flex:1 1 100%; overflow-wrap:anywhere; }",
    // Below 900px the panel covers the page, so its own edges take the room back.
    "@media (max-width: 899px) { " + IN + " .cplpyc-side { border:0; } " + IN + " .cplpyc-side .cplpw-cside-head { padding:16px 18px 10px; } " + IN + " .cplpyc-side .cplpw-cside-body { padding:10px 18px 24px; } }",
    // Get credit, below the page.
    IN + " .cplpyc-bar { border:2px solid var(--seal-blue-text); border-radius:14px; overflow:hidden; }",
    IN + " .cplpyc-bar .cplpw-gbar-top { border-bottom:0; padding:16px 28px 4px; }",
    "#tab-cpl-pathways .cplpyc-bar .cplpw-gbar-top h3, " + IN + " .cplpyc-bar .what { font-size:1.2rem; font-weight:700; color: var(--text-strong); }",
    IN + " .cplpyc-bar .cplpw-gbar-top { flex-wrap:nowrap; } " + IN + " .cplpyc-bar .cplpw-gbar-top .w { gap:0 .3em; }",
    IN + " .cplpyc-bar .cplpw-gbar-body { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1.15fr) minmax(360px, 1.1fr); gap:28px; padding:12px 28px 24px; align-items:start; background: var(--surface-opaque); height:clamp(300px, 52vh, 560px); }",
    IN + " .cplpyc-bar .cplpw-gbar-body .list, " + IN + " .cplpyc-bar .page { min-width:0; font-size:1rem; }",
    IN + " .cplpyc-bar .page { display:flex; flex-direction:column; gap:6px; height:100%; min-height:300px; }",
    IN + " .cplpyc-bar .page .via { font-size:.92rem; color: var(--text-muted); overflow-wrap:anywhere; }",
    IN + " .cplpyc-bar .page .frame { flex:1 1 auto; }",
    IN + " .cplpyc-bar .cplpw-gbar-body .list ul { display:block; }",
    IN + " .cplpyc-steps { list-style:none; margin:0; padding:0; }",
    IN + " .cplpyc-steps li { display:grid; grid-template-columns:28px minmax(0, 1fr); gap:0 12px; padding:10px 0; border-top:1px solid var(--border); }",
    IN + " .cplpyc-steps .n { width:28px; height:28px; box-sizing:border-box; border:2px solid var(--cobalt); border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:.94rem; color: var(--seal-blue-text); }",
    IN + " .cplpyc-steps b { color: var(--text-strong); }",
    IN + " .cplpyc-steps p { margin:4px 0 0; color: var(--text-body); }",
    IN + " .cplpyc-steps b + p { margin-top:0; }",
    IN + " .cplpyc-steps a.cplpf-go { display:flex; align-items:center; justify-content:center; text-align:center; text-decoration:none; }",
    "@container cplpf (max-width:900px) { " + IN + " .cplpyc-bar .cplpw-gbar-body { grid-template-columns:minmax(0, 1fr); padding:12px 16px 20px; } " + IN + " .cplpyc-bar .cplpw-gbar-top { padding:14px 16px 4px; } " + IN + " .cplpyc-bar .page { height:auto; } " + IN + " .cplpyc-bar .page .frame { min-height:420px; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("cplpyc-css")) return;
    var s = document.createElement("style");
    s.id = "cplpyc-css"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  // "Ironworker Apprenticeship — Reinforcing" reads with a comma on a page that says each name once.
  function plainName(s) { return String(s || "").replace(/\s*[—:]\s+/g, ", "); }
  function units(n) { return n == null || n === "" ? "" : (Math.round(Number(n) * 100) / 100) + (Number(n) === 1 ? " unit" : " units"); }
  function section(t, cls, head) { var s = t.el("section", cls); if (head) s.appendChild(t.h3(head)); return s; }
  function again(t, words, fn) { return t.words([t.F.word(words || "Try again", fn)]); }

  /* ── The course ── */
  function panel(t, code, opener) {
    ensureCss();
    var el = t.el, k = t.k, rec = t.rec, P = t.P, info = t.info(code), at = t.ask(code), tile = t.card(code), college = !k.student;
    var asks = at ? P.asks(rec, at.c, at.b) : { units: "", group: "" }, body = el("div", "cplpw-cside-body cplpyc"), title = t.title(code);
    var sub = el("span", "cplpyc-sub", [title ? el("span", "ttl", title) : null, title && asks.units ? ", " : null, asks.units ? el("span", "u", asks.units) : null]);
    function add(n) { if (n) body.appendChild(n); }

    var who = el("section", "who"), more = tile && tile.querySelector(".cplpw-rmore");
    if (asks.group) who.appendChild(el("p", "grp", asks.group));
    if (more && more.firstChild) { more.hidden = false; who.appendChild(more); }
    function yours() {
      var was = who.querySelector(".got"), is = through(t, code);
      if (was) who.removeChild(was);
      if (is) who.appendChild(is);
      who.hidden = !who.firstChild;
    }
    yours();
    add(who);

    var learn = section(t, "learn", "Learning outcomes"), aims = el("section", "aims");
    add(learn);
    /* Everyone sees what earns it, what could be adopted and what could be requested (Sam, 2026-12-28), a student's own next
       step before the last two. */
    add(earns(t, code, info, college));
    if (!college) add(ask(t, code, info));
    add(could(t, code, info, college));
    if (window.CPL_PATHWAYS_CERTS) add(window.CPL_PATHWAYS_CERTS.course(t, code));
    var same = el("section", "same");
    add(same);
    add(described(t, code, info));
    var on = el("section", "on"), assist = tile && tile.querySelector(".cplpw-rassistbox");
    P.transfers(rec.college, code, on);
    if (assist) { assist.hidden = false; on.appendChild(assist); }
    add(on);
    aims.hidden = true;
    add(aims);

    var code_ = tile && tile.querySelector("button.cplpw-rcode");
    var aside = P.side(rec, code, "Resize the course details", body, code_ || opener, { sub: sub, tile: tile, quiet: !opener && !k.part.returned, closed: function () { k.closePart({}); } });
    if (!aside) return null;
    aside.classList.add("cplpyc-side");
    outcomes(t, code, learn, aims);
    matches(t, info, same, college);
    P.listed(rec.college, code, tile, on);
    aside._paint = yours;
    return aside;
  }

  // What a student has that earns it.
  function through(t, code) {
    var have = t.ticks(), by = have.groups.filter(function (g) { return g.codes.indexOf(code) >= 0; }).map(function (g) { return g.name; }), own = have.codes.indexOf(code) >= 0;
    if (!by.length && !own) return null;
    return t.el("p", "got", [t.el("b", "cplpw-rgot", "You have this"), t.el("span", "src", own ? ", on your " + t.plain.short + " record" : ", through " + t.plain.said(by))]);
  }

  function printed(t, r) {
    var items = r.outcomes || [];
    return r.shape === "paragraph" && items.length === 1 ? t.el("p", null, items[0]) : t.el("ul", "cplpyc-plain", items.map(function (o) { return t.el("li", null, o); }));
  }
  function readFrom(t, r) {
    return t.el("p", "src", ["As printed in ", t.P.source(r.source_url, t.P.sourceOf[r.source_kind] || "the college’s page"), r.loaded_at ? ", read " + t.P.day(r.loaded_at) + "." : "."]);
  }
  // None on file here, and a college of the same district teaches the same course: its outcomes, named as its own.
  function fromSister(t, box, s) {
    box.appendChild(t.quiet("None on file for " + t.plain.short + " yet. " + s.college + ", in the same district, teaches this course " +
      (s.alike === 100 ? "with the same description, word for word." : "with a description " + s.alike + "% the same.")));
    box.appendChild(t.el("h4", "cplpyc-sister", "Learning outcomes at " + s.college));
    s.rows.forEach(function (r) { if (r.lead) box.appendChild(t.el("p", null, r.lead)); box.appendChild(printed(t, r)); box.appendChild(readFrom(t, r)); });
    box.appendChild(t.el("p", "src", ["Where the two colleges describe a course this alike, their outcomes agree " + s.agree + " times in 100. ", t.P.confidence(s.agree)]));
  }
  function outcomes(t, code, box, aims) {
    var wait = t.quiet("Reading the learning outcomes…");
    wait.setAttribute("role", "status");
    while (box.children.length > 1) box.removeChild(box.lastChild);
    box.appendChild(wait);
    t.P.learn(t.rec, code).then(function (got) {
      if (!box.isConnected) return;
      box.removeChild(wait);
      if (got.slo.length) got.slo.forEach(function (r) { if (r.lead) box.appendChild(t.el("p", null, r.lead)); box.appendChild(printed(t, r)); box.appendChild(readFrom(t, r)); });
      else if (got.printed) {
        box.appendChild(printed(t, got.printed));
        box.appendChild(t.el("p", "src", ["Copied word for word from ", t.P.source(got.printed.url, "the " + (got.printed.year ? got.printed.year + " " : "") + "catalog"), "."]));
      } else if (got.sister) fromSister(t, box, got.sister);
      else box.appendChild(t.quiet("Not collected for this course yet."));
      if (!got.objective.length) return;
      var n = got.objective.reduce(function (sum, r) { return sum + r.outcomes.length; }, 0), kids = [t.el("summary", null, "Course objectives (" + n + ")")];
      got.objective.forEach(function (r) { kids.push(printed(t, r), readFrom(t, r)); });
      aims.appendChild(t.el("details", "cplpy-fold", kids));
      aims.hidden = false;
    }, function () {
      if (!box.isConnected) return;
      wait.textContent = "The learning outcomes could not be read just now.";
      box.appendChild(again(t, "", function () { outcomes(t, code, box, aims); }));
    });
  }

  /* The credentials that earn the course at this college. A college also sees each one's type and MAP exhibit, and can open
     its credit page on that exhibit alone. Military training is one row for a student, and each training for a college. */
  function kinds(t, info) {
    var here = info.here || {}, ex = here.exhibits || [], own = [], ace = [];
    ex.forEach(function (e) { (e.source === "ACE" ? ace : own).push(e); });
    if (!ex.length) own = (here.credentials || []).map(function (c) { return { credential: c }; });
    return { ace: ace, own: t.P.exhibit.groups(own) };
  }
  function earns(t, code, info, college) {
    if (!info.here) return null;
    var got = kinds(t, info), sec = section(t, "cplpw-rhere", "Credentials that earn it at " + t.plain.short), X = t.P.exhibit;
    // A credential once: for a student its schools, for a college each of its MAP exhibits under it, by the exhibit's school.
    function group(g) {
      if (g.exhibits.length === 1 && college) return row(g.exhibits[0]);
      var li = t.el("li", null, [t.el("b", "t", plainName(g.name))]), says = X.of(g);
      if (!college) { if (g.schools.length) li.appendChild(t.el("span", "k", says)); return li; }
      li.appendChild(t.el("ul", "cplpyc-each", g.exhibits.map(function (e) {
        var s = window.CPL_PATHWAYS_SCHOOLS && window.CPL_PATHWAYS_SCHOOLS.of(e), inner = row(e);
        inner.replaceChild(t.el("span", null, s ? s.schools.join(" and ") : X.type(e) || "MAP"), inner.firstChild);
        return inner;
      })));
      return li;
    }
    function row(e) {
      var li = t.el("li", null, [t.el("b", "t", plainName(X.name(e)))]), through = X.through(e), kind = X.type(e);
      if (!college) return li;
      if (kind || e.exhibit) li.appendChild(t.el("span", "k", [kind, e.exhibit && "MAP exhibit " + e.exhibit].filter(Boolean).join(" · ") + (through ? ", through " + through + ", the credit version of this course" : "")));
      if (!e.exhibit) return li;
      if (!X.opens(e)) { li.appendChild(t.el("span", "k", "Find it on the college’s credit page: MAP cannot open it by its code.")); return li; }
      var go = t.el("button", "cplpw-rgo", "Get credit on this exhibit");
      go.type = "button";
      t.opens(go, true);
      go.addEventListener("click", function () { t.P.bar({ college: t.rec.college, what: X.name(e) + " · " + code, exhibits: [e], opener: go }); });
      li.appendChild(go);
      return li;
    }
    function list(rows, noun, draw) {
      var ul = t.el("ul", "cplpyc-rows", rows.map(draw || row)), word = t.some(ul, t.few || 5, "See all " + rows.length + " " + noun, "Show the first 5");
      sec.appendChild(ul);
      if (word) sec.appendChild(t.words([word]));
    }
    if (got.own.length) list(got.own, "credentials", group);
    if (got.ace.length && college) { sec.appendChild(t.quiet(t.military + " (" + got.ace.length + ")")); list(got.ace, "trainings"); }
    else if (got.ace.length) sec.appendChild(t.el("ul", "cplpyc-rows", [t.el("li", null, [t.el("b", "t", t.military), t.el("span", "k", t.plain.many(got.ace.length, "training") + " on a Joint Services Transcript")])]));
    if (!sec.querySelector("li")) sec.appendChild(t.quiet(t.plain.many(info.here.recs || 0, "MAP credit recommendation") + "."));
    return sec;
  }

  // What the college could add: a credential another college already credits, then the state's own recommendations. The
  // request is the college's next step, and a quiet word to a student.
  function could(t, code, info, college) {
    var a = ((info.adopt || {}).credentials) || [], c = info.consider || [];
    if (!a.length && !c.length) return null;
    var sec = section(t, "could", info.here ? "Another credential could also earn it" : "A credential could earn it"), go;
    var ul = t.el("ul", "cplpyc-rows", a.map(function (x) {
      var at = x.colleges || [];
      return t.el("li", null, [t.el("b", null, plainName(x.credential)), at.length ? t.el("span", null, at[0] + (at.length > 1 ? " and " + t.plain.many(at.length - 1, "more college") + " award credit for it" : " awards credit for it")) : null]);
    }).concat(c.map(function (x) { return t.el("li", null, [t.el("b", null, plainName(x.credential)), t.el("span", null, "Statewide recommendation" + (x.cid ? " for C-ID " + x.cid : ""))]); })));
    var n = ul.children.length, word = t.some(ul, t.few || 5, "See all " + n + " credentials", "Show the first 5");
    sec.appendChild(ul);
    if (word) sec.appendChild(t.words([word]));
    go = t.opens((college ? t.F.next : t.F.word)("Request Adopt", function () { t.k.openPart({ course: code, adopt: true }, go); }));
    sec.appendChild(college ? t.el("p", "cplpyc-go", [go]) : t.words([go]));
    return sec;
  }

  // A student's next step on it.
  function ask(t, code, info) {
    var go;
    if (!info.here) {
      go = t.opens(t.F.word("Ask a counselor", function () { t.contact(go, "counselor"); }));
      return t.el("section", "ask", [t.quiet("Ask the college what your training can earn here."), t.words([go])]);
    }
    go = t.opens(t.F.next("Get credit for this course", function () { t.k.openPart({ course: code, credit: true }, go); }), true);
    return t.el("section", "ask", [go]);
  }

  /* The same course at other colleges. No other college on it: no line at all. */
  function matches(t, info, box, college) {
    t.P.elsewhere(t.rec.college, info).then(function (got) {
      if (!box.isConnected || !got.colleges.length) return;
      box.appendChild(t.h3("Matches at other colleges"));
      var ul = t.el("ul", "cplpyc-rows", got.colleges.map(function (c) {
        return t.el("li", null, [t.el("b", null, c.college)].concat(c.courses.map(function (x) { return t.el("span", null, [x.code, x.title, units(x.units)].filter(Boolean).join(", ")); })));
      })), word = t.some(ul, FIRST, "See all " + got.colleges.length + " colleges", "Show the first " + FIRST);
      box.appendChild(ul);
      if (word) box.appendChild(t.words([word]));
      box.appendChild(t.el("p", "src", [t.el("b", "cplpy-planned", "Planned"), " Shared ID " + got.id + ". " + (college ? "When a student brings" : "If you took") + " one of these, the match is evidence for the evaluator, who decides." +
        (got.kind === "M-ID" ? " It carries no transfer guarantee." : "")]));
    }, function () {
      if (!box.isConnected) return;
      box.appendChild(t.h3("Matches at other colleges"));
      box.appendChild(t.quiet("The other colleges’ courses could not be read just now."));
    });
  }

  /* Its description: the official text where it has a common course number or a C-ID, else the college's own. */
  function described(t, code, info) {
    var sec = section(t, "desc", "Catalog description"), text = t.el("p", "dtext", "Reading the description…");
    sec.appendChild(text);
    function own() { text.textContent = "Reading the description…"; t.P.coci(t.rec, code, info, text); }
    t.P.official(info).then(function (got) {
      if (!got.length) { own(); return; }
      sec.querySelector("h4").textContent = "Official description";
      got.forEach(function (o, i) {
        var p = i ? sec.insertBefore(t.el("p", "dtext"), sec.querySelector(".src.of")) : text;
        p.textContent = o.text;
        if (got.length > 1) p.insertBefore(t.el("b", null, o.id + ". "), p.firstChild);
        if (!i) sec.insertBefore(t.el("p", "src of", "The state’s text for " + (o.kind === "CCN" ? "common course number " : "C-ID ") + t.plain.said(got.map(function (x) { return x.id; })) + ", word for word."), text.nextSibling);
      });
    }, function () { text.textContent = "The official description could not be read just now."; });
    t.P.shared(t.rec, info, sec);
    return sec;
  }

  /* ── Get credit ── */
  var PORTAL = "https://creditforbeingyou.org/main/student", APPLY = "https://cccapply.org/us/";
  /* The next step (Sam, 2026-12-29: "it's not really clear from a student point of view what to do--go to cfby.org or go to
     the college landing page. do you think you could make the choice clear and easy?"). A student can ask at both. This page
     is one college's, so its own page comes first, as the one filled button; the statewide site serves a student who has not
     picked a college yet, and says so. */
  function steps(t, url) {
    var c = t.rec.college, short = t.plain.short, kids = [t.h3(t.k.student ? "Your next step" : "A student’s next step")], go;
    if (url === undefined) kids.push(t.quiet("Reading the college’s credit page…"));
    else if (url) {
      go = t.out(url, "Request credit at " + c);
      go.className = "cplpf-go";
      kids.push(t.el("p", "cplpyc-go", [go]), t.el("p", null, "It opens " + t.plain.of(c) + " own credit page. Find your class or certificate there and press Request CPL. " + short + "’s CPL team reads it, and the college decides."));
    } else kids.push(t.el("p", null, (url === null ? c + "’s credit page could not be read just now." : c + " has no credit page of its own on file.") + " Ask through Credit for Being You, below, and choose " + short + "."));
    kids.push(t.h3("Not enrolled yet?"), t.el("p", null, ["Credit goes on the record of an enrolled student. ", t.out(APPLY, "Apply to " + short + " through CCCApply"), ". It is free."]));
    kids.push(t.h3(url || url === undefined ? "Still choosing a college?" : "Ask here"), t.el("p", null, [t.out(PORTAL, "Credit for Being You"), " shows what every community college awards for what you know, and keeps your training in one place. Use it to compare, then ask the college you pick."]));
    return t.el("div", "steps", kids);
  }
  // A credential's line: what to bring for it, and what the record says of an exhibit it comes by.
  function brings(t, g) { return "Bring " + t.bring[g.kind] + "."; }
  function exhibitNotes(t, li, ex) {
    ex.forEach(function (e) {
      t.P.exhibit.says(e, t.rec.college).forEach(function (s) { li.appendChild(t.el("span", "cv", s)); });
      if (e.exhibit && !t.P.exhibit.opens(e)) li.appendChild(t.el("span", "k", "Find MAP exhibit " + e.exhibit + " on the college’s page: MAP cannot open it by its code."));
    });
    return li;
  }
  function toBring(t, code, info, ex) {
    var have = t.ticks(), student = t.k.student, groups = have.groups.filter(function (g) { return !code || g.codes.indexOf(code) >= 0; }), own = have.codes.filter(function (c) { return !code || c === code; });
    var box = t.el("div", "list", [t.h3(student ? "Your list to bring" : "The list a student brings")]), rows = [], two = false, add, keep, word;
    groups.forEach(function (g) {
      var from = (have.from || {})[g.id];   // the class a student ticked, by its school's own name for it
      if (from) { rows.push(t.el("li", null, [t.el("b", null, from.name + ", " + from.school), t.el("span", null, "Earns " + t.plain.said(g.codes) + "."), t.el("span", null, "Bring your transcript from " + from.school + " that shows the class and its grade.")])); return; }
      rows.push(exhibitNotes(t, t.el("li", null, [t.el("b", null, g.name), t.el("span", null, brings(t, g))]), ex.filter(function (e) { return g.exhibits.indexOf(e) >= 0; })));
    });
    own.forEach(function (c) { rows.push(t.el("li", null, [t.el("b", null, t.title(c) + ", " + c), t.el("span", null, "Already on your " + t.plain.short + " record.")])); });
    if (!rows.length) {
      box.appendChild(t.quiet((student ? "Nothing is on it yet. " : "") + (code ? "Any one of these can earn " + code + "." : "These count for the most courses here.")));
      if (code) {
        var got = kinds(t, info);
        rows = got.own.map(function (g) {
          var kind = t.P.exhibit.of(g), via = t.P.exhibit.through(g.exhibits[0]);
          return exhibitNotes(t, t.el("li", null, [t.el("b", null, plainName(g.name)), kind || via ? t.el("span", "k", kind + (via ? (kind ? ", through " : "Through ") + via + ", the credit version of this course" : "")) : null]), student ? [g.exhibits[0]] : g.exhibits);
        });
        if (got.ace.length) rows.push(t.el("li", null, [t.el("b", null, t.military), t.el("span", "k", "Bring " + t.bring.military + ".")]));
      } else {
        two = true;
        rows = t.creds.groups.map(function (g) { return t.el("li", null, [t.el("b", null, g.name), t.el("span", null, t.plain.many(g.codes.length, "course"))]); });
      }
    }
    var ul = t.el("ul", "cplpyc-rows" + (two ? " two" : ""), rows);
    word = t.some(ul, t.few || 5, "See all " + rows.length, "Show the first 5");
    box.appendChild(ul);
    // The list to tick opens beside the page, and offers Get credit again once something is on it.
    add = student ? t.opens(t.F.word("Add a course or training you have", function () { t.add(); })) : null;
    keep = t.F.word(student ? "Print or save this list" : "The list as a page to print", function () { t.k.openPart({ list: true }, keep); });
    box.appendChild(t.words([word, add, keep]));
    return box;
  }
  // What MAP's page opens on: the course's exhibits; for a program, those of what a student ticked, else all of them. More
  // than MAP opens at once, and it opens on every course.
  function opensOn(t, code, info) {
    var ex = [], ids = {}, have = t.ticks().groups;
    function take(x) { if (x && !ids[x.exhibit]) { ids[x.exhibit] = true; ex.push(x); } }
    if (code) ((info.here && info.here.exhibits) || []).forEach(take);
    else (have.length ? have : t.creds.groups).forEach(function (g) { g.exhibits.forEach(take); });
    return ex;
  }
  function credit(t, code, opener) {
    ensureCss();
    var k = t.k, info = code ? t.info(code) : {}, ex = opensOn(t, code, info), fits = ex.filter(t.P.exhibit.opens).length <= t.P.exhibit.most, back = !k.part.card && code ? { course: code } : {}, list = toBring(t, code, info, ex), next = steps(t);
    var bar = t.P.bar({ college: t.rec.college, what: code ? "for " + code : "", exhibits: fits ? ex : [], opener: opener, via: "Every course that earns credit at " + t.rec.college,
      says: k.student ? t.plain.of(t.rec.college) + " own credit page, opened on " + (code ? "what earns " + code : "the credentials that count here") + "." : "",
      before: [list, next], landed: function (url) { var is = steps(t, url); next.parentNode.replaceChild(is, next); next = is; }, cls: "cplpyc-bar", quiet: !opener, closed: function () { k.closePart(back); } });
    if (bar) bar._paint = function () { var is = toBring(t, code, info, ex); list.parentNode.replaceChild(is, list); list = is; };
    return bar;
  }

  window.CPL_PATHWAYS_COURSE = { panel: panel, credit: credit, portal: PORTAL, brings: brings, plain: plainName, css: ensureCss };
})();
