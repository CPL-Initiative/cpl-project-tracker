const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(); await Promise.all([[1440, 900, "light"], [1280, 720, "dark"], [390, 844, "light"]].map(async ([w, h, th]) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), threw = []; p.on("pageerror", (e) => threw.push(String(e).slice(0, 120)));
  await p.addInitScript((t) => { try { localStorage.setItem("cpl_theme", t); } catch (e) {} }, th); await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await p.goto("https://cpl-initiative.github.io/cpl-project-tracker/#commons/lists/slides", { waitUntil: "domcontentloaded", timeout: 60000 });
  try { await p.waitForSelector("#commons-deck h3", { timeout: 45000 }); } catch (e) { console.log(w, th, "not open", await p.evaluate(() => location.hash)); return; }
  await p.waitForTimeout(1200); const out = []; const N = Number(/of (\d+)/.exec(await p.textContent("#commons-deck-n"))[1]);
  for (let i = 1; i <= N; i++) { await p.evaluate((n) => CPL_COMMONS_DECK.go(n), i); await p.waitForTimeout(50); out.push(await p.evaluate(() => { const y = document.querySelector(".deck-body"); return [y.scrollHeight - y.clientHeight, document.querySelector(".deck").scrollWidth - innerWidth, document.querySelector(".deck h3").textContent]; })); }
  console.log(w + "x" + h, th, "slides", N, "tall:", out.filter((x) => x[0] > 2).length, "sideways:", out.filter((x) => x[1] > 0).length, "| 2:", out[1][2], "| last:", out[N - 1][2], "|", threw[0] || "no errors");
  await p.evaluate(() => CPL_COMMONS_DECK.go(1)); await p.waitForTimeout(400); await p.screenshot({ path: __dirname + "/pics/live_" + w + th + ".png" }); })); await b.close(); })();
