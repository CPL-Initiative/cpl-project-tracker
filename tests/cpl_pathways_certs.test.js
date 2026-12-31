// CPL Pathways: the certifications under a program's title, on its courses' cards and in one list below the courses
// (cpl_pathways_certs.js). Sam, 2026-12-28: "it would be cool to have chips for all the certs that have been approved or
// might be good candidates on the course cards or on the header area for the program", and "should be an opportunity for
// everyone to see what's already approved and what could be adopted or requested".
//
// Guards the ways they could mislead:
//   (a) a kind told by color alone, or by the words Sam took off (2026-12-28: "Could Adopt should be "Adopt"", "could
//       Request="Request"", "Approved label is not needed if we use a green checkmark"); Adopt twice on a card; a class or a weak fit shown as a chip;
//       a short name that says nothing to a reader;
//   (b) one the college approved, one its courses could adopt, or one its catalog prepares for, offered as one to request;
//       or one that needs a doctor's license, offered on an assistant's program;
//   (c) Request opening another certification's request, or another issuer's;
//   (d) a program with no field code, or a file nobody can read, leaving an empty section or no page at all;
//   (e) a card that counts what its details do not hold, or shows CPL-AI's weaker rating as a chip;
//   (f) a file that lands late taking a reader's place;
//   (g) a read of anything but the published files, or of a field the program does not need;
//   (h) one a California community college credits already offered as one to request, or as a chip on a course that
//       does not teach it; or a chip whose words are those of one MAP holds from another issuer.
// A retired certification never reaches those files: tests/cert_fields_build_test.py, which cpl_pathways_certs_match.test.js
// runs. The Credential Catalog's side of the address is tests/public_adopt.test.js's.
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const DRIVE = require("./cpl_pathways_drive.js");
const { txt, course, all, earns, record } = V;
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const EL = "El Camino College", NORCO = "Norco College", SANTA = "Santa Ana College", CONTROL = "43002";
const at = (more) => "#cpl-pathways/college/El%20Camino%20College/record/" + CONTROL + (more == null ? "/public" : more);
const NHA = "National Healthcareer Association (NHA)";

// ── A Medical Assisting certificate: two courses that earn credit, one other colleges credit more on, one with nothing ──
const two = earns("OSHA 30-Hour General Industry Safety", "MAPX-OSHA-1-001");
two.credentials.push("Medical Terminology Portfolio");
two.exhibits.push({ exhibit: "MAPX-PORT-1-001", title: "Medical Terminology Portfolio", credential: "Medical Terminology Portfolio", type: "Portfolio Review", recs: [] });
const COURSES = {
  "MA 10": { title: "Medical Assisting Fundamentals", here: earns("Medical Administrative Assistant", "MAPX-MAA-1-001") },
  "MA 11": { title: "Clinical Procedures", adopt: { credentials_n: 3, colleges_n: 2, credentials: [
    { credential: "Certified Medical Scribe", colleges: [NORCO, SANTA] }, { credential: "Introduction to Health Careers", colleges: [NORCO] }, { credential: "Phlebotomy: Basic Skills", colleges: [SANTA] }] } },
  "MA 12": { title: "Medical Terminology", here: two },
  "MA 13": { title: "Writing for Work" },
  "MA 14": { title: "Pharmacology" }
};
const MED = record(EL, CONTROL, "Medical Assisting", "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units",
  [all("Required Courses", Object.keys(COURSES).map((c) => course(c, 3)))], COURSES, { total: 15, up: 6 });
const RECORDS = { [EL + "|" + CONTROL]: MED };
// The catalog of its college names one certification the program prepares for.
const CERTS = { "index.json": { colleges: { [EL]: "el_camino" } }, "el_camino.json": { programs: { [CONTROL]: { prepares_for: [{ key: "cmi", name: "Certified Medical Interpreter", issuer: "", from: "outcomes", quote: "Sit for the interpreter exam." }] } } } };

// ── The published files (kb/_cert_fields.py writes them) ──
const INDEX = { schema: 1, confidence: { same: { all: 82, most: 75, part: 70, one: 34 }, near: { all: 82, most: 61, part: 44 } },
  rule: { stop: "an and as at by for from in of on or the to with", plain: "association certificate certification certified exam licensed national nationally registered specialist technician technologist",
    soft: "administr manag offic serv system", ends: "ings ing ants ant ance ers er ors or ics ic al ed es s" },
  issuers: ["National Healthcareer Association", "Occupational Safety and Health Administration", "American College of Medical Scribe Specialists"],
  programs: { "51.0801": CONTROL + " 1", "48.0508": "41001" },
  held: { "Medical Administrative Assistant": 0, "Certified Medical Scribe": 2, "OSHA 30-Hour General Industry Safety": 1 },
  rated: { names: [["CompTIA A+", "CompTIA", "CompTIA"], ["Certified EKG Technician (CET)", NHA, "NHA", "Certified EKG Technician"], ["Registered Dental Assistant (RDA) License", "Dental Board of California", "", "", "see"],
    ["Medical Administrative Assistant", NHA, "NHA"], ["Certified Medical Scribe", "", ""]],
    colleges: { [EL]: { MA10: "3.1.5.5 0.2.2.5", MA11: "4.1.4.5 1.1.4.5 0.2.2.5 2.2.3.6", MA12: "0.2.2.5" } } } };
const HEALTH = { schema: 1, issuers: [[NHA, "NHA"], ["American Medical Technologists"], ["American Association of Medical Assistants"], ["American Society of Phlebotomy Technicians", "ASPT"], ["Medical Office Board"], ["American College of Medical Scribe Specialists"]],
  fields: {
    "51.0801": [
      ["Medical Billing and Coding Specialist", 4],                                                     // shares one word: a weak fit
      ["Certified Clinical Medical Assistant (CCMA)", 0, "CCMA", "https://www.nhanow.com/ccma"],
      ["Registered Medical Assistant", 1, "RMA", "https://americanmedtech.org"],
      ["Certified Medical Assistant", 2, "CMA", "", "Certified Medical Assistant (AAMA)"],              // the Catalog's card has another title
      ["Medical Assistant", 3],
      ["Medical Administrative Assistant Certification", 0],                                            // approved at the college under another spelling
      ["Certified Medical Scribe", 5],                                                                  // its courses could adopt it
      ["Certified Medical Interpreter", 4],                                                             // its catalog prepares students for it
      ["Podiatric Medical Assistant", 4]
    ],
    "51.0802": [["Clinical Laboratory Assistant", 1], ["Clinical Assistant", 1]],                       // a near field
    "51.0904": [["Emergency Medical Assistant", 1]]                                                     // another field of the same file
  } };
