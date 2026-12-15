// The funding page's noncredit share, after Sam's approved mock (2026-12-11,
// CPLBrain/decision-sheets/20261211_funding_nc_lead_and_p2_attestation_mock.html):
//   1. the Noncredit Lead takes no attestation: it reads on file or not, with the
//      lead's line under it, as the CPL Coordinator does;
//   2. the noncredit attestation now serves Priority 2: the item "Noncredit Priority 2
//      attestation", the word "Attest for Priority 2", and the form's second step headed
//      "Priority 2 Attestation" in his words;
//   3. each item sits in its own thin gray box (.cf-item).
const H = require("./lib/cpl_funding_harness.js");
const { check, freshDom, boot, consumerSrc, finish, click } = H;

const flat = (el) => (el ? el.textContent : "").replace(/\s+/g, " ").trim();
const COLLEGE = "Mt San Antonio";
const OUTCOMES = {
  ncLane: "outcomes",
  ncOutcomes: { "1": [
    { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits",
      metric: "Exhibits in MAP built or adopted", metric_src: "nc_exh",
      target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 } },
    { key: "course", title: "Noncredit CPL portfolio-development course", share: 0.5, goals: ["A"], unit_word: "courses",
      metric: "A noncredit CPL portfolio-development course", metric_src: "nc_transition", target_rule: { kind: "fixed", n: 1 } }
  ] }
};
const PERF = { as_of: "2026-10-25", suppress_below: 10,
  statewide: { pa_u: 10, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 },
  colleges: { [COLLEGE]: { pa_u: 100, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 } },
  feeders: {}, unmatched: {}, vet_star: {}, origination: { in_scope: {} } };
const CONTACTS = [{ college: COLLEGE, cpl_coordinator: "Pat Lee", landing_page_url: "https://map.rccd.edu/mtsac" }];

function setup(elig) {
  const { window } = freshDom();
  window.CPL_FUNDING_PERF = JSON.parse(JSON.stringify(PERF));
  const doc = boot(window);
  const T = window.CPL_FUNDING_TAB;
  const shared = T._getShared();
  T._setShared(Object.assign({}, shared, JSON.parse(JSON.stringify(OUTCOMES)),
    { pool: Object.assign({}, shared.pool, { nc_portion_pct: 15 }) }));
  T._setElig(Object.assign({ coordOk: true, coord: { [COLLEGE]: true }, contacts: CONTACTS,
    optin: { [COLLEGE]: { status: "self_attested" } }, ncAttestOk: true, ncAttest: {} }, elig || {}));
  T.render();
  return { window, doc, T };
}
function drill(window, doc) {
  const row = () => Array.from(doc.querySelectorAll("tr[data-id]")).find((tr) => tr.getAttribute("data-id") === "c:" + COLLEGE);
  const tr = row();
  if (!tr) return null;
  if (!(tr.nextElementSibling && tr.nextElementSibling.classList.contains("cplfund-detail"))) click(window, tr.querySelector(".cplfund-caret"));
  let n = row().nextElementSibling;
  while (n && !n.classList.contains("cplfund-detail") && !n.hasAttribute("data-id")) n = n.nextElementSibling;
  return n && n.classList.contains("cplfund-detail") ? n : null;
}
const itemOf = (row, re) => Array.from(row.querySelectorAll(".cf-item")).find((b) => re.test(flat(b))) || null;

