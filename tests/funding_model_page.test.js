// tests/funding_model_page.test.js
//
// The LIVE funding explainer (funding-model/index.html), served from GitHub
// Pages. It replaced a published snapshot that had to be rebuilt and
// re-republished by hand every time a dial moved — and therefore silently
// disagreed with the model it claims to explain (Sam, 2026-08-23: he changed
// two floors, the tab recalculated, and the explainer did not).
//
// What this guards: the page computes from the ENGINE, carries no baked
// figures, and says so rather than showing stale ones if the computation fails.
//
// Run from repo root: `npm test` (or `node tests/funding_model_page.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "funding-model", "index.html"), "utf8");

// ── it must not ship a payload ────────────────────────────────────────────
check("the page carries NO baked payload block", html.indexOf('id="DATA"') === -1);

// A literal currency figure in the prose must carry an id, so the painter can
// fill it and the defaults lint can reach it. The every-college lead-in named
// the carve-out in a bare <b class="num">, so it alone still said $1,000,000
// after the figure moved to $1.8M while the page's three other mentions were
// repainted — and three agreeing with one dissenting reads as a deliberate
// exception rather than an oversight. This is a LIVE page: an unpainted figure
// here is wrong from the first model change, not merely at build time.
{
  const bare = (html.match(/<b[^>]*class="num"[^>]*>\$[0-9,]+<\/b>/g) || [])
    .filter(function (t) { return !/\bid=/.test(t); });
  check("every hard-coded money figure in the prose carries an id" +
        (bare.length ? " — bare: " + bare.join(", ") : ""), bare.length === 0);
}
// ── AND A FIGURE THAT IS NOT A DOLLAR SIGN ───────────────────────────────
// The guard above catches a bare "$..." only, and TWO of the page's load-bearing
// claims were not currency: the allocation basis ("all 115 … 1,069,182" — the
// model divides by combined credit + noncredit FTES over 118) and the funding
// factors ("all three currently set to 1.0" — Year 1 is 0.5). Both were written
// when they were true, survived the one-pool port, and were still asserting the
// retired model on a LIVE page nine days later. The painter only overwrites
// elements that carry an id, so an unpainted figure is not stale at build time —
// it is wrong from the first dial change.
//
// So: a large bare number or a bare N.N factor inside the page's prose has to
// carry an id. FTES counts, roster counts and factors are the shapes that bit
// us; years, section numbers and statute citations are not figures a dial moves.
{
  const body = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  const prose = body.replace(/<script[\s\S]*?<\/script>/g, "");
  const offenders = [];
  // A thousands-separated number (1,069,182) not already inside an id-bearing tag.
  const idTag = /<(?:b|span|strong|td|div|p)[^>]*\bid=/;
  prose.split(/(?=<)/).forEach(function (chunk) {
    if (idTag.test(chunk)) return;                 // painted — the point of the rule
    const m = chunk.match(/>[^<]*?\b(\d{1,3}(?:,\d{3})+)\b/);
    if (m) offenders.push(m[1]);
  });
  check("no unpainted thousands-figure in the prose" +
        (offenders.length ? " — bare: " + offenders.join(", ") : ""), offenders.length === 0);
}

check("the page loads the engine and the shared payload builder",
  /src="\.\.\/cpl_funding\.js"/.test(html) &&
  /src="\.\.\/cpl_funding_data\.js"/.test(html) &&
  /src="\.\.\/funding_model_payload\.js"/.test(html));
// The tab joins MAP's coordinator rows ("Antelope Valley College") to its
// roster ("Antelope Valley") through window.cplCollegeShort. COBI loads the
// resolver; until 2026-09-28 this page did not, so every college read
// "Coordinator not yet on file" here while the tab showed the truth.
check("the page loads the college-name resolver BEFORE the engine, so coordinator rows join the roster",
  /src="\.\.\/college_short_names\.js"/.test(html) &&
  html.indexOf('src="../college_short_names.js"') < html.indexOf('src="../cpl_funding.js"'));
check("it is a complete document, not an artifact fragment",
  /^<!doctype html>/i.test(html) && /<html lang="en"( data-theme="light")?>/.test(html) && /<\/body>\s*<\/html>/.test(html));
check("it repaints when the model changes, rather than painting once",
  /onModelChange/.test(html) && /ensureLoaded/.test(html));

// ── it must actually paint, from the engine ───────────────────────────────
const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/funding-model/" });
const win = dom.window;
win.CPL_FUNDING_NO_REMOTE = true;          // no Supabase from a test
win.scrollTo = function () {};
win.eval(fs.readFileSync(path.join(ROOT, "cpl_funding_data.js"), "utf8"));
win.eval(fs.readFileSync(path.join(ROOT, "funding_model_payload.js"), "utf8"));
win.eval(fs.readFileSync(path.join(ROOT, "cpl_funding.js"), "utf8"));
// The page's own two inline scripts, in document order.
const inline = Array.from(dom.window.document.querySelectorAll("script:not([src])"))
  .map(function (s) { return s.textContent; });
inline.forEach(function (code) { win.eval(code); });

const doc = win.document;
const D = win.CPL_FUNDING_EXPLAINER.buildPayload(win.CPL_FUNDING_TAB, win.CPL_FUNDING);
const money = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };

check("the engine's own figures reach the page's headline numbers",
  doc.getElementById("f-main").textContent === money(D.net_main) &&
  doc.getElementById("f-floorv").textContent === money(D.pool.floor));
// The institution table is the Implementation Funding tab's OWN college
// section since 2026-09-02 (Sam: the explainer is the public view, with "the
// college rows" in it), rendered into #cplFundingMount by cpl_funding.js in
// embed mode — one implementation of the rows and the drill-in, not a copy
// painted from the payload. So the page's rows are the tab's rows, and the
// payload's roster (which still feeds the basis and the cards) must agree.
check("the institution table is the tab's own rendering — one row per institution in the payload's roster",
  doc.querySelectorAll("#cplFundingMount tr.cplfund-row").length === D.rows.length && D.rows.length > 100);
check("...rendered in EMBED mode: the table, its footnote, and nothing of the tab's chrome",
  !!doc.querySelector("#cplFundingMount .cplfund-embed") &&
  !!doc.querySelector("#cplFundingMount .cplfund-foot") &&
  !doc.querySelector("#cplFundingMount details.cplfund-sec") &&
  !doc.querySelector("#cplFundingMount .cplfund-actions") &&
  !doc.querySelector("#cplFundingMount .cplfund-summary"));
check("...and in the PUBLIC rendering: no curate affordance reaches the page",
  !doc.querySelector("#cplFundingMount [data-edit], #cplFundingMount [data-textedit], #cplFundingMount #cplFundReset"));
// Sam, 2026-10-15 (his My College mockup): "Move Funding by Institution to the
// first item on the page" — it led from the introduction's heel since 2026-09-02.
check("the institution section comes first, before the introduction and the first step (Sam, 2026-10-15)",
  (function () {
    const inst = doc.getElementById("institutions");
    const sections = Array.from(doc.querySelectorAll("main > section"));
    const firstStep = doc.getElementById("allocation");
    // The Introduction joined before the Overview on 2026-10-15 (Sam's call 3).
    return !!inst && !!firstStep && sections.indexOf(inst) === 0 &&
      sections.indexOf(doc.getElementById("introduction")) === 1 &&
      sections.indexOf(doc.getElementById("overview")) === 2 &&
      !!inst.querySelector("#cplFundingMount") &&
      !!(inst.compareDocumentPosition(firstStep) & 4);
  })());
// EVERY SECTION IS A FOLD (Sam, 2026-10-01: the Fact Sheet's layout, "each
// section should have a link at the top that take the user to the clicked
// section and opens it to read or skim"). What opens with the page is
// unchanged from 2026-09-02: the introduction, the table and the outcomes
// open; the five steps that explain the mechanics closed. 2026-10-15 (Sam's My
// College mockup, calls 1 and 2): the introduction folds ("it is a repeat"), and
// the Timeline, which now leads with the dates, opens. 2026-10-15 (call 3): the
// Introduction block joins, folded.
check("every section is one fold; the table, outcomes and Timeline open, the Introduction, the Overview, four steps and the FAQ closed",
  (function () {
    const sections = Array.from(doc.querySelectorAll("main > section"));
    const folds = sections.map((sec) => sec.querySelector("details.fold"));
    const OPEN = ["institutions", "outcomes", "disbursement"];
    return sections.length === 10 && folds.every(Boolean) &&
      folds.every((f) => !!f.querySelector(":scope > summary h2") && !!f.querySelector(":scope > summary .fold-word")) &&
      sections.every((sec, i) => folds[i].open === OPEN.includes(sec.id)) &&
      folds.filter((f) => !f.open).length === 7 &&
      !!doc.querySelector("#institutions details.fold #cplFundingMount");
  })());
