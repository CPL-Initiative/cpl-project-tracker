// The files under COBI's new front end (docs/plans/cobi_front_end_live_build.md, pull request 1).
//
// Guards:
//   A. This week in the colleges (kb/_build_front_week.py), run on made-up pages in a scratch folder: the day is the
//      reading's own Pacific date and its latest reading stands, whatever order the pages come in; the week compares
//      with the nearest kept day at least seven days back and carries both dates, so a missed day only moves that date;
//      nine readings are kept; a student count under ten is never written and a rise under ten never named; a load that
//      doubles a college is not called a week's work; a college that reaches ten students is listed; with no day seven
//      days back the week says so.
//   B. The committed pair agrees with itself, and --check fails when it does not.
//   C. The ridgelines (cobi_front/ridges.json) are what their two inputs give, every college on the page has a mountain,
//      and each mountain decodes to 65 heights and 14 contour lines.
//   D. The daily job builds the week from the page it built, before the copy to index.html, and stages both files.
//   E. No file of the front names a person, an address or an internal tool; the elevation tiles stay out of git; and
//      the pictures on the wall are the ones the front draws and the picture script writes, in the folder Pages publishes.
//   F. The programs CPL Pathways' card features (FEATURED, cobi_front.js) stand in CPL Pathways' own lists under the same
//      control number, title and college, each with CPL to show; they range over fields and colleges, Fire Technology first;
//      and each has a light picture of its page.
//
// Run: node tests/front_files.test.js
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (p) => fs.readFileSync(p, "utf8");
const BUILDER = path.resolve("kb/_build_front_week.py");

// ── A. the week, on made-up pages ──
const filler = {};
for (let i = 0; i < 60; i++) filler["Filler College " + i] = [100, 200, 50];
function page(stamp, colleges) {
  const rows = Object.entries({ ...filler, ...colleges }).map(([college, v]) => ({ college, students: v[0], eligible_units: v[1], transcribed_units: v[2] }));
  return '<script>window.CPL_DATA = {"last_updated": "x", "data_as_of": "' + stamp + '"};window.COLLEGE_ACTIVITY_DATA = ' + JSON.stringify(rows) + ";\nwindow.AFTER = 1;</script>";
}
function run(pages, args) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "front_week_"));
  fs.mkdirSync(path.join(root, "kb/status"), { recursive: true });
  let out = "";
  for (const [stamp, colleges] of pages) {
    fs.writeFileSync(path.join(root, "CPL_Dashboard.html"), page(stamp, colleges));
    const p = spawnSync("python3", [BUILDER, "--root", root], { encoding: "utf8" });
    out += p.stdout + p.stderr;
    if (p.status !== 0) return { error: out, root };
  }
  const get = (n) => read(path.join(root, "kb/status", n));
  return { root, out, week: JSON.parse(get("front_week.json")), days: JSON.parse(get("front_week_days.json")).days, raw: get("front_week.json") + get("front_week_days.json"),
    check: () => spawnSync("python3", [BUILDER, "--root", root, "--check"], { encoding: "utf8" }).status };
}
const dec = (d, t) => "December " + d + ", 2026 at " + (t || "10:20 PM") + " PT";

