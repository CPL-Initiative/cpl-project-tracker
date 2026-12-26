// Hand it over in place (Sam, 2026-11-20, on the locked Commons order mock: "yes, build it!"; cpl_memory
// r-hand-over-in-place-sam-2026-11-20). commons_handover.js: a course's panel opens over College Collections at
// #commons/course/<control number>, a college's in the Collect bar, and a signed-in reviewer drops a file, gives a link
// to try, pastes the data or saves an API procedure.
//
// WHAT THIS GUARDS (each a way the hand-over could mislead a person or leak what it must keep):
//   (1) ⭐ a name with nowhere to act: every still-taught course has an address of its own that opens its panel, and the
//       panel's college link opens that college's own panel at the hand-over;
//   (2) the panel opens in place: Previous and Next step through the courses and the address follows with no page move;
//       Close, Escape and browser Back put the panel away and the list's address back; a return to the tab keeps what a
//       person typed;
//   (3) ⭐ a hand-over with no name on it: signed out, the box offers the sign-in and no drop box, and nothing is sent;
//   (4) ⭐ the page naming the person: a file goes to the private store with the reviewer's own token, then one row
//       through rpc/commons_handover_add, and the page never sends who handed it over (the database stamps it);
//   (5) a file the store does not take, or one over 50 MB, is refused before any request;
//   (6) Try the link: a bad address sends nothing; a good one saves the row, asks the reader to look now, and reads the
//       reader's answer back (reads, or a bot check, in plain words); with the reader not started it says the link
//       waits for the nightly run and why (the function's own reason), never that it was read;
//   (7) pasted data: nothing typed sends nothing; outcomes go one per line; in the panel a save steps to the next
//       course and carries the saved words;
//   (8) the API procedure box: no address sends nothing; Save sends the procedure under the right dataset, and no key
//       field exists anywhere in the box;
//   (9) the public counts read as words on the course's own panel, count only that course, and carry no person;
//  (10) College Data Collection: #collect/outlines-blocked/college/<slug>/handover opens the college's own panel on the
//       hand-over pane, the address round-trips, and each college on the to-do carries the word that opens it;
//  (11) a direct arrival at a course's address opens its panel, and the tab reports that address for a sign-in link;
//  (12) the term reports job names the three terms, a term handed over leaves it, and the same box takes a report under
//       the term-reports dataset;
//  (13) the module's CSS holds no raw hex color;
//  (14) ⭐ a finding with nowhere to go (Sam, 2026-11-20: "they are not in the catalog, but there is no place for me to
//       note that"): every box takes a note; a course's has a box for "not in the current catalog"; nothing written
//       sends nothing; the note goes as its own kind and never names the person; in the panel a save steps on;
//  (15) ⭐ a drop nobody can see landed (Sam, 2026-11-20, after seven term reports: "it doesn't show them all
//       listed"): signed in, the box lists each thing handed over by name; signed out it lists nothing and never
//       asks the table;
//  (16) ⭐ asking again for what a person gave (S693; Sam answered all 12 on 2026-11-20): an answered course leaves the
//       Priority List's count at once (Sam, 2026-11-21: finished items leave right away) and counts as handed over, and
//       its panel still opens at its address and says its outcomes still miss.
//
// Run from repo root: `npm test` (or `node tests/commons_handover.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const HO_SRC = fs.readFileSync("commons_handover.js", "utf8");
const SCRIPTS = [fs.readFileSync("commons_back.js", "utf8"), fs.readFileSync("commons_progress.js", "utf8"), fs.readFileSync("commons_program_records.js", "utf8"), HO_SRC,
  fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8"), fs.readFileSync("commons_data.js", "utf8"), fs.readFileSync("commons.js", "utf8")];
const FILES = {};
["kb/status/commons.json", "kb/status/program-requirements.json", "kb/status/commons_data.json", "kb/reference/industry_credential_skills.json"]
  .forEach((f) => { FILES[f] = JSON.parse(fs.readFileSync(f, "utf8")); });
// The hunt with every still-taught course open: a fixture, so these checks hold whatever a person has answered since
// (S693: Sam answered all 12 on 2026-11-20, which emptied the live to-do). (16) reads the live block's shape.
const LIVE_HUNT = FILES["kb/status/commons_data.json"].blocked_hunt;
FILES["kb/status/commons_data.json"].blocked_hunt = JSON.parse(fs.readFileSync("tests/fixtures/commons_hunt_open.json", "utf8"));
const HUNT = FILES["kb/status/commons_data.json"].blocked_hunt;
const OPEN = HUNT.colleges.filter((c) => c.hunted && !c.filed);
const COURSES = [].concat(...OPEN.map((c) => c.still_taught.map((x) => Object.assign({ college: c.college, slug: c.slug }, x))));
const at = (c) => "#commons/course/" + c.control_number;
const REVIEWER = { email: "reviewer@example.org", access_token: "reviewer-token", refresh_token: "r" };

// A page: the Commons tab, a fetch that answers the committed files and records every other call, and (optionally) a
// signed-in reviewer. `answers` maps a URL fragment to a function (call) -> { status, body }.
function load(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, o = {}, calls = [];
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }, configurable: true });
  const answers = Object.assign({}, opts.answers || {});
  const summary = opts.summary || [];
  let reported = null;
  w.CPL_SESSION = {
    get: () => (opts.signedIn ? REVIEWER : null), isFresh: () => true, ensureFresh: () => Promise.resolve(REVIEWER),
    authHeaders: (extra) => Object.assign({ apikey: "anon-key", Authorization: "Bearer " + (opts.signedIn ? REVIEWER.access_token : "anon-key") }, extra || {}),
    viewAddress: (tab, fn) => { if (tab === "commons") reported = fn; }
  };
  w.fetch = function (url, init) {
    url = String(url);
    if (FILES[url]) return Promise.resolve({ ok: true, status: 200, json: () => {
      const body = JSON.parse(JSON.stringify(FILES[url]));
      if (opts.hunt && url === "kb/status/commons_data.json") body.blocked_hunt = JSON.parse(JSON.stringify(opts.hunt));
      return Promise.resolve(body);
    } });
    const call = { url, method: (init && init.method) || "GET", headers: (init && init.headers) || {}, body: init && init.body };
    if (/supabase\.co/.test(url)) calls.push(call);
    if (/rpc\/commons_handover_summary/.test(url)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(summary.slice()) });
    const hit = Object.keys(answers).filter((k) => url.indexOf(k) >= 0)[0];
    if (hit) { const r = answers[hit](call); return Promise.resolve({ ok: r.status < 300, status: r.status, json: () => Promise.resolve(r.body) }); }
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  w.CPL_HANDOVER.POLL.every = 0;
  return { w, d: w.document, M: w.CPL_COMMONS, H: w.CPL_HANDOVER, calls, address: () => (reported ? reported() : null),
    writes: () => calls.filter((c) => !/commons_handover_summary|commons_handover\?select=id,created_at/.test(c.url) && /commons_handover|storage\/v1|functions\/v1\/handover/.test(c.url)),
    listReads: () => calls.filter((c) => /rest\/v1\/commons_handover\?select=id,created_at/.test(c.url)) };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle(n) { for (let i = 0; i < (n || 30); i++) await tick(); }
