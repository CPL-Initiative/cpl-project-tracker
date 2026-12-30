// Land on a list, then draw the page again three times the way a late read does; print the heading's place each time.
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright");
const REPO = process.env.ROOT, FILE = process.env.FILE, LINK = process.env.LINK || "#commons/lists/courses/nodesc";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(REPO, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((k) => srv.listen(0, "127.0.0.1", k)); const base = "http://127.0.0.1:" + srv.address().port;
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem("cplFirstLight.optOut.v1", "1"); } catch (e) {} });
  const p = await ctx.newPage();
  const src = fs.readFileSync(FILE, "utf8").replace("  function paint() {\n", "  window.__draw = function () { paint(); };\n  function paint() {\n");
  await p.route("**/*", (route) => { const u = route.request().url();
    if (route.request().method() !== "GET") return route.abort();
    if (/commons_canonical_lists\.js/.test(u)) return route.fulfill({ status: 200, contentType: "text/javascript", body: src });
    if (u.startsWith(base)) return route.continue();
    if (/supabase\.co\/rest\/v1\//.test(u)) return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    return route.abort(); });
  await p.goto(base + "/index.html#commons", { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => window.CPL_SESSION && document.querySelector("#commons-root .ccol-tab"), null, { timeout: 90000 });
  await p.evaluate(() => { localStorage.setItem("cpl_team_pass", "stand-in"); const S = window.CPL_SESSION, s = { access_token: "stand-in", email: "reviewer@example.org", expires_at: 4102444800 }; S.get = () => s; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(s); window.dispatchEvent(new Event("cpl-team-pass-unlocked")); });
  await p.waitForSelector("#commons-root .ccol-table tbody tr", { timeout: 90000 });
  await p.click('#commons-root .ccol-head-acts >> text="Show numbers"'); await p.waitForSelector(".ccol-keys a", { timeout: 30000 });
  const at = () => p.evaluate(() => { const h = document.getElementById("ccol-panel-h"), c = document.querySelector(".ccol-tabs"); return "top " + Math.round(h.getBoundingClientRect().top) + ", y " + Math.round(scrollY) + ", doc " + document.documentElement.scrollHeight + ", cards " + c.offsetHeight; });
  await p.evaluate((l) => { window.scrollTo(0, 0); location.hash = l; }, LINK); await p.waitForTimeout(4000);
  await p.evaluate(() => { const h = document.getElementById("ccol-panel-h"); window.scrollBy(0, h.getBoundingClientRect().top - 16); }); await p.waitForTimeout(400);
  console.log("landed   ", await at());
  for (let i = 1; i <= 3; i++) { await p.evaluate(() => window.__draw()); await p.waitForTimeout(500); console.log("drawing " + i, await at()); }
  await p.mouse.move(600, 500); await p.mouse.wheel(0, 300); await p.waitForTimeout(500); console.log("read on  ", await at());
  await p.evaluate(() => window.__draw()); await p.waitForTimeout(500); console.log("drawing 4", await at());
  await b.close(); srv.close();
})();
