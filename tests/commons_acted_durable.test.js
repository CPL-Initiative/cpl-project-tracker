// Sam's acts stay on the Commons once filed (Sam, 2026-12-03, 5:58 AM PT; his Dec 1 3:34 PM PT and Dec 2 3:20 and
// 3:22 PM PT rulings, r-priority-list-marks-sam-2026-12-02): "Acted on this Mon D, YYYY" reads from durable records,
// not only from in-flight live reads, and a card carries it even when the job behind it has left the list.
//
// Booted over the REAL committed files, with no held-list fixture, so the gap that stayed green under
// commons_ruled_marker.test.js's HELD_FIX fails here.
//   (A1) ⭐ the doubt list item shows "Acted on this Dec 2, 2026" from kb/ccr_doubt.json settled (KINE M1656, M1806),
//        with no live read needed; every earlier settled ruling sits in the collapsed "Earlier actions";
//   (A2) ⭐ its Prompt Bot opens its acts with "Acted on this Dec 2, 2026" and asks only the next need;
//   (A3) ⭐ the Subjects card shows "Acted on this Dec 1, 2026" from kb/reference/rulings_waiting.json, held job absent;
//   (A4) ⭐ a held-exhibit-title save marks the exhibit item and the Exhibit titles card on its date;
//   (A5) the general guard: every job or card a durable record names an act for renders the marker.
// Run from repo root: `npm test` (or `node tests/commons_acted_durable.test.js`).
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
  "kb/status/priority_items.json": J(FIXDIR + "priority_items.json"),
  // One exhibit title still held, from the list as it stood on 2026-12-24 (main 731b6bd8). Sam ruled the last eleven that
  // day, the live list emptied, and the two (A4) checks stopped running without a word (#5404).
  "kb/exhibits_review.json": Object.assign({}, J("kb/exhibits_review.json"), { held: J(FIXDIR + "exhibits_review_held.json") }) };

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
const click = (x, el) => { el.dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); };
const DOUBT = FIX["kb/ccr_doubt.json"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const actDay = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return MON[+m[2] - 1] + " " + (+m[3]) + ", " + m[1]; };   /* one date style (S778, #4309) */
const lead = (n) => txt(n && n.querySelector(".cmf-acted-lead"));
const card = (x, k) => x.d.querySelector('.cmf-card[data-key="' + k + '"]');
const cardActed = (x, k) => { const c = card(x, k); return c && c.querySelector(".cmf-card-acted"); };

