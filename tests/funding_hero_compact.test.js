// The funding page's hero, shorter, with the story on the photo's curve (S844; Sam, 2026-12-19, on the mock
// https://claude.ai/artifact/FM8PXBoPgefCU2GjaatQjM: "let's roll with that").
//
// What fails without the change:
//   C1  the hero's height leaves the pre-S844 clamp Sam restored (S847, after the shorter one cropped the photo).
//   C2  the six cards leave two rows of three, or their row grows past about 640px, above the phone; or a phone
//       loses today's two-across layout.
//   C3  the story sits in the grid again, not at the hero's foot 24px up, or hug() is not run when the story changes.
//   C4  a line of the story reaches closer than 36px to the photo's curve: hug() is run over measured boxes (jsdom
//       has no layout, so the boxes are stubbed) and the float's shape is checked against the ellipse at every row.
//   C5  the story rises into the cards when it sits under them: the hero grows to clear them by 14px.
//   C6  a phone (760px and under) keeps today's stack: hug() takes its class and styles away.
//   C7  the live cards unhide after the story is laid out (COBIx on #5137): hug() runs again and clears them.
//   C8  beside the cards the story sits on the update line, or wraps into a column a few words wide (S847).
//
// Run: node tests/funding_hero_compact.test.js
"use strict";
const fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom");
let pass = 0, fail = 0;
function check(name, ok, why) { if (ok) pass++; else { fail++; console.log("FAIL  " + name + (why ? "  — " + why : "")); } }
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const HERO = read("funding-model/story_hero.js"), SHARED = read("library/story_hero.js");

check("C1: the hero keeps its height from before S844 (Sam, S847: \"the height needs to go back to what it was before the change\")",
  /min-height:clamp\(380px,30vw,520px\)/.test(HERO) && HERO.indexOf("clamp(270px,16.2vw,330px)") === -1);
check("C8: beside the cards the story clears the update line above them, and a column narrower than 360px goes under the cards",
  /rg\.selectNodeContents\(up\)/.test(HERO) && /ur\.bottom \+ CLEAR - s2\.top/.test(HERO) && /minx - from < 360/.test(HERO));
check("C2: above the phone, three cards across in a row capped at 40rem",
  /@media \(min-width:761px\)\{\.masthead\.fh-hero \.sv-cards:not\(\[hidden\]\)\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\);gap:6px;max-width:40rem\}/.test(HERO) &&
  /\.masthead\.fh-hero \.sv-cardw:first-child\{grid-column:auto\}/.test(HERO));
