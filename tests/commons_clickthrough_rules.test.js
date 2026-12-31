/* Every key number on the cards of College Collections has one written rule for the nightly click-through
   (scripts/commons_clickthrough.json), so a number added without one fails here and not at 4 in the morning. */
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [], check = (name, ok, seen) => results.push([name, !!ok, seen]);
const RULES = JSON.parse(read("scripts/commons_clickthrough.json")).numbers, script = read("scripts/commons_clickthrough.js");
const { window: w } = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only", url: "https://example.org/" });
w.eval(read("credential_key.js")); w.eval(read("commons_canonical_lists.js"));
const K = w.CPL_CANONICAL_LISTS.KEYS, all = Object.keys(K).reduce((a, k) => a.concat(K[k]), []), words = all.map((q) => q.w);
check("the cards hold their key numbers", all.length > 20, all.length);
check("\u2b50 every key number has a rule", words.every((x) => RULES[x]), words.filter((x) => !RULES[x]));
check("\u2b50 every rule names a number the cards hold", Object.keys(RULES).every((x) => words.includes(x)), Object.keys(RULES).filter((x) => !words.includes(x)));
check("a rule is same or a reason in words", Object.values(RULES).every((r) => r === "same" || r.split(" ").length > 5), Object.values(RULES));
check("\u2b50 a figure is plain when and only when its rule says no list holds what it counts", all.every((q) => (q.href === "") === /^a plain figure, never a link/.test(RULES[q.w])), all.filter((q) => (q.href === "") !== /^a plain figure/.test(RULES[q.w])).map((q) => q.w));
check("a number checked for the same count opens a filter or a job, never a whole list", all.filter((q) => RULES[q.w] === "same").every((q) => q.href.replace("#commons/lists/", "").includes("/")), all.filter((q) => RULES[q.w] === "same").map((q) => q.href));
check("\u2b50 the script waits for College Collections and for nothing the old page drew", /#commons-root \.ccol-tab/.test(script) && !/cmf-(?!cview)|cmn-next/.test(script));   /* cmf-cview is the Collect bar */
const page = fs.readFileSync("commons_canonical_lists.js", "utf8"), folds = (script.match(/for \(const more of (\[[^\]]*\])/) || [])[1];
check("\u2b50 the walk opens AI Assist on every list, with every item and the parked groups showing (COBIx on #5500)", /"\/lists\/assist"/.test(script) && !!folds && JSON.parse(folds).length === 2
  && JSON.parse(folds).every((id) => page.includes('"' + id.replace(/^#/, "").replace(/-b$/, "") + '"')), folds);
/* The file two filters read is built as the site deploys, and never committed or published twice (as kb/status/session_spend.json is). */
check("\u2b50 the deploy builds the filters' file into the site, git ignores it, and no publish line names it",
  /python3 kb\/_build_commons_filters\.py --out _site\/kb\/status\/commons_filters\.json/.test(read(".github/workflows/pages.yml"))
  && read(".gitignore").split("\n").includes("kb/status/commons_filters.json") && !/commons_filters/.test(read(".github/pages_allowlist.txt")) && /_build_commons_filters\.py/.test(script));
let bad = 0;
results.forEach((q) => { console.log((q[1] ? "PASS " : "FAIL ") + q[0] + (q[1] || q[2] == null ? "" : "  [" + JSON.stringify(q[2]).slice(0, 300) + "]")); if (!q[1]) bad++; });
console.log(results.length - bad + "/" + results.length + " passed");
process.exit(bad ? 1 : 0);
