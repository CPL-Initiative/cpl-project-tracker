/* the Exhibits list with its download, at 1440 and 390, on the local copy; presses the word and reads the file it makes */
const { chromium } = require("playwright"), fs = require("fs"), [, , PORT, OUT] = process.argv;
(async () => { const b = await chromium.launch();
  await Promise.all([[1440, 900], [390, 844]].map(async ([w, h]) => { const c = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true }), p = await c.newPage(), errs = [];
    p.on("pageerror", (e) => errs.push(String(e).slice(0, 120)));
    await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
    await p.goto("http://127.0.0.1:" + PORT + "/index.html#commons/lists/exhibits/path/ic", { waitUntil: "domcontentloaded", timeout: 60000 }); await p.waitForTimeout(2500);
    await p.evaluate(() => { const S = window.CPL_SESSION, s = { access_token: "stand-in", email: "reviewer@example.org", expires_at: 4102444800 }; S.get = () => s; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(s); window.dispatchEvent(new Event("cpl-session-changed")); document.dispatchEvent(new Event("cpl-session-changed")); });
    await p.waitForSelector("#ccol-download", { timeout: 40000 }); await p.waitForTimeout(1200);
    const said = await p.textContent("#ccol-download"), box = await p.evaluate(() => { const e = document.getElementById("ccol-download"), r = e.getBoundingClientRect(); e.scrollIntoView({ block: "center" }); return [Math.round(r.width), Math.round(r.height), document.documentElement.scrollWidth - innerWidth]; });
    const t0 = Date.now(), [d] = await Promise.all([p.waitForEvent("download"), p.click("#ccol-download")]), f = OUT + "_" + w + ".csv"; await d.saveAs(f);
    const L = fs.readFileSync(f, "utf8").split("\r\n"); console.log(w, said, "| box", box.join("x"), "| file", d.suggestedFilename(), L.length - 2, "rows in", Date.now() - t0, "ms | errors", errs.length, errs[0] || ""); console.log(L.slice(0, 3).join("\n").slice(0, 420));
    await p.screenshot({ path: OUT + "_" + w + ".png" }); await c.close(); })); await b.close(); })().catch((e) => { console.error(String(e.stack || e).slice(0, 400)); process.exit(1); });
