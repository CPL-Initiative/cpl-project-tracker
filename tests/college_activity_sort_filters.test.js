// college_activity.js — every column of the College Activity table sorts, a header
// cycles in three clicks, and a sort only sorts (Sam, 2026-12-16: "Make every column
// sortable, including Trans. Rate, Criteria and Last Activity"; "A sort should only
// sort"; "column should sort up, down, and no sort--so 3 clicks").
//
// The page is the template the generator reads (college_activity_template.html), so a
// header added there without a sort fails here.
//
// Guards:
// - every header in the template carries a sort key and a place for its direction,
//   and none is District;
// - a click on each header reorders the rows by that column, a second click gives the
//   other order, and the header says which way (aria-sort and the mark);
// - the third click is no sort: the rows fall back to the data's own order, every
//   mark is cleared and every header reads aria-sort "none"; a fourth click starts
//   the cycle again, and a click on another header starts that header's cycle at its
//   first direction;
// - Enter on a header sorts, the same as a click;
// - no header click changes a filter, on any of the three clicks: the search box and
//   the four selects (district, tier, discipline, default credit) read the same
//   before and after, with the default credit filter on All and with it on a choice,
//   and the same colleges stay in the table;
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
    default_spec_course: i < 2 ? undefined : 1 + k, default_spec_area: i === 3 ? 3 : undefined,
    map_eligible_units: 1000, map_applied_units: 100 + k * 150,   // the Applied Rate column (Sam, 2026-12-16)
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
check("the template has the table's headers, and none is District", ths.length === 19
  && ths.every((th) => th.getAttribute("data-sort") !== "district" && !/District/.test(th.textContent)));
const unsortable = ths.filter((th) => !th.getAttribute("data-sort") || !th.querySelector(".sort-indicator"));
check("every header carries a sort key and a place for its direction" +
  (unsortable.length ? " (missing: " + unsortable.map(label).join(", ") + ")" : ""), unsortable.length === 0);
for (const word of ["Trans. Rate", "Criteria", "Last Activity"]) {
  check("the " + word + " header sorts", ths.some((th) => label(th).indexOf(word) === 0 && th.getAttribute("data-sort")));
}
check("no two headers share a sort key", new Set(ths.map((th) => th.getAttribute("data-sort"))).size === ths.length);
check("every header can be reached by keyboard", ths.every((th) => th.getAttribute("tabindex") === "0"));

const names = () => Array.from(doc.querySelectorAll("#collegeTableBody tr")).map((tr) => tr.children[2].textContent.trim());
const dcSel = doc.getElementById("caDefaultCreditFilter");
const filters = () => JSON.stringify({
  search: doc.getElementById("collegeSearchBox").value,
  tier: doc.getElementById("tierFilter").value,
  district: doc.getElementById("caDistrictFilter").value,
  discipline: doc.getElementById("caDisciplineFilter").value,
  defaultCredit: dcSel.value,
  defaultCreditOptions: Array.from(dcSel.options).map((o) => o.textContent).join("|"),
});
const sameSet = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const allQuiet = () => ths.every((o) => o.getAttribute("aria-sort") === "none" && o.querySelector(".sort-indicator").textContent.trim() === "");
const othersQuiet = (th) => ths.filter((o) => o !== th).every((o) => o.getAttribute("aria-sort") === "none"
  && o.querySelector(".sort-indicator").textContent.trim() === "");

// Each header: a click orders the rows, a second click reverses them, a third takes the sort off, and no filter
// moves on any of the three. `unsorted` is the data's own order for the colleges the filters leave.
function sweep(tag, orderToo) {
  const before = filters();
  const unsorted = DATA.map((d) => d.college).filter((n) => names().includes(n));
  for (const th of ths) {
    const key = th.getAttribute("data-sort");
    th.click();
    const first = names();
    const mark1 = th.querySelector(".sort-indicator").textContent.trim();
    const aria1 = th.getAttribute("aria-sort");
    const quiet1 = othersQuiet(th), f1 = filters();
    th.click();
    const second = names();
    const mark2 = th.querySelector(".sort-indicator").textContent.trim();
    const aria2 = th.getAttribute("aria-sort");
    const quiet2 = othersQuiet(th), f2 = filters();
    th.click();
    const third = names();
    // Colleges that tie on a column keep their places, so the second order is not always the first reversed.
    if (orderToo) check(tag + key + ": two clicks give two different orders of the same colleges",
      !same(first, second) && sameSet(first, unsorted) && sameSet(second, unsorted));
    check(tag + key + ": the header says which way on the first two clicks",
      mark1 !== "" && mark2 !== "" && mark1 !== mark2 && ["ascending", "descending"].includes(aria1)
      && ["ascending", "descending"].includes(aria2) && aria1 !== aria2 && quiet1 && quiet2);
    check(tag + key + ": the third click is no sort, the rows in the data's own order, every mark cleared",
      same(third, unsorted) && allQuiet());
    check(tag + key + ": no click of the three changes a filter", f1 === before && f2 === before && filters() === before);
  }
}
check("all five colleges show at the start, the default credit filter on All", names().length === 5 && dcSel.value === "");
check("the page opens sorted by Students, most first, and its header says so",
  same(names(), DATA.slice().sort((a, b) => b.students - a.students).map((d) => d.college))
  && ths.find((th) => th.getAttribute("data-sort") === "students").getAttribute("aria-sort") === "descending");
