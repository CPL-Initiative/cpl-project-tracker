// The public Credential Catalog (library/adopt/; Sam, Open Asks Sheet 147, 2026-10-31; his asks of 2026-11-06 on the mock).
//
// Guards what can go wrong on the page itself (the builders' files are guarded by tests/adopt_page_build_test.py and
// tests/adopt_align_build_test.py):
//   - a college pick opens on what the college could add (Earns CPL elsewhere); Earns CPL here reads the same
//     scope; a district or region scopes the same way, and a content filter never drops a matrix column;
//   - the list groups by field, the largest first and the exams last; the college's own course comes first inside a field;
//   - CPL status takes the public words, and the other statuses arrive from adopt_more.json after the first paint;
//     a search names what it also found with another status;
//   - a college is never offered a Request Quick Adopt chip for its own exhibit; every MAP link is Request Quick Adopt's
//     address with View=Non-Military (map_links.js);
//   - the List drills down and a 0 carries Request; the matrix marks a could-adopt college A, a cell opens the
//     side panel at that college, a column heading picks the college; the panel's request names the college route and the
//     statewide route as Sam ruled it on Sheet 162 (a public request to prioritize review, never an evaluation promise):
//     the form posts to the one INSERT-only function with the credential, the picked college and an optional email, the
//     reply is the count, the count paints beside the credential, a failed post says so; the analysis reads adopt_align.json;
//   - the CSV quotes what needs quoting and marks a could-adopt cell A; Create Handout opens the college's visual;
//   - the page remembers no filter (Sam, 2026-10-21): the browser keeps only the theme and the panel's width;
//   - Malone's look, Light unless the reader picks Dark; three figure tiles; no bare "MAP" in the page's own words, and what a credential earns is CPL;
//   - a failed read says so and paints no list; Worth a faculty review keeps its cards, filtered by search and field only;
//   - an address that names a credential (?credential=&issuer=, the way CPL Pathways sends a reader here) opens that one on
//     its request and no other issuer's, keeps what a reader types there when a file lands, and lets go when they close it.
// Run from repo root: `npm test` (or `node tests/public_adopt.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

const PAGE = fs.readFileSync("library/adopt/index.html", "utf8");
const JS = fs.readFileSync("library/adopt/adopt.js", "utf8");
const MAPLINKS = fs.readFileSync("map_links.js", "utf8");

const DATA = {
  written_at: "2026-11-06T12:00:00Z",
  counts: { settled: 3, held: 1, in_reference: 4 },
  colleges: [
    ["Alpha College", "Alpha", "Alpha CCD", "Bay Area (Region 3)", "B"],
    ["Beta College", "Beta", "Beta CCD", "Inland Empire/Desert (Region 9)", "D"],
    ["Gamma College", "Gamma", "Alpha CCD", "Bay Area (Region 3)", "B"],
  ],
  sectors: { "11": "Computer Sciences", "51": "Health" },
  types: ["Credit By Exam", "Industry Certification"],
  credentials: [
    { t: "CompTIA Security+", i: "CompTIA", y: [1], s: "11", p: 3,
      a: [[1, 3, "CIS 75: 3 hours, in \"Security\""], [2, 3, "CNT 69: 3 hours"]], c: [[0, "CIS 9"]],
      m: [["MAP-B", 1, ""], ["MAP-G", 2, ""]] },
    { t: "EMT", i: "NREMT", y: [1], s: "51", p: 4, a: [[0, 4, "EMS 1: 4 hours"], [1, 4, "EMS 2: 4 hours"], [2, 4, "EMS 3"]],
      m: [["MAP-A", 0, ""]] },
    { t: "AP Biology", i: "College Board", y: [0], s: "11", p: 4, a: [[1, 4, "BIO 1"]], m: [["MAP-X", -1, "Delta University"]] },
  ],
  review: [
    { t: "Certified Welder (CW)", i: "American Welding Society", k: "ce-1", s: "51", f: "Welding (CIP 48.0508)", l: "High school",
      o: ["Welders (51-4121)"], u: "https://aws.example/cw", r: "AWS D1.1 Structural Welder Qualification" },
    { t: "Certified Professional Coder (CPC)", i: "AAPC", k: "ce-2", s: "11",
      o: ["A (1)", "B (2)", "C (3)"], on: 2, n: ["Health Care (NAICS 62)"] },
  ],
};
const MORE = {
  held: [{ t: "Phlebotomy Technician", i: "NHA", s: "51", n: 1 }],
  harvested: [
    { t: "AWS Certified Cloud Practitioner", i: "Amazon Web Services", k: "certification", s: "11", src: ["iss", "cos"], ct: 1, sk: 4, u: "https://aws.example/ccp",
      ai: 1, ab: { "1": ["CIS 7", "Cloud Basics", 1], "0": ["CIS 8", "Cloud Two", 2] }, ax: [1, "CIS 7", "Cloud Basics", 1, 3] },
    { t: "Chainsaws Level 1", i: "Forestry Board", k: "certification", s: "51", src: ["cos"] },
    { t: "Cisco Networking Essentials", i: "Cisco", k: "course certificate", s: "11", ms: "inmap" },
  ],
};
// The badges and the college's first view (Sam, 2026-11-06): CompTIA Security+ carries a statewide recommendation and a
// CPL-AI match; Alpha teaches an aligned course and gives no CPL for it, Beta and Gamma do.
const REC = JSON.parse(JSON.stringify(DATA));
REC.counts.statewide = 1; REC.counts.cplai = 1;
REC.credentials[0].sw = [{ t: "Introduction Information Systems Security", u: "3", cid: "ITIS 160", id: "MAPICI-CSC-1-001" }];
REC.credentials[0].ai = 1;
const AIF = { page: "https://cplai.example/", credit: "Developed through the statewide CPL-AI initiative.", caveat: "Colleges decide.",
  tiers: { 1: "Strong evidence", 2: "Faculty interpretation", 3: "Limited evidence" },
  by_exhibit: { "CompTIA Security+": [{ code: "comptia14", title: "CompTIA Security+", kind: "exact", by_tier: { 1: 2, 2: 1, 3: 0 }, colleges: 3,
    d: "Validates security skills.", by_college: {
      "0": [["CIS 9", "Intro to Security", 1, 9, 10, "ccc1"], ["CIS 99", "Old Lab", 3, 2, 10, "ccc9"]],
      "2": [["CNT 69", "Network Security", 2, 6, 10, "ccc2"]],
      "Calbright": [["IT 510", "Cybersecurity", 1, 8, 10, "ccc3"]] } }] } };
const SHARD = { credential: { code: "comptia14", title: "CompTIA Security+" }, sources: [],
  courses: { ccc1: { college: "Alpha College", code: "CIS 9", title: "Intro to Security", discipline: "Computer Science", units: { display: "3" }, description: "Security basics." } },
  pairs: [{ id: "comptia14_ccc1", course: "ccc1", tier: 1, relevance: "RELEVANT", cosine: 0.79, ratio: 0.9, domains_n: 10, matched_n: 9,
    snapshot: ["Course and certificate evidence was identified for 9 of 10 domains."],
    domains: [{ name: "Threats", courseCovered: true, credentialCovered: true, courseEvidence: ["Classify threats"], credentialEvidence: ["Threat types"] }] }] };
const ALIGN = {
  cover: { colleges: 2, courses: 40 },
  align: { "CompTIA Security+": {
    issuer_skills_kind: "exam domains", source: "https://comptia.example/securityplus",
    skills: [{ domain: "Threats, Vulnerabilities, and Mitigations", weight: 22 }, { domain: "Security Operations", weight: 28 }],
    courses: [{ college: "Gamma College", code: "CNT 69", title: "Network Security", mean: 0.5,
      slos: [{ text: "Classify threats and vulnerabilities and apply mitigations.", skill: "Threats, Vulnerabilities, and Mitigations", score: 0.61 }] }],
    covered: 1, of: 2, confidence: 0.5 } },
};

