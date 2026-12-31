// The letter that goes with a request for credit (cpl_letter.js), for a person to copy or to open in their own email.
// COBI sends nothing (Sam, 2026-12-19): this file fails if the letter reaches for the network, stores anything or claims
// that something was sent.
//   (a) the words: the student first, the colleges that give the credit today, the page with the evidence, whose decision it
//       is, and one small ask last. Nothing is claimed that the request does not hold: no confidence where there is none, no
//       colleges where none give it, the college asked is never named as one of them.
//   (b) the letter on a page: who it goes to, its subject, its words in a box a person may edit; both controls carry the
//       edited words; a browser that will not copy selects them instead.
//   (c) the look and the files.
// Run from repo root: `npm test` (or `node tests/cpl_letter.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const FILE = fs.readFileSync("cpl_letter.js", "utf8");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const dom = new JSDOM("<!doctype html><body></body>", { url: "https://example.org/page", runScripts: "outside-only" }), w = dom.window, d = w.document, net = [];
w.fetch = (u) => { net.push(u); return Promise.reject(new Error("no network")); };
w.eval(FILE);
const L = w.CPL_LETTER, EV = { url: "https://example.org/evidence/?credential=EMT", compared: true, confidence: 82, draft: true };
const EMT = { college: "Moreno Valley College", code: "FIRE 71", title: "Emergency Medical Technician", credentials: [{ name: "EMT", at: [] }], evidence: EV };
const ask = (o) => L.words(Object.assign({}, EMT, o)), paras = (o) => ask(o).body.split("\n\n");
const at = (...names) => ({ credentials: [{ name: "EMT", at: names }] });

