// The Subjects page's Generated title chip (Sam's standing rule, approved with Subjects job 6, Dec 3, 2026, 12:36 PM PT:
// "give any code without a printed heading a generated title on the fly, chipped generated, so those codes never reach
// the to-check queue"). kb/_build_local_subject_titles.py writes the title in `generated` with title_source "generated";
// a person's save of such a title carries "title_generated": true in its subject_decision value.
//
// WHAT THIS GUARDS (each a way the page would mislead a reviewer about where a title came from):
//   (1) ⭐ a builder-generated title shows its title and the word Generated, a muted chip with its meaning in its label;
//   (2) ⭐ a person's save marked title_generated shows the chip beside the saved title and the save's own line;
//   (3) ⭐ a printed title, and a person's save not marked generated, show no chip;
//   (4) ⭐ a generated code is not in the to-check list (#commons/subjects/disagree), and an untitled code still is;
//   (5) the chip's CSS is injected from the JS and uses tokens only, no raw color;
//   (6) ⭐ a not_read code with a generated title stays in the to-check list and shows Not read yet (Sam, 2026-12-03,
//       2:56 PM PT, item 3: the catalog was never read, so a reader miss must not vanish behind a generated title).
//
// Run from repo root: `npm test` (or `node tests/commons_subjects_generated.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const FIX = JSON.parse(fs.readFileSync("tests/fixtures/local_subject_titles_fixture.json", "utf8"));
FIX.columns = FIX.columns.concat(["generated"]);
const at = (k) => FIX.columns.indexOf(k);
FIX.colleges.forEach((c) => c.rows.forEach((r) => { while (r.length < FIX.columns.length) r.push(null); }));
const row = (slug, code) => FIX.colleges.find((c) => c.slug === slug).rows.find((r) => r[0] === code);
// alpha MATH: no printed heading, so the builder generated one.
row("alpha", "MATH")[at("generated")] = { title: "Mathematics (Noncredit)", from: "code_pattern", why: "the code reads MATH", confidence: null };
row("alpha", "MATH")[at("title_source")] = "generated";
// beta ENG stays untitled (no generated title in this file); beta WELD is saved below by a person, marked generated.
// beta ART: not_read (the catalog was never read for it), with a generated title. Sam, 2026-12-03, 2:56 PM PT, item 3:
// a not_read code stays counted in the to-check queue, so a reader miss does not vanish behind its generated title.
(function () {
  const beta = FIX.colleges.find((c) => c.slug === "beta"), art = beta.rows.find((r) => r[0] === "ENG").slice();
  art[0] = "ART"; art[at("title_state")] = "not_read"; art[at("title_source")] = "generated";
  art[at("generated")] = { title: "Art", from: "letters", why: "the letters of ART", confidence: null };
  beta.rows.push(art);
})();

const SAVES = [
  { course_id: "SUBJ:beta|WELD|credit", value: JSON.stringify({ local_title: "Welding", title_generated: true, decided_by: "Sam" }), reviewed_at: "2026-12-03T20:40:00Z", reviewer_label: "Sam" },
  { course_id: "SUBJ:alpha|WELD|credit", value: JSON.stringify({ local_title: "Welding Technology", decided_by: "Sam" }), reviewed_at: "2026-12-03T20:41:00Z", reviewer_label: "Sam" }
];

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_jobs.js", "commons_front.js", "commons_subjects.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const FILES = {
  "kb/status/commons.json": JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8")),
  "kb/status/program-requirements.json": JSON.parse(fs.readFileSync("kb/status/program-requirements.json", "utf8")),
  "kb/status/commons_data.json": JSON.parse(fs.readFileSync("kb/status/commons_data.json", "utf8")),
  "kb/reference/industry_credential_skills.json": JSON.parse(fs.readFileSync("kb/reference/industry_credential_skills.json", "utf8")),
  "kb/status/local_subject_titles.json": FIX
};