function load(query, opts) {
  opts = opts || {};
  const writes = [], posts = [];
  const dom = new JSDOM(PAGE, {
    url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adopt/" + (query || ""),
    runScripts: "outside-only", pretendToBeVisual: true,
  });
  const w = dom.window;
  w.Storage.prototype._set = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (k, v) { writes.push(k); return this._set(k, v); };
  w.Element.prototype.scrollIntoView = function () { if (opts.scrolled) opts.scrolled.push(this.id || this.className); };
  if (opts.below) w.Element.prototype.getBoundingClientRect = function () { return { top: 0, bottom: this.classList.contains(opts.below) ? 900 : 0, left: 0, right: 0, width: 0, height: 0 }; };
  const waiting = [];
  w.fetch = function (url, init) { return opts.held && new RegExp(opts.held).test(url) ? new Promise((go) => waiting.push(go)).then(() => answer(url, init)) : answer(url, init); };
  function answer(url, init) {
    if (opts.fail) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    if (/credential_priority_counts/.test(url)) return Promise.resolve({ ok: true, json: () => Promise.resolve(opts.asks === undefined ? [] : opts.asks) });
    if (/credential_priority_request/.test(url)) {
      posts.push({ headers: init.headers, body: JSON.parse(init.body) });
      if (opts.askFail) return Promise.resolve({ ok: false, status: opts.askFail === true ? 500 : opts.askFail, json: () => Promise.reject(new Error("no")) });
      return Promise.resolve({ ok: true, json: () => Promise.resolve(opts.askReply === undefined ? 3 : opts.askReply) });
    }
    if (/adopt_ai/.test(url)) {
      const ai = opts.ai === undefined ? null : opts.ai;
      return Promise.resolve(ai ? { ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(ai))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    }
    if (/shards\//.test(url)) {
      (opts.shardUrls || []).push(url);
      return Promise.resolve(opts.shard ? { ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(opts.shard))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    }
    if (/review_matches/.test(url)) return Promise.resolve(opts.matches ? { ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(opts.matches))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    const body = /adopt_more/.test(url) ? (opts.more === undefined ? MORE : opts.more) : /adopt_align/.test(url) ? ALIGN : (opts.data || DATA);
    if (body === null) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
  };
  w.requestAnimationFrame = (f) => setTimeout(f, 0);
  if (opts.io) {  // a stand-in IntersectionObserver the test fires by hand
    w.IntersectionObserver = function (cb, o) { this.cb = cb; this.o = o; opts.io.push(this); };
    w.IntersectionObserver.prototype.observe = function (el) { this.el = el; };
    w.IntersectionObserver.prototype.disconnect = function () { this.gone = true; };
  }
  w.eval(fs.readFileSync("cpl_api.js", "utf8"));
  w.eval(fs.readFileSync("credential_key.js", "utf8"));
  if (opts.matches) ["exhibit_draft.js", "review.js"].forEach((x) => w.eval(fs.readFileSync("library/adopt/" + x, "utf8")));
  w.eval(JS);
  return new Promise((res) => setTimeout(() => res({ w, d: w.document, writes, posts, letGo: () => waiting.splice(0).forEach((go) => go()) }), 60));
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 30));
function titles(d) { return Array.from(d.querySelectorAll("#ad-list .cred h3")).map((h) => h.textContent); }
function pick(d, id, key, on) {
  // Open a picker, set one checkbox, close it.
  d.querySelector("#" + id + " .pick-btn").click();
  const box = d.querySelector("#" + id + ' input[data-key="' + key + '"]');
  if (!box) throw new Error("no option " + key + " in " + id);
  box.checked = on !== false;
  box.dispatchEvent(new d.defaultView.Event("change", { bubbles: true }));
  const done = d.querySelector("#" + id + " .pp-done"); if (done) done.click();
}

(async function () {
  // The pure parts.
  const A = (await load()).w.CPL_ADOPT;
  const R = DATA.credentials.map((c, i) => Object.assign({ std: "awarded", _i: i }, c));
  const F = (o) => Object.assign({ q: "", colleges: {}, regions: {}, areas: {}, sectors: {}, types: {}, standing: { awarded: true }, sort: "az" }, o);
  check("no college filter: every credential, no scope", A.scope(DATA, F()) === null && A.rows(DATA, R, F()).length === 3);
  const sc0 = A.scope(DATA, F({ colleges: { 0: true } }));
  check("a credential a college gives CPL for is here; one it could add is open", A.stdOf(R[1], sc0) === "here" && A.stdOf(R[0], sc0) === "open" && A.stdOf(R[0], null) === "awarded");
  const open = A.rows(DATA, R, F({ colleges: { 0: true }, standing: { open: true } })).map((c) => c.t);
  check("open: what the college could add, its own course first", JSON.stringify(open) === JSON.stringify(["CompTIA Security+", "AP Biology"]));
  check("here: what the college gives CPL for", A.rows(DATA, R, F({ colleges: { 0: true }, standing: { here: true } })).map((c) => c.t).join() === "EMT");
  check("a region scopes two colleges", Object.keys(A.scope(DATA, F({ regions: { "Bay Area (Region 3)": true } }))).join() === "0,2");
  check("a region's open list drops what any of its colleges gives CPL for",
    A.rows(DATA, R, F({ regions: { "Bay Area (Region 3)": true }, standing: { open: true } })).map((c) => c.t).join() === "AP Biology");
  check("Area scopes like SW Region", Object.keys(A.scope(DATA, F({ areas: { D: true } }))).join() === "1");
  check("a content filter never drops a matrix column", A.cols(DATA, F({ sectors: { "51": true }, q: "zz" })).length === 3);
  check("search reads title and issuer, every word at a word start", A.rows(DATA, R, F({ q: "nremt emt" })).length === 1 && A.rows(DATA, R, F({ q: "mt" })).length === 0);
  check("how credit is given filters by index", A.rows(DATA, R, F({ types: { 0: true } })).map((c) => c.t).join() === "AP Biology");
  check("an exam groups under the exams, whatever its sector", A.groupKey(R[2]) === "exams" && A.groupKey(R[0]) === "11");
  check("fields order by size, the exams last", A.fieldOrder(DATA, R).keys.join() === "11,51,exams");
  check("MAP link is Request Quick Adopt's, Non-Military card",
    A.mapUrl("MAP-B") === "https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses?Exhibit=MAP-B&View=Non-Military");
  const page = /var MAP_PAGE = "([^"]+)"/.exec(MAPLINKS);
  check("the MAP page matches map_links.js", page && A.mapUrl("X").indexOf(page[1] + "?Exhibit=") === 0);
  const odd = [Object.assign({}, R[2], { t: 'Spanish, "Level 2"' })];
  check("list CSV quotes a cell with a quote or comma", A.csvList(DATA, odd).split("\r\n")[1].indexOf('"Spanish, ""Level 2"""') === 0);
  const mx = A.csvMatrix(DATA, R, [0, 1, 2]).split("\r\n");
  check("matrix CSV: units, and A where the college could adopt", mx[1] === "CompTIA Security+,A,3,3");
  // S766 (Sam, 2026-12-02): an empty CPL status is every status, as every other picker reads empty.
  const RA = R.concat([{ t: "Phlebotomy Technician", i: "NHA", s: "51", std: "held", a: [], c: [], m: [], y: [] },
    { t: "AWS Certified Cloud Practitioner", i: "Amazon Web Services", s: "11", std: "harvested", a: [], c: [], m: [], y: [] },
    { t: "Cisco Networking Essentials", i: "Cisco", s: "11", std: "inmap", a: [], c: [], m: [], y: [] }]);
  check("no CPL status picked: every row, held and harvested included", A.rows(DATA, RA, F({ standing: {} })).length === 6
    && A.rows(DATA, RA, F({ standing: {} })).some((c) => c.std === "held") && A.rows(DATA, RA, F({ standing: {} })).some((c) => c.std === "harvested"));
  check("the opening default still reads Earns CPL only", A.rows(DATA, RA, F()).length === 3 && A.rows(DATA, RA, F()).every((c) => c.std === "awarded"));
  check("an unchecked status ({awarded:false}) reads as every status", A.rows(DATA, RA, F({ standing: { awarded: false } })).length === 6);
  check("the public words for each credit status", A.STD.awarded === "Earns CPL" && A.STD.harvested === "Not yet evaluated" && A.STD.held === "Being reviewed");

  // The page, opened on a college.
  const one = await load("?college=Alpha%20College");
  let d = one.d;
  check("?college= opens on that college, on what it could add", /^2 credentials Alpha College could add/.test(d.getElementById("ad-state").textContent));
  check("the college shows as a chip and in its picker", /Alpha/.test(d.getElementById("ad-sel").textContent) && /Alpha College/.test(d.querySelector("#pk-college .sum").textContent));
  check("cards grouped by field, the exams last", titles(d).join("|") === "CompTIA Security+|AP Biology"
    && Array.from(d.querySelectorAll("#ad-list .grp-h")).map((h) => h.querySelector(".fold-h").firstChild.textContent).join("|") === "Computer Sciences|High school and college exams (AP, IB, CLEP, DSST)");
  const sec = d.querySelector("#ad-list .cred");
  check("the college's own course is named", /Matching course: Alpha CIS 9/.test(sec.textContent));
  const chips = Array.from(sec.querySelectorAll("a.chip"));
  check("Request Quick Adopt chips name the builders", chips.map((a) => a.textContent.replace(/ built.*/, "")).join() === "Beta,Gamma");
  check("every chip opens MAP in a new tab", chips.every((a) => /View=Non-Military$/.test(a.href) && a.target === "_blank" && /noopener/.test(a.rel)));
  check("an articulated card carries no ask; it offers Request Quick Adopt (Sam, 2026-11-06)", d.querySelectorAll("#ad-list .cred").length === 2
    && d.querySelectorAll("#ad-list .cred [data-req]").length === 0 && d.querySelectorAll("#ad-list .cred a.chip").length > 0);
  const hand = d.getElementById("ad-handout");
  check("Create Handout opens the college's visual", !hand.hidden && /cpl-opportunity\/\?college=Alpha%20College$/.test(hand.href));
  check("the status picker reads the scope's words", Array.from(d.querySelectorAll("#pk-standing .pp-row span:first-of-type")).map((s) => s.textContent).slice(0, 2).join("|") === "Earns CPL here|Earns CPL elsewhere");
  pick(d, "pk-standing", "open", false); pick(d, "pk-standing", "here", true);
  const emt = d.querySelector("#ad-list .cred");
  check("Earns CPL here shows the college's units", emt && /Earns CPL here: Alpha \(4\)/.test(emt.textContent) && /^1 credential with CPL at Alpha College/.test(d.getElementById("ad-state").textContent));
  check("a college is never offered its own exhibit", emt && !Array.from(emt.querySelectorAll("a.chip")).some((a) => /MAP-A/.test(a.href)));
  d.getElementById("ad-clear").click();
  check("Clear: Earns CPL, no handout, the address drops ?college=", d.querySelector("#pk-standing .sum").textContent === "Earns CPL"
    && d.getElementById("ad-handout").hidden && one.w.location.search === "" && titles(d).length === 3);
  pick(d, "pk-region", "r:Bay Area (Region 3)", true);
  check("a region newly picked opens on what it could add", /^1 credential Bay Area \(Region 3\) could add/.test(d.getElementById("ad-state").textContent));
  check("a builder outside the columns is named", /Delta University/.test(d.getElementById("ad-list").textContent));
  // The other statuses arrived from adopt_more.json.
  check("the other statuses are in the picker with counts", /Being reviewed/.test(d.querySelector("#pk-standing").innerHTML) && /Not yet evaluated/.test(d.querySelector("#pk-standing").innerHTML));
  const kpi = (id) => d.querySelector("#" + id + " b").textContent;
  check("the tiles follow a region: what earns credit at its colleges (Sam, 2026-11-06)", kpi("kpi-awarded") === "2" && kpi("kpi-colleges") === "2" && kpi("kpi-harvested") === "2"
    && d.querySelector("#kpi-awarded span").textContent === "Credentials with CPL here" && !d.getElementById("kpi-scope").hidden);
  d.getElementById("ad-clear").click();
  check("the tiles count the state with no filter", kpi("kpi-awarded") === "3" && kpi("kpi-colleges") === "3" && kpi("kpi-harvested") === "2"
    && d.querySelector("#kpi-awarded span").textContent === "Credentials with CPL" && d.getElementById("kpi-scope").hidden);
  // Sam, 2026-12-31: figures "clickable as filters". The one in use says so, and a second press lets go of it.
  const inUse = () => ["kpi-awarded", "kpi-colleges", "kpi-harvested"].filter((id) => d.getElementById(id).getAttribute("aria-pressed") === "true").join(), presses = [inUse()];
  for (const id of ["kpi-colleges", "kpi-colleges", "kpi-awarded", "kpi-awarded", "kpi-harvested", "kpi-harvested"]) { d.getElementById(id).click(); presses.push(inUse()); }
  check("a figure in use says so, one at a time, and a second press lets go of it", presses.join("|") === "kpi-awarded|kpi-colleges|kpi-awarded||kpi-awarded|kpi-harvested|kpi-awarded", presses.join("|"));
  pick(d, "pk-sector", "11", true);
  check("the tiles follow the field, whatever the credit status", kpi("kpi-awarded") === "1" && kpi("kpi-colleges") === "2" && kpi("kpi-harvested") === "1");
  d.getElementById("kpi-harvested").click();
  check("a tile opens what it counts, the field kept", !d.getElementById("ad-table-view").hidden
    && Array.from(d.querySelectorAll("#ad-tbl-body tr:not(.band) td:first-child")).map((td) => td.textContent).join() === "AWS Certified Cloud Practitioner");
  d.getElementById("ad-clear").click();
  d.querySelector('[data-view="list"]').click();
  const q = d.getElementById("ad-q"); q.value = "aws"; q.dispatchEvent(new one.w.Event("input"));
  await tick(220);
  check("a search names what it found with another status, and a word start never matches inside a word",
    /^Also found: 1 not yet evaluated$/.test(d.getElementById("ad-other").textContent) && titles(d).length === 0);
  d.querySelector('#ad-other [data-std="harvested"]').click();
  const kn = await load();
  kn.d.getElementById("ad-q").value = "cisco"; kn.d.getElementById("ad-q").dispatchEvent(new kn.w.Event("input", { bubbles: true })); await tick(300);
  check("⭐ Also found keeps CPL in capitals", kn.d.getElementById("ad-other").textContent === "Also found: 1 known to a college, no CPL yet");
  check("one press adds that status", titles(d).join() === "AWS Certified Cloud Practitioner" && /Not yet evaluated/.test(d.querySelector("#ad-list .cred").textContent)
    && d.querySelector("#ad-list .cred .ev").textContent === "certification");
  d.querySelector("#ad-list .cred [data-open]").click();
  await tick(40);
  check("where the record comes from waits in the panel", /in the Credential Engine Registry · 4 issuer skill areas · read from the issuer’s page/.test(d.querySelector("#pn-body .ev").textContent));
  d.getElementById("pn-close").click();
  d.getElementById("ad-clear").click();

  // The List.
  d.querySelector('[data-view="table"]').click();
  check("the List shows and the cards hide", !d.getElementById("ad-table-view").hidden && d.getElementById("ad-list-view").hidden);
  check("the List's columns: the credit status its own, the ask on the right (Sam, 2026-11-06)", Array.from(d.querySelectorAll("#ad-tbl thead th")).map((t) => t.textContent).join("|") === "Credential|Issuer|Field|Type|CPL status|Recommended|Colleges|Median units|Request");
  check("the colgroup matches the columns, and a band spans them", d.querySelectorAll("#ad-tbl col").length === 9 && d.querySelector("#ad-tbl-body tr.band th").getAttribute("colspan") === "9");
  check("a band per field", d.querySelectorAll("#ad-tbl-body tr.band").length === 3);
  check("one line a credential: no second line under the title", !d.querySelector("#ad-tbl-body .sub") && /\.tbl\.one td \{ white-space: nowrap; overflow: hidden; text-overflow: ellipsis/.test(PAGE));
  pick(d, "pk-standing", "harvested", true);
  const hrows = Array.from(d.querySelectorAll("#ad-tbl-body tr:not(.band)")).filter((tr) => tr.children[6].textContent === "0");
  check("a 0 stays a 0, the status in its column, the ask in the last", hrows.length === 2
    && hrows.every((tr) => tr.children.length === 9 && tr.children[6].textContent === "0" && tr.children[4].textContent === "Not yet evaluated"
      && tr.children[8].querySelector(".req-w[data-req]") && tr.children[8].querySelector(".req-w").textContent === "Request"
      && tr.children[8].querySelector(".req-w").getAttribute("aria-label") === "Request review of " + tr.children[0].textContent));
  // #3405 item 4: a not-yet-evaluated credential CPL-AI rated by folded title names one course, for faculty review.
  d.querySelector('[data-view="list"]').click(); await tick(20);
  const awsCard = Array.from(d.querySelectorAll("#ad-list .cred")).filter((x) => /AWS Certified/.test(x.textContent))[0];
  const chip = awsCard && awsCard.querySelector(".aichip .chip");
  check("CPL-AI course match chip names a college course, its evidence word, the other colleges", chip
    && /^CPL-AI course match: \S.* CIS 7 Cloud Basics$/.test(chip.textContent) && chip.getAttribute("data-sec") === "pn-ai"
    && /Strong evidence, 2 more colleges match/.test(awsCard.textContent) && /the college decides/.test(awsCard.textContent));
  check("a credential with no title match carries no chip", !Array.from(d.querySelectorAll("#ad-list .cred")).filter((x) => /Chainsaws/.test(x.textContent))[0].querySelector(".aichip"));
  d.querySelector('[data-view="table"]').click(); await tick(20);
  check("the status cell's title carries the evidence", /Not yet evaluated · /.test(hrows.map((tr) => tr.children[4].title).join("|")));
  d.querySelector('#ad-tbl-body button[data-q="CompTIA"]').click();
  check("the issuer drills down to a search", d.getElementById("ad-q").value === "CompTIA" && d.querySelectorAll("#ad-tbl-body tr:not(.band)").length === 1);
  d.getElementById("ad-clear").click();

  // The matrix.
  pick(d, "pk-region", "r:Bay Area (Region 3)", true);
  pick(d, "pk-standing", "here", true);
  d.querySelector('[data-view="matrix"]').click();
  check("the matrix shows and the List hides", !d.getElementById("ad-matrix-view").hidden && d.getElementById("ad-table-view").hidden);
  const heads = Array.from(d.querySelectorAll(".mx thead th.ch")).map((t) => t.textContent);
  check("a region narrows the columns", heads.join() === "Alpha,Gamma");
  check("column headers are scoped", d.querySelectorAll('.mx thead th[scope="col"]').length === 3);
  check("a band row and three credential rows, each a row header", d.querySelectorAll('.mx tbody tr.grp-row').length === 3 && d.querySelectorAll('.mx tbody tr:not(.grp-row) th[scope="row"]').length === 3);
  check("an awarded cell is a button with the units", d.querySelectorAll(".mx td.art button").length === 3);
  const could = d.querySelector(".mx td.could button");
  check("a could-adopt cell reads A and says so", could && could.textContent === "A" && /could adopt/.test(could.getAttribute("aria-label")));
  check("the matrix sits in a labelled region", d.getElementById("ad-mx-wrap").getAttribute("role") === "region" && d.getElementById("ad-mx-wrap").getAttribute("aria-label"));
  d.querySelector(".mx td.art button").click();
  await tick(80);
  const panel = d.getElementById("ad-panel");
  check("a cell opens the panel at that college", panel.classList.contains("open") && panel.getAttribute("aria-hidden") === "false" && /Credential at (Alpha|Gamma)/.test(d.getElementById("pn-kicker").textContent)
    && /awards <b>\d/.test(d.querySelector("#pn-body .focus").innerHTML));
  check("the panel names the colleges and the analysis; an articulated credential carries no ask", /^CPL at \d colleges?, (median )?\d units$/.test(d.getElementById("pn-awards").textContent)
    && !d.querySelector("#pn-body .req")
    && /Analysis for faculty/.test(d.getElementById("pn-body").textContent));
  const rvAsk = d.querySelector("#ad-review .chips [data-review]");
  check("a Worth a faculty review card offers one step, the review, whose panel holds the ask (Sam, 2026-11-06 and 2026-12-31)", rvAsk && rvAsk.textContent === "Review" && /^Review \S/.test(rvAsk.getAttribute("aria-label")));
  rvAsk.click();
  await tick(40);
  check("its panel carries the request routes", /Find your college/.test(d.querySelector("#pn-body .req").textContent) && /Credit for Being You/.test(d.querySelector("#pn-body .req").textContent));
  check("the statewide route is a request to prioritize review, never an evaluation promise (Sam, Sheet 162)",
    d.getElementById("pn-req").textContent.indexOf("Request review") === 0
    && /Ask the Credit for Prior Learning Initiative and the Academic Senate \(ASCCC\) to prioritize this credential for review/.test(d.querySelector("#pn-body .req").textContent)
    && /Each college’s faculty decide/.test(d.querySelector("#pn-body .req").textContent) && /no reply/.test(d.querySelector("#pn-body .req").textContent)
    && !/evaluat(e|ion) (it|your credential) for you|will evaluate|setting up a request list/.test(d.querySelector("#pn-body .req").textContent));
  const askForm = d.getElementById("pn-ask-form");
  check("the form takes the credential, the picked college and an optional email", askForm && askForm.getAttribute("data-cred") === d.querySelector("#pn-body h2").textContent
    && askForm.querySelector("#pn-ask-college") && askForm.querySelector("#pn-ask-email").type === "email"
    && askForm.querySelector("button[type=submit]").textContent === "Request review" && askForm.querySelector("button[type=submit]").classList.contains("word"));
  askForm.querySelector("#pn-ask-college").value = "Alpha College";
  askForm.querySelector("#pn-ask-email").value = "someone@example.edu";
  askForm.dispatchEvent(new d.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  await tick(40);
  const posted = one.posts[0];
  check("Ask posts once to the one INSERT-only function, with the public key and no Authorization, the credential, the college, the email and the source",
    one.posts.length === 1 && posted.body.p_credential === askForm.getAttribute("data-cred") && posted.body.p_college === "Alpha College"
    && posted.body.p_email === "someone@example.edu" && posted.body.p_source === "catalog" && posted.headers.apikey === require("../cpl_api.js").key && !posted.headers.Authorization);
  check("the reply is the count, said in the panel and in its heading", d.getElementById("pn-ask-msg").textContent === "Request sent. 3 asked so far."
    && d.getElementById("pn-req").textContent === "Request review 3 asked" && askForm.hidden);
  check("the page remembers nothing of the ask", one.writes.every((k) => k === "cpl_theme" || k === "cpl_catalog_panel_w"));
  const sp = Array.from(d.querySelectorAll("#pn-body .verdict"));
  check("the analysis reads adopt_align.json and labels its score illustrative", sp.length === (/CompTIA/.test(d.querySelector("#pn-body h2").textContent) ? 1 : 0)
    && (!sp.length || (/Recommendation to adopt or adapt/.test(sp[0].textContent) && /Illustrative/.test(sp[0].textContent))));
  check("the panel has a resize grip", d.getElementById("pn-grip").getAttribute("role") === "separator" && d.getElementById("pn-grip").getAttribute("aria-orientation") === "vertical");
  d.getElementById("pn-close").click();
  check("Close shuts the panel", !panel.classList.contains("open") && panel.getAttribute("aria-hidden") === "true");
  d.querySelector(".mx thead th.ch button").click();
  check("a column heading picks that college", /class="ch">Alpha</.test(d.getElementById("ad-sel").innerHTML) && d.querySelectorAll(".mx thead th.ch").length === 1
    && /Alpha College/.test(d.querySelector("#pk-college .sum").textContent));
  check("the page remembers no filter", one.writes.every((k) => k === "cpl_theme" || k === "cpl_catalog_panel_w"));

  // A failed post says so and leaves the form; the counts read paints beside the credential.
  const opts4 = { askFail: true, asks: [{ credential: "certified welder (cw)", n: 4 }, { credential: "comptia security+", n: 3 }, { credential: "AWS Certified Cloud Practitioner", n: 2 }] }, nay = await load("", opts4);
  d = nay.d;
  await tick(40);
  d.querySelector("#ad-review [data-review]").click();
  await tick(40);
  const bf = d.getElementById("pn-ask-form");
  check("a credential's count paints on its card and in the panel's heading", d.querySelector("#ad-review .cred .askn").textContent === "4 asked"
    && /4 asked$/.test(d.getElementById("pn-req").textContent) && nay.w.CPL_ADOPT.asked({ t: "AWS Certified Cloud Practitioner" }) === 2);
  bf.dispatchEvent(new d.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  await tick(40);
  const said500 = d.getElementById("pn-ask-msg").textContent;
  opts4.askFail = 429;
  bf.dispatchEvent(new d.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  await tick(40);
  check("a full day says to send it tomorrow, and the form stays", /full\. Send it again tomorrow, or ask your college\.$/.test(d.getElementById("pn-ask-msg").textContent) && !bf.hidden, d.getElementById("pn-ask-msg").textContent);
  opts4.askFail = true;
  bf.dispatchEvent(new d.defaultView.Event("submit", { bubbles: true, cancelable: true }));
  await tick(40);
  check("a failed post says so and keeps the form", /^Not sent\. Try again/.test(said500) && /^Not sent\. Try again/.test(d.getElementById("pn-ask-msg").textContent) && !bf.hidden && !bf.querySelector("button[type=submit]").disabled);
  d.querySelector('[data-view="table"]').click();
  check("the List says how many asked, beside the credential", Array.from(d.querySelectorAll("#ad-tbl td .askn")).some((x) => x.textContent === "3 asked"));

  // Without adopt_more.json the page stands on the settled credentials.
  // Sierra (Sam, 2026-12-31: "incorporate sierra as we've done with pathways"): a question opens her and moves the list.
  const sr = await load(), sw = sr.w, sd = sr.d, toHer = [], el = (id) => sd.getElementById(id), chipsNow = () => [].map.call(sd.querySelectorAll("#ad-sel .ch"), (c) => c.textContent.replace(/[^\w ()+]/g, "").trim()).join("|");
  sw.eval(fs.readFileSync("cpl_pathways_say.js", "utf8")); sw.CPL_SIERRA_BAR = { ask: (q, from) => { toHer.push([q, from && from.id]); sw.CPL_SIERRA_HEARD(q); } };   // her page hands each question back once
  const askHer = (q) => { el("ad-ask-q").value = q; el("ad-ask").dispatchEvent(new sw.Event("submit", { bubbles: true, cancelable: true })); };
  const whole = titles(sd).join();
  askHer("I have an EMT license and want credit at Beta College"); await tick(20);
  check("a question goes to Sierra word for word, and the field is empty again", JSON.stringify(toHer) === '[["I have an EMT license and want credit at Beta College","ad-ask-q"]]' && el("ad-ask-q").value === "", JSON.stringify(toHer));
  check("the list follows it: the credential and the college it names, as typed", el("ad-q").value === "EMT" && titles(sd).join() === "EMT" && /Beta/.test(chipsNow()) && /Earns CPL here/.test(chipsNow()), el("ad-q").value + " " + titles(sd).join() + " " + chipsNow());
  check("the question stands above the list with a way back", !el("ad-asked").hidden && /EMT license/.test(el("ad-asked-q").textContent));
  sw.CPL_SIERRA_HEARD("I also passed AP Biology"); await tick(20);
  check("a follow-up in her panel moves the list too, and is not sent to her twice", titles(sd).join() === "AP Biology" && el("ad-q").value === "AP Biology" && toHer.length === 1, titles(sd).join());
  sw.CPL_SIERRA_HEARD("Is financial aid available?"); await tick(20);
  check("words that name nothing here leave the list as it stands", titles(sd).join() === "AP Biology" && /AP Biology/.test(el("ad-asked-q").textContent));
  sw.CPL_SIERRA_HEARD("I have a Certified Welder card"); await tick(20);
  check("a credential no college credits yet leads to its faculty review", el("ad-q").value === "Welder" && titles(sd).length === 0 && /Certified Welder/.test(el("ad-review").textContent) && !/Coder/.test(el("ad-review").textContent), el("ad-q").value);
  el("kpi-harvested").click(); await tick(20);
  check("the question leaves once the filters move on by hand", el("ad-asked").hidden);
  sw.CPL_SIERRA_HEARD("I have an EMT license and want credit at Beta College"); await tick(20); el("ad-asked-clear").click(); await tick(20);
  check("Clear gives the whole list back", el("ad-asked").hidden && el("ad-q").value === "" && titles(sd).join() === whole, titles(sd).join());
  sd.querySelector("#ad-list .cred h3 button").click(); await tick(20);
  const askWord = sd.querySelector("#pn-body [data-ask-sierra]"); askWord.click();
  check("a credential's panel asks her about it", toHer.length === 2 && /^How do I get credit for .+\?$/.test(toHer[1][0]) && askWord.textContent === "Ask Sierra" && askWord.getAttribute("aria-label").indexOf("Ask Sierra") === 0, JSON.stringify(toHer[1]));
  const lone = await load("", { more: null });
  check("no adopt_more.json: the page still paints and hides the harvested tile", titles(lone.d).length === 3 && lone.d.getElementById("kpi-harvested").hidden);

  // Worth a faculty review.
  function reviewTitles(d) { return Array.from(d.querySelectorAll("#ad-review .cred h3")).map((h) => h.textContent); }
  const rv = await load("?college=Alpha%20College");
  d = rv.d;
  check("review: shown with every card, a college pick notwithstanding", !d.getElementById("review").hidden
    && reviewTitles(d).join("|") === "Certified Welder (CW)|Certified Professional Coder (CPC)");
  check("review: its heading and count", d.getElementById("ad-review-h").textContent === "Worth a faculty review" && d.getElementById("ad-review-state").textContent === "2 credentials");
  const cw = d.querySelector("#ad-review .cred");
  check("review: a card is short, the title, the issuer and one word (#3405)", cw.querySelector(".meta") && !cw.querySelector("dl.tags") && [].map.call(cw.querySelectorAll("button"), (b) => b.textContent).join() === "Certified Welder (CW),Review");
  d.querySelector('[data-fold="review"]').click();
  check("review: the strip folds under its heading", d.getElementById("ad-review-body").hidden);
  d.querySelector('[data-fold="review"]').click();
  d.querySelector('[data-rvv="list"]').click();
  const rvt = () => d.querySelector("#ad-review table.rvt");
  check("review: List shows a table, remembered with the folds (Sam, 2026-12-31: \"viewable in listview as well as card view\")", rvt() && Array.from(rvt().querySelectorAll("thead th")).map((h) => h.textContent + h.scope).join() === "Credentialcol,Issuercol,Coursecol,Matchcol,Actioncol" && rvt().rows.length === 3
    && JSON.parse(d.defaultView.localStorage.getItem("cpl_catalog_folds")).rvView === "list" && d.querySelector('[data-rvv="list"]').getAttribute("aria-pressed") === "true");
  d.querySelector('[data-rvv="cards"]').click();
  check("review: Cards brings the cards back", !rvt() && d.querySelectorAll("#ad-review .cred").length === 2 && d.querySelector('[data-rvv="cards"]').getAttribute("aria-pressed") === "true");
  const grip = d.getElementById("ad-review-grip"), boxH = () => d.getElementById("ad-review-box").style.getPropertyValue("--review-h"), press = (k) => grip.dispatchEvent(new d.defaultView.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  const h0 = boxH(); press("ArrowDown"); const h1 = boxH(); press("Home");
  check("review: its height is the reader's, by the keyboard too, and is kept (Sam, 2026-12-31: \"make the section resizable\")", h0 === "300px" && h1 === "324px" && boxH() === "112px" && grip.getAttribute("aria-valuenow") === "112" && d.defaultView.localStorage.getItem("cpl_catalog_review_h") === "112", [h0, h1, boxH()].join());
  d.querySelector("#ad-review .cred h3 button").click();
  const rp = d.getElementById("pn-body");
  check("review: the title opens the whole review", rp.querySelector("h2").textContent === "Certified Welder (CW)" && !!rp.querySelector("#pn-req") && !!rp.querySelector("#pn-skills"));
  check("review: its facts are a description list in order", Array.from(rp.querySelectorAll("dl.tags dt")).map((x) => x.textContent).join() === "Occupations,Field,Level,Related credential with CPL");
  check("review: the related credential is named without the acronym", /AWS D1\.1 Structural Welder Qualification/.test(rp.querySelector("dl.tags").textContent));
  const rl = Array.from(rp.querySelectorAll('.lines a[target="_blank"]')).filter((a) => !/Find your college|Credit for Being You/.test(a.textContent));
  check("review: the Registry record and the issuer's page, each in a new tab", rl.length === 2 && rl[0].href === "https://credentialengineregistry.org/resources/ce-1" && rl.every((a) => /noopener/.test(a.rel)), rl.map((a) => a.href).join());
  d.getElementById("pn-close").click();
  pick(d, "pk-sector", "51", true);
  check("review: the field filters it", reviewTitles(d).join() === "Certified Welder (CW)" && d.getElementById("ad-review-state").textContent === "1 of 2 credentials");
  check("review: the pure filter", rv.w.CPL_ADOPT.reviewRows(DATA, { q: "", sectors: { "11": true } }).map((r) => r.k).join() === "ce-2");
  // The course match (Sam, 2026-12-31: "the skills from the agency issuer ... aligned with the outcomes and slos of the MID courses ... with a confidence bar").
  const MATCH = { schema: 1, colleges: ["Alpha College", "Beta College"], matches: { "ce-2": { skills: [["Medical terminology", ""], ["ICD-10-CM coding", "30%"]], courses: [
    { id: "HIT M1001", cid: null, t: "Medical Coding", u: [3, 4], match: 60, on_file: 2, at: [[0, "HIT 10", "Coding for Clinics", 4], [1, "HIM 2", "", 3]],
      rows: [["Explain the revenue cycle.", "Alpha College HIT 10", 1, 0, [], "The certification does not name it."], ["Assign ICD-10-CM codes.", "Beta College HIM 2", 2, 100, [1], ""], ["Define medical terms.", "Beta College HIM 2", 2, 80, [0], "Covers the terms; word roots are left out."]] },
    { id: "HIT M1002", cid: null, t: "Medical Billing", u: [2, 2], match: 20, at: [[1, "HIM 9", "", 2]], rows: [["Prepare a claim.", "Beta College HIM 9", 1, 20, [1], "Covers the codes on the claim only."]] }] } } };
  const mt = await load("?college=Alpha%20College", { matches: MATCH }), md = mt.d, mq = (x) => md.querySelector(x), mw = mt.w;
  check("match: the strongest match leads, its course and its bar on the card", reviewTitles(md).join("|") === "Certified Professional Coder (CPC)|Certified Welder (CW)" && /HIT M1001 Medical Coding/.test(mq("#ad-review .cred .says").textContent) && /60$/.test(mq("#ad-review .cred .says").textContent) && mq("#ad-review .cred .conf i").style.width === "60%");
  // A bar and its number are one piece on every view that draws them: on the Certified Welder card the number stood alone on a line.
  const pair = (el) => { const n = el.parentNode; return n.className === "conf-n" && n.firstChild === el && n.childNodes.length === 2 && /^[\d.]+$/.test(n.lastChild.data || ""); };
  const bars = (root) => Array.from(root.querySelectorAll(".conf")), cardBars = bars(mq("#ad-review")).filter((x) => !x.closest(".rvw-m"));
  check("⭐ match: a bar and its number never part", cardBars.length > 0 && cardBars.every(pair) && bars(d.getElementById("ad-panel")).every(pair) && /\n\.conf-n \{ white-space: nowrap; \}/.test(PAGE)
    && (JS.match(/class="conf"/g) || []).length === 1 && /class="conf-n"><span class="conf"/.test(JS));
  mq("#ad-review .cred h3 button").click(); await tick(20);
  const boxes = () => Array.from(md.querySelectorAll("#rv-match [data-rv-met]")), says = () => Array.from(md.querySelectorAll("#rv-match .rvw-l label")).map((x) => x.textContent), tally = () => mq("#rv-sum").textContent;
  check("match: each outcome stands with its score, highest first, and none is checked for the reader", says().join("|") === "Assign ICD-10-CM codes.|Define medical terms.|Explain the revenue cycle." && boxes().every((b) => !b.checked) && tally() === "0 of 3 outcomes met");
  check("match: the issuer's words beside it, or that the certification does not hold it", /Certification: ICD-10-CM coding/.test(mq("#rv-match li").textContent) && /Not in the certification/.test(mq("#rv-match li:last-child").textContent) && /2 of 2 outlines ask the same/.test(mq("#rv-match li").textContent));
  check("match: the college in the filters sees its own course and units", /Alpha College: HIT 10/.test(mq(".rvw-at").textContent) && mq("#rv-units").value === "4");
  check("match: nothing for MAP until an outcome is checked", mq("#rv-exhibit").textContent === "");
  mq("[data-rv-good]").click();
  check("match: one word checks every outcome at 70 and up", tally() === "2 of 3 outcomes met" && boxes().map((b) => b.checked).join() === "true,true,false");
  const exf = () => Array.from(md.querySelectorAll("#rv-exhibit .exd-t tr")).map((r) => r.cells[0].textContent + "=" + r.cells[1].textContent);
  check("match: the exhibit for MAP is filled from what is checked", exf().indexOf("Exhibit Title=Certified Professional Coder") >= 0 && exf().indexOf("Course=HIT 10 Coding for Clinics") >= 0 && exf().indexOf("Units=4") >= 0 && exf().filter((x) => /^Title=/.test(x)).join() === "Title=Assign ICD-10-CM codes.,Title=Define medical terms.", exf().join("|"));
  boxes()[1].checked = false; boxes()[1].dispatchEvent(new mw.Event("change"));
  check("match: a check taken back leaves the count and the exhibit", tally() === "1 of 3 outcomes met" && exf().filter((x) => /^Title=/.test(x)).length === 1);
  check("match: the request says what goes with it, and one word leads there", mq("#rv-goes").textContent === "Your review goes with it: 1 of 3 outcomes met, 4 units." && !mq("#rv-goes").hidden && (mq("[data-rv-send]").click(), md.activeElement.id) === "pn-ask-college", mq("#rv-goes").textContent);
  const nt = mw.CPL_REVIEW.note("ce-2");
  check("match: the request carries the review in its note, within the note's 1,000 characters: its link, the facts, every checked outcome", /^Faculty review\nLink: library\/adopt\/\?credential=Certified%20Professional%20Coder/.test(nt) && /Course: HIT 10/.test(nt) && nt.split("\nMet\n")[1].split("\n").length === Number(tally().split(" ")[0]) && nt.length <= 1000, nt);
  // The review has an address: the browser's own while it is open, a link that opens it again with the same marks, and none once it closes.
  {
  const addr = mw.location.search, tail = new URLSearchParams(addr), sent = tally(), boxed = boxes().map((b) => b.checked).join();
  check("match: the open review is in the address: credential, college, common course, marks and units", tail.get("credential") === "Certified Professional Coder (CPC)" && tail.get("college") === "Alpha College" && tail.get("review") === "HIT M1001" && tail.get("met").split(".").length === Number(sent.split(" ")[0]) && !!tail.get("units"), addr);
  const back = await load(addr, { matches: MATCH }), bq = (x) => back.d.querySelector(x); await tick(40);
  check("⭐ match: the link opens the same review, with the same outcomes checked and the same units", bq("#rv-sum") && bq("#rv-sum").textContent === sent && Array.from(back.d.querySelectorAll("#rv-match [data-rv-met]")).map((b) => b.checked).join() === boxed && bq("#rv-units").value === tail.get("units") && /Certified Professional Coder/.test(bq("#pn-body h2").textContent), bq("#pn-body h2") && bq("#pn-body h2").textContent);
  const other = JSON.parse(JSON.stringify(MATCH).replace("Assign ICD-10-CM codes.", "Assign ICD-10-CM codes to charts.")), moved = await load(addr, { matches: other }); await tick(40);
  check("match: an outcome reworded since comes back unchecked, never another in its place", moved.d.querySelectorAll("#rv-match [data-rv-met]:checked").length === Number(sent.split(" ")[0]) - (boxed.split(",")[0] === "true" ? 1 : 0), moved.d.querySelectorAll("#rv-match [data-rv-met]:checked").length);
  back.d.getElementById("pn-close").click(); await tick(20);
  check("match: closing the review takes it out of the address, and the college stays", back.w.location.search === "?college=Alpha%20College", back.w.location.search);
  }
  mq("#pn-ask-form").dispatchEvent(new mw.Event("submit", { bubbles: true, cancelable: true })); await tick(20);
  check("match: and it is sent with the request", mt.posts.length === 1 && mt.posts[0].body.p_note === nt && mt.posts[0].body.p_credential === "Certified Professional Coder (CPC)");
  mq("#rv-course").value = "1"; mq("#rv-course").dispatchEvent(new mw.Event("change")); await tick(20);
  check("match: another course has its own outcomes and marks", says().join() === "Prepare a claim." && tally() === "0 of 1 outcome met" && !/Alpha College/.test(mq(".rvw-at").textContent));
  mq("#rv-course").value = "0"; mq("#rv-course").dispatchEvent(new mw.Event("change")); await tick(20);
  check("match: the first course keeps its marks while the page is open, and nothing is stored", tally() === "1 of 3 outcomes met" && mt.writes.every((k) => !/review_m|cpl_review/.test(k)));
  md.getElementById("pn-close").click(); [].slice.call(md.querySelectorAll("#ad-review .cred h3 button"))[1].click(); await tick(20);
  check("match: a credential with no match yet shows its facts and the ask alone", !mq("#rv-match") && !!mq("#pn-req") && mw.CPL_REVIEW.note("ce-1") === null);
  const nd = await load("", { data: Object.assign({}, DATA, { review: [] }) });
  check("review: no rows, no section", nd.d.getElementById("review").hidden);

  // A broken issuer link (kb/_check_credential_links.py, S766): plain words with the date, no link; u stays on the card.
  const brk = Object.assign({}, DATA, { review: [Object.assign({}, DATA.review[0], { lk: "broken", lc: "2026-12-03" })] });
  const bd = (await load("", { data: brk })).d;
  const bc = bd.querySelector("#ad-review .cred");
  bc.querySelector("h3 button").click();
  const bw = bd.querySelector("#pn-body .lines"), bl = Array.from(bw.querySelectorAll("a"));
  check("review: a broken issuer link is named as not found, with the date and no link",
    /Issuer’s page not found on 2026-12-03/.test(bw.textContent)
    && bl.length === 1 && bl[0].href === "https://credentialengineregistry.org/resources/ce-1"
    && !bc.querySelector('a[href="https://aws.example/cw"]'));

  // Lazy loading in place of Show more (Sam, 2026-11-06).
  const many = Object.assign({}, DATA, { review: [], credentials: Array.from({ length: 100 }, (_, i) => ({ t: "Cred " + String(i).padStart(3, "0"), i: "X", y: [1], s: "11", p: 3, a: [[1, 3, ""]] })) });
  const ios = [];
  const lz = await load("", { data: many, more: null, io: ios });
  d = lz.d;
  check("lazy: the first batch, a sentinel, no Show more", d.querySelectorAll("#ad-list .cred").length === 72 && d.getElementById("ad-list-sentinel") && d.getElementById("ad-more").hidden);
  let live = ios.filter((o) => !o.gone).pop();
  live.cb([{ isIntersecting: true }]);
  check("lazy: nearing the end draws the rest and drops the sentinel", d.querySelectorAll("#ad-list .cred").length === 100 && !d.getElementById("ad-list-sentinel"));
  const ios2 = [];
  d = (await load("", { data: many, more: null, io: ios2 })).d;
  d.querySelector('[data-view="table"]').click();
  live = ios2.filter((o) => !o.gone).pop();
  check("lazy: the List watches against its own box", live && live.o.root === d.getElementById("ad-tbl-wrap") && live.el.id === "ad-tbl-sentinel" && d.getElementById("ad-more-t").hidden);
  const plain = await load("", { data: many, more: null });
  check("lazy: without IntersectionObserver, Show more stays", !plain.d.getElementById("ad-more").hidden && /28 more/.test(plain.d.getElementById("ad-more").textContent));

  const bad = await load("", { fail: true });
  check("a failed read says so", bad.d.getElementById("ad-state").textContent === "Credentials not loaded. Reload the page." && !bad.d.querySelector("#ad-list .cred"));

  // The badges, the Recommendations filter and the Recommended column (Sam, 2026-11-06: "like badges on the credential").
  const rb = await load("", { data: REC, ai: AIF });
  d = rb.d;
  await tick(40);
  const secCard = Array.from(d.querySelectorAll("#ad-list .cred")).filter((x) => /CompTIA/.test(x.textContent))[0];
  check("a recommended credential's card carries both badges, as words", secCard && Array.from(secCard.querySelectorAll(".badge")).map((b) => b.textContent).join("|") === "Statewide recommendation|CPL-AI course match"
    && Array.from(d.querySelectorAll("#ad-list .cred")).filter((x) => /EMT/.test(x.textContent))[0].querySelectorAll(".badge").length === 0);
  check("the recommendation figures sit in the header boxes (#3405)", d.getElementById("f-sw").classList.contains("kpi") && d.getElementById("f-sw").parentNode.classList.contains("kpis")
    && d.querySelector("#f-sw b").textContent === "1" && d.querySelector("#f-sw span").textContent === "Statewide recommendation"
    && d.querySelector("#f-ai b").textContent === "1" && d.querySelector("#f-ai span").textContent === "CPL-AI course match" && !d.querySelector(".filters .recs"));
  d.getElementById("f-sw").click();
  check("Statewide recommendation filters to the credentials that carry one", titles(d).join() === "CompTIA Security+" && d.getElementById("f-sw").getAttribute("aria-pressed") === "true");
  d.getElementById("f-sw").click();
  check("pressed again, it lets go", titles(d).length === 3);
  // #3405: Clear all filters up top shows whenever the filters leave clearAll()'s default, a CPL status change included.
  const ct = d.getElementById("ad-clear-top");
  d.getElementById("ad-clear").click(); await tick(20);
  check("Clear all filters hides at the default", ct.hidden && /Clear all filters/.test(ct.textContent) && ct.parentNode.querySelector("#ad-sel"));
  d.getElementById("kpi-harvested").click(); await tick(20);
  check("Clear all filters shows on a CPL status change alone", !ct.hidden);
  ct.click(); await tick(20);
  check("Clear all filters restores the default, as the one beside the downloads does", ct.hidden && titles(d).length === 3);
  d.getElementById("f-ai").click(); await tick(20);
  check("a pressed recommendation figure shows Clear all filters", !ct.hidden);
  ct.click(); await tick(20);
  // S766 (Sam, 2026-12-02, 4:35 PM PT): clearing CPL status shows every status; it never empties the list.
  {
    const all = ["CompTIA Security+", "EMT", "AP Biology", "Phlebotomy Technician", "AWS Certified Cloud Practitioner", "Chainsaws Level 1", "Cisco Networking Essentials"];
    const every = (dd) => { const t = titles(dd); return t.length === 7 && all.every((x) => t.indexOf(x) >= 0); };
    const ways = {
      "the chip's remove button": (dd) => { const b = Array.from(dd.querySelectorAll("#ad-sel button")).filter((x) => x.getAttribute("aria-label") === "Remove Earns CPL")[0]; b.click(); },
      "the picker's Clear": (dd) => { dd.querySelector("#pk-standing .pick-btn").click(); dd.querySelector("#pk-standing .pp-clear").click(); dd.querySelector("#pk-standing .pp-done").click(); },
      "unchecking the box": (dd) => pick(dd, "pk-standing", "awarded", false),
    };
    for (const name of Object.keys(ways)) {
      const v = await load(); const dd = v.d; await tick(40);
      const top = dd.getElementById("ad-clear-top");
      if (name === "the chip's remove button") {
        check("on load: the chip reads Earns CPL, three listed, no Clear all filters",
          /class="ch">Earns CPL</.test(dd.getElementById("ad-sel").innerHTML) && titles(dd).length === 3 && top.hidden);
      }
      ways[name](dd); await tick(20);
      check("cleared by " + name + ": Every status, all seven listed, Clear all filters shows",
        /Every status/.test(dd.querySelector("#pk-standing .sum").textContent) && dd.getElementById("ad-empty").hidden && every(dd) && !top.hidden);
      if (name === "the chip's remove button") {
        const s = dd.getElementById("ad-q") || dd.querySelector('input[type="search"]');
        s.value = "aws"; s.dispatchEvent(new dd.defaultView.Event("input", { bubbles: true })); await tick(400);
        check("a search with Every status names no other status", titles(dd).join() === "AWS Certified Cloud Practitioner" && !/Also found/.test(dd.body.textContent));
        s.value = ""; s.dispatchEvent(new dd.defaultView.Event("input", { bubbles: true })); await tick(400);
        check("emptying the search keeps every status listed", every(dd) && dd.getElementById("ad-empty").hidden);
        top.click(); await tick(20);
        check("Clear all filters restores Earns CPL", titles(dd).length === 3 && top.hidden && dd.querySelector("#pk-standing .sum").textContent === "Earns CPL");
      }
    }
  }
  // Sam, 2026-12-31: "delete explainer text". No About word and no introduction; Start with and the photos stand open.
  check("Start with and the photos stand open, and no About word or explainer is on the page", !d.querySelector('[data-fold="intro"], .lede, #ad-intro')
    && !d.getElementById("ad-hero").hidden && !d.querySelector(".start").closest("[hidden]"));
  const gb = d.querySelector("#ad-list .grp-h .fold-h");
  check("a field group starts open", gb.getAttribute("aria-expanded") === "true" && !d.getElementById(gb.getAttribute("aria-controls")).hidden);
  gb.click();
  check("a field group folds, and the fold is remembered by its label", gb.getAttribute("aria-expanded") === "false" && d.getElementById(gb.getAttribute("aria-controls")).hidden
    && JSON.parse(d.defaultView.localStorage.getItem("cpl_catalog_folds")).grp[gb.getAttribute("data-grp")] === true);
  gb.click();
  check("filters are never stored", !/colleges|standing|"q"/.test(d.defaultView.localStorage.getItem("cpl_catalog_folds")));
  d.querySelector('[data-view="table"]').click();
  const recCell = Array.from(d.querySelectorAll("#ad-tbl-body tr:not(.band)")).filter((tr) => /CompTIA/.test(tr.textContent))[0].children[5];
  check("the List's Recommended column names the badges in short", Array.from(recCell.querySelectorAll(".badge")).map((b) => b.textContent).join("|") === "Statewide|CPL-AI");
  recCell.querySelector(".badge.sw").click();
  await tick(40);
  check("a badge opens the panel at its section: the statewide recommendation's courses", d.getElementById("ad-panel").classList.contains("open")
    && /Introduction Information Systems Security/.test(d.getElementById("pn-sw").nextElementSibling.nextElementSibling.textContent) && /ITIS 160/.test(d.getElementById("pn-body").textContent));
  check("the panel names CPL-AI's ratings and its credit", /2 strong evidence, 1 faculty interpretation/.test(d.getElementById("pn-body").textContent)
    && /not a CPL determination/.test(d.getElementById("pn-body").textContent) && /Colleges decide/.test(d.getElementById("pn-body").textContent));
  const sel = d.getElementById("pn-aic-0");
  check("the panel's college picker opens on a college with Strong evidence, and lists every rated college", sel && sel.value === "0" && sel.options.length === 3
    && /CIS 9 Intro to Security/.test(d.getElementById("pn-body").textContent));
  const strongLi = Array.from(d.querySelectorAll("#pn-body ul.aligned li")).filter((li) => /CIS 9 Intro/.test(li.textContent))[0];
  const qaBeside = strongLi && strongLi.querySelector("a.word");
  check("beside a Strong evidence course where the college gives no CPL for it: Request Quick Adopt to a built exhibit",
    qaBeside && /^Request Quick Adopt/.test(qaBeside.textContent) && /MAP-B/.test(qaBeside.getAttribute("href"))
    && /for Alpha CIS 9, from Beta/.test(qaBeside.querySelector(".sr-only").textContent), strongLi && strongLi.innerHTML);
  check("a Limited evidence course offers no Quick Adopt", !Array.from(d.querySelectorAll("#pn-body ul.aligned li")).some((li) => /Old Lab/.test(li.textContent) && li.querySelector("a.word")));
  sel.value = "2"; sel.dispatchEvent(new d.defaultView.Event("change", { bubbles: true }));
  check("a college that already awards it is offered no Quick Adopt", !d.querySelector("#pn-body ul.aligned li a.word"));
  d.getElementById("pn-aic-0").value = "Calbright"; d.getElementById("pn-aic-0").dispatchEvent(new d.defaultView.Event("change", { bubbles: true }));
  check("a college MAP does not list is offered no Quick Adopt", /IT 510/.test(d.getElementById("pn-body").textContent) && !d.querySelector("#pn-body ul.aligned li a.word"));
  d.getElementById("pn-aic-0").value = "2"; d.getElementById("pn-aic-0").dispatchEvent(new d.defaultView.Event("change", { bubbles: true }));
  check("picking a college lists its rated courses and says whether it gives CPL", /CNT 69 Network Security/.test(d.getElementById("pn-body").textContent)
    && /Gamma College gives CPL\./.test(d.getElementById("pn-body").textContent));
  check("the colleges with Strong evidence that give no CPL for it yet", /1 college with strong evidence, no CPL yet/.test(d.getElementById("pn-body").textContent));
  d.getElementById("pn-close").click();

  // A college's first view: the recommended credentials it could adopt, with Request Quick Adopt.
  const shardUrls = [];
  const cv = await load("?college=Alpha%20College", { data: REC, ai: AIF, shard: SHARD, shardUrls });
  d = cv.d;
  await tick(60);
  const ad = d.getElementById("adoptable");
  check("a college pick opens on the recommended credentials it could adopt", !ad.hidden && d.getElementById("ad-adopt-h").textContent === "Recommended for Alpha College"
    && d.querySelectorAll("#ad-adopt .cred").length === 1 && /CompTIA Security\+/.test(d.querySelector("#ad-adopt .cred h3").textContent));
  const acard = d.querySelector("#ad-adopt .cred");
  check("it names the college's aligned courses: the mapped course, and CPL-AI's, strongest first, Limited evidence left out",
    /CIS 9<\/b>: mapped to this credential/.test(acard.innerHTML) && /CIS 9 Intro to Security<\/b>: Strong evidence \(CPL-AI\), 9 of 10/.test(acard.innerHTML) && !/Old Lab/.test(acard.innerHTML));
  check("each offers Request Quick Adopt from a building college, and no ask (it is articulated)", Array.from(acard.querySelectorAll("a.chip")).map((a) => a.textContent.replace(/ built.*/, "")).join() === "Beta,Gamma"
    && !acard.querySelector("[data-req]"));
  check("the address carries the pick, and nothing is stored", /\?college=Alpha%20College$/.test(cv.w.location.href) && cv.writes.every((k) => k === "cpl_theme" || k === "cpl_catalog_panel_w"));
  acard.querySelector("[data-rep]").click();
  await tick(60);
  check("Show the recommendation reads the hosted shard and shows it in the panel", /\.\.\/\.\.\/kb\/cpl_ai\/hosted\/shards\/comptia14\.json\.gz$/.test(shardUrls[0] || "")
    && /Alpha College, CIS 9 Intro to Security/.test(d.querySelector("#pn-body h2").textContent) && /Strong evidence/.test(d.getElementById("pn-body").textContent)
    && /9 of 10/.test(d.getElementById("pn-body").textContent) && d.querySelector("#pn-body table.dom th[scope=row]").textContent === "Threats");
  check("it links the same recommendation on the CPL-AI page", Array.from(d.querySelectorAll("#pn-body a")).some((a) => a.href === "https://cplai.example/?report=comptia14_ccc1#recommendations" && a.target === "_blank"));
  d.getElementById("pn-back").click();
  check("Back returns to the credential, at its CPL-AI section", /CompTIA Security\+/.test(d.querySelector("#pn-body h2").textContent) && !!d.getElementById("pn-ai"));
  const gv = await load("?college=Gamma%20College", { data: REC, ai: AIF });
  await tick(60);
  check("a college that awards it is not offered it", gv.d.querySelectorAll("#ad-adopt .cred").length === 0 && /None yet/.test(gv.d.getElementById("ad-adopt-state").textContent));
  const nv = await load("", { data: REC, ai: AIF });
  await tick(40);
  check("no college picked: no first block", nv.d.getElementById("adoptable").hidden);

  // An address that names a credential opens it on its request (Sam, 2026-12-28: "what could be adopted or requested").
  const named = (o) => "?" + Object.keys(o).map((k) => k + "=" + encodeURIComponent(o[k])).join("&");
  const opened = (x) => ({ open: x.d.getElementById("ad-panel").classList.contains("open"), h: (x.d.querySelector("#pn-body h2") || {}).textContent || "", form: x.d.getElementById("pn-ask-form"), add: x.d.getElementById("pn-add-form") });
  const TWINS = Object.assign({}, MORE, { harvested: MORE.harvested.concat([{ t: "Patient Care Technician (PCT)", i: "American Medical Technologists (AMT)", s: "51" }, { t: "Patient Care Technician (PCT)", i: "National Association for Health Professionals", s: "51" }]) });
  let ln = await load(named({ credential: "Chainsaws Level 1", issuer: "Forestry Board", college: "Alpha College" }));
  await tick(60);
  check("an address that names a credential opens its request, with the college filled in", opened(ln).open && opened(ln).h === "Chainsaws Level 1" && opened(ln).form.getAttribute("data-cred") === "Chainsaws Level 1"
    && opened(ln).form.getAttribute("data-issuer") === "Forestry Board" && ln.d.getElementById("pn-ask-college").value === "Alpha College");
  check("the address keeps the credential and the college while its panel stands", ln.w.location.search === named({ credential: "Chainsaws Level 1", issuer: "Forestry Board", college: "Alpha College" }));
  check("nothing is sent by opening it", ln.posts.length === 0);
  ln.d.getElementById("pn-close").click();
  check("closing it lets the address go, and the college pick stays", !opened(ln).open && ln.w.location.search === "?college=Alpha%20College");

  ln = await load(named({ credential: "Patient Care Technician (PCT)", issuer: "National Association for Health Professionals" }), { more: TWINS });
  await tick(60);
  check("two issuers' credentials of one name: the one named opens", opened(ln).form.getAttribute("data-issuer") === "National Association for Health Professionals");
  ln = await load(named({ credential: "Patient care technician PCT", issuer: "American Medical Technologists (AMT)" }), { more: TWINS });
  await tick(60);
  check("capitals and punctuation make no difference", opened(ln).form.getAttribute("data-issuer") === "American Medical Technologists (AMT)");
  ln = await load(named({ credential: "EMT", issuer: "Forestry Board" }), { more: Object.assign({}, MORE, { harvested: [{ t: "EMT", i: "Forestry Board", s: "51" }] }) });
  await tick(60);
  check("one of the same name in the first file never stands in for the one the second file holds", opened(ln).form && opened(ln).form.getAttribute("data-issuer") === "Forestry Board");

  const down = [];
  ln = await load(named({ credential: "CompTIA Security+", issuer: "CompTIA" }), { scrolled: down, below: "chips" });
  await tick(60);
  check("a credential a college credits opens on Request Quick Adopt, with no request form", opened(ln).open && opened(ln).h === "CompTIA Security+" && !opened(ln).form && down.indexOf("pn-qa") >= 0);
  ln = await load(named({ credential: "Phlebotomy Technician", issuer: "NHA" }));
  await tick(60);
  check("one being reviewed opens, and takes no request", opened(ln).open && opened(ln).h === "Phlebotomy Technician" && !opened(ln).form);
  ln = await load(named({ credential: "Certified <b>Trainer</b>", issuer: "A Board" }));
  await tick(60);
  check("one the Catalog does not hold opens Add a credential, its name and issuer filled in as text", opened(ln).open && !!opened(ln).add && ln.d.getElementById("pn-add-name").value === "Certified <b>Trainer</b>"
    && ln.d.getElementById("pn-add-issuer").value === "A Board" && !ln.d.querySelector("#pn-body b"));
  ln = await load(named({ credential: "Chainsaws Level 1", issuer: "Forestry Board" }), { more: null });
  await tick(60);
  check("when the other credentials cannot be read, the page never says the Catalog does not hold it", !opened(ln).open);
  ln = await load(named({ credential: "Chainsaws Level 1", issuer: "Forestry Board" }));
  await tick(60);
  ln.d.querySelector("#ad-list .cred [data-open]").click();
  check("opening another by hand lets the address go", opened(ln).open && opened(ln).h !== "Chainsaws Level 1" && ln.w.location.search === "");

  // The analysis lands after the form: what a reader has typed, and where they are typing it, stands.
  ln = await load(named({ credential: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services" }), { data: REC, ai: AIF, held: "adopt_align|credential_skills" });
  const typed = ln.d.getElementById("pn-ask-email");
  typed.value = "reader@example.edu"; typed.focus();
  ln.letGo(); await tick(80);
  check("a file that lands keeps what a reader typed in the request, and their place in it", ln.d.getElementById("pn-ask-email").value === "reader@example.edu" && ln.d.activeElement === ln.d.getElementById("pn-ask-email")
    && ln.d.querySelectorAll("#pn-ask-form").length === 1);

  // The microcopy standard (Sam, 2026-12-29: "Stop overexplaining in COBI's UI"), over the page's own views. A button names
  // its action and object, so none runs past four words unless it carries a name from the data: a credential, an issuer, a
  // field, a college, a course, a status with its count. What a short button leaves out, its spoken name says after it.
  const NAMED = "h2 button, h3 button, th button, .aichip .chip, #pn-back, .rvt .word[data-review], [data-grp], [data-q], [data-sector], [data-type], [data-pick], [data-std], [data-sk-src]";
  const bare = (el) => { const c = el.cloneNode(true); c.querySelectorAll(".sr-only, .cnt, .kpi b").forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, " ").trim(); };
  const wv = await load("?college=Alpha%20College", { data: REC, ai: AIF, shard: SHARD, askFail: true }), W = wv.d, walked = [], longs = [], unspoken = [];
  const look = (view, sign) => {
    walked.push([view, !!W.querySelector(sign)]);
    W.querySelectorAll("button").forEach((b) => {
      const t = bare(b), says = b.getAttribute("aria-label");
      if (b.closest("[hidden]")) return;
      if (!b.matches(NAMED) && t.split(" ").length > 4) longs.push(view + ": " + t);
      if (says && b.matches(".word:not([data-rep])") && says.indexOf(t) !== 0) unspoken.push(view + ": " + t + " / " + says);
    });
  };
  const go = async (sel, view, sign) => { const b = W.querySelector(sel); if (b) b.click(); await tick(40); look(view, sign); };
  await tick(60);
  look("a college", "#ad-adopt .cred");
  for (const id of ["pk-college", "pk-region", "pk-sector", "pk-type", "pk-standing"]) {
    await go("#" + id + " .pick-btn", id, "#" + id + " .pp-done");
    W.querySelector("#" + id + " .pp-done").click();
  }
  await go("#ad-review h3 [data-review]", "a review", "#pn-body #pn-req");
  await go("#ad-clear", "every college", "#ad-list .cred");
  await go("#ad-list .cred h3 button", "a credential", "#pn-body #pn-awards");
  await go("#pn-body [data-rep]", "a recommendation", "#pn-back");
  W.getElementById("pn-close").click();
  await go("#kpi-harvested", "the List, not yet evaluated", "#ad-table-view:not([hidden]) [data-req]");
  await go('[data-view="list"]', "not yet evaluated", "#ad-list [data-req]");
  await go("#ad-list [data-req]", "a request", "#ad-panel.open #pn-ask-form");
  W.getElementById("pn-ask-form").dispatchEvent(new wv.w.Event("submit", { bubbles: true, cancelable: true })); await tick(60);
  look("a request that failed", "#pn-ask-msg:not(:empty)");
  W.getElementById("pn-close").click();
  W.getElementById("ad-clear").click();
  await go('[data-view="table"]', "the List", '#ad-table-view:not([hidden]) [data-sec="pn-awards"]');
  await go('[data-view="matrix"]', "the College matrix", "#ad-matrix-view:not([hidden]) [data-at]");
  W.getElementById("ad-q").value = "zzqx"; W.getElementById("ad-q").dispatchEvent(new wv.w.Event("input", { bubbles: true })); await tick(300);
  await go("#ad-add [data-add]", "no match, and the form", "#ad-panel.open #pn-add-form");
  // The page's own source, comments aside, for the states the walk does not open.
  const said = (PAGE + JS).replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/ .*$/gm, "");
  const CUT = ["They sit in the most", "a person or a rule has reviewed", "(?:awards?|gives?) (?:credit|CPL) for it", "at the median college", "Ask to add it", "Ask us to prioritize", "Two ways to ask", "How credit is given",
    "Show the introduction", "Counted for the filters", "Also matching with another", "A column heading picks", "press it (?:for|to)", "Every line is quoted", "your place here stays", "nightly watch", "could not be read"];
  const back = CUT.filter((x) => new RegExp(x, "i").test(said)), missed = walked.filter((x) => !x[1]).map((x) => x[0]);
  [missed, longs, unspoken, back].filter((x) => x.length).forEach((x) => console.log(x.join(" | ")));
  check("the words walk reached every view it names", walked.length === 17 && !missed.length);
  check("no button runs past four words, a name from the data aside", !longs.length);
  check("a short button's spoken name starts with its visible words", !unspoken.length);
  check("the sentences that explained the page stay cut", !back.length);

  // Malone's look, Light by default, the public words, the wiring.
  const main = PAGE.slice(PAGE.indexOf("<main"), PAGE.indexOf("</main>"));
  check("the Library's tokens, full width", /--heading: #082B61/.test(PAGE) && /--gold: #F4B300/.test(PAGE) && !/1320px/.test(PAGE));
  check("dark only when picked", !/prefers-color-scheme: dark/.test(PAGE));
  check("named the Credential Catalog and indexable (Sheet 148)", /<h1 id="ad-title">Credential Catalog<\/h1>/.test(PAGE) && !/noindex/.test(PAGE));
  check("the page's own words carry no bare MAP, and none explain the page", !/(?:award|give) (?:credit|CPL) for many of the credentials/.test(main) && !/\bMAP\b(?! exhibits)/.test(main.replace(/<!--[\s\S]*?-->/g, "")));
  // Sam, 2026-12-31: "rather than credit, use CPL". What stays: the official terms, the names, MAP's own field, a table's Credit
  // lines and a student's own question. The header's list is every public page's, and is not read here.
  const STAYS = /credit recommendations?|credit for prior learning|credit for being you|credit by exam|credit lines|(?:get credit for|want credit at) |creditforbeingyou|creditLine|\.credit\b|\bcredit(?=:|, (?:"\w+"|caveat)|\)| = function)|\bcredited\b|ev-credit/gi;
  for (const f of ["index.html", "adopt.js", "review.js", "evidence.js", "exhibit_draft.js", "evidence/index.html"]) {
    const vague = fs.readFileSync("library/adopt/" + f, "utf8").replace(/<!-- cpl-public-header:start[\s\S]*?cpl-public-header:end -->|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/ .*$/gm, "").replace(STAYS, "").match(/.{0,50}\bcredit.{0,30}/gi) || [];
    if (vague.length) console.log(f + ": " + vague.join(" | "));
    check("⭐ library/adopt/" + f + ": what a credential earns is CPL, never a vague credit", !vague.length);
  }
  // One word for it on every page (#6000): a college gives CPL, a credential earns it. The header's list and the comments are read too.
  for (const f of ["index.html", "adopt.js", "review.js", "evidence.js", "exhibit_draft.js", "evidence/index.html"]) {
    const awards = fs.readFileSync("library/adopt/" + f, "utf8").match(/.{0,40}(?:\bawards? (?:no )?(?:CPL|credit|it|the credential)\b|\b(?:not|to) award\b|Colleges awarding).{0,20}/gi) || [];
    if (awards.length) console.log(f + ": " + awards.join(" | "));
    check("⭐ library/adopt/" + f + ": a college gives CPL, and none awards it", !awards.length);
  }
  check("the Library links the Catalog", /href="\.\/adopt\/"[^>]*>Credential Catalog</.test(fs.readFileSync("library/index.html", "utf8")));
  check("a skip link, one h1, three tiles, five Start with words", /class="skip-link"/.test(PAGE) && (PAGE.match(/<h1/g) || []).length === 1 && (PAGE.match(/class="kpi"/g) || []).length === 5 && (PAGE.match(/data-start=/g) || []).length === 5);
  // S815 (2026-12-15): the Library's hero here too, now the My CPL Story students through the shared component.
  // A certification whose issuer asks for a graduate degree first stays in the Catalog, says what comes first, and offers no
  // request (2026-12-29). The words read likely where the issuer's page is still to be read.
  const GRAD = Object.assign({}, MORE, { harvested: MORE.harvested.concat([
    { t: "Cardiology", i: "American Board of Internal Medicine", s: "51", gr: "a doctor's license" },
    { t: "Port Engineering Diplomate", i: "Port Academy", s: "14", gr: "a master's degree", gl: 1 }]) });
  ln = await load("", { more: GRAD });
  await tick(60);
  ln.d.getElementById("kpi-harvested").click(); await tick(20);
  ln.d.querySelector('[data-view="list"]').click(); await tick(20);
  const cardOf = (x, t) => Array.from(x.d.querySelectorAll("#ad-list .cred")).filter((a) => a.querySelector("h3").textContent === t)[0];
  check("a certification that needs a graduate degree first says so on its card and offers no request",
    !cardOf(ln, "Cardiology").querySelector("[data-req]") && /Needs a doctor’s license first/.test(cardOf(ln, "Cardiology").textContent)
    && !/Request/.test(cardOf(ln, "Cardiology").textContent) && /Request review/.test(cardOf(ln, "Chainsaws Level 1").textContent));
  check("where the issuer's page is still to be read, the card says likely",
    !cardOf(ln, "Port Engineering Diplomate").querySelector("[data-req]") && /Likely needs a master’s degree first/.test(cardOf(ln, "Port Engineering Diplomate").textContent));
  check("the certification beside it keeps its request", !!cardOf(ln, "Chainsaws Level 1").querySelector("[data-req]") && !/Needs/.test(cardOf(ln, "Chainsaws Level 1").textContent));
  cardOf(ln, "Cardiology").querySelector("h3 button").click(); await tick(20);
  check("its panel says what comes first, with no form to send", /^Needed before this certification$/.test(ln.d.getElementById("pn-req").textContent)
    && /The issuer asks for a doctor’s license first\./.test(ln.d.getElementById("pn-body").textContent) && !ln.d.getElementById("pn-ask-form"));
  const lastCell = (x, t) => { const tr = Array.from(x.d.querySelectorAll("#ad-tbl-body tr:not(.band)")).filter((r) => r.children[0].textContent === t)[0]; return tr.children[tr.children.length - 1]; };
  ln.d.querySelector('[data-view="table"]').click(); await tick(20);
  check("the List's narrow last column says it in two words, with no Ask", !lastCell(ln, "Cardiology").querySelector("button") && lastCell(ln, "Cardiology").textContent.trim() === "Graduate level"
    && lastCell(ln, "Cardiology").querySelector("[title]").title === "Needs a doctor’s license first" && lastCell(ln, "Port Engineering Diplomate").textContent.trim() === "Likely graduate"
    && !!lastCell(ln, "Chainsaws Level 1").querySelector("[data-req]"));
  // What a browser measured each short column's longest word at, with its padding (S880): the headings Recommended, Colleges
  // and Median, Not yet evaluated, and Graduate level. Below 1,280 pixels three headings broke inside a word, and Not yet
  // evaluated was cut in every row. A width in rem is counted at 16 pixels; the credential's name takes what is left.
  const least = Number((/\.tbl\.one \{ min-width: (\d+)px/.exec(require("fs").readFileSync(require("path").join(__dirname, "..", "library/adopt/index.html"), "utf8")) || [])[1]);
  const wide = Array.from(ln.d.querySelectorAll("#ad-tbl colgroup col")).map((c) => { const v = c.style.width; return !v ? null : /rem$/.test(v) ? parseFloat(v) * 16 : least * parseFloat(v) / 100; });
  const NEEDS = { "CPL status": [4, 131], Recommended: [5, 117], Colleges: [6, 77], "Median units": [7, 68], Request: [8, 121] };
  const tight = Object.keys(NEEDS).filter((k) => !(wide[NEEDS[k][0]] >= NEEDS[k][1])).map((k) => k + " " + wide[NEEDS[k][0]]), name = least - wide.reduce((a, b) => a + (b || 0), 0);
  check("the List's short columns hold their longest words at the table's narrowest, and the credential's name has the most room",
    least > 0 && wide.length === 9 && wide[0] === null && !tight.length && name >= 220 && wide.slice(1).every((w) => w < name), [least, tight, name]);
  ln = await load(named({ credential: "Cardiology", issuer: "American Board of Internal Medicine", college: "Alpha College" }), { more: GRAD });
  await tick(60);
  check("an older link to it opens the same words, and nothing is sent", opened(ln).open && opened(ln).h === "Cardiology" && !opened(ln).form && /doctor’s license first/.test(ln.d.getElementById("pn-body").textContent) && ln.posts.length === 0);
  // The way to the credential's own page on CPL Pathways (Sam, 2026-12-30: "pick the best features from each view"): a settled
  // credential has one there, for the one college chosen; a credential no list has settled has none, so it offers no link.
  {
    const way = (x) => Array.from(x.d.querySelectorAll('#pn-body a[href*="#cpl-pathways/"]')).map((e) => [e.getAttribute("href"), e.target, e.textContent].join(" | "));
    const first = DATA.credentials[0], home = DATA.colleges[first.a.length ? first.a[0][0] : 0][0];
    const one = await load("?credential=" + encodeURIComponent(first.t) + "&issuer=" + encodeURIComponent(first.i)), of = await load("?credential=" + encodeURIComponent(first.t) + "&issuer=" + encodeURIComponent(first.i) + "&college=" + encodeURIComponent(home));
    await tick(60);
    check("⭐ a settled credential leads to its own page on CPL Pathways, for the college chosen, in the whole window",
      way(one).join() === "../../index.html#cpl-pathways/credential/" + encodeURIComponent(first.t) + " | _top | Degree route for " + first.t
      && way(of).join() === "../../index.html#cpl-pathways/college/" + encodeURIComponent(home) + "/credential/" + encodeURIComponent(first.t) + " | _top | Degree route for " + first.t, [way(one), way(of)]);
    const bare = await load(named({ credential: "Cardiology", issuer: "American Board of Internal Medicine", college: "Alpha College" }), { more: GRAD });
    await tick(60);
    check("⭐ a credential with no page there offers no such link", opened(bare).open && !way(bare).length, way(bare));
  }
  const AJS = JS;
  check("the Library's story hero cycles here too: no stock slide, the shared component loaded first, the stories read from the story view",
    !/class="hero-slide[ "]/.test(PAGE) && /<div class="hero-slides" id="ad-hero-slides" aria-hidden="true"><\/div>/.test(PAGE) && /id="ad-hero-pause"/.test(PAGE)
    && /<script src="\.\.\/story_hero\.js"><\/script>\s*<script src="\.\/exhibit_draft\.js"><\/script>\s*<script src="\.\/review\.js"><\/script>\s*<script src="\.\/adopt\.js"><\/script>/.test(PAGE)
    && /SH\.mount\(\{\s*dir: "\.\.\/my-cpl-story\/", photo: "#ad-hero-slides"/.test(AJS) && AJS.indexOf("var FRAME") === -1);
  check("Clear all filters sits on the hero's glow, so it takes the hero's link color (3.05:1 in Dark with --link)",
    /\.sel-row #ad-clear-top \{[^}]*color: var\(--hero-link\)/.test(PAGE) && /--hero-link: var\(--title\)/.test(PAGE));
  check("in the a11y sweep, four targets", /"public-adopt"/.test(fs.readFileSync("a11y.config.js", "utf8")) && /"public-adopt-list"/.test(fs.readFileSync("a11y.config.js", "utf8")));
  const wf = fs.readFileSync(".github/workflows/daily-dashboard.yml", "utf8");
  check("the daily run builds the data and the analysis", /kb\/_build_adopt_page\.py/.test(wf) && /kb\/_build_adopt_align\.py/.test(wf) && /adopt_more\.json/.test(wf) && /adopt_align\.json/.test(wf) && /adopt_ai\.json/.test(wf));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0]));
  console.log((results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})();