// ── 1. the Noncredit Lead: on file or not, never attested ───────────────────
{
  const { window, doc } = setup();
  const det = drill(window, doc);
  const nc = det && det.querySelector(".cf-conds-nc");
  const lead = nc && itemOf(nc, /Noncredit Lead/);
  check("L1: the Noncredit Lead reads not yet on file, in its own box, with no attest word",
    !!lead && /^Noncredit Lead not yet on file/.test(flat(lead)) && !lead.querySelector("[data-ncattestopen]") &&
    !/attest/i.test(flat(lead)) && !/Noncredit CPL Lead not yet attested/.test(flat(det)));
  const who = lead && lead.querySelector(".cf-cond-who");
  const link = who && who.querySelector("a");
  check("L2: the line under it mirrors the CPL Coordinator's: Noncredit CPL Lead: none listed in MAP · CPL landing page",
    !!who && /^Noncredit CPL Lead: none listed in MAP · CPL landing page$/.test(flat(who)) &&
    !!link && link.textContent === "CPL landing page" && link.getAttribute("href") === "https://map.rccd.edu/mtsac");
  const coord = det && itemOf(det, /CPL Coordinator: Pat Lee/);
  check("L3: the CPL Coordinator's line, the pattern it mirrors, is unchanged",
    !!coord && /CPL Coordinator: Pat Lee · CPL landing page/.test(flat(coord)));
}
{
  const { window, doc, T } = setup({ ncLead: { [COLLEGE]: true } });
  const det = drill(window, doc);
  const lead = itemOf(det.querySelector(".cf-conds-nc"), /Noncredit Lead/);
  check("L4: with the Noncredit CPL Lead role in MAP, the item reads on file, its box checked, the line kept and no How to meet it",
    !!lead && /^Noncredit Lead on file/.test(flat(lead)) && !!lead.querySelector(".cf-cond.cf-met") &&
    /Noncredit CPL Lead: listed in MAP · CPL landing page/.test(flat(lead)) && !lead.querySelector("[data-condhowto]"));
  check("P2: Priority 2 never holds the share on its own: the Lead on file releases it with no Priority 2 attestation",
    T._alloc(COLLEGE).nc_gate_blocked === false && !!itemOf(det.querySelector(".cf-conds-nc"), /^Noncredit Priority 2 attestation Noncredit to credit CPL transition support/));
}

// ── 2. Priority 2 on the noncredit attestation ──────────────────────────────
{
  const { window, doc, T } = setup();
  let det = drill(window, doc);
  const nc = det.querySelector(".cf-conds-nc");
  const p2 = itemOf(nc, /Noncredit Priority 2 attestation/);
  const open = p2 && p2.querySelector("[data-ncattestopen]");
  check("P1: the noncredit share carries the Priority 2 item, its small line and the word Attest for Priority 2 in its box",
    !!p2 && /^Noncredit Priority 2 attestation/.test(flat(p2)) &&
    flat(p2.querySelector(".cf-cond-who")) === "Noncredit to credit CPL transition support" &&
    !!open && open.textContent === "Attest for Priority 2" && open.tagName === "BUTTON" &&
    !/Priority 2 transition commitment not yet attested/.test(flat(det)) && !/Attest for the noncredit share/.test(flat(det)));
  click(window, open);
  det = drill(window, doc);
  let wrap = det.querySelector("[data-ncattestwrap]");
  check("P3: the email step comes first and is unchanged",
    !!wrap && !!wrap.querySelector('[data-ncattestfield="email"]') && !wrap.querySelector(".cplfund-ncp2") &&
    /^Noncredit attestation for .+, \d{4}-\d{2}$/.test(flat(wrap.querySelector(".cplfund-optin-head"))));
  wrap.querySelector('[data-ncattestfield="email"]').value = "ben@mtsac.edu";
  click(window, wrap.querySelector("[data-ncattestemailgo]"));
  det = drill(window, doc);
  wrap = det.querySelector("[data-ncattestwrap]");
  const sec = wrap && wrap.querySelector(".cplfund-ncp2");
  const h = sec && sec.querySelector("h4");
  check("P4: the second step is headed Priority 2 Attestation and labeled by it",
    !!h && h.textContent === "Priority 2 Attestation" && sec.getAttribute("aria-labelledby") === h.id);
  check("P5: Sam's lead-in and his three examples, verbatim",
    flat(sec.querySelector(".cplfund-ncp2-lede")) ===
      "Confirm commitment of noncredit to credit CPL transition support completed within the funding period, demonstrated by one or more of the following:" &&
    Array.from(sec.querySelectorAll(".cplfund-ncp2-list li")).map(flat).join("|") === [
      "Develop a noncredit CPL course to include CPL exploration and/or CPL documentation to transition students to for-credit pathways or from credit to noncredit certificate programs.",
      "Adopt a college and career exploration counseling course to include CPL exploration and/or CPL documentation.",
      "Designate a noncredit counselor or noncredit transition staff member to work directly with the CPL Lead to develop and/or facilitate CPL petitions and requests."].join("|"));
  const ta = sec.querySelector('textarea[data-ncattestfield="describe"]');
  check("P6: the textarea carries his label verbatim, then name and title, then the confirmation box, then Submit",
    !!ta && flat(ta.closest("label")) ===
      "Please describe how the college has advanced its efforts to create new opportunities through noncredit and credit CPL." &&
    Array.from(wrap.querySelectorAll("[data-ncattestfield]")).map((e) => e.getAttribute("data-ncattestfield")).join(",") ===
      "describe,name,title,titleText,confirm" &&
    wrap.querySelector('[data-ncattestfield="confirm"]').type === "checkbox" &&
    flat(wrap.querySelector("[data-ncattestsubmit]")) === "Submit attestation" && !wrap.querySelector("[data-ncattestlead]"));
  ta.value = "We adopted a counseling course with CPL exploration.";
  wrap.querySelector('[data-ncattestfield="name"]').value = "Ben Ko";
  wrap.querySelector('[data-ncattestfield="title"]').value = "NCDEAN";
  wrap.querySelector('[data-ncattestfield="confirm"]').checked = true;
  click(window, wrap.querySelector("[data-ncattestsubmit]"));
  const att = T._ncP2(COLLEGE);
  check("P7: the submit files a kind 'p2' row in the same table, with no lead, and leaves the lead row alone",
    !!att && att.status === "self_attested" && att.kind === "p2" && !att.coordinator_name && !T._ncAttest(COLLEGE));
  det = drill(window, doc);
  // Sam, 2026-12-15: "yes it counts when submitted" (replacing 2026-12-12, counts once confirmed).
  check("P8: once submitted, the Priority 2 item reads on file and the Lead still reads not yet on file",
    /Noncredit Priority 2 attestation on file/.test(flat(det.querySelector(".cf-conds-nc"))) &&
    !/Awaiting CPL Initiative Confirmation/.test(flat(det.querySelector(".cf-conds-nc"))) &&
    /Noncredit Lead not yet on file/.test(flat(det.querySelector(".cf-conds-nc"))));
  att.status = "confirmed";
  T.render();
  det = drill(window, doc);
  const done = itemOf(det.querySelector(".cf-conds-nc"), /Noncredit Priority 2 attestation/);
  check("P9: accepted, the Priority 2 box is checked and the Lead is still not on file (no attestation names a lead)",
    !!done && !!done.querySelector(".cf-cond.cf-met") && /Noncredit Priority 2 attestation on file/.test(flat(done)) &&
    /Noncredit Lead not yet on file/.test(flat(det.querySelector(".cf-conds-nc"))));
}