// THE FAQ: its questions render here as the tab renders them. Since 2026-10-15
// (Sam's call 2) the page keeps its own copy (x_faq), seeded with the tab's
// house FAQ, so a curator's edit to the page's copy reaches it and an edit to
// the tab's own FAQ does not.
check("the FAQ section carries the tab's house questions, one fold each",
  (function () {
    const items = Array.from(doc.querySelectorAll("#faq-body details.cplfund-faq-item > summary"));
    return items.length >= 3 && /MAP/.test(doc.getElementById("faq-body").textContent);
  })());
check("...and a curator's edit to the page's own FAQ reaches it, escaped",
  (function () {
    const T = win.CPL_FUNDING_TAB;
    const before = JSON.parse(JSON.stringify(T._getShared() || {}));
    T._setShared(Object.assign({}, before, { text: Object.assign({}, before.text || {},
      { x_faq: "Q: Does <b>this</b> question reach the explainer?\n\nIt does." }) }));
    T.render();
    const items = Array.from(doc.querySelectorAll("#faq-body details.cplfund-faq-item > summary"));
    const ok = items.length === 1 && items[0].textContent === "Does <b>this</b> question reach the explainer?" &&
      !doc.querySelector("#faq-body summary b");
    T._setShared(before);
    T.render();
    return ok;
  })());
// THE CONTENTS: one link per section, each to the section's own id, and a
// link opens its section's fold. Driven through the page's own handler.
check("the Contents list carries one link per section, in page order, to each section's id, then the published CO memo (ESS 26-75), the narrated video and the three help items last",
  (function () {
    const links = Array.from(doc.querySelectorAll('#toc-list a[href^="#"]'));
    const ids = Array.from(doc.querySelectorAll("main > section")).map((sec) => sec.id);
    const items = Array.from(doc.querySelectorAll("#toc-list > li"));
    return links.length === ids.length && links.every((a, i) => a.getAttribute("href") === "#" + ids[i]) &&
      items.length === ids.length + 5 && !!items[ids.length].querySelector("#memo-link") &&
      items[ids.length].querySelector("#memo-link").getAttribute("href") === "https://www.cccco.edu/wp-content/uploads/2026/12/ess-26-75-credit-for-prior-learning-initiative-implementation-funding-2026-28-a11y.pdf" &&
      !/\(TBA\)/.test(items[ids.length].textContent) && !items[ids.length].classList.contains("toc-tba") &&
      !doc.getElementById("memo-word-link") &&
      !doc.getElementById("video-link") &&
      !!items[ids.length + 1].querySelector("#video-narrated-link") &&
      !!items[items.length - 2].querySelector("#landing-link");
  })());
check("a Contents link OPENS its section's fold, and Collapse all / Expand all flips every fold",
  (function () {
    const fold = doc.querySelector("#requirements details.fold");
    if (!fold || fold.open) return false;
    doc.querySelector('#toc-list a[href="#requirements"]').dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
    const opened = fold.open === true;
    const btn = doc.getElementById("btn-collapse-all");
    btn.click();
    const allShut = Array.from(doc.querySelectorAll("main > section details.fold")).every((f) => !f.open) &&
      /Expand all/.test(btn.textContent);
    btn.click();
    const allOpen = Array.from(doc.querySelectorAll("main > section details.fold")).every((f) => f.open) &&
      /Collapse all/.test(btn.textContent);
    // leave the page as it opens, for the asserts below
    Array.from(doc.querySelectorAll("main > section")).forEach((sec) => {
      sec.querySelector("details.fold").open = ["overview", "institutions", "outcomes"].includes(sec.id);
    });
    return opened && allShut && allOpen;
  })());
check("...with a Show / Hide WORD, not a marker glyph",
  /details\.fold > summary \.fold-word::before\{content:"Show"\}/.test(html) &&
  /details\.fold\[open\] > summary \.fold-word::before\{content:"Hide"\}/.test(html) &&
  /details\.fold > summary::marker\{content:''\}/.test(html));
