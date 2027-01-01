/* Learning partner offerings (CAEP), #commons/lists/offerings (S861). Guards: the online catalog listings start hidden
   with a filter that shows them (Sam, 2026-12-21); every record is in the list; the tab writes nothing; and the public
   file carries no email, phone number or web address. A program's description loads when a row is opened, with no staff
   contact in it (Sam, 2026-12-22). */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.join(__dirname, "..");
const LISTS = fs.readFileSync("credential_key.js", "utf8") + "\n" + fs.readFileSync(path.join(ROOT, "commons_canonical_lists.js"), "utf8");
const RAW = fs.readFileSync(path.join(ROOT, "kb/caep_offerings.json"), "utf8");
const DATA = JSON.parse(RAW);
const TEXT_RAW = fs.readFileSync(path.join(ROOT, "kb/caep_descriptions.json"), "utf8");
const TEXT = JSON.parse(TEXT_RAW);
let failed = 0;
function check(name, ok) { console.log((ok ? "PASS " : "FAIL ") + name); if (!ok) failed++; }
const F = DATA.fields, T = DATA.tables;
const get = (row, f) => (T[f] ? T[f][row[F.indexOf(f)]] : row[F.indexOf(f)]);

check("(file) every record is in it, each id once",
  DATA.rows.length === DATA.count && new Set(DATA.rows.map((r) => get(r, "id"))).size === DATA.count);
const ids = new Set(DATA.rows.map((r) => get(r, "id")));
check("(descriptions) each belongs to a record in the list, and points at a text",
  Object.keys(TEXT.of).length === TEXT.count && Object.entries(TEXT.of).every(([k, i]) => ids.has(k) && !!TEXT.texts[i]));
// An office inbox would be welcome; the 2026-11-23 export has none. A new one has to pass the build's OFFICE words.
check("(descriptions) no email or phone number",
  !TEXT.texts.some((t) => /[\w.+-]+@[\w.-]+|\(?\b\d{3}\)?[-. ]+\d{3}[-. ]\d{4}\b/.test(t)));
check("(descriptions) no named instructor, coordinator or contact",
  !TEXT.texts.some((t) => /\b(?:[Ii]nstructor|[Cc]oordinator:|[Cc]ontact|[Jj]ob [Cc]oach|email to)\s+[A-Z][a-z]+ [A-Z][a-z]+\b/.test(t.replace(/Contact Lens [A-Z]\w+/g, ""))));
check("(file) no description field is copied", !F.some((f) => /desc|email|phone|contact/i.test(f)));
check("(file) no email, phone number or web address",
  !DATA.rows.some((r) => F.slice(1).some((f) => /@|https?:|www\.|\(?\b\d{3}\)?[-. ]+\d{3}[-. ]\d{4}\b/.test(JSON.stringify(get(r, f))))));
check("(file) a match has a confidence, and no match has none",
  DATA.rows.every((r) => (get(r, "credentials").length > 0) === (get(r, "match_confidence") > 0)));

function mount(hash, textFails, catalog) {
  const dom = new JSDOM("<!doctype html><html><head></head><body><div id=\"commons-root\"></div></body></html>",
    { url: "https://cpl-initiative.github.io/cpl-project-tracker/index.html" + hash, runScripts: "dangerously" });
  const w = dom.window, calls = [], asked = [];
  w.localStorage.setItem("cpl_team_pass", "correct-horse");
  w.fetch = function (url, init) {
    calls.push((init && init.method) || "GET");
    const text = /kb\/caep_descriptions\.json$/.test(String(url));
    if (text) asked.push(1);
    const cat = !!catalog && /it_ai_credential_catalog\.json$/.test(String(url));
    const ok = text ? !textFails : cat || /kb\/caep_offerings\.json$/.test(String(url)), body = text ? TEXT_RAW : cat ? JSON.stringify({ credentials: catalog }) : RAW;
    return Promise.resolve({ ok: ok, status: ok ? 200 : 404, headers: { get: () => null },
      text: () => Promise.resolve(ok ? body : ""), json: () => (ok ? Promise.resolve(JSON.parse(body)) : Promise.reject(new Error("404"))) });
  };
  ["cpl_team_phrase.js"].forEach((f) => { if (fs.existsSync(path.join(ROOT, f))) { const s = w.document.createElement("script"); s.textContent = fs.readFileSync(path.join(ROOT, f), "utf8"); w.document.body.appendChild(s); } });
  const s = w.document.createElement("script"); s.textContent = LISTS; w.document.body.appendChild(s);
  return { w, d: w.document, calls, asked };
}
const settle = async () => { for (let i = 0; i < 25; i++) await new Promise((r) => setTimeout(r, 0)); };
const n = (x) => x.toLocaleString("en-US");

