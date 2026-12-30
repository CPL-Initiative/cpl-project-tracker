// Read the live front page's wall as a visitor who is not signed in, and take its picture.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 120)));
  await p.goto("https://cpl-initiative.github.io/cpl-project-tracker/index.html?x=" + Date.now(), { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => document.querySelectorAll(".cfr-hang figure").length > 2, null, { timeout: 45000 });
  await p.keyboard.press("Escape"); await p.waitForTimeout(2500);
  console.log(JSON.stringify(await p.evaluate(() => ({ wall: Array.from(document.querySelectorAll(".cfr-hang figure")).map(f => f.className + ": " + f.querySelector("figcaption").innerText.replace(/\n/g, " / ")), unseen: !!document.querySelector(".cfr-unseen"), menuHasSkyView: /SkyView/.test(document.querySelector("nav.cpl-tabs").textContent) }))), errs.length);
  const w = await p.$(".cfr-wall"); await w.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); await w.screenshot({ path: "/tmp/claude-0/s/191517059510/scratchpad/stud/live_wall.jpg", type: "jpeg", quality: 60 });
  await b.close();
})();
