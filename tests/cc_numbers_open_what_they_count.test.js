/* A key number on a College Collections card opens what it counts (Sam, 2026-11-05: "a figure card opens what it counts").
   WHAT THIS GUARDS, over the committed files: until S879 14 of the 27 numbers opened a list that could not show their rows.
     (L) a live number equals the rows its own address shows;
     (G) a goal's number, counted by the builder on main, equals the rows its filter shows, so the two rules cannot drift apart;
     (H) held local subject codes are a list of their own inside the Subjects card, and it saves nothing;
     (U) a filter whose file cannot be read says so and shows no count, never none;
     (P) a figure no list holds is plain, and no number is a link to nowhere. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [], check = (name, ok, seen) => results.push([name, !!ok, seen]);
const python = (args) => execFileSync("python3", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
/* The file the site's deploy builds and nothing commits. */
const FILTERS = python(["kb/_build_commons_filters.py", "--out", "-"]);
/* What the builder on main counts, asked of the builder: the committed priority_items.json may be older than the rule. */
const BUILT = JSON.parse(python(["-c", [
  "import json, sys", "sys.path.insert(0, 'kb')", "import _build_commons_status as B",
  "f = B.building_credentials('.')['facts']", "c = B.credential_list('.')", "audit = B.load_json('.', 'kb/row_audit/latest.json')", "t = audit['stats']['tag_counts']",
  // After a re-mint merges, the pages hold the old numbers until the daily build writes them again. Until then the list can show only the
  // cards on those pages, so only they are counted. With no old number on the pages the builder's own count stands.
  "import alias_chain", "text = open('unified_courses_index.js', encoding='utf-8').read()", "on = {r[0] for r in json.loads(text[text.index('=', text.index('window.')) + 1:].strip().rstrip(';'))}",
  "late = on & set(alias_chain.load_alias(alias_chain.ALIAS_MAPS[-1]))",
  "t = {'blank_description': sum(r['id'] in on for r in audit['rows'] if 'blank_description' in (r.get('tags') or []) and not r.get('nc'))} if late else t",
  "print(json.dumps({'credentials/noskills': f['credentials'] - f['with_issuer_skills'], 'credentials/inmapnoskills': f['in_map'] - f['in_map_with_issuer_skills'],",
  "  'exhibits/nocredit': c['of'] - c['credit'], 'courses/nodesc': t['blank_description']}))"].join("\n")]));

/* Two builders on a small tree of their own: which titles the filters name, and whose issuer the light file shows. */
const SMALL = JSON.parse(python(["-c", [
  "import json, os, sys, tempfile", "sys.path.insert(0, 'kb')", "import _build_commons_filters as F, _build_exhibits_related as R",
  "d = tempfile.mkdtemp(); os.makedirs(d + '/kb/row_audit'); os.makedirs(d + '/kb/status'); os.makedirs(d + '/kb/reference')",
  "put = lambda p, x: open(os.path.join(d, p), 'w', encoding='utf-8').write(x if isinstance(x, str) else json.dumps(x))",
  "T = [{'ut': 'Has one', 'issuer': 'A'}, {'ut': 'Has none', 'issuer': None, 'statewide': True}, {'ut': 'Ruled none', 'issuer': None, 'curated_by': 'x', 'n_articulation_lines': 1, 'articulations': [{'cid': 'WELD M1001'}, {'cid': 'AJ 110'}, {'cid': 'AJ 120'}, {'cid': 'ZZZQ M1001'}, {'cid': None}]}, {'ut': 'Corrected', 'issuer': 'B', 'curated_by': 'x'}]",
  "put('credential_reference_data.js', 'window.R = ' + json.dumps({'unified_titles': T}) + ';')", "put('kb/row_audit/latest.json', {'rows': []})",
  "put('kb/status/local_subject_titles.json', {'columns': ['common', 'title_state'], 'colleges': []})", "put('kb/status/noncredit_subject_titles.json', {'titles': []})",
  "put('kb/unified_titles.json', {'raw ' + t['ut']: {'unified_title': t['ut']} for t in T})",
  // MAP names a college for two of them; the reference's own line, on a third, is one MAP lists no more.
  "put('kb/exhibits_adoption.json', {'colleges': ['College %d' % n for n in range(10)], 'credentials': {'Has one': {'a': {'4': [3, []]}}, 'Corrected': {'a': {'4': [3, []], '9': [1, []]}}, 'Has none': {'a': {}, 'c': {'4': []}}}})",
  "[put(f, open(f, encoding='utf-8').read()) for f in ('kb/reference/subject_discipline_map.json', 'kb/discipline_canonical_subj4.json')]",
  "put('kb/credentials.json', {t['ut']: [{'issuing_agency': 'A'}] for t in T if t['ut'] != 'Has none'})",
  "r = R.build(d); name = {t[0]: r['issuers'][t[1]] if t[1] >= 0 else '' for t in r['titles']}",
  "print(json.dumps({'filters': F.build(d)['exhibits'], 'subjects': F.build(d)['exhibit_subjects'], 'issuer': name, 'colleges': {t[0]: t[3] for t in r['titles']}}))"].join("\n")]));

