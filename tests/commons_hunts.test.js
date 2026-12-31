// The Collect hunt rows (S763; Sam, 2026-12-02, 3:31, 4:37 and 4:38 AM PT): kb/_collect_hunts.py builds
// kb/status/collect_hunts.json from committed files, commons_hunts.js draws it at #collect/hunts, and the Commons Jobs
// list carries one Collect job for it.
//
// WHAT THIS GUARDS:
//   (1) every row carries a source, a reason, a found date or "Not recorded", a recheck date, what it frees and the
//       four quick actions, and the rows are ranked by what they free;
//   (2) the view draws one table row per hunt row, marks a passed recheck date as due in words, and says when the
//       file cannot be read;
//   (3) commons_data.js loads the module, and the front page reads the file and names the job;
//   (4) the committed file is current with its builder.
// Run from repo root: node tests/commons_hunts.test.js
const fs = require("fs");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, got) { results.push([name, !!cond, got]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const FILE = JSON.parse(fs.readFileSync("kb/status/collect_hunts.json", "utf8"));
const rows = FILE.rows || [];
check("(1) the committed file holds hunt rows", rows.length > 0, rows.length);
check("(1) every row has a source, a reason, a recheck date or none with no found date, what it frees and its quick actions",
  rows.every((r) => r.source && r.reason && (r.recheck_on || !r.found_on) && r.frees && typeof r.frees.n === "number"
    && Array.isArray(r.actions) && r.actions.length > 0));
// A seed row that leans on a derived row of the same college and kind goes bare the day that row leaves (Madera, 2026-12-31).
const SEEDS = JSON.parse(fs.readFileSync("kb/reference/area_hunt_seeds.json", "utf8")).rows;
check("(1) every seed row brings its own quick action", SEEDS.length > 0 && SEEDS.every((r) => Array.isArray(r.actions) && r.actions.length > 0),
  SEEDS.filter((r) => !(r.actions || []).length).map((r) => r.id || r.key));
check("(1) a derived row offers the four quick actions (a seed row brings its own)",
  rows.filter((r) => !r.area).every((r) => JSON.stringify(r.actions) === JSON.stringify(["Paste a URL", "Name a contact", "Needs a sign-in", "No source"])));
check("(1) every row names its owner and carries up to three examples",
  rows.every((r) => r.owner && Array.isArray(r.examples) && r.examples.length <= 3));
check("(1) a read fault reaches the list with the pages that failed (PR 20's hunt and fault rows, S763)",
  rows.filter((r) => r.kind === "outline_read_fault").every((r) => r.recheck_on && r.examples.every((x) => /HTTP \d+/.test(x))));
check("(1) the area bots' seeds are read: Exhibits, Subjects, Common CRs, Courses and Programs rows reach the file",
  ["exhibits", "subjects", "common_crs", "courses", "programs"].every((a) => rows.some((r) => r.area === a)));
// Merced's guest read is loaded (S841, #5112: 927 SLO and 896 objective rows live) and its seed row is closed
// (S841n, 2026-12-19), so three shells are left to fold in; a closed seed must not come back as a folded row.
check("(1) the stale eLumen row is gone, Calbright stands alone, and the three shells with outline rows fold in",
  !rows.some((r) => r.key === "hunt-courses-elumen-8" || r.id === "hunt-courses-elumen-8") && rows.some((r) => r.college === "Calbright College")
    && ["Glendale Community College", "Compton College", "Coalinga College"].every((c) => rows.some((r) => r.college === c && (r.also || []).length)));
check("(1) Merced's closed guest-read seed folds into no row",
  !rows.some((r) => r.id === "hunt-courses-elumen-guest-merced" || (r.also || []).some((a) => a && a.key === "elumen_guest|Merced College")));
check("(1) the Hancock subjects row is gone (released by #4075)", !rows.some((r) => r.id === "hunt-subjects-3"));
// Pedro delivered the WebCMS extract on 2026-12-02 (#4096): the WebCMS ask is retired, and the SLO fetch seed reworded
// Mt. SAC's outline_reread row rather than folding in as its own ask (COBIx on #4096). The fetch is loaded and its seed
// closed (S880, load 52563057782), so the seed that rewords the row now names the courses the college's SLO site prints
// no page for. Cerritos and El Camino reword theirs the same way.
check("(1) no WebCMS seed is left, as a row or folded into one (#4096)",
  !rows.some((r) => /webcms/.test(r.key || "") || (r.also || []).some((x) => /webcms/.test(x.key || ""))));
const REWORDS = { "Mt. San Antonio College": "hunt-courses-mtsac-no-slo-page-293-s880", "Cerritos College": "hunt-courses-cerritos-no-public-outcomes-191-s880",
  "El Camino College": "hunt-courses-el-camino-outlines-left-156-s880" };
check("(1) a seed that names a college's outline_reread row rewords it, and stands as no row of its own (#4096, S880)",
  Object.keys(REWORDS).every((c) => rows.filter((r) => r.college === c && r.kind === "outline_reread").every((r) => r.reworded_by === REWORDS[c]))
    && rows.some((r) => r.reworded_by === REWORDS["Mt. San Antonio College"]) && !rows.some((r) => r.key === REWORDS["Mt. San Antonio College"]));
check("(1) Mt. SAC's closed SLO fetch seed rewords no row and folds into none (S880)",
  !rows.some((r) => r.reworded_by === "hunt-courses-mtsac-slo-fetch" || r.key === "hunt-courses-mtsac-slo-fetch" || (r.also || []).some((a) => a && a.key === "hunt-courses-mtsac-slo-fetch")));
check("(1) every row with fewer than two examples says why", rows.every((r) => (r.examples || []).length >= 2 || r.examples_note));
check("(1) the outline-by-hand rows carry a found date and a recheck date", rows.filter((r) => r.kind === "outline_by_hand").every((r) => r.found_on && r.recheck_on));
check("(1) the read faults are build items for COBI (the reader fix), not Collect items", rows.filter((r) => r.kind === "outline_read_fault").every((r) => r.pillar === "Build" && /^COBI \(reader fix\)/.test(r.owner)));
// The blocked outline sites rank below every other row (Sam, 2026-12-02: below the catalog and program hunts; S764).
const LOW = (r) => r.kind === "outline_blocked_site";
check("(1) the rows are ranked by what they free, largest first, the blocked outline sites last",
  rows.every((r, i) => i === 0 || (LOW(rows[i - 1]) === LOW(r) ? rows[i - 1].frees.n >= r.frees.n : !LOW(rows[i - 1]))));
check("(1) each key is unique", new Set(rows.map((r) => r.key)).size === rows.length);
// COBIx on the Kinesiology doubt page (2026-12-02): a passed recheck nothing was scheduled to make keeps its date, names
// its cause and takes a new date, so no row sits "due since October" with no word on why.
check("(1) a row whose recheck passed with nothing scheduled to make it names its cause and a new date",
  rows.filter((r) => r.recheck_was).every((r) => r.recheck_cause && /^outcome not recorded: /.test(r.recheck_cause) && r.recheck_on > r.recheck_was)
    && rows.filter((r) => r.recheck_was).length > 0);

function draw(data, ok) {
  const d = new JSDOM('<!doctype html><html><head></head><body></body></html>', { runScripts: "outside-only" });
  d.window.eval(fs.readFileSync("commons_hunts.js", "utf8"));
  const H = d.window.CPL_COLLECT_HUNTS;
  const fetcher = () => Promise.resolve({ ok: ok !== false, status: ok === false ? 404 : 200, json: () => Promise.resolve(data) });
  return H.ext.ready(fetcher).then(() => ({ w: d.window, sec: H.ext.view("hunts") }));
}

const FIX = { totals: { rows: 2, frees: 30, frees_by_unit: { courses: 30, credentials: 4 } }, rows: [
  { key: "outline_source|A", kind: "outline_source", college: "A College", source: "Course outlines", reason: "the census found no course outline system",
    found_on: "2026-10-12", recheck_on: "2026-10-19", frees: { n: 20, what: "courses" }, actions: [], owner: "COBI (the reader)", examples: ["ART C100 (HTTP 404)"] },
  { key: "outline_by_hand|B", kind: "outline_by_hand", college: "B College", source: "The outline for X 1", reason: "no machine read",
    found_on: null, recheck_on: null, frees: { n: 10, what: "courses" }, actions: [] },
  { key: "outline_verdict|C", kind: "outline_verdict", college: "C College", source: "Course outlines", reason: "held",
    found_on: "2999-01-01", recheck_on: "2999-01-08", frees: { n: 1, what: "courses" }, actions: [] }] };

(async function () {
  const a = await draw(FIX);
  const trs = a.sec.querySelectorAll("tbody tr");
  check("(2) one table row per hunt row", trs.length === 3, trs.length);
  check("(2) a passed recheck date reads due, in words", txt(trs[0]).includes("Due since 2026-10-19") && trs[0].getAttribute("data-due") === "yes", txt(trs[0]));
  check("(2) a row with no recorded date reads due now and found not recorded", txt(trs[1]).includes("Due now (no date recorded)") && txt(trs[1]).includes("Not recorded"), txt(trs[1]));
  check("(2) the owner and the examples are shown", txt(trs[0]).includes("Owner: COBI (the reader)") && txt(trs[0]).includes("For example: ART C100 (HTTP 404)"), txt(trs[0]));
  const fold = await draw({ totals: { rows: 1, frees: 5 }, rows: [{ key: "outline_source|G", kind: "outline_source", college: "G College", source: "Course outlines",
    reason: "the census found no course outline system", found_on: "2026-10-12", recheck_on: "2026-10-19", frees: { n: 5, what: "courses" }, owner: "COBI",
    examples: ["X 1"], examples_note: "one item",
    also: [{ key: "elumen_guest|G", source: "eLumen public view", reason: "Read as Sam's delegate.", owner: "Sky, as Sam's eLumen delegate", recheck_on: "2999-12-09" }] }] });
  const fr = fold.sec.querySelector("tbody tr");
  check("(2) a folded seed shows in its row with its reason, owner and recheck (COBIx on #4077)",
    txt(fr).includes("Also: eLumen public view. Read as Sam's delegate. Owner: COBI, as Sam's eLumen delegate; recheck 2999-12-09."), txt(fr));
  check("(2) a row with fewer than two examples says why", txt(fr).includes("Examples: one item"), txt(fr));
  check("(2) no kind shows as a raw key", !/[a-z]+_[a-z_]+/.test(Array.from(a.sec.querySelectorAll("tbody td:nth-child(2)")).map((x) => x.firstChild && x.firstChild.textContent).join(" ")));
  check("(2) a future recheck date is not due", trs[2].getAttribute("data-due") === "no" && txt(trs[2]).includes("2999-01-08"), txt(trs[2]));
  check("(2) every header cell is scoped and the table sits in a labeled region",
    Array.from(a.sec.querySelectorAll("th")).every((th) => th.getAttribute("scope")) && a.sec.querySelector('[role="region"][aria-label]'));
  check("(2) the lede counts the rows, what they free and the due rows", /3 sources COBI cannot read yet; reading them frees 30 courses, and 4 credentials\. 2 rows are due/.test(txt(a.sec)), txt(a.sec).slice(0, 160));
  check("(2) the due count names its sources by kind (COBIx, 2026-12-02: \"86 due for a recheck\" named none)",
    /2 rows are due for a recheck \(1 outlines to find by hand; 1 no machine route to its course outlines\)/.test(txt(a.sec)), txt(a.sec).slice(0, 260));
  const moved = await draw({ totals: { rows: 1, frees: 9 }, rows: [{ key: "outline_source|M", kind: "outline_source", college: "M College", source: "Course outlines",
    reason: "the census found no course outline system", found_on: "2026-10-12", recheck_on: "2999-12-09", recheck_was: "2026-10-19",
    recheck_cause: "outcome not recorded: the weekly census next runs on 2026-12-06", frees: { n: 9, what: "courses" }, owner: "COBI", examples: ["X 1", "X 2"] }] });
  check("(2) a passed recheck with no outcome keeps its old date, states its cause and shows its new date",
    /The recheck of 2026-10-19 passed: outcome not recorded: the weekly census next runs on 2026-12-06\./.test(txt(moved.sec)) &&
    /1 row's recheck passed with no outcome recorded \(1 no machine route/.test(txt(moved.sec)) &&
    moved.sec.querySelector("tbody tr").getAttribute("data-due") === "no", txt(moved.sec).slice(0, 400));
  const b = await draw(null, false);
  check("(2) an unread file says so", /could not be read/.test(txt(b.sec)), txt(b.sec));

  const data = fs.readFileSync("commons_data.js", "utf8"), front = fs.readFileSync("commons_front.js", "utf8");
  check("(3) commons_data.js loads commons_hunts.js", data.includes('["commons_hunts.js", "CPL_COLLECT_HUNTS"]'));
  check("(3) the front page reads the hunt file and names the job",
    front.includes('hunts: "kb/status/collect_hunts.json"') && front.includes('"#collect/hunts": "Sources COBI cannot read yet"') && /key: "hunts", pillar: "Collect"/.test(front));

  // COBIx on #6015: the links said "yet" and the view they open did not. One name, wherever a page prints it.
  const hunts = fs.readFileSync("commons_hunts.js", "utf8");
  const name = (hunts.match(/var TITLE = "([^"]+)";/) || [])[1];
  const goal = (JSON.stringify(JSON.parse(fs.readFileSync("kb/reference/commons_card_goals.json", "utf8"))).match(/\{"job":"hunts","name":"([^"]+)"/) || [])[1];
  check("(3) ⭐ the view, its links and its job carry one name",
    !!name && name === goal && front.includes('"#collect/hunts": "' + name + '"') && data.includes('href: "#collect/hunts", text: "' + name + '"'), [name, goal]);
  const said = [["commons_front.js", front], ["commons_data.js", data], ["commons_hunts.js", hunts]]
    .flatMap(([f, s]) => (s.replace(/\/\*[\s\S]*?\*\//g, "").match(/"[^"\n]*COBI cannot read(?! yet)[^"\n]*"/g) || []).map((t) => f + ": " + t.slice(0, 90)));
  check("(3) ⭐ no page text drops the name's last word, the spoken names included", said.length === 0, said);

  let built = "";
  try { built = execFileSync("python3", ["kb/_collect_hunts.py", "--check"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) { built = "STALE " + (e.stdout || e.message); }
  // Notice only in CI (main builds it after each merge, Sam 2026-12-03; CI builds it in the runner); the check still names a stale file.
  check("(4) kb/_collect_hunts.py --check runs and names the file", /collect_hunts\.json/.test(built), built.trim());

  let pass = 0;
  results.forEach(([n, ok, got]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  got: " + JSON.stringify(got))); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})();
