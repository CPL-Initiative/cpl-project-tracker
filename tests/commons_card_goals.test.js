// Every CPL Commons card states what 100% means, with its live measures under it, and shows no typed-in figure (Sam,
// December 2, 2026, relayed by COBIx to session S764; the Collection rule "No typed-in figures: a number on a page is
// computed from data, or says 'as of' with its source"). The goal text lives in kb/reference/commons_card_goals.json,
// never in code; commons_front.js computes each measure from a file the page already reads (GOAL_METRICS).
//
// WHAT THIS GUARDS (each a way a card would show a number no data backs, or lose its goal):
//   (G1) ⭐ the typed-in literals are gone from commons_front.js: the CR inventory's settled 2235, Interconnectivity's
//        "1 of 4", "3 blocked" and its fixed list counts, College Data Collection's "0 of", and the Plan's "1 of 3";
//        and no card on the drawn page reads 2,235, "1 of 4", "3 blocked" or a "0 of" headline;
//   (G2) ⭐ every card on the page has a goal in the file and draws "100% means: " with the file's own words, and every
//        card the file names is a card on the page;
//   (G3) ⭐ a line the file marks not_measured reads exactly "not measured yet" and carries no digit; a line naming a
//        measure this page does not know reads the same, never a number;
//   (G4) ⭐ every measure the file names is one GOAL_METRICS computes (a typo would read "not measured yet" silently);
//   (G5) ⭐ Interconnectivity counts the integrations list: adding an entry to it moves the headline, the pill, the
//        datasets check and the goal's Live line, and the registry holds ASSIST, PPM, CVC, the Credential Registry
//        and eTranscript;
//   (G6) ⭐ the Programs card and its job share one denominator, the target (Active programs less those set aside);
//   (G7) ⭐ the in-doubt job belongs to the Courses bot, not Common CRs;
//   (G8) College Data Collection has no card of its own: its checks sit on Colleges and catalogs, whose headline is the
//        catalogs collected;
//   (G9) every measured line's figure is a link to the place that holds what it counts;
//   (G10) ⭐ the Plan counts finished phases from data: every Phase 2 connection live moves "0 of 3" to "1 of 3".
//   (G11) ⭐ the Courses card's 100% means names no skills until a course-skills source exists (Sam, 2026-12-16, D3).
//   (G12) ⭐ the CR card reads the pair match (Sam, 2026-12-16, D11) from kb/status/cr_pair_match.json: matched of
//        map_pairs with its share and "as of" day, linked to #cr-reference; TBA with no file or a malformed one; the old
//        cr_inventory not-measured line is gone.
// Mutations that turn this red: restoring any literal in (G1); deleting a card's goal from the file (G2); drawing a
// number for a not_measured line (G3); misspelling a metric key (G4); typing the integrations count back in (G5);
// putting P.active back in the Programs job (G6); moving "doubt" back to Common CRs (G7); restoring the cdc card (G8).
// Run from repo root: `npm test` (or `node tests/commons_card_goals.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));

const FRONT = fs.readFileSync("commons_front.js", "utf8");
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const GOALS = J("kb/reference/commons_card_goals.json");
const INTEG = J("kb/status/cdc_integrations.json");
const BOTS = J("kb/reference/cobi_area_bots.json");

function load(files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html#commons", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({}, x || {}) };
  w.fetch = function (url) {
    url = String(url).split("?")[0];
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(body)) });
    if (/rest\/v1|rpc\//.test(url)) return ok([]);
    if (files && url in files) return files[url] == null ? Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) }) : ok(files[url]);
    if (fs.existsSync(url) && fs.statSync(url).isFile()) return ok(J(url));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
const cardOf = (x, k) => x.d.querySelector('.cmf-card[data-key="' + k + '"]');
const goalLine = (x, k, metric) => x.d.querySelector('.cmf-card[data-key="' + k + '"] .cmf-goal-sub[data-metric="' + metric + '"]');

