// Every clickable path in College Collections (CC) leads to a live COBI view (Sam, 2026-12-25; the brief's step D and
// checks 28 and 32: docs/plans/college_collections_brief.md).
//
// WHAT THIS GUARDS, on a map rebuilt here from the code and the committed files (scripts/cc_link_map.js):
//   (C) the map can tell: an old view, a dead tab, a list, a filter, a job or a bot that does not exist, and a redirect
//       each read as what they are, so a zero below means something;
//   (L) CC itself holds zero old and zero dead addresses, and the walk really opened every list, every job and the desk;
//   (A) nothing in AI Assist, its prompts or a card's numbers names one of the six old places (check 28);
//   (H) every old address in the brief's step 17 has a home, and that home is live in CC (check 32, before the router moves);
//   (R) the rest of COBI names no more old addresses than the committed map does: the count only falls.
// Run from repo root: node tests/cc_link_map.test.js
const fs = require("fs");
const M = require("../scripts/cc_link_map.js");
const A = require("../commons_addresses.js");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const json = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const names = (t) => t.map((x) => x.to + " (" + (x.from || Object.keys(x.files)).join(", ") + ")").join("\n     ");

(async function () {
  /* One page for the controls; the map builds its own. */
  const P = M.page(process.cwd(), "all"); M.go(P, "#commons/lists"); await M.settle(60);
  const cls = M.classer(process.cwd(), P), is = async (to, want) => { const c = await cls(to); check("(C) " + to + " reads as " + want, c.cls === want, JSON.stringify(c)); return c; };
  for (const [to, want] of [["#coci-lookup/list/seedless", "redirect"], ["#commons/jobs/misfile", "redirect"], ["#commons/lists/job/misfile", "live_cc"], ["#commons/lists/procedures", "live_cc"], ["#commons/lists/procedures/database", "redirect"], ["#commons/lists/assist", "live_cc"], ["#unified-courses", "redirect"], ["#coci-lookup/gather?w=adapt", "redirect"], ["#coci-lookup/courses/common", "redirect"], ["#coci-lookup/list/units", "live_cobi"], ["#commons/subjects/held", "redirect"], ["#commons/subjects/statewide", "redirect"], ["#commons/subjects/cerritos/MATH", "redirect"], ["#commons/subjects/east_los_angeles/A%20S%20L", "redirect"], ["#commons/lists/local_codes/at/cerritos/NOSUCH", "dead"], ["#commons/card/courses", "redirect"], ["#commons/ase", "redirect"], ["#collect/hunts", "redirect"], ["#cr-reference/open", "redirect"],
    ["#no-such-tab/view", "dead"], ["#commons/lists/no-such-list", "dead"], ["#commons/lists/crs/no-such-filter", "dead"], ["#commons/lists/courses/job/no-such-job", "dead"], ["#commons/lists/exhibits/job/misfile", "dead"],
    ["grokbot://app/v1/agent?id=00000000-0000-0000-0000-000000000000", "dead"], ["library/no-such-page.html", "dead"], ["#commons/lists/courses", "live_cc"], ["#commons/lists/crs/todo", "live_cc"],
    ["#program-requirements", "live_cobi"], ["prototype/skyview.html#outline/M1001", "live_cobi"] /* SkyView stays (Sam, 2026-12-25) */, ["#exhibit-adoption", "live_cobi"], ["#commons", "live_cc"], ["#commons/bar/outlines", "live_cc"], ["#commons/bar/no-such-tab", "dead"], ["https://www.example.org/", "outside"]]) await is(to, want);

  /* (H) the brief's step 17, each at the home its router will send it to. */
  const homes = { "#commons/jobs": "", "#commons/jobs/confirm": "job/confirm", "#commons/jobs/misfile": "job/misfile", "#coci-lookup/list/seedless": "courses/job/confirm", "#coci-lookup/list/doubt": "courses/job/doubt",
    "#coci-lookup/courses": "courses", "#exhibits/list/nosubj": "exhibits/job/nosubj", "#commons/subjects/held": "subjects/job/codes", "#commons/subjects/statewide": "subjects/job/codes",
    "#commons/lists/procedures/database": "slides/schema" };
  const open = json("kb/status/priority_items.json").items.map((i) => i.id);
  for (const from of Object.keys(homes)) {
    const to = A.home(from), job = (/\/job\/([a-z-]+)$/.exec(to) || [])[1];
    check("(H) " + from + " has its home in CC", to.indexOf("#commons/lists") === 0 && to.slice(-homes[from].length || undefined) === (homes[from] || to), to);
    if (!job || open.indexOf(job) >= 0) { const c = await cls(to); check("(H) " + from + ": its home is live", c.cls === "live_cc", to + " " + JSON.stringify(c)); }
  }
  Object.keys(A.CARDS).forEach((k) => check("(H) #commons/card/" + k + " opens a list", P.w.CPL_CANONICAL_LISTS.LISTS.indexOf(A.CARDS[k]) >= 0, A.CARDS[k]));
  const lists = Array.from(P.w.CPL_CANONICAL_LISTS.LISTS);
  /* Each open job's own address, as the job table gives it: a job file built before a job took another name still opens it. */
  const homeOf = {}; open.forEach((id) => { homeOf[id] = P.w.CPL_COMMONS_JOBS.address(id); });
  P.w.close();

  const map = await M.build({ root: process.cwd() }), t = map.cc.targets, kept = json(M.OUT);
  const bad = t.filter((x) => /^(parity_pending|old|dead)$/.test(x.class));
  check("(L) CC holds no old, no waiting and no dead address", !bad.length && !map.cc.addresses.old && !map.cc.addresses.dead, names(bad));
  check("(L) the committed map says the same", !kept.cc.addresses.old && !kept.cc.addresses.dead && !kept.cc.targets.some((x) => /^(parity_pending|old|dead)$/.test(x.class)));
  check("(L) the walk opened every list, by its own address", lists.every((l) => t.some((x) => x.to === "#commons/lists/" + l)), lists.filter((l) => !t.some((x) => x.to === "#commons/lists/" + l)).join(" "));
  const jobless = open.filter((id) => !/^#commons\/lists\/[a-z_]+\/job\/[a-z0-9-]+$/.test(homeOf[id]) || !t.some((x) => x.to === homeOf[id] && x.from.indexOf("AI Assist") >= 0) || !t.some((x) => x.to === "https://cpl-initiative.github.io/cpl-project-tracker/" + homeOf[id]));
  check("(L) every open job is linked from AI Assist, and its prompt names its filtered list", !jobless.length, jobless.join(" "));
  check("(L) the walk opened the desk, its prompts, the cards' numbers and rows", map.cc.states_opened > 80 && ["AI Assist", "a prompt", "a card's numbers"].every((w) => t.some((x) => x.from.indexOf(w) >= 0)), map.cc.states_opened);
  /* (B) Sam, 2026-12-25: "include a buttons to open the correct bot so I can paste prompt and work". */
  const bots = t.filter((x) => /^grokbot:/.test(x.to)), rounds = map.cc.rounds_opened;
  check("(B) ⭐ every Copy prompt has its bot beside it; only the desk on every list at once has no one owner", map.cc.copy_prompt_without_bot.join() === "AI Assist, all lists", map.cc.copy_prompt_without_bot.join(" | "));
  check("(B) ⭐ every bot CC opens is in the registry, each area that owns a list among them", bots.length >= 7 && bots.every((x) => x.class === "live_cobi"), bots.length + " " + names(bots.filter((x) => x.class !== "live_cobi")));
  check("(B) the walk opened a list's round, where Sam met it", rounds > 0, rounds);
  const SIX = /#(coci-lookup|exhibits\/list|commons\/(subjects|jobs|card)|collect)(\/|$)/, six = t.filter((x) => SIX.test(x.to));
  check("(A) nothing in AI Assist, a prompt or a card's numbers names an old place", !six.length, names(six));

  const was = kept.cobi.mentions, now = map.cobi.mentions;
  const left = (m) => m.old + m.parity_pending;
  check("(R) the rest of COBI names no more old addresses than before", left(now) <= left(was), left(now) + " now, " + left(was) + " in " + M.OUT + ". A new link goes to the address commons_addresses.js gives; after a fall, run node scripts/cc_link_map.js.");
  check("(R) each old address left waits for a step or a retirement item, and the map says which", !now.old && [kept, map].every((m) => m.cobi.targets.every((x) => x.class !== "parity_pending" || /^(retirement item|step) \d+/.test(x.waits))), now.old + " old");
  check("(R) the rest of COBI names no dead address", !now.dead, names(map.cobi.targets.filter((x) => x.class === "dead")));
  check("(R) the scan read the published code", map.cobi.files_read > 100 && now.live_cobi > 100, map.cobi.files_read + " files");

  let pass = 0;
  results.forEach(([n, ok, why]) => { if (!ok) console.log("FAIL " + n + (why == null || why === "" ? "" : "\n     " + why)); else pass++; });
  console.log(pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
