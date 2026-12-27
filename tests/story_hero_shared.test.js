// The shared My CPL Story hero (library/story_hero.js, window.CPL_STORY_HERO; S815, 2026-12-15).
//
// Sam, 2026-12-15: "I want all public cobi views that use a hero to use the stories instead of static pics". One
// component reads the stories, frames them and cycles them for the funding page, the CPL Library and the Credential
// Catalog. Guards the FAILURE MODES:
//   (a) exactly one FRAME definition across the shared file and the three pages' own scripts, so a framing fix
//       lands once (a second copy drifts silently);
//   (b) each page loads the shared file before its own script (loaded after, the page finds no CPL_STORY_HERO and
//       its hero stays empty without an error);
//   (c) mount with no stories renders no <img>, hides Pause and throws nothing;
//   (d) mount with two stories shows the first in the order given (Sam sets the order in the manager: never
//       shuffled, never sorted) and the timer advances to the second, then wraps;
//   (e) a reader who asks for reduced motion gets one photo, no timer and no Pause;
//   (f) the college logo (2026-12-15: every story hero shows it just below the headline): one <img> after the
//       headline with the college in its alt; none, and no empty wrapper, for a story without a logo; advancing to a
//       story without one removes it; a failed load removes it; each page resolves the path to
//       library/my-cpl-story/logos/ from its own location (the entry's logo is relative to the story view).
// Run from repo root: `npm test` (or `node tests/story_hero_shared.test.js`).
"use strict";
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (f) => fs.readFileSync(f, "utf8");
const SH_JS = read("library/story_hero.js");

// (a) one FRAME
const FILES = ["library/story_hero.js", "funding-model/story_hero.js", "library/public_library.js", "library/adopt/adopt.js"];
const counts = FILES.map((f) => (read(f).match(/\b(?:var|let|const)\s+FRAME\s*=/g) || []).length);
check("(a) ⭐ exactly one FRAME definition, in library/story_hero.js", counts[0] === 1 && counts.reduce((x, y) => x + y, 0) === 1, JSON.stringify(counts));

// (b) load order
const PAGES = [
  ["funding-model/index.html", "../library/story_hero.js", "story_hero.js"],
  ["library/index.html", "./story_hero.js", "./public_library.js"],
  ["library/adopt/index.html", "../story_hero.js", "./adopt.js"]
];
PAGES.forEach(function (p) {
  const html = read(p[0]), a = html.indexOf('<script src="' + p[1] + '"></script>'), b = html.indexOf('<script src="' + p[2] + '"></script>');
  check("(b) ⭐ " + p[0] + " loads the shared hero before " + p[2], a !== -1 && b !== -1 && a < b, a + " " + b);
});

// A window with the shared component, a frame to fill and a captured interval.
function win(opts) {
  const dom = new JSDOM('<div id="ph"></div><button id="pb">Pause photos</button><p id="nm"></p><p id="cp"></p><p id="hd"></p>', {
    runScripts: "outside-only",
    beforeParse: function (w) {
      w.matchMedia = function (q) { return { matches: !!(opts.still && /prefers-reduced-motion: reduce/.test(q)), media: q }; };
    }
  });
  const w = dom.window, timers = [];
  w.setInterval = function (fn, ms) { timers.push({ fn: fn, ms: ms }); return timers.length; };
  w.clearInterval = function () {};
  w.eval(SH_JS);
  return { w: w, d: w.document, timers: timers };
}
const mountOpts = (extra) => Object.assign({ dir: "s/", photo: "#ph", pause: "#pb", name: "#nm", cap: "#cp", head: "#hd" }, extra);
const TWO = [
  { k: "zed", name: "Zed", college: "Alpha College", units: "12", head: "First in the manager.", photo: "photos/z.jpg" },
  { k: "amy", name: "Amy", college: "Beta College", head: "Second in the manager.", photo: "photos/a.jpg" }
];

