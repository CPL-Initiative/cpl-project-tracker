// CPL Implementation Funding — what a reader of the institution table can and
// cannot see. Born from two of Sam's 2026-08-23 reports (priority columns
// named "P1" and nothing else; a gated college with nothing earned saying
// nothing at all), re-aimed 2026-08-31 at the ONE-POOL table (adopted that
// day; tests/cpl_funding_one_pool.test.js is the anchor suite):
//
// (1) THE PRIORITY NAME RIDES THE ROW THE READER ACTUALLY SEES.
//     Sam's original ask — "add the main title to them (e.g., P1 Access)" —
//     was about the P1/P2/P3 table columns. Those columns are RETIRED (the
//     locked mock / R6, 2026-08-31): per-priority detail lives in each row's
//     expand, whose 7-column table names every priority row with its ordinal
//     AND its title ("Priority 1 Access"), and the priority cards name theirs
//     the same way. The title stays OPTIONAL: `yearPriorities` is a sparse
//     overlay, so a slot with no title must fall back to the ordinal alone,
//     never print "Priority 3 undefined".
//
// (2) A GATED COLLEGE WITH NOTHING EARNED SAID NOTHING AT ALL.
//     "Why don't Cosumnes and Grossmont and others have the opt in to begin
//     earning note?" The prompt keyed on `held > 0.5` — the SIZE of the
//     withheld figure — so a college that is gated but whose earnable amount
//     computes to zero rendered no prompt, no explanation, an ordinary-looking
//     row. The prompt is driven by the GATE, and under one pool the money
//     cells it rides are the CR award / NC award pair.
//     Since the College Dashboard (Sam, 2026-09-28) the prompt is the row's
//     Confirm chip, driven by the participation state, and the Curr columns
//     read the released figure: $0 while gated, never a held one.
//
// (3) THE S215 REACTION RULINGS — the one-row shape (Sam, 2026-08-31, the
//     locked mock's own comment): "Low-key rows: nothing bold, FTES and
//     funding centered, the rightmost column right-justified." Chips are
//     ghosted words; the SYSTEM row alone stays bold. The College Dashboard
//     (2026-09-28) centers every funding column, the last one included.
//
// Run from repo root: `npm test` (or `node tests/cpl_funding_row_legibility.test.js`).
const { check, freshDom, boot, D, consumerSrc, finish } = require("./lib/cpl_funding_harness.js");
const { NPRIO, drillOf, rowById } = require("./lib/cpl_funding_harness.js");

// Open one institution row's expand through the public path (the caret) and
// return its detail row. The click re-renders the table, so the row is
// re-queried after the toggle.
function openDetail(window, doc, name) {
  const find = () => Array.from(doc.querySelectorAll("#cplFundTable tbody tr.cplfund-row"))
    .find((r) => r.textContent.indexOf(name) !== -1);
  const row = find();
  if (!row) return null;
  row.querySelector(".cplfund-caret").dispatchEvent(new window.Event("click", { bubbles: true }));
  const row2 = find();
  const det = row2 && row2.nextElementSibling;
  return det && det.classList.contains("cplfund-detail") ? det : null;
}

