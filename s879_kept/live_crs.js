/* node live_crs.js : the Credit Recs card on the live site, as a signed-in reviewer sees its face. Reads only. */
const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })).newPage(), errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 140)));
  await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await p.goto("https://cpl-initiative.github.io/cpl-project-tracker/index.html?x=" + Date.now() + "#commons", { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => window.CPL_SESSION && window.CPL_CANONICAL_LISTS, null, { timeout: 60000 });
  await p.evaluate(() => { const S = window.CPL_SESSION, s = { access_token: "stand-in", email: "reviewer@example.org", expires_at: 4102444800 }; S.get = () => s; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(s); window.dispatchEvent(new Event("cpl-session-changed")); });
  await p.waitForSelector("#ccol-tab-crs", { timeout: 60000 }); await p.waitForTimeout(6000);
  console.log(await p.evaluate(() => ((document.querySelector("#ccol-tab-crs").closest("[data-list]") || document.querySelector("#ccol-tab-crs").parentNode).innerText + " ## " + [...document.querySelectorAll(".ccol-lc")].map((x) => x.innerText.replace(/\s+/g, " ").slice(0, 60)).join(" / ")).replace(/\s+/g, " ").slice(0, 1200)), "| errors:", errs.join(" ; ") || "none");
  await b.close(); })().catch((e) => { console.error(String(e).slice(0, 300)); process.exit(1); });
