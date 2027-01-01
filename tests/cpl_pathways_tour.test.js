// The CPL Pathways tour (library/cpl-pathways-tour/, the lead, 2027-01-01): fifteen slides on how CPL Pathways, the college
// CPL pages and Credit for Being You come together, and a request to join the pilot at the end ("the end of the tour should
// be an invitation to join the pilot by clicking a request participate button").
//
// WHAT THIS GUARDS, each a way the page could fail a visitor:
//   (a) a slide that cannot be reached, or two shown at once; a title that does not take the keyboard with it;
//   (b) a request that reaches the database in a shape it refuses, or that reads as a request for a course's credit;
//   (c) a request that did not get there told as received, or the visitor's words lost with it;
//   (d) a key or a swipe meant for Ask Sierra or What is CPL? that turns the slide under it;
//   (e) an address on claude.ai, a picture this site does not serve, or a college named outside the slides' examples: the tour
//       names no single college as a partner;
//   (f) a blue figure in dark mode, where figures stand in the very light gray (ruled 2027-01-01: "on dark mode, i don't love the
//       blue font").
// Run from repo root: `npm test` (or `node tests/cpl_pathways_tour.test.js`).
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.join(__dirname, ".."), DIR = path.join(ROOT, "library", "cpl-pathways-tour"), HTML = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
const AT = "https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-pathways-tour/", API = fs.readFileSync(path.join(ROOT, "cpl_api.js"), "utf8");
const results = [], check = (name, ok, why) => results.push([name, !!ok, why]), tick = () => new Promise((r) => setTimeout(r, 15)), txt = (n) => n.textContent.replace(/\s+/g, " ").trim();

// The page with the one file of the site's its request needs; Ask Sierra's script is its own test's. answer: what the database says.
function open(hash, answer) {
  const sent = [], page = HTML.replace('<script src="../../cpl_api.js"></script>', () => "<script>" + API + "</script>").replace(/<script src="[^"]*"[^>]*><\/script>/g, "");
  const dom = new JSDOM(page, { url: AT + (hash || ""), runScripts: "dangerously", pretendToBeVisual: true, beforeParse(w) {
    w.scrollTo = () => {};
    w.fetch = (url, init) => { sent.push({ url: String(url), init }); return answer ? answer() : Promise.resolve(init.headers.apikey ? { ok: true, status: 201 } : { ok: false, status: 401 }); }; // the database refuses a call with no key
  } });
  const w = dom.window, d = w.document, slides = [...d.querySelectorAll("section.slide")];
  const it = { w, d, sent, slides, shown: () => slides.filter((s) => !s.hidden).map((s) => s.id).join(), said: () => txt(d.getElementById("j-said")), form: d.getElementById("join"), button: d.querySelector("#join .fill") };
  it.key = (k, on) => (on || d.activeElement || d.body).dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  it.fill = (o) => Object.keys(o).forEach((k) => { it.form.elements[k].value = o[k]; });
  it.send = async () => { it.button.click(); const busy = it.button.disabled; await tick(); return busy; };
  return it;
}
const PAT = { college: "  Example College ", name: "Pat Example", email: "pat@example.edu", note: "Our counselors would like to see it." };

