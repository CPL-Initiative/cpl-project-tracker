// The Jobs sidebar, the one ranked list on the CPL Commons (S756; Sam, 2026-11-29: "take Needs you off the page. The
// ranked Jobs sidebar replaces it. One name, one click, land on the work. Don't redesign the cards."; his mock of the
// same day gives the look, the order and the note column). This file guarded Needs you as the one ranked queue (S730);
// it keeps its name and its live doubt checks, and now guards the Jobs list in Needs you's place.
//
// WHAT THIS GUARDS (each a way the list would send a person somewhere stale, or the long way round):
//   (J1) ⭐ Needs you is off the page, and no card holds a ranked list of its own (no "Needs action first" links);
//   (J2) ⭐ the order is the rank (S812, COBIx's audit of Dec 15, in place of wave, then Collect, Curate and Connect): a
//        pinned milestone first, then what a job frees in course equivalents times its readiness, highest first; a tie
//        keeps the wave, then Collect, then Curate, then Connect;
//   (J3) ⭐ the worked case: the job's name, the Subjects card's Where to act link and the held codes view's title are
//        the same words, "Pick a common subject code", and the job's metric is the count a decision frees (4 of
//        the fixture's 10 held courses), never the total that includes shell titles; the job is a wave blocker placed by
//        that rank (4 courses, a ruling a curator can make now), so its number is read from the list, never assumed 1;
//   (J4) ⭐ the work opens in place (the Priority List, Sam 2026-11-30): a job's name is plain text, never a link; each
//        in-page job carries Detailed View, which opens its bar on the front page (#commons/jobs/<n>/view/<item>) with
//        the first item selected, and never sends the address to the job's view; an external job carries none;
//   (J5) ⭐ the November 19 constants (859 rule rows, 25,984 ACE rows) never appear on the Jobs list;
//   (J6) ⭐ Prompt Bot writes the job's prompt under its own row (the job, the metric, how it was counted, where
//        to start, what Sam can rule on, what holds), copies it, says "Copied, paste it into the Subjects bot", offers
//        Open Subjects bot from kb/reference/cobi_area_bots.json, and names the actor COBI, never an internal name;
//        Next job closes it and lands on the next row;
//   (J7) the sidebar resizes from its inner edge by keyboard, its top row (Close included) sits outside its one
//        scroller, Close hides it and one underlined word, Priority List, opens it again;
//   (J8) #commons/jobs, #commons/jobs/<n> and the older #commons/needs-you open the page with the sidebar focused;
//        #commons/jobs/<n>/view restores the bar (an older number reads against Sam's list; the address it writes names the key).
//   The Common subject in doubt count, read live (commons_front.js doubtLive):
//     (Q1) with no ruling on file, the job's metric and the Courses and M-IDs card's check read the doubt file's cards;
//     (Q2) ⭐ a ruling saved in the Courses List moves both at once, on the return to the tab;
//     (Q3) ⭐ a "not sure" ruling leaves its card in doubt, as the List's own filter does (coci_lookup.js ruledCard);
//     (Q4) ⭐ a ruling on a card the build already took off the file is not subtracted a second time;
//     (Q5) ⭐ a ruling on a card Ask COBI to find the rulings names takes it off that job too;
//     (Q6) a read that fails keeps the file's count;
//     (Q7) the read is read-only and Range-paged (Rule 10 b), on the rulings' own field.
// Fixtures: the doubt file, the held codes and the rulings are injected; the committed files give the page its shape.
// Run from repo root: `npm test` (or `node tests/commons_needs_you_queue.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const BASE = {};
["kb/status/commons.json", "kb/status/program-requirements.json", "kb/status/commons_data.json", "kb/reference/industry_credential_skills.json", "kb/reference/cobi_area_bots.json"]
  .forEach((f) => { BASE[f] = J(f); });
