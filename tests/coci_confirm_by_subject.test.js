// Disciplines to confirm: the Courses List's confirm by common subject (Sam, 2026-12-16: "add a confirm-by-discipline
// action there, like the Nov 9-10 seed confirms, writing a human receipt per card so the rescore credits it in full").
//
// WHAT THIS GUARDS:
//   (1) #coci-lookup/list/seedless says how many cards wait under how many common subjects, names the cards the
//       reference no longer holds, and carries one control; the bar is closed until it is pressed.
//   (2) ⭐ the bar ranks batch 1 first: a common subject with a batch-1 card leads one with more cards.
//   (3) ⭐ a person sees which cards and how many before confirming: the picked common subject lists every card with
//       its state, and the filled button names the count.
//   (4) ⭐ a confirm writes ONE receipt per card: a kb_curation discipline row with the card's own common subject, the
//       reviewer's sign-in and one stamp, inserted with resolution=ignore-duplicates on (course_id, field).
//   (5) ⭐ a person-settled card is skipped: one the page read as saved, one a person ruled on, and one saved between
//       the page's read and the press (the fresh read at the press).
//   (6) ⭐ a card under a pending subject ruling is skipped, and with the rulings unread no confirm is offered.
//   (7) Take this confirm back removes exactly the rows the press added.
//   (8) every view has an address: the bar and its picked common subject open from the address and report it.
//   (9) signed out, no confirm is offered; plain words, tokens only, American spelling, no internal names.
// Run from repo root: `npm test` (or `node tests/coci_confirm_by_subject.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond]); if (!cond && why !== undefined) console.log("     " + name + ": " + why); }
function txt(el) { return (el && el.textContent || "").trim().replace(/\s+/g, " "); }
const SRC = fs.readFileSync("coci_lookup.js", "utf8");
const LIST_SRC = fs.readFileSync("commons_list.js", "utf8");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// rows: [collegeIdx, ctrl, subj, num, title, units, credit, top, cid, ccn, mid]
const LOOKUP = { _built_at: "2026-12-16", colleges: ["American River College", "Rio Hondo College"], rows: [
  [0, "K1", "KINE", "100", "Yoga", 1, "C", "0835.00", "", "", ""], [1, "K2", "PE", "101", "Yoga I", 1, "C", "0835.00", "", "", ""],
  [0, "K3", "KIN", "110", "Pilates", 1, "C", "0835.00", "", "", ""], [1, "K4", "KINE", "111", "Pilates I", 1, "C", "0835.00", "", "", ""],
  [0, "K5", "KINE", "120", "Swimming", 1, "C", "0835.00", "", "", ""], [1, "K6", "KINE", "130", "Tennis", 1, "C", "0835.00", "", "", ""],
  [0, "K7", "KINE", "140", "Golf", 1, "C", "0835.00", "", "", ""],
  [0, "W1", "WELD", "110", "Welding I", 3, "C", "0956.50", "", "", ""], [1, "W2", "WELD", "111", "Welding II", 3, "C", "0956.50", "", "", ""],
  [0, "W3", "WELD", "112", "Pipe Welding", 3, "C", "0956.50", "", "", ""], [1, "W4", "WELD", "113", "TIG", 3, "C", "0956.50", "", "", ""],
  [0, "W5", "WELD", "114", "MIG", 3, "C", "0956.50", "", "", ""]
] };
const MEMBERS = { generated_at: "2026-12-16 03:02", colleges: LOOKUP.colleges, members: {
  "KINE M1001": [{ c: 0, cn: "K1" }, { c: 1, cn: "K2" }], "KINE M1002": [{ c: 0, cn: "K3" }, { c: 1, cn: "K4" }], "KINE M1003": [{ c: 0, cn: "K5" }],
  "KINE M1004": [{ c: 1, cn: "K6" }], "KINE M1005": [{ c: 0, cn: "K7" }],
  "WELD M1109": [{ c: 0, cn: "W1" }], "WELD M1110": [{ c: 1, cn: "W2" }], "WELD M1111": [{ c: 0, cn: "W3" }], "WELD M1112": [{ c: 1, cn: "W4" }], "WELD M1113": [{ c: 0, cn: "W5" }] } };
