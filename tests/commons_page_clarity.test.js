// Commons page clarity: Sam's eight asks of 2026-11-21 (in session) on the CPL Commons front page, #commons.
//
// WHAT THIS GUARDS (each a way the page would mislead or lose him again):
//   (1) ⭐ the Jobs sidebar (S756, in Needs you's place) is the one ranked list, one row a job (never one a college),
//       each with the count a person's action moves, each opening its view in one click. The rank sets the order (S812,
//       COBIx's audit of Dec 15, in place of wave blockers first): a pinned milestone first, then what a job frees times
//       its readiness, highest first; a wave blocker leads only a tie.
//   (2) ⭐ an item he finished leaves Course Outline Fixes, Catalog Fixes and Term Reports Needed on the live read, with
//       no nightly build between, and each list head counts it in a green "Handed over: N" chip; a hand-over our reader
//       could not read still waits.
//   (3) ⭐ the widget shows "Data Collection Phase 1 ETA" and "Data Curation Phase 1 ETA", each an estimated date or
//       TBA, never a date from fewer than 5 counted days; curation counts bulk curation (a set-aside, a rule) beside a
//       person's edits; "Phase 1" links to the Plan card. Since S812 (COBIx's audit of Dec 15) the stat table holds four
//       lines (Courses w/ objectives sits just above Curate ETA), each read by its name; a met target (programs left 0,
//       the tail set aside) is dated its headline day, so the thin-window guard reads a headline with no tail.
//   (4) the Collect / Curate / Connect headers are larger, and each card sits under its own.
//   (5) the Plan card lists Phases 1, 2 and 3, each with Collected, Curated, Connected and Left.
//   (6) ⭐ no "Counting Method" survives; "...(more)" is a button with aria-expanded that reads "(less)" when open.
//   (7) ⭐ the chart: a solid line of records a day, a dashed pace-needed line, a dotted trend (S723: no cost panel), the same
//       dates, a readout the arrow keys move, and the table beside it.
//   (8) ⭐ the College Data Collection card: one line per dataset, each count a link to College Data Collection
//       filtered to those colleges (the filter counts the same colleges), the one fix that reaches the most colleges,
//       the colleges that moved this week, and "Open College Data Collection".
//   and the plain words: no label opens on What, When, How or Why; no Z time, no "fold" or "queue" in rendered text.
//
// Run from repo root: `npm test` (or `node tests/commons_page_clarity.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const SRC = fs.readFileSync("commons_front.js", "utf8");
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const BASE = {};
["kb/status/commons.json", "kb/status/program-requirements.json", "kb/status/commons_data.json", "kb/reference/industry_credential_skills.json",
  "kb/status/held_subject_codes.json", "kb/status/local_subject_titles.json", "kb/status/commons_history.json", "kb/reference/model_spend_daily.json", "kb/exhibits_review.json"]
  .forEach((f) => { BASE[f] = J(f); });
["exhibit", "cr", "course", "subjects"].forEach((k) => { BASE["kb/status/" + k + ".json"] = J("kb/status/" + k + ".json"); });
const OPEN_HUNT = J("tests/fixtures/commons_hunt_open.json");

