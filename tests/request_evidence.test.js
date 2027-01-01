// A request that carries its evidence (library/adopt/evidence/, evidence.js, and Evidence for the college in the
// Catalog's request form). Sam, 2026-12-28: "the request would be strong if it came to the college showing the skill and
// slo/objective alignment and confidence score".
//
// Reads the repository's own files, as a visitor's browser would, for one real course: AJ 162, Ethical Hacking, at Allan
// Hancock College. Guards:
//   A. The table: every quote is CPL-AI's or the outline's, word for word; the rows stand best first, and in each the outcomes
//      and objectives lead; the overall number is the average of the rows; the count is of the course's skill areas, because
//      CPL-AI drew them from the outline.
//   B. A missing side says so and scores 0; the outline naming the certification, and the colleges that credit it, are said.
//   C. No comparison, or one with no skill areas: said plainly, both lists side by side, and no score anywhere.
//   D. ⭐ The comparison is found through the Catalog's own join: half of its cards carry a title CPL-AI does not, and eight
//      of its colleges another name. A title match told those colleges that nothing had been compared.
//   E. ⭐ A file that cannot be read never becomes a claim ("No college gives CPL for it yet", "has not compared").
//   F. The ratings file, on its one rule: the score is how much of what the course asks for the certification covers, and one
//      that goes deeper covers it in full. Every row is one of CPL-AI's, its reason agrees with its score, and it shades only
//      words a quote holds.
//   G. Both requests, to evaluate and to adopt, show the same page small, for the course named, with its link; nothing is
//      sent by looking. ⭐ Ask Sierra's button floats over the form's corner; it once lay over a row's score, and over the
//      form's last lines for good.
//
// Run: node tests/request_evidence.test.js
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const json = (f) => JSON.parse(read(f));
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }

const BASE = "https://cpl-initiative.github.io/cpl-project-tracker/library/adopt/";
const DRAFT = read("library/adopt/exhibit_draft.js"), JS = read("library/adopt/evidence.js"), PAGE = read("library/adopt/evidence/index.html");
const AI = json("library/adopt/adopt_ai.json"), DATA = json("library/adopt/adopt_data.json"), MORE = json("library/adopt/adopt_more.json"), RATED = json("library/adopt/evidence/ratings.json");
const SHARDS = {};
function shard(code) { return SHARDS[code] || (SHARDS[code] = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, "kb/cpl_ai/hosted/shards", code + ".json.gz"))).toString("utf8"))); }
// The outcomes and objectives AJ 162's outline states (course_outcomes, read November 18, 2026). They are not in this repository.
const SLO = ["AJ 162 SLO1 - Have basic understanding of threat and vulnerability management with 70% accuracy.", "AJ 162 SLO2 - Have basic understanding of Cyber incident response with 70% accuracy.",
  "AJ 162 SLO 3-  Have basic understanding of security architectures with 70% accuracy."];
const OBJ = ["identify common tools and techniques for network reconnaissance.", "describe wireless hacking and tools used by hackers and security professionals.",
  "identify common techniques used by hackers to extract valid user accounts or poorly protected resource shares.", "identify the vulnerabilities of Microsoft Windows, Novel NetWare, and Unix operating systems.",
  "detect devices on the network using port scanning, ping sweeping, and tracerouting techniques.", "use information-gathering tools like traceroute, hping, and nmap to discover access paths through routers and firewalls.",
  "identify remote control insecurities and implement countermeasures such as using strong encryption for session traffic, and strong password for authentication.",
  "identify the most common vulnerabilities discovered on the Internet.", "identify various cryptography attacks and the tools used to conduct these attacks.", "identify the tools used to attack Web servers."];
const ROWS = ["slo", "objective"].map((kind) => ({ course_code: "AJ 162", course_title: "Ethical Hacking", kind, outcomes: kind === "slo" ? SLO : OBJ,
  source_url: "https://hancockcollege.curriqunet.com/DynamicReports/AllFieldsReportByEntity/8593?entityType=Course&reportId=296", source_kind: "course_outline", read_run: 1, loaded_at: "2026-11-18T10:32:55.65956+00:00" }));

