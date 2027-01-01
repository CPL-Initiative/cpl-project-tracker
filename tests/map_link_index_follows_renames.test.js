// The MAP link index follows the applied credential renames, so Sierra's mapLinksLine finds a renamed credential's
// exhibits with no deploy (S881). The index (kb/reference/map_cpl_opportunities_verified.json) is keyed by the titles
// of its last check, 2026-10-26; she looks a credential up by its title now. kb/_verify_map_exhibit_links.py
// --renames, run by the daily build, puts a renamed title's exhibits under the new title too, through
// kb/credential_aliases.py, the one resolver. Guards:
//   1. a real renamed credential, ASE A5 — Brakes to ASE A5: Brakes, has no line before and its builders after;
//   2. every link added stands on a move the repository records, and on an exhibit MAP lists;
//   3. a second run changes nothing, and an undone rename takes its links back;
//   4. map_links.js and the adoption page, which follow the renames themselves, read the same answer;
//   5. the daily build runs it after the moves table, makes no call to MAP, and commits the file.
//
// Run from repo root: node tests/map_link_index_follows_renames.test.js
const fs = require("fs");
const { spawnSync } = require("child_process");
const { liftBlock } = require("./lib/lift_ts");

const results = [];
const check = (name, cond, msg) => results.push([!!cond, name + (cond ? "" : " — " + String(msg === undefined ? "" : msg).slice(0, 300))]);

const PY = `
import copy, json, sys
sys.path.insert(0, "kb")
import credential_aliases as A, _verify_map_exhibit_links as V
def no_call(*a, **k): raise SystemExit("a call to MAP")
V.urllib.request.urlopen = no_call
d = json.load(open(V.OUT, encoding="utf-8"))
d["by_title"], d["by_title_renamed"] = V.as_checked(d), {}
# The row as the 2026-10-26 check keyed it, held here so a later check under today's titles leaves the case standing.
d["by_title"]["ASE A5 \\u2014 Brakes"] = ["CPLICI-ASE5-1-001", "MAPICI-A6C8-1-001"]
d["by_title"].pop("ASE A5: Brakes", None)
before = copy.deepcopy(d)
after = V.follow_renames(copy.deepcopy(d))
again = V.follow_renames(copy.deepcopy(after))
real, A.by_current_title = A.by_current_title, lambda m, root=".", now=None: dict(m)
undone = V.follow_renames(copy.deepcopy(after))
A.by_current_title = real
now = A.resolver(".")
live = A.live_titles(".")
stray = [[t, i] for t, ids in after["by_title_renamed"].items() for i in ids
         if i not in d["found"] or not any(now(o) == t and o != t for o, v in before["by_title"].items() if i in v)]
json.dump({"before": before, "after": after, "same": again == after, "undone": undone["by_title"] == before["by_title"],
  "twice": real(after["by_title"], ".") == after["by_title"], "stray": stray, "live": len(live),
  "n": [sum(1 for t in live if x["by_title"].get(t)) for x in (before, after)],
  "fewer": [t for t, v in before["by_title"].items() if not set(v) <= set(after["by_title"].get(t, []))]}, sys.stdout)
`;
const run = spawnSync("python3", ["-c", PY], { encoding: "utf8", maxBuffer: 1 << 27 });
let R = null;
try { R = JSON.parse(run.stdout); } catch (e) { check("the builder runs", false, run.stderr || run.stdout); }

if (R) {
  const FN = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
  const L = liftBlock(FN, "// ── MAP LINKS BLOCK START", "// ── MAP LINKS BLOCK END", ["mapLinksLine", "mapAdoptLinks"]);
  const OLD = "ASE A5 — Brakes", NEW = "ASE A5: Brakes";
  check("1 before: Sierra finds nothing under the title it has now", L.mapLinksLine(R.before, NEW) === "", L.mapLinksLine(R.before, NEW));
  const line = L.mapLinksLine(R.after, NEW);
  check("1 after: the same builders and links its old title had",
    /Lassen College built CPLICI-ASE5-1-001, https:\/\/\S+\?Exhibit=CPLICI-ASE5-1-001&View=Non-Military/.test(line)
      && line === L.mapLinksLine(R.before, OLD), line);
  check("2 every added link stands on a recorded move and an exhibit MAP lists", R.stray.length === 0, JSON.stringify(R.stray.slice(0, 3)));
  check("2 no title loses a link", R.fewer.length === 0, R.fewer.slice(0, 3).join("; "));
  check(`2 credentials with a link: ${R.n[0]} before, ${R.n[1]} after, of ${R.live}`, R.n[1] > R.n[0], R.n.join());
  check("3 a second run changes nothing", R.same);
  check("3 an undone rename takes its links back", R.undone);
  check("4 the resolver over the new index adds nothing more (the adoption page's read)", R.twice);

  const { JSDOM } = require("jsdom");
  const boot = async (ix) => {
    const w = new JSDOM("<!DOCTYPE html><body></body>", { runScripts: "dangerously", url: "https://example.org/" }).window;
    w.fetch = (u) => Promise.resolve({ ok: true, json: () => Promise.resolve(/title_moves/.test(u)
      ? JSON.parse(fs.readFileSync("kb/credential_title_moves.json", "utf8")) : JSON.parse(JSON.stringify(ix))) });
    w.eval(fs.readFileSync("map_links.js", "utf8"));
    await w.CPL_MAP_LINKS.load();
    return w.CPL_MAP_LINKS.lineHtml(NEW);
  };
  const daily = fs.readFileSync("scripts/daily_build.sh", "utf8"), yml = fs.readFileSync(".github/workflows/daily-dashboard.yml", "utf8");
  const moves = daily.indexOf("\npython3 kb/credential_aliases.py"), ours = daily.indexOf("\npython3 kb/_verify_map_exhibit_links.py --renames");
  check("5 the daily build runs it after the moves table", moves > 0 && ours > moves, `${moves} ${ours}`);
  check("5 the daily run commits the file", /git add kb\/reference\/map_cpl_opportunities_verified\.json/.test(yml));
  Promise.all([boot(R.before), boot(R.after)]).then(([a, b]) => {
    check("4 map_links.js draws the same line from either index", a && a === b, b);
    done();
  });
} else done();

function done() {
  let bad = 0;
  for (const [ok, name] of results) { console.log(`${ok ? "PASS" : "FAIL"}  ${name}`); if (!ok) bad++; }
  console.log(`\n${results.length - bad}/${results.length} checks passed`);
  process.exit(bad ? 1 : 0);
}
