// kb/status/priority_items.json, the Priority List as data (COBIx's note, 2026-12-02), written by
// scripts/build_priority_items.js from the page's own code on main.
//
// WHAT THIS GUARDS (each a way a bot would work from a list that is not the page's):
//   (I1) ⭐ the file's items are the model's Priority List: the same ids, in the same order, with the same pillars, as
//        jobItems returns over the same files; one list, numbered 1 to the last (list_n), COBI's own work among the rest
//        (Sam, 2026-12-31; it was his numbered list, then the rows under "COBI is working on");
//   (I2) ⭐ every item names an owner bot, from kb/reference/cobi_area_bots.json;
//   (I3) ⭐ an item that still awaits Sam's ruling never carries a sweep prompt (a ruling job with nothing left awaiting
//        him, needs_sam.awaiting false, gets one), and one whose own pillar waits on another
//        carries none either; a sweep prompt names what the bot may and may not do and the state hash;
//   (I4) ⭐ the state hash moves when the count moves, and not when only the name, prompt or owner does;
//   (I5) ⭐ every job key and every card key has a bot, and a card whose owner is not confirmed is held with a reason;
//   (I6) card items sit off the list, one per card short of 100 percent; the file carries generated_at and head;
//   (I7) ⭐ main builds the file and a PR never commits it: commons-data-main.yml runs the builder and stages the file,
//        and scripts/check_generated.sh's guard names it;
//   (I8) the page names the actor COBI, never an internal name, in every prompt.
//   (I9) ⭐ the order is the size, worked out on every build (Sam, 2026-12-31: "how much college data each job adds or connects, in
//        one comparable unit"): each item carries the courses it reaches, what they were counted from and who holds it; the list
//        runs most courses first, and an item whose size is not known comes last (tests/priority_job_sizes.test.js holds the unit);
//   (I10) ⭐ the second mapped remint, whose trigger is met, ranks by the courses of its ready M-IDs, like every job: it is
//        never pinned first (it led as the Next big move from Dec 15 to Dec 31, 2026); no pinned gap, no job;
//   (I11) no recheck date is typed: an item with no computed recheck takes the first Monday after the data day, and
//        Refresh everything (the same builder) carries the sizes.
// Run from repo root: `npm test` (or `node tests/priority_items.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const BOTS = J("kb/reference/cobi_area_bots.json");

