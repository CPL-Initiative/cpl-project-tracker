#!/usr/bin/env node
/* commons_clickthrough.js — College Collections' links, pressed in a real browser, read only (#3510 B6; #3447 item 6).

   Commons Clarity's walk of Nov 17, 2026 found links that opened their list with the filter out of sight, and counts that
   differed from the list's with no word on why. jsdom sees no scroll position, so this script opens #commons in Chromium
   and presses every key number on the cards and every link in AI Assist (All lists, with COBI's own jobs and the done and
   parked groups open), each from a fresh page. For each one it:
     1. checks the address is the link's, and that the list, filter, job, Collect bar tab or COBI tab it names is the one open;
        an address the page itself sends on to a newer view fails;
     2. checks the heading it lands on has the focus and stands on the first screen: AI Assist's for a job, else the list's;
        the Collect bar has the focus when a link opens it;
     3. compares a number with the rows its list shows, as scripts/commons_clickthrough.json says it should: the same count,
        or a written reason why the list shows something else. A number with no rule fails;
     4. checks the page threw no error.
   A job on the Priority List that AI Assist gives no link fails too, so a job cannot leave the walk unseen.

   The page is served from this checkout. A stand-in sign-in opens the lists (no account, no token); every live read is
   answered with no rows and every other request off this server is refused, so nothing is read or written anywhere else.
   Usage:  node scripts/commons_clickthrough.js [--json out.json] [--only <part of an address>]
   Exit 0 when every link lands and every count is as written; 1 otherwise, with the list.
   The nightly workflow (.github/workflows/commons-clickthrough.yml) opens one tracking issue on a failure. */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { chromium } = require("playwright");

const REPO = path.resolve(__dirname, "..");
const RULES = JSON.parse(fs.readFileSync(path.join(__dirname, "commons_clickthrough.json"), "utf8")).numbers;
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const OUT = arg("--json"), ONLY = arg("--only"), AT_ONCE = 4;
const NUMBER = "#commons-root .ccol-lc a.ccol-kn-n", ASSIST = '#ccol-desk a.ccol-ai-go[href^="#"]';

