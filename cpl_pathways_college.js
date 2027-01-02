// cpl_pathways_college.js: a college's page in CPL Pathways (Sam, 2026-12-27, on the mock of the nine views: "looks
// beautiful! yes, matching the mock is good").
//
// #cpl-pathways/college/<name>, and as its own staff read it #cpl-pathways/college/<name>/mine
// As a student: the programs where credit already counts, the most credit first. As a college: its own staff's homepage
// (Sam, 2027-01-01), the next steps, the credentials and the programs to adopt, the records to review, the progress, CPL
// funding and MAP's contacts. The credentials and the programs are drawn here, and the other cards by
// cpl_pathways_mine.js; where that file did not load, and for a partner, the page is the two lists with the catalog check.
// The List of the college's programs, with its filters, columns and spreadsheet, is one press away
// (#cpl-pathways/college/<name>/programs[/<filter>]), and so are its credentials and, for its staff, its occupations.
//
// EVERY FIGURE OPENS THE ROWS IT COUNTS, and equals them: the programs in all, those with credit and those with a course
// to open are each counted from the rows the List draws. Two kinds stand outside every count, each under its own heading:
// general education patterns, each opening its record, and the programs a current catalog does not print, each with its
// low confidence bar (Sam, 2026-11-28). The publish step marks both (kb/_build_pathways_index.py); no rule for either is
// written here.
//
// cpl_pathways.js keeps the rows and every address, and calls draw(ctx) when this view is on screen and again whenever
// its rows change. Beside what a search reads of ctx (cpl_pathways_search.js, whose rows these are), this file reads:
//   patterns                 the general education patterns, as `rows` are
//   ladder(college)          a promise of the college's own file of pathways (kb/status/program_ladders/)
//   adopt(credential, from)  opens Request Adopt for one credential, beside the page; nothing is sent from here
//   jobs(), loadJobs()       the college's occupations, { n } for how many its list holds: false where no list covers it,
//                            undefined until loadJobs has read the index, null where it did not load
//   credType()               the first CPL type with a credential at the college, where By CPL type opens, "" for none
//   review                   for a signed-in reviewer: read(), the college's records with their checks; fails(record) and
//                            checks(record), the ones it fails; paint(node, got), the line on its program data. null for
//                            everyone else.
// Tests: tests/cpl_pathways_college.test.js and tests/cpl_pathways_mine.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_COLLEGE) return;
  var FEW = { student: 7, college: 5, credentials: 3, staff: 3 };   // staff: on their page, where each list is one card of several
  var IN = "#tab-cpl-pathways .cplpc";
  /* What cpl_pathways.js draws and this page seats: the line on a college's program data, whose words look like every other
     word that acts. */
  var CSS = [
    IN + " .cplpw-colstat { margin:16px 0 0; }",
    IN + ".cplpc-own .cplps-top .cplpf-go { width:auto; }",   // the staff's cards keep their ways in side by side on a narrow screen too
    IN + " .cplpw-colstat .go { text-decoration:none; }",
    IN + " .cplpw-colstat .go:hover, " + IN + " .cplpw-colstat .go:focus-visible { text-decoration:underline; text-underline-offset:3px; }"
  ].join("\n");
  var FAILED = "The live record did not load. Reload to try again.", READING = "Reading the programs…";
  function kit() { return window.CPL_PATHWAYS_FRAME; }
  function words() { return window.CPL_PATHWAYS_WAY.words; }
  function R() { return window.CPL_PATHWAYS_SEARCH.rows; }

  function figures(rows) {
    var f = { all: rows.length, here: 0, adopt: 0, low: 0, uncounted: 0 };
    rows.forEach(function (r) {
      if (r.here > 0) f.here++;
      if (r.adopt > 0) f.adopt++;
      if (r.low) f.low++;
      if (r.here == null) f.uncounted++;
    });
    return f;
  }
  // The college's file of pathways, in the rows' own terms.
  function waysOf(college, list) {
    return list.map(function (w) {
      return { college: college, id: w.id, title: w.title, stops: (w.stops || []).map(function (s) {
        return { level: s.level, control: s.control_number ? String(s.control_number) : null, title: s.title, note: s.note };
      }) };
    });
  }

  var V = null, now = null, ways = {};   // ways: a college's pathways once its file is read, [] where it has none
  function make() {
    var F = kit(), st = document.createElement("style");
    R().ensureCss();
    st.id = "cplpc-css"; st.textContent = CSS;
    document.head.appendChild(st);
    V = { creds: F.el("section", "cplpf-box"), programs: F.el("section", "cplpf-box"), patterns: F.el("section", "cplpf-box"), gone: F.el("div"), review: F.el("section", "cplpf-box"), lists: {} };
    V.page = F.el("div", "cplpf cplpc", [V.creds, V.programs, V.patterns, V.gone, V.review]);
  }
  // The staff's cards take their places around the two lists, once, when their file is in.
  function seat(M) {
    if (V.cards || !M) return;
    var c = V.cards = M.parts();
    V.page.insertBefore(c.steps, V.creds);
    [c.records, c.progress, c.two].forEach(function (x) { V.page.insertBefore(x, V.review); });
    V.page.appendChild(c.bar);
  }
  function go(to) { return function () { now.go(Object.assign({ college: now.college }, to)); }; }
  function big(t) { return kit().el("p", "cplpf-big", t); }
  function quiet(t) { return kit().el("p", "cplpf-quiet", t); }

  /* The lead: each figure the word that opens its rows. */
  function lead(ctx, f, college) {
    var W = words(), num = R().num;
    if (ctx.failed || !ctx.reading && !f.all) return "";
    if (ctx.reading) return READING;
    function part(n) { return n < f.all ? num(n) + " of them" : f.all === 1 ? "it" : "all of them"; }
    var all = [W.many(f.all, "program"), go({ list: true })], here = " CPL counts in ";
    if (ctx.counting && f.uncounted) return [all, ". Counting CPL…"];
    if (college && f.adopt) {
      return [[num(f.adopt), go({ f: "adopt" }), W.many(f.adopt, "program") + " with CPL to adopt"], " of ", all,
        (f.adopt === 1 ? " has" : " have") + " CPL to adopt."].concat(f.here ? [here, [W.many(f.here, "program"), go({ f: "here" }), W.many(f.here, "program") + " where CPL counts"], "."] : []);
    }
    return [all, "."].concat(f.here ? [here, [part(f.here), go({ f: "here" })], "."]
      : f.adopt ? [" Another college gives CPL for a course in ", [part(f.adopt), go({ f: "adopt" })], "."] : []);
  }

  function second(b) { b.classList.add("second"); return b; }   // outlined, beside the page's one filled button

  /* ── The college's programs, each pathway one row ──
     A student sees the ones where CPL counts, the most credit first; where none does yet, what earns credit at another
     college. A college sees the pathway with the most credit that has a course to open, then the most courses to open.
     own: the college's general education patterns on its staff's page, where they close this list; null on any other. */
  function paintPrograms(ctx, rows, f, college, own) {
    var F = kit(), K = R(), num = K.num, key = college ? "adopt" : f.here ? "here" : "there", by = key === "here" ? "here" : "adopt";
    var all = K.gather(ways[ctx.college], rows, ctx.hand), on = all.filter(function (p) { return K.counts(p, by) > 0; }), first = -1, say = null;
    if (!on.length) on = all;
    on.sort(K.most(by));
    // For the briefing: every row, in the order below, then the patterns that close the list on the page.
    V.lists.programs = { all: on, row: function (p) { return K.row(p, { go: ctx.go, key: key, counting: ctx.counting }); },
      also: function () { var n = gathered(own || []).length; return n ? Array.prototype.slice.call(l.ul.children, -n) : []; } };
    if (college && f.adopt) {
      on.forEach(function (p, i) { if (K.counts(p, "here") && (first < 0 || K.counts(p, "here") > K.counts(on[first], "here"))) first = i; });
      if (first > 0) on.unshift(on.splice(first, 1)[0]);
      say = first > 0 ? "Most CPL first, then most to adopt" : "Most to adopt first";
    }
    var l = K.listed(on, own ? Math.max(2, FEW.staff - own.length) : college ? FEW.college : FEW.student, function (p, i) { return K.row(p, { go: ctx.go, key: key, counting: ctx.counting, first: false }); }), foot = F.el("p", "cplps-more");
    gathered(own || []).forEach(function (p) {
      var li = K.row(p, { go: ctx.go, key: "here", counting: ctx.counting, kind: "General education pattern" });
      li.querySelector("p").title = NO_FIGURE;
      l.ul.appendChild(li);
    });
    // Both ways into the whole list stand beside the heading, as buttons (Sam, 2027-01-01: "higher up and a bit more
    // conspicuous"). See all programs is the card's filled one; on the staff's own page that is its Next step instead.
    if (by === "here" && f.here > 1) foot.appendChild(second(F.next("See all " + num(f.here) + " with CPL", go({ f: "here" }))));
    if (college && f.adopt > 1) foot.appendChild(second(F.next("See all " + num(f.adopt), go({ f: "adopt" })))).setAttribute("aria-label", "See all " + num(f.adopt) + " programs with CPL to adopt");
    var every = F.next(f.all > 1 ? "See all " + num(f.all) + " programs" : "See as a list", go({ list: true }));
    foot.appendChild(own ? second(every) : every);
    var head = K.heading(college && f.adopt ? "Programs with CPL to adopt" : key === "here" ? "Programs where CPL counts" : "Programs");
    if (own && say) head.title = say;
    K.fill(V.programs, [F.el("div", "cplps-top", [head, foot]), say && !own && quiet(say), l.ul,
      f.uncounted && !ctx.counting ? quiet(words().many(f.uncounted, "program") + (f.uncounted === 1 ? " is" : " are") + " not counted yet.") : null]);
  }

  /* ── The credentials to adopt first ──
     Each has a statewide recommendation or a course match, earns credit at another college, and lines up with a course this
     one teaches (cpl_pathways.js, credSet). The rest open below the first ones, so the figure is the rows it opens. On the
     staff's page the first of them all is a next step (cpl_pathways_mine.js), so this list starts at the second, and the
     ways into the college's credentials and its occupations stand here even where none is left to adopt. */
  function paintCreds(ctx, recs, few, staff) {
    var F = kit(), K = R(), W = words(), name = W.short(ctx.college), n = recs.length, jobs = staff && ctx.jobs(), type = staff && ctx.credType(), l;
    V.lists.creds = { all: recs, row: row };
    if (!n && !staff) { K.fill(V.creds, []); return; }
    l = !n ? { ul: null, more: F.el("p", "cplps-more") } : K.listed(recs, few, row, "See all " + K.num(n));
    function row(c) {
      function opener(t) {
        var b = F.word(t, function () { now.adopt(c, b); });
        b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "cplpw-panel");
        return b;
      }
      var title = opener(c.t), ask = opener("Request Adopt");
      title.className += " cplps-t";
      ask.setAttribute("aria-label", "Request Adopt: " + c.t);
      return F.el("li", null, [F.el("div", null, [title, c.i ? F.el("p", null, c.i) : null]),
        F.el("p", null, [name + " teaches " + K.taught(c.course) + ". ", F.el("b", null, W.many(c.n, "college")), c.n === 1 ? " gives CPL." : " give CPL."]), ask]);
    }
    if (n) { l.more.firstChild.className = "cplpf-go second"; l.more.firstChild.setAttribute("aria-label", "See all " + K.num(n) + " credentials to adopt"); }   // the rest of this card's own rows
    l.more.appendChild(second(F.next("See all credentials", go({ lens: "creds" }))));
    if (jobs || jobs === null) l.more.appendChild(F.word("By occupation" + (jobs ? " (" + K.num(jobs.n) + ")" : ""), go({ lens: "jobs" })));
    if (type) l.more.appendChild(F.word("By CPL type", go({ lens: "creds", f: type })));
    K.fill(V.creds, [F.el("div", "cplps-top", [K.heading(n ? "Credentials to adopt first" : "Credentials"), l.more]), l.ul]);
  }

  /* ── The general education patterns (Sam, 2026-11-28) ── */
  var NO_FIGURE = "In no figure on this page.";
  function gathered(list) { return R().gather([], list, null).sort(function (a, b) { return a.title.localeCompare(b.title); }); }
  function paintPatterns(ctx, list) {
    var F = kit(), K = R(), ul = F.el("ul", "cplps-rows");
    if (!list.length) { K.fill(V.patterns, []); return; }
    gathered(list).forEach(function (p) { ul.appendChild(K.row(p, { go: ctx.go, key: "here", counting: ctx.counting })); });
    var head = K.heading("General education patterns");
    head.title = NO_FIGURE;
    K.fill(V.patterns, [head, quiet("Courses CSU or UC accepts for transfer"), ul]);
  }

  /* ── The catalog check, at the foot of the College view where the staff's cards did not load (Sam, 2026-12-30: the
     college's to read, never the student's). A signed-in reviewer also sees the records that fail a check. ── */
  function paintReview(ctx, rows, f, shown) {
    var F = kit(), K = R(), at = ctx.college, mine = {}, line = F.el("p", "cplpw-colstat"), fig = F.el("span", "cplpf-wait", "Reading"), fails, low;
    if (!shown || !ctx.review && !f.low) { K.fill(V.review, []); return; }
    function figure(n, to) { var b = F.word(K.num(n), go(to)); b.className += " cplpf-fig"; return b; }
    low = F.card([figure(f.low, { f: "low" }), F.el("p", null, f.low === 1 ? "program with low confidence" : "programs with low confidence")]);
    if (!ctx.review) { K.fill(V.review, [K.heading("Catalog check"), F.el("ul", "cplpf-three", [low])]); return; }
    line.setAttribute("role", "status");
    line.textContent = "Reading the program data…";
    fails = F.card([fig, F.el("p", null, "records that fail a check")]);
    K.fill(V.review, [K.heading("Catalog check"), F.el("ul", "cplpf-three", [low, fails]), line]);
    rows.forEach(function (r) { mine[r.control] = true; });
    ctx.review.read().then(function (got) {
      if (!line.isConnected || now.college !== at) return;
      line.textContent = "";
      now.review.paint(line, got);
      fails.replaceChild(figure(got.records.filter(function (r) { return mine[r.control_number] && now.review.fails(r); }).length, { f: "fail" }), fig);
    }).catch(function () {
      if (!line.isConnected) return;
      line.textContent = "The program data did not load. Reload to try again.";
      fig.className = "cplpf-fig"; fig.textContent = "TBA";
    });
  }

  function draw(ctx) {
    var F = kit(), K = R(), M = window.CPL_PATHWAYS_MINE, at = ctx.college, college = F.say.view === "college", staff = college && !F.say.partner && !!M, rows, patterns, absent, f, set, jobs, wait, key;
    function here(r) { return r.college === at; }
    if (!V) make();
    seat(M);
    V.page.classList.toggle("cplpc-own", staff);
    now = ctx;
    rows = ctx.rows.filter(here); patterns = ctx.patterns.filter(here); absent = ctx.absent.filter(here); f = figures(rows);
    if (ways[at] === undefined && V.asked !== at) {
      V.asked = at;
      ctx.ladder(at).then(function (d) { ways[at] = waysOf(at, d.pathways || []); if (F.onScreen(V.page) && now.college === at) now.again(); });
    }
    set = ctx.credentials(at);
    wait = ctx.failed ? FAILED : ctx.reading || f.all && !ways[at] ? READING
      : !f.all ? "The catalog at " + at + " is not read yet." : "";
    /* The same rows again leave the page as it is: a list a reader opened, and the place a finger or the keyboard holds. */
    var ge = patterns.map(function (r) { return [r.control, r.here]; });
    key = JSON.stringify([at, college, staff && ge, wait, f, rows.reduce(function (n, r) { return n + (r.here || 0) * 1000 + (r.adopt || 0); }, 0), ctx.counting]);
    if (V.key !== key) { V.key = key; V.lists.programs = null; if (wait) K.fill(V.programs, [big(wait)]); else paintPrograms(ctx, rows, f, college, staff ? patterns : null); }
    V.reading = wait === READING || ctx.counting;
    jobs = staff ? ctx.jobs() : false;
    if (jobs === undefined && !V.jobs) { V.jobs = true; ctx.loadJobs().then(function () { if (F.onScreen(V.page)) now.again(); }); }
    key = JSON.stringify([at, college && !ctx.failed, staff, set ? set.recs.length : -1, ctx.creditFailed(), jobs === undefined ? "" : jobs && jobs.n]);
    if (V.credKey !== key) { V.credKey = key; paintCreds(ctx, college && !ctx.failed && set ? set.recs.slice(staff ? 1 : 0) : [], staff ? FEW.staff - 1 : FEW.credentials, staff && (!!set || ctx.creditFailed())); }
    key = JSON.stringify([at, ctx.failed, staff, ge, absent.length]);
    if (V.besideKey !== key) { V.besideKey = key; paintPatterns(ctx, staff ? [] : patterns); K.fill(V.gone, [ctx.failed || staff ? null : K.gone(absent, false)]); }
    if (M) M.draw(ctx, { on: staff, college: at, rows: rows, absent: absent, low: f.low, set: set, failed: ctx.failed, reading: ctx.reading });
    var check = college && !F.say.partner && !staff && !wait;
    key = JSON.stringify([at, !!ctx.review, check, f.low]);
    if (V.reviewKey !== key) { V.reviewKey = key; paintReview(ctx, rows, f, check); }
    if (!set && !ctx.creditFailed()) ctx.loadCredentials().then(function () { if (F.onScreen(V.page) && now.credentials(now.college)) now.again(); });
    V.lead = lead(ctx, f, college);
    F.set({ shape: "small", trail: ctx.trail, title: at, lead: V.lead, views: true, ask: true, tools: ctx.tools });
    return V.page;
  }

  /* The lead and the two lists as the page orders them, for the staff's briefing (cpl_pathways_briefing.js): each card, all
     it lists, row(one, its place), which draws one, and also(), the rows that close it. null while the programs are read. */
  function lists() {
    if (!V || V.reading) return null;
    return { lead: [].concat(V.lead).map(function (x) { return Array.isArray(x) ? x[0] : x; }).join(""),
      cards: ["creds", "programs"].map(function (k) { return Object.assign({ card: V[k] }, V.lists[k] || { all: [] }); }) };
  }

  window.CPL_PATHWAYS_COLLEGE = { draw: draw, page: function () { return V && V.page; }, lists: lists, figures: figures };
})();
