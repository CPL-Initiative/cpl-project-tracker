/**
 * Sierra, a credential the college approved in part: what is approved, and the MAP link for
 * each recommended course that is not (S881).
 *
 * Sam, 2026-10-30, on one of her answers: "Would have been perfect if it gave the request
 * quick adopt links for courses not yet approved". Her context held a Request Quick Adopt
 * line only for a credential the college had not adopted at all.
 *
 * The failures this guards, each run against the code lifted from cpl-chat/index.ts:
 *   - a link beside a course the college has already approved;
 *   - one link standing for every open line, when each line sits on its own exhibit;
 *   - a link where no exhibit holds the line, or where the exhibit is the college's own;
 *   - "not yet approved" said on a read that was cut short or did not come back;
 *   - any of it reaching a student.
 * Section 7 turns each guard off and requires the same checks to go red.
 *
 * Run: node tests/sierra_partly_approved.test.js
 */
const fs = require("fs");
const path = require("path");
const { stripTypes } = require("./lib/lift_ts");

const src = fs.readFileSync(path.join(__dirname, "..", "chatbox", "supabase", "functions", "cpl-chat", "index.ts"), "utf8");
const results = [];
const check = (name, cond, msg) => results.push([!!cond, name + (cond ? "" : " — " + String(msg || "").slice(0, 600))]);

const region = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b);
  if (i < 0 || j < i) throw new Error("region not found: " + a);
  return src.slice(i, j);
};
const decl = (head) => {
  const i = src.indexOf(head), j = src.indexOf("\n}\n", i);
  if (i < 0 || j < 0) throw new Error("not found: " + head);
  return src.slice(i, j + 3);
};
const constant = (head, end) => { const i = src.indexOf(head); return src.slice(i, src.indexOf(end, i) + end.length); };
const SOURCE = [
  region("// ── MAP LINKS BLOCK START", "// ── MAP LINKS BLOCK END"),
  decl("function creditKey("),
  constant("const COLLEGE_AUDIENCES", ";\n"), constant("const COLLEGE_ROLE", "\";\n"), decl("function fromCollege("),
  region("// ── PARTLY APPROVED BLOCK START", "// ── PARTLY APPROVED BLOCK END"),
  decl("async function fetchPartlyApproved("),
].join("\n");
const load = (text) => new Function(stripTypes(text)
  + "\nreturn { fetchPartlyApproved, buildPartlyApprovedContext, creditLineKey, fromCollege, PARTLY_MAX_CHARS };")();

/* ── Fixtures: one credential, three recommended lines, each on its own exhibit ── */
const HERE = "Norco College";
const T = "Widget Welder Certification";
const idx = { by_title: {}, found: {
  "EX-INTRO-1": { college: "Barstow Community College" }, "EX-ADV-1": { college: "Santa Ana College" },
  "EX-SAFE-1": { college: "Bakersfield College" }, "EX-NORCO-1": { college: HERE }, "EX-BIG-1": { college: "Lassen College" },
} };
const ex = (college, title, id, recs, more) => ({ college, exhibit_title: title, exhibit_id: id, collaborative_type: "Local",
  rec_count: recs.length, sample_credit_recs: recs.slice(0, 5), courses: ["WELD 9"], ...more });
const peer = (college, rec, subject, n, title, attribution) => ({ unified_title: T, credit_rec: rec, college, subject, course_number: n,
  course_title: title, attribution: attribution || "per_course" });
const LINES = ["3 hours in Introduction to Widget Welding", "4 hours in Advanced Widget Welding", "1 hours in Widget Safety"];
const recsOf = (lines, kind) => new Map([[T, { unified_title: T, rec_kind: kind || "statewide_authoritative",
  n_recs: lines.length, recs: lines.map((credit) => ({ credit, title: credit.replace(/^.* in /, ""), cid: null })) }]]);
