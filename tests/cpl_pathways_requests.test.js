// The CPL team's list of credit requests (cpl_pathways_requests.js; Sam, 2026-12-30: "there's still no throughput to MAP
// where the exhibits are built").
//
// WHAT THIS GUARDS, each a way the page could fail the people who asked:
//   (a) names and emails asked for by a browser that holds neither the team phrase nor a sign-in;
//   (b) "No requests yet" told to a reader the database turned away, or to one whose read failed;
//   (c) a request called in MAP when one of its credentials is not, or when MAP's own list did not load;
//   (d) a row written, or a letter sent: the page reads, and a person sends;
//   (e) typed names that become markup;
//   (f) a request to join the pilot, from the CPL Pathways tour, listed or counted as a request for a course's credit, or its email shown.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_requests.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }

const DATA = { colleges: [["Allan Hancock College"], ["Chaffey College"]], credentials: [{ t: "CompTIA SecurityX", i: "CompTIA", m: [["MAP-1", 0]], a: [[0, 3, "AJ-162: 3 hours in Computer Security; AJ 170: 1 hour; and 2 more"]] }, { t: "Emergency Medical Technician", a: [[1, 8, "EMT 1"]] }] };
const ask = (id, college, credentials, more) => Object.assign({ id, created_at: "2026-12-2" + id + "T20:00:00Z", program_label: "A program", course_code: "AJ 162", course_title: "Ethical Hacking", credentials, adopter_college: college, contact_name: "Pat Lee", contact_email: "pat@example.edu", note: null }, more);
const ROWS = [ask(3, "Chaffey College", "CompTIA SecurityX", { contact_name: "<b>Pat</b>", note: "For the spring schedule" }), ask(2, "allan hancock college", "CompTIA SecurityX | Emergency Medical Technician"), ask(1, "Allan Hancock College", "CompTIA SecurityX"), ask(0, "Allan Hancock College", "CompTIA SecurityX", { course_code: "AJ 160" })];
const tick = () => new Promise((r) => setTimeout(r, 20));

// o: phrase (held already), signed (a reviewer's sign-in), rows, down (the read fails), data (null: MAP's list did not load)
async function open(o) {
  const p = await V.open(), w = p.w, sent = [], went = [];
  ["cpl_pathways_credential.js", "cpl_pathways_requests.js", "cpl_letter.js"].forEach((f) => w.eval(fs.readFileSync(f, "utf8")));
  w.localStorage.removeItem("cpl_team_pass");
  if (o.phrase) w.localStorage.setItem("cpl_team_pass", o.phrase);
  w.CPL_SESSION = { isFresh: () => !!o.signed, authHeaders: () => ({ apikey: "anon", Authorization: "Bearer reader" }) };
  if (o.form) { w.CPL_SESSION.stashReturnTab = (t) => went.push("back to " + t); w.CPL_SESSION.returnAddress = (t) => t + "/requests"; w.eval(fs.readFileSync("reviewer_signin.js", "utf8")); }   // the sign-in itself, the real one
  w.fetch = (url, init) => {
    if (/\/auth\/v1\/otp/.test(url)) { went.push("link " + decodeURIComponent(decodeURIComponent(String(url).split("cpl_return")[1] || ""))); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }); }
    const h = (init && init.headers) || {}, pass = h["x-team-pass"] === "right", say = (x) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(x) });
    sent.push([(init && init.method) || "GET", String(url).split("/rest/v1/")[1].split("?")[0], h["x-team-pass"] || "", h.Authorization]);
    if (/team_pass_ok/.test(url)) return say(pass);
    if (/is_allowed_reviewer/.test(url)) return say(o.signed === "reviewer");
    if (o.down) return Promise.resolve({ ok: false, status: 503, json: () => Promise.reject(new Error("503")) });
    return say(pass || o.signed === "reviewer" ? o.rows || ROWS : []);
  };
  const X = w.CPL_PATHWAYS_REQUESTS, it = { w, X, sent, went, shown: [], page: null };
  const c = () => ({ data: o.data === undefined ? DATA : o.data, db: { url: "https://db.test", headers: require("../cpl_api.js").headers }, trail: [], go: (to) => went.push(to), letter: () => Promise.resolve(o.letter === null ? null : w.CPL_LETTER),
    contacts: (k) => Promise.resolve({ coordinator: "cpl@example.edu" }), address: (k, n) => "https://page.test/#" + k + "/" + n, evidence: (c, k, code) => "library/adopt/evidence/?credential=" + c.t + "&course=" + code, show: (c, k, code) => it.shown.push([c.t, k, code].join("|")), again: () => { it.page = X.draw(c()); } });
  it.page = X.draw(c()); await tick();
  it.rows = () => [...it.page.querySelectorAll("tbody tr:not(.cplprq-letter)")];
  it.press = async (t) => { [...it.page.querySelectorAll("button")].find((b) => txt(b) === t).click(); await tick(); };
  it.enter = async (t) => { it.page.querySelector("input[type=password]").value = t; it.page.querySelector("form").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true })); await tick(); };
  return it;
}
const cell = (tr, l) => txt(tr.querySelector('[data-l="' + l + '"]'));

