// Adult Education and Noncredit CPL Starting Points: the list view holds every credential (Sam, 2026-12-22): "have it
// not filter on the initial load but show all the credentials in the list view and make sure there is a button for show
// all". The failure this guards: a credential reachable only behind a status tab, which is what the first tab did (it
// listed the 39 credentials some college gives credit for or could adopt, and left out the 29 no college credits yet),
// and a filter left set with no one control that clears it. The page is run in jsdom on its own data.
// The figures in its header stand open and filter that list (December 31, 2026): each says when it is in use, lists what
// it counts, and lets go on a second press.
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

  // the open figures: what each lists, the state it says, and the second press
  const fact = (sel) => d.querySelector("button.fact" + sel), said = (b) => b.getAttribute("aria-pressed"), val = (id) => d.getElementById(id).value;
  const own = (f, p) => (f.credit || []).some((c) => c[0] === p[0]);
  const rule = { nc: (f, p) => p[15] === "nc", nccpl: (f, p) => p[15] === "nc" && own(f, p), certlic: (f, p) => /^(Certification|License)$/.test(p[14]) };
  const wants = (k) => core.fams.filter((f) => f.progs.some((p) => rule[k](f, p))).map((f) => f.id).sort();
  const css = [...d.querySelectorAll("style")].map((s) => s.textContent).join("\n"), of = (s) => css.split("\n").filter((l) => l.startsWith(s + "{")).join("");
  assert.ok(of(".fact") && !/box-shadow|background:(?!none)|border:(?!0)/.test(of(".fact")), "a figure has a box: " + of(".fact"));
  assert.match(css, /\.fact\[aria-pressed="true"\]\{border-bottom-color:/, "a figure in use has no bar");
  assert.strictEqual(d.querySelectorAll(".facts > *").length, 9);
  assert.strictEqual(d.querySelectorAll(".facts > button").length, 7, "every figure a list answers is a button");
  assert.ok([...d.querySelectorAll(".fact[aria-pressed]")].every((b) => said(b) === "false"), "a figure is in use before anyone pressed one");
  for (const k of ["nc", "nccpl", "certlic"]) {
    const b = fact(k === "certlic" ? '[data-kind="certlic"]' : '[data-seg="' + k + '"]'), id = k === "certlic" ? "kind" : "seg";
    b.click();
    assert.strictEqual(said(b), "true", k + " does not say it is in use");
    assert.strictEqual(val(id), k, k + " and its picker disagree");
    assert.strictEqual(d.querySelectorAll('.fact[aria-pressed="true"]').length, 1, "two figures are in use at once");
    assert.deepStrictEqual(ids().sort(), wants(k), k + " does not list what it counts");
  }
  fact('[data-kind="certlic"]').click();
  assert.strictEqual(said(fact('[data-kind="certlic"]')), "false");
  assert.deepStrictEqual([val("seg"), val("kind"), ids().length], ["", "", every.length], "a second press does not bring every credential back");
  const n = core.fams.reduce((t, f) => t + f.progs.filter((p) => rule.nccpl(f, p)).length, 0);
  assert.strictEqual(d.getElementById("fact-nccpl").textContent, n.toLocaleString("en-US"), "the noncredit programs with CPL are not the ones its filter lists");
  for (const k of ["browse", "precedent", "build"]) {
    const b = fact('[data-go="' + k + '"]');
    b.click();
    assert.strictEqual(d.getElementById("tab-" + k).getAttribute("aria-selected"), "true", k + " does not open its list");
    assert.strictEqual(said(b), "true"); assert.strictEqual(w.location.hash, "#" + k);
    assert.strictEqual(Number(b.querySelector("b").textContent), d.querySelectorAll(".cards .card").length, k + " does not count the cards it opens");
    b.click();
    assert.strictEqual(said(b), "false"); assert.strictEqual(tab.getAttribute("aria-selected"), "true", "a second press on " + k + " does not go back to every credential");
  }
  w.location.hash = "#method"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
  fact('[data-seg="nc"]').click();
  assert.deepStrictEqual(ids().sort(), wants("nc"), "a figure pressed on a page of words opens no list");
  fact('[data-seg="nc"]').click();
  t("each open figure lists what it counts, says when it is in use, and lets go on a second press");

  console.log(pass + " passed");
  w.close();
})().catch((e) => { console.error(e); process.exit(1); });