function mount(filters) {
  const w = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists", runScripts: "dangerously" }).window;
  const store = { cpl_team_pass: "phrase" };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { store[k] = null; } }, configurable: true });
  w.fetch = (url) => {
    const p = String(url).replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0];
    const t = p === "kb/status/commons_filters.json" ? filters : !/supabase/.test(url) && fs.existsSync(path.join(ROOT, p)) ? read(p) : null;
    return Promise.resolve({ ok: t != null, status: t == null ? 404 : 200, headers: { get: () => null }, text: () => Promise.resolve(t || ""),
      json: () => (t == null ? Promise.reject(new Error("404")) : Promise.resolve().then(() => JSON.parse(t))) });
  };
  const s = w.document.createElement("script"); s.textContent = read("credential_key.js") + "\n" + read("commons_canonical_lists.js"); w.document.body.appendChild(s);
  const $ = (q) => w.document.querySelector(q), $$ = (q) => Array.from(w.document.querySelectorAll(q)), L = w.CPL_CANONICAL_LISTS;
  const shown = () => { const m = /Showing [\d,]+ of ([\d,]+) loaded/.exec(($("#commons-root .ccol-note") || {}).textContent || ""); return m ? Number(m[1].replace(/,/g, "")) : null; };
  const go = async (tail) => {
    w.location.hash = "#commons/lists/" + tail;
    await L.boot($("#commons-root"), tail);
    for (let i = 0; i < 400 && (shown() == null || i < 20); i++) await new Promise((r) => setTimeout(r, 5));
  };
  return { w, $, $$, L, shown, go };
}
const num = (e) => (e && /^[\d,]+$/.test(e.textContent) ? Number(e.textContent.replace(/,/g, "")) : null);
const tailOf = (q) => q.href.replace("#commons/lists/", "");