// ── 2b. what the submit sends, and what a reviewer reads ─────────────────────
check("P10: the submit sends kind 'p2' and the description in p2_description, never a lead column",
  /kind: "p2",\s*\n\s*p2_description: form\.describe, attestor_name: form\.name/.test(consumerSrc) &&
  !/NC_P2_MARK/.test(consumerSrc) && /"&kind=eq\." \+ \(p2 \? "p2" : "lead"\)/.test(consumerSrc));
{
  const { window } = freshDom();
  window.CPL_SESSION = {
    get: function () { return { access_token: "header.payload.sig", email: "co@cccco.edu" }; },
    isFresh: function () { return true; },
    authHeaders: function () { return { apikey: "anon", Authorization: "Bearer header.payload.sig" }; }
  };
  window.CPL_FUNDING_PERF = JSON.parse(JSON.stringify(PERF));
  const doc = boot(window);
  const T = window.CPL_FUNDING_TAB;
  const shared = T._getShared();
  T._setShared(Object.assign({}, shared, JSON.parse(JSON.stringify(OUTCOMES)),
    { pool: Object.assign({}, shared.pool, { nc_portion_pct: 15 }) }));
  const FY = "2026-27";
  T._setElig({ coordOk: true, coord: { [COLLEGE]: true }, contacts: CONTACTS, optin: { [COLLEGE]: { status: "self_attested" } },
    ncAttestOk: true,
    ncAttest: {
      [COLLEGE]: { college: COLLEGE, fiscal_year: FY, status: "confirmed", kind: "lead", coordinator_name: "Ana Ruiz", coordinator_title: "Dean" } },
    ncP2: { [COLLEGE]: { college: COLLEGE, fiscal_year: FY, status: "self_attested", kind: "p2" } },
    ncAttestReview: [
      { key: COLLEGE, college: COLLEGE, fiscal_year: FY, status: "confirmed", kind: "lead", attestor_name: "Ben Ko",
        attestor_title: "NCDEAN", attestor_email: "ben@mtsac.edu" },
      { key: COLLEGE, college: COLLEGE, fiscal_year: FY, status: "self_attested", kind: "p2", attestor_name: "Cy Do",
        attestor_title: "VPSS", attestor_email: "cy@mtsac.edu", p2_description: "A counseling course with CPL exploration." }] });
  T.render();
  const det = drill(window, doc);
  const rows = det ? Array.from(det.querySelectorAll(".cf-conds-nc .cplfund-corow")) : [];
  const p2row = rows.find((r) => /Priority 2 attestation/.test(flat(r)));
  const leadRow = rows.find((r) => /Noncredit CPL Lead attestation/.test(flat(r)));
  check("R1: a college holds a lead row and a Priority 2 row for one year; the reviewer reads each by its kind",
    !!p2row && !!leadRow && /Priority 2 attestation 2026-27 by Cy Do/.test(flat(p2row)) &&
    /description: A counseling course with CPL exploration\./.test(flat(p2row)) && !/Cy Do/.test(flat(leadRow)) &&
    p2row.querySelector("[data-ncattestaccept]").getAttribute("data-ncattestaccept") === "p2:" + COLLEGE &&
    leadRow.querySelector("[data-ncattestreject]").getAttribute("data-ncattestreject") === COLLEGE);
  click(window, p2row.querySelector("[data-ncattestaccept]"));
  check("R2: Accept on the Priority 2 row confirms that row alone",
    T._ncP2(COLLEGE).status === "confirmed" && T._ncAttest(COLLEGE).status === "confirmed" &&
    T._ncAttest(COLLEGE).kind === "lead");
}

