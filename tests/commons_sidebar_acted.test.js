// The Priority List sidebar (sb) reads the acts of its card, opens collapsed, and has no intro paragraph
// (Sam, 2026-12-03, 7:52 AM PT; his Dec 2 3:20 PM PT ruling: the latest action shows with the item collapsed).
// Booted over the REAL committed files, then with live rows ruling every card on kb/ccr_doubt.json, the state of
// Dec 3 once Sam ruled the last 14 doubt cards (commons_acted_durable.test.js never boots it). No HELD_FIX.
//   (S1) ⭐ with every card ruled live, the doubt row reads 0 cards to rule on with Acted on this Dec 3, 2026 (S770: it
//        stays until main's rebuild empties kb/ccr_doubt.json, as the doubt page reads "0 wait, 14 ruled"); since the
//        drop-when-ruled PR (2026-12-07) it stays under "COBI is working on", off Sam's numbered list;
//   (S2) ⭐ the Subjects card shows "Acted on this Dec 1, 2026", 30 earlier in Earlier actions; the titles row shows
//        none of them (Sam, 2026-12-16: a row shows only its own acts);
//   (S3) ⭐ every row whose card holds acts renders the marker, and every row whose card holds none renders none;
//   (S4) the Courses card shows "Acted on this" with the date of its newest act (Dec 3 when written);
//   (S5) Prompt Bot sits on the title row, after Detailed View;
//   (S6) ⭐ the sb opens collapsed: details hidden (never removed), the acted lead visible, Earlier actions closed;
//   (S7) ⭐ Collapse all after expanding two rows collapses every row and closes the prompt; it then reads Expand all;
//   (S8) ⭐ Detailed View, Prompt Bot and Next job each expand their row; a redraw keeps an expanded row open;
//   (S9) a hash naming a job (#commons/jobs/<n>) opens with that row expanded;
//   (S10) the sb has no .cmf-jobs-sub and no "What blocks the next wave first" sentence.
// Run from repo root: `npm test` (or `node tests/commons_sidebar_acted.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
// The doubt list as it stood on 2026-12-03, before the nightly sync of 2026-12-04 carried Sam's Dec 3 rulings into
// kb/ccr_doubt.json and emptied it (main went red, #fixes-main S773n). The case these checks were written for is a
// list with open and settled cards, so the three files the page reads for it are pinned here; a test that reads a
// file main rebuilds takes its own fixture (p-test-reads-nightly-rebuilt-status-s772).
const FIXDIR = "tests/fixtures/commons_doubt_2026-12-03/";
const FIX = { "kb/ccr_doubt.json": J(FIXDIR + "ccr_doubt.json"), "kb/status/commons.json": J(FIXDIR + "commons.json"),
  "kb/status/priority_items.json": J(FIXDIR + "priority_items.json") };

const SRC = { front: fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8"), subj: fs.readFileSync("commons_subjects.js", "utf8"), router: fs.readFileSync("commons.js", "utf8") };
const SCRIPTS = [fs.readFileSync("commons_progress.js", "utf8"), fs.readFileSync("commons_program_records.js", "utf8"), SRC.front, SRC.subj, SRC.router];
const RULINGS = J("kb/reference/rulings_waiting.json");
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
    if (path in FIX) return ok(FIX[path]);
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
const click = (x, el) => { if (el) el.dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); };
const DOUBT = FIX["kb/ccr_doubt.json"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const actDay = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return MON[+m[2] - 1] + " " + (+m[3]) + ", " + m[1]; };   /* one date style (S778, #4309) */
const lead = (n) => txt(n && n.querySelector(".cmf-acted-lead"));
const card = (x, k) => x.d.querySelector('.cmf-card[data-key="' + k + '"]');
const cardActed = (x, k) => { const c = card(x, k); return c && c.querySelector(".cmf-card-acted"); };

