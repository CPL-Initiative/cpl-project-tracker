// scripts/a11y.js: a control under 24 pixels is a finding only where it is small in the open.
//
// The check at every width (2026-12-28) named the small arrow on the last Commons card, and only when several checks ran at once: a bar pinned to the bottom
// of the window stood over its lower half. Scrolled to the middle it is 28 by 24. The same pass found a real one: "+92 more" on the Exhibit Adoption table
// stood 11 pixels tall. Guards:
//   (1) a control half under a pinned bar is measured again in the middle of the window, and left out once it is whole there;
//   (2) one still small there is a finding, and so is one the page can no longer find;
//   (3) the other rules' findings pass through as they are, and the page goes back to its top;
//   (4) over 40 small targets are reported as they stand;
//   (5) the Exhibit Adoption table's "+N more" is 24 pixels tall.
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const root = path.join(__dirname, ".."), src = fs.readFileSync(path.join(root, "scripts", "a11y.js"), "utf8");
let bad = 0, n = 0;
const check = (name, ok, seen) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok || seen === undefined ? "" : "  saw " + JSON.stringify(seen))); };
const from = src.indexOf("async function AXE_RUN(o) {"), to = src.indexOf("\n}\n", from) + 2;
check("the check's axe function is where this test reads it, and the run uses it", from > 0 && /page\.evaluate\(AXE_RUN, \{ tags: AXE_TAGS, off: /.test(src));

(async () => {
  const dom = new JSDOM('<!doctype html><button id="under">v</button><button id="tiny">v</button><p id="word">x</p>', { runScripts: "outside-only" }), w = dom.window;
  const seen = { middle: [], top: 0, asked: [] };
  let at = null;
  w.Element.prototype.scrollIntoView = function (how) { at = this.id; seen.middle.push(this.id + " " + how.block); };
  w.scrollTo = () => { seen.top++; };
  const small = (ids) => ({ id: "target-size", impact: "serious", help: "24px", nodes: ids.map((t) => ({ target: ["#" + t] })) });
  // "under" is small only while the page stands at its top; "tiny" is small wherever it stands; "gone" has left the page.
  let first = ["under", "tiny", "gone"];
  w.axe = { run: async (_, o) => { seen.asked.push(o.runOnly.type); return { violations: o.runOnly.type === "tag" ? [small(first), { id: "color-contrast", impact: "serious", help: "c", nodes: [{ target: ["#word"] }] }] : [small(at === "under" ? ["tiny"] : first)] }; } };
  const run = w.eval("(" + src.slice(from, to) + ")");
  const out = await run({ tags: ["wcag22aa"], off: [] }), t = out.find((v) => v.id === "target-size") || { where: [] };
  check("(1) \u2b50 a control half under a pinned bar is no finding once it is whole in the middle of the window", !t.where.includes("#under") && seen.middle[0] === "under center", [t, seen]);
  check("(2) \u2b50 one still small there is a finding", t.where.includes("#tiny"), t);
  check("(2) and one the page can no longer find is kept", t.where.includes("#gone") && t.n === 2, t);
  check("(3) the other rules pass through, and the page goes back to its top", out.some((v) => v.id === "color-contrast" && v.n === 1 && v.where[0] === "#word") && seen.top === 1, [out, seen]);
  first = ["under"]; at = null;
  check("(1) with nothing left, the rule is not reported at all", !(await run({ tags: [], off: [] })).some((v) => v.id === "target-size"));
  first = Array.from({ length: 41 }, (_, i) => "b" + i); seen.asked = [];
  const many = (await run({ tags: [], off: [] })).find((v) => v.id === "target-size");
  check("(4) over 40 small targets are reported as they stand, with no second look", many && many.n === 41 && seen.asked.length === 1, [many && many.n, seen.asked]);
  const css = fs.readFileSync(path.join(root, "statewide_interactive.js"), "utf8").match(/'\.sw-show-more\{[^}]*\}'/s) || [""];
  check("(5) \u2b50 the Exhibit Adoption table's \"+N more\" is 24 pixels tall", /min-height:24px/.test(css[0]) && /inline-flex/.test(css[0]), css[0]);
  console.log(`${n - bad}/${n} checks passed`);
  process.exit(bad ? 1 : 0);
})();
