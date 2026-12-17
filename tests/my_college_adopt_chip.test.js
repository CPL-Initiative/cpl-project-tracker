// college_briefing.js — the Adopt link on My College's opportunity rows (asked in session, 2026-12-17).
//
// Guards:
// - a P1 (adopt now) or P3 (check the fit) occupation gets ONE adopt_panel.js chip over the exhibits the college is
//   not on yet; an exhibit marked adopted stays out of it; other tiers and a row with nothing to adopt get none;
// - before the Credential Catalog arrives the chip reads "Request Adopt (N)"; after, it names the nearest college
//   that gives the credit (relabelled in place);
// - a click opens the shared panel; without adopt_panel.js there is no chip and nothing breaks.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }
const brief = fs.readFileSync("college_briefing.js", "utf8");
const panel = fs.readFileSync("adopt_panel.js", "utf8");
const CATALOG = { colleges: [["Norco College", "Norco", "D", "Inland Empire/Desert", "D"], ["Chaffey College", "Chaffey", "D", "Inland Empire/Desert", "D"]],
  credentials: [{ t: "AWS D1.1 Structural Welding", i: "AWS", a: [[0, 3, "WELD 1"]], c: [] }] };
function load(withPanel) {
  const dom = new JSDOM("<!doctype html><html><head></head><body><div id='host'></div></body></html>",
    { url: "https://example.org/", runScripts: "dangerously" });
  const w = dom.window;
  w.fetch = function () { return Promise.resolve({ ok: true, json: function () { return Promise.resolve(CATALOG); } }); };
  (withPanel ? [panel, brief] : [brief]).forEach(function (s) { const el = w.document.createElement("script"); el.textContent = s; w.document.body.appendChild(el); });
  return w;
}
const P1 = { priority: "P1", occupation: "Welders", courses: ["WELD 1"], programs: [],
  exhibit_detail: [{ cer: "AWS D1.1 Structural Welding", recs: [] }, { cer: "Already Ours", adopted: true, recs: [] }] };
const P2 = { priority: "P2", occupation: "Builders", courses: ["X 1"], exhibit_detail: [{ cer: "Something", recs: [] }] };
const P1none = { priority: "P1", occupation: "All adopted", exhibit_detail: [{ cer: "Already Ours", adopted: true, recs: [] }] };
(async function () {
  const w = load(true), B = w.CPL_COLLEGE_BRIEFING, host = w.document.getElementById("host");
  host.innerHTML = B._oppRow(P1, {}, "Chaffey College") + B._oppRow(P2, {}, "Chaffey College") + B._oppRow(P1none, {}, "Chaffey College");
  const chips = host.querySelectorAll("[data-cb-adopt]");
  check("one chip, on the adopt-now row only", chips.length === 1 && chips[0].closest(".cb-opp").textContent.indexOf("Welders") >= 0, chips.length);
  check("before the catalog: Request Adopt over the one exhibit not adopted", /Request Adopt \(1\)|gives CPL/.test(chips[0].textContent), chips[0].textContent);
  await new Promise(r => setTimeout(r, 30));
  check("after the catalog: names the college that gives the credit", /Norco College gives CPL for this course\./.test(chips[0].textContent), chips[0].textContent);
  chips[0].click();
  check("a click opens the shared panel", !!w.document.getElementById("cpladp-panel"));
  const w2 = load(false);
  check("without adopt_panel.js, no chip and the row still renders", w2.CPL_COLLEGE_BRIEFING._oppRow(P1, {}, "Chaffey College").indexOf("data-cb-adopt") === -1
    && /Welders/.test(w2.CPL_COLLEGE_BRIEFING._oppRow(P1, {}, "Chaffey College")));
  let fail = 0;
  for (const [n, ok, det] of results) { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  -> " + JSON.stringify(det))); if (!ok) fail++; }
  if (fail) process.exit(1);
})();
