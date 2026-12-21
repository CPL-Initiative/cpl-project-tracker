// The story against the curve, shared by every story hero (Sam, S848, 2026-12-21, with a screenshot of the funding
// hero: "here's a screenshot of how the hero story should wrap against the pic", then "my bad for not starting with the
// library version and then publishing it out to all views"). hug() lives in library/story_hero.js; the Library is the
// first page to pass mount() o.hug.
//
// What fails without the change:
//   H1  the story ends every line at one straight edge: in Chromium (S848) the gap to the curve ran from 7px at the
//       name to 122px at the logo; with the hug each line holds 35 to 40px off it (HUG_PAD, the funding hero's gap) at 950, 1100, 1366, 1600 and 2000px.
//   H2  the story's box does not reach the photo's center, so the float has no room to shape the lines.
//   H3  the story keeps the float on a stacked page (the photo above it), or where there is no layout.
//   H4  a line beside the My CPL Story mark runs into it.
//   H5  the hug does not rerun on a story change, a logo load, a resize or a font load, or the Library does not ask
//       mount() for it.
// jsdom has no layout and no shape-outside, so the rectangles are stubbed and the polygon is read from data-shape.
//
// Run: node tests/library_hero_hug.test.js
"use strict";
const fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom");
const SRC = fs.readFileSync(path.join(__dirname, "..", "library", "story_hero.js"), "utf8");
const LIB = fs.readFileSync(path.join(__dirname, "..", "library", "public_library.js"), "utf8");
let pass = 0, fail = 0;
function check(name, ok, why) { if (ok) pass++; else { fail++; console.log("FAIL  " + name + (why ? "  — " + why : "")); } }

function page(rects) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><section class="hero">' +
    '<div class="hero-visual"><div class="hero-slides" id="lib-hero"></div><span id="lib-hero-mark"><span class="hero-mark"></span></span></div>' +
    '<div class="hero-sig" id="lib-sig"><p class="nm">Valencia</p><p class="cap">12 units</p><p class="hd">Quote</p></div>' +
    '</section></body></html>', { runScripts: "outside-only" });
  const w = dom.window, d = w.document;
  const box = (r) => Object.assign({ x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON() {} }, r);
  const at = { "section.hero": rects.sec, "#lib-hero": rects.photo, "#lib-sig": rects.sig, "#lib-hero-mark .hero-mark": rects.mark };
  Object.keys(at).forEach(function (sel) { const el = d.querySelector(sel); el.getBoundingClientRect = function () { return box(at[sel]); }; });
  w.eval(SRC);
  const SH = w.CPL_STORY_HERO;
  if (SH && SH.hug) SH.hug({ hero: "section.hero", sig: "#lib-sig", photo: "#lib-hero", mark: "#lib-hero-mark .hero-mark" });  // absent before: the checks fail
  return d;
}
const photo = { left: 928, top: 77, width: 672, height: 480 };
const cx = photo.left + photo.width * 0.75, rx = photo.width * 0.67, cy = photo.top + photo.height / 2, ry = photo.height * 0.6;
const curve = (y) => cx - rx * Math.sqrt(1 - Math.min(1, Math.abs(y - cy) / ry) ** 2);
const sig = { left: 0, top: 350, width: 990, height: 170 };
const GAP = 36;  // HUG_PAD, the funding hero's GAP (Sam: "Match funding on all")
const far = { left: 0, top: 0, width: 0, height: 0 };

