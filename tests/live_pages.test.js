// The live pages (scripts/live_pages.js): pages opened on the published site by GitHub's runner. The script only reads,
// files no address, and gives a page that fails a second try.
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.join(__dirname, ".."), L = require(path.join(ROOT, "scripts/live_pages.js"));
const LIST = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/live_pages/pages.json"), "utf8")).pages;
const FLOW = fs.readFileSync(path.join(ROOT, ".github/workflows/live-pages.yml"), "utf8");
let ran = 0, bad = 0;
const check = (n, ok, got) => { ran++; if (!ok) { bad++; console.log("FAIL " + n, got === undefined ? "" : JSON.stringify(got).slice(0, 400)); } };

check("⭐ only a request that reads goes out", ["GET", "HEAD", "OPTIONS"].every(L.reads) && !["POST", "PATCH", "PUT", "DELETE"].some(L.reads));
check("⭐ every request passes that gate", /page\.route\("\*\*\/\*", \(r\) => \{ const q = r\.request\(\); if \(reads\(q\.method\(\)\)\) return r\.continue\(\);[^\n]*return r\.abort\(\);/.test(fs.readFileSync(path.join(ROOT, "scripts/live_pages.js"), "utf8")));

const d = new JSDOM('<main><p>To someone.else+cpl@sub.example.edu, and a@b.org</p><textarea>Dear x@y.edu</textarea></main>', { runScripts: "outside-only" });
Object.defineProperty(d.window.HTMLElement.prototype, "innerText", { get() { return this.textContent; } });
const seen = d.window.eval("(" + L.look.toString() + ")")(["main", L.EMAIL]);
check("⭐ no address is filed: text and letter are masked in the page itself", !/@/.test(seen.words) && (seen.words.match(/\[email\]/g) || []).length >= 3 && !/@/.test(d.window.document.querySelector("textarea").value), seen);

const e = new JSDOM('<main><select><option>Citrus College</option><option selected>Every college</option></select><p>Fire Technology</p></main>', { runScripts: "outside-only" });
Object.defineProperty(e.window.HTMLElement.prototype, "innerText", { get() { return "Citrus College\nEvery college\nFire Technology"; } });
const drop = e.window.eval("(" + L.look.toString() + ")")(["main", L.EMAIL]).words;
check("⭐ a college on a drop-down is never read as a college on the page", !/Citrus/.test(drop) && /Every college\s+Fire Technology/.test(drop), drop);

const row = { must: ["cal-getc", "All \\d+ courses"], never: ["to reconcile"] };
check("a page that says all it must, and nothing it must not, passes", JSON.stringify(L.judge(row, "Cal-GETC. All 37 courses")) === '{"missing":[],"found":[]}');
check("⭐ a missing word and a forbidden one are each named", JSON.stringify(L.judge(row, "Cal-GETC, Citrus College's to reconcile")) === '{"missing":["All \\\\d+ courses"],"found":["to reconcile"]}', L.judge(row, "Cal-GETC, Citrus College's to reconcile"));

check("every page has a name of its own, an address and a word it must say", new Set(LIST.map((r) => r.name)).size === LIST.length && LIST.every((r) => r.name && /^(#|library\/)/.test(r.at) && (r.must || []).length), LIST.map((r) => r.at));
check("each pattern compiles", LIST.every((r) => [...r.must, ...(r.never || [])].every((p) => new RegExp(p, "i"))));
check("the students' Cal-GETC never shows a match note", LIST.some((r) => /Citrus College\/record\/45031/.test(r.at) && (r.never || []).includes("to reconcile")));
check("⭐ the workflow files its report on a claude/** branch alone, and holds no secret", /if: \$\{\{ !cancelled\(\) && startsWith\(github\.ref, 'refs\/heads\/claude\/'\) \}\}\n\s+run: \|\n[^\n]*\n\s+git add kb\/live_pages\/latest/.test(FLOW) && (FLOW.match(/git push/g) || []).length === 1 && !/secrets\./.test(FLOW));

(async () => {
  const opened = {}, open = (row) => { opened[row] = (opened[row] || 0) + 1; return Promise.resolve({ name: row, ok: row === "good" || (row === "slow" && opened[row] === 2) }); };
  const got = await L.openAll(["good", "slow", "broken"], open);
  check("⭐ a page that fails is opened a second time, once, and the second answer stands", JSON.stringify(got.map((g) => [g.name, g.ok, g.tries])) === '[["good",true,1],["slow",true,2],["broken",false,2]]', got);
  check("(and the list keeps its order past four at a time)", JSON.stringify((await L.openAll([..."abcdefgh"], (r) => new Promise((ok) => setTimeout(() => ok({ name: r, ok: true }), r === "a" ? 30 : 1)))).map((g) => g.name).join("")) === '"abcdefgh"');
  console.log(ran - bad + "/" + ran + " live pages checks passed");
  process.exit(bad ? 1 : 0);
})();