const TAG = ["seed_untouched_discipline"];
const AUDIT = { rows: ["KINE M1001", "KINE M1002", "KINE M1003", "KINE M1004", "KINE M1005", "WELD M1109", "WELD M1110", "WELD M1111", "WELD M1112", "WELD M1113", "BUSI M2000"]
  .map((id, i) => ({ id: id, k: "C", fts: 0.7 + i / 100, tags: TAG })).concat([{ id: "KINE M1900", k: "C", fts: 0.5, tags: TAG, nc: 1 }, { id: "WELD M1900", k: "C", fts: 0.9, tags: [] }]) };
const UC = { generated_at: "2026-12-16", mq_disciplines: ["Kinesiology", "Welding"], rows: Object.keys(MEMBERS.members).map((id) => ({ kind: "Course", id: id, title: "Card " + id,
  disc: /^KINE/.test(id) ? "Kinesiology" : "Welding", id_system: "M-ID", locked: false, flags: {}, reviewed_by: null, reviewed_at: "" })) };
const PENDING = [{ local_code: "KIN", common_code: "KINE", common_subject: "Kinesiology", asked_on: "2026-12-16", settled: null, cards: 1, to_confirm: 1, remint_held: null },
  { local_code: "WELD", common_code: "WELD", common_subject: "Welding", asked_on: "2026-12-01", settled: { discipline: "Welding", at: "2026-12-02" }, cards: 5, to_confirm: 5, remint_held: null }];
const STATUS = { rows: [{ key: "course", facts: { to_confirm: { cards: 11, pending_rulings: PENDING, batch1_ids: ["KINE M1004"] } } }] };
const SESS = { email: "curator@example.org", access_token: "tok-1", refresh_token: "r" };

