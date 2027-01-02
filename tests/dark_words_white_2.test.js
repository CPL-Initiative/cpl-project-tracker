// In the dark a clickable word is white (Sam, January 1, 2027: "on the dark mode, the blue font doesn't look good to me, better to have it white...").
// These four files turn their words white in one change of their own. Each word takes --link-text, and behind it the role it had before, for a page that holds no
// such role: the public funding page is light alone, and its words stay as they were. What this guards:
//   (1) no word of theirs names a blue role by itself;
//   (2) an edge, a ring and a bar keep their blue, and the tier chip's edge does too;
//   (3) the reading finds a word planted in each of the three ways these files write one.
const fs = require("fs"), path = require("path"), read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let n = 0, bad = 0;
const check = (name, ok, why) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  -> " + JSON.stringify(why || "").slice(0, 600))); };
/* What a file gives to its words: a color: in a rule or a style attribute. accent-color and border-color are edges and boxes; the letter or dash before "color" tells them apart. */
const words = (t) => [...t.replace(/\/\*[^]*?\*\//g, " ").matchAll(/(?<![-\w])color\s*:\s*(var\([^;"'`}]*)/g)].map((m) => m[1].trim());
const BLUE = /^var\(\s*--(?:cobalt|cobalt-on-dark|light-blue|accent-link|link)\s*[,)]/, blue = (t) => words(t).filter((v) => BLUE.test(v)), white = (t) => words(t).filter((v) => /^var\(\s*--(?:link-text|light-blue-text)\s*,\s*var\(--/.test(v));

// ── (1) ──────────────────────────────────────────────────────────────────────
[["cpl_funding.js", 19], ["college_activity.js", 1], ["team_phrases.js", 1], ["team_phrase_header.js", 1]].forEach(([f, least]) => {
  const t = read(f);
  check("(1) " + f + ": no word names a blue role by itself", !blue(t).length, blue(t));
  check("(1) " + f + ": its words take the word role, with the role they had behind it", white(t).length >= least, white(t));
});
check("(1) college_activity.js: the word Advancing in a row takes the role too", /tc === BLUE \? 'var\(--link-text, ' \+ BLUE \+ '\)' : tc/.test(read("college_activity.js")) && /<span style="color:\$\{word\};/.test(read("college_activity.js")));

// ── (2) ──────────────────────────────────────────────────────────────────────
["cpl_funding.js", "college_activity.js", "team_phrase_header.js"].forEach((f) => check("(2) " + f + ": a focus ring keeps its blue", /outline\s*:\s*2px solid var\(--(?:cobalt|focus-ring)/.test(read(f)) && !/(?:outline|border)[^;]*var\(--link-text/.test(read(f))));
check("(2) the tier chip keeps its blue edge, in a row", /border:1px solid \$\{tc\}/.test(read("college_activity.js")));

// ── (3) ──────────────────────────────────────────────────────────────────────
[["a rule", '".a { color: var(--cobalt); }"'], ["a rule that names a link", '".a{color:var(--accent-link, var(--cobalt))}"'], ["a style attribute", '<b style="color:var(--cobalt,#0047AB)">']].forEach(([what, css]) => check("(3) it finds a blue word in " + what, blue(css).length === 1, css));
check("(3) and passes an edge, a ring, a box and a word in the role", !blue("a{border-color:var(--cobalt);outline:2px solid var(--cobalt);accent-color:var(--cobalt);color:var(--link-text, var(--cobalt))}").length);

console.log(`\n${n - bad}/${n} checks passed`);
process.exit(bad ? 1 : 0);
