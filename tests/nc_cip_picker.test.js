// The noncredit category picker (nc_cip_picker.js) on CIP Codes > Review my programs.
//
// It runs the real tab, the real CIP catalog and the real category list over seven invented programs, one for each
// thing a record can carry. Each check fails on a guard of docs/noncredit_cip_category_scope.md section 5: a proposal
// that writes itself, a population proposed from a code, 34.010x settled for the person, a credit code confirmed in one
// click, CTE stated too early, a save over someone else's, or a failed read shown as "none confirmed".
//
// Run from repo root: node tests/nc_cip_picker.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0)); };

const tab = fs.readFileSync("cip_crosswalk.js", "utf8");
const picker = fs.readFileSync("nc_cip_picker.js", "utf8");
const cats = JSON.parse(fs.readFileSync("kb/noncredit_cip_categories.json", "utf8"));
const xw = (() => { const s = fs.readFileSync("cip_crosswalk_data.js", "utf8"); return JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1)); })();

const NC = 0;
const PROGRAMS = {
  colleges: ["TEST COLLEGE"], awards: ["Noncredit program", "A.S. Degree"], statuses: ["Active"],
  rows: [
    [0, "1", "Beginning English", "4930.87", "32.0109", NC, 0, "", 0, 0],
    [0, "2", "Healthy Living", "0835.10", "34.0103", NC, 0, "", 0, 0],
    [0, "3", "Foundations", "4930.20", "32.0199", NC, 0, "", 0, 0],
    [0, "4", "Landscape Helper", "0109.00", "01.0605", NC, 0, "", 0, 1],
    [0, "5", "Porter", "3099.00", "99.9999", NC, 0, "", 0, 0],
    [0, "6", "Second English", "4930.12", "32.0109", NC, 0, "", 0, 0],   // 32.0109 is off this TOP's list
    [0, "7", "Horticulture", "0109.00", "52.9001", 1, 0, "18.00", 0, 0], // a credit program, off its TOP's list
  ],
};

