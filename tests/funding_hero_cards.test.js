// The funding page's hero lays its condition cards out itself, whatever order the page's style blocks land in
// (Sam, 2026-12-15: the cards squeezed six across beside the photo on Edge and Firefox, and read well on Chrome).
//
// simple_view.js adds its styles when the live data first paints the cards; story_hero.js adds its own when the
// stories fetch comes back. Either can finish first. The hero's column rule (.fh-hero .sv-cards:not([hidden])) had
// the same weight as the simple view's six-across rule (.sv-cards.sv-six:not([hidden])), so the block that landed
// last won: two columns on one load, six 88px columns on the next. The browser was never the cause.
//
// Guard: every rule in the hero's styles that restyles a simple-view element outweighs every simple-view rule that
// sets the same property on that element, so the order of the two blocks cannot change the layout.
//
// Run: node tests/funding_hero_cards.test.js
"use strict";
const fs = require("fs"), path = require("path");
let pass = 0, fail = 0;
function check(name, ok, why) { if (ok) pass++; else { fail++; console.log("FAIL  " + name + (why ? "  — " + why : "")); } }

// The CSS a script writes into its <style>: the string array between `st.textContent = [` and `].join(`.
function cssOf(file) {
  const src = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const a = src.indexOf("st.textContent = ["), b = src.indexOf("].join(", a);
  if (a < 0 || b < 0) return "";
  const body = "return [" + src.slice(a + "st.textContent = [".length, b) + "]", names = [];
  // The array may read a list the script holds (simple_view.js joins HIDE into one selector list); such a name
  // stands in as an empty list, since only the rules written out here are weighed.
  for (let i = 0; i < 6; i += 1) {
    try { return new Function(...names, body)(...names.map(() => [])).join("\n"); }
    catch (e) { const m = /^(\w+) is not defined/.exec(e.message || ""); if (!m) throw e; names.push(m[1]); }
  }
  return "";
}
// Every style rule as { sel, props }, the ones inside @media included (a media query adds no weight).
function rulesOf(css) {
  const out = [], re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const head = m[1].trim();
    if (!head || head[0] === "@") continue;
    const props = m[2].split(";").map((d) => d.split(":")[0].trim()).filter(Boolean);
    head.split(",").forEach((sel) => out.push({ sel: sel.trim(), props }));
  }
  return out;
}
// Specificity as [ids, classes + attributes + pseudo-classes, elements]; :not() counts what is inside it.
function weight(sel) {
  let s = sel.replace(/:not\(([^)]*)\)/g, " $1 ").replace(/::[\w-]+/g, " el ");
  const ids = (s.match(/#[\w-]+/g) || []).length;
  const cls = (s.match(/\.[\w-]+/g) || []).length + (s.match(/\[[^\]]*\]/g) || []).length + (s.match(/:[\w-]+(\([^)]*\))?/g) || []).length;
  s = s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]*\]|:[\w-]+(\([^)]*\))?/g, " ");
  const els = (s.match(/[a-zA-Z][\w-]*/g) || []).length;
  return [ids, cls, els];
}
function cmp(a, b) { for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }
// The simple-view class a selector ends on (.sv-cards, .sv-cardw, .sv-tip, .sv-k), read from its last compound.
function subject(sel) { const last = sel.trim().split(/[\s>+~]+/).pop(); const m = /\.sv-[\w-]+/.exec(last); return m ? m[0] : ""; }

check("the weights read as CSS counts them",
  cmp(weight(".sv-cards.sv-six:not([hidden])"), [0, 3, 0]) === 0 && cmp(weight(".fh-hero .sv-cards:not([hidden])"), [0, 3, 0]) === 0 &&
  cmp(weight(".masthead.fh-hero .sv-cards:not([hidden])"), [0, 4, 0]) === 0 && cmp(weight(".sv-cardw:nth-child(n+4) .sv-tip"), [0, 3, 0]) === 0 &&
  cmp(weight("#simpleBtn .sv-knob"), [1, 1, 0]) === 0 && cmp(weight("tr.cplfund-srcrow"), [0, 1, 1]) === 0);

const hero = rulesOf(cssOf("funding-model/story_hero.js")), simple = rulesOf(cssOf("funding-model/simple_view.js"));
check("both style blocks read", hero.length > 20 && simple.length > 20, hero.length + " and " + simple.length);

const overrides = hero.filter((r) => subject(r.sel));
check("the hero restyles the simple view's cards", overrides.some((r) => subject(r.sel) === ".sv-cards" && r.props.indexOf("grid-template-columns") >= 0));

const ties = [];
overrides.forEach((h) => {
  simple.filter((s) => subject(s.sel) === subject(h.sel) && s.props.some((p) => h.props.indexOf(p) >= 0)).forEach((s) => {
    if (cmp(weight(h.sel), weight(s.sel)) <= 0) ties.push(h.sel + "  does not outweigh  " + s.sel);
  });
});
check("⭐ every hero rule outweighs each simple-view rule it overrides, so the order the two blocks land in cannot matter", !ties.length, ties.join(" | "));

const six = simple.filter((s) => /\.sv-six/.test(s.sel) && s.props.indexOf("grid-template-columns") >= 0);
const cols = overrides.filter((r) => subject(r.sel) === ".sv-cards" && r.props.indexOf("grid-template-columns") >= 0);
check("⭐ the six-across rule is among them (the rule that squeezed the cards beside the photo)",
  six.length === 1 && cols.length >= 1 && cols.every((c) => cmp(weight(c.sel), weight(six[0].sel)) > 0), JSON.stringify([six, cols]));

console.log("\n" + pass + "/" + (pass + fail) + " assertions passed");
process.exit(fail ? 1 : 0);
