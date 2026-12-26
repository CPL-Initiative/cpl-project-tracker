// The held codes (S695): the local subject codes the pile mint holds on, listed at #commons/subjects/held, and the job that
// opens the list. Sam, 2026-11-20: collection serves the M-IDs, fixes ranked by the M-ID cards they unblock.
//
// WHAT THIS GUARDS (each a way the view or its job would mislead the person deciding codes):
//   (1) ⭐ #commons/subjects/held opens the list from its address and reports that address;
//   (2) ⭐ the codes rank by the held courses each releases, descending, whatever order the file holds them in; the job's
//       note starts with the view's first row, and there is no job when a decision frees nothing;
//   (3) ⭐ the job on the Priority List opens what it counts (#commons/subjects/held), under the view's own title, and
//       counts only what a decision frees; the subjects list links to the view;
//   (4) a vote is labeled a suggestion with its votes, never a decision; a code with none says what fell short;
//   (5) a press on the subjects list's link moves the address; the table carries th scope and a labeled region, and
//       the view stores nothing;
//   (6) with no held file the goal's measure claims no figure and the job leaves, and the view says its file did not answer.
// The fixtures (tests/fixtures/held_subject_codes_fixture.json, local_subject_titles_fixture.json) stand in for the
// live files.
//
// Run from repo root: `npm test` (or `node tests/commons_subjects_held.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_jobs.js", "commons_front.js", "commons_subjects.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const FILES = {
  "kb/status/local_subject_titles.json": JSON.parse(fs.readFileSync("tests/fixtures/local_subject_titles_fixture.json", "utf8")),
  "kb/status/held_subject_codes.json": JSON.parse(fs.readFileSync("tests/fixtures/held_subject_codes_fixture.json", "utf8"))
};

function load(hash, files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root">Loading</div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window, o = {};
  let writes = 0;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { writes++; o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }, configurable: true });
  const all = Object.assign({}, FILES, files || {});
  w.fetch = function (url) {
    const hit = all[String(url)];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, writes: () => writes };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
/* The Priority List as data, over the committed files with this held file (null for none): the held job, the row its note
   starts with, and the goal's measure. */
async function model(held) {
  const p = await B.loadPage({ files: { "kb/status/held_subject_codes.json": held } }), jobs = p.F.jobItems(p.M, p.F.needsModel(p.M), {}), job = jobs.find((x) => x.key === "held");
  const start = /Start with: First row a decision frees: (\S+) at ([^.]+)\./.exec(job ? p.F.jobNote(job, 1, jobs.length) : "") || [];
  p.w.close();
  return { job: job, jobs: jobs.length, start: start.slice(1).join(" at "), held: p.F.GOAL_METRICS.courses_held_for_code(p.M) };
}

