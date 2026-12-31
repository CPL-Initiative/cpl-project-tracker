// The credential counts in the CPL Commons are live, count the two lists apart and name no person (Sam, December 16,
// 2026, the Credentials card rulings; the Collection rule "No typed-in figures"). The card that drew them retired with the
// old front page (College Collections, step 8). scripts/build_priority_items.js writes each measure now, in the
// credentials entry of kb/status/priority_items.json's card_items, with the skills job on the Priority List and the gate
// that job moves.
//
// WHAT THIS GUARDS (each a way the counts would mislead):
//   (C1) ⭐ a typed-in count: every measure under the goal (the two lists, the credit at a college, the Credential Engine
//        ID, the credit status of each list, the issuing agency, CIP and SOC codes) follows the status file. The list is
//        built from a fixture whose counts no committed file holds, and each line reads the fixture's own figures;
//   (C2) ⭐ the two lists summed: the CPL list's titles and the industry catalog's rows each read their own count, and
//        their sum is nowhere;
//   (C3) ⭐ "Training locations" returning to the goal or its lines in kb/reference/commons_card_goals.json before the
//        Credential Registry feed is live (neither list holds a location field);
//   (C4) ⭐ a person's name on a Credentials or Interconnectivity line or on the skills job: the Credential Registry's
//        record on the integrations list waits on "the MAP team's lead for Credential Engine", a role;
//   (C5) ⭐ the skills job under Curate: it is Collect work, owned by the Credentials bot;
//   (C6) with the committed files no line reads "TBA" or "not measured yet"; with the counts missing from the status
//        file each line reads TBA and no digit, never a remembered figure;
//   (C7) the builder counts each list from its own file (kb/_build_commons_status.py), the committed status file
//        carries those counts, and the skills count is the catalog rows that hold skills, each once.
// Mutations that turn this red: typing a count into a GOAL_METRICS entry (C1); adding K.of + B.industry anywhere (C2);
// restoring the Training locations line or its words in the goal (C3); writing a name on the Credential Registry's
// record (C4); pillar "Curate" or owner "COBI" on the skills job (C5); marking a line not_measured again (C6);
// counting skills-file entries rather than rows (C7).
// Run from repo root: `npm test` (or `node tests/commons_credentials_card.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");
const CREDENTIAL_KEY = require("../credential_key.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));
const fmt = (n) => n.toLocaleString("en-US");

const FRONT = fs.readFileSync("commons_front.js", "utf8");
const GOALS = J("kb/reference/commons_card_goals.json");
const COMMONS = J("kb/status/commons.json");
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
  return { "kb/status/commons.json": C };
}
/* What the build writes for one card, the skills job and the gate that job moves. */
async function built(files) {
  const doc = await B.build({ files: files || {} }), card = (k) => doc.card_items.find((c) => c.card === k);
  const item = card("credentials") || { goal: "", lines: [], jobs: [] };
  return { item, inter: card("interconnect"), job: doc.items.find((x) => x.id === "skills") || {}, gate: doc.order_of_operations.gates.credentials || {},
    line: (m) => (item.lines.find((l) => l.metric === m) || {}).value };
}

