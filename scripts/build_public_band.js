#!/usr/bin/env node
/* The public header's ground: the CO blue, the light from the corner and the seal, as the College Collections header draws them (Sam, 2026-12-27:
   "Let's make that a new standard for all of our public views", confirmed in session). The numbers live once, in commons_canonical_lists.js (RAYS,
   LIGHT, lightOver, SEAL, sealed); this writes library/public_band.css from them, and tests/public_band.test.js fails when the two differ.
   A public page links the file and puts class cpl-band on its header.   node scripts/build_public_band.js [--check] */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "library", "public_band.css");
// A clickable word on the band (Sam, 2026-12-27: "take off the underlines on the links and just rely on the blue to indicate clickable. will make things
// look cleaner"). The words here are white, so a link is told by its weight, and its underline comes back under the pointer and the keyboard. It covers a
// plain link (one with no class) and the student's name; a box, a chip or a button keeps its own look. The keyboard's ring is white: blue vanishes on blue.
const LINK = ":root .cpl-band.cpl-band :is(a:not([class]),.sh-name)", WORDS = ":root .cpl-band.cpl-band a:not([class]){color:var(--on-band);font-weight:600}\n" + LINK + "{text-decoration-line:none}\n" +
  LINK + ":is(:hover,:focus-visible){text-decoration-line:underline}\n:root .cpl-band.cpl-band :is(a,button,summary,input,select):focus-visible{outline-color:var(--on-band)}\n";