(async function () {
  /* The real files, and no live row at all: the markers must come from what is committed. */
  let x = load("#commons", {});
  await x.M.boot(); await settle();
  const F = x.w.CPL_COMMONS_FRONT;

  // (A1)
  const settled = DOUBT.settled.slice().sort((a, b) => b.at.localeCompare(a.at));
  const newest = settled[0].at, latest = settled.filter((s) => s.at === newest).map((s) => s.id).sort();
  check("(A1) the committed settled list holds KINE M1656 and KINE M1806 at 2026-12-02 (the case this test was written for)",
    newest === "2026-12-02" && latest.join() === "KINE M1656,KINE M1806", newest + " " + latest.join());
  const dj = job(x, "doubt");
  const acted = dj && dj.querySelector(".cmf-job-acted");
  check("(A1) ⭐ the doubt list item renders Acted on this Dec 2, 2026 from settled, with no live read",
    acted && lead(acted).indexOf("Acted on this " + actDay(newest) + ":") === 0, dj ? lead(acted) || txt(dj) : "no doubt job");
  const more = acted && acted.querySelector("details.cmf-acted-more");
  const lis = more ? Array.from(more.querySelectorAll("li")).map(txt) : [];
  const earlier = settled.slice(1);
  check("(A1) ⭐ the earlier settled rulings sit in the collapsed Earlier actions, each with its date",
    more && !more.open && lis.length === earlier.length && earlier.every((s, i) => lis[i].indexOf(actDay(s.at) + ": ") === 0)
      && ["Nov 28, 2026", "Nov 24, 2026", "Nov 10, 2026", "Nov 9, 2026"].every((d) => lis.some((l) => l.indexOf(d + ": ") === 0)), lis.length + " " + lis.slice(0, 3).join(" | "));
  check("(A1) both Dec 2 rulings are named (one collapsed, one under Earlier actions)",
    latest.every((id) => txt(acted).indexOf(id) >= 0), txt(acted));

  // (A2)
  if (dj) { click(x, dj.querySelector(".cmf-job-pick")); await settle(); }
  const note = (x.d.getElementById("cmf-note") || {}).textContent || "";
  const lines = note.split("\n");
  check("(A2) ⭐ the doubt job's Bot Prompt opens with Acted on this Dec 2, 2026 and asks only the next need",
    /^COBI, lightning round: job \d+ of \d+/.test(lines[0]) && lines[1].indexOf("Acted on this " + actDay(newest) + ": ") === 0
      && /\nJob: .*what is still open\./.test(note) && /\nNext need: Curate: needs action; Connect: waits on Curate\.\n/.test(note)
      && !/I can rule on:/.test(note), lines.slice(0, 3).join(" / "));

  // (A3)
  /* The Subjects card's entries: a job ruling (S778, #4309) belongs to its own job's card. */
  const waiting = J("kb/reference/rulings_waiting.json").rulings.filter((e) => e.field !== "job_ruling");
  const wDates = waiting.map((e) => e.date).sort();
  check("(A3) the held job is off the list (the remaining held courses are shell titles a decision never routes)", !job(x, "held"));
  const sa = cardActed(x, "subjects");
  check("(A3) ⭐ the Subjects card renders Acted on this Dec 1, 2026 from the " + waiting.length + " rulings_waiting.json entries",
    waiting.length > 0 && sa && lead(sa).indexOf("Acted on this " + actDay(wDates[wDates.length - 1]) + ":") === 0
      && sa.querySelectorAll("details.cmf-acted-more li").length === waiting.length - 1, sa ? lead(sa) : "no marker on the Subjects card");
  check("(A3) the statewide Accounting Replace is among the Subjects card's acts",
    (F.cardActs ? F.cardActs("subjects") : []).some((a) => /acct/i.test(a.what)), (F.cardActs ? F.cardActs("subjects") : []).length);

  // (A5) the general guard, on this boot
  function guard(x, label) {
    const D = FIX["kb/ccr_doubt.json"], byJob = {}, bad = [];
    J("kb/reference/rulings_waiting.json").rulings.forEach((e) => { (byJob[e.job] = byJob[e.job] || []).push(e.date); });
    (D.settled || []).forEach((s) => { (byJob.doubt = byJob.doubt || []).push(s.at); });
    /* A row draws its own acts only (Sam, 2026-12-16): the exhibit row reads the exhibit job's saves, never the acts of
       the other job on its card (nosubj). The card's marker still gathers both. */
    x.w.CPL_COMMONS_FRONT.jobActs({ key: "exhibit" }).forEach((a) => { (byJob.exhibit = byJob.exhibit || []).push(a.date); });
    if (!byJob.exhibit && x.w.CPL_COMMONS_FRONT.cardActs("exhibit").length) {
      const ex = job(x, "exhibit");
      if (ex && ex.querySelector(".cmf-job-acted")) bad.push("job exhibit shows an act that is not its own: " + lead(ex.querySelector(".cmf-job-acted")));
      const k = "exhibit";
      if (card(x, k) && lead(cardActed(x, k)).indexOf("Acted on this ") !== 0) bad.push("card exhibit has no marker");
    }
    Object.keys(byJob).forEach((j) => {
      const d = actDay(byJob[j].sort().pop()), want = "Acted on this " + d + ":";
      const li = job(x, j);
      if (li && lead(li.querySelector(".cmf-job-acted")).indexOf(want) !== 0) bad.push("job " + j + ": " + lead(li.querySelector(".cmf-job-acted")));
      const k = x.w.CPL_COMMONS_FRONT.JOB_CARD[j] || (x.w.CPL_COMMONS_FRONT.ACT_CARD || {})[j];
      if (!k) bad.push("job " + j + " has no card");
      else if (card(x, k) && lead(cardActed(x, k)).indexOf("Acted on this ") !== 0) bad.push("card " + k + " has no marker for job " + j);
      else if (!card(x, k) && k.indexOf("bar/") !== 0) bad.push("card " + k + " is not on the page");
    });
    check("(A5) ⭐ " + label + ": every job and card a durable record names an act for renders Acted on this Mon D, YYYY", !bad.length, bad.join(" | "));
  }
  guard(x, "the committed files");

  // (A4) a held exhibit title saved: the item and the Exhibit titles card carry the save's date
  const raw = FIX["kb/exhibits_review.json"].held[0];
  {
    const rows = [{ course_id: "_UNCLASSIFIED::" + raw.raw, field: "unified_title_assignment", value: "A Saved Title", reviewed_at: "2026-12-03T13:00:00Z" }];
    x = load("#commons", { rows });
    await x.M.boot(); await settle();
    const ej = job(x, "exhibit"), ec = cardActed(x, "exhibit");
    check("(A4) ⭐ a held exhibit title saved Dec 3, 2026 marks its list item and the Exhibit titles card",
      (!ej || /^Acted on this [A-Z][a-z]{2} \d{1,2}, \d{4}:/.test(lead(ej.querySelector(".cmf-job-acted"))))
        /* A row on the card and the card lead with the card's newest act; since the nosubj rulings (Dec 4 and 5) sit on the same card, the save is one of its
           acts rather than always the newest. */
        && /^Acted on this [A-Z][a-z]{2} \d{1,2}, \d{4}:/.test(lead(ec))
        && x.w.CPL_COMMONS_FRONT.cardActs("exhibit").some((a) => a.date === "2026-12-03" && /^named /.test(a.what)), (ej ? lead(ej.querySelector(".cmf-job-acted")) : "no exhibit job") + " / " + lead(ec));
    guard(x, "with an exhibit save");
  }

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "  ok   " : "  FAIL ") + name + (ok || why == null ? "" : "\n         " + String(why).slice(0, 400))); if (!ok) fail++; }
  console.log("\n" + (results.length - fail) + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