const FILES = { "index.json": INDEX, "51.json": HEALTH };

const open = (more, o) => V.open(Object.assign({ hash: at(more), records: RECORDS, certs: CERTS, fields: FILES }, o));
const click = async (p, n) => { n.dispatchEvent(new p.w.Event("click", { bubbles: true })); await p.settle(); await V.tick(20); await p.settle(); };
const head = (p) => p.root.querySelector(".cplpy-main > .cplpyq"), list = (p) => p.root.querySelector(".cplpy-main > .cplpyq-list");
const groups = (box) => [...box.querySelectorAll(".cplpyq-kind")].map((g) => g.getAttribute("aria-label") + ": " + [...g.querySelectorAll(".cplpyq-chip")].map(txt).join(", "));
const chip = (box, words) => [...box.querySelectorAll(".cplpyq-chip")].find((b) => txt(b) === words);
const lead = (box, k) => [...box.querySelectorAll(".cplpyq-lead")].find((b) => txt(b) === k);
// What a reader sees of it: its words, less what is hidden.
const seen = (n) => { const c = n.cloneNode(true); [...c.querySelectorAll("[hidden]")].forEach((x) => x.remove()); return txt(c); };
const word = (box, t) => [...box.querySelectorAll("button, a")].find((b) => (typeof t === "string" ? txt(b) === t : t.test(txt(b))));
const rows = (p) => [...list(p).querySelectorAll(".cplpyq-rows > li")], shown = (p) => rows(p).filter((li) => !li.hidden);
const name = (li) => txt(li.querySelector("b"));
const card = (p, code) => DRIVE.cardOf(p.w, p.root, code), onCard = (p, code) => card(p, code).querySelector(".cplpyq");
const panel = (p) => p.root.querySelector(".cplpw-cside"), bar = (p) => p.root.querySelector(".cplpw-gbar");
const src = (p) => { const f = bar(p) && bar(p).querySelector("iframe"); return f && f.getAttribute("src"); };
const fieldReads = (p) => p.asked.map((a) => a.url).filter((u) => /adopt\/fields/.test(u)).map((u) => u.replace(/^.*fields\//, "").replace(/\?.*$/, ""));

const own = fs.readFileSync("cpl_pathways_certs.js", "utf8");
(async () => {
  let p, h;
  // ── (a) the chips under the title ──
  p = await open();
  h = head(p);
  check("⭐ (a) a student is asked, and each kind stands apart, approved first and requests last",
    txt(h.querySelector(".cplpyq-ask")) === "Do you have any of these certifications?" && groups(h).join(" | ") === "Approved: Medical Administrative Assistant, OSHA 30 | Adopt: Certified Medical Scribe | Request: CCMA, RMA, CMA", groups(h));
  check("⭐ (a) six chips, three of them on a phone, then the whole count", h.querySelectorAll(".cplpyq-chip").length === 6 && h.querySelectorAll(".cplpyq-chip:not(.far)").length === 3 && h.querySelectorAll(".cplpyq-kind").length === 3
    && [...h.querySelectorAll(".cplpyq-kind")].every((g) => g.querySelectorAll(".cplpyq-chip:not(.far)").length === 1) && !!word(h, "See all 11"), txt(h));
  check("(a) the words stand under the title, ahead of the courses", !!(h.compareDocumentPosition(p.root.querySelector(".cplpy-cards")) & 4) && !!(p.root.querySelector(".cplpy-main h3").compareDocumentPosition(h) & 4));
  check("⭐ (a) a short name keeps its full name and its issuer for a reader and for a pointer",
    chip(h, "CCMA").getAttribute("aria-label") === "Certified Clinical Medical Assistant (CCMA), National Healthcareer Association (NHA). Could be requested" && chip(h, "CCMA").title === "Certified Clinical Medical Assistant (CCMA), National Healthcareer Association (NHA)"
    && chip(h, "RMA").getAttribute("aria-label") === "RMA: Registered Medical Assistant, American Medical Technologists. Could be requested", [chip(h, "CCMA").getAttribute("aria-label"), chip(h, "RMA").getAttribute("aria-label")]);
  check("(a) and says what is so of each", /^Medical Administrative Assistant, National Healthcareer Association\. Approved at El Camino College for MA 10$/.test(chip(h, "Medical Administrative Assistant").getAttribute("aria-label"))
    && /Could be adopted, 2 colleges give CPL for it$/.test(chip(h, "Certified Medical Scribe").getAttribute("aria-label")), [chip(h, "Medical Administrative Assistant").getAttribute("aria-label"), chip(h, "Certified Medical Scribe").getAttribute("aria-label")]);
  check("⭐ (a) a class another college credits and a portfolio are no certifications", !/Introduction to Health Careers|Basic Skills|Portfolio/.test(txt(h) + txt(list(p))), txt(h));
  check("⭐ (a) an approved one starts with a check that a reader's software passes over, and says where in its name and to a pointer; no other has one",
    [...p.root.querySelectorAll(".cplpyq-chip")].every((b) => { const s = b.querySelector("svg"); return b.classList.contains("approved") ? s && s === b.firstChild && s.getAttribute("aria-hidden") === "true" && /\. Approved at El Camino College$/.test(b.title) && /Approved at El Camino College/.test(b.getAttribute("aria-label")) : !s && !/Approved/.test(b.title); })
    && h.querySelectorAll(".approved svg").length === 2 && [...list(p).querySelectorAll(".approved svg")].length === 2 && onCard(p, "MA 10").querySelectorAll(".approved svg").length === 1, chip(h, "OSHA 30").outerHTML);
  check("⭐ (a) and its green is the page's own token", /\.cplpyq-check \{[^}]*stroke:var\(--green-progress\)/.test(own));

  // ── the list below the courses ──
  const L = list(p);
  check("⭐ the list's headings say where one is approved, and the two words", [...L.querySelectorAll("h5")].map(txt).join() === "Approved at El Camino,Adopt,Request", [...L.querySelectorAll("h5")].map(txt));
  check("⭐ the list stands below the courses, and holds five to request before See all", !!(p.root.querySelector(".cplpy-cards").compareDocumentPosition(L) & 4) && shown(p).length === 5 && rows(p).length === 8 && !!word(L, "See all 8"), [shown(p).length, rows(p).length]);
  check("⭐ the best fit is first and the weak one last, each with its own measured bar",
    rows(p).map(name).join() === "Certified Clinical Medical Assistant (CCMA),Registered Medical Assistant,Certified Medical Assistant,Medical Assistant,Clinical Assistant,Podiatric Medical Assistant,Clinical Laboratory Assistant,Medical Billing and Coding Specialist"
    && rows(p).map((li) => (/(\d+)/.exec(txt(li.querySelector(".cplpw-conf"))) || [])[1]).join() === "82,82,82,82,82,75,61,34", rows(p).map((li) => name(li) + " " + txt(li.querySelector(".cplpw-conf"))));
  check("⭐ (a) a weak fit is in the list alone, never a chip", !chip(h, "Medical Billing and Coding") && !/Laboratory|Billing/.test(txt(h)));
  check("another field of the same file stays out", !/Emergency/.test(txt(L)));
  check("the issuer's page is a link where the file holds one, and a name where it does not", word(rows(p)[0], /^National Healthcareer/).getAttribute("href") === "https://www.nhanow.com/ccma" && !rows(p)[3].querySelector("a") && /American Society of Phlebotomy Technicians/.test(txt(rows(p)[3])), txt(rows(p)[3]));
  const bars = [...L.querySelectorAll("[title]")].filter((x) => /^Of 100 matches like this one, this many were right for certifications colleges already give CPL for$/.test(x.title));
  check("⭐ it says who decides, once, and each bar's hover says what it measures", (txt(L).match(/Faculty decide\./g) || []).length === 1 && bars.length === rows(p).length && bars.length > 0 && !/\b(not|never|no college)\b/i.test(txt(L)), [bars.length, txt(L).slice(0, 400)]);

  // ── (b) never one the page shows already ──
  const asks = rows(p).map(name).join("|");
  check("⭐ (b) one the college approved is not one to request, under its own spelling either", !/Administrative/.test(asks), asks);
  check("⭐ (b) nor one its courses could adopt, nor one its catalog prepares for", !/Scribe|Interpreter/.test(asks), asks);

  // ── a chip opens its certification's place ──
  await click(p, chip(h, "CMA"));
  check("⭐ a chip to request opens its row in the list, the whole list with it, and takes the keyboard there", shown(p).length === 8 && list(p).querySelectorAll("li.at").length === 1 && name(list(p).querySelector("li.at")) === "Certified Medical Assistant" && p.w.document.activeElement === list(p).querySelector("li.at"), name(p.w.document.activeElement) || p.w.document.activeElement.tagName);
  await click(p, word(list(p), "Show the first 5"));
  await click(p, lead(h, "Request"));
  check("⭐ the word Request opens its own group of the list, all of it, and takes the keyboard to its title", lead(h, "Request").tagName === "BUTTON" && lead(h, "Request").getAttribute("aria-label") === "Request: 8 certifications to request, below the courses" && shown(p).length === 8 && p.w.document.activeElement === list(p).querySelector("h5.request"), [lead(h, "Request").outerHTML, shown(p).length, txt(p.w.document.activeElement)]);
  await click(p, lead(h, "Adopt"));
  check("⭐ and Adopt its own", lead(h, "Adopt").getAttribute("aria-label") === "Adopt: 1 certification to adopt, below the courses" && p.w.document.activeElement === list(p).querySelector("h5.adopt"), [lead(h, "Adopt").outerHTML, txt(p.w.document.activeElement)]);
  await click(p, chip(h, "Medical Administrative Assistant"));
  check("⭐ an approved one opens beside the page: what it earns, and Get credit", !!panel(p) && txt(panel(p).querySelector("h3")) === "Medical Administrative Assistant" && /Approved at El Camino College\./.test(txt(panel(p))) && /MA 10/.test(txt(panel(p))) && !!word(panel(p), "Get credit"), panel(p) && txt(panel(p)));
  await click(p, chip(h, "Certified Medical Scribe"));
  check("⭐ an adoptable one opens who credits it, and Request Adopt for the course", /Norco College and Santa Ana College give CPL for it\./.test(txt(panel(p))) && !!word(panel(p), "Request Adopt"), panel(p) && txt(panel(p)));
  await click(p, word(panel(p), "Close"));
  check("and Close gives the keyboard back to the chip", !panel(p) && p.w.document.activeElement === chip(head(p), "Certified Medical Scribe"), txt(p.w.document.activeElement));

  // ── (c) the request ──
  await click(p, word(rows(p)[1], "Request"));
  check("⭐ (c) Request opens the Credential Catalog on that certification, its issuer and this college, in the bar below",
    src(p) === "library/adopt/?credential=Registered%20Medical%20Assistant&issuer=American%20Medical%20Technologists&college=El%20Camino%20College" && txt(bar(p).querySelector("h3")) === "Request" && /Registered Medical Assistant/.test(txt(bar(p))), src(p));
  await click(p, word(rows(p)[2], "Request"));
  check("⭐ (c) by the title its own card there carries", src(p) === "library/adopt/?credential=Certified%20Medical%20Assistant%20(AAMA)&issuer=American%20Association%20of%20Medical%20Assistants&college=El%20Camino%20College", src(p));
  check("(c) its name says which one, and where it opens", word(rows(p)[2], "Request").getAttribute("aria-label") === "Request: Certified Medical Assistant, in the bar below" && word(rows(p)[2], "Request").getAttribute("aria-expanded") === "true");
  check("⭐ (c) and nothing was sent: every read is a read", p.asked.every((a) => a.method === "GET") && !p.errors.length, p.asked.filter((a) => a.method !== "GET").map((a) => a.url).concat(p.errors));
  check("⭐ (g) the page read the index and its own field, once each", fieldReads(p).join() === "index.json,51.json", fieldReads(p));

  // ── (e) a course's card, and its details ──
  check("⭐ (e) a card shows two at most, then the count its details hold", groups(onCard(p, "MA 11")).join(" | ") === "Adopt: Certified Medical Scribe | Request: CET" && txt(word(onCard(p, "MA 11"), /more$/)) === "and 2 more", txt(onCard(p, "MA 11")));
  check("⭐ (e) CPL-AI's strong evidence alone is a chip, and what the college approved is no request", groups(onCard(p, "MA 10")).join() === "Approved: Medical Administrative Assistant" && txt(word(onCard(p, "MA 10"), /more$/)) === "and 1 more", txt(onCard(p, "MA 10")));
  check("⭐ (e) a card with nothing holds no empty row", !onCard(p, "MA 13") && !onCard(p, "MA 14"));
  check("(e) the chips stand under the card's title and its marks", onCard(p, "MA 11").previousElementSibling.classList.contains("cplpw-rchips") && !!onCard(p, "MA 11").parentNode.querySelector(".ttl"));
  await click(p, word(onCard(p, "MA 11"), /more$/));
  h = panel(p);
  const sec = h.querySelector("section.request");
  check("⭐ (e) and N more opens the course: each rating by its level, its areas and who decides", txt(h.querySelector("h3")) === "MA 11" && txt(sec.querySelector("h4")) === "Certifications to request" && [...sec.querySelectorAll("li")].map((li) => txt(li)).join(" | ")
    === "Certified EKG Technician (CET)Strong evidence: 4 of the course’s 5 skill areas matchedRequest | CompTIA A+Faculty interpretation: 2 of the course’s 5 skill areas matchedRequest | Registered Dental Assistant (RDA) LicenseFaculty interpretation: 3 of the course’s 6 skill areas matchedSee its review"
    && /Rated by CPL-AI\. Faculty decide\./.test(txt(sec)) && !!sec.querySelector("[title=\"CPL-AI compares the certification’s skill areas with this course’s outline.\"]"), txt(sec));
  check("⭐ (e) what the course could adopt is not repeated there", !/Scribe/.test(txt(sec)) && /Certified Medical Scribe/.test(txt(h.querySelector("section.could"))), txt(sec));
  check("⭐ (e) a student's own next step stands first, then what could be adopted, then what could be requested", !!(h.querySelector(".ask").compareDocumentPosition(h.querySelector(".could")) & 4) && !!(h.querySelector(".could").compareDocumentPosition(sec) & 4));
  await click(p, word(h, "Close"));
  await click(p, lead(onCard(p, "MA 11"), "Request"));
  check("⭐ (e) on a card the word Request opens the course at Certifications to request", !!panel(p) && txt(panel(p).querySelector("h3")) === "MA 11" && p.w.document.activeElement === panel(p).querySelector("section.request h4")
    && lead(onCard(p, "MA 11"), "Request").getAttribute("aria-label") === "Request: certifications to request for MA 11, in the course details", txt(p.w.document.activeElement));
  await click(p, lead(onCard(p, "MA 11"), "Adopt"));
  check("⭐ (e) and Adopt, on a card with no such word of its own, at what the course could adopt, its details still open", !!panel(p) && p.w.document.activeElement === panel(p).querySelector("section.could h4"), txt(p.w.document.activeElement));
  h = panel(p);
  await click(p, word(h.querySelector("section.request"), "Request"));
  check("⭐ (c) a course's request opens its own card in the Catalog", src(p) === "library/adopt/?credential=Certified%20EKG%20Technician&issuer=National%20Healthcareer%20Association%20(NHA)&college=El%20Camino%20College&course=MA%2011", src(p));
  await click(p, word(h.querySelector("section.request"), "See its review"));
  check("(c) one already being reviewed opens its review, with no request offered", txt(bar(p).querySelector("h3")) === "In the Credential Catalog" && !word(bar(p), "Request") && /credential=Registered%20Dental%20Assistant/.test(src(p)), src(p));
  p.w.close();

  // ── (h) one that colleges credit already ── CPL-AI rated Security+ on two courses that teach it, Server+ and the dental
  // license on courses that do not, and SecurityX, which no college credits. The scribe is adoptable on MA 11 and taught in MA 13.
  const FIVE = ["Cerritos College", "Cypress College", NORCO, SANTA, "Sierra College"];
  const CREDITED = Object.assign({}, INDEX, { rated: { names: [["CompTIA Security+", "CompTIA", "CompTIA", "", "", FIVE], ["CompTIA SecurityX", "CompTIA", "CompTIA"], ["CompTIA Server+", "CompTIA", "CompTIA", "", "", [NORCO]],
    ["Registered Dental Assistant (RDA) License", "Dental Board of California", "", "", "see", [SANTA]], ["Certified Medical Scribe", "", "", "", "", [NORCO, SANTA]]],
    colleges: { [EL]: { MA12: "0.1.6.8.1", MA13: "0.1.9.10.1 1.1.8.8 4.1.3.4.1 2.1.7.10", MA14: "2.1.7.10 3.2.3.6" } } } });
  p = await open(null, { fields: Object.assign({}, FILES, { "index.json": CREDITED }) });
  h = head(p);
  const sections = (side) => [...side.querySelectorAll("section.adopt, section.request")].map((x) => txt(x.querySelector("h4")) + ": " + [...x.querySelectorAll("li")].map((li) => txt(li)).join(" | "));
  const wanted = () => [...p.root.querySelectorAll(".cplpyq-kind")].filter((g) => g.getAttribute("aria-label") === "Request").map(txt).join(" ") + " " + rows(p).map(name).join(" ");
  check("⭐ (h) under the title one a college credits is one to adopt; CPL-AI's word for it counts for half, so the course's own credit is ahead",
    groups(h).join(" | ") === "Approved: Medical Administrative Assistant, OSHA 30 | Adopt: Certified Medical Scribe, CompTIA Security+ | Request: CCMA, RMA", groups(h));
  check("⭐ (h) on a card too: one to adopt, one to request, and one for another course in the count alone",
    groups(onCard(p, "MA 13")).join(" | ") === "Adopt: CompTIA Security+ | Request: CompTIA SecurityX" && txt(word(onCard(p, "MA 13"), /more$/)) === "and 2 more", txt(onCard(p, "MA 13")));
  check("⭐ (h) a course that teaches none of them shows no chip and no empty row", !onCard(p, "MA 14"), onCard(p, "MA 14") && txt(onCard(p, "MA 14")));
  check("⭐ (h) and nothing on the page offers it as one to request", !/Security\+|Server\+|Dental|Scribe/.test(wanted()) && /SecurityX/.test(wanted()), wanted());
  check("(h) the list names it under Adopt", [...list(p).querySelectorAll(".cplpyq-names .cplpyq-chip.adopt")].map(txt).join() === "Certified Medical Scribe,CompTIA Security+", txt(list(p)).slice(0, 300));
  await click(p, chip(h, "CompTIA Security+"));
  check("⭐ (h) its panel says who credits it, what CPL-AI matched on each course, and who decides", !!panel(p) && txt(panel(p)).includes("Cerritos College, Cypress College, Norco College and 2 more colleges give CPL for it.")
    && txt(panel(p)).includes("CPL-AI rated it by the skill areas it shares with these courses. Faculty decide.")
    && [...panel(p).querySelectorAll("li")].map(txt).join(" | ") === "MA 12, Medical TerminologyStrong evidence: 6 of the course’s 8 skill areas matchedRequest Adopt | MA 13, Writing for WorkStrong evidence: 9 of the course’s 10 skill areas matchedRequest Adopt", panel(p) && txt(panel(p)));
  await click(p, word(panel(p), "Request Adopt"));
  check("⭐ (h) and Request Adopt opens the Credential Catalog on it, never as a request to evaluate", src(p) === "library/adopt/?credential=CompTIA%20Security%2B&issuer=CompTIA&college=El%20Camino%20College&course=MA%2012" && txt(bar(p).querySelector("h3")) === "Request Adopt" && !/evaluate/i.test(txt(bar(p))), [src(p), txt(bar(p))]);
  await click(p, chip(head(p), "Certified Medical Scribe"));
  check("(h) one the college's course could adopt, and another course teaches, is one chip: its panel says which course CPL-AI rated", panel(p).querySelectorAll("li").length === 2 && /CPL-AI rated it by the skill areas it shares with MA 13\./.test(txt(panel(p))) && !/evidence/.test(txt(panel(p).querySelector("li"))), txt(panel(p)));
  await click(p, word(onCard(p, "MA 13"), /more$/));
  check("⭐ (h) a course's details put what colleges credit under Certifications to adopt, what it teaches first, and only the rest under Certifications to request", sections(panel(p)).join(" || ")
    === "Certifications to adopt: CompTIA Security+Credited at 5 colleges. Strong evidence: 9 of the course’s 10 skill areas matchedRequest Adopt | Certified Medical ScribeCredited at 2 colleges. Strong evidence: 3 of the course’s 4 skill areas matchedRequest Adopt | CompTIA Server+Credited at 1 college. Strong evidence: 7 of the course’s 10 skill areas matchedRequest Adopt"
    + " || Certifications to request: CompTIA SecurityXStrong evidence: all 8 of the course’s skill areas matchedRequest", sections(panel(p)));
  await click(p, word(panel(p), "Close"));
  await click(p, lead(onCard(p, "MA 13"), "Adopt"));
  check("⭐ (h) its word Adopt opens the course at Certifications to adopt", !!panel(p) && p.w.document.activeElement === panel(p).querySelector("section.adopt h4"), txt(p.w.document.activeElement));
  await click(p, card(p, "MA 14").querySelector("button.cplpw-rcode"));
  check("(h) one being reviewed opens its review, and a course with nothing to request has no section for it", sections(panel(p)).join(" || ")
    === "Certifications to adopt: CompTIA Server+Credited at 1 college. Strong evidence: 7 of the course’s 10 skill areas matchedRequest Adopt | Registered Dental Assistant (RDA) LicenseCredited at 1 college. Faculty interpretation: 3 of the course’s 6 skill areas matchedSee its review", sections(panel(p)));
  check("(h) no page error", !p.errors.length, p.errors);
  p.w.close();

  // ── the college's side ──
  p = await open("");
  check("⭐ a college reads the same three kinds, under a title of its own", txt(head(p).querySelector(".cplpyq-ask")) === "Certifications" && groups(head(p)).length === 3 && !!list(p).querySelector(".cplpyq-rows"), txt(head(p)));
  await click(p, card(p, "MA 11").querySelector("button.cplpw-rcode"));
  check("⭐ and the same third group on a course", !!panel(p).querySelector("section.request") && !!panel(p).querySelector("section.could"));
  await click(p, word(head(p), "See all 11"));
  check("See all opens the whole list and takes the keyboard to its title", shown(p).length === 8 && p.w.document.activeElement === list(p).querySelector("h4") && !!word(list(p), "Show the first 5"), txt(p.w.document.activeElement));
  await click(p, word(list(p), "Show the first 5"));
  check("and the word that folds it keeps the keyboard", shown(p).length === 5 && txt(p.w.document.activeElement) === "See all 8", txt(p.w.document.activeElement));
  p.w.close();

  // ── one Adopt on a card ── The card's own word (cpl_pathways.js) leads the certifications there are to adopt, and stands
  // among the marks where what could be adopted is a class. Its line starts 10px left of the title, for marks that carry 10px
  // of their own, and the word carries none.
  const BESIDE = JSON.parse(JSON.stringify(MED)), CLASS = { credentials_n: 1, colleges_n: 1, credentials: [{ credential: "Introduction to Health Careers", colleges: [NORCO] }] }, on = BESIDE.display.courses;
  on["MA 10"].adopt = { credentials_n: 1, colleges_n: 1, credentials: [{ credential: "Certified Medical Scribe", colleges: [NORCO] }] };
  on["MA 11"].adopt.credentials = on["MA 11"].adopt.credentials.concat("Phlebotomy EKG Pharmacy Dialysis Surgical Ophthalmic Dental Billing".split(" ").map((x) => ({ credential: "Certified " + x + " Technician License", colleges: [NORCO] })));
  on["MA 12"].adopt = CLASS; on["MA 13"].adopt = CLASS; on["MA 14"].adopt = CLASS;
  const THREE = Object.assign({}, INDEX, { rated: { names: INDEX.rated.names.concat([["CompTIA Security+", "CompTIA", "CompTIA", "", "", [NORCO]]]), colleges: { [EL]: { MA10: "3.1.5.5 1.1.4.5 0.2.2.5", MA13: "5.1.9.10.1" } } } });
  p = await open("", { adopt: true, slowFields: true, records: { [EL + "|" + CONTROL]: BESIDE }, fields: Object.assign({}, FILES, { "index.json": THREE }) });
  await V.tick(2600); await p.settle();
  const own13 = card(p, "MA 13").querySelector(".cplpw-rcadopt"), cards = () => DRIVE.allCards(p.w, p.root), adopts = (c) => (seen(c).match(/Adopt/g) || []).length;
  check("(f) before the ratings land the word stands among the marks", own13.parentNode.classList.contains("cplpw-rchips") && !own13.parentNode.hidden && !onCard(p, "MA 13"), card(p, "MA 13").outerHTML.slice(0, 300));
  own13.focus();
  await p.landFields();
  check("⭐ (f) and when a chip to adopt lands it leads that chip: the same word, still under the keyboard, its old line gone", card(p, "MA 13").querySelector(".cplpyq-kind > .cplpw-rcadopt") === own13 && p.w.document.activeElement === own13 && card(p, "MA 13").querySelector(".cplpw-rchips").hidden
    && groups(onCard(p, "MA 13")).join() === "Adopt: CompTIA Security+", card(p, "MA 13").innerHTML.slice(0, 700));
  check("⭐ no card says Adopt twice, and no header or card shows the words Approved, Could adopt or Could request", cards().length === 5 && cards().every((c) => adopts(c) === 1) && [head(p)].concat(cards()).every((n) => !/Approved|Could (adopt|request)/i.test(seen(n))), cards().map(seen).concat(seen(head(p))));
  check("⭐ the one word leads the chips, beside the course's CPL mark or alone", ["MA 10", "MA 11", "MA 13"].every((c) => card(p, c).querySelector(".cplpyq-kind[aria-label=Adopt]").firstChild === card(p, c).querySelector(".cplpw-rcadopt"))
    && card(p, "MA 10").querySelector(".cplpw-rchips .cplpw-rcpl") && !card(p, "MA 10").querySelector(".cplpw-rchips").hidden && card(p, "MA 11").querySelector(".cplpw-rchips").hidden, ["MA 10", "MA 11"].map((c) => card(p, c).innerHTML.slice(0, 500)));
  const edge = (c) => p.w.getComputedStyle(card(p, c).querySelector(".cplpw-rchips > .cplpw-rcadopt")).marginLeft;
  check("⭐ a card with a class to adopt keeps the word where it was, on the title's edge where it is the first mark a reader sees", edge("MA 14") === "10px" && edge("MA 12") !== "10px" && txt(card(p, "MA 12").querySelector(".cplpw-rchips")).indexOf("CPL") === 0 && !onCard(p, "MA 14"), [edge("MA 14"), edge("MA 12")]);
  check("⭐ (e) a card with all three kinds shows two, and counts the rest its details hold", groups(onCard(p, "MA 10")).join(" | ") === "Approved: Medical Administrative Assistant | Adopt: Certified Medical Scribe" && txt(word(onCard(p, "MA 10"), /more$/)) === "and 2 more", txt(onCard(p, "MA 10")));
  await click(p, own13);
  check("⭐ and pressing it does what it did among the marks: Request Adopt beside the page", !!panel(p) && txt(panel(p).querySelector("h3")) === "Request Adopt" && own13.getAttribute("aria-expanded") === "true" && /Introduction to Health Careers/.test(txt(panel(p))), panel(p) && txt(panel(p)).slice(0, 200));
  await click(p, lead(head(p), "Adopt"));
  check("⭐ under the title Adopt opens the whole of its group, more than the first eight too", [...list(p).querySelectorAll(".cplpyq-names .adopt")].length === 10 && !!word(list(p), "Show the first 8") && lead(head(p), "Adopt").getAttribute("aria-label") === "Adopt: 10 certifications to adopt, below the courses", txt(list(p)).slice(0, 500));
  // On paper the words are the chips' labels, so they print, the card's own among them.
  const paper = own.slice(own.indexOf("@media print"));
  check("(a) the words print, and what only opens something does not", /\.cplpyq \.cplpf-word:not\(\.cplpyq-lead\)/.test(paper) && /\.cplpw-rcadopt\.cplpyq-lead \{ display:inline-block !important/.test(paper));
  check("no page error", !p.errors.length, p.errors);
  p.w.close();

  // A field with room to spare: the weak fits still wait in the list.
  p = await open("", { fields: { "index.json": INDEX, "51.json": Object.assign({}, HEALTH, { fields: { "51.0801": HEALTH.fields["51.0801"].slice(0, 2), "51.0802": HEALTH.fields["51.0802"].slice(0, 1) } }) } });
  check("⭐ (a) with chips to spare, a weak fit still waits in the list", groups(head(p))[2] === "Request: CCMA" && rows(p).map(name).join() === "Certified Clinical Medical Assistant (CCMA),Clinical Laboratory Assistant,Medical Billing and Coding Specialist" && !!word(head(p), "See all 6"), [groups(head(p)), rows(p).map(name)]);
  p.w.close();

  // A board that certifies doctors, its words all in the program's title. The files the builder wrote before December 29,
  // 2026 hold such boards, each with a third mark.
  p = await open("", { fields: Object.assign({}, FILES, { "51.json": Object.assign({}, HEALTH, { issuers: HEALTH.issuers.concat([["American Board of Medical Assisting Physicians", "", 1]]),
    fields: Object.assign({}, HEALTH.fields, { "51.0801": [["Board Certification in Medical Assisting", 6]].concat(HEALTH.fields["51.0801"].slice(0, 2)) }) }) }) });
  check("⭐ (b) a board that certifies doctors is never offered, as a chip or in the list, whatever its words say",
    groups(head(p))[2] === "Request: CCMA, Clinical Assistant" && rows(p).map(name).join() === "Certified Clinical Medical Assistant (CCMA),Clinical Assistant,Clinical Laboratory Assistant,Medical Billing and Coding Specialist", [groups(head(p)), rows(p).map(name)]);
  p.w.close();

  // Outside health and computing few people know a certification by its letters: CFA, a Certified Food Associate.
  p = await open("", { fields: { "index.json": Object.assign({}, INDEX, { programs: { "12.0503": CONTROL } }), "12.json": { schema: 1, issuers: [[NHA, "NHA"], ["American Medical Technologists"]],
    fields: { "12.0503": [["Medical Assistant", 1], ["Certified Medical Assistant", 1, "CMA"], ["Certified Clinical Assistant", 0, "CCA"]] } } } });
  check("⭐ (a) in a field where few know the letters a chip gives the name, and one that says certified goes ahead of a job's name alone",
    groups(head(p))[2] === "Request: Certified Medical Assistant, NHA Certified Clinical Assistant, Medical Assistant" && rows(p).map(name).join() === "Certified Medical Assistant,Certified Clinical Assistant,Medical Assistant", [groups(head(p)), rows(p).map(name)]);
  p.w.close();

  // Two issuers' Registered Medical Assistant, where MAP holds a license of that name: RMA would read as the license.
  p = await open("", { fields: { "index.json": Object.assign({}, INDEX, { held: Object.assign({ "Registered Medical Assistant (RMA) License": 1 }, INDEX.held) }), "51.json": Object.assign({}, HEALTH, {
    fields: { "51.0801": [["Registered Medical Assistant", 1, "RMA"], ["Registered Medical Assistant (RMA)", 3, "RMA"], ["Certified Medical Assistant", 2, "CMA"]] } }) } });
  check("⭐ (h) one that goes by the name of a credential MAP holds from another issuer says whose it is, or waits in the list",
    groups(head(p))[2] === "Request: ASPT Registered Medical Assistant, CMA" && rows(p).map((li) => txt(li.querySelector(".by"))).join() === "American Medical Technologists,American Society of Phlebotomy Technicians,American Association of Medical Assistants", [groups(head(p)), rows(p).map(txt)]);
  p.w.close();

  // ── (d) nothing to request, and nothing to read ──
  const none = Object.assign({}, INDEX, { programs: { "51.0801": "1" } });
  p = await open("", { fields: Object.assign({}, FILES, { "index.json": none }) });
  check("⭐ (d) a program with no field code has no section to request, and what its record says stands", !/request/i.test(txt(head(p)) + txt(list(p))) && !list(p).querySelector(".cplpyq-rows") && groups(head(p)).length === 2, txt(head(p)) + " | " + txt(list(p)));
  check("⭐ (g) and its field is never asked for", fieldReads(p).join() === "index.json", fieldReads(p));
  p.w.close();
  const BARE = JSON.parse(JSON.stringify(MED));
  Object.keys(BARE.display.courses).forEach((c) => { delete BARE.display.courses[c].here; delete BARE.display.courses[c].adopt; });
  p = await open("", { records: { [EL + "|" + CONTROL]: BARE }, fields: {}, certs: null });
  check("⭐ (d) with no file to read and nothing approved, the page draws whole and shows no empty row or section", p.root.querySelectorAll(".cplpy-main .cplpw-rtile").length === 5 && head(p).hidden && list(p).hidden && !txt(head(p)) && !txt(list(p)) && !p.root.querySelector(".cplpw-rtile .cplpyq") && !p.errors.length, [txt(head(p)), txt(list(p)), p.errors]);
  p.w.close();
  p = await open("", { fields: { "index.json": Object.assign({}, INDEX, { schema: 2 }), "51.json": HEALTH } });
  check("⭐ (d) a file written another way is read as none", !/request/i.test(txt(head(p)) + txt(list(p))) && groups(head(p)).length === 2 && fieldReads(p).join() === "index.json" && !p.errors.length, [txt(head(p)), p.errors]);
  p.w.close();
  p = await open("", { fields: { "index.json": INDEX } });
  check("(d) and an index whose field cannot be read leaves the page as it was", !list(p).querySelector(".cplpyq-rows") && groups(head(p)).join() === "Approved: Medical Administrative Assistant, OSHA 30,Adopt: Certified Medical Scribe" && !p.errors.length, groups(head(p)));
  p.w.close();

  // ── (i) its own page, and the evidence ── The Catalog's file has a page for two of them; the scribe has none there.
  const HAS = { colleges: [[EL], [NORCO]], sectors: {}, credentials: [{ t: "CompTIA Security+", i: "CompTIA", a: [[1, 3, "CIS 1"]], c: [], m: [] }, { t: "Medical Administrative Assistant", i: "NHA", a: [[0, 3, "MA 10"]], c: [], m: [] }] };
  const DOOR = "Colleges and classes";
  p = await open(null, { fields: Object.assign({}, FILES, { "index.json": CREDITED }), credentials: HAS });
  await click(p, chip(head(p), "Medical Administrative Assistant"));
  check("⭐ (i) an approved certification's panel has the way to its own page", !!word(panel(p), DOOR) && word(panel(p), DOOR).getAttribute("aria-label") === "Colleges and classes for Medical Administrative Assistant", panel(p) && txt(panel(p)));
  await click(p, chip(head(p), "Certified Medical Scribe"));
  check("⭐ (i) one the Catalog does not hold has none, and no empty line", !word(panel(p), DOOR) && panel(p).querySelector(".cplpyq-door").hidden, txt(panel(p)));
  await click(p, chip(head(p), "CompTIA Security+"));
  check("⭐ (i) a student is shown no evidence: it is the college's to weigh", !word(panel(p), "Evidence") && !!word(panel(p), DOOR), txt(panel(p)));
  await click(p, word(panel(p), DOOR));
  check("⭐ (i) the word opens that page, at the college", decodeURIComponent(p.w.location.hash) === "#cpl-pathways/college/El Camino College/credential/CompTIA Security+", p.w.location.hash);
  p.w.close();
  p = await open("", { fields: Object.assign({}, FILES, { "index.json": CREDITED }), credentials: HAS });
  await click(p, chip(head(p), "CompTIA Security+"));
  check("⭐ (i) the college has Evidence beside each course CPL-AI rated", [...panel(p).querySelectorAll("li")].every((li) => !!word(li, "Evidence")) && word(panel(p), "Evidence").getAttribute("aria-label") === "Evidence: CompTIA Security+ for MA 12, in the bar below", panel(p) && txt(panel(p)));
  await click(p, word(panel(p), "Evidence"));
  check("⭐ (i) and it opens the skills beside the outcomes of that course at this college, in the bar", src(p) === "library/adopt/evidence/?credential=CompTIA%20Security%2B&issuer=CompTIA&college=El%20Camino%20College&course=MA%2012" && txt(bar(p).querySelector("h3")) === "Evidence", [src(p), bar(p) && txt(bar(p)).slice(0, 80)]);
  await click(p, word(onCard(p, "MA 13"), /more$/));
  check("(i) a course's details have it too, for those to adopt and those to request", [...panel(p).querySelectorAll("section.adopt li, section.request li")].every((li) => !!word(li, "Evidence")) && panel(p).querySelectorAll("section.request li").length === 1, txt(panel(p)));
  p.w.close();

  // ── (f) a file that lands late ──
  p = await open("", { slowFields: true });
  await V.tick(2600); await p.settle();
  check("⭐ (f) the page waits no longer than it does for its other files", p.root.querySelectorAll(".cplpy-main .cplpw-rtile").length === 5 && groups(head(p)).length === 2 && !onCard(p, "MA 11").querySelector(".request"), txt(head(p)));
  await click(p, card(p, "MA 11").querySelector("button.cplpw-rcode"));
  const side = panel(p), tile = card(p, "MA 11");
  chip(head(p), "Certified Medical Scribe").focus();
  await p.landFields();
  check("⭐ (f) then the requests join: the header, the list and the cards", groups(head(p)).length === 3 && rows(p).length === 8 && groups(onCard(p, "MA 11")).join(" | ") === "Adopt: Certified Medical Scribe | Request: CET", [groups(head(p)), rows(p).length, txt(onCard(p, "MA 11"))]);
  check("⭐ (f) and what a reader has open stays: the course beside the page, its card, the keyboard on the chips", panel(p) === side && card(p, "MA 11") === tile && head(p).contains(p.w.document.activeElement), [panel(p) === side, card(p, "MA 11") === tile, p.w.document.activeElement.tagName]);
  p.w.close();

  // ── the words on a chip ──
  const w = {};
  new Function("window", "document", fs.readFileSync("cpl_pathways_certs.js", "utf8"))(w, {});
  const L1 = w.CPL_PATHWAYS_CERTS.label, says = (o) => L1(Object.assign({ kind: "request" }, o));
  check("⭐ (a) a job's name alone takes its issuer's short name; one that says whose it is does not take it twice",
    [says({ name: "Medical Assistant", by: "ASPT" }), says({ name: "Certified SOLIDWORKS Expert", by: "SOLIDWORKS" }), says({ name: "CompTIA Network+", by: "CompTIA" }), says({ name: "Medical Assistant", by: "ASPT", kind: "adopt" })].join() === "ASPT Medical Assistant,Certified SOLIDWORKS Expert,CompTIA Network+,Medical Assistant");
  check("⭐ (a) the short form people know, and a trade's codes left to the panel",
    [says({ name: "OSHA 30-Hour Construction Industry Outreach" }), says({ name: "Certified Clinical Medical Assistant (CCMA)", short: "CCMA" }), says({ name: "Cisco Certified Support Technician (CCST) Networking" }), says({ name: "Iron Workers Apprenticeship — H07/H47/H75/H77", kind: "adopt" }), says({ name: "Welding Inspector Certification" }), says({ name: "Defense Language Proficiency Test (DLPT): Spanish", kind: "adopt" })].join("|")
    === "OSHA 30|CCMA|CCST Networking|Iron Workers Apprenticeship|Welding Inspector|DLPT, Spanish", [says({ name: "Cisco Certified Support Technician (CCST) Networking" }), says({ name: "Iron Workers Apprenticeship — H07/H47/H75/H77", kind: "adopt" })]);

  // ── the look ──
  const code = own.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
  check("the words and the outlines are the tab's own tokens", !/#[0-9a-fA-F]{3,6}\b/.test(code) && !/text-transform:\s*uppercase/.test(code));
  check("no title opens on a question's word, and no word is a glyph", !/"(How|What|Where|When|Why|Who|Which)\b/.test(code) && !/[\u2190-\u21FF\u2700-\u27BF\u2B00-\u2BFF]|[\uD83C-\uD83E]/.test(code));
  check("⭐ (g) the module names no table and no database", !/supabase|\/rest\/v1|localStorage|sessionStorage/.test(code) && (code.match(/fetch\(/g) || []).length === 1);

  process.exit(report() ? 1 : 0);
})().catch((e) => { report(); console.log("FAIL the test itself: " + (e && e.stack || e)); process.exit(1); });
function report() {
  let bad = 0;
  for (const [n, ok, why] of results) { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why == null ? "" : "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]")); }
  console.log((results.length - bad) + "/" + results.length + " checks passed: certifications on a program's page");
  return bad;
}
