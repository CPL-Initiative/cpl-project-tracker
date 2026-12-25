// tests/csm_workspace.test.js
//
// THE CSM WORKSPACE — Sam, 2026-11-02: "a CSM workspace for handling the comms (notes, follow ups, acceptances,
// etc.) for the colleges ... a tab linked from the internal view formatted like CPL Commons with priority cards at
// top and action center below". S555 built it over the funding tab's own state.
//
// Guards the failure modes that matter:
//   1. ONE READ: the workspace's stages and conditions come from CPL_FUNDING_TAB.csm.snapshot(), the same
//      eligReqList / baselineGate the funding tab draws, never a second computation.
//   2. NO PII TO A READER WHO IS NOT SIGNED IN: names and emails ride `req` for a reviewer alone.
//   3. THE REVIEW GATE (Sam's ask 15): Accept stays shut until the reviewer has ticked every Check this; a
//      requirement that fails keeps Accept shut. Deny is open from the start (the scroll gate went, Sam 2026-11-10).
//   4. A DECISION IS THE FUNDING TAB'S DECISION: Accept runs the review lane's acceptOptIn (the same write, the
//      same email window), so the two surfaces cannot drift.
//   5. THE TOP FOLDS (Sam's ask 18) and a pick lasts the visit.
//   6. Rule 4: the tab's button, pane and boot sit in both HTMLs, and the funding tab's internal view links to it.
//
// Sections 1 to 5 are here; 5e to 9 are in csm_workspace_record.test.js and 10 to 16 in csm_workspace_email.test.js.
//
// Run from repo root: `npm test` (or `node tests/csm_workspace.test.js`).
const {
  check, SRC, CPL, FUND, COLLEGE, OTHER, session, setup, flat, clickEl, tick, finish,
} = require("./lib/csm_workspace_setup.js");

