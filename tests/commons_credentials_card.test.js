// The CPL Commons Credentials card draws live counts, counts its two lists apart, and names no person (Sam,
// December 16, 2026, the Credentials card rulings; the Collection rule "No typed-in figures").
//
// WHAT THIS GUARDS (each a way the card would mislead):
//   (C1) ⭐ a typed-in count: every measure under the goal (the two lists, the Credential Engine ID, the credit status
//        of each list, the issuing agency, CIP and SOC codes) follows the status file. The page is drawn from a fixture
//        whose counts no committed file holds, and each line reads the fixture's own figures;
//   (C2) ⭐ the two lists summed: the CPL list's titles and the industry catalog's rows each read their own count, the
//        industry rows in MAP read as the overlap, and their sum is nowhere on the card;
//   (C3) ⭐ "Training locations" returning to the card or to its goal in kb/reference/commons_card_goals.json before the
//        Credential Registry feed is live (neither list holds a location field);
//   (C4) ⭐ a person's name on the Credentials or Interconnectivity card: the Credential Engine ID line asks "the MAP
//        team's lead for Credential Engine", a role;
//   (C5) ⭐ the skills job under Curate: it is Collect work, owned by the Credentials bot;
//   (C6) with the committed files no line on the card reads "TBA" or "not measured yet"; with the counts missing from
//        the status file each line reads TBA and no digit, never a remembered figure;
//   (C7) the builder counts each list from its own file (kb/_build_commons_status.py), the committed status file
//        carries those counts, and the skills count is the catalog rows that hold skills, each once.
// Mutations that turn this red: typing a count into a GOAL_METRICS entry or the card's Scale line (C1); drawing
// K.of + B.industry anywhere (C2); restoring the Training locations line or its words in the goal (C3); writing a
// name on the Credential Engine line (C4); pillar "Curate" or owner "COBI" on the skills job (C5); marking a line
// not_measured again (C6); counting skills-file entries rather than rows (C7).
// Run from repo root: `npm test` (or `node tests/commons_credentials_card.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));
const fmt = (n) => n.toLocaleString("en-US");

const FRONT = fs.readFileSync("commons_front.js", "utf8");
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const GOALS = J("kb/reference/commons_card_goals.json");
const COMMONS = J("kb/status/commons.json");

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
    if (files && url in files) return ok(files[url]);
    if (fs.existsSync(url) && fs.statSync(url).isFile()) return ok(J(url));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
const card = (x, k) => x.d.querySelector('.cmf-card[data-key="' + k + '"]');
const line = (x, metric) => txt(x.d.querySelector('.cmf-card[data-key="credentials"] .cmf-goal-sub[data-metric="' + metric + '"] .cmf-goal-v'));
const credFacts = (C) => (C.building || []).concat(C.rows || []).filter((r) => r.key === "credentials")[0].facts;

/* The fixture: counts no committed file holds, so a line that reads them was computed from the status file. */
const IND = { credentials: 9041, issuers: 37, in_map: 83, articulated: 61, with_issuer_skills: 19, in_map_with_issuer_skills: 7, with_ctid: 13,
  with_issuer: 9007, with_cip: 5113, with_soc: 11, in_map_with_ctid: 5, exhibit_not_articulated: 22, not_in_map: 8958 };
const CPL = { of: 4127, credit: 2003, one: 1500, two5: 400, six10: 80, eleven: 23, max: 29, lines: 5111, with_issuer: 3999, rec_only: 6, potential: 2118,
  with_ctid: 3, with_cip: 4, with_soc: 2, source: "credential_reference_data.js" };
function fixture(drop) {
  const C = clone(COMMONS);
  const f = credFacts(C);
  Object.assign(f, IND);
  (C.building || []).concat(C.rows || []).filter((r) => r.key === "skills").forEach((r) => { r.facts.with_issuer_skills = IND.with_issuer_skills; });
  C.credential_list = Object.assign({}, C.credential_list, CPL);
  (drop || []).forEach((k) => { delete f[k]; delete C.credential_list[k]; });
  return C;
}