(async function () {
  const doc = await B.build({ now: "2026-12-03T00:00:00Z", head: "0123456789abcdef0123456789abcdef01234567" });
  const page = await B.loadPage({});
  const F = page.F;
  const items = doc.items;

  /* ── (I1) the page's list ── */
  check("(I1) the file holds items", items.length > 3, items.length);
  check("(I1) ⭐ one list: list_n numbers every item in its order, COBI's own work among the rest", items.every((x, i) => x.list_n === i + 1) && items.map((x) => x.list).join().indexOf("cobi,sam") >= 0, items.map((x) => x.list_n + ":" + x.list + ":" + x.id).join());
  const J0 = await B.jobs({}), raw = J0.raw;
  check("(I1) ⭐ the same ids, order and pillars as jobItems over the same files",
    JSON.stringify(raw.map((it) => [it.key, it.pillar])) === JSON.stringify(items.map((x) => [x.id, x.pillar])));
  check("(I1) each item's pillars are jobStates' output", raw.every((it, i) => JSON.stringify(F.jobStates(it)) === JSON.stringify(items[i].pillars)));
  check("(I1) each item's metric, count, owner and recheck are the page's", raw.every((it, i) => it.metric === items[i].metric && it.n === items[i].n && it.owner === items[i].owner && it.recheck === items[i].recheck));
  check("(I1) the two local-code jobs say how many colleges they wait at", items.filter((x) => /^code(s|names)$/.test(x.id)).every((x) => /^[\d,]+ local codes? at [1-9][\d,]* colleges?\b/.test(x.metric)), items.filter((x) => /^code/.test(x.id)).map((x) => x.metric));
  check("(I1) each item's prompt is the page's jobNote, by its place (a sweep note where nothing awaits a person)",
    raw.every((it, i) => J0.F.jobNote(it, i + 1, raw.length) === items[i].prompt) && items.every((x) => (x.list === "cobi") === /, sweep: /.test(x.prompt.split("\n")[0]) && x.prompt.split("\n")[0].indexOf("job " + x.list_n + " of " + items.length) > 0), items.map((x) => x.prompt.split("\n")[0]).slice(0, 3));
  J0.w.close();
  const FIELDS = ["id", "name", "pillar", "card", "metric", "n", "list", "list_n", "size", "waits_on", "parts", "open_question", "order", "to", "owner", "recheck", "pillars", "needs_sam", "sam_acted", "prompt", "sweep_prompt", "owner_bot", "state_hash", "live_overlay"];
  check("(I1) every item carries every field", items.every((x) => FIELDS.every((k) => k in x)), FIELDS.filter((k) => !items.every((x) => k in x)));

  /* ── (I2) owner bots ── */
  const ids = new Set(BOTS.bots.map((b) => b.id));
  check("(I2) ⭐ every item has an owner bot from the bots file", items.every((x) => x.owner_bot && x.owner_bot.area && ids.has(x.owner_bot.id)),
    items.filter((x) => !x.owner_bot).map((x) => x.id));
  check("(I2) the signin job is the Connect bot's, with Courses assisting",
    !items.some((x) => x.id === "signin") || (items.find((x) => x.id === "signin").owner_bot.area === "Connect"
      && items.find((x) => x.id === "signin").assist_bots.map((b) => b.area).join() === "Courses"));
  check("(I2) the hunts job has an owner bot", F.botFor("hunts") && F.botFor("hunts").area === "Courses");

  /* ── (I3) sweep prompts ── */
  check("(I3) ⭐ an item that still awaits Sam's ruling never carries a sweep prompt", items.every((x) => !x.needs_sam.ruling || x.needs_sam.awaiting === false || x.sweep_prompt === null),
    items.filter((x) => x.needs_sam.ruling && x.needs_sam.awaiting !== false && x.sweep_prompt).map((x) => x.id));
  check("(I3) ⭐ a ruling item with nothing awaiting a person is awaiting false, and on the cobi list",
    items.every((x) => !x.needs_sam.ruling || (x.needs_sam.awaiting === false) === (x.list === "cobi")), items.map((x) => x.id + ":" + x.list + ":" + x.needs_sam.awaiting));
  check("(I3) the list holds both kinds (a ruling item and a sweep item)", items.some((x) => x.needs_sam.ruling) && items.some((x) => x.sweep_prompt));
  check("(I3) needs_sam is { ruling: bool, why }", items.every((x) => typeof x.needs_sam.ruling === "boolean" && "why" in x.needs_sam && (!x.needs_sam.ruling || x.needs_sam.why)));
  const sw = items.find((x) => x.sweep_prompt);
  check("(I3) ⭐ a sweep prompt names what the bot may do (a packet, a hunt row) and may not (a ruling, a college, a sign-in, money)",
    sw && /You may: write a packet/.test(sw.sweep_prompt) && /hunt row/.test(sw.sweep_prompt)
      && /You may not: save a ruling or any curation, contact a college, sign in anywhere, or spend money/.test(sw.sweep_prompt), sw && sw.sweep_prompt);
  check("(I3) ⭐ a sweep prompt's packet shape carries the item's state hash", items.filter((x) => x.sweep_prompt).every((x) => x.sweep_prompt.indexOf("\"state_hash\": \"" + x.state_hash + "\"") >= 0));
  const base = { id: "x", name: "X", pillar: "Curate", metric: "1 thing", n: 1, recheck: "2026-12-09", owner_bot: { area: "Courses" }, next_need: "", view: "",
    needs_sam: { ruling: false, why: null }, sam_acted: [], state_hash: "h" };
  check("(I3) ⭐ no sweep prompt when the item's own pillar waits on another",
    B.sweepPrompt(Object.assign({}, base, { pillars: { Collect: "needs action", Curate: "waits on Collect", Connect: "waits on Curate" } }), 1, 1) === null
      && typeof B.sweepPrompt(Object.assign({}, base, { pillars: { Collect: "done", Curate: "needs action", Connect: "waits on Curate" } }), 1, 1) === "string");
  check("(I3) no sweep prompt when the item needs a ruling, whatever its pillars say",
    B.sweepPrompt(Object.assign({}, base, { needs_sam: { ruling: true, why: "w" }, pillars: { Collect: "done", Curate: "needs action", Connect: "waits on Curate" } }), 1, 1) === null);
  const swc = B.sweepPrompt(Object.assign({}, base, { pillar: "Collect", needs_sam: { ruling: true, awaiting: false, why: "w" }, pillars: { Collect: "COBI is working on it", Curate: "waits on Collect", Connect: "waits on Collect" } }), 4, 13);
  check("(I3) ⭐ a ruling item with nothing awaiting Sam gets a sweep, by its place in the list",
    typeof swc === "string" && swc.indexOf("COBI Courses bot, sweep: job 4 of 13 on CPL Commons (Collect), X.\n") === 0, swc);
  check("(I3) needsSam reads awaiting from the page's split", B.needsSam({ key: "cor", pillar: "Collect", owner: "COBI", rule: "r", cobi: true }).awaiting === false
    && B.needsSam({ key: "cor", pillar: "Collect", owner: "COBI", rule: "r" }).awaiting === true);
  check("(I3) a decision waiting needs Sam's ruling", B.needsSam({ key: "decision-0", pillar: "Curate", owner: "CPL curator", rule: "The decision itself." }).ruling === true);

  /* ── (I4) the state hash ── */
  const it0 = items[0], h0 = B.stateHash(it0);
  check("(I4) the state hash is SHA-256 hex", /^[0-9a-f]{64}$/.test(it0.state_hash) && h0 === it0.state_hash);
  check("(I4) ⭐ the hash changes when n changes", B.stateHash(Object.assign({}, it0, { n: it0.n + 1 })) !== h0);
  check("(I4) the hash changes when the recheck date or a pillar moves", B.stateHash(Object.assign({}, it0, { recheck: "2099-01-01" })) !== h0
    && B.stateHash(Object.assign({}, it0, { pillars: Object.assign({}, it0.pillars, { Connect: "done" }) })) !== h0);
  check("(I4) ⭐ the hash holds when only the name, prompt, owner or bot changes",
    B.stateHash(Object.assign({}, it0, { name: "Another name", prompt: "Another prompt", owner: "COBI", owner_bot: null, sweep_prompt: "x" })) === h0);
  /* What a person reads names a hunt in words, never by its internal name or key (College Collections shows these lines too). */
  const lines = [].concat(...doc.items.map((i) => (i.sam_acted || []).map((a) => a.what).concat((i.parked || []).map((g) => g.reason)))).map(String), inside = lines.filter((l) => /hunt-[a-z]+-|hunt key|outline_source/.test(l));
  check("(W) an acted-on line and a parked group never show a hunt's internal name", lines.length > 10 && !inside.length, inside.slice(0, 3));

  const again = await B.build({ now: "2026-12-04T00:00:00Z", head: "f".repeat(40) });
  check("(I4) a second build over the same files gives the same hashes, and reads as unchanged", again.items.map((x) => x.state_hash).join() === items.map((x) => x.state_hash).join() && B.same(doc, again));

  /* ── (I5) a bot for every job and card ── */
  const SRC = fs.readFileSync("commons_front.js", "utf8");
  const ownerKeys = Object.keys(Function("return " + /var JOB_OWNER = (\{[\s\S]*?\});/.exec(SRC)[1])());
  const jobKeys = Array.from(new Set(Object.keys(F.JOB_CARD).concat(ownerKeys, ["decision-0"])));
  check("(I5) ⭐ every job key has a bot", jobKeys.every((k) => F.botFor(k)), jobKeys.filter((k) => !F.botFor(k)));
  const goals = J("kb/reference/commons_card_goals.json").cards;
  const cardKeys = Array.from(new Set(F.KEYS.concat(Object.keys(goals), Object.values(F.JOB_CARD))));
  const owners = (k) => BOTS.bots.filter((b) => (b.cards || []).indexOf(k) >= 0);
  const held = BOTS.held_cards || {};
  check("(I5) ⭐ every card key has a bot, or is held with a proposed bot and a reason", cardKeys.every((k) => owners(k).length === 1
    || (!owners(k).length && held[k] && held[k].reason && BOTS.bots.some((b) => b.area === held[k].proposed))), cardKeys.filter((k) => owners(k).length !== 1 && !held[k]));
  check("(I5) no card is owned twice, nor both owned and held", cardKeys.every((k) => owners(k).length <= 1 && !(owners(k).length && held[k])));
  check("(I5) every bot carries a card list", BOTS.bots.every((b) => Array.isArray(b.cards)));
  /* A card's jobs belong to the card's owner, or that owner assists on them (COBIx on #4100, 2026-12-03: the Credentials
     card's one job, skills, was still swept by Exhibits). */
  const jobOff = Object.keys(F.JOB_CARD).filter((j) => { const o = owners(F.JOB_CARD[j])[0]; return o && (o.jobs || []).indexOf(j) < 0 && (o.assists || []).indexOf(j) < 0; });
  check("(I5) ⭐ each card's jobs are owned or assisted by the card's owner", jobOff.length === 0, jobOff);
  check("(I5) skills is the Credentials bot's job (Sam, 2026-12-02, 8:16 PM PT)", BOTS.bots.some((b) => b.area === "Credentials" && (b.jobs || []).indexOf("skills") >= 0));
  check("(I5) the Viz and Connect bots are on the list", ["Viz", "Connect"].every((a) => BOTS.bots.some((b) => b.area === a)));
  check("(I5) no job is owned by two bots", jobKeys.every((k) => BOTS.bots.filter((b) => (b.jobs || []).indexOf(k) >= 0).length <= 1));
  check("(I5) the bots file's every id is a UUID", BOTS.bots.every((b) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(b.id)));

  /* ── (I6) card items and the header ── */
  check("(I6) card items sit under their own key, off the list", Array.isArray(doc.card_items) && doc.card_items.every((c) => c.card && !("id" in c))
    && items.every((x) => !("goal" in x)));
  check("(I6) one card item per card short of 100 percent, each naming what is open", doc.card_items.every((c) => goals[c.card] && c.open.length > 0 && c.lines.some((l) => !l.met))
    && new Set(doc.card_items.map((c) => c.card)).size === doc.card_items.length);
  check("(I6) the Plan card is a roll-up no sweep wakes: its owner reads sweep false", doc.card_items.every((c) => c.card !== "plan" || (c.owner_bot && c.owner_bot.sweep === false)), doc.card_items.map((c) => c.card));
  check("(I6) a held card's item says it is held", doc.card_items.every((c) => !held[c.card] || (c.owner_bot && c.owner_bot.held === true && c.owner_bot.reason)));
  check("(I6) a line not measured yet is never counted as met", doc.card_items.every((c) => c.lines.every((l) => l.value !== F.NOT_MEASURED || !l.met)));
  check("(I6) generated_at is UTC with a Z, and head is the commit given", /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(doc.generated_at) && doc.head === "0123456789abcdef0123456789abcdef01234567");

  /* ── (I7) built on main, never committed by a PR ── */
  const WF = fs.readFileSync(".github/workflows/commons-data-main.yml", "utf8");
  check("(I7) ⭐ the main job runs the builder and stages the file with the Commons data",
    /node scripts\/build_priority_items\.js/.test(WF) && /git add kb\/status\/priority_items\.json/.test(WF) && /npm (ci|install)/.test(WF));
  const GEN = fs.readFileSync("scripts/check_generated.sh", "utf8");
  check("(I7) ⭐ check_generated.sh's guard fails a branch that commits the file", /git diff --cached --name-only "\$mb" -- kb\/status\/commons_data\.json kb\/status\/commons_data_programs kb\/status\/priority_items\.json/.test(GEN));

  /* ── (I8) the actor is COBI ── */
  check("(I8) no prompt, sweep prompt or name renders an internal name", !/\bSky\b/.test(JSON.stringify(doc)));

  /* ── (I9) the size ── */
  const courses = (x) => (x.size ? x.size.courses : null), said = items.map((x) => x.id + " " + courses(x));
  check("(I9) ⭐ every item carries its size, what it was counted from, and who it waits on",
    items.every((x) => (x.size === null || (Number.isInteger(x.size.courses) && x.size.courses >= 0 && !!x.size.by && x.size.items >= x.size.matched)) && ["person", "college", "cobi"].indexOf(x.waits_on) >= 0 && x.parts.length > 0), said);
  check("(I9) ⭐ the list runs most courses first, and a size that is not known comes last", B.orderViolations(items).length === 0 && items.filter((x) => x.size).length > items.length / 2
    && items.every((x, i) => !i || courses(x) == null || (courses(items[i - 1]) != null && courses(items[i - 1]) >= courses(x))), said);
  check("(I9) ⭐ an item needs a person only while its question is open", items.every((x) => (x.waits_on === "person") === (x.list === "sam") && (x.waits_on === "person") === !!x.open_question), items.map((x) => [x.id, x.list, x.waits_on, x.open_question]));
  check("(I9) no item carries the old rank, its pin or its readiness", items.every((x) => !("rank" in x)));
  const hunts = items.find((x) => x.id === "hunts"), HF = J("kb/status/collect_hunts.json"), sources = HF.rows.filter((r) => !r.job).length;   /* a row with a job of its own is not a source (tests/priority_pathways_job.test.js) */
  check("(I9) the hunts job is sized by the courses its colleges still lack, never its row count or more than its rows name",
    !hunts || (hunts.size && hunts.size.by === "sources" && hunts.size.items === sources && hunts.size.courses !== sources && hunts.size.courses <= HF.totals.frees), hunts && [hunts.size, HF.totals.frees]);
  const CD = J("kb/status/commons_data.json"), ownCourses = (name) => CD.live.colleges[String(CD.colleges.find((c) => c.name === name).id)].program_courses.active_courses;
  const named = items.filter((x) => x.size && x.size.by === "colleges" && x.parts.every((p) => p.names && p.names.length));
  check("(I9) ⭐ a college counts as its own courses on programs active in COCI, never an average", named.length > 0 && named.every((x) => [].concat(...x.parts.map((p) => p.names)).reduce((n, c) => n + ownCourses(c), 0) === x.size.courses), named.map((x) => [x.id, x.size.courses]));
  /* The Curate burndown on the committed pairs holds the ratchet too (tests/commons_eta_burndown.test.js holds the rest). */
  const CB = page.M.curation && page.M.curation.burn, cbad = (CB ? CB.days : []).filter((r, i, a) => i && a[i - 1].dateN != null && r.left < a[i - 1].left && r.added === 0 && (r.dateN == null || r.dateN > a[i - 1].dateN));
  check("(I9) ⭐ Curate: no date moves later on a day when left fell and nothing was added (the committed pairs)", CB && CB.days.length > 7 && cbad.length === 0, cbad.map((r) => r.n));

  /* ── (I10) the second mapped remint ── */
  const MAPF = J("kb/status/mapped_remint_readiness.json");
  /* Both gates are given here too, unmet: the live files met the Courses gate on Dec 27, 2026 (526 of 2,650 below the text bar) and the Disciplines gate
     the next day (0 of batch 1's 640 left), and a met gate no longer lifts its job. */
  const STAT = J("kb/status/commons.json");
  Object.assign(STAT.rows.find((r) => r.key === "course").facts.to_confirm, { cards: 213, disciplines: 1, batch1: 28, batch1_of: 640, lifts_to_ready: 200, pending: 0, by_discipline: [{ discipline: "Business", code: "BUSI", cards: 213, batch1: 28, pending: 0, first: "BUSI M1450" }] });
  const over = (ready) => ({ "kb/status/commons.json": STAT, "kb/status/mapped_remint_readiness.json": ready });
  const LIVE = (MAPF.ready_ids || []).slice(0, 210), PINNED = LIVE.concat(["AAAA M1001", "BBBB M1002", "CCCC M1003"]);
  const withPin = Object.assign({}, MAPF, { ready: 636, trigger: 300, trigger_met: true, pool: 2650, needs_text: 584,
    pinned: { on: "2026-12-09", count: 564, ready_not_pinned: 213, pinned_not_ready: 141, ready_not_pinned_ids: PINNED } });
  const pdoc = await B.build({ now: "2026-12-15T00:00:00Z", head: "e".repeat(40), files: over(withPin) });
  const rm = pdoc.items.find((x) => x.id === "remint");
  check("(I10) ⭐ the second mapped remint stands where its courses put it, with no pin and no other name", rm && rm.list === "sam" && rm.waits_on === "person" && rm.name === "Second mapped remint" && rm.size && rm.size.by === "mids" && rm.size.items === PINNED.length && rm.size.courses > 0
    && rm.list_n > 1 && B.orderViolations(pdoc.items).length === 0 && !pdoc.items.some((x) => /Next big move/.test(x.name)), rm && [rm.list_n, rm.name, rm.size]);
  const met = await B.build({ now: "2026-12-15T00:00:00Z", head: "e".repeat(40), files: over(Object.assign({}, withPin, { needs_text: 526 })) }), mm = met.items.find((x) => x.id === "remint");
  check("(I10) ⭐ with the Courses gate met, its label changes and its place does not", rm.order.gate_met === false && mm && mm.order.gate_met === true && mm.list_n === rm.list_n && met.items.map((x) => x.id).join() === pdoc.items.map((x) => x.id).join(), mm && [rm.list_n, mm.list_n]);
  check("(I10) ⭐ its metric names 636 ready against the 300 trigger, 213 off the pinned list and 141 pinned no longer passing, and whose go it waits on",
    rm && /^636 M-IDs ready against the trigger of 300; 213 ready M-IDs are not on the list pinned Dec 9, 2026, and 141 of the 564 pinned no longer pass; the remint runs only when the CPL curator says go$/.test(rm.metric), rm && rm.metric);
  check("(I10) it counts the 213, on the Courses card, with the Courses bot", rm && rm.n === 213 && rm.card === "courses" && rm.owner_bot && rm.owner_bot.area === "Courses");
  const noPin = await B.build({ now: "2026-12-15T00:00:00Z", head: "e".repeat(40), files: over(Object.assign({}, withPin, { pinned: null })) });
  const under = await B.build({ now: "2026-12-15T00:00:00Z", head: "e".repeat(40), files: over(Object.assign({}, withPin, { ready: 290 })) });
  check("(I10) no pinned gap on file, or a trigger not met: no job", !noPin.items.some((x) => x.id === "remint") && !under.items.some((x) => x.id === "remint"));
  check("(I10) the committed readiness builder writes the pinned gap", /doc\["pinned"\] = pinned_gap\(/.test(fs.readFileSync("kb/_mid_mapped_readiness.py", "utf8")));

  /* ── (I11) recheck and Refresh everything ── */
  const mon = F.jobRecheck({ lastN: Date.UTC(2026, 11, 15) / 86400000 }), monOn = F.jobRecheck({ lastN: Date.UTC(2026, 11, 14) / 86400000 });
  check("(I11) ⭐ the default recheck is the first Monday after the data day (Tue Dec 15 to Mon Dec 21; a Monday to the next)",
    mon === "2026-12-21" && monOn === "2026-12-21", mon + " " + monOn);
  check("(I11) no row carries a typed recheck date", !/recheck: "\d{4}-\d{2}-\d{2}"/.test(SRC) && !/JOB_RECHECK = "/.test(SRC));
  check("(I11) Refresh everything runs this same builder, so it carries the sizes",
    /build_priority_items/.test(fs.readFileSync("tests/commons_refresh.test.js", "utf8")) || /build_priority_items/.test(fs.readFileSync(".github/workflows/commons-data-main.yml", "utf8")));

  page.w.close();
  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
