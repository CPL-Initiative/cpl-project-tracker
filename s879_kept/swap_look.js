/* find and replace on the local copy, at 1440 and 390: types a real example, shows the changes, saves nothing */
const { chromium } = require("playwright"), [, , PORT, OUT, FIND, REP] = process.argv;
(async () => { const b = await chromium.launch();
  await Promise.all([[1440, 900], [390, 844]].map(async ([w, h]) => { const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), errs = [];
    p.on("pageerror", (e) => errs.push(String(e).slice(0, 140)));
    await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
    await p.addInitScript(() => { const go = () => { const S = window.CPL_SESSION; if (!S) return setTimeout(go, 30); const s = { access_token: "stand-in", email: "reviewer@example.org", expires_at: 4102444800 }; S.get = () => s; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(s); }; go(); });
    await p.goto("http://127.0.0.1:" + PORT + "/index.html#commons/lists/exhibits/job/replace", { waitUntil: "domcontentloaded", timeout: 60000 });
    await p.waitForSelector("#ccol-swap-find", { timeout: 50000 }); await p.waitForTimeout(1500);
    await p.fill("#ccol-swap-find", FIND); await p.fill("#ccol-swap-rep", REP); await p.click("#ccol-swap-show");
    await p.waitForFunction(() => /would change|holds those words/.test(document.getElementById("ccol-swap-said").textContent), null, { timeout: 30000 }); await p.waitForTimeout(400);
    console.log(w, await p.evaluate(() => { const q = document.getElementById("ccol-swap"), out = [...q.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(), o = q.getBoundingClientRect(); return r.width && (r.right > o.right + 1 || r.left < o.left - 1); }).length;
      const small = [...q.querySelectorAll("button,select,a,input[type=text]")].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 24 || r.width < 24; }).map((e) => e.id); return [document.getElementById("ccol-swap-said").textContent, q.querySelectorAll("li").length + " rows", "out of the box " + out, "page over " + (document.documentElement.scrollWidth - innerWidth), "small " + small.join(","), Math.round(q.getBoundingClientRect().width) + " wide"].join(" | "); }), "| errors", errs.length, errs[0] || "");
    const at = await p.$("#ccol-swap"); await at.scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + "_" + w + ".png" }); })); await b.close(); })().catch((e) => { console.error(String(e.stack || e).slice(0, 500)); process.exit(1); });
