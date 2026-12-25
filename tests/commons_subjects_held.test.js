// The Subjects card's held codes (S695): the local subject codes the pile mint holds on, at #commons/subjects/held.
// Sam, 2026-11-20: collection serves the M-IDs, fixes ranked by the M-ID cards they unblock.
//
// WHAT THIS GUARDS (each a way the view would mislead the person deciding codes):
//   (1) ⭐ #commons/subjects/held opens the list from its address and reports that address;
//   (2) ⭐ the codes rank by the held courses each releases, descending, whatever order the file holds them in;
//   (3) ⭐ the Subjects card's figure opens what it counts (#commons/subjects/held), and the subjects list links there;
//   (4) a vote is labeled a suggestion with its votes, never a decision; a code with none says what fell short;
//   (5) a press on the subjects list's link moves the address; the table carries th scope and a labeled region, and
//       the view stores nothing;
//   (6) a missing held file reads TBA on the card and the page still draws.
// The fixtures (tests/fixtures/held_subject_codes_fixture.json, local_subject_titles_fixture.json) stand in for the
// live files.
//
// Run from repo root: `npm test` (or `node tests/commons_subjects_held.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_jobs.js", "commons_front.js", "commons_subjects.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const FILES = {
  "kb/status/commons.json": JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8")),
  "kb/status/program-requirements.json": JSON.parse(fs.readFileSync("kb/status/program-requirements.json", "utf8")),
  "kb/status/commons_data.json": JSON.parse(fs.readFileSync("kb/status/commons_data.json", "utf8")),
  "kb/reference/industry_credential_skills.json": JSON.parse(fs.readFileSync("kb/reference/industry_credential_skills.json", "utf8")),
  "kb/status/local_subject_titles.json": JSON.parse(fs.readFileSync("tests/fixtures/local_subject_titles_fixture.json", "utf8")),
  "kb/status/held_subject_codes.json": JSON.parse(fs.readFileSync("tests/fixtures/held_subject_codes_fixture.json", "utf8"))
};

function load(hash, files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root">Loading</div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window, o = {}; w.CPL_COMMONS_FRONT_PAGE = true;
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

(async function () {
  /* (1)-(2), (4)-(5) the list from its address */
  let x = load("#commons/subjects/held");
  await x.M.boot(); await settle();
  let d = x.d;
  check("(1) ⭐ #commons/subjects/held opens the held codes", txt(d.getElementById("csb-h")) === "Pick a common subject code" && d.querySelector(".cmf-card") === null);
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
     Pinned on the shell fixture and on today's committed held file. */
  async function sameFirst(files, label) {
    const v = load("#commons/subjects/held", files);
    await v.M.boot(); await settle();
    const row = v.d.querySelector(".csb-held tbody tr");
    const code = row && row.querySelector("th").firstChild.textContent, college = row && (/^(.*?) [\d,]+$/.exec(txt(row.children[2]).split("; ")[0]) || [])[1];
    const f = load("#commons", files);
    await f.M.boot(); await settle();
    const li = f.d.querySelector('#cmf-jobs-list > li[data-job="held"]');
    if (li) li.querySelector(".cmf-job-pick").dispatchEvent(new f.w.MouseEvent("click", { bubbles: true, cancelable: true }));
    const start = (/Start with: First row a decision frees: (\S+) at ([^.]+)\./.exec(txt(f.d.getElementById("cmf-note"))) || []);
    /* S768n (2026-12-03): a file that holds shell titles only has no row a decision frees. The Jobs list then has no
       held job and no Start line; the view still leads with its first row. Otherwise the two name the same row. */
    let frees = 0;
    (files["kb/status/held_subject_codes.json"].codes || []).forEach((c) => { for (const k in (c.by_reason || {})) if (k !== "shell_title_no_convention") frees += c.by_reason[k]; });
    if (!frees) {
      check("(2) ⭐ with nothing a decision frees, the Jobs list has no held job and no Start line (" + label + ")", !li && !start.length && !!code);
      return;
    }
    check("(2) ⭐ the job's note starts with the held view's first row, same code and college (" + label + ": " + code + " at " + college + ")",
      !!code && !!college && start[1] === code && start[2] === college);
  }
  await sameFirst({ "kb/status/held_subject_codes.json": shellFix }, "shell fixture");
  await sameFirst({ "kb/status/held_subject_codes.json": JSON.parse(fs.readFileSync("kb/status/held_subject_codes.json", "utf8")) }, "committed file");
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

  /* (3) the card's figure on the front page */
  x = load("#commons");
  await x.M.boot(); await settle();
  const card = x.d.querySelector('.cmf-card[data-key="subjects"]');
  /* S756: the link reads the job's name, the view's own title, with the held count beside it. */
  const fig = card && card.querySelector("#cmf-subj-held a");
  check("(3) ⭐ the card's line opens what it counts, under the job's name", fig && fig.getAttribute("href") === "#commons/subjects/held" && txt(fig) === "Pick a common subject code"
    && /^Pick a common subject code: 9 held courses sit under 3 local subject codes\./.test(txt(card.querySelector("#cmf-subj-held"))), fig && txt(card.querySelector("#cmf-subj-held")));
  check("(3) the card names the codes and what a decision releases", /sit under 3 local subject codes\. A common subject code decision releases \d+ of them/.test(txt(card)), txt(card).slice(0, 600));
  check("(3) the card's link row opens the held codes", Array.from(card.querySelectorAll(".cmf-links a")).some((a) => a.getAttribute("href") === "#commons/subjects/held"));

  /* (6) no held file */
  x = load("#commons", { "kb/status/held_subject_codes.json": undefined });
  await x.M.boot(); await settle();
  const sc = x.d.querySelector('.cmf-card[data-key="subjects"]');
  check("(6) a missing held file reads TBA and the page still draws", sc && /common subject code: TBA/.test(txt(sc)) && x.d.querySelectorAll(".cmf-card").length === 10);
  x = load("#commons/subjects/held", { "kb/status/held_subject_codes.json": undefined });
  await x.M.boot(); await settle();
  check("(6) the held view says when its file cannot be read", /could not be read/.test(txt(x.d.querySelector(".csb-note"))));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0]));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
