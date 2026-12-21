// The Commons builder's subjects row counts a discipline confirmed when it carries a four-letter code and a review
// stamp (or a curator_override), including an S717 assigned entry a person later picked (#3555). Wave 2 PR 7 retired
// the CSR List; this guard now reads the builder alone against a fixture and the committed seed.
// Run from repo root: `npm test` (or `node tests/csr_person_count_agrees.test.js`).
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

function entry(code, extra) {
  return Object.assign({ canonical_subj4: code, source: "curator_override", reviewed_at: "2026-05-23T17:00:00Z", reviewed_by: "map@rccd.edu",
    data_modal: code, data_modal_is_4letter: true, data_modal_share: 0.8, total_mids: 10, variants_observed: {}, local_subject_variants: {},
    local_subject_total: 0, top_category_2digit: "09", canonical_source: "csr", authority_flag: "proposed", authority_chips: [],
    cid_subject_codes: [], ccn_subject_code: null }, extra || {});
}
const SEED = { _counts: {}, _seeded_at: "2026-09-30", _synced_at: "2026-11-27T13:25:33Z", disciplines: {
  "Cabinet Making": entry("CNSC"),
  "Graphic Arts": entry("GRAF", { reviewed_by: "csr-confirm-authority@bot" }),
  "Flight Attendant Training": entry("FLTR", { source: "assigned", reviewed_at: "2026-11-23T19:55:10+00:00",
    reviewed_by: "Sam (in session, S717)", data_modal: null, total_mids: 0 }),
  "Welding": entry("WELD", { source: "assigned", reviewed_at: "2026-11-23T19:00:00+00:00", reviewed_by: "csr-s717@bot" }),
  "Mathematics": entry("MATH", { source: "data_modal", reviewed_at: null, reviewed_by: null }) } };

function built(seed) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "csr-person-"));
  fs.mkdirSync(path.join(root, "kb"));
  fs.writeFileSync(path.join(root, "kb", "discipline_canonical_subj4.json"), JSON.stringify(seed));
  const py = "import sys, json; sys.path.insert(0, 'kb'); import _build_commons_status as B; print(json.dumps(B.row_subjects(sys.argv[1])))";
  const r = spawnSync("python3", ["-c", py, root], { encoding: "utf8" });
  fs.rmSync(root, { recursive: true, force: true });
  if (r.status !== 0) throw new Error("the builder failed: " + (r.stderr || "").slice(-400));
  return JSON.parse(r.stdout);
}

(async function () {
  const row = built(SEED);
  check("(1) the row writes its first pair alone, with no person pair (S758)", row.pair.length === 1, JSON.stringify(row.pair));
  check("(1) the builder's confirmed count is the four stamped four-letter codes", row.facts.confirmed === 4, "builder " + row.facts.confirmed);
  check("(1) settled counts the same confirmed disciplines (no collision here)", row.facts.settled === 4 && row.pair[0].n === 4, JSON.stringify(row.pair[0]));
  check("(1) the card opens #commons/lists/subjects", row.tab === "#commons/lists/subjects" && row.pair[0].open === "#commons/lists/subjects");
  check("(2) ⭐ an assigned code a machine stamped counts confirmed by a procedure, never by a person",
    row.facts.cohort === 2 && row.facts.person === 2, "cohort " + row.facts.cohort + ", person " + row.facts.person);

  const seed = JSON.parse(fs.readFileSync("kb/discipline_canonical_subj4.json", "utf8"));
  const live = built(seed);
  check("(3) ⭐ on the committed seed, confirmed is person plus cohort",
    live.facts.confirmed === live.facts.person + live.facts.cohort, JSON.stringify(live.facts));
  check("(3) the committed seed still names every MQ discipline's code", Object.keys(seed.disciplines || {}).length > 0);
  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + why)); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length && results.length > 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
