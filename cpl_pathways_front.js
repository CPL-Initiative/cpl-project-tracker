// cpl_pathways_front.js: the front page of CPL Pathways (Sam, 2026-12-27, on the mock: "looks beautiful! yes, matching the
// mock is good").
//
// #cpl-pathways opens here: the title beside a student's story, two doors (find it yourself, or guided by Sierra), a few
// searches one press away, pathways that run from high school to a career, and three figures. cpl_pathways.js owns the
// rows, the list and every address; it calls draw(ctx) when this view is on screen and again whenever its rows change,
// and the page takes them where it stands, so typed words, the keyboard's place and the photos stay.
//
// ctx: rows [{ college, control, title, award, group, here, adopt, checked }], one a program, a count null until it is
// known; maps, the hand-built pathways (cpl_pathways_data.js); colleges, the College select's names; listed(name), a
// name as that list spells it; chosen, a college picked elsewhere in this visit; reading, counting, failed, note, the
// read's state; reviewer, a signed-in reviewer; open { guide, list, college, pathway, checks }.
//
// Every figure is counted from ctx.rows. A figure says Reading only while its read is in flight, and TBA when it failed.
// What a reader types or picks here lives in the page alone: nothing is stored, and a new visit starts empty.
// Test: tests/cpl_pathways_front.test.js, tests/cpl_pathways_hero.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_FRONT) return;
  var STORIES = "library/my-cpl-story/";
  var TITLE = "CPL Pathways";
  var LEAD = "Every California community college program, with the credit a student can earn for work, service, training and exams.";
  var SEARCHES = ["Ironworker", "Welding", "Construction", "Dental hygiene"];
  var IN = "#tab-cpl-pathways .cplpf-front";
  var CSS = [
    IN + " .cplpf-doors { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:16px; }",
    IN + " .cplpf-doors .cplpf-box { display:flex; flex-direction:column; margin:0; }",
    IN + " .cplpf-doors .cplpf-go { margin-top:auto; align-self:flex-start; }",
    IN + " .cplpf-ask { display:grid; gap:12px; margin:12px 0 14px; }",
    IN + " .cplpf-ask-say { margin:-4px 0 12px; font-weight:600; color:var(--text-strong); }",
    IN + " .cplpf-ask-say:empty { display:none; }",
    IN + " .cplpf-by .cplpf-peak { font-size:1.35em; color:var(--seal-blue-text); }",
    IN + " .cplpf-doors .cplpf-big { margin:12px 0; }",
    IN + " .cplpf-doors .cplpf-quiet { margin-bottom:14px; }",
    IN + " .cplpf-try { display:flex; flex-wrap:wrap; gap:4px 16px; margin:14px 0 0; }",
    "@container cplpf (max-width:760px) { " + IN + " .cplpf-doors { grid-template-columns:minmax(0, 1fr); } }",
    "@media (max-width:900px) { " + IN + " .cplpf-doors .cplpf-go { align-self:stretch; } }"
  ].join("\n");
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }

  /* ── The figures ── */
  function figures(rows) {
    var seen = {}, f = { all: rows.length, here: 0, adopt: 0, uncounted: 0, colleges: 0, checked: 0 };
    rows.forEach(function (r) {
      seen[r.college] = true;
      if (r.here == null) f.uncounted++;
      if (r.here > 0) f.here++;
      if (r.adopt > 0) f.adopt++;
      if (r.checked) f.checked++;
    });
    f.colleges = Object.keys(seen).length;
    return f;
  }

  /* ── From high school to a career ──
     Pathways that run from before college to a bachelor's degree, chosen by this rule and never by name:
       1. A hand-built map (cpl_pathways_data.js, kind "ladder") whose own steps hold a start before college and a
          bachelor's degree.
       2. In the list of every program, a college's bachelor's degree where the same college offers, in the same field, a
          noncredit program (no tuition and no units, open before a student enrolls for credit) and a certificate or an
          associate degree. The field is the first word of the bachelor's title that names one: Automotive, Industrial,
          Water. A word that names no field alone (Health, Public, Applied) is passed over.
     Hand-built maps come first; then the pathway with the most courses that already earn credit at any one of its
     programs, then the most that could. One pathway to a field, three in all. */
  var NO_FIELD = /^(bachelors?|science|arts|with|from|health|public|applied|general|digital|business|advanced|technology|management|services|studies|information)$/;
  function fieldOf(title) {
    var w = String(title || "").toLowerCase().match(/[a-z]{4,}/g) || [];
    for (var i = 0; i < w.length; i++) if (!NO_FIELD.test(w[i])) return w[i];
    return "";
  }
  function inField(title, field) { return new RegExp("(^|[^a-z])" + field + "([^a-z]|$)", "i").test(String(title || "")); }
  function wholeMaps(maps) {
    return (maps || []).filter(function (p) {
      var steps = p.kind === "ladder" && p.steps || [], at = {};
      steps.forEach(function (s) { at[s.id] = true; });
      return at.start && at.bachelor;
    }).map(function (p) {
      var title = String(p.program || p.title || "").replace(/,\s*high school to career\s*$/i, "");
      return { title: title, college: p.college, field: fieldOf(title), open: { college: p.college, id: p.id } };
    });
  }
  function waysUp(rows, maps) {
    var out = wholeMaps(maps), at = {};
    var tops = rows.filter(function (r) { return r.group === "bachelor"; });
    tops.forEach(function (b) { at[b.college] = []; });
    rows.forEach(function (r) { if (at[r.college] && r.group !== "bachelor") at[r.college].push(r); });
    var found = [];
    tops.forEach(function (b) {
      var field = fieldOf(b.title);
      if (!field) return;
      var kin = at[b.college].filter(function (r) { return inField(r.title, field); });
      if (!kin.some(function (r) { return r.group === "noncredit"; }) ||
          !kin.some(function (r) { return r.group === "cert" || r.group === "degree"; })) return;
      var most = function (k) { return Math.max.apply(null, kin.concat(b).map(function (r) { return r[k] || 0; })); };
      found.push({ title: b.title, college: b.college, field: field, here: most("here"), adopt: most("adopt"),
        open: { college: b.college, control: b.control } });
    });
    found.sort(function (x, y) {
      return y.here - x.here || y.adopt - x.adopt || x.title.localeCompare(y.title) || x.college.localeCompare(y.college);
    });
    out.concat(found).reduce(function (fields, w) {
      if (w.field && fields[w.field]) w.again = true;
      fields[w.field] = true;
      return fields;
    }, {});
    return out.concat(found).filter(function (w) { return !w.again; }).slice(0, 3);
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
  function build(H, S) {
    var F = window.CPL_PATHWAYS_FRAME, tray = document.createElement("div");
    if (!document.getElementById("cplpf-hero-css")) {
      var st = document.createElement("style");
      st.id = "cplpf-hero-css"; st.textContent = H.headerCss();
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
    if (!document.getElementById("cplpf-front-css")) {
      var st = document.createElement("style");
      st.id = "cplpf-front-css"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    V = { ways: {}, figs: [] };
    V.words = F.el("input"); V.words.type = "search"; V.words.autocomplete = "off"; V.words.setAttribute("enterkeyhint", "search");
    V.college = F.el("select");
    V.wordsLabel = F.el("label", null, [V.wordsText = document.createTextNode(""), V.words]);
    V.collegeLabel = F.el("label", null, [V.collegeText = document.createTextNode(""), V.college]);
    V.ask = F.el("div", "cplpf-ask");
    V.askSay = F.el("p", "cplpf-ask-say"); V.askSay.id = "cplpf-ask-say"; V.askSay.setAttribute("role", "status");
    V.go = F.next(""); V.go.type = "submit";
    var h1 = F.el("h3", "cplpf-h2", "Find it yourself");
    h1.id = "cplpf-find";
    V.form = F.el("form", "cplpf-box", [h1, V.ask, V.askSay, V.go]);
    V.form.setAttribute("role", "search"); V.form.setAttribute("aria-labelledby", "cplpf-find");
    V.form.addEventListener("submit", function (e) { e.preventDefault(); find(); });
    V.college.addEventListener("change", function () { said(""); });
    var h2 = F.el("h3", "cplpf-h2 cplpf-by", ["Guided by ", F.peak()]);
    h2.id = "cplpf-guided";
    var guided = F.box([h2,
      F.el("p", "cplpf-big", "A few choices to tap, and Sierra opens the pathway that fits. She stays beside you from there, and you can go on alone at any point."),
      F.el("p", "cplpf-quiet", "No sign-in, and nothing about you is stored."),
      F.next("Start with Sierra", function () { now.open.guide(); })]);
    guided.setAttribute("aria-labelledby", "cplpf-guided");
    V.searches = F.el("p", "cplpf-try", ["Popular searches"].concat(SEARCHES.map(function (w) {
      return F.word(w, function () { now.open.list({ words: w, college: V.college.value }); });
    })));
    V.waysList = F.el("ul", "cplpf-three");
    V.across = F.el("h3", "cplpf-h3");
    V.figList = F.el("ul", "cplpf-three");
    V.note = F.el("p", "cplpf-quiet");
    V.note.setAttribute("role", "status");
    V.checks = F.el("section");
    V.page = F.el("div", "cplpf cplpf-front", [F.el("div", "cplpf-doors", [V.form, guided]), V.searches,
      F.el("h3", "cplpf-h3", "From high school to a career"), V.waysList, V.across, V.figList, V.note, V.checks]);
  }
  function said(t) {
    V.askSay.textContent = t;
    if (t) { V.college.setAttribute("aria-invalid", "true"); V.college.setAttribute("aria-describedby", "cplpf-ask-say"); }
    else { V.college.removeAttribute("aria-invalid"); V.college.removeAttribute("aria-describedby"); }
  }
  function find() {
    var words = V.words.value.replace(/\s+/g, " ").trim(), college = V.college.value;
    if (window.CPL_PATHWAYS_FRAME.say.view === "college" && !college) {
      said("Choose your college first.");
      V.college.focus();
      return;
    }
    said("");
    if (college && !words) now.open.college(college); else now.open.list({ words: words, college: college });
  }
  // The same question for both readers, asked in the order each thinks of it: a student by the career, a college by its name.
  function paintAsk(view) {
    var college = view === "college", order = college ? [V.collegeLabel, V.wordsLabel] : [V.wordsLabel, V.collegeLabel];
    V.wordsText.nodeValue = college ? "A program or a credential" : "A career, a program or a credential";
    V.collegeText.nodeValue = college ? "Your college" : "College";
    V.words.placeholder = "Every program";
    V.go.textContent = college ? "Open my college" : "Find pathways";
    if (V.ask.firstChild !== order[0]) order.forEach(function (n) { V.ask.appendChild(n); });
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
  function paintWays(ctx) {
    var F = window.CPL_PATHWAYS_FRAME;
    var ways = waysUp(ctx.rows, ctx.maps), keep = {}, list = [];
    ways.forEach(function (w) {
      var k = JSON.stringify(w.open), c = V.ways[k];
      if (!c) c = V.ways[k] = F.card([F.word(w.title, function () { now.open.pathway(w.open); }), F.el("p", null, w.college + ", to a bachelor\u2019s degree")]);
      keep[k] = true; list.push(c);
    });
    if (ctx.reading) while (list.length < 3) list.push(F.card([F.el("span", "cplpf-wait", "Reading")]));
    list.forEach(function (c, i) { if (V.waysList.children[i] !== c) V.waysList.insertBefore(c, V.waysList.children[i] || null); });
    while (V.waysList.children.length > list.length) V.waysList.removeChild(V.waysList.lastChild);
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
    var known = typeof value === "number", text = known ? num(value) : value;
    if (!g.n || g.known !== known) {
      if (g.n) g.li.removeChild(g.n);
      g.n = known ? F.word("", function () { g.open(); }) : F.el("span");
      g.n.className = known ? "cplpf-word cplpf-fig" : value === "TBA" ? "cplpf-fig" : "cplpf-wait";
      g.li.insertBefore(g.n, g.p);
      g.known = known;
    }
    g.n.textContent = text;
  }
  function paintFigures(ctx, view) {
    var f = figures(ctx.rows), read = ctx.reading ? "Reading" : ctx.failed ? "TBA" : null;
    var counted = read || (ctx.counting && f.uncounted ? "Reading" : f.uncounted && f.uncounted === f.all ? "TBA" : null);
    var here = [counted || f.here, "programs where credit already counts", function () { now.open.list({ f: "here" }); }];
    var all = [read || f.all, "programs in all", function () { now.open.list({}); }];
    var set = view === "college"
      ? [[counted || f.adopt, "programs with a course that another college already credits", function () { now.open.list({ f: "adopt" }); }], here, all]
      : [here, all, [read || f.colleges, "colleges", function () { now.open.list({ lens: "colleges" }); }]];
    V.across.textContent = read ? "Across every college" : "Across " + num(f.colleges) + " colleges";
    set.forEach(function (x, i) { paintFigure(i, x[0], x[1], x[2]); });
    V.note.textContent = ctx.note || "";
    V.note.hidden = !ctx.note;
  }
  // A signed-in reviewer's own part, under the public page: the records a person has confirmed, and the records' checks.
  function paintChecks(ctx) {
    var F = window.CPL_PATHWAYS_FRAME, f = figures(ctx.rows), key = ctx.reviewer && !ctx.reading && !ctx.failed ? String(f.checked) : "";
    if (V.checksKey === key) return;
    V.checksKey = key;
    F.clear(V.checks);
    V.checks.hidden = !key;
    if (!key) return;
    V.checks.appendChild(F.el("h3", "cplpf-h3", "Record checks, for signed-in reviewers"));
    var n = F.word(num(f.checked), function () { now.open.list({ f: "conf" }); });
    n.className += " cplpf-fig";
    V.checks.appendChild(F.el("ul", "cplpf-three", [
      F.card([n, F.el("p", null, "program records a person has confirmed")]),
      F.card([F.word("Records that fail a check", function () { now.open.checks(); }), F.el("p", null, "Every college, in Program Requirements")])]));
  }
  function draw(ctx) {
    var F = window.CPL_PATHWAYS_FRAME, view = F.say.view;
    if (!V) { make(); V.college.value = ""; }
    now = ctx;
    paintColleges(ctx);
    if (!V.college.value && ctx.chosen && V.chosen !== ctx.chosen) V.college.value = ctx.listed(ctx.chosen);
    V.chosen = ctx.chosen;
    paintAsk(view);
    paintWays(ctx);
    paintFigures(ctx, view);
    paintChecks(ctx);
    F.set({ shape: "tall", trail: [[TITLE]], title: TITLE, lead: LEAD, views: true, ask: false, hero: hero });
    stories(function () { if (F.onScreen(V.page)) F.set({ shape: "tall", trail: [[TITLE]], title: TITLE, lead: LEAD, views: true, ask: false, hero: hero }); });
    return V.page;
  }

  window.CPL_PATHWAYS_FRONT = { draw: draw, page: function () { return V && V.page; }, figures: figures, waysUp: waysUp, fieldOf: fieldOf, LEAD: LEAD, SEARCHES: SEARCHES };
})();
