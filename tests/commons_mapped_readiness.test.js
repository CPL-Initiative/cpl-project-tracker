// Ready to remint as mapped, the first check in the Curate stage of the Commons Courses and M-IDs card (#4414;
// COBIx's follow-up of Dec 9, 01:33Z, section 4). The builder is kb/_mid_mapped_readiness.py.
//
// WHAT THIS GUARDS (each a way the card would misstate where the mapped remint stands):
//   (1) the check is first in Curate on the Courses and M-IDs card, named "Ready to remint as mapped";
//   (2) the figure reads "<ready> of 300 needed" and its meter caps at 100 percent;
//   (3) the trigger line at 299 reads "1 more to reach 300", and at 300 "Ready to pull the trigger: the 300 trigger is
//       met.";
//   (4) the bar in words is Sam's adopted bar (3 districts, 25%, Dec 8, 2026, 4:12 PM PT), with no 40%, no 8-outline
//       escape and no "proposed" wording;
//   (5) the held line reads "<n> held: <a> outlines disagree, <b> over-merged, <c> split into outline groups.", with
//       no art umbrella, EMT merge or rulings-open words, and the two ruled splits named while they wait;
//   (6) the cushion line reads "<k> of the <ready> sit exactly on the bar.";
//   (7) a missing file reads TBA, never a broken card.
//
// Run from repo root: `npm test` (or `node tests/commons_mapped_readiness.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const PROGRESS = fs.readFileSync("commons_progress.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");
const SRC = fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8");
const PRG = fs.readFileSync("commons_program_records.js", "utf8");
const BASE = {
  "kb/status/commons.json": JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8")),
  "kb/status/program-requirements.json": JSON.parse(fs.readFileSync("kb/status/program-requirements.json", "utf8")),
  "kb/status/commons_data.json": JSON.parse(fs.readFileSync("kb/status/commons_data.json", "utf8")),
  "kb/reference/industry_credential_skills.json": JSON.parse(fs.readFileSync("kb/reference/industry_credential_skills.json", "utf8"))
};
const MAPPED = "kb/status/mapped_remint_readiness.json";

function fixture(ready, extra) {
  return Object.assign({
    bar: { districts: 3, coverage: 0.25, adopted_by: "Sam", adopted_at: "2026-12-08 16:12 PT" },
    trigger: 300, trigger_met: ready >= 300, target_high: 500, pool: 2612, ready: ready, needs_text: 1232, held: 819,
    held_by: { weak_agreement: 710, over_merge: 61, split: 48 }, on_the_bar: 216,
    split_pending: [{ mid: "COMP M1038", why: "split ruled Dec 8, 5:25 PM PT, not yet run", by: "language" },
      { mid: "DENT M1105", why: "split ruled Dec 8, 5:25 PM PT, not yet run", by: "TOP code" }]
  }, extra || {});
}

function load(mapped) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root">Loading</div></div></body></html>',
    { url: "https://example.org/index.html#commons", runScripts: "dangerously" });
  const w = dom.window; w.CPL_COMMONS_FRONT_PAGE = true;
  const o = {};
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  const files = Object.assign({}, BASE);
  if (mapped) files[MAPPED] = mapped;
  w.fetch = function (url) {
    const hit = files[String(url)];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  [PROGRESS, PRG, SRC, COMMONS].forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 30; i++) await tick(); }
async function view(mapped) {
  const x = load(mapped);
  await x.M.boot(); await settle();
  const card = x.d.querySelector('.cmf-card[data-key="courses"]');
  const box = card && card.querySelector('.cmf-check[data-ref="mapped"]');
  return { card, box, text: txt(box) };
}

(async function () {
  const v = await view(fixture(563));
  check("(1) the check renders on the Courses and M-IDs card", !!v.box);
  const curate = v.card && Array.from(v.card.querySelectorAll(".cmf-check")).map((n) => n.getAttribute("data-ref"));
  check("(1) it is the first check on the card, in Curate", curate && curate[0] === "mapped");
  check("(1) it is named Ready to remint as mapped", /Ready to remint as mapped/.test(v.text));
  check("(2) the figure reads 563 of 300 needed", txt(v.box && v.box.querySelector(".cmf-check-fig")) === "563 of 300 needed");
  const m = v.box && v.box.querySelector(".cmf-meter i");
  check("(2) the meter caps at 100 percent", m && /width:100\.0%/.test(m.getAttribute("style") || "")
    && /563 of 300 needed, 100 percent/.test(v.box.querySelector(".cmf-meter").getAttribute("aria-label")));
  check("(3) at 563 the trigger line says the trigger is met", /Ready to pull the trigger: the 300 trigger is met\./.test(v.text));
  check("(4) the bar is Sam's adopted bar, in words",
    /at least 3 districts, covering at least 25% of its courses, the outlines agree with each other, and no hold applies\. This bar was adopted on Dec 8, 2026, 4:12 PM PT\./.test(v.text));
  check("(4) no bar P, 40%, 8-outline or proposed wording", !/40%|8 outlines|bar P|proposed|not yet adopted/i.test(v.text));
  check("(5) the held line, exactly", /819 held: 710 outlines disagree, 61 over-merged, 48 split into outline groups\./.test(v.text));
  check("(5) the two ruled splits are named while they wait", /COMP M1038 and DENT M1105 are counted as split: split ruled Dec 8, 5:25 PM PT, not yet run\./.test(v.text));
  check("(5) no art umbrella, EMT merge or rulings-open words", !/art umbrella|EMT|ruling open|rulings open/i.test(v.text));
  check("(6) the cushion line, exactly", /216 of the 563 sit exactly on the bar\./.test(v.text));
  check("the card says the remint runs on the pinned list, not the card's set", /The remint itself runs on the pinned list of M-IDs filed for it \(kb\/reference\/mapped_mids\.json\), not on this count’s set\./.test(v.text));
  check("plain words: no glyph in the check", !/[←-⇿☀-➿\u{1F300}-\u{1FAFF}]/u.test(v.text));

  const at299 = await view(fixture(299, { split_pending: [] }));
  check("(3) at 299 the trigger line reads 1 more to reach 300", /1 more to reach 300\./.test(at299.text) && !/trigger is met/.test(at299.text));
  check("(5) with no split waiting, no split is named", !/counted as split/.test(at299.text));
  const at300 = await view(fixture(300));
  check("(3) at 300 the trigger line says the trigger is met", /Ready to pull the trigger: the 300 trigger is met\./.test(at300.text));
  check("(2) at 300 the figure reads 300 of 300 needed", txt(at300.box && at300.box.querySelector(".cmf-check-fig")) === "300 of 300 needed");

  const none = await view(null);
  check("(7) a missing file reads TBA and keeps the bar in words", none.box && txt(none.box.querySelector(".cmf-check-fig")) === "TBA"
    && /This bar was adopted on Dec 8, 2026/.test(none.text));
  check("the file is on the Pages allowlist", /^publish\?? kb\/status\/mapped_remint_readiness\.json$/m.test(fs.readFileSync(".github/pages_allowlist.txt", "utf8")));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0]));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
