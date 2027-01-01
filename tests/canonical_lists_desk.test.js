// The canonical lists' own tools (#commons/lists): key numbers per list, AI Assist for every list or one, and Arrange
// lists (Sam, 2026-12-24: "an AI Assist button at the page level ... AND allows for the AI assist to be limited to the
// card I'm on"; "more key numbers for each card if I expand"; "Allow me to reorder the cards and show or hide them").
//
// WHAT THIS GUARDS:
//   (K) every key number finds its source in the committed priority_items.json, reads TBA when unread and never a zero,
//       and a live figure counts this page's rows;
//   (A) AI Assist keeps the Priority List's order, then the numbers no open job covers; the list, need and who limits hold in
//       the list and in the prompt; it follows the list opened; a failed read says so;
//   (W) one list in one order, COBI's own work beside what needs a person: each row says its courses and who it waits on, a job
//       keeps its number when a pick leaves others out, and the gate and stage are a label (Sam, 2026-12-31);
//   (R) a move, a hide and the open key numbers last across a visit; an address opens a hidden list; the last list shown
//       cannot be hidden; a damaged arrangement reads as none;
//   (S) one sidebar at a time: a row's Details or Curate take the panel's place;
//   (J) a job has two ways on and no way to an old view (Sam, 2026-12-25): Work it here filters its list and holds the job
//       beside it; Prompt <area> bot shows the prompt for the bot that owns it. A job whose list cannot show its items says
//       so, and its items are in the desk; a failed read says so and never reads as no items;
//   (B) a card that opens opens its whole row, so no card stands tall and empty; the rest of the page stays short;
//   (F) each list is an open figure (December 31, 2026): nothing boxed at rest, a bar under the list in use, and a second
//       press on it lets go of that list's words.
// Run from repo root: node tests/canonical_lists_desk.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim();
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_canonical_lists.js"].map((f) => fs.readFileSync(f, "utf8"));
const INTEG = JSON.parse(fs.readFileSync("kb/status/cdc_integrations.json", "utf8"));
const REAL = JSON.parse(fs.readFileSync("kb/status/priority_items.json", "utf8"));
const KEY = "cplCommons.listsLayout.v1";
const BOTS = JSON.parse(fs.readFileSync("kb/reference/cobi_area_bots.json", "utf8")), botOf = (area) => BOTS.bots.find((b) => b.area === area).id;

const line = (metric, n, of) => ({ label: metric, metric: metric, n: n, of: of == null ? null : of });
const job = (id, card, pillar, list, extra) => Object.assign({ id: id, name: "Job " + id, card: card, pillar: pillar, list: list, metric: "5 things", n: 5, to: "#there/" + id,
  order: { stage: 2, stage_name: "Subjects", gate_job: false, gate_met: true } }, extra || {});
const size = (n, by, items, matched) => ({ courses: n, by: by || "courses", items: items || n, matched: matched || items || n });
const FIX = { generated_at: "2026-12-24T14:39:02Z",
  order_of_operations: { stages: [1, 2, 3, 4, 5, 6], gates: { credentials: { n: 36, of: 220 } } },
  items: [job("plos", "programs", "Collect", "cobi", { list_n: 1, n: 4500, metric: "4,500 programs", size: size(9000, "programs", 4500, 4400), waits_on: "cobi", parts: [{ who: "cobi", n: 4500, names: null, courses: 9000 }] }),
    job("confirm", "courses", "Curate", "sam", { list_n: 2, n: 7, order: { stage: 2, stage_name: "Subjects", gate_job: true, gate_met: false }, size: size(1200, "mids", 7), waits_on: "person", parts: [{ who: "person", n: 7, names: null, courses: 1200 }] }),
    job("skills", "credentials", "Collect", "cobi", { list_n: 3, size: size(300, "credentials", 7000, 12), waits_on: "cobi", parts: [] }),
    job("signin", "interconnect", "Connect", "cobi", { list_n: 4, size: size(100, "colleges", 1), waits_on: "college", parts: [{ who: "college", n: 1, names: ["Pasadena City College"], courses: 100 }] }),
    job("exhibit", "exhibit", "Curate", "sam", { list_n: 5, size: null, waits_on: "person", parts: [] })],
  card_items: [{ card: "exhibit", lines: [line("titles_filed", 4517, 6292), line("credentials_no_subject", 1)] },
    { card: "credentials", lines: [line("credentials_with_credit", 1627, 3183), line("industry_skills", 252, 7522)] },
    { card: "programs", lines: [line("programs_neither", 1124, 19803)] }, { card: "subjects", lines: [line("courses_held_for_code", 0)] }] };

function mount(store, prio, reg, more) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists", runScripts: "dangerously" });
  const w = dom.window;
  store.cpl_team_pass = "phrase";
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const files = { "kb/status/priority_items.json": prio, "kb/status/cdc_integrations.json": INTEG, "kb/status/canonical_lists_registry.json": reg || {},
    "kb/discipline_canonical_subj4.json": { disciplines: { Biology: { canonical_subj4: "BIOL" }, Chemistry: { canonical_subj4: "CHEM" } } } };
  files["kb/reference/cobi_area_bots.json"] = BOTS;
  Object.assign(files, more || {});
  w.fetch = (url) => {
    const p = String(url).replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0], j = files[p];
    if (!j) return Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, text: () => Promise.resolve(""), json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, text: () => Promise.resolve(typeof j === "string" ? j : JSON.stringify(j)), json: () => Promise.resolve(JSON.parse(JSON.stringify(j))) });
  };
  SRC.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  const d = w.document, L = w.CPL_CANONICAL_LISTS, $ = (s) => d.querySelector(s), $$ = (s) => Array.from(d.querySelectorAll(s));
  return { w, d, L, $, $$, store, go: async (tab) => { await L.boot($("#commons-root"), tab || ""); await settle(); },
    click: (s) => { const b = $(s); if (!b) throw new Error("no control " + s); b.click(); },
    pick: (s, v) => { const e = $(s); e.value = v; e.dispatchEvent(new w.Event("change", { bubbles: true })); } };
}
async function settle() { for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 0)); }

/* (J) one open job of each kind, over small files: rows on the Courses list, items in the desk, and a file that fails. */
const BOT = "443424f4-5f22-4634-ab4f-f050d97d910b";
const PROMPT = "COBI Courses bot, lightning round: job 1 of 3 (misfile) on CPL Commons (Curate).\nJob: Job misfile\nMetric: 5 things\nStart with: BIOL M1001.\nHolds: Nothing moves before the next re-mint.\nView: https://cpl-initiative.github.io/cpl-project-tracker/#coci-lookup/list/seedless\nGo one item at a time.";
const JOBFIX = Object.assign({}, FIX, { items: [job("misfile", "courses", "Curate", "sam", { prompt: PROMPT, list_n: 1, owner_bot: { area: "Courses", id: BOT } }),
  job("hunts", "colleges", "Collect", "sam", { prompt: PROMPT, list_n: 2, owner_bot: { area: "Courses", id: BOT } }), job("doubt", "courses", "Curate", "sam", { prompt: PROMPT, list_n: 3, owner_bot: { area: "Courses", id: "not-a-bot" } })] });
const JOBFILES = { "kb/reference/misfile_held.json": { rows: [{ mid: "BIOL M1001" }, { mid: "BIOL M1002" }, { mid: "BIOL M9999" }] }, "kb/reference/misfile_rulings.json": { rulings: [{ mid: "BIOL M1002", ruling: "keep" }] },
  "kb/status/collect_hunts.json": { rows: Array.from({ length: 12 }, (_, i) => ({ id: "h" + i, college: "College " + i, source: "Catalog", reason: "refused" })) },
  "unified_courses_index.js": "window.UC=" + JSON.stringify([["BIOL M1001", "Cell Biology", "BIOL", "Course"], ["BIOL M1002", "Genetics", "BIOL", "Course"], ["CHEM M1001", "Chemistry", "CHEM", "Course"]]) + ";" };

