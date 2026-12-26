// Where To? router (quickstart.js): it routes through the one writer module (cpl_writer.js,
// Sam's Sheet 118 ruling 5). Guards the port's failure modes: the router skipping the writer's
// system prompt, losing its Haiku routing override (or taking the writer's drafting model for a
// 1-of-N classification), and a page without the writer failing to load the bar.
//
// Run from repo root: `npm test` (or `node tests/quickstart_writer.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, got) { results.push([name + (cond || got === undefined ? "" : " :: " + JSON.stringify(got)), !!cond]); }

const QS = fs.readFileSync("quickstart.js", "utf8");
const WRITER = fs.readFileSync("cpl_writer.js", "utf8");

function page(withWriter) {
  const dom = new JSDOM("<!DOCTYPE html><html><body><div class='header'></div></body></html>",
    { runScripts: "outside-only", url: "https://example.org/" });
  const w = dom.window;
  dom._sent = [];
  w.CPL_REPORT_PROXY_URL = "https://proxy.example.org/";
  w.fetch = function (url, init) {
    dom._sent.push({ url: String(url), body: JSON.parse(init.body) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ content: [{ type: "text",
      text: JSON.stringify({ tab: "budget", message: "Opening the Budget tab." }) }] }) });
  };
  if (withWriter) w.eval(WRITER);
  w.eval(QS);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return dom;
}
function ask(dom, text) {
  const input = dom.window.document.getElementById("qs-input");
  input.value = text;
  input.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  return new Promise((r) => setTimeout(r, 600));
}