(async function () {
  /* ── (C1) the lines follow the status file ── */
  const x = load({ "kb/status/commons.json": fixture() });
  await x.M.boot(); await settle();
  const c = card(x, "credentials"), all = txt(c);
  const want = {
    credential_lists: fmt(CPL.of) + " titles on the CPL list; " + fmt(IND.credentials) + " rows in the industry catalog; " + fmt(IND.in_map) + " industry rows are in MAP, so the two lists overlap",
    credentials_ctid: fmt(IND.with_ctid) + " of " + fmt(IND.credentials) + " industry catalog rows; " + fmt(CPL.with_ctid) + " of " + fmt(CPL.of) + " titles on the CPL list; " + fmt(IND.in_map_with_ctid) + " of the " + fmt(IND.in_map) + " industry rows in MAP carry one",
    credit_status_cpl: fmt(CPL.credit) + " articulated; " + fmt(CPL.rec_only) + " with a credit recommendation and no college yet; " + fmt(CPL.potential) + " potential",
    credit_status_industry: fmt(IND.articulated) + " articulated; " + fmt(IND.exhibit_not_articulated) + " with a MAP exhibit no college has articulated; " + fmt(IND.not_in_map) + " not in MAP",
    credentials_issuer: fmt(CPL.with_issuer) + " of " + fmt(CPL.of) + " titles on the CPL list; " + fmt(IND.with_issuer) + " of " + fmt(IND.credentials) + " industry catalog rows",
    credentials_cip_soc: fmt(IND.with_cip) + " of " + fmt(IND.credentials) + " industry catalog rows with a CIP code; " + fmt(IND.with_soc) + " of " + fmt(IND.credentials) + " with a SOC occupation code; "
      + fmt(CPL.with_cip) + " of " + fmt(CPL.of) + " titles on the CPL list with a CIP code; " + fmt(CPL.with_soc) + " of " + fmt(CPL.of) + " with a SOC occupation code",
    industry_skills: fmt(IND.with_issuer_skills) + " of " + fmt(IND.credentials) + " industry credentials"
  };
  Object.keys(want).forEach((m) => check("(C1) ⭐ " + m + " reads the status file's own counts", line(x, m) === want[m], line(x, m)));
  check("(C1) ⭐ the goals file names every one of those measures for the card", Object.keys(want).every((m) => GOALS.cards.credentials.lines.some((l) => l.metric === m && !l.not_measured)));
  const real = credFacts(COMMONS), realList = COMMONS.credential_list || {};
  const stale = [real.credentials, realList.of].filter((n) => typeof n === "number" && [IND.credentials, CPL.of].indexOf(n) < 0).map(fmt).filter((s) => all.indexOf(s) >= 0);
  check("(C1) ⭐ the card drawn from the fixture shows neither committed list count", !stale.length, stale.join());
  check("(C1) the Scale line and the status check read the fixture's counts",
    all.indexOf("The CPL list holds " + fmt(CPL.of) + " titles across " + fmt(CPL.lines) + " articulation lines. The industry catalog holds " + fmt(IND.credentials) + " rows from " + fmt(IND.issuers) + " issuers, " + fmt(IND.in_map) + " of them in MAP") >= 0
    && all.indexOf("On the CPL list, " + fmt(CPL.credit) + " titles are articulated, " + fmt(CPL.rec_only) + " have a credit recommendation and no college yet, and " + fmt(CPL.potential) + " are potential.") >= 0
    && all.indexOf("In the industry catalog, " + fmt(IND.articulated) + " rows are articulated, " + fmt(IND.exhibit_not_articulated) + " have a MAP exhibit no college has articulated, and " + fmt(IND.not_in_map) + " are not in MAP.") >= 0);
  check("(C1) the line under the headline counts the Credential Engine IDs", all.indexOf(fmt(IND.with_ctid) + " of " + fmt(IND.credentials) + " industry catalog rows carry a Credential Engine ID") >= 0);

  /* ── (C2) the two lists are never added ── */
  const sums = [CPL.of + IND.credentials, CPL.of + IND.credentials - IND.in_map];
  check("(C2) ⭐ no sum of the two lists is on the card, with or without the overlap taken out", sums.every((n) => all.indexOf(fmt(n)) < 0 && all.indexOf(String(n)) < 0), sums.filter((n) => all.indexOf(fmt(n)) >= 0).join());
  check("(C2) ⭐ the card says the lists are counted separately until they are merged", /counted separately until they are merged/.test(all));
  check("(C2) commons_front.js adds the two counts nowhere", !/K\.of\s*\+\s*B\.industry|B\.industry\s*\+\s*K\.of|CL\.of\s*\+\s*cred\.credentials/.test(FRONT));

  /* ── (C3) Training locations stay off ── */
  const G = GOALS.cards.credentials;
  check("(C3) ⭐ the goal in the goals file names no training location", !/training location/i.test(G.goal) && !G.lines.some((l) => /location/i.test(l.label || "")), G.goal);
  check("(C3) ⭐ the drawn card names no training location", !/training location/i.test(all));
  check("(C3) the card's goal is the file's, word for word", txt(c.querySelector(".cmf-goal-l")) === "100% means: " + G.goal);

  /* ── (C4) a role, never a name ── */
  const inter = txt(card(x, "interconnect"));
  const NAMES = /\b(Malone|Sam|Ashley|Jessica|Sky|COBIx)\b/;
  check("(C4) ⭐ no person's name, and no internal name, on the Credentials or Interconnectivity card", !NAMES.test(all) && !NAMES.test(inter), (all + " " + inter).match(NAMES));
  check("(C4) ⭐ the Credential Engine ID line asks the MAP team’s lead for Credential Engine", inter.indexOf("Credential Engine ID (CTID) for credentials and credit recommendations · ask the MAP team’s lead for Credential Engine") >= 0);
  check("(C4) the method paragraph asks the same role", inter.indexOf("Ask the MAP team’s lead for Credential Engine whether COBI gets Credential Engine IDs") >= 0 && !/Ask the MAP team whether/.test(inter));

  /* ── (C5) the skills job ── */
  const job = x.d.querySelector('li[data-job="skills"]');
  check("(C5) ⭐ the skills job is drawn under Collect", job && job.getAttribute("data-pillar") === "Collect", job && job.getAttribute("data-pillar"));
  check("(C5) ⭐ its owner is the Credentials bot", job && /Owner: Credentials bot · recheck \d{4}-\d{2}-\d{2}/.test(txt(job)), job && txt(job).slice(0, 200));
  const F = x.w.CPL_COMMONS_FRONT;
  check("(C5) the job counts what is left from the status file", job && txt(job).indexOf(fmt(IND.credentials - IND.with_issuer_skills) + " credentials") >= 0);
  check("(C5) the job's card is still Credentials", F.JOB_CARD ? F.JOB_CARD.skills === "credentials" : /skills: "credentials"/.test(FRONT));
  check("(C5) the source holds no skills job under Curate", !/key: "skills", pillar: "Curate"/.test(FRONT) && /key: "skills", pillar: "Collect"/.test(FRONT));

  /* ── (C6) no TBA with the committed files; TBA, never a figure, without the counts ── */
  const y = load();
  await y.M.boot(); await settle();
  const live = Array.from(card(y, "credentials").querySelectorAll(".cmf-goal-sub")).map(txt);
  check("(C6) ⭐ with the committed files no measure on the card reads TBA or not measured yet", live.length === G.lines.length && live.every((t) => !/TBA|not measured yet/.test(t)), live.filter((t) => /TBA|not measured yet/.test(t)).join(" | "));
  check("(C6) the committed card's check figures read no TBA", !/TBA|not measured yet/.test(txt(card(y, "credentials"))), (txt(card(y, "credentials")).match(/.{40}(TBA|not measured yet).{20}/) || [""])[0]);
  const z = load({ "kb/status/commons.json": fixture(["with_issuer", "with_cip", "with_soc", "in_map_with_ctid", "exhibit_not_articulated", "not_in_map", "rec_only", "potential", "with_ctid"]) });
  await z.M.boot(); await settle();
  const gone = ["credentials_ctid", "credit_status_cpl", "credit_status_industry", "credentials_issuer", "credentials_cip_soc"].map((m) => line(z, m));
  check("(C6) ⭐ a count the status file does not carry reads TBA, with no digit", gone.every((t) => t === "TBA"), gone.join(" | "));

  /* ── (C7) the committed status file carries the builder's counts ── */
  const CAT = J("kb/it_ai_credential_catalog.json");
  const rows = CAT.credentials, inMap = (r) => r.map_status !== "not in MAP";
  check("(C7) ⭐ the industry counts are the catalog's rows, counted here again",
    real.with_issuer === rows.filter((r) => String(r.issuer || "").trim()).length && real.with_cip === rows.filter((r) => r.cip && r.cip.code).length
    && real.in_map_with_ctid === rows.filter((r) => r.ctid && inMap(r)).length && real.exhibit_not_articulated === rows.filter((r) => inMap(r) && r.map_status !== "articulated").length
    && real.not_in_map === rows.filter((r) => !inMap(r)).length && real.in_map === rows.filter(inMap).length && real.credentials === rows.length,
    JSON.stringify(real));
  check("(C7) the three industry statuses add to the catalog's rows, each row once", real.articulated + real.exhibit_not_articulated + real.not_in_map === real.credentials);
  check("(C7) the three CPL list statuses add to its titles, each title once", realList.credit + realList.rec_only + realList.potential === realList.of, JSON.stringify(realList));
  check("(C7) ⭐ the skills count is the catalog rows that hold skills, each once", real.with_issuer_skills === new Set(rows.filter((r) => r.skills).map((r) => r.id)).size && CAT._stats.with_issuer_skills === real.with_issuer_skills,
    real.with_issuer_skills + " vs " + rows.filter((r) => r.skills).length);

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] ? "" : "  [" + r[2] + "]")));
  console.log((results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