(async function () {
  // (c) no stories
  {
    const m = win({});
    let threw = null, api = null;
    try { api = m.w.CPL_STORY_HERO.mount(mountOpts({ stories: [] })); await api.ready; } catch (e) { threw = e; }
    check("(c) ⭐ no stories: mount throws nothing", threw === null, String(threw));
    check("(c) ⭐ no stories: no <img>, no slide, Pause hidden", m.d.querySelectorAll("img").length === 0 && m.d.querySelectorAll(".sh-slide").length === 0 && m.d.getElementById("pb").hidden === true);
    check("(c) no stories: no timer runs", m.timers.length === 0 && api && api.state.failed === true);
    const f = win({});
    f.w.fetch = function () { return Promise.resolve({ ok: true, text: function () { return Promise.resolve("<html>no stories here</html>"); } }); };
    let t2 = null;
    try { await f.w.CPL_STORY_HERO.mount(mountOpts({})).ready; } catch (e) { t2 = e; }
    check("(c) a story page with no var S: no <img>, nothing thrown", t2 === null && f.d.querySelectorAll("img").length === 0);
  }
  // (d) two stories, the order given
  {
    const m = win({});
    const api = m.w.CPL_STORY_HERO.mount(mountOpts({ stories: TWO.slice() }));
    await api.ready;
    const keys = Array.from(m.d.querySelectorAll(".sh-slide")).map((s) => s.getAttribute("data-story"));
    check("(d) ⭐ the slides keep the order given (never sorted: zed before amy)", JSON.stringify(keys) === '["zed","amy"]', JSON.stringify(keys));
    const on = () => Array.from(m.d.querySelectorAll(".sh-slide")).map((s) => (s.classList.contains("on") ? 1 : 0)).join("");
    check("(d) ⭐ the first story shows first, with its words", on() === "10" && m.d.getElementById("nm").textContent === "Zed" && m.d.getElementById("cp").textContent === "12 units of CPL at Alpha College" && m.d.getElementById("hd").textContent === "First in the manager.");
    check("(d) one timer at the shared 7-second pace, and Pause shows", m.timers.length === 1 && m.timers[0].ms === 7000 && m.d.getElementById("pb").hidden === false);
    m.timers[0].fn();
    check("(d) ⭐ the timer advances to the second story", on() === "01" && m.d.getElementById("nm").textContent === "Amy" && m.d.getElementById("cp").textContent === "Beta College");
    m.timers[0].fn();
    check("(d) and wraps to the first", on() === "10" && api.state.i === 0);
    check("(d) the photos are decorative and read from the story view's folder", Array.from(m.d.querySelectorAll("img")).every((i) => i.getAttribute("alt") === "") && m.d.querySelector("img").getAttribute("src") === "s/photos/z.jpg");
    // Shuffle guard across reads: the same list twice gives the same order.
    const again = win({});
    await again.w.CPL_STORY_HERO.mount(mountOpts({ stories: TWO.slice() })).ready;
    check("(d) the order is the same on every load", Array.from(again.d.querySelectorAll(".sh-slide")).map((s) => s.getAttribute("data-story")).join() === keys.join());
    // The read path: parse keeps the story view's order and drops the closing call-to-action card.
    const parsed = m.w.CPL_STORY_HERO.parse('<script>\nvar S=' + JSON.stringify(TWO.concat([{ k: "cta", photo: "photos/x_cta.jpg" }])) + ";\n</script>");
    check("(d) parse keeps the story view's order and drops the call-to-action card", parsed && parsed.map((p) => p.k).join() === "zed,amy");
  }
  // (e) reduced motion
  {
    const m = win({ still: true });
    const api = m.w.CPL_STORY_HERO.mount(mountOpts({ stories: TWO.slice() }));
    await api.ready;
    check("(e) ⭐ reduced motion: one photo showing, no timer, Pause hidden",
      m.timers.length === 0 && api.state.live === false && m.d.querySelectorAll(".sh-slide.on").length === 1 && m.d.getElementById("pb").hidden === true);
    api.play();
    check("(e) reduced motion: play() starts no timer", m.timers.length === 0);
  }

  // (f) the college logo
  {
    const m = win({});
    const LOGO = [Object.assign({}, TWO[0], { logo: "logos/alpha-college.png" }), TWO[1]];
    const api = m.w.CPL_STORY_HERO.mount(mountOpts({ stories: LOGO }));
    await api.ready;
    const logos = () => m.d.querySelectorAll("img.sh-logo");
    const hd = m.d.getElementById("hd"), first = logos()[0];
    check("(f) ⭐ a story with a logo renders one logo <img> just after the headline, the college in its alt",
      logos().length === 1 && hd.nextElementSibling === first && first.getAttribute("alt") === "Alpha College logo" &&
      first.getAttribute("src") === "s/logos/alpha-college.png", first && first.outerHTML);
    api.show(1);
    check("(f) ⭐ advancing to a story without a logo removes it and leaves no wrapper",
      logos().length === 0 && hd.nextElementSibling === null, m.d.body.innerHTML.slice(-200));
    api.show(0); api.show(0);
    check("(f) returning to the story draws one logo again, never two", logos().length === 1);
    logos()[0].dispatchEvent(new m.w.Event("error"));
    check("(f) ⭐ a logo that fails to load removes itself", logos().length === 0);
    const m2 = win({});
    const api2 = m2.w.CPL_STORY_HERO.mount(mountOpts({ stories: TWO.slice() }));
    await api2.ready;
    check("(f) a story without a logo renders no logo and no empty wrapper",
      m2.d.querySelectorAll("img.sh-logo").length === 0 && m2.d.getElementById("hd").nextElementSibling === null);
  }
  // (f) each page resolves the logo from its own location
  {
    const want = "https://x.test/library/my-cpl-story/logos/a.png";
    const dirOf = (f, re) => { const mm = read(f).match(re); return mm ? mm[1] : null; };
    [["funding-model/index.html", dirOf("funding-model/story_hero.js", /DIR = "([^"]+)"/)],
      ["library/index.html", dirOf("library/public_library.js", /dir: "([^"]+)", photo: "#lib-hero"/)],
      ["library/adopt/index.html", dirOf("library/adopt/adopt.js", /dir: "([^"]+)", photo: "#ad-hero-slides"/)],
      ["index.html", dirOf("library.js", /var STORY_DIR = "([^"]+)"/)]].forEach(function (p) {
      const got = p[1] && new URL(p[1] + "logos/a.png", "https://x.test/" + p[0]).href;
      check("(f) ⭐ " + p[0] + " resolves a logo to library/my-cpl-story/logos/", got === want, got);
    });
    ["library/index.html", "library/adopt/index.html"].forEach(function (f) {
      const h = read(f);
      check("(f) " + f + " styles the logo and holds its plate in Light, in Dark and on the blue header",
        /\.sh-logo\s*\{[^}]*height:\s*clamp\(/.test(h) && /object-fit: contain/.test(h) && (h.match(/--logo-plate:/g) || []).length === 3 && /\.hero\.cpl-band \{[^}]*--logo-plate: var\(--on-band\)/.test(h));
    });
    const fj = read("funding-model/story_hero.js");
    check("(f) the funding hero styles the logo and holds its plate in Light, in Dark and on the blue header",
      /\.fh-sig \.sh-logo\{[^}]*height:clamp\(/.test(fj) && (fj.match(/--fh-plate:/g) || []).length === 3 && /cpl-band\{[^}]*--fh-plate:#FFFFFF/.test(fj));
  }

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "  — " + r[2])));
  console.log("story_hero_shared.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})();
