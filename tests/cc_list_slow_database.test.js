/* A College Collections list whose database does not answer says so, with a way back.
 *
 * Sam, 2026-12-29, on the local program PLOs: "plos stuck loading after a few minutes..." The database had stopped answering.
 * The list said it was reading for as long as the page stood open, and its buttons read "All (0)" and "Curate (0)", as if no
 * college had an outcome on file.
 * Run from repo root: `npm test` (or `node tests/cc_list_slow_database.test.js`).
 */
const path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");
const ROWS = ["Welding Technology", "Culinary Arts"].map((t, i) => ({ college: "Cerritos College", control_number: "4100" + (i + 1), program_title: t, award: "A.S. Degree", source_url: "https://example.edu/" + i,
  outcomes: ["Weld to the code."], record: { program: { outcomes: ["Weld to the code."] } }, checked: false }));

(async () => {
  const P = M.page(ROOT, "all"), w = P.w, d = w.document, was = w.fetch, real = w.setTimeout;
  let mode = "hang", asks = 0, cut = 0;
  w.setTimeout = (f, ms, ...a) => real.call(w, f, ms >= 15000 ? ms / 8 : ms, ...a);   // a 20 second limit in two and a half
  w.fetch = (url, x) => {
    if (!/\/rest\/v1\/program_requirement_records/.test(String(url))) return was(url, x);
    asks++;
    if (x && x.signal) x.signal.addEventListener("abort", () => { cut++; });
    if (mode === "hang") return new Promise(() => {});
    if (mode === "down") return Promise.reject(new TypeError("Failed to fetch"));
    if (mode === "cut") return Promise.resolve({ ok: false, status: 500, headers: { get: () => null }, json: () => Promise.resolve({ message: "canceling statement due to statement timeout" }), text: () => Promise.resolve('{"message":"canceling statement due to statement timeout"}') });
    const body = ROWS, say = () => ({ ok: true, status: 200, headers: { get: (k) => (/range/i.test(k) ? "0-" + (body.length - 1) + "/" + body.length : null) }, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))), text: () => Promise.resolve(JSON.stringify(body)) });
    return mode === "slow" ? new Promise((r) => real.call(w, () => r(say()), 1200)) : Promise.resolve(say());
  };
  const list = () => [...d.querySelectorAll("[data-ccol-root] tbody tr")].map(txt).join(" ");
  const root = () => d.querySelector("[data-ccol-root]"), says = () => txt(root()), again = () => d.getElementById("ccol-again");
  const part = () => txt(d.querySelector('[data-ccol-root] [data-part="program_plos"]'));
  const words = () => [...d.querySelectorAll("[data-ccol-root] .ccol-tools button")].map(txt);
  const until = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 40) await M.settle(40); return f(); };

  M.go(P, "#commons/lists/program_plos"); await until(() => /Reading this list/.test(says()), 4000);
  check("while it reads, it says so", /Reading this list/.test(says()) && !again(), says().slice(0, 400));
  check("⭐ and nothing counts what has not been read: not All, Curate or the colleges", words().length && !/\(0\)/.test(says()), words());
  await until(again, 6000);
  check("⭐ past the limit it says that the database did not answer", /The database did not answer in time\./.test(says()) && !/Reading this list/.test(says()), says().slice(0, 500));
  check("⭐ with Try again", txt(again()) === "Try again" && again().tagName === "BUTTON", txt(again()));
  check("still no count of nothing", !/\(0\)/.test(says()), words());
  check("nor a line that counts rows, nor a button for more of them", !/Showing 0/.test(says()) && !/Load \d+ more/.test(says()), says().slice(0, 600));
  check("and the line to the database is closed", cut > 0, cut);

  const before = asks; mode = "slow"; again().click(); await M.settle(60);
  check("Try again says it is reading, and stops offering itself", /Reading this list/.test(says()) && !again(), says().slice(0, 300));
  await until(() => /Welding Technology/.test(says()), 4000);
  check("⭐ a slow answer inside the limit is kept", asks > before && /Welding Technology/.test(says()) && /Culinary Arts/.test(says()) && !again(), says().slice(0, 500));
  check("⭐ and the count is there once the list is", /^Local program PLOs \([1-9]\d*\)$/.test(part()), part());

  check("⭐ with no failure line left", !/did not answer|could not be read|took too long/.test(says()), says().slice(0, 500));

  // Each cause has its own words, and each has the way back.
  const fresh = async (m, hash) => {
    mode = m; const X = M.page(ROOT, "all"), x = X.w, xf = x.fetch, xs = x.setTimeout;
    x.setTimeout = (f, ms, ...a) => xs.call(x, f, ms >= 15000 ? ms / 8 : ms, ...a);
    x.fetch = (url, o) => (/\/rest\/v1\/program_requirement_records/.test(String(url)) ? w.fetch(url, o) : xf(url, o));
    M.go(X, hash); for (let t = 0; t < 7000 && !x.document.getElementById("ccol-again"); t += 40) await M.settle(40);
    const b = x.document.getElementById("ccol-again"), line = x.document.querySelector("[data-ccol-root] .ccol-err [role=status]");
    return { line: txt(line), again: txt(b), role: line && line.getAttribute("role") };
  };
  let r = await fresh("cut", "#commons/lists/program_plos");
  check("⭐ a list the database cut short says so, with what to do", r.line === "This list took too long to read. Choose a college." && r.again === "Try again", r);
  r = await fresh("down", "#commons/lists/program_plos");
  check("a read that failed says so, and is read out to a screen reader", r.line === "This list could not be read." && r.again === "Try again" && r.role === "status", r);
  const bad = results.filter((r) => !r[1]);
  bad.forEach((r) => console.log("FAIL  " + r[0] + "  — " + JSON.stringify(r[2] === undefined ? "" : r[2]).slice(0, 460)));
  console.log((results.length - bad.length) + "/" + results.length + " checks passed: College Collections' lists when the database does not answer");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
