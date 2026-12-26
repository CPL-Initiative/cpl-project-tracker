// The Priority List reads Sam's doubt rulings live, as the doubt page does (S770, SkyNumbat, 2026-12-03). On the live
// Commons the row read "14 cards to rule on" with a Dec 2, 2026 marker while #coci-lookup/list/doubt read "0 wait, 14 ruled".
//   (D1) ⭐ a row whose cards are all ruled live reads "0 cards to rule on" with "Acted on this Dec 3, 2026"; with
//        nothing left awaiting Sam it sits under "COBI is working on", unnumbered (the drop-when-ruled PR, 2026-12-07);
//   (D2) the read sends apikey and Authorization, the doubt page's headers;
//   (D3) ⭐ a failed read names the file's build day (Pacific time) beside its count, never a bare stale figure;
//   (D4) ⭐ collapsing one row closes a prompt open under it; the button reads Prompt Bot (Sam, 2026-12-02);
//   (D5) ⭐ the Sources COBI cannot read row: "1 outline site", and its recheck is the one date it names.
// Run from repo root: `npm test` (or `node tests/commons_doubt_live_overlay.test.js`).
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
  const w = dom.window, store = {}, asked = [], heads = []; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true, writable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { get: () => ME, isFresh: () => true, ensureFresh: () => Promise.resolve(ME), viewAddress: () => {},
    authHeaders: (x) => Object.assign({ apikey: "ANON", Authorization: "Bearer " + ME.access_token }, x || {}) };
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    if (url.indexOf(REST) === 0) heads.push(init.headers || {});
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
  return { w, d: w.document, M: w.CPL_COMMONS, asked, heads };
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
  // (D1)/(D2) the read answers: every card ruled live
  const ruled = DOUBT.cards.map((c, i) => ({ course_id: "_CCR_PROCEDURE_REQUEST::2026-12-03T15:37:00Z-" + c.id.replace(" ", "_"),
    field: "ccr_procedure_request", value: JSON.stringify({ mid: c.id, ruling: i % 2 ? "move" : "keep", to: i % 2 ? "Health" : null, discipline_was: "Kinesiology" }), reviewed_at: "2026-12-03T15:37:00Z" }));
  let x = load("#commons", { rows: ruled });
  await x.M.boot(); await settle();
  /* Changed with the drop-when-ruled PR: the row left the numbered list for COBI is working on. */
  const dj = x.w.CPL_COMMONS_FRONT.droplist.JOBS.cobi.find((it) => it.key === "doubt"), d = x.d.querySelector('#cmf-cobi-list > li[data-job="doubt"]');
  const dl = d ? d.querySelector(".cmf-cobi-row").textContent : "";
  check("(D1) ⭐ a doubt row with every card ruled live reads 0 cards to rule on, under COBI is working on", !!d && !job(x, "doubt") && dj
    && /^0 cards to rule on; acted on \d+ more: /.test(dj.metric), dj && dj.metric);
  check("(D1) ⭐ …and its row reads Acted on this Dec 3, 2026", /Acted on this Dec 3, 2026\.$/.test(dl), dl);
  const askedDoubt = x.asked.findIndex((u) => u.indexOf("field=eq.ccr_procedure_request") >= 0);
  const h = askedDoubt >= 0 ? x.heads[askedDoubt] : {};
  check("(D2) the doubt read sends apikey and Authorization, as the doubt page does", h.apikey === "ANON" && /^Bearer /.test(h.Authorization || ""), JSON.stringify(h));

  // (D3) the read fails: the file's count names the file's build day
  const y = load("#commons", { restFails: true });
  await y.M.boot(); await settle();
  const builtPT = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "short", day: "numeric" }).format(new Date(DOUBT.generated_at));
  check("(D3) ⭐ when the live read fails, the doubt row names the list's build day in Pacific time",
    metric(y, "doubt") === DOUBT.cards.length + " cards to rule on (as of the list built " + builtPT + ")", metric(y, "doubt"));

  // (D4) collapsing a single row closes the prompt open under it
  const r0 = y.d.querySelector("#cmf-jobs-list > li");
  click(y, r0.querySelector(".cmf-job-pick")); await settle();
  const had = !!y.d.getElementById("cmf-prompt") && !r0.classList.contains("cmf-job-shut");
  click(y, r0.querySelector("button.cmf-job-fold")); await settle();
  check("(D4) ⭐ collapsing a row closes the prompt already open under it", had && r0.classList.contains("cmf-job-shut") && !y.d.getElementById("cmf-prompt"));
  check("(D4) the button reads Prompt Bot", txt(r0.querySelector(".cmf-job-pick")) === "Prompt Bot" && /^Prompt Bot for /.test(r0.querySelector(".cmf-job-pick").getAttribute("aria-label")));

  // (D5) the hunts row: one date, and a count of one reads singular
  const HF = J("kb/status/collect_hunts.json");
  const rows = [
    { kind: "outline_source", college: "A College", reason: "r", recheck_on: "2020-01-01" },
    { kind: "outline_reread", college: "B College", reason: "r", recheck_on: "2020-01-01" },
    { kind: "outline_reread", college: "C College", reason: "r", recheck_on: "2020-01-01" },
    { kind: "outline_read_fault", college: "D College", reason: "r", recheck_on: "2099-01-09", recheck_was: "2020-01-01" },
    { kind: "outline_source", college: "E College", reason: "r", recheck_on: "2099-01-04" }];
  const z = load("#commons", { restFails: true, files: { "kb/status/collect_hunts.json": Object.assign({}, HF, { rows: rows, totals: { frees: 3 } }) } });
  await z.M.boot(); await settle();
  const hm = metric(z, "hunts"), ho = txt(job(z, "hunts") && job(z, "hunts").querySelector(".cmf-job-o"));
  check("(D5) ⭐ a count of one reads singular: 1 outline site with no route, 2 outline sites with no reread to offer",
    hm.indexOf("1 outline site with no route") >= 0 && hm.indexOf("2 outline sites with no reread to offer") >= 0 && hm.indexOf("1 outline read with a fault") >= 0 && !/\b1 outline sites\b/.test(hm), hm);
  check("(D5) ⭐ the row names one date, its recheck (no 'now set for' beside it)", hm.indexOf("now set for") < 0 && /recheck 2099-01-04$/.test(ho), hm + " | " + ho);

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "  ok   " : "  FAIL ") + name + (ok || why == null ? "" : "\n         " + String(why).slice(0, 400))); if (!ok) fail++; }
  console.log("\n" + (results.length - fail) + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