(async function () {
  const dom = page(true);
  await ask(dom, "show me the budget");
  const sent = dom._sent[0];
  check("the question goes to the page's proxy once", dom._sent.length === 1 && sent.url === "https://proxy.example.org/");
  check("routing keeps its Haiku override, not the writer's drafting model",
    sent && /^claude-haiku-/.test(sent.body.model) && sent.body.model !== dom.window.CPL_WRITER.MODEL);
  check("the system prompt carries the writer's naming rule and the routing table",
    sent && /Mapping Articulated Pathways \(MAP\)/.test(sent.body.system) && /budget/.test(sent.body.system) && /JSON object only/.test(sent.body.system));
  check("the system prompt leaves out the house voice", sent && !/house voice/i.test(sent.body.system));
  check("the route lands: the hash names the tab", /#budget$/.test(dom.window.location.href), dom.window.location.href);

  // The Common Course Reference retired into the Courses List (wave 3 item 10): course questions route there.
  const QA = dom.window.CPL_QS;
  check("no route names the retired Common Course Reference tab", !/unified-courses/.test(QS));
  check("a course job opens its own List address; other words keep the tab's", QA.addressOf("coci-lookup", { job: "nodesc" }) === "coci-lookup/list/nodesc"
    && QA.addressOf("coci-lookup", { job: "made-up" }) === "coci-lookup" && QA.addressOf("coci-lookup", { search: "welding" }) === "coci-lookup" && QA.addressOf("budget", { job: "nodesc" }) === "budget");
  const COCI = fs.readFileSync("coci_lookup.js", "utf8"), jobs = (COCI.match(/var JOB_FILTERS = \[([\s\S]*?)\];/)[1].match(/\["[a-z]+", "/g) || []).map((v) => v.slice(2, -4));
  check("every job the router may name is a filter the Courses List has", QA.vocab["coci-lookup"].job.length > 0 && QA.vocab["coci-lookup"].job.every((j) => jobs.indexOf(j) >= 0));
  const course = page(true);
  course.window.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ content: [{ type: "text",
    text: JSON.stringify({ tab: "coci-lookup", filter_hint: { search: "welding" }, message: "Opening the Courses List." }) }] }) });
  await ask(course, "find welding courses");
  check("course words are handed over in cpl_coci_focus, not as a hint nobody reads", /#coci-lookup$/.test(course.window.location.href)
    && course.window.sessionStorage.getItem("cpl_coci_focus") === "welding" && !course.window.sessionStorage.getItem("cpl_qs_hint_coci-lookup"));

  // The Common Exhibit Reference tab retired into the Commons' lists (CC step 12): exhibit and credential questions go there.
  const CC = fs.readFileSync("commons_canonical_lists.js", "utf8"), LISTS = JSON.parse(CC.match(/var TABS = (\[[^\]]*\]);/)[1]);
  const own = (CC.match(/\n    exhibits: \{ list: \[([\s\S]*?)\], name: "Queue"/)[1].match(/\{ id: "[a-z]+"/g) || []).map((v) => v.slice(7, -1));
  const listed = Object.keys(QA.vocab).filter((k) => /^commons\/lists\//.test(k));
  check("no route names the retired Common Exhibit Reference tab", !/credential-reference/.test(QS));
  check("every Commons list the router may name is a list the Commons has", listed.length === 3 && listed.every((k) => LISTS.indexOf(k.split("/")[2]) >= 0), listed);
  check("every filter the router may name is one the Exhibits list has", QA.vocab["commons/lists/exhibits"].filter.length > 0 && QA.vocab["commons/lists/exhibits"].filter.every((j) => own.indexOf(j) >= 0));
  check("a list opens on its filter, else on its words, encoded, else bare", QA.addressOf("commons/lists/exhibits", { filter: "noagency", search: "ASE" }) === "commons/lists/exhibits/noagency"
    && QA.addressOf("commons/lists/exhibits", { filter: "made-up", search: " A/B 50% " }) === "commons/lists/exhibits/A%2FB%2050%25" && QA.addressOf("commons/lists/credentials", { filter: "noagency" }) === "commons/lists/credentials"
    && QA.addressOf("commons/lists/subjects", null) === "commons/lists/subjects");
  const cred = page(true);
  cred.window.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ content: [{ type: "text",
    text: JSON.stringify({ tab: "commons/lists/credentials", filter_hint: { search: "Adobe" }, message: "Opening Credentials filtered to Adobe." }) }] }) });
  await ask(cred, "find Adobe credentials");
  check("credential words ride in the address, and no hint is left for a reader that is gone", /#commons\/lists\/credentials\/Adobe$/.test(cred.window.location.href)
    && cred.window.sessionStorage.getItem("cpl_qs_hint_commons/lists/credentials") === null, cred.window.location.href);
  const typed = page(true), box = typed.window.document.getElementById("qs-input");
  box.value = "issuing agency"; box.dispatchEvent(new typed.window.Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 300));
  const offered = Array.from(typed.window.document.querySelectorAll("#qs-chat [role=option], #qs-chat .qs-suggest-item")).map((e) => e.textContent.replace(/\s+/g, " ").trim());
  const old = page(true), oldBox = old.window.document.getElementById("qs-input");
  oldBox.value = "common exhibit reference"; oldBox.dispatchEvent(new old.window.Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 300));
  const byName = Array.from(old.window.document.querySelectorAll("#qs-chat [role=option], #qs-chat .qs-suggest-item")).map((e) => e.textContent.replace(/\s+/g, " ").trim());
  check("typing the old tab's own name offers the list that took its place", byName.length === 1 && /Common Exhibits/.test(byName[0]), byName);
  check("typing what the old tab was for offers the Commons list", offered.some((t) => /Common Exhibits/.test(t) && /List in the Commons/.test(t)), offered);

  const bare = page(false);
  check("no writer: the bar still mounts", !!bare.window.document.getElementById("qs-chat"));
  await ask(bare, "show me the budget");
  check("no writer: nothing is sent", bare._sent.length === 0);

  let failed = 0;
  results.forEach(function (r) { if (!r[1]) failed++; console.log((r[1] ? "PASS " : "FAIL ") + r[0]); });
  console.log("\n" + (results.length - failed) + "/" + results.length + " passed");
  process.exit(failed ? 1 : 0);
})();