// Where a line of words crosses the light on the band's floor, the header also takes class cpl-band-words: a 38 percent shade of the band over that light,
// in the light's own shape, so white keeps 5.1 to 1 there and no box shows. At 1180px and under the light is at half strength and needs none. A header that
// sets its own position keeps it (:where).
const shade = (light) => { const p = need(/radial-gradient\(ellipse ([\d.]+)% ([\d.]+)px at ([^,]+),/.exec(light), "the light on the band's floor (LIGHT.band.land)", CODE), W = ":root .cpl-band.cpl-band-words";
  return "@media screen and (min-width:1181px){:where(.cpl-band-words){position:relative}\n" + W + "{isolation:isolate}\n" + W + "::before{content:\"\";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse " +
    (+p[1] + 3) + "% " + (+p[2] + 6) + "px at " + p[3] + ",color-mix(in srgb,var(--band) 38%,transparent) 55%,transparent)}}\n"; };
// The masthead (Sam, 2026-12-31, on a picture of the Credential Catalog: "I prefer the blue masthead background we are using for cobi front page rather than
// the white masthead with the CPL Initiative logo...just looks simpler and less distracting"). A page puts cpl-band-mast on its <header class="cplh"> and
// cpl-band-below on the band under it. That band then reaches up behind the masthead by the masthead's height (--band-mast) and draws the one ground there
// is, so the light falls from the window's own corner and no zoom can show a line between the two. The masthead's own flat blue lies under that ground; it
// shows only where a reader's larger text makes the masthead taller. A page that hides its masthead sets --band-mast to 0px on the band.
// The words take one line, and two where the page is under --band-wide: on a phone, or beside Ask Sierra's bar at its widest. A team member's header also
// holds Back to Team Library (library/piece_header.js), so it takes two lines sooner, and three under --band-slim, where that link has a line of its own.
// --band-two and --band-three say which: far below zero for fewer lines, far above it for more, so each clamp() under them gives one of its two ends.
const MAST = ":root .cpl-band-mast.cpl-band-mast", WORD = MAST + " .cplh-in :is(a,button,span,p):not(.cplh-panel *)", ACTS = MAST + " .cplh-in :is(a,button):not(.cplh-panel *)";
// The words act as COBI's do (Sam, 2026-12-27): white, no border, fill or underline at rest, the underline back under the pointer and at keyboard focus, and
// a gold line under what is on, as in COBI's menu. The keyboard's ring is drawn whole here: one drawn in a color the page does not have is no ring at all,
// as Back to Team Library had none on the Catalog. The list that opens from Resource Links stands on the page's own ground: no rule here reaches into it.
// In the brightest corner a small word needs a 38 percent shade; it follows the name, and at 1180px and under the light is at half strength and needs none.
const MASTHEAD = "@media screen{.cpl-band-mast,.cpl-band-below{--band-page:100vw;--band-wide:43.75rem;--band-slim:0rem;--band-two:calc((var(--band-wide) - var(--band-page))*999);" +
  "--band-three:calc((var(--band-slim) - var(--band-page))*999);--band-mast:calc(clamp(3.5rem,var(--band-two),4.75rem) + clamp(0rem,var(--band-three),1.75rem))}\n" +
  ":root:has(.cpl-band-mast .cplh-back) :is(.cpl-band-mast,.cpl-band-below){--band-wide:56.25rem;--band-slim:35rem}\n" +
  MAST + "{position:static;border:0;background:var(--band)}\n" +
  ":root .cpl-band.cpl-band-below{margin-top:calc(-1*var(--band-mast));border-top:var(--band-mast) solid transparent;background-origin:border-box}\n" +
  MAST + " .cplh-in{position:relative;z-index:50;box-sizing:border-box;min-height:var(--band-mast);padding-block:0;align-content:center;align-items:baseline;gap:2px 32px}\n" +
  MAST + " .cplh-end{min-width:clamp(0px,var(--band-two),100%);justify-content:space-between;gap:2px clamp(12px,24px - var(--band-two),24px)}\n" +
  MAST + " .cplh-back{min-width:clamp(0px,var(--band-three),100%)}\n" + WORD + "{color:var(--on-band)}\n" +
  ACTS + "{min-height:26px;padding:0;border:0;background:none;font-weight:600;text-decoration:none;text-underline-offset:.3em}\n" + ACTS + ":is(:hover,:focus-visible){text-decoration:underline}\n" +
  ACTS + ":is([aria-pressed=true],[aria-expanded=true]){text-decoration:underline 2px var(--band-gold)}\n" + ACTS + ":focus-visible{outline:2px solid var(--on-band);outline-offset:2px}\n" +
  MAST + " .cplh-theme{align-items:baseline;gap:18px}\n" + MAST + " .cplh-theme button{min-width:26px}\n" + MAST + " .cplh-in .cplh-name.cplh-name{display:inline-flex;align-items:center;position:relative;font-size:1.0625rem;font-weight:400}}\n" +
  "@media screen and (min-width:1181px){" + MAST + " .cplh-name::before{content:\"\";position:absolute;z-index:-1;inset:-15px auto -15px -90px;width:270px;pointer-events:none;background:radial-gradient(closest-side,color-mix(in srgb,var(--band) 38%,transparent) 45%,transparent)}}\n" +
  // Ask Sierra's bar (sierra/sidebar.js) stands beside the page from 1200px up and says how much of the window it takes.
  "@media screen and (min-width:1200px){.sbar-open :is(.cpl-band-mast,.cpl-band-below){--band-page:calc(100vw - var(--sierra-bar-w,420px))}}\n" +
  // A contrast theme paints every border, a transparent one too, and draws no light: there the band stays under the masthead.
  "@media screen and (forced-colors:active){.cpl-band-below{--band-mast:0px}}\n";
// Where each value lives. One that is missing stops the build by name, so a change in the source explains itself; no color is written here.
const CODE = "commons_canonical_lists.js", TOKENS = "CPL_Dashboard.html", read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const need = (v, name, file) => { if (v === undefined || v === null || v === "") throw new Error("the public header needs " + name + ", which is missing from " + file + "; library/public_band.css was left as it was"); return v; };
const color = (text, name, file) => need((new RegExp("(?:^|[^\\w-])" + name + ":\\s*(#[0-9A-F]{6})\\b", "i").exec(text) || [])[1], name, file);
function css(from) {
  const src = Object.assign({ band: null, code: null, page: null }, from), K = src.band || require("../" + CODE), code = src.code || read(CODE), page = src.page || read(TOKENS), DARK = ':root[data-theme="dark"] {';
  ["RAYS", "LIGHT", "lightOver", "SEAL", "sealed"].forEach((k) => need(K[k], k, CODE));
  need(K.LIGHT.band, "LIGHT.band", CODE); ["file", "wide", "phone"].forEach((k) => need(K.SEAL[k], "SEAL." + k, CODE));
  const f = [K.sealed(1, K.SEAL.wide), K.sealed(0.5, K.SEAL.wide), K.sealed(0.5, K.SEAL.phone)], dark = page.slice(need(page.includes(DARK) || null, "the dark theme (" + DARK + ")", TOKENS) && page.indexOf(DARK));
  // The blue and the words on it are the page's own pair; the gold is the My CPL Story mark's on a dark ground.
  const blue = color(page, "--seal-blue", TOKENS), words = color(page, "--on-seal-blue", TOKENS), gold = color(dark, "--lib-sig-mark", TOKENS), beam = color(code, "--cmn-beam", CODE), deep = color(code, "--cmn-beam-deep", CODE);
  const own = (x) => x.replace(/url\(/g, "url(../").replace(/--cmn-beam-deep/g, "--band-deep").replace(/--cmn-beam/g, "--band-beam").replace(/--on-seal-blue/g, "--on-band").replace(/--seal-blue/g, "--band");
  return "/* Written by scripts/build_public_band.js from commons_canonical_lists.js. Do not edit here. On paper a header keeps its own ground. */\n@media screen{\n" +
    ".cpl-band-mast,.cpl-band{--band:" + blue + ";--band-beam:" + beam + ";--band-deep:" + deep + ";--on-band:" + words + ";--band-gold:" + gold + ";}\n:root .cpl-band.cpl-band{color:var(--on-band);background-color:var(--band);" + own(f[0]) + "}\n" + WORDS + "}\n" + shade(f[0]) +
    "@media screen and (max-width:1180px){:root .cpl-band.cpl-band{" + own(f[1]) + "}}\n@media screen and (max-width:560px){:root .cpl-band.cpl-band{" + own(f[2]) + "}}\n" + MASTHEAD;
}
module.exports = { css, OUT };
if (require.main === module) { const now = css(); if (process.argv.includes("--check")) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, "utf8") === now; console.log(ok ? "public band ok" : "public band is behind commons_canonical_lists.js: run node scripts/build_public_band.js"); process.exit(ok ? 0 : 1); } fs.writeFileSync(OUT, now); console.log("wrote", now.length); }
