#!/usr/bin/env node
// Live places: opens each address on a list as a visitor and files what it showed (Sam, 2026-12-27: "making sure all the
// different working parts are working on the CPL pathways because that's the working end of all the college collections").
// It runs on GitHub's runner (live-places.yml), where the live database answers; a session's own workspace cannot reach it.
//
//   node scripts/live_places.js OUT_DIR LIST.json [BASE_URL]
// A row: { name, at, must: [patterns], never?: [patterns], press?: [button words], width?, root?, quiet? }. A quiet row files
// its verdict alone, with no words and no picture: the page shows a person's name.
// It reads only. A request that is not a GET is stopped and listed, so nothing is written, sent or paid for, and an email
// address is masked before the words are read or the picture is taken.
const fs = require("fs"), path = require("path");
const BASE = "https://cpl-initiative.github.io/cpl-project-tracker/", EMAIL = "[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+";
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const reads = (method) => /^(GET|HEAD|OPTIONS)$/.test(method);

// Runs in the page: masks every address, then gives the words of the part the row names, a letter's included.
function look([root, email]) {
  const R = new RegExp(email, "g"), w = document.createTreeWalker(document.body, 4), hide = (t) => t.replace(R, "[email]");
  for (let n; (n = w.nextNode());) if (n.nodeValue.search(R) >= 0) n.nodeValue = hide(n.nodeValue);
  document.querySelectorAll("textarea, input").forEach((x) => { if (x.value.search(R) >= 0) x.value = hide(x.value); });
  const at = document.querySelector(root) || document.body;
  return { words: [at.innerText].concat([...at.querySelectorAll("textarea")].map((x) => x.value)).join(" "), sideways: document.documentElement.scrollWidth - innerWidth };
}
// The verdict on what a page said: the patterns it misses and the ones it must never hold.
function judge(row, words) {
  const has = (p) => new RegExp(p, "i").test(words);
  return { missing: (row.must || []).filter((p) => !has(p)), found: (row.never || []).filter(has) };
}

async function visit(browser, row, base, out, i) {
  const t0 = Date.now(), errors = [], stopped = [], ctx = await browser.newContext({ viewport: { width: row.width || 1440, height: 900 } }), page = await ctx.newPage();
  const root = row.root || (/^#cpl-pathways/.test(row.at) ? "#cpl-pathways-root" : "main"), read = () => page.evaluate(look, [root, EMAIL]);
  page.on("pageerror", (e) => errors.push(clean(e.message).slice(0, 200)));
  await page.route("**/*", (r) => { const q = r.request(); if (reads(q.method())) return r.continue(); stopped.push(q.method() + " " + q.url().split("?")[0].slice(0, 140)); return r.abort(); });
  // Settled: the words have stood still for a second and a half, and none says Loading.
  const settle = async () => { let last = "", still = 0; for (let n = 0; n < 90 && still < 4; n++) { await page.waitForTimeout(400); const t = clean((await read()).words); still = t === last && t.length > 40 && !/\bLoading\b/.test(t) ? still + 1 : 0; last = t; } return still >= 4; };
  const got = { name: row.name, at: row.at, width: row.width || 1440, ok: false };
  try {
    await page.goto(base + row.at.replace(/ /g, "%20"), { waitUntil: "domcontentloaded", timeout: 45000 });
    const first = page.getByText("Begin the day"); await page.waitForTimeout(1500); if (await first.count()) await first.first().click();
    got.settled = await settle();
    for (const words of row.press || []) { await page.getByRole("button", { name: words }).filter({ visible: true }).first().click({ timeout: 8000 }); got.settled = await settle(); }
    const seen = await read(), v = judge(row, clean(seen.words));
    Object.assign(got, v, { sideways: seen.sideways, ok: !v.missing.length && !v.found.length && seen.sideways <= 1 && !errors.length });
    if (!row.quiet) { got.words = clean(seen.words).slice(0, 700); got.picture = String(i + 1).padStart(2, "0") + ".jpg"; await page.screenshot({ path: path.join(out, got.picture), type: "jpeg", quality: 60, fullPage: true }); }
  } catch (e) { got.note = clean(e.message).slice(0, 240); }
  await ctx.close();
  return Object.assign(got, { ms: Date.now() - t0, errors, stopped: [...new Set(stopped)] });
}

async function main([out, list, base = BASE]) {
  const rows = JSON.parse(fs.readFileSync(list, "utf8")).places, got = [];
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const browser = await require("playwright").chromium.launch();
  let next = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (next < rows.length) { const i = next++; got[i] = await visit(browser, rows[i], base, out, i); console.log((got[i].ok ? "ok    " : "FAILS ") + JSON.stringify(Object.assign({}, got[i], { words: undefined })).slice(0, 460)); } }));
  await browser.close();
  const o = { read_at: new Date().toISOString().slice(0, 16) + "Z", page: base, places: got.length, failing: got.filter((g) => !g.ok).length, rows: got };
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(o, null, 1) + "\n");
  console.log(o.places + " places, " + o.failing + " failing");
}
module.exports = { judge, look, reads, clean, EMAIL };
if (require.main === module) main(process.argv.slice(2)).catch((e) => { console.error(e); process.exit(1); });
