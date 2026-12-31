// Adult education and noncredit: CPL starting points. College noncredit programs are peers of the adult school
// programs (Kathy's ask, relayed by Sam, 2026-11-29).
//
// The failure this guards: a noncredit program listed only as a side list, never counted, filtered or opened, which
// is what the first version did. So the data must carry every program's segment, the noncredit rows must be full
// program rows, and the page must filter by segment and say what a noncredit program's own college already holds.
// The page is run in jsdom with its Provider picker set to college noncredit.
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

// Exam credit through the credit version of a course (noncredit chip PR C, Sam Dec 2, 2026). The failure this guards:
// a page row that loses its COCI program (the rows carry no control number, so the join is college and title), or a
// noncredit course that shows a credit course other than its own credit version.
const tkey = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
t("every Cabrillo noncredit row joins its COCI program; Quickbooks reads ACCT 463 through ACCT 163", () => {
  const nc = core.noncredit;
  assert.ok(nc && nc._built_by === "kb/_build_adult_ed_noncredit_exam.py", "no noncredit block from its builder");
  const cab = nc.colleges.Cabrillo.programs;
  const rows = core.fams.flatMap((f) => f.progs.filter((p) => p[15] === "nc" && p[0] === "Cabrillo"));
  assert.strictEqual(rows.length, 12, "Cabrillo has " + rows.length + " noncredit rows on the page");
  for (const p of rows) assert.ok(cab.some((c) => tkey(c[0]) === tkey(p[1])), p[1] + " joins no COCI program");
  const qb = cab.find((c) => c[0] === "Accounting for Quickbooks");
  assert.strictEqual(qb[1], "42622");
  const e = qb[2].find((x) => x[0] === "ACCT 463");
  assert.deepStrictEqual(e && [e[2], e[4], e[6]], ["ACCT 163", "MAPCBEN-Q-1-001", 100]);
  assert.ok(cab.filter((c) => c[2].length).length >= 38, "Cabrillo has fewer than 38 programs with exam credit");
  for (const c of Object.values(nc.colleges)) for (const p of c.programs) for (const x of p[2])
    assert.ok(x[0] && x[2] && x[0] !== x[2] && typeof x[6] === "number", p[0] + ": an exam credit line without its two courses or score");
});

// An Approved COCI noncredit program counts beside an Active one (S772, COBIx's #4158 note). The failure this guards:
// a program filter on STATUS "Active" alone, which dropped five page rows at colleges with exam credit, among them
// Mt. San Antonio's Pharmacy Technician (COCI 41168, Approved).
t("an Approved COCI noncredit program is listed and its page row joins it (Mt. San Antonio Pharmacy Technician)", () => {
  const nc = core.noncredit;
  assert.match(nc._sources.programs, /STATUS Active or Approved/);
  const ph = nc.colleges["Mt. San Antonio"].programs.find((c) => tkey(c[0]) === tkey("Pharmacy Technician"));
  assert.ok(ph, "Mt. San Antonio's Approved Pharmacy Technician is not listed");
  assert.strictEqual(ph[1], "41168");
  for (const [college, title] of [["Mt. San Antonio", "Pharmacy Technician"], ["Mission", "Emergency Medical Technician"],
    ["Saddleback", "Community Health Worker"]]) {
    const row = core.fams.some((f) => f.progs.some((p) => p[15] === "nc" && p[0] === college && tkey(p[1]) === tkey(title)));
    assert.ok(row, college + " " + title + " is no longer a page row");
    assert.ok(nc.colleges[college].programs.some((c) => tkey(c[0]) === tkey(title)), college + " " + title + " joins no COCI program");
  }
});

