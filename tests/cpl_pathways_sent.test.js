// CPL Pathways: Request Adopt, and what a college sees once it is sent (Sam, 2026-12-27, on the mock of the nine views:
// "looks beautiful! yes, matching the mock is good").
//
// No request leaves this file: every form here is given its own send (opts.send), and a page that reaches for the
// network fails its check.
//
// (a) The one form, adopt_panel.js, which the CPL Opportunity page and My College open too:
//   - one box for each exhibit, the nearest college's first, each "as <college> credits it"; a recommendation for
//     consideration says so in sight; the issuer, the units and the colleges are one press away; one filled button;
//   - one press sends once: a second press while the request saves sends nothing;
//   - a request that is not saved leaves the form as it was typed, says so, and can be sent again;
//   - onSent is called once, after the save, with the course, the exhibits and the college, and with no contact detail; it
//     is never called after a failure; a caller without one, or one that fails, still shows the thanks.
// On CPL Pathways (cpl_pathways_sent.js), as a college reads a program:
// (b) the form opens beside the page from the course, the pathway's button, its list and the course's card, at an address
//     of its own, and its Close returns where it was opened;
// (c) Request recorded says what was asked as it was sent, that a person on the CPL team reads it, and nothing of a mail;
//     no contact detail is on it, in its address, in the history or in the browser's store;
// (d) what comes next: the program's other courses to adopt, less those asked for, each opening its own form; the
//     credentials to adopt first; the college's plan; the way back;
// (e) its address opens it only in the visit that sent the request, and Back never stops on a form already sent;
// (f) a student may ask too, at the same addresses (Sam, 2026-12-28);
// (g) a request that fails, or saves after its reader has left the form, moves nobody;
// (h) the look, the words and the files.
// (i) the letter that goes with the request: who it goes to, what it says, its link, and that nothing is sent.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_sent.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const V = require("./cpl_pathways_views_page.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function report() {
  const bad = results.filter((r) => !r[1]);
  bad.forEach(([name, , why]) => console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")));
  console.log((results.length - bad.length) + "/" + results.length + " Request Adopt checks passed");
  return bad.length;
}
const FORM = fs.readFileSync("adopt_panel.js", "utf8");
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const said = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
const TYPED = { contact_name: "A typed name", contact_email: "typed@example.org", note: "A typed note." }, TYPED_AT = /typed name|typed@|typed note/i;

const CATALOG = {
  colleges: [["Cerritos College", "Cerritos", "", "Los Angeles", "A"], ["Rio Hondo College", "Rio Hondo", "", "Los Angeles", "A"], ["Bakersfield College", "Bakersfield", "", "Central", "A"], ["Butte College", "Butte", "", "North", "A"]],
  credentials: [{ t: "Certified Rigger", i: "NCCCO", p: 3, a: [[2, 3, "IW 1"], [3, 3, "IW 2"]] }, { t: "Ironworker Apprenticeship — Structural", i: "Ironworkers", p: 1, a: [[1, 1, "IW 9"]] }],
};
const ITEMS = [
  { title: "Statewide Rigging", colleges: [], kind: "consider", cid: "IRON 100 X", credit: "3 units in rigging" },
  { title: "Certified Rigger", colleges: ["Bakersfield College", "Butte College"], kind: "adopt" },
  { title: "Ironworker Apprenticeship — Structural", colleges: ["Rio Hondo College"], kind: "adopt" },
];