(async () => {
  // (a) the slides
  const p = open(), { d, w } = p;
  check("⭐ (a) fifteen slides, one shown, each with a title that names it", p.slides.length === 15 && p.shown() === "s1" && p.slides.every((s) => { const h = d.getElementById(s.getAttribute("aria-labelledby")); return h && s.contains(h) && txt(h) && h.tabIndex === -1; }), [p.slides.length, p.shown()]);
  check("(a) the bar counts them, a mark for each, and has no Previous on the first", txt(d.getElementById("count")) === "1 of 15" && d.querySelectorAll("#dots button").length === 15 && d.querySelector('.bar [data-go="prev"]').disabled, txt(d.querySelector(".bar")));
  d.querySelector(".go").click();
  check("⭐ (a) Start the tour shows the second, gives it an address and hands its title the keyboard", p.shown() === "s2" && w.location.hash === "#2" && d.activeElement.id === "h2" && /^Three sites today \| /.test(d.title), [p.shown(), w.location.hash, d.activeElement.id, d.title]);
  p.key("ArrowRight"); const right = p.shown(); p.key("ArrowLeft"); const left = p.shown(); p.key("End"); const end = p.shown(); p.key("ArrowRight");
  check("⭐ (a) the arrow keys and End turn them, and the last is the last", [right, left, end, p.shown()].join() === "s3,s2,s15,s15" && d.querySelector('.bar [data-go="next"]').disabled, [right, left, end, p.shown()]);
  check("(a) a slide's own address opens it", open("#9").shown() === "s9" && open("#99").shown() === "s15" && open("#tour").shown() === "s1");
  const s5 = open("#5"); s5.d.querySelector(".skip").click();
  check("(a) the skip link lands on the title in view, and the slide keeps its address", s5.d.activeElement.id === "h5" && s5.shown() === "s5" && s5.w.location.hash === "#5", [s5.d.activeElement.id, s5.w.location.hash]);
  p.key("ArrowLeft", d.getElementById("j-note"));
  check("(a) an arrow in a field moves the cursor, not the slide", p.shown() === "s15");

  // (b) the request
  const q = open("#15"); q.fill(PAT);
  const busy = await q.send(), one = q.sent[0] || { init: {} }, body = JSON.parse(one.init.body || "{}"), PILOT = "College CPL site pilot";
  check("⭐ (b) a request is one row for the team's own list", q.sent.length === 1 && /^https:\/\/[a-z0-9]+\.supabase\.co\/rest\/v1\/cpl_adoption_interest$/.test(one.url) && one.init.method === "POST", q.sent.map((s) => s.url));
  check("⭐ (b) marked as a pilot request, with no course named", body.program_id === "pilot:college-cpl-site" && [body.program_label, body.course_title, body.credentials].every((v) => v === PILOT) && !("course_code" in body) && !("precedent" in body), body);
  check("⭐ (b) with the visitor's own words, trimmed", body.adopter_college === "Example College" && body.contact_name === PAT.name && body.contact_email === PAT.email && body.note === PAT.note, body);
  check("⭐ (b) as a visitor: the public key, no sign-in, nothing asked back, and no status but the table's own", one.init.headers.apikey === w.CPL_API.key && !one.init.headers.Authorization && one.init.headers.Prefer === "return=minimal" && (!("status" in body) || body.status === "new"), one.init.headers);
  // The table's own limits (kb/supabase_adoption_interest.sql), so a long answer is cut here and not refused there.
  const long = open("#15"); long.fill({ college: "C".repeat(400), name: "N".repeat(400), email: "e".repeat(50) + "@" + "x".repeat(20) + ".edu", note: "" }); await long.send();
  const cut = JSON.parse((long.sent[0] || { init: {} }).init.body || "{}"), SQL = fs.readFileSync(path.join(ROOT, "kb", "supabase_adoption_interest.sql"), "utf8"), most = (c) => +(new RegExp("char_length\\(" + c + "\\) (?:between \\d+ and|<=) (\\d+)").exec(SQL) || [])[1];
  check("⭐ (b) each answer is held to the table's own limit, and an empty note is none", ["program_id", "program_label", "course_title", "credentials", "adopter_college", "contact_name", "contact_email"].every((c) => most(c) > 0 && cut[c].length <= most(c)) && cut.adopter_college.length === most("adopter_college") && cut.note === null && +q.form.elements.note.maxLength <= most("note"), Object.keys(cut).map((c) => c + " " + (cut[c] || "").length));
  check("(b) the button waits while it goes, and the visitor is told it arrived", busy && !q.button.disabled && q.said() === "Request received. A person on the CPL team will write to you." && q.form.elements.college.value === "" && q.form.elements.note.value === "", q.said());
  const r = open("#15"), tries = [];
  for (const o of [{ college: "", name: "", email: "" }, { college: "   " }, { college: "C" }, { college: "Example College" }, { name: "Pat Example" }, { email: "pat" }]) { r.fill(o); await r.send(); tries.push(r.said() + " " + r.d.activeElement.id); }
  check("⭐ (b) a blank, a one-letter college or a broken email is named, takes the keyboard, and is not sent", r.sent.length === 0 && tries.join(" / ") === ["Add your college or organization. j-college", "Add your college or organization. j-college", "Add your college or organization. j-college", "Add your name. j-name", "Add your work email. j-email", "Check the work email. j-email"].join(" / "), tries);

  // (c) a request that does not get there
  for (const [how, answer] of [["the database refuses it", () => Promise.resolve({ ok: false, status: 401 })], ["the network is down", () => Promise.reject(new Error("offline"))], ["the key's file did not load", null]]) {
    const f = open("#15", answer || undefined); if (!answer) f.w.CPL_API = undefined;
    f.fill(PAT); await f.send();
    const line = f.d.getElementById("j-said"), mail = line.querySelector("a");
    check("⭐ (c) " + how + ": the page says so, keeps every word and offers another try", /^The request did not go through, and your words are still here\. Try again, or write to map@rccd\.edu\.$/.test(f.said()) && Object.keys(PAT).every((k) => f.form.elements[k].value === PAT[k]) && !f.button.disabled, f.said());
    check("(c) " + how + ": the office's address is a link", mail && mail.getAttribute("href") === "mailto:map@rccd.edu" && line.getAttribute("role") === "status", line.innerHTML);
  }
  check("(c) that sentence stands nowhere until it is needed", p.d.getElementById("j-lost").hidden && !/did not go through/.test(p.said()));

  // (d) what opens over the slides
  const o = open("#4"), win = o.d.createElement("dialog"), bar = o.d.createElement("aside"); bar.className = "sbar"; [win, bar].forEach((x) => { x.innerHTML = '<button type="button">Close</button>'; o.d.body.appendChild(x); });
  const touch = (type, on, x, n) => { const e = new o.w.Event(type, { bubbles: true }); e.touches = e.changedTouches = Array.from({ length: n || 1 }, () => ({ clientX: x, clientY: 10 })); on.dispatchEvent(e); };
  const swipe = (on, n) => { touch("touchstart", on, 300, n); touch("touchend", on, 40, n); };
  [win, bar].forEach((x) => { o.key("ArrowRight", x.firstChild); swipe(x.firstChild); });
  check("⭐ (d) a key or a swipe in What is CPL? or Ask Sierra leaves the slide", o.shown() === "s4", o.shown());
  swipe(o.slides[3], 2); const two = o.shown(); swipe(o.slides[3]);
  check("(d) one finger turns the slide; two, which draw the page larger, do not", two === "s4" && o.shown() === "s5", [two, o.shown()]);
  const sierra = d.querySelectorAll("[data-sierra-open]");
  check("⭐ (d) Ask Sierra is a word on the last slide, so no chip covers Next", sierra.length === 1 && txt(sierra[0]) === "Ask Sierra" && sierra[0].tagName === "BUTTON" && p.slides[14].contains(sierra[0]));

  // (e) where it stands
  check("⭐ (e) no address on claude.ai, and no script but this site's", !/claude\.ai/i.test(HTML) && [...HTML.matchAll(/<script[^>]* src="([^"]+)"/g)].map((m) => m[1]).join() === "../../cpl_api.js,../../sierra/sidebar.js", [...HTML.matchAll(/<script[^>]* src="([^"]+)"/g)].map((m) => m[1]));
  const art = [...HTML.matchAll(/url\(([^)"']+)\)/g)].map((m) => m[1]).filter((u) => !/^data:/.test(u)), allow = fs.readFileSync(path.join(ROOT, ".github", "pages_allowlist.txt"), "utf8");
  check("⭐ (e) the seal is the site's own file, and the site serves it", art.length > 0 && art.every((u) => u === "../../commons_seal.svg") && fs.existsSync(path.join(DIR, art[0])) && /^publish commons_seal\.svg$/m.test(allow) && /^publish cpl_api\.js$/m.test(allow), art);
  // Every college by its name, its short name and the spellings it goes by. Sierra, the guide, shares a college's short name, so her two mentions come out first.
  const says = d.querySelector("main").innerHTML.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/Ask Sierra|Sierra's guidance/g, ""), all = JSON.parse(fs.readFileSync(path.join(ROOT, "kb", "college_short_names.json"), "utf8")).colleges;
  const found = all.filter((c) => [c.canonical, c.short].concat(c.aliases || []).some((n) => says.includes(n))).map((c) => c.canonical).sort();
  check("⭐ (e) the tour names no single college as a partner: the only colleges on it are the four in its examples", all.length >= 115 && found.length === 4 && ["Modesto Junior", "San Francisco", "Desert", "West Los Angeles"].every((n) => found.some((c) => c.includes(n))), [all.length, found]);
  check("(e) on paper every slide stands", /@media print\{[^]*?\.slide\[hidden\]\{display:flex!important/.test(HTML));
  check("(e) the accessibility line ends the last slide, and every slide on paper", d.querySelectorAll(".cpl-check-line").length === 1 && /@media screen\{main:has\(> #s15\[hidden\]\)~\.cpl-check-line\{display:none\}\}/.test(HTML));
  const dark = (HTML.match(/:root\[data-theme="dark"\]\{(--page[^}]*)\}/) || [])[1] || "", figures = [".fig", ".n1>p b", ".n2>p b", ".steps li::before"].map((s) => (HTML.split("\n").join("").split(s + "{")[1] || "").split("}")[0]);
  check("⭐ (f) in dark mode a figure stands in the ink, the very light gray, and a link keeps its blue", /--figure:var\(--ink\);/.test(dark) && /--ink:#E9EEF3;/.test(dark) && figures.every((r) => /color:var\(--figure\)/.test(r)) && /\ba\{color:var\(--word\)/.test(HTML), [dark.slice(0, 200), figures]);

  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + n + (ok || why === undefined ? "" : "  " + JSON.stringify(why).slice(0, 500))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " tour checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL the test itself: " + (e.stack || e)); process.exit(1); });