(async function () {
  const ruled = DOUBT.cards.map((c, i) => ({ course_id: "_CCR_PROCEDURE_REQUEST::2026-12-03T14:" + String(10 + i).padStart(2, "0") + ":00Z-" + c.id,
    field: "ccr_procedure_request", value: JSON.stringify({ mid: c.id, ruling: "keep", discipline_was: "Kinesiology" }), reviewed_at: "2026-12-03T15:00:00Z" }));
  let x = load("#commons", { rows: ruled });
  await x.M.boot(); await settle();
  const F = x.w.CPL_COMMONS_FRONT;
  const rows = () => Array.from(x.d.querySelectorAll("#cmf-jobs-list > li"));
  const shut = (li) => li.classList.contains("cmf-job-shut");
  const toggle = (li) => li.querySelector("button.cmf-job-fold");

  // (S1)
  const dRow = x.d.querySelector('#cmf-cobi-list > li[data-job="doubt"]'), dj = x.w.CPL_COMMONS_FRONT.droplist.JOBS.cobi.find((it) => it.key === "doubt");
  const dLead = dRow ? dRow.querySelector(".cmf-cobi-row").textContent : "";
  check("(S1) ⭐ with every doubt card ruled live, the doubt row reads 0 cards to rule on, under COBI is working on", DOUBT.cards.length > 0 && !!dRow && !job(x, "doubt") && dj
    && dj.metric.indexOf("0 cards to rule on; acted on " + DOUBT.cards.length + " more:") === 0 && dj.metric.indexOf("as of the list") < 0,
    (dj && dj.metric) || rows().map((li) => li.getAttribute("data-job")).join());
  check("(S1) ⭐ …with Acted on this Dec 3, 2026 on its row", /Acted on this Dec 3, 2026\.$/.test(dLead), dLead);
  check("(S1) the Courses card's in-doubt figure reads 0 at once", x.w.CPL_COMMONS_FRONT && (function () { const c = card(x, "courses"); return c && !/\b14 in doubt\b/.test(txt(c)); })(), txt(card(x, "courses")).slice(0, 300));

  // (S2)
  /* The Subjects card's entries: a job ruling (S778, #4309) belongs to its own job's card. */
  const W = RULINGS.rulings.filter((e) => e.field !== "job_ruling"), wDates = W.map((e) => e.date).sort();
  /* Since Dec 16 (Sam: "each card should show only its own latest action") a row draws its own job's acts; the Subjects
     card's 31 actions belong to the held job and the statewide Replace, so they sit on the Subjects card's marker and
     never on the titles row. */
  const sa = cardActed(x, "subjects"), tr = job(x, "titles");
  const tl = sa ? Array.from(sa.querySelectorAll("details.cmf-acted-more li")) : [];
  check("(S2) ⭐ the Subjects card's marker renders Acted on this Dec 1, 2026",
    lead(sa).indexOf("Acted on this " + actDay(wDates[wDates.length - 1]) + ":") === 0 && actDay(wDates[wDates.length - 1]) === "Dec 1, 2026", lead(sa) || "no marker on the Subjects card");
  const sm = sa && sa.querySelector("details.cmf-acted-more");
  check("(S2) ⭐ the other " + (W.length - 1) + " Subjects card actions sit in its collapsed Earlier actions", W.length === 31 && sm && !sm.open && tl.length === 30, tl.length);
  check("(S2) ⭐ the titles row shows none of them: they are not the titles job's own", !!tr && !tr.querySelector(".cmf-job-acted"), tr ? lead(tr.querySelector(".cmf-job-acted")) : "no titles row");
  /* A row that holds acts of its own, for (S6). */
  const actedRow = rows().find((li) => li.querySelector(".cmf-job-acted details.cmf-acted-more")) || rows().find((li) => li.querySelector(".cmf-job-acted"));
  const ta = actedRow && actedRow.querySelector(".cmf-job-acted"), tm = ta && ta.querySelector("details.cmf-acted-more");

  // (S3)
  const cardOf = (k) => F.JOB_CARD[k] || null;
  const bad = [];
  rows().forEach((li) => {
    const k = li.getAttribute("data-job"), has = !!li.querySelector(".cmf-job-acted");
    const it = F.droplist.JOBS.all.find((j) => j.key === k), own = it ? F.rowActs(it) : [], n = own.length;
    if (n && !has) bad.push(k + " (" + n + " acts of its own) has no marker");
    if (!n && has) bad.push(k + " (no acts of its own) has a marker");
    if (n && has && lead(li.querySelector(".cmf-job-acted")).indexOf("Acted on this " + actDay(own[0].date) + ":") !== 0) bad.push(k + " shows the wrong date");
  });
  check("(S3) ⭐ every row whose job holds acts of its own renders the marker, and every other row renders none", !bad.length && rows().length > 2, bad.join(" | "));
  const ownOnly = rows().filter((li) => !cardOf(li.getAttribute("data-job")));
  check("(S3) a row with no card reads its own acts only", ownOnly.every((li) => !!li.querySelector(".cmf-job-acted") === (F.jobActs({ key: li.getAttribute("data-job") }).length > 0)),
    ownOnly.map((li) => li.getAttribute("data-job")).join());

  // (S4)
  /* The card's newest act, read from the rulings the page loads: Dec 3 when this was written, Dec 22 once Sam's
     misfiled-course rulings landed (#5309). A typed-in date turns main red on the next ruling. */
  const ca = F.cardActs("courses"), caDay = ca.length ? actDay(ca[0].date) : "";
  check("(S4) the Courses card shows Acted on this <its newest act's date>", !!caDay && lead(cardActed(x, "courses")).indexOf("Acted on this " + caDay + ":") === 0, caDay + " | " + lead(cardActed(x, "courses")));

  // (S5)
  const first = rows()[0];
  const nm = first && first.querySelector(".cmf-job-name");
  const kids = nm ? Array.from(nm.children).map((c) => c.className) : [];
  check("(S5) Prompt Bot sits in the title row after Detailed View, and not among the tags",
    rows().every((li) => li.querySelector(".cmf-job-name > button.cmf-job-pick") && !li.querySelector(".cmf-job-tags .cmf-job-pick")
      && /^Prompt Bot for /.test(li.querySelector(".cmf-job-pick").getAttribute("aria-label")))
      && kids.indexOf("cmn-word cmf-job-pick") > kids.indexOf("cmn-word cmf-job-dv"), kids.join(" , "));

  // (S6)
  const parts = [".cmf-job-m", ".cmf-job-o", ".cmf-job-tags", ".cmf-job-v"];
  const css = (x.d.getElementById("cmf-css") || {}).textContent || "";
  check("(S6) ⭐ the sb opens with every row collapsed, each with a disclosure button saying Show details for its name",
    rows().every((li) => shut(li) && toggle(li) && toggle(li).getAttribute("aria-expanded") === "false"
      && toggle(li).getAttribute("aria-label") === "Show details for " + txt(li.querySelector(".cmf-job-t"))
      && li.querySelector(".cmf-job-name").firstElementChild === toggle(li)),
    rows().map((li) => li.className + "/" + (toggle(li) && toggle(li).getAttribute("aria-expanded"))).join());
  check("(S6) ⭐ a collapsed row keeps its metric, owner, tags and view line in the DOM, hidden by its class",
    rows().every((li) => parts.every((s) => li.querySelector(s) && li.querySelector(s).classList.contains("cmf-job-more")))
      && /li\.cmf-job-shut > \.cmf-job-more \{[^}]*display:none/.test(css), css.indexOf("cmf-job-shut") >= 0 ? "" : "no cmf-job-shut rule");
  check("(S6) ⭐ the acted lead stays visible on a collapsed row; Earlier actions stays closed inside it",
    ta && !ta.classList.contains("cmf-job-more") && !ta.closest(".cmf-job-more") && shut(actedRow) && (!tm || !tm.open), actedRow ? actedRow.getAttribute("data-job") : "no row holds an act of its own");
  const all = x.d.getElementById("cmf-jobs-all");
  check("(S6) the header's control reads Expand all while everything is collapsed, an underlined-word button in the head",
    all && all.tagName === "BUTTON" && txt(all) === "Expand all" && all.classList.contains("cmn-word") && !!all.closest(".cmf-jobs-head"), all ? txt(all) : "no control");

  // (S7)
  click(x, toggle(rows()[0])); click(x, toggle(rows()[1])); await settle();
  check("(S7) expanding two rows opens them and says Hide details", !shut(rows()[0]) && !shut(rows()[1]) && shut(rows()[2] || rows()[1]) !== undefined
    && toggle(rows()[0])?.getAttribute("aria-expanded") === "true" && /^Hide details for /.test(toggle(rows()[0])?.getAttribute("aria-label")) && txt(all) === "Collapse all", txt(all));
  click(x, rows()[1].querySelector(".cmf-job-pick")); await settle();
  check("(S7) a prompt is open before Collapse all", !!x.d.getElementById("cmf-prompt"));
  click(x, all); await settle();
  check("(S7) ⭐ Collapse all collapses every row, closes the prompt and then reads Expand all",
    rows().every(shut) && !x.d.getElementById("cmf-prompt") && txt(all) === "Expand all", txt(all));
  click(x, all); await settle();
  check("(S7) Expand all expands every row and then reads Collapse all", rows().every((li) => !shut(li)) && txt(all) === "Collapse all", txt(all));
  click(x, all); await settle();

  // (S8)
  const dvRow = rows().find((li) => li.querySelector(".cmf-job-dv"));
  if (dvRow) click(x, dvRow.querySelector(".cmf-job-dv")); await settle();
  const dvKey = dvRow && dvRow.getAttribute("data-job");
  check("(S8) ⭐ Detailed View on a collapsed row expands it", !shut(job(x, dvKey)), dvKey);
  F.closeBar(false, true); await settle();
  F.pickJob(1); await settle();
  check("(S8) ⭐ a redraw in the same visit keeps the expanded row open and the rest collapsed",
    !shut(job(x, dvKey)) && rows().filter((li) => li.getAttribute("data-job") !== dvKey).every(shut), rows().map((li) => li.getAttribute("data-job") + ":" + shut(li)).join());
  const w2 = rows()[2] || rows()[rows().length - 1];
  if (w2) click(x, w2.querySelector(".cmf-job-pick")); await settle();
  check("(S8) Prompt Bot expands its row", !shut(job(x, w2.getAttribute("data-job"))));
  const nb = x.d.getElementById("cmf-note-next");
  if (nb) click(x, nb); await settle();
  const nx = x.d.querySelector("#cmf-jobs-list > li.cmf-job-on");
  check("(S8) Next job expands the next row", nb && nx && !shut(nx), nx && nx.getAttribute("data-job"));

  // (S9)
  const y = load("#commons/jobs/3", { rows: ruled });
  await y.M.boot(); await settle();
  const yr = Array.from(y.d.querySelectorAll("#cmf-jobs-list > li"));
  check("(S9) #commons/jobs/3 opens with job 3 expanded and the rest collapsed",
    yr.length > 3 && !yr[2].classList.contains("cmf-job-shut") && yr.filter((li, i) => i !== 2).every((li) => li.classList.contains("cmf-job-shut")),
    yr.map((li) => li.className).join());

  // (S10)
  const sb = x.d.getElementById("cmf-jobs");
  check("(S10) the sb has no .cmf-jobs-sub and no intro sentence", sb && !sb.querySelector(".cmf-jobs-sub") && txt(sb).indexOf("What blocks the next wave first") < 0
    && css.indexOf(".cmf-jobs-sub") < 0);

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "  ok   " : "  FAIL ") + name + (ok || why == null ? "" : "\n         " + String(why).slice(0, 400))); if (!ok) fail++; }
  console.log("\n" + (results.length - fail) + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