// opts: { signedIn, phrase, rows, readStatus, onWrite(url, init) -> { status, body } }
async function open(opts) {
  const o = opts || {}, calls = [];
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="cip-crosswalk-root"></div></body></html>', { runScripts: "outside-only", url: "https://example.org/#cip-crosswalk" });
  const w = dom.window;
  w.localStorage.setItem("cipx_scope", "programs");
  if (o.phrase) w.localStorage.setItem("cpl_team_pass", "words");
  w.CPL_SESSION = { get: () => (o.signedIn ? { email: "reviewer@example.org" } : null), authHeaders: (x) => Object.assign({ apikey: "a" }, x), ensureFresh: () => Promise.resolve(null) };
  w.CIP_CROSSWALK = JSON.parse(JSON.stringify(xw));
  w.fetch = async (url, init) => {
    const method = (init && init.method) || "GET";
    calls.push({ url: String(url), method, body: init && init.body ? JSON.parse(init.body) : null, headers: (init && init.headers) || {} });
    let status = 200, body = null;
    if (/noncredit_cip_categories/.test(url)) body = cats;
    else if (!/nc_cip_category_decisions/.test(url)) status = 404;
    else if (method === "GET") { status = o.readStatus || 200; body = /program_key=eq/.test(url) ? (o.after || []) : (o.rows || []); }
    else { const a = o.onWrite(url, init); status = a.status; body = a.body; }
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
  w.eval(picker); w.eval(tab);
  w.CPL_CIP_CROSSWALK._setPrograms(JSON.parse(JSON.stringify(PROGRAMS)));
  w.CPL_CIP_CROSSWALK.activate();
  await settle();
  const sel = w.document.querySelector(".cipx-prog .cipx-college-sel");
  sel.value = "0"; sel.dispatchEvent(new w.Event("change"));
  await settle();
  const d = w.document;
  const row = (t) => Array.from(d.querySelectorAll(".cipx-prog-item")).find((x) => x.querySelector(".cipx-prog-title").textContent === t);
  const f = (t, name) => row(t).querySelector('[data-f="' + name + '"]');
  const pick = (t, name, v) => { const s = f(t, name); s.value = v; s.dispatchEvent(new w.Event("change")); };
  return { w, d, row, f, pick, calls, writes: () => calls.filter((c) => c.method !== "GET"), text: (t) => row(t).textContent };
}
const saved = (over) => Object.assign({ program_key: "TEST COLLEGE|1", college: "TEST COLLEGE", category: "esl", primary_cip: "32.0109", secondary_cip: null,
  coci_cip: "32.0109", note: null, confirmed_by: "ashley@example.org", confirmed_at: "2026-12-20T18:00:00.123456+00:00" }, over);
const echo = (url, init) => ({ status: 201, body: [Object.assign(saved(), JSON.parse(init.body), { confirmed_by: "reviewer@example.org" })] });

(async () => {
  // ── what the record points to ──
  let p = await open({ signedIn: true, onWrite: echo });
  check("each noncredit program carries the picker, and the credit program does not",
    p.d.querySelectorAll(".cipx-prog-item .ncc").length === 6 && !p.row("Horticulture").querySelector(".ncc"));
  check("a code in one category proposes it and says why", /English as a Second Language\s*proposed/.test(p.text("Beginning English")) && /Your CIP 32\.0109 is English/.test(p.text("Beginning English")));
  check("a code in two categories names both and settles neither",
    /Health and Safety or Parenting/.test(p.text("Healthy Living")) && /needs a choice/.test(p.text("Healthy Living")) && !p.f("Healthy Living", "one"));
  check("a noncredit code off the state list gets no category", /does not place in a category/.test(p.text("Foundations")) && /needs a choice/.test(p.text("Foundations")));
  check("a credit code points to Short-Term Vocational with that code second",
    /Short-Term Vocational\s*proposed/.test(p.text("Landscape Helper")) && /proposed · CIP 32\.0111 with second code 01\.0605 · COCI has 01\.0605/.test(p.text("Landscape Helper")));
  check("a credit code has no one-click Confirm; a listed noncredit code has one", !p.f("Landscape Helper", "one") && !!p.f("Beginning English", "one"));
  check("the placeholder 99.9999 points to nothing", /nothing points to a category/.test(p.text("Porter")));
  const by = {}; xw.rows.forEach((r) => { by[r.code] = r; });
  const pops = Object.keys(by).map((c) => p.w.CPL_NC_CIP._propose(c, by)).filter((x) => /substantial_disabilities|older_adults/.test(x.category || (x.among || []).join()));
  check("no code in the whole catalog ever proposes a population category", pops.length === 0);
  check("a proposal is never stored: opening the list writes nothing", p.writes().length === 0);

  // ── the TOP flag gives way on noncredit rows only ──
  check("a noncredit code off its TOP's list is no longer told to change to a TOP code", !/needs revision/.test(p.text("Second English")) && !p.row("Second English").querySelector(".cipx-prog-optbtn"));
  check("a credit program keeps its flag and its option list", /needs revision/.test(p.text("Horticulture")) && !!p.row("Horticulture").querySelector(".cipx-prog-optbtn"));
  check("the summary counts the noncredit programs", /6 are noncredit, 0 with a confirmed category/.test(p.d.querySelector(".cipx-prog-summary").textContent));
  check("CTE is not stated on any unconfirmed program", !/so this program is/.test(p.d.querySelector(".cipx-prog-list").textContent));
  check("the page says nothing here reaches COCI", /Nothing here reaches COCI/.test(p.d.querySelector(".ncc-intro").textContent));

  // ── one-click confirm ──
  p.f("Beginning English", "one").click(); await settle();
  let w1 = p.writes();
  check("Confirm sends one row, keyed by college and control number", w1.length === 1 && w1[0].method === "POST" && w1[0].body.program_key === "TEST COLLEGE|1" &&
    w1[0].body.category === "esl" && w1[0].body.primary_cip === "32.0109" && w1[0].body.secondary_cip === null && w1[0].body.coci_cip === "32.0109");
  check("the row then reads confirmed, by whom", /English as a Second Language\s*confirmed/.test(p.text("Beginning English")) && /Confirmed by reviewer@example\.org/.test(p.text("Beginning English")));
  check("the count above the list moves with it", /6 are noncredit, 1 with a confirmed category/.test(p.d.querySelector(".cipx-prog-summary").textContent));

  // ── choosing ──
  p.f("Healthy Living", "toggle").click();
  const opts = Array.from(p.f("Healthy Living", "category").options).map((o) => o.value).filter(Boolean);
  check("all ten categories can be chosen", opts.length === 10 && cats.categories.every((c) => opts.includes(c.id)));
  check("nothing is chosen for the person on a shared code, and Confirm waits", p.f("Healthy Living", "category").value === "" && p.f("Healthy Living", "go").disabled);
  p.pick("Healthy Living", "category", "parenting");
  check("the code the program holds stays chosen where the category allows it", p.f("Healthy Living", "primary").value === "34.0103" && !p.f("Healthy Living", "go").disabled);
  p.pick("Healthy Living", "category", "basic_skills");
  check("a code the new category does not allow is cleared, and Confirm waits for one", p.f("Healthy Living", "primary").value === "" && p.f("Healthy Living", "go").disabled);
  p.pick("Healthy Living", "category", "older_adults");
  check("a population category offers every noncredit code", p.f("Healthy Living", "primary").options.length > 30);
  p.f("Porter", "toggle").click();
  p.pick("Porter", "category", "short_term_vocational");
  check("Short-Term Vocational waits for its second code", p.f("Porter", "go").disabled);
  p.f("Landscape Helper", "toggle").click();
  const second = Array.from(p.f("Landscape Helper", "secondary").options).map((o) => o.value).filter(Boolean);
  check("the second code is chosen from credit codes, with the one the program holds among them",
    p.f("Landscape Helper", "secondary").value === "01.0605" && second.includes("01.0601") && !second.includes("32.0111"));
  check("the way out when a code is missing is on the form", /top2cip@cccco\.edu/.test(p.text("Landscape Helper")));
  p.f("Landscape Helper", "go").click(); await settle();
  const w2 = p.writes()[1];
  check("a Short-Term Vocational save carries both codes", w2 && w2.body.primary_cip === "32.0111" && w2.body.secondary_cip === "01.0605");
  check("CTE is stated once it is confirmed", /Its second code (is|can be)/.test(p.text("Landscape Helper")));

  // ── a confirmed row, changed ──
  p = await open({ signedIn: true, rows: [saved()], onWrite: (u, i) => ({ status: 200, body: [Object.assign(saved(), JSON.parse(i.body))] }) });
  check("a saved row is read back as confirmed", /Confirmed by ashley@example\.org, Dec 20, 2026/.test(p.text("Beginning English")));
  p.f("Beginning English", "toggle").click();
  p.pick("Beginning English", "category", "workforce_preparation");
  p.f("Beginning English", "go").click(); await settle();
  const ch = p.writes()[0];
  check("a change names the save it read, so it cannot land on a newer one", ch.method === "PATCH" && ch.url.includes("program_key=eq.TEST%20COLLEGE%7C1") && ch.url.includes("confirmed_at=eq.2026-12-20T18%3A00%3A00.123456%2B00%3A00"));

  // ── someone else first ──
  const other = saved({ category: "workforce_preparation", primary_cip: "32.0107", confirmed_by: "malone@example.org" });
  p = await open({ signedIn: true, after: [other], onWrite: () => ({ status: 409, body: {} }) });
  p.f("Beginning English", "one").click(); await settle();
  check("a program someone else just confirmed shows their choice and says so", /Workforce Preparation\s*confirmed/.test(p.text("Beginning English")) && /Someone else saved this program first/.test(p.text("Beginning English")));
  p = await open({ signedIn: true, rows: [saved()], after: [other], onWrite: () => ({ status: 200, body: [] }) });
  p.f("Beginning English", "toggle").click(); p.f("Beginning English", "go").click(); await settle();
  check("a change that lands on nothing is reported, never shown as saved", /Someone else saved/.test(p.text("Beginning English")) && !/Saved\./.test(p.text("Beginning English")));
  p = await open({ signedIn: true, onWrite: () => ({ status: 403, body: {} }) });
  p.f("Beginning English", "one").click(); await settle();
  check("a refused save says it did not save and stays a proposal", /It did not save/.test(p.text("Beginning English")) && /proposed/.test(p.text("Beginning English")));

  // ── who can save ──
  p = await open({});
  check("signed out: proposals show, nothing is read or saved", /proposed/.test(p.text("Beginning English")) && !p.d.querySelector('[data-f="one"]') && !p.calls.some((c) => /decisions/.test(c.url)));
  check("signed out: no count of confirmed programs is claimed", /6 are noncredit\./.test(p.d.querySelector(".cipx-prog-summary").textContent));
  p = await open({ phrase: true, rows: [saved()] });
  check("the team phrase reads and cannot save", /Confirmed by ashley/.test(p.text("Beginning English")) && !p.d.querySelector('[data-f="one"]') && p.calls.some((c) => c.headers["x-team-pass"] === "words"));
  p.f("Healthy Living", "toggle").click(); p.pick("Healthy Living", "category", "parenting");
  check("the team phrase has no Confirm on the form either", !p.f("Healthy Living", "go") && /Sign in/.test(p.text("Healthy Living")));
  p = await open({ signedIn: true, readStatus: 500 });
  check("a failed read is said, blocks saving, and is asked once", /did not load/.test(p.d.querySelector(".ncc-intro").textContent) && !p.d.querySelector('[data-f="one"]') &&
    p.calls.filter((c) => /decisions/.test(c.url)).length === 1 && /6 are noncredit\./.test(p.d.querySelector(".cipx-prog-summary").textContent));
  p = await open({ signedIn: true, readStatus: 404 });
  p.f("Healthy Living", "toggle").click(); p.pick("Healthy Living", "category", "parenting");
  check("before the table exists the page says saving is not on", /Saving is not turned on yet/.test(p.text("Healthy Living")));

  // ── the filter ──
  p = await open({ signedIn: true, rows: [saved()], onWrite: echo });
  const tog = Array.from(p.d.querySelectorAll(".cipx-prog-flagtog")).find((x) => /Noncredit without/.test(x.textContent));
  tog.querySelector("input").checked = true; tog.querySelector("input").dispatchEvent(new p.w.Event("change"));
  check("the filter shows only noncredit programs nobody has confirmed", /\(5\)/.test(tog.textContent) && p.d.querySelectorAll(".cipx-prog-item").length === 5 && !p.row("Beginning English") && !p.row("Horticulture"));

  // ── a flagged row's small CIP label, on the row's tint, in every palette the tab has ──
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const token = (tab.match(/\.cipx-prog-item-flag \.cipx-prog-ciplbl\{color:var\((--[\w-]+)\)/) || [])[1];
  const pairs = [...tab.matchAll(new RegExp(token + ":(#[0-9a-f]{6})[\\s\\S]*?--cipx-bad-bg:(#[0-9a-f]{6})", "g"))].map((m) => [lum(m[1]), lum(m[2])]).map(([x, y]) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05));
  check("a flagged row's CIP label reads at 4.5 to 1 or better, in light and dark", !!token && pairs.length >= 2 && pairs.every((r) => r >= 4.5));

  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0]));
  console.log(`\n${results.length - bad.length}/${results.length} passed`);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
