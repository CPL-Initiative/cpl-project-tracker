// Revise a public Library visual from its card, with no session (Sam, 2026-11-05: "Build it").
//
// Guards the three parts that run without a session:
//   A. apply_edits.mjs, the one pure step of the library-revise-draft edge function: an edit
//      names a passage that occurs exactly once, all edits apply or none, and the page's frame
//      (doctype, title, viewport, no new outside script) survives;
//   B. the card: Draft it now shows only on a waiting request for a piece with a Pages copy and
//      something to change, sends the record's id and the name with the caller's credential, and
//      a ready draft from the card offers Open the draft, which reads cpl_library_drafts;
//   C. the edge function and the workflow say what they may and may not do (read with the
//      caller's credential, no publish from the function, the daily-dashboard concurrency group);
//   D. Ask for more changes on a ready draft keeps that draft (Sam, 2026-11-05: "nothing seemed to happen";
//      SkyCartwheel found Start would have dropped Version 3 and drafted from Version 2): the new request
//      names the draft as its base, lists it under earlier, and the function drafts from it.
//   E. Sam's "build fixes 1-3" (2026-11-05): Sierra's budget is counted the same way in cpl-chat, the drafter
//      (sierra_text.mjs) and the card (library.js sierraText), on a real page; the drafter tells the model the
//      budget and stores the count; the card's check says when a draft runs past it and checks target size;
//      a published card draft whose record names a script raises Source behind the page.
//
// Run: node tests/library_revise_draft.test.js
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SRC = fs.readFileSync("library.js", "utf8");
const FN = fs.readFileSync("chatbox/supabase/functions/library-revise-draft/index.ts", "utf8");
const WF = fs.readFileSync(".github/workflows/library-publish.yml", "utf8");
const SQL = fs.readFileSync("kb/migrations/2026-11-05_library_drafts.sql", "utf8");
const PAGES = "https://cpl-initiative.github.io/cpl-project-tracker/library/";

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));

function rec(over) {
  return Object.assign({ id: "11111111-1111-1111-1111-111111111111", slug: "ell-iet-cpl-starting-points", title: "ELL IET CPL Starting Points",
    kind: "visual", occasion: "ELL IET", made_on: "2026-10-23", version: "2", status: "approved", seen_by: "public",
    home: "public_repo", url: PAGES + "ell-iet-cpl-starting-points/", refresh_note: "Change the agenda date to December 9.",
    sources: [], versions: [], public_listed: true,
    regen: { requested_at: "2026-11-05T01:00:00Z", requested_by: "Sam", publish: "show" } }, over || {});
}

function load(rows, onFetch) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/#library/cards", runScripts: "dangerously" });
  const w = dom.window, calls = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.fetch = function (url, init) {
    calls.push({ url: String(url), init: init || {} });
    const o = onFetch && onFetch(String(url), init || {});
    return o || response(200, rows);
  };
  w.URL.createObjectURL = () => "blob:draft";
  const opened = [];
  // The draft opens in a sandboxed frame (COBIx on #3077): the stub records what the new tab is written with.
  w.open = function () {
    const frame = { srcdoc: null };
    const win = { location: null, written: "", close() { win.closed = true; },
      document: { open() {}, close() {}, title: "", write(h) { win.written += h; }, querySelector(q) { return q === "iframe" ? frame : null; } }, frame: frame };
    opened.push(win); return win;
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, calls, opened, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}