check("C2: a phone keeps two across with the first card spanning, as before",
  /"\.masthead\.fh-hero \.sv-cards:not\(\[hidden\]\)\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(HERO) && /"\.masthead\.fh-hero \.sv-cardw:first-child\{grid-column:1 \/ -1\}"/.test(HERO));
check("C3: hugged, the story leaves the grid for the hero's foot, 24px up", /\.fh-hero\.fh-hug \.fh-sig\{position:absolute;grid-area:auto;bottom:24px;/.test(HERO));
check("C3: the shared hero tells the page when the story changes, and the page reshapes it",
  /if \(o\.shown\) o\.shown\(p, n\)/.test(SHARED) && /shown: function \(\) \{ hug\(\); \}/.test(HERO));

// A page with the hero's frame, its boxes stubbed. W x H is the masthead's head; the photo is the right 42%.
function page(o) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><section class="masthead"><div class="wrap head">' +
    '<div class="mh-text"><h1>Funding</h1><p class="mh-update">Note</p><div class="sv-cards" id="svCards"></div></div></div></section></body></html>',
    { runScripts: "outside-only", url: "https://example.org/funding-model/" });
  const w = dom.window, d = w.document;
  w.matchMedia = (q) => ({ matches: /max-width:760px/.test(q) ? o.W <= 760 : /reduce/.test(q) ? true : false, addEventListener() {} });
  w.fetch = () => Promise.resolve({ ok: false, text: () => Promise.resolve("") });
  w.eval(SHARED);
  w.eval(HERO);
  return { w, d };
}
function rect(l, t, wd, ht) { return { left: l, top: t, width: wd, height: ht, right: l + wd, bottom: t + ht, x: l, y: t }; }
function stub(w, d, o) {
  const head = d.querySelector(".head"), ph = d.querySelector(".fh-photo"), sig = d.querySelector(".fh-sig"), cards = d.querySelector(".sv-cards");
  const text = d.querySelector(".mh-text"), mark = d.querySelector(".fh-mark");
  const H = () => Math.max(o.H, parseFloat(head.style.minHeight) || 0);
  const box = new Map([
    [head, () => rect(0, 0, o.W, H())], [ph, () => rect(o.W * 0.58, 0, o.W * 0.42, H())], [text, () => rect(0, 0, o.W * 0.58, H())],
    [cards, () => rect(40, 120, 640, 130)], [mark, () => rect(o.W * 0.66, H() - 60, 280, 85)],
    // The story is SH px tall and 24px over the foot; its width is whatever hug() set.
    [sig, () => { const wd = parseFloat(sig.style.width) || 400, r = parseFloat(sig.style.right) || 0; return rect(o.W - r - wd, H() - 24 - o.SH, wd, o.SH); }]
  ]);
  w.Element.prototype.getBoundingClientRect = function () { const f = box.get(this); return f ? f() : rect(0, 0, 0, 0); };
  d.createRange = () => ({ selectNodeContents() {}, getBoundingClientRect: () => rect(o.textLeft || 0, 0, 10, 10) });
  return { head, ph, sig };
}
(async function () {
  // Wide: the story fits beside the cards.
  {
    const o = { W: 1900, H: 330, SH: 180, textLeft: 1000 };
    const { w, d } = page(o);
    check("the page script loaded", !!w.CPL_FUNDING_HERO && typeof w.CPL_FUNDING_HERO.hug === "function");
    // The frame as frame() draws it (frame() runs once the stories are read; here the boxes are what matter).
    d.querySelector(".head").insertAdjacentHTML("beforeend", '<div class="fh-photo"><span class="fh-markwrap"><span class="fh-mark"></span></span></div>' +
      '<div class="fh-sig"><span class="fh-hugf"></span><p class="nm">Nadine</p></div>');
    d.querySelector("section.masthead").classList.add("fh-hero");
    const { head, ph, sig } = stub(w, d, o);
    w.CPL_FUNDING_HERO.hug();
    const sec = d.querySelector("section.masthead"), f = d.querySelector(".fh-hugf");
    const pr = ph.getBoundingClientRect(), cx = pr.left + pr.width * 0.75, rx = pr.width * 0.67, cy = pr.top + pr.height / 2, ry = pr.height * 0.6;
    check("C3: hugged above the phone, the story's right edge at the photo's center", sec.classList.contains("fh-hug") && Math.abs(parseFloat(sig.style.right) - (o.W - cx)) < 0.5, sig.style.right);
    const m = [null, f.getAttribute("data-shape")];
    // Since S849 the polygon is drawn by the shared curve (library/story_hero.js shapeFloat), which this page calls.
    check("C4: the float carries a polygon", !!m[1] && /shape-outside:polygon\(/.test(read("library/story_hero.js")) && /SH\.shapeFloat\(/.test(read("funding-model/story_hero.js")), f.outerHTML);
    if (m[1]) {
      const fw = parseFloat(f.style.width), sr = sig.getBoundingClientRect(), left = cx - fw;
      const pts = m[1].split(",").map((p) => p.trim().split(/\s+/).map(parseFloat)).slice(0, -2);
      const worst = pts.reduce((acc, [x, y]) => {
        const yy = sr.top + y, dd = Math.min(1, Math.abs(yy - cy) / ry), curve = cx - rx * Math.sqrt(1 - dd * dd);
        return Math.min(acc, curve - (left + x));
      }, Infinity);
      check("C4: ⭐ every row of the story stops at least 36px short of the photo's curve", worst >= 36 - 0.2, "closest " + worst.toFixed(1) + "px");
    }
    check("C5: beside the cards, the hero keeps its own height", !head.style.minHeight, head.style.minHeight);
  }
  // Under the cards: a narrow window where the story would rise out of the hero beside them; the hero grows to clear.
  {
    const o = { W: 1100, H: 300, SH: 150, textLeft: 20 };
    const { w, d } = page(o);
    d.querySelector(".head").insertAdjacentHTML("beforeend", '<div class="fh-photo"><span class="fh-markwrap"><span class="fh-mark"></span></span></div>' +
      '<div class="fh-sig"><span class="fh-hugf"></span><p class="nm">Nadine</p></div>');
    d.querySelector("section.masthead").classList.add("fh-hero");
    const { head, sig } = stub(w, d, o);
    w.CPL_FUNDING_HERO.hug();
    const top = sig.getBoundingClientRect().top;
    check("C5: ⭐ under the cards, the story clears them by 14px (the hero grows)", top >= 120 + 130 + 14 - 0.5 && !!head.style.minHeight, "top " + top + ", min-height " + head.style.minHeight);
  }
  // The live cards unhide after the story is laid out (COBIx on #5137): the story is laid out again and clears them.
  {
    const o = { W: 1100, H: 300, SH: 150, textLeft: 20 };
    const { w, d } = page(o);
    d.querySelector(".head").insertAdjacentHTML("beforeend", '<div class="fh-photo"><span class="fh-markwrap"><span class="fh-mark"></span></span></div>' +
      '<div class="fh-sig"><span class="fh-hugf"></span><p class="nm">Nadine</p></div>');
    d.querySelector("section.masthead").classList.add("fh-hero");
    const cards = d.querySelector(".sv-cards"); cards.hidden = true;
    const { head, sig } = stub(w, d, o);
    w.CPL_FUNDING_HERO.hug();
    const before = head.style.minHeight;
    cards.hidden = false;
    await new Promise((r) => setTimeout(r, 60));
    const top = sig.getBoundingClientRect().top;
    check("C7: ⭐ cards that unhide after the story is laid out are cleared too (the story is laid out again)",
      !before && !!head.style.minHeight && top >= 120 + 130 + 14 - 0.5, "before '" + before + "', after '" + head.style.minHeight + "', top " + top);
    cards.hidden = true;
    await new Promise((r) => setTimeout(r, 60));
    check("C7: hidden again, the cards leave no stale height", !head.style.minHeight || parseFloat(head.style.minHeight) <= o.H, head.style.minHeight);
  }
  // A phone: hug() takes its class and styles away and the stack stays.
  {
    const o = { W: 390, H: 400, SH: 200 };
    const { w, d } = page(o);
    d.querySelector(".head").insertAdjacentHTML("beforeend", '<div class="fh-photo"></div><div class="fh-sig"><span class="fh-hugf" style="width:9px"></span></div>');
    const sec = d.querySelector("section.masthead"); sec.classList.add("fh-hero", "fh-hug");
    const sig = d.querySelector(".fh-sig"); sig.style.right = "40px";
    stub(w, d, o);
    w.CPL_FUNDING_HERO.hug();
    check("C6: a phone keeps today's stack", !sec.classList.contains("fh-hug") && !sig.style.right && !d.querySelector(".fh-hugf").getAttribute("style"));
  }
  console.log("\n" + pass + "/" + (pass + fail) + " assertions passed");
  process.exit(fail ? 1 : 0);
})();
