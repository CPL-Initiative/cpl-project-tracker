/* The way into SkyView: the menu link in COBI.
 *
 * Its button sat on the Common Course Reference tab (Sam, 2026-08-24) until that tab retired into the Courses List
 * (2026-12-23); the side menu's link is the door now.
 *
 * The failure mode this guards is not "the link is missing" — it is the link
 * pointing at something that is not deployed. The self-contained SkyView build
 * (prototype/ccr_atlas_v1.built.html) is 9.9 MB and GITIGNORED, so a link to it
 * 404s on the live site while working perfectly on the machine that built it.
 * The served entry point prototype/skyview.html exists precisely so the link
 * has a real target, and it must stay committed.
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.dirname(__dirname);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0;
const ok = (name, cond) => { assert.ok(cond, name); n++; };

for (const f of ["index.html", "CPL_Dashboard.html"]) {
  const a = (read(f).match(/<a [^>]*data-nav-link="skyview"[^>]*>[^<]*<\/a>/) || [""])[0];
  ok(`${f}: the menu links SkyView, in words`, />SkyView<\/a>$/.test(a));
  ok(`${f}: it points at the SERVED page, not the gitignored build`, /href="prototype\/skyview\.html"/.test(a));
  ok(`${f}: it opens in a new tab, safely`, /target="_blank"/.test(a) && /rel="noopener"/.test(a));
}

// The target must actually be committed, or the link is a 404 on the live site.
ok("prototype/skyview.html is committed", fs.existsSync(path.join(ROOT, "prototype/skyview.html")));
const sv = read("prototype/skyview.html");
ok("it fetches its payloads rather than inlining them (so it stays committable)",
  /fetch\(/.test(sv) && /ccr_universe\.json/.test(sv) && /ccr_universe_members\.json/.test(sv));
ok("it is small enough to commit", Buffer.byteLength(sv) < 1_500_000);
ok("it opens straight on the graph", /__ccrUniverse\(\)/.test(sv));
// A blank canvas and a corpus with nothing in it look identical; only one is a bug.
ok("a failed load reports itself rather than rendering an empty page",
  /could not load its data/i.test(sv));
ok("its payloads are committed too",
  fs.existsSync(path.join(ROOT, "prototype/ccr_universe.json")) &&
  fs.existsSync(path.join(ROOT, "prototype/ccr_universe_members.json")));

console.log(`  ${n} assertions passed`);
