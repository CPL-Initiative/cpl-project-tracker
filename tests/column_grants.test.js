// Column grants match what the pages read (S880, kb/migrations/2026-12-27_s880_column_grants_match_page_reads.sql, and the funding settings row in
// 2026-12-28_s880_column_grants_funding_settings.sql).
//
// Eight tables grant the page's key their columns by name. PostgREST refuses a whole request that names a column its
// role has no grant on ("*" and a missing select name them all), so a page that asks for one more column loses the
// whole read, not that column. This reads the lists from the committed SQL and every request the repo's pages and
// scripts make to those tables, and fails on the first that asks for a column off its table's list.
//
//   (1) the migration grants each table's list once, after taking the table grant back, and its read-back counts agree;
//   (2) the rollback gives the table grant back on the same tables, and the two schema files that grant a table whole name the
//       migration to run after them;
//   (3) every request resolves to the columns it names (select, order, filters), and each is on its table's list. A name
//       this cannot read from the source fails too: write it as text or as a named constant in the same file;
//   (4) the reader of the source is held to worked examples, so a request it stops seeing does not pass by silence.
//
// It stays red until the pages name their columns (tests/named_columns.test.js), which is the order the two land in.
// The database's half is tests/column_grants_sql_proof.py.
// Run from repo root: `npm test` (or `node tests/column_grants.test.js`).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

// ── (1) and (2) the lists ──
const FILE = "kb/migrations/2026-12-27_s880_column_grants_match_page_reads.sql";
const SETTINGS = "kb/migrations/2026-12-28_s880_column_grants_funding_settings.sql";
const bare = (s) => s.replace(/--.*$/gm, "");
const LISTS = {};
[[FILE, 8], [SETTINGS, 1]].forEach(([file, n]) => {
const SQL = bare(read(file)), UNDO = bare(read(file.replace(".sql", "_rollback.sql"))), own = [];
for (const m of SQL.matchAll(/grant select \(([^)]*)\)\s+on\s+public\.([a-z_]+)\s+to\s+(\w+);/g)) {
  LISTS[m[2]] = m[1].split(",").map((c) => c.trim());
  own.push(m[2]);
  const back = SQL.indexOf("revoke select on public." + m[2] + " from anon;");
  check("(1) " + m[2] + ": the table grant is taken back first, and its list goes to the page's key alone", back >= 0 && back < m.index && m[3] === "anon");
  const said = new RegExp("\\('" + m[2] + "', (\\d+), (\\d+)\\)").exec(SQL) || [];
  check("(1) " + m[2] + ": the read-back expects the columns the list names, each named once", +said[2] === LISTS[m[2]].length
    && new Set(LISTS[m[2]]).size === LISTS[m[2]].length && +said[1] > +said[2], said[0] + " vs " + LISTS[m[2]].length);
}
check("(1) " + path.basename(file) + ": " + n + " of its tables, and nothing else is granted or taken back", own.length === n && (SQL.match(/\b(grant|revoke)\b/g) || []).length === 2 * n, own.join());
const undone = (verb) => ((new RegExp(verb + " select on ([^;]*?) (?:to|from) anon;").exec(UNDO.replace(/\s+/g, " ")) || [])[1] || "").split(", ").map((t) => t.replace("public.", "")).sort().join();
check("(2) " + path.basename(file) + ": the rollback takes the list back and grants the same tables whole", undone("grant") === own.slice().sort().join() && undone("revoke") === undone("grant")
  && UNDO.indexOf("revoke") < UNDO.indexOf("grant"), undone("grant"));
});
const TABLES = Object.keys(LISTS);
// A later migration that adds a column to one of these tables grants it by name, and that column joins its list here.
const whole = [];
fs.readdirSync(path.join(ROOT, "kb/migrations")).filter((f) => /\.sql$/.test(f) && !/_rollback\.sql$/.test(f) && f > path.basename(FILE)).sort().forEach((f) => {
  for (const m of bare(read("kb/migrations/" + f)).matchAll(/\b(grant|revoke) select\s*(\([^)]*\))?\s*on\s+(?:table\s+)?public\.([a-z_]+)\s+(?:to|from)\s+([^;]*);/gi)) {
    if (!LISTS[m[3]] || !/\banon\b/.test(m[4])) continue;
    const cols = (m[2] || "").replace(/[()]/g, "").split(",").map((c) => c.trim()).filter(Boolean), gives = /grant/i.test(m[1]);
    if (gives && !cols.length) whole.push(f + " (" + m[3] + ")");
    LISTS[m[3]] = LISTS[m[3]].filter((c) => cols.length && cols.indexOf(c) < 0).concat(gives ? cols : []);
  }
});
check("(1) no later migration grants one of these tables whole to the page's key", whole.length === 0, whole.join(", "));
["chatbox/supabase_program_requirement_records.sql", "kb/supabase_program_source_registry.sql"].forEach((f) => {
  check("(2) " + f + " grants its table whole, and says which file to run after it", read(f).indexOf(path.basename(FILE)) >= 0);
});