// ── 2c. the migration's kind-aware reads (S795) ─────────────────────────────
{
  const fs = require("fs"), path = require("path");
  const MIG = fs.readFileSync(path.join(__dirname, "..", "kb", "migrations", "2026-12-11_s795_funding_nc_attestation_p2_kind.sql"), "utf8");
  const RB = fs.readFileSync(path.join(__dirname, "..", "kb", "migrations", "2026-12-11_s795_funding_nc_attestation_p2_kind_rollback.sql"), "utf8");
  check("M1: the requester context names a Priority 2 row 'ncp2' and draws no Lead from it; the rollback restores the one 'nc' answer",
    /select case when a\.kind = 'p2' then 'ncp2' else 'nc' end, a\.college, a\.fiscal_year,/.test(MIG) &&
    /select 'lead', a\.college[\s\S]*?where a\.kind = 'lead'/.test(MIG) &&
    /create or replace function public\.cpl_funding_requester_context\(\)[\s\S]*?select 'nc', a\.college, a\.fiscal_year/.test(RB) &&
    (MIG.match(/revoke all on function public\.cpl_funding_requester_context\(\) from public, anon, authenticated;/g) || []).length === 1);
  check("M2: the sender titles name a Priority 2 row 'ncp2'; the rollback restores 'nc' for every row; both close PUBLIC",
    /\(case when a\.kind = 'p2' then 'ncp2' else 'nc' end\)::text, a\.college/.test(MIG) && /select 'nc'::text, a\.college/.test(RB) &&
    /revoke all on function public\.cpl_funding_sender_titles\(\) from public, anon, authenticated;/.test(MIG) &&
    /revoke all on function public\.cpl_funding_sender_titles\(\) from public, anon, authenticated;/.test(RB));
  check("M3: the page keys sender titles and the requester context by kind, and the CO's Priority 2 line asks for 'ncp2'",
    /TITLES\.map\[kind \+ "\|" \+ college \+ \(kind === "part" \? "" : "\|" \+ \(fy \|\| ""\)\)\]/.test(consumerSrc) &&
    /whoHtml\(p2 \? "ncp2" : "nc", college/.test(consumerSrc));
}

// ── 3. the boxes ─────────────────────────────────────────────────────────────
{
  const { window, doc } = setup();
  const det = drill(window, doc);
  const first = det.querySelector(".cf-conds > .cf-conds-first");
  check("B1: every Minimum Conditions and noncredit-share item sits in a .cf-item box, its How to meet it inside",
    !!first && !!first.querySelector(".cf-item") &&
    Array.from(det.querySelectorAll(".cf-cond")).every((c) => c.parentNode.classList.contains("cf-item")) &&
    Array.from(det.querySelectorAll("[data-condhowto]")).every((b) => !!b.closest(".cf-item")));
  const css = (consumerSrc.match(/"\.cf-item \{[^"]*"\s*\+\s*"[^"]*"/) || [""])[0];
  check("B2: the box is a 1px line in a token, a small radius, light padding; no fill, no gold, no raw hex",
    /border: 1px solid var\(--border\)/.test(css) && /border-radius: 6px/.test(css) && /padding: 4px 10px/.test(css) &&
    !/background|gold|#[0-9a-fA-F]{3,6}/.test(css));
}
// ── 4. before the s795 migration applies (COBIx on #4618, 2026-12-11) ───────────
// A 400 naming the kind column: a Priority 2 POST writes nothing and says so; a lead
// PATCH retries without the kind filter; a Priority 2 PATCH never retries.
const KIND_400 = '{"code":"PGRST204","message":"Could not find the \'kind\' column of \'cpl_funding_nc_attestation\' in the schema cache"}';
function stubFetch(window, calls) {
  const resp = (status, text) => {
    const o = { ok: status >= 200 && status < 300, status,
      text: () => Promise.resolve(text), json: () => Promise.resolve(text ? JSON.parse(text) : []) };
    o.clone = () => o;
    return o;
  };
  window.fetch = function (url, opts) {
    const m = (opts && opts.method) || "GET";
    calls.push({ url: String(url), method: m, body: opts && opts.body });
    if (/cpl_funding_nc_attestation(\?|$)/.test(String(url)) && m !== "GET") {
      return Promise.resolve(/kind=eq\.|"kind"/.test(String(url) + (opts.body || "")) ? resp(400, KIND_400) : resp(204, ""));
    }
    return Promise.resolve(resp(200, "[]"));
  };
}
const tick = (n) => new Promise((r) => setTimeout(r, n || 30));
const FY = "2026-27";
(async () => {
  {
    const { window, doc, T } = setup();
    const calls = []; stubFetch(window, calls); delete window.CPL_FUNDING_NO_REMOTE;
    T._submitNcAttest(COLLEGE, { describe: "We built a course.", name: "Ana Ruiz", title: "Dean", email: "ana@mtsac.edu", confirm: true });
    await tick(60);
    const posts = calls.filter((c) => c.method === "POST" && /cpl_funding_nc_attestation$/.test(c.url));
    const det = drill(window, doc);
    check("K1: before the migration, a Priority 2 POST is never retried without kind (no lead row is written)",
      posts.length >= 1 && posts.every((c) => JSON.parse(c.body).kind === "p2"));
    check("K2: the form says Priority 2 attestation opens shortly, in Sam's plain words",
      /Priority 2 attestation opens shortly; please try again in a few minutes\./.test(flat(det)) &&
      !/The attestation was not recorded/.test(flat(det)));
  }
  {
    const { window, T } = setup({ ncAttest: { [COLLEGE]: { college: COLLEGE, fiscal_year: FY, status: "self_attested" } } });
    const calls = []; stubFetch(window, calls); delete window.CPL_FUNDING_NO_REMOTE;
    T._rejectNcAttest(COLLEGE);
    await tick(60);
    const patches = calls.filter((c) => c.method === "PATCH");
    check("K3: a lead PATCH on a 400 naming kind retries once without the kind filter",
      patches.length === 2 && /kind=eq\.lead/.test(patches[0].url) && !/kind=/.test(patches[1].url));
  }
  {
    const { window, T } = setup({ ncP2: { [COLLEGE]: { college: COLLEGE, fiscal_year: FY, status: "self_attested", kind: "p2" } } });
    const calls = []; stubFetch(window, calls); delete window.CPL_FUNDING_NO_REMOTE;
    T._rejectNcAttest("p2:" + COLLEGE);
    await tick(60);
    const patches = calls.filter((c) => c.method === "PATCH");
    check("K4: a Priority 2 PATCH never retries without the kind filter",
      patches.length === 1 && /kind=eq\.p2/.test(patches[0].url));
  }
  finish();
})();