function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root">Loading</div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window, o = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }, configurable: true });
  w.CPL_SESSION = { get: () => null, isFresh: () => false, ensureFresh: () => Promise.resolve(null),
    authHeaders: (extra) => Object.assign({ apikey: "ANON", Authorization: "Bearer ANON" }, extra || {}), viewAddress: () => {} };
  w.fetch = function (url) {
    url = String(url);
    if (url.indexOf("supabase.co") >= 0) {
      const rows = /field=eq\.subject_decision&/.test(url) ? SAVES : [];
      return Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, json: () => Promise.resolve(JSON.parse(JSON.stringify(rows))) });
    }
    const hit = FILES[url];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
const chipOf = (tr) => tr && tr.querySelector('.csb-chip[data-state="generated"]');

(async function () {
  const a = load("#commons/subjects/alpha");
  await a.M.boot(); await settle();
  const math = a.d.querySelector('.csb-codes tr[data-code="MATH"]'), engl = a.d.querySelector('.csb-codes tr[data-code="ENGL"]');
  const aweld = a.d.querySelector('.csb-codes tr[data-code="WELD"]');
  const mc = chipOf(math), mcell = math && math.querySelector('td[data-generated="title"]');
  check("(1) ⭐ a generated title shows its title and the word Generated",
    mcell && /^Mathematics \(Noncredit\) Generated$/.test(txt(mcell)) && mc && txt(mc) === "Generated", txt(math));
  check("(1) the chip says what it means in its label, and no reason chip stands beside it",
    mc && /^Generated\. No heading is printed for this code, so COBI generated this title\./.test(mc.getAttribute("aria-label"))
    && mc.getAttribute("role") === "note" && math && !math.querySelector('.csb-chip[data-state="not_in_catalog"]'), mc && mc.getAttribute("aria-label"));
  check("(3) ⭐ a printed title shows no chip", engl && !chipOf(engl) && /English/.test(txt(engl)));
  check("(3) ⭐ a person's save not marked generated shows no chip", aweld && aweld.getAttribute("data-saved") === "yes" && !chipOf(aweld), txt(aweld));

  const b = load("#commons/subjects/beta");
  await b.M.boot(); await settle();
  const bweld = b.d.querySelector('.csb-codes tr[data-code="WELD"]'), beng = b.d.querySelector('.csb-codes tr[data-code="ENG"]');
  const wcell = bweld && bweld.querySelector('td[data-saved="title"]');
  check("(2) ⭐ a person's save marked title_generated shows the saved title, the chip and the save's line",
    wcell && /^Welding Generated Saved by a person/.test(txt(wcell)) && chipOf(bweld), txt(wcell));
  check("(3) an untitled code with no generated title shows no Generated chip", beng && !chipOf(beng), txt(beng));

  const q = load("#commons/subjects/disagree");
  await q.M.boot(); await settle();
  const codes = Array.from(q.d.querySelectorAll(".csb-codes tbody tr[data-code]")).map((tr) => tr.closest("tr").getAttribute("data-code"));
  check("(4) ⭐ a generated code is not in the to-check list", codes.indexOf("MATH") < 0, codes.join(","));
  check("(4) ⭐ an untitled code with no generated title still is", codes.indexOf("ENG") >= 0, codes.join(","));
  check("(4) a code a person saved, generated or not, is not in it", codes.indexOf("WELD") < 0, codes.join(","));
  check("(6) ⭐ a not_read code with a generated title is still in the to-check list", codes.indexOf("ART") >= 0, codes.join(","));
  const qart = q.d.querySelector('.csb-codes tr[data-code="ART"]');
  check("(6) it shows its generated title, the Generated chip and the Not read yet chip",
    qart && chipOf(qart) && qart.querySelector('.csb-chip[data-state="not_read"]') && /Art Generated Not read yet/.test(txt(qart)), txt(qart));

  const css = Array.from(a.d.querySelectorAll("style")).map((s) => s.textContent).join("\n");
  const rule = (css.match(/\.csb-chip\[data-state='generated'\][^}]*\}/) || [""])[0];
  check("(5) the chip's CSS is injected from the JS, in tokens only", rule && /var\(--cmn-/.test(rule) && !/#[0-9a-fA-F]{3,6}\b/.test(rule), rule);

  let fail = 0;
  results.forEach(([n, ok, d]) => { console.log((ok ? "  ok  " : "FAIL  ") + n + (ok || d == null ? "" : "\n      " + String(d).slice(0, 300))); if (!ok) fail++; });
  console.log((results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})();
