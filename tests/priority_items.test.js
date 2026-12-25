// kb/status/priority_items.json, the Priority List as data (COBIx's note, 2026-12-02), written by
// scripts/build_priority_items.js from the page's own code on main.
//
// WHAT THIS GUARDS (each a way a bot would work from a list that is not the page's):
//   (I1) ⭐ the file's items are the page's Priority List: the same ids, in the same order, with the same pillars, as
//        the rows the page draws and as jobItems returns over the same files; Sam's numbered list first (list "sam",
//        list_n 1..M), then the rows under "COBI is working on" (list "cobi", list_n null; Clarity, 2026-12-07);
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
//   (I9) ⭐ the order is the rank, recomputed on every build (COBIx's audit, Dec 15; S812): each item carries what it frees
//        times its readiness, each list runs highest first after a pinned milestone, and each row says why it sits there;
//   (I10) ⭐ a milestone met and not acted on is pinned first: the mapped remint at 636 ready against the 300 trigger, with
//        213 ready M-IDs off the list pinned Dec 9, leads Sam's list as the Next big move; no pinned gap, no pin;
//   (I11) no recheck date is typed: an item with no computed recheck takes the first Monday after the data day, and
//        Refresh everything (the same builder) carries the rank.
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
  const F = page.F, d = page.w.document;
  const rows = Array.from(d.querySelectorAll("#cmf-jobs-list > li"));
  const items = doc.items;

  /* ── (I1) the page's list ── */
  check("(I1) the file holds items", items.length > 3, items.length);
  const sam = items.filter((x) => x.list === "sam"), cobiRows = Array.from(d.querySelectorAll("#cmf-cobi-list > li"));
  check("(I1) ⭐ Sam's items, in the same order, are the numbered rows the page draws",
    sam.map((x) => x.id).join() === rows.map((li) => li.getAttribute("data-job")).join(), sam.map((x) => x.id).join() + " | " + rows.map((li) => li.getAttribute("data-job")).join());
  check("(I1) ⭐ the cobi items are the rows under COBI is working on, after Sam's",
    items.filter((x) => x.list === "cobi").map((x) => x.id).join() === cobiRows.map((li) => li.getAttribute("data-job")).join()
      && items.map((x) => x.list).join().indexOf("cobi,sam") < 0, items.map((x) => x.list + ":" + x.id).join());
  check("(I1) list_n numbers Sam's list only", sam.every((x, i) => x.list_n === i + 1) && items.every((x) => x.list === "sam" || x.list_n === null));
  check("(I1) ⭐ the same pillar on each, as the page draws it", sam.every((x, i) => rows[i] && rows[i].getAttribute("data-pillar") === x.pillar));
  const all = F.jobItems(page.M, F.needsModel(page.M), page.M._opts || {}), split = F.droplist.splitJobs(all), raw = split.sam.concat(split.cobi);
  check("(I1) ⭐ the same ids, order and pillars as jobItems over the same files",
    JSON.stringify(raw.map((it) => [it.key, it.pillar])) === JSON.stringify(items.map((x) => [x.id, x.pillar])));
  check("(I1) each item's pillars are jobStates' output", raw.every((it, i) => JSON.stringify(F.jobStates(it)) === JSON.stringify(items[i].pillars)));
  check("(I1) each item's metric, count, owner and recheck are the page's", raw.every((it, i) => it.metric === items[i].metric && it.n === items[i].n && it.owner === items[i].owner && it.recheck === items[i].recheck));
  check("(I1) each item's prompt is the page's jobNote (job N of Sam's list; a sweep note under COBI is working on)",
    raw.every((it, i) => (it.cobi ? F.jobNote(it) : F.jobNote(it, i + 1, split.sam.length)) === items[i].prompt));
  const FIELDS = ["id", "name", "pillar", "card", "metric", "n", "list", "list_n", "rank", "order", "to", "owner", "recheck", "pillars", "needs_sam", "sam_acted", "prompt", "sweep_prompt", "owner_bot", "state_hash", "live_overlay"];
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
  check("(I3) ⭐ a ruling item under COBI is working on is awaiting false and on the cobi list",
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
  const swc = B.sweepPrompt(Object.assign({}, base, { pillar: "Collect", needs_sam: { ruling: true, awaiting: false, why: "w" }, pillars: { Collect: "COBI is working on it", Curate: "waits on Collect", Connect: "waits on Collect" } }), null, 13);
  check("(I3) ⭐ a ruling item with nothing awaiting Sam gets a sweep, unnumbered, under COBI is working on",
    typeof swc === "string" && /sweep: on CPL Commons \(\w+\), under COBI is working on: /.test(swc) && !/job \S+ of/.test(swc), swc);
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

  /* ── (I9) the rank ── */
  check("(I9) ⭐ every item carries its rank: unit, what it frees, course equivalents, readiness and score",
    items.every((x) => x.rank && "unit" in x.rank && typeof x.rank.n === "number" && typeof x.rank.courses === "number"
      && [1, 0.5, 0.2].indexOf(x.rank.ready) >= 0 && Math.abs(x.rank.score - x.rank.courses * x.rank.ready) <= 1),
    items.map((x) => x.id + ":" + JSON.stringify(x.rank)));
  /* Since Dec 16 (Sam's order of operations) the rank orders each group of the order: the same tier and stage. */
  const grp = (x) => x.order.tier + ":" + x.order.stage;
  const ordered = (L) => L.every((x, i) => i === 0 || grp(L[i - 1]) !== grp(x) || L[i - 1].rank.pin || L[i - 1].rank.score >= x.rank.score);
  check("(I9) ⭐ Sam's list runs highest score first inside each group of the order, after any pin", ordered(sam), sam.map((x) => x.id + " " + x.rank.score));
  check("(I9) ⭐ COBI's list runs highest score first inside each group of the order", ordered(items.filter((x) => x.list === "cobi")), items.filter((x) => x.list === "cobi").map((x) => x.id + " " + x.rank.score));
  check("(I9) readiness reads the list: a ruling on Sam's list 1 (an outside hand 0.2), COBI's list 0.5",
    items.every((x) => x.list === "cobi" ? x.rank.ready === 0.5 : x.rank.ready === (/^(terms|signin)$/.test(x.id) ? 0.2 : 1)), items.map((x) => x.id + ":" + x.list + ":" + x.rank.ready));
  const hunts = items.find((x) => x.id === "hunts");
  check("(I9) the hunts job ranks by the courses its rows free, not its row count",
    !hunts || (hunts.rank.unit === "course" && hunts.rank.n === J("kb/status/collect_hunts.json").totals.frees), hunts && hunts.rank);
  check("(I9) ⭐ each row says what ranked it, in its own line beside owner and recheck",
    rows.every((li, i) => { const r = li.querySelector(".cmf-job-r"); return r && /^(Next big move\. )?(Stage \d, [^:]+: [^.]+\. |Long-term: it never holds a stage\. )?Ranked by what it frees: .+; (a ruling a curator can make now|COBI is on it|COBI can act on it now|waits on an outside hand)\.$/.test(r.textContent)
      && r.getAttribute("data-score") === String(sam[i].rank.score); }), rows.map((li) => (li.querySelector(".cmf-job-r") || {}).textContent));
  /* S813 (#4834's follow-up): the readiness words agree with the owner line. A job owned by COBI (foldstale, on Sam's
     list with no x) never reads as a curator's ruling, on the drawn rows or in the committed priority file. */
  const CURATOR_OWNS = /^(CPL curator|Sam)\b/, RULING = /a ruling a curator can make now/;
  const rowBad = rows.filter((li, i) => sam[i] && !CURATOR_OWNS.test(String(sam[i].owner || "")) && RULING.test((li.querySelector(".cmf-job-r") || {}).textContent || ""));
  check("(I9) ⭐ a job the curator does not own never reads as a curator's ruling on its rank line (the drawn rows)",
    rows.length > 0 && rowBad.length === 0, rowBad.map((li) => li.getAttribute("data-job")));
  const COMMITTED = J("kb/status/priority_items.json").items || [];
  const fileBad = COMMITTED.filter((x) => x.rank && !CURATOR_OWNS.test(String(x.owner || "")) && (typeof F.rankWho !== "function" || RULING.test(F.rankWho(x))));
  check("(I9) ⭐ every job in the committed priority file: its readiness words agree with its owner",
    COMMITTED.length > 3 && fileBad.length === 0, fileBad.map((x) => x.id + ":" + x.owner));
  const wts = F.jobItems(page.M, F.needsModel(page.M), page.M._opts || {}).filter((it) => it.rank.unit === "college")[0];
  check("(I9) a college counts the course on a program active in COCIs per college", !wts || Math.abs(wts.rank.weight - page.M.courses.active / page.M.allColleges) < 0.01, wts && wts.rank);
  /* The Curate burndown on the committed pairs holds the ratchet too (tests/commons_eta_burndown.test.js holds the rest). */
  const CB = page.M.curation && page.M.curation.burn, cbad = (CB ? CB.days : []).filter((r, i, a) => i && a[i - 1].dateN != null && r.left < a[i - 1].left && r.added === 0 && (r.dateN == null || r.dateN > a[i - 1].dateN));
  check("(I9) ⭐ Curate: no date moves later on a day when left fell and nothing was added (the committed pairs)", CB && CB.days.length > 7 && cbad.length === 0, cbad.map((r) => r.n));

  /* ── (I10) the Next big move ── */
  const MAPF = J("kb/status/mapped_remint_readiness.json");
  const withPin = Object.assign({}, MAPF, { ready: 636, trigger: 300, trigger_met: true,
    pinned: { on: "2026-12-09", count: 564, ready_not_pinned: 213, pinned_not_ready: 141, ready_not_pinned_ids: ["AAAA M1001", "BBBB M1002", "CCCC M1003"] } });
  const pdoc = await B.build({ now: "2026-12-15T00:00:00Z", head: "e".repeat(40), files: { "kb/status/mapped_remint_readiness.json": withPin } });
  /* Since Dec 16 the remint follows Disciplines to confirm, whose gate sits upstream of it (Sam's order of operations). */
  const rm = pdoc.items.find((x) => x.id === "remint"), cf = pdoc.items.find((x) => x.id === "confirm");
  check("(I10) ⭐ the mapped remint is pinned as the Next big move, behind only the disciplines its stage waits on",
    rm && rm.id === "remint" && rm.list === "sam" && rm.list_n === (cf && cf.list === "sam" ? 2 : 1) && (!cf || cf.list_n === 1) && rm.rank.pin === true && /^Next big move/.test(rm.name), pdoc.items.slice(0, 3).map((x) => x.id));
  check("(I10) ⭐ its metric names 636 ready against the 300 trigger, 213 off the pinned list and 141 pinned no longer passing",
    rm && /^636 M-IDs ready against the trigger of 300; 213 ready M-IDs are not on the list pinned Dec 9, 2026, and 141 of the 564 pinned no longer pass$/.test(rm.metric), rm && rm.metric);
  check("(I10) it counts the 213, on the Courses card, with the Courses bot", rm && rm.n === 213 && rm.card === "courses" && rm.owner_bot && rm.owner_bot.area === "Courses");
  const noPin = await B.build({ now: "2026-12-15T00:00:00Z", head: "e".repeat(40), files: { "kb/status/mapped_remint_readiness.json": Object.assign({}, withPin, { pinned: null }) } });
  const under = await B.build({ now: "2026-12-15T00:00:00Z", head: "e".repeat(40), files: { "kb/status/mapped_remint_readiness.json": Object.assign({}, withPin, { ready: 290 }) } });
  check("(I10) no pinned gap on file, or a trigger not met: no pin", !noPin.items.some((x) => x.id === "remint") && !under.items.some((x) => x.id === "remint"));
  check("(I10) the committed readiness builder writes the pinned gap", /doc\["pinned"\] = pinned_gap\(/.test(fs.readFileSync("kb/_mid_mapped_readiness.py", "utf8")));

  /* ── (I11) recheck and Refresh everything ── */
  const mon = F.jobRecheck({ lastN: Date.UTC(2026, 11, 15) / 86400000 }), monOn = F.jobRecheck({ lastN: Date.UTC(2026, 11, 14) / 86400000 });
  check("(I11) ⭐ the default recheck is the first Monday after the data day (Tue Dec 15 to Mon Dec 21; a Monday to the next)",
    mon === "2026-12-21" && monOn === "2026-12-21", mon + " " + monOn);
  check("(I11) no row carries a typed recheck date", !/recheck: "\d{4}-\d{2}-\d{2}"/.test(SRC) && !/JOB_RECHECK = "/.test(SRC));
  check("(I11) Refresh everything runs this same builder, so it carries the rank",
    /build_priority_items/.test(fs.readFileSync("tests/commons_refresh.test.js", "utf8")) || /build_priority_items/.test(fs.readFileSync(".github/workflows/commons-data-main.yml", "utf8")));

  page.w.close();
  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
