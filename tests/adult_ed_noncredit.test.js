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


// "Send a student" names the exhibit on the card (bug confirmed by COBIx on main and live MAP, 2026-12-02): MAP's
// college landing page reads ?Exhibit=<MAP ID> (Pedro, 2026-11-27). The failure this guards: a student link built
// from the bare landing URL, so the student lands on every exhibit at the college instead of the one on the card.
const PAGE = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
const helperSrc = (() => {
  const a = PAGE.indexOf("function exhibitParam"), b = PAGE.indexOf("function studentUrl");
  const rest = PAGE.slice(b);
  return PAGE.slice(a, b) + rest.slice(0, rest.indexOf("\n}\n") + 3);
})();
const studentUrl = new Function(helperSrc + "return studentUrl;")();
const LAND = "https://cpldashboardcccco.azurewebsites.net/CABC";

t("studentUrl attaches the MAP ID, keeps the parenthetical, and leaves a bad ID bare", () => {
  assert.strictEqual(studentUrl(LAND, "MAPICI-EMTN-1-001"), LAND + "?Exhibit=MAPICI-EMTN-1-001");
  assert.strictEqual(studentUrl("https://x/LAMC", "MAPICI-EMT(3-1-001"), "https://x/LAMC?Exhibit=MAPICI-EMT%283-1-001");
  assert.strictEqual(studentUrl(LAND + "?a=1", "MAPICI-EMTN-1-001"), LAND + "?a=1&Exhibit=MAPICI-EMTN-1-001");
  assert.strictEqual(studentUrl(LAND, "MAPICI EMTN-1-001"), LAND, "an ID with a space was attached");
  assert.strictEqual(studentUrl(LAND, "MAPICI-EMTN"), LAND, "an ID with one hyphen was attached");
  assert.strictEqual(studentUrl(LAND, ""), LAND);
  assert.strictEqual(studentUrl(LAND, undefined), LAND);
  assert.strictEqual(studentUrl("", "MAPICI-EMTN-1-001"), "");
});

t("nearly every credit row with a CPL page on file gets ?Exhibit=, shared builders included", () => {
  let rows = 0, ex = 0, shared = 0;
  for (const f of core.fams) for (const c of f.credit || []) {
    rows++;
    const b = f.builders[c[2]], u = studentUrl((core.landing || {})[c[0]], b && b[4]);
    if (/\?Exhibit=/.test(u)) { ex++; if (b[0] !== c[0]) shared++; }
  }
  assert.ok(rows > 200 && ex >= rows - 5, ex + " of " + rows + " credit rows carry ?Exhibit=");
  assert.ok(shared > 0, "no shared-builder row carries ?Exhibit=");
});

(async () => {
  // one family's other credit college loses its landing entry in the copy the page reads
  const fNc = core.fams.find((x) => x.status === "adopt" && x.progs.some((p) => p[15] === "nc" && (x.credit || []).some((c) => c[0] === p[0])));
  const ownName = fNc.progs.find((p) => p[15] === "nc" && fNc.credit.some((c) => c[0] === p[0]))[0];
  const dropped = fNc.credit.map((c) => c[0]).find((n) => n !== ownName && (core.landing || {})[n]);
  const coreDom = JSON.parse(JSON.stringify(core));
  if (dropped) delete coreDom.landing[dropped];
  const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adult-ed-cpl-starting-points/#browse",
    beforeParse(w) {
      w.fetch = (u) => Promise.resolve({ ok: true, json: () => Promise.resolve(/details/.test(u) ? det : coreDom) });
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
  {
    const body = d.getElementById("side-body");
    const ownRow = f.credit.find((c) => c[0] === row.querySelector("button.rowbtn").textContent.trim()) ||
      f.credit.find((c) => body.textContent.includes(c[0] + " already gives credit"));
    assert.ok(ownRow, "no credit row for the own college");
    const ownLink = [...body.querySelectorAll("p a")].find((a) => /^Send a student to/.test(a.textContent));
    assert.ok(ownLink, "the own-college block has no Send a student link");
    assert.strictEqual(ownLink.getAttribute("href"), studentUrl(coreDom.landing[ownRow[0]], f.builders[ownRow[2]][4]));
    assert.match(ownLink.getAttribute("href"), /\?Exhibit=/);
    // "Get credit at": each college's Send a student carries the MAP ID of the exhibit its chip opens
    const items = [...body.querySelectorAll("ul.list li")].filter((li) => li.querySelector('button.chip[data-side="college"]'));
    assert.strictEqual(items.length, f.credit.length, "Get credit at lists " + items.length + " of " + f.credit.length);
    let sharedSeen = 0, notOnFile = 0;
    for (const li of items) {
      const bi = +li.querySelector("button.chip").dataset.key, c = f.credit.find((x) => x[2] === bi && li.textContent.startsWith(x[0]));
      assert.ok(c, "a chip with no credit row");
      const a = [...li.querySelectorAll("a.qa-link")].find((x) => /Send a student/.test(x.textContent));
      if (!coreDom.landing[c[0]]) { assert.ok(!a && /CPL page not on file/.test(li.textContent), c[0] + " has no page on file"); notOnFile++; continue; }
      assert.strictEqual(a.getAttribute("href"), studentUrl(coreDom.landing[c[0]], f.builders[bi][4]), c[0]);
      assert.match(a.getAttribute("href"), /\?Exhibit=/);
      if (f.builders[bi][0] !== c[0]) sharedSeen++;
    }
    if (dropped) assert.strictEqual(notOnFile, 1, "the college with no landing entry does not read CPL page not on file");
    // Request Quick Adopt still opens the builder's own exhibit URL, untouched
    const builderUrls = new Set(f.builders.map((b) => b[2]));
    for (const a of [...body.querySelectorAll("a.qa-link")].filter((x) => /Request Quick Adopt/.test(x.textContent))) {
      assert.ok(builderUrls.has(a.getAttribute("href")), "a Request Quick Adopt href changed: " + a.getAttribute("href"));
    }
    console.log("ok  Send a student carries ?Exhibit= in both blocks (" + items.length + " colleges, " + sharedSeen + " on a shared builder; Quick Adopt untouched)");
    pass++;
  }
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
