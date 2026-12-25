// The canonical lists' own tools (#commons/lists): key numbers per list, AI Assist for every list or one, and Arrange
// lists (Sam, 2026-12-24: "an AI Assist button at the page level ... AND allows for the AI assist to be limited to the
// card I'm on"; "more key numbers for each card if I expand"; "Allow me to reorder the cards and show or hide them").
//
// WHAT THIS GUARDS:
//   (K) every key number finds its source in the committed priority_items.json, reads TBA when unread and never a zero,
//       and a live figure counts this page's rows;
//   (A) AI Assist keeps the Priority List's order, then the numbers no open job covers; the list and need limits hold in
//       the list and in the prompt; it follows the list opened; a failed read says so;
//   (R) a move, a hide and the open key numbers last across a visit; an address opens a hidden list; the last list shown
//       cannot be hidden; a damaged arrangement reads as none;
//   (S) one sidebar at a time: a row's Details or Curate take the panel's place;
//   (B) a card that opens opens its whole row, so no card stands tall and empty; the rest of the page stays short.
// Run from repo root: node tests/canonical_lists_desk.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim();
const SRC = ["team_phrase.js", "commons_canonical_lists.js"].map((f) => fs.readFileSync(f, "utf8"));
const INTEG = JSON.parse(fs.readFileSync("kb/status/cdc_integrations.json", "utf8"));
const REAL = JSON.parse(fs.readFileSync("kb/status/priority_items.json", "utf8"));
const KEY = "cplCommons.listsLayout.v1";

const line = (metric, n, of) => ({ label: metric, metric: metric, n: n, of: of == null ? null : of });
const job = (id, card, pillar, list, extra) => Object.assign({ id: id, name: "Job " + id, card: card, pillar: pillar, list: list, metric: "5 things", n: 5, to: "#there/" + id,
  order: { stage: 2, stage_name: "Subjects", gate_job: false, gate_met: true }, rank: { unit: null, courses: 0 } }, extra || {});
const FIX = { generated_at: "2026-12-24T14:39:02Z",
  order_of_operations: { stages: [1, 2, 3, 4, 5, 6], gates: { credentials: { n: 36, of: 220 } } },
  items: [job("confirm", "courses", "Curate", "sam", { n: 7, order: { stage: 2, stage_name: "Subjects", gate_job: true, gate_met: false }, rank: { unit: "M-ID", courses: 1200 } }),
    job("skills", "credentials", "Collect", "sam"), job("exhibit", "exhibit", "Curate", "sam"),
    job("catalogdata", "colleges", "Collect", "cobi", { metric: "68,576 items: Programs 1,124, Program outcomes 4,500, Course SLOs 24,834" }), job("signin", "interconnect", "Connect", "cobi")],
  card_items: [{ card: "exhibit", lines: [line("titles_filed", 4517, 6292), line("credentials_no_subject", 1)] },
    { card: "credentials", lines: [line("credentials_with_credit", 1627, 3183), line("industry_skills", 252, 7522)] },
    { card: "programs", lines: [line("programs_neither", 1124, 19803)] }, { card: "subjects", lines: [line("courses_held_for_code", 0)] }] };

function mount(store, prio, reg) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists", runScripts: "dangerously" });
  const w = dom.window;
  store.cpl_team_pass = "phrase";
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const files = { "kb/status/priority_items.json": prio, "kb/status/cdc_integrations.json": INTEG, "kb/status/canonical_lists_registry.json": reg || {},
    "kb/discipline_canonical_subj4.json": { disciplines: { Biology: { canonical_subj4: "BIOL" }, Chemistry: { canonical_subj4: "CHEM" } } } };
  w.fetch = (url) => {
    const p = String(url).replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0], j = files[p];
    if (!j) return Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, text: () => Promise.resolve(""), json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, text: () => Promise.resolve(JSON.stringify(j)), json: () => Promise.resolve(JSON.parse(JSON.stringify(j))) });
  };
  SRC.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  const d = w.document, L = w.CPL_CANONICAL_LISTS, $ = (s) => d.querySelector(s), $$ = (s) => Array.from(d.querySelectorAll(s));
  return { w, d, L, $, $$, store, go: async (tab) => { await L.boot($("#commons-root"), tab || ""); await settle(); },
    click: (s) => { const b = $(s); if (!b) throw new Error("no control " + s); b.click(); },
    pick: (s, v) => { const e = $(s); e.value = v; e.dispatchEvent(new w.Event("change", { bubbles: true })); } };
}
async function settle() { for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 0)); }