// ─────────────────────────────────────────────────────────────────────────────
// L1 — the priority rows carry their ordinal and their name
// ─────────────────────────────────────────────────────────────────────────────
{
  const { window } = freshDom();
  const doc = boot(window);
  const T = window.CPL_FUNDING_TAB;

  // The retired surface first: no P1/P2/P3 table columns, no priority cells
  // in the institution table (R6 / the locked mock, 2026-08-31 — the detail
  // moved into the expand).
  check("the P1/P2/P3 table columns stay retired (R6, 2026-08-31)",
    ![...doc.querySelectorAll("#cplFundTable th")].some((th) => /^P\d/.test(th.textContent.trim())) &&
    doc.querySelectorAll("#cplFundTable td.cf-prio").length === 0);

  const det = openDetail(window, doc, "Bakersfield");
  // Since round 8 (Sam, 2026-09-29) each priority is a row of the college
  // table itself; its name is the first cell, under the band's "Priority
  // outcomes".
  const prioTds = det && det.previousElementSibling
    ? drillOf(doc, det.previousElementSibling).cells.map((c) => (c.college ? c.college.td : null))
    : [];
  const prioCells = prioTds.map((td) => (td ? td.textContent.replace(/\s+/g, " ").trim() : ""));
  check("the expand has one priority row per priority", prioCells.length === NPRIO);
  // "Priority 1: Access" until 2026-10-25; since Sam's S480 ask ("CR Priority 1
  // [access chip]") the outcome reads as a chip, and a title that only repeats
  // it drops. The ordinal still never stands alone: a title or a chip follows.
  check("each carries its ordinal AND its name, not the ordinal alone",
    prioCells.length === NPRIO && prioCells.every((t) => /^Priority \d+(: | )\S/.test(t)) &&
    prioTds.every((td) => !!td && (!!td.querySelector(".cf-goalchip") || /: \S/.test(td.textContent))));
  check("no priority row prints an undefined title",
    prioCells.every((t) => !/undefined|null/i.test(t)));
  // The name must be the priority's own, not a positional guess.
  const names = T._prios ? T._prios(D.colleges[0].college, "1") : null;
  check("the row name matches the priority the row represents",
    !names || prioCells.every((t, i) => {
      const nm = names[i] && names[i].title;
      return !nm || t.indexOf(nm) !== -1;
    }));
  // The statewide priority CARDS name theirs in one heading — "Priority 1 ·
  // (A) Access" since 2026-09-24: the ordinal, a middot, then the outcome's
  // key and the name (the outcome's own, or the curator's custom title).
  const cardH4s = Array.from(doc.querySelectorAll(".cplfund-prio .p h4"));
  const headName = (h) => {
    const n = h.querySelector(".cplfund-cardhead-name");
    const s = h.querySelector("select.cplfund-cardhead-sel");
    return n ? n.textContent.trim() : (s && s.selectedIndex >= 0 ? s.options[s.selectedIndex].textContent.trim() : "");
  };
  check("the priority cards pair the ordinal with the outcome in one heading",
    cardH4s.length === NPRIO && cardH4s.every((h) => {
      const numSpan = h.querySelector(".cplfund-prio-num");
      return !!numSpan && /^Priority\s*\d+/.test(numSpan.textContent.trim()) &&
        !!numSpan.nextSibling && /·/.test(numSpan.nextSibling.textContent) && headName(h) !== "";
    }));

  // ───────────────────────────────────────────────────────────────────────────
  // L4 — the S215 one-row rulings (Sam, 2026-08-31): "Low-key rows: nothing
  // bold, FTES and funding centered, the rightmost column right-justified."
  // Verified on COMPUTED style so the mechanism (a class, an nth-child rule)
  // stays free to change while the ruling holds.
  // ───────────────────────────────────────────────────────────────────────────
  const row = doc.querySelector("#cplFundTable tbody tr.cplfund-row");
  const tds = Array.from(row.querySelectorAll("td"));
  const cs = (el) => window.getComputedStyle(el);
  const isBold = (w) => w === "bold" || w === "bolder" || parseInt(w, 10) >= 600;
  check("no institution-row CELL is bold any more (the bold money column is gone with the pair)",
    doc.querySelectorAll("#cplFundTable td.tot").length === 0 &&
    tds.every((td) => !isBold(cs(td).fontWeight)));
  // The NAME too — the ruled mock's `.who` is weight 400 ("nothing bold").
  // Reaction round 2 landed the CENTERING half of this ruling (anchor D23);
  // the name still renders in <strong>. If keeping the bold name is a
  // deliberate carve-out from "nothing bold", this is the check to retire —
  // with the ruling, not around it.
  const nameEl = row.querySelector("td.t strong") || row.querySelector("td.t");
  check("the institution name is non-bold (Sam's 'nothing bold' row ruling, 2026-08-31)",
    !isBold(cs(nameEl).fontWeight));
  // FTES and funding centered; the rightmost VISIBLE column (NC award —
  // Working adults* is hidden by default) right-justified. Computed style, so
  // the mechanism (th.c/td.c today) stays free to change while the ruling
  // holds. Cells are located by their header's data-sort key, never by index.
  const colTd = (key) => {
    const ths = Array.from(doc.querySelectorAll("#cplFundTable thead th"));
    const i = ths.findIndex((th) => th.getAttribute("data-sort") === key);
    return i >= 0 ? tds[i] : null;
  };
  check("CR FTES · NC FTES and the six funding columns are CENTERED (Sam's ruling)",
    ["cr_ftes", "nc_ftes", "cr_award", "cr_current", "nc_award", "nc_current", "total"].every(
      (k) => colTd(k) && cs(colTd(k)).textAlign === "center"));
  check("...and Curr Total Funds, the rightmost visible column, is centered too (2026-09-28)",
    !!colTd("current_total") && cs(colTd("current_total")).textAlign === "center");
  // The SYSTEM row alone keeps its weight (the mock keeps it bold), and chips
  // are ghosted words at normal weight.
  // A plain chip (No NC; the NC only identity chip left 2026-12-16) stays a normal-weight word; the Base / Cap
  // chip is Sam's 2026-09-28 mockup design, a small bordered word.
  check("the SYSTEM row alone stays bold; chips stay ghosted words",
    isBold(cs(doc.querySelector("tr.cplfund-systemrow td")).fontWeight) &&
    (function () {
      const chip = doc.querySelector(".cplfund-chip:not(.cf-boundchip)");
      return !!chip && !isBold(cs(chip).fontWeight);
    })());
}