const base = () => ({
  chatbox_credentials: [{ unified_title: T, raw_variants: ["WW Cert", "Widget Welder (Level 1)"] }],
  chatbox_peer_articulations: [peer(HERE, LINES[0], "WELD", "10", "Intro to Widgets")],
  chatbox_exhibits: [
    ex(HERE, "WW Cert", "EX-INTRO-1", [LINES[0]], { courses: ["WELD 10"] }),
    ex("Barstow Community College", "WW Cert", "EX-INTRO-1", [LINES[0]]),
    ex("Santa Ana College", "Widget Welder (Level 1)", "EX-ADV-1", [LINES[1]]),
    ex("Bakersfield College", T, "EX-SAFE-1", [LINES[2]]),
    ex("Bakersfield College", "Another Credential", "EX-SAFE-9", [LINES[1]]),
  ],
});
// A PostgREST stand-in: eq, in and limit over the rows; `fail` names a table whose read errors.
const client = (db, fail) => ({ calls: [], from(table) {
  const self = this; self.calls.push(table);
  let rows = db[table];
  const q = { select: () => q, eq: (c, v) => { rows = rows.filter((r) => r[c] === v); return q; },
    in: (c, v) => { rows = rows.filter((r) => v.includes(r[c])); return q; }, limit: (n) => { rows = rows.slice(0, n); return q; },
    then: (a, b) => Promise.resolve(fail === table ? { data: null, error: { message: "57014" } } : { data: rows, error: null }).then(a, b) };
  return q;
} });
const lineOf = (text, words) => text.split("\n").find((l) => l.startsWith("  - ") && l.includes(words)) || "";
const ids = (text) => [...text.matchAll(/\?Exhibit=([^&]+)&View=Non-Military/g)].map((m) => m[1]);

