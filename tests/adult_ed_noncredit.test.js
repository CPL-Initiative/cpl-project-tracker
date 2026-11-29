// Adult Education and Noncredit CPL Starting Points: college noncredit programs are peers of the adult school
// programs (Kathy's ask, relayed by Sam, 2026-11-29).
//
// The failure this guards: a noncredit program listed only as a side list, never counted, filtered or opened, which
// is what the first version did. So the data must carry every program's segment, the noncredit rows must be full
// program rows, and the page must filter by segment and say what a noncredit program's own college already holds.
// The page is run in jsdom with the "who teaches it" picker set to college noncredit.
// Run from repo root: `node tests/adult_ed_noncredit.test.js`.
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { JSDOM } = require("jsdom");

const DIR = path.join(__dirname, "..", "library", "adult-ed-cpl-starting-points");
const core = JSON.parse(fs.readFileSync(path.join(DIR, "caep_core.json"), "utf8"));
const det = JSON.parse(fs.readFileSync(path.join(DIR, "caep_details.json"), "utf8"));
let pass = 0;
function t(name, fn) { fn(); pass++; console.log("ok  " + name); }

t("every program row carries its segment, and the side list is gone", () => {
  for (const f of core.fams) {
    assert.ok(!("cc" in f), f.name + " still carries the side list");
    for (const p of f.progs) assert.ok(["ae", "rop", "nc"].includes(p[15]), f.name + ": " + p[1] + " has no segment");
    assert.strictEqual((det.desc[f.id] || []).length, f.progs.length, f.name + ": descriptions out of step with rows");
  }
});

t("a credential holds one certification: CompTIA's are split, each with its own exhibits", () => {
  const names = core.fams.map((f) => f.name);
  for (const n of ["CompTIA A+", "CompTIA Network+", "CompTIA Security+"]) assert.ok(names.includes(n), n + " is not its own credential");
  assert.ok(!names.some((n) => /A\+, Network\+/.test(n)), "the combined CompTIA row is back");
  for (const f of core.fams.filter((x) => /^CompTIA /.test(x.name)))
    for (const b of f.builders) assert.ok(b[3].includes(f.name.replace("CompTIA ", "")), f.name + " holds " + b[3]);
});

t("noncredit rows are full program rows, and ROPs are marked", () => {
  const nc = core.fams.flatMap((f) => f.progs.filter((p) => p[15] === "nc"));
  assert.ok(nc.length >= 400, "only " + nc.length + " noncredit rows");
  for (const p of nc) {
    assert.strictEqual(p[12], "College noncredit");
    assert.ok(p[0] && p[1] && p[3], "a noncredit row without college, program or region");
  }
  assert.ok(core.fams.some((f) => f.progs.some((p) => p[15] === "rop" && /ROP/.test(p[0]))), "no ROP marked");
  const T = core.totals;
  for (const k of ["nc_programs", "nc_colleges", "nc_own_credit", "cc_colleges", "rop_inventory"]) assert.ok(T[k] > 0, k);
});

(async () => {
  const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adult-ed-cpl-starting-points/#browse",
    beforeParse(w) {
      w.fetch = (u) => Promise.resolve({ ok: true, json: () => Promise.resolve(/details/.test(u) ? det : core) });
      w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {} }));
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
    },
  });
  const w = dom.window, d = w.document;
  await new Promise((r) => setTimeout(r, 300));
  const seg = d.getElementById("seg");
  assert.ok(seg, "no who-teaches-it picker");
  assert.deepStrictEqual([...seg.options].map((o) => o.value), ["", "ae", "rop", "nc"]);
  seg.value = "nc"; seg.dispatchEvent(new w.Event("change"));
  assert.match(d.getElementById("rnote").textContent, new RegExp("of " + core.fams.length + " credentials match"));
  const fig = d.querySelector('.card button.fig[data-list="cc"]');
  assert.ok(fig && /teaching it in noncredit/.test(fig.textContent), "card has no noncredit figure");
  // a college that already gives credit for the credential says so on its noncredit program's own page
  const f = core.fams.find((x) => x.status === "adopt" && x.progs.some((p) => p[15] === "nc" && (x.credit || []).some((c) => c[0] === p[0])));
  assert.ok(f, "no noncredit program at a college that gives credit");
  d.querySelector('.card button.fig[data-list="cc"][data-fam="' + f.id + '"]').click();
  const row = [...d.querySelectorAll(".bbar tbody tr")].find((tr) => /Gives credit/.test(tr.textContent));
  assert.ok(row, "the noncredit list names no college that gives credit");
  row.querySelector("button.rowbtn").click();
  assert.match(d.getElementById("side-body").textContent, /already gives credit for/);
  // the CPL chip (Sam, 2026-11-27, carried from CPL Pathways): opens the colleges that give credit below, and says so
  const chip = d.querySelector('.card .cplchip[data-cpl="' + f.id + '"]');
  assert.ok(chip && chip.querySelector("svg path"), "the card has no CPL chip with the MAP pointer");
  assert.ok(!/rotate/.test(chip.querySelector("svg").getAttribute("style") || ""), "the pointer turns in its path, never a CSS rotate at rest");
  chip.click();
  assert.strictEqual(chip.getAttribute("aria-expanded"), "true", "the open chip does not say it is open");
  assert.ok([...d.querySelectorAll(".bbar .bar-list")].some((x) => /Colleges to ask/.test(x.textContent)), "the chip opened no colleges list");
  chip.click();
  assert.strictEqual(chip.getAttribute("aria-expanded"), "false", "a second click does not close it");
  // a row whose region has no college giving credit still carries the chip, opening the statewide list
  seg.value = ""; seg.dispatchEvent(new w.Event("change"));
  w.location.hash = "#adopt"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
  const rowNoLocal = [...d.querySelectorAll(".qt tbody tr")].find((tr) => /None yet/.test(tr.textContent));
  if (rowNoLocal) {
    const c2 = rowNoLocal.querySelector(".cplchip");
    assert.ok(c2 && c2.dataset.creg === "", "a row with no college giving credit in its region has no statewide chip");
  }
  console.log("ok  the page filters to college noncredit and names the own college's credit (" + f.name + ")");
  pass++;
  console.log(pass + " passed");
  w.close();
})().catch((e) => { console.error(e); process.exit(1); });