(async function () {
  /* (K) the committed file */
  const r = mount({}, REAL); await r.go();
  /* By name, not by figure: a nightly build that could not read one measure shows TBA and must not turn main red. */
  const has = (q) => q.live || (q.gate && REAL.order_of_operations.gates[q.gate]) || (q.job && (!q.re || !REAL.items.some((i) => i.id === q.job) || q.re.test(REAL.items.find((i) => i.id === q.job).metric)))
    || (q.card && REAL.card_items.some((c) => c.card === q.card && c.lines.some((l) => l.metric === q.metric)));
  const lost = r.L.TABS.reduce((all, k) => all.concat((r.L.KEYS[k] || []).filter((q) => !has(q)).map((q) => k + ": " + q.w)), []);
  check("(K) every key number finds its source in the committed file", !lost.length, lost.join("; "));
  check("(K) every key number has its words, a need and a place", Object.keys(r.L.KEYS).every((k) => r.L.TABS.includes(k) && r.L.KEYS[k].every((q) => q.w && q.o && /^(Collect|Curate|Connect)$/.test(q.p) && /^#/.test(q.href))));

  const store = {}, x = mount(store, FIX); await x.go();
  const { $, $$, click, pick, d } = x;
  check("(K) key numbers start closed", !$(".ccol-keys") && $('[data-keys="exhibits"]').getAttribute("aria-expanded") === "false");
  click('[data-keys="exhibits"]');
  check("(K) an expanded list shows titles to completion, the total less what is done", /^1,775 exhibit titles to completion$/.test(txt($("#ccol-keys-exhibits .ccol-kn"))), txt($("#ccol-keys-exhibits")));
  check("(K) one is one, and an unread list reads TBA, never a zero", /1 ?credential with no common subject/.test(txt($("#ccol-keys-exhibits"))) && /TBA ?titles waiting for a common title/.test(txt($("#ccol-keys-exhibits"))));
  check("(K) the figure and its words share one size, with nothing else on the card", /\.ccol-kn-n\{[^}]*font-size:inherit/.test($("#ccol-css").textContent) && $$("#ccol-keys-exhibits > *").every((e) => e.className === "ccol-kn"));
  check("(K) the expander keeps the focus and says it is open", d.activeElement === $('[data-keys="exhibits"]') && d.activeElement.getAttribute("aria-expanded") === "true");
  check("(K) program outcomes are read from the job's own figure", x.L.keyNumbers("plos")[0].n === 4500);
  check("(K) a list whose rows cannot be read says TBA, never a zero", (click('[data-keys="ppm"]'), $$("#ccol-keys-ppm .ccol-kn-n").length === 2 && $$("#ccol-keys-ppm .ccol-kn-n").every((n) => txt(n) === "TBA")));

  /* (A) */
  click("#ccol-ai-open");
  const ids = () => $$("#ccol-ai-list > li").map((l) => l.getAttribute("data-ai"));
  check("(A) the page's own button starts on the open card (COBIx for Sam, 2026-12-24)", $("#ccol-ai-scope").value === d.querySelector(".ccol-tab[aria-current]").id.replace("ccol-tab-", ""));
  pick("#ccol-ai-scope", "");
  check("(A) with every list in view no other job is offered", !$(".ccol-ai-first"));
  check("(A) five first, then Show all", ids().length === 5 && !!$("#ccol-ai-all"));
  click("#ccol-ai-all");
  check("(A) the Priority List's order leads", ids().slice(0, 5).join() === "confirm,skills,exhibit,catalogdata,signin");
  check("(A) then only numbers no open job covers, and none at zero", ids().slice(5).join("|") === "programs:programs still to collect|exhibits:exhibit titles to completion|exhibits:credential with no common subject|credentials:credentials with no college giving credit yet|connections:connections not live yet", ids().slice(5).join("|"));
  check("(A) a job says what it holds up and what it affects", /It holds up stage 2 \(Subjects\) and the stages after it\. It affects about 1,200 courses\./.test(txt($('[data-ai="confirm"]'))));
  pick("#ccol-ai-pillar", "Connect");
  check("(A) Connect alone", ids().length === 3 && $$("#ccol-ai-list .ccol-src").every((e) => /^Connect/.test(txt(e))));
  pick("#ccol-ai-pillar", ""); pick("#ccol-ai-scope", "subjects");
  check("(A) one list alone", ids().join() === "confirm");
  click("#ccol-ai-copy");
  const p = $("#ccol-ai-prompt").textContent;
  check("(A) the prompt names the list and carries only its figures", /canonical lists, Subjects:/.test(p) && /- Subjects: 7 common courses/.test(p) && !/- Exhibits:/.test(p) && /1\. Job confirm/.test(p) && !/Sky|COBIx/.test(p));
  click("#ccol-tab-exhibits"); await settle();
  check("(A) limited to one list, it follows the list opened", $("#ccol-ai-scope").value === "exhibits" && !!$("#ccol-desk"));
  click("#ccol-desk-close");
  check("(A) Close gives the focus back", d.activeElement.id === "ccol-ai-open" && !$("#ccol-desk") && !!$(".ccol-side"));
  click('.ccol-panel-top [data-assist]');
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
  check("(R) Top moves the list first, says so and keeps the focus on its row", order(x)[0] === "exhibits" && /Exhibits is now 1 of 15/.test(txt($("#ccol-arr-said"))) && /^exhibits:/.test(d.activeElement.getAttribute("data-arr")));
  click('[data-arr="subjects:down"]'); click('[data-arr="ppm:hide"]');
  check("(R) Down and Hide", order(x).slice(0, 3).join() === "exhibits,programs,courses" && order(x)[3] === "subjects" && !order(x).includes("ppm") && /1 list hidden: PPM/.test(txt($(".ccol-hid"))));
  const y = mount(store, FIX); await y.go();
  check("(R) it lasts across a visit, and the address with no list opens the first", order(y).join() === order(x).join() && y.$("#ccol-tab-exhibits").getAttribute("aria-current") === "true" && !!y.$("#ccol-keys-exhibits"));
  await y.go("ppm");
  check("(R) an address opens a hidden list", txt(y.$("#ccol-panel-h")) === "PPM" && !y.$("#ccol-tab-ppm"));
  y.click(".ccol-hid button");
  check("(R) Show all lists", order(y).length === 15);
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
  rows.click('[data-keys="ppm"]');
  check("(B) open rows share one height, and the closed row between them stays short", heights() === "1fr auto 1fr" && savedOpen() === "exhibits,ppm", heights());
  across = 2; watched();
  check("(B) at a narrower width the pressed cards open their new rows alone", opened() === "courses,exhibits,skills,ppm", opened());
  across = 5; watched();
  rows.click('[data-keys="courses"]');
  check("(B) any arrow in an open row closes that row and leaves the other", opened() === "skills,ppm,agency_issuers,training_agencies,connections" && savedOpen() === "ppm", [opened(), savedOpen()]);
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
  check("(C) Programs comes before Subjects, Exhibits before Credit Recs, and Connections is a card", w.L.TABS.slice(0, 6).join() === "programs,subjects,courses,exhibits,crs,credentials" && w.L.TABS.includes("connections") && w.L.TABS.length === 15);
  check("(C) numbers are not bold", /\.ccol-kn-n\{[^}]*font-weight:400/.test(css) && /\.ccol-pill\{[^}]*font-weight:400/.test(css));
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

  /* a higher-priority job, the whole card, and a long measure (COBIx for Sam, 2026-12-24) */
  const CONFIRM = { id: "confirm", name: "Disciplines to confirm", metric: "7 cards", n: 7, card: "courses", list: "sam", pillar: "Curate",
    rank: {}, order: { card: "subjects", stage: 2, stage_name: "Subjects", gate_job: true, gate_met: false } };
  const STUCK = { id: "stuck", name: "Outlines", metric: "one long sentence", metric_lines: ["3 await your call", "21 more are loaded", ["15: no course outline", "4: a login"]], n: 3, card: "colleges", list: "sam", pillar: "Collect",
    rank: {}, order: { card: "colleges", stage: 1, stage_name: "Sources", gate_job: false, gate_met: true } };
  const h = mount({}, Object.assign({}, FIX, { order_of_operations: REAL.order_of_operations, items: [CONFIRM, STUCK] })); await h.go("credentials");
  h.click("#ccol-ai-open");
  check("(P) Credentials names the earlier job, with its reason and two words", /^Higher-priority job first\? Disciplines to confirm\. It holds up stage 2/.test(txt(h.$(".ccol-ai-first"))) && !!h.$("#ccol-ai-switch") && txt(h.$("#ccol-ai-stay")) === "Stay on this card");
  h.click("#ccol-ai-stay");
  const kept = !h.$(".ccol-ai-first") && h.$("#ccol-ai-scope").value === "credentials";
  h.click("#ccol-ai-open");
  check("(P) Stay keeps the card and hides the line, for the visit", kept && !h.$(".ccol-ai-first"));
  h.click("#ccol-tab-exhibits"); await settle();
  const again = !!h.$(".ccol-ai-first");
  h.click("#ccol-ai-switch");
  check("(P) another later card still names it, and Switch sets the scope to that job's list", again && h.$("#ccol-ai-scope").value === "courses" && !!h.$('[data-ai="confirm"]') && !h.$(".ccol-ai-first"));
  h.pick("#ccol-ai-scope", "subjects");
  check("(P) a card that holds the first job shows nothing", !h.$(".ccol-ai-first"));
  h.pick("#ccol-ai-scope", "course_slos");
  check("(P) a card whose stage comes before that job shows nothing", !h.$(".ccol-ai-first"));
  const stuckLi = h.$('[data-ai="stuck"]');
  check("(P) a long measure shows as lines and a list, not one sentence", stuckLi.querySelectorAll(".ccol-ai-lines > div").length === 2 && stuckLi.querySelectorAll(".ccol-ai-lines li").length === 2 && !/one long sentence/.test(txt(stuckLi)));
  h.click("#ccol-desk-close");
  /* every card has its numbers (Sam, 2026-12-25: "Make sure subjects and other blank details cards have numbers") */
  const LISTS_REG = JSON.parse(fs.readFileSync("kb/status/canonical_lists_registry.json", "utf8"));
  const k = mount({}, Object.assign({}, REAL, { coverage: { plos: { needed: 200, collected: 150 } } }), LISTS_REG); await k.go("subjects");
  for (let i = 0; i < 40 && k.$$(".ccol-prog").some((p) => !txt(p)); i++) await settle();
  const progOf = (key) => txt(k.$('[data-prog="' + key + '"]')), CARDS = k.$$(".ccol-lc").map((n) => n.getAttribute("data-list"));
  const blank = CARDS.filter((key) => !/^\d+% \S/.test(progOf(key)));
  check("(N) every card shows a share and its words", CARDS.length === 15 && !blank.length, blank);
  k.click("#ccol-keys-all"); await settle();
  check("(N) every card opens key numbers, none empty", CARDS.every((key) => k.$$("#ccol-keys-" + key + " .ccol-kn-n").length > 0));
  const inMap = LISTS_REG.agency_issuers.R.filter((x) => /^In MAP/.test(x[1])).length;
  check("(N) the issuer share is the list's own rows, and program outcomes read both figures",
    progOf("agency_issuers") === Math.floor(100 * inMap / LISTS_REG.agency_issuers.R.length) + "% are in MAP" && progOf("plos") === "75% of programs collected", [progOf("agency_issuers"), progOf("plos")]);
  h.$('.ccol-lc[data-list="crs"] .ccol-prog').click(); await settle();
  check("(P) a press on a card's empty part selects it, said by its title too", h.$("#ccol-tab-crs").getAttribute("aria-current") === "true" && h.$$(".ccol-tab[aria-current]").length === 1);
  h.click('[data-keys="ppm"]'); await settle();
  check("(P) the arrow opens numbers and does not select", !!h.$("#ccol-keys-ppm") && h.$("#ccol-tab-crs").getAttribute("aria-current") === "true");

  let bad = 0;
  results.forEach((q) => { console.log((q[1] ? "PASS " : "FAIL ") + q[0] + (q[1] || q[2] == null ? "" : "  [" + q[2] + "]")); if (!q[1]) bad++; });
  console.log(results.length - bad + "/" + results.length + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
