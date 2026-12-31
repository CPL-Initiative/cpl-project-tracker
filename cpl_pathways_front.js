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
  var LEAD = "California community college programs, with Credit for Prior Learning (CPL) for work, service, training and exams.";
  /* A partner's ways in, one card for each kind of partner (Sam, 2026-12-31: "if you think you can configure views slightly
     differently for our partners (adult ed, lwda, edd, trade unions, etc.) feel free to give it a go"). Each opens a view
     that stands already: a list of this tab, or a page of the library. */
  var CATALOG = "library/adopt/", ADULT_ED = "library/adult-ed-cpl-starting-points/";
  var PARTNERS = [
    ["Adult schools and ROPs", [["Your school\u2019s classes", { college: "", site: "*" }], ["Certifications with no CPL yet", { college: "", lens: "creds", f: "no-credit" }]]],
    ["Workforce boards and EDD", [["Training by region", ADULT_ED], ["All credentials", { college: "", lens: "creds" }]]],
    ["Unions and apprenticeships", [["Cal-JAC firefighters", { college: "", partner: "cal-jac" }], ["Apprenticeship programs", { college: "", words: "apprenticeship" }], ["Credentials to request", CATALOG]]],
    ["Employers and associations", [["Programs by career", { college: "", list: true }], ["Credential Catalog", CATALOG]]]
  ];
  var IN = "#tab-cpl-pathways .cplpf-front", BAND = "#tab-cpl-pathways .cplpf-band";
  var CSS = [
    // One way in (Sam, 2026-12-29: "it might be even simpler at the cpl pathways home screen if we consolidate the 2
    // navigation options"; 2026-12-31: "further simplify the sierra and go it alone prompts and fit them upstairs in the
    // header"): the question, then one row for both, on the header's blue (cpl_pathways_frame.js seats them as o.door).
    BAND + ".has-door .shh, " + BAND + ".has-door.is-tall > .cplpf-head { min-height:clamp(390px, 27vw, 470px); }",   // the story gives the row its height
    BAND + " .cplpf-door { position:relative; z-index:3; padding:30px var(--cplpf-side) 22px; }",
    BAND + " .cplpf-door [hidden] { display:none; }",
    BAND + " .cplpf-pick { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:12px; }",
    BAND + " .cplpf-side { min-height:72px; padding:12px 18px; border:1px solid color-mix(in srgb, currentColor 60%, transparent); border-radius:12px; font:inherit; text-align:left; color:inherit; background:color-mix(in srgb, var(--band, var(--seal-blue)) 55%, transparent); cursor:pointer; }",
    BAND + " .cplpf-side b { display:block; font-size:1.2rem; line-height:1.35; } " + BAND + " .cplpf-side span { display:block; font-size:.95rem; line-height:1.4; }",
    BAND + " .cplpf-side:hover b, " + BAND + " .cplpf-side:focus-visible b { text-decoration:underline; text-underline-offset:.2em; }",
    BAND + " .cplpf-row { display:grid; grid-template-columns:minmax(0, 1fr) minmax(170px, 260px) auto auto; gap:10px; margin:0; }",
    BAND + " .cplpf-row :is(input, select) { box-sizing:border-box; width:100%; min-width:0; min-height:46px; padding:8px 14px; border:1px solid var(--surface-opaque); border-radius:10px; font:inherit; font-size:1.03rem; color:var(--text-body); background-color:var(--surface-opaque); }",
    BAND + " .cplpf-row input::placeholder { color:var(--text-muted); opacity:1; }",
    BAND + " .cplpf-row button { min-height:46px; padding:8px 20px; border:1px solid var(--surface-opaque); border-radius:10px; font-weight:700; color:var(--seal-blue-text); background:var(--surface-opaque); }",
    BAND + " .cplpf-row button.second { color:inherit; background:color-mix(in srgb, var(--band, var(--seal-blue)) 55%, transparent); }",
    BAND + " .cplpf-ask-say { margin:8px 0 0; font-weight:600; } " + BAND + " .cplpf-ask-say:empty { display:none; }",
    BAND + " .cplpf-doorlinks { display:flex; flex-wrap:wrap; gap:2px 20px; margin:10px 0 0; }",
    IN + " .cplpf-figs { list-style:none; display:flex; flex-wrap:wrap; gap:14px 56px; margin:6px 0 0; padding:0; } " + IN + " .cplpf-figs p { margin:2px 0 0; }",
    IN + " .cplpf-figs .cplpf-fig, " + IN + " .cplpf-figs .cplpf-word.cplpf-fig { font:700 2rem/1.15 \"Playfair Display\", Georgia, serif; color:var(--seal-blue-text); }",
    IN + " .cplpf-three + .cplpf-quiet { margin-top:14px; }",
    IN + " .cplpf-kinds[hidden] { display:none; }",   // a grid shows through the hidden attribute otherwise
    IN + " .cplpf-kinds { list-style:none; margin:0 0 26px; padding:0; display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap:12px; }",
    IN + " .cplpf-kinds h3 { margin:0 0 6px; } " + IN + " .cplpf-kinds .cplpf-word { display:block; font-weight:600; }",
    "@container cplpfb (max-width:760px) { " + BAND + " .cplpf-door { padding-top:16px; } " + BAND + " .cplpf-row, " + BAND + " .cplpf-pick { grid-template-columns:minmax(0, 1fr); } }"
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
    // The visit's first question: who is reading. One press, and the prompts and the page follow (Sam, 2026-12-31).
    V.pick = F.el("div", "cplpf-pick", [["student", "Student", "Credit for what you already know"], ["college", "College", "CPL to offer and to adopt"],
      ["partner", "Partner", "Adult schools, workforce boards, unions, employers"]].map(function (o) {
      var b = F.el("button", "cplpf-side", [F.el("b", null, o[1]), F.el("span", null, o[2])]);
      b.type = "button"; b.addEventListener("click", function () { F.view(o[0]); landed(); });
      return b;
    }));
    V.pick.setAttribute("role", "group"); V.pick.setAttribute("aria-label", "Choose your view");
    // One box for both ways in: Ask Sierra sends the sentence to her, Search looks for its words.
    V.words = F.el("input"); V.words.type = "text"; V.words.autocomplete = "off"; V.words.maxLength = 300; V.words.setAttribute("enterkeyhint", "go");
    V.words.title = "Leave out personal details";
    V.college = F.el("select"); V.college.setAttribute("aria-label", "College");
    V.askSay = F.el("p", "cplpf-ask-say"); V.askSay.id = "cplpf-ask-say"; V.askSay.setAttribute("role", "status");
    V.sayGo = F.next("Ask Sierra"); V.sayGo.type = "submit";
    V.go = F.next("Search"); V.go.classList.add("second"); V.go.addEventListener("click", find);
    V.form = F.el("form", "cplpf-row", [V.words, V.college, V.sayGo, V.go]);
    V.form.setAttribute("role", "search"); V.form.setAttribute("aria-label", "Ask Sierra or search");
    V.form.addEventListener("submit", function (e) { e.preventDefault(); askHer(); });
    V.college.addEventListener("change", function () { said(""); });
    V.links = F.el("p", "cplpf-doorlinks");
    V.door = F.el("div", "cplpf-door", [V.pick, V.asks = F.el("div", null, [V.form, V.askSay, V.links])]);
    V.waysList = F.el("ul", "cplpf-three");
    V.figList = F.el("ul", "cplpf-figs");
    V.note = F.el("p", "cplpf-quiet");
    V.note.setAttribute("role", "status");
    V.checks = F.el("section");
    V.kinds = F.el("ul", "cplpf-kinds", PARTNERS.map(function (k) {
      return F.card([F.el("h3", "cplpf-h3", k[0])].concat(k[1].map(function (x) { return way(x[0], x[1]); })));
    }));
    V.page = F.el("div", "cplpf cplpf-front", [V.kinds, V.figList, V.note,
      V.waysHead = F.el("h3", "cplpf-h3", "Featured programs showing all stages, from high school to Bachelor\u2019s and Career"), V.waysList, V.checks]);
  }
  // A word that opens a view: one of this tab's own, or a page of the library.
  function way(words, to) {
    var F = window.CPL_PATHWAYS_FRAME;
    if (typeof to !== "string") return F.word(words, function () { now.go(to); });
    var a = F.el("a", "cplpf-word", words);
    a.href = to;
    return a;
  }
  // The question leaves with its buttons: the keyboard goes to the box, and on a touch screen, where a box brings up the keys, to the side now on.
  function landed() {
    var at = window.matchMedia && window.matchMedia("(pointer: coarse)").matches ? document.querySelector(BAND + " .cplpf-as [aria-pressed=true]") : V.words;
    if (at) at.focus({ preventScroll: true });
  }
  function said(t) {
    V.askSay.textContent = t;
    if (t) { V.college.setAttribute("aria-invalid", "true"); V.college.setAttribute("aria-describedby", "cplpf-ask-say"); }
    else { V.college.removeAttribute("aria-invalid"); V.college.removeAttribute("aria-describedby"); }
  }
  // The sentence, read into a page by cpl_pathways.js (ctx.ask), with Sierra's own answer beside it. A college picked beside it goes along.
  function askHer() {
    var text = V.words.value.replace(/\s+/g, " ").trim(), at = V.college.value;
    if (!text) { V.askSay.textContent = "Type what you have, or where you want to go."; V.words.setAttribute("aria-describedby", V.askSay.id); V.words.focus(); return; }
    said(""); V.words.removeAttribute("aria-describedby");
    now.ask(at && text.toLowerCase().indexOf(at.toLowerCase()) < 0 ? text + " at " + at : text, V.sayGo);
  }
  function find() {
    var S = window.CPL_PATHWAYS_FRAME.say, words = V.words.value.replace(/\s+/g, " ").trim(), college = V.college.value;
    if (S.view === "college" && !S.partner && !college) { said("Choose your college first."); V.college.focus(); return; }
    said("");
    now.go({ words: words, college: college });
  }
  // One example a side: what each reader brings. The student's college is another one each day, so every one takes its turn.
  function paintAsk(side) {
    var F = window.CPL_PATHWAYS_FRAME, all = now && now.colleges || [], day = all[Math.floor(Date.now() / 864e5) % all.length], every = V.college.options[0];
    V.pick.hidden = !!F.say.chosen; V.asks.hidden = !F.say.chosen;
    V.words.placeholder = side === "college" ? "Credentials our college could adopt in welding" : side === "partner" ? "Colleges that give CPL for our apprentices\u2019 training" : "I have a POST certificate and want to go to " + (day || "college");
    V.words.setAttribute("aria-label", side === "student" ? "What you have, and where you want to go" : "What you need");
    if (every) every.textContent = side === "college" ? "Choose your college" : "Every college";
    if (side !== "college") said("");
    var team = !!(window.CPL_PATHWAYS_REQUESTS && window.CPL_PATHWAYS_REQUESTS.open()), key = side + team;
    if (V.linksKey === key) return;
    V.linksKey = key; F.clear(V.links);
    var set = [["Guided choices", function () { now.go({ view: "guide" }); }], ["Adult schools", function () { now.go({ college: "", site: "*" }); }]];
    if (team) set.push(["Requests", function () { now.go({ college: "", asked: true }); }]);   // the CPL team's own way in
    set.forEach(function (x) { V.links.appendChild(F.word(x[0], x[1])); });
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
      g.li = F.el("li", null, [g.p]);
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
    var here = [counted || f.here, "programs where CPL counts", function () { now.go({ f: "here" }); }];
    var all = [read || f.all, "programs at " + (read ? "every college" : num(f.colleges) + " colleges"), function () { now.go({}); }];
    var set = view === "college"
      ? [[counted || f.adopt, "programs with CPL to adopt", function () { now.go({ f: "adopt" }); }], here, all]
      : [here, all, [read || f.colleges, "colleges", function () { now.go({ lens: "colleges" }); }]];
    set.forEach(function (x, i) { paintFigure(i, x[0], x[1], x[2]); });
    V.note.textContent = ctx.note || "";
    V.note.hidden = !ctx.note;
  }
  // A signed-in reviewer's own part, under the public page: the programs with low confidence, and the records' checks.
  function paintChecks(ctx, f) {
    var F = window.CPL_PATHWAYS_FRAME, key = ctx.reviewer && F.say.view === "college" && !F.say.partner && !ctx.reading && !ctx.failed ? String(f.low) : "";   // never as a student or a partner sees it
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
    paintColleges(ctx);
    paintAsk(F.say.partner ? "partner" : view);
    V.page.hidden = !F.say.chosen;   // the page follows the choice
    V.kinds.hidden = !F.say.partner;
    paintWays(ctx, f);
    paintFigures(ctx, f, view);
    paintChecks(ctx, f);
    function header() { F.set({ shape: "tall", trail: [[TITLE]], title: TITLE, lead: LEAD, views: true, ask: false, hero: hero, door: V.door }); }
    header();
    stories(function () { if (F.onScreen(V.page)) header(); });
    return V.page;
  }

  /* The general view opens fresh (Sam, 2026-12-31: "it resets the filters to give the fresh start"): the college picked and
     the words typed before are gone. View as stays, since it says who is reading. */
  function fresh() { if (V) { V.college.value = ""; V.words.value = ""; said(""); } }
  window.CPL_PATHWAYS_FRONT = {
    draw: draw, fresh: fresh, college: function () { return V ? V.college.value : ""; }, page: function () { return V && V.page; },
    figures: figures, waysUp: waysUp, firstThree: firstThree, LEAD: LEAD, PARTNERS: PARTNERS
  };
})();
