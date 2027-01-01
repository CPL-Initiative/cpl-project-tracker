/* The Agency Issuers list of College Collections, as the page shows it (S881; the builder is held by tests/agency_issuers_build_test.py).
   WHAT THIS GUARDS, over the committed list:
     (S) an issuer reads In MAP or Not in MAP. Whether credit is given belongs to the exhibit, so no row, filter or key number of this list
         says "not yet articulated" or "no credit";
     (N) each count on the page equals the rows its button shows, and the rows the file holds with that status;
     (A) the address of the filter that came out opens the whole list, not an empty one;
     (C) the day in the caption comes from the data, so it moves when the list is rebuilt;
     (W) a credential whose source names a parent organization alone is told once, with its count, and nothing is said when none waits;
     (P) a credential's side panel names its issuer's parent organization, and only where it has one;
     (T) the training agencies keep their own line about credit. */
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [], check = (name, ok, seen) => results.push([name, !!ok, seen]);
const FILE = "kb/status/canonical_lists_registry.json", REG = JSON.parse(read(FILE)), ROWS = REG.agency_issuers.R;
const CREDIT = /not yet articulated|no credit/i, text = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim();
const ADDRESSES = require("../commons_addresses.js");

const CATALOG = "kb/it_ai_credential_catalog.json";
function mount(registry, catalog) {
  const w = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists", runScripts: "dangerously" }).window;
  const store = { cpl_team_pass: "phrase" };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { store[k] = null; } }, configurable: true });
  w.fetch = (url) => {
    const p = String(url).replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0];
    const t = p === FILE && registry ? JSON.stringify(registry) : p === CATALOG && catalog ? JSON.stringify({ credentials: catalog }) : !/supabase/.test(url) && fs.existsSync(path.join(ROOT, p)) ? read(p) : null;
    return Promise.resolve({ ok: t != null, status: t == null ? 404 : 200, headers: { get: () => null }, text: () => Promise.resolve(t || ""),
      json: () => (t == null ? Promise.reject(new Error("404")) : Promise.resolve().then(() => JSON.parse(t))) });
  };
  ["credential_key.js", "commons_canonical_lists.js"].forEach((f) => { const s = w.document.createElement("script"); s.textContent = read(f); w.document.body.appendChild(s); });
  const $ = (q) => w.document.querySelector(q), $$ = (q) => Array.from(w.document.querySelectorAll(q)), L = w.CPL_CANONICAL_LISTS;
  const shown = () => { const m = /Showing [\d,]+ of ([\d,]+) loaded/.exec(text($("#commons-root .ccol-note"))); return m ? Number(m[1].replace(/,/g, "")) : null; };
  const wait = async () => { for (let i = 0; i < 400 && (shown() == null || i < 20); i++) await new Promise((r) => setTimeout(r, 5)); };
  const go = async (address) => { const tail = address.replace("#commons/lists/", ""); w.location.hash = "#commons/lists/" + tail; await L.boot($("#commons-root"), tail); await wait(); };
  const button = (words) => $$("#ccol-panel .ccol-tools button").find((b) => text(b).indexOf(words + " (") === 0);
  const count = (words) => { const m = /\(([\d,]+)\)$/.exec(text(button(words))); return m ? Number(m[1].replace(/,/g, "")) : null; };
  const press = async (words) => { button(words).click(); await wait(); };
  return { $, $$, L, shown, wait, go, button, count, press };
}

