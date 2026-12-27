#!/usr/bin/env node
// CPL Pathways, walked as a visitor (Sam, 2026-12-27: "making sure all the different working parts are working on the
// CPL pathways because that's the working end of all the college collections").
//
// Opens the published page signed out, as a college and as a student, presses each working part, and files one row a
// part: whether it did its job, how long it took and what it showed. It reads only: every request that is not a GET is
// stopped and listed, so no form is sent and nothing is written.
//
//   node scripts/pathways_walk.js OUT_DIR LANE [BASE_URL]
// A lane is front, phone or the number of an example below; the lanes run side by side (pathways-walk.yml).
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const out = process.argv[2] || "walk", LANE = process.argv[3] || "front", BASE = process.argv[4] || "https://cpl-initiative.github.io/cpl-project-tracker/";
// A college, what to type in its finder, and why it is here.
const EXAMPLES = [["Cerritos College", "ironworker", "the apprenticeship that leads to a bachelor's degree"],
  ["Norco College", "construction", "a program with credentials to adopt"], ["Foothill College", "dental hygiene", "a bachelor's degree the page maps by hand"],
  ["American River College", "welding", "a trades certificate"]];
const rows = [], stopped = [], errors = [];
let page, shot = 0;
const wait = (ms) => page.waitForTimeout(ms), clean = (s) => String(s || "").replace(/\s+/g, " ").trim();