async function suite(L) {
  const out = [];
  const t = (name, cond, msg) => out.push([!!cond, name, msg]);
  const ask = async (db, o = {}) => {
    const rows = await L.fetchPartlyApproved(HERE, [T], o.recs || recsOf(LINES), o.idx === undefined ? idx : o.idx, client(db, o.fail));
    return L.buildPartlyApprovedContext(rows, HERE, o.college === undefined ? true : o.college);
  };

  /* 1. One of three approved: two links, each on its own exhibit, none on the approved course. */
  const one = await ask(base());
  t("1 two links, one per open line", JSON.stringify(ids(one)) === JSON.stringify(["EX-ADV-1", "EX-SAFE-1"]), one);
  t("1 each link stands on the exhibit that holds its line, with the college that built it",
    /NOT YET APPROVED.*Santa Ana College built EX-ADV-1, https/.test(lineOf(one, "Advanced Widget Welding"))
    && /NOT YET APPROVED.*Bakersfield College built EX-SAFE-1, https/.test(lineOf(one, "Widget Safety")), one);
  t("1 the approved line names its course and carries no link",
    /- APPROVED: .*WELD 10 Intro to Widgets$/.test(lineOf(one, "Introduction to Widget Welding"))
    && !/https?:/.test(lineOf(one, "Introduction to Widget Welding")), one);

  /* 2. All approved: nothing, so no link and no adopt wording. */
  const full = base();
  for (const l of LINES) full.chatbox_peer_articulations.push(peer(HERE, l, "WELD", "11", "Widgets"));
  t("2 a credential approved whole prints nothing", (await ask(full)) === "");
  const none = base();
  none.chatbox_peer_articulations = []; none.chatbox_exhibits = none.chatbox_exhibits.filter((r) => r.college !== HERE);
  t("2 a credential the college has not adopted is the other block's", (await ask(none)) === "");

  /* 3. No exhibit holds the line, or none that may be linked: words, no link. */
  const bare = base();
  bare.chatbox_exhibits = bare.chatbox_exhibits.filter((r) => r.exhibit_id !== "EX-ADV-1");
  const b = await ask(bare);
  t("3 no exhibit holds the line: it says so and gives no link",
    /NOT YET APPROVED: .*No other college's exhibit with a MAP link was found for this line; no link\.$/.test(lineOf(b, "Advanced Widget Welding"))
    && JSON.stringify(ids(b)) === JSON.stringify(["EX-SAFE-1"]), b);
  const unlisted = { found: { ...idx.found } }; delete unlisted.found["EX-ADV-1"];
  t("3 an exhibit MAP was not found to list gets no link", !(await ask(base(), { idx: unlisted })).includes("EX-ADV-1"));
  const mine = base();
  mine.chatbox_exhibits.find((r) => r.exhibit_id === "EX-ADV-1").exhibit_id = "EX-NORCO-1";
  t("3 the college's own exhibit is never its adopt link", !(await ask(mine)).includes("EX-NORCO-1"));

  /* 4. Who reads it. */
  for (const [aud, words, want] of [["student", "what can I get for my welding card?", false], ["employer", "my crew", false],
    [null, "what can I get for my welding card?", false], ["faculty", "which lines are open?", true], [null, "I teach at Norco College", true]]) {
    const got = await ask(base(), { college: L.fromCollege(aud, words, HERE) });
    t(`4 audience ${aud || "unstated"} (${words}): ${want ? "the links" : "no link and no adopt wording"}`,
      want ? ids(got).length === 2 : got === "", got);
  }

  /* 5. A cut or failed read never says "not yet approved". */
  const many = ["a", "b", "c", "d", "e"].map((x) => `1 hours in Widget Topic ${x}x`);
  const cut = base();
  cut.chatbox_exhibits[0] = ex(HERE, "WW Cert", "EX-INTRO-1", [...many, LINES[1]], { courses: [] });
  const c = await ask(cut, { recs: recsOf([many[0], ...LINES]) });
  t("5 the college's own row is cut and its lines are not all read: the credential is left out", c === "", c);
  cut.chatbox_peer_articulations = [...many, LINES[1]].map((l, i) => peer(HERE, l, "WELD", String(20 + i), "Widgets"));
  const w = await ask(cut, { recs: recsOf([many[0], ...LINES]) });
  t("5 …and it stands once the full list is as long as the record",
    /- APPROVED: .*WELD 25/.test(lineOf(w, "Advanced Widget Welding")) && JSON.stringify(ids(w)) === JSON.stringify(["EX-INTRO-1", "EX-SAFE-1"]), w);
  for (const table of ["chatbox_peer_articulations", "chatbox_credentials", "chatbox_exhibits"]) {
    t(`5 a failed read of ${table} leaves the block out`, (await ask(base(), { fail: table })) === "");
  }
  t("5 no MAP links index, no block", (await ask(base(), { idx: null })) === "");

  /* 6. The comparison, the cut row elsewhere, and the sizes. */
  t("6 hours, an ampersand and a Roman numeral do not split a line",
    L.creditLineKey("3 hours in Fire Behavior & Combustion II") === L.creditLineKey("4.5 hours in Fire Behavior and Combustion 2")
    && L.creditLineKey("1-3 hours in Construction Law") === L.creditLineKey("Construction Law")
    && L.creditLineKey(LINES[0]) !== L.creditLineKey(LINES[1]));
  const big = base();
  big.chatbox_exhibits = big.chatbox_exhibits.filter((r) => r.exhibit_id !== "EX-ADV-1");
  big.chatbox_exhibits.push(ex("Lassen College", "WW Cert", "EX-BIG-1", [...many, LINES[1]]));
  big.chatbox_peer_articulations.push(peer("Lassen College", LINES[1], "WT", "50", "Advanced"));
  t("6 a line past the five a row keeps is found on a one-exhibit college's full list", ids(await ask(big)).includes("EX-BIG-1"));
  big.chatbox_exhibits.push(ex("Lassen College", T, "EX-SAFE-1", [LINES[2]]));
  t("6 …and never guessed between that college's two exhibits", !ids(await ask(big)).includes("EX-BIG-1"));
  const group = base();
  group.chatbox_peer_articulations = [peer(HERE, LINES[0], "WELD", "10", "Intro to Widgets", "group_wide"),
    peer(HERE, LINES[0], "MACH", "77", "Another College's Course", "group_wide")];
  const g = await ask(group);
  t("6 a course MAP lists for several colleges together is named only when the college's own exhibit carries it",
    /WELD 10/.test(g) && !/MACH 77/.test(g), g);
  const own = base();
  own.chatbox_peer_articulations.push(peer(HERE, "2 hours in Shop Widgets", "WELD", "12", "Shop Widgets"));
  t("6 credit in the college's own wording is named beside the lines",
    /Norco College also approved, in its own wording: 2 hours in Shop Widgets, as WELD 12 Shop Widgets/.test(await ask(own)));
  const named = base();
  named.chatbox_credentials[0].raw_variants.push(...Array.from({ length: 120 }, (_, i) => `A long way to write Widget Welder number ${i}`));
  const sb = client(named);
  const got = L.buildPartlyApprovedContext(await L.fetchPartlyApproved(HERE, [T], recsOf(LINES), idx, sb), HERE, true);
  const asks = sb.calls.filter((x) => x === "chatbox_exhibits").length;
  t("6 a credential with many names is read in parts, with the same answer", asks > 2 && asks < 8 && got === one, asks);
  const s = (await L.fetchPartlyApproved(HERE, [T], recsOf(LINES), idx, client(base())))[0];
  const huge = { ...s, lines: Array(20).fill(s.lines[1]) };
  const all = L.buildPartlyApprovedContext([huge, huge, huge], HERE, true);
  t("6 the block holds its size: the first credential whole, later ones only where they fit",
    all.length < L.PARTLY_MAX_CHARS + 2000 && (all.match(/^Widget Welder/gm) || []).length < 3, all.length);
  return out;
}