(async function () {
  const states = {};
  ROWS.forEach((r) => { states[r[1]] = (states[r[1]] || 0) + 1; });
  check("(S) every row of the file reads In MAP or Not in MAP", ROWS.length > 1000 && Object.keys(states).sort().join("|") === "In MAP|Not in MAP", states);
  check("(S) no heading of the file speaks of credit", REG.agency_issuers.L.length > 5 && !REG.agency_issuers.L.some((h) => /credit/i.test(h)), REG.agency_issuers.L);

  const m = mount();
  await m.go("agency_issuers");
  const tools = m.$$("#ccol-panel .ccol-tools").map(text).join(" | ");
  check("(S) no filter of the list speaks of credit", /Not in MAP/.test(tools) && !/credit/i.test(tools), tools);
  const keys = m.L.KEYS.agency_issuers.map((k) => [k.w, k.o, k.href].join(" "));
  check("(S) no key number of the list speaks of credit", keys.length >= 1 && !keys.some((k) => /credit/i.test(k)), keys);
  for (const [want, words] of [["In MAP", "Curated"], ["Not in MAP", "Not curated"]]) {
    await m.press(words);
    check("(N) " + words + " shows the rows it counts, which are the file's rows that read " + want, m.count(words) === states[want] && m.shown() === states[want], [m.count(words), m.shown(), states[want]]);
    m.$("#ccol-panel .ccol-table tbody tr button").click(); await m.wait();
    const side = m.$$("aside").map(text).join(" ");
    check("(S) an issuer " + want + " says so in its side panel, and nothing of credit", side.indexOf("Detail" + want) > 0 && !CREDIT.test(side), side.slice(0, 300));
  }
  await m.press("All");
  check("(N) All shows every row of the file", m.count("All") === ROWS.length && m.shown() === ROWS.length, [m.count("All"), m.shown(), ROWS.length]);
  await m.press("Not in MAP");
  check("(N) the filter Not in MAP shows the rows it counts", m.count("Not in MAP") === states["Not in MAP"] && m.shown() === states["Not in MAP"], [m.count("Not in MAP"), m.shown(), states["Not in MAP"]]);

  const old = "#commons/lists/agency_issuers/nocredit", home = ADDRESSES.lands(old), again = mount();
  check("(A) the address of the filter that came out lands on the list", home === "#commons/lists/agency_issuers", home);
  await again.go(home || old);
  check("(A) and the list opens whole", again.shown() === ROWS.length, again.shown());
  await again.go("#commons/lists/agency_issuers/notinmap");
  const known = again.L.opened().filter;
  await again.go(old);
  check("(S) the page knows no filter on credit for this list, shown or hidden", known === "notinmap" && again.L.opened().filter === "", [known, again.L.opened()]);

  const caption = async (asOf) => { const x = mount(Object.assign({}, REG, { agency_issuers: Object.assign({}, REG.agency_issuers, { as_of: asOf, waiting: {} }) })); await x.go("agency_issuers"); return text(x.$("#ccol-panel .ccol-cap")); };
  const may = await caption("2027-05-06T05:00:00+00:00"), none = await caption("");
  check("(C) the caption's day is the data's, in Pacific time", may === "As of May 5, 2027. Schools and districts are left out.", may);
  check("(C) a list with no day shows none", none === "Schools and districts are left out.", none);

  const told = async (waiting) => { const x = mount(Object.assign({}, REG, { agency_issuers: Object.assign({}, REG.agency_issuers, { as_of: "", waiting }) })); await x.go("agency_issuers"); return [text(x.$("#ccol-panel .ccol-cap")), x]; };
  const HEAD = "Schools and districts are left out.";
  const [one, first] = await told({ "Department of Licenses": 1 }), [more] = await told({ "Department of Licenses": 1234 });
  check("(W) one credential waiting is told in the caption", one === HEAD + " 1 credential of the Department of Licenses has no issuer yet.", one);
  check("(W) and several, with their count", more === HEAD + " 1,234 credentials of the Department of Licenses have no issuer yet.", more);
  for (const [what, waiting] of [["an empty count", {}], ["a count of zero", { "Department of Licenses": 0 }], ["a file with no count", undefined]]) {
    const [said] = await told(waiting);
    check("(W) " + what + " says nothing", said === HEAD, said);
  }
  await first.go("training_agencies");
  check("(W) the words stay with their own list", !/no issuer yet/.test(text(first.$("#ccol-panel .ccol-cap"))), text(first.$("#ccol-panel .ccol-cap")));

  const cred = (id, name, issuer, more) => Object.assign({ id, name, issuer, map_status: "not in MAP", kind: "license", domain: "Healthcare" }, more);
  const child = cred("ITC0001", "Barber", "Board of Barbers", { parent_organization: "Department of Licenses" }), alone = cred("ITC0002", "Barber Instructor", "Barbers Guild");
  const panel = async (c) => {
    const two = mount(null, [child, alone]);
    await two.go("credentials");
    const b = two.$$("#ccol-panel .ccol-table tbody tr button").find((x) => text(x) === c.name);
    if (!b) return "no row for " + c.name;
    b.click(); await two.wait();
    return two.$$("aside").map(text).join(" ");
  };
  const ofChild = await panel(child), ofAlone = await panel(alone);
  check("(P) a credential names its issuer and the parent organization", ofChild.indexOf("Issuer" + child.issuer) > 0 && ofChild.indexOf("Parent organization" + child.parent_organization) > 0, ofChild.slice(0, 500));
  check("(P) one whose issuer has none shows no such line", ofAlone.indexOf("Issuer" + alone.issuer) > 0 && !/Parent organization/.test(ofAlone), ofAlone.slice(0, 500));

  await m.go("training_agencies");
  check("(T) the training agencies keep their filter and their key number on credit", !!m.button("No credit yet") && m.L.KEYS.training_agencies.some((k) => /no credit yet/.test(k.w)), m.$$("#ccol-panel .ccol-tools").map(text));

  let bad = 0;
  results.forEach((r) => { if (!r[1]) bad++; console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] ? "" : " :: " + JSON.stringify(r[2]))); });
  console.log("agency_issuers_page.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
