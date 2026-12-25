// PR C1: the Commons shows what Sam already ruled (Sam, 2026-12-01, 3:34 to 3:42 PM PT: the Priority List did not show
// that he ruled on a card or on items inside it, and he does not want to re-open settled calls; "small is good").
//
// WHAT THIS GUARDS (each a way a settled call would read as open, or a figure would count it twice):
//   (R1) ⭐ with the 24 approved held-code saves waiting (kb/reference/rulings_waiting.json) and no live row, job 1
//        reads 2 codes and 2 courses, with "N more ruled Dec 1, waiting to apply" in its metric (the real files). N
//        was 21 when written; the nightly sync of 2026-12-02 (be0fd9d2) released 51 courses from the held list once
//        #4057's saves landed, so N is read from the page and must equal the Detailed View's marked rows (S763);
//   (R2) ⭐ a ruled row in Detailed View carries "Sam ruled Dec 1", linked to a source that passes safeHref, with the
//        words "waiting for COBI to apply" while no live row matches;
//   (R3) ⭐ once the live rows exist the entries read applied and the count does not move (no double subtraction);
//        the tail loses "waiting";
//   (R4) a job with every item ruled leaves the list;
//   (R5) Accounting: the four codes carry "Replaces the Nov 24 Business save", applied once the live row reads
//        Accounting;
//   (R6) a failed live read leaves every entry waiting, as the file says;
//   (R7) nothing reads reviewer_email, and no text counts a person's confirm.
// Run from repo root: `npm test` (or `node tests/commons_ruled_marker.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const SRC = { front: fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8"), subj: fs.readFileSync("commons_subjects.js", "utf8"), router: fs.readFileSync("commons.js", "utf8") };
const SCRIPTS = [fs.readFileSync("commons_progress.js", "utf8"), fs.readFileSync("commons_program_records.js", "utf8"), SRC.front, SRC.subj, SRC.router];
const RULINGS = J("kb/reference/rulings_waiting.json");
/* S764: since #4082 the pile mint routes a noncredit course by its band's save, so Coastline SPED C022N, the last
   ruled code the committed held list still showed, is released, and the real files hold no ruled row to mark. The
   marker checks run on the committed held list plus that one row as it stood before #4082 (CCC000444207, held
   no_route_gives_a_subj4, ruled DSPN on Dec 1), so they keep a row to mark whatever the nightly sync releases. */
const HELD_REAL = J("kb/status/held_subject_codes.json");
const HELD_FIX = JSON.parse(JSON.stringify(HELD_REAL));
HELD_FIX.codes = HELD_FIX.codes.filter((c) => c.code !== "SPED").concat([{ code: "SPED", key: "SPED", held: 1, pairs: 1, spellings: ["SPED"], printed_names: ["Special Education"],
  by_reason: { no_route_gives_a_subj4: 1 }, near_entries: [], statewide_vote: null, subject_map: {}, suggestion: null,
  colleges: [{ college: "Coastline Community College", control_numbers: ["CCC000444207"], held: 1, printed_name: "Special Education",
    reasons: ["no_route_gives_a_subj4"] }], examples: [{ college: "Coastline Community College", title: "Art" }] }]);
/* S764 (Sam, 2026-12-02): only CCSF HLTH 5000 CPR goes to HLSN, by a course-level save, so once the nightly sync
   reads it the real held list drops CCSF's HLTH row too. The unruled row the checks need is pinned here as it stood
   (CCC000613705, route_i_below_its_floor), so (R1) to (R3) do not move with the sync. */
HELD_FIX.codes = HELD_FIX.codes.filter((c) => c.code !== "HLTH").concat([{ code: "HLTH", key: "HLTH", held: 1, pairs: 1,
  spellings: ["HLTH"], printed_names: ["Community & Public Health"], by_reason: { route_i_below_its_floor: 1 }, near_entries: [],
  statewide_vote: null, subject_map: {}, suggestion: null,
  colleges: [{ college: "City College of San Francisco", control_numbers: ["CCC000613705"], held: 1, printed_name: "Community & Public Health",
    reasons: ["route_i_below_its_floor"] }], examples: [{ college: "City College of San Francisco", title: "CPR" }] }]);
