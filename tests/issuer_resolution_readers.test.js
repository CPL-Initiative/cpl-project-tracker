// The MAP export takes the issuer a fold decided (#3116 redesign): map_export.js resolves a title's issuer rows through
// issuer_resolution.js, so its workbook carries the fold's winner, and an issuer the fold dropped is struck from the
// additional issuers. The other browser reader, the title editor in College Collections (commons_jobs.js), holds the same
// rules in tests/cc_title_editor.test.js, part G: the winner over an older save, a save after decided_at over the winner,
// a person's later clear, and Undo that gives back what stood.
// Run from repo root: `node tests/issuer_resolution_readers.test.js` (or `npm test`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const P = "_CREDENTIAL_REVIEW::", DEC = "2026-11-11T16:00:00Z", EMT = P + "Emergency Medical Technician";
const RES = JSON.stringify({ rule: "reviewer", winner: "NREMT", dropped: ["National Registry of Emergency Medical Technicians"],
  kept_additional: [], decided_at: DEC, fold_id: "2026-11-11@2026-11-11T16:05:00Z" });
const DECIDED = { course_id: EMT, field: "issuer_resolution", value: RES, reviewed_at: "2026-11-11T16:06:00Z" };
const OLDER = { course_id: EMT, field: "issuing_agency_override", value: "State EMS Authority", reviewed_at: "2026-07-09T00:07:08Z" };
const NEWER = { course_id: EMT, field: "issuing_agency_override", value: "Riverside County EMS", reviewed_at: "2026-11-11T16:00:01Z" };
const MORE = { course_id: EMT, field: "issuing_agency_additional_override", value: "National Registry of Emergency Medical Technicians | AHA", reviewed_at: "2026-07-09T00:07:08Z" };

async function exported(rows) {
  const dom = new JSDOM('<!doctype html><html><body><div id="map-export-root"></div></body></html>', { url: "https://example.org/", runScripts: "dangerously" });
  const w = dom.window;
  w.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(rows) });
  [fs.readFileSync("issuer_resolution.js", "utf8"), fs.readFileSync("map_export.js", "utf8")].forEach(function (code) {
    const e = w.document.createElement("script"); e.textContent = code; w.document.body.appendChild(e);
  });
  const ov = await w.CPL_MAP_EXPORT_TAB._fetchOverlay();
  return { ok: ov.ok, m: ov.map["Emergency Medical Technician"] };
}

(async function () {
  let x = await exported([OLDER, DECIDED, MORE]);
  check("map_export: the export's issuer is the fold's winner", x.ok && x.m.issuer === "NREMT", JSON.stringify(x.m));
  check("map_export: the dropped issuer is struck from the additional issuers", x.m.issuer2 === "AHA", JSON.stringify(x.m));
  x = await exported([NEWER, DECIDED]);
  check("map_export: a row saved one second after decided_at wins", x.m.issuer === "Riverside County EMS", JSON.stringify(x.m));

  let failed = 0;
  results.forEach(function (r) { if (!r[1]) failed++; console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "  -- " + r[2])); });
  console.log((results.length - failed) + "/" + results.length + " passed");
  process.exit(failed ? 1 : 0);
})().catch(function (e) { console.log("FAIL the test threw: " + (e && e.stack)); process.exit(1); });
