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
function css() {
  const s = fs.readFileSync(path.join(ROOT, "commons_canonical_lists.js"), "utf8"), from = s.indexOf("  var RAYS = "), to = s.indexOf("  function ensureCss() {", from);
  const f = new Function(s.slice(from, to) + "\nreturn [sealed(1, SEAL.wide), sealed(0.5, SEAL.wide), sealed(0.5, SEAL.phone)];")();
  const beam = /--cmn-beam:(#[0-9A-F]{6});--cmn-beam-deep:(#[0-9A-F]{6})/i.exec(s), page = fs.readFileSync(path.join(ROOT, "CPL_Dashboard.html"), "utf8"), blue = /--seal-blue: (#[0-9A-F]{6})/i.exec(page)[1];
  const own = (x) => x.replace(/url\(/g, "url(../").replace(/--cmn-beam-deep/g, "--band-deep").replace(/--cmn-beam/g, "--band-beam").replace(/--on-seal-blue/g, "--on-band").replace(/--seal-blue/g, "--band");
  return "/* Written by scripts/build_public_band.js from commons_canonical_lists.js. Do not edit here. On paper a header keeps its own ground. */\n@media screen{\n" +
    ".cpl-band{--band:" + blue + ";--band-beam:" + beam[1] + ";--band-deep:" + beam[2] + ";--on-band:#FFFFFF;--band-gold:#F2B527;}\n:root .cpl-band.cpl-band{color:var(--on-band);background-color:var(--band);" + own(f[0]) + "}\n" + WORDS + "}\n" +
    "@media screen and (max-width:1180px){:root .cpl-band.cpl-band{" + own(f[1]) + "}}\n@media screen and (max-width:560px){:root .cpl-band.cpl-band{" + own(f[2]) + "}}\n";
}
module.exports = { css, OUT };
if (require.main === module) { const now = css(); if (process.argv.includes("--check")) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, "utf8") === now; console.log(ok ? "public band ok" : "public band is behind commons_canonical_lists.js: run node scripts/build_public_band.js"); process.exit(ok ? 0 : 1); } fs.writeFileSync(OUT, now); console.log("wrote", now.length); }