(async function () {
  const online = DATA.rows.filter((r) => get(r, "taught_by") === "national_online_catalog").length;
  const matched = DATA.rows.filter((r) => get(r, "credentials").length).length;
  const v = mount("#commons/lists/offerings");
  await v.w.CPL_CANONICAL_LISTS.boot(v.d.getElementById("commons-root"), "offerings");
  await settle();
  const note = () => v.d.querySelector(".ccol-note").textContent;
  const press = (re) => Array.from(v.d.querySelectorAll(".ccol-tools button")).find((b) => re.test(b.textContent));
  check("(hidden) the online catalog listings start hidden", online > 0 && note().includes("of " + n(DATA.count - online) + " loaded") && note().includes(n(DATA.count)));
  check("(hidden) their filter names how many there are", !!press(new RegExp("^Online catalogs \\(" + n(online) + "\\)$")));
  press(/^Online catalogs/).click();
  check("(filter) pressing it shows them", note().includes("of " + n(online) + " loaded") && /National online catalog/.test(v.d.querySelector("tbody").textContent));
  check("(address) the filter is in the address", v.w.CPL_CANONICAL_LISTS.address() === "commons/lists/offerings/national_online_catalog");
  press(/^Credential matched/).click();
  check("(filter) Credential matched shows each one", note().includes("of " + n(matched) + " loaded"));
  const heads = Array.from(v.d.querySelectorAll(".ccol-table thead th")).map((x) => x.textContent.trim());
  check("(columns) program, how sure, who teaches it and the credential", heads.length === 4 && /Confidence/.test(heads[1]) && /Taught by/.test(heads[2]) && /Credential/.test(heads[3]));
  check("(columns) the body rows match the header", v.d.querySelector("tbody tr").children.length === 4);
  const sure = () => Array.from(v.d.querySelectorAll("tbody tr")).map((t) => +(/(\d+) of 100/.exec(t.children[1].textContent + t.children[1].innerHTML) || [0, 0])[1]);
  v.d.querySelectorAll(".ccol-table thead th")[1].querySelector("button").click();
  check("(sort) How sure puts the surest first", sure()[0] === Math.max.apply(null, DATA.rows.map((r) => get(r, "match_confidence"))));
  check("(read only) no Curate, no Proposed title, no curation status",
    !v.d.querySelector(".ccol-curate") && !/Proposed title|Not curated/.test(v.d.querySelector("#ccol-panel .ccol-split").textContent));
  check("(read only) nothing was written", v.calls.every((m) => m === "GET"));
  const side = (m) => m.d.querySelector(".ccol-side").textContent.replace(/\s+/g, " ");
  const o = mount("#commons/lists/offerings");
  await o.w.CPL_CANONICAL_LISTS.boot(o.d.getElementById("commons-root"), "offerings");
  await settle();
  // The Record line at the foot of the panel says which record is open; the description has to be that record's.
  const openId = () => Array.from(ids).find((id) => side(o).includes("Record" + id + "About this list"));
  const own = () => { const id = openId(); return !!id && TEXT.of[id] != null && side(o).includes(TEXT.texts[TEXT.of[id]].replace(/\s+/g, " ").slice(0, 120)); };
  const btns = () => Array.from(o.d.querySelectorAll(".ccol-item-btn"));
  btns()[0].click(); await settle();
  const one = openId(), oneOk = own();
  btns()[1].click(); await settle();
  check("(descriptions) each opened row shows its own, and the file is read once",
    oneOk && own() && openId() !== one && o.asked.length === 1);
  const bad = mount("#commons/lists/offerings", true);
  await bad.w.CPL_CANONICAL_LISTS.boot(bad.d.getElementById("commons-root"), "offerings");
  await settle();
  check("(descriptions) a failed read says so, and the list still stands",
    /descriptions could not be read/.test(side(bad)) && bad.d.querySelectorAll("tbody tr").length > 0);
  const a = mount("#commons/lists/offerings/rop");
  await a.w.CPL_CANONICAL_LISTS.boot(a.d.getElementById("commons-root"), "offerings/rop");
  await settle();
  check("(address) a filter's address opens on it", Array.from(a.d.querySelectorAll(".ccol-table tbody tr")).every((t) => /ROP/.test(t.children[2].textContent)) && a.d.querySelectorAll(".ccol-table tbody tr").length > 0);
  /* Inside Credentials (Sam, 2026-12-24): each credential a partner teaches is there, with its programs. */
  const shownRows = DATA.rows.filter((r) => get(r, "taught_by") !== "national_online_catalog");
  const names = new Set([].concat(...shownRows.map((r) => get(r, "credentials"))));
  const top = "Certified Nursing Assistant (CNA)", ofTop = shownRows.filter((r) => get(r, "credentials").includes(top)).length;
  const c = mount("#commons/lists/credentials/taught", false, [{ id: "C1", name: "CompTIA Security+", issuer: "CompTIA" },
    { id: "C2", name: "CompTIA Network+", issuer: "CompTIA" }, { id: "C3", name: "CompTIA Network+", issuer: "Another" }, { id: "C4", name: "Not taught", issuer: "X" }]);
  await c.w.CPL_CANONICAL_LISTS.boot(c.d.getElementById("commons-root"), "credentials/taught");
  await settle();
  const button = (re, at) => Array.from(c.d.querySelectorAll((at || "#ccol-panel") + " button")).find((b) => re.test(b.textContent));
  check("(credentials) each credential a partner teaches is in the list, once", c.d.querySelector(".ccol-note").textContent.includes("of " + n(names.size) + " loaded"));
  check("(credentials) a name exactly one catalog row holds joins that row; two rows with it get no guess",
    button(/^All \(/).textContent === "All (" + n(names.size + 3) + ")");
  const row = () => Array.from(c.d.querySelectorAll(".ccol-table tbody tr")).find((t) => t.textContent.includes(top));
  check("(credentials) a row says how many programs", row().textContent.includes(n(ofTop) + " programs"));
  row().querySelector(".ccol-item-btn").click(); await settle();
  const li = () => c.d.querySelectorAll(".ccol-taught li").length;
  check("(credentials) its details list the first eight", li() === 8);
  button(new RegExp("^Show all " + n(ofTop) + "$")).click();
  check("(credentials) and then every one", li() === ofTop);
  const one8 = c.d.querySelector(".ccol-taught button"), name8 = one8.textContent;
  one8.click(); await settle();
  check("(credentials) a program opens in the learning partner view", c.w.CPL_CANONICAL_LISTS.address().startsWith("commons/lists/offerings")
    && c.d.querySelector(".ccol-side-h").textContent.trim().toLowerCase() === name8.trim().toLowerCase() && !!button(/Certified Nursing Assistant \(CNA\)/, ".ccol-side"));
  button(/Certified Nursing Assistant \(CNA\)/, ".ccol-side").click(); await settle();
  check("(credentials) and its credential leads back", c.w.CPL_CANONICAL_LISTS.address().startsWith("commons/lists/credentials") && c.d.querySelector(".ccol-side-h").textContent.includes(top) && li() === 8);
  const l = mount("#commons/lists/offerings/rop");
  l.w.localStorage.removeItem("cpl_team_pass");
  await l.w.CPL_CANONICAL_LISTS.boot(l.d.getElementById("commons-root"), "offerings/rop");
  const gated = !l.d.querySelector(".ccol-table");
  const unlock = async () => { l.w.localStorage.setItem("cpl_team_pass", "correct-horse"); l.w.dispatchEvent(new l.w.Event("cpl-team-pass-unlocked")); await settle(); };
  await unlock();
  const held = l.w.CPL_CANONICAL_LISTS.address() === "commons/lists/offerings/rop" && /ROP/.test(l.d.querySelector(".ccol-table tbody tr").children[2].textContent);
  await unlock();
  check("(address) a filter opened before signing in is still on after it", gated && held && l.w.CPL_CANONICAL_LISTS.address() === "commons/lists/offerings/rop");
  console.log(failed + " failed");
  process.exit(failed ? 1 : 0);
})();