// Students is on its first direction at the start, so its cycle has two clicks left: the other way, then no sort.
{
  const th = ths.find((o) => o.getAttribute("data-sort") === "students");
  th.click();
  const up = th.getAttribute("aria-sort") === "ascending"
    && same(names(), DATA.slice().sort((a, b) => a.students - b.students).map((d) => d.college));
  th.click();
  check("Students at the start: the next click is the other way, the one after is no sort",
    up && allQuiet() && same(names(), DATA.map((d) => d.college)));
}
sweep("", true);

// The cycle, click by click, on one header that starts downward and one that starts upward.
{
  const st = ths.find((o) => o.getAttribute("data-sort") === "savings");
  const co = ths.find((o) => o.getAttribute("data-sort") === "college");
  const dataOrder = DATA.map((d) => d.college);
  st.click(); const a1 = st.getAttribute("aria-sort");
  st.click(); const a2 = st.getAttribute("aria-sort");
  st.click(); const a3 = st.getAttribute("aria-sort"); const n3 = names();
  st.click(); const a4 = st.getAttribute("aria-sort");
  check("Savings: down, up, no sort, and the fourth click starts over at down",
    [a1, a2, a3, a4].join(",") === "descending,ascending,none,descending" && same(n3, dataOrder));
  co.click(); const c1 = co.getAttribute("aria-sort"); const cn1 = names();
  check("a click on another header starts that header's cycle at its first direction, and quiets the first",
    c1 === "ascending" && st.getAttribute("aria-sort") === "none" && same(cn1, dataOrder.slice().sort()));
  co.click(); const c2 = co.getAttribute("aria-sort");
  st.click();
  check("leaving a header mid-cycle and coming back starts it at its first direction again",
    c2 === "descending" && st.getAttribute("aria-sort") === "descending" && co.getAttribute("aria-sort") === "none");
  co.click(); co.click(); co.click();
  check("College: up, down, no sort", co.getAttribute("aria-sort") === "none" && allQuiet() && same(names(), dataOrder));
}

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

// The default credit filter: untouched by a sort, on All and on a choice.
byKey("default_credit").click();
check("sorting on Default military credit does not turn the default credit filter on",
  dcSel.value === "" && names().length === 5);
check("the default credit options come from the data, course only first",
  Array.from(dcSel.options).map((o) => o.textContent).join("|")
    === "All default credit|Course only: Goal 2 met (2)|Course and area (1)|Not set up yet (2)");
check("the page has no chip and no Clear filter button",
  ["caNoDefaultChip", "caStandingCourseChip", "caStandingAreaChip", "caStandingLabel", "caNoDefaultClear"].every((id) => !doc.getElementById(id)));
dcSel.value = "not"; dcSel.dispatchEvent(new w.Event("change"));
check("Not set up yet: the table narrows to the two colleges", names().length === 2 && sameSet(names(), ["College C", "College A"]));
// The two colleges left tie on some columns, so here the two sorted orders are not compared.
sweep("filter on, ", false);
check("filter on, after every sort: still the same two colleges", names().length === 2 && dcSel.value === "not");
dcSel.value = ""; dcSel.dispatchEvent(new w.Event("change"));
check("All default credit shows all five colleges again", names().length === 5 && dcSel.value === "");

// A search filter survives every sort too.
{
  const box = doc.getElementById("collegeSearchBox");
  box.value = "college"; box.dispatchEvent(new w.Event("input"));
  const before = filters();
  ths.forEach((th) => { th.click(); th.click(); th.click(); });
  check("a search stays as typed through three clicks on every header", filters() === before && names().length === 5);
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
