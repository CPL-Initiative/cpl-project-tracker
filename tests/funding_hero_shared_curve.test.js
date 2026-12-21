// The funding hero on the shared curve (S849, the my-cpl-stories lane's NEXT after #5192). Sam, 2026-12-21: "the
// preview view should always be delivered in the prod views", and the funding hero was the model this once. The curve
// the story hugs (curve, narrowest, shapeFloat) and the phone band's framing (BAND_Y, David's band) live once, in
// library/story_hero.js; funding-model/story_hero.js keeps only its cards' rules (beside or under the cards, the hero
// growing to clear them) and calls the shared curve.
//
// What fails without the change:
//   F1  the funding page keeps its own copy of the ellipse or of BAND_Y, so a change to the preview's curve or band
//       framing would not reach it.
//   F2  the shared curve draws a different shape from the one the funding page drew before the move (the arithmetic
//       is pinned against an inline copy of the S844 formula).
//   F3  the preview's Hero header (header()) and the live slides (slides()) do not carry David's --by, so the
//       preview's phone band frames him lower than the funding page does.
//
// Run: node tests/funding_hero_shared_curve.test.js
"use strict";
const fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const SHARED = read("library/story_hero.js"), FUND = read("funding-model/story_hero.js");
let pass = 0, fail = 0;
function check(name, ok, why) { if (ok) pass++; else { fail++; console.log("FAIL  " + name + (why ? "  — " + why : "")); } }

// F1: one copy.
check("F1: the funding hero holds no ellipse of its own", !/pr\.width \* 0\.67|Math\.sqrt\(1 - d \* d\)/.test(FUND));
check("F1: the funding hero holds no BAND_Y of its own", !/var BAND_Y\s*=/.test(FUND) && !/vars:\s*function/.test(FUND));
check("F1: ⭐ the funding hero calls the shared curve", /SH\.curve\(/.test(FUND) && /SH\.narrowest\(/.test(FUND) && /SH\.shapeFloat\(/.test(FUND));
check("F1: exactly one BAND_Y, in the shared file", (SHARED.match(/var BAND_Y\s*=/g) || []).length === 1);

// Load the shared file in a DOM.
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { runScripts: "outside-only" });
dom.window.eval(SHARED);
const SH = dom.window.CPL_STORY_HERO;
check("the shared file exports curve, narrowest, shapeFloat and band", SH && ["curve", "narrowest", "shapeFloat", "band"].every((k) => typeof SH[k] === "function"));

// F2: the S844 formula, inline, against the shared curve, with and without the mark.
function s844(pr, mr, gap, top, h) {
  const cx = pr.left + pr.width * 0.75, rx = pr.width * 0.67, cy = pr.top + pr.height / 2, ry = pr.height * 0.6;
  const edge = (y) => { let d = Math.min(1, Math.abs(y - cy) / ry), x = cx - rx * Math.sqrt(1 - d * d) - gap; if (mr && mr.width && y >= mr.top - 8 && y <= mr.bottom) x = Math.min(x, mr.left - 16); return x; };
  let minx = cx, y, pts = [];
  for (y = top; y <= top + h; y += 4) minx = Math.min(minx, edge(y));
  const w = Math.max(0, cx - minx);
  for (y = 0; y <= h; y += 4) pts.push(Math.max(0, edge(top + y) - minx).toFixed(1) + "px " + y + "px");
  pts.push(w.toFixed(1) + "px " + h.toFixed(1) + "px", w.toFixed(1) + "px 0px");
  return { w: w.toFixed(1), shape: pts.join(",") };
}
const cases = [
  [{ left: 760, top: 80, width: 606, height: 383 }, null, 36, 300, 147],
  [{ left: 900, top: 80, width: 700, height: 453 }, { left: 1040, top: 470, width: 280, bottom: 540 }, 36, 340, 151],
  [{ left: 1100, top: 64, width: 900, height: 509 }, { left: 1280, top: 520, width: 280, bottom: 600 }, 36, 380, 153]
];
cases.forEach(([pr, mr, gap, top, h], i) => {
  const want = s844(pr, mr, gap, top, h), f = dom.window.document.createElement("span");
  const edge = SH.curve(pr, mr, gap), w = SH.shapeFloat(f, edge, top, h, SH.narrowest(edge, top, h));
  check("F2: ⭐ case " + (i + 1) + ": the shared curve draws the funding hero's S844 shape", f.getAttribute("data-shape") === want.shape && w.toFixed(1) === want.w, w.toFixed(1) + " vs " + want.w);
});

// F3: David's band on both shared surfaces.
const david = { k: "david", name: "David", photo: "david.jpg" };
check("F3: band() gives David --by:80%, and nobody else", SH.band(david).join() === "--by:80%" && SH.band({ k: "valencia" }).length === 0);
check("F3: ⭐ the live slides carry David's --by", /data-story="david" style="[^"]*--by:80%/.test(SH.slides([david], { dir: "", slide: "s", on: "on" })));
check("F3: ⭐ the preview's Hero header carries David's --by", /class="shh-slide[^"]*" style="[^"]*--by:80%/.test(SH.header(david, { dir: "" })));

console.log("funding_hero_shared_curve.test.js: " + pass + "/" + (pass + fail) + " checks passed");
process.exit(fail ? 1 : 0);
