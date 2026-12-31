// cpl_pathways_front.js: the front page of CPL Pathways (Sam, 2026-12-27, on the mock: "looks beautiful! yes, matching the
// mock is good").
//
// #cpl-pathways opens here: the title beside a student's story, two doors (find it yourself, or guided by Sierra), a few
// searches one press away, pathways that run from high school to a career, and three figures. cpl_pathways.js owns the
// rows, the list and every address; it calls draw(ctx) when this view is on screen and again whenever its rows change,
// and the page takes them where it stands, so typed words, the keyboard's place and the photos stay.
//
// ctx: rows [{ college, control, title, award, group, here, adopt, checked }], one a program, a count null until it is
// known; maps, the hand-built pathways (cpl_pathways_data.js); bachelors, the state's list of bachelor's degrees
// (cpl_baccalaureates_data.js), null until it lands; ladder(college), a promise of that college's programs and pathways;
// colleges, the College select's names; listed(name), a name as that list spells it; reading, counting, failed, note,
// the read's state; reviewer, a signed-in reviewer; go(to), every way off this page; ask(sentence, from), the page a sentence to Sierra opens; checks(), the reviewers' list.
//
// Every figure is counted from ctx.rows. A figure says Reading only while its read is in flight, and TBA when it failed.
// What a reader types or picks here lives in the page alone: nothing is stored, and a new visit starts empty.
// Test: tests/cpl_pathways_front.test.js, tests/cpl_pathways_hero.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_FRONT) return;
  var STORIES = "library/my-cpl-story/";
  var TITLE = "CPL Pathways";
  var LEAD = "California community college programs, with credit for work, service, training and exams.";
  var SEARCHES = ["Ironworker", "Welding", "Construction", "Dental hygiene"];
  var IN = "#tab-cpl-pathways .cplpf-front";
  var CSS = [
    // One way in (Sam, 2026-12-29: "it might be even simpler at the cpl pathways home screen if we consolidate the 2
    // navigation options"): Sierra first, with a line to type in; the two fields under her for a reader on their own.
    IN + " .cplpf-doors { margin:0; }",
    IN + " .cplpf-say, " + IN + " .cplpf-ask { display:grid; gap:12px; align-items:end; margin:12px 0 10px; }",
    IN + " .cplpf-say { grid-template-columns:minmax(0, 1fr) auto; }",
    IN + " .cplpf-ask { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr) auto; }",
    IN + " .cplpf-own { margin-top:18px; padding-top:16px; border-top:1px solid var(--border); }",
    IN + " .cplpf-ask-say { margin:-4px 0 12px; font-weight:600; color:var(--text-strong); }",
    IN + " .cplpf-ask-say:empty { display:none; }",
    IN + " .cplpf-by .cplpf-peak { font-size:1.35em; color:var(--seal-blue-text); }",
    IN + " .cplpf-doors .cplpf-quiet { margin:0; }",
    IN + " .cplpf-three + .cplpf-quiet { margin-top:14px; }",
    IN + " .cplpf-try { display:flex; flex-wrap:wrap; gap:4px 16px; margin:14px 0 0; }",
    "@container cplpf (max-width:760px) { " + IN + " .cplpf-say, " + IN + " .cplpf-ask { grid-template-columns:minmax(0, 1fr); } }"
  ].join("\n");
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }

  /* ── The figures ── */
  function figures(rows) {
    var seen = {}, f = { all: rows.length, here: 0, adopt: 0, uncounted: 0, colleges: 0, low: 0 };
    rows.forEach(function (r) {
      seen[r.college] = true;
      if (r.here == null) f.uncounted++;
      if (r.here > 0) f.here++;
      if (r.adopt > 0) f.adopt++;
      if (r.low) f.low++;
    });
    f.colleges = Object.keys(seen).length;
    return f;
  }

  /* ── From high school to a career ──
     THE RULE: pathways that reach a bachelor's degree, the most credit first, one for each college, three in all. No
     title and no college is typed here. A pathway is
       1. the college's own, from its file (kb/status/program_ladders/, pathways: the stops of each, by the rule in
          kb/_build_program_ladders.py), where the associate degree's page, which the card opens, shows the bachelor's
          too (leads_to in the same file), so what the card says is there to read; or
       2. one a person drew whole (cpl_pathways_data.js, kind "ladder", with a bachelor step).
     The titles only choose which few files to read: an associate degree and a bachelor's degree at one college where the
     first word of one title that names a field is in the other's (Technology, Technician and Management name none).
     Credit is the most courses that already earn it at either of the two, then the most that could. */
  var NO_FIELD = /^(advanced|administration|and|applied|apprenticeship|arts|assistant|associate|bachelors?|basic|certificate|degree|for|from|general|introduction|management|of|professional|programs?|science|services?|specialist|studies|systems?|technical|technicians?|technolog(y|ies|ists?)|the|to|transfer|with)$/;
  function fieldOf(title) {
    var w = window.CPL_PATHWAYS_FRAME.wordsOf(title).filter(function (x) { return x.length > 2 && !NO_FIELD.test(x); });
    return w[0] || "";
  }
  function sharesField(a, b) {
    var F = window.CPL_PATHWAYS_FRAME;
    function has(field, title) { return !!field && F.wordsOf(title).some(function (w) { return F.sameWork(field, w) || field.slice(0, 5) === w.slice(0, 5); }); }
    return has(fieldOf(a), b) || has(fieldOf(b), a);
  }
  // Every pathway the titles allow, most credit first; its college's file decides, below.
  function waysUp(ctx) {
    var tops = {}, listed = {}, rowOf = {}, out = [];
    ctx.rows.forEach(function (r) {
      rowOf[r.college + "|" + r.control] = r;
      if (r.group === "bachelor") { listed[r.control] = true; (tops[r.college] = tops[r.college] || []).push(r); }
    });
    (ctx.bachelors || []).forEach(function (b) {
      var c = ctx.listed(b.college) || b.college;
      if (b.status === "Active" && b.control && !listed[b.control]) (tops[c] = tops[c] || []).push({ control: String(b.control), title: b.program });
    });
    function credit(a, b, k) { return Math.max(a && a[k] || 0, b && b[k] || 0); }
    ctx.rows.forEach(function (r) {
      if (r.group === "degree") (tops[r.college] || []).forEach(function (b) {
        if (sharesField(r.title, b.title)) out.push({ title: r.title, college: r.college, here: credit(r, b, "here"), adopt: credit(r, b, "adopt"), from: r.control, to: b.control, open: { college: r.college, control: r.control } });
      });
    });
    (ctx.maps || []).forEach(function (m) {
      if (m.kind !== "ladder" || !(m.steps || []).some(function (s) { return s.id === "bachelor"; })) return;
      var r = rowOf[m.college + "|" + String(m.roep_key || "").replace(/^.*_/, "")];
      out.push({ title: String(m.program || m.title || "").replace(/,\s*high school to career\s*$/i, ""), college: m.college, here: credit(r, null, "here"), adopt: credit(r, null, "adopt"), byHand: true, open: { college: m.college, id: m.id } });
    });
    return out.sort(function (x, y) {
      return y.here - x.here || y.adopt - x.adopt || (y.byHand ? 1 : 0) - (x.byHand ? 1 : 0) || x.college.localeCompare(y.college) || x.title.localeCompare(y.title);
    });
  }
  // The first three that hold, one a college: each round reads the files of as many colleges as are still wanted.
  function firstThree(ways, ladder) {
    var files = {};
    function holds(w) {
      if (w.byHand) return true;
      var f = files[w.college] || {}, p = (f.programs || {})[w.from] || {};
      function names(list, n) { return (list || []).some(function (x) { return String(x.control_number) === n; }); }
      return (f.pathways || []).some(function (x) { return names(x.stops, w.from) && names(x.stops, w.to); }) && names(p.leads_to, w.to);
    }
    function round() {
      var got = [], used = {}, ask = [];
      ways.some(function (w) {
        if (used[w.college]) return false;
        if (!w.byHand && files[w.college] === undefined) { if (ask.indexOf(w.college) < 0) ask.push(w.college); } else if (!holds(w)) return false;
        else if (!ask.length) { got.push(w); used[w.college] = true; }
        return got.length + ask.length >= 3;
      });
      if (!ask.length) return Promise.resolve(got);
      return Promise.all(ask.map(ladder)).then(function (f) { ask.forEach(function (c, i) { files[c] = f[i] || null; }); return round(); });
    }
    return round();
  }

  /* ── The story in the header (library/story_hero.js, the header every public view with a hero shares) ──
     The public stories in the manager's order, seven seconds each, with Pause photos and one still photo under reduced
     motion. Only the photo showing and the next are fetched, and the cycle runs only while the header is on screen. */
  var hero = null, run = null, asked = false;   // hero false: the stories could not be read, and the header stands without one
  function stories(done) {
    if (asked) return;
    asked = true;
    var T = window.CPL_TABS;
    function none() { hero = false; done(); }
    if (typeof window.fetch !== "function" || !(window.CPL_STORY_HERO || T && typeof T.loadScript === "function")) { hero = false; return; }
    function read() {
      var H = window.CPL_STORY_HERO;
      if (!H || typeof H.mount !== "function") { none(); return; }
      window.fetch(STORIES + "index.html").then(function (r) { return r && r.ok ? r.text() : ""; }).then(function (html) {
        var S = H.parse(html);
        if (!S || !S.length) { none(); return; }
        build(H, S);
        done();
      }).catch(none);
    }
    if (window.CPL_STORY_HERO) read(); else T.loadScript("library/story_hero.js", "CPL_STORY_HERO", read);
  }
  function hold(slide) {
    slide.querySelectorAll("img[src], source[srcset]").forEach(function (m) {
      var a = m.hasAttribute("src") ? "src" : "srcset";
      m.setAttribute("data-" + a, m.getAttribute(a)); m.removeAttribute(a);
    });
  }
  function wake(slide) {
    if (slide) slide.querySelectorAll("[data-src], [data-srcset]").forEach(function (m) {
      var a = m.hasAttribute("data-src") ? "src" : "srcset";
      m.setAttribute(a, m.getAttribute("data-" + a)); m.removeAttribute("data-" + a);
    });
  }
  // The shared header's own phone layout, measured on the header (cplpfb, the frame's band) where a panel beside the page has
  // made it as narrow.
  function narrow(css) {
    var from = css.indexOf("@media (max-width:760px){"), at = css.indexOf("{", from), depth = 0;
    for (var i = at; from >= 0 && i < css.length; i++) {
      if (css[i] === "{") depth++;
      if (css[i] === "}" && !--depth) return "@container cplpfb (max-width:640px)" + css.slice(at, i + 1).replace(/(\d)vw/g, "$1cqi");
    }
    return "";
  }
  function build(H, S) {
    var F = window.CPL_PATHWAYS_FRAME, tray = document.createElement("div");
    if (!document.getElementById("cplpf-hero-css")) {
      var st = document.createElement("style");
      st.id = "cplpf-hero-css"; st.textContent = H.headerCss() + narrow(H.headerCss());
      document.head.appendChild(st);
    }
    tray.innerHTML = H.header({ k: S[0].k, name: S[0].name, head: S[0].head, path: S[0].path, units: S[0].units, unitsLabel: S[0].unitsLabel, unitsNote: S[0].unitsNote, college: S[0].college }, { dir: STORIES, id: "cplpf-story" });
    hero = tray.firstElementChild;
    ["cap", "hd"].forEach(function (c) {   // a story without a line still leaves its place, for the next story's
      if (!hero.querySelector("." + c)) hero.querySelector(".shh-sig").appendChild(F.el("p", c));
    });
    var pause = F.el("button", "cplpf-pause", "Pause photos");
    pause.type = "button";
    hero.appendChild(pause);
    var first = true, onScreen = false;
    run = H.mount({ stories: S, dir: STORIES, slide: "shh-slide", photo: hero.querySelector(".shh-photo"),
      name: hero.querySelector(".nm"), cap: hero.querySelector(".cap"), head: hero.querySelector(".hd"), pause: pause,
      hug: { hero: hero, sig: hero.querySelector(".shh-sig"), mark: hero.querySelector(".shh-mark") },
      shown: function (p, n) {
        var all = hero.querySelectorAll(".shh-slide");
        if (first) { first = false; for (var k = 2; k < all.length; k++) hold(all[k]); }
        wake(all[n]); wake(all[(n + 1) % all.length]);
      } });
    run.stop();
    if (typeof window.IntersectionObserver !== "function") { pause.hidden = true; return; }   // no way to tell it is on screen: one still photo
    new window.IntersectionObserver(function (es) {
      onScreen = es.some(function (e) { return e.isIntersecting; });
      if (onScreen && !document.hidden) run.play(); else run.stop();
    }).observe(hero);
    document.addEventListener("visibilitychange", function () { if (!onScreen) run.stop(); });
  }

  /* ── The page ── */
  var V = null, now = null;
  function make() {
    var F = window.CPL_PATHWAYS_FRAME;
    F.ensureCss();
    if (!document.getElementById("cplpf-front-css")) {
      var st = document.createElement("style");
      st.id = "cplpf-front-css"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    V = { figs: [] };
    V.words = F.el("input"); V.words.type = "search"; V.words.autocomplete = "off"; V.words.setAttribute("enterkeyhint", "search");
    V.college = F.el("select");
    V.wordsLabel = F.el("label", null, [V.wordsText = document.createTextNode(""), V.words]);
    V.collegeLabel = F.el("label", null, [V.collegeText = document.createTextNode(""), V.college]);
    V.ask = F.el("div", "cplpf-ask");
    V.askSay = F.el("p", "cplpf-ask-say"); V.askSay.id = "cplpf-ask-say"; V.askSay.setAttribute("role", "status");
    V.go = F.next(""); V.go.type = "submit"; V.go.classList.add("second");   // the filled button on this page is Sierra's
    var h1 = F.el("h3", "cplpf-h3", "Or look on your own");
    h1.id = "cplpf-find";
    V.form = F.el("form", "cplpf-own", [h1, V.ask, V.askSay]);
    V.form.setAttribute("role", "search"); V.form.setAttribute("aria-labelledby", "cplpf-find");
    V.form.addEventListener("submit", function (e) { e.preventDefault(); find(); });
    V.college.addEventListener("change", function () { said(""); });
    var h2 = F.el("h3", "cplpf-h2 cplpf-by", ["Start with ", F.peak()]);
    h2.id = "cplpf-guided";
    V.say = F.el("input"); V.say.type = "text"; V.say.autocomplete = "off"; V.say.maxLength = 300; V.say.setAttribute("enterkeyhint", "go");
    V.sayNote = F.el("p", "cplpf-ask-say"); V.sayNote.id = "cplpf-say-note"; V.sayNote.setAttribute("role", "status");
    V.sayGo = F.next("Ask Sierra"); V.sayGo.type = "submit";
    V.sierra = F.el("form", null, [h2,
      F.el("div", "cplpf-say", [F.el("label", null, [V.sayText = document.createTextNode(""), V.say]), V.sayGo]), V.sayNote,
      F.el("p", "cplpf-quiet", ["Leave out personal details. ",
        F.word("Guided choices", function () { now.go({ view: "guide" }); }), " \u00a0 ",
        F.word("Adult schools", function () { now.go({ college: "", site: "*" }); }),
        V.team = F.el("span", null, [" \u00a0 ", F.word("Requests", function () { now.go({ college: "", asked: true }); })])])]);
    V.sierra.setAttribute("aria-labelledby", "cplpf-guided");
    V.sierra.addEventListener("submit", function (e) { e.preventDefault(); askHer(); });
    V.searches = F.el("p", "cplpf-try", ["Popular searches"].concat(SEARCHES.map(function (w) {
      return F.word(w, function () { now.go({ words: w, college: V.college.value }); });
    })));
    V.waysList = F.el("ul", "cplpf-three");
    V.across = F.el("h3", "cplpf-h3");
    V.figList = F.el("ul", "cplpf-three");
    V.note = F.el("p", "cplpf-quiet");
    V.note.setAttribute("role", "status");
    V.checks = F.el("section");
    V.page = F.el("div", "cplpf cplpf-front", [F.el("section", "cplpf-box cplpf-doors", [V.sierra, V.form, V.searches]),
      V.waysHead = F.el("h3", "cplpf-h3", "From high school to a career"), V.waysList, V.across, V.figList, V.note, V.checks]);
  }
  function said(t) {
    V.askSay.textContent = t;
    if (t) { V.college.setAttribute("aria-invalid", "true"); V.college.setAttribute("aria-describedby", "cplpf-ask-say"); }
    else { V.college.removeAttribute("aria-invalid"); V.college.removeAttribute("aria-describedby"); }
  }
  // The sentence, read into a page by cpl_pathways.js (ctx.ask), with Sierra's own answer beside it.
  function askHer() {
    var text = V.say.value.replace(/\s+/g, " ").trim();
    V.sayNote.textContent = text ? "" : "Type what you have, or where you want to go.";
    if (text) { V.say.removeAttribute("aria-describedby"); now.ask(text, V.sayGo); } else { V.say.setAttribute("aria-describedby", V.sayNote.id); V.say.focus(); }
  }
  function find() {
    var words = V.words.value.replace(/\s+/g, " ").trim(), college = V.college.value;
    if (window.CPL_PATHWAYS_FRAME.say.view === "college" && !college) {
      said("Choose your college first.");
      V.college.focus();
      return;
    }
    said("");
    now.go({ words: words, college: college });
  }
  // The same question for both readers, asked in the order each thinks of it: a student by the career, a college by its name.
  function paintAsk(view) {
    var college = view === "college", order = college ? [V.collegeLabel, V.wordsLabel] : [V.wordsLabel, V.collegeLabel];
    V.wordsText.nodeValue = college ? "Program or credential" : "Career, program or credential";
    V.collegeText.nodeValue = college ? "Your college" : "College";
    V.words.placeholder = "Every program";
    V.sayText.nodeValue = college ? "Tell Sierra what you need" : "Tell Sierra what you have and where you want to go";
    // The sentence's college is another one each day, so no college is typed in here and every one takes its turn.
    var all = now && now.colleges || [], day = all[Math.floor(Date.now() / 864e5) % all.length];
    V.say.placeholder = college ? "Credentials our college could adopt in welding" : "I have a POST certificate and want to go to " + (day || "college");
    V.go.textContent = college ? "Open my college" : "Find pathways";
    if (V.ask.firstChild !== order[0]) order.concat(V.go).forEach(function (n) { V.ask.appendChild(n); });
    var every = V.college.options[0];
    if (every) every.textContent = college ? "Choose your college" : "Every college";
    if (!college) said("");
  }
  // The same choice under the names just read: a catalog can spell a college its own way.
  function paintColleges(ctx) {
    var key = ctx.colleges.join("\n");
    if (V.collegeKey === key) return;
    V.collegeKey = key;
    var F = window.CPL_PATHWAYS_FRAME, was = V.college.value;
    F.clear(V.college);
    [""].concat(ctx.colleges).forEach(function (c) {
      var o = F.el("option", null, c || "Every college");
      o.value = c;
      V.college.appendChild(o);
    });
    V.college.value = was ? ctx.listed(was) : "";
  }
  function paintWays(ctx, f) {
    var F = window.CPL_PATHWAYS_FRAME, waiting = ctx.reading || !ctx.bachelors;
    var key = waiting ? "Reading" : [f.all, f.here, f.adopt, f.uncounted, ctx.bachelors.length].join();
    if (V.waysKey === key) return;
    V.waysKey = key;
    function show(cards) {
      F.clear(V.waysList);
      cards.forEach(function (c) { V.waysList.appendChild(F.card(c)); });
      V.waysList.hidden = V.waysHead.hidden = !cards.length;
    }
    if (!V.waysList.firstChild) show([0, 1, 2].map(function () { return [F.el("span", "cplpf-wait", "Reading")]; }));
    if (!waiting) firstThree(waysUp(ctx), ctx.ladder).then(function (ways) {
      if (V.waysKey === key) show(ways.map(function (w) { return [F.word(w.title, function () { now.go(w.open); }), F.el("p", null, w.college + ", to a bachelor\u2019s degree")]; }));
    });
  }
  // A figure is the word that opens what it counts; while it is read, and when the read failed, it is a plain word.
  function paintFigure(i, value, label, open) {
    var F = window.CPL_PATHWAYS_FRAME, g = V.figs[i];
    if (!g) {
      g = V.figs[i] = { n: null, p: F.el("p") };
      g.li = F.card([g.p]);
      V.figList.appendChild(g.li);
    }
    g.open = open; g.p.textContent = label;
    var known = typeof value === "number", cls = known ? "cplpf-word cplpf-fig" : value === "TBA" ? "cplpf-fig" : "cplpf-wait";
    if (!g.n || g.n.className !== cls) {
      if (g.n) g.li.removeChild(g.n);
      g.n = known ? F.word("", function () { g.open(); }) : F.el("span");
      g.n.className = cls;
      g.li.insertBefore(g.n, g.p);
    }
    g.n.textContent = known ? num(value) : value;
  }
  function paintFigures(ctx, f, view) {
    var read = ctx.reading ? "Reading" : ctx.failed ? "TBA" : null;
    var counted = read || (ctx.counting && f.uncounted ? "Reading" : f.uncounted && f.uncounted === f.all ? "TBA" : null);
    var here = [counted || f.here, "programs where credit counts", function () { now.go({ f: "here" }); }];
    var all = [read || f.all, "programs in all", function () { now.go({}); }];
    var set = view === "college"
      ? [[counted || f.adopt, "programs with credit to adopt", function () { now.go({ f: "adopt" }); }], here, all]
      : [here, all, [read || f.colleges, "colleges", function () { now.go({ lens: "colleges" }); }]];
    V.across.textContent = read ? "Across every college" : "Across " + num(f.colleges) + " colleges";
    set.forEach(function (x, i) { paintFigure(i, x[0], x[1], x[2]); });
    V.note.textContent = ctx.note || "";
    V.note.hidden = !ctx.note;
  }
  // A signed-in reviewer's own part, under the public page: the programs with low confidence, and the records' checks.
  function paintChecks(ctx, f) {
    var F = window.CPL_PATHWAYS_FRAME, key = ctx.reviewer && !ctx.reading && !ctx.failed ? String(f.low) : "";
    if (V.checksKey === key) return;
    V.checksKey = key;
    F.clear(V.checks);
    V.checks.hidden = !key;
    if (!key) return;
    V.checks.appendChild(F.el("h3", "cplpf-h3", "Catalog checks, for signed-in reviewers"));
    var n = F.word(num(f.low), function () { now.go({ f: "low" }); });
    n.className += " cplpf-fig";
    V.checks.appendChild(F.el("ul", "cplpf-three", [
      F.card([n, F.el("p", null, "programs with low confidence")]),
      F.card([F.word("Records that fail a check", function () { now.checks(); }), F.el("p", null, "Every college, in Program Requirements")])]));
  }
  function draw(ctx) {
    var F = window.CPL_PATHWAYS_FRAME, view = F.say.view, f = figures(ctx.rows);
    if (!V) make();
    now = ctx;
    V.team.hidden = !(window.CPL_PATHWAYS_REQUESTS && window.CPL_PATHWAYS_REQUESTS.open());   // the CPL team's own way in
    paintColleges(ctx);
    paintAsk(view);
    paintWays(ctx, f);
    paintFigures(ctx, f, view);
    paintChecks(ctx, f);
    function header() { F.set({ shape: "tall", trail: [[TITLE]], title: TITLE, lead: LEAD, views: true, ask: false, hero: hero }); }
    header();
    stories(function () { if (F.onScreen(V.page)) header(); });
    return V.page;
  }

  window.CPL_PATHWAYS_FRONT = {
    draw: draw, college: function () { return V ? V.college.value : ""; }, page: function () { return V && V.page; },
    figures: figures, waysUp: waysUp, firstThree: firstThree, LEAD: LEAD, SEARCHES: SEARCHES
  };
})();