function press(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }
function submit(w, form) { form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); }
function choose(w, input, file) { Object.defineProperty(input, "files", { value: [file], configurable: true }); input.dispatchEvent(new w.Event("change", { bubbles: true })); }
const ADDED = { "rpc/commons_handover_add": () => ({ status: 200, body: { id: "11111111-2222-3333-4444-555555555555", status: "waiting" } }) };
const STORED = { "storage/v1/object/commons-handover": () => ({ status: 200, body: { Key: "ok" } }) };
async function open(hash, opts) { const x = load(hash, opts); await x.M.boot(); await settle(); return x; }
/* The tab router's part: the address changes, then the tab it names is told. */
async function go(x, hash) {
  x.w.location.hash = hash; await settle();
  x.w.dispatchEvent(new x.w.CustomEvent("cpl-tab-activated", { detail: { tab: hash.slice(1).split("/")[0] } })); await settle();
}
function shown(x) { const p = x.d.querySelector("#cho-panel"); return p && !p.hasAttribute("hidden") ? p : null; }
/* The Priority List's jobs, from the finished model. */
function jobOf(p, key) { return p.F.jobItems(p.M, p.F.needsModel(p.M), p.M._opts || {}).filter((j) => j.key === key)[0] || null; }

(async function () {
  // ── (2) the panel opens in place ──
  let x = await open("#commons/bar/outlines");
  check("(2) no panel shows before a course is chosen", !!x.d.querySelector("#cmn-over #cmf-cview") && !shown(x));
  x = await open(at(COURSES[0]));
  let panel = shown(x);
  check("(2) a course's address opens the panel beside the lists", panel && panel.getAttribute("role") === "dialog" && !panel.hasAttribute("aria-modal"));
  check("(2) the panel names the course, its college and its M-ID card",
    txt(panel.querySelector("#cho-panel-h")) === COURSES[0].course + ", " + COURSES[0].title && txt(panel).includes(COURSES[0].college) && txt(panel).includes("M-ID card " + HUNT.courses[0].mid_card_at_filing),
    txt(panel.querySelector("#cho-panel-h")));
  check("(2) the focus lands on the panel's heading", x.d.activeElement === panel.querySelector("#cho-panel-h"));
  check("(2) the position reads Course 1 of " + COURSES.length, txt(panel.querySelector("#cho-pos")) === "Course 1 of " + COURSES.length, txt(panel.querySelector("#cho-pos")));
  check("(11) the tab reports the course's address for a sign-in link", x.address() === "commons/course/" + COURSES[0].control_number, String(x.address()));
  const visits = x.w.history.length;
  press(x.w, panel.querySelector("#cho-next")); await settle();
  check("(2) Next steps to the second course and its address, with no page move",
    txt(x.d.querySelector("#cho-panel-h")).indexOf(COURSES[1].course) === 0 && x.w.location.hash === at(COURSES[1]) && x.w.history.length === visits, x.w.location.hash);
  press(x.w, x.d.querySelector("#cho-prev")); press(x.w, x.d.querySelector("#cho-prev")); await settle();
  check("(2) Previous from the first course wraps to the last", txt(x.d.querySelector("#cho-panel-h")).indexOf(COURSES[COURSES.length - 1].course) === 0, txt(x.d.querySelector("#cho-panel-h")));
  press(x.w, x.d.querySelector("#cho-panel-close")); await settle();
  check("(2) Close hides the panel and puts the lists' address back", !shown(x) && x.w.location.hash === "#commons/lists", x.w.location.hash);
  check("(11) after Close the tab reports the lists", x.address() === "commons/lists", String(x.address()));

  // ── (1) every name is a place to act ──
  const wrong = [], strays = [], slugOf = x.w.CPL_COMMONS_DATA.slugOf;
  for (const c of COURSES) {
    await go(x, at(c));
    const p = shown(x), college = p && p.querySelector("a[data-college-panel]");
    if (!p || txt(p.querySelector("#cho-panel-h")) !== c.course + ", " + c.title || x.address() !== at(c).slice(1)) wrong.push(c.course + " at " + x.w.location.hash);
    if (!college || txt(college) !== "open " + c.college || college.getAttribute("href") !== "#collect/outlines-blocked/college/" + slugOf({ name: c.college }) + "/handover") strays.push(c.course + ": " + (college ? college.getAttribute("href") : "no link"));
  }
  check("(1) ⭐ every still-taught course opens at its own control number", COURSES.length === 12 && !wrong.length, wrong.join("; "));
  check("(1) ⭐ each course's panel opens its college's own College Data Collection panel at the hand-over", !strays.length, strays.join("; "));
  check("(1) the other route stays, word for word", txt(shown(x).querySelector(".cho-other")) === "The other route stays open: Send the PDF to COBI in your Grok Bot chat.");
  x.d.dispatchEvent(new x.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); await settle();
  check("(2) Escape closes the panel", !shown(x) && x.w.location.hash === "#commons/lists", x.w.location.hash);
  /* Back is an address change the page did not write. */
  await go(x, at(COURSES[2]));
  const wasOpen = !!shown(x);
  await go(x, "#commons/lists");
  check("(2) ⭐ browser Back from a course's address closes its panel", wasOpen && !shown(x) && x.w.location.hash === "#commons/lists", x.w.location.hash);
  await go(x, at(COURSES[2])); await go(x, "#commons/bar/outlines");
  check("(2) an address that opens the Collect bar closes a course's panel", !shown(x) && !!x.d.querySelector("#cmn-over #cmf-cview") && x.w.location.hash === "#commons/bar/outlines", x.w.location.hash);

  // ── (3) signed out: the sign-in, no drop box, nothing sent ──
  x = await open(at(COURSES[0]));
  panel = x.d.querySelector("#cho-panel");
  check("(3) ⭐ signed out, the box offers the sign-in and no drop box",
    panel.querySelector(".cho-signin") && !panel.querySelector(".cho-drop") && !panel.querySelector("input[type=file]") && !panel.querySelector("form"), txt(panel.querySelector(".cho-box")));
  check("(3) it says the name goes on the hand-over", /Sign in as a reviewer/.test(txt(panel)) && /Your name goes on what you hand over/.test(txt(panel)));
  check("(3) ⭐ signed out, nothing is written", x.writes().length === 0, JSON.stringify(x.writes().map((c) => c.url)));

  // ── (4) a file: the private store with the reviewer's own token, then one row; never the person's name ──
  x = await open(at(COURSES[0]), { signedIn: true, answers: Object.assign({}, ADDED, STORED) });
  panel = x.d.querySelector("#cho-panel");
  const fileInput = panel.querySelector(".cho-drop input[type=file]");
  check("(4) signed in, the box shows the drop box, the link, the pasted data and the note", !!fileInput && !!panel.querySelector(".cho-drop label[for='" + fileInput.id + "']") && panel.querySelectorAll("form").length === 3 && !!panel.querySelector(".cho-paste") && !!panel.querySelector(".cho-note"));
  choose(x.w, fileInput, new x.w.File(["%PDF-1.4 outline"], "HLTH 167 outline (final).pdf", { type: "application/pdf" }));
  await settle();
  let up = x.writes().filter((c) => /storage\/v1\/object\/commons-handover\//.test(c.url))[0];
  let addCall = x.writes().filter((c) => /rpc\/commons_handover_add/.test(c.url))[0];
  check("(4) ⭐ the file goes to the private store, under a dated folder and a safe name",
    up && /commons-handover\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\/HLTH-167-outline-final-\.pdf$/.test(up.url) && up.method === "POST", up && up.url);
  check("(4) ⭐ the upload carries the reviewer's own token and the file's type",
    up && up.headers.Authorization === "Bearer reviewer-token" && up.headers["Content-Type"] === "application/pdf" && up.headers["x-upsert"] === "false", up && JSON.stringify(up.headers));
  const sent = addCall ? JSON.parse(addCall.body).p : {};
  check("(4) one row follows through rpc/commons_handover_add, naming the file and the course",
    addCall && sent.kind === "file" && sent.dataset === "course_outlines" && sent.subject_kind === "course" && sent.college === COURSES[0].college && sent.course_code === COURSES[0].course
      && sent.control_number === COURSES[0].control_number && up.url.endsWith(sent.file_path) && sent.file_name === "HLTH 167 outline (final).pdf" && sent.file_type === "application/pdf",
    JSON.stringify(sent));
  check("(4) ⭐ the page never sends who handed it over", addCall && !/handed_by|reviewer@example\.org/.test(addCall.body), addCall && addCall.body);
  check("(4) the row follows the upload, never the other way", x.writes().indexOf(up) < x.writes().indexOf(addCall));
  check("(4) the box says where the file went and what happens next",
    /Sent: HLTH 167 outline \(final\)\.pdf\. It is in the private store under your name\. Our reader opens it at its next run/.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));
  check("(4) the message is a live status", panel.querySelector(".cho-msg").getAttribute("role") === "status" && panel.querySelector(".cho-msg").getAttribute("aria-live") === "polite");

  // a dropped file takes the same path
  let before = x.writes().length;
  const dropEv = new x.w.Event("drop", { bubbles: true, cancelable: true });
  dropEv.dataTransfer = { files: [new x.w.File(["<html>outline</html>"], "outline.html", { type: "text/html" })] };
  panel.querySelector(".cho-drop").dispatchEvent(dropEv); await settle();
  check("(4) a dropped file is sent the same way", x.writes().length === before + 2 && /\/outline\.html$/.test(x.writes()[before].url), x.writes().slice(before).map((c) => c.url).join(" "));

  // ── (5) refused before any request ──
  before = x.writes().length;
  choose(x.w, fileInput, new x.w.File(["MZ"], "setup.exe", { type: "application/x-msdownload" })); await settle();
  check("(5) a file the store does not take is refused before any request", x.writes().length === before && /The store takes a PDF/.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));
  const big = new x.w.File(["x"], "packet.pdf", { type: "application/pdf" });
  Object.defineProperty(big, "size", { value: 52428801 });
  choose(x.w, fileInput, big); await settle();
  check("(5) a file over 50 MB is refused before any request, with the way through", x.writes().length === before && /larger than 50 MB\. Give a link to it instead/.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));

  // ── (6) Try the link ──
  const linkForm = panel.querySelectorAll("form")[0], linkInput = linkForm.querySelector("input[type=url]");
  check("(6) the link field has a label and the Try the link word", !!panel.querySelector("label[for='" + linkInput.id + "']") && txt(linkForm.querySelector("button[type=submit]")) === "Try the link");
  linkInput.value = "not a link"; submit(x.w, linkForm); await settle();
  check("(6) a bad address sends nothing", x.writes().length === before && /full web address that starts with https/.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));

  // the reader is reachable: saved, asked to look now, answer read back
  x = await open(at(COURSES[0]), { signedIn: true, answers: Object.assign({}, ADDED, {
    "functions/v1/handover-try-link": () => ({ status: 200, body: { ok: true, queued: true } }),
    "rest/v1/commons_handover?id=eq.": () => ({ status: 200, body: [{ id: "11111111-2222-3333-4444-555555555555", kind: "link", status: "reads", status_note: null, found: { outcomes: 4, objectives: 7 } }] })
  }) });
  panel = x.d.querySelector("#cho-panel");
  let lf = panel.querySelectorAll("form")[0];
  lf.querySelector("input[type=url]").value = "https://outlines.example.edu/hlth167"; submit(x.w, lf); await settle(60);
  let w0 = x.writes();
  const linkAdd = w0.filter((c) => /rpc\/commons_handover_add/.test(c.url))[0], tried = w0.filter((c) => /handover-try-link/.test(c.url))[0];
  check("(6) a good address saves one link row", linkAdd && JSON.parse(linkAdd.body).p.kind === "link" && JSON.parse(linkAdd.body).p.link_url === "https://outlines.example.edu/hlth167", linkAdd && linkAdd.body);
  check("(6) then asks the reader to look at that row now, as the reviewer",
    tried && JSON.parse(tried.body).id === "11111111-2222-3333-4444-555555555555" && tried.headers.Authorization === "Bearer reviewer-token" && w0.indexOf(linkAdd) < w0.indexOf(tried), tried && tried.body);
  check("(6) ⭐ the reader's answer is read back in plain words",
    /Our reader read this address with no challenge\. It found 4 outcomes and 7 objectives on the page\./.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));

  // a bot check
  x = await open(at(COURSES[0]), { signedIn: true, answers: Object.assign({}, ADDED, {
    "functions/v1/handover-try-link": () => ({ status: 200, body: { ok: true, queued: true } }),
    "rest/v1/commons_handover?id=eq.": () => ({ status: 200, body: [{ id: "x", kind: "link", status: "bot_check", status_note: null, found: {} }] })
  }) });
  panel = x.d.querySelector("#cho-panel"); lf = panel.querySelectorAll("form")[0];
  lf.querySelector("input[type=url]").value = "https://blocked.example.edu/outlines"; submit(x.w, lf); await settle(60);
  check("(6) a bot check reads as one: the reader stopped, and a file is the way through",
    /answered our reader with a bot check, so the reader stopped\..*A file dropped here is the way through\./.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));

  // the reader is unreachable (the function answers 503): the link waits for the nightly run
  x = await open(at(COURSES[0]), { signedIn: true, answers: Object.assign({}, ADDED, { "functions/v1/handover-try-link": () => ({ status: 503, body: { ok: false, reason: "not_configured" } }) }) });
  panel = x.d.querySelector("#cho-panel"); lf = panel.querySelectorAll("form")[0];
  lf.querySelector("input[type=url]").value = "https://outlines.example.edu/hlth167"; submit(x.w, lf); await settle(60);
  check("(6) ⭐ with the reader not started the link waits for the nightly run, the page says why, and nothing says it was read",
    /Saved under your name\. The reader was not started now: the service that starts it has no GitHub token set \(not_configured\)\. Ask whoever keeps the project's Edge Function secrets to set HANDOVER_DISPATCH_TOKEN\. Our reader tries this address at its nightly run/.test(txt(panel.querySelector(".cho-msg"))) && !/with no challenge/.test(txt(panel.querySelector(".cho-msg")))
      && !x.writes().some((c) => /rest\/v1\/commons_handover\?id=/.test(c.url)), txt(panel.querySelector(".cho-msg")));

  // ── (7) pasted data ──
  const pasteForm = panel.querySelector(".cho-paste form");
  before = x.writes().length;
  submit(x.w, pasteForm); await settle();
  check("(7) nothing typed sends nothing", x.writes().length === before && /Paste a description, hours or outcomes first/.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));
  check("(7) every pasted field has a label", Array.from(pasteForm.querySelectorAll("textarea, input")).every((f) => !!pasteForm.querySelector("label[for='" + f.id + "']")));
  const areas = pasteForm.querySelectorAll("textarea");
  areas[1].value = "Identify the changes of normal aging.\n\n  Practice three memory strategies.  \n";
  pasteForm.querySelector("input[type=url]").value = "https://catalog.example.edu/hlth/";
  submit(x.w, pasteForm); await settle();
  const pasteCall = x.writes().slice(before).filter((c) => /rpc\/commons_handover_add/.test(c.url))[0];
  const pasted = pasteCall ? JSON.parse(pasteCall.body).p : {};
  check("(7) outcomes go one per line, trimmed, with where they were found",
    pasted.kind === "paste" && JSON.stringify(pasted.pasted.slos) === JSON.stringify(["Identify the changes of normal aging.", "Practice three memory strategies."])
      && pasted.pasted.source_url === "https://catalog.example.edu/hlth/" && !("description" in pasted.pasted), JSON.stringify(pasted));
  panel = x.d.querySelector("#cho-panel");
  check("(7) in the panel a save steps to the next course and carries the saved words",
    txt(panel.querySelector("#cho-panel-h")).indexOf(COURSES[1].course) === 0 && /Saved HLTH 167 under your name\. A person's entry wins over a later machine read\./.test(txt(panel.querySelector("[data-carried]"))),
    txt(panel.querySelector("#cho-panel-h")) + " | " + txt(panel.querySelector("[data-carried]")));

  // ── (14) a note (Sam, 2026-11-20: "they are not in the catalog, but there is no place for me to note that") ──
  x = await open(at(COURSES[0]), { signedIn: true, answers: Object.assign({}, ADDED, { "functions/v1/handover-try-link": () => ({ status: 503, body: { ok: false, reason: "token_refused", status: 401 } }) }) });
  panel = x.d.querySelector("#cho-panel"); lf = panel.querySelectorAll("form")[0];
  lf.querySelector("input[type=url]").value = "https://outlines.example.edu/hlth167"; submit(x.w, lf); await settle(60);
  check("(6) a token GitHub refused is named as that, with who renews it",
    /Saved under your name\. The reader was not started now: GitHub refused the service's token \(token_refused\).*renew HANDOVER_DISPATCH_TOKEN\. Our reader tries this address at its nightly run/.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));
  let noteBox = panel.querySelector("details.cho-note"), noteForm = noteBox && noteBox.querySelector("form"), gone = noteForm && noteForm.querySelector("input[type=checkbox]");
  check("(14) ⭐ a course's box has a place to leave a note, with a box for not in the catalog",
    !!noteForm && /^Or leave a note/.test(txt(noteBox.querySelector("summary"))) && !!gone && txt(noteForm.querySelector("label[for='" + gone.id + "']")) === "This course is not in the current catalog",
    noteBox ? txt(noteBox) : "no note box");
  check("(14) every note field has a label", Array.from(noteForm.querySelectorAll("textarea, input")).every((f) => !!noteForm.querySelector("label[for='" + f.id + "']")));
  before = x.writes().length;
  submit(x.w, noteForm); await settle();
  check("(14) nothing written and no box checked sends nothing", x.writes().length === before && /Write the note first, or check the box\./.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));
  noteForm.querySelector("textarea").value = "Looked in chapter 7."; noteForm.querySelector("input[type=url]").value = "chapter 7 of the catalog";
  await go(x, "#exhibits"); await go(x, at(COURSES[0]));
  check("(2) ⭐ a return to the tab keeps the open course and what a person typed", shown(x) === panel && panel.contains(noteForm) && noteForm.querySelector("textarea").value === "Looked in chapter 7.",
    panel.contains(noteForm) ? noteForm.querySelector("textarea").value : "drawn again");
  submit(x.w, noteForm); await settle();
  check("(14) a place that is no web address sends nothing", x.writes().length === before && /Give the place you looked as a full web address, or leave it empty\./.test(txt(panel.querySelector(".cho-msg"))), txt(panel.querySelector(".cho-msg")));
  noteForm.querySelector("textarea").value = "  Not printed in chapter 7 of the 2026-2027 catalog.  ";
  noteForm.querySelector("input[type=url]").value = "https://www.example.edu/catalog/chapter_7.pdf"; gone.checked = true;
  submit(x.w, noteForm); await settle();
  let noteCall = x.writes().slice(before).filter((c) => /rpc\/commons_handover_add/.test(c.url))[0], noted = noteCall ? JSON.parse(noteCall.body).p : {};
  check("(14) ⭐ the note goes as its own kind with the box, the words and the place, and never names the person",
    noted.kind === "note" && JSON.stringify(noted.note) === JSON.stringify({ text: "Not printed in chapter 7 of the 2026-2027 catalog.", not_in_catalog: true, source_url: "https://www.example.edu/catalog/chapter_7.pdf" })
      && noted.course_code === COURSES[0].course && noted.control_number === COURSES[0].control_number && noted.subject_kind === "course"
      && !("pasted" in noted) && !("link_url" in noted) && !/handed_by|reviewer@/.test(noteCall.body), JSON.stringify(noted));
  check("(14) a note starts no reader", !x.writes().slice(before).some((c) => /handover-try-link/.test(c.url)));
  panel = x.d.querySelector("#cho-panel");
  check("(14) in the panel a saved note steps to the next course and carries the saved words",
    txt(panel.querySelector("#cho-panel-h")).indexOf(COURSES[1].course) === 0 && new RegExp("Saved your note on " + COURSES[0].course + " under your name\\. A session reads it and answers here\\.").test(txt(panel.querySelector("[data-carried]"))),
    txt(panel.querySelector("#cho-panel-h")) + " | " + txt(panel.querySelector("[data-carried]")));
  noteForm = panel.querySelector("details.cho-note form"); before = x.writes().length;
  noteForm.querySelector("input[type=checkbox]").checked = true;
  submit(x.w, noteForm); await settle();
  noteCall = x.writes().slice(before).filter((c) => /rpc\/commons_handover_add/.test(c.url))[0]; noted = noteCall ? JSON.parse(noteCall.body).p : {};
  check("(14) the box alone is a note", noted.kind === "note" && JSON.stringify(noted.note) === '{"not_in_catalog":true}' && noted.course_code === COURSES[1].course, JSON.stringify(noted));
  const ohloneBox = x.H.box({ subject_kind: "college", dataset: "course_outlines", college: "Ohlone College" }, {});
  check("(14) a college's box takes a note and has no catalog box",
    !!ohloneBox.querySelector("details.cho-note form textarea") && !ohloneBox.querySelector("details.cho-note input[type=checkbox]") && txt(ohloneBox.querySelector("details.cho-note summary")) === "Or leave a note",
    txt(ohloneBox.querySelector("details.cho-note")));
  const datasetBox = x.H.box({ subject_kind: "dataset", dataset: "term_reports" }, {});
  check("(14) a statewide dataset's box takes a note too", !!datasetBox.querySelector("details.cho-note form textarea") && !datasetBox.querySelector("details.cho-note input[type=checkbox]"));
  check("(14) a note reads as words in the public counts",
    x.H.standing([{ dataset: "course_outlines", subject_kind: "course", college: "Ohlone College", course_code: "BRDC 127A", kind: "note", status: "waiting", n: 1 },
      { dataset: "course_outlines", subject_kind: "course", college: "Ohlone College", course_code: "BRDC 127A", kind: "note", status: "filed", n: 2 }],
      { subject_kind: "course", college: "Ohlone College", course_code: "BRDC 127A" }).join("; ") === "1 note to be read; 2 notes filed");
  x = await open(at(COURSES[0]));
  check("(14) signed out, no note can be written", !x.d.querySelector("#cho-panel details.cho-note") && /or to leave a note/.test(txt(x.d.querySelector("#cho-panel .cho-signin"))));

  // ── (15) what was handed over, each one named (Sam, 2026-11-20: "it doesn't show them all listed") ──
  const DROPPED = [
    { id: "a", created_at: "2026-11-20T20:04:15Z", kind: "file", course_code: null, file_name: "CourseDetails.csv", file_bytes: 16651659, link_url: null, note: null, status: "waiting", status_note: null, found: null },
    { id: "b", created_at: "2026-11-20T20:04:04Z", kind: "file", course_code: null, file_name: "CourseDetails (1).csv", file_bytes: 5622190, link_url: null, note: null, status: "reads", status_note: null, found: { rows: 41250, columns: ["College"] } },
    { id: "c", created_at: "2026-11-20T20:03:56Z", kind: "file", course_code: null, file_name: "CourseDetails (2).csv", file_bytes: 49043264, link_url: null, note: null, status: "could_not_read", status_note: "The CSV holds no rows.", found: null },
    { id: "d", created_at: "2026-11-20T20:03:00Z", kind: "note", course_code: null, file_name: null, file_bytes: null, link_url: null, note: { text: "Spring 2026 posts in March." }, status: "waiting", status_note: null, found: null }
  ];
  x = load("#commons", { signedIn: true, answers: Object.assign({}, ADDED, { "rest/v1/commons_handover?select=id,created_at": () => ({ status: 200, body: DROPPED }) }) });
  await x.M.boot(); await settle();
  const listBox = x.H.box({ subject_kind: "dataset", dataset: "term_reports" }, {});
  x.d.body.appendChild(listBox); await settle();
  const listedRows = Array.from(listBox.querySelectorAll("[data-listed] li")).map((li) => txt(li.querySelector(".cho-k")) + " | " + txt(li.querySelector(".cho-v")).replace(/^[^:]+:\d\d [AP]M: /, ""));
  check("(15) ⭐ a reviewer sees each thing handed over, by name and size, so seven drops read as seven",
    listedRows.length === 4 && listedRows[0] === "CourseDetails.csv, 15.9 MB | to be opened by our reader" && listedRows[1] === "CourseDetails (1).csv, 5.4 MB | read by our reader, 41,250 rows"
      && listedRows[2] === "CourseDetails (2).csv, 46.8 MB | our reader could not read. The CSV holds no rows." && listedRows[3] === "Note: Spring 2026 posts in March. | to be read",
    JSON.stringify(listedRows));
  check("(15) the list has a heading that counts it, and the list is named by it",
    txt(listBox.querySelector(".cho-listed-h")) === "Handed over here: 4" && listBox.querySelector("[data-listed] ul").getAttribute("aria-labelledby") === listBox.querySelector(".cho-listed-h").id);
  const listCall = x.listReads().slice(-1)[0];
  check("(15) the read asks for this dataset alone, under the reviewer's own token, and never for who handed it over",
    !!listCall && /dataset=eq\.term_reports/.test(listCall.url) && /subject_kind=eq\.dataset/.test(listCall.url) && !/handed_by/.test(listCall.url)
      && listCall.headers.Authorization === "Bearer " + REVIEWER.access_token, listCall && listCall.url);
  const courseBox = x.H.box({ subject_kind: "course", dataset: "course_outlines", college: "Ohlone College", course_code: "BRDC 127A" }, {});
  x.d.body.appendChild(courseBox); await settle();
  check("(15) a course's list asks for that college and course", /college=eq\.Ohlone%20College/.test(x.listReads().slice(-1)[0].url) && /course_code=eq\.BRDC%20127A/.test(x.listReads().slice(-1)[0].url), x.listReads().slice(-1)[0].url);
  check("(15) a note that says not in the catalog reads as that",
    x.H.listedPair({ kind: "note", created_at: "2026-11-20T20:00:00Z", status: "filed", note: { not_in_catalog: true, text: "Chapter 7 skips 127." } }, { subject_kind: "course" })[0] === "Note: not in the current catalog. Chapter 7 skips 127.");
  x = load("#commons", { answers: { "rest/v1/commons_handover?select=id,created_at": () => ({ status: 200, body: DROPPED }) } });
  await x.M.boot(); await settle();
  const outBox = x.H.box({ subject_kind: "dataset", dataset: "term_reports" }, {});
  x.d.body.appendChild(outBox); await settle();
  check("(15) ⭐ signed out, nothing is listed and the table is never asked", !outBox.querySelector("[data-listed]") && x.listReads().length === 0, String(x.listReads().length));
  x = load("#commons", { signedIn: true, answers: Object.assign({}, ADDED) });
  await x.M.boot(); await settle();
  const emptyBox = x.H.box({ subject_kind: "dataset", dataset: "term_reports" }, {});
  x.d.body.appendChild(emptyBox); await settle();
  check("(15) with nothing handed over, or a read that fails, no list shows", emptyBox.querySelector("[data-listed]").hasAttribute("hidden"));

  // ── (16) a course a person answered is off the to-do and keeps its panel (S693) ──
  const ANS = JSON.parse(JSON.stringify(HUNT));
  const aNoce = ANS.colleges.find((c) => c.slug === "north_orange_continuing_education"), aOhl = ANS.colleges.find((c) => c.slug === "ohlone");
  const pastedCourse = aNoce.still_taught.shift();
  aNoce.answered = [Object.assign({}, pastedCourse, { what: "Catalog description and units or hours filed", how: "paste", by: "A Person", on: "2026-11-20" })];
  aOhl.answered = aOhl.still_taught.map((c) => Object.assign({}, c, { what: "Noted as not in the 2026-2027 catalog", how: "note", by: "A Person", on: "2026-11-20" }));
  aOhl.still_taught = []; aOhl.hunted = false;
  ANS.open = 3; ANS.still_taught_open = 7; ANS.still_taught_answered = 5;
  const answeredFile = Object.assign({}, FILES["kb/status/commons_data.json"], { blocked_hunt: ANS });
  let p = await B.loadPage({ files: { "kb/status/commons_data.json": answeredFile } });
  let wait = p.F.needsModel(p.M).outline, job = jobOf(p, "hunt");
  check("(16) ⭐ the Priority List counts only the courses still waiting", wait.courses === 7 && wait.colleges.length === 3 && job && job.n === 7 && job.metric === "7 courses at 3 colleges",
    JSON.stringify([wait.courses, wait.colleges.length, job && job.metric]));
  const left = (slug) => wait.colleges.filter((c) => c.slug === slug).map((c) => c.still_taught.map((k) => k.course).join(", ")).join("; ");
  check("(16) a college with one course answered keeps only the other, and one with none left leaves",
    left("north_orange_continuing_education") === aNoce.still_taught[0].course && left("ohlone") === "", left("north_orange_continuing_education") + " | " + left("ohlone"));
  /* Sam, 2026-11-21 (item 2): an item he finished leaves the list at once and counts as handed over. */
  check("(16) ⭐ the answered courses count as handed over", wait.handed === 5, String(wait.handed));
  x = await open(at(pastedCourse), { signedIn: true, hunt: ANS, answers: Object.assign({}, ADDED) });
  check("(16) an answered course still opens its own panel at its address", !!shown(x) && txt(x.d.querySelector("#cho-panel-h")).indexOf(pastedCourse.course) === 0, x.w.location.hash);
  panel = x.d.querySelector("#cho-panel");
  check("(16) ⭐ an answered course's panel says it is answered and when (never by whom), and that its outcomes are still missing",
    txt(panel.querySelector(".cho-eyebrow")) === "Answered by a person" && /Answered ?Catalog description and units or hours filed \(Nov 20, 2026\)\. It is off the to-do\./.test(txt(panel.querySelector("#cho-have-wrap"))) && !/A Person/.test(txt(panel.querySelector("#cho-have-wrap")))
      && /Outcomes ?Still missing\..*An outline dropped here adds them\./.test(txt(panel.querySelector("#cho-have-wrap"))) && !/Nothing is needed from you/.test(txt(panel.querySelector("#cho-have-wrap"))),
    txt(panel.querySelector("#cho-have-wrap")));
  check("(16) the answered course's panel still takes a hand-over, and the panel steps through all 12 courses",
    !!panel.querySelector(".cho-drop") && !!panel.querySelector("details.cho-note") && /^Course \d+ of 12$/.test(txt(panel.querySelector("#cho-pos"))), txt(panel.querySelector("#cho-pos")));
  await go(x, at(aOhl.answered[0]));
  panel = x.d.querySelector("#cho-panel");
  check("(16) a course answered with a note says no data is filed for it",
    /Answered ?Noted as not in the 2026-2027 catalog \(Nov 20, 2026\)/.test(txt(panel.querySelector("#cho-have-wrap"))) && /Description and hours ?None is filed: the course was noted, with no data\./.test(txt(panel.querySelector("#cho-have-wrap"))),
    txt(panel.querySelector("#cho-have-wrap")));
  // the committed block, whatever it holds today: only open courses wait, and the answered ones count as handed over
  p = await B.loadPage({});
  wait = p.F.needsModel(p.M).outline; job = jobOf(p, "hunt");
  const liveAnswered = [].concat(...LIVE_HUNT.colleges.map((c) => (c.answered || []).map((a) => a.control_number)));
  const liveOpen = [].concat(...LIVE_HUNT.colleges.filter((c) => c.hunted && !c.filed).map((c) => (c.still_taught || []).map((a) => a.control_number)));
  const waiting = [].concat(...wait.colleges.map((c) => c.still_taught.map((a) => a.control_number)));
  check("(16) the committed hunt: every open course waits, no answered course does, and the answered are counted",
    JSON.stringify(waiting) === JSON.stringify(liveOpen) && wait.handed === liveAnswered.length && (job ? job.n : 0) === liveOpen.length,
    JSON.stringify({ answered: liveAnswered.length, handed: wait.handed, open: liveOpen.length, waiting: waiting.length, job: job && job.n }));

  // ── (9) the public counts as words ──
  const SUMMARY = [
    { dataset: "course_outlines", subject_kind: "course", college: OPEN[0].college, course_code: OPEN[0].still_taught[0].course, kind: "file", status: "waiting", n: 1, newest: "2026-11-20" },
    { dataset: "course_outlines", subject_kind: "college", college: OPEN[0].college, course_code: null, kind: "link", status: "reads", n: 2, newest: "2026-11-20" },
    { dataset: "catalog", subject_kind: "college", college: OPEN[1].college, course_code: null, kind: "api", status: "waiting", n: 1, newest: "2026-11-20" },
    { dataset: "term_reports", subject_kind: "dataset", college: null, course_code: null, kind: "file", status: "waiting", n: 1, newest: "2026-11-20" }
  ];
  x = await open(at(COURSES[0]), { signedIn: true, summary: SUMMARY, answers: Object.assign({}, ADDED) });
  const handed = () => Array.from(x.d.querySelectorAll("#cho-have-wrap li")).filter((li) => txt(li.querySelector(".cho-k")) === "Handed over").map((li) => txt(li.querySelector(".cho-v"))).join(" | ");
  check("(9) what was handed over reads as words on its course's panel", handed() === "1 file to be opened by our reader.", handed());
  await go(x, at(COURSES[1]));
  check("(9) a course with nothing handed over says so", handed() === "Nothing yet.", handed());
  check("(9) the counts carry no person", !/@|handed_by/.test(JSON.stringify(x.H._state.summary.rows)));
  check("(9) a course's own line counts only that course",
    x.H.standing(SUMMARY, { subject_kind: "course", college: OPEN[0].college, course_code: OPEN[0].still_taught[0].course }).join("; ") === "1 file to be opened by our reader");

  // ── (12) the term reports ──
  job = jobOf(p, "terms");
  check("(12) the Priority List's term reports job names the three terms", job && job.n === 3 && job.name === "Term reports: Spring 2026, Spring 2025, Fall 2024", job && job.name);
  p.M.handed = [{ dataset: "term_reports", subject_kind: "dataset", college: null, course_code: null, kind: "file", status: "waiting", n: 1, term: "Spring 2026" }];
  job = jobOf(p, "terms");
  check("(12) a term handed over leaves it", job && job.n === 2 && job.name === "Term reports: Spring 2025, Fall 2024", job && job.name);
  check("(12) its hand-overs read as words", x.H.standing(SUMMARY, { subject_kind: "dataset", dataset: "term_reports" }).join("; ") === "1 file to be opened by our reader");
  const termBox = x.H.box({ subject_kind: "dataset", dataset: "term_reports" }, { apis: [{ which: "term_report", dataset: "term_reports" }] });
  check("(12) the same box takes a report under the term-reports dataset, with a Term report API box",
    termBox.getAttribute("data-handover") === "term_reports" && termBox.getAttribute("data-subject") === "dataset" && /Drop a term report here/.test(txt(termBox))
      && /Term report API: none yet/.test(txt(termBox)) && !termBox.querySelector(".cho-paste"), txt(termBox).slice(0, 200));

  // ── (10) College Data Collection: the college's own panel on the hand-over pane ──
  const slug = slugOf({ name: OPEN[0].college });
  x = load("#collect/outlines-blocked/college/" + slug + "/handover", { signedIn: true, summary: SUMMARY, answers: Object.assign({}, ADDED, { "functions/v1/handover-try-link": () => ({ status: 503, body: {} }) }) });
  await x.M.boot(); await settle(60);
  const cdd = x.d.querySelector("#cdd-panel");
  check("(10) ⭐ the address opens the college's own panel on the hand-over pane",
    cdd && !cdd.hasAttribute("hidden") && txt(cdd.querySelector("#cdd-panel-h")) === "Hand over course outlines" && txt(cdd).includes(OPEN[0].college) && !!cdd.querySelector('[data-handover-college="' + OPEN[0].college + '"] .cho-drop'),
    cdd ? txt(cdd).slice(0, 200) : "no panel");
  /* #collect opens the same view in the Commons bottom bar (Sam, 2026-12-04): the address stands as the bar's. */
  check("(10) the address stands as it arrived, in the bar", x.w.location.hash === "#commons/bar/more/outlines-blocked/college/" + slug + "/handover", x.w.location.hash);
  check("(10) the tab reports it for a sign-in link", x.address() === "commons/bar/more/outlines-blocked/college/" + slug + "/handover", String(x.address()));
  check("(10) the pane says what stands and what was handed over", /Handed over/.test(txt(cdd)) && /1 file to be opened by our reader; 2 links read by our reader/.test(txt(cdd)), txt(cdd.querySelector(".cho-have")));
  check("(10) the pane goes back to the college", !!cdd.querySelector("#cdd-pane-back") && txt(cdd.querySelector("#cdd-pane-back")) === "Back to " + OPEN[0].college);
  const todo = x.d.querySelector("#cdd-blocked");
  const words = todo ? Array.from(todo.querySelectorAll('button[data-pane="handover"]')) : [];
  check("(10) each college on the to-do carries the word that opens it", words.length === OPEN.length && words.every((b) => txt(b) === "Hand over its outlines"), words.length + " words for " + OPEN.length + " colleges");

  // ── (8) the API procedure box, on the college's pane ──
  const apiBoxes = Array.from(cdd.querySelectorAll("details.cho-api"));
  check("(8) the college's pane carries a Catalog API box and a Course outline API box",
    apiBoxes.length === 2 && /^Catalog API: none yet$/.test(txt(apiBoxes[0].querySelector("summary"))) && /^Course outline API: none yet$/.test(txt(apiBoxes[1].querySelector("summary"))),
    apiBoxes.map((b) => txt(b.querySelector("summary"))).join(" | "));
  check("(8) ⭐ no field in the box takes a key", !cdd.querySelector("input[type=password]") && !Array.from(cdd.querySelectorAll("label")).some((l) => /\b(key|token|password|secret)\b/i.test(txt(l)))
    && /A key, when one is needed, is kept in the secure store and never typed here\./.test(txt(cdd)));
  before = x.writes().length;
  const cat = apiBoxes[0], saveBtn = Array.from(cat.querySelectorAll("button")).filter((b) => txt(b) === "Save the procedure")[0], testBtn = Array.from(cat.querySelectorAll("button")).filter((b) => txt(b) === "Test the API")[0];
  press(x.w, saveBtn); await settle();
  check("(8) no address sends nothing", x.writes().length === before && /Give the API address first/.test(txt(cdd.querySelector(".cho-msg"))), txt(cdd.querySelector(".cho-msg")));
  cat.querySelector("input[type=url]").value = "https://api.example.edu/v1/courses";
  cat.querySelector("textarea").value = "GET, one page per subject";
  press(x.w, saveBtn); await settle();
  const apiCall = x.writes().slice(before).filter((c) => /rpc\/commons_handover_add/.test(c.url))[0], api = apiCall ? JSON.parse(apiCall.body).p : {};
  check("(8) Save sends the procedure under the catalog dataset, for the college",
    api.kind === "api" && api.dataset === "catalog" && api.subject_kind === "college" && api.college === OPEN[0].college && api.api.which === "catalog"
      && api.api.address === "https://api.example.edu/v1/courses" && api.api.procedure === "GET, one page per subject" && !("test" in api.api), JSON.stringify(api));
  check("(8) the box then reads procedure saved", txt(cat.querySelector("summary")) === "Catalog API: procedure saved", txt(cat.querySelector("summary")));
  check("(8) Test the API is offered beside Save", !!testBtn);

  // ── (11) a direct arrival at a course's address ──
  x = await open(at(COURSES[3]), { signedIn: true });
  panel = shown(x);
  check("(11) ⭐ a direct arrival opens that course's panel, at its place in the order",
    panel && txt(panel.querySelector("#cho-panel-h")).indexOf(COURSES[3].course) === 0 && txt(panel.querySelector("#cho-pos")) === "Course 4 of " + COURSES.length, panel ? txt(panel.querySelector("#cho-panel-h")) : "no panel");
  check("(11) a course's address is College Collections itself, so no way back shows", !x.d.querySelector("#cpl-back-needs"));
  x = await open("#commons/course/NOT-A-COURSE");
  check("(11) an address that names no course reads the courses and opens no panel", !!x.w.CPL_COMMONS_FRONT.CBAR.M && !shown(x));

  // ── (13) the module's CSS ──
  const css = HO_SRC.slice(HO_SRC.indexOf("var CSS = ["), HO_SRC.indexOf("function ensureCss"));
  check("(13) the module's CSS holds no raw hex color", css.length > 500 && !/#[0-9a-fA-F]{3,8}\b/.test(css.replace(/#tab-commons/g, "")), (css.match(/#[0-9a-fA-F]{3,8}\b/g) || []).join(" "));
  check("(13) every dataset the table takes has its words", ["course_outlines", "catalog", "programs", "term_reports", "exhibits", "credit_recommendations", "credentials"].every((k) => x.H.DATASETS[k] && x.H.DATASETS[k].drop && x.H.DATASETS[k].link));

  let failed = 0;
  results.forEach(([name, ok, why]) => { if (!ok) failed++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "\n       " + String(why).slice(0, 500))); });
  console.log("\n" + results.length + " checks, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
