// The veteran map's controls are blue words (S435's UI pass).
//
// First Light's Controls rule (Sam, 2026-10-09): a control that acts is a cobalt
// word with no border and no fill; a toggle in a set marks its pick with weight
// and aria-pressed, never color alone. The map's Zoom in, Zoom out, Reset and
// region buttons were pills with a seal-blue fill on the pick until this pass.
// Since 2026-12-27 a word rests with no line (Sam: "take off the underlines on
// the links and just rely on the blue to indicate clickable"); the line returns
// under the pointer and at keyboard focus, and the pick keeps its own.
//
// A pill still works and still passes AA, so nothing errors when a border or
// fill comes back. jsdom has no layout, so this reads the built page's CSS;
// `npm run a11y veteran-map` measures the painted targets.
//
// Run from repo root: `npm test` (or `node tests/veteran_map_controls_words.test.js`).
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "veteran-sprint-map", "ca_cpl_map_selfcontained.html"), "utf8");
const css = (html.match(/<style>([\s\S]*?)<\/style>/g) || []).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); }

function rule(sel) {
  const re = new RegExp("(^|\\})\\s*" + sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{([^}]*)\\}", "g");
  let m, body = "";
  while ((m = re.exec(css))) body += m[2];
  return body;
}

const b = rule(".btn");
check(".btn has a base rule", b.length > 0, "no rule found");
check(".btn draws no border", /border:\s*(0|none)\s*;/.test(b) && !/border:\s*1px/.test(b), b.trim());
check(".btn paints no fill", /background:\s*(none|transparent)\s*;/.test(b), b.trim());
check(".btn is a cobalt word", /color:\s*var\(--link-text\)/.test(b), b.trim());
check(".btn rests with no line", /text-decoration:\s*none/.test(b), b.trim());
const back = /:is\(([^{}]*)\):is\(:hover,:focus-visible\)\{text-decoration-line:underline\}/.exec(css);
check("a link, .btn and .linkbtn take the line back under the pointer and at keyboard focus",
  back && ["a:not(.cta,.skip)", ".btn", ".linkbtn"].join(",") === back[1], back ? back[1] : "no such rule");
check(".btn has no pill radius", !/border-radius/.test(b), b.trim());
const mh = /min-height:\s*(\d+)px/.exec(b);
// A public page's controls take the public header's 25px floor, never exactly 24: a 24px box
// measures 23.98 at 90% and 133% browser zoom (S641, tests/public_target_floor.test.js).
check(".btn keeps the 25px public target floor", mh && +mh[1] >= 25, mh ? mh[0] : "no min-height");
const lb = /min-height:\s*(\d+)px/.exec(rule(".linkbtn"));
check(".linkbtn keeps the 25px public target floor", lb && +lb[1] >= 25, lb ? lb[0] : "no min-height");
// The directory's "CPL page" link painted 21px tall beside its 44px row (S650 UI pass): it fills the row now.
const da = rule(".dir a");
const dm = /min-height:\s*(\d+)px/.exec(da);
check(".dir a (the CPL page link) fills its 44px row", dm && +dm[1] >= 44 && /display:\s*inline-flex/.test(da), da.trim());
const on = rule('.btn[aria-pressed="true"]');
check("the pick is marked by weight and by a line under it", /font-weight:\s*700/.test(on) && /text-decoration:\s*underline/.test(on), on.trim());
check("the pick paints no fill", !/background/.test(on), on.trim());
const gap = /gap:\s*\d+px\s+(\d+)px/.exec(rule(".group"));
check(".group spaces its words 18px apart", gap && +gap[1] >= 18, gap ? gap[0] : rule(".group").trim());

let failed = 0;
for (const r of results) {
  if (!r.ok) failed++;
  console.log((r.ok ? "  ok   " : "  FAIL ") + r.name + (r.ok ? "" : "  -- " + r.detail));
}
console.log(`\nveteran_map_controls_words: ${results.length - failed}/${results.length} passed`);
if (failed) process.exit(1);