function load(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (opts.hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.scrolled = [];
  w.Element.prototype.scrollIntoView = function () { w.scrolled.push(this.id || this.tagName); };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  const files = Object.assign({}, BASE, opts.files || {});
  w.fetch = function (url) {
    url = String(url);
    if (/rpc\/commons_handover_summary/.test(url)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve((opts.summary || []).slice()) });
    if (/rest\/v1\/kb_curation/.test(url)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
    const hit = files[url.split("?")[0]];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, store };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
function withData(change) { const d = JSON.parse(JSON.stringify(BASE["kb/status/commons_data.json"])); change(d); return d; }
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }
/* The Priority List's order is the rank (S812, COBIx's audit of Dec 15): a pinned milestone first, then what a job frees
   times its readiness, highest first (each row's rank line carries its score); a tie keeps the wave, then the pillar. */
function rankOf(li) {
  const r = li.querySelector(".cmf-job-r"), sc = r && r.getAttribute("data-score");
  return { pin: /^Next big move\./.test(txt(r)), score: /^\d+$/.test(sc || "") ? +sc : NaN,
    band: li.getAttribute("data-wave") === "yes" ? 0 : 1 + ["Collect", "Curate", "Connect"].indexOf(li.getAttribute("data-pillar")) };
}
function inRank(list) {
  return list.every((li, i) => { const b = rankOf(li); if (!(b.score >= 0) || b.band < 0) return false; if (!i) return true;
    /* Since Dec 16 (Sam's order of operations) the rank orders the rows inside each group of the order (data-order). */
    if ((list[i - 1].getAttribute("data-order") || "") !== (li.getAttribute("data-order") || "")) return true;
    const a = rankOf(list[i - 1]); return ((b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.score - a.score || a.band - b.band) <= 0; });
}
const rankWords = (list) => list.map((li) => { const r = rankOf(li); return (r.pin ? "pin " : "") + r.score + ":" + r.band + ":" + li.getAttribute("data-job"); }).join(" ");
/* A stat-table line read by its name, never its position, and its ETA cell's text (null where the line draws none). */
const etaLine = (y, name) => Array.from(y.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")).find((tr) => txt(tr.querySelector("th")) === name);
const etaOf = (y, name) => { const tr = etaLine(y, name), c = tr && tr.querySelector("td.cmf-eta-cell"); return c ? txt(c) : null; };

(async function () {
  // ── (1) the Jobs list (S756, in Needs you's place), with every still-taught course open (a fixture) ──
  let x = load({ files: { "kb/status/commons_data.json": withData((d) => { d.blocked_hunt = OPEN_HUNT; }) } });
  await x.M.boot(); await settle();
  let rank = Array.from(x.d.querySelectorAll("#cmf-jobs-list > li"));
  const hunted = OPEN_HUNT.colleges.filter((c) => c.hunted && !c.filed);
  check("(1) ⭐ the Jobs sidebar holds the one ranked list, and Needs you is gone", rank.length > 0 && !!x.d.querySelector("#cmf-jobs #cmf-jobs-box") && !x.d.getElementById("cmf-needs"), rank.length);
  check("(1) ⭐ the rank sets the order: a pinned milestone first, then what a job frees times its readiness, highest first; a wave blocker leads a tie",
    rank.length > 0 && inRank(rank), rankWords(rank));
  const hc = BASE["kb/status/held_subject_codes.json"].totals;
  /* S755 (Sam, 2026-11-29: the 432 "has been stuck there"): the ask counts only the held courses a common subject code
     decision releases. A shell title (practicum, seminar) stays held whatever a college decides, so it is never
     promised: with any shell hold in the file, the promise is below the whole held count. */
  let dec = 0, decCodes = 0;
  (BASE["kb/status/held_subject_codes.json"].codes || []).forEach((c) => { let n = 0; for (const k in (c.by_reason || {})) if (k !== "shell_title_no_convention") n += c.by_reason[k]; dec += n; if (n) decCodes++; });
  const shellHeld = (hc.by_reason || {}).shell_title_no_convention || 0;
  const heldLi = x.d.querySelector('#cmf-jobs-list > li[data-job="held"]');
  /* S768n (2026-12-03): the nightly sync carried Sam's Dec 2 saves, and the committed file now holds shell titles
     only. With nothing a decision frees, the job is off the list; it never promises a shell-title course. */
  check("(1) ⭐ the codes the M-ID mint holds on show only what a decision frees, and no job when a decision frees none",
    dec > 0
      ? !!heldLi && txt(heldLi.querySelector(".cmf-job-m")) === decCodes.toLocaleString("en-US") + " local code" + (decCodes === 1 ? "" : "s") + "; a decision frees " + dec.toLocaleString("en-US") + " course" + (dec === 1 ? "" : "s") + " for an M-ID"
      : !heldLi && shellHeld === hc.held,
    dec + " in " + decCodes + " | " + (heldLi ? txt(heldLi) : "no held job"));
  /* The promise itself stays pinned on a fixture that always has a decision to make. */
  {
    const fx = JSON.parse(JSON.stringify(BASE["kb/status/held_subject_codes.json"]));
    fx.codes[0].by_reason = { no_route_gives_a_subj4: 2, shell_title_no_convention: 1 };
    fx.totals.by_reason = Object.assign({}, fx.totals.by_reason, { no_route_gives_a_subj4: 2 });
    fx.totals.held = (fx.totals.held || 0) + 2;
    const y = load({ files: { "kb/status/commons_data.json": withData((d) => { d.blocked_hunt = OPEN_HUNT; }), "kb/status/held_subject_codes.json": fx } });
    await y.M.boot(); await settle();
    const li = y.d.querySelector('#cmf-jobs-list > li[data-job="held"]');
    check("(1) ⭐ with two courses a decision frees under one code, the job promises exactly those",
      !!li && txt(li.querySelector(".cmf-job-m")).indexOf("1 local code; a decision frees 2 courses for an M-ID") === 0, li ? txt(li.querySelector(".cmf-job-m")) : "no held job");
  }
  check("(1) ⭐ the shell-title courses a decision cannot release are never promised", shellHeld === 0 || !rank.some((li) => txt(li).indexOf("frees " + hc.held.toLocaleString("en-US") + " course") >= 0));
  const open = hunted.reduce((n, c) => n + c.still_taught.length, 0);
  /* The Priority List (Sam, 2026-11-30): a job's name is plain text; Detailed View opens its work in place, and the
     view line names the view's address. */
  const hunt = x.d.querySelector('#cmf-jobs-list > li[data-job="hunt"]'), huntA = hunt && hunt.querySelector(".cmf-job-t");
  check("(1) ⭐ the outlines a person must find are one job, counted, its view named, opened in place by Detailed View", hunt && txt(huntA) === "Outlines to find by hand" && huntA.tagName === "SPAN"
    && txt(hunt.querySelector(".cmf-job-v")) === "view: #collect/slos" && !!hunt.querySelector("button.cmf-job-dv") && txt(hunt.querySelector(".cmf-job-m")) === open + " course" + (open === 1 ? "" : "s") + " at " + hunted.length + " college" + (hunted.length === 1 ? "" : "s"), hunt && txt(hunt));
  check("(1) ⭐ no job is one college's row: the list holds one row a job", !rank.some((li) => /: (course outlines|catalog)$/.test(txt(li.querySelector(".cmf-job-t")))));
  check("(1) ⭐ every job names its view by its address, or the hand-over on this page, and opens it in place", rank.every((li) => { const v = txt(li.querySelector(".cmf-job-v"));
    return li.getAttribute("data-job") === "owed" ? !!li.querySelector("a.cmf-job-x") : (/^view: #[a-z]/.test(v) || (/^on this page: (.+)$/.test(v) && x.d.getElementById(/^on this page: (.+)$/.exec(v)[1]))) && !!li.querySelector("button.cmf-job-dv"); }),
    rank.map((li) => txt(li.querySelector(".cmf-job-v"))).join(" | "));
  // more colleges to hunt add courses to the one job, never rows
  const many = JSON.parse(JSON.stringify(OPEN_HUNT));
  for (let i = 0; i < 12; i++) many.colleges.push({ slug: "fixture_" + i, college: "Fixture College " + i, hunted: true, filed: false, catalog_url: "", still_taught: [{ course: "FIX " + i, control_number: "CCC9" + i, title: "Fixture" }], answered: [] });
  x = load({ files: { "kb/status/commons_data.json": withData((d) => { d.blocked_hunt = many; }) } });
  await x.M.boot(); await settle();
  const rank2 = Array.from(x.d.querySelectorAll("#cmf-jobs-list > li"));
  check("(1) ⭐ twelve more colleges to hunt move the job's count, and add no row", rank2.length === rank.length
    && txt(x.d.querySelector('#cmf-jobs-list > li[data-job="hunt"] .cmf-job-m')) === (open + 12) + " courses at " + (hunted.length + 12) + " colleges", rank2.length + " / " + rank.length);

  // ── (2) a finished item leaves at once ──
  const C0 = hunted[0], C1 = hunted[1];
  const noCatalog = withData((d) => { d.blocked_hunt = OPEN_HUNT; d.colleges[0].harvested = false; d.colleges[1].harvested = false; });
  const SUMMARY = [
    { dataset: "course_outlines", subject_kind: "course", college: C0.college, course_code: C0.still_taught[0].course, kind: "file", status: "waiting", n: 1 },
    { dataset: "course_outlines", subject_kind: "course", college: C1.college, course_code: C1.still_taught[0].course, kind: "link", status: "could_not_read", n: 1 },
    { dataset: "catalog", subject_kind: "college", college: noCatalog.colleges[0].name, course_code: null, kind: "file", status: "waiting", n: 1 },
    { dataset: "term_reports", subject_kind: "dataset", college: null, course_code: null, kind: "file", status: "waiting", n: 7 }
  ];
  x = load({ files: { "kb/status/commons_data.json": noCatalog }, summary: SUMMARY });
  await x.M.boot(); await settle();
  const outline = x.d.querySelector('.cmf-card[data-key="courses-data"] .cmf-check[data-ref="outlines"]');
  check("(2) ⭐ a course handed over leaves the outline list on the live read",
    !Array.from(outline.querySelectorAll("a[data-course]")).some((l) => txt(l) === C0.still_taught[0].course && l.closest("li").getAttribute("data-hunt-college") === C0.slug));
  check("(2) a hand-over our reader could not read still waits", Array.from(outline.querySelectorAll('li[data-hunt-college="' + C1.slug + '"] a[data-course]')).some((l) => txt(l) === C1.still_taught[0].course));
  check("(2) ⭐ the Jobs list holds only what waits: no Handed over chip, no list of its own", !x.d.querySelector("#cmf-jobs .cmf-handed, #cmf-jobs [data-hunt-college], #cmf-jobs [data-catalog-college]"));
  const colCard = x.d.querySelector('.cmf-card[data-key="colleges"]');
  check("(2) ⭐ the catalog list lives in its card: a college with no catalog stays, a college handed one leaves",
    !!colCard.querySelector('[data-catalog-college="' + (noCatalog.colleges[1].slug) + '"]') && !colCard.querySelector('[data-catalog-college="' + noCatalog.colleges[0].slug + '"]'), txt(colCard));
  check("(2) ⭐ the card holds no quick list (S756: a card summarizes where it stands)", !colCard.querySelector(".cmf-quick"));
  const termFig = (d) => txt(d.querySelector('.cmf-card[data-key="courses-data"] .cmf-check[data-ref="terms"] .cmf-check-fig'));
  check("(2) ⭐ with as many term reports handed over as are wanted, the wanted terms leave", !/Spring 2026/.test(txt(x.d.getElementById("cmf-term-wanted"))) && termFig(x.d) === "7 handed over"
    && !Array.from(x.d.querySelectorAll("#cmf-jobs-list > li")).some((li) => /Term reports/.test(txt(li))), txt(x.d.getElementById("cmf-term-wanted")));
  check("(2) the answered list is gone from the Jobs list", !x.d.querySelector(".cmf-answered, [data-hunt-answered]"));
  check("(2) the source no longer only appends a line: the lists redraw from the live counts", /function redrawJobs\(M\)/.test(SRC) && /M\.handed = rows/.test(SRC));

  // ── COBIx's follow-ups on #3646 ──
  // A term a hand-over names leaves the list; three copies of one term never clear the other two.
  const term = (name, n) => ({ dataset: "term_reports", subject_kind: "dataset", college: null, course_code: null, kind: "file", status: "waiting", n: n, term: name });
  x = load({ files: { "kb/status/commons_data.json": noCatalog }, summary: [term("Spring 2026", 3)] });
  await x.M.boot(); await settle();
  check("(2) ⭐ three hand-overs of one named term leave the other two terms wanted", txt(x.d.getElementById("cmf-term-wanted")).indexOf("Wanted, newest first: Spring 2025 and Fall 2024.") === 0
    && termFig(x.d) === "3 handed over", txt(x.d.getElementById("cmf-term-wanted")));
  x = load({ files: { "kb/status/commons_data.json": noCatalog }, summary: [term("Spring 2026", 1), term("Fall 2024", 1), term(null, 1)] });
  await x.M.boot(); await settle();
  check("(2) two named terms and one more hand-over clear the list", /^No term report waits on you: 3 term reports handed over\./.test(txt(x.d.getElementById("cmf-term-wanted"))), txt(x.d.getElementById("cmf-term-wanted")));
  x = load({ files: { "kb/status/commons_data.json": noCatalog }, summary: [term("Spring 2026", 1), term("Spring 2025", 1)] });
  await x.M.boot(); await settle();
  check("(2) one term left reads as one term", txt(x.d.getElementById("cmf-term-wanted")).indexOf("Wanted, newest first: Fall 2024.") === 0, txt(x.d.getElementById("cmf-term-wanted")));
  // A catalog address opens as a link only when it is a web address.
  const odd = JSON.parse(JSON.stringify(OPEN_HUNT));
  const oddC = odd.colleges.filter((c) => c.hunted && !c.filed);
  oddC[0].catalog_url = "javascript:alert(1)"; oddC[1].catalog_url = "https://catalog.example.edu/";
  x = load({ files: { "kb/status/commons_data.json": withData((d) => { d.blocked_hunt = odd; }) } });
  await x.M.boot(); await settle();
  const li0 = x.d.querySelector('.cmf-hunt li[data-hunt-college="' + oddC[0].slug + '"]'), li1 = x.d.querySelector('.cmf-hunt li[data-hunt-college="' + oddC[1].slug + '"]');
  check("⭐ an address that is not a web address shows as plain text, never a link", li0 && !li0.querySelector("a.cmf-out") && txt(li0.querySelector(".cmf-out-plain")) === "javascript:alert(1)"
    && !Array.from(x.d.querySelectorAll("a[href]")).some((l) => /^javascript:/i.test(l.getAttribute("href"))), li0 && txt(li0));
  check("a web address still opens as a link", li1 && li1.querySelector("a.cmf-out") && li1.querySelector("a.cmf-out").getAttribute("href") === "https://catalog.example.edu/");

  // ── (3) the two estimated dates ──
  x = load();
  await x.M.boot(); await settle();
  /* Sam's compact widget (2026-11-29, #3998): the titles read Collect Progress and Curate Progress; each date is its
     stat-table row's ETA cell, a date or TBA; Phase 1 links to the Plan card from the line's sidebar path. */
  const LINES = ["Programs", "Courses w/ SLOs", "Courses w/ objectives", "Curate ETA"];
  const lines = () => Array.from(x.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")).map((tr) => txt(tr.querySelector("th")));
  check("(3) ⭐ the two titles, exactly", Array.from(x.d.querySelectorAll(".cmf-eta .cmf-title-l")).map(txt).join(" | ") === "Collect Progress | Curate Progress");
  check("(3) ⭐ every ETA is a date or TBA: the four lines, each with its ETA", lines().join(" | ") === LINES.join(" | ") && LINES.every((nm) => /^(\w+ \d+, \d{4}|TBA)$/.test(etaOf(x, nm) || "")),
    lines().map((nm) => nm + ": " + etaOf(x, nm)).join(" | "));
  x.d.querySelector(".cmf-eta .cmf-stat tbody tr th button").click();
  const pa = x.d.querySelector("#cmf-line .cmf-jobs-path a");
  check("(3) ⭐ Phase 1 in the sidebar's path links to the Plan card", pa && txt(pa) === "Phase 1" && pa.getAttribute("data-onpage") === "cmf-card-plan" && !!x.d.getElementById("cmf-card-plan"));
  x.d.getElementById("cmf-line-close").click();
  // too few days: the program headline thinned to three days of its last week
  const PR = J("kb/status/program-requirements.json"), H = PR.headline, last = H[H.length - 1].day;
  const dn = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000, L = dn(last);
  PR.headline = H.filter((h) => { const n = dn(h.day); return n <= L - 7 || n === L || n === L - 3 || n === L - 5; });
  const hist = J("kb/status/commons_history.json"), hd = Object.keys(hist.pairs).sort();
  const thin = { pairs: {} }; [hd[hd.length - 1], hd[hd.length - 9]].forEach((k) => { thin.pairs[k] = hist.pairs[k]; });
  /* What is left comes from the one model (CPL_PROGRAM_RECORDS.compute), so the tail rule's switch moves the page and
     these checks together (hunt-commons-tail-rule-off-six-checks-s803n). The thin-window guard reads the thin week with
     no tail on any day, so programs are left whatever the switch and the date's own rule is what reads TBA (S812,
     COBIx's audit of Dec 15: a met target is dated its headline day). The same thin week with the last day's tail
     removed reads TBA too, and with the tail kept a met target reads its day and says so. */
  const PRnone = JSON.parse(JSON.stringify(PR)); PRnone.headline.forEach((h) => { delete h.tail; });
  x = load({ files: { "kb/status/program-requirements.json": PRnone, "kb/status/commons_history.json": thin } });
  await x.M.boot(); await settle();
  const noneP = x.w.CPL_PROGRAM_RECORDS.compute(PRnone);
  check("(3) ⭐ a program window with a count on fewer than 5 of its days reads TBA, never a date", noneP.left > 0 && etaOf(x, "Programs") === "TBA" &&
    /fewer than 5 days/.test(txt(x.d.querySelector("#cmf-eta-collect .cmf-title1"))), etaOf(x, "Programs") + " | left " + noneP.left);
  /* S813 (#4834's follow-up, COBIx's audit of Dec 15): the Curate date takes the same guard. On this thin week the
     references are still open, so the burndown's day is not shown: the date reads TBA and no pace-needed line is drawn. */
  const curEta = etaOf(x, "Curate ETA");
  check("(3) ⭐ a Curate window with a count on fewer than 5 of its days reads TBA, never the burndown's day", curEta === "TBA", curEta);
  x = load({ files: { "kb/status/program-requirements.json": PR, "kb/status/commons_history.json": thin } });
  await x.M.boot(); await settle();
  const thinP = x.w.CPL_PROGRAM_RECORDS.compute(PR), title3 = txt(x.d.querySelector("#cmf-eta-collect .cmf-title1")), thinEta = etaOf(x, "Programs");
  const shortN = (n) => new Date(n * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  check("(3) ⭐ on the same thin week a met target is dated its headline day and says so; with programs left it reads TBA",
    thinP.left === 0 && thinP.tail ? thinEta === shortN(L) && thinP.doneN === L && /Programs are at their target:/.test(title3)
      : thinEta === "TBA" && /fewer than 5 days/.test(title3), thinEta + " | left " + thinP.left + " | tail " + thinP.tail);
  const PRleft = JSON.parse(JSON.stringify(PR)); delete PRleft.headline[PRleft.headline.length - 1].tail;
  x = load({ files: { "kb/status/program-requirements.json": PRleft, "kb/status/commons_history.json": thin } });
  await x.M.boot(); await settle();
  const tbaLeft = etaOf(x, "Programs");
  check("(3) ⭐ …and with programs left, the thin window reads TBA and names its reason", x.w.CPL_PROGRAM_RECORDS.compute(PRleft).left > 0 && tbaLeft === "TBA" &&
    /fewer than 5 days/.test(txt(x.d.querySelector("#cmf-eta-collect .cmf-title1"))), tbaLeft);
  // bulk curation counts: a set-aside that shrinks the universe dates a reference no person touched
  const days = []; for (let i = 7; i >= 0; i--) days.push(new Date((L - i) * 86400000).toISOString().slice(0, 10));
  const bulk = { pairs: {} };
  days.forEach((d, i) => { bulk.pairs[d] = { exhibit: [100, 200 - i * 5, 50], course: [10, 20, 0], cr: [5, 5, 0], subjects: [3, 3, 3] }; });
  bulk.pairs[days[days.length - 1]].course = [20, 20, 0];
  x = load({ files: { "kb/status/commons_history.json": bulk } });
  await x.M.boot(); await settle();
  const cur = etaLine(x, "Curate ETA");
  check("(3) ⭐ curation counts bulk work: set-asides with no hand edit date the Curate ETA (the four references' 14-day burndown, a set-aside counted done; Sam's ruling)",
    !!cur && /^\w+ \d+, \d{4}$/.test(etaOf(x, "Curate ETA") || ""), txt(cur));

  // ── (4) the headers and the groups ──
  x = load();
  await x.M.boot(); await settle();
  const groups = {};
  Array.from(x.d.querySelectorAll(".cmf-group")).forEach((g) => { groups[txt(g.querySelector(".cmf-group-h"))] = Array.from(g.querySelectorAll(".cmf-card")).map((c) => c.getAttribute("data-key")).join(","); });
  check("(4) ⭐ each card under its own header", groups.Collect === "colleges,programs,courses-data" && groups.Curate === "subjects,courses,exhibit,credentials,cr" && groups.Connect === "interconnect", JSON.stringify(groups));
  check("(4) the headers are larger than the cards' titles", /\.cmf-group-h \{[^}]*font-size:clamp\(1\.35rem/.test(SRC) && /\.cmf-card-t \{[^}]*font-size:1\.25rem/.test(SRC));

  // ── (5) the Plan ──
  const plan = x.d.getElementById("cmf-card-plan");
  const phases = plan ? Array.from(plan.querySelectorAll(".cmf-phase")) : [];
  check("(5) ⭐ the Plan card lists Phases 1, 2 and 3", phases.map((p) => txt(p.querySelector("h4"))).join(" | ") === "Phase 1, now | Phase 2, partner data | Phase 3, live connections");
  check("(5) each phase says what it collects, curates and connects, and what is left", phases.every((p) => Array.from(p.querySelectorAll("dt")).map(txt).join(",") === "Collected,Curated,Connected,Left"));
  check("(5) Phase 1's Left line carries this page's own count of programs left", /^About [\d,]+ offered programs/.test(txt(phases[0].querySelectorAll("dd")[3])));

  // ── (6) ...(more) ──
  check("(6) ⭐ no Counting Method, Calculation Method or More detail control survives", !Array.from(x.d.querySelectorAll(".cmf summary, .cmf button")).some((b) => /Counting Method|Calculation Method|^More detail$/i.test(txt(b))));
  const mores = Array.from(x.d.querySelectorAll(".cmf button.cmf-more"));
  check("(6) every card with notes carries ...(more), a button with aria-expanded", mores.length >= 10 && mores.every((b) => txt(b) === "...(more)" && b.getAttribute("aria-expanded") === "false" && x.d.getElementById(b.getAttribute("aria-controls")).hasAttribute("hidden")));
  const pc = x.d.querySelector('.cmf-card[data-key="programs"]'), pm = pc.querySelector(".cmf-more");
  click(x.w, pm);
  check("(6) ⭐ pressed, it opens the card text and its notes and reads (less)", txt(pm) === "(less)" && pm.getAttribute("aria-expanded") === "true" && !x.d.getElementById(pm.getAttribute("aria-controls")).hasAttribute("hidden") && pc.classList.contains("cmf-unclamped"));
  click(x.w, pm);
  check("(6) pressed again, it closes", txt(pm) === "...(more)" && !pc.classList.contains("cmf-unclamped"));
  check("(6) the control is the link blue, underlined, 24px tall", /\.cmf-more \{[^}]*min-height:24px[^}]*color:var\(--cmn-link\)[^}]*text-decoration:underline/.test(SRC));

  // ── (7) the charts (Sam's compact widget, 2026-11-29) ──
  /* The need line is the daily pace still needed, so it draws only while programs are left (CPL_PROGRAM_RECORDS.compute);
     a met target draws none. The committed file with the last day's tail removed leaves programs to collect, so the
     need line is checked drawn on every run, met target or not. */
  const left7 = x.w.CPL_PROGRAM_RECORDS.compute(J("kb/status/program-requirements.json")).left;
  const PR7 = J("kb/status/program-requirements.json"); delete PR7.headline[PR7.headline.length - 1].tail;
  const y7 = load({ files: { "kb/status/program-requirements.json": PR7, "kb/status/commons_history.json": bulk } });
  await y7.M.boot(); await settle();
  check("(7) ⭐ with programs left, the Collect chart draws the dashed need line", y7.w.CPL_PROGRAM_RECORDS.compute(PR7).left > 0 && !!y7.d.querySelector("#cmf-eta-collect .cmf-plot line.cmf-l-need"));
  check("(7) ⭐ Collect: programs solid, courses with SLOs thin with diamonds, need dashed (while programs are left), trend dotted, 7-day pace dash-dot",
    ["path.cmf-l-actual", "path.cmf-l-course", "line.cmf-l-trend", "line.cmf-l-pace7"].every((q) => !!x.d.querySelector("#cmf-eta-collect .cmf-plot " + q))
    && (left7 > 0) === !!x.d.querySelector("#cmf-eta-collect .cmf-plot line.cmf-l-need")
    && /\.cmf-l-need \{[^}]*stroke-dasharray:8 5/.test(SRC) && /\.cmf-l-trend \{[^}]*stroke-dasharray:2 4/.test(SRC) && /\.cmf-l-pace7 \{[^}]*stroke-dasharray:12 3 2 3/.test(SRC));
  const colCol = x.d.getElementById("cmf-eta-collect"), curCol = x.d.getElementById("cmf-eta-curate");
  check("(7) ⭐ no bars in the charts and no folded daily table", !x.d.querySelector(".cmf-eta .cmf-plot-cost, .cmf-eta rect, .cmf-eta details.cmf-tablefold") && colCol.querySelectorAll(".cmf-plot").length === 1 && curCol.querySelectorAll(".cmf-plot").length === 1);
  const etaCols = Array.from(x.d.querySelectorAll(".cmf-dates > .cmf-eta-col"));
  check("(7) ⭐ two panels side by side, Collect then Curate, over the stat table; the heading is for screen readers",
    etaCols.length === 2 && etaCols[0] === colCol && etaCols[1] === curCol && x.d.querySelector(".cmf-eta > .cmf-statwrap[role=region] table.cmf-stat") && x.d.getElementById("cmf-eta-h").classList.contains("cmf-sr"));
  check("(7) ⭐ Curate projects to its ETA: solid, need dashed, trend dotted", !!curCol.querySelector(".cmf-plot path.cmf-l-actual") && !!curCol.querySelector(".cmf-plot line.cmf-l-trend") && x.d.getElementById("cmf-plots-cur"));
  check("(7) the legend says each line in words, for screen readers", /Solid line, round dots/.test(txt(colCol.querySelector(".cmf-legend"))) && /Dashed line: daily pace needed/.test(txt(colCol.querySelector(".cmf-legend"))) && /Dash-dot line/.test(txt(colCol.querySelector(".cmf-legend"))));
  const plots = x.d.getElementById("cmf-plots"), ro = x.d.getElementById("cmf-readout"), r0 = txt(ro);
  plots.dispatchEvent(new x.w.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
  check("(7) ⭐ the keyboard reads one day at a time: the readout moves and is a live region", plots.getAttribute("tabindex") === "0" && ro.getAttribute("aria-live") === "polite" && txt(ro) !== r0 && /programs collected|no count/.test(txt(ro)) && !/cost/.test(txt(ro)), r0 + " -> " + txt(ro));
  plots.dispatchEvent(new x.w.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  check("(7) ⭐ Enter opens the line's sidebar, scoped headers in its table; Esc closes it", !!x.d.getElementById("cmf-line") && Array.from(x.d.querySelectorAll("#cmf-line .cmf-table th")).every((t) => t.hasAttribute("scope")));
  x.d.dispatchEvent(new x.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  check("(7) Esc closed it", !x.d.getElementById("cmf-line"));
  check("(7) the plots scale to the width, with no fixed pixel width", /\.cmf-plot \{ width:100%/.test(SRC) && !/\.cmf-plot \{[^}]*width:\d+px/.test(SRC));

  // ── the rulings job and the doubt list (Sam, S723, 2026-11-24: "I don't remember anything about those rulings...",
  //    "maybe cobix can find them..."; S756: each is one job on the Jobs list) ──
  const doubtWith = (ids) => ({ cards: ids.map((id) => ({ id: id, why: ["description"] })) });
  x = load({ files: { "kb/ccr_doubt.json": doubtWith(["KINE M1524", "KINE M1762", "KINE M1142"]) } });
  await x.M.boot(); await settle();
  const rk = Array.from(x.d.querySelectorAll("#cmf-jobs-list > li"));
  const owedLi = x.d.querySelector('#cmf-jobs-list > li[data-job="owed"]'), ask = owedLi && owedLi.querySelector("a.cmf-job-x");
  check("⭐ the rulings job never claims a ruling: it counts the cards still listed and asks COBI to look",
    owedLi && txt(owedLi.querySelector(".cmf-job-t")) === "Ask COBI to find the rulings" && txt(ask) === "Open a new tracker issue" && !owedLi.querySelector(".cmf-job-dv") && txt(owedLi.querySelector(".cmf-job-m")) === "2 cards named as ruled on, with no ruling on file"
    && !/you already ruled|COBI owes|M1553|M1142/.test(txt(owedLi)) && ask.getAttribute("target") === "_blank" && /noopener/.test(ask.getAttribute("rel"))
    && /^https:\/\/github\.com\/CPL-Initiative\/cpl-project-tracker\/issues\/new\?title=Find%20the%20Discipline%20in%20doubt%20rulings/.test(ask.getAttribute("href")) && /M1524%20and%20M1762/.test(ask.getAttribute("href")), owedLi && txt(owedLi));
  const curate = rk.filter((li) => li.getAttribute("data-pillar") === "Curate" && li.getAttribute("data-wave") === "no");
  check("⭐ it is the last Curate job", curate[curate.length - 1] === owedLi, curate.map((li) => li.getAttribute("data-job")).join(","));
  const doubtLi = x.d.querySelector('#cmf-jobs-list > li[data-job="doubt"]');
  doubtLi.querySelector(".cmf-job-dv").dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await settle();
  check("⭐ the doubt job's Detailed View lists its cards, the first selected, each opening the doubt filter", Array.from(x.d.querySelectorAll("#cmf-bar-list > li")).map((li) => li.getAttribute("data-item")).join(",") === "KINE M1524,KINE M1762,KINE M1142"
    && x.d.querySelector("#cmf-bar-list > li").classList.contains("cmf-bar-on") && x.d.querySelector("#cmf-bar-list > li a").getAttribute("href") === "#coci-lookup/list/doubt");
  check("⭐ the doubt list is one job with its count, naming the Courses List's doubt filter, opened in place by Detailed View", doubtLi && txt(doubtLi.querySelector(".cmf-job-m")) === "3 cards to rule on"
    && txt(doubtLi.querySelector(".cmf-job-v")) === "view: #coci-lookup/list/doubt" && txt(doubtLi.querySelector(".cmf-job-t")) === "Common subject in doubt" && !doubtLi.querySelector(".cmf-job-name a")
    && /^3 to rule on/.test(txt(x.d.querySelector('.cmf-card[data-key="courses"] .cmf-check[data-ref="doubt"] .cmf-check-fig'))));
  x = load({ files: { "kb/ccr_doubt.json": doubtWith([]) } });
  await x.M.boot(); await settle();
  check("⭐ an empty doubt list takes both jobs off the list", !x.d.querySelector('#cmf-jobs-list > li[data-job="owed"], #cmf-jobs-list > li[data-job="doubt"]'));

  /* Sam, 2026-11-24: "don't refer to cobix as, like sky, it is an internal tool". The page names COBI. */
  x = load({ files: { "kb/ccr_doubt.json": doubtWith(["KINE M1524"]) } });
  await x.M.boot(); await settle();
  check("⭐ the rendered page never names COBIx or Sky", !/COBIx|\bSky\b/.test(txt(x.d.querySelector(".cmf"))), (txt(x.d.querySelector(".cmf")).match(/.{40}(COBIx|\bSky\b).{20}/) || [""])[0]);

  // ── (8) College Data Collection, folded into the Colleges and catalogs card (Sam's card goals, 2026-12-02) ──
  const cdc = x.d.getElementById("cmf-card-colleges"), X = x.w.CPL_COMMONS_DATA, CM = X.model(BASE["kb/status/commons_data.json"]);
  check("(8) ⭐ the folded checks link Open College Data Collection", cdc && Array.from(cdc.querySelectorAll(".cmf-act a")).some((l) => txt(l) === "Open College Data Collection" && l.getAttribute("href") === "#collect") && !x.d.getElementById("cmf-card-cdc"));
  const lineLis = Array.from(cdc.querySelectorAll(".cmf-cdc-lines li"));
  check("(8) one line per dataset: catalogs, course outlines, credentials", lineLis.map((l) => l.getAttribute("data-dataset")).join(",") === "catalogs,outlines,credentials");
  const countLinks = Array.from(cdc.querySelectorAll('.cmf-cdc-lines a[href^="#collect/"]'));
  X._reset();
  const bad = countLinks.filter((l) => {
    const k = l.getAttribute("href").slice("#collect/".length), f = X.filterOf(k), n = +(/([\d,]+)/.exec(txt(l)) || [0, "-1"])[1].replace(/,/g, "");
    return !f || CM.colleges.filter((c) => f.test(c, CM)).length !== n;
  });
  check("(8) ⭐ every count is a link carrying its filter, and the filter counts the same colleges", countLinks.length === 6 && !bad.length, bad.map((l) => l.getAttribute("href") + " " + txt(l)).join(" | "));
  check("(8) the denominator is the file's own college count", lineLis[0] && txt(lineLis[0]).indexOf(" of " + CM.colleges.length + " colleges and campuses done") > 0);
  check("(8) the stuck count says a person or a fix, as the list it opens does", lineLis.slice(0, 2).every((li) => /Stuck on a person or a fix: \d+/.test(txt(li))) && !/Stuck: waiting on a person:/.test(txt(cdc)), txt(lineLis[0]));
  check("(8) the counting method names the districts beside the colleges and campuses", /colleges and continuing-education campuses, in \d+ districts \(\d+ plus Calbright\)\./.test(txt(cdc)), txt(cdc).slice(-260));
  const top = cdc.querySelector(".cmf-topfix"), topA = top && top.querySelector('a[href^="#collect/fix_"]');
  const topKey = topA ? topA.getAttribute("href").slice("#collect/fix_".length) : "";
  const reach = CM.colleges.filter((c) => (X.leversOf(c)[topKey] || 0) > 0).length;
  const most = Math.max.apply(null, Object.keys(CM.rule.levers).map((k) => CM.colleges.filter((c) => (X.leversOf(c)[k] || 0) > 0).length));
  check("(8) ⭐ the top line names one fix and the colleges it reaches, the most of any fix", topA && /^Top fix: /.test(txt(top)) && txt(topA) === reach + " colleges" && reach === most, txt(top));
  check("(8) the stuck colleges name the fix the file records, each opening its row", Array.from(cdc.querySelectorAll(".cmf-stuck a")).every((l) => /^#collect\/college\/[a-z0-9_-]+$/.test(l.getAttribute("href"))) && cdc.querySelectorAll(".cmf-stuck a").length > 0);
  check("(8) Colleges that moved this week, with its count opening the filtered list", txt(Array.from(cdc.querySelectorAll("h4")).find((h) => /moved/.test(txt(h)))) === "Colleges that moved this week" && !!cdc.querySelector('a[href="#collect/fresh"]'));
  // College Data Collection itself opens filtered to a card's colleges, from the address
  const cd = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { url: "https://example.org/index.html#collect/catalogs_stuck", runScripts: "dangerously" });
  const cw = cd.window;
  cw.fetch = (u) => { const hit = BASE[String(u).split("?")[0]] || (/cdc_integrations/.test(u) ? { integrations: [] } : null); return Promise.resolve(hit ? { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) }); };
  cw.scrollTo = () => {};
  ["commons_program_records.js", "commons_data_sharing.js", "commons_data_integrations.js", "commons_eta_clock.js", "commons_data.js"].forEach((f) => cw.eval(fs.readFileSync(f, "utf8")));
  await cw.CPL_COMMONS_DATA.boot(cw.document.getElementById("root"), "catalogs_stuck");
  for (let i = 0; i < 20; i++) await tick();
  const stuckN = CM.colleges.filter((c) => X.catalogState(CM, c) === "stuck").length;
  check("(8) ⭐ #collect/catalogs_stuck opens College Data Collection filtered to those colleges", txt(cw.document.getElementById("cdd-shown")).indexOf("Showing " + stuckN + " of " + CM.colleges.length + ": Catalogs: waiting on a person or a fix") === 0, txt(cw.document.getElementById("cdd-shown")));
  await cw.CPL_COMMONS_DATA.boot(cw.document.getElementById("root"), "fix_" + topKey);
  for (let i = 0; i < 20; i++) await tick();
  check("(8) and the top fix's address opens the colleges it reaches", txt(cw.document.getElementById("cdd-shown")).indexOf("Showing " + reach + " of ") === 0, txt(cw.document.getElementById("cdd-shown")));

  // ── the plain words ──
  const page = txt(x.d.querySelector(".cmf"));
  const labels = Array.from(x.d.querySelectorAll(".cmf h2, .cmf h3, .cmf h4, .cmf summary, .cmf button, .cmf a, .cmf dt")).map(txt).filter(Boolean);
  check("⭐ no label opens on What, When, How or Why", labels.every((l) => !/^(what|when|how|why)\b/i.test(l)), labels.filter((l) => /^(what|when|how|why)\b/i.test(l)).join(" | "));
  check("⭐ no Z time and no UTC in the rendered text", !/\d\d:\d\dZ\b|\bUTC\b/.test(page));
  check("⭐ no coder words: fold or queue", !/\bfold(s|ed)?\b|\bqueue\b/i.test(page), (page.match(/.{40}\b(fold|queue)\b.{40}/i) || [""])[0]);
  check("no glyph in the Jobs list", !/[\u2190-\u21FF\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u.test(txt(x.d.getElementById("cmf-jobs"))));
  check("tokens only: a raw hex only in the token block", SRC.split("\n").filter((l) => /#[0-9A-Fa-f]{6}\b/.test(l) && !/^\s*\/\//.test(l)).every((l) => /--cmf-[a-z-]+:#/.test(l)));
  check("American spelling", !/\b(colour|behaviour|organisation|analyse|centre|catalogue|whilst|amongst)\b/i.test(SRC));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