(async function () {
  const m = mount(FILTERS), K = m.L.KEYS, RULES = JSON.parse(read("scripts/commons_clickthrough.json")).numbers;
  await m.go("subjects"); m.$("#ccol-keys-all").click();
  const all = Object.keys(K).reduce((a, k) => a.concat(K[k]), []), seen = [];
  /* The credit recommendations' queue reads live tables, so the nightly walk holds that one. */
  const live = all.filter((q) => q.live && RULES[q.w] === "same" && !/^crs/.test(tailOf(q)));
  for (const q of live) { await m.go(tailOf(q)); seen.push([tailOf(q), num(m.$('#commons-root a.ccol-kn-n[href="' + q.href + '"]')), m.shown()]); }
  check("(L) ⭐ each live number equals the rows its address shows", seen.length >= 8 && seen.every((x) => x[1] != null && x[1] === x[2]) && seen.filter((x) => x[1] > 0).length >= 6, seen);

  /* One rule counts the number and shows its rows, so a wrong rule moves both and they still agree. The source's own words say how many there are. */
  const REG = JSON.parse(read("kb/status/canonical_lists_registry.json")), OFF = JSON.parse(read("kb/caep_offerings.json")), at = (f) => OFF.fields.indexOf(f);
  const WORDS = { "ppm/unasked": "PPM member, mapper not yet asked", "ppm/refused": "PPM mapper refuses COBI's reader", "agency_issuers/notinmap": "Not in MAP",
    "training_agencies/nocredit": "Recorded trainer, no articulation lines", "training_agencies/unnamed": "Placeholder, not a named agency" };
  const want = Object.keys(WORDS).map((k) => [k, REG[k.split("/")[0]].R.filter((r) => r[1].replace(/ \(\d+\)$/, "") === WORDS[k]).length])
    .concat([["offerings/unmatched", OFF.rows.filter((r) => !OFF.tables.credentials[r[at("credentials")]].length && OFF.tables.taught_by[r[at("taught_by")]] !== "national_online_catalog").length]]);
  check("(L) \u2b50 each counts the rows whose source says exactly that", want.every((x) => seen.some((y) => y[0] === x[0] && y[1] === x[1])), [want, seen]);

  for (const at of Object.keys(BUILT)) {
    await m.go(at);
    /* Exhibits hold their filters in two drop-downs since 2026-12-29: open the one that names a pick and read its ticked box. */
    m.$$("#commons-root .ccol-menu-b").filter((b) => !/: (All|Any)$/.test(b.textContent) && b.getAttribute("aria-expanded") !== "true").slice(0, 1).forEach((b) => b.click());
    const pressed = m.$$('#commons-root .ccol-word[aria-pressed="true"]').map((b) => b.textContent)
      .concat(m.$$("#commons-root .ccol-menu-l input").filter((t) => t.checked).map((t) => t.parentNode.children[1].textContent + " (" + t.parentNode.children[2].textContent + ")"));
    check("(G) ⭐ " + at + ": the builder's count is the rows shown, under a pressed filter", BUILT[at] > 0 && m.shown() === BUILT[at] && m.L.opened().filter === at.split("/")[1]
      && pressed.some((t) => t.endsWith("(" + BUILT[at].toLocaleString("en-US") + ")")), [BUILT[at], m.shown(), m.L.opened().filter, pressed]);
  }
  const U = JSON.parse(read("kb/unified_titles.json")), waits = (r) => r && r.unified_title && !r.reviewed_at;
  /* A save on a credential reviews the titles under it (Sam, 2026-12-26); the light file carries the mark once main rebuilds it. */
  const SAVED = new Set(JSON.parse(read("kb/exhibits_related.json")).titles.filter((t) => t[7]).map((t) => t[0]));
  const open = new Set(Object.keys(U).filter((k) => k[0] !== "_" && waits(U[k]) && !SAVED.has(U[k].unified_title)).map((k) => U[k].unified_title));
  check("the titles the no-credit filter names are the ones whose details name no college, by MAP's record alone",
    JSON.stringify(SMALL.filters.nocredit) === JSON.stringify(["Has none", "Ruled none"]) && Object.keys(SMALL.colleges).every((t) => (SMALL.colleges[t] === 0) === (SMALL.filters.nocredit.indexOf(t) >= 0)), JSON.stringify(SMALL));
  check("(L) ⭐ an exhibit's common subjects come from the courses that give credit for it, the most used first; a C-ID's own subject reads as the common one, an unknown code is left out",
    JSON.stringify(SMALL.subjects) === JSON.stringify({ "Ruled none": ["CRIM", "WELD"] }), JSON.stringify(SMALL.subjects));
  check("(X) ⭐ No issuing agency names the title with none, and never one a person ruled on", JSON.stringify(SMALL.filters.noagency) === '["Has none"]', JSON.stringify(SMALL.filters));
  check("(X) ⭐ the statewide filter names the titles with a statewide recommendation", JSON.stringify(SMALL.filters.statewide) === '["Has none"]', JSON.stringify(SMALL.filters));
  check("(X) ⭐ the light file shows the issuer a person saved, no formal agency included, and the classifier's for the rest",
    SMALL.issuer.Corrected === "B" && SMALL.issuer["Ruled none"] === "" && SMALL.issuer["Has one"] === "A" && SMALL.issuer["Has none"] === "", JSON.stringify(SMALL.issuer));
  await m.go("exhibits/open");
  check("(G) exhibits/open shows the credentials that hold a local title nobody has reviewed", open.size > 0 && m.shown() === open.size, [m.shown(), open.size]);

  const H = JSON.parse(read("kb/status/held_subject_codes.json")), first = H.codes[0];
  await m.go("held_codes");
  const cells = m.$$("#commons-root .ccol-table tbody tr:first-child td").map((x) => x.textContent), head = m.$("#ccol-panel-h").textContent;
  const parts = m.$$("#commons-root .ccol-parts [data-part]").map((x) => x.getAttribute("data-part") + ":" + x.getAttribute("aria-pressed")).join();
  check("(H) ⭐ every held code is a row with its courses and colleges, the most courses first", m.shown() === H.totals.codes && H.codes.some((c) => cells[0].indexOf(c.code) === 0 && cells[1] === String(c.held) && cells[2] === String(c.colleges.length)) && Number(cells[1]) === Math.max(...H.codes.map((c) => c.held)), [m.shown(), cells, first.code]);
  check("(H) it opens inside the Subjects card, saves nothing, and is labeled local", parts === "subjects:false,local_codes:false,noncredit_titles:false,held_codes:true" && !m.$("#commons-root .ccol-curate") && /^Local subject codes/.test(head), [parts, head]);
  const heldBtn = () => m.$$("#commons-root .ccol-table th button").find((b) => /^Courses held/.test(b.textContent)), firstHeld = () => Number(m.$("#commons-root .ccol-table tbody tr td:nth-child(2)").textContent);
  heldBtn().click(); const down = [heldBtn().closest("th").getAttribute("aria-sort"), heldBtn().textContent, firstHeld()];
  heldBtn().click(); const up = [heldBtn().closest("th").getAttribute("aria-sort"), heldBtn().textContent, firstHeld()];
  check("(H) a number column sorts highest first, and says so in words and to a screen reader", down.join() === "descending,Courses held (highest first)," + Math.max(...H.codes.map((c) => c.held)) && up.join() === "ascending,Courses held (lowest first),1", [down, up]);
  await m.go("subjects");
  check("(H) the Subjects list holds no local code", m.shown() === Object.keys(JSON.parse(read("kb/discipline_canonical_subj4.json")).disciplines).length, m.shown());

  const u = mount(null); await u.go("courses/nodesc");
  const said = () => /This filter could not be read\. Reload to try again\./.test(u.$("#commons-root").textContent), btn = u.$$('#commons-root .ccol-word[aria-pressed="true"]').map((b) => b.textContent);
  check("(U) ⭐ an unread filter file is said, and its filter shows no count", said() && btn.includes("No description yet"), btn);
  await u.go("courses");
  check("(U) the whole list still draws, with no such message", u.shown() > 1000 && !said(), u.shown());

  const plain = m.$$("#commons-root .ccol-kn-p");
  check("(P) ⭐ the figure no list holds is plain, and every other number links somewhere", plain.length === 1 && num(plain[0]) > 0 && m.$$("#commons-root .ccol-kn-n").every((a) => /^#commons\//.test(a.getAttribute("href"))), plain.map((p) => p.textContent));

  /* COBIx on #5510: the rule that puts a figure beside its label asked for a link, so the plain one stood on a line of its own. */
  const lays = require("fs").readFileSync("commons_canonical_lists.js", "utf8").match(/\.ccol-kn:has\([^)]*\)[^{]*\{[^}]*\}/g) || [];
  check("(P) ⭐ the plain figure takes the same columns as the linked ones", lays.length >= 2 && lays.every((r) => /\.ccol-kn-p/.test(r.split("{")[0]) && /\.ccol-kn-n/.test(r.split("{")[0])), lays);

  let bad = 0;
  results.forEach((q) => { console.log((q[1] ? "PASS " : "FAIL ") + q[0] + (q[1] || q[2] == null ? "" : "  [" + JSON.stringify(q[2]).slice(0, 600) + "]")); if (!q[1]) bad++; });
  console.log(results.length - bad + "/" + results.length + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