// ── the reader: string expressions in JavaScript, TypeScript and Python source ──
const U = "\u0001";   // a part known only when the page runs
const WORD = /[A-Za-z_$][\w$]*/y, OP = /===|!==|=>|==|!=|<=|>=|&&|\|\||\+=|\?\.|\?\?|[^\s]/y;
function tokens(src, py) {
  const out = [];
  const push = (k, v) => out.push({ k: k, v: v, at: i });
  let i = 0;
  function string(q, raw) {   // src[i] is the first character inside the quotes; ends after the closing one
    const parts = [""];
    while (i < src.length && src[i] !== q) {
      if (src[i] === "\\") { parts[parts.length - 1] += src[i + 1] === "n" ? "\n" : src[i + 1]; i += 2; continue; }
      const open = q === "`" ? "${" : raw ? "{" : null;
      if (open && src.startsWith(open, i) && !(raw && src[i + 1] === "{")) {
        let d = 1, j = i + open.length;
        while (j < src.length && d) { if (src[j] === "{") d++; if (src[j] === "}") d--; j++; }
        parts.push(tokens(src.slice(i + open.length, j - 1), py), ""); i = j; continue;
      }
      parts[parts.length - 1] += src[i++];
    }
    i++;
    parts.forEach((p, n) => {   // a template or an f-string reads as a sum of its parts
      if (n) push("p", "+");
      if (typeof p === "string") push("str", p); else { push("p", "("); p.forEach((t) => push(t.k, t.v)); push("p", ")"); }
    });
  }
  while (i < src.length) {
    const c = src[i], last = out[out.length - 1];
    if (/\s/.test(c)) { i++; continue; }
    if (py ? c === "#" : src.startsWith("//", i)) { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (!py && src.startsWith("/*", i)) { const e = src.indexOf("*/", i + 2); i = e < 0 ? src.length : e + 2; continue; }
    if (py && /^("""|''')/.test(src.substr(i, 3))) { const e = src.indexOf(src.substr(i, 3), i + 3); i = e < 0 ? src.length : e + 3; push("id", "None"); continue; }
    if (c === "'" || c === '"' || (!py && c === "`")) {
      const f = py && last && last.k === "id" && /^[rbf]{1,2}$/i.test(last.v) && last.at === i - last.v.length;
      if (f) out.pop();
      i++; string(c, f && /f/i.test(last.v)); continue;
    }
    if (!py && c === "/" && (!last || (last.k === "p" && !/^[)\]}]$/.test(last.v)) || (last.k === "id" && /^(return|typeof|case)$/.test(last.v)))) {
      let set = false; i++;
      while (i < src.length && (src[i] !== "/" || set)) { if (src[i] === "\\") i++; else if (src[i] === "[") set = true; else if (src[i] === "]") set = false; i++; }
      i++; push("id", "None"); continue;
    }
    WORD.lastIndex = OP.lastIndex = i;
    const w = WORD.exec(src);
    if (w) { push("id", w[0]); i += w[0].length; continue; }
    const o = OP.exec(src)[0];
    push("p", o); i += o.length;
  }
  return out;
}
const PAIR = { "(": ")", "[": "]", "{": "}" };
// The one select a page adds for the reader's own sign-in, and never for the page's key: its guard is checked in (3).
const OWN_SIGN_IN = { checkerSelect: "program_requirements.js" };
function reader(T, py) {
  const vars = {}, fns = {}, shut = [], call = [], open = [];
  T.forEach((t, i) => {
    if (t.k === "p" && PAIR[t.v]) open.push(i);
    call[i] = open.length ? open[open.length - 1] : -1;
    if (t.k === "p" && /^[)\]}]$/.test(t.v) && open.length) shut[open.pop()] = i;
  });
  T.forEach((t, i) => {
    const p = T[i - 1] || {}, n = T[i + 1] || {};
    if (t.k !== "id") return;
    if (n.k === "p" && n.v === "=" && p.v !== "." && !(t.v in vars)) vars[t.v] = i + 2;
    if (p.v === "function") fns[t.v] = i;
  });
  const past = (i) => (shut[i] === undefined ? T.length : shut[i]) + 1;
  const cross = (xs, ys) => { const o = new Set(); xs.forEach((x) => ys.forEach((y) => { if (o.size < 60) o.add(x + y); })); return Array.from(o); };
  // The strings of a list or tuple, or of the constant that holds one.
  function items(i) {
    if (T[i] && T[i].k === "id" && vars[T[i].v] !== undefined) i = vars[T[i].v];
    return T[i] && PAIR[T[i].v] ? T.slice(i + 1, shut[i]).filter((t) => t.k === "str").map((t) => t.v) : null;
  }
  function one(i, seen) {
    const t = T[i];
    let alts = [U], j = i + 1;
    if (!t) return [alts, i];
    if (t.k === "str") {
      alts = [t.v];
      if (py && T[j] && T[j].v === "." && T[j + 1].v === "join") { const list = items(j + 3); return [[list ? list.join(t.v) : U], past(j + 2)]; }
    } else if (t.v === "(") {
      alts = expr(i + 1, seen)[0]; j = past(i);
    } else if (t.v === "[") {
      j = past(i);
      if (T[j] && T[j].v === "." && T[j + 1].v === "join") return [[items(i).join((T[j + 3] || {}).v)], past(j + 2)];
    } else if (/^(!|-|not|await|new)$/.test(t.v)) return one(i + 1, seen);
    else if (t.k === "id" && T[j] && T[j].v === "(") {
      if (OWN_SIGN_IN[t.v]) alts = [""];
      else if (t.v === "encodeURIComponent") alts = expr(j + 1, seen)[0];
      else if (fns[t.v] !== undefined && seen.indexOf(t.v) < 0) alts = returned(t.v, seen);
      j = past(j);
    } else if (t.k === "id" && vars[t.v] !== undefined && seen.indexOf(t.v) < 0) alts = expr(vars[t.v], seen.concat(t.v))[0];
    while (T[j] && T[j].k === "p" && /^(\.|\?\.|\(|\[)$/.test(T[j].v)) { alts = [U]; j = /\./.test(T[j].v) ? j + 2 : past(j); }
    return [alts, j];
  }
  function returned(name, seen) {
    const body = T.findIndex((t, i) => i > fns[name] && t.v === "{" && call[i] === i), out = [];
    for (let i = body; i < shut[body]; i++) if (T[i].v === "return") out.push.apply(out, expr(i + 1, seen.concat(name))[0]);
    return out.length ? out : [U];
  }
  function sum(i, seen) {
    let [alts, j] = one(i, seen);
    for (;;) {
      const t = T[j] || {};
      if (t.k === "p" && t.v === "+") {
        const r = one(j + 1, seen);
        alts = cross(alts, r[0]); j = r[1];
      } else if (py && t.k === "str") {   // two strings side by side are one
        alts = cross(alts, [t.v]); j++;
      } else if (py && t.k === "p" && t.v === "%") {
        alts = alts.map((a) => a.replace(/%(\(\w+\))?[sdr]/g, U)); j = one(j + 1, seen)[1];
      } else return [alts, j];
    }
  }
  function expr(i, seen) {
    let [alts, j] = sum(i, seen);
    while (T[j] && /^(\|\||&&|\?\?|[!=]==?|[<>]=?|or|and|in|is)$/.test(T[j].v)) {
      const r = sum(j + 1, seen);
      alts = /^(\|\||\?\?|or)$/.test(T[j].v) ? alts.concat(r[0]) : r[0]; j = r[1];
    }
    if (T[j] && T[j].k === "p" && T[j].v === "?") { const a = expr(j + 1, seen), b = expr(a[1] + 1, seen); return [a[0].concat(b[0]), b[1]]; }
    if (py && T[j] && T[j].v === "if") { const c = expr(j + 1, seen); if (T[c[1]] && T[c[1]].v === "else") { const b = expr(c[1] + 1, seen); return [alts.concat(b[0]), b[1]]; } }
    return [alts, j];
  }
  // Constants that hold a request's address up to its select, worked out once each.
  const known = {};
  const address = (name) => (name in known ? known[name] : (known[name] = vars[name] !== undefined && expr(vars[name], [])[0].some((v) => NAMED.test(v) && /\?/.test(v))));
  return { T: T, call: call, shut: shut, past: past, address: address, expr: (i) => expr(i, []), constant: (name) => expr(vars[name], [])[0] };
}

// ── the requests a file makes to the eight tables ──
const NAMED = new RegExp("(^|/)(" + TABLES.join("|") + ")(\\?|$)");
const WRITES = /^(POST|PATCH|DELETE|PUT)$/;
function requests(src, lang) {
  if (lang === "sh") {
    return Array.from(src.matchAll(new RegExp("/(" + TABLES.join("|") + ")\\?([^\"'\\s`]*)", "g")))
      .map((m) => ({ t: m[1], q: m[2].replace(/%3E/g, ">"), line: src.slice(0, m.index).split("\n").length }));
  }
  const R = reader(tokens(src, lang === "py"), lang === "py"), T = R.T, out = [];
  T.forEach((t, i) => {
    const p = T[i - 1] || {}, n = T[i + 1] || {};
    let holds = t.k === "str" && NAMED.test(t.v);
    if (t.k === "id" && p.v !== "." && !/^(=|:|\()$/.test(n.v)) holds = R.address(t.v);
    if (!holds) return;
    const line = src.slice(0, t.at).split("\n").length;
    const add = (table, q, writes) => { if (!out.some((o) => o.t === table && o.q === q && o.line === line)) out.push({ t: table, q: q, writes: writes, line: line }); };
    // sb.from("table").select("…"), and a helper that takes the table and its columns side by side
    if (t.k === "str" && TABLES.indexOf(t.v) >= 0) {
      if (p.v === "(" && (T[i - 2] || {}).v === "from") {
        const s = R.past(i - 1);
        if (T[s] && T[s].v === "." && T[s + 1].v === "select") R.expr(s + 3)[0].forEach((c) => add(t.v, "select=" + c.replace(/\s/g, "")));
      } else if (n.v === "," && /_ANON$/.test((T[i - 2] || {}).v || "")) R.expr(i + 2)[0].forEach((c) => add(t.v, "select=" + c));
      return;
    }
    const open = R.call[i], inside = open < 0 ? [] : T.slice(open + 1, R.shut[open]);
    const writes = inside.some((x) => x.k === "str" && WRITES.test(x.v));
    const begins = t.k === "str" && p.v === "+" ? i - 2 : i - 1;   // `var base = REST + "/table?select=";`: its uses are read instead
    const holder = (T[begins] || {}).v === "=" || (T[begins - 1] || {}).v === "=";
    R.expr(i)[0].forEach((v) => {
      const m = NAMED.exec(v), at = m ? v.indexOf("?", m.index) : -1;
      if (!m || (at < 0 && writes)) return;   // a save to the table itself asks for nothing
      const q = at < 0 ? "" : v.slice(at + 1);
      if (!(holder && /(^|&)select=$/.test(q))) add(m[2], q, writes);
    });
  });
  return out;
}
// A request whose query is built from pairs (urlencode): the constant that holds its columns, by file.
const PAIRS = { "kb/_build_pathways_index.py": ["program_requirement_records", "SELECT"] };
// The columns one request names, or null where the source does not say.
function columns(r) {
  const out = []; let asked = false, plain = true;
  const name = (s) => { s = s.trim().replace(/^\w+:(?!:)/, "").replace(/(->|::).*$/, ""); if (!/^([a-z_][a-z_0-9]*|\*)$/.test(s)) plain = false; out.push(s); };
  r.q.split("&").forEach((part) => {
    const at = part.indexOf("="), k = part.slice(0, at).replace(/%3E/g, ">"), v = part.slice(at + 1);
    if (at < 0) return;
    if (k === "select") { asked = true; v.split(",").forEach(name); }
    else if (k === "order") v.split(",").forEach((o) => name(o.split(".")[0]));
    else if (/^(or|and|not\.or|not\.and)$/.test(k)) {
      const inside = Array.from(v.matchAll(/([a-z_][a-z_0-9]*)(?:->>?[\w']+)*\.(?:not\.)?(?:eq|neq|gte?|lte?|is|in|like|ilike|cs|cd|ov)\./g));
      if (!inside.length) plain = false;
      inside.forEach((m) => name(m[1]));
    } else if (!/^(limit|offset|on_conflict)$/.test(k)) name(k);
  });
  if (!asked && r.q.indexOf(U) === 0) plain = false;
  if (!asked && !r.writes) out.push("*");
  return plain ? out : null;   // a column whose name is worked out as the page runs is not read here
}
function faults(src, lang, pairs) {
  return requests(src, lang).map((r) => {
    if (pairs && r.t === pairs[0] && r.q === U) r.q = "select=" + reader(tokens(src, lang === "py"), lang === "py").constant(pairs[1])[0];
    const cols = columns(r);
    const off = cols && cols.filter((c) => LISTS[r.t].indexOf(c) < 0);
    return cols && !off.length ? null : r.line + ": " + r.t + (cols ? " is asked for " + (off[0] === "*" ? "every column" : off.join(", ")) : ": the columns cannot be read from the source (" + r.q.split(U).join("…").slice(0, 90) + ")");
  }).filter(Boolean);
}

// ── (4) worked examples ──
const says = (src, lang) => faults(src, lang || "js").join(" | ");
const good = [   // how many requests, the source, its language
  [1, 'fetch(REST + "/item_updates?select=id,body&order=created_at.desc&limit=5")'],
  [1, 'var COLS = "id,item_type," +\n "body"; get("item_updates?select=" + COLS + "&item_id=eq." + encodeURIComponent(x))'],
  [2, 'var base = REST + "/program_requirement_records?select=";\nget(base + "college,build:display->>build" + (fp ? ",fp:idx_fp" : "") + "&checks->>coverage=eq.true&or=(loaded_at.gte." + d + ",display.is.null)")'],
  [1, 'fetch(`${REST}/cobi_nav?select=kind,key&kind=eq.${k}`)'],
  [0, 'fetch(REST + "/cobi_nav", { method: "POST", body: b })'],
  [1, 'fetch(REST + "/item_raci?item_id=eq." + id, { method: "DELETE" })'],
  [1, 'sb.from("chatbox_credentials").select("unified_title, adopter_colleges").in("x", y)'],
  [1, 'rows = _get("program_source_registry?select=college,catalog_url,"\n  "procedure&college=eq.%s" % q(c))', "py"],
  [1, 'endpoint = (\n  f"{URL}/rest/v1/item_updates"\n  f"?select={COLS}&order=created_at.desc"\n)\nCOLS = "id,body"', "py"],
  [1, 'COLS = ("catalog_url", "catalog_year")\n_paged(SUPABASE_ANON, "program_source_registry", "college," + ",".join(COLS), {})', "py"],
  [1, 'curl "$REST/program_requirement_records?select=control_number&checks-%3E%3Ecoverage=eq.true"', "sh"],
];
good.forEach(([made, src, lang], n) => {
  const read = requests(src, lang || "js").length;
  check("(4) a request that names its columns passes (example " + (n + 1) + ")", read === made && says(src, lang) === "", read + " read; " + says(src, lang));
});
const bad = [
  ['fetch(REST + "/item_updates?select=*")', /every column/],
  ['fetch(REST + "/item_updates?order=created_at.desc")', /every column/],
  ['get(REST + "/item_raci")', /every column/],
  ['fetch(REST + "/item_updates?select=id,another_column")', /another_column/],
  ['var C = "id,another_column"; get("item_updates?select=" + C)', /another_column/],
  ['var u = "item_updates?select="; get(u + "id" + (x ? ",another_column" : ""))', /another_column/],
  ['function cols() { return "id,another_column"; } get("item_updates?select=" + cols() + "&limit=1")', /another_column/],
  ['get("item_updates?select=id&order=another_column.desc")', /another_column/],
  ['get("item_updates?select=id&another_column=eq.1")', /another_column/],
  ['get("item_updates?select=id&or=(another_column.is.null,id.gt.4)")', /another_column/],
  ['fetch(REST + "/item_raci?item_id=eq.1&select=another_column", { method: "PATCH" })', /another_column/],
  ['sb.from("item_updates").select("id, another_column")', /another_column/],
  ['get("item_updates?select=" + somewhereElse.COLS)', /cannot be read/],
  ['get("item_updates?" + build(q))', /cannot be read/],
  ['get("item_updates?select=id&or=" + encodeURIComponent("(and(another_column.eq." + q(a) + ",id.gte." + b + "))"))', /another_column/],
  ['get("item_updates?select=id&or=" + filters(q))', /cannot be read/],
  ['get("item_updates?select=id&" + key + "=eq.1")', /cannot be read/],
  ['x = _get("item_updates?select=id," "another_column")', /another_column/, "py"],
  ['x = _get(f"{URL}/rest/v1/item_updates?select={COLS}")\nCOLS = "id,another_column"', /another_column/, "py"],
  ['curl "$REST/item_updates?select=id,another_column"', /another_column/, "sh"],
];
bad.forEach(([src, want, lang], n) => check("(4) a request that asks for more is named (example " + (n + 1) + ")", want.test(says(src, lang)), says(src, lang)));

// ── (3) every request in the repo ──
// These run on the job's own key, which reads each table whole.
const JOBS = { "kb/_sync_program_checked.py": "SUPABASE_SERVICE_KEY" };
const LANG = { js: "js", mjs: "js", ts: "js", html: "html", py: "py", sh: "sh", yml: "sh" };
const files = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, maxBuffer: 1 << 28 }).toString().split("\0")
  .filter((f) => LANG[f.split(".").pop()] && !/^(tests|docs|node_modules|prototype|archive|kb\/(migrations|receipts))\//.test(f) && !/_data\.js$|_desc_[A-Z]\.js$/.test(f));
const ANY = new RegExp(TABLES.join("|"));
const seen = {}, wrong = [];
for (const f of files) {
  if (!fs.existsSync(path.join(ROOT, f))) continue;   // a folder CI's checkout leaves out; the readers named below must all be here
  const src = read(f);
  if (!ANY.test(src)) continue;
  const lang = LANG[f.split(".").pop()];
  if (JOBS[f]) { check("(3) " + f + " runs on the job's key alone", src.indexOf(JOBS[f]) >= 0 && !/ANON/.test(src)); continue; }
  const bits = lang === "html" ? Array.from(src.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)).map((m) => m[1]) : [src];
  bits.forEach((b) => {
    if (!ANY.test(b)) return;
    requests(b, lang === "html" ? "js" : lang).forEach((r) => { (seen[r.t] = seen[r.t] || {})[f] = 1; });
    faults(b, lang === "html" ? "js" : lang, PAIRS[f]).forEach((w) => wrong.push(f + ":" + w));
  });
}
check("(3) ⭐ every request asks for columns its table's list holds", wrong.length === 0, "\n     " + wrong.join("\n     ")
  + "\n     A page that shows one more column needs it granted by name in a migration of its own (kb/migrations), applied first. A name"
  + "\n     this cannot read is written as text, or as a named constant in the same file.");
const readers = (t) => Object.keys(seen[t] || {});
// Every file that reads one of them today, by table. CI's fast set runs this test when a file named here changes.
const EXPECT = {
  chatbox_credentials: ["college_briefing.js", "chatbox/supabase/functions/cpl-chat/index.ts", "kb/_sync_credential_catalog.py"],
  cobi_nav: ["nav_overlay.js", "admin.js"],
  factsheet_overrides: ["fact-sheet/factsheet_edit.js"],
  item_raci: ["raci.js", "card_raci.js", "master_report.js", "report_generator.js"],
  item_updates: ["raci.js", "card_updates.js", "activity_summaries.js", "annual_report.js", "master_report.js", "report_generator.js", "kb/_load_projects.py"],
  program_requirement_records: ["program_requirements.js", "cpl_pathways.js", "commons_canonical_lists.js", "college_cpl_workbook.js", "chatbox/smoke_test.sh",
    "chatbox/supabase/functions/cpl-chat/index.ts", "kb/_build_pathways_index.py", "kb/_harvest_gap_census.py", "scripts/catalog_framing.py"],
  program_source_registry: ["program_requirements.js", "cpl_pathways.js", "commons_canonical_lists.js", "college_cpl_workbook.js", "college_briefing.js",
    "kb/_build_pathways_index.py", "kb/_harvest_gap_census.py", "kb/_program_source_census.py", "kb/_program_sequence_ppm.py", "kb/_college_page_read.py",
    "kb/_course_outline_census.py", "kb/_program_requirements_college.py", "kb/_program_requirements_dated_reads.py", "kb/_program_requirements_pilot.py",
    "scripts/catalog_framing.py"],
  project_lifecycle: ["project_lifecycle.js", "raci.js", "workplan_goals.js", "activity_summaries.js", "kb/_load_projects.py"],
  cpl_funding_config: ["college_briefing.js", "chatbox/supabase/functions/cpl-chat/index.ts"],   // the funding page is read below
};
TABLES.forEach((t) => {
  const lost = (EXPECT[t] || ["(none listed)"]).filter((f) => readers(t).indexOf(f) < 0);
  check("(4) the requests to " + t + " are seen where they are made", lost.length === 0, "not seen in " + lost.join(", ") + "; seen in " + readers(t).join(", "));
});
// The funding page keeps its settings table's address in a name, so its requests are read here: one read, and one save that takes the curator's sign-in.
const fund = read("cpl_funding.js"), uses = Array.from(fund.matchAll(/\bCONFIG_URL\b(?! = )([^\n]*)/g)).map((m) => m[1]);
const asked = /^ \+ "\?(\w+)=eq\.default&select=([\w,]+)", \{$/.exec(uses[0] || "") || [];
check("(3) the funding page reads its settings row by the listed columns", uses.length === 2 && !!asked[2]
  && [asked[1]].concat(asked[2].split(",")).every((c) => LISTS.cpl_funding_config.indexOf(c) >= 0), uses.join(" | "));
check("(3) and its other request is the save, which goes out with the curator's sign-in",
  /applyWriteAuth\(headers\);\s*var readAt = CONFIG_AT;\s*fetch\(CONFIG_URL \+ [^\n]*\n\s*method: "PATCH", headers: headers,/.test(fund), uses[1]);
Object.keys(OWN_SIGN_IN).forEach((fn) => {
  const body = (new RegExp("function " + fn + "\\(h\\) \\{([\\s\\S]*?)\\n  \\}").exec(read(OWN_SIGN_IN[fn])) || [])[1] || "";
  check("(3) " + fn + " asks for more only where the headers carry the reader's own sign-in", /return h && h\.Authorization && h\.Authorization !== "Bearer " \+ h\.apikey \? .* : "";/.test(body), body.trim());
});

const failed = results.filter((r) => !r[1]);
results.forEach((r) => { if (!r[1]) console.log("FAIL - " + r[0] + ": " + (r[2] === undefined ? "" : r[2])); });
console.log("column_grants.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
process.exit(failed.length ? 1 : 0);
