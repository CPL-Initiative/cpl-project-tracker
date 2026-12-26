// The Commons opens without the job list's model file, commons_front.js, and asks for it only when the Collect bar opens (COBIx's option on
// #5507, 2026-12-26). The page's own loader (tabs.js) stands in here as a recorder that runs the repository's own files.
const fs = require("fs");
const { JSDOM } = require("jsdom");
let failed = 0, n = 0;
function check(name, ok, got) { n += 1; if (ok) console.log("PASS " + name); else { failed += 1; console.log("FAIL " + name + "  got: " + JSON.stringify(got)); } }
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 0));
/* Waits for what the check reads, up to 30 seconds, then a moment more for anything that should not follow. A fixed pause is too short on a
   busy machine: #5512's run took over half a second to start the 2,800-line commons_front.js. */
async function until(seen) { for (let i = 0; i < 1500 && !seen(); i++) await tick(20); await tick(150); }

function open(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons" data-tab="commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, asked = [], booted = [];
  w.Element.prototype.scrollIntoView = function () {}; w.scrollTo = () => {};
  w.CPL_SESSION = { get: () => null, isFresh: () => true, authHeaders: (x) => Object.assign({}, x || {}) };
  w.fetch = (url) => { const f = String(url).split("?")[0]; const hit = !/^https?:/.test(f) && fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
    return Promise.resolve(hit == null ? { ok: false, status: 404, json: () => Promise.reject(new Error("404")), text: () => Promise.resolve("") } : { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(hit)), text: () => Promise.resolve(hit) }); };
  const run = (f) => { const t = w.document.createElement("script"); t.textContent = fs.readFileSync(f, "utf8"); w.document.body.appendChild(t); };
  w.CPL_TABS = { loadScript: (src, name, cb) => {
    if (w[name]) return cb();
    asked.push(src);
    (async () => { await tick(0);
      if (src === "commons_canonical_lists.js") w.CPL_CANONICAL_LISTS = { boot: (root, tab) => { booted.push({ lists: tab }); root.textContent = "Lists"; } };
      else run(src);
      cb(); })();
  } };
  ["commons_progress.js", "commons_addresses.js", "commons_back.js", "commons.js"].forEach((f) => { if (fs.existsSync(f)) run(f); });
  w.CPL_COMMONS.boot();
  return { w, asked, booted };
}

(async () => {
  const plain = open("#commons"); await until(() => plain.booted.length);
  check("(1) ⭐ a plain arrival at #commons draws College Collections and never asks for commons_front.js", plain.booted.length === 1 && "lists" in plain.booted[0] && !plain.asked.includes("commons_front.js"), [plain.booted, plain.asked]);
  const bar = open("#commons/bar/colleges"); await until(() => bar.asked.includes("commons_front.js"));
  check("(2) the Collect bar asks for commons_front.js when it opens", bar.asked.includes("commons_front.js"), bar.asked);
  console.log((n - failed) + "/" + n + " checks passed"); process.exit(failed ? 1 : 0);
})();