const base = { "Alpha College": [100, 1000, 400], "Beta College": ["<2", 0, 0], "Gamma College": [7, 60, 0], "Delta College": [50, 900, 0], "Echo College": [300, 700, 90], "Foxtrot College": [80, 640, 30] };
const later = { "Alpha College": [142.4, 1530.5, 455], "Beta College": [63, 549, 0], "Gamma College": [9, 80, 0], "Delta College": [55, 36616, 0], "Echo College": [290, 712, 60], "Foxtrot College": [78, 640, 12] };
const full = run([[dec(20), base], [dec(21, "9:54 AM"), { ...base, "Alpha College": [110, 1000, 400] }], [dec(21), { ...base, "Alpha College": [120, 1010, 400] }], [dec(22), base], [dec(28, "6:43 AM"), later]]);
const w = full.week || { students: [], applied: [], transcribed: [], reached: [] };
check("A the builder runs", !full.error, full.error);
check("A the week carries both dates, the nearest kept day at least seven days back", w.as_of === "2026-12-28" && w.since === "2026-12-21", JSON.stringify(w));
check("A a day's last reading stands (Alpha rose 22 from the evening's 120, not 32 from the morning's 110)", JSON.stringify(w.students) === '[["Alpha College",22]]', JSON.stringify(w.students));
check("A figures are whole numbers, rounded", JSON.stringify(w.applied) === '[["Alpha College",521],["Echo College",12]]', JSON.stringify(w.applied));
check("A a fall is never named or counted (Foxtrot only fell)", w.moved === 4 && JSON.stringify(w.transcribed) === '[["Alpha College",55]]', JSON.stringify(w.transcribed));
check("A a rise under ten is counted and not named (Delta's five students)", !JSON.stringify(w.students).includes("Delta") && w.moved === 4, "moved " + w.moved);
check("A a load that doubles a college is printed and not named (Delta's 35,716 units)", !JSON.stringify(w.applied).includes("Delta") && /not named, a load: Delta College, 35,716 units applied/.test(full.out), full.out);
check("A a college that reaches ten students is listed with today's total", JSON.stringify(w.reached) === '[["Beta College",63]]', JSON.stringify(w.reached));
const small = Object.values(full.days || {}).flatMap((d) => Object.entries(d.colleges)).filter(([, v]) => v[0] !== null && v[0] > 0 && v[0] < 10);
check("A no student count under ten is written, and that college's units go with it", full.days && small.length === 0 && JSON.stringify(full.days["2026-12-28"].colleges["Gamma College"]) === "[null,null,null]", JSON.stringify(small.slice(0, 3)));

const evening = run([[dec(20), base], [dec(28), later]]);
fs.writeFileSync(path.join(evening.root, "morning.html"), page(dec(28, "6:43 AM"), { ...later, "Alpha College": [111, 1000, 400] }));
const fed = spawnSync("python3", [BUILDER, "--root", evening.root, "--page", path.join(evening.root, "morning.html")], { encoding: "utf8" });
check("A a page saved earlier the same day never replaces the day's later reading", evening.week && fed.status === 0 &&
  read(path.join(evening.root, "kb/status/front_week.json")) + read(path.join(evening.root, "kb/status/front_week_days.json")) === evening.raw, fed.stdout + fed.stderr);

const missed = run([[dec(18), base], [dec(20), { ...base, "Alpha College": [130, 1000, 400] }], [dec(28), later]]);
check("A a missed day moves the comparison to the kept day before it and says so", missed.week && missed.week.since === "2026-12-20" && JSON.stringify(missed.week.students) === '[["Alpha College",12]]', JSON.stringify(missed.week));
const short = run([[dec(24), base], [dec(28), later]]);
check("A with no day seven days back the week says so and names no one", short.week && short.week.since === null && short.week.students === undefined, JSON.stringify(short.week));
const eleven = run(Array.from({ length: 11 }, (_, i) => [dec(10 + i), base]));
check("A nine readings are kept", eleven.days && Object.keys(eleven.days).length === 9 && Object.keys(eleven.days)[0] === "2026-12-12", eleven.days && Object.keys(eleven.days).join(" "));
const stale = run([[dec(20), base], [dec(27), later], [dec(27), later]]);
check("A a run whose reading did not move adds no day", stale.days && Object.keys(stale.days).length === 2, stale.days && Object.keys(stale.days).join(" "));
const broken = run([[dec(20), {}]]);
fs.writeFileSync(path.join(broken.root, "CPL_Dashboard.html"), "<script>window.CPL_DATA = {\"data_as_of\": \"" + dec(21) + "\"}; window.COLLEGE_ACTIVITY_DATA = [];</script>");
const before = read(path.join(broken.root, "kb/status/front_week_days.json"));
const died = spawnSync("python3", [BUILDER, "--root", broken.root], { encoding: "utf8" });
check("A a page whose list did not read fails the step and leaves the files as they were", died.status !== 0 && read(path.join(broken.root, "kb/status/front_week_days.json")) === before);

