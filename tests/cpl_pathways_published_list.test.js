// The front page of CPL Pathways opens on the published list of programs (kb/_build_pathways_index.py), then asks the
// table only for what changed since. Before (2026-12-27) every visit read the table 82 times, about 25 seconds.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const D = require("./cpl_pathways_drive.js");
const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8"), ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8"), SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); };

const LIST = { at: "2026-12-27T14:00:00Z", n: 3, counted: 2, colleges: ["Cerritos College", "Norco College"], awards: ["", "A.S. Degree"], platforms: { "Norco College": "courseleaf" },
  rows: [[0, "42158", "Field Ironworkers", 1, 0, 24, 3, 0, 24], [0, "50001", "Welding", 1, 0, 0, 2, 1, 9], [1, "60001", "Uncounted Program", 0, 0]] };
async function open(file, changes) {
  const w = new JSDOM('<body><div id="cpl-pathways-root"></div></body>', { runScripts: "outside-only", url: "https://example.org/#cpl-pathways" }).window, asked = [];
  w.eval(DATA); w.eval(ROEP); w.Element.prototype.scrollIntoView = function () {};
  const say = (body, ok) => Promise.resolve({ ok: ok !== false, status: ok === false ? 404 : 200, json: () => Promise.resolve(body) });
  w.fetch = (url) => {
    if (/pathways_index\.json/.test(url)) { asked.push("file"); return file ? say(file) : say(null, false); }
    if (/program_requirement_records\?/.test(url) && !/college=eq/.test(url)) { asked.push(url); return changes === "down" ? say(null, false) : say(/loaded_at\.gte/.test(url) ? changes || [] : []); }
    return say([]);
  };
  w.eval(SRC); D.withList(w);
  w.CPL_PATHWAYS_TAB.activate(); await settle();
  const root = w.document.getElementById("cpl-pathways-root");
  const cards = () => [...root.querySelectorAll(".cplpw-card-n")].map((n) => n.textContent);
  return { w, root, asked, cards, table: w.CPL_PATHWAYS_TAB._roepTable, reads: () => asked.filter((u) => u !== "file") };
}

(async () => {
  const a = await open(LIST);
  check("⭐ (a) the list and its counts come from the file, with one read of the table after it", a.asked[0] === "file" && a.reads().length === 1 && a.table.index.length === 3 && a.table.counted, a.asked);
  check("(a) that read asks for the rows loaded or confirmed since the file was written",
    decodeURIComponent(a.reads()[0]).includes('or=(loaded_at.gte."2026-12-27T14:00:00Z",and(checked.is.true,checked_at.gte."2026-12-27T14:00:00Z"))'), a.reads()[0]);
  // The second card, Credentials, reads a file of its own, closed in this test: it says TBA.
  check("⭐ (a) every program figure stands at once", a.cards().join() === "3,TBA,1,2,1", a.cards());
  D.chooseCollege(a.w, a.root, "Cerritos College"); await settle();
  check("(a) a college lists its own", D.listTitles(a.root).includes("Field Ironworkers") && !D.listTitles(a.root).includes("Uncounted Program"), D.listTitles(a.root));
  check("(a) a program with no counts yet has none, not zero", a.table.index[2].counts === undefined && a.table.index[2].award === null);

  // The table answers the counts in its own key order: equal figures are no change, and the page is not drawn again.
  const same = [{ college: "Cerritos College", control_number: "42158", program_title: "Field Ironworkers", award: "A.S. Degree", checked: false, counts: { here: 24, adopt: 3, courses: 24, consider: 0 } }];
  const b = await open(LIST, same);
  check("(b) a row read again with the same figures changes nothing", b.table.index[0].counts.courses === 24 && b.table.index[0] !== same[0]);

  const c = await open(LIST, [Object.assign({}, same[0], { checked: true, counts: { here: 20, adopt: 3, courses: 24, consider: 0 } }),
    { college: "Cerritos College", control_number: "49999", program_title: "Loaded a Minute Ago", award: "Certificate", checked: false, counts: null }]);
  check("⭐ (c) a record confirmed or changed since the file reads as it is now", c.table.index[0].checked === true && c.table.index[0].counts.here === 20);
  D.chooseCollege(c.w, c.root, "Cerritos College"); await settle();
  check("⭐ (c) a program loaded since is listed, in its place", c.table.index.length === 4 && c.table.index[1].program_title === "Loaded a Minute Ago" && D.listTitles(c.root).includes("Loaded a Minute Ago"));

  // A changed row is marked low by the file's own rule: under its line, or a flag it names, whatever the bar (Sam, 2026-12-28).
  const HAND = { code: "hand_filed_low_confidence", words: "Filed by hand." }, FEW = { code: "low_course_match", words: "Few of its courses match." };
  const row = (n, bar, flags) => ({ college: "Cerritos College", control_number: n, program_title: "Program " + n, award: "Certificate", checked: false, counts: null, bar, flags });
  const marks = async (rule) => { const g = await open(Object.assign({}, LIST, rule), [row("70001", 75, [HAND, FEW]), row("70002", 75, [FEW]), row("70003", 69, null), row("70004", 70, null)]);
    const got = g.table.index.filter((r) => /^7000/.test(r.control_number)).map((r) => (r.low ? r.control_number + " " + r.low.bar + " " + r.low.says.join(" ") : "")).filter(Boolean); g.w.close(); return got; };
  const now = await marks({ low_under: 70, low_codes: ["hand_filed_low_confidence"] }), old = await marks({ low_under: 70 });
  check("⭐ (c) a record filed by hand under 80 is marked low at a bar of 75, with its flag; another at 75 is not", now.join("|") === "70001 75 Filed by hand. Few of its courses match.|70003 69 ", now);
  check("(c) a list written before the flag was named still marks by its line", old.join("|") === "70003 69 ", old);

  const d = await open(LIST, "down");
  check("⭐ (d) with the database closed the list still stands", d.table.index.length === 3 && !d.table.error, d.table.error);

  const e = await open(null), f = await open({ rows: "no" });
  check("⭐ (e) with no file, or a broken one, the table is read as before", [e, f].every((x) => x.reads().length && !/loaded_at/.test(x.reads()[0])), [e.reads()[0], f.reads()[0]]);

  [a, b, c, d, e, f].forEach((x) => x.w.close());
  let bad = 0;
  for (const [n, ok, why] of results) if (!ok) { bad++; console.log("FAIL " + n + (why !== undefined ? "  [" + JSON.stringify(why).slice(0, 300) + "]" : "")); }
  console.log((results.length - bad) + "/" + results.length + " checks passed: CPL Pathways published list");
  process.exit(bad ? 1 : 0);
})();
