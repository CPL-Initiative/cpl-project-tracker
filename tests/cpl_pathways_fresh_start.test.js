// Going back to the general view of CPL Pathways is a fresh start (Sam, 2026-12-31: "test the pathways to make sure when
// someone goes back to a a previous level (from a specific college or program to the general pathways view) it resets the
// filters to give the fresh start"). Each road back is walked from each kind of page: nothing of the page left behind stands
// in the header, in a filter or in what Sierra is told.
const V = require("./cpl_pathways_views_page.js");
const { txt, course, all, earns, record } = V;
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const NORCO = "Norco College", CERT = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units";
const WELD = { "WEL 10": { title: "Welding One", ids: [], here: earns("OSHA 30", "x-osha") }, "ENG 1": { title: "Writing" } };
const RECORDS = {}, put = (r) => { RECORDS[r.college + "|" + r.control_number] = r; };
put(record(NORCO, "50003", "Ironworking Fundamentals", CERT, [all("Required", [course("WEL 10", 3), course("ENG 1", 3)])], WELD, { total: 6, up: 3 }));
const CLASSES = { regions: ["Inland Empire/Desert"], colleges: { [NORCO]: 0 }, schools: [["Zanja Adult School", 0, 1], [NORCO, 0, 0]],
  classes: { "OSHA 30": [[0, "Construction Safety"], [1, "OSHA 30 Class"]] } };
const PAGES = {
  "a school": "#cpl-pathways/schools/Zanja%20Adult%20School",
  "a credential": "#cpl-pathways/credential/OSHA%2030",
  "a college": "#cpl-pathways/college/Norco%20College",
  "a program": "#cpl-pathways/college/Norco%20College/record/50003/public",
  "a partner's path": "#cpl-pathways/partner/cal-jac",
  "the requests": "#cpl-pathways/requests",
  "a search": "#cpl-pathways/search/welding",
  "a college's search": "#cpl-pathways/college/Norco%20College/search/welding",
};
(async () => {
  async function open(hash) {
    const p = await V.open({ hash, records: RECORDS, classes: CLASSES }), asks = [];
    p.w.CPL_SIERRA_BAR = { setChip() {}, ask: (q, from, page) => asks.push([q, from, page]), isOpen: () => false, close() {} };
    return Object.assign(p, { asks });
  }
  const crumb = (p) => [...p.root.querySelectorAll(".cplpf-trail button, .cplpf-trail a")];
  const held = (p) => [...p.root.querySelectorAll("select, input")].filter((x) => x.tagName === "SELECT" ? x.selectedIndex > 0 && !/student|college|partner/i.test(x.id + x.name) : x.type !== "checkbox" && x.value).map((x) => (x.id || x.name || x.className) + "=" + x.value);
  const ROADS = {
    "the trail": async (p) => { const c = crumb(p).filter((x) => txt(x) === "CPL Pathways")[0]; if (!c) return false; c.click(); await p.settle(); },
    "the side menu": async (p) => { await p.menu(); },
    "another tab, then the side menu": async (p) => { await p.leave("today"); await p.menu(); },
  };
  for (const [kind, hash] of Object.entries(PAGES)) for (const [road, go] of Object.entries(ROADS)) {
    const p = await open(hash), was = p.title(), took = await go(p);
    if (took === false) { check(kind + ", by " + road, false, ["no such word", crumb(p).map(txt)]); p.w.close(); continue; }
    check(kind + ", by " + road, /^#cpl-pathways\/?$/.test(p.at()) && !!p.root.querySelector(".cplpf-front") && !held(p).length, [was, p.at(), p.title(), held(p)]);
    p.w.close();
  }
  // The front page's own fields: a college picked and words typed there are gone on every road back, the browser's Back too.
  ROADS["the browser's Back"] = async (p) => { await p.back(); };
  for (const [road, go] of Object.entries(ROADS)) {
    const p = await open("#cpl-pathways"), row = () => p.root.querySelector(".cplpf-row");
    await p.choose(row().querySelector("select"), NORCO); await p.type(row().querySelector("input"), "welding"); await p.press("Search");
    const was = p.at(); await go(p);
    check("⭐ the front page's own college and words, by " + road, was !== "#cpl-pathways" && /^#cpl-pathways\/?$/.test(p.at()) && row().querySelector("select").value === "" && row().querySelector("input").value === "", [was, p.at(), held(p)]);
    p.w.close();
  }
  // A list's own filters, set by hand on the whole state: Find, a column's box, a press on a column's name. The list opened
  // again after the general view holds none of them, and shows every row.
  const LISTS = { programs: "cplpwl", credentials: "cplpwc", colleges: "cplpwk" };
  for (const [list, id] of Object.entries(LISTS)) for (const [road, go] of Object.entries(ROADS)) {
    const p = await open("#cpl-pathways"), box = (n) => p.root.querySelector("#" + id + "-" + n), rows = () => p.root.querySelectorAll("#cplpw-list tbody tr").length;
    const to = async () => { p.w.location.hash = "#cpl-pathways/" + list; await new Promise((r) => setTimeout(r, 20)); await p.settle(); };
    await to();
    const all = rows();
    await p.type(box("find"), "zzz"); await p.type(box("cf-0"), "zzz");
    const cut = rows(); await go(p); const front = p.at(); await to();
    check("⭐ the list of " + list + " filtered by hand, by " + road, all > 1 && cut < all && /^#cpl-pathways\/?$/.test(front) && box("find").value === "" && box("cf-0").value === "" && rows() === all, [all, cut, front, box("find") && box("find").value, box("cf-0") && box("cf-0").value, rows()]);
    p.w.close();
  }
  const bad = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "ok   " : "FAIL ") + x[0] + (x[1] ? "" : "  " + JSON.stringify(x[2] === undefined ? "" : x[2]).slice(0, 260))));
  console.log((results.length - bad.length) + "/" + results.length + " passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