(async function () {
// ── 1. one read ──────────────────────────────────────────────────────────────
{
  const { T, W, root } = setup({ signedIn: true });
  const snap = T.csm.snapshot();
  const mt = snap.rows.find((r) => r.key === COLLEGE), pc = snap.rows.find((r) => r.key === OTHER);
  check("1a: the snapshot carries every roster institution once",
    snap.rows.length > 100 && new Set(snap.rows.map((r) => r.key)).size === snap.rows.length);
  check("1b: a waiting confirmation reads waiting; a confirmed one reads confirmed",
    !!mt && mt.part.waiting && !mt.part.confirmed && !!pc && pc.part.confirmed && !pc.part.waiting);
  check("1c: each condition is the funding tab's own (its gate and words)",
    JSON.stringify(pc.gate) === JSON.stringify(T._gate(OTHER)) && pc.conds.length > 0 && pc.conds.every((c) => typeof c.words === "string" && c.words));
  check("1d: the workspace's stage follows: a confirmation under review is stage 2, a confirmed college a later stage",
    W._stageOf(mt) === "partreview" && ["nolead", "ncreview", "held", "ready", "qual"].indexOf(W._stageOf(pc)) >= 0);
  const reads = (SRC.match(/fetch\(R\.url \+ "([a-z_/]+)/g) || []).map((m) => m.replace(/^fetch\(R\.url \+ "/, "")).sort();
  // csm_templates (Sam, 2026-11-10): the saved email templates, read and added to by a reviewer, never edited or deleted.
  check("1e: the source acts through the funding tab's snapshot; it writes only its own log, its email templates and the access rulings, and reads the three contact sources, the access queue and whether the sign-in still has funding access",
    /CPL_FUNDING_TAB\.csm/.test(SRC) && !/rest\/v1/.test(SRC) &&
    JSON.stringify(reads) === JSON.stringify(["csm_log", "csm_log", "csm_templates", "csm_templates", "map_college_contacts", "map_college_users", "rpc/map_landing_contacts_roster"]) &&
    JSON.stringify((SRC.match(/accessPost\("([a-z_/]+)"/g) || []).map((m) => m.replace(/^accessPost\("|"$/g, "")).sort()) ===
      JSON.stringify(["rpc/funding_access_decide", "rpc/funding_access_pending", "rpc/is_funding_approver", "rpc/is_funding_reviewer"]) &&
    (SRC.match(/method: "POST"/g) || []).length === 3 && /rpc\/map_landing_contacts_roster", \{ method: "POST"/.test(SRC) &&
    /fetch\(R\.url \+ "csm_templates", \{ method: "POST"/.test(SRC) && !/csm_templates[^"]*", \{ method: "(PATCH|DELETE)"/.test(SRC));
  check("1f: the queue opens on Every stage, each institution under its stage",
    flat(root.querySelector(".showing")).indexOf("institutions, by stage") >= 0 && W._state.view === "open" &&
    !!root.querySelector('.queue[data-group="s2"] .row[data-sel="' + COLLEGE + '"]'));
}

// ── 2. no PII without a reviewer ─────────────────────────────────────────────
{
  const { T, root } = setup({ signedIn: false });
  const snap = T.csm.snapshot();
  check("2a: a reader who is not signed in gets no names, emails or notes",
    !snap.reviewer && snap.rows.every((r) => r.req === null && r.note === ""));
  check("2b: the page says so, offers no decision, and prints no address",
    /Sign in as a MAP team reviewer/.test(flat(root)) && !root.querySelector('[data-act="accept"]') && !/dana@mtsac\.edu/.test(root.innerHTML));
  check("2c: an action asked without a reviewer is refused", T.csm.act("accept", "part", COLLEGE) === false);
}

// ── 3. the review gate ───────────────────────────────────────────────────────
{
  const { window, T, W, root } = setup({ signedIn: true });
  const accept = () => root.querySelector('[data-verdict="part"] [data-act="accept"]');
  const deny = () => root.querySelector('[data-verdict="part"] [data-act="deny"]');
  check("3a: a reviewer reads who sent it, with the title the form gave",
    /Dana Lee \(Other senior administrator\), dana@mtsac\.edu/.test(flat(root)));
  const items = W._reviewItems(T.csm.snapshot().rows.find((r) => r.key === COLLEGE), "part").items;
  check("3b: the review names the domain (the form's) and the title Other as Check this, with no line about a decline",
    items[0].s === "form" && /mtsac\.edu/.test(items[0].d) && items[1].s === "check" && !items.some((i) => /declin/i.test(i.t + " " + i.d)));
  {
    const rv = root.querySelector('[data-verdict="part"]').closest(".review");
    const pills = Array.from(rv.querySelectorAll(".pill")).map(flat);
    check("3b2: the review uses three status words, the lines to check lead, and the met ones fold under one line",
      pills.length > 0 && pills.every((p) => /^(Met|Check this|Not met)$/.test(p)) && !/Checked by the form|Does not meet|>Meets</.test(rv.innerHTML) &&
      !!rv.querySelector('ul[data-reqs="need"] input[data-check]') && !rv.querySelector('details.reqdone input[data-check]') &&
      /already met, with nothing for you to check/.test(flat(rv.querySelector("details.reqdone > summary"))) &&
      rv.querySelectorAll('ul[data-reqs="need"] .pill').length + rv.querySelectorAll('details.reqdone .pill').length === items.length, pills.join("|"));
    check("3b3: the review names the minimum condition it settles", /^Accepting this meets the minimum condition/.test(flat(rv.querySelector('[data-settles="part"]'))),
      flat(rv.querySelector('[data-settles="part"]')));
  }
  {
    const cw = root.querySelector('[data-condx="open"]');
    check("3b4: Funding conditions explained sits under the summary and its panel is shut", !!cw && !!root.querySelector(".today + .today-more [data-condx]") &&
      root.querySelector("#cw-condx").hasAttribute("hidden"));
    cw.click();
    const px = root.querySelector("#cw-condx");
    const snapRows = T.csm.snapshot().rows, partLabel = snapRows[0].conds.find((c) => c.kind === "part").label;
    check("3b5: it opens a panel that names each condition in the funding tab's own words and says how it is met, who settles it and what the dashboard does",
      !px.hasAttribute("hidden") && flat(px.querySelector('[data-condx-kind="part"] h3')) === partLabel.trim() &&
      px.querySelectorAll(".condx > li").length >= 2 && Array.from(px.querySelectorAll(".condx > li")).every((li) =>
        /How a college meets it: /.test(flat(li)) && /Who settles it: /.test(flat(li)) && /On this dashboard: /.test(flat(li))), flat(px).slice(0, 300));
    root.querySelector('[data-condx="close"]').click();
    check("3b6: Close shuts it", root.querySelector("#cw-condx").hasAttribute("hidden"));
  }
  check("3c: with no scrolling asked, Deny is open and Accept waits on the checks", !!accept() && accept().disabled && !deny().disabled &&
    /checks? left before Accept/.test(flat(root.querySelector('[data-gate="part"]'))) && !/Scroll/.test(flat(root)) && !/IntersectionObserver/.test(SRC));
  Array.from(root.querySelectorAll('[data-verdict="part"]')[0].closest(".review").querySelectorAll("input[data-check]")).forEach((b) => {
    b.checked = true; b.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
  check("3e: every Check this ticked, Accept opens", !accept().disabled && /Every requirement is checked/.test(flat(root.querySelector('[data-gate="part"]'))));
  // Sam, 2026-11-09: "we really don't need a college declining piece at all--we can just leave the confirmation blank as
  // an indicator". The workspace marks no decline and lists none.
  check("3f: the record offers no decline control", !root.querySelector('[data-act="declined"]') && !/Declined participation/.test(flat(root)));
}

// ── 4. a decision is the funding tab's ───────────────────────────────────────
{
  const { window, T, W, root } = setup({ signedIn: true });
  window.CPL_FUNDING_NO_REMOTE = true;
  W.paint();
  Array.from(root.querySelectorAll('.review input[data-check]')).forEach((b) => { b.checked = true; b.dispatchEvent(new window.Event("change", { bubbles: true })); });
  clickEl(window, root.querySelector('[data-verdict="part"] [data-act="accept"]'));
  await tick();
  const mt = T.csm.snapshot().rows.find((r) => r.key === COLLEGE);
  check("4a: Accept confirms the request through the review lane (the row reads confirmed)", mt.part.confirmed && !mt.part.waiting);
  check("4b: the acceptance email opens in the funding tab's window", !!window.document.getElementById("cplfund-maildlg"));
  check("4c: the record's status line says what happened", /Accepted/.test(flat(root.querySelector(".status"))));
}

// ── 5. the fold, the views, the visit ────────────────────────────────────────
{
  const { window, W, root } = setup({ signedIn: true });
  // Sam, 2026-11-09, after the walkthrough with Malone: "i think the cards can go away". Today's counts and the count
  // beside each menu label carry the figures.
  check("5a: the priority cards and their fold are gone", !root.querySelector('[data-act="fold"]') && !root.querySelector("#cw-fold") &&
    !root.querySelector(".card") && !/Priorities/.test(flat(root.querySelector("header"))));
  // Sam, 2026-11-03: folded, Today stays in the header and each count filters the action center as its card does.
  const today = root.querySelector("header .today");
  check("5b2: Today sits in the header", !!today);
  check("5b3: the header's counts are words for the seven stages", ["notyet", "partreview", "nolead", "ncreview", "held", "ready", "qual"].every((v) => !!today.querySelector('button[data-view="' + v + '"]')));
  clickEl(window, today.querySelector('[data-view="held"]'));
  check("5b4: a Today count filters the action center and shows pressed", W._state.view === "held" &&
    root.querySelector('header .today [data-view="held"]').getAttribute("aria-pressed") === "true");
  // Malone, 2026-11-10, built on Sam's go: the summary as scannable metrics, the number above its label, the deadline apart.
  {
    const m = setup({ signedIn: true });
    const mets = Array.prototype.slice.call(m.root.querySelectorAll("header .today .metric"));
    const menu = {};
    Array.prototype.forEach.call(m.root.querySelectorAll("#cw-view option"), (o) => { menu[o.value] = (/\((\d+)\)$/.exec(o.textContent) || [])[1]; });
    check("5b6: seven metrics, the stages in order, each a number above its label",
      mets.map((b) => b.getAttribute("data-view")).join() === "notyet,partreview,nolead,ncreview,held,ready,qual" &&
      mets.every((b, i) => /^\d+$/.test(flat(b.querySelector(".num"))) && flat(b.querySelector(".lab")).indexOf((i + 1) + ". ") === 0 && b.firstElementChild.className === "num"));
    check("5b7: each metric's number is its menu view's own count, so the two cannot disagree",
      mets.every((b) => flat(b.querySelector(".num")) === menu[b.getAttribute("data-view")]), JSON.stringify(menu));
    clickEl(m.window, m.root.querySelector('.metric[data-view="nolead"]'));
    check("5b8: a stage is a metric, and it opens its list and shows pressed",
      m.W._state.view === "nolead" && m.root.querySelector('.metric[data-view="nolead"]').getAttribute("aria-pressed") === "true" &&
      m.root.querySelector("#cw-view").value === "nolead");
    const dl = m.root.querySelector("header .today .deadline");
    check("5b9: the deadline sits apart from the metrics, its label above its date, and is no button",
      !dl || (dl.tagName === "P" && /Confirmation due/.test(flat(dl.querySelector(".lab"))) && !!flat(dl.querySelector(".date"))));
  }
  // The list in two groups, each row a specific next action, every badge kept (Malone, 2026-11-10; built on Sam's go).
  {
    const g = setup({ signedIn: true });
    const heads = () => Array.prototype.map.call(g.root.querySelectorAll("#cw-queue .qgroup"), (h) => flat(h));
    g.W._state.view = "partreview"; g.W._state.sel = null; g.W.paint();
    check("5c1: the waiting request sits under To review, and a group with no college draws no heading",
      heads().join("|") === "To review 1" && !!g.root.querySelector('.queue[data-group="review"] .row[data-sel="' + COLLEGE + '"]') &&
      g.root.querySelector('.queue[data-group="review"]').getAttribute("aria-labelledby") === "cw-qg-review");
    check("5c2: its line names what to review, the day it was sent and the decision",
      flat(g.root.querySelector('.row[data-sel="' + COLLEGE + '"] .row-next')) === "Review the participation confirmation sent Nov 2, then accept or deny it.");
    const rowsNow = g.W._snapshot().rows;
    const nk = rowsNow.find((r) => !r.part.confirmed && !r.part.waiting && r.key !== COLLEGE).key;
    check("5c3: a college with no confirmation reads the email to send, never a pointer to another list",
      /^Send the participation request\./.test(g.W._nextStep(rowsNow.find((r) => r.key === nk))) && g.W._needsYou(rowsNow.find((r) => r.key === nk)));
    g.W._log().push({ id: 901, college: nk, activity: "funding", kind: "email", body: "Nudge sent: a participation confirmation for " + nk, created_at: "2026-11-09T10:00:00Z" });
    g.W._state.view = "notyet"; g.W._state.sel = null; g.W.paint();
    const nrow = g.root.querySelector('.queue[data-group="wait"] .row[data-sel="' + nk + '"]');
    check("5c4: a nudged college waits on the college: its own group, the Nudged badge with its date, and the day the request went out",
      !!nrow && /Nudged Nov 9/.test(flat(nrow.querySelector(".row-pills"))) && /^Waiting on the college\. The participation request went out Nov 9\.$/.test(flat(nrow.querySelector(".row-next"))) &&
      heads().length === 2 && /^To send or follow up \d+$/.test(heads()[0]) && /^Waiting on the college 1$/.test(heads()[1]));
    {
      g.W._state.view = "open"; g.W._state.sel = null; g.W.paint();
      const groups = Array.prototype.map.call(g.root.querySelectorAll("#cw-queue .queue"), (q) => q.getAttribute("data-group"));
      check("5c6: Every stage draws the stages in order, the college under review at stage 2, and inside a stage the email to send before the colleges already asked",
        groups.join() === groups.slice().sort().join() && groups[0] === "s1" && !!g.root.querySelector('.queue[data-group="s2"] .row[data-sel="' + COLLEGE + '"]') &&
        (function () { const s1 = Array.prototype.map.call(g.root.querySelectorAll('.queue[data-group="s1"] .row'), (b) => b.getAttribute("data-sel")); return s1[s1.length - 1] === nk && s1.length > 50; })(), groups.join());
      g.W._state.view = "notyet"; g.W._state.sel = null; g.W.paint();
    }
    check("5c5: in a stage list the emails to send come first and hold every other college",
      g.root.querySelectorAll('.queue[data-group="send"] .row').length + 1 === g.root.querySelectorAll("#cw-queue .row").length &&
      g.root.querySelector("#cw-queue .queue").getAttribute("data-group") === "send");
  }
  // The record: the conditions in a table, Recommended action, the email preview with Edit email, and the two new
  // emails (the clarity mock; Malone's change 4; built on Sam's go, 2026-11-10).
  {
    const d = setup({ signedIn: true });
    const rec = () => d.root.querySelector("#cw-record");
    const tbl = rec().querySelector("table.facts");
    const cell = (re, n) => { const tr = Array.prototype.find.call(tbl.querySelectorAll("tbody tr"), (r) => re.test(flat(r.querySelector("th")))); return tr ? flat(tr.cells[n]) : null; };
    check("5d1: the conditions are a table: three column headers, each condition a row header",
      !!tbl && Array.prototype.map.call(tbl.querySelectorAll('thead th[scope="col"]'), flat).join("|") === "Condition|Status|Next step" &&
      tbl.querySelectorAll('tbody th[scope="row"]').length === tbl.querySelectorAll("tbody tr").length && tbl.querySelectorAll("tbody tr").length >= 2);
    check("5d2: a confirmation waiting on the team says so and names the team's review as the next step; a coordinator not met is the college's to update in MAP, and the old column's words are gone",
      cell(/onfirmation/, 1) === "Waiting on the team" && cell(/onfirmation/, 2) === "The team reviews the request" &&
      /^(None|None yet|The college updates MAP)$/.test(cell(/oordinator/, 2)) && !/Status only|When not met|After the review/.test(flat(tbl)),
      [cell(/onfirmation/, 1), cell(/onfirmation/, 2), cell(/oordinator/, 2)].join("|"));
    const visit = () => rec().querySelector(".visit");
    check("5d3: Recommended action for a waiting request is the review, already open below with no button to press, and no email is due",
      flat(visit().querySelector("h4")) === "Recommended action" && flat(visit().querySelector(".reason")) === "Review the request" &&
      /The review is open below the record\./.test(flat(visit())) && !rec().querySelector('[data-act="toreview"]') &&
      !rec().querySelector('[data-mailact="sent"]') && rec().querySelector("#cw-mail-pre").hidden);
    d.W._setContacts({ dir: [{ college: "Pasadena City College", cpl_coordinator: "Rivera, Ana", cpl_coordinator_email: "ana@pasadena.edu",
      primary_contact: "Bo Chen", primary_contact_email: "bo@pasadena.edu" }], landing: [], users: [] });
    d.W._state.view = "all"; d.W._state.sel = OTHER; d.W.paint();
    const pre = () => rec().querySelector("#cw-mail-pre"), edit = () => rec().querySelector("#cw-mail-edit"), word = () => rec().querySelector('[data-act="mailedit"]');
    check("5d4: a confirmed college with every condition met reads Send the qualifying email, and the email shows as a preview: To, Bcc (the team's mailbox), Subject, Message",
      flat(visit().querySelector(".reason")) === "Send the qualifying email" && !pre().hidden && edit().hidden &&
      Array.prototype.map.call(pre().querySelectorAll("dt"), flat).filter((t) => t !== "Cc").join("|") === "To|Bcc|Subject|Message" && /MAP@rccd\.edu/.test(flat(pre())) &&
      /@pasadena\.edu/.test(flat(pre().querySelector("dd"))) && flat(word()) === "Edit email" && word().getAttribute("aria-expanded") === "false" &&
      !!rec().querySelector('[data-mailact="sent"]') && d.W._state.view === "all");
    clickEl(d.window, word());
    check("5d5: Edit email opens the fields in place of the preview and reads Done editing; the draft's fields were in the page all along",
      pre().hidden && !edit().hidden && flat(word()) === "Done editing" && word().getAttribute("aria-expanded") === "true" &&
      !!edit().querySelector("#cw-to") && !!edit().querySelector("#cw-body") && !!edit().querySelector("#cw-mailfu"));
    // The two new emails were held until Sam read them (COBIx on PR 3050); on, on his word of 2026-11-10. Off still holds.
    check("5d5-on: the two new emails are on by Sam's word", /var LEAD_MAIL_ON = true;/.test(SRC));
    d.W._leadMail(false); d.W.paint(); clickEl(d.window, word());
    check("5d5a: switched off, the Template menu offers neither new email, and no college is due one",
      !rec().querySelector('#cw-tpl option[value="lead"]') && !rec().querySelector('#cw-tpl option[value="both"]') &&
      d.W._recTpl({ key: "ZH", name: "ZH", part: { confirmed: false, waiting: false }, nc: { lead: false, standing: false, waiting: false }, conds: [], gate: {} }) === "nudge");
    d.W._leadMail(true); d.W.paint(); clickEl(d.window, word());
    const tplSel = rec().querySelector("#cw-tpl");
    tplSel.value = "lead"; tplSel.dispatchEvent(new d.window.Event("change", { bubbles: true }));
    const lead = d.W._mail(OTHER);
    check("5d6: the Noncredit CPL Lead request names the role in MAP under its exact title and says an attestation is accepted as well",
      lead.tpl === "lead" && /The Noncredit CPL Lead Role in MAP for Pasadena/.test(lead.subject) && /under that exact title/.test(lead.body) &&
      /attestation on the CPL Implementation Funding page is accepted as well/.test(lead.body) && !/\b(money|pool|earn|unspent|draw)\b/i.test(lead.body), lead.body);
    check("5d6a: Sent is offered for the email that is due alone: a request switched to by hand offers none",
      d.W._recTpl(d.W._snapshot().rows.find((r) => r.key === OTHER)) === "qualify" && !rec().querySelector('[data-mailact="sent"]'));
    const tplSel2 = rec().querySelector("#cw-tpl");
    tplSel2.value = "accept"; tplSel2.dispatchEvent(new d.window.Event("change", { bubbles: true }));
    const acc = d.W._mail(OTHER);
    check("5d7: the acceptance stays in the Template menu for a reviewer who wants to send one, and Sent is offered for it: its receipt moves no college",
      acc.tpl === "accept" && !!rec().querySelector('[data-mailact="sent"]') && !rec().querySelector('#cw-tpl option[value="both"]') &&
      ["nudge", "lead", "held", "qualify", "accept", "accept_nc", "follow", "blank"].every((id) => !!rec().querySelector('#cw-tpl option[value="' + id + '"]')));
    // the rule, on rows built here so the noncredit share is on
    const log = d.W._log();
    const row = (key, confirmed) => ({ key: key, name: key, part: { confirmed: confirmed, waiting: false, confirmedAt: "2026-11-09T00:00:00Z" },
      nc: { lead: false, standing: false, waiting: false, leadNear: false }, conds: [], gate: { blocked: false } });
    log.push({ id: 910, college: "ZC", kind: "email", body: "Acceptance sent: x", created_at: "2026-11-09T12:00:00Z" });
    check("5d8: confirmed, and no Noncredit CPL Lead in MAP: the Noncredit CPL Lead request is due and is the recommended action, whether or not an acceptance went",
      d.W._recTpl(row("ZC", true)) === "lead" && d.W._recTpl(row("ZF", true)) === "lead" && d.W._recOf(row("ZC", true)).reason === "Send the Noncredit CPL Lead request" && d.W._needsYou(row("ZC", true)));
    check("5d9: not yet confirmed: the participation request is the one email, and it names every condition (the both-in-one email is retired)",
      d.W._recTpl(row("ZN", false)) === "nudge" && d.W._recOf(row("ZN", false)).reason === "Send the participation request" &&
      /ZN has not sent a participation confirmation\. This email asks for it and names every minimum condition/.test(d.W._recOf(row("ZN", false)).why));
    // A copy or a draft that was never marked Sent (asked in session, 2026-11-12): the email stops being due for 14
    // days, and the record keeps offering Sent, so the reviewer who sent it from Outlook has something to press.
    log.push({ id: 9101, college: "ZQ", kind: "email", body: "Email copied: CPL Implementation Funding: a participation confirmation for ZQ, to q@b.edu.", created_at: new Date().toISOString() });
    const dq = d.W._draftedOf(row("ZQ", false));
    check("5d9a: a copied request is no longer due, and the record says it is copied and not yet marked as sent",
      d.W._recTpl(row("ZQ", false)) === null && !!dq && dq.tpl === "nudge" && dq.how === "Copied" &&
      d.W._recOf(row("ZQ", false)).reason === "Mark the email as sent" && /not yet marked as sent\. Once the email has gone out, press Sent\./.test(d.W._nextStep(row("ZQ", false))),
      JSON.stringify(dq));
    check("5d9b: once the college confirms, the copy asks for nothing", d.W._draftedOf(row("ZQ", true)) === null);
    log.push({ id: 9102, college: "ZQ", kind: "email", body: "Nudge sent: " + dq.rest, created_at: new Date(Date.now() + 1000).toISOString() });
    check("5d9c: Sent after the copy closes it: the receipt carries the copy's subject and address, and nothing is offered again",
      d.W._draftedOf(row("ZQ", false)) === null && /^CPL Implementation Funding: a participation confirmation for ZQ, to q@b\.edu\.$/.test(dq.rest));
    log.splice(log.length - 2, 2);
    log.push({ id: 911, college: "ZN", kind: "email", body: "Nudge sent: CPL Implementation Funding: two steps for ZN, to a@b.edu.", created_at: new Date().toISOString() });
    log.push({ id: 912, college: "ZC", kind: "email", body: "Noncredit CPL Lead ask sent: x", created_at: new Date().toISOString() });
    check("5d10: once sent, neither is due again for 14 days, and an earlier both-in-one receipt still counts as the request and as the lead ask",
      d.W._recTpl(row("ZN", false)) === null && d.W._recTpl(row("ZC", true)) === null && d.W._recTpl(row("ZN", true)) === null);
    log[log.length - 1].created_at = "2026-01-02T00:00:00Z";
    check("5d11: a lead ask older than 14 days is due again", d.W._recTpl(row("ZC", true)) === "lead");
    log[log.length - 2].created_at = "2026-01-02T00:00:00Z";
    check("5d12: a Sent request is final, the earlier both-in-one email included: however old, the college is not due a request again, and once it confirms the lead ask is due",
      d.W._recTpl(row("ZN", false)) === null && d.W._recTpl(Object.assign(row("ZN", true), {})) === "lead");
    log.splice(log.length - 3, 3);
    log.push({ id: 913, college: "ZD", kind: "email", body: "Draft opened: CPL Implementation Funding: two steps for ZD, to a@b.edu.", created_at: new Date().toISOString() });
    log.push({ id: 914, college: "ZE", kind: "email", body: "Acceptance sent: x", created_at: "2026-11-09T12:00:00Z" });
    log.push({ id: 915, college: "ZE", kind: "email", body: "Email copied: CPL Implementation Funding: the Noncredit CPL Lead role in MAP for ZE, to a@b.edu.", created_at: new Date().toISOString() });
    check("5d13: a draft of either new email holds the college out for 14 days, as a nudge's draft does",
      d.W._recTpl(row("ZD", false)) === null && d.W._recTpl(row("ZE", true)) === null);
    log.splice(log.length - 3, 3);
    d.W._leadMail(false);
  }
  // One side panel under the record: People, CPL landing page, History, and the review (the clarity mock; issue 2978).
  {
    const e = setup({ signedIn: true });
    const rec = () => e.root.querySelector("#cw-record"), side = () => rec().querySelector("#cw-side");
    const shown = () => Array.prototype.filter.call(side().querySelectorAll("[data-sidepart]"), (p) => !p.hidden).map((p) => p.getAttribute("data-sidepart")).join();
    const word = (k) => rec().querySelector('.decide [data-side="' + k + '"]');
    // Sam, 2026-11-10: "why do we click on Review when that's what we're there to do? shouldn't it just be open for
    // review and action?" A request waiting on the team opens its review by itself.
    check("5e1: four words open the panel; a waiting request's review is open at first, its word pressed",
      ["review", "people", "page", "log"].every((k) => !!word(k) && word(k).getAttribute("aria-controls") === "cw-side") &&
      word("review").getAttribute("aria-pressed") === "true" && ["people", "page", "log"].every((k) => word(k).getAttribute("aria-pressed") === "false") &&
      flat(word("review")) === "Review" && flat(word("people")) === "People" && flat(word("page")) === "CPL landing page" && flat(word("log")) === "History");
    check("5e2: the review shows in the panel, alone, with no click",
      !side().hidden && shown() === "review" && !!side().querySelector('[data-sidepart="review"] .review [data-act="accept"]'));
    clickEl(e.window, word("review"));
    check("5e2a: the Review word closes it, and it stays closed on this record", side().hidden && e.W._state.side === "none" && word("review").getAttribute("aria-pressed") === "false");
    clickEl(e.window, word("review"));
    check("5e2b: the word opens it again", !side().hidden && shown() === "review");
    check("5e3: Accept says what it does, beside the buttons",
      /Accept marks the participation confirmation as met and opens the acceptance email for you to send\. Nothing is sent until you send it\./.test(flat(side().querySelector('[data-does="part"]'))));
    clickEl(e.window, word("people"));
    const ppl = side().querySelector('[data-sidepart="people"]');
    check("5e4: People is one list with Role, Person and Source, who sent the request above it, and the word reads pressed",
      shown() === "people" && word("people").getAttribute("aria-pressed") === "true" &&
      (Array.prototype.map.call(ppl.querySelectorAll('thead th[scope="col"]'), flat).join("|") === "Role|Person|Source" || /Reading the contacts/.test(flat(ppl))) &&
      /Who sent it/.test(flat(ppl)) && /Dana Lee/.test(flat(ppl)) && !ppl.querySelector("[data-pop]"));
    clickEl(e.window, word("log"));
    check("5e5: History holds the log's form and the CO Monitor's note, and takes the panel from People",
      shown() === "log" && !!side().querySelector('[data-sidepart="log"] form[data-logform]') && /CO Monitor/.test(flat(side().querySelector('[data-sidepart="log"]'))));
    clickEl(e.window, word("log"));
    check("5e6: the same word closes the panel", side().hidden && word("log").getAttribute("aria-pressed") === "false");
    clickEl(e.window, word("page"));
    check("5e7: CPL landing page opens in the panel with the way out to the page, or says MAP holds no address",
      shown() === "page" && (!!side().querySelector('[data-sidepart="page"] a[target="_blank"]') || /No landing page address in MAP/.test(flat(side()))));
    clickEl(e.window, word("review"));
    e.W._state.view = "all"; e.W.paint();
    clickEl(e.window, e.root.querySelector('.row[data-sel="' + OTHER + '"]'));
    check("5e8: choosing another college closes an open review, and one with nothing waiting opens no panel", e.W._state.side === "" && side().hidden && !word("review"));
    clickEl(e.window, e.root.querySelector('.row[data-sel="' + COLLEGE + '"]'));
    check("5e8-1: choosing the college with a waiting request opens its review again", !side().hidden && shown() === "review");
    check("5e8a: the review has one heading a screen reader hears: the part's own is for the focus alone",
      /\(k === "review" \? " sr" : ""\)/.test(SRC) && !/\bsr\b/.test(side().querySelector("#cw-side-people").className));
    check("5e8b: Recommended action can take the focus after a decision", rec().querySelector("#cw-reason").getAttribute("tabindex") === "-1");
    check("5e8c: a landing page address is drawn as a link only when it is http or https, and the page part loads the contacts as People does",
      /r\.landing && \/\^https\?:\\\/\\\/\/i\.test\(r\.landing\)/.test(SRC) && /state\.side === "people" \|\| state\.side === "page"/.test(SRC) &&
      /CT\.state === "error" \? esc\(CT\.error\) : "Reading the contacts/.test(SRC));
    check("5e8d: deciding one of two waiting requests leaves the review open for the other",
      /waitingKinds\(r\)\.filter\(function \(k\) \{ return k !== kind; \}\)\.length/.test(SRC) && /\(state\.side === "review" \|\| state\.side === "none"\) && !left/.test(SRC));
    const out = setup({ signedIn: false });
    check("5e9: a reader who is not signed in gets the landing page word alone: no People, no History, no part for either",
      !out.root.querySelector('[data-side="people"]') && !out.root.querySelector('[data-side="log"]') && !!out.root.querySelector('[data-side="page"]') &&
      !out.root.querySelector('[data-sidepart="people"]') && !out.root.querySelector('[data-sidepart="log"]'));
  }
  // The landing page inside the panel (Sam, 2026-11-10: "links still opening to new tabs instead of sidebars").
  {
    const LP = "https://cpldashboardcccco.azurewebsites.net/MTSAC";
    const e = setup({ signedIn: true, elig: { contacts: [{ college: COLLEGE, landing_page_url: LP }] } });
    const rec = () => e.root.querySelector("#cw-record"), side = () => rec().querySelector("#cw-side");
    check("5e10: the fixture's college carries its landing page address", e.T.csm.snapshot().rows.find((r) => r.key === COLLEGE).landing === LP);
    const rv = () => side().querySelector('[data-sidepart="review"]');
    const det = () => rv().querySelector("details[data-lpshow]");
    check("5e10a: the open review offers Show the landing page here, draws no page until asked, and links to no new tab",
      !!det() && !det().open && flat(det().querySelector("summary")) === "Show the landing page here" && !rv().querySelector("iframe") && !rv().querySelector('a[target="_blank"]'));
    det().open = true; det().dispatchEvent(new e.window.Event("toggle"));
    const fr = () => rv().querySelector(".lpframe iframe");
    check("5e10b: opened, the page draws inside the review, sandboxed and titled, with the new-tab link kept as the fallback",
      !!fr() && fr().getAttribute("src") === LP && /allow-scripts/.test(fr().getAttribute("sandbox")) && !/allow-top-navigation/.test(fr().getAttribute("sandbox")) &&
      /Mt\. San Antonio.* CPL landing page|CPL landing page/.test(fr().getAttribute("title")) && /does not let another page show it/.test(flat(det())) &&
      !!det().querySelector('a[target="_blank"][rel="noopener"]'));
    det().dispatchEvent(new e.window.Event("toggle"));
    check("5e10c: a second toggle draws no second page", rv().querySelectorAll("iframe").length === 1);
    // COBIx on PR 3066: a repaint (the contacts arriving, a note saved) must not close the page the reviewer opened.
    e.W._setContacts({ dir: [], landing: [], users: [] }); e.W.paint();
    check("5e10c1: after the contacts arrive and the record repaints, the page is still open with its frame",
      !!det() && det().open && rv().querySelectorAll(".lpframe iframe").length === 1);
    det().open = false; det().dispatchEvent(new e.window.Event("toggle")); e.W.paint();
    check("5e10c2: closed by the reviewer, it stays closed through a repaint", !!det() && !det().open && !rv().querySelector("iframe"));
    det().open = true; det().dispatchEvent(new e.window.Event("toggle"));
    check("5e10c3: the frame asks for scripts and popups only: no forms, no top navigation",
      !/allow-forms|allow-top-navigation/.test(rv().querySelector("iframe").getAttribute("sandbox")));
    check("5e10c4: an address on this site's own origin, or not https, gets the link alone, with words that say it cannot show here",
      /new URL\(r\.landing\)\.origin !== window\.location\.origin/.test(SRC) && /This address cannot show inside the panel\./.test(SRC) &&
      /if \(!frameable\(r\)\) return '<p class="gate">' \+ landingLink\(r, "Open the landing page in a new tab"\)/.test(SRC));
    check("5e10c5: one page a review: Show the landing page here sits on the first check that names the page alone",
      /i === lpAt \? landingShow\(r, kind\)/.test(SRC) && rv().querySelectorAll("details[data-lpshow]").length === 1);
    clickEl(e.window, rec().querySelector('.decide [data-side="page"]'));
    const pg = () => side().querySelector('[data-sidepart="page"]');
    check("5e10d: CPL landing page shows the page in the panel, the review's page left alone",
      !pg().hidden && !!pg().querySelector(".lpframe iframe") && pg().querySelector(".lpframe iframe").getAttribute("src") === LP && /Open it in a new tab/.test(flat(pg())));
    clickEl(e.window, rec().querySelector('.decide [data-side="log"]'));
    check("5e10e: another part of the panel drops the page's frame", !side().querySelector('[data-sidepart="page"] iframe'));
    check("5e10f: only an https address draws inside the panel; anything else keeps the link alone",
      /if \(!r\.landing \|\| !\/\^https:\\\/\\\/\/i\.test\(r\.landing\)\) return false;/.test(SRC));
  }
  // The header: the new name, access requests as one quiet word, the funding drawer; no Action center heading, no board.
  {
    const h = setup({ signedIn: true });
    const R = h.root;
    check("5f1: the page reads Funding Follow-up Dashboard, and its address is still the tab's own",
      flat(R.querySelector("header h1")) === "Funding Follow-up Dashboard" && !/CSM Workspace/.test(flat(R)) && /#csm-workspace/.test(FUND));
    check("5f2: the Action center heading and the four-column board are gone; the metrics and the menu carry every count",
      !/Action center/.test(flat(R)) && !R.querySelector(".board") && !R.querySelector("[data-stage]") && !/Where the \d+ stand/.test(flat(R)) &&
      R.querySelectorAll("header .metric").length === 7 && R.querySelectorAll("#cw-view option").length === 12);
    const open = () => R.querySelector('header [data-fund="open"]'), dr = () => R.querySelector("#cw-fund");
    check("5f3: Implementation Funding in the header is a word that opens a drawer, closed at first",
      !!open() && open().tagName === "BUTTON" && open().getAttribute("aria-expanded") === "false" && open().getAttribute("aria-controls") === "cw-fund" && dr().hidden);
    clickEl(h.window, open());
    const cells = {};
    Array.prototype.forEach.call(dr().querySelectorAll("tbody tr"), (tr) => { cells[flat(tr.querySelector("th"))] = flat(tr.querySelector("td")); });
    check("5f4: the drawer names the chosen college, its max award, what qualifies now, the conditions met and the date due, and offers the full page",
      !dr().hidden && open().getAttribute("aria-expanded") === "true" && /Mt\. San Antonio/.test(flat(dr().querySelector("#cw-fund-who"))) &&
      /^\$[\d,]+/.test(cells["Max award"]) && cells["Qualifying now"] === "Held until every minimum condition is met" &&
      /^\d+ of \d+$/.test(cells["Minimum conditions met"]) && !!dr().querySelector('[data-act="focus"]') && flat(dr().querySelector('[data-act="focus"]')) === "Open the full page",
      JSON.stringify(cells));
    check("5f5: the drawer's words follow the funding vocabulary", !/\b(money|pool|earn(ed|s)?|unspent|draw)\b/i.test(flat(dr())));
    // The Priorities lines (csm-workspace NEXT 0, the mock's drawer): one line per priority from the funding tab's
    // own reads, so the drawer prints exactly what the snapshot carries, and an unmeasured actual reads TBA, never 0.
    const selKey = h.W._state.sel, selRow = h.W._snapshot().rows.find((r) => r.key === selKey) || {};
    const lines = Array.prototype.map.call(dr().querySelectorAll(".prio-lines li"), flat);
    check("5f5a: the snapshot carries a Priorities line for each priority, in the mock's form",
      Array.isArray(selRow.prios) && selRow.prios.length > 0 &&
      selRow.prios.every((p) => /^.+: (TBA|fewer than \d+|[\d.,K]+) of a target of (TBA|[\d.,K]+) \S/.test(p.text)),
      JSON.stringify(selRow.prios));
    check("5f5b: the drawer lists those lines under Priorities, word for word",
      flat(dr().querySelector("#cw-fund-prio")) === "Priorities" && lines.length === (selRow.prios || []).length &&
      lines.every((t, i) => t === selRow.prios[i].text), JSON.stringify(lines));
    check("5f5c: with no feed loaded nothing reads as a measured zero: each actual is TBA, a figure, or below the privacy floor",
      (selRow.prios || []).every((p) => p.actual === "TBA" || /^[\d.,K]+$/.test(p.actual) || /^fewer than \d+$/.test(p.actual)));
    R.dispatchEvent(new h.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    check("5f6: Escape closes the drawer", dr().hidden && h.W._state.fund === false);
    clickEl(h.window, open()); clickEl(h.window, dr().querySelector('[data-fund="close"]'));
    check("5f7: Close closes it too", dr().hidden);
    // The pop-ups are gone (#3067), so nothing else on the page takes Escape from the drawer.
    check("5f7a: no pop-up code is left: no dialog host, no dialog styles", !/cw-dlg-host|dialog\.cdlg|\.cdlg-/.test(SRC));
    check("5f8: a reviewer who is no approver, with nobody waiting, gets no access word in the header", !R.querySelector("header [data-accopen]"));
    // Sam, 2026-11-10: "links still opening to new tabs instead of sidebars". In the record, Implementation Funding
    // opens the drawer; only the drawer's Open the full page goes to the funding tab.
    const recFund = () => R.querySelector('#cw-record [data-fund="open"][data-fund-from="rec"]');
    const noteFund = () => R.querySelector('#cw-record [data-fund="open"][data-fund-from="note"]');
    check("5f9: the record's Implementation Funding words open the drawer and leave nothing that switches tabs",
      !!recFund() && !!noteFund() && !R.querySelector('#cw-record [data-act="focus"]') && !/Open in Implementation Funding|Write it in Implementation Funding/.test(flat(R)));
    let switched = 0; const was = h.window.CPL_TABS; h.window.CPL_TABS = { activate: () => { switched++; } };
    clickEl(h.window, recFund());
    check("5f9a: pressed, the drawer opens on the college, the tab stays, and its word reads expanded",
      !dr().hidden && switched === 0 && h.W._state.fund === true && recFund().getAttribute("aria-expanded") === "true");
    check("5f9b: the drawer shows the CO Monitor's note for a reviewer and says where it is written",
      /CO Monitor's note/.test(flat(dr())) && /written on the full page/.test(flat(dr())));
    R.dispatchEvent(new h.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    check("5f9c: closed, the focus returns to the record's word that opened it", dr().hidden && h.doc.activeElement === recFund());
    clickEl(h.window, noteFund());
    check("5f9d: the History note's word opens the same drawer", !dr().hidden && switched === 0);
    clickEl(h.window, R.querySelector('#cw-fund [data-fund="close"]'));
    h.window.CPL_TABS = was;
  }
  check("5b5: the intro under the title is gone", !root.querySelector(".lede"));
  clickEl(window, root.querySelector('.metric[data-view="notyet"]'));
  check("5c: a metric opens its view, Nudge offered on Not yet confirmed",
    W._state.view === "notyet" && !!root.querySelector('[data-act="nudge"]'));
  window.dispatchEvent(new window.CustomEvent("cpl-tab-activated", { detail: { tab: "csm-workspace" } }));
  check("5d: a new visit starts on Everything to do with nothing typed", W._state.view === "open" && W._state.q === "");
}

finish();
})();
