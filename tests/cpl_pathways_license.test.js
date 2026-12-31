// A license or certification said by name opens its own page (Sam, 2026-12-31: "i have a dental assisting license and want to
// move ahead in my career" had opened a course of nearly that title, Dental Assisting Orientation).
const { open, txt } = require("./cpl_pathways_views_page.js");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const CREDENTIALS = {
  colleges: [["Cerritos College", "Cerritos"], ["Norco College", "Norco"]], sectors: { "46": "Construction Trades", "51": "Health Professions" },
  credentials: [
    { t: "OSHA 30 Card", i: "OSHA", s: "46", p: 1, sw: [], a: [[0, 1, "WELD 10"], [1, 1, ""]], c: [], m: [["MAPICI-O30-1-001", 0, ""]] },
    { t: "Dental Assisting Orientation", i: "California Community Colleges", s: "51", p: 1, a: [[1, 1, "DEN 10"]], c: [], m: [["CPLCBE-DAO-1-001", 1, ""]] },
    { t: "Emergency Medical Technician (EMT)", i: "NREMT", s: "51", p: 6, a: [[0, 6, "EMT 1"], [1, 6, "EMS 50"]], c: [], m: [["MAPICI-EMT-1-001", 0, ""]] },
  ] };
const program = (school, name, cip) => [school, name, "Los Angeles", "Los Angeles", "", "", "", "", "", cip, "", "", "", "", "", "ae"];
const fam = (id, name, cip) => ({ id, name, builders: [], catalog: [], progs: [program("Downey Adult School", name, cip)] });
const CORE = { fams: [fam("dental-assistant-rda", "Dental assistant (RDA)", "51.0601"), fam("medical-assistant-ccma", "Medical assistant (CCMA)", "51.0801"), fam("medical-assistant-cma", "Medical assistant (CMA)", "51.0801")] };
(async () => {
  async function say(words, more) {
    const p = await open(Object.assign({ hash: "#cpl-pathways/search/welding", credentials: CREDENTIALS, taught: CORE }, more)), form = p.root.querySelector(more && more.hash ? ".cplpf-row" : ".cplpf-gask");
    p.w.CPL_SIERRA_BAR = { setChip() {}, ask() {}, isOpen: () => false, close() {} };
    form.querySelector("input").value = words; form.dispatchEvent(new p.w.Event("submit", { bubbles: true, cancelable: true }));
    for (let i = 0; i < 6; i++) await p.settle();
    const out = { at: decodeURIComponent(p.at()), title: p.title(), errors: p.errors.slice(0, 2) }; p.w.close(); return out;
  }
  let r = await say("i have a dental assisting license and want to move ahead in my career");
  check("⭐ the license opens its own page, not a course of that title", r.at === "#cpl-pathways/credential/Dental assistant (RDA)", r);
  r = await say("i have a dental assisting license and want to move ahead in my career", { hash: "#cpl-pathways" });
  check("\u2b50 the same from the front page's box", r.at === "#cpl-pathways/credential/Dental assistant (RDA)", r);
  r = await say("I have a dental assisting class");
  check("words that name no license still find the course", /Dental Assisting Orientation/.test(r.at), r);
  r = await say("I have an EMT license and want to go to Cerritos");
  check("⭐ a license that earns CPL opens where it did", !/Dental|search/.test(r.at) && /Cerritos College/.test(r.at) && /Emergency Medical Technician|record/.test(r.at), r);
  r = await say("I have a medical assistant certification");
  check("two that fit alike choose none, so the search opens", /search\/medical assistant/i.test(r.at), r);
  r = await say("i have a dental assisting license", { taught: "down" });
  check("without the file of what is taught the page opens as before, with no error", /Dental Assisting Orientation|search/.test(r.at) && !r.errors.length, r);
  const bad = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "ok   " : "FAIL ") + x[0] + (x[1] ? "" : "  " + JSON.stringify(x[2]).slice(0, 260))));
  console.log((results.length - bad.length) + "/" + results.length + " passed"); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
