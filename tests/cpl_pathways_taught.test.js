// Also taught in, on CPL Pathways' Credentials list (cpl_pathways_taught.js; Sam, 2026-12-28: "are the adult ed and
// noncredit credentials also on the credentials table of the pathways?"). Guards:
//   - the label: Adult ed, Noncredit or both, with how many programs, courses or colleges stand behind it, and nothing on a
//     credential with neither; MAP's Mode of Learning N says an exhibit came from noncredit, and a title's word never does;
//   - the two filters, their counts, titles and addresses, on the whole state's list, at a college and in a search;
//   - the panel: the programs beside the list with school, program and region, a college's own region first, and their place
//     on Adult Education and Noncredit CPL Starting Points, in the bar below and never on another page;
//   - a certification no college gives credit for is a row of its own with Request, which opens the Credential Catalog's own
//     form; one a college has sent is Being reviewed; one a college credits is no request, and no second row;
//   - the column fills where the list stands, a word being typed stays, and a file that never comes leaves the list whole.
// The names are tied in tests/cpl_pathways_taught_join.test.js.
// Run from the repo root: node tests/cpl_pathways_taught.test.js
const { open, txt } = require("./cpl_pathways_views_page.js");

const results = [];
const check = (name, ok, why) => results.push([name, !!ok, why]);
const same = (name, has, want) => check(name, JSON.stringify(has) === JSON.stringify(want), "got " + JSON.stringify(has));
const count = (n) => Number((/\(([\d,]+)\)/.exec(n) || [])[1]);