// ── B. the committed pair ──
check("B --check passes on a pair the builder wrote, and writes nothing", full.check && full.check() === 0);
if (full.week) {
  fs.writeFileSync(path.join(full.root, "kb/status/front_week.json"), read(path.join(full.root, "kb/status/front_week.json")).replace('"moved": 4', '"moved": 5'));
  check("B --check fails on a week the days do not give", full.check() === 1);
}
const own = spawnSync("python3", [BUILDER, "--check"], { encoding: "utf8" });
check("B the committed week is what the committed days give", own.status === 0, own.stdout + own.stderr);

// ── C. the ridgelines ──
const pack = spawnSync("python3", ["prototype/cobi_front/pack_ridges.py", "--check"], { encoding: "utf8" });
check("C cobi_front/ridges.json is what its inputs give", pack.status === 0, pack.stdout + pack.stderr);
const ridges = JSON.parse(read("cobi_front/ridges.json"));
const R = ridges.colleges;
check("C each mountain has its college, summit, feet, side, 65 heights, an arete and 14 contour lines", R.length > 100 && R.every((r) =>
  r.length === 7 && r[0] && r[1] && r[2] > 5000 && r[2] < 14600 && /^(north|south)?(east|west)?$/.test(r[3]) && /^\d{130}$/.test(r[4]) && r[5].length % 2 === 0 && r[6].split("|").length === 14));
check("C no two colleges share a summit, and none is listed twice", new Set(R.map((r) => r[0])).size === R.length && new Set(R.map((r) => r[1])).size === R.length);
const html = read("index.html");
const at = html.indexOf("[", html.indexOf("window.COLLEGE_ACTIVITY_DATA"));
const onPage = JSON.parse(html.slice(at, html.indexOf("\n", at)).replace(/;\s*$/, "")).map((r) => r.college);
const NOT_A_COMMUNITY_COLLEGE = ["California State University Los Angeles"];
const bare = onPage.filter((c) => !R.some((r) => r[0] === c) && !NOT_A_COMMUNITY_COLLEGE.includes(c));
check("C every community college on the page has a mountain (give a new one a row in prototype/cobi_front/college_summits.json, then run pack_ridges.py)",
  onPage.length > 100 && bare.length === 0, bare.join(", "));
check("C the source of the elevations is named in the file", /U\.S\. Geological Survey/.test(ridges.source));