function serve() {
  const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png",
    ".svg": "image/svg+xml", ".geojson": "application/json", ".csv": "text/csv", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
  const srv = http.createServer((req, res) => {
    let rel = decodeURIComponent(req.url.split("?")[0]);
    if (rel.endsWith("/")) rel += "index.html";
    const file = path.join(REPO, rel);
    if (!file.startsWith(REPO) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => srv.listen(0, "127.0.0.1", () => resolve({ srv, port: srv.address().port })));
}

function chromiumPath() {
  if (process.env.PLAYWRIGHT_CHROMIUM) return process.env.PLAYWRIGHT_CHROMIUM;
  try {
    const root = "/opt/pw-browsers", dir = fs.readdirSync(root).filter((f) => /^chromium-\d+$/.test(f)).sort().pop();
    for (const sub of ["chrome-linux", "chrome-linux64"]) { const p = path.join(root, dir, sub, "chrome"); if (dir && fs.existsSync(p)) return p; }
  } catch (e) { /* playwright's own browser */ }
  return undefined;
}

/* College Collections at #commons in its own clean visit (the page remembers which numbers show), signed in as the stand-in, with every
   card's numbers showing, or AI Assist open on All lists with every item showing. */
async function openCommons(browser, base, desk) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // The daily painting greets a first visit; it is no part of this check.
  await ctx.addInitScript(() => { try { localStorage.setItem("cplFirstLight.optOut.v1", "1"); } catch (e) { /* blocked */ } });
  const page = await ctx.newPage();
  page.threw = [];
  await ctx.addInitScript(() => { window.__log = []; const sb = window.scrollBy.bind(window), st = window.scrollTo.bind(window), t0 = () => Math.round(performance.now());
    window.scrollBy = function (x, y) { const b = window.scrollY; sb(x, y); window.__log.push(["by", Math.round(y), Math.round(b), Math.round(window.scrollY), t0()].join(" ")); };
    window.scrollTo = function (...a) { const b = window.scrollY; st(...a); window.__log.push(["to", JSON.stringify(a), Math.round(b), Math.round(window.scrollY), t0()].join(" ")); };
    const siv = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { const b = window.scrollY; siv.apply(this, a); window.__log.push(["into", this.id || this.className, Math.round(b), Math.round(window.scrollY), t0()].join(" ")); };
    let last = ""; const tick = () => { const h = document.getElementById("ccol-panel-h"), r = h && h.getBoundingClientRect(), u = document.querySelector("#commons-root .ccol-tabs");
      const now = ["top " + (r ? Math.round(r.top) : "-"), "y " + Math.round(window.scrollY), "doc " + document.documentElement.scrollHeight, "cards " + (u ? u.offsetHeight : "-"), "open " + document.querySelectorAll("#commons-root .ccol-keys").length].join(", ");
      if (now !== last) { last = now; window.__log.push(t0() + ": " + now); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  page.on("pageerror", (e) => page.threw.push(String(e && e.message || e).slice(0, 160)));
  await page.route("**/*", (route) => {
    const u = route.request().url();
    if (route.request().method() !== "GET") return route.abort();
    if (u.startsWith(base)) return route.continue();
    if (/^https:\/\/[a-z0-9-]+\.supabase\.co\/rest\/v1\//.test(u)) return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    return route.abort();
  });
  await page.goto(base + "/index.html#commons" + (desk ? "/lists/assist" : ""), { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.CPL_SESSION && document.querySelector("#commons-root .ccol-tab"), null, { timeout: 90000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cpl_team_pass", "stand-in"); } catch (e) { /* storage blocked */ }
    const S = window.CPL_SESSION, s = { access_token: "stand-in", email: "reviewer@example.org", expires_at: 4102444800 };
    S.get = () => s; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(s);
    window.dispatchEvent(new Event("cpl-team-pass-unlocked"));
  });
  if (desk) {
    // An item joins as its list is read: every list is in once no number reads TBA.
    await page.waitForSelector(ASSIST, { timeout: 90000 });
    await page.waitForFunction(() => !/ (is|are) TBA: not read yet/.test((document.getElementById("ccol-desk") || {}).textContent || ""), null, { timeout: 90000 });
    for (const more of ["#ccol-ai-all", "#ccol-ai-cobi-b", "#ccol-ai-park-b"]) if (await page.$(more)) await page.click(more);
  } else {
    await page.waitForSelector("#commons-root .ccol-table tbody tr", { timeout: 90000 });
    await page.click('#commons-root .ccol-head-acts >> text="Show numbers"');
    await page.waitForSelector(NUMBER, { timeout: 30000 });
  }
  return page;
}

/* The links to press: a number carries its figure and its rule's name, the words it takes when it is not one. */
function linksOn(page, sel) {
  return page.evaluate((sel) => [...document.querySelectorAll(sel)].map((a, nth) => {
    const said = (a.getAttribute("aria-label") || a.textContent).replace(/\s+/g, " ").trim(), m = /^(TBA|[\d,]+) (.*)$/.exec(said);
    const K = window.CPL_CANONICAL_LISTS.KEYS, q = m && Object.keys(K).reduce((all, k) => all.concat(K[k]), []).filter((x) => x.w === m[2] || x.o === m[2])[0];
    return { sel, nth, href: a.getAttribute("href"), said, label: a.getAttribute("aria-label") || "", n: m && m[1] !== "TBA" ? Number(m[1].replace(/,/g, "")) : null, name: q ? q.w : "", live: !!(q && q.live), number: a.classList.contains("ccol-kn-n") };
  }), sel);
}

/* The Priority List's jobs that AI Assist gives no link to work them, or none to their done and parked groups. */
function jobsWithNoLink(links) {
  const P = JSON.parse(fs.readFileSync(path.join(REPO, "kb/status/priority_items.json"), "utf8")).items || [];
  const work = P.filter((x) => !links.some((l) => l.href.split("/job/")[1] === x.id)).map((x) => [x, "this job has no link to work it"]);
  return work.concat(P.filter((x) => (x.parked || []).length && !links.some((l) => l.label === "Open the view: " + x.name)).map((x) => [x, "its done and parked groups have no link"]));
}

/* Where the press landed, read in the page. A live number counts its list's own rows, so the card's figure is read again here (now),
   once the list is open: it read TBA when the link was found. */
function landing(page, link) {
  return page.evaluate(([href, name, sel]) => {
    const K = window.CPL_CANONICAL_LISTS.KEYS, q = name && Object.keys(K).reduce((all, k) => all.concat(K[k]), []).filter((x) => x.w === name)[0];
    const label = q && [...document.querySelectorAll(sel)].map((a) => a.getAttribute("aria-label") || "").find((t) => /^[\d,]+ /.test(t) && [q.w, q.o].includes(t.replace(/^\S+ /, "")));
    const f = document.activeElement, r = f && f.getBoundingClientRect(), note = document.querySelector("#commons-root .ccol-note"), m = /Showing [\d,]+ of ([\d,]+) loaded/.exec(note ? note.textContent : "");
    const bar = document.querySelector("#cmf-cview[data-open='true'] [role='tab'][aria-selected='true']"), pane = document.querySelector(".cpl-tab-pane.active");
    return { hash: location.hash, bar: bar ? bar.getAttribute("data-tab") : "", inBar: !!(f && f.closest && f.closest("#cmf-cview")), pane: pane ? pane.id : "", sentOn: window.CPL_COMMONS_ADDRESSES.home(href) || "", focus: f ? f.id : "", onScreen: !!r && r.top >= 0 && r.bottom <= window.innerHeight, top: r ? Math.round(r.top) : null,
      now: label ? Number(label.split(" ")[0].replace(/,/g, "")) : null, open: window.CPL_CANONICAL_LISTS.opened(), desk: (document.getElementById("ccol-desk") || {}).textContent || "", shown: m ? Number(m[1].replace(/,/g, "")) : null };
  }, [link.href, link.name || "", NUMBER]);
}

/* What is wrong with a landing, and how its count compared. */
function judge(link, L, threw) {
  const why = [], [list, tail, id] = link.href.replace("#commons/lists/", "").split("/"), job = tail === "job" ? id : "", filter = job ? "" : tail || "";
  let count = "";
  if (L.hash !== link.href) why.push("the address is " + L.hash + ", not " + link.href);
  if (link.href.indexOf("#commons/lists/") !== 0) {
    const to = link.href.slice(1).split("/");
    if (L.sentOn && L.sentOn !== link.href) why.push("an old address: the page sends it on to " + L.sentOn);
    if (link.href.indexOf("#commons/bar") === 0) {
      if (L.bar !== (to[2] || "colleges")) why.push(L.bar ? "the Collect bar is open on " + L.bar + ", not " + to[2] : "the Collect bar is not open");
      else if (!L.inBar) why.push("the focus is on " + (L.focus || "nothing") + ", not in the Collect bar");
    } else if (L.pane !== "tab-" + to[0]) why.push("the tab open is " + (L.pane || "none") + ", not tab-" + to[0]);
    return { why: why.concat(threw.map((t) => "the page threw: " + t)), count };
  }
  if (L.open.list !== list) why.push("the list open is " + L.open.list + ", not " + list);
  if (L.open.job !== job) why.push(job ? "the job open is " + (L.open.job || "none") + ", not " + job : "the job " + L.open.job + " is open");
  if (L.open.filter !== filter) why.push("the filter on is " + (L.open.filter || "none") + ", not " + (filter || "none"));
  if (L.open.words) why.push("the list only searches for the words \"" + L.open.words + "\"");
  const head = job ? "ccol-desk-h" : "ccol-panel-h";
  if (L.focus !== head) why.push("the focus is on " + (L.focus || "nothing") + ", not on the heading it lands on (" + head + ")");
  else if (!L.onScreen) why.push("its heading is off the first screen, at " + L.top + " px");
  if (job && link.said.indexOf(": ") > 0 && L.desk.indexOf(link.said.split(": ").slice(1).join(": ")) < 0) why.push("AI Assist does not name the job");
  if (link.number) {
    const rule = RULES[link.name], n = link.live ? L.now : link.n;
    if (!rule) why.push("no written rule in scripts/commons_clickthrough.json for this number");
    else if (rule !== "same") count = "differs: " + rule;
    else if (n == null) why.push("the number reads TBA" + (link.live ? " with its list open" : ""));
    else if (!tail) count = "its job is off the Priority List, so the number opens the whole list";
    else if (L.shown !== n) why.push("the card says " + n + " and the list shows " + L.shown);
    else count = "same: " + L.shown;
  }
  return { why: why.concat(threw.map((t) => "the page threw: " + t)), count };
}

(async function main() {
  // The deploy builds this file into the site and nothing commits it (.github/workflows/pages.yml), so the walk builds its own copy.
  require("child_process").execFileSync("python3", [path.join(REPO, "kb/_build_commons_filters.py"), "--root", REPO], { stdio: ["ignore", "ignore", "inherit"] });
  const { srv, port } = await serve();
  const base = "http://127.0.0.1:" + port;
  const browser = await chromium.launch({ executablePath: chromiumPath() });
  const results = [];
  try {
    let links = [];
    for (const sel of [NUMBER, ASSIST]) {
      const page = await openCommons(browser, base, sel === ASSIST), all = await linksOn(page, sel);
      // Two groups parked on one job name one view: pressed once.
      const found = all.filter((l, i) => l.number || all.findIndex((x) => x.href === l.href && x.label === l.label) === i);
      await page.context().close();
      if (sel === ASSIST) jobsWithNoLink(found).forEach((j) => results.push({ href: "(none)", said: j[0].id + ", " + j[0].name, from: "AI Assist", ok: false, why: [j[1]] }));
      if (!found.length) results.push({ href: "(none)", said: "", ok: false, why: [sel === ASSIST ? "AI Assist drew no link" : "the cards drew no key number"] });
      links = links.concat(found.filter((l) => !ONLY || l.href.indexOf(ONLY) >= 0));
    }
    const one = async (link) => {
      let page = null;
      try {
        page = await openCommons(browser, base, link.sel === ASSIST);
        // An AI Assist link is found by its words: an item that joins the list late moves the others down.
        const at = link.number ? page.locator(link.sel).nth(link.nth) : page.locator("#ccol-desk a.ccol-ai-go[href=" + JSON.stringify(link.href) + "][aria-label=" + JSON.stringify(link.label) + "]").first();
        await at.click({ timeout: 15000 });
        // The rows may come from a file read after the press, so a landing not right yet is read again for a while.
        let L = await landing(page, link), j = judge(link, L, page.threw);
        for (let i = 0; i < 40 && j.why.length; i++) { await page.waitForTimeout(500); L = await landing(page, link); j = judge(link, L, page.threw); }
        if (link.number) (await page.evaluate(() => window.__log.slice(-14))).forEach((x) => console.log("LOOK " + (j.why.length ? "BAD " : "good ") + link.href.slice(15) + " | " + x));
        results.push(Object.assign({ href: link.href, said: link.said, from: link.number ? "card" : "AI Assist", ok: !j.why.length }, j));
      } catch (e) {
        results.push({ href: link.href, said: link.said, ok: false, why: ["the press failed: " + String(e && e.message || e).split("\n")[0].slice(0, 200)] });
      }
      if (page) await page.context().close();
    };
    const queue = links.slice();
    await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (queue.length) await one(queue.shift()); }));
  } finally {
    await browser.close();
    srv.close();
  }
  const bad = results.filter((r) => !r.ok);
  results.forEach((r) => console.log((r.ok ? "  ok   " : "  FAIL ") + (r.from ? r.from + " > " : "") + r.href + "  " + r.said + (r.count ? "  (" + r.count + ")" : "") + r.why.map((w) => "\n         " + w).join("")));
  console.log("\n" + (results.length - bad.length) + "/" + results.length + " links land where they say, counts as written");
  if (OUT) { fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify({ checked_at: new Date().toISOString(), results }, null, 1) + "\n"); }
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