/* ── Small files, one of each kind ── */
const CREDENTIALS = {
  colleges: [["Cerritos College", "Cerritos"], ["Norco College", "Norco"], ["Santa Ana College", "Santa Ana"], ["El Camino College", "El Camino"]],
  sectors: { "46": "Construction Trades", "51": "Health Professions", "11": "Computer Sciences" },
  credentials: [
    { t: "OSHA 30 Card", i: "OSHA", s: "46", p: 1, sw: [{ t: "x" }], a: [[0, 1, "WELD 10"], [1, 1, ""]], c: [[2, "CNST 1"]], m: [["MAPICI-O30-1-001", 0, ""]] },
    { t: "Certified Nurse Assistant (CNA)", i: "California Department of Public Health", s: "51", p: 3, a: [[1, 3, ""]], c: [[0, "NA 10"]], m: [["MAPICI-CNA-1-001", 1, ""]] },
    { t: "Basic Computer Keyboarding", i: "California Community Colleges", s: "11", p: 1, a: [[2, 1, ""]], c: [[0, "BCOT 1"]], m: [["CPLCBE-BCK-1-001", 2, ""]] },
    { t: "Apparel Construction 1", i: "California Community Colleges", s: "11", p: 3, a: [[3, 3, ""]], c: [], m: [["MAPCBEN-ACI-1-001", 3, ""]] },
    { t: "Noncredit Sewing", i: "California Community Colleges", s: "11", p: 3, a: [[3, 3, ""]], c: [], m: [["MAPCBE-NCS-1-001", 3, ""]] },
    { t: "Creating an Online Business", i: "Colton-Redlands-Yucaipa ROP", s: "11", p: 3, a: [[1, 3, ""]], c: [], m: [["MAPICI-COB-1-001", 1, ""]] },
    { t: "Journeyman Ironworker", i: "State Apprenticeship", s: "46", p: 20, a: [[0, 20, ""]], c: [], m: [] },
    { t: "Welder Performance", i: "Local", s: "46", p: 2, a: [[1, 2, ""]], c: [], m: [["MAPICI-WP-1-001", 1, ""]] },
    { t: "Awarded Nowhere Yet", i: "Someone", s: "46", p: 3, a: [], c: [[1, "CNST 9"]] }
  ]
};
// A program: school, program, county, region, and where it ends up in the file's row: its field and who teaches it.
const program = (school, name, county, region, cip, who) => [school, name, county, region, "", "", "", "", "", cip, "", "", "", "", "", who];
const CORE = {
  fams: [
    { id: "osha-30", name: "OSHA 30", builders: [["Cerritos", "Los Angeles", "", "OSHA 30 Card", "MAPICI-O30-1-001"]], catalog: [],
      progs: [program("Downey Adult School", "Construction Safety", "Los Angeles", "Los Angeles", "46.0000", "ae"), program("Santa Ana", "Construction Basics", "Orange", "Orange County", "46.0000", "nc"), program("Downey Adult School", "Construction Safety", "Los Angeles", "Los Angeles", "46.0000", "ae")] },
    { id: "certified-nursing-assistant-cna", name: "Certified Nursing Assistant (CNA)", builders: [], catalog: [], progs: [program("Mt. Diablo Adult Education", "Nurse Assistant", "Contra Costa", "Bay Area", "51.3902", "rop")] },
    { id: "medical-assistant-ccma", name: "Medical assistant (CCMA)", builders: [], catalog: [["Certified Clinical Medical Assistant (CCMA)", "National Healthcareer Association", "certification", true]],
      progs: [program("Downey Adult School", "Medical Assistant", "Los Angeles", "Los Angeles", "51.0801", "ae"), program("Turlock Adult School", "Clinical Medical Assistant", "Stanislaus", "Central Valley/Mother Lode", "51.0801", "ae"), program("El Camino", "Medical Assistant", "Los Angeles", "Los Angeles", "51.0801", "nc"), program("Amador Adult Education", "Medical Assistant", "Amador", "Other", "51.0801", "ae")] },
    { id: "notary-public", name: "Notary public", builders: [], catalog: [], progs: [program("Downey Adult School", "Notary Public", "Los Angeles", "Los Angeles", "22.0301", "ae")] },
    { id: "tax-preparer", name: "Tax preparer", builders: [["Norco", "Inland Empire/Desert", "", "H&R Block Income Tax Preparation Certificate", "MAPICI-HRB-1-001"]], catalog: [], progs: [program("Turlock Adult School", "Tax Preparer", "Stanislaus", "Central Valley/Mother Lode", "52.0304", "ae")] },
    { id: "welding-certification-not-named", name: "Welding (certification not named)", builders: [], catalog: [], progs: [program("Downey Adult School", "Welding", "Los Angeles", "Los Angeles", "48.0508", "ae"), program("Norco", "Welding", "Riverside", "Inland Empire/Desert", "48.0508", "nc")] },
    // A college's exhibit of it is in the list, under a name the join does not read: no request, for a college gives credit.
    { id: "gas-metal-arc", name: "Gas metal arc license", builders: [["Norco", "Inland Empire/Desert", "", "Welder Performance", "MAPICI-WP-1-001"]], catalog: [], progs: [program("Downey Adult School", "Gas Metal Arc", "Los Angeles", "Los Angeles", "48.0508", "ae")] }
  ],
  regionColleges: { "Los Angeles": ["Cerritos", "El Camino"], "Inland Empire/Desert": ["Norco"], "Orange County": ["Santa Ana"] },
  noncredit: { colleges: { "Santa Ana": { region: "Orange County", programs: [
    ["Office Skills", "40001", [["N1", "Keyboarding for the Office", "BA 1", "Keyboarding", "CPLCBE-BCK-1-001", "Basic Computer Keyboarding", 100]]],
    ["Computer Basics", "40002", [["N2", "Keyboarding Practice", "BA 1", "Keyboarding", "CPLCBE-BCK-1-001", "Basic Computer Keyboarding", 72]]],
    ["Too Far a Match", "40003", [["N3", "Office Machines", "BA 1", "Keyboarding", "CPLCBE-BCK-1-001", "Basic Computer Keyboarding", 60]]]
  ] } } }
};
const start = (hash, more) => open(Object.assign({ hash: "#cpl-pathways/" + hash, credentials: CREDENTIALS, taught: CORE }, more));