const FIX = { "kb/status/held_subject_codes.json": HELD_FIX };
const REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/";
const ME = { email: "a@rccd.edu", access_token: "tok.en.x", refresh_token: "r" };
const safeHref = (h) => typeof h === "string" && (/^#[A-Za-z0-9_.~\/-]+$/.test(h) || /^https:\/\//.test(h));

/* The live rows the approved saves become once #4057 applies, with Sam's Accounting filing on top when asked. */
function liveRows(acct) {
  const rows = RULINGS.rulings.filter((e) => e.job === "held").map((e) => ({ course_id: e.item_key, field: e.field, value: JSON.stringify(Object.assign({ decided_by: "Sam", decided_at: "2026-12-01" }, e.value)), reviewed_at: "2026-12-02T03:00:00Z" }));
  ["ACC", "ACCT", "ACCTG", "ACTG"].forEach((c) => rows.push({ course_id: "_SUBJ_DISC::" + c, field: "subject_discipline_confirm", value: acct ? "Accounting" : "Business", reviewed_at: "2026-11-24T12:46:40Z" }));
  return rows;
}

function load(hash, opt) {
  opt = opt || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}, asked = []; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true, writable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { get: () => ME, isFresh: () => true, ensureFresh: () => Promise.resolve(ME), viewAddress: () => {},
    authHeaders: (x) => Object.assign({ apikey: "ANON", Authorization: "Bearer " + ME.access_token }, x || {}) };
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
    if (url.indexOf(REST) === 0) {
      asked.push(decodeURIComponent(url));
      if (opt.restFails) return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve([]) });
      const rows = opt.rows || [];
      /* The id list runs to the parenthesis that closes it: a held title may hold its own, as in "(ACE CR)" (main red, 2026-12-12). */
      const ids = /course_id=in\.\((.*)\)(?=&|$)/.exec(decodeURIComponent(url));
      const field = /field=eq\.([a-z_]+)/.exec(url);
      return ok(rows.filter((r) => (!field || r.field === field[1]) && (!ids || ids[1].indexOf('"' + r.course_id + '"') >= 0)
        && (url.indexOf("course_id=like.") < 0 || String(r.course_id).indexOf(decodeURIComponent(/course_id=like\.([^&]*)/.exec(url)[1]).replace(/%$/, "")) === 0)));
    }
    const path = url.split("?")[0];
    if (opt.files && path in opt.files) return opt.files[path] ? ok(opt.files[path]) : Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    if (fs.existsSync(path) && /\.json$/.test(path)) return ok(J(path));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  w.CPL_TABS = { loadScript: (src, name, cb) => cb() };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, asked };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 80; i++) await tick(); }
const job = (x, key) => x.d.querySelector('#cmf-jobs-list > li[data-job="' + key + '"]');
const metric = (x, key) => txt((job(x, key) || { querySelector: () => null }).querySelector(".cmf-job-m"));
const click = (x, el) => { el.dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); };