(async function () {
  /* ── (C1) the lines follow the status file ── */
  const x = await built(fixture()), job = x.job, said = JSON.stringify([x.item, x.gate, job.name, job.metric, job.prompt]);
  const want = {
    credential_lists: CPL.of + " titles on the CPL list; " + IND.credentials + " rows in the industry catalog",
    credentials_with_credit: CPL.credit + " of " + CPL.of + " credentials",
    credentials_ctid: IND.with_ctid + " of " + IND.credentials + " industry catalog rows; " + CPL.with_ctid + " of " + CPL.of + " titles on the CPL list",
    credit_status_cpl: CPL.credit + " articulated; " + CPL.rec_only + " with a credit recommendation and no college yet; " + CPL.potential + " potential",
    credit_status_industry: IND.articulated + " articulated; " + IND.exhibit_not_articulated + " with a MAP exhibit no college has articulated; " + IND.not_in_map + " not in MAP",
    credentials_issuer: CPL.with_issuer + " of " + CPL.of + " titles on the CPL list; " + IND.with_issuer + " of " + IND.credentials + " industry catalog rows",
    credentials_cip_soc: IND.with_cip + " of " + IND.credentials + " industry catalog rows with a CIP code; " + IND.with_soc + " of " + IND.credentials + " with a SOC occupation code; "
      + CPL.with_cip + " of " + CPL.of + " titles on the CPL list with a CIP code; " + CPL.with_soc + " of " + CPL.of + " with a SOC occupation code",
    industry_skills: IND.with_issuer_skills + " of " + IND.credentials + " industry credentials"
  };
  Object.keys(want).forEach((m) => check("(C1) ⭐ " + m + " reads the status file's own counts", x.line(m) === want[m], x.line(m)));
  check("(C1) ⭐ the goals file names every one of those measures for the card", Object.keys(want).every((m) => GOALS.cards.credentials.lines.some((l) => l.metric === m && !l.not_measured)));
  check("(C1) the gate counts the industry rows in MAP, and those with issuer skills, from the same file", x.gate.n === IND.in_map_with_issuer_skills && x.gate.of === IND.in_map, JSON.stringify(x.gate));
  const real = credFacts(COMMONS), realList = COMMONS.credential_list || {}, holds = (n) => said.indexOf(fmt(n)) >= 0 || new RegExp("\\b" + n + "\\b").test(said);
  const stale = [real.credentials, realList.of].filter((n) => typeof n === "number" && [IND.credentials, CPL.of].indexOf(n) < 0 && holds(n));
  check("(C1) ⭐ built from the fixture, the card's lines and the job show neither committed list count", !stale.length && holds(IND.credentials) && holds(CPL.of), stale.join());

  /* ── (C2) the two lists are never added ── */
  const sums = [CPL.of + IND.credentials, CPL.of + IND.credentials - IND.in_map];
  check("(C2) ⭐ no sum of the two lists is on a line or the job, with or without the overlap taken out", !sums.some(holds), sums.filter(holds).join());
  check("(C2) ⭐ the line says the lists are counted separately until they are merged", /counted separately until they are merged/.test((x.item.lines.find((l) => l.metric === "credential_lists") || {}).label), JSON.stringify(x.item.lines[0]));
  check("(C2) commons_front.js adds the two counts nowhere", !/K\.of\s*\+\s*B\.industry|B\.industry\s*\+\s*K\.of|CL\.of\s*\+\s*cred\.credentials/.test(FRONT));

  /* ── (C3) Training locations stay off ── */
  const G = GOALS.cards.credentials;
  check("(C3) ⭐ the goal in the goals file names no training location", !/training location/i.test(G.goal) && !G.lines.some((l) => /location/i.test(l.label || "")), G.goal);
  check("(C3) ⭐ no line the build writes names a training location", x.item.lines.length === G.lines.length && !/training location/i.test(said), said.slice(0, 200));
  check("(C3) the goal the build writes is the file's, word for word", x.item.goal === G.goal, x.item.goal);

  /* ── (C4) a role, never a name ── */
  const NAMES = /\b(Malone|Sam|Ashley|Jessica|Sky|COBIx)\b/, I = GOALS.cards.interconnect, both = said + JSON.stringify([I.goal, I.lines, x.inter]);
  check("(C4) ⭐ no person's name, and no internal name, on a Credentials or Interconnectivity line or the skills job", I.lines.length > 0 && !NAMES.test(both), both.match(NAMES));
  const registry = J("kb/cdc_integrations.json").integrations.find((i) => i.id === "credential_registry") || {};
  check("(C4) ⭐ the Credential Registry's record waits on the MAP team's lead for Credential Engine", /waits on the MAP team's lead for Credential Engine\./.test(registry.note), registry.note);

  /* ── (C5) the skills job ── */
  check("(C5) ⭐ the skills job is Collect work", job.pillar === "Collect", job.pillar);
  check("(C5) ⭐ its owner is the Credentials bot", job.owner === "Credentials bot" && (job.owner_bot || {}).area === "Credentials" && /^\d{4}-\d{2}-\d{2}$/.test(job.recheck), JSON.stringify([job.owner, job.owner_bot, job.recheck]));
  check("(C5) the job counts what is left from the status file", job.n === IND.credentials - IND.with_issuer_skills && job.metric === fmt(job.n) + " credentials", job.metric);
  check("(C5) the job's card is still Credentials", job.card === "credentials" && x.item.jobs.indexOf("skills") >= 0, job.card);
  check("(C5) the source holds no skills job under Curate", !/key: "skills", pillar: "Curate"/.test(FRONT) && /key: "skills", pillar: "Collect"/.test(FRONT));

  /* ── (C6) no TBA with the committed files; TBA, never a figure, without the counts ── */
  const live = (await built()).item.lines;
  check("(C6) ⭐ with the committed files no measure reads TBA or not measured yet", live.length === G.lines.length && live.every((l) => /\d/.test(l.value) && !/TBA|not measured yet/.test(l.value)), live.filter((l) => !/\d/.test(l.value)).map((l) => l.label + ": " + l.value).join(" | "));
  const z = await built(fixture(["with_issuer", "with_cip", "with_soc", "in_map_with_ctid", "exhibit_not_articulated", "not_in_map", "rec_only", "potential", "with_ctid"]));
  const gone = ["credentials_ctid", "credit_status_cpl", "credit_status_industry", "credentials_issuer", "credentials_cip_soc"].map(z.line);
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
  /* Two files hold skills an issuer published: the catalog, and the Credential Catalog panel's, whose A and B entries count (issuer_skills in the
     builder). */
  const PANEL = J("library/adopt/credential_skills.json").skills;
  const panelHas = (r) => { const x = PANEL[CREDENTIAL_KEY.key(r.issuer, r.name)] || {}; return (x.t === "A" || x.t === "B") && !!(x.s && x.s.length); };
  const once = (has) => new Set(rows.filter(has).map((r) => r.id)).size, own = once((r) => r.skills), either = once((r) => r.skills || panelHas(r));
  // Asked of the builder: the committed kb/status/commons.json is main's to rebuild, so it may be older than the files this tree holds.
  const BUILT = JSON.parse(require("child_process").execFileSync("python3", ["-c", "import json, sys; sys.path.insert(0, 'kb'); import _build_commons_status as B; print(json.dumps(B.building_credentials('.')['facts']['with_issuer_skills']))"], { encoding: "utf8" }));
  check("(C7) ⭐ the skills count is the rows either issuer file holds skills for, each once", either > own && real.with_issuer_skills > own && BUILT === either && CAT._stats.with_issuer_skills === own,
    real.with_issuer_skills + " vs " + either);

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] ? "" : "  [" + r[2] + "]")));
  console.log((results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