// ─────────────────────────────────────────────────────────────────────────────
// L2 — a missing title falls back to the bare ordinal
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ READ BEFORE CHANGING THIS BLOCK. The first draft (of the P-column era)
// stripped `title` from every entry of `year_priorities` and asserted bare
// ordinals came out. It FAILED — and the code was right, the test was wrong:
// `yearPriorities` is a sparse overlay, but `prioTitle()` falls back to
// `DEFAULT_PRIORITY_TITLES` keyed on the priority's SOURCE index, so a title
// is always supplied for the three baked slots. An empty title is only
// reachable by ADDING a priority beyond the baked defaults, which is why the
// guard stays. Assert the guard's existence in the source, and the property
// that actually holds at runtime.
{
  // rowNameHtml() since 2026-10-25 (S480): the title, unless it only repeats the
  // outcome, then the chips.
  check("the detail row appends a name only when there is one",
    /esc\(label\) \+ \(t \? ": " \+ esc\(t\) : ""\) \+ goalChipsHtml\(keys\)/.test(consumerSrc));
  check("the title fallback keys on the priority's SOURCE index, not its position",
    /DEFAULT_PRIORITY_TITLES\[srcIdx\(prioSlot\(slot\), i\)\] \|\| ""/.test(consumerSrc));
  // The runtime property: every title the model yields is non-empty, so no
  // row can currently render a dangling ordinal-plus-nothing.
  const { window } = freshDom();
  boot(window);
  const T = window.CPL_FUNDING_TAB;
  const titles = T._prios ? T._prios(D.colleges[0].college, "1").map((p) => p.title) : [];
  check("every priority resolves to a non-empty title today (the fallback works)",
    titles.length === 0 || titles.every((t) => typeof t === "string" && t.trim() !== ""));
}