BASE["kb/status/local_subject_titles.json"] = J("tests/fixtures/local_subject_titles_fixture.json");
/* Ten held courses under three codes: six held for a shell title, so a decision frees four, under two codes. */
BASE["kb/status/held_subject_codes.json"] = { totals: { held: 10, codes: 3, pairs: 3, by_reason: { shell_title_no_convention: 6 } }, codes: [
  { code: "OTA", by_reason: { shell_title_no_convention: 6 }, colleges: [{ college: "Sacramento City College" }] },
  { code: "RT", by_reason: { no_route_gives_a_subj4: 3 }, colleges: [{ college: "Ohlone College" }] },
  { code: "AED", by_reason: { route_i_below_its_floor: 1 }, colleges: [{ college: "Cerritos College" }] }] };
/* Three cards in doubt; KINE M1524 is one the rulings job names (ASKED.doubt in commons_front.js). */
BASE["kb/ccr_doubt.json"] = { discipline: "Kinesiology", cards: [{ id: "KINE M1524" }, { id: "KINE M1553" }, { id: "KINE M1900" }] };
const ruling = (mid, r, at) => ({ course_id: "_CCR_PROCEDURE_REQUEST::" + (at || "2026-11-25T10:00:00Z") + "-" + mid.replace(/\s+/g, "_"),
  field: "ccr_procedure_request", value: JSON.stringify({ mid: mid, ruling: r }), reviewed_at: at || "2026-11-25T10:00:00Z" });

function load(hash, live) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}, calls = []; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  const copied = [];
  Object.defineProperty(w.navigator, "clipboard", { value: { writeText: (t) => { copied.push(t); return Promise.resolve(); } }, configurable: true });
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null),
    authHeaders: (x) => Object.assign({ apikey: "anon-key", Authorization: "Bearer anon-key" }, x || {}) };
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    calls.push({ url, method: init.method || "GET", headers: init.headers || {} });
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
    if (/rpc\/commons_handover_summary/.test(url)) return ok([]);
    if (/rest\/v1\/kb_curation/.test(url)) {
      if (/field=eq\.ccr_procedure_request/.test(url)) return live.fail ? Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve({}) }) : ok(live.rulings || []);
      return ok([]);
    }
    const hit = BASE[url.split("?")[0]];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return ok(hit);
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, calls, store, copied };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
async function comeBack(x) { x.w.dispatchEvent(new x.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } })); await settle(); }
const num = (s) => { const m = /([\d,]+)/.exec(s || ""); return m ? Number(m[1].replace(/,/g, "")) : null; };
const rows = (x) => Array.from(x.d.querySelectorAll("#cmf-jobs-list > li"));
const row = (x, key) => x.d.querySelector('#cmf-jobs-list > li[data-job="' + key + '"]');
function doubt(x) {
  const li = row(x, "doubt");
  const card = x.d.querySelector('.cmf-card[data-key="courses"]');
  const chk = card && card.querySelector('.cmf-check[data-ref="doubt"] .cmf-check-fig');
  return { job: li ? num(txt(li.querySelector(".cmf-job-m"))) : 0, fig: chk ? num(txt(chk)) : null };
}
const owed = (x) => { const r = row(x, "owed"); return r ? txt(r) + " " + r.querySelector("a.cmf-job-x").getAttribute("href") : ""; };
const click = (x, el) => { const e = new x.w.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }); el.dispatchEvent(e); return e; };

