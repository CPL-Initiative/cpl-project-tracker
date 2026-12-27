/* the live site after #5559 and #5560: the Credit Recs card's line, and where two old Exhibits addresses land */
const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1440, height: 900 } }), L = "https://cpl-initiative.github.io/cpl-project-tracker/";
  const errs = [];
  async function open(hash) { const p = await c.newPage(); p.on("pageerror", (e) => errs.push(hash + " " + String(e).slice(0, 120)));
    await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
    await p.goto(L + "?t=" + Date.now() + hash, { waitUntil: "domcontentloaded", timeout: 60000 }); await p.waitForTimeout(2500);
    await p.evaluate(() => { const S = window.CPL_SESSION; if (!S) return; const s = { access_token: "stand-in", email: "reviewer@example.org", expires_at: 4102444800 }; S.get = () => s; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(s); window.dispatchEvent(new Event("cpl-session-changed")); document.dispatchEvent(new Event("cpl-session-changed")); });
    await p.waitForTimeout(5000); return p; }
  const [a, q, g, r] = await Promise.all([open("#commons/lists/crs"), open("#exhibits/queue"), open("#exhibits/progress"), open("#exhibits")]);
  console.log("card line:", await a.evaluate(() => { const out = []; document.querySelectorAll(".ccol-prog").forEach((e) => { const k = e.closest("[data-list],.ccol-tab,li,div"), x = e.getBoundingClientRect(), card = e.parentElement.getBoundingClientRect(); if (/curated, local|statewide/.test(e.textContent)) out.push(e.textContent.trim() + " | inside its card: " + (x.right <= card.right + 0.5)); }); return out.join(" ; ") || "not found"; }));
  for (const [n, p] of [["queue", q], ["progress", g], ["exhibits", r]]) console.log(n, "->", await p.evaluate(() => location.hash + " | " + [...document.querySelectorAll("#tab-exhibits .exh-tabs button, #tab-exhibits [role=tab], #tab-exhibits nav button")].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).join(", ")));
  console.log("errors:", errs.length, errs.slice(0, 2).join(" ; ")); await b.close(); })().catch((e) => { console.error(String(e.stack || e).slice(0, 400)); process.exit(1); });
