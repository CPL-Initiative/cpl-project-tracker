// The CPL Commons front page (commons_front.js, opened by commons.js on the bare #commons; #3533, Sam's go Nov 19,
// 2026, relayed by COBIx in comment 7006930860).
//
// WHAT THIS GUARDS (each a way the page can mislead the person reading it at a conference table):
//   (1) ⭐ figures disagree across the page (S490): the programs figure on the widget, the Programs card and the
//       Colleges card's "left to finish" are one model value; the projected date is the 14-day burndown with its
//       ratchet (S812, COBIx's audit of Dec 15, in place of the 7-day pace) applied to the committed series, recomputed
//       here, never a stored date, and it holds with the tail switch on or off;
//   (2) ⭐ the 30 daily bars rebuilt from the live files: thirty days ending on the last headline day, each
//       program bar the day's rise in complete, each skills bar that day's harvested_on credentials;
//   (3) the page in its order, the nine cards with their fold keys, the Courses data card's id, the labels plain
//       nouns (none opens on What, When, How or Why, none is a question);
//   (4) ⭐ the card collapse (Sam, 2026-12-06, 8:51 AM PT): every card opens collapsed to its title, one key count and
//       Expand, its goal, figures, subline, marks, acted line, body and links hidden; one key per card,
//       cplCommons.cardFold.v2.front.<key>, a missing key reading collapsed; Expand all / Collapse all writes every
//       key and a card's own word writes its key alone; cplCommons.fold.v1 migrates once (a non-empty array is a
//       person's choice, [] reads as the default) and is removed; a localStorage that throws opens all collapsed;
//       the Priority List's job rows and their Expand all stay independent; a Priority List jump expands, marks and
//       focuses its card alone; the earlier view's order and fold move once to their own keys;
//   (5) the load-error notice still fires when the status file cannot be read;
//   (6) the old #commons/data links: tabs.js rewrites them to #collect and folds #collect into the tab; the
//       First Light greeting skips the Commons; tokens only (raw hex only in the token block).
//
// Run from repo root: `npm test` (or `node tests/commons_front.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const PROGRESS = fs.readFileSync("commons_progress.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");
const SRC = fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8");
const PRG = fs.readFileSync("commons_program_records.js", "utf8");
const TABS = fs.readFileSync("tabs.js", "utf8");
const FL = fs.readFileSync("first_light.js", "utf8");
const FILES = {
  "kb/status/commons.json": JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8")),
  "kb/status/program-requirements.json": JSON.parse(fs.readFileSync("kb/status/program-requirements.json", "utf8")),
  "kb/status/commons_data.json": JSON.parse(fs.readFileSync("kb/status/commons_data.json", "utf8")),
  "kb/reference/industry_credential_skills.json": JSON.parse(fs.readFileSync("kb/reference/industry_credential_skills.json", "utf8"))
};