/* ── What a reader sees ── */
const cells = (p) => [...p.root.querySelectorAll("#cplpwc-host tbody tr")].map((r) => [...r.children].map((c, i) => (i === 1 ? txt(c.querySelector(".cplpwc-open")) : txt(c))));
const row = (p, title) => [...p.root.querySelectorAll("#cplpwc-host tbody tr")].find((r) => txt(r.querySelector(".cplpwc-open")) === title);
const cell = (p, title, n) => row(p, title) && row(p, title).children[n + 1];
const labels = (p) => Object.fromEntries(cells(p).map((c) => [c[1], c[8]]));
const press = (p, title, words) => { const b = [...row(p, title).querySelectorAll("td > * button, td > button")].find((x) => txt(x) === words && !x.closest(".cplpt-under")); b.focus(); b.click(); };
const filters = (p) => [...p.root.querySelectorAll("#cplpwc-filters > *")].map(txt);   // the one in use is no button
const panel = (p) => p.root.querySelector("#cplpwc-panel");
const bar = (p) => p.root.querySelector(".cplpw-gbar");
const programs = (n) => [...n.querySelectorAll("tbody tr")].map((r) => [...r.children].map(txt).join(" | "));

(async () => {
  /* (1) the whole state's list */
  let p = await start("credentials");
  const heads = [...p.root.querySelectorAll("#cplpwc-host .cplpwc-hd")].map(txt);
  same("(1) Also taught in is one column, after the others", [heads.length, heads[7]], [8, "Also taught in"]);
  const has = labels(p);
  same("(1) both, with how many programs, a program told twice counted once", has["OSHA 30 Card"], "Adult ed and noncredit, 2 programs");
  same("(1) an ROP's program reads Adult ed", has["Certified Nurse Assistant (CNA)"], "Adult ed, 1 program");
  same("(1) noncredit programs whose course earns exam credit through its credit version, a weak match left out", has["Basic Computer Keyboarding"], "Noncredit, 2 programs");
  same("(1) an exhibit MAP codes N reads Noncredit, with its college", has["Apparel Construction 1"], "Noncredit, 1 college");
  same("(1) an ROP's own course", has["Creating an Online Business"], "Adult ed, 1 course");
  same("(1) ⭐ a title that says noncredit is no label", has["Noncredit Sewing"], "");
  check("(1) ⭐ a credential with neither has an empty cell, and nothing to press", has["Journeyman Ironworker"] === "" && !row(p, "Journeyman Ironworker").querySelector(".cplpt-label"));
  same("(1) the lead counts them apart from the credit colleges award", p.lead(), "8 credentials earn credit at a California community college, and adult schools and noncredit programs teach toward 3 more.");
  check("(1) one read of the file, and no write or database call for it", p.asked.filter((a) => /caep_core/.test(a.url)).length === 1 && p.asked.every((a) => a.method === "GET"), JSON.stringify(p.asked.filter((a) => a.method !== "GET").map((a) => a.url)));

  /* (2) the ones no college gives credit for */
  same("(2) ⭐ each is a row of its own with Request, no college and no units", [cells(p).filter((c) => c[7] === "Request").map((c) => [c[1], c[5], c[6]])], [[["Medical assistant (CCMA)", "0", ""], ["Notary public", "0", ""]]]);
  same("(2) one a college has sent is Being reviewed, and is nothing to press", [txt(cell(p, "Tax preparer", 6)), !!cell(p, "Tax preparer", 6).querySelector("button"), txt(cell(p, "Tax preparer", 4))], ["Being reviewed", false, ""]);
  check("(2) ⭐ one a college gives credit for is no request, and no second row", !row(p, "OSHA 30") && !row(p, "Gas metal arc license"), JSON.stringify(cells(p).map((c) => c[1])));
  same("(2) its issuer where the Catalog's record is that certification, and its programs' field", [txt(cell(p, "Medical assistant (CCMA)", 1)), txt(cell(p, "Medical assistant (CCMA)", 2)), txt(cell(p, "Notary public", 1))], ["National Healthcareer Association", "Health Professions", ""]);
  press(p, "Medical assistant (CCMA)", "Request"); await p.settle();
  same("(2) ⭐ Request opens the Credential Catalog's own form, in the bar below", [txt(bar(p).querySelector("h3")), bar(p).querySelector("iframe").getAttribute("src")],
    ["Request", "library/adopt/?credential=Certified%20Clinical%20Medical%20Assistant%20(CCMA)&issuer=National%20Healthcareer%20Association"]);
  // Its name opens its own page (cpl_pathways_credential.js), whose next step is the same form.
  for (const [name, word, head, src] of [["Notary public", "Request", "Request", "library/adopt/?credential=Notary%20public"], ["Tax preparer", "See its review", "In the Credential Catalog", "library/adopt/?credential=H%26R%20Block%20Income%20Tax%20Preparation%20Certificate"]]) {
    p = await start("credentials"); row(p, name).querySelector(".cplpwc-open").click(); await p.settle(); await p.settle();
    const at = p.w.location.hash, go = [...p.root.querySelectorAll(".cplpcr button")].find((x) => txt(x) === word);
    if (go) go.click();
    await p.settle();
    same("(2) ⭐ " + name + ": its name opens its page, and " + word + " there opens the same form", go && [at, txt(bar(p).querySelector("h3")), bar(p).querySelector("iframe").getAttribute("src")], ["#cpl-pathways/credential/" + encodeURIComponent(name), head, src]);
  }
  p = await start("credentials");

  const boxes = () => [...p.root.querySelectorAll("#cplpwc-host thead input:not([type=checkbox])")];
  const narrow = async (n, v) => { const b = boxes()[n]; b.value = v; b.dispatchEvent(new p.w.Event("input", { bubbles: true })); await p.settle(); const c = cells(p).map((x) => x[1]); boxes()[n].value = ""; boxes()[n].dispatchEvent(new p.w.Event("input", { bubbles: true })); await p.settle(); return c; };
  same("(2) ⭐ a column's own filter finds them by the word it shows, and the taught ones by theirs", [await narrow(6, "request"), await narrow(6, "review"), (await narrow(7, "noncredit")).length, await narrow(7, "adult ed, 1 course")],
    [["Medical assistant (CCMA)", "Notary public"], ["Tax preparer"], 4, ["Creating an Online Business"]]);
  same("(2) the spreadsheet and a sort still read the column as numbers", [cells(p).length, txt(cell(p, "Certified Nurse Assistant (CNA)", 6)), !!cell(p, "Certified Nurse Assistant (CNA)", 6).querySelector("button")], [11, "1", false]);

  /* (3) the panel */
  let opened = 0; p.w.open = () => { opened++; };
  const label = () => cell(p, "Medical assistant (CCMA)", 7).querySelector("button");
  check("(3) the label says it is closed, and what it opens", label().getAttribute("aria-expanded") === "false" && label().getAttribute("aria-controls") === "cplpwc-panel" && /: Medical assistant \(CCMA\), open it beside the list$/.test(label().getAttribute("aria-label")), label().getAttribute("aria-label"));
  label().click(); await p.settle();
  check("(3) ⭐ its programs open beside the list, its title in the keyboard's hands", panel(p) && p.w.document.activeElement.id === "cplpwc-panel-t" && txt(p.w.document.activeElement) === "Also taught in" && txt(panel(p).querySelector("h2")) === "Medical assistant (CCMA)" && label().getAttribute("aria-expanded") === "true");
  same("(3) ⭐ each with its school or college, its name and its region", programs(panel(p)), ["Amador Adult Education | Medical Assistant | Amador County", "Downey Adult School | Medical Assistant | Los Angeles", "El Camino College | Medical Assistant | Los Angeles", "Turlock Adult School | Clinical Medical Assistant | Central Valley/Mother Lode"]);
  check("(3) how many of each, and the way to ask", /3 adult ed programs and 1 noncredit program teach toward it\. No California community college awards credit for it yet\. Request/.test(txt(panel(p)).replace(/\.(?=[A-Z])/g, ". ")), txt(panel(p)).slice(0, 260));
  const away = [...panel(p).querySelectorAll("a")].pop();
  away.click(); await p.settle();
  same("(3) ⭐ its place on the Adult Ed page opens in the bar below", [away.getAttribute("href"), bar(p).querySelector("iframe").getAttribute("src"), txt(bar(p).querySelector("h3")), opened], ["library/adult-ed-cpl-starting-points/#credential-medical-assistant-ccma", "library/adult-ed-cpl-starting-points/#credential-medical-assistant-ccma", "Adult Education and Noncredit CPL Starting Points", 0]);
  label().click(); await p.settle();
  check("(3) the label closes it, and keeps the keyboard's place", !panel(p) && p.w.document.activeElement === label());
  const under = row(p, "Medical assistant (CCMA)").querySelector(".cplpt-under button");
  under.click(); await p.settle();
  row(p, "Medical assistant (CCMA)").querySelector(".cplpt-under button").click(); await p.settle();
  check("(3) on a phone the label under the name does the same, and keeps its own place", !panel(p) && !!p.w.document.activeElement.closest(".cplpt-under"));
  const says = async (t) => { cell(p, t, 7).querySelector("button").click(); await p.settle(); return txt(panel(p)); };
  let words = await says("Basic Computer Keyboarding");
  check("(3) a noncredit course says what its college has for its credit version, and the confidence of a pair matched by title", /has a credit version with exam credit in MAP/.test(words) && /Its course: Keyboarding for the Office/.test(words) && /Its course, confidence \d\d: Keyboarding Practice/.test(words) && !/Office Machines/.test(words), words);
  words = await says("Apparel Construction 1");
  check("(3) credit earned through noncredit names its college", /At El Camino College, noncredit training earns this credit\./.test(words), words);
  words = await says("Creating an Online Business");
  check("(3) an ROP's own course names the ROP and the college", /Colton-Redlands-Yucaipa ROP teaches this course, and Norco College awards credit for it\./.test(words), words);

  /* (4) the filters */
  same("(4) four words above the list, with how many", filters(p), ["All credentials (11)", "Adult ed (6)", "Noncredit (4)", "No credit yet (3)"]);
  {
    // The mock's Ready to build: what is taught and earns credit nowhere yet, the most taught first (Sam, 2026-12-30).
    const q = await start("credentials/no-credit"), n = cells(q).map((c) => c[1]);
    check("(4) ⭐ No credit yet has an address and holds only what no college gives credit for", q.w.location.hash === "#cpl-pathways/credentials/no-credit" && n.length === 3 && n.every((t) => ["Medical assistant (CCMA)", "Notary public", "Tax preparer"].includes(t)) && /3 of 11 credentials\. None of them earns credit at a California community college yet\./.test(txt(q.root)), n.join(" | ") + " · " + q.w.location.hash);
  }
  await p.press(/^Adult ed \(/);
  same("(4) ⭐ Adult ed: its address, its title and its rows, the most programs first", [p.at(), p.title(), cells(p).map((c) => c[1])],
    ["#cpl-pathways/credentials/adult-ed", "Credentials adult schools teach toward", ["Medical assistant (CCMA)", "OSHA 30 Card", "Certified Nurse Assistant (CNA)", "Notary public", "Tax preparer", "Creating an Online Business"]]);
  same("(4) its lead says how many already earn credit", p.lead(), "6 of 11 credentials. 3 of them earn credit at a California community college.");
  const foot = [...p.root.querySelectorAll(".cplpw-list > .cplpt-p, #cplpw-list > .cplpt-p")].map(txt).join(" ");
  check("(4) ⭐ the programs that match no single credential are counted under it", /^Another 2 adult ed programs match no single credential here: Welding and Gas metal arc license\. Their starting points$/.test(foot), foot);
  await p.press(/^Noncredit \(/);
  same("(4) Noncredit has its own", [p.at(), p.title(), cells(p).length], ["#cpl-pathways/credentials/noncredit", "Credentials noncredit programs teach toward", 4]);
  p = await start("credentials/noncredit");
  same("(4) ⭐ its address opens it, and a sign-in link returns to it", [p.title(), cells(p).length, p.w.CPL_SESSION.viewHash ? p.w.CPL_SESSION.viewHash() : p.at()].slice(0, 2), ["Credentials noncredit programs teach toward", 4]);
  p = await start("credentials/rop");
  same("(4) a word that is no filter opens the whole list, as the program list's does", [p.title(), cells(p).length], ["Every credential", 11]);

  /* (5) at a college */
  p = await start("college/Cerritos%20College/credentials");
  same("(5) ⭐ the status is a word to press: Adopt, or Request", cells(p).map((c) => [c[1], c[5]]), [["Journeyman Ironworker", "Earns credit here"], ["OSHA 30 Card", "Earns credit here"], ["Basic Computer Keyboarding", "Adopt"], ["Certified Nurse Assistant (CNA)", "Adopt"], ["Medical assistant (CCMA)", "Request"], ["Notary public", "Request"], ["Tax preparer", "Being reviewed"]]);
  press(p, "Certified Nurse Assistant (CNA)", "Adopt"); await p.settle();
  check("(5) Adopt opens the Catalog for the college", /^library\/adopt\/\?college=Cerritos/.test(bar(p).querySelector("iframe").getAttribute("src")), bar(p).querySelector("iframe").getAttribute("src"));
  press(p, "Medical assistant (CCMA)", "Request"); await p.settle();
  check("(5) a request names the college", /&college=Cerritos%20College$/.test(bar(p).querySelector("iframe").getAttribute("src")), bar(p).querySelector("iframe").getAttribute("src"));
  cell(p, "Medical assistant (CCMA)", 7).querySelector("button").click(); await p.settle();
  same("(5) ⭐ its own region's programs come first", [...panel(p).querySelectorAll("h3")].map(txt).concat(programs(panel(p))), ["In Los Angeles (2)", "In other regions (2)", "Downey Adult School | Medical Assistant", "El Camino College | Medical Assistant", "Amador Adult Education | Medical Assistant | Amador County", "Turlock Adult School | Clinical Medical Assistant | Central Valley/Mother Lode"]);
  p = await start("college/Cerritos%20College/credentials/adult-ed");
  same("(5) a college's filter has its address too", [p.title(), p.lead(), cells(p).length], ["Credentials adult schools teach toward", "5 of 7 credentials. 1 of them earns credit at Cerritos College.", 5]);

  /* (6) a search */
  p = await start("search/medical/credentials");
  same("(6) a search finds the ones to request, and says no college awards credit yet", [cells(p).map((c) => c[1]), /No college credits it yet\.$/.test(p.lead())], [["Medical assistant (CCMA)"], true]);
  same("(6) its filters count what the search keeps", filters(p).map(count), [1, 1, 1, 1]);
  p = await start("search/medical/credentials/noncredit");
  same("(6) and their addresses hold in it", [p.at(), cells(p).length], ["#cpl-pathways/search/medical/credentials/noncredit", 1]);

  /* (7) the file is late, or never comes */
  p = await start("credentials", { slowTaught: true });
  check("(7) ⭐ before the file lands the column stands empty, and its filters say no figure", cells(p).length === 8 && cells(p).every((c) => c[8] === "") && filters(p).join() === "All credentials,Adult ed,Noncredit,No credit yet", filters(p).join());
  const box = p.root.querySelector("#cplpwc-find"); box.focus(); box.value = "osha"; box.dispatchEvent(new p.w.Event("input", { bubbles: true }));
  await p.landTaught(); await p.settle();
  check("(7) ⭐ it fills where the list stands: the words being typed, and the keyboard, stay", p.root.querySelector("#cplpwc-find") === box && box.value === "osha" && p.w.document.activeElement === box && labels(p)["OSHA 30 Card"] === "Adult ed and noncredit, 2 programs" && filters(p)[1] === "Adult ed (6)", filters(p).join() + " " + JSON.stringify(labels(p)));
  p = await start("credentials/adult-ed", { taught: "down" });
  const still = [...p.root.querySelectorAll("#cplpwc-host .cplpwc-hd")].map(txt);
  same("(7) ⭐ no file: the list stands without the column or the filters, whole and at its own address", [still.includes("Also taught in"), filters(p).length, cells(p).length, p.title(), p.at(), p.lead()],
    [false, 0, 8, "Every credential", "#cpl-pathways/credentials", "8 credentials earn credit at a California community college."]);
  same("(7) nothing on the page went wrong", p.errors, []);
  p = await start("credentials", { loader: true });
  while (p.queue.length) await p.next();
  check("(7) ⭐ the tab asks for the module when the credentials open, and not before", labels(p)["OSHA 30 Card"] === "Adult ed and noncredit, 2 programs", JSON.stringify(labels(p)));
  p = await start("programs", { loader: true });
  const asks = []; while (p.queue.length) { asks.push(p.queue[0].src); await p.next(); }
  check("(7) the program list asks for none of it", !asks.includes("cpl_pathways_taught.js") && !p.asked.some((a) => /caep_core/.test(a.url)), asks.join());

  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  (" + why + ")" : "")); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " checks passed: Also taught in, on CPL Pathways' Credentials");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