(async () => {
  let q = await open({});
  check("⭐ (a) with no phrase and no sign-in nothing is asked for, and the page says why", q.sent.length === 0 && /name the people who asked/.test(txt(q.page)) && !q.page.querySelector("table") && !q.X.open(), [q.sent, txt(q.page)]);
  {
  // COBI's header, which holds its sign-in, is off on this page: the form opens here, and its link comes back here.
  const n = await open({ form: true }), W = n.page.ownerDocument.defaultView, before = W.location.hash; await n.press("a reviewer\u2019s sign-in");
  const mail = n.page.querySelector(".cplprq-sign input[type=email]"), send = [].filter.call(n.page.querySelectorAll(".cplprq-sign button"), (b) => /send|link/i.test(txt(b)))[0];
  check("⭐ the words for a reviewer's sign-in open the form on the page itself", !!mail && !!send && W.location.hash === before && n.page.querySelectorAll(".cplprq-sign input[type=email]").length === 1, txt(n.page));
  if (mail && send) { mail.value = "a@example.edu"; mail.dispatchEvent(new W.Event("input", { bubbles: true })); send.click(); const f = mail.closest("form"); if (f && !n.went.length) f.dispatchEvent(new W.Event("submit", { cancelable: true, bubbles: true })); await tick(); }
  check("its link comes back to the requests", n.went.join(" | ") === "back to cpl-pathways | link =cpl-pathways/requests", n.went);
  const o2 = { form: true }, m = await open(o2); o2.signed = "reviewer"; m.page.ownerDocument.defaultView.dispatchEvent(new (m.page.ownerDocument.defaultView.Event)("cpl-session-changed")); await tick(); await tick();
  check("a sign-in made there opens the list without another press", m.rows().length > 0, txt(m.page).slice(0, 160));
  const y = await open({ signed: true });
  check("a sign-in that is no reviewer's says so, and the phrase still opens the list", /isn\u2019t on the reviewers\u2019 list/.test(txt(y.page)) && !!y.page.querySelector("input[type=password]"), txt(y.page));
  }
  // A color a file names and the page does not hold draws nothing: that is how the phrase's field lost its edge.
  const held = new Set(fs.readFileSync("index.html", "utf8").match(/--[a-z0-9-]+(?=\s*:)/g)), lost = [];
  const ours = fs.readdirSync(".").filter((f) => /^cpl_pathways.*\.js$/.test(f)), own = new Set(ours.flatMap((f) => fs.readFileSync(f, "utf8").match(/--[a-z0-9-]+(?=\s*:)/g) || []));   // the frame holds the page's own gutter
  ours.forEach((f) => { const t = fs.readFileSync(f, "utf8"); (t.match(/var\(--[a-z0-9-]+\)/g) || []).forEach((v) => { const n = v.slice(4, -1); if (n !== "--token" && !held.has(n) && !own.has(n)) lost.push(f + " " + n); }); });
  check("every color the CPL Pathways files name is one the page holds, so the phrase's field has its edge", lost.length === 0 && /cplprq-shut input \{[^}]*border:1px solid var\(--text-muted\)/.test(fs.readFileSync("cpl_pathways_requests.js", "utf8")), lost);
  await q.enter("wrong");
  check("⭐ (b) a phrase that does not match is said, is not kept, and reads no row", /That phrase doesn.t match\./.test(txt(q.page)) && !q.w.localStorage.getItem("cpl_team_pass") && !q.sent.some((s) => s[1] === "cpl_adoption_interest"), [q.sent, txt(q.page)]);
  await q.enter("right");
  check("⭐ (a) the phrase opens it, is kept, and goes with the read", q.rows().length === 4 && q.w.localStorage.getItem("cpl_team_pass") === "right" && q.sent.some((s) => s[1] === "cpl_adoption_interest" && s[2] === "right"), q.sent);
  let r = q.rows();
  check("(c) newest first, each with its college, course, day and who asked", txt(r[0].cells[0]) === "Chaffey College" && cell(r[0], "Course") === "AJ 162, Ethical Hacking" && /^Dec 23, 2026$/.test(cell(r[0], "Date")) && /pat@example\.edu/.test(cell(r[0], "From")) && /For the spring schedule/.test(cell(r[0], "From")), txt(r[0]));
  check("⭐ (c) Open, 1 of 2 in MAP, In MAP: each credential against MAP's own list, whatever the case of the college's name", r.slice(0, 3).map((x) => cell(x, "Status")).join("|") === "Open|1 of 2 in MAP|In MAP", r.map((x) => cell(x, "Status")));
  check("⭐ (c) credit in another course leaves a request open, and says which course, and how many more", cell(r[3], "Status") === "OpenIn MAP for AJ 170, AJ-162 and 2 more", cell(r[3], "Status"));
  check("(c) one in MAP needs no letter", r.map((x) => cell(x, "Letter")).join("|") === "Draft letter|Draft letter||Draft letter", r.map((x) => cell(x, "Letter")));
  [...r[1].querySelectorAll("button")].find((b) => txt(b) === "Evidence").click();
  check("⭐ (d) a credential's evidence opens for the college and the course asked", q.shown.join() === "CompTIA SecurityX|allan hancock college|AJ 162", q.shown);
  check("⭐ (e) a typed name stays text", !q.page.querySelector("td b") && /<b>Pat<\/b>/.test(cell(r[0], "From")));
  await q.press("In MAP"); check("(c) the status buttons narrow the list", q.rows().length === 1 && [...q.page.querySelectorAll(".cplprq-pick button")].map((b) => b.getAttribute("aria-pressed")).join() === "false,false,true");
  await q.press("Open"); check("(c) and Open holds the one that is part way", q.rows().length === 3);
  const by = q.rows()[1].querySelector('[data-l="Letter"] button'), before = q.sent.length;
  by.click(); await tick();
  const box = q.page.querySelector(".cplprq-letter textarea");
  check("⭐ (d) the letter opens under its own row, to that college, about that request", !!box && q.page.querySelector(".cplprq-letter").previousElementSibling === q.rows()[1] && by.getAttribute("aria-expanded") === "true" && /AJ 162/.test(box.value) && /Emergency Medical Technician/.test(box.value) && /https:\/\/page\.test\//.test(box.value), box && box.value);
  check("⭐ (d) it is addressed to the college's CPL coordinator, as the contacts file names the field", /cpl@example\.edu/.test(txt(q.page.querySelector(".cplprq-letter dd"))), txt(q.page.querySelector(".cplprq-letter")).slice(0, 200));
  const lone = q.rows()[2].querySelector('[data-l="Letter"] button'); lone.click(); await tick();
  check("⭐ (d) one credential the Catalog holds: the letter gives its evidence page and the exhibit MAP holds", /evidence\/\?credential=CompTIA/.test([...q.page.querySelectorAll(".cplprq-letter textarea")].pop().value), [...q.page.querySelectorAll(".cplprq-letter textarea")].pop().value);
  lone.click(); await tick();
  by.click(); await tick();
  check("(d) a second press closes it, and nothing was sent", !q.page.querySelector(".cplprq-letter") && by.getAttribute("aria-expanded") === "false" && q.sent.length === before);
  check("⭐ (d) nothing is ever written: the reads, and the check of who is reading", q.sent.every((s) => s[0] === "GET" || /^rpc\/(team_pass_ok|is_allowed_reviewer)$/.test(s[1])), q.sent);

  q = await open({ phrase: "right", letter: null });
  q.rows()[0].querySelector('[data-l="Letter"] button').click(); await tick();
  check("⭐ (b) a letter that does not load says so", /The letter did not load/.test(txt(q.page.querySelector(".cplprq-letter"))), txt(q.page).slice(-200));
  q = await open({ signed: "reviewer" });
  check("⭐ (a) a reviewer's sign-in opens it with no phrase", q.rows().length === 4 && q.sent.some((s) => s[1] === "cpl_adoption_interest" && s[3] === "Bearer reader"), q.sent);
  q = await open({ signed: "someone" });
  check("⭐ (b) a sign-in the database turns away is never told there are none", !/No requests yet/.test(txt(q.page)) && !!q.page.querySelector("input[type=password]"), txt(q.page));
  q = await open({ phrase: "old" });
  check("⭐ (b) nor is a browser that holds last year's phrase", !/No requests yet/.test(txt(q.page)) && !!q.page.querySelector("input[type=password]"), txt(q.page));
  q = await open({ phrase: "right", rows: [] });
  check("(b) none yet is said once the reader is known", /^No requests yet\.$/.test(txt(q.page)), txt(q.page));
  q = await open({ phrase: "right", down: true });
  check("⭐ (b) a read that fails says so and offers another try", /The requests did not load\./.test(txt(q.page)) && /Try again/.test(txt(q.page)) && !/No requests/.test(txt(q.page)), txt(q.page));
  q = await open({ phrase: "right", data: null });
  check("⭐ (c) with MAP's list missing, no request is called open or in MAP", q.rows().length === 4 && q.rows().every((x) => cell(x, "Status") === ""), q.rows().map((x) => cell(x, "Status")));

  // (f) the tour's requests: the same table, told apart by program_id.
  const join = (id, college, more) => Object.assign({ id, created_at: "2027-01-0" + id + "T20:00:00Z", program_id: "pilot:college-cpl-site", program_label: "College CPL site pilot", course_code: null, course_title: "College CPL site pilot", credentials: "College CPL site pilot", adopter_college: college, contact_name: "Alex Example", contact_email: "alex@example.edu", note: null }, more);
  const first = (x) => x.page.children[0], second = (x) => x.page.children[1], lead = (x) => txt(x.w.document.querySelector(".cplpf-lead"));
  q = await open({ phrase: "right", rows: [join(3, "Example College", { note: "We <i>want</i> this" }), ...ROWS, join(1, "An Adult School")] });
  check("\u2b50 (f) a pilot request is never in the credit requests: their rows and their filters are as they were", first(q).querySelectorAll("tbody tr").length === 4 && !/pilot|Alex Example|An Adult School/i.test(txt(first(q))), txt(first(q)).slice(0, 300));
  const box2 = second(q), lines = [...box2.querySelectorAll("tbody tr")];
  check("\u2b50 (f) the pilot requests stand in a box of their own, under their own heading", txt(box2.querySelector("h3")) === "Pilot requests" && !box2.hidden && lines.map((x) => txt(x.cells[0])).join("|") === "Example College|An Adult School" && cell(lines[0], "Name") === "Alex Example" && cell(lines[0], "Date") === "Jan 3, 2027", txt(box2));
  check("\u2b50 (f) an email there is counted, never shown, and a note stays text", /^2 requests\. 2 left an email, which stays in the record\.$/.test(txt(box2.querySelector("p"))) && !/@/.test(box2.innerHTML) && !box2.querySelector("a, td i"), box2.innerHTML.slice(0, 400));
  check("\u2b50 (f) the header counts each apart", lead(q) === "4 requests, 1 in MAP. 2 pilot requests.", lead(q));
  q.w.document.body.appendChild(q.page); [...q.w.document.querySelectorAll(".cplpf-lead button")].find((b) => txt(b) === "2 pilot requests").click();
  check("(f) and its figure opens what it counts", q.w.document.activeElement === box2.querySelector("h3"), txt(q.w.document.activeElement).slice(0, 80));
  check("(f) no status, no letter: nothing there says Open or In MAP", !/Open|In MAP|Draft letter/.test(txt(box2)));
  await q.press("Open"); check("(f) a filter on the credit requests leaves the pilot's alone", second(q).querySelectorAll("tbody tr").length === 2 && first(q).querySelectorAll("tbody tr").length === 3);
  q = await open({ phrase: "right", rows: [join(1, "Example College")] });
  check("(f) with a pilot request alone, the credit requests are still none", /^No requests yet\.$/.test(txt(first(q))) && second(q).querySelectorAll("tbody tr").length === 1, txt(q.page));
  q = await open({ phrase: "right" });
  check("(f) with none, no heading stands for them", second(q).hidden && !second(q).firstChild);

  let failed = 0;
  results.forEach((x) => { if (!x[1]) failed++; console.log((x[1] ? "ok   " : "FAIL ") + x[0] + (x[1] ? "" : "  " + JSON.stringify([x[2]]).slice(0, 600))); });
  console.log("\n" + (results.length - failed) + "/" + results.length + " credit request checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log("FAIL the test itself: " + (e.stack || e)); process.exit(1); });
