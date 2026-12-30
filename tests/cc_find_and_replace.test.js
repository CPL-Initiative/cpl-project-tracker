/* Find and replace across the exhibit titles on the list (#commons/lists/exhibits/job/replace).

   Sam, 2026-11-01: "use find and replace to fix things on the fly"; kept from the old Exhibits list on 2026-12-26 (relayed).

   The failures this guards: a change that saves before anyone saw it; a rename that skips the title editor's checks (a graded title joined to a
   cert-based one, a name another title was saved to take); a training site that loses its college with its old name; words that would leave
   nothing; an Undo that does not give back what the press replaced; a press that goes on after the page lost its sign-in.

   node tests/cc_find_and_replace.test.js */
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(why) + "]")); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : ""), wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 9000); while (!fn() && Date.now() < end) await wait(30); return !!fn(); }
const J = require(path.join(ROOT, "commons_jobs.js")), SW = J.titles.swap, PRE = "_CREDENTIAL_REVIEW::";

/* (A) the rule itself, on made-up titles */
const rec = (ut, issuer, sites) => ({ ut, issuer: issuer || "", issuers: [], trainer: null, cpl_types: [], raw_variants: [{ r: ut, c: 1 }], sites });
const REF = { by: {}, low: {} }, ONE = [rec("Welding Cert. Level 1", "AWS"), rec("welding cert. level 2", "AWS"), rec("Welding", "American Welding Society"), rec("Certs for Welders", ""), rec("C++ Basics", ""), rec("Food Handler", "")];
ONE.forEach((r) => { REF.by[r.ut] = r; REF.low[r.ut.toLowerCase()] = r; });
const items = ONE.map((r) => J.titles.item(r, r.ut === "Food Handler" ? { training_sites_override: JSON.stringify([{ site: "Cert. Hall", college: "Taft College" }, { site: "Main Hall" }]) } : {}, REF));
const rows = (F) => SW.rows(items, Object.assign({ col: "name", find: "", rep: "", mcase: false, whole: false }, F));
check("(A) ⭐ the words change wherever they stand, whatever their capitals, and a dot is a dot", rows({ find: "cert.", rep: "Certificate" }).map((r) => r.now).join("|") === "Welding Certificate Level 1|welding Certificate level 2", rows({ find: "cert.", rep: "Certificate" }).map((r) => r.now));
check("(A) Match capitals leaves the other spelling alone", rows({ find: "Cert.", rep: "Certificate", mcase: true }).length === 1, rows({ find: "Cert.", rep: "Certificate", mcase: true }).map((r) => r.now));
check("(A) ⭐ The whole value only changes the title that is those words and nothing more", rows({ find: "welding", rep: "Welding Basics", whole: true }).map((r) => r.was + ">" + r.now).join("|") === "Welding>Welding Basics", rows({ find: "welding", rep: "x", whole: true }).map((r) => r.now));
check("(A) ⭐ The whole value only, with its capitals: a title in other capitals stays", rows({ find: "welding", rep: "Welding Basics", whole: true, mcase: true }).length === 0 && rows({ find: "Welding", rep: "Welding Basics", whole: true, mcase: true }).length === 1, rows({ find: "welding", rep: "x", whole: true, mcase: true }).map((r) => r.now));
check("(A) ⭐ a mark in the words is only itself: C++ finds C++", rows({ find: "C++", rep: "C Plus Plus" }).map((r) => r.now).join() === "C Plus Plus Basics", rows({ find: "C++", rep: "C Plus Plus" }).map((r) => r.now));
check("(A) a dollar sign in the new words stays a dollar sign", rows({ find: "Food", rep: "$& $1" })[0].now === "$& $1 Handler", rows({ find: "Food", rep: "$& $1" }).map((r) => r.now));
check("(A) ⭐ words that would leave nothing are left out, and say so", /nothing would stand/.test(rows({ find: "welding", rep: "", whole: true })[0].lack), rows({ find: "welding", rep: "", whole: true }));
check("(A) no words, no changes", rows({ find: "" }).length === 0, rows({ find: "" }).length);
const site = rows({ col: "school", find: "Cert. Hall", rep: "Certificate Hall" })[0];
check("(A) ⭐ a training site keeps its college when its name changes", !!site && JSON.stringify(site.ans.sites) === '[{"site":"Certificate Hall","college":"Taft College"},{"site":"Main Hall","college":""}]', site && site.ans);

{ const site = (c2) => SW.rows([{ key: "T", name: "T", was: {}, lines: { school: ["East Hall", "West Hall"] }, sites: [{ site: "East Hall", college: "Taft College" }, { site: "West Hall", college: c2 }] }], { col: "school", find: "East Hall", rep: "West Hall", mcase: true, whole: true })[0];
  check("(A) ⭐ two training sites at two colleges never become one, which would drop a college", /two colleges would become one/.test(site("Kern College").lack), site("Kern College"));
  check("(A) two training sites at one college can become one", !/become one/.test(site("Taft College").lack || "") && site("Taft College").ans.sites.length === 1, site("Taft College")); }