const CATALOG_FILES = { "adopt_data.json": DATA, "adopt_more.json": MORE, "adopt_ai.json": AI, "credential_skills.json": json("library/adopt/credential_skills.json"), "ratings.json": RATED };
// opts.no: a pattern of addresses that cannot be read. opts.files: other contents for a file.
const SENT = [];  // the headers of every call to the database, in every page this file opens
function serve(w, opts, asked) {
  w.TextDecoder = TextDecoder;
  w.fetch = function (url, init) {
    asked.push((init && init.method) || "GET", String(url));
    if (/supabase\.co/.test(url)) SENT.push((init && init.headers) || {});
    const name = new URL(String(url), BASE).pathname.split("/").pop();
    if (opts.no && opts.no.test(url)) return Promise.resolve({ ok: false, status: 503, json: () => Promise.reject(new Error("503")) });
    if (/map_college_contacts_pub/.test(url)) return Promise.resolve({ ok: true, json: () => Promise.resolve([{ college: "Allan Hancock College", cpl_coordinator_email: "cpl@example.edu,\nsecond@example.edu" }, { college: "Mt. San Antonio College", cpl_coordinator_email: "ask in person" }]) });
    if (/course_outcomes/.test(url)) return Promise.resolve({ ok: true, json: () => Promise.resolve(/Allan%20Hancock/.test(url) && /AJ%20162/.test(url) ? opts.rows || ROWS : []) });
    if (/\.json\.gz$/.test(name)) return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(Buffer.from(JSON.stringify(shard(name.replace(".json.gz", ""))))) });
    const own = /\/evidence\/ratings\/([a-z0-9]+\.json)$/.exec(new URL(String(url), BASE).pathname), held = own && "library/adopt/evidence/ratings/" + own[1];
    const body = (opts.files || {})[name] || CATALOG_FILES[name] || (held && fs.existsSync(held) ? json(held) : null);
    return Promise.resolve(body ? { ok: true, json: () => Promise.resolve(body) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
}
const LETTER = read("cpl_letter.js"), LINKS = read("outline_links.js") + "\n" + read("outcome_read_order.js"), KEY = read("cpl_api.js");  // the page loads all four (evidence/index.html)
const FROM = "Object.defineProperty(document, 'currentScript', { value: { src: '" + BASE + "evidence.js' }, configurable: true });";
const txt = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
const q = (credential, issuer, course, college) => ({ credential, issuer, college: college || "Allan Hancock College", course: course === undefined ? "AJ 162" : course });
const address = (o) => "?" + Object.keys(o).filter((k) => o[k]).map((k) => k + "=" + encodeURIComponent(o[k])).join("&");
async function open(ask, opts) {
  const asked = [], w = new JSDOM(PAGE, { url: BASE + "evidence/" + address(ask), runScripts: "outside-only", pretendToBeVisual: true }).window;
  serve(w, opts || {}, asked);
  if (opts && opts.clip) Object.defineProperty(w.navigator, "clipboard", { value: opts.clip, configurable: true });
  w.eval(KEY); w.eval(DRAFT); w.eval(LETTER); w.eval(LINKS); w.eval(FROM + JS);
  const m = await w.CPL_EVIDENCE.start();
  return { w, d: w.document, m, asked, E: w.CPL_EVIDENCE, body: w.document.getElementById("ev-body") };
}
const rowsOf = (d) => [...d.querySelectorAll(".ev-tbl tbody tr")];
const quotes = (n) => [...n.querySelectorAll(".ev-q")].map((s) => { const b = s.querySelector("b"); return { part: b ? b.textContent : "", t: s.textContent.slice(b ? b.textContent.length + 1 : 0) }; });
const bare = (s) => String(s).replace(/^\s*[“"]/, "").replace(/[”"]\s*$/, "").replace(/\s+/g, " ").trim();
const mean = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
const PARTS = ["Outcome", "Objective", "Description", "Assignment", "Elsewhere in the outline"];

(async () => {
  /* A. SecurityX */
  let p = await open(q("CompTIA SecurityX", "CompTIA")), d = p.d, rows = rowsOf(d);
  const pair = shard("comptia2").pairs.find((x) => x.id === "comptia2_ccc000648528"), rated = RATED.pairs[pair.id].rows;
  check("A the title is a statement: the certification, then the course", txt(d.querySelector("h1")) === "CPL for CompTIA SecurityX in AJ 162, Ethical Hacking" && /^Allan Hancock College, 3 units$/.test(txt(d.getElementById("ev-where"))), txt(d.querySelector("h1")));
  check("⭐ A the count is of the course's skill areas", txt(d.querySelector(".ev-says")) === "CPL-AI found all " + pair.domains.length + " of the course’s skill areas in the certification.", txt(d.querySelector(".ev-says")));
  const scores = rows.map((r) => Number(txt(r.querySelector(".ev-c > b"))));
  check("⭐ A the overall confidence is the average of the rows, and the page says so", rows.length === pair.domains.length && scores.every((n) => n >= 0 && n <= 100)
    && txt(d.querySelector(".ev-meter-h")) === "Overall confidence " + mean(scores) + " of 100" && /The average of the 10 rows below\. AI rated each row from its quotes\. Faculty decide\./.test(txt(d.querySelector(".ev-meter"))), scores.join() + " " + txt(d.querySelector(".ev-meter-h")));
  check("A each bar is as long as its number", rows.every((r, i) => r.querySelector(".ev-bar i").style.width === scores[i] + "%"));
  const course = shard("comptia2").courses[pair.course];
  function verbatim(rs, pr) {
    return rs.map((r) => {
      const dom = pr.domains.find((x) => x.name === txt(r.querySelector("th"))), cells = r.querySelectorAll("td"), extra = (RATED.pairs[pr.id].rows[dom.name] || {}).asks;
      const cert = dom.credentialEvidence.map(bare), outl = dom.courseEvidence.map(bare).concat(extra ? [bare(extra)] : []);
      const a = quotes(cells[0]).map((x) => x.t), b = quotes(cells[1]).map((x) => x.t), as = (xs) => xs.map((t) => "“" + t + "”").sort().join("|");
      return (dom.credentialCovered ? as(cert) === a.slice().sort().join("|") : !a.length) && as(outl) === b.slice().sort().join("|") ? "" : dom.name;
    }).filter(Boolean);
  }
  check("⭐ A every quote stands word for word, on its own side", !verbatim(rows, pair).length, verbatim(rows, pair).join());
  const lead = rows.map((r) => PARTS.indexOf(quotes(r.querySelectorAll("td")[1])[0].part)), inRow = rows.every((r) => { const ps = quotes(r.querySelectorAll("td")[1]).map((x) => PARTS.indexOf(x.part)); return ps.every((n, i) => n >= 0 && (!i || n >= ps[i - 1])); });
  check("⭐ A the rows stand best first, and among equals what the course asks for first", new Set(scores).size > 3 && scores.every((n, i) => !i || n < scores[i - 1] || (n === scores[i - 1] && lead[i] >= lead[i - 1])), scores.join() + " · " + lead.join());
  check("⭐ A in each row the outcomes come first, then the objectives, then the rest", inRow && lead.includes(0) && lead.includes(1), lead.join());
  check("⭐ A the scale says what 0, 50 and 100 mean, in the ratings file's words", [...d.querySelectorAll(".ev-marks li")].map(txt).join("|") === ["0", "50", "100"].map((k) => k + " " + RATED.scale[k]).join("|"), [...d.querySelectorAll(".ev-marks li")].map(txt).join(" | "));
  check("A an outcome is called an outcome, and the description the description", quotes(d.querySelector(".ev-tbl")).every((x) => {
    const t = x.t.slice(1, -1), has = (xs) => xs.some((y) => bare(y) === t);
    return !x.part || (x.part === "Outcome" ? has(SLO) : x.part === "Objective" ? has(OBJ) : x.part === "Description" ? course.description.replace(/\s+/g, " ").includes(t) : !has(SLO) && !has(OBJ));
  }));
  const marks = [...d.querySelectorAll(".ev-tbl mark")];
  check("A the shaded words are the ratings file's own", marks.length >= rows.length && rows.every((r) => [...r.querySelectorAll("mark")].every((k) => rated[txt(r.querySelector("th"))].shade.includes(k.textContent))), String(marks.length));
  check("A what no row quotes is listed for faculty to read", /Other outcomes and objectives/.test(txt(p.body)) && [...d.querySelectorAll(".ev-rest li")].every((li) => OBJ.concat(SLO).map(bare).includes(txt(li)) && !txt(d.querySelector(".ev-tbl")).includes(txt(li))));
  check("A the outcomes are the college's own words, with the day they were read", /The outcomes and objectives are the college’s own words, read November 18, 2026\./.test(txt(d.querySelector(".ev-rows"))), txt(d.querySelector(".ev-rows > .ev-note")));
  check("⭐ A a certification no college credits says so, in the Catalog's own sense of it", /No college gives CPL for it yet Allan Hancock College would be the first on record in the Mapping Articulated Pathways \(MAP\) platform\./.test(txt(d.querySelector(".ev-who"))
    .replace("yetAllan", "yet Allan")), txt(d.querySelector(".ev-who")));
  check("A Faculty decide closes the page, with CPL-AI's credit line and caveat word for word", txt(p.body.lastElementChild.querySelector("h2")) === "Faculty decide" && txt(d.querySelector(".ev-credit")) === AI.credit + " " + AI.caveat, txt(d.querySelector(".ev-credit")));
  check("⭐ A the word match is never read, and nothing is sent", !p.asked.some((u) => /adopt_align/.test(u)) && !p.asked.some((u) => /^(POST|PATCH|PUT|DELETE)$/.test(u)), p.asked.join(" ").slice(0, 300));
  const seen = d.body.cloneNode(true);
  seen.querySelectorAll("script, style").forEach((n) => n.remove());
  const words = txt(seen) + " " + [...seen.querySelectorAll("[title], [aria-label], [alt]")].map((n) => ["title", "aria-label", "alt"].map((k) => n.getAttribute(k) || "").join(" ")).join(" ");
  check("A no internal name reaches the page, and no heading asks", !/\bSky\b|COBIx|\bCOBI\b|\bSam\b/.test(words) && ![...d.querySelectorAll("h1,h2,h3")].some((h) => /^(How|What|Which|Where|When|Why|Who)\b/.test(txt(h))), [...d.querySelectorAll("h1,h2,h3")].map(txt).join(" | "));

  /* B. PenTest+ */
  p = await open(q("CompTIA PenTest+", "CompTIA")); d = p.d; rows = rowsOf(d);
  const pen = shard("comptia11").pairs.find((x) => x.id === "comptia11_ccc000648528"), gone = pen.domains.filter((x) => !x.credentialCovered).map((x) => x.name);
  check("⭐ B the count leaves out what the certification does not show", txt(d.querySelector(".ev-says")) === "CPL-AI found " + (pen.domains.length - gone.length) + " of the course’s " + pen.domains.length + " skill areas in the certification." && gone.length > 0, txt(d.querySelector(".ev-says")));
  const empty = rows.filter((r) => /Not found in the certification/.test(txt(r.querySelectorAll("td")[0])));
  check("⭐ B a missing area says so and scores 0", empty.map((r) => txt(r.querySelector("th"))).sort().join() === gone.slice().sort().join() && empty.every((r) => txt(r.querySelector(".ev-c > b")) === "0"), empty.map(txt).join(" / "));
  check("B every quote stands word for word here too", !verbatim(rows, pen).length, verbatim(rows, pen).join());
  const card = DATA.credentials.find((c) => c.t === "CompTIA PenTest+"), listed = [...d.querySelectorAll(".ev-who li")];
  check("⭐ B the outline names the certification, and the colleges that credit it are the Catalog's", /The outline names this certification: “[^”]*Pentest\+[^”]*”/.test(txt(d.querySelector(".ev-named"))) && listed.length === card.a.length
    && txt(d.querySelector(".ev-who h2")) === card.a.length + " colleges give CPL for it already" && card.a.every((a) => listed.some((li) => txt(li).startsWith(DATA.colleges[a[0]][0] + ", "))), txt(d.querySelector(".ev-who")));
  check("B an exam that changed since the comparison is said", /The exam has changed since\. CPL-AI read the outline of exam PT0-002; the issuer’s page now lists /.test(txt(d.querySelector(".ev-exam"))), txt(d.querySelector(".ev-exam")));

  /* C. Nothing to score */
  p = await open(q("Certified Ethical Hacker (CEH)", "EC-Council")); d = p.d;
  check("⭐ C no comparison: said plainly, and no score", txt(d.querySelector(".ev-says")) === "CPL-AI has not compared this certification with the course, so this page gives no confidence score." && !d.querySelector(".ev-meter, .ev-bar, .ev-tbl, .ev-credit"), txt(d.querySelector(".ev-says")));
  const two = [...d.querySelectorAll(".ev-two")[0].children];
  check("⭐ C the issuer's skills and the course's outcomes stand side by side", txt(two[0].querySelector("h2")) === "Skills the issuer publishes" && two[0].querySelectorAll("li").length > 5 && [...two[1].querySelectorAll("li")].map(txt).join("|") === SLO.concat(OBJ).map(bare).join("|"), txt(two[0]).slice(0, 200));
  const bareAt = (() => { for (const [t, certs] of Object.entries(AI.by_exhibit)) for (const c of certs) for (const k in c.by_college) { const r = c.by_college[k].find((x) => x[4] === 0); if (r && /^\d+$/.test(k) && c.by_college[k].filter((x) => x[0] === r[0]).length === 1 && certs.length === 1 && DATA.credentials.some((y) => y.t === t)) return [t, k, r]; } })();
  p = await open(q(bareAt[0], (DATA.credentials.find((c) => c.t === bareAt[0]) || {}).i, bareAt[2][0], DATA.colleges[bareAt[1]][0]));
  check("⭐ C a comparison with no skill areas never reads as all of them found", /compared the two and listed no skill areas, so this page gives no confidence score\./.test(txt(p.d.querySelector(".ev-says"))) && !/\b0 of\b|all 0/.test(txt(p.body)), txt(p.d.querySelector(".ev-says")));

  /* D. The Catalog's join */
  const at = (t, k, rate) => AI.by_exhibit[t].flatMap((c) => (c.by_college[k] || []).map((r) => [c, r])).filter((x) => !rate || x[1][4] > 0).sort((x, y) => x[1][2] - y[1][2] || y[1][3] / (y[1][4] || 1) - x[1][3] / (x[1][4] || 1))[0];
  const col = (name) => String(DATA.colleges.findIndex((c) => c[0] === name));
  const ase = "ASE A5: Brakes", mtsac = "Mt. San Antonio College";
  const best = at(ase, col(mtsac), true);
  p = await open(q(ase, "National Institute for Automotive Service Excellence (ASE)", best[1][0], mtsac));
  check("⭐ D a card CPL-AI titles another way still finds its comparison, at a college it names another way", p.m.compared && p.m.total === best[1][4] && p.m.matched === best[1][3] && best[0].title !== ase && !Object.values(shard(best[0].code).courses).some((c) => c.college === mtsac), JSON.stringify(best[1]));
  check("⭐ D and says what the comparison is with", txt(p.d.querySelector(".ev-named")).startsWith("The comparison is with " + best[0].title + "."), txt(p.d.querySelector(".ev-named")));
  check("D the title keeps the Catalog's own name for it", txt(p.d.querySelector("h1")).startsWith("CPL for " + ase + " in " + best[1][0]), txt(p.d.querySelector("h1")));
  check("⭐ D a pair no one rated shows its quotes without a confidence, and claims no added outcome", p.m.overall === null && rowsOf(p.d).length === best[1][4] && !p.d.querySelector(".ev-meter, .ev-c") && p.d.querySelectorAll(".ev-tbl thead th").length === 3 && !/this page adds|each rating/.test(txt(p.body)), txt(p.d.querySelector(".ev-rows > .ev-note")));
  const food = "Food Handler Card", fk = Object.keys(AI.by_exhibit[food][0].by_college).find((k) => /^\d+$/.test(k) && at(food, k, true));
  p = await open(q(food, "California Department of Public Health (CDPH)", "", DATA.colleges[fk][0]));
  check("⭐ D a related certification is called related", txt(p.d.querySelector(".ev-named")).startsWith("The comparison is with a related certification, " + AI.by_exhibit[food][0].title + "."), txt(p.d.querySelector(".ev-named")));
  check("D with no course named, the college's strongest", p.m.code === at(food, fk)[1][0], p.m.code);
  p.d.getElementById("ev-copy").click();  // jsdom has no clipboard, so the link itself is shown
  const passed = p.d.querySelector("#ev-copied a");
  check("⭐ D and the link passed on names the course the reader saw", !!passed && passed.href.startsWith(BASE + "evidence/?credential=") && passed.href.endsWith("&course=" + encodeURIComponent(p.m.code)) && txt(p.d.getElementById("ev-copied")).includes(passed.href) && p.d.getElementById("ev-catalog").href === passed.href.replace("/evidence/?", "/?"), txt(p.d.getElementById("ev-copied")) + " · " + p.d.getElementById("ev-catalog").href);
  const rda = MORE.held.find((c) => c.ai && AI.by_exhibit[c.t]), rk = Object.keys(AI.by_exhibit[rda.t][0].by_college).find((k) => /^\d+$/.test(k));
  p = await open(q(rda.t, rda.i, "", DATA.colleges[rk][0]));
  check("⭐ D one the Catalog is still reviewing never reads as credited nowhere", txt(p.d.querySelector(".ev-who h2")) === "A college may give CPL for it already" && !/No college (?:credits|gives CPL for) it|the first on record/.test(txt(p.body)), txt(p.d.querySelector(".ev-who")));

  const loose = (t) => t.replace(/([A-Z]) ?0+(?=\d)/, "$1"), zero = (() => { for (const [t, certs] of Object.entries(AI.by_exhibit)) for (const c of certs) for (const k in c.by_college) { const r = c.by_college[k].find((x) => /^[A-Z]+ 0\d/.test(x[0]) && x[4] > 0); if (r && /^\d+$/.test(k) && certs.length === 1 && c.by_college[k].filter((x) => loose(x[0]) === loose(r[0])).length === 1 && DATA.credentials.some((y) => y.t === t)) return [t, k, r]; } })();
  p = await open(q(zero[0], (DATA.credentials.find((c) => c.t === zero[0]) || {}).i, loose(zero[2][0]), DATA.colleges[zero[1]][0]));
  check("⭐ D a course's code finds its comparison however it is written", loose(zero[2][0]) !== zero[2][0] && p.m.compared && p.m.code === zero[2][0], loose(zero[2][0]) + " for " + zero[2][0] + ": " + p.m.code);
  const key = (t) => String(t || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9+#]+/g, ""), others = new Set(DATA.credentials.concat(MORE.held).map((c) => key(c.t)));
  const byTitle = {};
  MORE.harvested.forEach((c) => { const t = key(c.t); if (!others.has(t)) (byTitle[t] = byTitle[t] || []).push(c); });
  const twin = Object.values(byTitle).map((cs) => [cs[0], cs.find((c) => key(c.i) !== key(cs[0].i))]).find((x) => x[1]);
  const said = [];
  for (const c of twin) { p = await open(q(c.t, c.i, "")); said.push(p.m && p.m.issuer); }
  check("⭐ D two cards of one title: the link's issuer says which", said.join("|") === twin.map((c) => c.i).join("|") && said[0] !== said[1], twin[0].t + ": " + said.join(" | "));
  p = await open(q(twin[0].t, "An Issuer Neither Names", ""));
  check("⭐ D and with neither's issuer it guesses at none", !p.m && /does not hold the certification or the college this link names/.test(txt(p.body)), txt(p.body).slice(0, 120));

  /* The Catalog keeps a college's first courses and ends "; and 3 more": said once here (it read "and and 3 more"). And a certification
     whose skills stand under another issuer's name alone shows them, as its page on CPL Pathways does: the NREMT's for EMT. */
  const cut = DATA.credentials.find((c) => (c.a || []).some((a) => /\d: [^]*; and \d+ more$/.test(a[2] || "")));
  if (cut) {
    p = await open(q(cut.t, cut.i, "", DATA.colleges[cut.a[0][0]][0]));
    const row = cut.a.find((a) => /\d: [^]*; and \d+ more$/.test(a[2])), n = /; and (\d+) more$/.exec(row[2])[1], li = [...p.d.querySelectorAll(".ev-who li")].map(txt);
    check("⭐ D a college's shortened list ends in how many more, once", li.some((t) => t.startsWith(DATA.colleges[row[0]][0] + ", ") && t.includes(" and " + n + " more, ")) && !/and and/.test(txt(p.body)), li.slice(0, 3));
  }
  const SK = json("library/adopt/credential_skills.json").skills, flat = (x) => String(x || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9+#]+/g, " ").trim(), under = (c) => Object.keys(SK).filter((k) => k.split("|")[1] === flat(c.t));
  const lent = DATA.credentials.filter((c) => under(c).length === 1 && !SK[flat(c.i) + "|" + flat(c.t)]);
  for (const c of lent.slice(0, 2)) {
    p = await open(q(c.t, c.i, ""));
    check("⭐ D skills filed under another issuer's name alone are shown: " + c.t, SK[under(c)[0]].s.every((x) => txt(p.body).includes(txt({ textContent: x[0] }))) && !/No skills from the issuer/.test(txt(p.body)), txt(p.body).slice(0, 300));
  }

  /* E. What cannot be read */
  for (const [name, no] of [["the Catalog's join", /adopt_ai/], ["the Catalog's cards", /adopt_data/], ["the rest of the Catalog's cards", /adopt_more/], ["the comparison's own file", /shards/]]) {
    p = await open(q("CompTIA SecurityX", "CompTIA"), { no });
    check("⭐ E " + name + " unread: the page says so and claims nothing", txt(p.body) === "The comparison did not load.Try again in a moment." && txt(p.d.querySelector("h1")) === "CPL for a certification in a course", txt(p.body).slice(0, 160));
  }
  // A common course with no objectives of its own shows the statewide outline's (S881): never called the college's own words.
  const STATE = "https://www.cccco.edu/template.pdf";
  /* The outline is linked where its own site marks the report public, and left unlinked where it does not (outline_links.js, S881). */
  const src = () => [...d.querySelectorAll(".ev-src a")].map((a) => a.getAttribute("href"));
  check("⭐ A the outline the college's site marks public is linked", src().indexOf(ROWS[0].source_url) >= 0, src().join(" "));
  p = await open(q("CompTIA SecurityX", "CompTIA"), { rows: ROWS.map((r) => Object.assign({}, r, { source_url: r.source_url.replace("reportId=296", "reportId=2") })) }); d = p.d;
  check("⭐ A a report its site does not mark public is not linked, and the outcomes stand", src().length > 0 && !src().some((u) => /reportId=/.test(u)) && /threat and vulnerability management/.test(txt(p.body)), src().join(" "));
  p = await open(q("CompTIA SecurityX", "CompTIA"), { rows: ROWS.map((r) => (r.kind === "slo" ? r : Object.assign({}, r, { source_url: STATE, source_kind: "other", source_system: "ccn_template", read_run: 20261231, loaded_at: "2026-12-31T00:00:00Z" }))) });
  check("⭐ A the statewide outline's objectives are named as the state's, and the outcomes as the college's", /The objectives are from the statewide course outline\. The outcomes are the college’s own words, read November 18, 2026\./.test(txt(p.d.querySelector(".ev-rows")))
    && !!p.d.querySelector('.ev-rows a[href="' + STATE + '"]') && !/outcomes and objectives are the college/.test(txt(p.d.querySelector(".ev-rows"))), txt(p.d.querySelector(".ev-rows")).slice(-420));
  /* The newest read, each printed list once (outcome_read_order.js): an older read filed under a larger run number, and one list loaded twice. */
  const older = Object.assign({}, ROWS[0], { outcomes: ["An older wording."], fingerprint: "old", read_run: 20261101120000, loaded_at: "2026-11-01T00:00:00Z" });
  p = await open(q("Certified Ethical Hacker (CEH)", "EC-Council"), { rows: [].concat(...ROWS.map((r) => [1, 2].map(() => Object.assign({}, r, { fingerprint: r.kind, read_run: 46520468806 }))), older) });
  const printed = [...p.body.querySelectorAll("li")].map(txt), times = (t) => printed.filter((x) => x === t).length;
  check("⭐ A the newest read of each list stands, and a list loaded twice stands once", SLO.concat(OBJ).every((t) => times(t.replace(/\s+/g, " ").trim()) === 1) && !times("An older wording."), printed.join(" | "));
  p = await open(q("CompTIA SecurityX", "CompTIA"), { no: /course_outcomes/ });
  check("⭐ E the outcomes unread: no quote is placed in a part we do not hold, and none is added", quotes(p.d.querySelector(".ev-tbl")).every((x) => ["", "Description", "Assignment"].includes(x.part)) && !/this page adds|college’s own words/.test(txt(p.body)) && rowsOf(p.d).length === 10, [...new Set(quotes(p.d.querySelector(".ev-tbl")).map((x) => x.part))].join());
  p = await open(q("Certified Ethical Hacker (CEH)", "EC-Council"), { no: /course_outcomes|credential_skills/ });
  check("E both lists unread: said as unread, never as not collected", /The issuer’s skills did not load\./.test(txt(p.body)) && /The course’s outcomes did not load\./.test(txt(p.body)) && !/not collected|have been found/.test(txt(p.body)), txt(p.body).slice(0, 300));
  p = await open(q("CompTIA SecurityX", "CompTIA"), { no: /ratings/ });
  const plain = rowsOf(p.d).map((r) => PARTS.indexOf(quotes(r.querySelectorAll("td")[1])[0].part));
  check("⭐ E the ratings unread: the quotes stand, what the course asks for first, without a confidence", rowsOf(p.d).length === 10 && !p.d.querySelector(".ev-meter, .ev-c") && plain[0] === 0 && plain.every((n, i) => !i || n >= plain[i - 1]), plain.join());
  for (const ask of [q("Your account is on hold", "Bank"), q("CompTIA SecurityX", "CompTIA", "AJ 162", "A College Nobody Lists")]) {
    p = await open(ask);
    check("⭐ E a link to something the Catalog does not hold prints none of the link's words", /does not hold the certification or the college this link names/.test(txt(p.body)) && !txt(p.d.body).includes(ask.credential === "CompTIA SecurityX" ? ask.college : ask.credential), txt(p.body));
  }
  p = await open(q("Certified Ethical Hacker (CEH)", "EC-Council", "call this number now, it is urgent 555"));
  check("⭐ E nor does a course that is no course's code", txt(p.d.querySelector("h1")) === "CPL for Certified Ethical Hacker (CEH)" && !/urgent/.test(txt(p.d.body)) && /with a course at this college/.test(txt(p.body)), txt(p.d.querySelector("h1")));
  p = await open({});
  check("E the bare address points to the Catalog", /This page opens from a request\./.test(txt(p.body)) && p.body.querySelector("a").href === BASE);

  /* H. A pair no one wrote by hand takes the model's scores (kb/_request_evidence_scores.py), and one written by hand keeps its own */
  {
    const at = AI.by_exhibit["CompTIA Security+"][0].code, jev = json("library/adopt/evidence/ratings/" + at + ".json").pairs, ask = { credential: "CompTIA Security+", issuer: "CompTIA", college: "", course: "" };
    const found = shard(at).pairs.find((x) => jev[x.id] && x.domains.length > 3 && !RATED.pairs[x.id] && DATA.colleges.some((c) => c[0] === shard(at).courses[x.course].college));
    ask.college = shard(at).courses[found.course].college; ask.course = shard(at).courses[found.course].code;
    p = await open(ask); const got = rowsOf(p.d), says = found && jev[found.id].rows;
    check("⭐ H a pair the model scored shows a confidence on every row, its own", got.length === found.domains.length && got.every((r) => Number(txt(r.querySelector(".ev-c > b"))) === says[txt(r.querySelector("th"))].score), ask.college + " " + ask.course + ": " + got.length + " of " + found.domains.length);
    check("⭐ H and the average of them, said to be AI's, with faculty deciding", txt(p.d.querySelector(".ev-meter-h")) === "Overall confidence " + mean(found.domains.map((x) => says[x.name].score)) + " of 100" && /AI rated each row from its quotes\. Faculty decide\./.test(txt(p.d.querySelector(".ev-meter"))), txt(p.d.querySelector(".ev-meter")));
    check("H no empty reason, and no word about shading where nothing is shaded", !p.d.querySelector(".ev-why") && !/Shaded words/.test(txt(p.body)));
    p = await open(ask, { no: /evidence\/ratings\// });
    check("H its scores unread: the quotes stand without a confidence", rowsOf(p.d).length === found.domains.length && !p.d.querySelector(".ev-meter, .ev-c"));
    p = await open(q("CompTIA SecurityX", "CompTIA"), { files: { "comptia2.json": { pairs: { comptia2_ccc000648528: { rows: {} } } } } });
    check("⭐ H a pair written by hand keeps its own ratings and reasons", rowsOf(p.d).every((r) => txt(r.querySelector(".ev-why"))) && !!p.d.querySelector(".ev-meter"));
  }

  /* F. The ratings file */
  // One rule: how much of what the course asks for the certification covers. So a row at 100 leaves nothing out, and a row under it names what is.
  const wrong = [], flatSays = (t) => t.replace(/\s+/g, " "), LEFT_OUT = /\b(not|no|none)\b/i;
  for (const id of Object.keys(RATED.pairs)) {
    const code = id.split("_")[0], pr = shard(code).pairs.find((x) => x.id === id), rs = RATED.pairs[id].rows;
    if (!pr) { wrong.push(id); continue; }
    if (pr.domains.map((x) => x.name).sort().join("|") !== Object.keys(rs).sort().join("|")) wrong.push(id + " rows");
    pr.domains.forEach((x) => {
      const r = rs[x.name], held = x.courseEvidence.concat(x.credentialEvidence, r.asks || []).map(flatSays);
      if (!(r.score >= 0 && r.score <= 100) || !r.why || Object.keys(r).some((k) => !["score", "why", "asks", "shade"].includes(k))) wrong.push(x.name + " score or reason");
      if (!x.credentialCovered && r.score !== 0) wrong.push(x.name + " absent, not 0");
      if ((r.score === 100) === LEFT_OUT.test(r.why)) wrong.push(x.name + " at " + r.score + " says: " + r.why);
      (r.shade || []).forEach((s) => { if (!held.some((t) => t.includes(s))) wrong.push(x.name + ": " + s); });
      if (r.asks && !SLO.concat(OBJ).includes(r.asks)) wrong.push(x.name + " asks");
    });
  }
  check("⭐ F the ratings name CPL-AI's own rows, each reason agrees with its score, and only words a quote holds are shaded", !wrong.length && Object.keys(RATED.scale).join() === "0,50,100" && Object.keys(RATED.pairs).length === 2, wrong.join("; "));

  /* G. The request form: the Catalog with these four cards */
  const twice = "Adobe Certified Professional: Visual Design (Photoshop)", cards = ["CompTIA PenTest+", "Certified Ethical Hacker (CEH)", twice], few = Object.assign({}, DATA, { credentials: DATA.credentials.filter((c) => cards.includes(c.t)), review: [] });
  const some = Object.assign({}, MORE, { held: [], harvested: MORE.harvested.filter((c) => c.t === "CompTIA SecurityX") });
  const files = { "adopt_data.json": few, "adopt_more.json": some };
  async function form(ask) {
    const asked = [], w = new JSDOM(read("library/adopt/index.html"), { url: BASE + address(ask), runScripts: "outside-only", pretendToBeVisual: true }).window;
    serve(w, { files }, asked);
    w.eval(KEY); w.eval(FROM + JS); w.eval(read("credential_key.js")); w.eval(read("library/adopt/adopt.js"));
    for (let i = 0; i < 80 && !w.document.querySelector("#pn-see .ev-mini"); i++) await new Promise((r) => setTimeout(r, 25));
    return { w, d: w.document, asked, see: w.document.getElementById("pn-see") };
  }
  let f = await form(q("CompTIA SecurityX", "CompTIA"));
  const mini = f.see && f.see.querySelector(".ev-mini"), options = f.see ? [...f.see.querySelectorAll("option")] : [];
  check("⭐ G the form shows what the college will see, for the course the request names", !!mini && txt(f.see).startsWith("Evidence for the college.") && txt(mini.querySelector(".ev-mini-t")) === "CPL for CompTIA SecurityX in AJ 162, Ethical Hacking" && /Overall confidence \d+ of 100/.test(txt(mini)) && mini.querySelectorAll("tbody tr").length === 3, txt(f.see).slice(0, 300));
  check("G it says how many rows wait on the whole page", /And 7 more rows/.test(txt(mini)), txt(mini).slice(-120));
  check("G the course named is the one picked among the college's", options.length > 1 && options.filter((o) => o.selected).map(txt).join() === "AJ 162, Ethical Hacking", options.map(txt).join(" | "));
  const other = options.findIndex((o) => !o.selected), pickIt = f.see.querySelector("select");
  pickIt.value = String(other); pickIt.dispatchEvent(new f.w.Event("change"));
  for (let i = 0; i < 40 && txt(f.see.querySelector(".ev-mini-t")).includes("AJ 162"); i++) await new Promise((r) => setTimeout(r, 25));
  check("G another course draws its own", txt(f.see.querySelector(".ev-mini-t")).startsWith("CPL for CompTIA SecurityX in " + txt(options[other]).split(",")[0]), txt(f.see.querySelector(".ev-mini-t")));
  f.d.getElementById("pn-see-open").click();
  await new Promise((r) => setTimeout(r, 30));
  const bar = f.d.getElementById("sk-bar"), frame = bar && bar.querySelector("iframe");
  check("⭐ G the whole page opens in the bar below, named, with its own address", !!frame && txt(bar.querySelector(".sk-bar-title")) === "Evidence for the college" && frame.src.startsWith(BASE + "evidence/?credential=CompTIA%20SecurityX&issuer=CompTIA&college=Allan%20Hancock%20College&course=") && !/Source/.test(txt(bar)), frame && frame.src);
  // Copying. jsdom has no clipboard, which is a browser that refuses: neither place shows the address, so each gives the link itself.
  const link = frame ? frame.src : "", notes = ["pn-see-copied", "sk-copied"].map((id) => f.d.getElementById(id)), copied = [];
  async function pressBoth() { for (const id of ["pn-see-copy", "sk-copy"]) { f.d.getElementById(id).click(); await new Promise((r) => setTimeout(r, 30)); } }
  await pressBoth();
  check("⭐ G where the browser refuses to copy, the form and the bar show the link itself", !!link && notes.every((n) => n && n.querySelector("a") && n.querySelector("a").href === link && txt(n).includes(link)), notes.map((n) => txt(n)).join(" | "));
  f.w.navigator.clipboard = { writeText: (t) => { copied.push(t); return Promise.resolve(); } };
  await pressBoth();
  check("⭐ G Copy link copies the whole address of the page, for the course picked", copied.length === 2 && copied.every((t) => t === link) && notes.every((n) => txt(n) === "Link copied") && link.endsWith("&course=" + encodeURIComponent(txt(options[other]).split(",")[0])), copied.join(" | ") + " · " + notes.map((n) => txt(n)).join(" | "));
  // The Catalog's own start reads one list with a POST and an empty body; its two public writes are the ones never pressed.
  check("⭐ G nothing is sent by looking", !f.asked.some((u) => /credential_priority_request|credential_submission_add/.test(u)) && f.asked.filter((u, i) => f.asked[i - 1] === "POST" && !/verified/.test(u)).length === 0, f.asked.filter((u, i) => f.asked[i - 1] === "POST").join(" "));
  f = await form(q("CompTIA SecurityX", "CompTIA", "AJ-0162"));
  check("G a course's code matches however it is written", f.see && [...f.see.querySelectorAll("option")].filter((o) => o.selected).map(txt).join() === "AJ 162, Ethical Hacking", txt(f.see).slice(0, 160));
  f = await form(q("CompTIA PenTest+", "CompTIA"));
  const qa = f.d.getElementById("pn-qa");
  check("⭐ G a certification other colleges credit shows it too, under Ask a college to add it", !!qa && !!f.see && !!(qa.compareDocumentPosition(f.see) & 4) && txt(f.see.querySelector(".ev-mini-t")) === "CPL for CompTIA PenTest+ in AJ 162, Ethical Hacking" && /your message to Allan Hancock College\./.test(txt(f.see)), txt(f.see).slice(0, 200));
  check("G the outcomes are asked of the database once, however often the panel is drawn", f.asked.filter((u) => /course_outcomes/.test(u)).length === 1, f.asked.filter((u) => /course_outcomes/.test(u)).length + " reads");
  const here = few.credentials.find((c) => c.t === "CompTIA PenTest+").a.map((a) => DATA.colleges[a[0]][0]).find((n) => (AI.by_exhibit["CompTIA PenTest+"][0].by_college[col(n)] || []).length);
  f = await form(q("CompTIA PenTest+", "CompTIA", "", here));
  check("G a college that credits it already is asked for nothing", !!here && !f.see, here + " " + txt(f.see).slice(0, 80));
  f = await form(q(twice, "Adobe", ""));
  const codes = f.see ? [...f.see.querySelectorAll("option")].map((o) => txt(o).split(",")[0]) : [], all = AI.by_exhibit[twice][0].by_college[col("Allan Hancock College")].map((r) => r[0]);
  check("⭐ G a course rated twice is offered once", codes.length > 1 && new Set(all).size < all.length && codes.length === new Set(all).size && new Set(codes).size === codes.length, codes.join(" | ") + " of " + all.join(" | "));
  f = await form(q("Certified Ethical Hacker (CEH)", "EC-Council"));
  check("G a card CPL-AI did not compare shows no such block", !f.see && !!f.d.querySelector(".req, #pn-awards"), String(!!f.see));
  // The button's own height and its distance from the window's edge are in sierra/sidebar.js; the Catalog's room for it has to be bigger.
  const side = read("sierra/sidebar.js"), cat = read("library/adopt/index.html"), num = (re, t) => Number((re.exec(t) || [])[1]);
  const tall = num(/\.sbar-chip \{[\s\S]*?min-height:(\d+)px/, side), edge = num(/\.sbar-chip \{[^']*bottom:max\((\d+)px, env\(safe-area-inset-bottom/, side);
  const room = num(/--chip-room: calc\((\d+)px \+ max\(16px, env\(safe-area-inset-bottom, 0px\)\)\)/, cat), foot = num(/\.in-frame #ev-body \{ padding-block: \d+px (\d+)px; \}/, read("library/adopt/evidence/index.html"));
  check("⭐ G the form ends above Ask Sierra's button, so no row's score lies under it", tall > 0 && edge === 16 && room > tall && /@media \(min-height: \d+px\) \{\s*html\.sbar-chip-on \.panel \{ bottom: var\(--chip-room\);/.test(cat), [tall, edge, room].join());
  check("⭐ G and the last lines of the form, in a short window, and of the whole page in the Catalog's bar scroll clear of it", /html\.sbar-chip-on \.panel \{ padding-bottom: calc\(var\(--chip-room\) \+ \d+px\); \}/.test(cat) && foot > tall + edge, String(foot));

  /* H. The exhibit it leads to (Sam, 2026-12-30: "there's still no throughput to MAP where the exhibits are built"). */
  {
    const took = [], clip = { writeText: (t) => { took.push(t); return Promise.resolve(); } }, beat = () => new Promise((r) => setTimeout(r, 20));
    const x = await open(q("CompTIA SecurityX", "CompTIA"), { clip }), box = x.d.getElementById("ev-exhibit");
    const field = (n) => { const th = [...box.querySelectorAll("th")].find((e) => txt(e) === n); return th ? txt(th.nextElementSibling) : ""; };
    const parts = [...box.querySelectorAll("h3, summary")].map(txt), guide = txt(new JSDOM(read("library/the-new-exhibit-module-training-guide-mxhsklz6/index.html")).window.document.body);
    check("⭐ H with no exhibit in MAP, the page answers MAP's own form, its sections in MAP's order", txt(box.querySelector("h2")) === "MAP exhibit draft"
      && parts.join() === "CPL Type,Exhibit Details,Credit Recommendations,Competencies (10, optional),Required Evidence", parts.join());
    check("⭐ H and with what it holds: the title, MAP's type, the learning mode, the agency and the course", field("Exhibit Title") === "CompTIA SecurityX" && field("CPL Type") === "Industry Certification"
      && field("Learning Mode") === "Industry training (I)" && field("Agency") === "CompTIA" && field("Course") === "AJ 162 Ethical Hacking" && field("Units") === "3", box.textContent.slice(0, 300));
    const named = [...new Set([...box.querySelectorAll("th")].map(txt))].filter((n) => !/^(Course|Title|Evidence|Units)$/.test(n)).concat("Credit Recommendations", "Competency Creation", "Required Evidence", "Create a New Exhibit", "MAP Exhibit Management", "Estimated Hours", "TOP Code", "SOC Code", "CIP Code");
    check("⭐ H each field and step it names is in the guide to MAP's form, which it links", !named.filter((n) => !guide.includes(n)).length && /new-exhibit-module-training-guide/.test(box.querySelector("a").getAttribute("href")), named.filter((n) => !guide.includes(n)).join());
    check("H a competency is a skill area both sides carry, with the certification's own words", x.m.rows.filter((r) => r.found).every((r) => box.textContent.includes(r.name) && box.textContent.includes(r.cert.join(" "))));
    box.querySelector('[data-exd="0"]').click(); await beat();
    box.querySelector('[data-exd="all"]').click(); await beat();
    check("⭐ H Copy takes one answer, and Copy all the whole draft, and the page says which", took[0] === "CompTIA SecurityX" && /^CPL Type\nExhibit Title: CompTIA SecurityX\n/.test(took[1]) && /Required Evidence/.test(took[1]) && txt(box.querySelector(".exd-n")) === "The draft copied", took.map((t) => t.slice(0, 60)).join(" | "));
    const no = await open(q("CompTIA SecurityX", "CompTIA"), { clip: { writeText: () => Promise.reject(new Error("no")) } });
    no.d.querySelector('[data-exd="4"]').click(); await beat();
    check("H where the browser refuses to copy, the answer is selected on the page", String(no.w.getSelection()) === "CompTIA" && /^Agency is selected/.test(txt(no.d.querySelector(".exd-n"))), String(no.w.getSelection()));
    const emt = DATA.credentials.find((c) => c.t === "Emergency Medical Technician"), at = DATA.colleges.findIndex((c, i) => !emt.a.some((r) => r[0] === i));   // any college with no credit for it
    const e = await open(q(emt.t, emt.i, "", DATA.colleges[at][0])), eb = e.d.getElementById("ev-exhibit"), first = eb.querySelector("li");
    check("⭐ H where MAP holds one, the page leads to it and drafts nothing", txt(eb.querySelector("h2")) === "Exhibit to adopt" && !eb.querySelector("[data-exd]")
      && emt.m.some((r) => first.querySelector("a").href.includes("Exhibit=" + encodeURIComponent(r[0]))), txt(eb).slice(0, 200));
    const said = txt(e.d.getElementById("ev-body")), sw = said.slice(said.indexOf("MAP also holds a statewide recommendation"));
    check("⭐ H a statewide recommendation names its units as MAP gives them: a range stays a range, and none is named where MAP names none", !/NaN/.test(said)
      && /National Registry, 6–7.units/.test(sw) && emt.sw.some((r) => r.u === "") && !/[^\d.]0.units/.test(sw), sw.slice(0, 260));
    const E = x.w.CPL_EXHIBIT_DRAFT, model = (o) => Object.assign({ cert: "X", issuer: "", college: "A", code: "", title: "", units: 0, about: "", rows: [], awards: [], card: { exhibits: [], types: [], kind: "certification", sector: "" } }, o);
    check("H credit elsewhere with no exhibit on file: the draft says to search MAP first", /Search MAP first: 2 colleges give CPL for it already/.test(E.html(E.draft(model({ awards: [{}, {}] })))) && !/Search MAP first/.test(E.html(E.draft(model({})))));
    check("H the college's own exhibit comes first", /B$/.test(txt(new JSDOM(E.html(E.draft(model({ college: "B", card: { exhibits: [{ id: "MAP-1", college: "A" }, { id: "MAP-2", college: "B" }], types: [] } })))).window.document.querySelector("li"))));
    check("H an exhibit with no college on file still shows", /MAP<\/li>/.test(E.html(E.draft(model({ card: { exhibits: [{ id: "MAP-1", college: "" }], types: [] } })))));
    check("H the page loads it before the page's own script", PAGE.indexOf("exhibit_draft.js") > 0 && PAGE.indexOf("exhibit_draft.js") < PAGE.indexOf('src="../evidence.js"'));
  }

  // ── J. What MAP holds at this college already (Sam, 2026-12-30: "there's still no throughput to MAP where the exhibits
  //    are built"). A page that asks for credit a college gives sends its reader on an errand already done. ──
  {
    const me = DATA.colleges.findIndex((c) => c[0] === "Allan Hancock College"), other = (me + 1) % DATA.colleges.length, wait = () => new Promise((r) => setTimeout(r, 30));
    const held = (line, m) => ({ files: { "adopt_data.json": Object.assign({}, DATA, { credentials: DATA.credentials.filter((c) => c.t !== "CompTIA SecurityX").concat({ t: "CompTIA SecurityX", i: "CompTIA", y: [0], s: "11", p: 3, a: [[me, 3, line]], m: m || [["MAP-7", me]] }) }) } });
    const at = async (line, m) => { const x = await open(q("CompTIA SecurityX", "CompTIA"), held(line, m)); await wait(); return { x, d: x.d, box: x.d.querySelector(".ev-in"), next: () => [!!x.d.getElementById("ev-exhibit"), !!x.d.querySelector(".ev-decide"), !x.d.getElementById("ev-letter").hidden].join() }; };
    const day = new Date(DATA.written_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Los_Angeles" });
    let y = await at("AJ 162: 3 hours in Computer Security");
    check("⭐ J credit MAP holds in this course: said first, with the course, the units and the day of the Catalog's file", !!y.box && y.d.getElementById("ev-body").firstElementChild === y.box && txt(y.box.querySelector("h2")) === "In MAP"
      && txt(y.box).includes("Allan Hancock College gives CPL for it in AJ 162, 3 units, as of " + day + "."), txt(y.box));
    check("⭐ J and nothing is left to write, to draft or to decide", y.next() === "false,false,false", y.next());
    check("J the comparison still stands, and the college is not told twice that it is one of them", y.x.m.rows.length > 0 && !!y.d.querySelector(".ev-tbl") && !/is one of them/.test(txt(y.d.body)));
    check("⭐ J its exhibit opens in MAP", /Exhibit=MAP-7&View=Non-Military$/.test(y.box.querySelector("a").href), y.box.innerHTML);
    y = await at("AJ-162", [["MAP-1", other], ["MAP-2", -1, "Another college"]]);
    check("⭐ J the same code written another way is the same course, and of several exhibits, none its own, none is named as the college's", txt(y.box.querySelector("h2")) === "In MAP" && !y.box.querySelector("a"), txt(y.box));
    y = await at("AJ 160: 3 hours in Computer Security");
    check("⭐ J credit in another course says which, and the next steps stand", txt(y.box.querySelector("h2")) === "In MAP at this college" && /gives CPL for it in AJ 160, 3 units/.test(txt(y.box)) && y.next() === "true,true,true", txt(y.box) + y.next());
    y.d.getElementById("ev-letter").click(); await wait();
    const letter = (y.d.querySelector("#ev-letter-box textarea") || {}).value || "";
    check("⭐ J the letter tells the college what it gives already, and offers MAP's own exhibit, never a new draft", /Allan Hancock College gives credit for it today in AJ 160\./.test(letter) && /links the exhibit the MAP platform already holds/.test(letter) && !/drafts the exhibit/.test(letter), letter);
    y = await at("AJ 101: x; AJ 102: y; AJ 103: z; and 3 more");
    check("⭐ J a shortened list neither claims this course nor denies it", txt(y.box.querySelector("h2")) === "In MAP at this college" && /AJ 101, AJ 102, AJ 103,? and 3 more/.test(txt(y.box)) && y.next() === "true,true,true", txt(y.box) + y.next());
  }

  // ── I. The letter that hands this page to the college (cpl_letter.js). A person sends it; the page does not. ──
  {
    const wait = () => new Promise((r) => setTimeout(r, 30)), at = (x) => x.d.getElementById("ev-letter-box"), go = (x) => x.d.getElementById("ev-letter"), contacts = (x) => x.asked.filter((u) => /map_college_contacts_pub/.test(u)).length;
    const first = q("CompTIA SecurityX", "CompTIA"), x = await open(first);
    check("I the control waits for the comparison, and starts closed", /id="ev-letter"[^>]* hidden>Draft letter</.test(PAGE) && !go(x).hidden && at(x).hidden && go(x).getAttribute("aria-expanded") === "false" && contacts(x) === 0, go(x).outerHTML);
    go(x).click(); await wait();
    const box = at(x).querySelector("textarea"), n = x.m.overall;
    check("⭐ I it opens on the page, to every coordinator on file", !at(x).hidden && go(x).getAttribute("aria-expanded") === "true" && txt(at(x).querySelector("dl")) === "ToCPL coordinators at Allan Hancock College, cpl@example.edu, second@example.edu" + "SubjectCredit for CompTIA SecurityX in AJ 162", txt(at(x).querySelector("dl")));
    check("⭐ I it gives the page's own confidence and the page's own address", !!box && n > 0 && box.value.includes("with an overall confidence of " + n + " out of 100") && box.value.includes("\n" + BASE + "evidence/" + address(first) + "\n"), box && box.value);
    check("I and says the page drafts the exhibit where it does", box.value.includes("drafts the exhibit for the MAP platform") && !!x.m.card && /MAP/.test(txt(x.body)), txt(x.body).slice(-200));
    box.value = "Mine"; go(x).click();
    check("I a second press closes it", at(x).hidden && go(x).getAttribute("aria-expanded") === "false");
    go(x).click(); await wait();
    check("⭐ I and a third brings back the words as edited, with the contacts read once", at(x).querySelector("textarea").value === "Mine" && contacts(x) === 1 && !x.asked.some((u) => /^(POST|PATCH|PUT|DELETE)$/.test(u)));
    const y = await open(first, { no: /map_college_contacts_pub/ });
    go(y).click(); await wait();
    check("I contacts that do not load are said, and the letter still opens", /The contact did not load\./.test(txt(at(y))) && !!at(y).querySelector("textarea"), txt(at(y)));
    const z = await open(q("No such certification", ""));
    check("⭐ I a link that names nothing offers no letter", go(z).hidden && at(z).hidden);
    check("I it stays on screen: paper leaves it out, and the Catalog's bar keeps its control", /html :is\([^)]*#ev-letter-box\) \{ display: none; \}/.test(PAGE) && /\.ev-acts > :not\(#ev-print, #ev-letter:not\(\[hidden\]\)\)/.test(PAGE));
  }

  check("⭐ J every call to the database goes as a visitor's: the public key, and no Authorization", SENT.length > 20 && SENT.every((h) => h.apikey === require("../cpl_api.js").key && !h.Authorization), SENT.length + " calls");

  let failed = 0;
  results.forEach((r) => { if (!r[1]) failed++; console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n       " + r[2])); });
  console.log("\nrequest_evidence.test.js: " + (results.length - failed) + "/" + results.length + " checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log("FAIL the test itself: " + (e.stack || e)); process.exit(1); });
