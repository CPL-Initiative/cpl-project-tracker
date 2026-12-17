// The MAP website's stories the manager does not hold (scripts/stories_from_map_website.js; Sam, 2026-12-16: "we also
// have some new stories on the map website that aren't in the list yet. is there already an easy way to bring those in?").
//
// Guards:
//   1. the page's story list is read out of its base64 raw-HTML block; a line that does not parse is reported, not dropped;
//   2. a story is new only when its name matches no display name and no website-card name in the manager;
//   3. a new story becomes a Draft with consent untouched, the page's words, a key no row holds, and no email check tripped;
//   4. the SQL is INSERT only, ON CONFLICT DO NOTHING, and escapes an apostrophe;
//   5. a page with no story list says so (found false) instead of reporting "nothing new".
//
// Run: node tests/stories_from_map_website.test.js
const T = require("../scripts/stories_from_map_website.js");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const list = [
  { name: "Garet W.", photo: "https://example.org/a/garetw.png", credits: "15 Credits Received", creditType: "Industry Certification", transition: "Wastewater Technician \u2192 A.S. Degree", description: "Garet earned 15 credits.", quote: "I tried a few times.", college: "Santa Rosa College" },
  { name: "Daisy M.", photo: "https://example.org/a/Daisy.png", credits: "10 Credits Received", creditType: "Industry Certification", transition: "Microsoft Certified \u2192 College Student  ", description: "Daisy's certifications earned 10 credits.", quote: null, college: "San Bernardino Valley College" },
  { name: "Garet T.", photo: "http://example.org/plain.png", credits: null, creditType: "", transition: "a \u2192 b", description: "Another Garet.", quote: null, college: "Cabrillo College" }
];
function page(lines) {
  const html = "<style>.x{}</style><script>\n(function () {\n  var students = [\n\n" + lines.map((l) => "    " + l).join(",\n") + "\n  ];\n})();</script>";
  const b64 = Buffer.from(encodeURIComponent(html), "utf8").toString("base64");
  return "<p>[vc_row][vc_column][vc_raw_html]" + b64.slice(0, 40) + "<br />\n" + b64.slice(40) + "[/vc_raw_html][/vc_column][/vc_row]</p>";
}
const have = [{ k: "garet", n: "Garet W.", w: "Garet W." }, { k: "daisy", n: "Daisy R.", w: null }];

const s = T.students(page(list.map((r) => JSON.stringify(r)).concat(["{not json}"])));
check("1: the list is read from the encoded block", s.found && s.rows.length === 3 && s.rows[1].name === "Daisy M.", JSON.stringify(s).slice(0, 200));
check("1: a line that does not parse is reported", s.skipped.length === 1 && /not json/.test(s.skipped[0]), JSON.stringify(s.skipped));

const miss = T.missing(s.rows, have);
check("2: a held name is not new; a new name and a same-first-name story are", miss.map((r) => r.name).join("|") === "Daisy M.|Garet T.", miss.map((r) => r.name).join("|"));
check("2: a website-card name counts as held", T.missing(s.rows, [{ k: "x", n: "Someone E.", w: "daisy m" }]).every((r) => r.name !== "Daisy M."));

const rows = T.draftRows(miss, have, { cohort: "stories-web-test@bot", date: "Dec 16, 2026", modified: "2026-12-10", nextOrder: 39 });
check("3: each new story is a Draft, consent left to its default", rows.length === 2 && rows.every((r) => r.status === "Draft" && !("consent" in r)));
check("3: a taken key moves to the first name and last initial", rows[0].story_key === "daisy-m" && rows[1].story_key === "garet-t", rows.map((r) => r.story_key).join(","));
check("3: units come from the page's count; none stays null", rows[0].units === "10" && rows[1].units === null);
check("3: the path is trimmed and the card keeps the description when there is no quote", rows[0].path === "Microsoft Certified \u2192 College Student" && rows[0].web.quote === "Daisy's certifications earned 10 credits." && rows[0].quote === "");
check("3: a photo address that is not https is left out", rows[0].photo_url === "https://example.org/a/Daisy.png" && rows[1].photo_url === null);
check("3: the order continues from the number given", rows[0].display_order === 39 && rows[1].display_order === 40);
check("3: no row holds an email address", !/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(JSON.stringify(rows.map((r) => Object.assign({}, r, { updated_by: "" })))));

const sql = T.insertSql(rows);
check("4: INSERT only, ON CONFLICT DO NOTHING", /^insert into cpl_stories \(/.test(sql) && /on conflict \(story_key\) do nothing/.test(sql) && !/\b(update|delete)\b/i.test(sql.replace(/updated_by/g, "")));
check("4: an apostrophe is doubled", sql.indexOf("Daisy''s certifications") > 0 && sql.indexOf("MAP website''s") > 0);
check("4: no rows, no statement", T.insertSql([]) === "");

const none = T.students("<p>[vc_raw_html]" + Buffer.from(encodeURIComponent("<h1>CPL Success Stories</h1>")).toString("base64") + "[/vc_raw_html]</p>");
check("5: a page with no story list is not read as nothing new", none.found === false && none.rows.length === 0);

let bad = 0;
results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why == null ? "" : "  — " + String(why).slice(0, 400))); });
console.log("stories_from_map_website.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
process.exit(bad ? 1 : 0);