check("the page's own table rules are scoped to its own tables, so they never restyle the embedded one",
  !/\n(table|th,td|thead th|caption)\{/.test(html) && /\.tablebox table\{/.test(html));
check("the noncredit-share college count comes from the model, not a typed word",
  doc.getElementById("l-nc-count").textContent === String(D.nc.ncColleges));
check("the status line is empty on a successful paint",
  (doc.getElementById("live-status").textContent || "").trim() === "");

// ── repainting must REPLACE, never accumulate ─────────────────────────────
// The painter was written for a snapshot page that ran exactly once. The live
// page repaints on every model change — once from the baked defaults, again when
// the shared config lands — and three containers appended a second and third
// copy of themselves. Sam saw the two worked-example cards rendered three times.
//
// ⚠ The FIRST version of this suite already asserted a row count — on #tbody,
// the one container whose own draw() clears it. Asserting on the container that
// cannot fail is not a guard. This paints twice MORE and checks every container
// the painter appends into.
{
  const before = {
    cards: doc.querySelectorAll("#cards > *").length,
    prios: doc.querySelectorAll("#prios > *").length,
    worked: doc.querySelectorAll("#workedbody tr").length,
    nc: doc.querySelectorAll("#nc-list li").length,
    timing: doc.querySelectorAll("#timing-list li").length,
  };
  check("the first paint fills every container from the payload",
    before.cards === D.cards.length && before.prios === D.prios.length &&
    before.worked === D.prios.length && before.nc === 3 &&
    before.timing === D.timing.length && D.timing.length > 0);
  win.CPL_PAINT_EXPLAINER(D);
  win.CPL_PAINT_EXPLAINER(D);
  check("repainting twice more changes NOTHING — no container accumulates",
    doc.querySelectorAll("#cards > *").length === before.cards &&
    doc.querySelectorAll("#prios > *").length === before.prios &&
    doc.querySelectorAll("#workedbody tr").length === before.worked &&
    doc.querySelectorAll("#nc-list li").length === before.nc &&
    doc.querySelectorAll("#timing-list li").length === before.timing);
}

// "As of: 10/21/2026 Ver. 3" (Sam, 2026-10-21): the masthead date is the
// shared config's last save (Pacific time) and the number is the scenario's,
// so neither is typed and both move with a save.
{
  const v = () => doc.querySelector(".ver").textContent.replace(/\s+/g, " ").trim();
  win.CPL_PAINT_EXPLAINER(Object.assign({}, D, { saved_at: "2026-10-21T15:04:00Z", scenario: "Scenario 3" }));
  check("the masthead reads 'As of: <last save> Ver. <scenario number>'", v() === "As of: 10/21/2026 Ver. 3");
  win.CPL_PAINT_EXPLAINER(Object.assign({}, D, { saved_at: "2026-10-22T05:30:00Z", scenario: "Scenario 3" }));
  check("the date is the save's Pacific day, not its UTC day", v() === "As of: 10/21/2026 Ver. 3");
  win.CPL_PAINT_EXPLAINER(Object.assign({}, D, { saved_at: "", model_version: "2026-08-31", scenario: "Scenario 1" }));
  check("with no save time it falls back to the model's version date", v() === "As of: 8/31/2026 Ver. 1");
  check("the payload carries the save time from the tab", "saved_at" in D);
  win.CPL_PAINT_EXPLAINER(D);
}

// ── THE TIMING AND THE STRATEGIES ARE PAINTED, FROM THE ENGINE ───────────
// Sam, 2026-09-02: "Make sure the timing and strategies are included in the
// Explainer (now public view)." Both are curator-edited lists on the tab, so
// they reach this page the way every figure does — through the payload — and
// the guard changes them through the layer a curator writes to, then requires
// the page to follow. A typed copy would pass a single-paint check and never
// move again (the factors lesson, 2026-09-02).
{
  const T = win.CPL_FUNDING_TAB;
  const repaint = function () {
    win.CPL_PAINT_EXPLAINER(win.CPL_FUNDING_EXPLAINER.buildPayload(T, win.CPL_FUNDING));
  };
  const painted = Array.from(doc.querySelectorAll("#timing-list li")).map((li) => li.textContent);
  check("the timing milestones are painted, one per item the engine reports, label and date",
    painted.length === D.timing.length && D.timing.length > 0 &&
    D.timing.every((t, i) => painted[i].indexOf(t.label) !== -1 &&
      (!t.date || painted[i].indexOf(t.date) !== -1)));
  check("...and a milestone with no date reads as contingent, never as a blank",
    (function () {
      const lis = doc.querySelectorAll("#timing-list li");
      return D.timing.every((t, i) => lis[i].classList.contains("open") === !String(t.date || "").trim());
    })());
  T._setShared({ timing: [{ label: "A milestone typed by a curator", date: "Jan 2027" }, { label: "Contingent", date: "" }] });
  repaint();
  const lis = Array.from(doc.querySelectorAll("#timing-list li"));
  check("a curator's edit to the timing reaches the page — through the payload, not a typed copy",
    lis.length === 2 && /typed by a curator/.test(lis[0].textContent) && /Jan 2027/.test(lis[0].textContent) &&
    lis[1].classList.contains("open"));
  // Strategies: the baked config carries none, so no card paints an empty
  // heading; set two on one priority and they appear under ITS card only.
  check("a priority with no strategies paints no empty heading",
    !doc.querySelector("#prios .prio .strat-h") && !doc.querySelector("#prios .prio ul.strat"));
  T._setShared({ yearPriorities: { "1": { "0": { strategies: ["Name a CPL coordinator", "Post every exhibit"] } } } });
  repaint();
  const lists = doc.querySelectorAll("#prios .prio ul.strat");
  const items = lists.length ? Array.from(lists[0].querySelectorAll("li")).map((li) => li.textContent) : [];
  check("the recommended strategies are painted under their own priority, from the engine",
    lists.length === 1 && items.length === 2 && items[0] === "Name a CPL coordinator" &&
    /Recommended strategies/.test(lists[0].closest(".prio").textContent));
  T._setShared({});
  repaint();
  check("...and clearing the override clears the page (no list lingers from a previous paint)",
    !doc.querySelector("#prios .prio ul.strat") &&
    doc.querySelectorAll("#timing-list li").length === D.timing.length);
}

// ── THE PRIORITY CARD'S PLAIN SENTENCE COMES FROM THE MODEL ──────────────
// ⚠️ WHY THIS EXISTS. The painter held a map of hand-written sentences keyed
// on the priority TITLE — "Access", "Outreach", "Success". Those titles are
// retired; the live set is Outreach / Completion / Awards. So two of the three
// cards silently fell through to `p.metric` (the raw measure string, which is
// not a plain-language sentence) and the third printed a 2026-08 description
// of a measure the model had since stopped using, under a name that still
// matched. Nothing rendered wrong; the page simply described a different model.
//
// The model carries a `description` per priority, curated on the same tab as
// the share and the measure. The guard changes it through the layer a curator
// writes to and requires the card to follow — a typed copy passes a single
// paint and never moves again (the factors lesson, 2026-09-02).
{
  const T = win.CPL_FUNDING_TAB;
  const repaint = function () {
    win.CPL_PAINT_EXPLAINER(win.CPL_FUNDING_EXPLAINER.buildPayload(T, win.CPL_FUNDING));
  };
  check("the payload carries each priority's own description",
    D.prios.length > 0 && D.prios.every((p) => typeof p.description === "string"));
  T._setShared({ yearPriorities: { "1": { "0": {
    title: "Outreach", description: "A sentence only the model could supply.",
    metric: "Applied CPL Units (FTES) originating from the CPL Portal"
  } } } });
  repaint();
  const card = doc.querySelector("#prios .prio");
  check("a curator's description reaches the card, rather than a gloss typed on this page",
    /A sentence only the model could supply\./.test(card.querySelector(".metric").textContent));
  check("...and the measure is stated beside it, never in place of it",
    /Applied CPL Units \(FTES\) originating from the CPL Portal/
      .test(card.querySelector(".aim").textContent) &&
    card.querySelector(".metric").textContent !== card.querySelector(".aim").textContent);
  // THE TITLE MUST NOT BE THE KEY. Renaming a priority and leaving everything
  // else alone is the exact move that broke the retired map: with a lookup
  // keyed on the title, this next paint loses the sentence.
  T._setShared({ yearPriorities: { "1": { "0": {
    title: "A title nobody has used before", description: "A sentence only the model could supply."
  } } } });
  repaint();
  check("...and RENAMING the priority keeps its sentence — the title is not the lookup key",
    /A sentence only the model could supply\./
      .test(doc.querySelector("#prios .prio .metric").textContent));
  T._setShared({});
  repaint();
}

// ── THE STRATEGIES FOLD, CLOSED ON OPEN ──────────────────────────────────
// Sam, 2026-09-15: "allow for the strategies to be view by expanding the
// section (default collapsed)." Seven strategies per priority, three
// priorities — the list ran between the shares and everything below them.
{
  const T = win.CPL_FUNDING_TAB;
  const repaint = function () {
    win.CPL_PAINT_EXPLAINER(win.CPL_FUNDING_EXPLAINER.buildPayload(T, win.CPL_FUNDING));
  };
  T._setShared({ yearPriorities: { "1": { "0": {
    strategies: ["Name a CPL coordinator", "Post every exhibit"] } } } });
  repaint();
  const fold = doc.querySelector("#prios .prio details.strat-fold");
  check("the strategies sit in a fold under their own priority",
    !!fold && fold.querySelectorAll("ul.strat li").length === 2 &&
    doc.querySelectorAll("#prios details.strat-fold").length === 1);
  // Sam, 2026-10-15 (call 4, "Open one copy"): OPEN while no college is chosen;
  // they were closed from 2026-09-15. The chosen-college half is tested below.
  check("...OPEN while no college is chosen, and named by its summary",
    fold.open === true && /Recommended strategies/.test(fold.querySelector("summary").textContent));
  check("...with the same Show / Hide WORD the steps use, not a marker glyph",
    !!fold.querySelector("summary .fold-word") &&
    /details\.strat-fold \.fold-word::before\{content:"Show"\}/.test(html) &&
    /details\.strat-fold\[open\] \.fold-word::before\{content:"Hide"\}/.test(html) &&
    /details\.strat-fold > summary::marker\{content:''\}/.test(html));
  // A repaint must not leave a second fold, or a stale one, behind.
  repaint();
  check("...and repainting leaves exactly one fold, still open",
    doc.querySelectorAll("#prios details.strat-fold").length === 1 &&
    doc.querySelector("#prios details.strat-fold").open === true);
  // With a college chosen, the college's own steps open in its funding above,
  // so this statewide copy folds, and folds again on a repaint.
  const oc = T.oneChoice;
  T.oneChoice = function () { return "Butte"; };
  doc.dispatchEvent(new win.CustomEvent("cplfund:onechoice", { detail: { value: "Butte" } }));
  const foldedOnChoice = doc.querySelector("#prios details.strat-fold").open === false;
  repaint();
  check("...and with a college chosen, the statewide copy folds, on the choice and on a repaint",
    foldedOnChoice && doc.querySelector("#prios details.strat-fold").open === false);
  T.oneChoice = oc;
  T._setShared({});
  repaint();
  check("a priority with no strategies paints no fold at all",
    !doc.querySelector("#prios details.strat-fold"));
}

// ── THE BASELINE REQUIREMENTS COME FROM THE MODEL ────────────────────────
// ⚠️ THE PAGE TYPED ITS OWN THREE, AND THE FIRST HAD DRIFTED. It read "A CPL
// Coordinator or Counselor listed in MAP" while the live model read "Primary
// CPL Contact listed in MAP and the college public CPL Landing Page" — a
// requirement a college is asked to MEET, stated on the page colleges read,
// differing from the one the model checks. Neither surface looked wrong alone.
{
  const T = win.CPL_FUNDING_TAB;
  const repaint = function () {
    win.CPL_PAINT_EXPLAINER(win.CPL_FUNDING_EXPLAINER.buildPayload(T, win.CPL_FUNDING));
  };
  // ⚠️ READ DEFENSIVELY. A guard that DIES cannot report (S219's lesson, and
  // this one earned it in rehearsal): dropping `requirements` from the payload
  // threw a TypeError here and took the whole run down — no FAIL line, no
  // "N/N passed", just a stack. The regression it exists to catch would have
  // read as a broken test rather than as a broken page.
  const REQ = D.requirements || {};
  const REQ_ITEMS = Array.isArray(REQ.items) ? REQ.items : null;
  check("the payload carries the model's requirement list and its intro",
    !!REQ_ITEMS && REQ_ITEMS.length > 0);
  // A condition's words, without the How to meet it control after them (Sam,
  // 2026-10-15, call 5: the control rides each condition the passages cover).
  const reqText = (li) => { const c = li.cloneNode(true); c.querySelectorAll("button").forEach((b) => b.remove()); return c.textContent.replace(/ $/, ""); };
  const painted = Array.from(doc.querySelectorAll("#req-list li")).map(reqText);
  check("every requirement the model states is on the page, in its order",
    !!REQ_ITEMS && painted.length === REQ_ITEMS.length &&
    REQ_ITEMS.every((t, i) => painted[i] === t));
  check("...and the intro is the model's own, not a sentence typed here",
    !!REQ_ITEMS && (!REQ.intro ||
      doc.getElementById("req-intro").textContent === REQ.intro));
  // The page must hold NO typed requirement of its own — the failure was a
  // hand-written list, so an empty painted list has to leave nothing standing.
  check("the markup ships no requirement of its own for a stale one to hide in",
    (function () {
      const ol = html.slice(html.indexOf('id="req-list"'));
      return /^id="req-list"><\/ol>/.test(ol.slice(0, 40));
    })());
  // The DEADLINE is a figure too, and it sat in the choices table as the typed
  // string "1 Nov 2026" against a model holding 2026-11-01. Nothing caught it:
  // the page's two figure guards look for currency and for thousands-separated
  // numbers, and a date is neither.
  check("the deadline cell is painted from the model, not typed beside it",
    !!REQ.deadline && doc.getElementById("t-deadline").textContent === REQ.deadline);
  // A curator's edit to the requirement text must reach the page.
  T._setShared({ coordLabel: "A requirement only a curator could have typed",
                 extraReqs: ["And one more"], partLabel: "Participation confirmed by",
                 participationDeadline: "2027-03-15" });
  repaint();
  check("...and a curator moving the deadline moves that cell",
    doc.getElementById("t-deadline").textContent === "2027-03-15");
  const after = Array.from(doc.querySelectorAll("#req-list li")).map(reqText);
  check("a curator's requirement edit reaches this page",
    after.some((t) => /only a curator could have typed/.test(t)) &&
    after.some((t) => t === "And one more"));
  check("...and the participation requirement carries its deadline, joined once",
    after.some((t) => /Participation confirmed by \d{4}-\d{2}-\d{2}$/.test(t)));
  T._setShared({});
  repaint();
}

// ── THE PDF, AND THE PRINT STYLESHEET THAT IS ITS DESIGN ─────────────────
// Sam, 2026-09-15: "Add a pdf download link to the top" and "just want to make
// sure we can output to well-formatted pdf". The page prints ITSELF — there is
// no built file, because a file built once is the snapshot page this one
// replaced. So the print rules ARE the PDF, and they are guarded like markup.
{
  // In the masthead's control row since 2026-10-09 (Sam's marked-up screenshot
  // moved the controls onto the version's row and the label to "PDF").
  // The version moved left of Resource Links on 2026-10-28 (Sam: "Move the 'As of...' gray label to the left of the
  // Resources Links").
  check("the public header carries the version, then Resource Links, PDF and Collapse all last, as words (Sam, 2026-10-26, 10-28)",
    (function () {
      const b = doc.getElementById("pdf-btn");
      const end = doc.querySelector("header.cplh .cplh-end");
      const order = end ? Array.from(end.querySelectorAll(".ver, [data-cplh-links], .mh-actions button:not([hidden])")).map((e) => e.id || e.className) : [];
      const links = doc.querySelector("header.cplh [data-cplh-links]");
      return !!b && b.tagName === "BUTTON" && b.textContent.trim() === "PDF" && !!links &&
        links.textContent.trim() === "Resource Links" && links.getAttribute("aria-expanded") === "false" &&
        order.join(",") === "ver,btn word,pdf-btn,btn-collapse-all" && !doc.querySelector(".mh-actions .ver") &&
        !doc.querySelector(".masthead .mh-actions") && !doc.querySelector("[data-sierra-open]") &&
        doc.querySelectorAll("#cplh-panel .cplh-nav a").length === 5 &&
        !doc.querySelector('#cplh-panel a[href*="/library/"]');
    })());
  // What is CPL? and Common terms come from the shared file (Sam, 2026-12-31). The word asks for those two and never for the
  // whole shared list ("all"), which holds the CPL Library, off this page's list since 2026-10-26.
  check("Resource Links takes What is CPL? and Common terms from the shared file, and no more",
    /<script src="\.\.\/resource_links\.js" defer><\/script>/.test(html) && doc.querySelector("[data-cplh-links]").getAttribute("data-cplh-links") === "");
  const print = (html.match(/@media print\{[\s\S]*?\n\}/) || [""])[0];
  // On screen the masthead names the initiative in words (Sam, 2026-12-31). The saved PDF keeps the logo it had, on its light ground.
  check("on paper the logo stands where the name is on screen, the same link, and on screen it is not drawn",
    !!doc.querySelector('a.cplh-name > img.cplh-paper[alt*="Credit for Prior Learning Initiative"]') && !!doc.querySelector("a.cplh-name > span") &&
    /\.cplh-name span\{display:none\}/.test(print) && /\.cplh-paper\{display:block; height:34pt;/.test(print) &&
    /\n\.cplh-paper\{display:none\}/.test(html.slice(0, html.indexOf("@media print{"))));
  // Landscape (Sam, 2026-10-15: "If you need to use horizontal layout, that's fine").
  check("the print stylesheet exists and sets a landscape page box",
    /@page\{size:letter landscape/.test(print));
  // ⚠️ THE FOLDS. Five steps and three strategy lists are CLOSED <details>. A
  // headless print-to-PDF never runs our beforeprint handler, so the CSS has
  // to open them on its own or the PDF carries the headings and none of the
  // explanation.
  check("print opens every fold from CSS ALONE — a headless PDF runs no script",
    /details\.fold > \.fold-body, details\.strat-fold > ul\.strat\{display:block !important\}/.test(print));
  check("...and the beforeprint handler opens them too, restoring what it found",
    /beforeprint/.test(html) && /afterprint/.test(html) &&
    /pair\[0\]\.open = pair\[1\]/.test(html));
  // ⚠️ THE CARET IS THE INSTITUTION'S NAME (the calm pass made the row toggle
  // the name itself). The first draft of this stylesheet hid .cplfund-caret
  // along with the other controls and printed 119 rows with an empty
  // Institution column. Measured in Chromium before and after.
  check("print never HIDES the caret — it is the institution's name",
    !/cplfund-caret[^{]*\{display:none/.test(print) &&
    /#cplFundingMount \.cplfund-caret\{padding:0/.test(print));
  check("print drops the table's controls, which have no meaning on paper",
    /cplfund-toolbar/.test(print) && /cplfund-colmenu/.test(print) &&
    /cplfund-optin-jump/.test(print) && /input\[type="search"\]/.test(print));
  check("...and the PDF button prints nothing of itself (the control row and the Contents are screen navigation)",
    /\.mh-actions, #contents/.test(print));
  // The College Dashboard's table states its screen minimum INLINE (tableHtml,
  // 2026-09-28), and an inline style outranks every rule but an !important one:
  // before 2026-09-29 the printed table ran 898px wide in a 720px page box.
  check("print releases the table's inline screen minimum, so it fits the page box",
    /#cplFundingMount table\.cplfund-table\{min-width:0 !important\}/.test(print));
  // Sticky headers park over the body text from page two onward; the header
  // group repeats them properly instead.
  check("the table header repeats per page, and sticky is switched off",
    /display:table-header-group/.test(print) && /position:static !important/.test(print));
  check("the widened table returns to the page box on paper",
    /\.wrap, \.wrap\.wide\{max-width:none/.test(print));
}

// ── THE PAGE'S OWN PROSE HONORS THE RETIRED FUNDING VOCABULARY ───────────
// ⚠️ THE TWO EXISTING GUARDS CANNOT SEE THIS PAGE. cpl_funding_calm reads the
// TAB's rendered mount; cpl_funding_earn_retired reads cpl_funding.js's
// source. This page's prose is hand-written markup in a third file, and it
// still said "What it earns tracks the prior-learning credit…" and "the
// priority's share is earned with fewer units" a day after Sam retired the
// word — on the one surface colleges actually read.
//
// Sam's map (2026-09-13): counts toward · qualifies for · demonstrated ·
// remaining. Plus the standing bans: the advance concept (2026-09-01), the
// banking sense of "draw" and "unspent" (2026-09-09), "pool" and "money" for
// the model's total (2026-08-31).
{
  const body = html.slice(html.indexOf("<body"), html.indexOf("</footer>"));
  let prose = body
    .replace(/<script[\s\S]*?<\/script>/g, " ")   // the painter is code, not prose
    .replace(/<!--[\s\S]*?-->/g, " ")             // a comment may name what it retired
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ");
  const BANNED = [
    [/(?<![\w$.-])(un)?earn(s|ed|ing|ings|able)?(?![\w$-])/i, "earn"],
    [/\bpools?\b/i, "pool"], [/\bmoney\b/i, "money"],
    [/\bdraws?\b|\bdrawn\b/i, "draw"], [/\bunspent\b/i, "unspent"],
    [/\bthe dollars\b/i, "the dollars"], [/\badvanc(e|es|ed|ing)\b/i, "advance"],
    [/\bapportion/i, "apportion"],
  ];
  // The statute's own goal (C), "advancing career attainment", is the one
  // allowed sense of the stem (CLAUDE.md, Naming: "'Advancing the priority
  // outcomes' and the statute's 'Advancing career attainment' are the allowed
  // senses"). The intro quotes the four goals, so that phrase is lifted out
  // before the scan; every other advance stays banned.
  prose = prose.replace(/\badvancing career attainment\b/gi, " ");
  const hits = BANNED.filter(([re]) => re.test(prose))
    .map(([re, name]) => name + ' @"' + (prose.match(re) ? prose.slice(
      Math.max(0, prose.search(re) - 40), prose.search(re) + 24).replace(/\s+/g, " ") : "") + '"');
  check("the page's own prose carries no retired funding vocabulary" +
        (hits.length ? " — " + hits.join(" | ") : ""), hits.length === 0);
  // The scan has to be able to fail, or it proves nothing.
  check("...and the scan would catch one (it sees a planted word)",
    BANNED[0][0].test("the college earns its allocation"));
}

// ── the noncredit DECOMPOSITION must be EXPLAINED, not just carried ──
// One pool (2026-08-31): no separate lane — the page states the CR/NC
// decomposition, its restriction, and the origination rule for the
// noncredit-only three. Every figure is written from the payload, so a dial
// change moves the prose.
{
  const ncText = doc.getElementById("nc-body").textContent + " " +
    Array.from(doc.querySelectorAll("#nc-list li")).map((li) => li.textContent).join(" ");
  check("the page states the decomposition's figures — college shares, the trio's origination hold, one window",
    ncText.indexOf(money(D.nc.collegeShares)) !== -1 &&
    ncText.indexOf(money(D.nc.trioHeld)) !== -1 &&
    ncText.indexOf(String(D.nc.ncColleges)) !== -1 &&
    ncText.indexOf(money(D.pool.floor)) !== -1 && ncText.indexOf(money(D.pool.cap)) !== -1);
  // The "No advances" phrase retired 2026-09-01 (Sam: no mention of the
  // advance concept on any funding surface); origination-as-the-earning-rule
  // is the claim that survives.
  check("...and states the restriction and the origination earning rule — without the advance concept",
    /restricted/i.test(ncText) && /originating|origination/i.test(ncText) && !/advance/i.test(ncText));
  // The REQUIREMENT is that the page says the noncredit share stays separately
  // visible — not one phrasing of it. Pinned to a literal sentence, this went
  // red on a register pass that left the claim intact (Sam, 2026-09-01), which
  // is the coupling this repo has now been bitten by three times.
  check("...and says the noncredit share stays visible rather than being merged into the credit figure",
    /(separately|visible)/i.test(ncText) && /credit figure/i.test(ncText));
}

// ── A DIAL CHANGE MUST MOVE THE PAGE ─────────────────────────────────────
// Every check above paints once and reads the result, which proves the figure
// came from the payload but NOT that the payload came from the model. The
// difference is not academic: `_prios()` omitted `factor` from its projection
// until 2026-09-01, the payload defaulted a missing factor to 1, and the page
// printed "all three factors are currently set to 1.0" at every setting — a
// hardcoded claim wearing a computed one's clothes, wrong from the day Year 1
// went to 0.5 and invisible to a single-paint assertion.
//
// So: change a dial through the same layer a curator writes to, repaint, and
// require the page to disagree with itself.
{
  const T = win.CPL_FUNDING_TAB;
  const before = doc.getElementById("t-factors").textContent;
  const repaint = function () {
    win.CPL_PAINT_EXPLAINER(win.CPL_FUNDING_EXPLAINER.buildPayload(T, win.CPL_FUNDING));
  };
  T._setShared({ yearPriorities: { "1": {
    "0": { factor: 0.5, share: 0.34 }, "1": { factor: 0.5, share: 0.33 }, "2": { factor: 0.5, share: 0.33 }
  } } });
  repaint();
  const after = doc.getElementById("t-factors").textContent;
  check("changing the funding factors moves the figure the page prints",
    before !== after && /0\.5/.test(after));
  check("...and the sentence that explains them moves with it, rather than the table alone",
    /0\.5/.test(doc.getElementById("l-factors").textContent));
  check("changing the shares moves the shares row too",
    /34%/.test(doc.getElementById("t-shares").textContent));
  // A MIXED set is the case the single-value sentence must not paper over: with
  // three different factors there is no "all three are set to N" to say.
  T._setShared({ yearPriorities: { "1": {
    "0": { factor: 1.5 }, "1": { factor: 0.5 }, "2": { factor: 1 }
  } } });
  repaint();
  const mixed = doc.getElementById("l-factors").textContent;
  check("mixed factors are stated as a list, never collapsed into a false 'all three'",
    /1\.5/.test(mixed) && /0\.5/.test(mixed) && !/All three/i.test(mixed));
  // Leave the fixture as it was found.
  T._setShared({});
  repaint();
}

// ── the priority COUNT is the model's (Priority 4, 2026-09-22) ────────────
// Three sentences here typed "three" until the day a fourth priority joined;
// the count is painted now, and no typed "three" survives beside it.
{
  const n = win.CPL_FUNDING_TAB._prios(win.CPL_FUNDING.colleges[0].college, "1").length;
  const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven"];
  const body = doc.body.textContent.replace(/\s+/g, " ");
  check("the page states the model's own priority count, painted rather than typed",
    !!doc.getElementById("l-nprio") && doc.getElementById("l-nprio").textContent === WORDS[n]);
  check("no sentence on the page hard-codes 'three priorities', 'All three factors' or 'the three targets'",
    !/\bthree priorities\b|All three factors|the three targets/i.test(body));
  check("one card per priority in the funding outcomes list", doc.querySelectorAll("#prios .prio").length === n);
  // House voice (Sam, 2026-09-16): state what carries the outcome.
  check("a reported outcome's heading states what carries it, with no 'X, not Y'",
    /Reported through statewide work: /.test(body) &&
    !/Reported, not measured/.test(body) && !/rather than a campus measure/.test(body));
}

// ── a failed computation must SAY so, never leave stale figures standing ──
{
  const dom2 = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/funding-model/" });
  const w2 = dom2.window;
  w2.CPL_FUNDING_NO_REMOTE = true;
  w2.scrollTo = function () {};
  w2.eval(fs.readFileSync(path.join(ROOT, "cpl_funding_data.js"), "utf8"));
  w2.eval(fs.readFileSync(path.join(ROOT, "funding_model_payload.js"), "utf8"));
  w2.eval(fs.readFileSync(path.join(ROOT, "cpl_funding.js"), "utf8"));
  // Break the payload builder the way a real regression would.
  w2.CPL_FUNDING_EXPLAINER.buildPayload = function () { throw new Error("boom"); };
  Array.from(dom2.window.document.querySelectorAll("script:not([src])"))
    .map(function (s) { return s.textContent; })
    .forEach(function (code) { w2.eval(code); });
  const msg = (dom2.window.document.getElementById("live-status").textContent || "");
  check("a failed computation is disclosed, not silently left on placeholders",
    /out of date|could not compute/i.test(msg));
}

// ── every payload key the painter reads must still EXIST ──────────────────
// ⚠️ THIS SECTION EXISTS BECAUSE THE PAGE PRINTED "$NaN" TO THE PUBLIC
// (found by Sam, 2026-09-01). The painter read `P.feeder` — a carve-out the
// one-pool model retired on 2026-08-31 — so `hero` and `inst` were
// `number - undefined`, and the "allocated to the 118 institutions" box
// rendered `$NaN` while the prose beside it printed the right figure.
//
// ⚠️ AND EVERY ASSERTION ABOVE PASSED THROUGH IT. They read the page as TEXT:
// no baked payload, every figure carries an id, the disclosure fires. All true,
// all useless here, because none of them ever asks the payload whether a key
// the script names still exists. A static check cannot see a NaN; only the
// arithmetic can.
//
// So this guards the CLASS, not the instance: every `P.<key>` the inline script
// references must be a key the payload actually emits. A future retired dial
// fails here instead of on the public page.
{
  const { JSDOM: J3 } = require("jsdom");
  const dom3 = new J3(
    '<!DOCTYPE html><body><div class="cpl-tab-pane" id="tab-implementation-funding">' +
    '<div class="main-container"><div><h2>CPL Implementation Funding</h2>' +
    '<span id="cplFundTitleLink"></span></div><div id="cplFundingMount">x</div>' +
    "</div></div></body>", { runScripts: "outside-only", url: "https://example.org/" });
  const w3 = dom3.window;
  w3.scrollTo = function () {};
  w3.CPL_FUNDING_NO_REMOTE = true;
  w3.eval(fs.readFileSync(path.join(ROOT, "cpl_funding_data.js"), "utf8"));
  w3.eval(fs.readFileSync(path.join(ROOT, "cpl_funding.js"), "utf8"));
  const T3 = w3.CPL_FUNDING_TAB;
  T3.boot();
  const D3 = require(path.join(ROOT, "funding_model_payload.js"))
    .buildPayload(T3, w3.CPL_FUNDING);

  const poolKeys = Object.keys(D3.pool);
  const inlineRaw = html.split(/<script(?![^>]*\ssrc=)[^>]*>/i).slice(1)
    .map(function (c) { return c.split(/<\/script>/i)[0]; }).join("\n");
  // Scan CODE, not commentary. The comment explaining this very defect names
  // the retired key, and a scan that reads prose would fail on its own
  // post-mortem — the same shape as the spelling rule that corrected the words
  // documenting it. Strip block comments, then line comments (leaving `://` in
  // URLs alone).
  const inline = inlineRaw
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1");
  const referenced = Array.from(new Set(
    (inline.match(/\bP\.([A-Za-z_][A-Za-z0-9_]*)/g) || [])
      .map(function (m) { return m.slice(2); })));
  const missing = referenced.filter(function (k) { return poolKeys.indexOf(k) < 0; });
  check("the painter references at least one payload pool key (the scan works)",
    referenced.length > 0);
  check("EVERY pool key the painter reads still exists in the payload — a "
        + "retired dial fails here, not as $NaN on the public page"
        + (missing.length ? " [missing: " + missing.join(", ") + "]" : ""),
    missing.length === 0);

  // The figure that actually broke, asserted against the model's own authority
  // rather than against the arithmetic that produced it.
  const instBox = D3.pool.one_time - D3.pool.admin - D3.pool.scaling;
  check("what reaches institutions is a real number, not NaN",
    Number.isFinite(instBox));
  check("...and it equals the model's own net_college figure",
    Math.round(instBox) === Math.round(D3.net_main));
  check("the destinations sum to the appropriation, by construction",
    Math.round(instBox + D3.pool.scaling + D3.pool.admin)
      === Math.round(D3.pool.one_time));
  // TWO DESTINATIONS (Sam, 2026-10-01: "combine in one box the Projects &
  // Supports with Staff funding together with projects in one value"), and the
  // average in the middle of the range row with its credit and noncredit split.
  // Since 2026-10-14 the appropriation shares their row ("the 3 funding boxes
  // ... the same width and on the same row"), so the row holds three boxes:
  // the appropriation, then the two destinations, and still no staff box.
  const money0 = (n) => "$" + Math.round(n).toLocaleString("en-US");
  // The page's own payload, painted now: earlier blocks moved its dials.
  const Dp = win.CPL_FUNDING_EXPLAINER.buildPayload(win.CPL_FUNDING_TAB, win.CPL_FUNDING);
  win.CPL_PAINT_EXPLAINER(Dp);
  const rowFigs = Array.from(doc.querySelectorAll(".figs .fig"));
  check("the statewide box is ONE figure: projects and technology plus the two posts, and no staff box beside the appropriation and its two destinations",
    rowFigs.length === 3 && !!rowFigs[0].querySelector("#f-total") && !!rowFigs[1].querySelector("#f-inst") &&
    !!rowFigs[2].querySelector("#f-proj") && !doc.getElementById("f-staff") &&
    doc.getElementById("f-proj").textContent === money0(Dp.pool.scaling + Dp.pool.admin) &&
    doc.getElementById("f-inst").textContent === money0(Dp.pool.one_time - Dp.pool.admin - Dp.pool.scaling));
  check("the range row's middle box is the AVERAGE, not the median, and no box says Typical",
    doc.getElementById("r-avg").textContent === money0(Dp.avg) && !doc.getElementById("r-med") &&
    !/Typical/i.test(doc.querySelector(".range").textContent));
  check("...its credit and noncredit split comes from the engine and sums to the average",
    D3.avgCr + D3.avgNc === D3.avg && D3.avgNc > 0 && D3.avgCr > D3.avgNc &&
    doc.getElementById("r-avg-s").textContent.indexOf(money0(Dp.avgCr) + " credit and " + money0(Dp.avgNc) + " noncredit") === 0);
  check("...and the noncredit average is the statewide noncredit total over the institutions",
    Math.abs(D3.avgNc - D3.nc.face / D3.rows.length) <= 1);
  check("the sentence under the row names the median as a figure, painted from the engine",
    doc.getElementById("f-med").textContent === money0(Dp.median));
}

// ── section curation: renaming and hiding, from the tab's OWN maps ─────────
// Sheet item 8 (Sam, 2026-09-09). Rename and Hide ride sectionShell() on the
// tab, which this page does not use — its sections are hand-written markup. So
// it reads T.sectionCuration(), the tab's own resolver over the same `titles`
// and `secHidden` maps, rather than a second copy of the lookup. What this
// guards:
//
//   * The section a curator hides on the tab is hidden HERE. Before item 9 two
//     public pages rendered this model and only one honored a hide, so a
//     college could be shown what the CO had decided to withhold.
//   * Un-renaming restores the HOUSE title. The h2 is replaced in place, so a
//     naive implementation loses the original on the first rename and leaves
//     whatever the last override said forever after.
//   * A typed title is escaped. A curator types plain text on a page every
//     visitor reads.
{
  const T2 = win.CPL_FUNDING_TAB;
  // `outcomes` added 2026-09-15 (Sam: "a brief integration of the priorities
  // and timeline"). The three priorities and the milestone list moved out of
  // the two folds that held them into one open section between the table and
  // the steps.
  // 2026-10-15 (Sam's My College mockup): the institutions first, then the
  // introduction; the Timeline follows the outcomes, carrying the dates.
  // 2026-10-15 (Sam's calls 2 and 3 on the one public page): the Contents is a
  // block, first; the Introduction joins before the Overview; the Timeline
  // takes its own id.
  const IDS = ["contents", "institutions", "intro", "lede", "outcomes", "timeline", "allocation", "qualify",
               "earning", "choices", "questions"];
  const secs = Array.from(doc.querySelectorAll("[data-fsec]"));
  check("every section carries a data-fsec id, in page order",
    secs.length === IDS.length &&
    secs.every((s2, i2) => s2.getAttribute("data-fsec") === IDS[i2]));
  // Sam, 2026-10-28: "you can remove the footer and its language from the public funding page."
  check("the footer and its language are gone (Sam, 2026-10-28)",
    !doc.querySelector("footer") &&
    !/working draft for discussion|Where these numbers come from/.test(doc.body.textContent));

  // ⚠️ AN EXPLAINER SECTION MAY NOT SHARE AN ID WITH A TAB SECTION. This is
  // not tidiness — curation is id-keyed, so
  // a shared id means a curator's rename or hide on the TAB silently reaches
  // this page. `outcomes` shipped for one commit as `priorities`, which is a
  // tab section carrying the LIVE override "Funding Outcomes of Ed. Code
  // §78093.2(d)(1)": the explainer's own h2 was replaced by it, and hiding the
  // tab's priorities section hid this one too. Reproduced against the stored
  // value before the rename.
  //
  // `timing` was the one deliberate collision — one subject, one switch — until
  // Sam's call 2 (2026-10-15: the page keeps its own order, titles, hidden
  // blocks and text). The page's Timeline is `timeline` now, and no id is shared.
  {
    // ⚠️ THE TAB'S IDS ARE READ FROM THE SOURCE, not copied here. A typed copy
    // is the same mistake one level up: the tab adds a section, this list does
    // not, and the guard goes quiet about exactly the id that was just added.
    const tabSrc = fs.readFileSync(path.join(ROOT, "cpl_funding.js"), "utf8");
    const m = tabSrc.match(/var SECTION_HOUSE_ORDER = \[([\s\S]*?)\];/);
    const TAB_IDS = m ? (m[1].match(/"([a-z_]+)"/g) || []).map((q) => q.slice(1, -1)) : [];
    check("the tab's own section ids were read out of the source (the scan has input)",
      TAB_IDS.length >= 8 && TAB_IDS.indexOf("priorities") >= 0);
    const collisions = IDS.filter((id) => TAB_IDS.indexOf(id) >= 0);
    check("no explainer section shares an id with a tab section" +
          (collisions.length ? " — collides: " + collisions.join(", ") : ""),
      collisions.length === 0);
    // The scan has to be able to fail, or it is decoration: the tab's `timing`
    // stands in for an explainer id here, and the detector must see it.
    check("...and the collision scan actually detects one (fed the tab's `timing`)",
      IDS.concat(["timing"]).filter((id) => TAB_IDS.indexOf(id) >= 0).join(",") === "timing");
  }

  const qualify = doc.querySelector('[data-fsec="qualify"]');
  const house = qualify.querySelector("h2").textContent;
  check("with no overrides, the house titles render and nothing is hidden",
    /Eligibility requirements/.test(house) && secs.every((s2) => !s2.hidden));

  // Sam, 2026-09-29 (open-asks sheet 3, card 6): "Colleges will be funded for FTES that meet
  // the priority outcomes. The full outcomes-based funding is available within the two-year
  // window once minimum conditions are met." The note says that, and names no reserve.
  const reqNote = qualify.querySelector(".note");
  const reqNoteText = reqNote ? reqNote.textContent.replace(/\s+/g, " ") : "";
  check("the Minimum conditions note states Sam's premise of 2026-09-29",
    /for the FTES that meet the priority outcomes, up to its max award/.test(reqNoteText) &&
    /receives its full outcomes-based funding within the two-year window/.test(reqNoteText));
  check("...and names no reserve, no kept award, no baseline and no confirmation alone",
    !!reqNoteText && !/reserve|keeps its full award|confirms local participation|baseline/i.test(reqNoteText));
  const instHead = doc.querySelector('[data-fsec="institutions"] h2');
  check("the institution table's heading covers the Max and Curr columns alike",
    !!instHead && instHead.textContent.trim() === "Funding by institution");

  // The page's own titles since call 2: `pubTitles`, never the tab's `titles`.
  T2._setShared({ pubTitles: { qualify: "Baseline <b>requirements</b>" }, titles: { lede: "A tab rename" },
                  secHidden: { timeline: true } });
  win.CPL_CURATE_SECTIONS();
  check("a rename of this page's block reaches it, escaped rather than rendered",
    qualify.querySelector("h2").textContent === "Baseline <b>requirements</b>" &&
    !qualify.querySelector("h2 b"));
  check("...and a tab rename under the same word never does (the page's titles are its own)",
    doc.querySelector('[data-fsec="lede"] h2').textContent === "Overview");
  check("a block hidden on this page is hidden",
    doc.querySelector('[data-fsec="timeline"]').hidden === true &&
    doc.querySelector('[data-fsec="qualify"]').hidden === false);

  T2._setShared({});
  win.CPL_CURATE_SECTIONS();
  check("clearing the override restores the HOUSE title, not the last one typed",
    qualify.querySelector("h2").textContent === house);
  check("and un-hiding brings the section back",
    doc.querySelector('[data-fsec="timeline"]').hidden === false);

  // ── THE GUARD THAT WAS MISSING (Sam, 2026-09-11) ──────────────────────
  //
  // ⚠️ Every check above writes the id it then reads — `{ titles: { qualify } }`
  // straight into the shared map — so together they prove the RESOLVER works
  // and say nothing about whether a curator can ever reach that id. They
  // could not: `timing` was the ONLY id these seven shared with the tab's own
  // section set, and it collided by coincidence of naming. Six of the seven
  // sections on this page therefore honored a rename and a hide that no
  // control anywhere could produce. A guard that supplies its own input can
  // only test the half after the input.
  //
  // So: the tab DECLARES this page's sections (PUBLIC_SECTIONS), and the
  // declaration has to agree with the markup — in membership AND in order,
  // because the declared order is what "Restore the default order" restores to.
  check("the tab's declared public sections ARE this page's sections, in page order",
    typeof T2.publicSectionOrder === "function" &&
    T2.publicSectionOrder().join(",") === IDS.join(","));

  // The reorder appends each block to their shared parent, which is only
  // correct while that parent holds the blocks and nothing else. The day a
  // banner is added inside <main>, this loop would move it to the top. The
  // Contents is a block since call 2, so it moves with the others on purpose.
  const main = doc.querySelector('[data-fsec="lede"]').parentNode;
  check("the blocks' parent holds the blocks and nothing else",
    main.tagName === "MAIN" &&
    Array.from(main.children).length === IDS.length &&
    Array.from(main.children).every(function (el) { return el.hasAttribute("data-fsec"); }));

  const fsecOrder = function () {
    return Array.from(doc.querySelectorAll("[data-fsec]"))
      .map(function (el) { return el.getAttribute("data-fsec"); });
  };
  T2._setShared({ pubSecOrder: ["timeline", "lede"] });
  win.CPL_ORDER_SECTIONS();
  const reordered = fsecOrder();
  check("a curator's order MOVES the sections on this page",
    reordered[0] === "timeline" && reordered[1] === "lede");
  check("...the ones not named append in the page's own order, none lost or doubled",
    reordered.length === IDS.length &&
    reordered.slice(2).join(",") ===
      IDS.filter(function (id) { return id !== "timeline" && id !== "lede"; }).join(",") &&
    reordered.slice().sort().join(",") === IDS.slice().sort().join(","));

  T2._setShared({});
  win.CPL_ORDER_SECTIONS();
  check("clearing it restores the order the page ships with",
    fsecOrder().join(",") === IDS.join(","));
}

{
  // ── THE PUBLIC VIEW'S PROGRESS LINES, PORTED (Sam, sheet 14 card 6, 2026-10-01) ──
  // "Port": colleges read the explainer, so each priority carries the statewide
  // target, its price and its progress, and each minimum condition its count,
  // from the tab's _publicProgress (the figures its Public view prints).
  const T3 = win.CPL_FUNDING_TAB;
  check("p1 the tab exposes _publicProgress and the payload carries it",
    typeof T3._publicProgress === "function" && !!D.progress && D.progress.prios.length === D.prios.length);
  // The baked defaults still carry the legacy headcount priorities; the page
  // states no student target from them (Sam, 2026-09-15: headcount is not a metric).
  check("p1b no target counted in students, even from the baked defaults",
    !/students statewide/.test(doc.getElementById("prios").textContent));
  // The stored config (cpl_funding_config, md5 e21658f9, read 2026-10-01):
  // Scenario 2, Access and Completion, both FTES priorities at factor 0.5.
  T3._setConfig(JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "fixtures", "cpl_funding_config_e21658f9.json"), "utf8")));
  const D3 = win.CPL_FUNDING_EXPLAINER.buildPayload(T3, win.CPL_FUNDING);
  win.CPL_PAINT_EXPLAINER(D3);
  const prog = Array.from(doc.querySelectorAll("#prios .prio")).map((el) =>
    Array.from(el.querySelectorAll(".prog")).map((x) => x.textContent));
  const P0 = D3.progress.prios[0];
  check("p2 under the stored config every priority card carries a target line and a progress line",
    prog.length === D3.prios.length && prog.length === 2 && prog.every((x) => x.length === 2 && /^Target: /.test(x[0]) && /^Progress: /.test(x[1])));
  // The statewide target is the institutions' targets added up (Sam, sheet 19
  // card 2, 2026-10-02: "sum"), 4,366.7; the division, $12,620,154 / $2,824.82,
  // is 4,467.6, and the maximum award accounts for the difference.
  check("p2b ...the engine's figures: Access 4,366.7 CPL FTES at $2,824.82 against $12,620,154",
    prog[0][0].indexOf("Target: 4,366.7 CPL FTES statewide") === 0 && prog[0][0].indexOf("at an FTES reimbursement rate of $2,824.82 (the $5,649.63 base rate times a factor of 0.5)") > 0
      && Math.round(P0.totalPossible) === 12620154);
  check("p3 the target line is the engine's: statewide FTES, its semester units, the price, the rate and the factor",
    prog[0][0] === "Target: " + P0.target.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) +
      " CPL FTES statewide, about " + Math.round(P0.units).toLocaleString("en-US") + " semester units, at an FTES reimbursement rate of $" +
      P0.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " (the $" +
      P0.rate.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " base rate times a factor of " +
      (+P0.factor).toFixed(1) + "). The institutions' targets add up to this figure; the maximum award lowers the targets of the seven institutions that reach it.");
  // Sheet 19 card 2 ("sum"): the count is the model's, and the film's slide
  // prints the target and the count the model gives the PUBLISHED scenario
  // (figures.json, read from the live config), which this page's fixture
  // (Scenario 2) no longer is since Scenario 3 was published (S439).
  const filmCfg = JSON.parse(/CFG=(\{[\s\S]*?\}),EXPLAINER=/.exec(fs.readFileSync(path.join(ROOT, "prototype", "funding_video", "funding_in_motion_s2.html"), "utf8"))[1]);
  const FIG = JSON.parse(fs.readFileSync(path.join(ROOT, "prototype", "funding_video", "figures.json"), "utf8"));
  const pubFig = FIG.scenarios[FIG.published];
  check("p3b the explainer and the film print the engine's target and its count of institutions at the maximum",
    D3.atMax === 7 && filmCfg.how.capped === pubFig.capped &&
      pubFig.priorities.every((x, i) => filmCfg.how.rows[i] && filmCfg.how.rows[i][3] === Math.round(x.target * 10) / 10));
  // rendered text only: the page's own script names `pr.price`, an identifier
  const vis = doc.body.cloneNode(true);
  vis.querySelectorAll("script, style, template").forEach((e) => e.remove());
  const priceHits = (vis.textContent.match(/.{0,80}\b(pric(e|ed|es|ing)|premium)\b.{0,40}/gi) || []);
  check("p3c the page never says price, priced or premium (Sam, 2026-10-02)" + (priceHits.length ? " — " + priceHits.join(" | ") : ""),
    priceHits.length === 0);
  check("p4 the progress line is the Public view's Demonstrated of Total Possible, or TBA",
    P0.demonstrated == null ? prog[0][1] === "Progress: TBA."
      : prog[0][1].indexOf(money(P0.demonstrated) + " of the " + money(P0.totalPossible) + " Total Possible") > 0);
  // Sheet 19 card 2 ("sum"): the target is the institutions' targets added up,
  // so the target times the price falls short of the Total Possible by what the
  // maximum award trims from the capped institutions (it would equal it with no
  // institution at the maximum).
  check("p5 the target times the price is at most the Total Possible, for each FTES priority",
    D3.progress.prios.every((x) => !x.ftes || (x.target > 0 && x.target * x.price <= x.totalPossible + 1)));
  check("p6 no glyph in the ported lines (plain words: times, about)", prog.every((x) => !/[×≈—]/.test(x.join(" "))));
  // The counts arrive with MAP's eligibility read, which ends in render() and
  // fires onModelChange; the page repaints and the counts appear.
  const names = win.CPL_FUNDING.colleges.slice(0, 7).map((c) => c.college);
  const coord = {}, optin = {};
  names.forEach((n) => { coord[n] = true; });
  names.slice(0, 3).forEach((n) => { optin[n] = true; });
  T3._setElig({ coordOk: true, coord: coord, optin: optin });
  win.CPL_PAINT_EXPLAINER(win.CPL_FUNDING_EXPLAINER.buildPayload(T3, win.CPL_FUNDING));
  const reqs = Array.from(doc.querySelectorAll("#req-list li")), D4 = win.CPL_FUNDING_EXPLAINER.buildPayload(T3, win.CPL_FUNDING);
  const counts = reqs.map((li) => (li.querySelector(".req-count") || {}).textContent || "");
  const total = T3._publicProgress().conditions.filter(Boolean)[0].of;
  check("p7 the coordinator condition carries its count from MAP",
    counts.some((t) => t.indexOf("7 of " + total + " colleges have one on file in MAP") >= 0));
  check("p8 the confirmation condition carries its count",
    counts.some((t) => t.indexOf("3 of " + total + " colleges have confirmed so far.") >= 0));
  check("p9 each condition's own words still lead its line, ending in a period before the count",
    reqs.length === D4.requirements.items.length && reqs.every((li, i) => li.textContent.indexOf(D4.requirements.items[i]) === 0));
}

// ── THE PUBLIC PAGE IS BYTE FOR BYTE UNCHANGED BY THE AUDIENCE CHIPS ──────
// Sam, 2026-12-10, 7:36 AM PT: colleges use this page now, so #4513 PR 1 (the
// tab's editors say where their words show) must not change it at all. The
// page is rendered twice: with cpl_funding.js as shipped, and with its chip,
// receipt, label and style emitters turned off in the source. The two
// documents, head and body, must be the same string. A chip drawn on a public
// rendering, or its style injected into the page's head, fails here.
{
  const src = fs.readFileSync(path.join(ROOT, "cpl_funding.js"), "utf8");
  const OFF = [
    ["function audienceChipHtml(key) {", 'function audienceChipHtml(key) { return "";'],
    ["function textSaveReceiptHtml(key) {", 'function textSaveReceiptHtml(key) { return "";'],
    ["function ensureAudienceCss() {", "function ensureAudienceCss() { return;"],
    ["function textShowsPublic(key) {", "function textShowsPublic(key) { return false;"],
    ["function editorLabel(key) {", "function editorLabel(key) { return (TEXT_BLOCKS[key] || { label: key }).label;"]
  ];
  let off = src;
  const found = OFF.every(function (r) { const n = off.split(r[0]).length - 1; off = off.replace(r[0], r[1]); return n === 1; });
  check("the chip emitters this guard turns off each exist once in cpl_funding.js", found);
  function publicDoc(engine) {
    const d = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/funding-model/" });
    const w = d.window;
    w.CPL_FUNDING_NO_REMOTE = true;
    w.scrollTo = function () {};
    w.eval(fs.readFileSync(path.join(ROOT, "cpl_funding_data.js"), "utf8"));
    w.eval(fs.readFileSync(path.join(ROOT, "funding_model_payload.js"), "utf8"));
    w.eval(engine);
    Array.from(w.document.querySelectorAll("script:not([src])")).forEach(function (s) { w.eval(s.textContent); });
    return w.document.documentElement.outerHTML;
  }
  const withChips = publicDoc(src), without = publicDoc(off);
  check("the public page's DOM is byte-identical with and without the audience chips (#4513 PR 1, Sam's 7:36 AM rule)",
    withChips.length > 100000 && withChips === without);
  check("...and carries no chip, receipt or Preview link", !/data-audience|data-textreceipt|data-textpreview|data-audnote|cpl-funding-aud-css/.test(withChips));
}

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
