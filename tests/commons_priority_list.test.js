// The Commons Priority List (Sam, 2026-11-30, his calls of 6:12, 6:18 and 6:19 AM PT, the Priority List note): the
// Jobs sidebar renamed, a Detailed View bar on the front page for each job, a row's panel beside the list.
//
// WHAT THIS GUARDS (each a way the list would send a person off the page, lose the place, or hide a save):
//   (P1) ⭐ Detailed View on Pick a common subject code opens the bar on the front page: the address is
//        #commons/jobs/held/view/<item> (the key; Clarity, 2026-12-07), never #commons/subjects/held, and #commons-root keeps the front page;
//   (P2) ⭐ the bar holds only the codes a decision frees, most-freeing first, the first selected and focused;
//        shell-title-only codes are absent; all the explanation sits in one closed details;
//   (P3) ⭐ a row's Open puts its panel beside the Priority List (never over it); where the window is short the list
//        is a number rail, the selected number marked; a wide window keeps the list. The held job's number is its place
//        on the ranked list (S812, COBIx's audit of Dec 15: the rank sets the order), read from the list, never assumed 1;
//   (P4) ⭐ Escape closes the topmost surface only, and focus returns to what opened it;
//   (P5) ⭐ a college-level common code save in the row panel moves the bar's count and the Priority List's metric at
//        once; a statewide filing says it goes live in tonight's update;
//   (P6) ⭐ a reload of the older #commons/jobs/<n>/view/<item>/panel, n the held job's number, restores the bar, the
//        selection and the panel (an item whose code holds a slash included), and browser Back closes the panel, then the bar;
//   (P7) ⭐ Next job closes the bar and the row panel, selects the next job (the one after the held job), opens neither,
//        lands on its row;
//   (P8) ⭐ the area bots come from kb/reference/cobi_area_bots.json, never from the scripts;
//   (P9) every new control is a 24px target at least.
// Run from repo root: `npm test` (or `node tests/commons_priority_list.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const SRC = { front: fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8"), subj: fs.readFileSync("commons_subjects.js", "utf8"), router: fs.readFileSync("commons.js", "utf8") };
const SCRIPTS = [fs.readFileSync("commons_progress.js", "utf8"), fs.readFileSync("commons_program_records.js", "utf8"), SRC.front, SRC.subj, SRC.router];
const BOTS = J("kb/reference/cobi_area_bots.json");
const FIX = J("tests/fixtures/local_subject_titles_fixture.json");
FIX.common_codes = { BIOL: "Biology", ENGL: "English", KINE: "Kinesiology", MATH: "Mathematics", WELD: "Welding" };
FIX.title_case = J("kb/status/local_subject_titles.json").title_case;
/* A local code with a slash (ES/L) at Beta, so the address must carry it as one part. */
FIX.colleges.find((c) => c.slug === "beta").rows.push(["ES/L", null, 2, 2, "both", null, null, "not_read", null, null, null, 2, 0]);
const reasons = (n, r) => Array.from({ length: n }, () => r);
const HELD = {
  _rule: "held rule", _sources: { plan_date: "2026-11-22" },
  totals: { held: 15, codes: 4, pairs: 4, top_20_release: 15, by_reason: { shell_title_no_convention: 6 } },
  codes: [
    { key: "OTA", code: "OTA", held: 3, pairs: 1, spellings: ["OTA"], printed_names: [], by_reason: { shell_title_no_convention: 3 },
      colleges: [{ college: "Alpha College", held: 3, reasons: reasons(3, "shell_title_no_convention") }] },
    { key: "MATH", code: "MATH", held: 5, pairs: 1, spellings: ["MATH"], printed_names: [], by_reason: { shell_title_no_convention: 3, no_route_gives_a_subj4: 2 },
      colleges: [{ college: "Alpha College", held: 5, reasons: reasons(3, "shell_title_no_convention").concat(reasons(2, "no_route_gives_a_subj4")) }] },
    { key: "WELD", code: "WELD", held: 4, pairs: 1, spellings: ["WELD"], printed_names: ["Welding"], by_reason: { no_route_gives_a_subj4: 4 },
      colleges: [{ college: "Beta College", held: 4, reasons: reasons(4, "no_route_gives_a_subj4") }] },
    { key: "ES/L", code: "ES/L", held: 3, pairs: 1, spellings: ["ES/L"], printed_names: [], by_reason: { route_i_below_its_floor: 3 },
      colleges: [{ college: "Beta College", held: 3, reasons: reasons(3, "route_i_below_its_floor") }] }]
};
const SW = {
  _rule: "sw", totals: { codes: 1, colleges: 2, pairs: 2, courses: 10, one_college: 0 }, self_recall: [],
  common_codes: [["MATH", "Mathematics"], ["WELD", "Welding"]],
  codes: [{ code: "MATH", spellings: ["MATH"], colleges: [["Alpha College", 3]], filing: null, "class": "titles",
    recommend: { common: "MATH", discipline: "Mathematics", confidence: 0.4, why: "titles", next: null } }]
};
const BASE = {};
["kb/status/commons.json", "kb/status/program-requirements.json", "kb/status/commons_data.json", "kb/reference/industry_credential_skills.json"].forEach((f) => { BASE[f] = J(f); });
Object.assign(BASE, {
  "kb/reference/cobi_area_bots.json": BOTS,
  "kb/status/local_subject_titles.json": FIX,
  "kb/status/held_subject_codes.json": HELD,
  "kb/status/statewide_subject_codes.json": SW,
  "kb/status/subject_courses/alpha.json": { college: "Alpha College", slug: "alpha", columns: ["number", "title", "band", "listed", "units", "cid", "ccn", "mid"], codes: { MATH: [["1", "Algebra", "C", "Both", 4, "", "", ""]] } },
  "kb/status/subject_courses/beta.json": { college: "Beta College", slug: "beta", columns: ["number", "title", "band", "listed", "units", "cid", "ccn", "mid"],
    codes: { WELD: [["10", "Welding I", "C", "Both", 3, "", "", ""]], "ES/L": [["5", "English Skills", "C", "Both", 3, "", "", ""]] } }
});
const REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/";
const ME = { email: "a@rccd.edu", access_token: "tok.en.x", refresh_token: "r" };