(async function () {
  /* ── (a) The form ── */
  const dom = new JSDOM("<!doctype html><html><head></head><body><button id=\"from\">Request Adopt</button></body></html>", { runScripts: "outside-only", url: "https://example.org/cpl/" });
  const w = dom.window, d = w.document, reached = [];
  w.fetch = (u) => { reached.push(String(u)); return Promise.reject(new Error("no network here")); };
  w.eval(FORM);
  const P = w.CPL_ADOPT_PANEL;
  P.setCatalog(CATALOG);
  // Each form opens in a host of its own, as CPL Pathways' sidebar hosts one.
  async function open(items, opts) {
    const host = d.body.appendChild(d.createElement("div")), head = [];
    const o = Object.assign({ home: "Cerritos College", adopterCollege: "Cerritos College", course: { code: "IWAP 40.63", title: "Structural Lead Hazard" },
      program: { id: "cerritos_42158", label: "Cerritos College — Field Ironworkers" }, open: (t, s) => { head.push(t, s); return host; } }, opts);
    await P.open(d.getElementById("from"), P.model(items), o);
    const form = host.querySelector("form"), field = (n) => form.querySelector("[name=" + n + "]");
    return { host, head, form, field, err: () => said(form.querySelector(".cpladp-err")), rows: [...host.querySelectorAll(".cpladp-row")], boxes: [...host.querySelectorAll("input[type=checkbox]")],
      fill: () => { for (const n in TYPED) field(n).value = TYPED[n]; },
      send: () => form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })) };
  }

  {
    const f = await open(ITEMS), names = f.rows.map((r) => said(r.querySelector("label")));
    check("(a) the form is headed Request Adopt, with the course's code and title under it", f.head.join(" | ") === "Request Adopt | IWAP 40.63, Structural Lead Hazard", f.head);
    check("⭐ (a) one box for each exhibit, the nearest college's first, each as a college credits it",
      names.join(" | ") === "Ironworker Apprenticeship, Structural, as Rio Hondo College credits it | Certified Rigger, as Bakersfield College credits it | Statewide Rigging" && f.boxes.length === 3, names);
    check("(a) with several to choose from, none starts checked", f.boxes.every((b) => !b.checked));
    const seen = said(f.rows[2].querySelector("p"));
    check("(a) a recommendation for consideration says so in sight", seen === "No college grants it yet; it is a statewide recommendation for IRON 100 X.", seen);
    const word = f.host.querySelector(".cpladp-details"), facts = f.rows.map((r) => r.querySelector(".cpladp-facts"));
    check("(a) the issuer, the units and the colleges wait behind one word", facts.every((x) => x.hidden) && said(word) === "Show issuer, units and colleges" && word.getAttribute("aria-expanded") === "false");
    word.click();
    check("(a) and one press shows them on every exhibit", facts.every((x) => !x.hidden) && /Issuer: NCCCO\..*3 units, the median across the 2 colleges that award it\..*Already gives CPL for it: Bakersfield College, Butte College\./.test(said(facts[1])) && word.getAttribute("aria-expanded") === "true", said(facts[1]));
    check("(a) and one unit reads as one", /\.\s*1 unit, the median/.test(said(facts[0])), said(facts[0]));
    check("(a) the college in hand is filled in, and the two a request needs are marked", f.field("adopter_college").value === "Cerritos College" && [...f.form.querySelectorAll("label")].map(said).join(" | ") === "Your college (required) | Your name | Work email (required) | Anything the team should know");
    const css = d.getElementById("cpladp-css").textContent, buttons = [...f.host.querySelectorAll("button")].map(said);
    check("(a) the next step is the one filled button", buttons.join(" | ") === "Hide issuer, units and colleges | Send one request for the checked exhibits" && /\.cpladp-send \{[^}]*\n?[^}]*background: var\(--seal-blue/.test(css) && !/\.cpladp-word \{[^}]*text-decoration:underline/.test(css), buttons);
    check("(a) the form says who reads the request", said(f.form.querySelector(".cpladp-small")) === "The request goes to the CPL team. The public cannot read your contact details.");
    const alone = await open([ITEMS[1]]), told = await open([ITEMS[1]], { checked: [] });
    check("(a) a course with one exhibit starts with its box checked, unless its page says otherwise", alone.boxes.length === 1 && alone.boxes[0].checked && !told.boxes[0].checked);
  }

  {
    // One press, one request.
    const sent = [], after = [];
    let land;
    const f = await open(ITEMS, { send: (b) => { sent.push(b); return new Promise((ok) => { land = ok; }); }, onSent: (x) => after.push(x) });
    f.fill();
    f.boxes[0].checked = true; f.boxes[1].checked = true;
    f.send(); f.send(); f.send();
    check("⭐ (a) a second press while the request saves sends nothing", sent.length === 1, sent.length);
    check("(a) the one request names every checked exhibit, by its own title", sent[0].credentials === "Ironworker Apprenticeship — Structural | Certified Rigger" && sent[0].course_code === "IWAP 40.63" && sent[0].contact_email === TYPED.contact_email, sent[0]);
    check("(a) nothing is said to be sent before it is saved", after.length === 0 && f.host.contains(f.form));
    land();
    await wait();
    f.send();
    check("⭐ (a) onSent is called once, after the save, with the course, the exhibits and the college",
      after.length === 1 && sent.length === 1 && JSON.stringify(after[0]) === JSON.stringify({ course: { code: "IWAP 40.63", title: "Structural Lead Hazard" }, exhibits: ["Ironworker Apprenticeship — Structural", "Certified Rigger"], college: "Cerritos College" }), after);
    check("⭐ (a) and is handed no contact detail", !TYPED_AT.test(JSON.stringify(after)), after);
    check("(a) the caller says what comes next, so the form adds no line of its own", !f.host.querySelector(".cpladp-ok"));
  }

  {
    // A request that is not saved.
    let n = 0;
    const after = [], f = await open(ITEMS, { send: () => (++n === 1 ? Promise.reject(new Error("503")) : Promise.resolve({ ok: true })), onSent: (x) => after.push(x) });
    f.fill();
    f.boxes[1].checked = true;
    f.send();
    await wait();
    check("⭐ (a) a request that is not saved leaves the form as it was typed, and says so", f.host.contains(f.form) && Object.keys(TYPED).every((n) => f.field(n).value === TYPED[n]) &&
      f.boxes[1].checked && /could not be recorded\. Try again/.test(f.err()), f.err());
    check("⭐ (a) onSent is not called after a failure", after.length === 0);
    f.send();
    check("(a) the words of the failure leave with the next press", f.err() === "");
    await wait();
    check("(a) and the request can be sent again", n === 2 && after.length === 1, [n, after.length]);
    const g = await open([ITEMS[1]], { send: () => { throw new Error("no connection"); } });
    g.fill();
    g.send();
    check("(a) a send that fails at once is a failure too", /could not be recorded/.test(g.err()) && g.host.contains(g.form), g.err());
  }

  {
    // What the form asks for.
    const sent = [], f = await open(ITEMS, { send: (b) => { sent.push(b); return Promise.resolve(); } });
    f.send();
    const a = f.err();
    f.boxes[1].checked = true;
    f.send();
    const b = f.err();
    f.fill();
    f.field("adopter_college").value = " ";
    f.send();
    check("(a) nothing is sent without an exhibit, a college and a work email", sent.length === 0 && /at least one exhibit/.test(a) && /work email is required/.test(b) && /college is required/.test(f.err()), [a, b, f.err()]);
  }

  {
    // The thanks, for a page that has no next page of its own.
    const f = await open(ITEMS, { send: () => Promise.resolve() });
    f.fill();
    f.boxes[0].checked = true; f.boxes[2].checked = true;
    f.send();
    await wait();
    const ok = f.host.querySelector(".cpladp-ok");
    check("⭐ (a) a caller without onSent still gets the thanks", said(ok) === "Request recorded for 2 exhibits. The CPL team will follow up with your curriculum office." && ok.getAttribute("role") === "status" && !f.host.contains(f.form), said(ok));
    const g = await open([ITEMS[1]], { send: () => Promise.resolve(), onSent: () => { throw new Error("the page is missing"); } });
    g.fill();
    g.send();
    await wait();
    check("(a) and so does a reader whose next page cannot open: the request is saved", said(g.host.querySelector(".cpladp-ok")) === "Request recorded for 1 exhibit. The CPL team will follow up with your curriculum office.", said(g.host));
  }

  {
    // Words that came from elsewhere print as words.
    const f = await open([{ title: "<img src=x onerror=1>", colleges: ["<b>Peer</b>"], kind: "adopt" }], { course: { code: "A 1", title: "<i>Title</i>" } });
    check("(a) a title prints as text", !f.host.querySelector("img, b, i") && /as <b>Peer<\/b> credits it/.test(said(f.rows[0].querySelector("label"))), f.host.innerHTML.slice(0, 200));
  }
  check("⭐ (a) no request reached the network", reached.length === 0, reached);
  dom.window.close();

  /* ── On the page ── */
  const { course, all, earns, record } = V, CERR = "Cerritos College", at = (more) => "#cpl-pathways/college/Cerritos%20College/record/41001" + (more || "");
  const to = (...list) => ({ credentials: list.map(([credential, ...colleges]) => ({ credential, colleges })) }), OSHA = earns("OSHA 30", "MAPX-OSHA-1-001");
  const WELD = (more) => record(CERR, "41001", "Welding", "Certificate of Achievement", [all("Required Courses", ["WELD 10", "WELD 20", "WELD 30", "WELD 40"].concat(Object.keys(more || {})).map((c) => course(c, 3)))], Object.assign({
    "WELD 10": { title: "Welding One", here: OSHA, adopt: to(["Certified Pipe Welder", "Norco College"]) },
    "WELD 20": { title: "Welding Two", adopt: to(["Certified Welder — Level I", "Norco College"], ["Journeyman Welder", "Santa Ana College"]), consider: [{ credential: "Statewide Welding", cid: "", credit: "3 units", colleges_n: 0 }] },
    "WELD 30": { title: "Welding Three", adopt: to(["Certified Rigger", "El Camino College"]) },
    "WELD 40": { title: "Shop Math" }
  }, more));
  const FIRST = { colleges: [["Cerritos College", "Cerritos"], ["Norco College", "Norco"]], sectors: { "46": "Construction Trades" }, credentials: [
    { t: "NCCER Welding — Level I", i: "NCCER", s: "46", p: 3, sw: [{ t: "x" }], ai: 1, a: [[1, 3, ""]], c: [[0, "WELD 20"]] }, { t: "Forklift Operator", i: "OSHA", s: "46", p: 1, ai: 1, a: [[1, 1, ""]], c: [[0, "WELD 30"]] }, { t: "Awarded Here", i: "x", s: "46", p: 1, a: [[0, 1, ""]], c: [] }] };
  // Every page's send is stood in for, and what it was given is kept: hold, it waits for land(true or false).
  async function visit(more, o) {
    const p = await V.open(Object.assign({ hash: at(more), records: { [CERR + "|41001"]: WELD((o || {}).more) }, adopt: true, credentials: FIRST }, o));
    p.sent = [];
    p.w.CPL_ADOPT_PANEL.send = (b) => { p.sent.push(b); return p.hold ? new Promise((ok, no) => { p.lands = (yes) => (yes ? ok({ ok: true }) : no(new Error("503"))); }) : Promise.resolve({ ok: true }); };
    return p;
  }
  const side = (p) => p.root.querySelector(".cplpw-cside"), page = (p) => p.root.querySelector(".cplpys"), form = (p) => p.root.querySelector(".cplpw-cside .cpladp-form");
  const word = (from, t) => [...from.querySelectorAll("button, a")].find((b) => (typeof t === "string" ? said(b) === t : t.test(b.getAttribute("aria-label") || said(b))));
  const click = async (p, n) => { n.click(); await p.settle(); await V.tick(20); await p.settle(); };
  const head = (p) => said(p.root.querySelector(".cplpw-cside h3"));   // the open sidebar's heading, "" with none open
  const trail = (p) => [...p.root.querySelectorAll(".cplpf-trail li")].map(said), lead = (p) => said(p.root.querySelector(".cplpf-lead")), cards = (p) => [...page(p).querySelectorAll(".cplpf-card")].map(said);
  const asked = (p) => [...page(p).querySelectorAll("dt")].map((x) => said(x) + ": " + [...x.nextElementSibling.children].map(said).join(" + ")).join(" | ");
  async function send(p, o) {   // pressed twice, as a hurried reader does
    const f = form(p), go = side(p).querySelector(".cpladp-send"), boxes = [...side(p).querySelectorAll(".cpladp-row input")];
    for (const n in TYPED) f.querySelector("[name=" + n + "]").value = TYPED[n];
    if ((o || {}).college) f.querySelector("[name=adopter_college]").value = o.college;
    ((o || {}).boxes || [0]).forEach((i) => { boxes[i].checked = true; });
    go.click();
    await click(p, go);
  }
  const code = (p, c) => [...p.root.querySelectorAll("li[data-code] .cplpw-rcode")].find((b) => said(b) === c), cardOf = (p, c) => code(p, c).closest("li");
  const quiet = [];   // what each page asked of the network, and what it threw
  const leave = (p) => { quiet.push(...p.asked.filter((a) => a.method !== "GET").map((a) => a.url), ...p.errors); p.w.close(); };

  {
    // ── (b) the form, beside the page ──
    const p = await visit();
    await click(p, code(p, "WELD 20"));
    const go = word(side(p), "Request Adopt");
    check("(b) the word on the course says what it opens", go.getAttribute("aria-expanded") === "false" && go.getAttribute("aria-controls") === "cplpw-cside", go.outerHTML);
    await click(p, go);
    check("⭐ (b) the course's Request Adopt opens the one form beside the page, at an address of its own", !!form(p) && p.root.ownerDocument.querySelectorAll(".cpladp-form").length === 1 && p.at() === at("/course/WELD%2020/adopt"), p.at());
    check("(b) headed Request Adopt, with the course under it, and the page's own title above", head(p) === "Request Adopt" && said(side(p).querySelector(".cplpyc-sub")) === "WELD 20, Welding Two" && p.title() === "Welding" && trail(p).slice(-2).join() === "WELD 20,Request Adopt", [said(side(p).querySelector(".cplpw-cside-head")), trail(p)]);
    check("(b) it takes the reader's place, and marks the course's card", p.w.document.activeElement === side(p).querySelector("h3") && cardOf(p, "WELD 20").classList.contains("open"));
    check("(b) one box for each exhibit, and the college in hand filled in", side(p).querySelectorAll(".cpladp-row input").length === 3 && form(p).querySelector("[name=adopter_college]").value === CERR);
    await click(p, word(side(p), "Close"));
    check("⭐ (b) its Close returns to the course", !form(p) && head(p) === "WELD 20" && p.at() === at("/course/WELD%2020"), p.at());
    await click(p, word(side(p), "Close"));
    const ways = { "the pathway's button": [() => word(p.root.querySelector(".cplpy-side"), "Request Adopt"), "WELD 10"], "its list": [() => word(p.root.querySelector(".cplpy-side"), /^Request Adopt for WELD 30$/), "WELD 30"], "the course's card": [() => cardOf(p, "WELD 20").querySelector(".cplpw-rcadopt"), "WELD 20"] };
    for (const name in ways) {
      const [find, c] = ways[name], b = find();
      await click(p, b);
      const on = !!form(p) && said(side(p).querySelector(".cplpyc-sub")).startsWith(c + ", ") && p.at() === at("/course/" + encodeURIComponent(c) + "/adopt") && b.getAttribute("aria-expanded") === "true" && b.getAttribute("aria-controls") === "cplpw-cside";
      await click(p, word(side(p), "Close"));
      check("⭐ (b) " + name + " opens the same form for its course, and Close returns to the pathway", on && !side(p) && p.at() === at() && p.w.document.activeElement === find(), [on, p.at()]);
    }
    leave(p);
  }

  {
    // ── (c) Request recorded ──
    const p = await visit();
    await click(p, code(p, "WELD 20")); await click(p, word(side(p), "Request Adopt"));
    const before = JSON.stringify([p.local, p.per]);
    p.hold = true;
    await send(p, { boxes: [0, 1] });
    check("⭐ (c) two presses while it saves send one request, and the page waits for the save", p.sent.length === 1 && !!form(p) && !page(p) && p.at() === at("/course/WELD%2020/adopt"), [p.sent.length, p.at()]);
    check("(c) for the course, its program and every exhibit checked", p.sent[0].course_code === "WELD 20" && p.sent[0].credentials === "Certified Welder — Level I | Journeyman Welder" && p.sent[0].adopter_college === CERR && p.sent[0].program_id === "Cerritos College|41001", p.sent[0]);
    p.lands(true); await p.settle(); await V.tick(20);
    check("⭐ (c) once saved, Request recorded takes the place of the courses, at an address of its own", !!page(p) && !side(p) && p.title() === "Request recorded" && p.at() === at("/course/WELD%2020/sent") && [".cplpy-path", ".cplpy-main", ".cplpy-side"].every((s) => p.root.querySelector(s).hidden), [p.title(), p.at()]);
    check("(c) the reader starts at its title, and the trail leads back", p.w.document.activeElement === p.root.querySelector(".cplpf-title") && trail(p).slice(-3).join() === "Welding,WELD 20,Request recorded", trail(p));
    check("⭐ (c) it says what was asked, as it was sent", asked(p) === "Course: WELD 20, Welding Two | Exhibits: Certified Welder, Level I + Journeyman Welder | College: Cerritos College", asked(p));
    check("⭐ (c) and that the CPL team reads it", lead(p) === "The CPL team reads it, then follows up with the college’s curriculum office.", lead(p));
    const all_ = said(p.root) + " " + [...p.root.querySelectorAll("*")].map((n) => [...n.attributes].map((x) => x.value).join(" ")).join(" ");
    check("⭐ (c) nothing says a mail was sent", !/\bmail|e-?mail|inbox|confirmation/i.test(said(page(p)) + lead(p)), said(page(p)));
    check("⭐ (c) no contact detail is on it, in its address, in the history or in the browser's store", !TYPED_AT.test(all_ + decodeURIComponent(p.at()) + JSON.stringify([p.w.history.state, p.local, p.per, p.w.document.cookie])) && TYPED_AT.test(JSON.stringify(p.sent)));
    check("⭐ (c) and nothing is stored: the request is this page's memory alone", JSON.stringify([p.local, p.per]) === before && !p.w.document.cookie, [before, p.local, p.per]);

    // ── (d) what comes next ──
    check("⭐ (d) the program's other courses to adopt, without the one sent", cards(p)[0] === "Two more coursesWELD 10 and WELD 30 could take a credential that earns CPL at another college.", cards(p));
    check("(d) the credentials to adopt first at this college, the strongest named", cards(p)[1] === "2 credentials to adopt firstNCCER Welding, Level I leads the list.", cards(p));
    const plan = word(page(p), /College CPL Plan/);
    check("(d) the college's plan, in a new tab that says so", plan.getAttribute("href") === "library/cpl-opportunity/?college=Cerritos%20College" && plan.target === "_blank" && /opens in a new tab/.test(said(plan)) && cards(p).length === 3, plan.outerHTML);
    const next = word(page(p), /^Request Adopt for WELD 30$/);
    await click(p, next);
    check("⭐ (d) each course opens its own form", said(side(p).querySelector(".cplpyc-sub")) === "WELD 30, Welding Three" && !page(p) && p.at() === at("/course/WELD%2030/adopt") && p.w.document.activeElement === side(p).querySelector("h3"), p.at());
    p.hold = false;
    await send(p);
    check("⭐ (d) and once sent, both are left out", p.sent.length === 2 && asked(p).startsWith("Course: WELD 30, Welding Three | Exhibit: Certified Rigger |") && cards(p)[0] === "One more courseWELD 10 could take another credential.", [asked(p), cards(p)]);
    await click(p, word(page(p), /^Request Adopt for WELD 10$/)); await send(p);
    check("(d) with none left, their card is left out", p.sent.length === 3 && cards(p).length === 2 && !/more course/.test(said(page(p))), cards(p));
    await click(p, word(page(p), "Back to Welding"));
    check("⭐ (d) the way back is the pathway, every part of it there again", !page(p) && !side(p) && p.at() === at() && p.title() === "Welding" && !p.root.querySelector(".cplpy-main").hidden && !p.root.querySelector(".cplpy-side").hidden, [p.at(), p.title()]);

    // ── (e) its address, in the visit that sent it ──
    await p.back();
    check("(e) Back from there is the page of the last request", !!page(p) && p.at() === at("/course/WELD%2010/sent") && /^Course: WELD 10,/.test(asked(p)), p.at());
    await p.back();
    check("⭐ (e) Back never stops on a form already sent", !!page(p) && !form(p) && p.at() === at("/course/WELD%2030/sent"), p.at());
    await p.back(); await p.back();
    check("(e) and leads to where the first one was opened", !page(p) && !form(p) && p.at() === at("/course/WELD%2020") && head(p) === "WELD 20", p.at());
    await p.forward();
    check("(e) Forward is its page again", !!page(p) && p.at() === at("/course/WELD%2020/sent") && /^Course: WELD 20,/.test(asked(p)), p.at());
    await click(p, word(page(p), /credentials to adopt first/));
    check("(d) the credentials open the college's own page, on the college's side", !page(p) && p.at() === "#cpl-pathways/college/Cerritos%20College/mine" && p.title() === CERR, [p.at(), p.title()]);
    leave(p);
  }

  {
    // A program with more courses than one sentence holds.
    const more = {};
    for (let i = 1; i < 8; i++) more["WELD 5" + i] = { title: "Course " + i, adopt: to(["Card " + i, "Norco College"]) };
    const p = await visit("/course/WELD%2030/adopt", { more, noCredentials: true });
    check("(e) the form's own address opens it, and takes nobody's place", !!form(p) && p.at() === at("/course/WELD%2030/adopt") && p.w.document.activeElement !== side(p).querySelector("h3"));
    await click(p, word(side(p), "Close"));
    check("(b) opened by its address, Close leaves the course", p.at() === at("/course/WELD%2030") && head(p) === "WELD 30", p.at());
    await click(p, word(side(p), "Request Adopt")); await send(p);
    check("(d) a long list names five and says how many more", cards(p)[0] === "Nine more coursesWELD 10, WELD 20, WELD 51, WELD 52, WELD 53 and 4 more could take a credential that earns CPL at another college.", cards(p));
    await click(p, word(page(p), /^4 more courses$/));
    const codes = [...page(p).querySelectorAll(".cplpf-card p button")];
    check("(d) one press names them all, and the reader goes on from the sixth", codes.length === 9 && p.w.document.activeElement === codes[5] && said(codes[5]) === "WELD 54", codes.map(said));
    check("(d) with no Credential Catalog to read, its card is left out", cards(p).length === 2 && !/to adopt first/.test(said(page(p))), cards(p));
    leave(p);
  }

  {
    // ── (e) in any other visit ──
    let p = await visit("/course/WELD%2020/sent");
    const opened = () => !page(p) && !side(p) && p.at() === at() && p.title() === "Welding" && !p.root.querySelector(".cplpy-main").hidden;
    check("⭐ (e) with nothing sent in this visit, its address opens the pathway, and says so", opened(), [p.at(), p.title()]);
    await click(p, cardOf(p, "WELD 30").querySelector(".cplpw-rcadopt")); await send(p);
    const kept = { local: Object.assign({}, p.local), per: Object.assign({}, p.per) }, was = p.at();
    p.w.location.hash = at("/course/WELD%2020/sent"); await V.tick(30); await p.settle();
    check("(e) as does the address of a course this visit did not ask for", was === at("/course/WELD%2030/sent") && opened(), [was, p.at()]);
    leave(p);
    p = await visit("/course/WELD%2030/sent", { kept });
    check("⭐ (e) and a reload of the page itself: nothing is kept across visits", opened(), [p.at(), p.title()]);
    p.w.location.hash = at("/course/WELD%2040/adopt"); await V.tick(30); await p.settle();
    check("(e) a course with nothing to adopt opens alone", !form(p) && head(p) === "WELD 40" && p.at() === at("/course/WELD%2040"), p.at());
    leave(p);
  }

  {
    // ── (f) as a student reads it ──
    let p = await visit("/course/WELD%2010/adopt/public");
    const words = () => [...p.root.querySelectorAll("button, a, h2, h3, p, li")].filter(p.shown).map(said).filter((x) => /adopt/i.test(x));
    check("⭐ (f) a student at the form's address reads the form", !!form(p) && p.at() === at("/course/WELD%2010/adopt/public"), [p.at(), words()]);
    await click(p, word(side(p), "Close"));
    check("⭐ (f) and the pathway's cards carry the Adopt word for a student", !!cardOf(p, "WELD 20").querySelector(".cplpw-rcadopt"), words());
    leave(p);
    p = await visit();
    await click(p, cardOf(p, "WELD 20").querySelector(".cplpw-rcadopt")); await send(p);
    await click(p, word(p.root.querySelector(".cplpf-as"), "Student"));
    check("⭐ (f) View as Student keeps Request recorded", !!page(p) && p.at() === at("/course/WELD%2020/sent/public"), [p.at(), p.title()]);
    leave(p);
  }

  {
    // ── (g) a failure, and a reader who has moved on ──
    const p = await visit();
    await click(p, cardOf(p, "WELD 20").querySelector(".cplpw-rcadopt"));
    p.hold = true;
    await send(p); p.lands(false); await p.settle(); await V.tick(20);
    check("⭐ (g) a request that is not saved opens nothing, and leaves the form as it was typed", !page(p) && p.at() === at("/course/WELD%2020/adopt") && /could not be recorded\. Try again/.test(said(form(p).querySelector(".cpladp-err"))) && Object.keys(TYPED).every((n) => form(p).querySelector("[name=" + n + "]").value === TYPED[n]), said(side(p)));
    await click(p, side(p).querySelector(".cpladp-send"));
    await click(p, word(side(p), "Close")); await click(p, code(p, "WELD 30"));
    p.lands(true); await p.settle(); await V.tick(20);
    check("⭐ (g) a reader who has closed the form keeps their place once it is saved", p.sent.length === 2 && !page(p) && head(p) === "WELD 30" && p.at() === at("/course/WELD%2030"), p.at());
    p.hold = false;
    await click(p, word(side(p), "Request Adopt")); await send(p, { college: "<img src=x onerror=1> College" });
    check("⭐ (c) a typed word prints as text", !page(p).querySelector("img") && !p.root.querySelector(".cplpf-lead img") && /College: <img src=x onerror=1> College$/.test(asked(p)) && !p.root.querySelector("[onerror]"), [asked(p), lead(p)]);
    check("(g) and the course sent while they were away is left out of what comes next", /^One more courseWELD 10 /.test(cards(p)[0]), cards(p));

    // ── (i) the letter that goes with the request (cpl_letter.js), for its reader to send ──
    {
      const DRAFT = /^Draft letter to Cerritos College$/;
      const q = await visit("", { contacts: [{ college: "Cerritos College", landing_page_url: "", cpl_counselor_email: "", cpl_coordinator_email: "cpl@example.edu" }] });
      const asks = [];
      q.w.CPL_TABS.loadScript = (src, name, cb) => { asks.push(src); q.w.eval(fs.readFileSync(src, "utf8")); cb(); };
      await click(q, code(q, "WELD 30")); await click(q, word(side(q), "Request Adopt")); await send(q);
      const go = word(page(q), DRAFT), before = q.sent.length, early = asks.filter((x) => x === "cpl_letter.js").length;
      check("⭐ (i) the page's next step is the letter, spoken with the college's name", go && said(go) === "Draft letter" && go.className === "cplpf-go" && page(q).querySelectorAll(".cplpf-go").length === 1, go && go.outerHTML);
      await click(q, go);
      const box = side(q) && side(q).querySelector("textarea"), facts = side(q) ? said(side(q).querySelector("dl")) : "";
      check("⭐ (i) it opens beside the page, to the CPL coordinator on file", !!box && /^To\s*CPL coordinator at Cerritos College, cpl@example\.edu\s*Subject\s*Credit for Certified Rigger in WELD 30$/.test(facts) && go.getAttribute("aria-expanded") === "true", facts);
      check("⭐ (i) it names what was asked: the credential, the course, the college and who gives the credit today", !!box && /^Dear CPL Coordinator,\n\nStudents who hold the credential Certified Rigger could earn credit for WELD 30, Welding Three, at Cerritos College\. It already earns credit at /.test(box.value) && !/at Cerritos College,|Cerritos College and/.test(box.value.split("already")[1] || ""), box && box.value.slice(0, 330));
      check("⭐ (i) its link opens the course for the college, never the page of a request already sent", !!box && /#cpl-pathways\/college\/Cerritos%20College\/record\/41001\/course\/WELD%2030\n/.test(box.value) && !/\/sent|\/public/.test(box.value), box && box.value.slice(330, 700));
      check("(i) its head is the course panel's own: the title, Close, then the college on a line of its own", side(q).classList.contains("cplpyc-side") && /^Letter/.test(said(side(q))) && said(side(q).querySelector(".cplpyc-sub")) === "Cerritos College");
      check("⭐ (i) and opening it sends nothing", q.sent.length === before && !q.asked.some((a) => a.method !== "GET"));
      await click(q, word(side(q), "Close"));
      check("(i) Close returns to the page and its control", !!page(q) && !side(q) && q.w.document.activeElement === word(page(q), DRAFT), q.w.document.activeElement && q.w.document.activeElement.outerHTML.slice(0, 120));
      leave(q);
      check("(i) its file is read only when a letter is asked for", early === 0 && asks.filter((x) => x === "cpl_letter.js").length === 1, [early, asks]);
      const r = await visit("", { contacts: "down" });
      r.w.CPL_TABS.loadScript = (src, name, cb) => cb();
      await click(r, code(r, "WELD 30")); await click(r, word(side(r), "Request Adopt")); await send(r); await click(r, word(page(r), DRAFT));
      check("(i) a letter that does not load says so, with the way to try again", /The letter did not load\. Close and reopen to try again\.$/.test(said(side(r))) && !side(r).querySelector("textarea"), said(side(r)));
      leave(r);
    }

    // ── (h) the look, the words and the files ──
    const own = fs.readFileSync("cpl_pathways_sent.js", "utf8"), look = p.w.document.getElementById("cplpys-css").textContent;
    check("(h) tokens, never a raw color", look.length > 600 && !/#[0-9a-f]{3,8}\b|rgba?\(/i.test(look.replace(/#tab-cpl-pathways/g, "")));
    const lines = look.split("\n").filter((l) => /text-decoration:underline/.test(l)).flatMap((l) => l.split("{")[0].split(","));
    check("(h) nothing is underlined at rest, the form's MAP links included", /\.cplpys-form a \{ text-decoration:none;/.test(look) && lines.length === 2 && lines.every((x) => /:(hover|focus-visible) *$/.test(x)), lines);
    const labels = [...page(p).querySelectorAll("h2, h3, h4, button, a")].map(said).concat(p.title());
    check("(h) no heading or control opens on a question word, and none is a glyph", labels.length > 6 && !labels.some((x) => /^(how|what|where|when|why|who|which)\b/i.test(x) || /[^\x20-\x7e’—]/.test(x)), labels);
    check("⭐ (h) there is one form: the page draws none, reads no contact detail and reaches for no network", !/el\("(form|input|textarea)"|contact_|fetch\(|XMLHttp|Storage/.test(own) && /CPL_ADOPT_PANEL\.open\(/.test(own));
    const TAB = fs.readFileSync("cpl_pathways.js", "utf8");
    check("⭐ (h) the site's file list serves the file, and the tab loads it before it draws a program's page", fs.readFileSync(".github/pages_allowlist.txt", "utf8").includes("\npublish cpl_pathways_sent.js\n") && TAB.includes('loadScript("cpl_pathways_sent.js", "CPL_PATHWAYS_SENT", landed)') &&
      /function wayPage\(\) \{ return [^;]*window\.CPL_PATHWAYS_SENT && /.test(TAB) && !["index.html", "CPL_Dashboard.html"].some((f) => fs.readFileSync(f, "utf8").includes("cpl_pathways_sent.js")));
    leave(p);
  }
  check("⭐ no page sent anything but a read, and none threw", quiet.length === 0, quiet);

  if (report()) process.exit(1);
})().catch((e) => { report(); console.error(e); process.exit(1); });   // a page that cannot go on still names the check that failed