function tab(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="main-container"><div id="coci-lookup-root">Loading…</div></div></body></html>',
    { url: "https://example.org/" + (opts.hash || "#coci-lookup/list/seedless"), runScripts: "dangerously" });
  const w = dom.window, writes = [], reads = [];
  /* The live table: one person's earlier save, and a ruling a person made in Common subject in doubt. */
  const db = [{ course_id: "KINE M1003", field: "discipline", value: "Kinesiology", reviewer_email: "other@example.org", reviewed_at: "2026-11-09T15:00:00+00:00" },
    { course_id: "_CCR_PROCEDURE_REQUEST::2026-12-01T00:00:00Z-KINE_M1005", field: "ccr_procedure_request", reviewer_email: "other@example.org", reviewed_at: "2026-12-01T00:00:00+00:00",
      value: JSON.stringify({ mid: "KINE M1005", ruling: "unsure", words: "not sure" }) }];
  const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
  const no = (s) => Promise.resolve({ ok: false, status: s, json: () => Promise.resolve({}) });
  w.CPL_COCI_LOOKUP = JSON.parse(JSON.stringify(LOOKUP));
  w.fetch = function (url, o) {
    url = String(url); o = o || {};
    if (/row_audit\/latest\.json/.test(url)) return ok(AUDIT);
    if (/csr_out\/latest\.json/.test(url)) return ok({ _mid_codes: { strays: [] }, findings: [] });
    if (/ccr_doubt\.json/.test(url)) return ok({ cards: [], settled: [], discipline: "Kinesiology" });
    if (/ccr_procedures\.json/.test(url)) return ok({ requests: [] });
    if (/discipline_canonical_subj4\.json/.test(url)) return ok({ disciplines: { Kinesiology: { canonical_subj4: "KINE" }, Welding: { canonical_subj4: "WELD" } } });
    if (/kb\/status\/commons\.json/.test(url)) return opts.noStatus ? ok({ rows: [{ key: "course", facts: {} }] }) : ok(STATUS);
    if (!/\/rest\/v1\/kb_curation/.test(url)) return ok([]);
    const q = new URL(url).searchParams, method = o.method || "GET";
    const inIds = (q.get("course_id") || "").replace(/^in\.\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, "")).filter(Boolean);
    const fieldEq = (q.get("field") || "").replace(/^eq\./, "");
    if (method === "GET") {
      reads.push({ url: url, auth: (o.headers || {}).Authorization, range: (o.headers || {}).Range });
      let rows = db.filter((r) => !fieldEq || /^in\./.test(q.get("field") || "") || r.field === fieldEq);
      if (/^in\./.test(q.get("course_id") || "")) rows = rows.filter((r) => inIds.indexOf(r.course_id) >= 0);
      else if (/^like\./.test(q.get("course_id") || "")) rows = rows.filter((r) => r.course_id.indexOf("_CCR_PROCEDURE_REQUEST::") === 0);
      else if (/^eq\./.test(q.get("course_id") || "")) rows = rows.filter((r) => r.course_id === q.get("course_id").slice(3));
      return ok(rows.map((r) => ({ course_id: r.course_id, field: r.field, value: r.value, reviewed_at: r.reviewed_at })));
    }
    const body = o.body ? JSON.parse(o.body) : null;
    writes.push({ method: method, url: url, headers: o.headers || {}, body: body });
    if (opts.denyWrite) return no(403);
    if (method === "POST") {
      const landed = [];
      (Array.isArray(body) ? body : [body]).forEach((r) => { if (!db.some((x) => x.course_id === r.course_id && x.field === r.field)) { db.push(r); landed.push(r); } });
      return ok(landed);
    }
    if (method === "DELETE") {
      const gone = [];
      for (let i = db.length - 1; i >= 0; i--) {
        const r = db[i];
        if (r.field === fieldEq && inIds.indexOf(r.course_id) >= 0 && "eq." + r.value === q.get("value") && "eq." + r.reviewer_email === q.get("reviewer_email")
          && r.reviewed_at >= (q.get("reviewed_at") || "").replace(/^gte\./, "")) { gone.push(r); db.splice(i, 1); }
      }
      return ok(gone);
    }
    return no(405);
  };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = LIST_SRC; w.document.body.appendChild(e); }
    if (s === "unified_courses_members.js") w.CPL_UC_MEMBERS = JSON.parse(JSON.stringify(MEMBERS));
    if (s === "unified_courses_data.js") w.CPL_UNIFIED_COURSES = JSON.parse(JSON.stringify(UC));
    setTimeout(cb, 0);
  } };
  const sess = opts.signedOut ? null : SESS;
  let address = null;
  w.CPL_SESSION = { get: () => sess, isFresh: () => !!sess, ensureFresh: () => Promise.resolve(sess), viewAddress: (t, fn) => { address = fn; } };
  const e = w.document.createElement("script"); e.textContent = SRC; w.document.body.appendChild(e);
  w.CPL_COCI_LOOKUP_TAB.activate();
  return { w, d: w.document, writes, reads, db, address: () => address && address() };
}
const bar = (t) => t.d.getElementById("cplcoci-confirm-bar");
const subjects = (t) => Array.from(bar(t).querySelectorAll(".ccl-confirm-table")[0].querySelectorAll("tbody tr")).map((tr) => tr.getAttribute("data-subject"));
const pick = async (t, d) => { Array.from(bar(t).querySelectorAll(".ccl-confirm-pick")).find((b) => b.closest("tr").getAttribute("data-subject") === d).click(); await sleep(20); };
const go = (t) => bar(t) && bar(t).querySelector(".ccl-confirm-go");
const cards = (t) => Array.from(bar(t).querySelectorAll(".ccl-confirm-cards tbody tr")).map((tr) => tr.getAttribute("data-card") + ":" + tr.getAttribute("data-state"));