function load(hash, opt) {
  opt = opt || {};
  const files = Object.assign({}, BASE, opt.files || {});
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}, posts = [], copied = []; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerWidth", { value: opt.width || 1000, configurable: true, writable: true });
  Object.defineProperty(w.navigator, "clipboard", { value: { writeText: (t) => { copied.push(t); return Promise.resolve(); } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { get: () => ME, isFresh: () => true, ensureFresh: () => Promise.resolve(ME), viewAddress: () => {},
    authHeaders: (x) => Object.assign({ apikey: "ANON", Authorization: "Bearer " + ME.access_token }, x || {}) };
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    const ok = (body, st) => Promise.resolve({ ok: true, status: st || 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
    if (url.indexOf(REST) === 0) {
      const method = init.method || "GET";
      if (method !== "GET") { posts.push({ url, method, body: init.body }); return ok(method === "DELETE" ? [{ course_id: "x" }] : null, method === "POST" ? 201 : 200); }
      return ok([]);
    }
    const hit = files[url.split("?")[0]];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return ok(hit);
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: () => w.CPL_COMMONS_FRONT, posts, copied };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
const click = (x, el) => { el.dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); };
const esc = (x, at) => { const e = new x.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }); (at || x.d.activeElement || x.d.body).dispatchEvent(e); return e; };
const job = (x, key) => x.d.querySelector('#cmf-jobs-list > li[data-job="' + key + '"]');
const barRows = (x) => Array.from(x.d.querySelectorAll("#cmf-bar tbody tr[data-item]"));
const metric = (x) => txt(job(x, "held").querySelector(".cmf-job-m"));
async function back(x) { x.w.history.back(); await settle(); x.w.dispatchEvent(new x.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } })); await settle(); }

