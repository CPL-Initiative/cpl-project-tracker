// Every old Commons address lands on its new home (College Collections, step 7 of docs/plans/college_collections_plan.md), and every
// address of My College on the college's page in CPL Pathways (Sam, 2027-01-01).
//
//   (T) both pages load the table before the router, or no old address would land at all
//   (L) each row that lands, and an address below it, goes through the real router to its home; no home is itself an old address
//   (C) a cold visit, with only the table and the router loaded, lands a job's address the same way (COBIx on #5492)
//   (W) each row that waits still opens its own view, and says what it waits for
//   (H) no trend starts over: the status builder still names each queue by the address its history is kept under
//   (S) the Courses and Programs tab gives a sign-in link its own address, not one that lands somewhere else
"use strict";
const fs = require("fs"), { JSDOM } = require("jsdom"), A = require("../commons_addresses.js");
const results = [], check = (n, ok, why) => results.push([n, !!ok, why]);
const read = (f) => fs.readFileSync(f, "utf8");

["index.html", "CPL_Dashboard.html"].forEach((f) => {
  const H = read(f), a = H.indexOf('<script src="commons_addresses.js"></script>'), t = H.indexOf('<script src="tabs.js"></script>');
  check("(T) " + f + " loads the table before the router", a > 0 && t > a, a + " " + t);
});