(async function () {
  // ── A. the pure step ─────────────────────────────────────────────────────
  const E = await import(path.resolve("chatbox/supabase/functions/library-revise-draft/apply_edits.mjs"));
  const page = '<!doctype html><html><head><title>P</title><meta name="viewport" content="w"></head><body><p>Agenda: November 18.</p><p>Two rows.</p><p>Two rows.</p></body></html>';
  const ok = E.applyEdits(page, [{ old: "Agenda: November 18.", new: "Agenda: December 9." }]);
  check("A: an edit whose passage occurs once applies", ok.html && ok.html.includes("December 9") && !ok.html.includes("November 18"), JSON.stringify(ok));
  check("A: every other byte stays", ok.html === page.replace("Agenda: November 18.", "Agenda: December 9."));
  const twice = E.applyEdits(page, [{ old: "Two rows.", new: "Three rows." }]);
  check("A: a passage that occurs twice is refused", !!twice.error && /2 times/.test(twice.error), JSON.stringify(twice));
  const none = E.applyEdits(page, [{ old: "Agenda: November 18.", new: "Agenda: December 9." }, { old: "Not on the page.", new: "x" }]);
  check("A: all or none: one bad edit stores nothing", !!none.error && !none.html);
  check("A: no edit is no change", !!E.applyEdits(page, []).error);
  check("A: a replacement containing $& is taken literally", E.applyEdits(page, [{ old: "Two rows.</p><p>Two", new: "$& cost $5" }]).html.includes("$& cost $5"));
  check("A: the frame check names a dropped title", E.frameKept(page, page.replace("<title>P</title>", "")).includes("<title>"));
  check("A: the frame check refuses a new outside script",
    E.frameKept(page, page.replace("</body>", '<script src="https://x.example/a.js"></script></body>')).length === 1);
  check("A: a fenced JSON answer still parses", Array.isArray(E.parseAnswer('Here:\n```json\n{"edits":[{"old":"a","new":"b"}],"summary":"s"}\n```').edits));
  check("A: an answer with no edits list is an error", !!E.parseAnswer('{"summary":"x"}').error);

  // ── B. the card ──────────────────────────────────────────────────────────
  {
    const r = rec();
    const m = load([r]);
    await m.M.activate(); await settle();
    check("B: a waiting request on a Pages piece offers Draft it now", !!m.root.querySelector('[data-draftnowform="' + r.id + '"]'), m.root.textContent.slice(0, 400));
    check("B: a SharePoint piece does not", !m.M._canDraftHere(rec({ url: "https://studentrcc.sharepoint.com/x", home: "drive" })));
    check("B: a piece with nothing to change does not", !m.M._canDraftHere(rec({ refresh_note: null })));
    check("B: pasted text alone is enough to draft from", m.M._canDraftHere(rec({ refresh_note: null, sources: [{ title: "Agenda", text: "December 9" }] })));
    check("B: a linked document alone is not (the function names links, it does not open them)",
      !m.M._canDraftHere(rec({ refresh_note: null, sources: [{ title: "Agenda", url: "https://example.org/a" }] })));
  }
  {
    const r = rec();
    let sent = null;
    const m = load([r], function (url, init) {
      if (/library-revise-draft/.test(url)) { sent = { url, init }; return response(200, { draft_id: "d1", summary: "Changed the agenda date.", edits: 1 }); }
      return null;
    });
    await m.M.activate(); await settle();
    const f = m.root.querySelector('[data-draftnowform="' + r.id + '"]');
    f.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    await settle(); await settle();
    const body = sent ? JSON.parse(sent.init.body) : {};
    check("B: Draft it now calls the edge function with the id and the name", body.id === r.id && body.by === "Sam", JSON.stringify(body));
    check("B: with the caller's team phrase", sent && sent.init.headers["x-team-pass"] === "open-sesame");
    check("B: and says what the model changed", /Changed the agenda date/.test(m.root.textContent), m.root.textContent.slice(0, 300));
  }
  {
    const r = rec({ regen: { requested_at: "2026-11-05T01:00:00Z", requested_by: "Sam", publish: "show", ready_at: "2026-11-05T01:02:00Z", draft_id: "d1", draft_url: null } });
    const m = load([r], function (url) { return /cpl_library_drafts/.test(url) ? response(200, [{ html: "<p>draft</p>" }]) : null; });
    await m.M.activate(); await settle();
    const b = m.root.querySelector('[data-draftopen="d1"]');
    check("B: a ready draft from the card offers Open the draft", !!b, m.root.textContent.slice(0, 300));
    check("B: and still Replace the public copy", !!m.root.querySelector('[data-regenokform="' + r.id + '"]'));
    check("B: the card names the draft as Version 3", /Version 3 is ready to review/.test(m.root.textContent));
    b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true }));
    await settle(); await settle();
    const c = m.calls.find((x) => /cpl_library_drafts/.test(x.url));
    check("B: Open the draft reads the one draft behind the team phrase", c && /id=eq\.d1/.test(c.url) && c.init.headers["x-team-pass"] === "open-sesame");
    // S801 (Sam, 2026-12-12, item 4): the draft opens in the section on this page at its own address, never a new tab
    // with no address.
    const frame = m.w.document.getElementById("lib-draftframe");
    check("B: and opens it in the section on this page, at its own address", m.opened.length === 0 && !!frame &&
      m.w.location.hash === "#library/piece/" + r.id + "/draft", m.w.location.hash);
    check("B: ⭐ inside a sandbox with no allow-same-origin, never a blob: URL that runs as this page (COBIx on #3077)",
      !!frame && /^allow-scripts allow-popups/.test(frame.getAttribute("sandbox")) && !/allow-same-origin/.test(frame.getAttribute("sandbox")) &&
      typeof frame.srcdoc === "string" && /<p>draft<\/p>/.test(frame.srcdoc) && !/createObjectURL\(new Blob\(\[rows\[0\]\.html/.test(SRC));
  }

  // ── D. more changes build on the draft ───────────────────────────────────
  {
    const ready = { requested_at: "2026-11-02T21:20:29Z", requested_by: "Sam", publish: "show", ready_at: "2026-11-03T06:21:50Z", draft_id: "d3", draft_url: "https://claude.ai/artifact/x" };
    const r = rec({ refresh_note: "Remove the one org; add the December 9 agenda.", regen: ready });
    let patch = null;
    const m = load([r], function (url, init) {
      if (init.method === "PATCH" && /rest\/v1\/cpl_library\?id=eq\./.test(url)) { patch = JSON.parse(init.body); return response(200, [Object.assign({}, r, patch)]); }
      return null;
    });
    await m.M.activate(); await settle();
    const more = m.root.querySelector('[data-revise="' + r.id + '"]');
    check("D: a ready draft's card offers Ask for more changes", more && /Ask for more changes/.test(more.textContent));
    more.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true }));
    await settle();
    const box = m.root.querySelector('form[data-cboxform="' + r.id + '"]');
    check("D: the card's box is headed More changes to Version 3, shows what was asked, and keeps the draft (Version 22)",
      !!box && /More changes to Version 3 \(the draft\)/.test(box.textContent) && /Asked so far/.test(box.textContent) &&
      /Remove the one org/.test(box.textContent) && /on top of the draft/.test(box.textContent) && /Start over from Version 2/.test(box.textContent),
      box ? box.textContent.slice(0, 400) : m.root.textContent.slice(0, 300));
    m.w.document.getElementById("cb-instr-" + r.id).value = "Add Request Adopt links to each course.";
    box.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    await settle(); await settle();
    const g = patch && patch.regen || {};
    check("D: the new request names the ready draft as its base", g.based_on_draft === "d3", JSON.stringify(patch));
    check("D: and keeps it, with what was asked for it, under earlier",
      Array.isArray(g.earlier) && g.earlier.length === 1 && g.earlier[0].draft_id === "d3" && /December 9/.test(g.earlier[0].note || ""), JSON.stringify(g));
    check("D: the new request is waiting, not ready", g.requested_at && !g.ready_at && !g.draft_id);
    const waiting = rec({ regen: { requested_at: "2026-11-05T14:00:00Z", requested_by: "Sam", publish: "show", based_on_draft: "d3", earlier: g.earlier } });
    check("D: the card then says the more changes sit on top of Version 3", /on top of Version 3, the draft; its changes are kept\. Version 2 stays public/.test(m.M._regenWords(waiting)), m.M._regenWords(waiting));
    check("D: and Copy the request says to start from that draft", /start from draft d3/.test(m.M._requestText(waiting)));
    check("D: a base known only by its claude.ai link goes to a session, never Draft it now",
      !m.M._canDraftHere(rec({ regen: { requested_at: "2026-11-05T14:00:00Z", requested_by: "Sam", publish: "show", based_on_url: "https://claude.ai/artifact/x" } })));
  }
  check("D: the function keeps each edit as a Was and Now pair for the card's What changed", /pairs: \(Array\.isArray\(ans\.edits\)/.test(FN));
  check("D: the function drafts from the named draft, read with the caller's credential, in place of the public copy",
    /g\.based_on_draft/.test(FN) && /cpl_library_drafts\?id=eq\.\$\{baseDraft\}&library_id=eq\.\$\{r\.id\}/.test(FN) && /based_on: basedOn/.test(FN));

  // ── E. the check run on a ready draft (Version 22: "promise a check, not a repair") ──
  {
    const m = load([]);
    const page = function (h) { return new JSDOM(h).window; };
    const bad = page('<!doctype html><html><head></head><body><h1>A</h1><h3>B</h3><p style="color:#AAAAAA;background:#FFFFFF">Faint words</p><img src="x.png"><a href="/y"></a></body></html>');
    const c1 = m.M._checkDoc(bad.document, bad);
    const said = c1.fix.join(" ");
    check("E: the check names a page with no language and no title", /names no language/.test(said) && /has no title/.test(said), said);
    check("E: a picture with no alt text, a skipped heading and a link with no name", /1 picture has no alt text/.test(said) && /skip a level 1 time/.test(said) && /1 link or button has no name/.test(said), said);
    check("E: and text below AA against its background, with its ratio", /\u201cFaint words\u201d reads 2\.3:1/.test(said), said);
    const good = page('<!doctype html><html lang="en"><head><title>T</title></head><body><h1>A</h1><h2>B</h2><p style="color:#1C1C1A;background:#FFFFFF">Strong words</p><img src="x.png" alt="A chart"><a href="/y">Read more</a></body></html>');
    const c2 = m.M._checkDoc(good.document, good);
    check("E: a clean page passes, and says what it measured", !c2.fix.length && /\d+ color pairs? pass(es)? AA/.test(c2.pass.join("; ")) && /1 picture described/.test(c2.pass.join("; ")), JSON.stringify(c2));
  }

  // ── C. what the function and the workflow may do ─────────────────────────
  check("C: the function reads and writes with the caller's credential, never the service key", !/SERVICE_ROLE|service_role|SUPABASE_SERVICE/i.test(FN));
  check("C: it asks for edits, never a whole page", /"edits":\[/.test(FN) && /applyEdits\(page, ans\.edits\)/.test(FN));
  check("C: it publishes nothing: no git, no Pages write", !/git |api\.github\.com/.test(FN));
  check("C: it refuses a piece with no Pages copy, in plain words that send no one to a session (issue 4456)", /has no Library page address to revise from/.test(FN) &&
    /The public copy at " \+ pageUrl \+ " did not open/.test(FN) && !/session revises it|Copy the request|Copy the brief for a session/.test(FN));
  check("C: the workflow serializes with the daily cron", /group: daily-dashboard/.test(WF));
  // Since #3560 part 2 (S688) the deploy also follows the check run's commit, and runs though a check step failed.
  check("C: ⭐ after it commits a page it starts a Pages deploy, since its own push starts none (2026-11-05)",
    /if: \$\{\{ !cancelled\(\) && \(steps\.push\.outputs\.sha != '' \|\| steps\.checkpush\.outputs\.sha != ''\) \}\}\s+env:\s+GH_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}\s+run: gh workflow run pages\.yml --ref main/.test(WF) && /actions: write/.test(WF));
  check("C: and commits only pages and their receipts", /git add library\/\*\/index\.html kb\/receipts\/library_publish\//.test(WF));
  check("C: drafts are read and added behind the team phrase or a reviewer, never updated or deleted by the team",
    /for select\s+to anon, authenticated using \(public\.team_pass_ok\(\) or public\.is_allowed_reviewer\(\)\)/.test(SQL) &&
    !/for (update|delete)/.test(SQL) && /grant select, insert on public\.cpl_library_drafts to anon, authenticated;/.test(SQL));

  // ── E. fixes 1 to 3 (Sam, 2026-11-05: "build fixes 1-3") ───────────────────
  {
    const { liftBlock } = require("./lib/lift_ts");
    const CHAT = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
    const L = liftBlock(CHAT, "// ── LIBRARY BLOCK START", "// ── LIBRARY BLOCK END", ["libraryPageText", "LIBRARY_TEXT_MAX"]);
    const T = await import(path.resolve("chatbox/supabase/functions/library-revise-draft/sierra_text.mjs"));
    const real = fs.readFileSync("library/ell-iet-cpl-starting-points/index.html", "utf8");
    const { M } = load([]);
    const ours = T.readingText(real);
    check("E1: the drafter counts a real page as Sierra reads it (cpl-chat's libraryPageText)",
      ours.length <= L.LIBRARY_TEXT_MAX && ours === L.libraryPageText(real), "drafter " + ours.length);
    check("E1: the card counts it the same way", M._sierraText(real) === ours);
    check("E1: one budget in all three places", T.SIERRA_MAX === L.LIBRARY_TEXT_MAX && /var SIERRA_MAX = 34000;/.test(SRC));
    const long = "<p>" + "word ".repeat(9000) + "</p>";
    check("E1: past the budget, the drafter's count runs on and cpl-chat's stops at the cap",
      T.readingText(long).length > L.LIBRARY_TEXT_MAX && L.libraryPageText(long).length <= L.LIBRARY_TEXT_MAX + 4);
    check("E1: the model is told the budget and the page's count, and the draft stores both",
      /Sierra's reading budget/.test(FN) && /readingText\(page\)\.length/.test(FN) && /regen: g, sierra,/.test(FN) &&
      /shortening wording the page repeats, never by dropping a fact/.test(FN));
    const win = new JSDOM("<!doctype html><html lang='en'><head><title>t</title></head><body><h1>t</h1><p>Short.</p></body></html>").window;
    const okc = M._checkDoc(win.document, win, "<p>Short.</p>");
    check("E2: a draft inside the budget passes with its count", okc.pass.some((x) => /Sierra reads it whole \(6 of 34,000/.test(x)), JSON.stringify(okc));
    const over = M._checkDoc(win.document, win, long);
    check("E2: a draft past it is listed to fix, with how to make room", over.fix.some((x) => /past 34,000 she skips the middle/.test(x)), JSON.stringify(over.fix));
    check("E2: the card's check measures target size with npm run a11y's 24px floor and inline-link exception",
      /b\.width >= 24 && b\.height >= 24/.test(SRC) && /el\.closest\("p, li, footer"\)/.test(SRC) && /checkDoc\(f\.contentDocument, f\.contentWindow, html\)/.test(SRC));
    const sb = rec({ regen: null, rebuild_from: "CPLBrain/x/make_tabs.py a.html -o b.html",
      versions: [{ label: "Version 6", status: "Current: revised.", source_behind: true }] });
    check("E3: a Current version marked source_behind raises Source behind the page", M._flagsOf(sb).indexOf("source_behind") >= 0);
    sb.versions.push({ label: "Version 7", status: "Current: rebuilt from the source." });
    sb.versions[0].status = "Replaced by v7";
    check("E3: a version built from the source clears it", M._flagsOf(sb).indexOf("source_behind") < 0);
  }

  // ── F. Reference data from COBI, and the card after a draft that changed nothing (Sam, 2026-11-18) ──
  // "we want to add buttons to the college landing pages and apparently, the library routine can't access that data
  // in cobi"; "after the second draft, there was no way to try a new draft by adding more instructions"; "The file
  // it now function does not seem to be necessary".
  {
    const R = await import("../chatbox/supabase/functions/library-revise-draft/reference_data.mjs");
    const names = ["Modesto Junior College", "Riverside City College", "Cabrillo College", "Chaffey College", "Laney College", "Norco College", "Foothill College"];
    const named = R.collegesNamed("Cards for Cabrillo, Chaffey, Laney, Modesto Junior and Norco", names);
    check("F1: the drafter finds the colleges a request names, by full name or the name without College",
      named.join("|") === "Modesto Junior College|Cabrillo College|Chaffey College|Laney College|Norco College", named.join("|"));
    check("F1: a college the request does not name is left out", R.collegesNamed("Sheet metal at Laney", names).join("|") === "Laney College");
    const ex = R.exhibitsFor({ found: { "MAPICA-SM-1-001": { title: "Sheet Metal Worker", college: "Laney College" }, "X-1": { title: "Other", college: "Norco College" } } }, ["Laney College"]);
    const block = R.referenceBlock(["Laney College", "Norco College"], { "Laney College": "https://cpldashboardcccco.azurewebsites.net/Laney" }, ex);
    check("F2: the block gives each college's MAP landing page as the button's target, and its CPL Opportunity page",
      /Laney College\n- MAP landing page \(where a student requests CPL at this college; every button goes here, with \?Exhibit=<MAP ID> for the exhibit it is about\): https:\/\/cpldashboardcccco\.azurewebsites\.net\/Laney/.test(block) &&
      /cpl-opportunity\/\?college=Laney%20College/.test(block), block);
    // Sam, 2:42 PM PT (COBIx on #3527): articulated only; the landing page, not the dashboard; no fallback link.
    check("F2: ⭐ a college with no landing page on file is said so, with no button and no fallback link",
      /Norco College\n- MAP landing page: NONE ON FILE\. Say on the page/.test(block) && !/map\.rccd\.edu\/cpllandingpages/.test(block), block);
    // Pedro, 2026-11-27 (Sam's ask of 11-18): the landing page takes ?Exhibit=<MAP ID>; verified live S744.
    check("F2: ⭐ each exhibit's button opens the college's landing page on that exhibit (?Exhibit=<MAP ID>), never the MAP dashboard, and no pick instruction",
      block.indexOf("Sheet Metal Worker (MAP ID MAPICA-SM-1-001): button to https://cpldashboardcccco.azurewebsites.net/Laney?Exhibit=MAPICA-SM-1-001\n") >= 0 &&
      !/insights\/exhibit-courses/.test(block) && !/Possible Qualifications/.test(block), block);
    check("F2: landingButton encodes the ID, joins an address that has a query, and keeps only codes MAP accepts (its own pattern, at most 10, no repeats), and gives the bare page with none and nothing without a page",
      R.landingButton("https://x/CHC", { id: "MAPICI-BP&C-1-001" }) === "https://x/CHC" &&
      R.landingButton("https://x/MJC", { id: "MAPICI-E3S--1-001" }) === "https://x/MJC" &&
      R.landingButton("https://x/L", { id: "MAPICI-ASE(10-1-001" }) === "https://x/L" &&
      R.landingButton("https://x/L?lang=es", { id: "MAPICA-SM-1-001" }) === "https://x/L?lang=es&Exhibit=MAPICA-SM-1-001" &&
      R.landingButton("https://x/N", [{ id: "MAPICA-IBEW-1-001" }, { id: "MAPICI-E3S--1-001" }, { id: "mapica-ibew-1-001" }, { id: "MAPICA-IBEW2-1-001" }]) === "https://x/N?Exhibit=MAPICA-IBEW-1-001,MAPICA-IBEW2-1-001" &&
      R.exhibitParam(Array.from({ length: 12 }, (_, i) => "MAPICA-X" + i + "-1-001")).split(",").length === 10 &&
      R.landingButton("https://x/Laney", null) === "https://x/Laney" && R.landingButton("", { id: "A" }) === "");
    // Sam, 2:44 PM PT: the drafter checks no articulation; the owner list is a head start, never a filter.
    check("F2: the exhibit list is labeled a head start, not a filter, and the drafter builds no articulated filter",
      /a head start for exact names; not a filter/.test(block) && !/Name only these/.test(block) && !/MAP lists no articulated exhibits/.test(block), block);
    check("F2: no college named, no block", R.referenceBlock([], {}, {}) === "");
    const CD = fs.readFileSync("chatbox/supabase/functions/library-revise-draft/cobi_data.mjs", "utf8");
    check("F2: the model is told: the landing page with ?Exhibit=, not the dashboard; the exact name only without an ID; no articulation check; no fallback",
      /never the MAP dashboard/.test(CD) && /adds \?Exhibit=<its MAP ID> to the landing page address/.test(CD) && !/under Possible Qualifications/.test(CD) && /names the exhibit by its exact name as MAP lists it/.test(CD) && /you need not check articulation/.test(CD) && /with no other link in its place/.test(CD) && !/only articulated opportunities/.test(CD));
    check("F3: the drafter adds the reference block on both paths and lets the model use its links",
      /map_college_contacts\?select=college,landing_page_url&/.test(FN) && (FN.match(/await readReference\(requestText\(r, brief, pasted\), cred\)/g) || []).length === 2 &&
      /the reference data from COBI/.test(FN));

    // ── G. Sam's rulings, 2026-11-18, relayed by COBIx on #3527: full read access, no staff-data block, and student
    // counts under 10 shown as <10 in every piece.
    const C = await import("../chatbox/supabase/functions/library-revise-draft/cobi_data.mjs");
    const rows = C.suppressCounts([{ college: "Laney College", program: "Sheet Metal", students: 7, awards: "3", exhibits: 4 },
      { college: "Norco College", program: "Welding", students: 12, student_count: 0 }]);
    check("G1: ⭐ a category with 7 students reads <10", rows[0].students === "<10", JSON.stringify(rows));
    check("G1: a string count and an award count under 10 read <10 too", rows[0].awards === "<10");
    const units = C.suppressCounts([{ award_units: 3, veteran_units: 6, units_awarded: 3, max_award: 4, credit_hours: 2, award_count: 5 }])[0];
    check("G1: ⭐ unit, credit and hour fields pass unchanged (COBIx review: award_units 3, units_awarded 3); a count of awards does not",
      units.award_units === 3 && units.veteran_units === 6 && units.units_awarded === 3 && units.max_award === 4 && units.credit_hours === 2 && units.award_count === "<10", JSON.stringify(units));
    check("G1: 10 and over stay as they are, 0 stays 0, a count of exhibits is not a student count",
      rows[1].students === 12 && rows[1].student_count === 0 && rows[0].exhibits === 4, JSON.stringify(rows));
    check("G2: in prose, 7 students reads <10 students; 17 students and Step 2 stay",
      C.suppressText("Laney had 7 students, Norco 17 students. Step 2 of 4.") === "Laney had <10 students, Norco 17 students. Step 2 of 4.",
      C.suppressText("Laney had 7 students, Norco 17 students. Step 2 of 4."));
    for (const t of ["Earn 3 units for veterans", "Up to 6 credits for students", "Grade 9 students", "Course 2 of the students' path", "1 in 5 students", "Step 2 of 4 for apprentices"]) {
      check("G2: ⭐ left as it is: " + t, C.suppressText(t) === t, C.suppressText(t));
    }
    // COBIx's probe of 6342aa46 (#3527): lists, fractions, ranges and the keys the first fix missed.
    const leaks = [["4 students and 8 veterans", "<10 students and <10 veterans"], ["There were 4 students and 3 veterans", "There were <10 students and <10 veterans"],
      ["3 of 5 students", "<10 of <10 students"], ["3 out of 7 students", "<10 out of <10 students"], ["5 of 8 students", "<10 of <10 students"],
      ["2-3 students", "<10 students"], ["2 or 3 students", "<10 students"], ["12 of 40 students", "12 of 40 students"]];
    // COBIx's probe of e349f88a: a labeled number is never a count, and the fraction and range forms respect it.
    leaks.push(["Course 2 of 5 students", "Course 2 of 5 students"], ["Module 3 of 8 veterans", "Module 3 of 8 veterans"], ["Page 2 of 3 students", "Page 2 of 3 students"],
      ["Course 2 of 40 students", "Course 2 of 40 students"], ["Grades 2-3 students", "Grades 2-3 students"], ["Year 1 or 2 students", "Year 1 or <10 students"],
      // COBIx on #3527 after 7b138cc1: "and"/"or" after a singular label must not swallow a count that follows.
      ["Grade 12 and 4 students", "Grade 12 and <10 students"], ["Week 3 and 4 students attended", "Week 3 and <10 students attended"],
      ["Unit 3 and 5 students", "Unit 3 and <10 students"], ["Students in Section 2 and 4 veterans", "Students in Section 2 and <10 veterans"],
      ["Grade 9 and 3 students", "Grade 9 and <10 students"], ["In Year 1 and 5 veterans enrolled", "In Year 1 and <10 veterans enrolled"],
      ["In Week 2 or 3 students dropped", "In Week 2 or <10 students dropped"], ["Grades 2 and 3 students", "Grades 2 and 3 students"],
      ["between 2 and 5 students", "between <10 students"], ["3 of the 5 students", "<10 of the <10 students"], ["In Year 2, 6 students enrolled", "In Year 2, <10 students enrolled"]);
    for (const [t, want] of leaks) check("G2: ⭐ " + t + " -> " + want, C.suppressText(t) === want, C.suppressText(t));
    const keys = { students_served: true, num_students_awarded: true, enrollment: true, n_awarded: true, award_count: true, veteranCount: true,
      count: false, n: false, max_award: false, award_units: false, student_id: false,
      veteran_ids: false, is_enrolled: false, enrolled_on: false, cpl_awards: true, total_awards: true, enrollment_status: false };
    check("G1: ⭐ a key counts students when a word in it names people, never a unit, an id or a bare count",
      Object.keys(keys).every((k) => C.isCountKey(k) === keys[k]), Object.keys(keys).map((k) => k + "=" + C.isCountKey(k)).join(" "));
    check("G2: a describing word between the count and the noun still counts", C.suppressText("7 new students") === "<10 new students");
    check("G2: in a published file, \"students\": 7 reads \"<10\"", C.suppressText('{"college":"Laney","students": 7,"units":3}') === '{"college":"Laney","students": "<10","units":3}',
      C.suppressText('{"college":"Laney","students": 7,"units":3}'));
    const page = '<td class="n" data-n="7" aria-label="7 students">7</td><td>7 students</td><p>3 veterans earned credit; see 7 exhibits.</p>';
    const outp = C.suppressInHtml(page);
    check("G3: ⭐ text and the attributes a reader hears show a count under 10 as <10 (escaped); a class, data value and other counts stay",
      outp === '<td class="n" data-n="7" aria-label="&lt;10 students">7</td><td>&lt;10 students</td><p>&lt;10 veterans earned credit; see 7 exhibits.</p>', outp);
    const eds = C.suppressEdits([{ old: "Laney had twelve students", new: "Laney had 7 students; earn 3 units" }]);
    check("G3: ⭐ a revision suppresses each edit's new text, so the rewrite shows in What changed",
      eds[0].new === "Laney had &lt;10 students; earn 3 units" && /ans\.edits = suppressEdits\(ans\.edits\);\n[^]*const done = applyEdits\(page, ans\.edits\)/.test(FN) &&
      /now: String\(e\?\.new/.test(FN), eds[0].new);
    check("G3: a revision never suppresses the whole page; a new page suppresses the model's own parts (title, description, main, summary)",
      !/suppressInHtml\(pics\.html\)/.test(FN) && /\["title", "description", "published", "summary"\]/.test(FN) && /\.main = suppressInHtml\(/.test(FN));
    check("G4: the model is told the rule, including the total that would back a hidden count out (the one-answer prompts and the plan and part steps, 2026-12-10)",
      /under 10 for a specific category/.test(C.STUDENT_RULE) && /Never show a total or a remainder that would let a reader work a hidden count back out/.test(C.STUDENT_RULE) &&
      (FN.match(/STUDENT_RULE \+ TOOL_RULES/g) || []).length === 3 && /PLAN_INSTRUCTIONS \+ SHARED_RULES \+ planRules\(ctx\.flags\) \+ rules/.test(FN) && /PART_INSTRUCTIONS \+ SHARED_RULES \+ partRules\(ctx\.flags, isQuiz\) \+ rules/.test(FN));
    check("G5: no staff-data block: staff names, titles and work emails may appear; a student's never",
      (FN.match(/Staff names, titles/g) || []).length === 2 && !/Never copy a person's (own )?email/.test(FN) && /Never a student's name, email or ID/.test(FN));
    const seen = [];
    const fakeRest = (path) => { seen.push(path); return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify([{ college: "Laney College", headcount: 5 }])) }); };
    const fakeGet = (url) => { seen.push(url); return Promise.resolve({ ok: true, status: 200,
      json: () => Promise.resolve({ datasets: { "supabase:map_college_contacts": {}, "rpc:team_pass_ok": {}, "file:x.js": {} } }),
      text: () => Promise.resolve('{"found":{"X":{"students":2}}}') }); };
    const read = await C.runTool("cobi_read", { table: "map_college_contacts", query: "select=college,headcount&limit=9999" }, fakeRest, fakeGet);
    check("G6: ⭐ cobi_read reads any table with the caller's fetcher, caps the rows, and suppresses the count",
      seen[0] === "map_college_contacts?select=college,headcount&limit=500" && /"headcount":"<10"/.test(read), seen[0] + " " + read);
    check("G6: a table name that is not one is refused", /Name one table/.test(await C.runTool("cobi_read", { table: "x;drop" }, fakeRest, fakeGet)));
    const tables = await C.runTool("cobi_tables", {}, fakeRest, fakeGet);
    check("G6: cobi_tables lists only what cobi_read can read: tables, no rpc (COBIx review)", tables === "map_college_contacts", tables);
    const file = await C.runTool("cobi_file", { path: "kb/reference/x.json" }, fakeRest, fakeGet);
    check("G6: cobi_file reads a published file and suppresses its counts", /"students":"<10"/.test(file) && seen.indexOf("https://cpl-initiative.github.io/cpl-project-tracker/kb/reference/x.json") >= 0, file);
    check("G6: a path that climbs out of the site is refused", /Give a path/.test(await C.runTool("cobi_file", { path: "../secrets" }, fakeRest, fakeGet)));
    check("G7: the model reads through the tools in a bounded loop, every read a GET with the caller's credential",
      /tools: TOOLS/.test(FN) && /for \(let turn = 0; turn <= MAX_TURNS; turn\+\+\)/.test(FN) && /rest\(path, cred, \{ method: "GET" \}\)/.test(FN) && /tool_choice: \{ type: "none" \}/.test(FN) && /library-revise-draft usage/.test(FN));

    const waiting = rec({ id: "22222222-2222-2222-2222-222222222222", slug: "sheet-metal-cards", title: "Sheet Metal Cards", status: "requested",
      url: null, home: "not_filed", public_listed: false, version: null, brief: { say: "Cards per college" }, refresh_note: "Add the landing page links.",
      regen: { requested_at: "2026-11-18T21:00:00Z", requested_by: "Ashley", publish: "show", based_on_draft: "33333333-3333-3333-3333-333333333333" } });
    const m = load([waiting]); await m.M.activate(); await settle();
    check("F4: a new piece whose last draft changed nothing still offers Draft it now", !!m.root.querySelector('form[data-draftnowform="' + waiting.id + '"]'));
    check("F4: ⭐ and Change what you asked, so more instructions can be added", !!m.root.querySelector('[data-change="' + waiting.id + '"]'));
    check("F4: and the draft it builds on opens", !!m.root.querySelector('[data-draftopen="33333333-3333-3333-3333-333333333333"]'));
    click(m.w, m.root.querySelector('[data-change="' + waiting.id + '"]'));
    const ta = m.w.document.getElementById("cb-instr-" + waiting.id);
    check("F4: Change what you asked opens the card's box with the request in it", !!ta && ta.value === "Add the landing page links.");
    const tgl = m.root.querySelector('[data-toggle="' + waiting.id + '"]'); if (tgl) click(m.w, tgl);
    check("F5: a piece that drafts and publishes on its card offers no File a new version, and no File it beside its card",
      !m.root.querySelector('[data-newver="' + waiting.id + '"]') && /r\.url \|\| draftsOnCard\(r\) \? "" : word\("data-file"/.test(SRC) &&
      /function draftsOnCard\(r\) \{ return isNewPiece\(r\) && canDraftNew\(r\); \}/.test(SRC));
  }

  let pass = 0;
  results.forEach(([n, okk, why]) => { if (okk) pass += 1; console.log((okk ? "ok   " : "FAIL ") + n + (okk || !why ? "" : "  — " + why)); });
  console.log("\nlibrary_revise_draft.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