(async function () {
  /* (R1) the real files, no live row */
  let x = load("#commons", { files: FIX });
  await x.M.boot(); await settle();
  const want = metric(x, "held");
  const m1 = /^1 local code; a decision frees 1 course for an M-ID; acted on (\d+) more, latest Dec 1, 2026, waiting to apply$/.exec(want || "");
  const N = m1 ? Number(m1[1]) : -1;
  check("(R1) ⭐ job 1 reads 1 code and 1 course, Acted on N more, latest Dec 1, 2026, waiting to apply", N >= 1 && N <= 21, want);
  const R = x.w.CPL_COMMONS_RULINGS;
  check("(R1) every held entry reads waiting while no live row exists", R.list().filter((e) => e.job === "held").every((e) => e.state === "waiting") && R.list().length === RULINGS.rulings.length);

  /* (R2) the marker in Detailed View */
  click(x, job(x, "held").querySelector(".cmf-job-dv"));
  await settle();
  const marks = Array.from(x.d.querySelectorAll("#cmf-bar .cmf-ruled"));
  check("(R2) ⭐ the ruled rows in Detailed View carry Acted on this Dec 1, 2026, waiting for COBI to apply", marks.length === N && N >= 1 && marks.every((m) => txt(m) === "Acted on this Dec 1, 2026, waiting for COBI to apply."), marks.length + " " + txt(marks[0]));
  check("(R2) ⭐ each marker links its source, and the link passes safeHref", marks.length && marks.every((m) => { const a = m.querySelector("a"); return a && safeHref(a.getAttribute("href")); }));
  const unruled = Array.from(x.d.querySelectorAll("#cmf-bar tbody tr[data-item]")).filter((tr) => !tr.querySelector(".cmf-ruled")).map((tr) => tr.getAttribute("data-item")).sort();
  check("(R2) the one row with no ruling is CCSF's HLTH (Berkeley City's MMDI is released by its band save since #4082)", unruled.join(",") === "HLTH", unruled.join(","));
  /* (R8) Sam, 2026-12-02, 3:20 and 3:22 PM PT: any action reads "Acted on this Mon D, YYYY"; the latest shows collapsed
     and the earlier ones open under it; a job he acted on gets a prompt that opens with what he did, leaves the finished
     step out and asks only for the next need, from the same pillar states as the marks. */
  {
    const F = x.w.CPL_COMMONS_FRONT;
    check("(R8) the date reads Mon D, YYYY", F.actDay("2026-12-02") === "Dec 2, 2026" && F.actDay("2026-11-09T15:01:58Z") === "Nov 9, 2026", F.actDay("2026-12-02"));
    const two = F.rulingMark([{ date: "2026-12-01", who: "Sam", state: "applied", words: "Approved: PHTO files under PHOT." },
      { date: "2026-12-02", who: "Sam", state: "waiting", words: "Replaced: PHTO files under PHOT2." }]);
    const lead = two.firstChild;
    const more = two.querySelector("details.cmf-acted-more");
    check("(R8) ⭐ collapsed, the marker shows the latest action; Earlier actions lists the rest with their dates",
      txt(lead) === "Acted on this Dec 2, 2026" && more && !more.open && txt(more.querySelector("summary")) === "Earlier actions" &&
      txt(more.querySelector("li")) === "Dec 1, 2026: Approved: PHTO files under PHOT.", txt(two));
    // The base note's examples, from the one rule (jobStates).
    const cor = F.jobStates({ key: "cor", pillar: "Collect" }), pick = F.jobStates({ key: "held", pillar: "Curate" });
    check("(R8) ⭐ one rule: COR reads Collect needs action, Curate and Connect wait on Collect; a subject pick reads Curate needs action",
      cor.Collect === "needs action" && cor.Curate === "waits on Collect" && cor.Connect === "waits on Collect"
        && pick.Collect === "done" && pick.Curate === "needs action" && pick.Connect === "waits on Curate", JSON.stringify([cor, pick]));
    const items = Array.from(x.d.querySelectorAll("#cmf-jobs-list > li"));
    check("(R8) ⭐ every Priority List item shows three marks, Collect, Curate and Connect, each in words with its aria-label, and no single pillar tag",
      items.length > 0 && items.every((li) => { const ms = Array.from(li.querySelectorAll(".cmf-job-tags .cmf-job-mark"));
        return ms.map((m) => m.getAttribute("data-pillar")).join() === "Collect,Curate,Connect" && !li.querySelector(".cmf-pill")
          && ms.every((m) => m.getAttribute("aria-label") === txt(m) && /^(Collect|Curate|Connect): (needs action|waits on (Collect|Curate)|done)$/.test(txt(m))); }),
      items.slice(0, 2).map((li) => txt(li.querySelector(".cmf-job-tags"))).join(" | "));
    check("(R8) each item's marks are its job's states from the same rule",
      items.every((li) => { const k = li.getAttribute("data-job"), pl = li.getAttribute("data-pillar"), st = F.jobStates({ key: k, pillar: pl });
        return Array.from(li.querySelectorAll(".cmf-job-mark")).every((m) => st[m.getAttribute("data-pillar")] === m.getAttribute("data-state")); }));
    check("(R8) blocks the next wave stays", !items.some((li) => li.getAttribute("data-wave") === "yes") || items.filter((li) => li.getAttribute("data-wave") === "yes").every((li) => /blocks the next wave/.test(txt(li))));
    const cards = Array.from(x.d.querySelectorAll(".cmf-cardmarks[data-card-marks]")).filter((m) => m.querySelector(".cmf-mark"));
    /* The full open-job list, the jobs under COBI is working on included (cor in S777; topfix, nosubj and signin since
       S778's job rulings): the cards read it, the numbered list is Sam's part of it. */
    const DLJ = (x.w.CPL_COMMONS_FRONT.droplist || {}).JOBS;
    const CS = F.cardStates(DLJ && DLJ.all ? DLJ.all : Array.from(items).map((li) => ({ key: li.getAttribute("data-job"), pillar: li.getAttribute("data-pillar") })));
    check("(R8) the card marks read the same rule: three marks per card, each its jobs' strongest state",
      cards.length > 0 && cards.every((m) => { const k = m.getAttribute("data-card-marks"), ms = Array.from(m.querySelectorAll(".cmf-mark"));
        return ms.length === 3 && ms.every((e) => CS[k] && CS[k][e.getAttribute("data-pillar")] === e.getAttribute("data-state")); }),
      cards.map((m) => m.getAttribute("data-card-marks") + "=" + txt(m)).join(" | "));
    const acted = job(x, "held").querySelector(".cmf-job-acted");
    check("(R8) ⭐ the held item Acted on carries Acted on this Dec 1, 2026 collapsed, earlier actions in its expander",
      acted && /^Acted on this Dec 1, 2026: approved: /.test(txt(acted.querySelector(".cmf-acted-lead"))) && (!acted.querySelector("details") || !acted.querySelector("details").open), acted && txt(acted).slice(0, 200));
    const li = job(x, "held");
    click(x, li.querySelector(".cmf-job-pick"));
    await settle();
    const note = txt(x.d.getElementById("cmf-note")).replace(/ COBI, lightning/, "\nCOBI, lightning");
    const raw = x.d.getElementById("cmf-note").textContent;
    check("(R8) ⭐ a job Acted on gets a prompt that opens with what he did",
      /^COBI, lightning round: job \d+ of \d+ \(held\) on CPL Commons \(Curate\)\.\nActed on this Dec 1, 2026: approved: [A-Z]+ at [^;]+ files under [A-Z]+/.test(raw), raw.slice(0, 300));
    check("(R8) ⭐ it leaves the finished step out and names the next one from the pillar states",
      !/I can rule on:/.test(raw) && /\nJob: .+, what is still open\.\n/.test(raw) && raw.indexOf("\nNext need: " + F.nextNeed({ key: "held", pillar: "Curate" }) + ".\n") >= 0
        && /\nNext need: Curate: needs action; Connect: waits on Curate\.\n/.test(raw), raw);
    const fresh = F.jobNote({ key: "nojob", pillar: "Collect", name: "X", metric: "1 item", counted: "c", first: "f", rule: "r", holds: "h", to: "#x" }, 1, 1);
    check("(R8) a job Sam has not acted on keeps the full prompt", /I can rule on: r/.test(fresh) && !/Acted/.test(fresh), fresh);
  }

  /* (R3) the rows land: applied, no double subtraction */
  x = load("#commons", { rows: liveRows(false), files: FIX });
  await x.M.boot(); await settle();
  const L = x.w.CPL_COMMONS_RULINGS.list();
  check("(R3) ⭐ with a live row for each key, every held entry reads applied", L.filter((e) => e.job === "held").every((e) => e.state === "applied"), L.filter((e) => e.state !== "applied").map((e) => e.item_key).join(","));
  check("(R3) ⭐ the count does not move and the tail loses waiting", metric(x, "held") === "1 local code; a decision frees 1 course for an M-ID; acted on " + N + " more, latest Dec 1, 2026", metric(x, "held"));
  check("(R5) a Business row is not the Accounting ruling: those entries stay waiting", L.filter((e) => e.job === "statewide").every((e) => e.state === "waiting"));

  /* (R4) every item ruled: the job leaves */
  const more = JSON.parse(JSON.stringify(RULINGS));
  more.rulings.push({ job: "held", item_key: "SUBJ:city_college_of_san_francisco|HLTH|credit", field: "subject_decision", slug: "city_college_of_san_francisco", college: "City College of San Francisco", code: "HLTH", date: "2026-12-01", who: "Sam", words: "t", value: { common_code: "HLTH" }, source: "#commons/subjects/held", replaces: null });
  more.rulings.push({ job: "held", item_key: "SUBJ:berkeley_city|MMDI|credit", field: "subject_decision", slug: "berkeley_city", college: "Berkeley City College", code: "MMDI", date: "2026-12-01", who: "Sam", words: "t", value: { common_code: "MULT" }, source: "#commons/subjects/held", replaces: null });
  x = load("#commons", { files: Object.assign({ "kb/reference/rulings_waiting.json": more }, FIX) });
  await x.M.boot(); await settle();
  check("(R4) a job with every item ruled leaves the list", !job(x, "held") && !!job(x, "titles"), metric(x, "held"));

  /* (R5) Accounting */
  const acct = x.w.CPL_COMMONS_RULINGS.at("statewide", ["ACCT"], "", "");
  check("(R5) the four Accounting codes each have a ruling", ["ACC", "ACCT", "ACCTG", "ACTG"].every((c) => x.w.CPL_COMMONS_RULINGS.at("statewide", [c], "", "").length === 1));
  check("(R5) the Accounting marker names the save it replaces", txt(x.w.CPL_COMMONS_RULINGS.mark(acct)) === "Acted on this Dec 1, 2026: Accounting. Replaces the Nov 24, 2026 Business save, waiting for COBI to apply.", txt(x.w.CPL_COMMONS_RULINGS.mark(acct)));
  x = load("#commons", { rows: liveRows(true) });
  await x.M.boot(); await settle();
  const ap = x.w.CPL_COMMONS_RULINGS.at("statewide", ["ACCT"], "", "");
  check("(R5) once the live row reads Accounting, the marker reads applied", ap[0] && ap[0].state === "applied" && txt(x.w.CPL_COMMONS_RULINGS.mark(ap)) === "Acted on this Dec 1, 2026: Accounting. Replaces the Nov 24, 2026 Business save.", txt(x.w.CPL_COMMONS_RULINGS.mark(ap)));

  /* (R6) a failed live read */
  x = load("#commons", { restFails: true, files: FIX });
  await x.M.boot(); await settle();
  check("(R6) a failed live read leaves every entry waiting and the list as the files say", x.w.CPL_COMMONS_RULINGS.list().every((e) => e.state === "waiting") && metric(x, "held") === want
    && /HTTP 500/.test(x.w.CPL_COMMONS_RULINGS.RULED.error), metric(x, "held"));

  /* (R7) */
  const block = SRC.front.slice(SRC.front.indexOf("var RULED = {"), SRC.front.indexOf("window.CPL_COMMONS_RULINGS ="));
  const rq = x.asked.filter((u) => u.indexOf("_SUBJ_DISC::ACC") >= 0);
  check("(R7) the rulings reader asks for no reviewer_email", rq.length > 0 && !/reviewer_email/.test(block) && rq.every((u) => !/reviewer_email/.test(u)), x.asked.filter((u) => /reviewer_email/.test(u)).slice(0, 2).join(" | "));
  check("(R7) no text says confirmed by a person", !/confirmed by a person/i.test(SRC.front + SRC.subj));
  check("(R7) every entry's source passes safeHref", RULINGS.rulings.every((e) => safeHref(e.source)));

  let pass = 0;
  results.forEach((r) => { console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")); if (r[1]) pass++; });
  console.log(pass + "/" + results.length + " passed");
  if (pass !== results.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
