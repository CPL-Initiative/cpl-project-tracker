// college_activity.js — every column of the College Activity table sorts, and a sort
// only sorts (Sam, 2026-12-16: "Make every column sortable, including Trans. Rate,
// Criteria and Last Activity"; "A sort should only sort, and any filter chip needs a
// visible way to clear it").
//
// The page is the template the generator reads (college_activity_template.html), so a
// header added there without a sort fails here.
//
// Guards:
// - every header in the template carries a sort key and a place for its direction;
// - a click on each header reorders the rows by that column, a second click gives the
//   other order, and the header says which way (aria-sort and the mark);
// - Enter on a header sorts, the same as a click;
// - no header click changes a filter: the search box, the three selects and the
//   "No default credit set up" chip read the same before and after, with the chip off
//   and with it on, and the same colleges stay in the table;
// - the chip's filter has a visible "Clear filter" beside it while it is on, which
//   turns it off, and nothing shows there while it is off;
// - a page built before that day (Trans. Rate and Criteria without a sort key, the CSV
//   and JSON buttons) gets the two sorts when the script starts.
// jsdom has no layout: contrast and target size are for `npm run a11y`.
//
// Run from repo root: `npm test` (or `node tests/college_activity_sort_filters.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const src = fs.readFileSync("college_activity.js", "utf8");
const tpl = fs.readFileSync("college_activity_template.html", "utf8");
const results = [];
function check(name, cond) { results.push([name, !!cond]); }

// Five colleges whose every sortable field differs, in an order no single column shares.
const TIERS = ["Leading", "Advancing", "Emerging", "Starting", "Advancing"];
const DATA = [0, 1, 2, 3, 4].map((i) => {
  const k = [3, 0, 4, 1, 2][i];           // a different rank per field family
  const m = [1, 4, 0, 2, 3][i];
  return {
    tier: TIERS[i], college: "College " + "CAEBD"[i], district: "District " + "ZXYWV"[i],
    students: 100 + k * 10, veterans: 5 + m, working_adults: 20 + m * 3, apprentices: 2 + k,
    eligible_units: 1000 + m * 100, transcribed_units: 300 + k * 50, exhibits: 10 + m * 2,
    credit_recs: 40 + k * 4, disciplines: 3 + m, savings: 50000 + k * 1000, year_impact: 9000 + m * 500,
    trans_rate: 10 + k * 7, criteria_met: [0, 1, 2, 3, 3][m], last_activity_days: 2 + m * 11,
    vets: 50 + m, jst: 10 + k, vstar: i % 2 === 0, jst_rate: 5 + k * 3,
    default_credit_status: i < 2 ? "not_set_up" : "set_up", default_credit_units: i < 2 ? 0 : 100,
    no_default_credit: i < 2, default_spec_units: i < 2 ? undefined : 1 + k,
    default_spec_course: i < 2 ? undefined : 1 + k,
  };
});

function boot(html) {
  const dom = new JSDOM("<!DOCTYPE html><html><body>" + html + "</body></html>",
    { runScripts: "outside-only", url: "https://example.org/" });
  const w = dom.window;
  w.COLLEGE_ACTIVITY_DATA = DATA.map((d) => Object.assign({}, d));
  w.COLLEGE_DISCIPLINE_DETAIL = {};
  w.COLLEGE_HAS_JST = true;
  let threw = false;
  try { w.eval(src); } catch (e) { threw = true; console.error("init threw:", e); }
  return { w, doc: w.document, threw };
}

const { w, doc, threw } = boot(tpl);
check("init does not throw on the template", !threw);

const ths = Array.from(doc.querySelectorAll("#collegeActivityTable thead th"));
const label = (th) => th.textContent.replace(/[▲▼]/g, "").replace(/\s+/g, " ").trim();
check("the template has the table's headers", ths.length >= 19);
const unsortable = ths.filter((th) => !th.getAttribute("data-sort") || !th.querySelector(".sort-indicator"));
check("every header carries a sort key and a place for its direction" +
  (unsortable.length ? " (missing: " + unsortable.map(label).join(", ") + ")" : ""), unsortable.length === 0);
for (const word of ["Trans. Rate", "Criteria", "Last Activity"]) {
  check("the " + word + " header sorts", ths.some((th) => label(th).indexOf(word) === 0 && th.getAttribute("data-sort")));
}
check("no two headers share a sort key", new Set(ths.map((th) => th.getAttribute("data-sort"))).size === ths.length);
check("every header can be reached by keyboard", ths.every((th) => th.getAttribute("tabindex") === "0"));

const names = () => Array.from(doc.querySelectorAll("#collegeTableBody tr")).map((tr) => tr.children[2].textContent.trim());
const chip = doc.getElementById("caNoDefaultChip");
const filters = () => JSON.stringify({
  search: doc.getElementById("collegeSearchBox").value,
  tier: doc.getElementById("tierFilter").value,
  district: doc.getElementById("caDistrictFilter").value,
  discipline: doc.getElementById("caDisciplineFilter").value,
  chip: chip.getAttribute("aria-pressed"),
  chipWords: chip.textContent.trim(),
  clearShown: !!doc.getElementById("caNoDefaultClear") && !doc.getElementById("caNoDefaultClear").hidden,
});
const sameSet = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());

