// Adult Education and Noncredit CPL Starting Points: the list view holds every credential (Sam, 2026-12-22): "have it
// not filter on the initial load but show all the credentials in the list view and make sure there is a button for show
// all". The failure this guards: a credential reachable only behind a status tab, which is what the first tab did (it
// listed the 39 credentials some college gives credit for or could adopt, and left out the 29 no college credits yet),
// and a filter left set with no one control that clears it. The page is run in jsdom on its own data.
// Run from repo root: `node tests/adult_ed_show_all.test.js`.
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { JSDOM } = require("jsdom");

const DIR = path.join(__dirname, "..", "library", "adult-ed-cpl-starting-points");
const core = JSON.parse(fs.readFileSync(path.join(DIR, "caep_core.json"), "utf8"));
const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
let pass = 0;
function t(name) { pass++; console.log("ok  " + name); }

(async () => {
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "https://example.test/library/adult-ed-cpl-starting-points/", pretendToBeVisual: true,
    beforeParse(w) {
      w.fetch = (u) => {
        const f = String(u).replace(/^.*\//, "");
        const body = fs.readFileSync(path.join(DIR, f), "utf8");
        return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(body)) });
      };
      w.HTMLElement.prototype.scrollIntoView = function () {};
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
    },
  });
  const w = dom.window, d = w.document;
  await new Promise((r) => setTimeout(r, 300));
  const ids = () => [...d.querySelectorAll(".qt tbody tr")].map((tr) => tr.querySelector("button[data-qfam]").dataset.qfam);
  const every = core.fams.map((f) => f.id).sort();

  // on load: the list view, nothing filtered, every credential once
  const tab = d.getElementById("tab-adopt");
  assert.strictEqual(tab.getAttribute("aria-selected"), "true", "the page does not open on the list view");
  assert.strictEqual(tab.textContent, "All credentials (" + core.fams.length + ")");
  for (const id of ["region", "sector", "site", "kind", "seg", "q"]) assert.strictEqual(d.getElementById(id).value, "", id + " is set on load");
  const onLoad = ids();
  assert.deepStrictEqual([...onLoad].sort(), every, "the list on load is not every credential");
  const none = core.fams.filter((f) => !f.builders.length);
  assert.ok(none.length > 0 && none.every((f) => onLoad.includes(f.id)), "a credential no college credits yet is missing");
  const row = (id) => [...d.querySelectorAll(".qt tbody tr")].find((tr) => tr.querySelector('button[data-qfam="' + id + '"]'));
  assert.match(row(none[0].id).children[5].textContent, /No exhibit yet/, "a credential with no exhibit says Not needed");
  t("the list opens on all " + onLoad.length + " credentials, " + none.length + " of them with no college giving credit yet");

  // the order is said in one plain line, and the list follows it
  assert.match(d.getElementById("panels").textContent, /The credentials the most adult schools and noncredit colleges teach come first\./);
  const taught = onLoad.map((id) => { const tr = row(id); return Number(tr.children[1].textContent) + Number(tr.children[2].textContent); });
  for (let i = 1; i < taught.length; i++) assert.ok(taught[i - 1] >= taught[i], "row " + i + " is out of order");
  t("the most-taught credentials lead, and the page says so");

  // filters narrow it; Show all clears the search and every filter and brings every credential back
  const q = d.getElementById("q");
  q.value = "phlebotomy"; q.dispatchEvent(new w.Event("input"));
  await new Promise((r) => setTimeout(r, 300));
  const sel = d.getElementById("region");
  sel.value = core.regions[0]; sel.dispatchEvent(new w.Event("change"));
  const kind = d.getElementById("kind");
  kind.value = "certlic"; kind.dispatchEvent(new w.Event("change"));
  assert.ok(ids().length < every.length, "the filters did not narrow the list");
  const btn = d.querySelector("[data-qall]");
  assert.ok(btn && btn.tagName === "BUTTON" && btn.textContent === "Show all " + core.fams.length + " credentials", "no Show all button");
  btn.click();
  for (const id of ["region", "sector", "site", "kind", "seg", "q"]) assert.strictEqual(d.getElementById(id).value, "", id + " is still set after Show all");
  assert.deepStrictEqual(ids().sort(), every, "Show all does not bring back every credential");
  assert.strictEqual(d.activeElement && d.activeElement.dataset.qall, "1", "focus is lost after Show all");
  t("Show all clears the search and every filter and lists all " + every.length);

  // from another tab, Show all lands on the list
  w.location.hash = "#build"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
  assert.ok(!d.querySelector("[data-qall]"), "Show all sits on a card tab");
  w.location.hash = "#adopt"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
  assert.ok(d.querySelector("[data-qall]"), "the list lost its Show all");
  t("the button lives on the list view");

  console.log(pass + " passed");
  w.close();
})().catch((e) => { console.error(e); process.exit(1); });