async function part(name, fn) {
  const t0 = Date.now(), row = { part: name, ok: true };
  try {
    const got = await Promise.race([fn(), new Promise((_, no) => setTimeout(() => no(new Error("no answer in 60 seconds")), 60000))]);
    if (got && got.ok === false) row.ok = false;
    Object.assign(row, got || {});
  } catch (e) { row.ok = false; row.note = clean(e.message).slice(0, 220); }
  row.ms = Date.now() - t0;
  rows.push(row);
  console.log((row.ok ? "ok    " : "FAILS ") + name + " " + row.ms + " ms " + JSON.stringify(Object.assign({}, row, { part: undefined, ok: undefined, ms: undefined })).slice(0, 900));
}
async function picture(name, whole) { await page.screenshot({ path: path.join(out, LANE + "_" + String(++shot).padStart(2, "0") + "_" + name + ".jpg"), type: "jpeg", quality: 55, fullPage: !!whole }); }
// What a reader sees on the tab now: headings, the words that act, the chips by kind, the height, a sideways scroll.
const seen = () => page.evaluate(() => {
  const r = document.querySelector("#cpl-pathways-root"), v = (x) => x.offsetParent !== null, c = (s) => [...r.querySelectorAll(s)].filter(v).length, t = (x) => x.textContent.replace(/\s+/g, " ").trim();
  const tiles = [...r.querySelectorAll(".cplpw-rtile")].filter(v), both = tiles.filter((x) => x.querySelector(".cplpw-rcpl") && x.querySelector(".cplpw-rcadopt"));
  return { heads: [...r.querySelectorAll("h1,h2,h3,h4")].filter(v).map(t).slice(0, 24), words: [...new Set([...r.querySelectorAll("button,a[href],select,summary")].filter(v).map((x) => t(x).slice(0, 42)))].slice(0, 46),
    courses: tiles.length, cpl: c(".cplpw-rcpl"), adopt: c(".cplpw-rcadopt"), cplAndAdopt: both.length, cplAndAdoptNoted: both.filter((x) => x.querySelector(".cplpw-rcadopt").title).length, slos: c(".cplpw-outchip"),
    text: r.innerText.length, high: r.scrollHeight, sideways: document.documentElement.scrollWidth - innerWidth };
});
const cards = () => page.evaluate(() => [...document.querySelectorAll("#cpl-pathways-root .cplpw-card")].map((x) => x.innerText.replace(/\s+/g, " ").trim().slice(0, 90)));
const listed = () => page.evaluate(() => { const l = document.querySelector("#cplpw-list"); return l ? { rows: l.querySelectorAll("button.cplpwl-open").length, says: (l.innerText.match(/[\d,]+ (of [\d,]+ )?(pathways|programs|rows|credentials)[^\n]{0,60}/) || [""])[0], first: [...l.querySelectorAll("button.cplpwl-open")].slice(0, 4).map((b) => b.textContent.trim().slice(0, 60)) } : { rows: 0, says: "no list" }; });
const shown = (sel) => page.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().height > 0); return e ? e.innerText.replace(/\s+/g, " ").trim().slice(0, 420) : null; }, sel);
const has = async (sel) => (await page.locator(sel).filter({ visible: true }).count()) > 0;
async function press(sel, nth) { const e = page.locator(sel).filter({ visible: true }).nth(nth || 0); await e.scrollIntoViewIfNeeded({ timeout: 4000 }); await e.click({ timeout: 6000 }); }
// A college's page is ready when no figure says Reading; a program's page carries no figure and is ready when its text stands.
async function settled() { for (let i = 0; i < 90; i++) { const c = await cards(); if (c.length ? !c.some((x) => /Reading/.test(x)) : i > 8 && (await page.locator("#cpl-pathways-root h2").count()) > 0) return c; await wait(500); } return cards(); }
// Kept in the page itself: milliseconds from the page's start to its first listed program and to its last figure.
const CLOCK = () => { const t = (window.__walk = {}); const iv = setInterval(() => { const n = Math.round(performance.now()); if (!t.list && document.querySelector("#cplpw-list button.cplpwl-open")) t.list = n; const c = [...document.querySelectorAll("#cpl-pathways-root .cplpw-card")]; if (!t.figures && c.length && !c.some((x) => /Reading/.test(x.textContent))) { t.figures = n; clearInterval(iv); } }, 100); };
let asked = 0;
const clock = async () => Object.assign({}, await page.evaluate(() => window.__walk || null), { databaseReads: asked });
async function go(hash) {
  asked = 0;
  await page.goto("about:blank"); await page.goto(BASE + "#" + hash, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#cpl-pathways-root *", { timeout: 30000 }); await wait(2500);
  const open = page.locator("text=Begin the day"); const first = await open.count();
  if (first) { await open.first().click(); await wait(400); }
  return first > 0;
}
async function find(words) { await page.fill("#cplpw-list input[type=search]", words); await wait(1500); return listed(); }
const opensAndCloses = async (press1, panel, close) => { await press1(); await wait(3500); const says = await shown(panel); await close(); await wait(500); return { ok: !!says && !(await shown(panel)), says: says ? says.slice(0, 300) : "nothing opened", closes: !(await shown(panel)) }; };

async function record(college, words) {
  const tag = college.split(" ")[0].toLowerCase();
  await part(college + ": its programs", async () => { await page.selectOption("select.cplpw-colsel", { label: college }); const c = await settled(); await picture(tag + "_college", true); return { ok: c.length > 0, cards: c, list: await listed(), sees: await seen() }; });
  await part(college + ": the finder, " + words, async () => { const l = await find(words); return { ok: l.rows > 0, list: l }; });
  await part(college + ": a program opens", async () => { await press("#cplpw-list button.cplpwl-open"); await page.waitForSelector(".cplpw-rprog, .cplpw-course, .cplpw-lchip", { timeout: 25000 }); await wait(2500); await picture(tag + "_program", true); return { at: await page.evaluate(() => location.hash), sees: await seen() }; });
  if (!(await has(".cplpw-rprog"))) return;
  const esc = () => page.keyboard.press("Escape");
  await part(college + ": a course code opens its details", () => opensAndCloses(async () => { await press(".cplpw-rcode"); await wait(1500); await picture(tag + "_course"); }, ".cplpw-cside", () => press(".cplpw-cside-close")));
  if (await has(".cplpw-rcpl")) await part(college + ": a CPL chip opens the college's landing page", () => opensAndCloses(async () => { await press(".cplpw-rcpl"); await wait(3000); await picture(tag + "_cpl"); }, ".cplpw-gbar", () => press(".cplpw-gbar-close")));
  if (await has(".cplpw-rcadopt")) await part(college + ": Adopt opens the request", () => opensAndCloses(async () => { await press(".cplpw-rcadopt"); await wait(1500); await picture(tag + "_adopt"); }, ".cpladp-panel, .cplpw-panel", esc));
  if (await has(".cplpw-outchip")) await part(college + ": a course's outcomes open", async () => { await press(".cplpw-outchip"); await wait(1500); return { says: (await shown(".cplpw-outinline, .cplpw-panel")) || "nothing opened", ok: !!(await shown(".cplpw-outinline, .cplpw-panel")) }; });
  await part(college + ": programs that stack", async () => { const s = await shown(".cplpw-rstack"); return { ok: true, says: s || "none shown" }; });
  if (await has(".cplpw-rcerts-open")) await part(college + ": industry certifications open", async () => { await press(".cplpw-rcerts-open"); await wait(1500); const s = await shown(".cplpw-panel, .cplpw-cside"); await esc(); return { ok: !!s, says: s || "nothing opened" }; });
  await part(college + ": the view by term", async () => { await press(".cplpw-rseg button:has-text('By term')"); await wait(800); await picture(tag + "_term", true); return { sees: await seen() }; });
  await part(college + ": the student's view", async () => { await press(".cplpw-rseg button:has-text('By requirement')"); await press(".cplpw-rseg button:has-text('Student')"); await wait(1200); await picture(tag + "_student", true); const s = await seen(); return { ok: s.adopt === 0, sees: s }; });
  await part(college + ": back to the college's programs", async () => { await press("button.cplpw-back"); await wait(800); const l = await listed(); return { ok: l.rows > 0, list: l }; });
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const open = async (w) => { page = await (await b.newContext({ viewport: { width: w, height: 900 }, acceptDownloads: true })).newPage(); page.on("pageerror", (e) => errors.push(clean(e.message).slice(0, 200)));
    page.on("request", (q) => { if (/\.supabase\.co\//.test(q.url())) asked++; }); await page.addInitScript(CLOCK);
    await page.route("**/*", (r) => { const q = r.request(); if (q.method() === "GET" || q.method() === "OPTIONS" || q.method() === "HEAD") return r.continue(); stopped.push(q.method() + " " + q.url().split("?")[0].slice(0, 120)); return r.abort(); }); };
  await open(LANE === "phone" ? 390 : 1440);
  if (LANE === "front") {
  await part("the front page", async () => { const p = await go("cpl-pathways"); const c = await settled(); await picture("front", true); return { ok: c.length > 0 && !c.some((x) => /Reading|TBA/.test(x)), clock: await clock(), paintingFirst: p, cards: c, list: await listed(), sees: await seen() }; });
  await part("the filter words", async () => { const got = {}; for (const w of ["Degrees", "Certificates", "Noncredit", "CPL here", "Could adopt", "All"]) { await press("#cplpw-list button:has-text('" + w + "')"); await wait(700); got[w] = (await listed()).says; } return { got }; });
  await part("the finder across the state", async () => { const l = await find("welding"); return { ok: l.rows > 0, list: l }; });
  await part("the Credentials side", async () => { await press("#cpl-pathways-root button:has-text('Credentials')"); await wait(3500); await picture("credentials", true); return { list: await listed(), sees: await seen() }; });
  }
  if (EXAMPLES[LANE]) { const [c, w] = EXAMPLES[LANE]; await part("the page opens for " + c, async () => { await go("cpl-pathways"); await settled(); return {}; }); await record(c, w); }
  if (LANE === "front") await part("the Cerritos bachelor's degree", async () => { await go("cpl-pathways/college/Cerritos%20College/pathway/cerritos-field-ironworker-bs"); await wait(3000); await picture("cerritos_bs", true); return { sees: await seen() }; });
  if (LANE === "phone") for (const [n, h] of [["front", "cpl-pathways"], ["college", "cpl-pathways/college/Cerritos%20College"], ["degree", "cpl-pathways/college/Cerritos%20College/pathway/cerritos-field-ironworker-bs"]])
    await part("on a phone: the " + n, async () => { await go(h); await settled(); await picture("phone_" + n, true); const s = await seen(); return { ok: s.sideways <= 1, clock: await clock(), high: s.high, sideways: s.sideways }; });
  await b.close();
  const o = { lane: LANE, walked: new Date().toISOString().slice(0, 16) + "Z", page: BASE, parts: rows.length, failing: rows.filter((r) => !r.ok).length, writesStopped: [...new Set(stopped)], errors: [...new Set(errors)], rows };
  fs.writeFileSync(path.join(out, "walk_" + LANE + ".json"), JSON.stringify(o, null, 1) + "\n");
  console.log(o.parts + " parts, " + o.failing + " failing; writes stopped: " + o.writesStopped.length + "; page errors: " + o.errors.length);
})().catch((e) => { console.error(e); process.exit(1); });
