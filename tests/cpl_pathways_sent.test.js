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
// Run from repo root: `npm test` (or `node tests/cpl_pathways_sent.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const FORM = fs.readFileSync("adopt_panel.js", "utf8");
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const said = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");

const CATALOG = {
  colleges: [["Cerritos College", "Cerritos", "", "Los Angeles", "A"], ["Rio Hondo College", "Rio Hondo", "", "Los Angeles", "A"], ["Bakersfield College", "Bakersfield", "", "Central", "A"], ["Butte College", "Butte", "", "North", "A"]],
  credentials: [{ t: "Certified Rigger", i: "NCCCO", p: 3, a: [[2, 3, "IW 1"], [3, 3, "IW 2"]] }, { t: "Ironworker Apprenticeship — Structural", i: "Ironworkers", p: 2, a: [[1, 2, "IW 9"]] }],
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
      fill: (x) => { field("contact_name").value = "Pat Rivera"; field("contact_email").value = "pat@example.edu"; field("note").value = "Before the May meeting."; if (x) field("adopter_college").value = x; },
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
    check("(a) the one request names every checked exhibit, by its own title", sent[0].credentials === "Ironworker Apprenticeship — Structural | Certified Rigger" && sent[0].course_code === "IWAP 40.63" && sent[0].contact_email === "pat@example.edu", sent[0]);
    check("(a) nothing is said to be sent before it is saved", after.length === 0 && f.host.contains(f.form));
    land();
    await wait();
    f.send();
    check("⭐ (a) onSent is called once, after the save, with the course, the exhibits and the college",
      after.length === 1 && sent.length === 1 && JSON.stringify(after[0]) === JSON.stringify({ course: { code: "IWAP 40.63", title: "Structural Lead Hazard" }, exhibits: ["Ironworker Apprenticeship — Structural", "Certified Rigger"], college: "Cerritos College" }), after);
    check("⭐ (a) and is handed no contact detail", !/pat@example|Pat Rivera|May meeting/.test(JSON.stringify(after)), after);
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
    check("⭐ (a) a request that is not saved leaves the form as it was typed, and says so", f.host.contains(f.form) && f.field("contact_name").value === "Pat Rivera" && f.field("contact_email").value === "pat@example.edu" &&
      f.field("note").value === "Before the May meeting." && f.boxes[1].checked && /could not be recorded\. Try again/.test(f.err()), f.err());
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

  let failed = 0;
  for (const [name, ok, why] of results) {
    if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
  }
  console.log((results.length - failed) + "/" + results.length + " Request Adopt checks passed");
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