(async function () {
  /* ── (P1) (P2) the bar ── */
  let x = load("#commons");
  await x.M.boot(); await settle();
  const held = job(x, "held");
  /* The held job's number on the ranked list, and the list's length (S812: the rank sets the order). */
  const HN = held ? +held.getAttribute("data-job-n") : 0, JN = x.d.querySelectorAll("#cmf-jobs-list > li").length;
  check("(P1) the opener and the heading read Priority List", txt(x.d.getElementById("cmf-jobs-open")) === "Priority List" && txt(x.d.getElementById("cmf-jobs-h")) === "Your priority list, in order"
    && /CPL Commons \/ Priority List/.test(txt(x.d.querySelector(".cmf-jobs-path"))));
  check("(P1) the held job's metric is the file's: 3 codes, 9 courses a decision frees", metric(x) === "3 local codes; a decision frees 9 courses for an M-ID", metric(x));
  click(x, held.querySelector(".cmf-job-dv"));
  await settle();
  const bar = x.d.getElementById("cmf-bar");
  check("(P1) ⭐ Detailed View opens the bar on the front page; the address holds the bar and its first item",
    bar && x.d.querySelector("#commons-root .cmf-page > .cmf-main").contains(bar) && x.w.location.hash === "#commons/jobs/held/view/WELD" && !x.d.querySelector("#commons-root > .cmn-page > .csb"), x.w.location.hash);
  check("(P1) ⭐ the bar's title is the job's name, with a close × named Close", txt(x.d.getElementById("cmf-bar-h")) === "Pick a common subject code"
    && x.d.getElementById("cmf-bar-close").getAttribute("aria-label") === "Close");
  const R = barRows(x);
  check("(P2) ⭐ only the codes a decision frees, most-freeing first; the shell-title-only code is absent", R.map((r) => r.getAttribute("data-item")).join(",") === "WELD,ES/L,MATH",
    R.map((r) => r.getAttribute("data-item")).join(","));
  check("(P2) ⭐ the first row is selected and its Open has the focus", R[0].classList.contains("csb-embed-on") && R[0].getAttribute("aria-current") === "true"
    && x.d.activeElement === R[0].querySelector(".csb-embed-act") && !x.d.getElementById("csb-panel"), x.d.activeElement && x.d.activeElement.outerHTML);
  const more = bar.querySelectorAll("details");
  check("(P2) ⭐ the explanation is one closed details after the rows; no trail, stamp, held ask or held note above them",
    more.length === 1 && !more[0].open && more[0].id === "csb-embed-more" && !bar.querySelector(".csb-trail, .csb-stamp, #csb-held-ask, #csb-held-note, .cmn-lede")
    && (bar.querySelector(".csb-embed-wrap").compareDocumentPosition(more[0]) & x.w.Node.DOCUMENT_POSITION_FOLLOWING), bar.innerHTML.slice(0, 200));
  check("(P2) the one line above the rows is the live ask", /^3 local codes need a common subject code; a decision frees 9 courses for an M-ID\./.test(txt(x.d.getElementById("csb-embed-ask"))), txt(x.d.getElementById("csb-embed-ask")));
  check("(P2) the standalone page's links stay inside the details", !!more[0].querySelector('a[href="#commons/subjects/held"]'));

  /* ── (P3) the row panel beside the list ── */
  click(x, R[0].querySelector(".csb-embed-act"));
  await settle();
  const host = x.d.getElementById("cmf-rowhost"), panel = x.d.getElementById("csb-panel"), page = x.d.querySelector(".cmf-page");
  check("(P3) ⭐ Open puts the row's panel in its own column of the front page, after the list in reading order",
    panel && host.contains(panel) && host.parentNode === page && page.classList.contains("cmf-row-on") && /^WELD/.test(txt(x.d.getElementById("csb-panel-h")))
    && x.w.location.hash === "#commons/jobs/held/view/WELD/panel", x.w.location.hash);
  check("(P3) ⭐ the panel never covers the list: the grid gives each its own column, and the panel's fixed position is undone there",
    /\.cmf-withjobs\.cmf-row-on \{ grid-template-columns:minmax\(0, 1fr\) var\(--cmf-row-w, 440px\) var\(--cmf-list-w/.test(SRC.front) && /\.cmf-row-on > \.cmf-jobs \{ grid-column:3; \}/.test(SRC.front)
    && /\.cmf-rowhost > \.csb-panel \{ position:relative; top:auto !important; right:auto !important;[^}]*width:auto !important/.test(SRC.front) && /\.cmf-row-on > \.cmf-rowhost \{ display:block; grid-column:2;/.test(SRC.front));
  const rail = x.d.getElementById("cmf-jobs-rail"), nums = rail ? Array.from(rail.querySelectorAll("button")) : [];
  /* Another job's number: the third, or the second while the held job is third. */
  const another = HN === 3 ? 1 : 2;
  check("(P3) ⭐ on a 1,000px page the list is a number rail, the selected number marked; the panel keeps at least 320px",
    page.classList.contains("cmf-rail") && page.style.getPropertyValue("--cmf-list-w") === "56px" && parseInt(page.style.getPropertyValue("--cmf-row-w"), 10) >= 320
    && HN > 0 && nums.length === JN && nums[HN - 1].getAttribute("aria-current") === "true" && txt(nums[HN - 1]) === String(HN)
    && nums.filter((b) => b.getAttribute("aria-current") === "true").length === 1, page.className + " " + page.getAttribute("style") + " | held is " + HN);
  click(x, nums[another]);
  check("(P3) a number selects that job and opens nothing over the panel", nums[another].getAttribute("aria-current") === "true" && !!x.d.getElementById("csb-panel") && x.d.querySelectorAll(".csb-panel").length === 1);
  click(x, nums[HN - 1]);
  x.w.innerWidth = 2400; x.F().layoutFront();
  check("(P3) a wide window keeps the full list beside the panel", !page.classList.contains("cmf-rail") && page.classList.contains("cmf-row-on") && page.style.getPropertyValue("--cmf-list-w") === "480px", page.className + " " + page.getAttribute("style"));
  /* Sam's 1440 desktop: the page's content box is about 1112px (1440 less the 280px nav and the page padding). Under 1360
     the list is the 56px rail, so the bar keeps about 576px (W - 440 - 56 - 40) instead of sticking at 360. */
  x.w.innerWidth = 1112; x.F().layoutFront();
  const bar1440 = 1112 - parseInt(page.style.getPropertyValue("--cmf-row-w"), 10) - 56 - 40;
  check("(P3) ⭐ at a 1440 desktop (content width 1112) the list is the 56px rail and the bar keeps about 576px",
    page.classList.contains("cmf-rail") && page.style.getPropertyValue("--cmf-list-w") === "56px" && page.style.getPropertyValue("--cmf-row-w") === "440px" && bar1440 === 576,
    page.className + " " + page.getAttribute("style"));
  x.w.innerWidth = 1359; x.F().layoutFront();
  check("(P3) just under 1360 the list is still the rail", page.classList.contains("cmf-rail") && page.style.getPropertyValue("--cmf-list-w") === "56px", page.getAttribute("style"));
  x.w.innerWidth = 1360; x.F().layoutFront();
  check("(P3) at 1360 the list leaves the rail", !page.classList.contains("cmf-rail") && parseInt(page.style.getPropertyValue("--cmf-list-w"), 10) >= 320, page.getAttribute("style"));
  x.w.innerWidth = 1000; x.F().layoutFront();

  /* ── (P4) Escape, topmost only ── */
  click(x, job(x, "held").querySelector(".cmf-job-pick")); await settle();
  check("(P4) the prompt, the bar and the panel are all open", !!x.d.getElementById("cmf-prompt") && !!x.d.getElementById("cmf-bar") && !!x.d.getElementById("csb-panel"));
  esc(x, x.d.getElementById("cmf-note"));
  check("(P4) ⭐ the first Escape closes the row panel only; focus returns to the row's Open",
    !x.d.getElementById("csb-panel") && !!x.d.getElementById("cmf-prompt") && !!x.d.getElementById("cmf-bar") && x.d.activeElement === barRows(x)[0].querySelector(".csb-embed-act")
    && x.w.location.hash === "#commons/jobs/held/view/WELD", x.w.location.hash);
  esc(x);
  check("(P4) ⭐ the second closes the prompt only; focus returns to Prompt Bot", !x.d.getElementById("cmf-prompt") && !!x.d.getElementById("cmf-bar")
    && x.d.activeElement === job(x, "held").querySelector(".cmf-job-pick"));
  esc(x);
  check("(P4) ⭐ the third closes the bar; focus returns to Detailed View", !x.d.getElementById("cmf-bar") && x.d.activeElement === job(x, "held").querySelector(".cmf-job-dv") && x.w.location.hash === "#commons/jobs/held");
  esc(x);
  check("(P4) ⭐ the fourth closes the Priority List; focus returns to its opener", x.d.getElementById("cmf-jobs").hasAttribute("hidden") && x.d.activeElement === x.d.getElementById("cmf-jobs-open"));
  click(x, x.d.getElementById("cmf-jobs-open"));

  /* ── (P5) a save moves the counts ── */
  click(x, job(x, "held").querySelector(".cmf-job-dv")); await settle();
  click(x, barRows(x)[0].querySelector(".csb-embed-act")); await settle();
  const code = x.d.querySelector("#csb-panel #csb-ed-code"), save = x.d.querySelector("#csb-panel #csb-ed-save");
  check("(P5) the row panel carries the common subject code form", !!code && !!save);
  if (code && save) {
    code.value = "WELD";
    click(x, save); await settle();
    check("(P5) ⭐ the save lands and the bar's ask moves at once (2 codes, 5 courses)", x.posts.some((p) => p.method === "POST")
      && /^2 local codes need a common subject code; a decision frees 5 courses/.test(txt(x.d.getElementById("csb-embed-ask"))), txt(x.d.getElementById("csb-embed-ask")));
    const wr = barRows(x).find((r) => r.getAttribute("data-item") === "WELD");
    check("(P5) ⭐ the row it was made from stays, and says what the save released", wr && /4 released at Beta College by a save since the build\./.test(txt(wr)) && txt(wr.children[1]).indexOf("0") === 0, wr && txt(wr));
    check("(P5) ⭐ the Priority List's metric moves at once", metric(x) === "2 local codes; a decision frees 5 courses for an M-ID", metric(x));
    check("(P5) the panel stays open on the saved code, its address kept", !!x.d.getElementById("csb-panel") && x.w.location.hash === "#commons/jobs/held/view/WELD/panel");
  }
  /* A statewide filing decides no M-ID: the panel says when it goes live. */
  check("(P5) ⭐ a statewide filing's confirmation says it goes live in tonight's update",
    /under your name\. The daily build carries it to every college that uses it; it goes live in tonight's update\."/.test(SRC.subj));

  /* ── (P6) reload and Back ── */
  let y = load("#commons/jobs/" + HN + "/view/" + encodeURIComponent("ES/L") + "/panel");
  await y.M.boot(); await settle();
  const yr = barRows(y).find((r) => r.getAttribute("data-item") === "ES/L");
  check("(P6) ⭐ a reload of .../view/ES%2FL/panel restores the bar, the selection and the panel",
    !!y.d.getElementById("cmf-bar") && yr && yr.classList.contains("csb-embed-on") && /^ES\/L/.test(txt(y.d.getElementById("csb-panel-h"))) && y.d.getElementById("cmf-rowhost").contains(y.d.getElementById("csb-panel"))
    && y.w.location.hash === "#commons/jobs/held/view/ES%2FL/panel", y.w.location.hash + " | " + txt(y.d.getElementById("csb-panel-h")));
  y = load("#commons/jobs/1");
  await y.M.boot(); await settle();
  click(y, job(y, "held").querySelector(".cmf-job-dv")); await settle();
  click(y, barRows(y)[1].querySelector(".csb-embed-act")); await settle();
  check("(P6) the second row's panel opens at its address", y.w.location.hash === "#commons/jobs/held/view/ES%2FL/panel" && /^ES\/L/.test(txt(y.d.getElementById("csb-panel-h"))), y.w.location.hash);
  await back(y);
  check("(P6) ⭐ browser Back closes the panel and keeps the bar", !y.d.getElementById("csb-panel") && !!y.d.getElementById("cmf-bar"), y.w.location.hash);
  await back(y);
  check("(P6) ⭐ Back again closes the bar", !y.d.getElementById("cmf-bar") && y.w.location.hash === "#commons/jobs/1", y.w.location.hash);

  /* ── (P7) Next job ── */
  click(y, job(y, "held").querySelector(".cmf-job-dv")); await settle();
  click(y, barRows(y)[0].querySelector(".csb-embed-act")); await settle();
  click(y, job(y, "held").querySelector(".cmf-job-pick")); await settle();
  click(y, y.d.getElementById("cmf-note-next")); await settle();
  /* The job after the held one (job 1 again when the held job is last). */
  const two = y.d.querySelector('#cmf-jobs-list > li[data-job-n="' + (HN % JN + 1) + '"]');
  check("(P7) ⭐ Next job closes the prompt, the bar and the row panel, and selects the next job with neither reopened",
    !!two && !y.d.getElementById("cmf-prompt") && !y.d.getElementById("cmf-bar") && !y.d.getElementById("csb-panel") && two.classList.contains("cmf-job-on")
    && !job(y, "held").classList.contains("cmf-job-on") && !y.d.querySelector(".cmf-page").classList.contains("cmf-row-on"), two && (two.getAttribute("data-job-n") + " " + two.getAttribute("data-job")));
  check("(P7) ⭐ focus lands on the next row's Prompt Bot", !!two && y.d.activeElement === two.querySelector(".cmf-job-pick"));

  /* ── (P8) the area bots ── */
  check("(P8) ⭐ no bot id is written in a script", BOTS.bots.every((b) => [SRC.front, SRC.subj, SRC.router].every((s) => s.indexOf(b.id) < 0)));
  const other = JSON.parse(JSON.stringify(BOTS));
  other.bots[0].id = "00000000-1111-2222-3333-444444444444"; other.bots[0].area = "Local Subjects";
  const z = load("#commons", { files: { "kb/reference/cobi_area_bots.json": other } });
  await z.M.boot(); await settle();
  click(z, job(z, "held").querySelector(".cmf-job-pick")); await settle();
  const zl = z.d.getElementById("cmf-bot-link");
  check("(P8) ⭐ the link and the line follow the config file", zl && zl.getAttribute("href") === "grokbot://app/v1/agent?id=00000000-1111-2222-3333-444444444444" && txt(zl) === "Open Local Subjects bot"
    && txt(z.d.getElementById("cmf-prompt-said")) === "Copied, paste it into the Local Subjects bot.", zl && zl.outerHTML);
  check("(P8) a decision-* job matches the COBI CTO bot by prefix", z.F().botFor("decision-3") && z.F().botFor("decision-3").area === "COBI CTO" && !z.F().botFor("nothing"));
  /* The Open link is only grokbot://app/v1/agent?id= plus a UUID: another scheme or a non-UUID id draws no link, and the
     paste line stays. */
  for (const [label, scheme, id] of [["a javascript: scheme", "javascript:alert(1)//", BOTS.bots[0].id], ["an https: scheme", "https://example.org/agent", BOTS.bots[0].id],
    ["a scheme with a suffix", "grokbot://app/v1/agent/x", BOTS.bots[0].id], ["a non-UUID id", "grokbot://app/v1/agent", "abc\"><script>"], ["a UUID with a tail", "grokbot://app/v1/agent", BOTS.bots[0].id + "x"]]) {
    const bad = JSON.parse(JSON.stringify(BOTS));
    bad.scheme = scheme; bad.bots.forEach((b) => { b.id = id; });
    const q = load("#commons", { files: { "kb/reference/cobi_area_bots.json": bad } });
    await q.M.boot(); await settle();
    click(q, job(q, "held").querySelector(".cmf-job-pick")); await settle();
    check("(P8) ⭐ " + label + " produces no Open href; the paste line stays", !q.d.getElementById("cmf-bot-link") && !q.d.querySelector("#cmf-prompt a[href]")
      && !q.F().botHref(q.F().botFor("held")) && /paste it into the .+\.$/.test(txt(q.d.getElementById("cmf-prompt-said"))), txt(q.d.getElementById("cmf-prompt-said")));
  }
  const none = load("#commons", { files: { "kb/reference/cobi_area_bots.json": null } });
  await none.M.boot(); await settle();
  click(none, job(none, "held").querySelector(".cmf-job-pick")); await settle();
  check("(P8) with no config read, the line names the COBI chat in Grok Bot and offers no Open link", !none.d.getElementById("cmf-bot-link")
    && txt(none.d.getElementById("cmf-prompt-said")) === "Copied, paste it into the COBI chat in Grok Bot.", txt(none.d.getElementById("cmf-prompt-said")));

  /* ── (P9) 24px targets ── */
  check("(P9) every close × is a 24px target named Close", /\.cmf-close-x \{[^}]*min-width:24px; min-height:24px;/.test(SRC.front)
    && ["cmf-jobs-close"].every((id) => x.d.getElementById(id).getAttribute("aria-label") === "Close" && x.d.getElementById(id).classList.contains("cmf-close-x")));
  check("(P9) Prompt Bot, Detailed View, the rail's numbers and the bar's picks are 24px targets", /\.cmf-page button\.cmf-job-dv, \.cmf-page button\.cmf-job-pick, \.cmf-page button\.cmf-rail-n, \.cmf-page button\.cmf-bar-pick \{ display:inline-block; min-height:24px; min-width:24px; line-height:24px; \}/.test(SRC.front)
    && /\.cmf-page button\.cmf-rail-n \{[^}]*display:inline-flex;[^}]*min-width:32px; min-height:28px;/.test(SRC.front));
  check("(P9) Open … bot and the bar's links are 24px tall", /\.cmf-job-x, \.cmf-bot-link, \.cmf-bar-open, \.cmf-bar-full a \{ display:inline-block; min-height:24px; line-height:24px; \}/.test(SRC.front));
  check("(P9) the row action and the bar's details are 24px targets", /\.csb-embed-t button\.csb-word, \.csb-embed-t button\.csb-embed-act \{ display:inline-block; min-height:24px; min-width:24px; line-height:24px; \}/.test(SRC.subj)
    && /\.csb-embed-more > summary \{ display:list-item; min-height:24px;/.test(SRC.subj));
  check("(P9) rendered text names COBI, never COBIx or Sky", !/COBIx|\bSky\b/.test(txt(x.d.getElementById("cmf-jobs")) + " " + txt(x.d.getElementById("cmf-bar"))));

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + why)); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
