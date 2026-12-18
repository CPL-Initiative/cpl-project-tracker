// story_hero.js — the My CPL Story hero, shared by every public view with a hero (S815, 2026-12-15).
//
// Sam, 2026-12-11, on the Team Library: "Looks so great with the mini stories in the hero. Let's make that the rule for
// all the views with the hero"; then 2026-12-15: "I want all public cobi views that use a hero to use the stories
// instead of static pics". This file owns what those heroes share: the read of the stories from the story view itself
// (var S in library/my-cpl-story/index.html, which the Stories sync writes in the manager's order, without Hidden or
// consent-withdrawn stories), the framing each photo needs (FRAME, equal to library.js HERO_FRAME;
// tests/funding_story_hero.test.js fails when the two differ), the rotation (7 seconds each; each page fades its own
// slides in 1.2 seconds), Pause photos, the pause while the browser tab is hidden, and reduced motion (one photo, no
// Pause). Each page keeps its own layout, wash, title and CSS, and calls mount() with the elements to fill.
//
// Loaded by funding-model/index.html (with funding-model/story_hero.js, the funding page's layout),
// library/index.html (the CPL Library) and library/adopt/index.html (the Credential Catalog).
// With no stories, a failed read, or no script at all, a page's photo frame stays empty: its wash and title, no image.
// Test: tests/story_hero_shared.test.js
(function () {
  "use strict";
  var MS = 7000;
  var FRAME = {
    valencia: { contain: true, ds: "1.2", d0: "100% 0%", bg: "black" },
    ismael: { dy: "62%", py: "55%" }, brody: { dy: "27%", py: "29%" }, luis: { dy: "20%", py: "22%" },
    christian: { dy: "30%", py: "30%" }, randy: { dy: "22%", py: "22%" }, matthewm: { dy: "9%", py: "16%" }, april: { dy: "60%", py: "40%" },
    jorge: { dy: "70%", py: "30%" }, garet: { dy: "70%", py: "22%" }, corey: { dy: "80%", py: "32%" }, koa: { dy: "42%", py: "42%" },
    santiagojr: { dy: "30%", py: "27%", ds: "1.65", ps: "1.65", d0: "56% 38%" }, santiagosr: { dy: "30%", py: "27%", ds: "1.65", ps: "1.65", d0: "28% 38%" },
    nadine: { dy: "12%", py: "15%" }, brandon: { dy: "55%", py: "52%" }, josias: { dy: "20%", py: "22%" }, haley: { dy: "75%", py: "70%" },
    marth: { dy: "90%", py: "42%" }, matthewh: { dy: "22%", py: "16%" }, johnn: { dy: "55%", py: "55%", ds: "1.65", ps: "1.65", d0: "45% 55%" },
    kevin: { contain: true, bg: "kevin" }, eric: { dy: "80%", py: "32%" }, connor: { dy: "90%", py: "28%" },
    julio: { dy: "60%", py: "60%", ds: "1.65", ps: "1.65", d0: "50% 62%" }, david: { dy: "80%", py: "42%" }, joey: { dy: "30%", py: "12%" },
    darrell: { dy: "40%", py: "42%" }, mauricio: { dy: "40%", py: "40%" }, harold: { dy: "60%", py: "55%" }, johnr: { dy: "85%", py: "80%" },
    jason: { dy: "30%", py: "32%" }, rocio: { dy: "40%", py: "42%" }, juan: { dy: "30%", py: "30%" }, sierra: { dy: "75%", py: "70%" },
    doron: { dy: "80%", py: "32%" }, perry: { dy: "75%", py: "70%" }
  };
  // The story view's caption (#college): the units and their note, then the college; with no unit count, the college.
  function caption(p) {
    var lead = p.units ? p.units + " units of CPL" + (p.unitsNote ? " " + p.unitsNote : "") : (p.unitsLabel && p.unitsLabel.indexOf("TBD") < 0 ? p.unitsLabel : "");
    return lead ? lead + " at " + p.college : p.college;
  }
  // The stories, in the story view's order, less any without a key or a photo and the closing call-to-action card.
  function parse(html) {
    var at = String(html || "").indexOf("var S=");
    if (at < 0) return null;
    try {
      var S = JSON.parse(String(html).slice(at + 6).split("\n")[0].replace(/;\s*$/, ""));
      return Array.isArray(S) ? S.filter(function (p) { return p && p.k && p.photo && !/_cta\./.test(p.photo); }) : null;
    } catch (e) { return null; }
  }
  // The story's college logo (2026-12-15: every story hero shows the college logo just below the headline):
  // one <img class="sh-logo"> with the college in its alt, its path the entry's logo (relative to the
  // story view) under dir, the page's own folder for the story view. A story with no logo gets nothing; an image that
  // fails to load removes itself. Each page sizes it and gives it a light plate in Dark from its own CSS.
  function logo(p, dir) {
    if (!p || !p.logo) return null;
    var img = document.createElement("img");
    img.className = "sh-logo"; img.alt = (p.college || "College") + " logo"; img.decoding = "async";
    img.addEventListener("error", function () { if (img.parentNode) img.parentNode.removeChild(img); });
    img.src = (dir || "") + p.logo;
    return img;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function el(x) { return !x ? null : typeof x === "string" ? document.querySelector(x) : x; }
  // One slide per story: a frame holding a decorative photo (alt=""), its framing carried as CSS variables the page's
  // own rules read (--dy and --py the vertical position on desktop and phone, --ds and --ps a scale, --do its origin),
  // "contain" to show the whole photo on its own edge color ("bg-black", "bg-kevin").
  // A story whose framing a person set in the My CPL Stories manager carries it on its entry (frame: x, y, py, z, fit;
  // S822, 2026-12-16, Sam: "they come in zoomed with no room to crop (or zoom out)"). That frame wins over FRAME: --dx
  // the horizontal position, --do and --po the scale's origin on desktop and phone, and "fit" to show the whole photo
  // over a soft blurred copy of itself (sh-back, decorative). An entry without one is framed exactly as before.
  function num(v, d, lo, hi) { v = parseFloat(v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  // One surface's frame (UI spec v8, 2026-12-18, item 10): the Hero header's values (the entry's top level), with the
  // surface's own (frame.s.story, .fact, .web) on top where a person framed it on its own. surf() of "hero" is the top.
  function surf(e, name) {
    if (!e || typeof e !== "object") return null;
    var o = {}, k, own = name && name !== "hero" && e.s && typeof e.s === "object" ? e.s[name] : null;
    for (k in e) if (k !== "s") o[k] = e[k];
    if (own && typeof own === "object") for (k in own) o[k] = own[k];
    return o;
  }
  // The nudge (sx, sy: percent of the photo box, right and down) moves the photo inside its box, and a soft blurred
  // copy of the same photo fills what it uncovers: the left-edge safe zone (sx 15, item 5) and a raised face (zoom with
  // a negative sy, item 10). It rides on the individual translate property, so each page's own transform (its scale or
  // slow zoom) is untouched, and the backdrop's look is inline, so a page needs no rule for it.
  var BACK = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;transform:scale(1.15);transform-origin:50% 50%;filter:blur(18px) brightness(.8)";
  function nudge(e) {
    var sx = num(e && e.sx, 0, -30, 40), sy = num(e && e.sy, 0, -40, 40);
    return sx || sy ? "translate:" + sx + "% " + sy + "%" : "";
  }
  function framing(p) {
    var e = p && p.frame;
    if (e && typeof e === "object") {
      var x = num(e.x, 50, 0, 100), y = num(e.y, 35, 0, 100), py = num(e.py, y, 0, 100), z = num(e.z, 100, 100, 300) / 100, nd = nudge(e);
      return { cls: e.fit ? " fit" : "", back: !!e.fit || !!nd, nudge: nd,
        vars: ["--dx:" + x + "%", "--dy:" + y + "%", "--py:" + py + "%", "--ds:" + z, "--ps:" + z, "--do:" + x + "% " + y + "%", "--po:" + x + "% " + py + "%"] };
    }
    var f = FRAME[p.k] || {}, v = [];
    if (f.dy) v.push("--dy:" + f.dy); if (f.py) v.push("--py:" + f.py); if (f.ds) v.push("--ds:" + f.ds);
    if (f.ps) v.push("--ps:" + f.ps); if (f.d0) v.push("--do:" + f.d0);
    return { cls: (f.contain ? " contain" : "") + (f.bg ? " bg-" + f.bg : ""), back: false, vars: v };
  }
  function slides(stories, o) {
    return stories.map(function (p, n) {
      var fr = framing(p), v = fr.vars, src = esc(o.dir + p.photo);
      if (o.vars) v = v.concat(o.vars(p) || []);
      return '<div class="' + o.slide + fr.cls + (n ? "" : " " + o.on) + '" data-story="' + esc(p.k) + '"' +
        (v.length ? ' style="' + v.join(";") + '"' : "") + ">" + (fr.back ? '<img class="sh-back" src="' + src + '" alt="" aria-hidden="true" decoding="async" loading="lazy"' +
          (fr.nudge ? ' style="' + BACK + '"' : "") + ">" : "") +
        '<img src="' + src + '" alt="" decoding="async"' + (n ? ' loading="lazy"' : "") + (fr.nudge ? ' style="position:relative;' + fr.nudge + '"' : "") + "></div>";
    }).join("");
  }
  // mount(o) fills one hero. o.dir is the story view's folder (ending in /); o.photo the frame the slides go in (an
  // element or a selector); o.name, o.cap and o.head the elements the showing story's words go in; o.pause the Pause
  // photos button; o.slide and o.on the slide's class and its showing class (default "sh-slide" and "on"). o.ready, when
  // given, runs once the stories are read and before anything is drawn (a page draws its frame there); returning false
  // stops the mount. o.fail runs when there is nothing to show. o.stories skips the read (tests).
  function mount(o) {
    o = o || {};
    o.slide = o.slide || "sh-slide"; o.on = o.on || "on"; o.dir = o.dir || "";
    var st = { stories: null, i: 0, timer: null, paused: false, live: false, failed: false };
    var api = { state: st, show: show, play: play, pause: pause, stop: stop };
    var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    var clips = [], pb = null;
    function sign(n) {
      var p = st.stories[n], set = function (x, t) { x = el(x); if (x) x.textContent = t; };
      set(o.name, p.name || ""); set(o.cap, caption(p)); set(o.head, p.head || "");
      var h = el(o.head), was = h && h.nextElementSibling, img;
      if (was && was.classList.contains("sh-logo")) was.parentNode.removeChild(was);
      if (h && (img = logo(p, o.dir))) h.insertAdjacentElement("afterend", img);
    }
    function show(n) {
      if (!clips.length) return;
      n = ((n % clips.length) + clips.length) % clips.length;
      Array.prototype.forEach.call(clips, function (c, k) { c.classList.toggle(o.on, k === n); });
      st.i = n; sign(n);
    }
    function stop() { if (st.timer) window.clearInterval(st.timer); st.timer = null; st.live = false; }
    function play() {
      stop();
      if (st.paused || reduce.matches || clips.length < 2) return;
      st.timer = window.setInterval(function () { show(st.i + 1); }, MS);
      st.live = true;
    }
    function paint() { if (pb) pb.textContent = st.paused ? "Play photos" : "Pause photos"; }
    function pause() { st.paused = true; stop(); paint(); }
    function resume() { st.paused = false; paint(); play(); }
    function fail() { st.failed = true; var b = el(o.pause); if (b) b.hidden = true; if (o.fail) o.fail(); return api; }
    function build(stories) {
      if (!stories || !stories.length) return fail();
      if (o.ready && o.ready(stories) === false) return api;
      var frame = el(o.photo);
      if (!frame || frame.querySelector("." + o.slide)) return api;
      st.stories = stories;
      frame.insertAdjacentHTML("afterbegin", slides(stories, o));
      clips = frame.querySelectorAll("." + o.slide);
      pb = el(o.pause);
      if (pb) {
        pb.hidden = clips.length < 2 || !!reduce.matches;
        pb.addEventListener("click", function () { if (st.paused) resume(); else pause(); });
        paint();
      }
      document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else play(); });
      sign(0); play();
      return api;
    }
    if (o.stories) { api.ready = Promise.resolve(build(o.stories)); return api; }
    var b0 = el(o.pause); if (b0) b0.hidden = true;
    if (!window.fetch) { api.ready = Promise.resolve(fail()); return api; }
    api.ready = window.fetch(o.dir + "index.html")
      .then(function (r) { return r && r.ok ? r.text() : ""; })
      .then(function (h) { return build(parse(h)); }, function () { return fail(); });
    return api;
  }
  window.CPL_STORY_HERO = { frame: FRAME, framing: framing, surf: surf, nudge: nudge, BACK: BACK, slides: slides, parse: parse, caption: caption, logo: logo, mount: mount, MS: MS };
})();
