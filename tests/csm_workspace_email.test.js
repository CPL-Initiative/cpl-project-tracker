// tests/csm_workspace_email.test.js
//
// THE CSM WORKSPACE, sections 10 to 16 of csm_workspace.test.js, whose header says what each guards: the emails that are
// due, what a sign-in may see, the counts on the menus, noncredit, access requests, and Priority 2.
const {
  fs, path, check, ROOT, SRC, CPL, FUND, COLLEGE, OTHER, session, setup, flat, clickEl, tick, finish,
} = require("./lib/csm_workspace_setup.js");

(async function () {
// ── 10. The emails that are due (issue 2967, item 3): the email each college is due, and Sent drops it ─────────────────
{
  const { window, T, W, root } = setup({ signedIn: true });
  W._setContacts({
    dir: [{ college: "Pasadena City College", cpl_coordinator: "Rivera, Ana", cpl_coordinator_email: "ana@pasadena.edu",
      primary_contact: "Bo Chen", primary_contact_email: "bo@pasadena.edu", vpaa: "Val Price", vpaa_email: "val@pasadena.edu" }],
    landing: [], users: [] });
  const nudgeKey = W._snapshot().rows.find((r) => !r.part.confirmed && !r.part.waiting && r.key !== COLLEGE).key;
  check("10a: a request under review reads wait, every condition met the qualifying email, nothing on file the participation request",
    W._readyOf(COLLEGE) === "wait" && W._readyOf(OTHER) === "qualify" && W._readyOf(nudgeKey) === "nudge");
  W._state.view = "ready"; W._state.sel = null; W.paint();
  const rows = Array.from(root.querySelectorAll(".queue .row")).map((b) => b.getAttribute("data-sel"));
  check("10b: stage 6 lists the college owed its qualifying email with the step in words, and holds no request still under review",
    rows[0] === OTHER && rows.indexOf(COLLEGE) < 0 && rows.indexOf(nudgeKey) < 0 &&
    /^Send the qualifying email\./.test(flat(root.querySelector('.row[data-sel="' + OTHER + '"] .row-next'))));
  W._state.view = "notyet"; W._state.sel = null; W.paint();
  const reqRows = Array.from(root.querySelectorAll(".queue .row")).map((b) => b.getAttribute("data-sel"));
  check("10b2: stage 1 lists the colleges owed the participation request and neither the confirmed college nor the request under review",
    reqRows.indexOf(nudgeKey) >= 0 && reqRows.indexOf(OTHER) < 0 && reqRows.indexOf(COLLEGE) < 0);
  W._state.view = "ready"; W._state.sel = null; W.paint();
  W._state.sel = OTHER; W.paint();
  const m = W._mail(OTHER);
  check("10c: the qualifying email goes To the CPL Coordinator on file, and keeps the record's draft apart",
    m.tpl === "qualify" && m.to === "ana@pasadena.edu" && /Minimum Conditions Met for Pasadena/.test(m.subject) && !!W._state.mail[OTHER + "|send"] && !W._state.mail[OTHER] &&
    /return \{ to: m\.to, subject: m\.subject, text: m\.text \};/.test(FUND) && /acceptMail: csmAcceptMail/.test(FUND));
  // Malone's screen, 2026-11-12 (Napa): the acceptance's subject was right and its message was the empty letter. The
  // acceptance is chosen by hand now (it is never due), and it still carries the funding tab's words.
  {
    const choose = (v) => { const s = root.querySelector("#cw-tpl"); s.value = v; s.dispatchEvent(new window.Event("change", { bubbles: true })); };
    choose("accept");
    const a = W._mail(OTHER);
    check("10c2: ⭐ the acceptance carries the funding tab's words, never the blank letter",
      a.tpl === "accept" && /Thank you for the participation confirmation/.test(a.body) && !/^Dear [^\n]*,\n\n\n\nThe CPL Initiative team$/.test(a.body) &&
      /accepted|acknowledges/i.test(a.body), a.body);
    choose("blank");
    check("10c3: Blank is still the empty letter", /^Dear [^\n]*,\n\n\n\nThe CPL Initiative team$/.test(W._mail(OTHER).body), W._mail(OTHER).body);
    choose("accept");
    check("10c4: and choosing the acceptance again brings its words back", /Thank you for the participation confirmation/.test(W._mail(OTHER).body));
    choose("qualify");
  }
  check("10d: Sent shows for the stage's email, beside Open in Outlook",
    W._mail(OTHER).tpl === "qualify" && !!root.querySelector('[data-mailact="sent"]') && /Open in Outlook/.test(flat(root.querySelector('[data-mailact="draft"]'))));
  clickEl(window, root.querySelector('[data-mailact="sent"]'));
  await tick();
  check("10e: ⭐ Sent writes the receipt, the college moves from stage 6 to stage 7, and the next one is chosen",
    W._log().some((x) => x.college === OTHER && /^Qualifying email sent: /.test(x.body)) && W._readyOf(OTHER) === null && W._stageOf(W._snapshot().rows.find((r) => r.key === OTHER)) === "qual" &&
    !root.querySelector('.queue .row[data-sel="' + OTHER + '"]') && W._state.sel !== OTHER);
  W._log().unshift({ id: 900, college: nudgeKey, kind: "email", created_at: new Date().toISOString(),
    body: "Draft opened: CPL Implementation Funding: a participation confirmation for X, to a@b.edu." });
  check("10f: a nudge drafted in the last 14 days keeps the college out", W._readyOf(nudgeKey) === null);
  W._log()[0].created_at = "2026-01-02T00:00:00Z";
  check("10g: a nudge older than 14 days lets it back in", W._readyOf(nudgeKey) === "nudge");
  W._state.view = "open"; W.paint();
  const selRow = W._snapshot().rows.find((r) => r.key === W._state.sel);
  check("10i: Sent shows exactly when an email is due for the college, whatever the list",
    W._state.view === "open" && !!selRow && !!root.querySelector('[data-mailact="sent"]') === (W._recTpl(selRow) !== null));
  // A long email: the link would pass what a mail program takes, so the words go to the clipboard and the draft opens bare.
  W._state.sel = OTHER; W._state.mail = {}; W.paint();
  W._mail(OTHER).body = "x".repeat(2500);
  let href = null; window.CPL_FUNDING_OPEN_MAIL = (h) => { href = h; };
  window.navigator.clipboard = { writeText: () => Promise.resolve() };
  clickEl(window, root.querySelector('[data-mailact="draft"]'));
  await tick(); await tick();
  check("10j: a draft past 1,900 characters opens with To, Cc and Subject and no body",
    !!href && /^mailto:/.test(href) && !/&body=/.test(href));
}
// ── 11. Not received, the From line, It bounced, the noncredit acceptance (COBIx on issue 2967, 16:17Z) ───────
{
  const LATER = "Glendale";
  const { window, W, root } = setup({ signedIn: true, elig: {
    optinRow: { [COLLEGE]: { college: COLLEGE, status: "self_attested", requested_at: "2026-11-02T04:00:00Z" },
                [OTHER]: { college: OTHER, status: "confirmed", requested_at: "2026-10-30T04:00:00Z", confirmed_at: "2026-10-31T20:29:00Z" },
                [LATER]: { college: LATER, status: "confirmed", requested_at: "2026-11-08T04:00:00Z", confirmed_at: "2026-11-09T16:00:00Z" } } } });
  W._setContacts({
    dir: [{ college: "Pasadena City College", cpl_coordinator: "Rivera, Ana", cpl_coordinator_email: "ana@pasadena.edu",
      primary_contact: "Bo Chen", primary_contact_email: "bo@pasadena.edu" }], landing: [], users: [] });
  const later = { key: LATER };
  W._state.view = "ready"; W._state.sel = null; W.paint();
  check("11a: an acceptance is never owed, so none reads Not received: a college confirmed before the log went live sits in its stage like any other",
    !!root.querySelector('.queue .row[data-sel="' + OTHER + '"]') && !/Not received/.test(flat(root)) && W._readyOf(OTHER) === "qualify");
  check("11b: and so does one confirmed after it", ["held", "ready"].indexOf(W._stageOf(W._snapshot().rows.find((r) => r.key === later.key))) >= 0 && [null, "held", "qualify"].indexOf(W._readyOf(later.key)) >= 0);
  W._state.sel = OTHER; W.paint();
  check("11c: the From-line hint sits with the email's controls",
    /Send from your own address\. The shared MAP mailbox needs Send As rights from RCCD IT\./.test(flat(root.querySelector(".tpl"))));
  clickEl(window, root.querySelector('[data-mailact="sent"]'));
  await tick();
  check("11d: after Sent the college leaves the queue", W._readyOf(OTHER) === null);
  W._state.sel = OTHER; W._state.view = "open"; W.paint();
  const b = root.querySelector('[data-act="bounced"][data-kind="qualify"]');
  check("11e: the record offers It bounced for the qualifying email it sent", !!b && /It bounced: qualifying email/.test(flat(b)));
  W._log()[0].created_at = "2026-11-09T18:00:00Z";
  clickEl(window, b);
  await tick();
  W._log()[0].created_at = "2026-11-09T18:05:00Z";
  check("11f: It bounced writes its row and puts the college back at stage 6, its qualifying email to send",
    W._log().some((x) => /^It bounced, Qualifying email sent: /.test(x.body)) && W._readyOf(OTHER) === "qualify" && !root.querySelector('[data-act="bounced"][data-kind="qualify"]'));
  const pc = W._snapshot().rows.find((r) => r.key === OTHER);
  pc.nc = { standing: true, waiting: false, confirmedAt: "2026-11-09T17:00:00Z", fy: "2026-27" };
  check("11g: an accepted noncredit attestation with no acceptance email asks for none: the stage's email is still the one due", W._readyOf(OTHER) === "qualify");
}

// ── 12. Open in Gmail and the logo as bytes (COBIx on issue 2967, 18:25Z) ─────────────────────────────────────
{
  const { window, W, root } = setup({ signedIn: true });
  W._setContacts({
    dir: [{ college: "Pasadena City College", cpl_coordinator: "Rivera, Ana", cpl_coordinator_email: "ana@pasadena.edu",
      primary_contact: "Bo Chen", primary_contact_email: "bo@pasadena.edu", vpaa: "Val Price", vpaa_email: "val@pasadena.edu" }],
    landing: [], users: [] });
  W._state.sel = OTHER; W.paint();
  let opened = null; window.open = (u) => { opened = u; return null; };
  clickEl(window, root.querySelector('[data-mailact="gmail"]'));
  check("12a: Open in Gmail opens Gmail's compose with To, the team's mailbox on Bcc, Subject and the words, and the log notes it",
    /^https:\/\/mail\.google\.com\/mail\/\?view=cm&fs=1&to=ana%40pasadena\.edu&bcc=MAP%40rccd\.edu&su=/.test(opened || "") &&
    FUND.indexOf('"&bcc=" + encodeURIComponent(TEAM_BCC)') > 0 && SRC.split('"&bcc=" + encodeURIComponent(teamBcc())').length === 3 && /&body=/.test(opened || "") &&
    W._log().some((x) => x.college === OTHER && /^Gmail draft opened: /.test(x.body)));
  W._mail(OTHER).body = "y".repeat(2500); opened = null;
  window.navigator.clipboard = { writeText: () => Promise.resolve() };
  clickEl(window, root.querySelector('[data-mailact="gmail"]'));
  await tick(); await tick();
  check("12b: a long email opens Gmail with no body, for the paste", !!opened && !/&body=/.test(opened));
  check("12c: until the small logo loads, the copy carries the published address", /<img src="https:\/\/cpl-initiative\.github\.io\//.test(W._mailHtml(OTHER)));
  W._logo.src = "data:image/png;base64,AAAA";
  check("12d: once it loads, the copy carries the logo's own bytes", /<img src="data:image\/png;base64,AAAA"/.test(W._mailHtml(OTHER)));
  check("12e: the words say Outlook or Gmail, and that the logo rides the copy", /paste into Outlook or Gmail/.test(flat(root.querySelector(".tpl"))));
  check("12f: the email copy of the logo is in the repo and small",
    fs.existsSync(path.join(ROOT, "sierra", "cpl-initiative-logo-navy-email.png")) &&
    fs.statSync(path.join(ROOT, "sierra", "cpl-initiative-logo-navy-email.png")).size < 12000);
}

// ── 13x. a sign-in whose funding access has ended says so and offers Ask an approver (the reviewer-session-lifetime
//         lane: "a door sign-in whose grant has lapsed while its tab stayed open reads as signed in with nothing
//         opening") ─────────────────────────────────────────────────────────────────────────────────────────────
{
  const { window, W, root } = setup({ signedIn: true });
  let grant = true, grantFails = false, asked = [];
  window.CPL_FUNDING_NO_REMOTE = false;
  window.fetch = function (url) {
    url = String(url);
    const ans = (v, ok) => Promise.resolve({ ok: ok !== false, status: ok === false ? 500 : 200, json: () => Promise.resolve(v) });
    if (/rpc\/is_funding_reviewer/.test(url)) return grantFails ? ans({}, false) : ans(grant);
    if (/rpc\/is_funding_approver/.test(url)) return ans(false);
    return ans([]);
  };
  window.CPL_REVIEWER_SIGNIN = Object.assign(window.CPL_REVIEWER_SIGNIN || {}, {
    _askAccess: (email) => { asked.push(email); return Promise.resolve({ ok: true }); } });
  const note = () => root.querySelector('section[aria-labelledby="cw-grant-h"]');
  W._access.asked = false; W.paint();
  await tick(); await tick(); await tick();
  check("13x-a: with access standing, no note draws", !note() && W._grant.ok === true);
  grantFails = true; await W._readGrant(); await tick();
  check("13x-b: a check that fails leaves the screen as it was", !note() && W._grant.ok === true);
  grantFails = false; grant = false; await W._readGrant(); await tick();
  check("13x-c: ⭐ the database says the access ended: the workspace says so, to the address signed in",
    !!note() && /Your funding access has ended/.test(flat(note())) && /lasts 30 days/.test(flat(note())) &&
    /@/.test(flat(note().querySelector(".signin"))), note() && flat(note()));
  const ask = () => note().querySelector('button[data-grant="ask"]');
  check("13x-d: and offers Ask an approver, as a word", !!ask() && flat(ask()) === "Ask an approver" &&
    !root.querySelector('section[aria-labelledby="cw-acc-h"]'));
  clickEl(window, ask());
  await tick(); await tick();
  check("13x-e: Ask an approver sends the door's request for that address, once", asked.length === 1 && /@/.test(asked[0]) &&
    flat(note().querySelector(".signin")).indexOf(asked[0]) === 0);
  check("13x-f: and says it asked, in a status line", /^Asked\. An approver will see it/.test(flat(note().querySelector('[role="status"]'))));
  // An approver declines: the door says so, and the note must not go on saying "Asked" (COBIx on PR 3007).
  window.dispatchEvent(new window.CustomEvent("cpl-funding-door-said", { detail: { msg: "An approver declined the request.", kind: "err" } }));
  await tick();
  check("13x-f2: ⭐ a declined request shows in the note, and Ask an approver stays to ask again",
    /^An approver declined the request\.$/.test(flat(note().querySelector('[role="status"]'))) && !!ask() && !ask().disabled);
  grant = true; await W._readGrant(); await tick();
  check("13x-g: once an approver opens it again, the note leaves", !note() && W._grant.ok === true);
  window.dispatchEvent(new window.CustomEvent("cpl-funding-door-said", { detail: { msg: "That approval has lapsed. Ask again.", kind: "err" } }));
  await tick();
  check("13x-h: the door's words draw nothing while the access stands", !note());
  check("13x-i: the sign-in component announces what the door says (the source)",
    /dispatchEvent\(new CustomEvent\("cpl-funding-door-said"/.test(require("fs").readFileSync("reviewer_signin.js", "utf8")));
}

// ── 13y. the queue and the record share a divider a reader moves (Sam, 2026-11-10: "can you make the big side by side
//         window on the various views resizable horizontally") ─────────────────────────────────────────────────
{
  const { window, W, root } = setup({ signedIn: true });
  const grip = () => root.querySelector("#cw-split"), center = () => root.querySelector("#cw-center");
  check("13y-a: the divider sits between the queue and the record, a separator a keyboard reaches",
    !!grip() && grip().getAttribute("role") === "separator" && grip().getAttribute("tabindex") === "0" &&
    grip().previousElementSibling.id === "cw-queue" && grip().nextElementSibling.id === "cw-record" &&
    grip().getAttribute("aria-controls") === "cw-queue" &&   // the value is the queue's share, so the queue is what it controls
    grip().getAttribute("aria-valuenow") === "42" && /--cw-q:42fr; --cw-r:58fr/.test(center().getAttribute("style")));
  const key = (k) => grip().dispatchEvent(new window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  key("ArrowRight"); key("ArrowRight");
  check("13y-b: Right widens the queue two points a step, and the record takes the rest",
    W._split() === 46 && /--cw-q:46fr; --cw-r:54fr/.test(center().getAttribute("style")) && grip().getAttribute("aria-valuenow") === "46");
  W.paint();
  check("13y-c: a repaint keeps the divider where the reader put it", /--cw-q:46fr/.test(center().getAttribute("style")));
  check("13y-d: the place is kept for the next visit, as a column width is", window.localStorage.getItem("cplCsmSplit") === "46");
  for (let i = 0; i < 40; i++) key("ArrowLeft");
  check("13y-e: it stops at a quarter of the width, so neither side closes", W._split() === 25);
  key("Home");
  check("13y-f: Home puts it back", W._split() === 42 && window.localStorage.getItem("cplCsmSplit") === null);
  check("13y-h: the drag measures against the width the two shares split, and follows only the pointer that began it (the source)",
    /\(ev\.clientX - r\.left - PAD \/ 2\) \/ w \* 100/.test(SRC) && /if \(ev\.pointerId === e\.pointerId\) setSplit/.test(SRC) && /"lostpointercapture"/.test(SRC));
  check("13y-g: on a narrow screen the divider leaves and the panes stack (the source)",
    /\.center \{ grid-template-columns:minmax\(0, 1fr\); gap:16px; \} #tab-csm-workspace \.split \{ display:none; \}/.test(SRC));
}

// ── 14. every menu label carries the count of the list it opens (the walkthrough with Malone, 2026-11-09: "a count
//        beside each label so a CSM can pick a queue without opening it"; Sam's rule, 2026-11-05: a figure opens what
//        it counts). The cards are gone, so the menu and Today carry every figure. ─────────────────────────────────
{
  const { window, T, W, root } = setup({ signedIn: true });
  // OTHER is confirmed with no coordinator on file; COLLEGE has one.
  T._setElig({ coordOk: true, coord: { [COLLEGE]: true },
    optin: { [OTHER]: true }, optinRow: { [OTHER]: { college: OTHER, status: "confirmed", requested_at: "2026-10-30T04:00:00Z" } } });
  T.render(); W.paint();
  const opt = (v) => root.querySelector('#cw-view option[value="' + v + '"]');
  const pick = (v) => { const sel = root.querySelector("#cw-view"); sel.value = v; sel.dispatchEvent(new window.Event("change", { bubbles: true })); };
  const listed = () => Array.from(root.querySelectorAll(".queue .row[data-sel]")).map((b) => b.getAttribute("data-sel"));
  const keys = Array.from(root.querySelectorAll("#cw-view option")).map((o) => o.value);
  const pairs = keys.map((k) => { const m = /\((\d+)\)$/.exec(opt(k).textContent); pick(k);
    return { k, n: m ? parseInt(m[1], 10) : -1, got: parseInt(flat(root.querySelector(".showing b")), 10) }; });
  check("14a: ⭐ every label's count is the length of the list it opens (" + pairs.map((p) => p.k + " " + p.n + "/" + p.got).join("; ") + ")",
    pairs.length === 12 && pairs.every((p) => p.n === p.got));
  const nOf = (k) => pairs.find((p) => p.k === k).n;
  check("14b: the counts are real figures here, not all zero", nOf("all") > 100 && nOf("emails") > 0 && nOf("notyet") > 0);
  // The lists are the seven stages (2026-11-13, after "the filters are many and the accuracy seems few"): these pin the divisions.
  const SEVEN = ["notyet", "partreview", "nolead", "ncreview", "held", "ready", "qual"];
  check("14b2: ⭐ the seven stages hold every institution exactly once (" + SEVEN.map(nOf).join("+") + " = " + nOf("all") + ")",
    SEVEN.reduce((n, k) => n + nOf(k), 0) === nOf("all") && nOf("open") === nOf("all"));
  {
    const rowsAll = W._snapshot().rows, V = W._views;
    check("14b3: ⭐ every institution is in exactly one stage list, and what needs the team is a review, an email to send or a follow-up due",
      rowsAll.every((r) => SEVEN.filter((k) => V[k].keep(r)).length === 1) &&
      rowsAll.every((r) => W._needsYou(r) === (["review", "send"].indexOf(W._subOf(r)) >= 0 || !!(W._dueOf(r) && W._dueOf(r).follow_up_on <= new Date().toISOString().slice(0, 10)))) &&
      rowsAll.some((r) => W._needsYou(r)));
  }
  pick("emails");
  {
    // 2026-11-13: an acceptance owed is not hidden by a second request still under review; and the email record.
    const mk = (o) => Object.assign({ key: "ZZ", name: "ZZ", conds: [], gate: { blocked: false }, part: { confirmed: true, waiting: false, confirmedAt: "2026-11-12T00:00:00Z", by: "terence@x.edu" },
      nc: { lead: false, standing: false, waiting: true, leadNear: false } }, o || {});
    const V = W._views, zz = mk();
    check("14b5: ⭐ confirmed with a noncredit attestation waiting: the college is at stage 4 alone, its attestation to review, and no acceptance is owed first",
      W._readyOf2(zz) === "wait" && V.ncreview.keep(zz) && !V.partreview.keep(zz) && W._recOf(zz).reason === "Review the request" &&
      W._recOf(zz).review === true, W._readyOf2(zz));
    W._log().push({ id: 9901, college: "ZZ", kind: "email", by_email: "malone@x.edu", body: "Draft opened: CPL Implementation Funding: participation confirmation Accepted for ZZ, to a@b.edu.", created_at: "2026-11-12T20:00:00Z" });
    const rec1 = W._emailRecord(zz);
    W._log().push({ id: 9902, college: "ZZ", kind: "email", by_email: "terence@x.edu", body: "Acceptance sent: CPL Implementation Funding: participation confirmation Accepted for ZZ, to a@b.edu.", created_at: "2026-11-13T15:00:00Z" });
    const rec2 = W._emailRecord(zz);
    check("14b6: ⭐ the email record names who accepted, and tells a draft with no Sent from an email marked sent, each with who and when",
      /^Confirmation accepted Nov 12 by terence; acceptance email copied or drafted Nov 12 by malone, no Sent recorded\.$/.test(rec1) &&
      /acceptance email marked sent Nov 13 by terence\.$/.test(rec2) && V.emails.keep(zz) && W._readyOf2(zz) === "wait", rec1 + " || " + rec2);
    W._log().splice(W._log().length - 2, 2);
    check("14b7: the once-a-minute check reads three small lists, acts only on a difference, and Sent reads the record again first",
      /WATCH_EVERY_MS = 60 \* 1000/.test(SRC) && /var changed = WATCH\.sig != null && sig !== WATCH\.sig;/.test(SRC) && /if \(!changed\) return false;/.test(SRC) &&
      /already marked this email sent on/.test(SRC) && /reload: function \(\) \{ return loadEligibility\(\); \}/.test(FUND));
  }
  check("14c: Email record lists the confirmed college and not the one whose request waits",
    listed().indexOf(OTHER) >= 0 && listed().indexOf(COLLEGE) < 0 && W._state.view === "emails");
  pick("coord");
  check("14d: the count line keeps CPL and MAP in capitals, and carries no second count", /^\d+ confirmed, missing the CPL Coordinator in MAP$/.test(flat(root.querySelector(".showing"))));
  const groups = () => Array.from(root.querySelectorAll("#cw-view optgroup"));
  const vals = (g) => Array.from(g.querySelectorAll("option")).map((o) => o.value).join();
  check("14x-a: the menu has two groups: Stages, Look up",
    groups().map((g) => g.getAttribute("label").replace(/ \(.*$/, "")).join() === "Stages,Look up");
  check("14x-b: Stages holds Every stage and the seven in order", vals(groups()[0]) === "open,notyet,partreview,nolead,ncreview,held,ready,qual");
  // S795 (PR #4618) adds the Priority 2 attestations to review, their own kind, before All institutions.
  check("14x-c: Look up holds four lists and no other: the confirmed colleges missing a coordinator (Sam chases), the email record, the Priority 2 attestations to review (S795), all institutions; no Declined list",
    vals(groups()[1]) === "coord,emails,p2,all");
  // Nothing reads a decline mark any more (S624): a row handed the old field stays owed its request.
  const anyKey = W._snapshot().rows.find((r) => !r.part.confirmed && !r.part.waiting && r.key !== COLLEGE).key;
  const before = W._readyOf(anyKey);
  W._snapshot().rows.find((r) => r.key === anyKey).declined = "2026-11-01";
  check("14x-c2: a row handed the old declined field stays owed its request", before === "nudge" && W._readyOf(anyKey) === "nudge");
  delete W._snapshot().rows.find((r) => r.key === anyKey).declined;
  check("14x-d: every option sits in a group", root.querySelectorAll("#cw-view > option").length === 0);
  check("14x-e: the labels keep their names before the count",
    /^7\. Qualifies \(\d+\)$/.test(opt("qual").textContent) && /^1\. No confirmation received \(\d+\)$/.test(opt("notyet").textContent) &&
    /^Confirmed, missing the CPL Coordinator in MAP \(1\)$/.test(opt("coord").textContent) &&
    /^Every stage \(\d+\)$/.test(opt("open").textContent));
  pick("coord");
  check("14x-g: the confirmed-missing list is its narrower part", listed().join() === OTHER);
}

// ── 15. a credit college's noncredit attestation reaches the workspace (Sam's screen, 2026-11-09: "Noncredit CPL
//        Lead attested 0 of 3" over twelve attestations on file), and the role in MAP meets the condition ─────────
{
  // Scenario 4's lane: a credit college's award carries a noncredit share, and its attestation waits for review.
  const OUTCOMES = { ncLane: "outcomes", ncOutcomes: { "1": [
    { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits", metric: "Exhibits", metric_src: "nc_exh",
      target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 } },
    { key: "course", title: "A noncredit CPL course", share: 0.5, goals: ["A"], unit_word: "courses", metric: "A course", metric_src: "nc_transition",
      target_rule: { kind: "fixed", n: 1 } }] } };
  const { window, T, W, root } = setup({ signedIn: true });
  T._setShared(OUTCOMES);
  const ELIG = (lead) => ({ coordOk: true, coord: { [COLLEGE]: true, [OTHER]: true }, ncLead: lead || {},
    optin: { [OTHER]: true }, optinRow: { [OTHER]: { college: OTHER, status: "confirmed", requested_at: "2026-10-30T04:00:00Z" } },
    ncAttestOk: true, ncAttest: {
      [OTHER]: { college: OTHER, status: "self_attested", fiscal_year: "2026-27", requested_at: "2026-11-04T04:00:00Z" },
      [COLLEGE]: { college: COLLEGE, status: "confirmed", fiscal_year: "2026-27", requested_at: "2026-11-02T04:00:00Z", confirmed_at: "2026-11-03T04:00:00Z" } } });
  T._setElig(ELIG());
  T.render(); W.paint();
  const snap = T.csm.snapshot();
  const pc = snap.rows.find((r) => r.key === OTHER), mt = snap.rows.find((r) => r.key === COLLEGE);
  const withNc = snap.rows.filter((r) => r.nc).length;
  check("15a: fixture: the model gives a credit college a noncredit award", (T._alloc(OTHER).nc_award || 0) > 0.5 && (T._alloc(COLLEGE).nc_award || 0) > 0.5);
  check("15b: the snapshot carries the noncredit attestation for credit colleges, more than the three noncredit-only institutions (" + withNc + ")",
    withNc > 3 && !!pc.nc && !!mt.nc);
  check("15c: a waiting attestation reads waiting, an accepted one standing", pc.nc.waiting === true && pc.nc.standing === false && mt.nc.standing === true);
  check("15d: a confirmed college whose attestation waits is at stage 4, Noncredit CPL Lead to review", W._stageOf(pc) === "ncreview");
  const opt = (v) => root.querySelector('#cw-view option[value="' + v + '"]');
  const pick = (v) => { const sel = root.querySelector("#cw-view"); sel.value = v; sel.dispatchEvent(new window.Event("change", { bubbles: true })); };
  const listed = () => Array.from(root.querySelectorAll(".queue .row[data-sel]")).map((b) => b.getAttribute("data-sel")).join();
  check("15e: ⭐ stage 4 counts the attestation still waiting; an attestation accepted before any confirmation leaves its college at stage 1",
    opt("ncreview").textContent === "4. Noncredit CPL Lead to review (1)" && W._stageOf(mt) === "notyet");
  pick("ncreview");
  check("15f: and the list is that college", listed() === OTHER);
  // Sam, 2026-11-09: the role in MAP meets the condition ("in MAP since itpi just added the field in map users. if they
  // attest, we can accept that now as well"). OTHER's form waits, and OTHER now holds the role on its MAP landing page.
  T._setElig(ELIG({ [OTHER]: true })); T.render(); W.paint();
  const pc2 = T.csm.snapshot().rows.find((r) => r.key === OTHER);
  check("15h: ⭐ a college with the role in MAP no longer reads as attestation waiting: stages 3 and 4 are behind it", pc2.nc.lead === true && pc2.nc.waiting === true &&
    ["held", "ready"].indexOf(W._stageOf(pc2)) >= 0 && (pick("ncreview"), listed().split(",").indexOf(OTHER) < 0));
  pick("open");
  check("15j: its row carries no NC attestation waiting pill", !/NC attestation waiting/.test(flat(root.querySelector('.row[data-sel="' + OTHER + '"]') || root)));
  check("15k: the review for that form, if opened, says the role already meets the condition",
    /data-role-met="1"/.test(W._reviewHtml ? W._reviewHtml(OTHER, "nc") : require("fs").readFileSync("csm_workspace.js", "utf8")));
  T._setElig(ELIG()); T.render(); W.paint();
  const nudge = T._nudgeInstitutions();
  check("15g: the Nudge lists a credit college that has sent no attestation, and leaves out the two that have",
    nudge.filter((r) => r.missing.indexOf("nc") >= 0).length > 3 &&
    !nudge.some((r) => (r.key === OTHER || r.key === COLLEGE) && r.missing.indexOf("nc") >= 0));
}

// ── 13. access requests: the approver's side of the funding door (Sam, 2026-11-09: "I don't understand how to access
//        the request to answer") ────────────────────────────────────────────────────────────────────────────────
{
  // An approver, with one request waiting. Each read carries the session's token as it stands at that read.
  const { window, W, root } = setup({ signedIn: true });
  let token = "first.token.sig", approver = true, pending = [], refuse = false;
  const sent = [];
  window.CPL_SESSION.authHeaders = () => ({ apikey: "anon", Authorization: "Bearer " + token });
  window.CPL_FUNDING_NO_REMOTE = false;
  window.fetch = function (url, init) {
    url = String(url);
    sent.push({ url, auth: init && init.headers && init.headers.Authorization, body: init && init.body });
    const ans = (v, ok) => Promise.resolve({ ok: ok !== false, status: ok === false ? 401 : 200, json: () => Promise.resolve(v) });
    if (/rpc\/is_funding_approver/.test(url)) return ans(approver);
    if (/rpc\/funding_access_pending/.test(url)) return refuse ? ans({}, false) : ans(pending);
    if (/rpc\/funding_access_decide/.test(url)) return ans({ ok: true, status: "approved" });
    return ans([]);
  };
  W._access.asked = false; W.paint();
  await tick(); await tick(); await tick();
  const sec = () => root.querySelector('section[aria-labelledby="cw-acc-h"]');
  {
    const aw = () => root.querySelector("header [data-accopen]");
    check("13a0: an approver gets one quiet word in the header with the count, and the section starts closed",
      !!aw() && flat(aw()) === "Access requests: none waiting" && /quiet/.test(aw().className) && aw().getAttribute("aria-expanded") === "false" && !!sec() && sec().hidden);
    clickEl(window, aw());
    check("13a1: the word opens the section", !sec().hidden && aw().getAttribute("aria-expanded") === "true");
  }
  check("13a: an approver sees Access requests with nobody waiting, and how a teammate asks",
    !!sec() && /No one is waiting/.test(flat(sec())) && /Ask an approver/.test(flat(sec())) && !sec().querySelector('[data-access="approve"]'));
  check("13b: the empty section offers Check now", !!sec().querySelector('button[data-access="check"]') && flat(sec().querySelector('[data-access="check"]')) === "Check now");

  pending = [{ id: "11111111-2222-3333-4444-555555555555", email: "pat@rccd.edu", name: "Pat Rivera", role: "CSM", requested_at: "2026-11-09T20:00:00Z" }];
  token = "second.token.sig";                       // the keeper refreshed the session since the first read
  clickEl(window, sec().querySelector('[data-access="check"]'));
  await tick(); await tick(); await tick();
  const reads = sent.filter((x) => /funding_access_pending/.test(x.url));
  check("13c: a later read carries the session's token as it stands then, never the first read's",
    reads.length >= 2 && reads[0].auth === "Bearer first.token.sig" && reads[reads.length - 1].auth === "Bearer second.token.sig");
  check("13d: the request draws with who asked, Approve and Deny, and the status counts it",
    /Pat Rivera/.test(flat(sec())) && /pat@rccd\.edu, CSM/.test(flat(sec())) && !!sec().querySelector('[data-access="approve"]') &&
    !!sec().querySelector('[data-access="deny"]') && /1 access request waits\./.test(flat(root.querySelector(".status"))));

  refuse = true;
  const ok = await W._readAccess();
  check("13e: a refused read keeps the request on the page", ok === false && /Pat Rivera/.test(flat(sec())));
  refuse = false;

  token = "third.token.sig";
  clickEl(window, sec().querySelector('[data-access="approve"]'));
  await tick(); await tick(); await tick();
  const dec = sent.find((x) => /funding_access_decide/.test(x.url));
  check("13f: Approve sends the request's id with the current token, drops the row and says so",
    !!dec && dec.auth === "Bearer third.token.sig" && /"p_verdict":"approve"/.test(dec.body) && /11111111-2222/.test(dec.body) &&
    !/Pat Rivera/.test(flat(sec())) && /Approved Pat Rivera/.test(flat(root.querySelector(".status"))));
}
{
  // A reviewer who is not an approver: the database answers false and an empty queue, and the section never draws.
  const { window, W, root } = setup({ signedIn: true });
  window.CPL_FUNDING_NO_REMOTE = false;
  window.fetch = function (url) {
    const v = /rpc\/is_funding_approver/.test(String(url)) ? false : [];
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(v) });
  };
  W._access.asked = false; W.paint();
  await tick(); await tick(); await tick();
  check("13g: a reviewer who is not an approver sees no Access requests section", !root.querySelector('section[aria-labelledby="cw-acc-h"]'));
}

// ── 16. Priority 2 is its own kind (S795, PR #4618): counted, labeled and reviewed apart from the Lead ──────────
{
  const OUTCOMES = { ncLane: "outcomes", ncOutcomes: { "1": [
    { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits", metric: "Exhibits", metric_src: "nc_exh",
      target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 } },
    { key: "course", title: "A noncredit CPL course", share: 0.5, goals: ["A"], unit_word: "courses", metric: "A course", metric_src: "nc_transition",
      target_rule: { kind: "fixed", n: 1 } }] } };
  const { window, T, W, root } = setup({ signedIn: true });
  T._setShared(OUTCOMES);
  T._setElig({ coordOk: true, coord: { [COLLEGE]: true, [OTHER]: true },
    optin: { [OTHER]: true }, optinRow: { [OTHER]: { college: OTHER, status: "confirmed", requested_at: "2026-10-30T04:00:00Z" } },
    ncAttestOk: true,
    ncAttest: { [OTHER]: { college: OTHER, status: "confirmed", kind: "lead", fiscal_year: "2026-27", coordinator_name: "Ana Ruiz",
      requested_at: "2026-11-01T04:00:00Z" } },
    ncP2: { [OTHER]: { college: OTHER, status: "self_attested", kind: "p2", fiscal_year: "2026-27", requested_at: "2026-12-11T04:00:00Z" } },
    ncAttestReview: [
      { college: OTHER, fiscal_year: "2026-27", status: "confirmed", kind: "lead", attestor_name: "Ben Ko", attestor_title: "NCDEAN", attestor_email: "ben@pasadena.edu" },
      { college: OTHER, fiscal_year: "2026-27", status: "self_attested", kind: "p2", attestor_name: "Cy Do", attestor_title: "VPSS",
        attestor_email: "cy@pasadena.edu", p2_description: "A counseling course with CPL exploration." }].map((r) => Object.assign({ key: r.college }, r)),
    reqCtx: [
      { kind: "nc", college: OTHER, fiscal_year: "2026-27", map_users: [{ role: "Evaluator", college: OTHER }], landing: [] },
      { kind: "ncp2", college: OTHER, fiscal_year: "2026-27", map_users: [{ role: "Dean", college: OTHER }], landing: [] }] });
  T.render(); W.paint();
  const pc = T.csm.snapshot().rows.find((r) => r.key === OTHER);
  check("16a: the snapshot carries the Priority 2 attestation as its own kind, waiting, beside the accepted lead row",
    !!pc.p2 && pc.p2.waiting === true && pc.p2.standing === false && pc.nc.standing === true &&
    !!pc.req.p2 && pc.req.p2.attestor_name === "Cy Do" && pc.req.nc.attestor_name === "Ben Ko");
  check("16b: the requester context is kind-aware: the Priority 2 sender's MAP role is the ncp2 row's, the lead sender's the nc row's",
    !!pc.req.p2.ctx && pc.req.p2.ctx.map[0].role === "Dean" && !!pc.req.nc.ctx && pc.req.nc.ctx.map[0].role === "Evaluator");
  const opt = root.querySelector('#cw-view option[value="p2"]');
  check("16c: the queue counts Priority 2 attestations to review under their own label",
    !!opt && opt.textContent === "Priority 2 attestations to review (1)");
  check("16d: the row's pills and its review name Priority 2, and accepting it does not change the stage",
    W._pillsOf(pc).some((x) => x[1] === "Priority 2 attestation waiting") &&
    /^Priority 2 attestation, 2026-27$/.test(W._reviewItems(pc, "p2").kind) &&
    W._reviewItems(pc, "p2").items.some((it) => /Given: A counseling course with CPL exploration\./.test(it.d)) &&
    W._stageOf(pc) !== "ncreview");
  const nudge = T._nudgeInstitutions();
  const nOther = nudge.find((r) => r.key === OTHER), nMt = nudge.find((r) => r.key === COLLEGE);
  check("16e: the Nudge counts Priority 2 as its own kind: asked of a college with none on file, not of one whose attestation waits",
    !!nMt && nMt.missing.indexOf("p2") >= 0 && (!nOther || nOther.missing.indexOf("p2") < 0));
  check("16f: the Nudge's words label it Priority 2",
    /p2: "a Priority 2 attestation"/.test(fs.readFileSync(path.join(ROOT, "cpl_funding_nudge.js"), "utf8")) &&
    /" a Priority 2 attestation\."/.test(fs.readFileSync(path.join(ROOT, "cpl_funding_nudge.js"), "utf8")));
  const ok = T.csm.act("accept", "p2", OTHER);
  await Promise.resolve(ok);
  check("16g: Accept on kind p2 confirms the Priority 2 row alone",
    T._ncP2(OTHER).status === "confirmed" && T._ncAttest(OTHER).kind === "lead");
}

check("10k: the fallback deadline is the published model's date", /\|\| "2026-12-31";/.test(FUND) && !/\|\| "2026-11-01";/.test(FUND));

finish();
})();