(async function () {
  /* ── (G1) the literals, in the source ── */
  const gone = [["the CR inventory's settled 2235", /settled:\s*2235|2,235/], ["Interconnectivity's \"1 of 4\"", /big:\s*"1 of 4"|figOf\(1,\s*" of 4"\)|meterOf\(1,\s*4,/],
    ["Interconnectivity's \"3 blocked\"", /pill:\s*"3 blocked"|figOf\(3,\s*" blocked"\)/], ["the fixed API and priority counts", /figOf\(4,\s*" to reach"\)|figOf\(3,\s*" in progress"\)/],
    ["College Data Collection's \"0 of\"", /big:\s*"0 of "/], ["the Plan's \"1 of 3\"", /big:\s*"1 of 3"/]];
  gone.forEach((g) => check("(G1) ⭐ commons_front.js holds no " + g[0], !g[1].test(FRONT), (FRONT.match(g[1]) || [""])[0]));

  let x = load();
  await x.M.boot(); await settle();
  const cards = Array.from(x.d.querySelectorAll(".cmf-card[data-key]"));
  const page = txt(x.d.querySelector(".cmf"));
  check("(G1) ⭐ the drawn page reads no 2,235 and no \"1 of 4\"", !/2,235|\b1 of 4\b/.test(page), (page.match(/.{40}(2,235|\b1 of 4\b).{20}/) || [""])[0]);
  check("(G1) no card's pill reads a typed-in blocked count", cards.every((c) => !/^\d+ blocked$/.test(txt(c.querySelector(".cmf-pill")))), cards.map((c) => txt(c.querySelector(".cmf-pill"))).join(" | "));

  /* ── (G2) a goal on every card, in the file's words ── */
  const keys = cards.map((c) => c.getAttribute("data-key"));
  const named = Object.keys(GOALS.cards);
  check("(G2) ⭐ every card the goals file names is on the page, and every card on the page is in the file", named.slice().sort().join() === keys.slice().sort().join(), named.join() + " vs " + keys.join());
  const noGoal = cards.filter((c) => { const g = GOALS.cards[c.getAttribute("data-key")]; return !g || txt(c.querySelector(".cmf-goal-l")) !== "100% means: " + g.goal; });
  check("(G2) ⭐ every card draws 100% means: and the file's goal, word for word", !noGoal.length, noGoal.map((c) => c.getAttribute("data-key")).join());
  const lineCount = cards.every((c) => c.querySelectorAll(".cmf-goal-sub").length === (GOALS.cards[c.getAttribute("data-key")].lines || []).length);
  check("(G2) every card draws one line per measure the file names", lineCount);
  check("(G2) the goal shows while a card is folded: it sits outside the folding body", cards.every((c) => !c.querySelector(".cmf-x .cmf-goal")));

  /* ── (G3) not measured yet ── */
  const nm = Array.from(x.d.querySelectorAll(".cmf-goal-nm"));
  const nmWant = named.reduce((n, k) => n + (GOALS.cards[k].lines || []).filter((l) => l.not_measured).length, 0);
  check("(G3) ⭐ every not_measured line draws, " + nmWant + " of them", nm.length === nmWant, nm.length);
  check("(G3) ⭐ each reads exactly \"not measured yet\", with no digit on its line", nm.every((li) => txt(li.querySelector(".cmf-goal-v")) === "not measured yet" && !/\d/.test(txt(li))),
    nm.filter((li) => !(txt(li.querySelector(".cmf-goal-v")) === "not measured yet" && !/\d/.test(txt(li)))).map(txt).join(" | "));
  const odd = clone(GOALS);
  odd.cards.cr.lines.push({ label: "A measure this page has never heard of", metric: "no_such_metric" });
  const y = load({ "kb/reference/commons_card_goals.json": odd });
  await y.M.boot(); await settle();
  const unknown = goalLine(y, "cr", "no_such_metric");
  check("(G3) ⭐ a measure the page does not know reads \"not measured yet\", never a number", unknown && txt(unknown.querySelector(".cmf-goal-v")) === "not measured yet" && !/\d/.test(txt(unknown)), txt(unknown));
  const none = load({ "kb/reference/commons_card_goals.json": null });
  await none.M.boot(); await settle();
  check("(G3) with no goals file the page still draws every card, with no goal line", none.d.querySelectorAll(".cmf-card[data-key]").length === cards.length && !none.d.querySelector(".cmf-goal"));

  /* ── (G4) every metric is known ── */
  const known = x.w.CPL_COMMONS_FRONT.GOAL_METRICS || {};
  const missing = [];
  named.forEach((k) => (GOALS.cards[k].lines || []).forEach((l) => { if (!l.not_measured && !known[l.metric]) missing.push(k + ":" + l.metric); if (l.not_measured && l.metric) missing.push(k + ":" + l.metric + " (marked not measured)"); }));
  check("(G4) ⭐ every measure the goals file names is one the page computes", !missing.length, missing.join(", "));
  const tba = Array.from(x.d.querySelectorAll(".cmf-goal-sub:not(.cmf-goal-nm)")).filter((li) => txt(li.querySelector(".cmf-goal-v")) === "TBA").map((li) => li.getAttribute("data-metric"));
  /* The pair match (D11) is built on main from the load's artifact, so a tree without the file reads TBA there. */
  const PAIRS = "kb/status/cr_pair_match.json", pairsBuilt = fs.existsSync(PAIRS);
  check("(G4) with the committed files, a measured line reads TBA only where a live read is needed (the Subjects confidence read), or the pair match before main builds it",
    tba.every((m) => m === "subject_pairs_90" || (!pairsBuilt && /^cr_pairs_/.test(m))), tba.join());

  /* ── (G5) Interconnectivity counts the list ── */
  const live = INTEG.integrations.filter((i) => i.status === "live").length, all = INTEG.integrations.length;
  const ic = cardOf(x, "interconnect");
  check("(G5) ⭐ the headline is the list's live count", txt(ic.querySelector(".cmf-big")) === live + " of " + all, txt(ic.querySelector(".cmf-big")));
  check("(G5) the registry holds ASSIST, PPM, CVC, the Credential Registry and eTranscript", ["assist", "ppm", "cvc", "credential_registry", "etranscript"].every((id) => INTEG.integrations.some((i) => i.id === id)));
  const more = clone(INTEG);
  more.integrations.push({ id: "fx_new", name: "A dataset added in the test", status: "live", scope: "statewide" });
  const z = load({ "kb/status/cdc_integrations.json": more });
  await z.M.boot(); await settle();
  const iz = cardOf(z, "interconnect");
  check("(G5) ⭐ one more live entry moves the headline, the datasets check and the goal's Live line",
    txt(iz.querySelector(".cmf-big")) === (live + 1) + " of " + (all + 1)
      && new RegExp("^" + (live + 1) + " of " + (all + 1) + " live").test(txt(iz.querySelector('.cmf-check[data-ref="datasets"] .cmf-check-fig')))
      && iz.querySelectorAll("#cmf-integ-list li").length === all + 1
      && txt(goalLine(z, "interconnect", "integrations_live") && goalLine(z, "interconnect", "integrations_live").querySelector(".cmf-goal-v")) === (live + 1) + " of " + (all + 1) + " datasets on the integrations list",
    txt(iz.querySelector(".cmf-big")) + " | " + txt(goalLine(z, "interconnect", "integrations_live")));
  /* Sam, 2026-12-16: a dataset ruled not needed leaves the count; a row with a blocked line is counted as blocked. */
  const ruled = clone(INTEG);
  ruled.integrations.push({ id: "fx_ruled", name: "A dataset ruled not needed", status: "not needed", scope: "statewide", note: "Ruled in the test." });
  ruled.integrations.push({ id: "fx_held", name: "A dataset something holds up", status: "proposed", scope: "statewide", blocked: "Waits on a key." });
  const rz = load({ "kb/status/cdc_integrations.json": ruled });
  await rz.M.boot(); await settle();
  const gv = (w, m) => txt(goalLine(w, "interconnect", m) && goalLine(w, "interconnect", m).querySelector(".cmf-goal-v"));
  check("(G5) ⭐ a dataset ruled not needed leaves the headline's count, and the goal measures Ruled not needed and Blocked",
    txt(cardOf(rz, "interconnect").querySelector(".cmf-big")) === live + " of " + (all + 1)
      && /^1 dataset/.test(gv(rz, "integrations_not_needed")) && /^1 dataset/.test(gv(rz, "integrations_blocked"))
      && /^0 datasets/.test(gv(z, "integrations_not_needed")),
    txt(cardOf(rz, "interconnect").querySelector(".cmf-big")) + " | " + gv(rz, "integrations_not_needed") + " | " + gv(rz, "integrations_blocked") + " | " + gv(z, "integrations_not_needed"));
  check("(G5) no person is named on the Interconnectivity card", !/Malone/.test(txt(ic)), "");
  check("(G5) the pill counts what is not live yet", txt(ic.querySelector(".cmf-pill")) === (all - live) + " not live" && txt(iz.querySelector(".cmf-pill")) === (all - live) + " not live");

  /* ── (G6) one denominator for Programs ── */
  /* The Programs job wherever the Priority List draws it: Sam's numbered list, or the row under "COBI is working on"
     once its round is ruled (#4313). */
  /* What is left comes from the one model (CPL_PROGRAM_RECORDS.compute), so the tail rule's switch (TAIL_SET_ASIDE) moves
     the page and this check together (hunt-commons-tail-rule-off-six-checks-s803n). The job is listed only while
     programs are left; a met target takes it off and the card reads 0 of the target. The same file with the last day's
     tail removed leaves programs to collect, so the job and the card are checked to agree on every run. */
  const of = (s) => { const m = /([\d,]+) of ([\d,]+)/.exec(s || ""); return m ? m[1] + "/" + m[2] : null; };
  const progParts = (xx) => ({
    job: xx.d.querySelector('#cmf-jobs-list > li[data-job="programs"] .cmf-job-m, #cmf-cobi-list > li[data-job="programs"] .cmf-cobi-row'),
    sub: txt(cardOf(xx, "programs").querySelector(".cmf-subline")),
    target: /of ([\d,]+)/.exec(txt(cardOf(xx, "programs").querySelector(".cmf-big")))[1] });
  const PRJ = J("kb/status/program-requirements.json"), lastDay = PRJ.headline[PRJ.headline.length - 1];
  const PM = x.w.CPL_PROGRAM_RECORDS.compute(PRJ), here = progParts(x);
  check("(G6) ⭐ the Programs job and the card's line under its headline read the same count of the same target",
    here.target === PM.target.toLocaleString("en-US") && (PM.left > 0
      ? here.job && of(txt(here.job)) === of(here.sub) && of(here.sub).split("/")[1] === here.target
      : !here.job && of(here.sub) === "0/" + here.target),
    txt(here.job) + " | " + here.sub + " | target " + here.target + " | left " + PM.left);
  const PRL = clone(PRJ); delete PRL.headline[PRL.headline.length - 1].tail;
  const xl = load({ "kb/status/program-requirements.json": PRL });
  await xl.M.boot(); await settle();
  const lp = progParts(xl), LM = xl.w.CPL_PROGRAM_RECORDS.compute(PRL);
  check("(G6) ⭐ …and with programs left, the job is listed and reads the card's count of the same target",
    LM.left > 0 && lp.job && of(txt(lp.job)) === of(lp.sub) && of(lp.sub) === LM.left.toLocaleString("en-US") + "/" + LM.target.toLocaleString("en-US") && lp.target === LM.target.toLocaleString("en-US"),
    txt(lp.job) + " | " + lp.sub + " | target " + lp.target);
  /* The target is the Active programs less the census's set-aside (#4478); with none on the headline yet it is all 20,282. */
  check("(G6) the job never counts against all programs active in COCI once programs are set aside", !(lastDay.set_aside > 0) || (!!lp.job && !/20,282/.test(txt(lp.job))), txt(lp.job));
  /* Sam, 2026-12-07, 11:13 AM PT (relayed by COBIx on #4313): a job under "COBI is working on" keeps its Prompt Bot so he
     can nudge the owning area bot, and the numbering still covers only his own jobs. */
  const progCobi = x.d.querySelector('#cmf-cobi-list > li[data-job="programs"]');
  if (progCobi) {
    const DLX = x.w.CPL_COMMONS_FRONT.droplist, bot = x.w.CPL_COMMONS_FRONT.botFor("programs");
    progCobi.querySelector(".cmf-cobi-pick").click(); await settle();
    const note = x.d.getElementById("cmf-note");
    check("(G6) ⭐ under COBI is working on, the Programs job keeps a Prompt Bot that nudges its area bot",
      !!note && progCobi.contains(note) && /sweep: Offered programs not collected yet/.test(txt(note)) && (!bot || txt(note).indexOf("COBI " + bot.area + " bot") === 0),
      txt(note).slice(0, 120));
    check("(G6) the Prompt Bot numbering still covers only Sam's own jobs", x.d.querySelectorAll("#cmf-jobs-rail button").length === DLX.JOBS.items.length
      && DLX.JOBS.items.every((it) => it.key !== "programs"));
  }

  /* ── (G7) the in-doubt job's owner ── */
  const owner = BOTS.bots.filter((b) => (b.jobs || []).indexOf("doubt") >= 0).map((b) => b.area);
  check("(G7) ⭐ the in-doubt job belongs to the Courses bot alone", owner.join() === "Courses", owner.join());
  check("(G7) the page's Prompt Bot for it names Courses", (x.w.CPL_COMMONS_FRONT.botFor("doubt") || {}).area === "Courses");

  /* ── (G8) College Data Collection folded in ── */
  const col = cardOf(x, "colleges"), CD = J("kb/status/commons_data.json");
  check("(G8) no College Data Collection card; its checks sit on Colleges and catalogs", !cardOf(x, "cdc") && !!col.querySelector('.cmf-check[data-ref="cdc-catalogs"]') && !!col.querySelector('.cmf-check[data-ref="cdc-outlines"]'));
  const sw = CD.statewide || {}, cv = CD.catalog_coverage && CD.catalog_coverage.basis === "live" ? CD.catalog_coverage.statewide : null;
  /* Since Sam's 2026-12-06 ruling ("pool every item statewide") and his 2026-12-09 split, the headline is the catalog
     items collected (tests/commons_catalog_coverage.test.js); without that block it is the catalogs collected, as before. */
  check("(G8) the Colleges headline is the catalog data collected, else the catalogs collected, from the statewide file",
    cv ? txt(col.querySelector(".cmf-big")) === (cv.split ? cv.split.catalog.collected : cv.fields.programs.collected + cv.fields.plos.collected).toLocaleString("en-US") + " of " + (cv.split ? cv.split.catalog.needed : cv.fields.programs.needed + cv.fields.plos.needed).toLocaleString("en-US")
      : sw.harvested == null || txt(col.querySelector(".cmf-big")) === sw.harvested.toLocaleString("en-US") + " of " + sw.colleges.toLocaleString("en-US"),
    txt(col.querySelector(".cmf-big")));

  /* ── (G9) a measured figure opens what it counts ── */
  const bare = Array.from(x.d.querySelectorAll(".cmf-goal-sub:not(.cmf-goal-nm)")).filter((li) => /\d/.test(txt(li.querySelector(".cmf-goal-v"))) && !li.querySelector('.cmf-goal-v a[href^="#"]'));
  check("(G9) every measured line's figure is a link inside the site", !bare.length, bare.map(txt).join(" | "));

  /* ── (G10) the Plan counts phases from data ── */
  const plan0 = txt(cardOf(x, "plan").querySelector(".cmf-big"));
  const done2 = clone(INTEG), ids2 = GOALS.cards.plan.phases[1].integrations;
  done2.integrations.forEach((i) => { if (ids2.indexOf(i.id) >= 0) i.status = "live"; });
  const q = load({ "kb/status/cdc_integrations.json": done2 });
  await q.M.boot(); await settle();
  check("(G10) ⭐ every Phase 2 connection live moves the Plan's finished count by one", plan0 === "0 of 3" && txt(cardOf(q, "plan").querySelector(".cmf-big")) === "1 of 3"
    && /^finished/.test(txt(goalLine(q, "plan", "phase_2") && goalLine(q, "plan", "phase_2").querySelector(".cmf-goal-v"))), plan0 + " -> " + txt(cardOf(q, "plan").querySelector(".cmf-big")));

  /* ── (G11) Sam, 2026-12-16, ruling D3: the Courses card's 100% means names no skills until a course-skills source exists ── */
  const crs = cardOf(x, "courses");
  check("(G11) ⭐ the Courses card's goal and its measures name no skills", !/skill/i.test(GOALS.cards.courses.goal)
    && !(GOALS.cards.courses.lines || []).some((l) => /skill/i.test(l.label)) && !/skill/i.test(txt(crs && crs.querySelector(".cmf-goal"))),
    txt(crs && crs.querySelector(".cmf-goal")));
  /* ── (G12) the CR card reads the pair match from its file (Sam, 2026-12-16, D11) ── */
  const crLines = GOALS.cards.cr.lines || [];
  check("(G12) ⭐ no line on the CR card is the old cr_inventory not-measured line, and none is not_measured",
    crLines.every((l) => !/cr_inventory/.test(l.label) && !l.not_measured) && crLines.some((l) => l.metric === "cr_pairs_matched"), crLines.map((l) => l.label).join(" | "));
  check("(G12) the gate still reads a metric the page computes", !!known[GOALS.cards.cr.gate.metric], GOALS.cards.cr.gate.metric);
  const PMX = { schema: 1, measured_at: "2026-12-17T05:30:00Z", source: "map_college_cr_unit vs map_ace_catalog_cr",
    map_pairs: 30560, exact: 2536, typographic: 21522, differs: 5464, ace_missing: 1038, no_exhibit: 72, matched: 24058 };
  const pm = load({ [PAIRS]: PMX });
  await pm.M.boot(); await settle();
  const mLine = goalLine(pm, "cr", "cr_pairs_matched"), oLine = goalLine(pm, "cr", "cr_pairs_open");
  const mv = txt(mLine && mLine.querySelector(".cmf-goal-v")), ov = txt(oLine && oLine.querySelector(".cmf-goal-v"));
  check("(G12) ⭐ the matched line reads matched of map_pairs from the file, its share, and the Pacific day it was measured",
    mv === "24,058 of 30,560 MAP pairs, 79 percent, as of December 16, 2026", mv);
  check("(G12) ⭐ the matched figure opens the CR Reference, which holds what it counts",
    !!mLine && (mLine.querySelector(".cmf-goal-v a") || {}).getAttribute && mLine.querySelector(".cmf-goal-v a").getAttribute("href") === "#commons/lists/crs"
      && txt(mLine.querySelector(".cmf-goal-v a")) === "24,058 of 30,560 MAP pairs", mLine && mLine.innerHTML);
  check("(G12) the open line reads the differing and missing counts from the same file, each a link",
    ov === "5,464 differ from ACE’s text and 1,038 have no ACE text on their exhibit, as of December 16, 2026"
      && oLine.querySelectorAll('.cmf-goal-v a[href="#commons/lists/crs"]').length === 2, ov);
  const moved = load({ [PAIRS]: Object.assign(clone(PMX), { exact: 2600, matched: 24122, differs: 5400 }) });
  await moved.M.boot(); await settle();
  check("(G12) ⭐ the figure is computed from the file: a new count moves it",
    /^24,122 of 30,560 MAP pairs/.test(txt(goalLine(moved, "cr", "cr_pairs_matched").querySelector(".cmf-goal-v"))), txt(goalLine(moved, "cr", "cr_pairs_matched")));
  const nofile = load({ [PAIRS]: null }), bad = load({ [PAIRS]: Object.assign(clone(PMX), { matched: 99999 }) });
  const short = load({ [PAIRS]: Object.assign(clone(PMX), { differs: 5000 }) });
  await nofile.M.boot(); await bad.M.boot(); await short.M.boot(); await settle();
  const tv = (w, m) => txt(goalLine(w, "cr", m) && goalLine(w, "cr", m).querySelector(".cmf-goal-v"));
  check("(G12) ⭐ with no file, both pair lines read TBA, never a typed-in number",
    tv(nofile, "cr_pairs_matched") === "TBA" && tv(nofile, "cr_pairs_open") === "TBA", tv(nofile, "cr_pairs_matched") + " | " + tv(nofile, "cr_pairs_open"));
  check("(G12) a file whose matched is not exact + typographic reads TBA", tv(bad, "cr_pairs_matched") === "TBA", tv(bad, "cr_pairs_matched"));
  check("(G12) a file whose buckets do not add up to map_pairs reads TBA",
    tv(short, "cr_pairs_matched") === "TBA" && tv(short, "cr_pairs_open") === "TBA", tv(short, "cr_pairs_matched"));
  check("(G12) commons_front.js types in none of the pair-match counts", !/24,?0[45]8|30,?5[36]0|24,?157|30,?534/.test(FRONT), (FRONT.match(/24,?0[45]8|30,?5[36]0|24,?157|30,?534/) || [""])[0]);

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] ? "" : "  [" + r[2] + "]")));
  console.log((results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
