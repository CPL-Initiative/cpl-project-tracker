// The Commons opens without the old front page's model file, and the old Subjects view waits for the ruling marks (COBIx's two
// options on #5507, 2026-12-26). The page's own loader (tabs.js) stands in here as a recorder that runs the repository's own files.
const fs = require("fs");
const { JSDOM } = require("jsdom");
let failed = 0, n = 0;
function check(name, ok, got) { n += 1; if (ok) console.log("PASS " + name); else { failed += 1; console.log("FAIL " + name + "  got: " + JSON.stringify(got)); } }
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 0));
/* Waits for what the check reads, up to 30 seconds, then a moment more for anything that should not follow. A fixed pause is too short on a
   busy machine: #5512's run took over half a second to start the 2,800-line commons_front.js, and (3) and (4) failed with nothing wrong. */
async function until(seen) { for (let i = 0; i < 1500 && !seen(); i++) await tick(20); await tick(150); }

/* slow: a file that takes this many turns to arrive; absent: a file the network never answers for. */
function open(hash, opts) {
  opts = opts || {};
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
    (async () => { await tick((opts.slow || {})[src] || 0);
      if ((opts.absent || []).indexOf(src) >= 0) return cb();
      if (src === "commons_subjects.js") w.CPL_COMMONS_SUBJECTS = { boot: (root, view) => { booted.push({ view, marks: !!w.CPL_COMMONS_RULINGS }); root.textContent = "Subjects"; } };
      else if (src === "commons_canonical_lists.js") w.CPL_CANONICAL_LISTS = { boot: (root, tab) => { booted.push({ lists: tab }); root.textContent = "Lists"; } };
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
  for (const v of ["held", "statewide"]) {
    /* The marks' file arrives late, as on a cold load over a slow line. */
    const cold = open("#commons/subjects/" + v, { slow: { "commons_front.js": 60, "commons_subjects.js": 0 } }); await until(() => cold.booted.length);
    check("(3) ⭐ a cold load of the old Subjects view (" + v + ") draws once, with the ruling marks ready", cold.booted.length === 1 && cold.booted[0].view === v && cold.booted[0].marks, [cold.booted, cold.asked]);
    check("(4) its files come in order, the job table first (" + v + ")", cold.asked.filter((f) => /jobs|front|subjects/.test(f)).join() === "commons_jobs.js,commons_front.js,commons_subjects.js", cold.asked);
  }
  const lost = open("#commons/subjects/held", { absent: ["commons_front.js"] }); await until(() => lost.booted.length);
  check("(5) with commons_front.js missing the Subjects view still draws, without marks", lost.booted.length === 1 && lost.booted[0].marks === false, [lost.booted, lost.asked]);
  console.log((n - failed) + "/" + n + " checks passed"); process.exit(failed ? 1 : 0);
})();
