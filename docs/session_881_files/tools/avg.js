const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
  await p.goto(process.argv[2], { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => document.querySelectorAll(".cfr-range svg path").length > 200, null, { timeout: 45000 });
  await p.waitForTimeout(800); await p.keyboard.press("Escape"); await p.waitForTimeout(600);
  await p.click('.cfr-how [data-cfr-how="bars"]'); await p.waitForTimeout(1300);
  if (process.argv[4]) { await p.click('.cfr-how [data-cfr-how="names"]'); await p.waitForTimeout(500); }
  console.log(JSON.stringify(await p.evaluate(() => ({ per: Array.from(document.querySelectorAll(".cfr-per")).map(n => n.innerText), to: Array.from(document.querySelectorAll(".cfr-to")).map(n => n.innerText), name: (n => n && getComputedStyle(n).fontSize)(document.querySelector(".cfr-name")) }))));
  await p.screenshot({ path: process.argv[3] }); await b.close();
})();