const TABS = ["dashboard", "commons", "coci-lookup", "exhibits", "cpl-pathways"];
function land(hash) {
  const dom = new JSDOM("<!doctype html><html><body><nav class=\"cpl-tabs\">" + TABS.map((t) => '<button class="cpl-tab" data-tab="' + t + '">' + t + "</button>").join("") + "</nav>"
    + TABS.map((t) => '<div class="cpl-tab-pane" data-tab="' + t + '"></div>').join("") + "</body></html>", { url: "https://example.org/index.html" + hash, runScripts: "outside-only" }), w = dom.window;
  w.scrollTo = () => {}; w.requestAnimationFrame = (f) => f();
  w.eval(read("commons_addresses.js")); w.eval(read("tabs.js"));
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  const out = { hash: String(w.location.hash), tab: w.CPL_TABS.current() };
  w.close();
  return out;
}
A.OLD.forEach(([start, , waits]) => {
  /* A longer row may own the address below this one, so ask the table which row answers. */
  [start, start + "/anything"].forEach((x) => {
    const h = "#" + x, got = land(h), want = A.lands(h);
    if (waits) { check("(W) " + h + " still opens its own view", got.hash === h && got.tab === start.split("/")[0], got.hash); return; }
    check("(L) " + h + " lands on " + want, want && got.hash === want && got.tab === (/^#cpl-pathways\b/.test(want) ? "cpl-pathways" : "commons"), got.hash + " on " + got.tab);
    check("(L) " + want + " is no old address", !A.home(want), A.home(want));
  });
  if (waits) check("(W) " + start + " names the step or retirement item it waits for", /^(retirement item|step) \d+.*: \S/.test(waits), waits);
});
/* The brief's step 17, each by the address people hold. */
const STEP17 = { "#coci-lookup/list/seedless": "#commons/lists/courses/job/confirm", "#coci-lookup/list/seedless/confirm/Biology": "#commons/lists/courses/job/confirm", "#coci-lookup/list/doubt": "#commons/lists/courses/job/doubt",
  "#coci-lookup/courses": "#commons/lists/courses", "#unified-courses": "#commons/lists/courses", "#exhibits/list/nosubj": "#commons/lists/exhibits/job/nosubj", "#commons/card/courses": "#commons/lists/courses", "#commons/card/exhibit": "#commons/lists/exhibits", "#commons/card/no-such-card": "#commons/lists",
  "#commons/subjects/held": "#commons/lists/subjects/job/codes", "#commons/subjects/statewide": "#commons/lists/subjects/job/codes", "#commons/subjects/statewide/code/GSS": "#commons/lists/local_codes/under/GSS",
  "#commons/jobs": "#commons/lists/assist", "#commons/jobs/misfile": "#commons/lists/job/misfile", "#commons/jobs/3": "#commons/lists/job/3", "#commons/jobs/confirm/view//panel": "#commons/lists/job/confirm", "#commons/needs-you": "#commons/lists/assist" };
/* Every shape the old Subjects page's address had (retirement item 14): its lists, one subject, a college, and one code at a college, whose name can
   hold a space or a slash. */
const SUBJECTS = { "": "subjects", "/all": "subjects", "/mq": "subjects", "/mq/code/CNST": "subjects/CNST", "/mq/code/CNST/courses/CT": "subjects/CNST", "/disagree": "local_codes", "/noncredit": "noncredit_titles",
  "/rapid": "subjects/job/codes", "/held/cerritos/AED": "local_codes/at/cerritos/AED", "/statewide/code/AERN/courses/CT": "local_codes/under/AERN", "/cerritos": "local_codes/at/cerritos", "/cerritos/MATH": "local_codes/at/cerritos/MATH",
  "/all/cerritos/AED": "local_codes/at/cerritos/AED", "/disagree/cerritos/AED": "local_codes/at/cerritos/AED", "/noncredit/cerritos": "local_codes/at/cerritos", "/east_los_angeles/A%20S%20L": "local_codes/at/east_los_angeles/A%20S%20L",
  "/long_beach_city/GED/HSET": "local_codes/at/long_beach_city/GED/HSET" };
Object.keys(SUBJECTS).forEach((k) => { STEP17["#commons/subjects" + k] = "#commons/lists/" + SUBJECTS[k]; });
/* My College: a college by its own address, in either form it had, keeps the encoding it came with and opens as its staff read it; the bare
   address asks for a college; its three wider views open every college. */
const MINE = { "": "mine", "/college/Ca%C3%B1ada%20College": "college/Ca%C3%B1ada%20College/mine", "/Butte%20College": "college/Butte%20College/mine", "/college": "mine", "/district/Peralta": "colleges", "/swp/SD%2FI": "colleges", "/statewide": "colleges" };
Object.keys(MINE).forEach((k) => { STEP17["#college-briefing" + k] = "#cpl-pathways/" + MINE[k]; });
["index.html", "CPL_Dashboard.html"].forEach((f) => check("(L) ⭐ " + f + " holds no My College tab, so nothing opens it but its forward", !/college-briefing|CPL_COLLEGE_BRIEFING/.test(read(f))));
Object.keys(STEP17).forEach((h) => check("(L) ⭐ " + h + " lands on " + STEP17[h], land(h).hash === STEP17[h], land(h).hash));
/* Retirement item 12: each filter of the old Exhibits list under its name in College Collections, the whole list for a filter with none there, and the
   title editor for any other word, which is read as a title. tests/old_exhibits_list_gone.test.js opens each one on the page. The local-course lookup
   stays, so its own filters stay on it. */
const X = "#commons/lists/exhibits", OLDLIST = { bare: X + "/nocredit", unreviewed: X + "/open", flagged: X + "/flagged", low: X + "/low", statewide: X + "/statewide", spacing: X + "/spacing", nosubj: X + "/job/nosubj", noissuer: X + "/noagency", noagency: X + "/noagency", waiting: X + "/waiting",
  mine: X, selected: X, changed: X, suggested: X, outcomes: X, local: X, left: X, cplai: "#exhibits/cpl-ai", "Food%20Handler": X + "/job/title/Food%20Handler" };
/* The Exhibits tab's two pages given up on 2026-12-26 (retirement item 12d), named here so a row taken out of the table is seen. */
["#exhibits/queue", "#exhibits/progress"].forEach((h) => check("(L) ⭐ " + h + " lands on the Exhibits list", land(h).hash === "#commons/lists/exhibits", land(h).hash));
Object.keys(OLDLIST).forEach((k) => check("(L) ⭐ #exhibits/list/" + k + " lands on " + OLDLIST[k], land("#exhibits/list/" + k).hash === OLDLIST[k], land("#exhibits/list/" + k).hash));
const REF = { "": X, "/progress": X, "/all": X, "/held": X + "/titles", "/unc": X + "/titles", "/noiss": X + "/noagency", "/merge": X + "/rename", "/procs": "#exhibits/rules", "/industry": "#commons/lists/credentials" };
Object.keys(REF).forEach((k) => check("(L) ⭐ #credential-reference" + k + " lands on " + REF[k], land("#credential-reference" + k).hash === REF[k], land("#credential-reference" + k).hash));
check("(L) ⭐ #exhibits/credentials lands on " + X, land("#exhibits/credentials").hash === X, land("#exhibits/credentials").hash);
check("(L) ⭐ the local-course lookup keeps its own filters", land("#coci-lookup/list/units").hash === "#coci-lookup/list/units", land("#coci-lookup/list/units").hash);
["#commons", "#commons/lists/courses", "#coci-lookup", "#coci-lookup/programs", "#exhibits", "#exhibits/requests"].forEach((h) => check("(L) " + h + " is left alone", land(h).hash === h, land(h).hash));

/* land() loads the two files and nothing else, so every check above is a cold visit already. These two keep it so. */
const table = read("commons_addresses.js").split("\n"), asks = table.filter((l) => /CPL_[A-Z_]+/.test(l) && !/root\.CPL_COMMONS_ADDRESSES = api/.test(l));
check("(C) ⭐ the table asks nothing of a file that loads after the router", !asks.length, asks.join(" | "));
const C = read("commons.js"), chain = C.slice(C.indexOf("function showLists")), jobs = chain.indexOf('need("commons_jobs.js", "CPL_COMMONS_JOBS")'), page = chain.indexOf('need("commons_canonical_lists.js", "CPL_CANONICAL_LISTS")');
check("(C) ⭐ the job table is in before the lists page looks for a job's list", jobs > 0 && page > jobs, jobs + " " + page);

const BUILD = read("kb/_build_commons_status.py");
[["#coci-lookup/list/seedless", '"#coci-lookup/list/seedless"'], ["#exhibits/list/nosubj", '("exhibit", "credentials with no Common SUBJ"): "#exhibits/list/nosubj"'], ["#exhibits/list/left", '("exhibit", "local exhibit titles MAP no longer lists"): "#exhibits/list/left"']].forEach(([a, code]) =>
  check("(H) ⭐ the status builder still keeps " + a + "'s history under that address (to change it, alias it in OPEN_BEFORE)", BUILD.indexOf(code) > 0));

check("(S) the Courses view's own address is the tab's, since /courses is the Commons' list now", /return state\.view === "courses" \? TAB : TAB \+ "\/" \+ state\.view;/.test(read("coci_lookup.js")) && land("#coci-lookup").tab === "coci-lookup");

let pass = 0;
results.forEach(([n, ok, why]) => { if (!ok) console.log("FAIL " + n + (why == null || why === "" ? "" : "\n     " + why)); else pass++; });
console.log(pass + "/" + results.length + " checks passed");
process.exit(pass === results.length ? 0 : 1);
