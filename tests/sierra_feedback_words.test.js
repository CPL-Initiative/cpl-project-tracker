// Sierra's public page — Copy, Helpful and Not helpful are blue words (S434).
//
// First Light's Controls rule (Sam, 2026-10-09): a control that acts is a word
// with no border and no fill. My College's Sierra took it in S405 (cpl_chat.js);
// the public page kept its three pills and the note composer's filled Send until
// S434. Since 2026-12-27 blue says clickable and the word rests with no line
// (Sam: "take off the underlines on the links and just rely on the blue to
// indicate clickable"); the line returns under the pointer and at keyboard focus.
//
// The failure is silent: a pill still works and still passes AA, so nothing
// errors when a border or fill comes back. jsdom has no layout, so this reads
// the CSS rules; `npm run a11y sierra-asking` measures the painted targets.
//
// Run from repo root: `npm test` (or `node tests/sierra_feedback_words.test.js`).
const fs = require("fs");
const path = require("path");

const css = fs.readFileSync(path.join(__dirname, "..", "sierra", "sierra.css"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "");
const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); }

// Every declaration block whose selector list is exactly `sel` (base rules only).
function rule(sel) {
  const re = new RegExp("(^|\\})\\s*" + sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{([^}]*)\\}", "g");
  let m, body = "";
  while ((m = re.exec(css))) body += m[2];
  return body;
}

// The one rule that gives the line back, and the words it names.
const back = /:is\(([^{}]*)\):is\(:hover, :focus-visible\) \{ text-decoration-line: underline; \}/.exec(css);
const returns = back ? back[1].split(", ") : [];

for (const sel of [".s-fb-btn", ".s-fb-copy", ".s-fb-note button"]) {
  const b = rule(sel);
  check(sel + " has a base rule", b.length > 0, "no rule found");
  check(sel + " draws no border", /border:\s*(0|none)\s*;/.test(b) && !/border:\s*1px/.test(b), b.trim());
  check(sel + " paints no fill", /background:\s*(none|transparent)\s*;/.test(b), b.trim());
  check(sel + " is link blue, with no line at rest", /[;\s]color:\s*var\(--sierra-link-text\)/.test(b) && /text-decoration:\s*none/.test(b), b.trim());
  check(sel + " takes its line back under the pointer and at keyboard focus", returns.includes(sel), returns.join(" · "));
  const mh = /min-height:\s*(\d+)px/.exec(b);
  check(sel + " keeps the 24px target", mh && +mh[1] >= 24, mh ? mh[0] : "no min-height");
}
// The pick is weight, never color alone.
for (const sel of [".s-fb-btn.on", ".s-fb-copy.on"]) {
  check(sel + " marks the pick by weight", /font-weight:\s*700/.test(rule(sel)), rule(sel).trim());
}
// Words at least 18px apart along the row (2.5.8 spacing, the rule's table).
const gap = /gap:\s*\d+px\s+(\d+)px/.exec(rule(".s-fb"));
check(".s-fb spaces its words 18px apart", gap && +gap[1] >= 18, gap ? gap[0] : rule(".s-fb").trim());

let failed = 0;
for (const r of results) {
  if (!r.ok) failed++;
  console.log((r.ok ? "  ok   " : "  FAIL ") + r.name + (r.ok ? "" : "  -- " + r.detail));
}
console.log(`\nsierra_feedback_words: ${results.length - failed}/${results.length} passed`);
if (failed) process.exit(1);