(async () => {
  // one family's other credit college loses its landing entry in the copy the page reads
  const fNc = core.fams.find((x) => x.status === "adopt" && x.progs.some((p) => p[15] === "nc" && (x.credit || []).some((c) => c[0] === p[0])));
  const ownName = fNc.progs.find((p) => p[15] === "nc" && fNc.credit.some((c) => c[0] === p[0]))[0];
  const dropped = fNc.credit.map((c) => c[0]).find((n) => n !== ownName && (core.landing || {})[n]);
  const coreDom = JSON.parse(JSON.stringify(core));
  if (dropped) delete coreDom.landing[dropped];
  // one Cabrillo pair scores under 100 in the copy the page reads, so its caveat shows beside a score-100 pair
  coreDom.noncredit.colleges.Cabrillo.programs.find((p) => p[0] === "Accounting for Quickbooks")[2].find((e) => e[0] === "ACCT 451A")[6] = 75;
  const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adult-ed-cpl-starting-points/#browse",
    beforeParse(w) {
      w.fetch = (u) => Promise.resolve({ ok: true, json: () => Promise.resolve(/details/.test(u) ? det : /caep_core/.test(u) ? coreDom : JSON.parse(fs.readFileSync(path.join(DIR, u), "utf8"))) });
      w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {} }));
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
    },
  });
  const w = dom.window, d = w.document;
  await new Promise((r) => setTimeout(r, 300));
  const seg = d.getElementById("seg");
  assert.ok(seg, "no Provider picker");
  assert.deepStrictEqual([...seg.options].map((o) => o.value), ["", "ae", "rop", "nc", "nccpl"]);
  seg.value = "nc"; seg.dispatchEvent(new w.Event("change"));
  assert.match(d.getElementById("rnote").textContent, new RegExp("of " + core.fams.length + " credentials match"));
  const fig = d.querySelector('.card button.fig[data-list="cc"]');
  assert.ok(fig && /teaching it in noncredit/.test(fig.textContent), "card has no noncredit figure");
  // a college that already awards CPL for the credential says so on its noncredit program's own page
  const f = core.fams.find((x) => x.status === "adopt" && x.progs.some((p) => p[15] === "nc" && (x.credit || []).some((c) => c[0] === p[0])));
  assert.ok(f, "no noncredit program at a college that awards CPL");
  d.querySelector('.card button.fig[data-list="cc"][data-fam="' + f.id + '"]').click();
  const row = [...d.querySelectorAll(".bbar tbody tr")].find((tr) => /Awards CPL/.test(tr.textContent));
  assert.ok(row, "the noncredit list names no college that awards CPL");
  row.querySelector("button.rowbtn").click();
  assert.match(d.getElementById("side-body").textContent, /already awards CPL for/);
  {
    const body = d.getElementById("side-body");
    const ownRow = f.credit.find((c) => c[0] === row.querySelector("button.rowbtn").textContent.trim()) ||
      f.credit.find((c) => body.textContent.includes(c[0] + " already awards CPL"));
    assert.ok(ownRow, "no credit row for the own college");
    const ownLink = [...body.querySelectorAll("p a")].find((a) => /^Send a student to/.test(a.textContent));
    assert.ok(ownLink, "the own-college block has no Send a student link");
    assert.strictEqual(ownLink.getAttribute("href"), studentUrl(coreDom.landing[ownRow[0]], f.builders[ownRow[2]][4]));
    assert.match(ownLink.getAttribute("href"), /\?Exhibit=/);
    // Colleges that award CPL: each college's Send a student carries the MAP ID of the exhibit its chip opens
    const items = [...body.querySelectorAll("ul.list li")].filter((li) => li.querySelector('button.chip[data-side="college"]'));
    assert.strictEqual(items.length, f.credit.length, "Colleges that award CPL lists " + items.length + " of " + f.credit.length);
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
  // the CPL chip (Sam, 2026-11-27, carried from CPL Pathways): opens the colleges that award CPL below, and says so
  const chip = d.querySelector('.card .cplchip[data-cpl="' + f.id + '"]');
  assert.ok(chip && chip.querySelector("svg path"), "the card has no CPL chip with the MAP pointer");
  assert.ok(!/rotate/.test(chip.querySelector("svg").getAttribute("style") || ""), "the pointer turns in its path, never a CSS rotate at rest");
  chip.click();
  assert.strictEqual(chip.getAttribute("aria-expanded"), "true", "the open chip does not say it is open");
  assert.ok([...d.querySelectorAll(".bbar .bar-list")].some((x) => /Colleges that award CPL/.test(x.textContent)), "the chip opened no colleges list");
  chip.click();
  assert.strictEqual(chip.getAttribute("aria-expanded"), "false", "a second click does not close it");
  // a row whose region has no college that awards CPL still carries the chip, opening the statewide list
  seg.value = ""; seg.dispatchEvent(new w.Event("change"));
  w.location.hash = "#adopt"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
  // (a credential with no CPL anywhere has no chip at all, so the check reads one that some college awards CPL for)
  const credited = new Set(core.fams.filter((x) => x.builders.length).map((x) => x.id));
  const rowNoLocal = [...d.querySelectorAll(".qt tbody tr")].find((tr) => /None yet/.test(tr.textContent) && credited.has(tr.querySelector("button[data-qfam]").dataset.qfam));
  if (rowNoLocal) {
    const c2 = rowNoLocal.querySelector(".cplchip");
    assert.ok(c2 && c2.dataset.creg === "", "a row with no CPL in its region has no statewide chip");
  }
  console.log("ok  the page filters to college noncredit and names the own college's CPL (" + f.name + ")");
  pass++;

  // Exam credit through the credit version of a course (noncredit chip PR C). Cabrillo's Accounting for Quickbooks
  // lists ACCT 463 through ACCT 163 (MAPCBEN-Q-1-001), its Send a student link names that exhibit, a pair under 100
  // reads as unconfirmed, and the college's side lists every COCI Active or Approved noncredit program.
  {
    w.location.hash = "#browse"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    seg.value = "nc"; seg.dispatchEvent(new w.Event("change"));
    const qb = core.fams.find((x) => x.id === "quickbooks-certified-user");
    d.querySelector('.card button.fig[data-list="cc"][data-fam="' + qb.id + '"]').click();
    const cabRow = [...d.querySelectorAll('.bbar tbody tr[data-fam="' + qb.id + '"]')].find((tr) => tr.dataset.key === "Cabrillo");
    assert.ok(cabRow, "the QuickBooks noncredit list has no Cabrillo row");
    cabRow.querySelector("button.rowbtn").click();
    const body = d.getElementById("side-body");
    const all = [...body.querySelectorAll(".sec")].find((s) => /^All noncredit programs/.test(s.querySelector("h3").textContent));
    assert.ok(all, "Cabrillo's side has no All noncredit programs list");
    const cab = coreDom.noncredit.colleges.Cabrillo.programs, chips = cab.filter((p) => p[2].length);
    assert.strictEqual(all.querySelector("h3").textContent, "All noncredit programs (" + cab.length + ")");
    assert.match(all.textContent, new RegExp(chips.length + " of the " + cab.length + " active or approved noncredit programs"));
    assert.strictEqual(all.querySelectorAll("ul.ncall")[0].children.length, chips.length, "the exam-credit programs are not all listed first");
    assert.ok(all.querySelector("details.ncmore"), "the programs with no exam credit are not set apart");
    const prog = [...body.querySelectorAll('button.rowbtn[data-side="prog"]')].find((b) => b.textContent === "Accounting for Quickbooks");
    assert.ok(prog, "Cabrillo's side does not list Accounting for Quickbooks");
    prog.click();
    await new Promise((r) => setTimeout(r, 100)); // a program's side waits on caep_details.json
    const exam = [...body.querySelectorAll(".sec")].find((s) => s.querySelector("h3").textContent === "Exam credit through the credit version of a course");
    assert.ok(exam, "Accounting for Quickbooks has no exam credit section");
    const items = [...exam.querySelectorAll("ul.exam li")];
    const q = items.find((li) => /^ACCT 463 Using QuickBooks, through ACCT 163 Using QuickBooks: QuickBooks, exhibit MAPCBEN-Q-1-001/.test(li.textContent));
    assert.ok(q, "ACCT 463 does not read through ACCT 163, MAPCBEN-Q-1-001");
    assert.strictEqual(q.querySelector("a.qa-link").getAttribute("href"), studentUrl(coreDom.landing.Cabrillo, "MAPCBEN-Q-1-001"));
    assert.ok(!/hasn’t confirmed/.test(q.textContent), "a score-100 pair reads as unconfirmed");
    const low = items.find((li) => /^ACCT 451A/.test(li.textContent));
    assert.ok(low && /Matched by course title; the college hasn’t confirmed this match yet\./.test(low.textContent), "the pair under 100 has no caveat");
    assert.ok(!/mirror|twin/i.test(body.textContent), "the side says mirror or twin");
    console.log("ok  Accounting for Quickbooks lists ACCT 463 through ACCT 163 with Send a student; " + chips.length + " of " + cab.length + " Cabrillo programs");
    pass++;
  }
  // Quick Adopt queue (Sam, 2026-12-21, S856): one row per credential, no Region column; the region dropdown narrows
  // the rows, and could adopt reads the Exhibits tab's list (kb/_build_adult_ed_could_adopt.py), so CNA names colleges.
  {
    seg.value = ""; seg.dispatchEvent(new w.Event("change"));
    const sel = d.getElementById("region");
    sel.value = ""; sel.dispatchEvent(new w.Event("change"));
    w.location.hash = "#adopt"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    const heads = [...d.querySelectorAll(".qt thead th")].map((th) => th.textContent.trim());
    assert.ok(!heads.includes("Region"), "the queue still has a Region column: " + heads.join(" | "));
    assert.strictEqual(d.querySelectorAll(".qt colgroup col").length, heads.length, "the colgroup does not match the columns");
    const more = d.querySelector('[data-qmore]'); if (more) more.click();
    const ids = () => [...d.querySelectorAll(".qt tbody tr")].map((tr) => tr.querySelector("button[data-qfam]").dataset.qfam);
    const all = ids();
    assert.strictEqual(new Set(all).size, all.length, "a credential shows more than once in the queue");
    const cna = core.fams.find((x) => x.id === "certified-nursing-assistant-cna");
    assert.ok(cna.potential.length >= 10, "CNA lists " + cna.potential.length + " colleges that could adopt it");
    const cnaRow = [...d.querySelectorAll(".qt tbody tr")].find((tr) => tr.querySelector('button[data-qfam="' + cna.id + '"]'));
    assert.ok(cnaRow && !/None listed/.test(cnaRow.children[4].textContent), "the CNA row names no college that could adopt it");
    const reg = cna.potential[0][1];
    sel.value = reg; sel.dispatchEvent(new w.Event("change"));
    const inReg = ids();
    assert.ok(inReg.length && inReg.length <= all.length && new Set(inReg).size === inReg.length, "the region dropdown does not narrow the queue");
    const cnaReg = [...d.querySelectorAll(".qt tbody tr")].find((tr) => tr.querySelector('button[data-qfam="' + cna.id + '"]'));
    const want = cna.potential.filter((p) => p[1] === reg).map((p) => p[0]);
    for (const n of want) assert.ok(cnaReg.children[4].textContent.includes(n), n + " is missing from CNA in " + reg);
    for (const p of cna.potential.filter((p) => p[1] !== reg)) assert.ok(!cnaReg.children[4].textContent.includes(p[0] + ","), p[0] + " shows outside its region");
    // the hero's figures count the loaded data
    const pairs = new Set();
    core.fams.forEach((f) => (f.credit || []).concat(f.potential || []).forEach((c) => pairs.add(f.id + "|" + c[0])));
    assert.strictEqual(d.getElementById("fact-pairs").textContent, pairs.size.toLocaleString("en-US"), "the pairings figure is typed in");
    sel.value = ""; sel.dispatchEvent(new w.Event("change"));
    console.log("ok  the queue shows each of " + all.length + " credentials once; " + reg + " narrows it to " + inReg.length + "; CNA could adopt at " + cna.potential.length);
    pass++;
  }
  // A school's panel and a program's lead to the credential's own page on CPL Pathways, from that school (Sam, 2026-12-30: "pick
  // the best features from each view"), and to the school's front page there; a group that names no one certification has no page
  // of its own, so its schools lead to theirs alone.
  {
    const body = d.getElementById("side-body");
    const lead = (id, name) => {
      d.querySelector('.qt button[data-qfam="' + id + '"]').click();
      const row = [...d.querySelectorAll('.bbar tbody tr[data-fam="' + id + '"]')].find((tr) => !name || tr.dataset.key === name);
      row.querySelector("button.rowbtn").click();
      return { school: row.dataset.key, links: [...body.querySelectorAll('a[href*="#cpl-pathways/"]')].map((x) => decodeURIComponent(x.getAttribute("href").split("#cpl-pathways/")[1])) };
    };
    const CV = "Chino Valley Adult School", both = ["credential/EMT certification/class/" + CV, "schools/" + CV];
    assert.deepStrictEqual(lead("emt-certification", CV).links, both, "a school's panel does not lead to the route and the front page");
    body.querySelector('button.rowbtn[data-side="prog"]').click();
    await new Promise((r) => setTimeout(r, 100));
    assert.ok(/CPL Pathways/.test(body.textContent) && both.every((x) => body.innerHTML.includes(x.split("/").map(encodeURIComponent).join("/"))), "a program's panel does not lead there");
    const unnamed = core.fams.filter((x) => /no single|(certification|handler) not named/i.test(x.name));   // OSHA's cards have a page: 10 and 30 are both named there
    assert.ok(unnamed.length > 0);
    for (const f of unnamed) { const at = lead(f.id); assert.deepStrictEqual(at.links, ["schools/" + at.school], f.name + " has a link to a page it does not have"); }
    console.log("ok  a school's program leads to its own route to a degree; the groups that name no certification do not");
    pass++;
  }
  console.log(pass + " passed");
  w.close();
})().catch((e) => { console.error(e); process.exit(1); });