function load(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root">Loading</div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window; w.CPL_COMMONS_FRONT_PAGE = true;
  const o = {};
  Object.assign(o, opts.store || {});
  const no = () => { throw new Error("SecurityError: storage is blocked"); };
  Object.defineProperty(w, "localStorage", { value: opts.throws ? { getItem: no, setItem: no, removeItem: no }
    : { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function (a) { w.__scrolls = (w.__scrolls || []).concat([a]); };
  const files = Object.assign({}, FILES, opts.files || {});
  w.fetch = function (url) {
    const hit = files[String(url)];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  [PROGRESS, PRG, SRC, COMMONS].forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: w.CPL_COMMONS_FRONT, store: o };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 30; i++) await tick(); }
function dnum(s) { const p = String(s).split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }
function longDate(n) { return new Date(n * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }); }
const fmt = (n) => Number(n).toLocaleString("en-US");

(async function () {
  const x = load("#commons");
  await x.M.boot(); await settle();
  const d = x.d;

  // (3) the page in its order
  check("⭐ the bare #commons draws the CPL Commons front page", txt(d.querySelector("#cmf-h")) === "CPL Commons");
  check("Sam's lede, exactly", /^Workspace to collect, curate, and connect common datasets: catalogs with program and course requirements, PLOs, SLOs, objectives, and attributes; CPL credentials and exhibits with credit recommendations and skills; and connections to the related datasets and platforms needed to clarify paths, in one integrated statewide view\.$/.test(txt(d.querySelector(".cmf .cmn-lede"))));
  const order = Array.from(d.querySelectorAll(".cmf > *")).map((n) => n.className.split(" ")[0]);
  check("top to bottom: header, the widget, the groups, Building, More collection detail, the scorecard line (S756: Needs you is off the page)",
    order.join(",") === "cmn-top,cmf-eta,cmf-groups,cmf-planrow,cmf-line,cmf-line,cmf-line");
  check("⭐ the Jobs sidebar sits beside the page, first in reading order (S756)", !!d.querySelector(".cmf-page > aside#cmf-jobs:first-child + .cmf-main > .cmf") && !d.getElementById("cmf-needs"));
  check("no Pierce and no transcribed units on the page", !/Pierce|transcribed/i.test(txt(d.querySelector(".cmf"))));
  const keys = Array.from(d.querySelectorAll(".cmf-card")).map((c) => c.getAttribute("data-key"));
  check("⭐ ten cards with their fold keys, in Collect / Curate / Connect order, then the Plan (Sam, 2026-11-21, items 4, 5 and 8; College Data Collection folded into Colleges and catalogs, 2026-12-02)", keys.join(",") === "colleges,programs,courses-data,subjects,courses,exhibit,credentials,cr,interconnect,plan");
  check("the groups are Collect, Curate and Connect", Array.from(d.querySelectorAll(".cmf-group-h")).map(txt).join(",") === "Collect,Curate,Connect");
  check("the Courses data card carries id courses-data", d.getElementById("courses-data") && d.getElementById("courses-data").getAttribute("data-key") === "courses-data");
  const labels = Array.from(d.querySelectorAll(".cmf h2, .cmf h3, .cmf h4, .cmf summary, .cmf button, .cmf-links a")).map(txt);
  check("⭐ no label opens on What, When, How or Why, and none is a question", labels.length > 20 && labels.every((l) => !/^(what|when|how|why)\b/i.test(l) && !/\?$/.test(l)));
  check("no bare issue number in the visible text", !/#\d{3,}/.test(txt(d.querySelector(".cmf"))));
  check("the Credit Recommendations card links to the Common CRs list and does not embed the retired tab", d.querySelector('.cmf-card[data-key="cr"] .cmf-links a[href="#commons/lists/crs"]') && !d.querySelector("#tab-commons script[src*=cr_reference]"));
  check("Name-check groups is linked once, in the link row", Array.from(d.querySelectorAll('a[href="#commons/lists/crs/names"]')).length === 1);
  check("Interconnectivity keeps an empty, reserved link row", d.querySelector('.cmf-card[data-key="interconnect"] .cmf-links') && !d.querySelector('.cmf-card[data-key="interconnect"] .cmf-links a'));
  /* S723: the five "ruled" cards held no ruling (Sam: "I don't remember anything about those rulings..."), so the card
     no longer points at a Backfill fix; the doubt list is a check of its own. */
  check("the Courses and M-IDs card claims no Backfill fix, and carries the doubt list as a check", !/Backfill fix|already ruled/.test(txt(d.querySelector('.cmf-card[data-key="courses"]')))
    && !!d.querySelector('.cmf-card[data-key="courses"] .cmf-check[data-ref="doubt"] .cmf-act a[href="#coci-lookup/list/doubt"]'));

  // (1) one model, figures agree
  const PR = FILES["kb/status/program-requirements.json"].headline.filter((r) => typeof r.complete === "number");
  const last = PR[PR.length - 1], lastN = dnum(last.day);
  /* The date rule, restated from the committed series so no day's figure is pinned (commons_program_records.js
     programBurn; S812, COBIx's audit of Dec 15, in place of the 7-day pace): the 14-day burndown. A day's universe is
     its own target (Active less the set-aside, less the tail with the switch on) and its settled count is collected
     (complete plus gaps noted); its done is its rise in collected, a counting_change day adding its rise in complete
     alone; open programs the target sheds are removed, never done; universe growth and a fall in collected are added.
     The rate is done over the last 14 days (from the newest day at least 14 days back) over the days it spans, read
     from a span of 7; the date is the day plus left over the rate, rounded up, and on a day left fell and nothing was
     added it never moves later than the day before's. A date shows only while the 7-day window (ending on the closest
     earlier day with a count) holds a count on 5 of its days (MIN_DAYS); a met target is dated its headline day. The
     restatement holds with the tail switch on or off (S809). */
  const col = (h) => h.complete + (h.gaps_noted || 0), paced = {};
  PR.forEach((h, i) => { paced[dnum(h.day)] = i ? paced[dnum(PR[i - 1].day)] + (h.counting_change ? h.complete - PR[i - 1].complete : col(h) - col(PR[i - 1])) : col(h); });
  let fromN = null; for (let k = lastN - 7; k >= lastN - 14 && fromN == null; k--) if (paced[k] != null) fromN = k;
  /* The target and what is left come from the one model (CPL_PROGRAM_RECORDS.compute), so the tail rule's switch
     (TAIL_SET_ASIDE, Sam's Dec 13 re-plan) moves the page and these checks together. Gaps noted count as collected
     (r-eta-gaps-noted-count-collected-sam-2026-11-28); the set-aside (#4478) and, with the switch on, the tail leave the
     target. A met target (left 0) is a real state: the date is the headline day and the words say so. */
  const PM = x.w.CPL_PROGRAM_RECORDS.compute(FILES["kb/status/program-requirements.json"]);
  const target = PM.target, left = PM.left, collected = last.complete + (last.gaps_noted || 0), met = left === 0;
  const TAIL_ON = /var TAIL_SET_ASIDE = true;/.test(PRG);
  check("the model's target is Active less the set-aside and, with the switch on, the tail; left is what collected has not reached",
    target === Math.max(0, last.active - (last.set_aside || 0) - (TAIL_ON ? (last.tail || 0) : 0)) && left === Math.max(0, target - collected) && PM.tail === (TAIL_ON ? (last.tail || 0) : 0),
    JSON.stringify({ target, left, tail: PM.tail }));
  const uni = (h) => Math.max(0, h.active - (h.set_aside > 0 ? h.set_aside : 0) - (TAIL_ON && h.tail > 0 ? h.tail : 0)), burn = [];
  PR.forEach((h, i) => {
    const n = dnum(h.day), p = PR[i - 1], r = { n, left: Math.max(0, uni(h) - col(h)), done: 0, added: 0 };
    if (p) { const dU = uni(h) - uni(p), sDrop = Math.max(0, col(p) - col(h)), retired = Math.min(Math.max(0, -dU), sDrop);
      r.added = Math.max(0, dU) + sDrop - retired; r.done = Math.max(0, paced[n] - paced[dnum(p.day)]); }
    let from = i ? 0 : null; for (let k = i - 1; k >= 0; k--) if (burn[k].n <= n - 14) { from = k; break; }
    const span = from == null ? 0 : n - burn[from].n, sum = from == null ? 0 : burn.slice(from + 1).reduce((t, b) => t + b.done, 0) + r.done;
    r.rate = span >= 7 ? sum / span : null;
    const raw = r.left <= 0 ? n : r.rate > 0 ? n + Math.ceil(r.left / r.rate) : null, q = burn[i - 1];
    r.dateN = q && q.dateN != null && r.left < q.left && r.added === 0 ? (raw == null ? q.dateN : Math.min(raw, q.dateN)) : raw;
    burn.push(r);
  });
  const B = burn[burn.length - 1], counted = fromN == null ? 0 : PR.filter((h) => dnum(h.day) > fromN && dnum(h.day) <= lastN).length;
  const wantN = met ? lastN : B.rate > 0 && counted >= 5 ? B.dateN : null, want = wantN == null ? "TBA" : longDate(wantN);
  /* Sam's compact Phase 1 Dates widget (2026-11-29, #3998): the dates are the stat table's ETA cells, the one bold. */
  const short = (n) => new Date(n * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  /* A line read by its name, never its position: S812 (COBIx's audit of Dec 15) put Courses w/ objectives just above
     Curate ETA. */
  const statLine = (name) => Array.from(d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")).find((tr) => txt(tr.querySelector("th")) === name);
  check("⭐ the Collect Phase 1 date is the 14-day burndown on the committed series (" + want + "), the Programs row's ETA; a met target reads its headline day",
    !!statLine("Programs") && txt(statLine("Programs").querySelector("td.cmf-eta-cell")) === (wantN == null ? "TBA" : short(wantN))
    && txt(d.querySelector("#cmf-eta-collect .cmf-title1 .cmf-sr")).indexOf("ETA " + want + (wantN == null ? ". " : ", estimated.")) >= 0);
  /* PR C2 (Sam, 2026-12-01): the Programs headline is collected (complete plus gaps noted) of the target, the same
     unit the date's "left" counts, so the two agree by construction: target - collected = left. */
  const pair = fmt(collected) + " of " + fmt(target);
  const metWords = "Programs are at their target: " + fmt(collected) + " of " + fmt(last.active) + " programs active in COCI collected";
  check("⭐ S490: the widget and the Programs card agree on what is left", !!statLine("Programs") && txt(statLine("Programs")).indexOf(fmt(left)) >= 0
    && txt(d.querySelector("#cmf-eta-collect .cmf-title1 .cmf-sr")).indexOf(met && PM.tail ? metWords : "about " + fmt(left) + " offered programs left") >= 0
    && (!met || !PM.tail || txt(d.querySelector("#cmf-eta-collect .cmf-title1 .cmf-sr")).indexOf("the tail of " + fmt(PM.tail) + " is set aside.") >= 0)
    && txt(d.querySelector('.cmf-card[data-key="programs"] .cmf-big')) === pair, txt(d.querySelector('.cmf-card[data-key="programs"] .cmf-big')) + " | " + pair);
  const collegesBody = txt(d.querySelector('.cmf-card[data-key="colleges"] .cmf-body')), moreBody = txt(d.querySelector('.cmf-card[data-key="programs"] .cmf-more-body'));
  /* The census also counts second COCI listings of a collected program (#4894); the sentence names both counts,
     so its subtraction adds up: active minus not in catalog minus duplicates is the target. */
  const dupes = Math.min(last.duplicate_in_coci || 0, last.set_aside || 0);
  check("S490: the Colleges card's programs left to finish is the same target-based figure the date uses",
    (met ? collegesBody.indexOf("Programs are at their target: none left to finish" + (PM.tail ? ", the tail of " + fmt(PM.tail) + " set aside" : "") + ".") >= 0 && !/every college still has some/.test(collegesBody)
      : collegesBody.indexOf("about " + fmt(left) + " offered programs left") >= 0)
    && moreBody.indexOf("about " + fmt(left) + " remain") >= 0
    && moreBody.indexOf(fmt(last.active) + " active in COCI minus the " + fmt((last.set_aside || 0) - dupes) + " flagged not in catalog" + (dupes ? " and the " + fmt(dupes) + " flagged duplicate in COCI" : "")) >= 0
    && moreBody.indexOf(", " + fmt(target) + " (ruling, December 15, 2026") >= 0, (collegesBody.match(/Catalog blocked[^]*?\. [^.]*\./) || [""])[0]);
  check("no link opens #credentials, which is no route", !d.querySelector('a[href="#credentials"]') && d.querySelector('.cmf-card[data-key="credentials"] .cmf-links a[href="#exhibits/list"]'));
  check("the Collect title's words say program records set its date (or that programs are at their target), and the visible title is the name alone",
    (met && PM.tail ? /Programs are at their target:/ : /Set by program records:/).test(txt(d.querySelector("#cmf-eta-collect .cmf-title1 .cmf-sr")))
    && txt(d.querySelector("#cmf-eta-collect .cmf-title-l")) === "Collect Progress" && txt(d.querySelector("#cmf-eta-curate .cmf-title-l")) === "Curate Progress");
  /* The held line draws only while titles are held (the 2026-11-23 CER run held none, and the line left the card), so the
     check reads the line where it is and asks only for no lone owner line where it is not. */
  const heldLine = Array.from(d.querySelectorAll(".cmf-need p")).find((p) => /held for a person/.test(txt(p)));
  check("the curator owner trails the held titles' line, never a paragraph of its own", !Array.from(d.querySelectorAll(".cmf-need p")).some((p) => txt(p) === "· a curator")
    && (!heldLine || /held for a person.*· a curator$/.test(txt(heldLine))));
  check("no card carries a fixed tall minimum in the CSS", !/\.cmf-card \{[^}]*min-height:\s*44rem/.test(SRC));
  check("the Curate ETA reads a date or TBA, never Not dated yet", !!statLine("Curate ETA") && /^(\w+ \d+, \d{4}|TBA)$/.test(txt(statLine("Curate ETA").querySelector("td.cmf-eta-cell"))) && !/Not dated yet/.test(txt(d.querySelector(".cmf-eta"))));

  // (2) the daily figures live in the line's sidebar (Sam, 2026-11-29: no folded daily tables)
  check("no folded daily table and no table toggle in the widget", !d.querySelector(".cmf-eta details.cmf-tablefold") && !d.querySelector(".cmf-eta .cmf-title-table"));
  if (statLine("Programs")) statLine("Programs").querySelector("th button").click();
  const side = d.getElementById("cmf-line"), rows = side ? Array.from(side.querySelectorAll(".cmf-table tbody tr")) : [];
  check("⭐ the Programs row opens its sidebar in the Jobs slot, thirty daily rows ending on the last headline day", side && txt(side.querySelector("h2")) === "Programs" && d.getElementById("cmf-jobs").hasAttribute("hidden")
    && rows.length === 30 && txt(rows[29].querySelector("th")) === new Date(lastN * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), rows.length);
  const byDay = {}; PR.forEach((h) => { byDay[dnum(h.day)] = h.complete; });
  /* The rise is against the closest earlier day with a count, within 7 days: a day the census missed (Nov 30, 2026) is
     no figure, and the next day carries the rise since the last count. */
  let prevN = null; for (let k = lastN - 1; k >= lastN - 7 && prevN == null; k--) if (byDay[k] != null) prevN = k;
  const rise = prevN != null ? fmt(Math.max(0, byDay[lastN] - byDay[prevN])) : "";
  check("each day's Complete is the day's rise in complete since the last day with a count", rows.length && txt(rows[29].querySelectorAll("td")[1]) === rise, [txt(rows[29]), rise]);
  d.getElementById("cmf-line-close").click();
  /* S813 (#4834's follow-up): the Courses w/ objectives row opens its own view in the line sidebar, as the SLO row
     does, or carries no button; a button that opens nothing fails. */
  const objBtn = statLine("Courses w/ objectives") && statLine("Courses w/ objectives").querySelector("th button");
  if (objBtn) objBtn.click();
  const objSide = d.getElementById("cmf-line");
  check("⭐ the Courses w/ objectives row opens its view in the sidebar, or has no button",
    !!statLine("Courses w/ objectives") && (!objBtn || (!!objSide && txt(objSide.querySelector("h2")) === "Courses with objectives"
      && Array.from(objSide.querySelectorAll(".cmf-table thead th")).map(txt).join("|") === "Day|Objective|SLO" && objSide.querySelectorAll(".cmf-table tbody tr").length > 0)),
    objSide ? txt(objSide.querySelector("h2")) : "no sidebar");
  if (objSide) d.getElementById("cmf-line-close").click();
  check("Close removes the sidebar and the Jobs panel returns", !d.getElementById("cmf-line") && !d.getElementById("cmf-jobs").hasAttribute("hidden"));

  // (4) the card collapse
  const all = d.getElementById("cmf-all");
  const KEY = (k) => "cplCommons.cardFold.v2.front." + k;
  const cardsOf = (dd) => Array.from(dd.querySelectorAll(".cmf-card[data-key]"));
  const cardEl = (dd, k) => dd.querySelector('.cmf-card[data-key="' + k + '"]');
  const shown = (n) => !!n && x.w.getComputedStyle(n).display !== "none";
  const LEFT = [".cmf-goal", ".cmf-cdc-figs", ".cmf-subline", ".cmf-cardmarks", ".cmf-card-acted", ".cmf-x", ".cmf-links", ".cmf-pill", ".cmf-rest"];
  check("⭐ a first visit: all ten cards collapsed, the page word reads Expand all, no card key and no fold.v1 written",
    cardsOf(d).length === 10 && cardsOf(d).every((c) => c.classList.contains("cmf-folded")) && txt(all) === "Expand all"
      && !Object.keys(x.store).some((k) => /^cplCommons\.cardFold\.v2\./.test(k)) && !("cplCommons.fold.v1" in x.store));
  check("each card's control is a real button, Expand, aria-expanded false, controlling the whole card",
    cardsOf(d).every((c) => { const b = c.querySelector(":scope > .cmf-card-head > button.cmf-fold"); return b && b.type === "button" && txt(b) === "Expand"
      && b.getAttribute("aria-expanded") === "false" && b.getAttribute("aria-controls") === c.id && b.getAttribute("aria-label") === "Expand " + c._title; }));
  check("the page word is a real button controlling the card grid and the Plan",
    all.type === "button" && all.getAttribute("aria-controls") === "cmf-groups cmf-planrow" && d.getElementById("cmf-groups") && d.getElementById("cmf-planrow"));
  /* The goal and the College Data Collection figures need files this harness does not serve (commons_cdc_fold and
     commons_card_goals draw them); a planted copy of each, and of an unnamed part, must hide all the same. */
  [["div", "cmf-goal"], ["div", "cmf-cdc-figs"], ["p", "cmf-job-acted cmf-card-acted"], ["nav", "cmf-later-part"]].forEach((q) => {
    const n = d.createElement(q[0]); n.className = q[1]; n.textContent = "planted"; cardEl(d, "colleges").appendChild(n); });
  const leftovers = [];
  cardsOf(d).forEach((c) => {
    LEFT.forEach((sel) => c.querySelectorAll(sel).forEach((n) => { if (shown(n)) leftovers.push(c.getAttribute("data-key") + " " + sel); }));
    Array.from(c.children).forEach((n) => { if (!n.matches(".cmf-card-head, .cmf-headline") && shown(n)) leftovers.push(c.getAttribute("data-key") + " " + n.className); });
  });
  check("⭐ a collapsed card shows only its title, its key count and Expand: every leftover is hidden (" + leftovers.slice(0, 4).join(", ") + ")",
    !leftovers.length && cardsOf(d).every((c) => shown(c.querySelector(".cmf-card-t")) && shown(c.querySelector(".cmf-big")) && shown(c._fold)));
  check("the leftovers the Dec 1 note kept are drawn, so hiding them is real", d.querySelectorAll(".cmf-card .cmf-subline").length === 10
    && d.querySelectorAll(".cmf-card .cmf-cardmarks").length === 9 && d.querySelectorAll(".cmf-card .cmf-x").length === 10);
  check("the fold CSS names each leftover and a 44px target", LEFT.every((sel) => SRC.indexOf(".cmf-folded " + sel) >= 0) && /\.cmf button\.cmf-fold, \.cmf button\.cmf-all \{[^}]*min-height:44px; min-width:44px/.test(SRC)
    && /@media print \{ \.cmf-card \{ break-inside:avoid/.test(SRC));
  const jobsAll = d.getElementById("cmf-jobs-all"), jobsWord = txt(jobsAll), jobsW = x.store["cplCommons.jobsW.v1"];
  const jobRows = () => Array.from(d.querySelectorAll("#cmf-jobs button.cmf-job-fold")).map((b) => b.getAttribute("aria-expanded")).join();
  const rows0 = jobRows();
  cardEl(d, "cr")._fold.click();
  check("⭐ one card expanded: its key reads expanded, the other cards stay collapsed with no key, the page word reads Collapse all",
    x.store[KEY("cr")] === "expanded" && !cardEl(d, "cr").classList.contains("cmf-folded") && txt(cardEl(d, "cr")._fold) === "Collapse"
      && cardsOf(d).filter((c) => c.classList.contains("cmf-folded")).length === 9 && Object.keys(x.store).filter((k) => /^cplCommons\.cardFold\.v2\./.test(k)).length === 1
      && txt(all) === "Collapse all");
  check("the expanded card shows its goal, subline, marks and body, its inner stages still closed",
    shown(cardEl(d, "cr").querySelector(".cmf-x")) && shown(cardEl(d, "cr").querySelector(".cmf-subline")) && shown(cardEl(d, "cr").querySelector(".cmf-cardmarks"))
      && Array.from(cardEl(d, "cr").querySelectorAll(".cmf-stage-b")).every((b) => b.getAttribute("aria-expanded") === "false"));
  all.click();
  check("Collapse all collapses every card and writes collapsed to every key", cardsOf(d).every((c) => c.classList.contains("cmf-folded"))
    && cardsOf(d).every((c) => x.store[KEY(c.getAttribute("data-key"))] === "collapsed") && txt(all) === "Expand all");
  all.click();
  check("Expand all expands every card and writes expanded to every key", cardsOf(d).every((c) => !c.classList.contains("cmf-folded"))
    && cardsOf(d).every((c) => x.store[KEY(c.getAttribute("data-key"))] === "expanded") && txt(all) === "Collapse all");
  cardEl(d, "plan")._fold.click();
  check("after a page-level click, a card's own word writes its key alone", x.store[KEY("plan")] === "collapsed" && x.store[KEY("cr")] === "expanded");
  check("⭐ the Priority List stays independent: its rows, its own Expand all and its width are untouched by the card controls",
    d.getElementById("cmf-jobs") && !d.getElementById("cmf-jobs").hasAttribute("hidden") && txt(jobsAll) === jobsWord && jobRows() === rows0 && x.store["cplCommons.jobsW.v1"] === jobsW
      && !Object.keys(x.store).some((k) => /cardFold.*job/.test(k)));
  jobsAll.click();
  check("the job rows' Expand all moves only the job rows", jobRows() !== rows0 && txt(all) === "Collapse all" && x.store[KEY("plan")] === "collapsed");

  /* A reload reads each key on its own: a mix of expanded and collapsed cards. */
  const r = load("#commons", { store: { "cplCommons.front.v1": "1", [KEY("programs")]: "expanded", [KEY("cr")]: "collapsed" } });
  await r.M.boot(); await settle();
  check("⭐ a reload keeps each card's own state; a missing key reads collapsed", !cardEl(r.d, "programs").classList.contains("cmf-folded")
    && cardsOf(r.d).filter((c) => c.classList.contains("cmf-folded")).length === 9 && txt(r.d.getElementById("cmf-all")) === "Collapse all");

  /* A Priority List jump expands its card alone, scrolls only as far as it must, marks it and moves the focus there.
     The list's own links to a card are the same a[data-onpage] the page's click handler reads; one is planted in it. */
  const jc = cardEl(r.d, "exhibit");
  const jl = r.d.createElement("a"); jl.href = "#" + jc.id; jl.setAttribute("data-onpage", jc.id); jl.textContent = "Exhibit titles";
  r.d.getElementById("cmf-jobs").appendChild(jl);
  r.w.__scrolls = [];
  if (jl) jl.click();
  check("⭐ a Priority List jump expands its card, writes its key alone, marks it, scrolls nearest and focuses inside it",
    !!jc && !jc.classList.contains("cmf-folded") && r.store[KEY(jc.getAttribute("data-key"))] === "expanded" && jc.classList.contains("cmf-jumped")
      && r.w.__scrolls.length && r.w.__scrolls.every((a) => a && a.block === "nearest") && jc.contains(r.d.activeElement)
      && cardsOf(r.d).filter((c) => !c.classList.contains("cmf-folded")).length === 2 && r.w.location.hash === "#commons",
    jl && jl.getAttribute("data-onpage"));

  /* Migration once, from cplCommons.fold.v1. */
  const m = load("#commons", { store: { "cplCommons.order.v1": '["exhibit","requirements"]', "cplCommons.fold.v1": '["cr"]' } });
  await m.M.boot(); await settle();
  check("⭐ migration: the earlier view's order and fold move to their own keys, order.v1 and fold.v1 are removed, every card opens collapsed",
    m.store["cplCommons.detailsOrder.v1"] === '["exhibit","requirements"]' && m.store["cplCommons.detailsFold.v1"] === '["cr"]'
    && !("cplCommons.order.v1" in m.store) && !("cplCommons.fold.v1" in m.store) && m.store["cplCommons.front.v1"] === "1"
    && cardsOf(m.d).every((c) => c.classList.contains("cmf-folded")));
  const k = load("#commons", { store: { "cplCommons.front.v1": "1", "cplCommons.fold.v1": '["programs","nope"]' } });
  await k.M.boot(); await settle();
  check("⭐ a kept non-empty fold.v1 migrates: its known keys collapsed, the rest expanded, unknown keys ignored, fold.v1 removed",
    k.d.querySelector('.cmf-card[data-key="programs"]').classList.contains("cmf-folded") && k.d.querySelectorAll(".cmf-card.cmf-folded").length === 1
    && k.store[KEY("programs")] === "collapsed" && k.store[KEY("cr")] === "expanded" && !("nope" in k.store) && !Object.keys(k.store).some((x) => /nope/.test(x))
    && !("cplCommons.fold.v1" in k.store));
  const kk = load("#commons", { store: { "cplCommons.front.v1": "1", "cplCommons.fold.v1": '["programs"]', [KEY("programs")]: "expanded" } });
  await kk.M.boot(); await settle();
  check("the migration never overwrites a v2 key already there", kk.store[KEY("programs")] === "expanded" && !cardEl(kk.d, "programs").classList.contains("cmf-folded"));
  for (const v of ["[]", "not json", '{"cr":1}', '["nope"]']) {
    const e0 = load("#commons", { store: { "cplCommons.front.v1": "1", "cplCommons.fold.v1": v } });
    await e0.M.boot(); await settle();
    check("fold.v1 " + v + " reads as no choice: every card collapsed, no v2 key written, fold.v1 removed",
      cardsOf(e0.d).every((c) => c.classList.contains("cmf-folded")) && !Object.keys(e0.store).some((x) => /cardFold/.test(x)) && !("cplCommons.fold.v1" in e0.store));
  }
  const pw = load("#commons", { throws: true });
  let threw = null;
  try { await pw.M.boot(); await settle(); } catch (err) { threw = err; }
  check("⭐ a localStorage that throws (a private window): no error, every card collapsed, the controls still work",
    !threw && cardsOf(pw.d).length === 10 && cardsOf(pw.d).every((c) => c.classList.contains("cmf-folded"))
      && (pw.d.getElementById("cmf-all").click(), cardsOf(pw.d).every((c) => !c.classList.contains("cmf-folded"))));

  // (5) the load-error notice
  const e = load("#commons", { files: { "kb/status/commons.json": null } });
  await e.M.boot(); await settle();
  check("⭐ the load-error notice fires when the status file cannot be read", /The Commons’ figures could not be read|The Commons' figures could not be read/.test(txt(e.d.getElementById("commons-root"))));

  // (6) addresses, the greeting, tokens
  check("tabs.js folds #collect into the Commons tab and rewrites #commons/data to #collect", /'collect': \['commons', 'collect'\]/.test(TABS) && require("../commons_addresses.js").lands("#commons/data/hunts") === "#collect/hunts");
  check("a bookmarked #commons/details redirects to the front page; the decision record stays",
    /function retiredCommonsTo/.test(COMMONS) && /a\[0\] === "details" && a\[1\] === "decisions"/.test(COMMONS)
    && /return "commons"/.test(COMMONS));
  check("First Light does not greet on the Commons", /function onCommons\(\)/.test(FL) && /if \(onCommons\(\)\) return;/.test(FL));
  const hexLines = SRC.split("\n").filter((l) => /#[0-9A-Fa-f]{6}\b/.test(l) && !/^\s*\/\//.test(l));
  check("raw hex only in the token block", hexLines.every((l) => /--cmf-[a-z-]+:#/.test(l)));
  check("the module is on the Pages allowlist", /^publish commons_front\.js$/m.test(fs.readFileSync(".github/pages_allowlist.txt", "utf8")));
  check("no write path", !/method:\s*"(POST|PATCH|PUT|DELETE)"|\/rpc\//.test(SRC));
  check("American spelling", !/\b(colour|behaviour|organisation|analyse|centre|catalogue|whilst|amongst)\b/i.test(SRC));

  // (7) The Courses and M-IDs rescore (S819; the rulings of December 15 and 16, 2026). The figures are a fixture with
  // the shape kb/_row_audit.py writes (stats.receipt_credit, carried by kb/status/commons.json), so the card is checked
  // whatever the day's audit holds; tests/course_rescore_test.py checks the auditor's own counts.
  {
    const withCredit = (rc, more) => {
      const C = JSON.parse(JSON.stringify(FILES["kb/status/commons.json"]));
      const row = C.rows.find((r) => r.key === "course");
      Object.assign(row.facts, { total: 2000, ready: 1200, needs_review: 760, needs_repair: 40, not_ready: 0 }, more || {});
      if (rc) row.facts.receipt_credit = rc; else delete row.facts.receipt_credit;
      return { "kb/status/commons.json": C };
    };
    const RC = { ai_checked_weight: 0.75, bulk_confirm_minute: "2026-11-24T12:46", with: { at_85: 1200, at_90: 640, needs_repair: 40 },
      without: { at_85: 560, at_90: 300, needs_repair: 52 }, cards_up: 1010, cards_down: 0, credited: { person: 230, ai_checked: 120, bulk_confirm: 700 } };
    const y = load("#commons", { files: withCredit(RC, { at_90: 640 }) });
    await y.M.boot(); await settle();
    const card = y.d.querySelector('.cmf-card[data-key="courses"]'), head = txt(card.querySelector(".cmf-headline"));
    check("⭐ (7) the Courses and M-IDs headline shows the new count at 85 or better and what it was",
      head === "1,200 of 2,000 cards the automatic check scores as ready (85 or better of 100), up from 560 now that curation already done counts");
    const lines = Array.from(card.querySelectorAll('.cmf-check[data-ref="ready"] .cmf-rescore')).map(txt);
    check("(7) the ready check says what counts: a person's receipt in full, a checked value at the setting, the codes filed together at that same credit",
      lines.length === 2 && lines[0] === "Curation already done counts toward a card’s score. A person’s ruling or confirm counts in full, on 230 cards. "
        + "A value an automatic check confirmed, with its receipt on file, counts at 75 of 100, on 820 cards; 700 of those rest on the subject codes filed together on November 24, which count at that same 75 of 100.");
    check("(7) and the three figures before and after, with the cards that moved up and none down",
      lines[1] === "With that credit, cards at 85 or better went from 560 to 1,200, cards at 90 or better from 300 to 640, and cards that need repair from 52 to 40. 1,010 cards score higher and none scores lower.");
    check("(7) the count at 90 or better is on the card", /640 cards score 90 or better; the headline counts 85 or better\./.test(txt(card)));
    check("(7) the setting's value is read, never typed in: a weight of 0.6 reads 60 of 100",
      await (async () => { const z = load("#commons", { files: withCredit(Object.assign({}, RC, { ai_checked_weight: 0.6 })) }); await z.M.boot(); await settle();
        return /counts at 60 of 100, on 820 cards/.test(txt(z.d.querySelector('.cmf-card[data-key="courses"]'))); })());
    check("(7) a card that moved down is said, never hidden",
      await (async () => { const z = load("#commons", { files: withCredit(Object.assign({}, RC, { cards_down: 3 })) }); await z.M.boot(); await settle();
        return /1,010 cards score higher and 3 score lower\./.test(txt(z.d.querySelector('.cmf-card[data-key="courses"]'))); })());
    const n = load("#commons", { files: withCredit(null, { at_90: undefined }) });
    await n.M.boot(); await settle();
    const plain = n.d.querySelector('.cmf-card[data-key="courses"]');
    check("(7) an audit written before the rescore draws the headline alone: no before figure, no rescore lines, the count at 90 TBA",
      txt(plain.querySelector(".cmf-headline")) === "1,200 of 2,000 cards the automatic check scores as ready (85 or better of 100)"
      && !plain.querySelector(".cmf-rescore") && /The count at 90 is TBA/.test(txt(plain)));
    check("(7) no internal name and no person's name in the rescore words", !/\b(Sky|COBIx|Sam)\b/.test(head + lines.join(" ")));
    check("(7) the rescore draws no glyph and no raw color", !/[^\x00-\x7F’]/.test(lines.join(" ")) && !/rescore[^\n]*#[0-9a-fA-F]{3,6}\b/.test(SRC));
  }

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0]));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
