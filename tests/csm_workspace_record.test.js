// tests/csm_workspace_record.test.js
//
// THE CSM WORKSPACE, sections 5e to 9 of csm_workspace.test.js, whose header says what each guards: the address of every
// view, the link from the internal view, the communications log, the contacts on file, and a refused save.
const {
  fs, path, check, boot, ROOT, SRC, IDX, CPL, FUND, COLLEGE, OTHER, session, setup, flat, clickEl, tick, finish,
} = require("./lib/csm_workspace_setup.js");

(async function () {
// ── 5e. every view has an address (a sign-in link opens a new browser tab, so only the address survives) ─────
{
  const { window, W, root } = setup({ signedIn: true, keeper: true, hash: "#csm-workspace/held" });
  const stash = () => { window.CPL_SESSION.stashReturnTab("csm-workspace"); return (JSON.parse(window.localStorage.getItem("cpl_sb_return_tab") || "{}")).tab; };
  check("5e1: #csm-workspace/held opens Confirmed, held by a condition", W._state.view === "held" && root.querySelector("#cw-view").value === "held");
  check("5e2: and reports it as the view a sign-in returns to", stash() === "csm-workspace/held");
  clickEl(window, root.querySelector('.metric[data-view="notyet"]'));
  check("5e3: another view reports its own address (the address still says held)", stash() === "csm-workspace/notyet" && window.location.hash === "#csm-workspace/held");
  const sel = root.querySelector("#cw-view"); sel.value = "open"; sel.dispatchEvent(new window.Event("change", { bubbles: true }));
  check("5e4: Everything to do reports the bare tab", stash() === "csm-workspace");
  window.location.hash = "#csm-workspace/nc";
  window.dispatchEvent(new window.CustomEvent("cpl-tab-activated", { detail: { tab: "csm-workspace" } }));
  check("5e5: a later visit reads its address after the reset, and an address saved before the stages opens the stage that replaced it",
    W._state.view === "ncreview" && W._state.q === "");
  window.location.hash = "#csm-workspace/ready";
  window.dispatchEvent(new window.CustomEvent("cpl-tab-activated", { detail: { tab: "csm-workspace" } }));
  check("5e5b: a stage opens from its own address", W._state.view === "ready");
  window.location.hash = "#csm-workspace/nonsense";
  window.dispatchEvent(new window.CustomEvent("cpl-tab-activated", { detail: { tab: "csm-workspace" } }));
  check("5e6: an unknown word keeps Everything to do", W._state.view === "open");
  const bare = setup({ signedIn: true, keeper: true, hash: "#csm-workspace" });
  check("5e7: a bare #csm-workspace opens Everything to do", bare.W._state.view === "open" && bare.root.querySelector("#cw-view").value === "open");
}

// ── 6. Rule 4 and the link from the internal view ────────────────────────────
{
  const tags = (s) => [/<button class="cpl-tab" data-tab="csm-workspace">Funding Follow-up Dashboard<\/button>/.test(s),
    /<div class="cpl-tab-pane" id="tab-csm-workspace" data-tab="csm-workspace">/.test(s),
    /onActivate\('csm-workspace'/.test(s) && /loadScript\('csm_workspace\.js', 'CPL_CSM_WORKSPACE'/.test(s)];
  check("6a: the button, the pane and the boot sit in both HTMLs", tags(IDX).every(Boolean) && tags(CPL).every(Boolean));
  check("6b: the funding tab's toolbar links the workspace beside Nudge, for a signed-in reviewer",
    /<a class="cplfund-csmlink" href="#csm-workspace">Funding Follow-up Dashboard<\/a>/.test(FUND) && /function nudgeBtnHtml\(\) \{\s*return nudgeShown\(\)/.test(FUND));
  const { doc } = setup({ signedIn: true });
  check("6c: rendered, the link shows in the internal view", !!doc.querySelector('#cplFundingMount a.cplfund-csmlink[href="#csm-workspace"]'));
  check("6d: new CSS keys every color to a --cw token, and the dark theme maps each onto a First Light token",
    !/#[0-9A-Fa-f]{3,6}\b/.test(SRC.replace(/var LIGHT = [\s\S]*?;\n/, "")) &&
    /:root\[data-theme="dark"\] #tab-csm-workspace/.test(SRC) && /prefers-color-scheme: dark/.test(SRC));
}

// ── 7. the communications log (csm_log) ──────────────────────────────────────
{
  const MIG = fs.readFileSync(path.join(ROOT, "kb", "migrations", "2026-11-02_csm_log.sql"), "utf8");
  const GOV = JSON.parse(fs.readFileSync(path.join(ROOT, "kb", "governance_surface_map.json"), "utf8"));
  check("7a: the table reads and writes for a signed-in reviewer alone, and the trigger stamps who wrote and who closed",
    (MIG.match(/using \(public\.is_allowed_reviewer\(\)\)|with check \(public\.is_allowed_reviewer\(\)\)/g) || []).length === 5 &&
    /new\.by_email := who;/.test(MIG) && /new\.done_by := who;/.test(MIG) && /new\.by_email := old\.by_email;/.test(MIG) &&
    /revoke all on function public\.csm_log_stamp\(\) from public, anon, authenticated;/.test(MIG));
  check("7b: rows belong to an activity, never the funding module, and a rollback sits beside it",
    /activity\s+text not null default 'funding'/.test(MIG) && fs.existsSync(path.join(ROOT, "kb", "migrations", "2026-11-02_csm_log_rollback.sql")));
  check("7c: the new write surface is mapped before it ships (Rule 10 a3)", GOV.mapped["table:csm_log"] === "DR-09");

  const { window, doc, W, root } = setup({ signedIn: true });
  // The board is gone (go-live note, item 13), so a college outside the open list is reached through All institutions.
  const pick = (k) => { W._state.view = "all"; W._state.sel = null; W.paint(); clickEl(window, root.querySelector('.row[data-sel="' + k + '"]')); };
  pick(OTHER);
  const form = () => root.querySelector("form[data-logform]");
  const fld = (n) => form().elements.namedItem(n);
  check("7d: a reviewer's record carries History with the Log form, its words saying no student detail",
    !!form() && /no student detail/.test(fld("body").getAttribute("placeholder")) && /Nothing logged/.test(flat(root)));
  fld("kind").value = "call";
  fld("body").value = "Called the VPAA's office about the coordinator record";
  fld("body").dispatchEvent(new window.Event("input", { bubbles: true }));
  fld("due").value = "2026-11-01";
  form().dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
  const log = W._log();
  check("7e: Save writes one row for the college and activity, stamped by the reviewer", log.length === 1 &&
    log[0].college === OTHER && log[0].kind === "call" && log[0].activity === "funding" && log[0].by_email === "co@cccco.edu");
  check("7f: the entry shows in History, with its follow-up and a word to close it",
    /Called the VPAA's office/.test(flat(root)) && !!root.querySelector("[data-logdone]") && /Follow up Nov 1/.test(flat(root)));
  const snapRow = W._snapshot().rows.find((r) => r.key === OTHER);
  check("7g: a follow-up due puts the college in the open queue, its age reading Follow-up due, its next step the note",
    !!root.querySelector('.queue .row[data-sel="' + OTHER + '"]') && /Follow-up due Nov 1/.test(flat(root.querySelector('.queue .row[data-sel="' + OTHER + '"]'))) &&
    /^Follow up: Called the VPAA's office/.test(W._nextStep(snapRow)));
  clickEl(window, root.querySelector("[data-logdone]"));
  check("7h: Mark the follow-up done closes it, stamped, and the college leaves Follow up",
    !!W._log()[0].done_at && W._log()[0].done_by === "co@cccco.edu" && !W._dueOf(snapRow));
  window.confirm = () => true;
  clickEl(window, root.querySelector("[data-logdel]"));
  check("7i: Delete removes the entry", W._log().length === 0);

  // a decision writes its own entry
  W._state.sel = COLLEGE; W.paint();
  Array.from(root.querySelectorAll(".review input[data-check]")).forEach((b) => { b.checked = true; b.dispatchEvent(new window.Event("change", { bubbles: true })); });
  clickEl(window, root.querySelector('[data-verdict="part"] [data-act="accept"]'));
  await tick();
  check("7j: Accept logs itself: the email opened to copy, never sent", W._log().some((x) => x.college === COLLEGE && x.kind === "email" &&
    /Accepted the participation confirmation; the acceptance email opened to copy\./.test(x.body)));

  const anon = setup({ signedIn: false });
  check("7k: a reader who is not signed in sees no History and no form", !anon.root.querySelector("form[data-logform]") && !/History/.test(flat(anon.root)));
}

// ── 8. the contacts on file, the popups, the email (asks 4, 7, 8, 11, 12, 13) ─────────────────────────────────
{
  const { window, doc, W, root } = setup({ signedIn: true });
  W._setContacts({
    dir: [{ college: "Pasadena City College", cpl_coordinator: "Rivera, Ana", cpl_coordinator_email: "ana@pasadena.edu",
      primary_contact: "Bo Chen", primary_contact_email: "bo@pasadena.edu", vpaa: "Val Price", vpaa_email: "val@pasadena.edu",
      ceo: "", ceo_email: "", landing_page_url: "https://cpldashboardcccco.azurewebsites.net/PCC" },
      { college: "Some Other College", cpl_coordinator: "X", cpl_coordinator_email: "x@other.edu" }],
    landing: [{ college: "Pasadena City College", contact_title: "CPL Counselor", contact_name: "Dee Lu", contact_email: "dee@pasadena.edu",
      map_users: [{ role: "Ambassador" }] }],
    users: [{ college: "Pasadena City College", first_name: "Dee", last_name: "Lu", email: "dee@pasadena.edu", role_name: "Ambassador" },
      { college: "Pasadena City College", first_name: "Ivy", last_name: "Init", email: "ivy@pasadena.edu", role_name: "Initiator" }] });
  const c = W._contactsOf(OTHER);
  check("8a: a college's three sources match by name (Pasadena to Pasadena City College), another college's rows stay out",
    c.dir.length === 1 && c.land.length === 1 && c.users.length === 2 && !c.people.some((p) => /other\.edu/.test(p.email)));
  const mm = W._mismatches(OTHER);
  check("8b: the mismatches say what disagrees: the coordinator missing from the landing page, the primary contact not a MAP user",
    mm.some((x) => /CPL Coordinator in MAP's directory \(Rivera, Ana\) is not on the landing page/.test(x)) &&
    mm.some((x) => /primary CPL contact \(Bo Chen\) is not an active MAP user/.test(x)));
  // Sam, 2026-11-10: "links still opening to new tabs instead of sidebars". The two pop-ups are now the People panel.
  W._state.sel = OTHER; W.paint();
  clickEl(window, root.querySelector('#cw-record .decide [data-side="people"]'));
  const ppl = () => root.querySelector('#cw-side [data-sidepart="people"]');
  check("8c: People holds the contacts on file in the panel: what differs, then the directory's fields, the landing page's people and MAP users by role behind one fold",
    !ppl().hidden && !doc.getElementById("cw-dlg-host") && !root.querySelector("[data-pop]") &&
    /is not on the landing page/.test(flat(ppl().querySelector(".diff"))) && !!ppl().querySelector("details.onfile summary") &&
    /CPL Coordinator\s*Rivera, Ana, ana@pasadena\.edu/.test(flat(ppl().querySelector("details.onfile"))) &&
    /CEO\s*Not on file/.test(flat(ppl())) && /CPL Counselor: Dee Lu/.test(flat(ppl())) && /Initiator 1/.test(flat(ppl())));
  const rows = () => ppl().querySelectorAll("table.facts tbody tr");
  check("8d: the one people list carries every row with its source, under column headers", rows().length === 6 &&
    Array.prototype.map.call(ppl().querySelectorAll('table.facts thead th[scope="col"]'), flat).join("|") === "Role|Person|Source", String(rows().length));
  // COBIx on PR 3067: the filter repaints the record, and the fold must stay as the reviewer left it.
  const fold = ppl().querySelector("details.onfile"); fold.open = true; fold.dispatchEvent(new window.Event("toggle"));
  const src = ppl().querySelector("[data-psrc]"); src.value = "MAP users"; src.dispatchEvent(new window.Event("change", { bubbles: true }));
  check("8e0: an open Every field on file stays open when the source filter repaints the record", ppl().querySelector("details.onfile").open === true);
  check("8e: the source filter narrows the list in place, and keeps the focus on itself",
    rows().length === 2 && W._state.psrc === "MAP users" && doc.activeElement === root.querySelector("#cw-psrc") && root.querySelector("#cw-psrc").value === "MAP users");
  clickEl(window, root.querySelector('.row[data-sel="' + COLLEGE + '"]') || root.querySelector(".row[data-sel]"));
  check("8f: choosing another college clears the source filter", W._state.psrc === "");
  W._state.sel = OTHER; W._state.side = ""; W.paint();

  const conf = W._mail(OTHER);
  check("8g0a: a confirmed college with every condition met opens on the qualifying email, in any list", conf.tpl === "qualify");
  W._log().push({ id: 902, college: OTHER, activity: "funding", kind: "email", body: "Qualifying email sent: x", created_at: "2026-11-09T12:00:00Z" });
  W._state.mail = {};
  const conf2 = W._mail(OTHER);
  check("8g0: once the qualifying email has gone, its email opens on the follow-up, To its CPL Coordinator", conf2.tpl === "follow" && conf2.to === "ana@pasadena.edu");
  W._log().pop();
  W._state.mail = {};
  W._snapshot().rows.find((r) => r.key === OTHER).part.confirmed = false;
  const m = W._mail(OTHER);
  check("8g: a college not yet confirmed gets the participation request: To the CPL Coordinator (Sam's order), Cc the VPAA",
    m.tpl === "nudge" && m.to === "ana@pasadena.edu" && m.cc === "val@pasadena.edu" && /Dear Ana Rivera,/.test(m.body) && /Participation Confirmation for Pasadena/.test(m.subject));
  W.paint();
  const pick = root.querySelector('input[data-ccpick="ivy@pasadena.edu"]');
  check("8h: Add people to Cc lists the people on file with an address, grouped by source", !!pick &&
    root.querySelectorAll(".ccpick fieldset").length === 3);
  pick.checked = true; pick.dispatchEvent(new window.Event("change", { bubbles: true }));
  check("8i: a tick adds the person to More Cc, and the line says how many", W._mail(OTHER).more.join() === "ivy@pasadena.edu" &&
    root.querySelector("#cw-more").value === "ivy@pasadena.edu" && /1 added/.test(flat(root.querySelector(".ccpick summary"))));
  const subj = root.querySelector("#cw-subj"); subj.value = "A new subject"; subj.dispatchEvent(new window.Event("input", { bubbles: true }));
  const to = root.querySelector("#cw-to"); to.value = "bo@pasadena.edu"; to.dispatchEvent(new window.Event("input", { bubbles: true }));
  check("8j: To and Subject take what the reviewer types", W._mail(OTHER).subject === "A new subject" && W._mail(OTHER).to === "bo@pasadena.edu");
  const find = root.querySelector("#cw-ccfind"); find.value = "initiator"; find.dispatchEvent(new window.Event("input", { bubbles: true }));
  check("8k: the picker's finder narrows the list", Array.from(root.querySelectorAll(".ccopt")).filter((o) => !o.hidden).length === 1);
  let href = null; window.CPL_FUNDING_OPEN_MAIL = (h) => { href = h; };
  clickEl(window, root.querySelector('[data-mailact="draft"]'));
  check("8l: Open a draft opens To, Cc (seeded and added) and Subject, and the log notes it with a follow-up a week out",
    /^mailto:bo%40pasadena\.edu\?subject=A%20new%20subject&cc=val%40pasadena\.edu%2Civy%40pasadena\.edu/.test(href || "") &&
    W._log().some((x) => x.college === OTHER && /^Draft opened: A new subject, to bo@pasadena\.edu with 2 on Cc\.$/.test(x.body) && !!x.follow_up_on));
  const tpl = root.querySelector("#cw-tpl"); tpl.value = "blank"; tpl.dispatchEvent(new window.Event("change", { bubbles: true }));
  check("8m: a new template reseeds the words and keeps the people added to Cc", W._mail(OTHER).tpl === "blank" && W._mail(OTHER).more.join() === "ivy@pasadena.edu");

  const anon = setup({ signedIn: false });
  check("8n: signed out, no contacts word, no email box, and no contact read", !anon.root.querySelector('[data-pop]') && !anon.root.querySelector("#cw-to"));
}

// ── 9. a refused save changes nothing (COBIx on issue 2967, item 2; Sam's go 2026-11-09) ────────────────────
{
  // The real save path: the funding tab's PATCH is refused (an expired session) and the re-read finds no confirmation.
  const { window, T, W, root } = setup({ signedIn: true });
  W._state.sel = COLLEGE; W.paint();
  Array.from(root.querySelectorAll(".review input[data-check]")).forEach((b) => { b.checked = true; b.dispatchEvent(new window.Event("change", { bubbles: true })); });
  const before = W._log().length, sent = [];
  window.CPL_FUNDING_NO_REMOTE = false;
  window.fetch = function (url, init) {
    sent.push({ url: String(url), method: (init && init.method) || "GET" });
    if (init && init.method && init.method !== "GET") return Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({}) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
  };
  clickEl(window, root.querySelector('[data-verdict="part"] [data-act="accept"]'));
  check("9a: while the save runs, the status says it is saving and nothing is logged yet", /Saving the acceptance/.test(flat(root.querySelector(".status"))) && W._log().length === before);
  await tick(); await tick(); await tick();
  check("9b: the save went to the participation table as a PATCH", sent.some((x) => x.method === "PATCH" && /cpl_funding_participation/.test(x.url)));
  check("9c: a 401 on the save logs nothing and opens no acceptance email", W._log().length === before && !window.document.getElementById("cplfund-maildlg"));
  check("9d: the status says plainly that nothing was saved", /Not saved: the participation confirmation from .+ is unchanged\./.test(flat(root.querySelector(".status"))));
}
{
  // Deny, answered as refused by the funding tab: no entry and no "removed".
  const { window, T, W, root } = setup({ signedIn: true });
  W._state.sel = COLLEGE; W.paint();
  const before = W._log().length;
  T.csm.act = function () { return Promise.resolve({ ok: false }); };
  window.confirm = () => true;
  clickEl(window, root.querySelector('[data-verdict="part"] [data-act="deny"]'));
  await tick();
  check("9e: a refused Deny logs nothing and never says the request is removed", W._log().length === before &&
    !/removed/.test(flat(root.querySelector(".status"))) && /Not saved/.test(flat(root.querySelector(".status"))));
  T.csm.act = function () { return Promise.resolve({ ok: true }); };
  clickEl(window, root.querySelector('[data-verdict="part"] [data-act="deny"]'));
  await tick();
  check("9f: a Deny that reads back logs once and says so", W._log().length === before + 1 && /Denied: the request is removed\./.test(flat(root.querySelector(".status"))));
}
{
  // The role the reviewer confirmed rides the acceptance's log entry (Sam, 2026-11-10: "I meant for the reviewer to add").
  const { window, T, W, root } = setup({ signedIn: true });
  W._state.sel = COLLEGE; W.paint();
  const role = () => root.querySelector('.review input[data-role="part"]');
  check("9h: the senior administrator check, when the form gave Other, carries a field for the role the reviewer confirmed",
    !!role() && /Their role, as you confirmed it/.test(flat(role().closest("label"))) && role().closest(".req").querySelector("input[data-check]"));
  role().value = "Dean of Instruction"; role().dispatchEvent(new window.Event("input", { bubbles: true }));
  Array.from(root.querySelectorAll(".review input[data-check]")).forEach((b) => { b.checked = true; b.dispatchEvent(new window.Event("change", { bubbles: true })); });
  check("9i: the role survives the repaint a tick causes", role().value === "Dean of Instruction");
  const before = W._log().length;
  T.csm.act = function () { return Promise.resolve({ ok: true }); };
  clickEl(window, root.querySelector('[data-verdict="part"] [data-act="accept"]'));
  await tick(); await tick();
  const last = W._log()[0] || {};
  check("9j: ⭐ Accept logs once, and the entry says the sender's role as checked", W._log().length === before + 1 &&
    W._log().some((x) => /Accepted the participation confirmation.*Sender's role, as checked: Dean of Instruction\./.test(String(x.body || ""))), JSON.stringify(last).slice(0, 200));
}
check("9k: the noncredit attestation's review carries the same field and the same log line (one code path for both kinds)",
  /data-role="' \+ kind \+ '"/.test(SRC) && /\(state\.roles \|\| \{\}\)\[gid\(r\.key, kind\)\]/.test(SRC) &&
  /"Accepted the " \+ what \+ "; the acceptance email opened to copy\." \+ \(role \?/.test(SRC));
check("9g: the funding tab answers Accept and Deny with the re-read, never a bare true",
  /accept: function \(kind, key\) \{[\s\S]*?return Promise\.resolve\(p\)\.then\(function \(\) \{\s*return \{ ok: nc \? ncAttestStanding\(ncAttestOf\(ref\)\) : !!ELIG\.optin\[key\] \};/.test(FUND)
  && /return CSM_ACT\[action\]\(kind, key\);/.test(FUND));

finish();
})();
