const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await p.goto("https://cpl-initiative.github.io/cpl-project-tracker/#commons/lists/slides/programs", { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForSelector("#commons-deck h3", { timeout: 45000 }); await p.waitForTimeout(1500);
  console.log("slide", await p.textContent("#commons-deck-n"), "|", (await p.textContent("#commons-deck h3")).slice(0, 80), "|", await p.evaluate(() => location.hash), "|", (await p.evaluate(() => document.querySelector(".deck-body").innerText)).replace(/\s+/g, " ").slice(0, 900));
  await p.screenshot({ path: __dirname + "/pics/live_programs.png" }); await b.close(); })();
