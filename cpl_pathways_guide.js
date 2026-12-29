// cpl_pathways_guide.js: Guided by Sierra, the second view of CPL Pathways (Sam, 2026-12-27, on the mock: "looks
// beautiful! yes, matching the mock is good").
//
// #cpl-pathways/guide: a few questions, one at a time, answered by a press, then one suggestion and the button that opens
// it. Go on alone goes to the front page at any point. Each answer is a step in the browser's history, so Back returns to
// the question before with the answers kept.
//
// WHAT IT KEEPS: the answers, in the page's memory, until the reader starts over or leaves. Nothing is stored and nothing
// is sent. WHAT IT SAYS: every figure is counted when the suggestion is drawn, from the rows the button opens, so the
// words and the list agree. Where a college has none, it says so and opens what other colleges have.
//
// answer(said, know) is the whole of the choosing, and it changes nothing. know: programs(college), the rows that
// college's List draws ("" for the whole state), null while they are read; carries(words), a test of one row, as a search
// reads it; credentials(college), { here, could, recs }, null while they are read; failed and creditFailed(), a read
// that did not come; maps, the hand-built pathways.
// Test: tests/cpl_pathways_guide.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_GUIDE) return;
  var TITLE = "Guided by Sierra", LEAD = "A few choices, then straight to the pathway that fits.";
  var STAFF = "College staff or faculty", SERVED = "Serving or served in the military";
  var ADOPT = "Credentials our college could adopt", CREDIT = "Credit for experience";
  var TRADE = "An apprenticeship or job training", SCHOOL = "A high school or adult school class", CARD = "A safety card, license or exam",
    MILITARY = "Military training", COURSE = "A course at another college", FRESH = "Starting fresh", ANY = "Any college";
  function staff(said) { return said[0] === STAFF; }
  /* The questions, Sierra's line above each, and the choices the answers so far leave. */
  var ASKS = [
    { q: "About you", say: "Hello, I\u2019m Sierra. A few choices and I\u2019ll open the page that fits you.",
      of: function () { return ["A student, or thinking about college", SERVED, "A counselor helping a student", STAFF]; } },
    { q: "Your goal", say: "Good to meet you. Tell me where you\u2019re headed.",
      of: function (said) { return staff(said) ? [ADOPT, "One program, start to end"] : ["A career", "A degree or certificate", CREDIT]; } },
    { q: "Your experience", say: "Do you have training, a certificate or college courses already?",
      of: function (said) { return staff(said) ? null : [TRADE, SCHOOL, CARD, MILITARY, COURSE, FRESH]; } },
    { q: "Your college", say: "Last one. I can look everywhere, or at one college.", college: true,
      of: function (said) { return staff(said) ? [] : [ANY]; } }
  ];
  /* The question the answers so far lead to, or null when they are enough. A question that asks nothing of this reader
     holds an empty answer. */
  function step(said) {
    for (var i = said.length; i < ASKS.length; i++) {
      var of = ASKS[i].of(said);
      if (of) return { ask: ASKS[i], of: of };
      said.push("");
    }
    return null;
  }

  /* ── The suggestion ── */
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }
  function many(n, one, more) { return num(n) + " " + (n === 1 ? one : more); }
  function byMost(k) { return function (a, b) { return (b[k] || 0) - (a[k] || 0) || (b.h || 0) - (a.h || 0) || a.t.localeCompare(b.t); }; }
  function answer(said, know) {
    // Someone who served has training to count, even where nothing else is named.
    var goal = said[1], have = said[0] === SERVED && said[2] === FRESH ? MILITARY : said[2], at = said[3] === ANY ? "" : said[3];
    var wait = { wait: know.failed ? "The list of programs could not be read just now. Reload the page to try again." : "Reading the programs and the credit they count." };
    function out(line, button, to) { return { line: line, button: button, to: to }; }
    function programs(c) { return know.failed ? null : know.programs(c); }
    function counts(rows) { return rows.filter(function (r) { return r.h > 0; }); }
    function first(rows) { return " " + rows[0].t + " comes first: " + many(rows[0].n, "college awards", "colleges award") + " credit for it."; }

    // Programs that already count credit, at the college named or across the state.
    function counting() {
      var rows = programs(at), all = rows && counts(at ? programs("") : rows).length;
      if (!rows) return wait;
      if (!all) return out("Every program is listed. The credit each one counts could not be read just now.", "See every program", { college: at });
      if (!counts(rows).length) return out("No program at " + at + " counts credit for prior learning yet. " + many(all, "program", "programs") + " at other colleges already count it.", "See those programs", { f: "here" });
      return out("Credit for prior learning already counts in " + many(counts(rows).length, "program", "programs") + (at ? " at " + at : "") + ". Compare them first.", "See the programs", { college: at, f: "here" });
    }
    // The credentials that earn credit; across the state, the ones a word names in the title or the issuer.
    function credentials(words, from) {
      var set = know.credentials(at);
      if (!set) return know.creditFailed() ? counting() : wait;
      var here = set.here, named = words && !at ? here.filter(know.carries(words)).sort(byMost("n")) : [];
      if (named.length) return out(many(named.length, "credential from " + from + " earns", "credentials from " + from + " earn") + " credit." + first(named), "See the credentials", { words: words, lens: "creds" });
      if (at && !here.length) return out("No credential is recorded as earning credit at " + at + " yet. " + many(know.credentials("").here.length, "credential", "credentials") + " earn it at other colleges. Type the name of yours to find it.", "See the credentials", { lens: "creds" });
      return out((at ? at + " awards credit for " + many(here.length, "credential", "credentials") : many(here.length, "credential earns", "credentials earn") + " credit at a California community college") + ". Type the name of yours to find it.", "See the credentials", { college: at, lens: "creds" });
    }
    function apprenticeships() {
      var rows = programs(at), test = know.carries("apprenticeship"), seen = {};
      if (!rows) return wait;
      var mine = rows.filter(test), all = mine.length || !at ? mine : programs("").filter(test), n = counts(all).length;
      all.forEach(function (r) { seen[r.col] = true; });
      return out((mine.length || !at ? "" : "No program at " + at + " is named an apprenticeship. ") + many(all.length, "apprenticeship program", "apprenticeship programs") + " at " + (mine.length && at ? at : many(Object.keys(seen).length, "college", "colleges")) + "." +
        (n ? " Credit for prior learning already counts in " + (n < all.length ? num(n) + " of them." : n === 1 ? "it." : "all of them.") : ""), "See the programs", { college: mine.length ? at : "", words: "apprenticeship", list: true });
    }
    // A pathway a person drew whole, from before college on (cpl_pathways_data.js, kind "ladder").
    function whole() {
      return (know.maps || []).filter(function (p) { return p.kind === "ladder" && (!at || p.college === at) && (p.steps || []).some(function (s) { return s.id === "start"; }); })[0];
    }
    function mapOut(m, line) {
      return out(String(m.program || m.title).replace(/,\s*high school to career\s*$/i, "") + " at " + m.college + ". " + line, "Open the pathway", { college: m.college, id: m.id });
    }
    function fromSchool() {
      var m = whole();
      return m ? mapOut(m, "A high school or adult school class can earn credit there before college begins.") : counting();
    }
    // A course at another college: the college decides on it today, and nothing here matches it yet, so the line promises
    // no credit. It says what the reader can do now and that the match is planned.
    function fromCollege() {
      var rows = programs(at);
      if (!rows) return wait;
      if (!rows.length) return page(rows);
      return out((at || "Each college") + " decides on credit from another college. Open a program to see the courses it asks for, then ask a counselor there about the ones you have taken. Matching them here is planned.", "See the programs", { college: at });
    }
    function toAdopt() {
      var set = know.credentials(at), rows = programs(at);
      if (!rows || (!set && !know.creditFailed())) return wait;
      if (set && set.recs.length) return out(many(set.recs.length, "credential lines", "credentials line") + " up with a course " + at + " already teaches." + first(set.recs), "See the credentials to adopt", { college: at });
      var could = rows.filter(function (r) { return r.ad > 0; }).length;
      return could ? out(many(could, "program at " + at + " has", "programs at " + at + " have") + " a course that another college already credits.", "See those programs", { college: at, f: "adopt" }) : page(rows);
    }
    /* One program, start to end: a whole pathway where one is drawn. Else the program with the greatest share of its courses
       earning credit, then ready to adopt, among those of four courses or more with one to adopt. */
    function oneProgram() {
      var rows = programs(at), m = whole();
      if (!rows) return wait;
      if (m) {
        var its = rows.filter(function (r) { return r.kind === "roep" && r.ctl && String(r.ctl) === String(m.roep_key || "").replace(/^.*_/, ""); })[0];
        return mapOut(m, "It runs from high school to a career" + (its && its.ad ? ", and " + num(its.ad) + " of its courses could take one more credential." : "."));
      }
      function share(r, k) { return r.n ? (r[k] || 0) / r.n : 0; }
      var all = rows.filter(function (r) { return r.kind === "roep"; }), fit = all.filter(function (r) { return r.n >= 4 && r.ad > 0; });
      var one = (fit.length ? fit : all).slice().sort(function (a, b) {
        return share(b, "h") - share(a, "h") || share(b, "ad") - share(a, "ad") || (b.h || 0) - (a.h || 0) || (b.ad || 0) - (a.ad || 0) || a.t.localeCompare(b.t);
      })[0];
      if (!one) return page(rows);
      function of(k) { return k < one.n ? num(k) + " of its " + many(one.n, "course", "courses") : one.n === 1 ? "Its one course" : "All " + num(k) + " of its courses"; }
      return out(one.t + " at " + at + ". " + (one.h ? of(one.h) + " already " + (one.h === 1 ? "earns" : "earn") + " credit" + (one.ad ? ", and " + num(one.ad) + " could take one more credential." : ".")
        : one.ad ? of(one.ad) + " could take a credential that another college already credits." : "Every course it asks for is listed."), "Open the program", { college: at, control: one.ctl });
    }
    function page(rows) {
      return out(rows.length ? "Every program at " + at + " is listed, with the credit each one counts." : "The catalog at " + at + " has not been read yet. Its programs join this list as they are read.", "Open the college\u2019s page", { college: at });
    }

    if (staff(said)) return goal === ADOPT ? toAdopt() : oneProgram();
    if (have === CARD) return credentials();
    if (have === COURSE) return fromCollege();
    if (have === MILITARY) return at && goal !== CREDIT ? counting() : credentials("military", "military training");
    if (goal === CREDIT && have !== FRESH) return have === TRADE ? credentials("apprenticeship", "apprenticeships") : credentials("high school", "high schools");
    return have === TRADE ? apprenticeships() : have === SCHOOL ? fromSchool() : counting();
  }

  /* ── The page ── */
  var IN = "#tab-cpl-pathways .cplpf-guided";
  var CSS = [
    IN + " .cplpf-box > .cplpf-guide { padding:12px 18px; }",
    IN + " .cplpf-h2 { margin:22px 0 0; }",
    IN + " .cplpf-h2:focus { outline:none; }",
    IN + " .cplpf-picks { list-style:none; margin:14px 0 0; padding:0; display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 200px), 1fr)); gap:10px; }",
    IN + " .cplpf-picks button { width:100%; height:100%; min-height:58px; padding:12px 16px; text-align:left; border:1px solid var(--cobalt); border-radius:12px; background:var(--surface-opaque); color:var(--seal-blue-text); font:600 1rem/1.4 \"Source Sans 3\", system-ui, sans-serif; cursor:pointer; }",
    IN + " .cplpf-picks button:hover { background:color-mix(in srgb, var(--cobalt-on-dark) 14%, var(--surface-opaque)); }",
    IN + " .cplpf-one { display:flex; flex-wrap:wrap; gap:12px 14px; align-items:end; margin:16px 0 0; }",
    IN + " .cplpf-one label { flex:1 1 280px; max-width:480px; }",
    IN + " .cplpf-one-say { flex:1 0 100%; margin:0; font-weight:600; color:var(--text-strong); }",
    IN + " .cplpf-one-say:empty { display:none; }",
    IN + " .cplpf-end { margin:8px 0 16px; }",
    IN + " .cplpf-said { display:flex; flex-wrap:wrap; gap:4px 18px; align-items:baseline; margin:14px 0 0; color:var(--text-body); }",
    IN + " .cplpf-said[hidden] { display:none; }"
  ].join("\n");
  var said = [], V = null, now = null;
  // The step the browser's history is on: a new visit, a reload and the front page's button all start at the first.
  function stepNow() { var s = window.history && history.state; return s && s.cplpw === "guide" ? Math.min(s.n || 0, said.length) : 0; }
  function make() {
    var F = window.CPL_PATHWAYS_FRAME;
    F.ensureCss();
    if (!document.getElementById("cplpf-guide-css")) {
      var st = document.createElement("style");
      st.id = "cplpf-guide-css"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    V = {};
    V.line = F.el("p", "cplpf-big");
    V.q = F.el("h3", "cplpf-h2"); V.q.tabIndex = -1;
    V.body = F.el("div");
    V.said = F.el("p", "cplpf-said");
    var who = F.el("div", "cplpf-guide", [F.face(), V.line, F.word("Go on alone", function () { F.say.guided = false; now.go({ view: "front" }); })]);
    V.page = F.el("div", "cplpf cplpf-guided", [F.box([who, V.q, V.body, V.said])]);
  }
  // shown: the answers on screen, so a new choice after Back leaves none of the later ones behind.
  function pick(shown, words) {
    said = shown.concat(words);
    try { history.pushState({ cplpw: "guide", n: said.length }, "", location.href); } catch (e) { /* no history to step through */ }
    paint(true);
  }
  function again() { said = []; try { history.replaceState(null, "", location.href); } catch (e) { /* as above */ } paint(true); }
  /* One college: chosen from every college's name, then said with a button, so a keyboard can walk the list freely. */
  function oneCollege(shown) {
    var F = window.CPL_PATHWAYS_FRAME, front = window.CPL_PATHWAYS_FRONT;
    var sel = V.college = F.el("select"), say = F.el("p", "cplpf-one-say");
    fillColleges(front && front.college ? front.college() : "");
    say.setAttribute("role", "status");
    var form = F.el("form", "cplpf-one", [F.el("label", null, [staff(shown) ? "Your college" : "One college", sel]), F.next("Use this college"), say]);
    form.querySelector("button").type = "submit";
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sel.value) { pick(shown, sel.value); return; }
      say.textContent = "Choose a college first."; sel.focus();
    });
    return form;
  }
  // The names can land after the question does; the choice in hand stays.
  function fillColleges(choice) {
    var F = window.CPL_PATHWAYS_FRAME, sel = V.college;
    F.clear(sel);
    [""].concat(now.colleges).forEach(function (c) { var o = F.el("option", null, c || "Choose a college"); o.value = c; sel.appendChild(o); });
    sel.value = choice ? now.listed(choice) : "";
  }
  /* The suggestion and its button. The rows can land while it is read, so it changes only when its words do. */
  function paintEnd(shown) {
    var F = window.CPL_PATHWAYS_FRAME, a = answer(shown, now), key = JSON.stringify(a);
    if (V.end === key) return;
    V.end = key;
    if (!V.told) { V.told = F.el("p", "cplpf-big cplpf-end"); V.told.setAttribute("role", "status"); }
    if (V.told.parentNode !== V.body) V.body.appendChild(V.told);
    V.told.textContent = a.wait || a.line;
    while (V.told.nextSibling) V.body.removeChild(V.told.nextSibling);
    if (!a.wait) V.body.appendChild(F.next(a.button, function () {
      F.say.guided = true;
      F.say.view = staff(shown) ? "college" : "student";
      now.go(a.to);
    }));
  }
  function paint(move) {
    var F = window.CPL_PATHWAYS_FRAME, n = stepNow(), shown = said.slice(0, n), ask = step(shown);
    said = shown.concat(said.slice(shown.length));   // an empty answer for a question not asked of this reader
    F.clear(V.body); F.clear(V.said);
    V.end = V.college = null;
    if (ask) {
      V.line.textContent = ask.ask.say;
      V.q.textContent = ask.ask.q;
      if (ask.of.length) V.body.appendChild(F.el("ul", "cplpf-picks", ask.of.map(function (o) {
        var b = F.el("button", null, o);
        b.type = "button";
        b.addEventListener("click", function () { pick(shown, o); });
        return F.el("li", null, [b]);
      })));
      if (ask.ask.college) V.body.appendChild(oneCollege(shown));
    } else {
      V.line.textContent = "Here is the best place to start.";
      V.q.textContent = "Sierra suggests";
      paintEnd(shown);
    }
    var told = shown.filter(Boolean);
    V.said.hidden = !told.length;
    if (told.length) { V.said.appendChild(F.el("span", null, "You said: " + told.join("; ") + ".")); V.said.appendChild(F.word("Start over", again)); }
    if (move) V.q.focus({ preventScroll: true });
  }
  /* Drawn when the view opens. A later draw, when the rows change, touches the suggestion and the colleges' names alone, so
     a press and the keyboard keep the button they are on. */
  function draw(ctx) {
    var F = window.CPL_PATHWAYS_FRAME, first = !V || !F.onScreen(V.page);
    if (!V) make();
    now = ctx;
    if (first && !(window.history && history.state && history.state.cplpw === "guide")) said = [];
    F.set({ shape: "small", trail: [["CPL Pathways", function () { now.go({ view: "front" }); }], [TITLE]], title: TITLE, lead: LEAD, views: true, ask: false });
    function landed() {
      var shown = said.slice(0, stepNow());
      if (!step(shown)) paintEnd(shown);
      else if (V.college && V.college.options.length !== now.colleges.length + 1) fillColleges(V.college.value);
    }
    if (first) paint(); else landed();
    if (first && ctx.loadCredentials) ctx.loadCredentials().then(function () { if (F.onScreen(V.page)) landed(); });
    return V.page;
  }
  window.addEventListener("popstate", function () {
    if (V && window.CPL_PATHWAYS_FRAME.onScreen(V.page) && /^#cpl-pathways\/guide$/.test(String(location.hash || ""))) paint(true);
  });

  window.CPL_PATHWAYS_GUIDE = { draw: draw, answer: answer, step: step, ASKS: ASKS, page: function () { return V && V.page; } };
})();