(async function () {
  /* (1)-(2), (4)-(5) the list from its address */
  let x = load("#commons/subjects/held");
  await x.M.boot(); await settle();
  let d = x.d;
  check("(1) ⭐ #commons/subjects/held opens the held codes", txt(d.getElementById("csb-h")) === "Pick a common subject code" && d.querySelectorAll(".csb-held").length === 1);
  check("(1) ⭐ the view reports its address", x.w.CPL_COMMONS_SUBJECTS.address() === "commons/subjects/held" && x.w.location.hash === "#commons/subjects/held");
  const rows = Array.from(d.querySelectorAll(".csb-held tbody tr"));
  const order = rows.map((r) => r.getAttribute("data-code"));
  check("(2) ⭐ the codes rank by the courses a decision frees, descending", JSON.stringify(order) === JSON.stringify(["TUTR", "CD", "HUSV"]));
  check("(2) each row shows the count it holds, and what a decision frees", rows.map((r) => r.children[1].firstChild.textContent).join(",") === "6,2,1"
    && /A decision frees 6\./.test(txt(rows[0].children[1])));
  /* S756 (Sam, 2026-11-29): the view leads with the ask, then the full held count. */
  const ask = d.getElementById("csb-held-ask"), notes = Array.from(d.querySelectorAll(".csb-note"));
  check("(2) ⭐ the view's first sentence is the ask: the codes a decision frees and the courses it frees, one save a code at a college",
    ask && notes[0] === ask && /^3 local codes need a common subject code; a decision frees 9 courses for an M-ID\. One save is for one local code at one college\./.test(txt(ask)), txt(ask));
  check("(2) the full held count follows the ask", /^In all, 9 courses the M-ID mint holds wait on 3 local subject codes \(4 college-and-code pairs\)/.test(txt(d.getElementById("csb-held-note")))
    && notes.indexOf(d.getElementById("csb-held-note")) > notes.indexOf(ask));
  /* A code whose held courses are all shell titles frees nothing, so it never leads (SHELL_HOLD in commons_front.js). */
  const shellFix = JSON.parse(JSON.stringify(FILES["kb/status/held_subject_codes.json"]));
  shellFix.codes.forEach((c) => { if (c.code === "TUTR") c.by_reason = { shell_title_no_convention: 6 }; });
  shellFix.totals.by_reason = { no_route_gives_a_subj4: 3, shell_title_no_convention: 6 };
  const sx = load("#commons/subjects/held", { "kb/status/held_subject_codes.json": shellFix });
  await sx.M.boot(); await settle();
  const srows = Array.from(sx.d.querySelectorAll(".csb-held tbody tr")).map((r) => r.getAttribute("data-code"));
  check("(2) ⭐ the first row is the first code a decision frees, never a shell-only code; shell-only codes come last",
    JSON.stringify(srows) === JSON.stringify(["CD", "HUSV", "TUTR"]), JSON.stringify(srows));
  check("(2) ⭐ with the shell titles held, the ask carries only what a decision frees (2 codes, 3 courses)",
    /^2 local codes need a common subject code; a decision frees 3 courses for an M-ID\./.test(txt(sx.d.getElementById("csb-held-ask"))), txt(sx.d.getElementById("csb-held-ask")));
  check("(2) a shell-only row says a decision frees none", /Shell titles only: a decision frees none\./.test(txt(sx.d.querySelector('.csb-held tbody tr[data-code="TUTR"]'))));
  /* Sam, 2026-11-29: the job's note says Start with the same row the held view leads with, code and college alike.
     Pinned on the shell fixture and on today's committed held file.
     S768n (2026-12-03): a file that holds shell titles only has no row a decision frees. The Priority List then has no
     held job; the view still leads with its first row. */
  async function sameFirst(held, label) {
    const v = load("#commons/subjects/held", { "kb/status/held_subject_codes.json": held });
    await v.M.boot(); await settle();
    const row = v.d.querySelector(".csb-held tbody tr"), code = row && row.querySelector("th").firstChild.textContent;
    const college = row && (/^(.*?) [\d,]+$/.exec(txt(row.children[2]).split("; ")[0]) || [])[1], lead = code + " at " + college, m = await model(held);
    const frees = held.codes.some((c) => Object.keys(c.by_reason || {}).some((k) => k !== "shell_title_no_convention" && c.by_reason[k] > 0));
    if (frees) check("(2) ⭐ the job's note starts with the held view's first row, same code and college (" + label + ": " + lead + ")", !!code && !!college && m.start === lead, m.start);
    else check("(2) ⭐ with nothing a decision frees there is no held job, and the view still leads with a row (" + label + ")", !m.job && m.jobs > 5 && !!code, JSON.stringify(m.job));
  }
  const shellOnly = JSON.parse(JSON.stringify(shellFix));
  shellOnly.codes.forEach((c) => { c.by_reason = { shell_title_no_convention: c.held }; });
  await sameFirst(shellFix, "shell fixture");
  await sameFirst(shellOnly, "shell titles only");
  await sameFirst(JSON.parse(fs.readFileSync("kb/status/held_subject_codes.json", "utf8")), "committed file");
  const tutr = rows[0];
  check("(2) the colleges using a code carry their counts", txt(tutr.children[2]) === "Alpha College 4; Beta College 2");
  check("(2) the printed name shows under the code", /Tutoring/.test(txt(tutr.querySelector("th .csb-sub"))));
  check("(2) example titles carry their college", /Supervised Tutoring \(Alpha College\)/.test(txt(tutr.children[3])));
  check("(4) ⭐ a vote is labeled a suggestion, not a decision, with its votes", /Suggestion, not a decision: EDUC, from the statewide vote \(9 votes, 78% share\)/.test(txt(tutr.children[4])));
  check("(4) the floor it missed is named", /9 votes under the floor of 100/.test(txt(tutr.children[4])) && /6 votes under the floor of 50/.test(txt(tutr.children[4])));
  check("(4) near entries are shown", /Near entries in the subject map: TUT \(Education\), TUTOR \(Education\)/.test(txt(tutr.children[4])));
  const cd = rows[1];
  check("(4) a code with no vote says what fell short and offers no suggestion", !/Suggestion/.test(txt(cd.children[4])) && /no statewide vote/.test(txt(cd.children[4])) && /2-character code/.test(txt(cd.children[4])));
  check("(5) every header cell carries a scope", Array.from(d.querySelectorAll(".csb-table th")).every((th) => th.getAttribute("scope")));
  check("(5) the table scrolls inside a labeled region", d.querySelector(".csb-held").parentNode.getAttribute("role") === "region" && !!d.querySelector(".csb-held").parentNode.getAttribute("aria-label"));
  check("(5) the view stores nothing", x.writes() === 0);
  check("(5) the rule is the held file's", /subject map's key form/.test(txt(d.querySelector(".csb-foot"))));
  check("(5) tokens only: no raw hex in the list's CSS", !/#[0-9a-fA-F]{3,8}\b/.test(x.w.CPL_COMMONS_SUBJECTS.CSS));

  /* (3), (5) the subjects list links to it, and a press moves the address */
  x = load("#commons/subjects");
  await x.M.boot(); await settle();
  d = x.d;
  const link = Array.from(d.querySelectorAll(".csb-stamp a")).find((a) => a.getAttribute("href") === "#commons/subjects/held");
  check("(3) the subjects list links to the held codes", !!link);
  link.dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await settle();
  check("(5) ⭐ a press opens the held codes at their address", x.w.location.hash === "#commons/subjects/held" && d.querySelectorAll(".csb-held tbody tr").length === 3);

  /* (3) the job on the Priority List */
  const m = await model(FILES["kb/status/held_subject_codes.json"]), job = m.job || {}, sm = await model(shellFix), sjob = sm.job || {};
  /* S756: the job reads the view's own title. */
  check("(3) ⭐ the job opens what it counts, under the view's own title", job.to === "#commons/subjects/held" && job.name === txt(d.getElementById("csb-h")) && job.name === "Pick a common subject code", job.to + " " + job.name);
  check("(3) the job names the codes and what a decision frees", job.n === 9 && job.metric === "3 local codes; a decision frees 9 courses for an M-ID", job.metric);
  check("(3) ⭐ with the shell titles held it counts only what a decision frees, and says the rest stay held", sjob.n === 3 && sjob.metric === "2 local codes; a decision frees 3 courses for an M-ID"
    && /^The 6 courses with practicum, seminar, apprenticeship and like titles stay held whatever is decided\./.test(sjob.holds), sjob.metric + " | " + sjob.holds);

  /* (6) no held file */
  const none = await model(null);
  check("(6) with no held file the goal's measure claims no figure and the job leaves, the others standing", m.held && m.held.n === 9 && none.held === null && !none.job && none.jobs > 5, JSON.stringify(none));
  x = load("#commons/subjects/held", { "kb/status/held_subject_codes.json": undefined });
  await x.M.boot(); await settle();
  check("(6) the held view says when its file cannot be read", /could not be read/.test(txt(x.d.querySelector(".csb-note"))));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "\n     " + String(r[2]).slice(0, 400))));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
