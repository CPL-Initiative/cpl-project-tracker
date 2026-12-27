// One reader for the Commons file (the List norms, "never a second reader"; 2026-11-04). A List on the shared engine reads
// kb/status/commons.json through CPL_COMMONS_LIST.readCommons, so one fetch serves every List and page in a visit.
// Guards:
//   (1) the Programs List reads it there and nowhere else, and the modules that once kept a read of their own hold none:
//       exhibits.js (its List left on December 27, 2026) and cr_progress.js, which is gone;
//   (2) the engine's reader: a fresh read fetches once and later readers share it; a failed read rejects with its words
//       and is not kept, so the next read tries again.
// Run from repo root: `npm test` (or `node tests/commons_one_reader.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const LIST = fs.readFileSync("commons_list.js", "utf8"), PR = fs.readFileSync("program_requirements.js", "utf8");
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
check("(1) the Programs List reads the Commons file through the engine's reader, and nowhere else", /CLM\.readCommons\(true\)/.test(PR)
  && !/status\/commons\.json["'?]/.test(code(PR)));   /* its one other mention is the words of a failed read */
check("(1) Exhibits holds no read of the Commons file", !/status\/commons\.json/.test(code(fs.readFileSync("exhibits.js", "utf8"))));
check("(1) the retired Common CR Reference progress module is gone", !fs.existsSync("cr_progress.js"));

(async function () {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.org/", runScripts: "dangerously" });
  const w = dom.window; let n = 0, fail = true;
  w.fetch = function () { n++; return Promise.resolve(fail ? { ok: false, status: 503, json: () => Promise.resolve({}) }
    : { ok: true, status: 200, json: () => Promise.resolve({ written_at: "2026-11-04T00:00:00Z", rows: [{ key: "cr" }] }) }); };
  const e = w.document.createElement("script"); e.textContent = LIST; w.document.body.appendChild(e);
  const R = w.CPL_COMMONS_LIST.readCommons;
  let err = null;
  await R(true).catch((x) => { err = x; });
  check("(2) a failed read rejects with its words", !!err && /answered 503/.test(err.message), err && err.message);
  fail = false;
  const a = await R();
  check("(2) a failed read is not kept: the next read fetches again", n === 2 && Array.isArray(a.rows), String(n));
  const b = await R();
  check("(2) a later reader shares the read: no second fetch", n === 2 && b === a, String(n));
  await R(true);
  check("(2) a fresh read fetches once more", n === 3, String(n));

  let pass = 0;
  results.forEach(([nm, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + nm + (ok || !why ? "" : "\n     " + why)); if (ok) pass++; });
  console.log("\ncommons_one_reader: " + pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((x) => { console.error(x); process.exit(1); });
