// cpl_pathways_college.js: a college's page in CPL Pathways (Sam, 2026-12-27, on the mock of the nine views: "looks
// beautiful! yes, matching the mock is good").
//
// #cpl-pathways/college/<name>, and with My College open #cpl-pathways/college/<name>/mine
// As a student: the programs where credit already counts, the most credit first. As a college: the credentials to adopt
// first, each with Request Adopt, then the programs with a course to open, and My College at the foot. The List of the
// college's programs, with its filters, columns and spreadsheet, is one press away
// (#cpl-pathways/college/<name>/programs[/<filter>]).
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
//   mine()                   My College's fold, one node for each college
//   review                   for a signed-in reviewer: read(), the college's records with their checks; fails(record);
//                            paint(node, got), the line on its program data. null for everyone else.
// Test: tests/cpl_pathways_college.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_COLLEGE) return;
  var FEW = { student: 7, college: 5, credentials: 3 };
  var IN = "#tab-cpl-pathways .cplpc";
  /* What cpl_pathways.js draws and this page seats: My College's fold, alone in its box, and the line on a college's
     program data, whose words look like every other word that acts. */
  var CSS = [
    IN + " .cplpw-mycollege { margin:0; padding:0; border-top:0; }",
    IN + " .cplpw-colstat { margin:16px 0 0; }",
    IN + " .cplpw-colstat .go { text-decoration:none; }",
    IN + " .cplpw-colstat .go:hover, " + IN + " .cplpw-colstat .go:focus-visible { text-decoration:underline; text-underline-offset:3px; }"
  ].join("\n");
  var FAILED = "The live record could not be read just now, so no program is shown. Reload the page to try again.";
  function kit() { return window.CPL_PATHWAYS_FRAME; }
  function words() { return window.CPL_PATHWAYS_WAY.words; }
  function R() { return window.CPL_PATHWAYS_SEARCH.rows; }

  function figures(rows) {
    var f = { all: rows.length, here: 0, adopt: 0, checked: 0, uncounted: 0 };
    rows.forEach(function (r) {
      if (r.here > 0) f.here++;
      if (r.adopt > 0) f.adopt++;
      if (r.checked) f.checked++;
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
    V = { creds: F.el("section", "cplpf-box"), programs: F.el("section", "cplpf-box"), patterns: F.el("section", "cplpf-box"), gone: F.el("div"), mine: F.el("section", "cplpf-box"), review: F.el("section", "cplpf-box") };
    V.page = F.el("div", "cplpf cplpc", [V.creds, V.programs, V.patterns, V.gone, V.mine, V.review]);
  }
  function go(to) { return function () { now.go(Object.assign({ college: now.college }, to)); }; }
  function big(t) { return kit().el("p", "cplpf-big", t); }
  function quiet(t) { return kit().el("p", "cplpf-quiet", t); }

  /* The lead: each figure the word that opens its rows. */
  function lead(ctx, f, college) {
    var W = words(), num = R().num;
    if (ctx.failed || !ctx.reading && !f.all) return "";
    if (ctx.reading) return "Reading the programs…";
    function part(n) { return n < f.all ? num(n) + " of them" : f.all === 1 ? "it" : "all of them"; }
    var all = [W.many(f.all, "program"), go({ list: true })], here = " Credit for prior learning already counts in ";
    if (ctx.counting && f.uncounted) return [all, ". Reading the credit they count."];
    if (college && f.adopt) {
      return [[num(f.adopt), go({ f: "adopt" }), W.many(f.adopt, "program") + " with a course that another college already credits"], " of ", all,
        (f.adopt === 1 ? " has" : " have") + " a course that another college already credits."].concat(f.here ? [here, [W.many(f.here, "program"), go({ f: "here" }), W.many(f.here, "program") + " where credit already counts"], "."] : []);
    }
    return [all, "."].concat(f.here ? [here, [part(f.here), go({ f: "here" })], "."]
      : f.adopt ? [" Another college already gives credit for a course in ", [part(f.adopt), go({ f: "adopt" })], "."] : []);
  }

  /* ── The college's programs, each pathway one row ──
     A student sees the ones where credit counts, the most credit first; where none does yet, what earns credit at another
     college. A college sees the pathway with the most credit that has a course to open, then the most courses to open. */
  function paintPrograms(ctx, rows, f, college) {
    var F = kit(), K = R(), num = K.num, key = college ? "adopt" : f.here ? "here" : "there", by = key === "here" ? "here" : "adopt";
    var all = K.gather(ways[ctx.college], rows, ctx.hand), on = all.filter(function (p) { return K.counts(p, by) > 0; }), first = -1, say = null;
    if (!on.length) on = all;
    on.sort(K.most(by));
    if (college && f.adopt) {
      on.forEach(function (p, i) { if (K.counts(p, "here") && (first < 0 || K.counts(p, "here") > K.counts(on[first], "here"))) first = i; });
      if (first > 0) on.unshift(on.splice(first, 1)[0]);
      say = first > 0 ? "The one with the most credit comes first, then the most courses to open." : "The most courses to open come first.";
    }
    var l = K.listed(on, college ? FEW.college : FEW.student, function (p, i) { return K.row(p, { go: ctx.go, key: key, counting: ctx.counting, first: !i }); }), foot = F.el("p", "cplps-more");
    if (by === "here" && f.here > 1) foot.appendChild(F.word("See all " + num(f.here) + " with credit", go({ f: "here" })));
    if (college && f.adopt > 1) foot.appendChild(F.word("See all " + num(f.adopt) + " with a course to open", go({ f: "adopt" })));
    var every = F.next(f.all > 1 ? "See all " + num(f.all) + " programs" : "See it in a list", go({ list: true }));
    every.classList.add("second");   // a real button (Sam, 2026-12-28), outlined beside the page's one filled button
    foot.appendChild(every);
    K.fill(V.programs, [K.heading(college && f.adopt ? "Programs with courses to open" : key === "here" ? "Programs where credit counts" : "Programs"), say && quiet(say), l.ul, foot,
      f.uncounted && !ctx.counting ? quiet(words().many(f.uncounted, "program") + (f.uncounted === 1 ? " is" : " are") + " not counted yet.") : null]);
  }

  /* ── The credentials to adopt first ──
     Each has a statewide recommendation or a course match, earns credit at another college, and lines up with a course this
     one teaches (cpl_pathways.js, credSet). The rest open below the first ones, so the figure is the rows it opens. */
  function paintCreds(ctx, recs) {
    var F = kit(), K = R(), W = words(), name = W.short(ctx.college), n = recs.length, l;
    if (!n) { K.fill(V.creds, []); return; }
    l = K.listed(recs, FEW.credentials, function (c) {
      function opener(t) {
        var b = F.word(t, function () { now.adopt(c, b); });
        b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "cplpw-panel");
        return b;
      }
      var title = opener(c.t), ask = opener("Request Adopt");
      title.className += " cplps-t";
      ask.setAttribute("aria-label", "Request Adopt: " + c.t);
      return F.el("li", null, [F.el("div", null, [title, c.i ? F.el("p", null, c.i) : null]),
        F.el("p", null, [name + " teaches " + K.taught(c.course) + ". ", F.el("b", null, W.many(c.n, "college")), c.n === 1 ? " awards credit." : " award credit."]), ask]);
    }, "See all " + K.num(n));
    l.more.appendChild(F.word("See every credential as a list", go({ lens: "creds" })));
    K.fill(V.creds, [K.heading("Credentials to adopt first"), quiet(n === 1 ? "It lines up with a course " + name + " already teaches." : K.num(n) + " line up with a course " + name + " already teaches. The strongest come first."), l.ul, l.more]);
  }

  /* ── The general education patterns (Sam, 2026-11-28) ── */
  function paintPatterns(ctx, list) {
    var F = kit(), K = R(), ul = F.el("ul", "cplps-rows");
    if (!list.length) { K.fill(V.patterns, []); return; }
    K.gather([], list, null).sort(function (a, b) { return a.title.localeCompare(b.title); }).forEach(function (p) { ul.appendChild(K.row(p, { go: ctx.go, key: "here", counting: ctx.counting })); });
    K.fill(V.patterns, [K.heading("General education patterns"), quiet((list.length === 1 ? "It is a set" : "Each is a set") + " of general education courses that CSU or UC accepts for transfer. " + (list.length === 1 ? "It stands" : "They stand") + " apart from the programs, and no figure on this page counts " + (list.length === 1 ? "it." : "them.")), ul]);
  }

  /* ── The record checks, for a signed-in reviewer, below the public part ── */
  function paintReview(ctx, rows, f) {
    var F = kit(), K = R(), at = ctx.college, mine = {}, line = F.el("p", "cplpw-colstat"), fig = F.el("span", "cplpf-wait", "Reading"), fails;
    if (!ctx.review) { K.fill(V.review, []); return; }
    function figure(n, to) { var b = F.word(K.num(n), go(to)); b.className += " cplpf-fig"; return b; }
    line.setAttribute("role", "status");
    line.textContent = "Reading the program data…";
    fails = F.card([fig, F.el("p", null, "program records that fail a check")]);
    K.fill(V.review, [K.heading("Record checks, for signed-in reviewers"), F.el("ul", "cplpf-three", [F.card([figure(f.checked, { f: "conf" }), F.el("p", null, "program records a person has confirmed")]), fails]), line]);
    rows.forEach(function (r) { mine[r.control] = true; });
    ctx.review.read().then(function (got) {
      if (!line.isConnected || now.college !== at) return;
      line.textContent = "";
      now.review.paint(line, got);
      fails.replaceChild(figure(got.records.filter(function (r) { return mine[r.control_number] && now.review.fails(r); }).length, { f: "fail" }), fig);
    }).catch(function () {
      if (!line.isConnected) return;
      line.textContent = "The program data could not be read just now. Reload the page to try again.";
      fig.className = "cplpf-fig"; fig.textContent = "TBA";
    });
  }

  function draw(ctx) {
    var F = kit(), K = R(), at = ctx.college, college = F.say.view === "college", rows, patterns, absent, f, set, wait, key;
    function here(r) { return r.college === at; }
    if (!V) make();
    now = ctx;
    rows = ctx.rows.filter(here); patterns = ctx.patterns.filter(here); absent = ctx.absent.filter(here); f = figures(rows);
    if (ways[at] === undefined && V.asked !== at) {
      V.asked = at;
      ctx.ladder(at).then(function (d) { ways[at] = waysOf(at, d.pathways || []); if (F.onScreen(V.page) && now.college === at) now.again(); });
    }
    set = ctx.credentials(at);
    wait = ctx.failed ? FAILED : ctx.reading || f.all && !ways[at] ? "Reading the programs…"
      : !f.all ? "The catalog at " + at + " has not been read yet. Its programs join this list as they are read." : "";
    /* The same rows again leave the page as it is: a list a reader opened, and the place a finger or the keyboard holds. */
    key = JSON.stringify([at, college, wait, f, rows.reduce(function (n, r) { return n + (r.here || 0) * 1000 + (r.adopt || 0); }, 0), ctx.counting]);
    if (V.key !== key) { V.key = key; if (wait) K.fill(V.programs, [big(wait)]); else paintPrograms(ctx, rows, f, college); }
    key = JSON.stringify([at, college && !ctx.failed, set ? set.recs.length : -1]);
    if (V.credKey !== key) { V.credKey = key; paintCreds(ctx, college && !ctx.failed && set ? set.recs : []); }
    key = JSON.stringify([at, ctx.failed, patterns.map(function (r) { return [r.control, r.here]; }), absent.length]);
    if (V.besideKey !== key) { V.besideKey = key; paintPatterns(ctx, patterns); K.fill(V.gone, [ctx.failed ? null : K.gone(absent, false)]); }
    var fold = college ? ctx.mine() : null;
    if (V.mine.firstChild !== fold || !fold !== V.mine.hidden) K.fill(V.mine, [fold]);
    key = JSON.stringify([at, !!ctx.review && !wait, f.checked]);
    if (V.reviewKey !== key) { V.reviewKey = key; if (wait) K.fill(V.review, []); else paintReview(ctx, rows, f); }
    if (!set && !ctx.creditFailed()) ctx.loadCredentials().then(function () { if (F.onScreen(V.page) && now.credentials(now.college)) now.again(); });
    F.set({ shape: "small", trail: ctx.trail, title: at, lead: lead(ctx, f, college), views: true, ask: true, tools: ctx.tools });
    return V.page;
  }
  // Sierra's line, true of what is on screen.
  function line() {
    var c = kit().say.view === "college", rows = now ? now.rows.filter(function (r) { return r.college === now.college; }) : [], f = figures(rows);
    if (c && !V.creds.hidden) return "Start with the first credential. The course already exists, so faculty have a match to review.";
    if (c && f.adopt) return "Each of these programs has a course that could take one more credential.";
    if (!c && f.here) return "These programs already count what people know. Open one to see its courses.";
    return "Every program is listed. Open one to see its courses.";
  }

  window.CPL_PATHWAYS_COLLEGE = { draw: draw, page: function () { return V && V.page; }, line: line, figures: figures };
})();
