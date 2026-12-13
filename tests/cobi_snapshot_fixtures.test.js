// The snapshot tool answers COBI's Supabase reads from fixture files. These guard the two parts that decide what a
// view sees: the PostgREST reader (a filter it misreads shows a view the wrong rows) and the long-text marker (a
// shortened source text must read back at its real length, or a view's word count and "Read N words" line lie).
const { applyQuery, expandLens } = require("../scripts/cobi_snapshot.js");
let fails = 0;
function check(name, ok) { console.log((ok ? "PASS " : "FAIL ") + name); if (!ok) fails++; }

const rows = [
  { id: "a", status: "draft", home: null, made: "2026-12-01" },
  { id: "b", status: "published", home: "web", made: "2026-12-03" },
  { id: "c", status: "retired", home: "web", made: "2026-12-02" },
];
const U = "https://x.supabase.co/rest/v1/cpl_library?select=*";
const ids = (r) => r.map((x) => x.id).join("");

check("eq filters", ids(applyQuery(rows, U + "&status=eq.published")) === "b");
check("neq filters", ids(applyQuery(rows, U + "&status=neq.retired")) === "ab");
check("is.null filters", ids(applyQuery(rows, U + "&home=is.null")) === "a");
check("not.is.null filters", ids(applyQuery(rows, U + "&home=not.is.null")) === "bc");
check("in filters, quoted or bare", ids(applyQuery(rows, U + '&status=in.("draft",retired)')) === "ac");
check("order desc", ids(applyQuery(rows, U + "&order=made.desc")) === "bca");
check("limit and offset", ids(applyQuery(rows, U + "&order=made.asc&offset=1&limit=1")) === "c");
check("an unknown operator keeps rows, never drops them", applyQuery(rows, U + "&status=fts.word").length === 3);

const e = expandLens({ sources: [{ text: "abc", text_len: 10 }], note: "x" });
check("a _len marker restores the length", e.sources[0].text.length === 10 && e.sources[0].text.startsWith("abc"));
check("the marker itself is removed", !("text_len" in e.sources[0]));
check("other fields pass through", e.note === "x");

process.exit(fails ? 1 : 0);
