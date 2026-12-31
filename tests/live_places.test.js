// The live places (scripts/live_places.js): pages opened on the published site by GitHub's runner. The script only reads,
// files no address, and its list names places a page can be judged by.
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.join(__dirname, ".."), L = require(path.join(ROOT, "scripts/live_places.js"));
const LIST = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/live_places/places.json"), "utf8")).places;
const FLOW = fs.readFileSync(path.join(ROOT, ".github/workflows/live-places.yml"), "utf8");
let ran = 0, bad = 0;
const check = (n, ok, got) => { ran++; if (!ok) { bad++; console.log("FAIL " + n, got === undefined ? "" : JSON.stringify(got).slice(0, 400)); } };

check("⭐ only a request that reads goes out", ["GET", "HEAD", "OPTIONS"].every(L.reads) && !["POST", "PATCH", "PUT", "DELETE"].some(L.reads));
check("⭐ every request passes that gate", /page\.route\("\*\*\/\*", \(r\) => \{ const q = r\.request\(\); if \(reads\(q\.method\(\)\)\) return r\.continue\(\);[^\n]*return r\.abort\(\);/.test(fs.readFileSync(path.join(ROOT, "scripts/live_places.js"), "utf8")));

const d = new JSDOM('<main><p>To someone.else+cpl@sub.example.edu, and a@b.org</p><textarea>Dear x@y.edu</textarea></main>', { runScripts: "outside-only" });
Object.defineProperty(d.window.HTMLElement.prototype, "innerText", { get() { return this.textContent; } });
const seen = d.window.eval("(" + L.look.toString() + ")")(["main", L.EMAIL]);
check("⭐ no address is filed: text and letter are masked in the page itself", !/@/.test(seen.words) && (seen.words.match(/\[email\]/g) || []).length === 3 && !/@/.test(d.window.document.querySelector("textarea").value), seen);

const row = { must: ["cal-getc", "All \\d+ courses"], never: ["to reconcile"] };
check("a page that says all it must, and nothing it must not, passes", JSON.stringify(L.judge(row, "Cal-GETC. All 37 courses")) === '{"missing":[],"found":[]}');
check("⭐ a missing word and a forbidden one are each named", JSON.stringify(L.judge(row, "Cal-GETC, Citrus College's to reconcile")) === '{"missing":["All \\\\d+ courses"],"found":["to reconcile"]}', L.judge(row, "Cal-GETC, Citrus College's to reconcile"));

check("every place has a name of its own, an address and a word it must say", new Set(LIST.map((r) => r.name)).size === LIST.length && LIST.every((r) => r.name && /^(#|library\/)/.test(r.at) && (r.must || []).length), LIST.map((r) => r.at));
check("each pattern compiles", LIST.every((r) => [...r.must, ...(r.never || [])].every((p) => new RegExp(p, "i"))));
check("the students' Cal-GETC never shows a match note", LIST.some((r) => /Citrus College\/record\/45031/.test(r.at) && (r.never || []).includes("to reconcile")));
check("⭐ the workflow files its report on a claude/** branch alone, and holds no secret", /if: github\.actor != 'github-actions\[bot\]' && startsWith\(github\.ref, 'refs\/heads\/claude\/'\)/.test(FLOW) && !/secrets\./.test(FLOW));
console.log(ran - bad + "/" + ran + " live places checks passed");
process.exit(bad ? 1 : 0);
