const { chromium } = require("playwright");
(async () => { const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  for (const [n, w] of [["wide", 1440], ["phone", 390]]) { const p = await b.newPage({ viewport: { width: w, height: n === "phone" ? 1500 : 900 }, deviceScaleFactor: 2 }); await p.goto("file://" + __dirname + "/pathway.html"); await p.waitForTimeout(400);
    console.log(n, await p.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth - innerWidth])); await p.screenshot({ path: __dirname + "/20261227_CPL_Pathways_simpler_page_" + n + ".png", fullPage: n === "wide" }); } await b.close(); })();