{
  const d = page({ sec: { left: 0, top: 77, width: 1600, height: 480 }, photo, sig, mark: far });
  const s = d.getElementById("lib-sig"), f = s.querySelector(".sh-hugf");
  const shape = f && f.getAttribute("data-shape"), pts = (shape || "").split(",").map((p) => p.trim().split(/\s+/).map(parseFloat));
  const w = parseFloat(f && f.style.width), minx = cx - w;
  const body = pts.slice(0, -2), off = body.map(([x, y]) => Math.abs(minx + x - (curve(sig.top + y) - GAP)));
  check("H1: ⭐ each point of the float's shape holds the line 36px short of the photo's curve", !!shape && body.length > 30 && Math.max(...off) < 0.2,
    "worst " + (off.length ? Math.max(...off).toFixed(2) : "no shape"));
  check("H1: the shape is the story's full height and the float sits first, floated right",
    pts.length > 2 && pts[pts.length - 2][1] === sig.height && s.firstChild === f && /float:right/.test(d.getElementById("sh-hug-css").textContent));
  check("H2: ⭐ the story's box runs from the hero's left to the photo's center",
    s.classList.contains("sh-hugging") && Math.abs(parseFloat(s.style.width) - cx) < 0.01 && Math.abs(parseFloat(s.style.marginRight) - (sig.left + sig.width - cx)) < 0.01);
  check("H2: in the hug the story is a block (a float has no effect in a grid) and the logo an inline block",
    /\.sh-hugging\{display:block!important/.test(d.getElementById("sh-hug-css").textContent) &&
    /\.sh-hugging>\.sh-logo\{display:inline-block!important/.test(d.getElementById("sh-hug-css").textContent));
}
{
  const d = page({ sec: { left: 0, top: 0, width: 760, height: 900 }, photo: { left: 0, top: 330, width: 760, height: 240 }, sig: { left: 0, top: 580, width: 760, height: 160 }, mark: far });
  const s = d.getElementById("lib-sig"), f = s.querySelector(".sh-hugf");
  check("H3: ⭐ stacked, the story keeps no float and no hug", !s.classList.contains("sh-hugging") && !f.getAttribute("data-shape") && !s.getAttribute("style"));
  const z = page({ sec: far, photo: far, sig: far, mark: far }).getElementById("lib-sig");
  check("H3: with no layout the story keeps its straight edge", !z.classList.contains("sh-hugging"));
}
{
  const mark = { left: 1000, top: 480, width: 260, height: 80 };
  const d = page({ sec: { left: 0, top: 77, width: 1600, height: 480 }, photo, sig, mark });
  const f = d.querySelector(".sh-hugf"), w = parseFloat(f.style.width), minx = cx - w;
  const pts = (f.getAttribute("data-shape") || "").split(",").slice(0, -2).map((p) => p.trim().split(/\s+/).map(parseFloat));
  const inBand = pts.filter(([, y]) => sig.top + y >= mark.top - 8 && sig.top + y <= mark.top + mark.height);
  check("H4: ⭐ a line beside the mark ends 16px short of it", inBand.length > 0 && inBand.every(([x]) => minx + x <= mark.left - 16 + 0.1));
}
check("H5: ⭐ mount() reruns the hug on each story and when its logo loads",
  /if \(hugged\) \{ hugged\(\); if \(img && !img\.complete\) img\.addEventListener\("load", hugged\); \}/.test(SRC));
check("H5: a resize, the fonts and the hero's own size (Ask Sierra opening) rerun it on the next frame",
  /addEventListener\("resize", later\)/.test(SRC) && /fonts\.ready\.then\(later\)/.test(SRC) && /ResizeObserver\(later\)\.observe\(hero\)/.test(SRC) &&
  /if \(hugged\) hugWatch\(hugged, el\(o\.hug\.hero\)\)/.test(SRC));
check("H6: ⭐ the Library's photo has no ring and no left-edge wash, as the funding hero (Sam: \"Match funding on all\")",
  !/hero-visual::before|hero-visual::after|var\(--ring\)|var\(--wash/.test(fs.readFileSync(path.join(__dirname, "..", "library", "index.html"), "utf8")));
check("H5: ⭐ the Library asks mount() for the hug, with its hero, story and mark",
  /hug: \{ hero: "section\.hero", sig: "#lib-sig", mark: "#lib-hero-mark \.hero-mark" \}/.test(LIB));
console.log(pass + "/" + (pass + fail) + " checks passed");
process.exit(fail ? 1 : 0);
