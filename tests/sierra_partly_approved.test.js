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
const { spawnSync } = require("child_process");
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
// A name may carry the read to fail: "chatbox_peer_articulations:2" fails that table's second.
const client = (db, fail) => ({ calls: [], from(table) {
  const self = this; self.calls.push(table);
  const nth = table + ":" + self.calls.filter((x) => x === table).length;
  let rows = db[table];
  const q = { select: () => q, eq: (c, v) => { rows = rows.filter((r) => r[c] === v); return q; },
    in: (c, v) => { rows = rows.filter((r) => v.includes(r[c])); return q; }, limit: (n) => { rows = rows.slice(0, n); return q; },
    then: (a, b) => Promise.resolve(fail === table || fail === nth ? { data: null, error: { message: "57014" } } : { data: rows, error: null }).then(a, b) };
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
  const two = await ask(big);
  t("6 …and never guessed between that college's two exhibits: no link was read",
    !ids(two).includes("EX-BIG-1") && /No link was read/.test(lineOf(two, "Advanced Widget Welding")), two);
  /* 7. A failed or limited second read never ends in "none was found" (COBIx on #6128). */
  const NONE = /No other college's exhibit with a MAP link was found/, UNREAD = /No link was read: not every college's exhibit/;
  // `n` colleges whose row is cut, none of them linked; only the last one's full list holds the line.
  const wide = (n) => {
    const db = base();
    db.chatbox_exhibits = db.chatbox_exhibits.filter((r) => r.exhibit_id !== "EX-ADV-1");
    for (let i = 0; i < n; i++) db.chatbox_exhibits.push(ex(`College ${i}`, "WW Cert", "EX-BIG-1", many, { rec_count: 9 }));
    db.chatbox_peer_articulations.push(peer(`College ${n - 1}`, LINES[1], "WT", "50", "Advanced"));
    return db;
  };
  const adv = (x) => lineOf(x, "Advanced Widget Welding");
  t("7 the full-list read fails: the section stays out", (await ask(wide(3), { fail: "chatbox_peer_articulations:2" })) === "");
  t("7 40 cut colleges are all read: the last one's line is linked", ids(await ask(wide(40))).includes("EX-BIG-1"));
  const w41 = adv(await ask(wide(41)));
  t("7 the 41st is not read: the line says no link was read", UNREAD.test(w41) && !NONE.test(w41), w41);
  const thousand = wide(3);
  thousand.chatbox_peer_articulations.unshift(...Array.from({ length: 1000 }, (_, i) => peer("College 0", `1 hours in Filler ${i}`, "X", String(i), "F")));
  const k = adv(await ask(thousand));
  t("7 the full-list read comes back at its limit: no link was read", UNREAD.test(k) && !NONE.test(k), k);
  const quoted = base();
  quoted.chatbox_exhibits = quoted.chatbox_exhibits.filter((r) => r.exhibit_id !== "EX-ADV-1");
  quoted.chatbox_credentials[0].raw_variants.push('The "Gold" Widget Card');
  quoted.chatbox_exhibits.push(ex("Lassen College", 'The "Gold" Widget Card', "EX-ADV-1", [LINES[1]]));
  const qd = adv(await ask(quoted));
  t("7 a name with a double quote is not asked for: no link was read", UNREAD.test(qd) && !NONE.test(qd), qd);
  const packed = base();
  packed.chatbox_exhibits = packed.chatbox_exhibits.filter((r) => r.exhibit_id !== "EX-ADV-1");
  packed.chatbox_exhibits.push(...Array.from({ length: 1000 }, (_, i) => ex(`Filler ${i}`, "WW Cert", "EX-NONE", [])));
  const pk = adv(await ask(packed));
  t("7 an exhibits read at its limit: no link was read", UNREAD.test(pk) && !NONE.test(pk), pk);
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

  /* ── 8. Each guard, turned off, turns its checks red ───────────────────────── */
  const OFF = [
    ["approved lines read as open", "const hit = approved.get(key);", "const hit = null;", "1 "],
    ["every exhibit holds every line", "if (!holds) continue;", "", "1 "],
    ["the reader is not asked", "if (!forCollege || !college ||", "if (!college ||", "4 "],
    ["the college's own exhibit stands", "l.college && l.college !== college) || null", "true) || null", "3 "],
    ["a cut read counts as whole", "return n >= EXHIBIT_SAMPLE &&", "return false &&", "5 "],
    ["a failed read counts as empty", "if (bad || peers.data.length", "for (const r of [peers, creds, own]) r.data = r.data || [];\n  if (peers.data.length", "5 "],
    ["a failed full-list read is passed over", "if (more.error || !more.data) {", "if (more.error) more.data = [];\n    if (false) {", "7 the full-list read fails"],
    ["colleges past 40 are forgotten", " || cutOf(d).some((c: any) => past.includes(c))", "", "7 the 41st"],
    ["a full-list read at its limit counts as whole", " || more.data.length >= 1000", "", "7 the full-list read comes back"],
    ["a dropped name is forgotten", "unread: full || (names.get(d.title) || [d.title]).some((n: any) => String(n).includes('\"'))", "unread: full", "7 a name with"],
    ["an exhibits read at its limit counts as whole", "const full = reads.some((r: any) => r.data.length >= 1000);", "const full = false;", "7 an exhibits read"],
  ];
  for (const [name, on, off, where] of OFF) {
    if (!SOURCE.includes(on)) { check(`8 guard off: ${name}`, false, "the guard's text moved: " + on); continue; }
    const red = (await suite(load(SOURCE.replace(on, off)))).filter(([ok, n]) => !ok && n.startsWith(where));
    check(`8 guard off: ${name} (${red.length} red under ${where.trim()})`, red.length > 0, "every check stayed green");
  }

  /* ── 9. Wiring in the handler ──────────────────────────────────────────────── */
  check("9 the reader test is fromCollege, on the audience and the visitor's words",
    /const collegeReader = !!singleProfile\?\.college\s+&& fromCollege\(audienceKey, `\$\{trimmedQuery\}\. \$\{priorUserText\}`, singleProfile\.college\);\s+if \(collegeReader && recsMap && mapIdx\)/.test(src));
  check("9 the block joins the credential section, for that reader",
    /credentialContext \+= buildPartlyApprovedContext\(shaped, singleProfile\.college, collegeReader\);/.test(src));
  check("9 the reads stay on tables that existed (no new function, no new table)",
    !/\.rpc\(/.test(decl("async function fetchPartlyApproved(")));

  /* ── 10. Smoke 4b reads MAP's lines first and skips, with a log line, once both are approved ── */
  const SMOKE = fs.readFileSync(path.join(__dirname, "..", "chatbox", "smoke_test.sh"), "utf8");
  const cutFrom = SMOKE.indexOf("open_4b=yes"), cutTo = SMOKE.indexOf("# Multi-turn refinement");
  const smoke = (rows, text, modes) => {
    const script = SMOKE.slice(0, SMOKE.indexOf('\nrun "1 general"')) + `
curl() { case "$*" in *chatbox_peer_articulations*) printf '%s' "$ROWS" ;; *) echo "PAID" >&2; printf 'event: text\\ndata: %s\\n\\n' "$SSE" ;; esac; }
sleep() { :; }
${SMOKE.slice(cutFrom, cutTo)}
echo "RESULT $fail $asked"`;
    const p = spawnSync("bash", ["-c", script], { encoding: "utf8", env: Object.assign({}, process.env,
      { SMOKE_MODES: modes || "", SMOKE_ANSWER_CHECKS: "fail", ROWS: rows, SSE: JSON.stringify({ text }) }) });
    return { res: (/RESULT (\d+ \d+)/.exec(p.stdout) || [])[1], paid: (p.stderr.match(/PAID/g) || []).length, out: p.stdout + p.stderr };
  };
  const CIS = { credit_rec: "3 hours in Computer Information Systems" }, ITC = { credit_rec: "4 hours in Intro to IT Concepts and Applications" };
  const good = "COMS 101 is approved. [Request Quick Adopt](https://x/insights/exhibit-courses?Exhibit=MAPICI-CTC-1-001)";
  const both = smoke(JSON.stringify([CIS, ITC]), "no link");
  check("10 both lines approved: skipped with a log line, no answer bought, no fail",
    both.res === "0 1" && both.paid === 0 && /::notice::skipped 4b/.test(both.out), both.out);
  check("10 one approved: asked, and a right answer passes", smoke(JSON.stringify([CIS]), good).res === "0 1");
  const wrong = smoke(JSON.stringify([CIS]), "COMS 101 is approved.");
  check("10 one approved and no link in the answer: it fails", /^1 /.test(wrong.res || "") && wrong.paid === 1, wrong.out);
  check("10 a read that did not come back never skips", smoke('{"code":"42501"}', good).paid === 1 && smoke("[]", good).paid === 1);
  const other = smoke(JSON.stringify([CIS, ITC]), good, "7c");
  check("10 another mode named: nothing read, nothing asked", other.res === "0 0" && !/::notice::/.test(other.out), other.out);

  let fail = 0;
  for (const [ok, name] of results) { console.log(`${ok ? "  ok " : "  FAIL"} ${name}`); if (!ok) fail++; }
  console.log(`\n${results.length - fail}/${results.length} checks passed`);
  process.exit(fail ? 1 : 0);
})();