// ── D. the daily job ──
const daily = read("scripts/daily_build.sh");
const build = daily.indexOf("python3 kb/_build_front_week.py"), copy = daily.indexOf('step "Copy dashboard to index.html"');
const pipeline = daily.indexOf('step "Run dashboard pipeline"');
check("D the week is built after the page and before the copy to index.html", pipeline > 0 && build > pipeline && copy > build, [pipeline, build, copy].join(" "));
check("D a failure of that step warns and keeps yesterday's pair", /_build_front_week\.py \|\| \{ git checkout -- kb\/status\/front_week\.json kb\/status\/front_week_days\.json[^\n]*::warning/.test(daily));
const wf = read(".github/workflows/daily-dashboard.yml");
check("D the daily commit stages both files", /git add kb\/status\/front_week\.json kb\/status\/front_week_days\.json/.test(wf));

// ── E. words that stay out of these files, tiles that stay out of git, and the pictures on the wall ──
const held = fs.readdirSync("cobi_front"), text = /\.(py|js|json|svg)$/;
const files = [BUILDER, "cobi_front.js", "kb/status/front_week.json", "kb/status/front_week_days.json"]
  .concat(held.filter((f) => text.test(f)).map((f) => "cobi_front/" + f), fs.readdirSync("prototype/cobi_front").filter((f) => text.test(f)).map((f) => "prototype/cobi_front/" + f));
const said = files.filter((f) => /[\w.]+@[\w-]+\.\w|\bSky\b|\bCOBIx\b|\bSam\b/.test(read(f)));
check("E no email address, no person and no internal tool is named in " + files.length + " files", said.length === 0, said.join(", "));
check("E the elevation tiles a fetch downloads are ignored by git", spawnSync("git", ["check-ignore", "-q", "prototype/cobi_front/tiles/12_680_1580.png"]).status === 0);
const script = read("prototype/cobi_front/wall_pictures.js"), FEATURED = JSON.parse(/var FEATURED = (\[\[[\s\S]*?\]\]);/.exec(read("cobi_front.js"))[1]), pathway = (f) => "cpl-pathways_" + f[0];
const taken = [...script.matchAll(/^ {2}"?([\w-]+)"?: \{ url: /gm)].map((m) => m[1]).concat(/FEATURED\.forEach\(.*SHOTS\["cpl-pathways_" \+ control\] = /.test(script) ? FEATURED.map(pathway) : []).sort();
const wall = held.filter((f) => /^wall_.*\.webp$/.test(f)).map((f) => f.slice(5, -5)).sort();
check("E every picture on the wall is one the picture script takes, and it is there", taken.length > 0 && taken.join() === wall.join(), taken.join() + " | " + wall.join());
check("E a picture on the wall stays under 250 KB", held.every((f) => fs.statSync("cobi_front/" + f).size < 250 * 1024));
check("E Pages publishes the front's script and its whole folder, so no picture needs a line of its own", ["cobi_front", "cobi_front.js"].every((f) => read(".github/pages_allowlist.txt").split("\n").includes("publish " + f)));

// ── F. the programs CPL Pathways' card features ──
const box = {}; new Function("window", read("cpl_pathways_roep_data.js"))(box);
const listed = JSON.parse(read("kb/reference/cpl_pathways_families.json")).families.map((m) => [m.open.control, m.title, m.college, m.cpl_courses])
  .concat(box.CPL_PATHWAYS_ROEP.programs.map((m) => [m.control_number, m.title, m.college, m.display.counts.here]));
const inList = (f) => listed.find((m) => m.slice(0, 3).join("|") === f.join("|")), astray = FEATURED.filter((f) => !inList(f) || !(inList(f)[3] > 0));
check("F every program the card features is in CPL Pathways' own lists, as it is written there, with CPL to show (one that leaves them: put another in FEATURED, cobi_front.js, and take its picture with prototype/cobi_front/wall_pictures.js)", listed.length > 20 && astray.length === 0, astray.join(" | "));
const times = (i, v) => FEATURED.filter((f) => f[i] === v).length;
check("F five or six programs, Fire Technology first, each a field of its own, and no college with more than two", [5, 6].includes(FEATURED.length) && FEATURED[0][1] === "Fire Technology" && FEATURED.every((f) => times(0, f[0]) === 1 && times(1, f[1]) === 1 && times(2, f[2]) < 3), FEATURED.join(" | "));
const weight = FEATURED.map((f) => { const at = "cobi_front/wall_" + pathway(f) + ".webp"; return fs.existsSync(at) ? fs.statSync(at).size : Infinity; });
check("F each has its picture, under 60 KB, since a visit that stays brings them all", weight.every((n) => n < 60 * 1024), weight.join(" "));

let failed = 0;
results.forEach(([name, ok, why]) => { if (!ok) failed++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || !why ? "" : "\n       " + String(why).slice(0, 600))); });
console.log(results.length - failed + "/" + results.length + " passed");
process.exit(failed ? 1 : 0);