(async function () {
  {
  /* (O) Sam, 2026-12-25: "include a buttons to open the correct bot so I can paste prompt and work". */
  const o = mount({}, JOBFIX, null, JOBFILES), copied = [];
  Object.defineProperty(o.w.navigator, "clipboard", { value: { writeText: (t) => { copied.push(t); return Promise.resolve(); } }, configurable: true });
  await o.go("subjects"); o.click("#ccol-ai-open");
  const b = () => o.$("#ccol-ai-listbot");
  check("(O) ⭐ a list's prompt has its owner's bot beside it, from the registry", txt(b()) === "Open Subjects bot" && b().getAttribute("href") === "grokbot://app/v1/agent?id=" + botOf("Subjects") && !!o.$("#ccol-ai-copy"), b() && b().outerHTML);
  b().click(); await settle();
  check("(O) ⭐ one press copies the prompt and says where to paste it", copied.length === 1 && /canonical lists, Subjects:/.test(copied[0]) && /Copied\. Paste it in the Subjects bot\./.test(txt(o.$("#ccol-ai"))) && o.d.activeElement.id === "ccol-ai-listbot", copied.length + " " + txt(o.$("#ccol-ai")).slice(-160));
  const areas = { courses: "Courses", programs: "Programs", exhibits: "Exhibits", crs: "Common CRs", credentials: "Credentials", connections: "Connect" };
  check("(O) ⭐ every list opens the bot that owns it", Object.keys(areas).every((k) => { o.pick("#ccol-ai-scope", k); return b() && b().getAttribute("data-bot") === areas[k] && b().getAttribute("href").indexOf(botOf(areas[k])) > 0; }), Object.keys(areas).map((k) => { o.pick("#ccol-ai-scope", k); return k + ":" + (b() ? b().getAttribute("data-bot") : "none"); }).join());
  const every = Array.from(o.w.CPL_CANONICAL_LISTS.LISTS).map((k) => [k, (o.w.CPL_COMMONS_JOBS.listBot(BOTS, k, null) || {}).area]), named = every.filter((x) => x[1]).map((x) => x[0]).sort().join();
  check("(O) ⭐ a list with no card of its own has its owner in the registry", named === "agency_issuers,plos,ppm,program_plos,training_agencies" && !o.w.CPL_COMMONS_JOBS.listBot(BOTS, "nobody", "nothing"), named);
  check("(O) ⭐ no list is left without a bot", Array.from(o.$("#ccol-ai-scope").options).filter((x) => x.value).every((x) => { o.pick("#ccol-ai-scope", x.value); return !!b(); }), Array.from(o.$("#ccol-ai-scope").options).filter((x) => x.value).filter((x) => { o.pick("#ccol-ai-scope", x.value); return !b(); }).map((x) => x.value).join());
  o.pick("#ccol-ai-scope", "");
  check("(O) every list at once has no one owner, so no bot button", !b());
  await o.go("courses/job/hunts"); await o.go("course_slos/job/hunts"); o.click('[data-prompt="hunts"]'); o.click("#ccol-ai-bot"); await settle();
  check("(O) ⭐ a job's bot button copies the job's own prompt too", copied.length === 2 && /^Courses bot/.test(copied[1]) && /Copied\. Paste it in the Courses bot\./.test(txt(o.$("#ccol-ai"))), txt(o.$("#ccol-ai")).slice(-120));
  }
  {
  /* (P) What the Priority List sidebar held (step 7): acted-on lines, COBI's own jobs, what is settled or parked, and its addresses. */
  const day = (n) => "2026-12-" + (n < 10 ? "0" : "") + n;
  const acts = Array.from({ length: 25 }, (_, i) => ({ id: "BIOL M" + (1100 + i), date: day(25 - i), what: "ruled BIOL M" + (1100 + i) + " to Biology" }));
  const stuck = job("stuck", "colleges", "Collect", "cobi", { prompt: PROMPT, owner_bot: { area: "Courses", id: BOT }, sam_acted: acts.slice(0, 1),
    size: size(6500, "colleges", 3), waits_on: "college", parts: [{ who: "cobi", n: 1, names: ["Taft College"], courses: 500 }, { who: "college", n: 2, names: ["Ohlone College", "Pasadena City College"], courses: 6000 }],
    metric_lines: ["3 colleges with no outlines", ["2: no system found"]],
    parked: [{ k: "export", status: "outside", reason: "Requests sent", n: 2, names: ["Ohlone College", "Pasadena City College"], asks: [{ name: "Ohlone College", export: "2026-12-09" }, { name: "Pasadena City College", access: "2026-12-07", export: "2026-12-09" }], to: "#collect/outlines-blocked" },
      { k: "ruled", status: "ruled", reason: "You ruled this fix", n: 85, to: "#program-requirements/list" }, { k: "later", status: "a new word", reason: "Kept for later", n: 2 }], to: "#commons/bar/outlines" });
  const items = [Object.assign({}, JOBFIX.items[0], { sam_acted: acts }), JOBFIX.items[1], stuck];
  const p = mount({}, Object.assign({}, FIX, { items: items }), null, JOBFILES), li = () => p.$('#ccol-ai-list [data-ai="misfile"]'), said = () => txt(p.$("#ccol-ai"));
  p.w.CPL_COMMONS = { collectToBar: (x) => "commons/bar/more/" + x.slice("#collect/".length) };
  await p.go("assist");
  check("(P) ⭐ #commons/lists/assist opens AI Assist on every list, and is its address", !!p.$("#ccol-desk") && p.$("#ccol-ai-scope").value === "" && p.L.address() === "commons/lists/assist" && p.L.opened().desk === "assist", p.L.address());
  check("(P) ⭐ a job says what was acted on last, by date and with no name", /Acted on this Dec 25, 2026: ruled BIOL M1100 to Biology\./.test(txt(li())) && !/Sam/.test(txt(li())), txt(li()));
  check("(P) the acts before it wait behind a word", li().querySelectorAll(".ccol-ai-acted li").length === 0 && txt(p.$("#ccol-acts-misfile")) === "Earlier actions");
  p.click("#ccol-acts-misfile");
  check("(P) ⭐ and open to the newest twenty, with a count of the rest", li().querySelectorAll(".ccol-ai-acted li").length === 20 && /And 4 before these\./.test(txt(li())) && p.d.activeElement.id === "ccol-acts-misfile", li().querySelectorAll(".ccol-ai-acted li").length);
  const row = p.$('#ccol-ai-list [data-ai="stuck"]'), shares = Array.from(row ? row.querySelectorAll("[data-shares] > *") : []).map((e) => txt(e).replace(/, 2026/g, ""));
  check("(P) ⭐ a job waiting on a college stands in the one list, with its act and its two actions", !!row && !p.$("#ccol-ai-cobi") && /Acted on this Dec 25, 2026/.test(txt(row)) && !!row.querySelector('[data-prompt="stuck"]') && row.querySelector("a.ccol-ai-go").getAttribute("href") === "#commons/lists/course_slos/job/stuck");
  check("(P) ⭐ its row says who holds each share, the larger first, and each request with its date", shares.join(" | ") === "Waiting on the college: 6,000 courses at 2 colleges | Pasadena City College: access requested December 7, export requested December 9Ohlone College: export requested December 9 | COBI can do it: 500 courses at 1 college | Taft College", shares);
  check("(P) the shares stand in for its other lines, which its own view keeps", !!row && /3 colleges with no outlines/.test(txt(row)) && !/no system found/.test(txt(row)));
  check("(P) ⭐ settled and parked is counted before it is opened", txt(p.$("#ccol-ai-park-h")) === "Done and parked: 3 groups on 1 job" && !p.$("[data-parked]"));
  p.click("#ccol-ai-park-b");
  const park = p.$$("#ccol-ai-park [data-park]");
  check("(P) ⭐ each group says what holds it, how many, why and which", park.length === 3 && /^Waiting on the college, 2 colleges\. Requests sent: Ohlone College \(export requested December 9\), Pasadena City College \(access requested December 7, export requested December 9\)\. Open the view$/.test(txt(park[0]).replace(/, 2026/g, "")) && /^Covered by your ruling, 85 colleges\./.test(txt(park[1])), park.map(txt).join(" | "));
  check("(P) a group with a new status reads as parked, and one with no view of its own opens its job's (COBIx on #5493)", /^Parked, 2 colleges\. Kept for later\. Open the view$/.test(txt(park[2])) && park[2].querySelector("a").getAttribute("href") === "#commons/bar/outlines", txt(park[2]));
  check("(P) ⭐ an old Collect address opens its table in the Collect bar, and a live view stays itself", park[0].querySelector("a").getAttribute("href") === "#commons/bar/more/outlines-blocked" && park[1].querySelector("a").getAttribute("href") === "#program-requirements/list");
  p.click("#ccol-ai-copy");
  check("(P) the prompt still carries every open job, COBI's too", /Job misfile/.test(p.$("#ccol-ai-prompt").textContent) && /Job stuck/.test(p.$("#ccol-ai-prompt").textContent));
  /* (H) A job two parties share stands under each of them, with that party's courses (Sam, 2026-12-31: "Label work that waits on
     colleges and work Sky or a bot can do accordingly"). Listed under its larger share alone, a filter on COBI hid COBI's part. */
  const sized = () => txt(p.$('#ccol-ai-list > [data-ai="stuck"] .ccol-ai-size')), jobsOf = () => p.$$("#ccol-ai-list > [data-kind=job]").map((l) => l.getAttribute("data-ai") + l.getAttribute("value")).join(), picks = () => Array.from(p.$("#ccol-ai-who").options).map((o) => o.textContent).join("|"), place = jobsOf().split(",").filter((x) => /^stuck/.test(x)).join();
  check("(H) ⭐ each pick counts every job its party holds a share of", picks() === "Anyone|Needs a person (2)|Waiting on the college (1)|COBI can do it (1)", picks());
  p.pick("#ccol-ai-who", "cobi");
  check("(H) ⭐ under COBI, the job it shares with a college says COBI's courses and keeps its place", !!place && jobsOf() === place && sized() === "500 courses · COBI can do it", [jobsOf(), sized()]);
  p.click("#ccol-ai-copy");
  check("(H) the prompt says the same share", /Job stuck \[500 courses; COBI can do it; /.test(p.$("#ccol-ai-prompt").textContent), p.$("#ccol-ai-prompt").textContent.slice(0, 600));
  p.pick("#ccol-ai-who", "college");
  check("(H) ⭐ under the college, the same job says the college's", jobsOf() === place && sized() === "6,000 courses · Waiting on the college", [jobsOf(), sized()]);
  p.pick("#ccol-ai-who", "");
  check("(H) under Anyone it says the whole", sized() === "6,500 courses · Waiting on the college", sized());
  p.pick("#ccol-ai-pillar", "Connect");
  check("(P) a need with no job says so", !p.$("#ccol-ai-list [data-kind=job]") && !p.$("#ccol-ai-park"), said().slice(0, 200));
  p.pick("#ccol-ai-pillar", ""); p.w.history.replaceState(null, "", "#commons/lists/assist"); p.click("#ccol-desk-close");
  check("(P) closing AI Assist leaves the list's own address", p.w.location.hash === "#commons/lists/" + p.L.opened().list && !p.$("#ccol-desk"), p.w.location.hash);
  await p.go("job/misfile");
  check("(P) ⭐ a job's old address finds the list that carries it, and the address says so", p.L.opened().job === "misfile" && p.L.opened().list === "courses" && p.w.location.hash === "#commons/lists/courses/job/misfile", p.w.location.hash);
  /* "Back to the jobs" keeps the job's address, so the job's own link then changes no address (COBIx on #5500). */
  p.click("#ccol-ai-back"); await settle();
  const twice = p.$('#ccol-ai-list [data-ai="misfile"] a.ccol-next'), same = !!twice && twice.getAttribute("href") === p.w.location.hash;
  if (twice) { twice.focus(); twice.click(); await settle(); }
  check("(P) ⭐ Work it here, pressed for the job the address already names, opens the job again", same && !p.$("#ccol-ai-list") && p.d.activeElement.id === "ccol-desk-h" && txt(p.$("#ccol-desk-h")) === "Work it here",
    [same, p.w.location.hash, p.d.activeElement.id, txt(p.$("#ccol-desk-h"))]);
  check("(P) the job beside its rows says what was acted on", /Acted on this Dec 25, 2026/.test(said()), said());
  p.w.dispatchEvent(new p.w.Event("cpl-session-changed")); await settle();
  check("(P) ⭐ a renewed session keeps the job in view", p.L.opened().job === "misfile" && !!p.$("#ccol-job-line"), JSON.stringify(p.L.opened()));
  await p.go("job/2");
  check("(P) an older numbered address is the nth job of the list", p.L.opened().job === "hunts" && p.L.opened().list === "course_slos", JSON.stringify(p.L.opened()));
  await p.go("job/catalogdata"); const first = JSON.stringify(p.L.opened());
  await p.go("programs/job/catalogdata");
  check("(P) ⭐ the job that became one job a field opens the first of them, from either old address", JSON.stringify(p.L.opened()) === first && p.L.opened().job === "objectives" && p.L.opened().list === "course_slos", first + " " + JSON.stringify(p.L.opened()));
  await p.go("job/no-such-job");
  check("(P) ⭐ a job nobody knows opens AI Assist, never a dead end", p.L.opened().desk === "assist" && !p.L.opened().job && p.L.address() === "commons/lists/assist", p.L.address());
  }
  {
  const j = mount({}, JOBFIX, null, JOBFILES), at = () => j.w.location.hash; await j.go("courses");
  j.click("#ccol-ai-open");
  const li = () => j.$('[data-ai="misfile"]'), links = Array.from(li().querySelectorAll("a"));
  check("(J) ⭐ Work it here opens the job's own list, and nothing says Open the job", links.length === 1 && links[0].getAttribute("href") === "#commons/lists/courses/job/misfile" && txt(links[0]) === "Work it here" && !/Open the job/.test(txt(j.$("#commons-root"))));
  check("(J) ⭐ the other way on is the bot that owns it", txt(li().querySelector("[data-prompt]")) === "Prompt Courses bot");
  j.click('[data-prompt="misfile"]');
  const text = j.$("#ccol-ai-prompt").textContent;
  check("(J) ⭐ the prompt names the bot, the filtered list and how to work it, and no old address", txt(j.$("#ccol-desk-h")) === "Prompt Courses bot" && /^Courses bot, lightning round/.test(text) && text.indexOf("#commons/lists/courses/job/misfile ") > 0
    && /10 per batch, confidence first, defaults pre-filled/.test(text) && /Nothing goes live without me\./.test(text) && !/coci-lookup|View:/.test(text), text);
  check("(J) the bot opens through its registered link", j.$("#ccol-ai-bot").getAttribute("href") === "grokbot://app/v1/agent?id=" + BOT && txt(j.$("#ccol-ai-bot")) === "Open Courses bot");
  j.click("#ccol-ai-copy"); await settle();
  check("(J) with no clipboard the page says how to copy", /Select the prompt above and copy it\./.test(txt(j.$("#ccol-ai"))));
  j.click("#ccol-ai-back");
  check("(J) Back to the jobs", !!li() && txt(j.$("#ccol-desk-h")) === "Next priorities");
  await j.go("courses/job/misfile");
  const codes = () => j.$$(".ccol-table tbody tr").map((r) => (/[A-Z]+ M\d{4}/.exec(txt(r)) || [])[0]).join();
  check("(J) ⭐ the job's address filters the list to what is still open", codes() === "BIOL M1001" && j.L.opened().job === "misfile", codes());
  check("(J) ⭐ the line says the job, the count and what the list does not carry", /^Filtered to job 1, Job misfile: 1 row, the courses with no ruling yet\. 1 more is not on this list now\. Clear job filter$/.test(txt(j.$("#ccol-job-line"))), txt(j.$("#ccol-job-line")));
  const W = txt(j.$("#ccol-ai"));
  check("(J) ⭐ the job is beside its rows: its round first, then its own words, and the line that names a first item is left to the round", txt(j.$("#ccol-desk-h")) === "Work it here" && !!j.$("#ccol-round") &&
    /About this job.*On hold: Nothing moves before the next re-mint\./.test(W) && !/Start with:/.test(W), W);
  check("(J) no way back is offered while the job is in view", !j.$("#ccol-job-show"));
  j.click(".ccol-table tbody .ccol-item-btn");
  check("(J) ⭐ a row's Details take the job's place, the filter stays, and the job is one press away", !j.$("#ccol-desk") && codes() === "BIOL M1001" && !!j.$("#ccol-job-show"));
  j.click("#ccol-job-show");
  check("(J) Show the job brings it back", j.$("#ccol-ai").getAttribute("data-job") === "misfile" && j.$$(".ccol-side").length === 1 && !j.$("#ccol-job-show"));
  j.click("#ccol-job-clear"); await settle();
  check("(J) Clear job filter shows the whole list and drops the job from the address", j.$$(".ccol-table tbody tr").length === 3 && !j.$("#ccol-job-line") && j.L.address() === "commons/lists/courses", at() + " " + j.L.address());
  await j.go("course_slos/job/hunts");
  check("(J) ⭐ a job its list cannot show says so and lists its items in the desk", /^Working on: job 2, Job hunts\. This list is not filtered\. /.test(txt(j.$("#ccol-job-line"))) && j.$$("#ccol-ai-items li").length === 10 && /Showing 10 of 12\./.test(txt(j.$("#ccol-ai"))), txt(j.$("#ccol-job-line")));
  check("(J) a job with no round still says where to start", /Start with: /.test(txt(j.$("#ccol-ai"))) && !j.$("#ccol-round"), txt(j.$("#ccol-ai")));
  j.click("#ccol-ai-all"); check("(J) and shows them all", j.$$("#ccol-ai-items li").length === 12);
  await j.go("courses/job/doubt");
  check("(J) ⭐ a file that fails says so and never reads as no items", /^Could not read job 3, Job doubt\. The whole list shows\. /.test(txt(j.$("#ccol-job-line"))) && j.$$(".ccol-table tbody tr").length === 3 && /could not be read\. Reload/.test(txt(j.$("#ccol-ai"))), txt(j.$("#ccol-job-line")));
  j.click('[data-prompt="doubt"]');
  check("(J) a bot id that is not one makes no link", !j.$("#ccol-ai-bot") && !!j.$("#ccol-ai-copy"));
  await j.go("exhibits/job/misfile");
  check("(J) a job asked for on another list opens that list with no job", !j.L.opened().job && !j.$("#ccol-job-line"));
  /* A cold deep link: the job's items land before the Priority List file does. */
  const c = mount({}, JOBFIX, null, JOBFILES), real = c.w.fetch; let land = null;
  c.w.fetch = (u) => (/priority_items\.json/.test(String(u)) ? new Promise((r) => { land = () => r(real(u)); }) : real(u));
  await c.go("courses/job/misfile");
  const cold = txt(c.$("#ccol-job-line")); land(); await settle();
  check("(J) ⭐ a cold link never says the job has left the Priority List, and takes its name when the list lands", /^Filtered to this job: 1 row/.test(cold) && /^Filtered to job 1, Job misfile: 1 row/.test(txt(c.$("#ccol-job-line"))), cold + " | " + txt(c.$("#ccol-job-line")));
  }

  /* (K) the committed file */
  const r = mount({}, REAL); await r.go();
  /* By name, not by figure: a nightly build that could not read one measure shows TBA and must not turn main red. */
  const has = (q) => q.live || (q.gate && REAL.order_of_operations.gates[q.gate]) || (q.job && (!q.re || !REAL.items.some((i) => i.id === q.job) || q.re.test(REAL.items.find((i) => i.id === q.job).metric)))
    || (q.card && REAL.card_items.some((c) => c.card === q.card && c.lines.some((l) => l.metric === q.metric)));
  const lost = r.L.TABS.reduce((all, k) => all.concat((r.L.KEYS[k] || []).filter((q) => !has(q)).map((q) => k + ": " + q.w)), []);
  check("(K) every key number finds its source in the committed file", !lost.length, lost.join("; "));
  /* A figure no list holds stays plain, and its written rule says so (Sam, 2026-11-05: a figure opens what it counts, or nothing). */
  const PLAIN = JSON.parse(fs.readFileSync(require("path").join(__dirname, "../scripts/commons_clickthrough.json"), "utf8")).numbers, plain = (q) => q.href === "" && /^a plain figure, never a link/.test(PLAIN[q.w]);
  check("(K) every key number has its words, a need and a place", Object.keys(r.L.KEYS).every((k) => r.L.TABS.includes(k) && r.L.KEYS[k].every((q) => q.w && q.o && /^(Collect|Curate|Connect)$/.test(q.p) && (/^#/.test(q.href) || plain(q)))));

  const store = {}, x = mount(store, FIX); await x.go();
  const { $, $$, click, pick, d } = x;
  check("(K) key numbers start closed", !$(".ccol-keys") && $('[data-keys="exhibits"]').getAttribute("aria-expanded") === "false");
  click('[data-keys="exhibits"]');
  check("(K) an expanded list shows titles to completion, the total less what is done", /^1,775 exhibit titles to completion$/.test(txt($("#ccol-keys-exhibits .ccol-kn"))), txt($("#ccol-keys-exhibits")));
  check("(K) one is one, and an unread list reads TBA, never a zero", /1 ?credential with no common subject/.test(txt($("#ccol-keys-exhibits"))) && /TBA ?titles waiting for a common title/.test(txt($("#ccol-keys-exhibits"))));
  check("(K) the figure and its words share one size, with nothing else on the card", /\.ccol-kn-n\{[^}]*font-size:inherit/.test($("#ccol-css").textContent) && $$("#ccol-keys-exhibits > *").every((e) => e.className === "ccol-kn"));
  check("(K) the expander keeps the focus and says it is open", d.activeElement === $('[data-keys="exhibits"]') && d.activeElement.getAttribute("aria-expanded") === "true");
  check("(K) program outcomes are read from the job's own figure", x.L.keyNumbers("program_plos")[0].n === 4500);
  check("(K) a list whose rows cannot be read says TBA, never a zero", (click('[data-keys="ppm"]'), $$("#ccol-keys-ppm .ccol-kn-n").length === 2 && $$("#ccol-keys-ppm .ccol-kn-n").every((n) => txt(n) === "TBA")));

  /* (A) */
  click("#ccol-ai-open");
  const ids = () => $$("#ccol-ai-list > li").map((l) => l.getAttribute("data-ai"));
  check("(A) the page's own button starts on the open card (COBIx for Sam, 2026-12-24)", $("#ccol-ai-scope").value === d.querySelector(".ccol-tab[aria-current]").id.replace("ccol-tab-", ""));
  pick("#ccol-ai-scope", "");
  check("(A) with every list in view no other job is offered", !$(".ccol-ai-first"));
  check("(A) five first, then Show all", ids().length === 5 && !!$("#ccol-ai-all"));
  click("#ccol-ai-all");
  const rowOf = (id) => $('#ccol-ai-list > [data-ai="' + id + '"]'), says = (id) => txt(rowOf(id).querySelector(".ccol-ai-size")), places = () => $$("#ccol-ai-list > [data-kind=job]").map((l) => l.getAttribute("value")).join();
  check("(W) ⭐ the Priority List's order leads, COBI's own work and the college's beside what needs a person", ids().slice(0, 5).join() === "plos,confirm,skills,signin,exhibit" && places() === "1,2,3,4,5", ids().slice(0, 5).join() + " " + places());
  check("(A) then only numbers no open job covers, and none at zero", ids().slice(5).join("|") === "programs:programs still to collect|exhibits:exhibit titles to completion|exhibits:credential with no common subject|credentials:credentials with no credit in MAP|connections:connections not live yet", ids().slice(5).join("|"));
  check("(A) a key number takes no place in the count", $$("#ccol-ai-list > [data-kind=number]").every((l) => !l.hasAttribute("value")) && /#ccol-ai-list>\[data-kind=number\]\{list-style:none;\}/.test($("#ccol-css").textContent));
  check("(W) ⭐ each row says its courses and who it waits on", says("plos") === "9,000 courses · COBI can do it" && says("confirm") === "1,200 courses · Needs a person" && says("signin") === "100 courses · Waiting on the college", [says("plos"), says("confirm"), says("signin")]);
  check("(W) ⭐ a size a build could not work out says so", says("exhibit") === "Size not known · Needs a person", says("exhibit"));
  check("(W) what a size was counted from is behind the hover", /12 of 7,000 credentials\.$/.test(rowOf("skills").querySelector(".ccol-ai-size span").getAttribute("title")) && !/7,000 credentials/.test(txt(rowOf("skills"))), rowOf("skills").innerHTML.slice(0, 300));
  check("(W) ⭐ the gate and the stage are a label on the row", /Stage 2 gate: Subjects/.test(txt(rowOf("confirm"))) && /Stage 2: Subjects/.test(txt(rowOf("plos"))) && !/Holds up|About [\d,]+ courses/.test(txt($("#ccol-ai-list"))), txt(rowOf("confirm")));
  const choices = () => Array.from($("#ccol-ai-who").options).map((o) => o.textContent).join("|");
  check("(W) who a job waits on is a pick, each with its count", choices() === "Anyone|Needs a person (2)|Waiting on the college (1)|COBI can do it (2)", choices());
  pick("#ccol-ai-who", "person");
  check("(W) ⭐ a person's own jobs alone keep their places in the whole list", ids().join() === "confirm,exhibit" && places() === "2,5" && /Showing 2 of 2, most courses first\./.test(txt($("#ccol-ai"))), ids().join() + " " + places());
  click("#ccol-ai-copy");
  check("(W) the prompt says whose they are and keeps the numbers", /all lists, Needs a person only:/.test($("#ccol-ai-prompt").textContent) && /\n2\. Job confirm \[1,200 courses; Needs a person; Curate; /.test($("#ccol-ai-prompt").textContent) && !/Job plos/.test($("#ccol-ai-prompt").textContent), $("#ccol-ai-prompt").textContent.slice(-900));
  pick("#ccol-ai-pillar", "Collect");
  check("(W) none says so", !ids().length && /Nothing here waits on a person\./.test(txt($("#ccol-ai"))) && choices() === "Anyone|Needs a person (0)|Waiting on the college (0)|COBI can do it (2)", choices());
  pick("#ccol-ai-who", ""); pick("#ccol-ai-pillar", "Connect");
  check("(A) Connect alone, the college's job among them", ids().length === 3 && ids()[0] === "signin" && $$("#ccol-ai-list .ccol-src").every((e) => /^Connect/.test(txt(e))), ids());
  pick("#ccol-ai-pillar", ""); pick("#ccol-ai-scope", "exhibits");
  check("(W) on another card, the largest job that needs a person is offered with its courses", /^Higher-priority job first\? Job confirm\. 1,200 courses\./.test(txt($(".ccol-ai-first"))), txt($(".ccol-ai-first")));
  pick("#ccol-ai-pillar", ""); pick("#ccol-ai-scope", "subjects");
  check("(A) one list alone", ids().join() === "confirm" && places() === "2" && !$(".ccol-ai-first"), ids().join() + " " + places());
  click("#ccol-ai-copy");
  const p = $("#ccol-ai-prompt").textContent;
  check("(A) the prompt names the list and carries only its figures", /canonical lists, Subjects:/.test(p) && /- Subjects: 7 common courses/.test(p) && !/- Exhibits:/.test(p) && /2\. Job confirm/.test(p) && !/Sky|COBIx/.test(p), p);
  click("#ccol-tab-exhibits"); await settle();
  check("(A) limited to one list, it follows the list opened", $("#ccol-ai-scope").value === "exhibits" && !!$("#ccol-desk"));
  click("#ccol-desk-close");
  check("(A) Close gives the focus back", d.activeElement.id === "ccol-ai-open" && !$("#ccol-desk") && !!$(".ccol-side"));
  click('#ccol-panel .ccol-tools [data-assist]');
  check("(A) the open list's own AI Assist is limited to it", $("#ccol-ai-scope").value === "exhibits");
  click("#ccol-tab-subjects"); await settle();

  /* (S) */
  check("(S) one sidebar at a time", $$(".ccol-side").length === 1);
  click(".ccol-table tbody .ccol-item-btn");
  check("(S) a row's Details take its place", !$("#ccol-desk") && $(".ccol-side").getAttribute("aria-label") === "Details");
  click("#ccol-ai-open"); click(".ccol-curate");
  check("(S) and so does Curate", !$("#ccol-desk") && $(".ccol-side").getAttribute("aria-label") === "Curate");
  click("#ccol-ai-open"); click(".ccol-curate");
  check("(S) Curate under the panel opens on the first press", $(".ccol-side").getAttribute("aria-label") === "Curate");

  /* (R) */
  const order = (m) => m.$$(".ccol-lc").map((l) => l.getAttribute("data-list"));
  click("#ccol-arrange");
  click('[data-arr="exhibits:top"]');
  check("(R) Top moves the list first, says so and keeps the focus on its row", order(x)[0] === "exhibits" && /Exhibits is now 1 of 13/.test(txt($("#ccol-arr-said"))) && /^exhibits:/.test(d.activeElement.getAttribute("data-arr")));
  click('[data-arr="subjects:down"]'); click('[data-arr="ppm:hide"]');
  check("(R) Down and Hide", order(x).slice(0, 3).join() === "exhibits,programs,courses" && order(x)[3] === "subjects" && !order(x).includes("ppm") && /1 list hidden: PPM/.test(txt($(".ccol-hid"))));
  const y = mount(store, FIX); await y.go();
  check("(R) it lasts across a visit, and the address with no list opens the first", order(y).join() === order(x).join() && y.$("#ccol-tab-exhibits").getAttribute("aria-current") === "true" && !!y.$("#ccol-keys-exhibits"));
  await y.go("ppm");
  check("(R) an address opens a hidden list", txt(y.$("#ccol-panel-h")) === "PPM" && !y.$("#ccol-tab-ppm"));
  y.click(".ccol-hid button");
  check("(R) Show all lists", order(y).length === 13);
  y.click("#ccol-arrange"); y.L.TABS.slice(1).forEach((k) => y.click('[data-arr="' + k + ':hide"]'));
  check("(R) the last list shown cannot be hidden", order(y).length === 1 && y.$('[data-arr="programs:hide"]').hasAttribute("disabled"));
  y.click("#ccol-arr-reset"); y.click('[data-keys="exhibits"]'); y.click('[data-keys="ppm"]');
  check("(R) the standard arrangement clears what was saved", order(y).join() === y.L.TABS.join() && !(KEY in store));
  const z = mount({ [KEY]: '{"order":"x","hidden":["nope"],"open":7}' }, null); await z.go();
  check("(R) a damaged arrangement reads as none", order(z).join() === z.L.TABS.join());

  /* the card box, the resize handles and the one way back (Sam, 2026-12-24) */
  const w = mount({}, FIX); await w.go("subjects");
  const box = (k) => w.$('.ccol-lc[data-list="' + k + '"]');
  w.click('[data-keys="exhibits"]');
  check("(B) the key numbers sit inside the card's own box, and only an open card stretches", box("exhibits").contains(w.$("#ccol-keys-exhibits")) && box("exhibits").hasAttribute("data-open") && !box("courses").hasAttribute("data-open") && !w.$(".ccol-even"));
  /* A card that opens makes its row tall, so the row opens with it (Sam, 2026-12-24: "if one box is expanded and all others are as a
     result, their details should be readable"). jsdom draws nothing, so the widths are stood in: n cards to a row. */
  let across = 5, watched = null;
  const rows = mount({}, FIX), P = rows.w.HTMLElement.prototype, isCard = (e) => e.classList.contains("ccol-lc");
  Object.defineProperty(P, "offsetWidth", { configurable: true, get() { return isCard(this) ? 200 : this.classList.contains("ccol-tabs") ? 200 * across : 0; } });
  Object.defineProperty(P, "offsetTop", { configurable: true, get() { return isCard(this) ? 100 * Math.floor([].indexOf.call(this.parentNode.children, this) / across) : 0; } });
  rows.w.requestAnimationFrame = (f) => f();
  rows.w.ResizeObserver = function (f) { this.observe = () => { watched = f; }; this.disconnect = () => { watched = null; }; };
  await rows.go("subjects");
  const opened = () => rows.$$(".ccol-lc").filter((l) => l.hasAttribute("data-open")).map((l) => l.getAttribute("data-list")).join();
  const savedOpen = () => (JSON.parse(rows.store[KEY] || "{}").open || []).join(), heights = () => rows.$(".ccol-tabs").style.gridTemplateRows;
  const FIRST = "programs,subjects,courses,exhibits,crs";
  rows.click('[data-keys="exhibits"]');
  check("(B) one card opens its whole row, each card with its numbers, and no other row", opened() === FIRST && FIRST.split(",").every((k) => rows.$("#ccol-keys-" + k + " .ccol-kn") && rows.$('[data-keys="' + k + '"]').getAttribute("aria-expanded") === "true") && !rows.$("#ccol-keys-credentials"), opened());
  check("(B) a row with nothing open stays short, and only the pressed card is saved", heights() === "1fr auto auto" && savedOpen() === "exhibits", [heights(), savedOpen()]);
  rows.click('[data-keys="agency_issuers"]');
  check("(B) open rows share one height, and the closed row between them stays short", heights() === "1fr auto 1fr" && savedOpen() === "exhibits,agency_issuers", heights());
  across = 2; watched();
  check("(B) at a narrower width the pressed cards open their new rows alone", opened() === "courses,exhibits,agency_issuers,training_agencies", opened());
  across = 5; watched();
  rows.click('[data-keys="courses"]');
  check("(B) any arrow in an open row closes that row and leaves the other", opened() === "agency_issuers,training_agencies,connections" && savedOpen() === "agency_issuers", [opened(), savedOpen()]);
  rows.click('[data-keys="programs"]'); rows.click('[data-keys="credentials"]');
  check("(B) with every row open the page says Hide numbers, and it closes them all", txt(rows.$("#ccol-keys-all")) === "Hide numbers" && (rows.click("#ccol-keys-all"), opened() === "" && savedOpen() === "" && txt(rows.$("#ccol-keys-all")) === "Show numbers"));
  check("(B) every column of the bottom table has a handle", w.$$(".ccol-sum thead th").length === 4 && w.$$(".ccol-sum thead th").every((h) => !!h.querySelector(".ccol-grip")));
  const D = w.$("#ccol-panel").ownerDocument, W = D.defaultView;
  const ev = (t, n, x) => t.dispatchEvent(new W.MouseEvent(n, { bubbles: true, cancelable: true, clientX: x }));
  const at = () => +w.$('[data-grip="sum1"]').getAttribute("aria-valuenow");
  ev(w.$('[data-grip="sum1"]'), "pointerdown", 100); ev(D, "pointermove", 110); ev(D, "pointermove", 160); ev(D, "pointerup", 160); ev(D, "pointermove", 300);
  check("(B) a drag holds through every repaint and ends on release", at() === 260, at());
  w.$('[data-grip="sum1"]').dispatchEvent(new W.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  check("(B) an arrow key resizes and keeps the focus on the handle", at() === 236 && D.activeElement === w.$('[data-grip="sum1"]'), at());
  const css = Array.from(D.querySelectorAll("style")).map((n) => n.textContent).join("\n");
  check("(C) Programs comes before Subjects, Exhibits before Credit Recs, and Connections is a card", w.L.TABS.slice(0, 6).join() === "programs,subjects,courses,exhibits,crs,credentials" && w.L.TABS.includes("connections") && w.L.TABS.length === 13);
  check("(C) numbers are not bold", /\.ccol-kn-n\{[^}]*font-weight:400/.test(css) && /\.ccol-tab\{[^}]*font-weight:400/.test(css) && !/\.ccol-pill\{[^}]*font-weight/.test(css));
  check("(C) links show no underline at rest, and one under the pointer or on focus", /:not\(:hover\):not\(:focus-visible\),#tab-commons[^{]*\{text-decoration:none;\}/.test(css));
  await w.go("offerings");
  check("(L) a card says how far along its list is, from the Priority List's measure, and one with no measure says nothing",
    /^71% of titles filed$/.test(txt(w.$('[data-prog="exhibits"]'))) && w.$('[data-prog="exhibits"]').title === "4,517 of 6,292" && txt(w.$('[data-prog="ppm"]')) === "");
  check("(L) the arrow stands for Numbers: no word on the card, its name said to a screen reader", w.$$(".ccol-open").length === w.L.TABS.length
    && w.$$(".ccol-open").every((b) => txt(b) === "" && /^Numbers for /.test(b.getAttribute("aria-label"))));
  check("(C) learning partner offerings opens inside Credentials: no card of its own, its address stands", !w.$("#ccol-tab-offerings") && w.$("#ccol-tab-credentials").getAttribute("aria-current") === "true" && w.$('[data-part="offerings"]').getAttribute("aria-pressed") === "true" && w.L.address() === "commons/lists/offerings");
  w.click('[data-part="credentials"]');
  check("(C) and its switch goes back to Credentials", w.L.address() === "commons/lists/credentials" && w.$('[data-part="credentials"]').getAttribute("aria-pressed") === "true");
  await w.go("connections");
  const REG = INTEG.integrations;
  const waits = REG.filter((r) => r.status !== "live" && r.status !== "not needed").length;
  check("(C) Connections lists every connection on file, with where each stands", w.$$(".ccol-table tbody tr").length === REG.length && w.$$(".ccol-table tbody tr").every((t) => /^(Live|In progress|Proposed|Not started|Not needed)$/.test(txt(t.children[1]))), w.$$(".ccol-table tbody tr").length);
  check("(C) its key number counts the ones not live yet", w.L.keyNumbers("connections")[0].n === waits);
  check("(C) and shows no file path from the record", !/kb\/|\.py|\.yml/.test(txt(w.$(".ccol-side"))));
  check("(B) the page adds no second way back", !w.$(".ccol-back"));

  /* a failed read */
  z.click("#ccol-ai-open");
  check("(A) a failed read says so, never that nothing waits", /could not be read/.test(txt(z.$("#ccol-ai"))) && !/Nothing is waiting/.test(txt(z.$("#ccol-ai"))));
  z.click('[data-keys="exhibits"]');
  check("(K) and its key numbers read TBA", z.$$("#ccol-keys-exhibits .ccol-kn-n").every((n) => txt(n) === "TBA"));

  /* a file built before a job took another name (the catalog data job became one job a field on December 31, 2026) */
  {
    const OLD = job("catalogdata", "colleges", "Collect", "cobi", { list_n: null, n: 107801 });
    const b = mount({}, Object.assign({}, FIX, { items: [OLD] }));
    await b.go("course_slos"); await b.go("course_slos/job/objectives");
    const at = b.L.address(), desk = txt(b.$("#ccol-desk"));
    check("(P) ⭐ a file built before the rename opens the job at its address of today", at === "commons/lists/course_slos/job/objectives" && /Job catalogdata/.test(desk) && !/not on the Priority List/.test(desk), [at, desk.slice(0, 200)]);
    b.click("#ccol-ai-open"); b.pick("#ccol-ai-scope", "");
    const row = b.$$("#ccol-ai-list > [data-kind=job]");
    check("(P) and its row claims no size the file does not carry", row.length === 1 && /Job catalogdata/.test(txt(row[0])) && !/Size not known|\d courses/.test(txt(row[0])), row.map(txt));
  }

  /* a higher-priority job, the whole card, and a long measure (COBIx for Sam, 2026-12-24) */
  const CONFIRM = { id: "confirm", name: "Disciplines to confirm", metric: "7 cards", n: 7, card: "courses", list: "sam", list_n: 1, pillar: "Curate", size: size(1200, "mids", 7), waits_on: "person", parts: [],
    order: { card: "subjects", stage: 2, stage_name: "Subjects", gate_job: true, gate_met: false } };
  const STUCK = { id: "stuck", name: "Outlines", metric: "one long sentence", metric_lines: ["3 await your call", "21 more are loaded", ["15: no course outline", "4: a login"]], n: 3, card: "colleges", list: "cobi", list_n: 2, pillar: "Collect", size: size(900, "colleges", 3), waits_on: "college", parts: [],
    order: { card: "colleges", stage: 1, stage_name: "Sources", gate_job: false, gate_met: true } };
  const h = mount({}, Object.assign({}, FIX, { order_of_operations: REAL.order_of_operations, items: [CONFIRM, STUCK] })); await h.go("credentials");
  h.click("#ccol-ai-open");
  check("(P) Credentials names the largest job that needs a person, with its courses and two words", /^Higher-priority job first\? Disciplines to confirm\. 1,200 courses\./.test(txt(h.$(".ccol-ai-first"))) && !!h.$("#ccol-ai-switch") && txt(h.$("#ccol-ai-stay")) === "Stay here");
  h.click("#ccol-ai-stay");
  const kept = !h.$(".ccol-ai-first") && h.$("#ccol-ai-scope").value === "credentials";
  h.click("#ccol-ai-open");
  check("(P) Stay keeps the card and hides the line, for the visit", kept && !h.$(".ccol-ai-first"));
  h.click("#ccol-tab-exhibits"); await settle();
  const again = !!h.$(".ccol-ai-first");
  h.click("#ccol-ai-switch");
  check("(P) another card still names it, and Switch sets the scope to that job's list", again && h.$("#ccol-ai-scope").value === "courses" && !!h.$('[data-ai="confirm"]') && !h.$(".ccol-ai-first"));
  h.pick("#ccol-ai-scope", "subjects");
  check("(P) a card that holds the first job shows nothing", !h.$(".ccol-ai-first"));
  h.pick("#ccol-ai-scope", "course_slos");
  check("(P) ⭐ a card whose own job waits on a college still names the one a person can do", /Disciplines to confirm\. 1,200 courses/.test(txt(h.$(".ccol-ai-first"))), txt(h.$(".ccol-ai-first")));
  const stuckLi = h.$('[data-ai="stuck"]');
  check("(P) a long measure shows as lines and a list, not one sentence", stuckLi.querySelectorAll(".ccol-ai-lines > div").length === 2 && stuckLi.querySelectorAll(".ccol-ai-lines li").length === 2 && !/one long sentence/.test(txt(stuckLi)));
  h.click("#ccol-desk-close");
  /* every card has its numbers (Sam, 2026-12-25: "Make sure subjects and other blank details cards have numbers") */
  const LISTS_REG = JSON.parse(fs.readFileSync("kb/status/canonical_lists_registry.json", "utf8"));
  const k = mount({}, Object.assign({}, REAL, { coverage: { plos: { needed: 200, collected: 150 } } }), LISTS_REG); await k.go("subjects");
  for (let i = 0; i < 40 && k.$$(".ccol-prog").some((p) => !txt(p)); i++) await settle();
  const progOf = (key) => txt(k.$('[data-prog="' + key + '"]')), CARDS = k.$$(".ccol-lc").map((n) => n.getAttribute("data-list"));
  const blank = CARDS.filter((key) => !/^\d+% \S/.test(progOf(key)));
  check("(N) every card shows a share and its words", CARDS.length === 13 && !blank.length, blank);
  k.click("#ccol-keys-all"); await settle();
  check("(N) every card opens key numbers, none empty", CARDS.every((key) => k.$$("#ccol-keys-" + key + " .ccol-kn-n").length > 0));
  const inMap = LISTS_REG.agency_issuers.R.filter((x) => /^In MAP/.test(x[1])).length;
  check("(N) the issuer share is the list's own rows, and program outcomes read both figures",
    progOf("agency_issuers") === Math.floor(100 * inMap / LISTS_REG.agency_issuers.R.length) + "% are in MAP" && progOf("program_plos") === "75% of programs collected", [progOf("agency_issuers"), progOf("program_plos")]);
  check("(N) ⭐ a card's words wrap inside it, and none is held to one line", [...h.d.querySelectorAll("style")].some((x) => /\.ccol-prog\{/.test(x.textContent)) && ![...h.d.querySelectorAll("style")].some((x) => /\.ccol-prog\{[^}]*(nowrap|[^-]height:\d+px)/.test(x.textContent.replace(/min-height:\d+px|line-height:\d+px/g, ""))));
  h.$('.ccol-lc[data-list="crs"] .ccol-prog').click(); await settle();
  check("(P) a press on a card's empty part selects it, said by its title too", h.$("#ccol-tab-crs").getAttribute("aria-current") === "true" && h.$$(".ccol-tab[aria-current]").length === 1);
  h.click('[data-keys="ppm"]'); await settle();
  check("(P) the arrow opens numbers and does not select", !!h.$("#ccol-keys-ppm") && h.$("#ccol-tab-crs").getAttribute("aria-current") === "true");

  /* (V) A pressed number shows where it leads (the nightly click-through, 2026-12-25). With the cards' numbers showing, the list stands far
     below them, and the press left the screen as it was and the focus nowhere. */
  const v = mount({}), moved = [], tops = { "ccol-panel-h": 1566, "ccol-desk-h": 342 };
  await v.go("subjects"); v.click('[data-keys="exhibits"]'); v.click('[data-keys="courses"]'); await settle();
  v.w.scrollBy = (x, y) => moved.push(y);
  v.w.HTMLElement.prototype.getBoundingClientRect = function () { const t = tops[this.id] || 0; return { top: t, bottom: t + 28, left: 0, right: 0, width: 0, height: 28 }; };
  const numTo = (list, to) => v.$("#ccol-keys-" + list + ' a.ccol-kn-n[href="#commons/lists/' + to + '"]');
  const press = async (list, to) => { const a = numTo(list, to); a.focus(); if (v.w.location.hash === a.getAttribute("href")) a.click(); else { v.w.location.hash = a.getAttribute("href"); await v.go(to); } await settle(); };
  await press("exhibits", "exhibits/open");
  check("(V) ⭐ a pressed number lands on its list's heading and brings it onto the screen", v.d.activeElement.id === "ccol-panel-h" && moved.join() === "1550", [v.d.activeElement.id, moved.join()]);
  await press("exhibits", "exhibits/open");
  check("(V) ⭐ pressed again with its list already open, it lands there again", v.w.location.hash === "#commons/lists/exhibits/open" && v.d.activeElement.id === "ccol-panel-h" && moved.join() === "1550,1550", [v.w.location.hash, v.d.activeElement.id, moved.join()]);
  tops["ccol-panel-h"] = 200; await press("exhibits", "exhibits/open");
  check("(V) a heading already in sight stays where it is", v.d.activeElement.id === "ccol-panel-h" && moved.length === 2, moved.join());
  tops["ccol-panel-h"] = 1566; v.$("#ccol-tab-courses").focus(); v.click("#ccol-tab-courses"); await settle();
  check("(V) a card press moves nothing and keeps the focus on the card", v.d.activeElement.id === "ccol-tab-courses" && moved.length === 2, [v.d.activeElement.id, moved.join()]);
  numTo("exhibits", "exhibits/open").focus(); await v.L.boot(v.$("#commons-root"), "courses", { again: true }); await settle();
  check("(V) a list read again by itself takes no focus and moves nothing", v.d.activeElement.id !== "ccol-panel-h" && moved.length === 2, [v.d.activeElement.id, moved.join()]);
  await press("courses", "courses/job/confirm");
  check("(V) a job's number lands on AI Assist's heading, in sight already", v.d.activeElement.id === "ccol-desk-h" && txt(v.$("#ccol-desk-h")) === "Work it here" && moved.length === 2, [v.d.activeElement.id, moved.join()]);
  v.click("#ccol-desk-close"); await settle(); tops["ccol-desk-h"] = -400; await press("courses", "courses/job/confirm");
  check("(V) ⭐ and pressed again after its panel was closed, it opens the panel and brings it onto the screen", v.d.activeElement.id === "ccol-desk-h" && moved[2] === -416, [v.w.location.hash, v.d.activeElement.id, moved.join()]);

  /* (F) Each list is an open figure, as on COBI's own page: its count and its title in one row, how far along it is, and no box round them. */
  const f = mount({}, REAL, LISTS_REG); await f.go("agency_issuers"); await settle();
  const own = Array.from(f.d.querySelectorAll("style")).map((x) => x.textContent).join("\n");
  const rulesOf = (sel) => own.split("}").map((r) => r.split("{")).filter((r) => r.length === 2 && r[0].trim() === sel).map((r) => r[1]).join(";");
  const boxed = (sel) => /box-shadow|background(-color|-image)?:(?!none)|border:(?!0)/.test(rulesOf(sel)), PARTS = [".ccol-tabs", ".ccol-lc", ".ccol-tab"];
  check("(F) a list at rest has no box, background or shadow", PARTS.every((sel) => rulesOf(sel).length > 40 && !boxed(sel)), PARTS.map(rulesOf).join(" | "));
  const cards = f.$$(".ccol-lc"), pair = (li) => Array.from(li.querySelector(".ccol-tab").children).map((n) => n.className).join(), said = (li) => li.querySelector(".ccol-tab").textContent;
  check("(F) ⭐ a card's count and title are one control with one name, 247 Subjects", cards.length > 9 && cards.every((li) => pair(li) === "ccol-pill,ccol-name" && li.querySelectorAll(".ccol-pill,.ccol-name").length === 2 && said(li) === txt(li.querySelector(".ccol-pill")) + " " + txt(li.querySelector(".ccol-name")) && !li.querySelector(".ccol-tab").hasAttribute("aria-label")) && said(cards.filter((li) => li.getAttribute("data-list") === "agency_issuers")[0]) === LISTS_REG.agency_issuers.R.length.toLocaleString("en-US") + " Agency Issuers", cards.map(said).join(" · "));
  const partRules = own.split("}").map((r) => r.split("{")).filter((r) => r.length === 2 && /\.ccol-pill|\.ccol-name|\.ccol-tab ?> ?span/.test(r[0])).map((r) => r[1]).join(";");
  check("(F) ⭐ and one size and face: both are the control's own, and neither part sets another", /font-family:'Playfair Display'[^;]*;font-size:min\(2\.6rem,max\(100cqi\/[\d.]+,/.test(rulesOf(".ccol-tab")) && /lining-nums/.test(rulesOf(".ccol-tab")) && /container-type:inline-size/.test(rulesOf(".ccol-lc")) && partRules.length > 20 && !/font|column|display/.test(partRules) && !cards[0].querySelector(".ccol-tab [style]"), partRules);
  check("(F) ⭐ the two stand in one row, and it breaks only between them, never inside either", /display:block/.test(rulesOf(".ccol-tab")) && !/flex|grid|column|float/.test(rulesOf(".ccol-tab")) && /white-space:nowrap/.test(rulesOf(".ccol-tab>span")) && !/white-space/.test(rulesOf(".ccol-tab")) && cards.every((li) => li.querySelector(".ccol-pill").nextSibling.nodeType === 3 && li.querySelector(".ccol-pill").nextSibling.data === " "), rulesOf(".ccol-tab>span"));
  check("(F) the list in use says so and carries a bar", f.$$(".ccol-tab[aria-current]").length === 1 && f.$("#ccol-tab-agency_issuers").getAttribute("aria-current") === "true" && /border-bottom:3px solid transparent/.test(rulesOf(".ccol-tab")) && /border-bottom-color:var\(--cmn-link\)/.test(rulesOf(".ccol-tab[aria-current=true]")));
  const drawn = () => f.$$("#ccol-panel .ccol-table tbody tr").length, all = drawn(), find = f.$("#ccol-panel .ccol-find");
  find.value = "no issuer has this name"; find.dispatchEvent(new f.w.Event("input", { bubbles: true })); await settle();
  const few = drawn();
  f.click("#ccol-tab-agency_issuers"); await settle();
  check("(F) a second press on it lets go of that list's words, and it stays the list in use", all > 1 && few < all && drawn() === all && f.$("#ccol-panel .ccol-find").value === "" && f.$("#ccol-tab-agency_issuers").getAttribute("aria-current") === "true", [all, few, drawn()]);

  let bad = 0;
  results.forEach((q) => { console.log((q[1] ? "PASS " : "FAIL ") + q[0] + (q[1] || q[2] == null ? "" : "  [" + q[2] + "]")); if (!q[1]) bad++; });
  console.log(results.length - bad + "/" + results.length + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