// Each header: a click orders the rows, a second click reverses them, and no filter moves.
function sweep(tag, orderToo) {
  const before = filters();
  const shown = names();
  for (const th of ths) {
    const key = th.getAttribute("data-sort");
    th.click();
    const first = names();
    const mark1 = th.querySelector(".sort-indicator").textContent.trim();
    const aria1 = th.getAttribute("aria-sort");
    th.click();
    const second = names();
    const aria2 = th.getAttribute("aria-sort");
    // Colleges that tie on a column keep their places, so the second order is not always the first reversed.
    if (orderToo) check(tag + key + ": two clicks give two different orders of the same colleges",
      JSON.stringify(first) !== JSON.stringify(second) && sameSet(first, shown) && sameSet(second, shown));
    check(tag + key + ": the header says which way",
      mark1 !== "" && ["ascending", "descending"].includes(aria1) && ["ascending", "descending"].includes(aria2) && aria1 !== aria2
      && ths.filter((o) => o !== th).every((o) => o.getAttribute("aria-sort") === "none"
        && o.querySelector(".sort-indicator").textContent.trim() === ""));
    check(tag + key + ": sorting leaves every filter as it was", filters() === before && sameSet(names(), shown));
  }
}
check("all five colleges show at the start, the chip off", names().length === 5 && chip.getAttribute("aria-pressed") === "false");
sweep("", true);

// The orders are the columns' own: spot checks on the three Sam named.
const byKey = (key) => ths.find((th) => th.getAttribute("data-sort") === key);
const order = (f, desc) => DATA.slice().sort((a, b) => desc ? f(b) - f(a) : f(a) - f(b)).map((d) => d.college);
doc.querySelector('#collegeActivityTable th[data-sort="college"]').click();
byKey("trans_rate").click();
check("Trans. Rate: first click, highest rate first",
  JSON.stringify(names()) === JSON.stringify(order((d) => d.trans_rate, true)));
byKey("last_activity_days").click();
check("Last Activity: first click, most days first",
  JSON.stringify(names()) === JSON.stringify(order((d) => d.last_activity_days, true)));
byKey("criteria_met").click();
const crit = names().map((n) => DATA.find((d) => d.college === n).criteria_met);
check("Criteria: first click, most criteria met first", crit.every((v, i) => i === 0 || crit[i - 1] >= v) && crit[0] > crit[crit.length - 1]);

// Enter on a header sorts, the same as a click.
{
  const th = byKey("students");
  th.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  check("Enter on a header sorts by it", th.getAttribute("aria-sort") === "descending"
    && JSON.stringify(names()) === JSON.stringify(order((d) => d.students, true)));
}

// The chip's filter: visible to clear while on, and untouched by a sort.
check("chip off: nothing to clear is shown", !doc.getElementById("caNoDefaultClear") || doc.getElementById("caNoDefaultClear").hidden);
byKey("default_credit").click();
check("sorting on Default military credit does not turn the chip's filter on",
  chip.getAttribute("aria-pressed") === "false" && names().length === 5);
chip.click();
const clear = doc.getElementById("caNoDefaultClear");
check("chip on: the table narrows to the two colleges", names().length === 2 && chip.getAttribute("aria-pressed") === "true");
check("chip on: a Clear filter button sits right after the chip, shown, in words",
  clear && clear.tagName === "BUTTON" && !clear.hidden && clear.textContent.trim() === "Clear filter"
  && chip.nextElementSibling === clear);
check("Clear filter uses tokens, not a raw hex", clear && !/#[0-9a-fA-F]{3,6}\b/.test(clear.getAttribute("style") || ""));
// The two colleges left tie on some columns, so here only the filters are checked.
sweep("chip on, ", false);
check("chip on, after every sort: still the same two colleges", names().length === 2 && chip.getAttribute("aria-pressed") === "true");
clear.click();
check("Clear filter shows all five colleges again", names().length === 5);
check("Clear filter turns the chip off and hides itself", chip.getAttribute("aria-pressed") === "false" && clear.hidden);

// A search filter survives every sort too.
{
  const box = doc.getElementById("collegeSearchBox");
  box.value = "college"; box.dispatchEvent(new w.Event("input"));
  const before = filters();
  ths.forEach((th) => th.click());
  check("a search stays as typed through a sort on every header", filters() === before && names().length === 5);
}

// A page built before 2026-12-16: the two headers have no key until the script gives them one.
{
  const old = tpl
    .replace(/(text-align:center;)cursor:pointer;" data-sort="trans_rate">\s*Trans\. Rate <span class="sort-indicator"><\/span>\s*<\/th>/, '$1">Trans. Rate</th>')
    .replace(/(text-align:center;)cursor:pointer;" data-sort="criteria_met">\s*Criteria <span class="sort-indicator"><\/span>\s*<\/th>/, '$1">Criteria</th>');
  check("the older page really lacks the two keys", !/data-sort="(trans_rate|criteria_met)"/.test(old));
  const o = boot(old);
  const oths = Array.from(o.doc.querySelectorAll("#collegeActivityTable thead th"));
  check("older page: init does not throw", !o.threw);
  check("older page: every header sorts once the script has started",
    oths.every((th) => th.getAttribute("data-sort") && th.querySelector(".sort-indicator")));
  const t = oths.find((th) => th.getAttribute("data-sort") === "trans_rate");
  t.click();
  const got = Array.from(o.doc.querySelectorAll("#collegeTableBody tr")).map((tr) => tr.children[2].textContent.trim());
  check("older page: Trans. Rate sorts", JSON.stringify(got) === JSON.stringify(order((d) => d.trans_rate, true)));
}

let pass = 0;
for (const [n, ok] of results) { if (!ok) console.log("FAIL  " + n); else pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