(async () => {
  console.error = () => {}; // the failed-read checks log what the function logs
  for (const [ok, name, msg] of await suite(load(SOURCE))) check(name, ok, msg);

  /* ── 7. Each guard, turned off, turns its checks red ───────────────────────── */
  const OFF = [
    ["approved lines read as open", "const hit = approved.get(key);", "const hit = null;", "1 "],
    ["every exhibit holds every line", "if (!holds) continue;", "", "1 "],
    ["the reader is not asked", "if (!forCollege || !college ||", "if (!college ||", "4 "],
    ["the college's own exhibit stands", "l.college && l.college !== college) || null", "true) || null", "3 "],
    ["a cut read counts as whole", "return n >= EXHIBIT_SAMPLE &&", "return false &&", "5 "],
    ["a failed read counts as empty", "if (bad || peers.data.length", "for (const r of [peers, creds, own]) r.data = r.data || [];\n  if (peers.data.length", "5 "],
  ];
  for (const [name, on, off, where] of OFF) {
    if (!SOURCE.includes(on)) { check(`7 guard off: ${name}`, false, "the guard's text moved: " + on); continue; }
    const red = (await suite(load(SOURCE.replace(on, off)))).filter(([ok, n]) => !ok && n.startsWith(where));
    check(`7 guard off: ${name} (${red.length} red in section ${where.trim()})`, red.length > 0, "every check stayed green");
  }

  /* ── 8. Wiring in the handler ──────────────────────────────────────────────── */
  check("8 the reader test is fromCollege, on the audience and the visitor's words",
    /const collegeReader = !!singleProfile\?\.college\s+&& fromCollege\(audienceKey, `\$\{trimmedQuery\}\. \$\{priorUserText\}`, singleProfile\.college\);\s+if \(collegeReader && recsMap && mapIdx\)/.test(src));
  check("8 the block joins the credential section, for that reader",
    /credentialContext \+= buildPartlyApprovedContext\(shaped, singleProfile\.college, collegeReader\);/.test(src));
  check("8 the reads stay on tables that existed (no new function, no new table)",
    !/\.rpc\(/.test(decl("async function fetchPartlyApproved(")));

  let fail = 0;
  for (const [ok, name] of results) { console.log(`${ok ? "  ok " : "  FAIL"} ${name}`); if (!ok) fail++; }
  console.log(`\n${results.length - fail}/${results.length} checks passed`);
  process.exit(fail ? 1 : 0);
})();