// ─────────────────────────────────────────────────────────────────────────────
// L3 — the opt-in prompt is driven by the GATE, not by the withheld amount
// ─────────────────────────────────────────────────────────────────────────────
// The harness has no coordinator/participation feed, so the gate reads PENDING
// and no row is blocked — which is why this defect could never be reproduced by
// rendering the table offline. Assert on the function's contract instead: it is
// exported through the same module surface the table calls. Under one pool the
// money cells are the CR award / NC award pair (crAwardCellHtml /
// ncAwardCellHtml) — both must pass the college's gate state.
{
  const src = consumerSrc;
  const fnBody = (name) => (src.match(new RegExp("function " + name + "\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}")) || [""])[0];
  // Since the College Dashboard (Sam, 2026-09-28) no award cell carries a
  // qualifying line or a prompt: the row's Confirm chip is the prompt, and it
  // keys on the participation state, never on the size of a withheld figure.
  check("the award cells' qualifying line is retired (earnedSubHtml is gone)",
    !/function earnedSubHtml\(/.test(src) && fnBody("totalFundsCellHtml") !== "" &&
    fnBody("totalFundsCellHtml").indexOf("sub") === -1);
  check("...and the prompt is the Confirm chip, which fires on the participation state alone",
    // Since 2026-10-27 the chip also stands down while a request waits for a MAP
    // team reviewer (optinPending): still the participation state, never a figure.
    /if \(partShown\(\) && !ELIG\.optin\[c\.college\] && !optinPending\(c\.college\)\)/.test(fnBody("rowChips")) &&
    fnBody("rowChips").indexOf("earned_withheld") === -1);
  // `cellFig` reads the span the award covers (the window under Combined
  // funding, the viewed year under Annual, 2026-09-27).
  // Round 9 (Sam, 2026-09-29): a gated row's Curr cells read the computed
  // figure, in gray, through GATED_FIELD; the Total Funds cell never does.
  // Since 2026-10-29 (the CSM team) one rule, curFig, reads a row and a sum alike:
  // the qualifying part and the gray part together, both for the award's span.
  check("the Funds Qualified So Far cells read the figure for the award's span: qualifying, or computed in gray while gated",
    /f = curFig\(row, "earned_cr"\)/.test(fnBody("curCellHtml")) &&
    /f = curFig\(row, "earned_total"\)/.test(fnBody("curCellHtml")) &&
    /released = cellFig\(row, field\), held = cellFig\(row, heldF\)/.test(fnBody("curFig")) &&
    fnBody("totalFundsCellHtml").indexOf("earned_withheld") === -1);
  check("and the pair cells repeat no qualifying line or prompt",
    fnBody("crAwardCellHtml") !== "" && fnBody("ncAwardCellHtml") !== "" &&
    fnBody("crAwardCellHtml").indexOf("earnedSubHtml(") === -1 &&
    fnBody("ncAwardCellHtml").indexOf("earnedSubHtml(") === -1);
  // A gated college with nothing withheld must NOT be told money is held.
  // ⚠️ Guards the BRANCH, not the wording. This pinned the literal call-to-action
  // string, so it went red when Sam changed "opt in" to "confirm participation"
  // (2026-08-27) — a rename that says nothing about whether the figure is
  // conditional, which is what this assertion exists for. The words are guarded
  // where they are RENDERED, by cpl_funding_gate_ledger_public S5. The
  // formatter is earnedMoney() since 2026-09-03 (exact whole dollars on every
  // page since 2026-11-24); either formatter satisfies the BRANCH.
  // Sam, 2026-09-28: no mention of held funding on screen at all; the CSV's
  // Withheld column is the one place the reserve reads.
  check("no cell renders a held figure (no 'held $X' anywhere in the renderer)",
    !/"held " \+ (?:fmtMoney|earnedMoney)\(/.test(src) && /"Withheld \(minimum conditions not met\)"/.test(src));
  // The old unconditional wording would have printed "held $0" after the
  // deadline for exactly the colleges this change is for.
  check("no branch can emit a bare `held $0`",
    !/due \? "held " \+ (?:fmtMoney|earnedMoney)\(held\)/.test(src));
}

finish();