(async () => {
  const t = tab();
  await sleep(80);
  const note = t.d.querySelector(".ccl-confirm-note");
  check("(1) ⭐ the job says how many cards wait under how many common subjects", note && note.getAttribute("data-confirm-cards") === "11" && note.getAttribute("data-confirm-subjects") === "2"
    && /Disciplines to confirm: these 11 common courses carry a common subject no seed, check or person has confirmed, under 2 common subjects\./.test(txt(note)), txt(note));
  check("(1) batch 1 and the pending ruling are named, the ruling labeled local subject to common subject", /1 is in batch 1 of the content remint, listed first\./.test(txt(note))
    && /1 waits on a pending subject ruling \(local subject KIN to common subject KINE Kinesiology\)/.test(txt(note)), txt(note));
  check("(1) nothing drops silently: the card the reference no longer holds is counted and said", /1 more is not in today's reference/.test(txt(note)), txt(note));
  check("(1) the bar is closed until its control is pressed", !bar(t) && !!t.d.querySelector(".ccl-confirm-open") && t.address() === "coci-lookup/list/seedless", t.address());
  check("a card a flag keeps out of the counts is not counted", !/12 common courses/.test(txt(note)));

  t.d.querySelector(".ccl-confirm-open").click(); await sleep(40);
  check("(8) ⭐ the control opens the bar under the List, at its own address", !!bar(t) && t.w.location.hash === "#coci-lookup/list/seedless/confirm" && t.address() === "coci-lookup/list/seedless/confirm"
    && bar(t).previousElementSibling && bar(t).previousElementSibling.id === "cplcoci-list-mount" && t.d.activeElement === t.d.getElementById("ccl-confirm-h"), t.w.location.hash);
  check("(2) ⭐ batch 1 ranks first: Kinesiology (5 cards, 1 in batch 1) leads Welding (5 cards, none), and the card in batch 1 leads its list", subjects(t).join("|") === "Kinesiology|Welding", subjects(t).join("|"));
  check("the common subject shows its code and title together", /^KINE Kinesiology$/.test(txt(bar(t).querySelector(".ccl-confirm-pick"))), txt(bar(t).querySelector(".ccl-confirm-pick")));
  check("(3) no confirm is offered before a common subject is picked", !go(t));

  await pick(t, "Kinesiology");
  check("(8) the picked common subject is in the address", t.w.location.hash === "#coci-lookup/list/seedless/confirm/Kinesiology" && t.address() === "coci-lookup/list/seedless/confirm/Kinesiology", t.w.location.hash);
  check("(3) ⭐ every card is listed with its state before the confirm", cards(t).join("|") === "KINE M1004:confirm|KINE M1001:confirm|KINE M1002:pending|KINE M1003:saved|KINE M1005:saved", cards(t).join("|"));
  check("(3) ⭐ the filled button names the common subject and the count", go(t) && txt(go(t)) === "Confirm KINE Kinesiology for these 2 cards", txt(go(t)));
  const sum = bar(t).querySelector("[data-confirm-now]");
  check("(3) the summary counts each state and says why a card waits", sum.getAttribute("data-confirm-now") === "2" && sum.getAttribute("data-confirm-pending") === "1" && sum.getAttribute("data-confirm-saved") === "2"
    && /1 waits on a pending subject ruling and is left out \(1 under local subject KIN\)/.test(txt(sum)) && /2 already hold a person's save or ruling and stay as saved/.test(txt(sum)), txt(sum));
  check("each card carries its score as a number of 100", /7[0-9] of 100|confidence 7[0-9] of 100/.test(bar(t).querySelector('.ccl-confirm-cards tr[data-card="KINE M1001"]').innerHTML + txt(bar(t).querySelector('.ccl-confirm-cards tr[data-card="KINE M1001"]'))));
  check("nothing is written before the press", t.writes.length === 0);

  go(t).click(); await sleep(60);
  const post = t.writes.filter((x) => x.method === "POST");
  const rows = post.length ? post[0].body : [];
  check("(4) ⭐ one press, one insert, one receipt a card", post.length === 1 && rows.length === 2 && rows.map((r) => r.course_id).sort().join("|") === "KINE M1001|KINE M1004", JSON.stringify(rows));
  check("(4) ⭐ each receipt is the List's discipline row: the card's own common subject, the reviewer's sign-in, one stamp",
    rows.every((r) => Object.keys(r).sort().join(",") === "course_id,field,reviewed_at,reviewer_email,value" && r.field === "discipline" && r.value === "Kinesiology" && r.reviewer_email === SESS.email
      && r.reviewed_at === rows[0].reviewed_at && /^\d{4}-\d\d-\d\dT/.test(r.reviewed_at)), JSON.stringify(rows));
  check("(4) ⭐ the insert never replaces a row: ignore-duplicates on (course_id, field), with the reviewer's token", post.length === 1 && /\/kb_curation\?on_conflict=course_id,field$/.test(post[0].url)
    && /resolution=ignore-duplicates/.test(post[0].headers.Prefer) && /return=representation/.test(post[0].headers.Prefer) && post[0].headers.Authorization === "Bearer tok-1");
  check("(5) ⭐ a person-settled card is skipped: the earlier save and the ruled card are in no write", !rows.some((r) => r.course_id === "KINE M1003" || r.course_id === "KINE M1005")
    && t.db.find((r) => r.course_id === "KINE M1003").reviewer_email === "other@example.org");
  check("(6) ⭐ the card under a pending subject ruling is skipped", !rows.some((r) => r.course_id === "KINE M1002") && !t.db.some((r) => r.course_id === "KINE M1002"));
  check("(5) the press reads the cards' rows first, with the reviewer's token", t.reads.some((r) => /course_id=in\./.test(r.url) && /field=eq\.discipline/.test(r.url) && r.auth === "Bearer tok-1"));
  const said = txt(bar(t).querySelector(".ccl-confirm-said"));
  check("the page says what landed, with the stamp that names the rows", /Confirmed common subject KINE Kinesiology on 2 cards, one saved row each, under your sign-in \(stamp \d{4}-\d\d-\d\dT[^)]+\)/.test(said) && /credits each in full/.test(said), said);
  check("the confirmed cards now read as saved, and no confirm is left to offer", cards(t).filter((c) => /:confirm$/.test(c)).length === 0 && !go(t), cards(t).join("|"));

  /* (7) Take this confirm back. */
  bar(t).querySelector(".ccl-confirm-undo").click(); await sleep(60);
  const del = t.writes.filter((x) => x.method === "DELETE");
  check("(7) ⭐ Take this confirm back removes exactly the rows the press added", del.length === 1 && /reviewer_email=eq\.curator%40example\.org/.test(del[0].url) && /value=eq\.Kinesiology/.test(del[0].url)
    && /reviewed_at=gte\./.test(del[0].url) && !t.db.some((r) => r.reviewer_email === SESS.email) && t.db.length === 2, del.map((x) => x.url).join(" "));
  check("(7) and the cards wait again", cards(t).filter((c) => /:confirm$/.test(c)).length === 2 && /Taken back: 2 saved rows/.test(txt(bar(t).querySelector(".ccl-confirm-said"))), txt(bar(t).querySelector(".ccl-confirm-said")));

  /* (5) A card saved between the page's read and the press. */
  await pick(t, "Welding");
  check("Welding offers its five cards", txt(go(t)) === "Confirm WELD Welding for these 5 cards", txt(go(t)));
  t.db.push({ course_id: "WELD M1110", field: "discipline", value: "Manufacturing Technology", reviewer_email: "other@example.org", reviewed_at: "2026-12-16T18:00:00+00:00" });
  go(t).click(); await sleep(60);
  const post2 = t.writes.filter((x) => x.method === "POST")[1];
  check("(5) ⭐ a card a person saved since the page read it is skipped at the press, and its save stands", post2 && post2.body.length === 4 && !post2.body.some((r) => r.course_id === "WELD M1110")
    && t.db.find((r) => r.course_id === "WELD M1110").value === "Manufacturing Technology", post2 && JSON.stringify(post2.body.map((r) => r.course_id)));
  check("(5) and the page says so", /on 4 cards/.test(txt(bar(t).querySelector(".ccl-confirm-said"))) && /1 card already held a saved common subject and stayed as saved/.test(txt(bar(t).querySelector(".ccl-confirm-said"))), txt(bar(t).querySelector(".ccl-confirm-said")));

  /* Close: the address goes back, focus returns to the control. */
  bar(t).querySelector(".ccl-confirm-close").click(); await sleep(20);
  check("(8) Close removes the bar and puts the address back", !bar(t) && t.w.location.hash === "#coci-lookup/list/seedless" && t.d.activeElement === t.d.querySelector(".ccl-confirm-open"));

  /* (8) An arrival at the bar's address. */
  const a = tab({ hash: "#coci-lookup/list/seedless/confirm/Welding" });
  await sleep(100);
  check("(8) ⭐ #coci-lookup/list/seedless/confirm/Welding opens the bar on Welding", !!bar(a) && bar(a).querySelector("tr.on").getAttribute("data-subject") === "Welding" && txt(go(a)) === "Confirm WELD Welding for these 5 cards"
    && a.address() === "coci-lookup/list/seedless/confirm/Welding", bar(a) ? txt(bar(a)).slice(0, 200) : "no bar");
  a.w.dispatchEvent(new a.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } }));
  a.w.location.hash = "#coci-lookup";
  a.w.dispatchEvent(new a.w.CustomEvent("cpl-tab-activated", { detail: { tab: "coci-lookup" } })); await sleep(60);
  check("(8) a new visit remembers neither the bar nor the pick", !bar(a) && a.w.CPL_COCI_LOOKUP_TAB._confirm.open === false && a.w.CPL_COCI_LOOKUP_TAB._confirm.pick === "");

  /* (9) Signed out: the lists read, no confirm. */
  const out = tab({ hash: "#coci-lookup/list/seedless/confirm/Welding", signedOut: true });
  await sleep(100);
  check("(9) ⭐ signed out, the cards are listed and no confirm is offered", !!bar(out) && cards(out).length === 5 && !go(out) && /Sign in as a reviewer to confirm/.test(txt(bar(out).querySelector(".ccl-confirm-why"))) && out.writes.length === 0);

  /* (6) The status file without the pending rulings: fail closed. */
  const ns = tab({ hash: "#coci-lookup/list/seedless/confirm/Kinesiology", noStatus: true });
  await sleep(100);
  check("(6) ⭐ with the pending subject rulings unread, no confirm is offered", !!bar(ns) && !go(ns) && /pending subject rulings could not be read/.test(txt(bar(ns).querySelector(".ccl-confirm-why"))), bar(ns) ? txt(bar(ns)).slice(-300) : "no bar");

  /* A refused write says so and changes nothing on the page. */
  const deny = tab({ hash: "#coci-lookup/list/seedless/confirm/Welding", denyWrite: true });
  await sleep(100);
  go(deny).click(); await sleep(60);
  check("a refused save says nothing was saved, and the cards still wait", /Nothing was saved\./.test(txt(bar(deny).querySelector(".ccl-confirm-said"))) && /The save stopped part way \(the service answered 403/.test(txt(bar(deny).querySelector(".ccl-confirm-said")))
    && cards(deny).filter((c) => /:confirm$/.test(c)).length === 5 && !bar(deny).querySelector(".ccl-confirm-undo"), txt(bar(deny).querySelector(".ccl-confirm-said")));

  /* (9) The words and the look. */
  const all = txt(bar(out)) + txt(bar(ns)) + txt(bar(deny)) + txt(t.d.querySelector(".ccl-confirm-note"));
  const css = SRC.split("\n").filter((l) => /^\s*"\.ccl-confirm|^\s*"@media \(max-width:560px\) \{ \.ccl-confirm/.test(l));
  check("(9) the new CSS uses tokens only", css.length >= 12 && css.every((l) => !/#[0-9a-fA-F]{3,8}\b/.test(l)), String(css.length));
  check("(9) no glyph and no internal name in the bar", !/[←-⇿☀-➿\u{1F300}-\u{1FAFF}]/u.test(all) && !/\b(Sky|COBIx)\b/.test(all));
  check("(9) the tables are labeled regions with scoped headers", !!bar(out).querySelector('.ccl-confirm-scroll[role="region"][aria-label][tabindex="0"]')
    && Array.from(bar(out).querySelectorAll(".ccl-confirm-table th")).every((th) => th.getAttribute("scope")));
  check("(9) American spelling", !/\b(colour|behaviour|organisation|analyse|centre|catalogue|whilst|amongst)\b/i.test(SRC.slice(SRC.indexOf("Disciplines to confirm: confirm by common subject"), SRC.indexOf("function jobNote"))));
  check("TOP is never read by the confirm", !/\.top\b|top_code/.test(SRC.slice(SRC.indexOf("var CONF = {"), SRC.indexOf("function jobNote"))));

  let pass = 0;
  results.forEach(([n, ok]) => { console.log((ok ? "  ✓ " : "  ✗ ") + n); if (ok) pass++; });
  console.log("\ncoci_confirm_by_subject: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
