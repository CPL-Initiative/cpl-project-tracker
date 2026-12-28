// scripts/a11y.js: a word in a mixed color is measured like any other.
//
// color-mix() computes to color(srgb ...) or oklab(...), never to rgb(). Until 2026-12-28 the contrast check read rgb() alone and passed over every word in
// another color without a line in the report, so a page could read "all pairs meet AA" with its palest words never looked at (found on SkyView's header, #5687).
// Guards, on the check's own reader of a color, with the browser's canvas drawn by hand (jsdom has none):
//   (1) rgb() and rgba() read as before; (2) color(srgb ...) reads to the same numbers; (3) any other color goes through the browser's canvas;
//   (4) what no browser reads is null, and the word is counted and named as a finding, never passed over; (5) a gradient's stops in those colors count too;
//   (6) and (7) a word on a gradient is read from its own pixels where the stops cannot say.
const fs = require("fs"), path = require("path");
const SRC = fs.readFileSync(path.join(__dirname, "..", "scripts", "a11y.js"), "utf8");
const results = [];
const check = (name, ok, why) => results.push([name, !!ok, why]);

const from = SRC.indexOf("  const swatch = "), to = SRC.indexOf("\n  };\n", SRC.indexOf("  const parse = (s) =>")) + 6;
check("the reader of a color is where this test looks for it", from > 0 && to > from);
const asked = [];
const pen = { clearRect() {}, fillRect() {}, set fillStyle(v) { asked.push(v); }, getImageData: () => ({ data: [10, 20, 30, 51] }) };
const parse = new Function("document", "CSS", SRC.slice(from, to) + "; return parse;")({ createElement: () => ({ getContext: () => pen }) }, { supports: (k, v) => /^(oklab|oklch|lab|lch|color)\(/.test(v) });
const same = (got, r, g, b, a) => got && [[got.r, r], [got.g, g], [got.b, b], [got.a, a]].every(([x, y]) => Math.abs(x - y) < 0.01);

check("(1) rgb() reads as before", same(parse("rgb(0, 71, 171)"), 0, 71, 171, 1), parse("rgb(0, 71, 171)"));
check("(1) rgba() keeps its strength", same(parse("rgba(255, 255, 255, 0.5)"), 255, 255, 255, 0.5));
check("\u2b50 (2) a mix in srgb reads to the same numbers", same(parse("color(srgb 1 0.5 0 / 0.4)"), 255, 127.5, 0, 0.4), parse("color(srgb 1 0.5 0 / 0.4)"));
check("(2) with no strength written it is solid, and none reads as zero", same(parse("color(srgb none 0 1)"), 0, 0, 255, 1), parse("color(srgb none 0 1)"));
check("(2) neither of those asked the canvas", asked.length === 0, asked);
check("\u2b50 (3) any other color is read off the browser's own canvas", same(parse("oklab(0.6 0.1 -0.1 / 0.2)"), 10, 20, 30, 0.2) && asked.join() === "oklab(0.6 0.1 -0.1 / 0.2)", asked);
check("(4) what the browser cannot read is null", parse("not a color") === null && parse("") === null && parse(undefined) === null);
check("\u2b50 (4) a word whose color is not read is counted and named, never passed over",
  /if \(!fg\) \{ unread\.push\(name\(el\) \+ " " \+ cs\.color\); return; \}/.test(SRC) && /c\.unread\.forEach\(\(u\) => note\(route\.name, /.test(SRC) && !/if \(!fg\) return;/.test(SRC));
const stops = new RegExp(SRC.match(/bgImage\.match\(\/(.+?)\/g\)/)[1], "g");
check("(5) a gradient's stops count in every color it can be written in",
  ("linear-gradient(90deg, color(srgb 0 0.1 0.2) 0%, rgb(1, 2, 3) 50%, oklab(0.5 0 0) 100%)".match(stops) || []).length === 3);

// A gradient's stops say what it holds, never where, so the word's own pixels decide where the stops fail it or cannot be trusted (2026-12-28).
const rule = SRC.match(/const asksPixels = (.+?);\n/);
const asks = rule && new Function("return " + rule[1])();
const solid = [{ a: 1 }, { a: 1 }];
check("\u2b50 (6) a word its gradient's worst stop fails is read where it stands", asks && asks({ pass: false }, solid, "linear-gradient(red, blue)") === true);
check("\u2b50 (6) so is a word on a stop that lets the ground through, or beside a picture", asks && asks({ pass: true }, [{ a: 1 }, { a: 0.4 }], "linear-gradient(red, blue)") === true && asks({ pass: true }, solid, 'url("a.png"), linear-gradient(red, blue)') === true);
check("(6) a word every solid stop passes needs no photograph", asks && asks({ pass: true }, solid, "linear-gradient(red, blue)") === false);
check("\u2b50 (7) a word with no box on the photograph keeps its worst stop's answer, and none is dropped",
  /const unseen = c\.unmeasurable\.filter\(\(u, i\) => !drawn\[i\]\);/.test(SRC) && /unseen\.filter\(\(u\) => u\.stop\)\.map\(\(u\) => u\.stop\)/.test(SRC) && /c\.unmeasurable = unseen\.filter\(\(u\) => !u\.stop\);/.test(SRC));

let bad = 0;
for (const [n, ok, why] of results) if (!ok) { bad++; console.log("FAIL " + n + (why !== undefined ? "  [" + JSON.stringify(why).slice(0, 200) + "]" : "")); }
console.log((results.length - bad) + "/" + results.length + " checks passed: a11y.js reads mixed colors");
process.exit(bad ? 1 : 0);
