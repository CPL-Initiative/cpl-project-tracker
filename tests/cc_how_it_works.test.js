/* The procedures and the database schema of College Collections, two linked drawings (Sam, 2026-12-26: "a visual schematic ... showing the tech stack and procedures we are
 * using for College Collections. Should look high tech, minimalistic, and use semi non-technical lingo"; "add a button to it on the CC header").
 * Fails when the header loses the word, when the view has no address of its own or keeps it after Close, when a step does not open its own
 * procedure alone, when a source that is not connected reads as connected, when an internal name reaches the page, or when a line opens on a
 * question word (Sam, the same day: "use more direct and descriptive style ... I don't like to start statements with How, what, where").
 */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const M = require(path.join(ROOT, "scripts", "cc_link_map.js"));
let n = 0, bad = 0;
const check = (name, ok, got) => { n += 1; if (!ok) bad += 1; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(got === undefined ? null : got).slice(0, 300) + "]")); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await wait(40); } return !!f(); };
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");

(async () => {
  const P = M.page(ROOT, "all"), w = P.w || P.window || P.dom.window, d = w.document;
  await M.go(P, "#commons");
  await until(() => d.querySelector("#ccol-how-open"), 20000);
  const word = d.querySelector("#ccol-how-open"), dlg = () => d.querySelector("#commons-how");
  check("(1) ⭐ the header carries the word Procedures, as a button that opens a dialog", !!word && word.tagName === "BUTTON" && txt(word) === "Procedures" && word.getAttribute("aria-haspopup") === "dialog" && !!word.closest(".ccol-head"), word && word.outerHTML);
  check("(1) the file is not read until it is asked for", !w.CPL_COMMONS_HOW);
  word.click();
  if (!(await until(dlg, 4000))) { w.eval(fs.readFileSync(path.join(ROOT, "commons_how.js"), "utf8")); word.click(); await until(dlg, 4000); }   /* a page with no script loader reads the file here */
  check("(2) ⭐ it opens a dialog with a name, inside the Commons", !!dlg() && dlg().tagName === "DIALOG" && txt(d.getElementById(dlg().getAttribute("aria-labelledby"))) === "College Collections procedures" && !!dlg().closest("#tab-commons"));
  check("(2) ⭐ it has an address of its own while it is open", w.location.hash === "#commons/lists/procedures", w.location.hash);

  const q = (s) => [].slice.call(dlg().querySelectorAll(s)), names = q(".how-name").map(txt);
  check("(3) ⭐ seven steps, in the order the data travels", names.join(" ") === "Sources Connect Collect Store Align Curate Publish", names);
  let alone = true;
  q(".how-b, #how-v-flow .how-sup").forEach((b) => {
    b.click();
    const shown = q("#how-v-flow .how-panel").filter((p) => !p.hidden);
    if (shown.length !== 1 || shown[0].id !== b.getAttribute("aria-controls") || b.getAttribute("aria-expanded") !== "true" || q("#how-v-flow [aria-expanded='true']").length !== 1 || shown[0].querySelectorAll(".how-step").length < 3) alone = false;
  });
  check("(3) ⭐ a step opens its own procedure, one at a time, and says so to a screen reader", alone);
  const plain = () => { const c = dlg().cloneNode(true); [].forEach.call(c.querySelectorAll(".how-code"), (e) => { e.textContent = ""; }); return txt(c).replace(/WCAG 2\.2 AA/g, "").replace(/from 0 to 100/g, ""); };
  check("(3) ⭐ security, privacy and accessibility stand under every step", q("#how-v-flow .how-sup").map(txt).join(" ") === "Security Privacy Accessibility", q("#how-v-flow .how-sup").map(txt));
  const words = (e) => { const t = [], k = d.createTreeWalker(e, 4); while (k.nextNode()) t.push(k.currentNode.nodeValue); return t.join(" ").replace(/\s+/g, " "); };   /* joined with a space, so a name at the start of a line still stands alone */
  const said = words(dlg()), at = (id) => txt(d.getElementById("how-p-" + id));
  check("(4) ⭐ the tools are named: GitHub Actions, Python, Supabase, Postgres, Git and GitHub Pages", ["GitHub Actions", "Python", "Supabase", "Postgres", "Git", "GitHub Pages"].every((t) => q(".how-tools span").map(txt).indexOf(t) >= 0));
  const lane = fs.readFileSync(path.join(ROOT, "docs", "reference", "data_sources.md"), "utf8");
  const stage = (name) => (new RegExp("^\\| " + name + "[^|]*\\| ([^|]*)", "m").exec(lane) || [])[1] || "";
  const waiting = [["CVC, the California Virtual Campus", "California Virtual Campus"], ["PPM, the Program Pathways Mapper", "Program Pathways Mapper"], ["ASSIST", "ASSIST"]];
  waiting.forEach((x) => check("(5) ⭐ " + x[1] + " reads as connecting next exactly while the sources page says it is not connected", /^Connected/.test(stage(x[0])) ? !/Upcoming connections[^]*/.test(at("connect")) || at("connect").split("Upcoming connections")[1].indexOf(x[1]) < 0 : at("connect").split("Upcoming connections")[1].indexOf(x[1]) >= 0, [stage(x[0]), at("connect").slice(-120)]));
  const calls = (f, host) => fs.readFileSync(path.join(ROOT, f), "utf8").indexOf(host) >= 0;
  check("(5) the two links it says run on an API today have code that calls them", /MAP and CareerOneStop already connected by API/.test(at("connect")) && calls("kb/_sync_cos_certifications.py", "careeronestop.org") && calls("cloudflare-worker-proxy.js", "/api/"), at("connect").slice(0, 160));
  check("(6) ⭐ no internal name and no person's name reach the page", !/\b(Sky|COBIx|Sam|Jory)\b/.test(said), said.match(/\b(Sky|COBIx|Sam|Jory)\b/));
  check("(6) no figure is typed in: a confidence from 0 to 100 and C-ID aside, no number stands on it", !/\d/.test(plain()), plain().match(/\d+/g));
  check("(6) ⭐ it never says the whole system holds no student records", !/no student records|keeps no student/i.test(said));
  check("(6) people outrank the machine, and every save can be undone", /always ranked above the machine/.test(at("curate")) && /Every save open to undo/.test(at("curate")));

  const H = w.CPL_COMMONS_HOW, turn = d.getElementById("how-turn"), tables = [].concat(...H.GROUPS.map((g) => g.tables));
  turn.click();
  check("(10) ⭐ the database view is linked from the first one, with its own title and address", !d.getElementById("how-v-database").hidden && d.getElementById("how-v-flow").hidden && txt(d.getElementById("commons-how-h")) === "College Collections database schema" && w.location.hash === "#commons/lists/procedures/database", w.location.hash);
  const wrong = H.KEYS.filter((k) => { d.getElementById("how-k-" + k.id).click(); const lit = q("[data-on]").map((e) => e.getAttribute("data-t")).sort().join(), want = tables.filter((t) => t.on[k.id]).map((t) => t.t).sort().join(); return lit !== want || want.split(",").length < 2 || !tables.some((t) => t.t === k.home && t.on[k.id]) || q(".how-key[aria-pressed='true']").length !== 1; });
  check("(11) ⭐ a key lights every table it joins and no other, and joins at least two", wrong.length === 0, wrong.map((k) => k.id));
  const map = fs.readFileSync(path.join(ROOT, "docs", "reference", "dependency_map.md"), "utf8"), lost = tables.filter((t) => t.who !== "file in Git" && map.indexOf(t.t) < 0).map((t) => t.t);
  check("(12) ⭐ every table it draws is one the repo still uses", lost.length === 0, lost);
  let bands = true; H.BANDS.forEach((b) => { d.getElementById("how-b-" + b.id).click(); const on = q("#how-v-database .how-panel").filter((p) => !p.hidden); if (on.length !== 1 || on[0].id !== "how-p-" + b.id || on[0].querySelectorAll(".how-step").length !== 6) bands = false; });
  check("(13) ⭐ governance, how a change is made and the services open one at a time", bands && q("#how-v-database .how-sup").map(txt).join("|") === "Data governance|Change procedures|Security and privacy checks|Gaps to fill|Supporting services");
  check("(13) the two AIs carry the names Sam gave them, and Cloudflare is named", /Claude Code development/.test(at("change")) && /Grok Bot review/.test(at("change")) && /Cloudflare/.test(at("services")) && q(".how-tools span").map(txt).indexOf("Cloudflare Worker") >= 0);
  const flow = (f) => fs.readFileSync(path.join(ROOT, ".github", "workflows", f), "utf8"), have = (f) => fs.existsSync(path.join(ROOT, "tests", f)), when = H.BANDS.filter((b) => b.id === "checks")[0].steps.map((x) => x[0]).join("|");
  check("(17) ⭐ each check it says runs has its file, on the rhythm it names", when === "Every change|Every merge|Every four hours|Every day|Every week|To add" && /cron: *['"]\d+ \d+ \* \* \*/.test(flow("database-check.yml")) && /pull_request/.test(flow("secret-scan.yml")) && ["supabase_function_grants_test.py", "supabase_table_grants_test.py", "pii_guard.test.js", "suppression_floor.test.js"].every(have)
    && /branches: \[main\]/.test(flow("codeql.yml")) && /cron: *['"]\d+ 1,5,9,13,17,21 \* \* \*/.test(flow("live-data-checks.yml")) && fs.readdirSync(path.join(ROOT, ".github", "workflows")).some((f) => /click/.test(f) && /schedule:/.test(flow(f))) && /interval: "weekly"/.test(fs.readFileSync(path.join(ROOT, ".github", "dependabot.yml"), "utf8")), when);
  check("(17) ⭐ the page opens for anyone, so neither band names a table, a function or a host", !/_|\(\)|https?:|\.(co|org|com|gov)\b/.test(at("checks") + at("gaps")) && at("gaps").length > 200);
  check("(17) ⭐ the gaps are general ones: a security or privacy weakness stays off the public page", !/secur|privac|vulnerab|breach|password|permission|student|sealed|backup/i.test(at("gaps")), at("gaps").slice(0, 200));
  const reg = JSON.parse(fs.readFileSync(path.join(ROOT, "kb", "governance_register.json"), "utf8"));
  check("(13) ⭐ the register reads as a draft exactly while it is one", /^DRAFT/.test(reg._status) === /register, now in draft/.test(at("governance")), reg._status.slice(0, 40));
  const opens = [word].concat(q("h3, h4 button > span, h5, p, button")).map(txt).filter((s) => /^(how|what|where|when|why|who|which)\b/i.test(s));
  check("(15) ⭐ no line in either drawing opens on How, What, Where or another question word", opens.length === 0 && q("h5").length > 60, opens.slice(0, 4));
  turn.click();
  check("(10) and it leads back to the first", d.getElementById("how-v-database").hidden && w.location.hash === "#commons/lists/procedures", w.location.hash);
  q("button").filter((b) => txt(b) === "Close")[0].click(); await wait(40);
  check("(7) ⭐ Close takes it away, gives the address back and the focus back to the word", !dlg() && w.location.hash !== "#commons/lists/procedures" && d.activeElement && d.activeElement.id === "ccol-how-open", [w.location.hash, d.activeElement && d.activeElement.id]);
  await M.go(P, "#commons/lists/procedures"); await until(dlg, 8000);
  check("(8) ⭐ its own link opens it, for a reader who is sent it", !!dlg());
  const shows = (id) => !!dlg() && !d.getElementById(id).hidden;
  await M.go(P, "#commons/lists/procedures/database"); await until(() => shows("how-v-database"), 3000); const there = shows("how-v-database");
  await M.go(P, "#commons/lists/procedures"); await until(() => shows("how-v-flow"), 3000);
  check("(8) ⭐ with one drawing open, a link to the other turns to it, and Back returns", there && shows("how-v-flow") && d.querySelectorAll("#commons-how").length === 1, [there, shows("how-v-flow")]);
  await M.go(P, "#activities"); await until(() => !dlg(), 3000);
  check("(8) ⭐ another tab puts the drawing away, and its own address stands", !dlg() && w.location.hash.indexOf("#activities") === 0, [!!dlg(), w.location.hash]);
  const held = [], add = w.addEventListener, drop = w.removeEventListener, ours = (t) => t === "resize" || t === "hashchange";
  w.addEventListener = function (t, f) { if (ours(t)) held.push(f); return add.apply(this, arguments); };
  w.removeEventListener = function (t, f) { const i = ours(t) ? held.indexOf(f) : -1; if (i > -1) held.splice(i, 1); return drop.apply(this, arguments); };
  w.CPL_COMMONS_HOW.open({}); const one = held.length; w.CPL_COMMONS_HOW.open({}); const two = held.length; w.CPL_COMMONS_HOW.away();
  check("(8) opened twice and put away, it leaves nothing listening", one === 2 && two === 2 && held.length === 0 && !dlg(), [one, two, held.length]);
  w.addEventListener = add; w.removeEventListener = drop;
  await M.go(P, "#commons/lists/procedures"); await until(() => shows("how-v-flow"), 3000);
  const was = w.fetch, answer = (r) => { w.fetch = (u) => (String(u).indexOf("how_numbers") < 0 ? was(u) : Promise.resolve(r)); };
  answer({ ok: false, status: 404 });   /* the file is built at publish: a page served without it says nothing */
  await M.go(P, "#commons/lists/subjects"); await wait(60);
  await M.go(P, "#commons/lists/procedures/database"); await until(dlg, 8000);
  check("(8) the database view's own link opens it", !!dlg() && !d.getElementById("how-v-database").hidden);
  check("(14) with no file of figures, the band is left out", !d.getElementById("how-b-numbers"));
  await M.go(P, "#commons/lists/subjects"); await wait(60);
  answer({ ok: true, json: () => Promise.resolve({ schema: 1, counted_at: "2026-12-26T18:00:00Z", rows: [{ id: "colleges", n: 118, says: "colleges" }, { id: "links", n: 313710, says: "links" }, { id: "gone", says: "no count" }] }) });
  await M.go(P, "#commons/lists/procedures/database"); await until(() => d.getElementById("how-b-numbers"), 8000);
  const nb = d.getElementById("how-b-numbers"); if (nb) nb.click();
  check("(14) ⭐ Key figures shows each counted figure and the date, and leaves out one with no count", !!nb && at("numbers") === "118colleges313,710linksCounted at last publication, December 26, 2026", nb && at("numbers"));
  w.fetch = was;
  await M.go(P, "#commons/lists/subjects"); await wait(60);
  check("(8) Back, or another address, puts it away", !dlg());
  const css = txt(d.getElementById("commons-how-css"));
  check("(9) ⭐ no color is typed in, and the moving light stops for a reader who asks for less motion", css && !/#[0-9a-f]{3,8}\b/i.test(css.replace(/#000\b/g, "")) && /prefers-reduced-motion:reduce\)\{\.how-track::after\{animation:none/.test(css), css.slice(0, 80));
  check("(16) ⭐ an open step takes the row under the supports, never the same one, and on a phone the line belongs to the seven steps alone", /\.how-panel\{grid-row:3;/.test(css) && /\.how-base\{grid-row:2;/.test(css) && /\.how-track\{display:none;\}\.how-stage>\*\{position:relative;\}/.test(css), (css.match(/grid-row:\d/g) || []).join());
  check("(9) the site publishes the file", /^publish commons_how\.js$/m.test(fs.readFileSync(path.join(ROOT, ".github", "pages_allowlist.txt"), "utf8")));
  console.log((n - bad) + "/" + n + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL the test stopped: " + (e && e.stack || e)); process.exit(1); });