/* (B) the page, on the real files, with a stand-in for the saved decisions */
const REAL = JSON.parse(fs.readFileSync(path.join(ROOT, "credential_reference_data.js"), "utf8").replace(/^[\s\S]*?=\s*(?=\{)/, "").replace(/;\s*$/, "")).unified_titles;
const TYPES = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/exhibit_left_map.json"), "utf8")).canonicals, groupOf = (t) => (TYPES[t] || {}).group;
const plain = REAL.map((r) => r.ut).filter((t) => /^[A-Z][A-Za-z ]{12,}$/.test(t)), graded = plain.filter((t) => groupOf(t) === "graded")[3], cert = plain.filter((t) => groupOf(t) === "cert")[3], cert2 = plain.filter((t) => groupOf(t) === "cert")[4];
(async function () {
  const P = M.page(ROOT, "all"), w = P.w, d = w.document, was = w.fetch, DB = {}, sent = [];
  let lost = false, cut = 0;   /* cut: the sign-in lapses once this many more writes have gone through */
  const put = (id, field, value) => { DB[id + "|" + field] = { course_id: id, field, value, reviewed_at: new Date(Date.UTC(2026, 11, 27, 0, 0, sent.length)).toISOString(), reviewer_email: "reviewer@example.org", reviewer_label: "" }; return DB[id + "|" + field]; };
  const s = { access_token: "stand-in", email: "reviewer@example.org", expires_at: 4102444800 };
  w.fetch = function (url, init) {
    if (!/\/rest\/v1\//.test(String(url))) return was.call(this, url, init);
    const q = decodeURIComponent(String(url)), how = (init && init.method) || "GET", say = (status, body) => Promise.resolve({ ok: status < 300, status, headers: { get: (h) => (/content-range/i.test(h) ? "0-" + body.length + "/" + body.length : "application/json") }, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
    if (lost && (lost !== "writes" || how !== "GET")) { if (how !== "GET") sent.push({ how, q }); return say(401, { message: "JWT expired" }); }
    if (!/kb_curation/.test(q)) return say(200, []);
    if (how === "GET") {
      const fields = ((/field=in\.\(([^)]*)\)/.exec(q) || [])[1] || (/field=eq\.([^&]*)/.exec(q) || [])[1] || "").split(",").filter(Boolean), pre = (/course_id=like\.([^*]*)\*/.exec(q) || [])[1], ids = (/course_id=in\.\((.*?)\)&/.exec(q) || [])[1], name = (/value=ilike\.([^&]*)/.exec(q) || [])[1], one = (/course_id=eq\.([^&]*)/.exec(q) || [])[1];
      return say(200, Object.values(DB).filter((r) => (!fields.length || fields.includes(r.field)) && (!pre || r.course_id.indexOf(pre) === 0) && (!ids || ids.indexOf('"' + r.course_id + '"') >= 0) && (!one || r.course_id === one) && (!name || String(r.value).toLowerCase() === name.toLowerCase())));
    }
    sent.push({ how, q, body: init.body && JSON.parse(init.body) });
    if (cut && !--cut) lost = "writes";
    if (how === "POST") return say(201, [].concat(JSON.parse(init.body)).map((r) => put(r.course_id, r.field, r.value)));
    /* a save is changed or taken back by its course, its field and the time it was answered with, as the database does it */
    const f = (/field=eq\.([^&]*)/.exec(q) || [])[1], at = (/reviewed_at=eq\.([^&]*)/.exec(q) || [])[1], some = (/course_id=in\.\((.*?)\)&/.exec(q) || [])[1] || "";
    const hit = Object.keys(DB).filter((x) => DB[x].field === f && (!at || DB[x].reviewed_at === at) && some.indexOf('"' + DB[x].course_id + '"') >= 0), left = hit.map((x) => DB[x]);
    if (how === "PATCH") return say(200, left.map((r) => put(r.course_id, r.field, JSON.parse(init.body).value)));
    hit.forEach((x) => { delete DB[x]; });
    return say(200, left);
  };
  const $ = (q) => d.querySelector(q), $$ = (q) => Array.from(d.querySelectorAll(q)), type = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event("input", { bubbles: true })); };
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k", Authorization: "Bearer k" }, x || {}) };
  M.go(P, "#commons/lists/exhibits/job/replace");
  await M.settle(300);
  check("(B) ⭐ the address opens the box over the Exhibits list", await until(() => $("#ccol-swap") && /Covers the [\d,]+ titles the list shows\./.test(txt($("#ccol-swap"))) && !/ 0 titles/.test(txt($("#ccol-swap")))), txt($("#ccol-swap")).slice(0, 200));
  check("(B) ⭐ a word beside the list opens it", $("#ccol-replace") && $("#ccol-replace").getAttribute("href") === "#commons/lists/exhibits/job/replace" && txt($("#ccol-replace")) === "Find and replace", txt($("#ccol-replace")));
  const show = async () => { $("#ccol-swap-show").click(); await until(() => $("#ccol-swap-show") && !$("#ccol-swap-show").disabled && !/^Reading/.test(txt($("#ccol-swap-said")))); };
  $("#ccol-swap-whole").click();
  type("#ccol-swap-find", graded); type("#ccol-swap-rep", "A Better Name For It");
  await show();
  check("(B) ⭐ the change is on the screen, before and after, and nothing is saved yet", $$(".ccol-swap-list li").length === 1 && txt($(".ccol-swap-list")).indexOf("Now: " + graded + "After: A Better Name For It") >= 0 && !sent.length, [txt($(".ccol-swap-list")), sent.length]);
  check("(B) its press names how many it saves", txt($("#ccol-swap-save")) === "Save this change", txt($("#ccol-swap-save")));
  $("#ccol-swap-0").click(); await wait(30);
  check("(B) ⭐ a change with its tick off is not saved: no press is left", !$("#ccol-swap-save"), txt($("#ccol-swap-save")));
  $("#ccol-swap-0").click(); await wait(30); $("#ccol-swap-save").click();
  await until(() => /^Saved/.test(txt($("#ccol-swap-said"))));
  check("(B) ⭐ it saves the row the title editor saves, and says so", txt($("#ccol-swap-said")) === "Saved 1 of 1." && (DB[PRE + graded + "|unified_title_override"] || {}).value === "A Better Name For It", [txt($("#ccol-swap-said")), Object.keys(DB)]);
  $("#ccol-swap-undo").click(); await until(() => /^Undone/.test(txt($("#ccol-swap-said"))));
  check("(B) ⭐ Undo takes the row away again", !DB[PRE + graded + "|unified_title_override"], [txt($("#ccol-swap-said")), Object.keys(DB)]);

  put(PRE + graded, "unified_title_override", "Named Once Before");
  type("#ccol-swap-find", "Named Once Before"); type("#ccol-swap-rep", "Named Again"); await show(); $("#ccol-swap-save").click(); await until(() => /^Saved/.test(txt($("#ccol-swap-said"))));
  const again = (DB[PRE + graded + "|unified_title_override"] || {}).value;
  $("#ccol-swap-undo").click(); await until(() => /^Undone/.test(txt($("#ccol-swap-said"))));
  check("(B) ⭐ a name a person saved is what the words are looked for in, and Undo gives that name back", again === "Named Again" && (DB[PRE + graded + "|unified_title_override"] || {}).value === "Named Once Before", [again, DB]);
  Object.keys(DB).forEach((k) => { delete DB[k]; });

  /* Undo after someone else has saved one of the titles: that save stands, and every other title still goes back (COBIx on #5610) */
  const A1 = "Acoustical Soffits", A2 = "Framing Ceilings and Soffits", NAME = "unified_title_override", now = (t, f) => (DB[PRE + t + "|" + (f || NAME)] || {}).value, other = (t, f, v) => { DB[PRE + t + "|" + f] = { course_id: PRE + t, field: f, value: v, reviewed_at: "2026-12-27T09:00:00.000Z", reviewer_email: "other@example.org", reviewer_label: "" }; };
  const press = async () => { $("#ccol-swap-save").click(); await until(() => /^Saved/.test(txt($("#ccol-swap-said")))); return txt($("#ccol-swap-said")); }, back = async () => { $("#ccol-swap-undo").click(); await until(() => /^(Undone|Nothing)/.test(txt($("#ccol-swap-said")))); return txt($("#ccol-swap-said")); };
  put(PRE + A2, NAME, "Framing Ceilings and Soffits Saved");
  $("#ccol-swap-whole").click(); type("#ccol-swap-find", "Soffits"); type("#ccol-swap-rep", "Soffit Panels"); await show();
  const two = await press(); other(A1, NAME, "Someone Else Name"); const mixed = await back();
  check("(B) ⭐ Undo gives back every title but the one someone else has saved since, and says so", two === "Saved 2 of 2." && now(A2) === "Framing Ceilings and Soffits Saved" && now(A1) === "Someone Else Name" && mixed === "Undone for 1 of 2 titles. Someone has saved one of them since, so it stays.", [two, mixed, DB]);
  check("(B) the title that stays says why beside it, and no Undo is left", /Someone has saved this title since, so it stays\./.test(txt($(".ccol-swap-list"))) && !$("#ccol-swap-undo"), txt($(".ccol-swap-list")));
  Object.keys(DB).forEach((k) => { delete DB[k]; });
  put(PRE + A2, NAME, "Framing Ceilings and Soffits Saved"); await show(); await press(); cut = 1; const half = await back(), kept = [now(A1), now(A2)].filter((v) => /Panels/.test(v || "")).length;
  check("(B) ⭐ a sign-in that lapses partway through Undo says how far it got and keeps the rest to press again", /^Undone for 1 of 2 titles\. .*Press Undo again for the one left\.$/.test(half) && kept === 1 && !!$("#ccol-swap-undo"), [half, DB]);
  lost = false; const rest = await back();
  check("(B) ⭐ the second press takes back the one that was left", /^Undone\. /.test(rest) && now(A1) === undefined && now(A2) === "Framing Ceilings and Soffits Saved", [rest, DB]);
  Object.keys(DB).forEach((k) => { delete DB[k]; });
  $("#ccol-swap-whole").click(); type("#ccol-swap-find", cert2); type("#ccol-swap-rep", cert); await show(); await press();
  const pair = Object.keys(DB).length; other(cert2, "unified_title_merge_confirm", "Joined By Someone Else"); const whole = await back();
  check("(B) ⭐ a join is two rows, and with one of them saved since, both stay", pair === 2 && Object.keys(DB).length === 2 && now(cert2, "unified_title_merge_confirm") === "Joined By Someone Else" && whole === "Nothing was taken back. Someone has saved this title since, so it stays.", [pair, whole, DB]);
  Object.keys(DB).forEach((k) => { delete DB[k]; });

  put(PRE + graded, "training_sites_override", JSON.stringify([{ site: "Cert. Hall", college: "Taft College" }]));
  const look = (v) => { $("#ccol-swap-in").value = v; $("#ccol-swap-in").dispatchEvent(new w.Event("change", { bubbles: true })); };
  look("school"); type("#ccol-swap-find", "Cert. Hall"); type("#ccol-swap-rep", "Certificate Hall"); await show();
  $("#ccol-swap-save").click(); await until(() => /^Saved/.test(txt($("#ccol-swap-said"))));
  check("(B) ⭐ a training site is saved under its new name with its college beside it", (DB[PRE + graded + "|training_sites_override"] || {}).value === '[{"site":"Certificate Hall","college":"Taft College"}]', [txt($("#ccol-swap-said")), DB]);
  look("name"); Object.keys(DB).forEach((k) => { delete DB[k]; });

  type("#ccol-swap-find", graded); type("#ccol-swap-rep", cert); await show();
  check("(C) a name that is a title already says it will join it", txt($(".ccol-swap-list")).indexOf("This will join it to " + cert) >= 0, txt($(".ccol-swap-list")));
  $("#ccol-swap-save").click(); await until(() => /^Saved/.test(txt($("#ccol-swap-said"))));
  check("(C) ⭐ a graded title never joins a cert-based one: the editor's stop stands beside it, and nothing is saved", /^Saved 0 of 1\. 1 title was not saved/.test(txt($("#ccol-swap-said"))) && /keeps graded and cert-based titles apart/.test(txt($(".ccol-swap-list"))) && !Object.keys(DB).length, [txt($("#ccol-swap-said")), txt($(".ccol-swap-list")).slice(0, 300), Object.keys(DB)]);

  type("#ccol-swap-rep", "Another Good Name"); await show(); lost = true;
  $("#ccol-swap-save").click(); await until(() => /^Saved/.test(txt($("#ccol-swap-said"))), 4000);
  check("(D) ⭐ a page that lost its way to the records says so and saves nothing", /^Saved 0 of 1\./.test(txt($("#ccol-swap-said"))) && !Object.keys(DB).length && !$("#ccol-swap-undo"), [txt($("#ccol-swap-said")), Object.keys(DB)]);

  lost = false; $("#ccol-swap-whole").click(); type("#ccol-swap-find", "Welding"); type("#ccol-swap-rep", "Welding and Joining"); await show();
  const many = $$(".ccol-swap-list li").length; lost = "writes"; sent.length = 0;
  $("#ccol-swap-save").click(); await until(() => /^Saved/.test(txt($("#ccol-swap-said"))), 6000);
  check("(D) ⭐ the first save the records refuse ends the press: the rest are not tried", many > 2 && sent.length === 1 && /1 title was not saved, for the reason beside it\. The rest were not tried\.$/.test(txt($("#ccol-swap-said"))), [many, sent.length, txt($("#ccol-swap-said"))]);

  console.log(`\n${n - bad}/${n} checks passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL threw " + String((e && e.stack) || e).slice(0, 700)); process.exit(1); });