(async function () {
  const live = { rulings: [] };
  let x = load("#commons", live);
  await x.M.boot(); await settle();

  /* ── the list ── */
  const page = x.d.querySelector(".cmf-page");
  check("(J1) ⭐ Needs you is off the page", !x.d.getElementById("cmf-needs") && !x.d.getElementById("cmf-rank") && !/Needs you/.test(txt(page)), txt(page).match(/.{40}Needs you.{40}/));
  check("(J1) ⭐ no card holds a ranked list of its own", !x.d.querySelector(".cmf-card .cmf-quick") && !/Needs action first/.test(txt(page)));
  check("(J1) the Jobs sidebar is on the page, beside the cards", !!x.d.querySelector(".cmf-page > aside#cmf-jobs") && !!x.d.querySelector(".cmf-page > .cmf-main .cmf-groups"));
  const R = rows(x), band = (li) => li.getAttribute("data-wave") === "yes" ? 0 : 1 + ["Collect", "Curate", "Connect"].indexOf(li.getAttribute("data-pillar"));
  /* Each row's rank line carries its score; "Next big move." opens a pinned milestone's line (S812). */
  const rankLine = (li) => li.querySelector(".cmf-job-r"), pin = (li) => /^Next big move\./.test(txt(rankLine(li)));
  const score = (li) => { const v = rankLine(li) && rankLine(li).getAttribute("data-score"); return /^\d+$/.test(v || "") ? +v : NaN; };
  /* Since Dec 16 (Sam's order of operations) the rank orders the rows inside each group of the order (data-order: the
     tier and the stage); tests/priority_order_of_operations.test.js holds the order between groups. */
  const group = (li) => li.getAttribute("data-order") || "";
  const order = (a, b) => group(a) !== group(b) ? -1 : (pin(b) ? 1 : 0) - (pin(a) ? 1 : 0) || score(b) - score(a) || band(a) - band(b);
  check("(J2) ⭐ the order is the rank: a pinned milestone first, then what a job frees times its readiness, highest first; a tie keeps the wave, then Collect, Curate and Connect",
    R.length > 3 && R.every((li) => band(li) >= 0 && score(li) >= 0) && R.every((li, i) => i === 0 || order(R[i - 1], li) <= 0),
    R.map((li) => (pin(li) ? "pin " : "") + score(li) + ":" + band(li) + ":" + li.getAttribute("data-job")).join(" "));
  check("(J2) each pillar the list holds shows up: a wave job, Collect, Curate and Connect", [0, 1, 2, 3].every((b) => R.some((li) => band(li) === b)), R.map(band).join(""));
  check("(J2) each row names its pillar in a word: its own pillar's mark reads needs action", R.every((li) => { const m = li.querySelector('.cmf-job-mark[data-pillar="' + li.getAttribute("data-pillar") + '"]'); return m && txt(m) === li.getAttribute("data-pillar") + ": needs action"; }));

  /* ── the worked case: one name, one click ── */
  const held = row(x, "held"), hl = held && held.querySelector(".cmf-job-t");
  const NAME = "Pick a common subject code";
  /* The held job's place is its rank (S812): 4 courses a decision frees, a ruling a curator can make now, score 4; every
     job above it frees more, and it leads any job it ties, as a wave blocker. */
  const HN = held ? +held.getAttribute("data-job-n") : 0;
  check("(J3) ⭐ the held codes job is a wave blocker placed by its rank: 4 courses, a ruling a curator can make now, below every job that frees more",
    !!held && held.getAttribute("data-wave") === "yes" && R.indexOf(held) === HN - 1 && score(held) === 4 && !pin(held)
    && txt(rankLine(held)) === "Ranked by what it frees: 4 courses; a ruling a curator can make now."
    && R.slice(0, HN - 1).every((li) => pin(li) || score(li) > 4) && R.slice(HN).every((li) => !pin(li) && score(li) <= 4),
    held && (HN + ": " + txt(rankLine(held))));
  check("(J3) ⭐ its name is the view's name, in plain text, with Detailed View beside it", hl && txt(hl) === NAME && hl.tagName === "SPAN" && !held.querySelector(".cmf-job-name a")
    && txt(held.querySelector(".cmf-job-name .cmf-job-dv")) === "Detailed View" && txt(held.querySelector(".cmf-job-v")) === "view: #commons/subjects/held", hl && held.outerHTML.slice(0, 300));
  check("(J3) ⭐ its metric is what a decision frees (4 courses under 2 codes), never the 10 held in all",
    /^2 local codes; a decision frees 4 courses for an M-ID$/.test(txt(held.querySelector(".cmf-job-m"))) && !/\b10\b/.test(txt(held.querySelector(".cmf-job-m"))), txt(held));
  /* The row opens collapsed (Sam, 2026-12-03); the metric is a block of its own once the row is expanded. */
  const fold = held.querySelector("button.cmf-job-fold");
  if (fold && held.classList.contains("cmf-job-shut")) fold.click();
  const parts = Array.from(held.children);
  check("(J3) ⭐ the name, the metric and the one-save line are separate blocks, so they never run together beside the number",
    parts[0].tagName === "DIV" && parts[0].contains(hl) && parts[1].tagName === "DIV" && parts[1].classList.contains("cmf-job-m") && !held.querySelector(".cmf-job-s")
    && x.w.getComputedStyle(parts[1]).display === "block" && ["block", "flex"].indexOf(x.w.getComputedStyle(parts[0]).display) >= 0 && x.w.getComputedStyle(held).display === "list-item");
  /* Sam, 2026-11-29: the one-save line is off the row and on the note, on its own line under the metric. */
  held.querySelector(".cmf-job-pick").dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  const noteLines = x.d.getElementById("cmf-note").textContent.split("\n");
  check("(J3) ⭐ the note says one save is for one local code at one college, on its own line under the metric",
    noteLines[noteLines.findIndex((l) => /^Metric: /.test(l)) + 1] === "One save is for one local code at one college.", noteLines.slice(0, 5).join(" | "));
  const subj = x.d.querySelector('.cmf-card[data-key="subjects"]');
  const subjAct = subj && Array.from(subj.querySelectorAll('#cmf-subj-check-3 .cmf-act a')).filter((a) => a.getAttribute("href") === "#commons/subjects/held");
  check("(J3) ⭐ the Subjects card's Where to act link reads the job's name and opens the same view", subjAct && subjAct.length === 1 && txt(subjAct[0]) === NAME, subjAct && subjAct.map(txt).join(" | "));
  check("(J3) ⭐ every link on the Subjects card to that view reads the job's name", Array.from(subj.querySelectorAll('a[href="#commons/subjects/held"]')).every((a) => txt(a) === NAME),
    Array.from(subj.querySelectorAll('a[href="#commons/subjects/held"]')).map(txt).join(" | "));
  const SUBJ = fs.readFileSync("commons_subjects.js", "utf8");
  check("(J3) ⭐ the held codes view's trail and title read the job's name",
    /S\.view === HELD \? "Pick a common subject code" : S\.view === NC/.test(SUBJ) && /id: "csb-h", text: c \? "Subjects at " \+ c\.college : S\.view === DISAGREE \? "Subject titles to check" : S\.view === HELD \? "Pick a common subject code"/.test(SUBJ));
  check("(J4) ⭐ no job's name is a link, and the old Open the view link is gone", R.every((li) => !li.querySelector(".cmf-job-name a") && li.querySelector("span.cmf-job-t")) && !x.d.getElementById("cmf-note-open"));
  check("(J4) ⭐ every in-page job carries Detailed View; the external job carries none", R.every((li) => !!li.querySelector("button.cmf-job-dv") === (li.getAttribute("data-job") !== "owed")),
    R.map((li) => li.getAttribute("data-job") + ":" + !!li.querySelector("button.cmf-job-dv")).join(" "));
  check("(J4) ⭐ every other job named for its view matches the card's Where to act link to that view", R.every((li) => {
    const name = txt(li.querySelector(".cmf-job-t")), to = txt(li.querySelector(".cmf-job-v")).replace(/^view: /, "");
    return Array.from(x.d.querySelectorAll('.cmf-main .cmf-act a[href="' + to + '"]')).every((c) => !x.w.CPL_COMMONS_FRONT.JOB_NAMES[to] || txt(c) === name);
  }));

  /* ── the constants ── */
  const list = txt(x.d.getElementById("cmf-jobs-box"));
  check("(J5) ⭐ the November 19 constants never appear on the Jobs list", !/\b859\b/.test(list) && !/25,?984/.test(list) && !/ACE recommendation text/.test(list), list.slice(0, 300));
  check("(J5) the constants still stand on their cards as dated figures", /25,984/.test(txt(x.d.querySelector('.cmf-card[data-key="cr"]'))));

  /* ── the note for COBI ── */
  check("(J6) the row's button reads Prompt Bot", txt(held.querySelector(".cmf-job-pick")) === "Prompt Bot" && !/\bNote\b|Copy the note/.test(txt(x.d.getElementById("cmf-jobs-list"))));
  click(x, held.querySelector(".cmf-job-pick"));
  await settle();
  const note = txt(x.d.getElementById("cmf-note")), nh = txt(x.d.getElementById("cmf-note-h"));
  check("(J6) ⭐ the prompt box is inside the numbered row, not in a sibling column", held.contains(x.d.getElementById("cmf-prompt")) && !x.d.querySelector(".cmf-jobs-cols, .cmf-notebox"));
  check("(J6) ⭐ Prompt Bot writes the job's prompt: job, metric, view, count, start, ruling, holds", HN > 0 && nh === "Bot prompt for job " + HN
    && note.indexOf("COBI, lightning round: job " + HN + " of " + R.length + " (held) on CPL Commons (Curate).") === 0 && note.indexOf("Job: " + NAME + ".") > 0
    && /Metric: 2 local codes; a decision frees 4 courses for an M-ID\./.test(note) && /View: https:\/\/cpl-initiative\.github\.io\/cpl-project-tracker\/#commons\/subjects\/held/.test(note)
    && /How it was counted: kb\/status\/held_subject_codes\.json/.test(note) && /Start with: First row a decision frees: RT at Ohlone College\./.test(note)
    && /I can rule on: /.test(note) && /Holds: The 6 courses with practicum/.test(note), note);
  check("(J6) ⭐ the note and the sidebar name the actor COBI, never an internal name", !/COBIx|\bSky\b/.test(txt(x.d.getElementById("cmf-jobs"))), txt(x.d.getElementById("cmf-jobs")).match(/.{30}(COBIx|Sky).{30}/));
  check("(J6) ⭐ it copies the prompt and says where it goes", x.copied.length >= 1 && x.copied[x.copied.length - 1] === x.d.getElementById("cmf-note").textContent
    && txt(x.d.getElementById("cmf-prompt-said")) === "Copied, paste it into the Subjects bot.", txt(x.d.getElementById("cmf-prompt-said")));
  const bot = x.d.getElementById("cmf-bot-link");
  check("(J6) ⭐ Open Subjects bot is offered beside it, a best-effort link only", bot && txt(bot) === "Open Subjects bot" && held.contains(bot)
    && !!x.d.querySelector('a[href="grokbot://app/v1/agent?id=fc69e60c-acc4-43ab-a643-bdcb91bc21f2"]') && !bot.hasAttribute("target"), bot && bot.outerHTML);
  check("(J6) the prompt box has a close × named Close", x.d.getElementById("cmf-prompt-close").getAttribute("aria-label") === "Close" && txt(x.d.getElementById("cmf-prompt-close")) === "×");
  click(x, x.d.getElementById("cmf-prompt-close"));
  check("(J6) ⭐ closing the prompt returns focus to Prompt Bot on that row", !x.d.getElementById("cmf-prompt") && x.d.activeElement === held.querySelector(".cmf-job-pick"));
  click(x, held.querySelector(".cmf-job-pick")); await settle();
  click(x, x.d.getElementById("cmf-note-next"));
  /* The job after the held one by its number (job 1 again when the held job is last). */
  const after = rows(x)[HN % rows(x).length];
  check("(J6) ⭐ Next job closes the prompt, selects the next job, opens nothing, and lands on its row",
    !x.d.getElementById("cmf-prompt") && !x.d.getElementById("cmf-bar") && after.classList.contains("cmf-job-on") && !rows(x)[HN - 1].classList.contains("cmf-job-on")
    && x.d.activeElement === after.querySelector(".cmf-job-pick"), after.getAttribute("data-job-n") + " " + after.getAttribute("data-job"));

  /* ── the sidebar ── */
  const aside = x.d.getElementById("cmf-jobs"), grip = x.d.getElementById("cmf-jobs-grip");
  check("(J7) the grip is a vertical separator on the sidebar's inner edge", grip && grip.getAttribute("role") === "separator" && aside.firstElementChild === grip);
  grip.dispatchEvent(new x.w.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
  check("(J7) Left on the grip widens the sidebar, and the width is kept", /^\d+px$/.test(x.d.querySelector(".cmf-page").style.getPropertyValue("--cmf-jobs-w")) && x.store["cplCommons.jobsW.v1"]);
  const head = aside.querySelector(".cmf-jobs-head"), scroller = aside.querySelector(".cmf-jobs-in");
  check("(J7) the top row, Close included, sits outside the one scroller", head && scroller && !scroller.contains(head) && head.contains(x.d.getElementById("cmf-jobs-close")) && scroller.contains(x.d.getElementById("cmf-jobs-list")));
  const opener = x.d.getElementById("cmf-jobs-open");
  check("(J7) while the sidebar is open, its opener is hidden", opener && opener.hasAttribute("hidden"));
  click(x, x.d.getElementById("cmf-jobs-close"));
  check("(J7) Close hides the sidebar and gives the page its width back", aside.hasAttribute("hidden") && x.d.querySelector(".cmf-page").classList.contains("cmf-jobs-off") && !opener.hasAttribute("hidden"));
  check("(J7) the opener is the underlined words Priority List", txt(opener) === "Priority List" && opener.classList.contains("cmn-word"));
  click(x, opener);
  check("(J7) Priority List opens it again, its heading focused", !aside.hasAttribute("hidden") && x.d.activeElement === x.d.getElementById("cmf-jobs-h"));

  /* ── the doubt count, read live ── */
  let d0 = doubt(x);
  check("(Q1) with no ruling, the job and the card's check read the file's 3 cards", d0.job === 3 && d0.fig === 3, JSON.stringify(d0));
  check("(Q1) the rulings job names KINE M1524 while it is in doubt", /M1524/.test(decodeURIComponent(owed(x))), owed(x).slice(0, 200));
  live.rulings = [ruling("KINE M1553", "keep")];
  await comeBack(x);
  let d1 = doubt(x);
  check("(Q2) ⭐ a ruling saved in the Courses List moves both at once (2)", d1.job === 2 && d1.fig === 2, JSON.stringify(d1));
  live.rulings = [ruling("KINE M1553", "keep"), ruling("KINE M1900", "unsure")];
  await comeBack(x);
  let d2 = doubt(x);
  check("(Q3) ⭐ a not-sure ruling leaves its card in doubt (still 2)", d2.job === 2 && d2.fig === 2, JSON.stringify(d2));
  live.rulings = [ruling("KINE M1553", "keep"), ruling("KINE M1142", "move")];
  await comeBack(x);
  let d3 = doubt(x);
  check("(Q4) ⭐ a ruling on a card the file no longer lists is not subtracted (still 2)", d3.job === 2 && d3.fig === 2, JSON.stringify(d3));
  live.rulings = [ruling("KINE M1553", "keep"), ruling("KINE M1524", "keep")];
  await comeBack(x);
  let d4 = doubt(x);
  check("(Q5) ⭐ a ruling on KINE M1524 moves the count (1) and takes it off the rulings job", d4.job === 1 && d4.fig === 1 && !/M1524/.test(decodeURIComponent(owed(x))), JSON.stringify(d4));
  const reads = x.calls.filter((c) => /field=eq\.ccr_procedure_request/.test(c.url));
  check("(Q7) the rulings read is a GET, Range-paged, on its own field and prefix", reads.length >= 1 && reads.every((c) => c.method === "GET" && c.headers.Range === "0-999"
    && c.headers["Range-Unit"] === "items" && /course_id=like\._CCR_PROCEDURE_REQUEST/.test(decodeURIComponent(c.url))), JSON.stringify(reads[0]));
  const failing = load("#commons", { fail: true });
  await failing.M.boot(); await settle();
  let d5 = doubt(failing);
  check("(Q6) a failed read keeps the file's count (3)", d5.job === 3 && d5.fig === 3, JSON.stringify(d5));

  /* ── Detailed View opens the work in place ── */
  const hunt = rows(x).filter((li) => ["held", "titles", "owed"].indexOf(li.getAttribute("data-job")) < 0)[0], hn = hunt.getAttribute("data-job");   // the address names the key (Clarity, 2026-12-07)
  click(x, hunt.querySelector(".cmf-job-dv"));
  await settle();
  const bar = x.d.getElementById("cmf-bar"), first = bar && bar.querySelector("#cmf-bar-list > li");
  check("(J4) ⭐ Detailed View opens the bar on the front page, titled with the job's name, its first item selected",
    bar && x.d.querySelector(".cmf-page > .cmf-main").contains(bar) && txt(x.d.getElementById("cmf-bar-h")) === txt(hunt.querySelector(".cmf-job-t"))
    && first && first.classList.contains("cmf-bar-on") && first.getAttribute("aria-current") === "true" && x.d.activeElement === first.querySelector(".cmf-bar-pick"), bar && txt(bar).slice(0, 200));
  check("(J4) ⭐ the address holds the bar and its item, and never leaves the front page",
    x.w.location.hash === "#commons/jobs/" + hn + "/view/" + encodeURIComponent(first.getAttribute("data-item")), x.w.location.hash);
  click(x, x.d.getElementById("cmf-bar-close"));
  check("(J4) the bar's close × closes it and returns focus to Detailed View", !x.d.getElementById("cmf-bar") && x.d.activeElement === hunt.querySelector(".cmf-job-dv") && x.w.location.hash === "#commons/jobs/" + hn);

  /* ── the addresses ── */
  for (const h of ["#commons/jobs", "#commons/jobs/2", "#commons/needs-you"]) {
    const y = load(h, { rulings: [] });
    await y.M.boot(); await settle();
    check("(J8) " + h + " opens the page with the Jobs sidebar focused", y.d.activeElement === y.d.getElementById("cmf-jobs-h") && !y.d.getElementById("cmf-jobs").hasAttribute("hidden"));
    if (h === "#commons/jobs/2") check("(J8) #commons/jobs/2 selects the second job, with no prompt and no bar open",
      rows(y)[1].classList.contains("cmf-job-on") && !y.d.getElementById("cmf-prompt") && !y.d.getElementById("cmf-bar"));
  }
  const v = load("#commons/jobs/2/view", { rulings: [] });
  await v.M.boot(); await settle();
  check("(J8) ⭐ #commons/jobs/2/view restores the second job's bar, its first item selected", v.d.getElementById("cmf-bar") && rows(v)[1].classList.contains("cmf-job-on")
    && txt(v.d.getElementById("cmf-bar-h")) === txt(rows(v)[1].querySelector(".cmf-job-t")) && v.w.location.hash.indexOf("#commons/jobs/" + rows(v)[1].getAttribute("data-job") + "/view/") === 0, v.w.location.hash);

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + why)); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