// ── (a) the words ──
{
  const p = paras();
  check("⭐ (a) the student comes first, with the credential, the course and the college", p[0] === "Dear CPL Coordinator," &&
    p[1] === "Students who hold the credential EMT could earn credit for FIRE 71, Emergency Medical Technician, at Moreno Valley College.", p[1]);
  check("⭐ (a) then the page that holds the evidence, with its confidence and the exhibit's draft", p[2] === "The page below compares the two, skill area by skill area, with an overall confidence of 82 out of 100, and drafts the exhibit for the MAP platform.\n" + EV.url, p[2]);
  check("⭐ (a) then whose decision it is, and one small ask last", p[3] === "The decision belongs to your discipline faculty, who know the course and its students. Would you share this with them and let me know what they decide?" && p[4] === "With thanks," && p.length === 5 && (ask().body.match(/\?/g) || []).length === 2, p.slice(3));
  check("(a) the subject names the credential and the course", ask().subject === "Credit for EMT in FIRE 71", ask().subject);
  const say = (o) => paras({ evidence: Object.assign({}, EV, o) })[2].split("\n")[0];
  check("⭐ (a) no confidence is claimed where the page gives none", say({ confidence: null }) === "The page below compares the two, skill area by skill area, and drafts the exhibit for the MAP platform.", say({ confidence: null }));
  check("(a) a confidence of zero is still a confidence", /confidence of 0 out of 100/.test(say({ confidence: 0 })), say({ confidence: 0 }));
  check("⭐ (a) where MAP holds an exhibit already, the page links it, and no draft is promised", say({ adopt: true }) === "The page below compares the two, skill area by skill area, with an overall confidence of 82 out of 100, and links the exhibit the MAP platform already holds.", say({ adopt: true }));
  check("⭐ (a) a college that gives the credit in another course is told so first", / at Moreno Valley College\. Moreno Valley College gives credit for it today in EMS 50\. It already earns credit at Chaffey College\.$/.test(paras({ credentials: [{ name: "EMT", at: ["Moreno Valley College", "Chaffey College"], here: "EMS 50" }] })[1]), paras({ credentials: [{ name: "EMT", at: ["Chaffey College"], here: "EMS 50" }] })[1]);
  check("⭐ (a) a pair nobody compared stands side by side, and no comparison is claimed", say({ compared: false, confidence: null }) === "The page below sets the two side by side and drafts the exhibit for the MAP platform." &&
    say({ compared: false, confidence: null, draft: false }) === "The page below sets the two side by side.", say({ compared: false, confidence: null }));
  check("(a) a page that drafts no exhibit is not said to", !/exhibit/.test(say({ draft: false })), say({ draft: false }));
  const here = paras({ evidence: null, page: "https://example.org/#course" });
  check("(a) with no evidence page the course's own page is named", here[2] === "The course, its pathway and the credit it could give are on this page.\nhttps://example.org/#course", here[2]);
  check("(a) and with neither the letter still reads whole", paras({ evidence: null, page: "" }).length === 4 && !/undefined|null/.test(ask({ evidence: null }).body));
  check("(a) a course with no title, and a request with no course", /credit for FIRE 71 at Moreno/.test(paras({ title: "" })[1]) && /could earn credit at Moreno/.test(paras({ code: "", title: "" })[1]) && ask({ code: "", title: "" }).subject === "Credit for EMT", [paras({ title: "" })[1], paras({ code: "", title: "" })[1]]);
}
{
  const end = (o) => paras(o)[1].split("College. ").slice(1).join("College. ") || paras(o)[1];
  check("⭐ (a) one college that gives the credit is named", / It already earns credit at Chaffey College\.$/.test(paras(at("Chaffey College"))[1]), paras(at("Chaffey College"))[1]);
  check("(a) three are all named", / It already earns credit at A, B and C\.$/.test(paras(at("A", "B", "C"))[1]), end(at("A", "B", "C")));
  check("(a) of more, the count and the first three", / It already earns credit at 5 colleges, among them A, B and C\.$/.test(paras(at("A", "B", "C", "D", "E"))[1]), end(at("A", "B", "C", "D", "E")));
  check("⭐ (a) the college asked is never one of them, and none is counted twice", / at A, B and C\.$/.test(paras(at("A", "Moreno Valley College", "B", "A", "C", ""))[1]) && !/already/.test(paras(at("Moreno Valley College"))[1]), paras(at("A", "Moreno Valley College", "B", "A", "C"))[1]);
  const two = (x, y) => paras({ credentials: [{ name: "D1.1", at: x }, { name: "D1.3", at: y }] });
  check("(a) several credentials are listed, and each is said to earn credit only where each does", /^Students who hold any of these credentials could earn credit for FIRE 71, Emergency Medical Technician, at Moreno Valley College: D1\.1 and D1\.3\. Each already earns credit at another California community college\.$/.test(two(["A"], ["B"])[1]) && !/already/.test(two(["A"], [])[1]) &&
    ask({ credentials: [{ name: "D1.1" }, { name: "D1.3" }] }).subject === "Credit for 2 credentials in FIRE 71", two(["A"], ["B"])[1]);
}
{
  const all = [ask(), ask({ evidence: null }), ask(at("A", "B"))].map((x) => x.subject + "\n" + x.body).join("\n");
  check("⭐ (a) the letter names no person, no tool of ours and claims nothing was sent", !/\b(Sam|Sky|COBI|COBIx|Sierra|Claude)\b|\bsent\b|on behalf/i.test(all));
  check("(a) the voice: no glyph, no bullet, no business word, no apology", !/[•*#]|leverage|utilize|robust|unfortunately|sorry/i.test(all) && !/[^\x20-\x7e\n’]/.test(all));
}

// ── (b) the letter on a page ──
(async () => {
  const wait = () => new Promise((r) => setTimeout(r, 5)), said = (n) => n.textContent.replace(/\s+/g, " ").trim();
  function draw(contact, o) { const n = L.node(Object.assign({}, EMT, o), contact); d.body.appendChild(n); return n; }
  const n = draw({ email: "cpl@example.edu" }), box = n.querySelector("textarea"), copy = n.querySelector("button"), mail = n.querySelector("a"), note = n.querySelector("[role=status]");
  const facts = (x) => [...x.querySelectorAll("dt")].map((t) => said(t) + ": " + said(t.nextElementSibling)).join(" | ");
  check("⭐ (b) who it goes to and its subject stand above it", facts(n) === "To: CPL coordinator at Moreno Valley College, cpl@example.edu | Subject: Credit for EMT in FIRE 71", facts(n));
  check("⭐ (b) none on file and a read that failed are told apart", /To: CPL coordinator at Moreno Valley College\. No email on file\./.test(facts(draw({ email: "" }))) && /College\. The contact did not load\./.test(facts(draw(null))));
  check("(b) its words are in a box with a name, for a person to edit", box.value === ask().body && n.querySelector("label").htmlFor === box.id && said(n.querySelector("label")) === "Letter" && !box.readOnly);
  check("(b) a reader who enters the box starts at the letter's first line", box.selectionStart === 0 && box.selectionEnd === 0);
  check("(b) two letters on a page keep their own names", new Set([...d.querySelectorAll("textarea")].map((x) => x.id)).size === 3);
  const open = (a) => { const u = a.href, q = new URLSearchParams(u.split("?")[1]); return [decodeURIComponent(u.split("?")[0]), q.get("subject"), q.get("body").replace(/\r\n/g, "\n")]; };
  check("⭐ (b) Open in email carries the address, the subject and every word", JSON.stringify(open(mail)) === JSON.stringify(["mailto:cpl@example.edu", ask().subject, ask().body]), open(mail));
  const two = draw({ email: "one@example.edu,\ntwo@example.edu, one@example.edu" });
  check("⭐ (b) a college that names several coordinators: each one on To, once, and each one in the email", /To: CPL coordinators at Moreno Valley College, one@example\.edu, two@example\.edu(?!,)/.test(facts(two))
    && two.querySelector("a").href.startsWith("mailto:one@example.edu,two@example.edu?subject="), facts(two));
  check("(b) words that are no address are none on file", /No email on file\./.test(facts(draw({ email: "see the CPL page" }))) && /, cpl@example\.edu/.test(facts(draw({ email: "CPL Office <cpl@example.edu>" }))));
  check("(b) and with no address it opens with none", draw({ email: "" }).querySelector("a").href.startsWith("mailto:?subject=") && draw({ email: "a&b?c@example.edu" }).querySelector("a").href.startsWith("mailto:a%26b%3Fc@example.edu?subject="));
  box.value += "\nPat"; box.dispatchEvent(new w.Event("input"));
  let took = "";
  Object.defineProperty(w.navigator, "clipboard", { configurable: true, value: { writeText: (t) => { took = t; return Promise.resolve(); } } });
  copy.click(); await wait();
  check("⭐ (b) both controls carry the words as edited", took === ask().body + "\nPat" && open(mail)[2] === took && said(note) === "Letter copied", [took.slice(-20), said(note)]);
  box.dispatchEvent(new w.Event("input"));
  check("(b) an edit after a copy clears the word that said so", said(note) === "");
  w.navigator.clipboard.writeText = () => Promise.reject(new Error("refused"));
  copy.click(); await wait();
  check("⭐ (b) a browser that will not copy selects the letter and says so", said(note) === "Copy did not work. The letter is selected." && d.activeElement === box && box.selectionEnd - box.selectionStart === box.value.length, said(note));
  const evil = draw({ email: "" }, { college: "<img src=x> College", credentials: [{ name: "<b>EMT</b>", at: [] }] });
  check("(b) a name prints as text", !evil.querySelector("img, b") && /<img src=x> College/.test(said(evil)));
  check("⭐ (b) nothing is sent, read or stored", net.length === 0 && w.localStorage.length === 0 && w.sessionStorage.length === 0 && !/fetch\(|XMLHttp|sendBeacon|Storage|\.submit\(|location\s*=|location\.(href|assign)/.test(FILE), net);

  // ── (c) the look and the files ──
  const css = d.getElementById("cpllt-css").textContent;
  check("(c) tokens, never a raw color", css.length > 600 && !/#[0-9a-f]{3,8}\b|rgba?\(/i.test(css));
  check("(c) nothing is underlined at rest", css.split("\n").filter((l) => /text-decoration:underline/.test(l)).every((l) => l.split("{")[0].split(",").every((s) => /:(hover|focus-visible) *$/.test(s))));
  check("(c) one filled button, the next step", n.querySelectorAll("button").length === 1 && said(copy) === "Copy letter" && said(mail) === "Open in email");
  check("⭐ (c) the site serves the file, and both pages that open a letter load it", fs.readFileSync(".github/pages_allowlist.txt", "utf8").includes("\npublish cpl_letter.js\n") &&
    fs.readFileSync("cpl_pathways.js", "utf8").includes('loadScript("cpl_letter.js", "CPL_LETTER"') && fs.readFileSync("library/adopt/evidence/index.html", "utf8").includes('<script src="../../../cpl_letter.js"></script>'));

  const bad = results.filter((r) => !r[1]);
  bad.forEach(([name, , why]) => console.log("FAIL " + name + (why !== undefined ? "  [" + JSON.stringify(why) + "]" : "")));
  console.log((results.length - bad.length) + "/" + results.length + " letter checks passed");
  process.exit(bad.length ? 1 : 0);
})();
