// How to maximize funding on the public funding page (Sam, 2026-11-25). What fails without it:
//
//   M1  no "How to maximize funding" on a credit priority row of an institution's detail, or one in the COBI tab.
//   M2  the panel does not open on that institution and priority, or its figures are not the row's.
//   M3  the strategies are missing, or a landing-page strategy stays a step for a college whose page is on file.
//   M4  no Get Help in Office Hours link to MAP's Get Involved page, or no Priority N Strategies link.
//   M5  the panel does not give the page its width (beside, never over), or resizes past 360px of view left.
//   M6  Escape does not close it, or focus does not return to the link.
//   W1  "Why are my qualified funds $0?" (Sam, 2026-12-17) is missing on a $0 priority row, or shows on a funded one.
//   W2  its panel does not open titled for that row, or lacks the CPL Plan note and its three steps (act on each Needs
//       Action credit recommendation, then two "If the college has not yet ...").
//   W4  (Sam, 2026-12-17) credit Priorities 1 and 2 lead with uploading the last two years' AP, IB, CLEP and Credit by
//       Exam awards; every panel introduces Office Hours with "The easiest step:", larger and bold, with "The CPL Team
//       can do most of the work for you:)" below; applied credit's definition sits in parentheses, not after a colon;
//       and the page carries a bold note near the top that it updates every 24 hours.
//   W5  (Sam, 2026-12-17) credit P1/P2 How to maximize funding lists the $0 note's steps; the upload step adds Cx and JSTs.
//   W6  (Sam, 2026-12-17: "only show on colleges with $0 quald funds") a $0 priority row of an institution that has
//       qualified funds on another priority shows no Why are my qualified funds $0? (COBIx's follow-up on #5030).
//   W3f (Sam, 2026-12-17) the noncredit attestation note's How to meet it closes it and opens Priority 2's How to meet it.
//   W3e (Sam, 2026-12-17) NC Priority 2 counts the day it is filed: one instruction, no step heading or list, funds right away.
//   W3d (Sam, 2026-12-17) the noncredit cards drop the separate check-back step and say "(tomorrow morning)".
//   W3  NC Priority 2's $0 panel (Sam, 2026-12-17: "use just card 2 for all instances by only showing the date done
//       when there is one"): one wording whether or not an attestation is on file, step 1 attests that the college
//       meets the commitment (never "choose" one of the options), and "(done <date>)" shows only with an attestation.
//   (The noncredit rows' How to maximize funding: N1c in funding_nc_p2_how_to_meet.test.js, whose fixture draws them.)
//
// Run from repo root: `npm test` (or `node tests/funding_maximize_bar.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const H = require("./lib/cpl_funding_harness.js");
const { check, finish } = H;

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("funding-model/index.html");
const STRATS = ["Configure your College CPL Landing Page, including a CPL Request Email", "Batch upload all transcribed CPL"];

function page(perfData) {
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/funding-model/", pretendToBeVisual: true });
  const w = dom.window;
  w.CPL_FUNDING_NO_REMOTE = true;
  if (perfData) {
    // The day's real file, with the named colleges' records replaced, so every field the page reads is present.
    w.eval(read("cpl_funding_performance.js"));
    Object.keys(perfData).forEach((k) => { w.CPL_FUNDING_PERF.colleges[k] = Object.assign({}, w.CPL_FUNDING_PERF.colleges[k], perfData[k]); });
  }
  w.scrollTo = function () {}; w.scrollBy = function () {};
  w.Element.prototype.scrollIntoView = function () {};
  ["cpl_funding_data.js", "funding_model_payload.js", "cpl_funding.js"].forEach((f) => w.eval(read(f)));
  const T = w.CPL_FUNDING_TAB;
  Array.from(w.document.querySelectorAll("script:not([src])")).forEach((s) => w.eval(s.textContent));
  T._setShared({ participationDeadline: "2099-11-01", yearPriorities: { "1": { "0": { strategies: STRATS } } } });
  T._setElig({ coordOk: true, coord: {}, asOf: "2026-11-01",
    contacts: [{ college: "Laney", cpl_coordinator: "x", landing_page_url: "https://cpldashboardcccco.azurewebsites.net/laney" }] });
  w.eval(read("funding-model/college_bar.js"));
  w.eval(read("funding-model/maximize_bar.js"));
  T.render();
  return { w, doc: w.document, T, M: w.CPL_MAXIMIZE_BAR };
}
const click = (w, el) => el && el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
const rowOf = (doc, name) => Array.from(doc.querySelectorAll("#cplFundTable tr.cplfund-row")).filter((tr) => {
  const n = tr.querySelector(".cplfund-instname"); return n && n.textContent.trim() === name; })[0];

{
  const { w, doc, M } = page();
  click(w, rowOf(doc, "Laney").querySelector(".cplfund-caret"));
  const sub = Array.from(doc.querySelectorAll("#cplFundTable tr.cplfund-subrow"))[0];
  const btn = sub && sub.querySelector(".cf-maxbtn");
  check("M1a: a credit priority row carries How to maximize funding, on its own label cell",
    !!btn && btn.textContent === "How to maximize funding" && btn.closest("td").classList.contains("cf-subname"));
  click(w, btn);
  const bar = doc.getElementById("maximizeBar");
  const t = bar && bar.querySelector(".mbar-title").textContent;
  check("M2a: the panel opens on that institution and priority (" + t + ")", M.isOpen() && /^Laney · Priority 1/.test(t));
  const text = bar.querySelector(".mbar-body").textContent;
  check("M2b: it says where the institution stands, in the row's own dollars", /qualified of a \$[\d,]+ max\. \$[\d,]+ remaining\./.test(text));
  const steps = Array.from(bar.querySelectorAll("ol li")).map((li) => li.textContent);
  const done = Array.from(bar.querySelectorAll("ul.mbar-done li")).map((li) => li.textContent);
  check("M3: the strategies show, the landing-page one under Already in place (" + steps.length + "/" + done.length + ")",
    steps.length === 1 && /Batch upload/.test(steps[0]) && done.length === 1 && /Landing Page/.test(done[0]));
  const oh = Array.from(bar.querySelectorAll(".mbar-links a")).filter((a) => a.textContent === "Get Help in Office Hours")[0];
  check("M4: Get Help in Office Hours goes to MAP's Get Involved page, in a new tab",
    !!oh && oh.getAttribute("href") === "https://map.rccd.edu/get-involved/" && oh.getAttribute("target") === "_blank");
  const strat = bar.querySelector(".mbar-links a.mbar-strat");
  check("M4b: the strategies link is named for the priority and goes to its section (" + (strat && strat.textContent) + ")",
    !!strat && strat.textContent === "Priority 1 Strategies" && strat.getAttribute("href") === "#outcomes");
  check("M2c: the dollars are the row's own (" + (text.match(/\$[\d,]+ max/) || [""])[0] + ")", (function () {
    const tds = sub.querySelectorAll("td.c");
    // The row's Max Funds is its largest figure (the Total column adds the credit and noncredit shares).
    const vals = Array.from(tds).map((td) => (td.textContent.match(/\$([\d,]+)/) || [])[1]).filter(Boolean)
      .map((v) => Number(v.replace(/,/g, "")));
    const rowMax = "$" + Math.max.apply(null, vals).toLocaleString("en-US");
    return vals.length > 0 && text.indexOf(rowMax + " max") >= 0;
  })());
  check("M5a: the page gives the panel its width", doc.body.classList.contains("mbar-on") &&
    doc.body.style.getPropertyValue("--mbar-w") === M.width() + "px");
  M.setWidth(99999);
  const vwid = doc.documentElement.clientWidth || w.innerWidth;
  check("M5b: a resize stops where 360px of the view is left (" + M.width() + " of " + vwid + ")", M.width() === Math.max(320, vwid - 360));
  bar.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  check("M6: Escape closes it and the link has focus again", !M.isOpen() && doc.activeElement &&
    doc.activeElement.classList.contains("cf-maxbtn") && !doc.body.classList.contains("mbar-on"));
  // A college without a landing page keeps the landing-page strategy as a step.
  click(w, rowOf(doc, "Butte").querySelector(".cplfund-caret"));
  const bsub = Array.from(doc.querySelectorAll("#cplFundTable tr.cplfund-subrow")).filter((r) => {
    let p = r.previousElementSibling; while (p && !p.classList.contains("cplfund-row")) p = p.previousElementSibling;
    return p && p.querySelector(".cplfund-instname").textContent.trim() === "Butte"; })[0];
  click(w, bsub.querySelector(".cf-maxbtn"));
  const bsteps = Array.from(doc.querySelectorAll("#maximizeBar ol li")).map((li) => li.textContent);
  check("M3b: without a landing page on file, configuring one stays a step", bsteps.length === 2 && /Landing Page/.test(bsteps[0]));
}
{
  // W: Laney has eligible credit and nothing applied; Butte has applied and transcribed units.
  const P = {
    Laney: { pe: 12, pe_u: 586, pa: 0, pa_u: 0, p3: 0, p3_u: 0 },
    Butte: { pe: 60, pe_u: 900, pa: 60, pa_u: 900, p3: 60, p3_u: 900 } };
  const { w, doc, M, T } = page(P);
  // Pin the credit priorities to MAP's applied and transcribed units, as the live config does.
  T._setShared({ participationDeadline: "2099-11-01", yearPriorities: { "1": {
    "0": { strategies: STRATS, metric_src: "pa_u" }, "1": { metric_src: "p3_u" } } } });
  T.render();
  const subsOf = (name) => Array.from(doc.querySelectorAll("#cplFundTable tr.cplfund-subrow")).filter((r) => {
    let q = r.previousElementSibling; while (q && !q.classList.contains("cplfund-row")) q = q.previousElementSibling;
    return q && q.querySelector(".cplfund-instname").textContent.trim() === name; });
  click(w, rowOf(doc, "Laney").querySelector(".cplfund-caret"));
  click(w, rowOf(doc, "Butte").querySelector(".cplfund-caret"));
  const lp1 = subsOf("Laney").filter((r) => /Priority 1 \(CR\)/.test(r.textContent))[0];
  const bp1 = subsOf("Butte").filter((r) => /Priority 1 \(CR\)/.test(r.textContent))[0];
  const why = lp1 && lp1.querySelector(".cf-whybtn");
  check("W1a: a $0 credit priority row carries Why are my qualified funds $0?",
    !!why && why.textContent === "Why are my qualified funds $0?");
  check("W1b: a funded priority row does not", !!bp1 && !bp1.querySelector(".cf-whybtn"));
  click(w, why);
  const bar = doc.getElementById("maximizeBar");
  const title = bar && bar.querySelector(".mbar-title").textContent;
  check("W2a: the panel opens titled for that row (" + title + ")", M.isOpen() &&
    /^Why are my qualified funds \$0\? · Priority 1 \(CR\)/.test(title));
  const body = bar.querySelector(".mbar-body").textContent;
  check("W2b: it says applied credit sits on a student's CPL Plan and is not transcribed",
    /student's CPL Plan in MAP/.test(body) && /does not transcribe it/.test(body) && /12 students with 586 units/.test(body));
  const steps = Array.from(bar.querySelectorAll("ol li")).map((li) => li.textContent);
  check("W2c: four steps: upload the awards, act on each Needs Action credit recommendation, then two that open If the college has not yet (" + steps.length + ")",
    steps.length === 4 && /AP, IB, CLEP and Credit by Exam/.test(steps[0]) && /marked Needs Action/.test(steps[1]) &&
    /^If the college has not yet/.test(steps[2]) && /^If the college has not yet/.test(steps[3]) &&
    /Student Intake/.test(steps[3]) && /consider articulating them/.test(steps[3]) && !/first aid|JSTs carry/.test(steps[3]));
  check("W4a: the heading counts the steps, and applied credit's definition is in parentheses",
    bar.querySelector(".mbar-body h3").textContent === "Four steps" && /counts applied credit \(CPL the college has approved/.test(body) &&
    !/applied credit:/.test(body));
  const help = bar.querySelector(".mbar-help");
  check("W4b: Office Hours is introduced as the easiest step, bold, with the CPL Team note below",
    !!help && /^The easiest step: /.test(help.textContent) && !!help.querySelector("a.mbar-help-link") &&
    /The CPL Team can do most of the work for you:\)$/.test(help.textContent));
  const t2 = M._whyHtml({ milestone: "transcribed", college: "Laney", prioLabel: "Priority 2 (CR)" });
  check("W4c: credit Priority 2's first step is the same upload", /<li>Upload to MAP the students the college awarded AP, IB, CLEP and Credit by Exam/.test(t2));
  const note = doc.getElementById("updateNote");
  check("W4d: a bold note near the top says the page updates every 24 hours",
    !!note && /every 24 hours from MAP, except the noncredit attestation, which updates immediately/.test(note.textContent) &&
    !!note.closest(".masthead") && w.getComputedStyle(note).fontWeight === "700");
  // S835: the credit panels use the same timing words as the note, never "once a day" or "the next day".
  const crText = ["applied", "transcribed"].map((ms) => M._whyHtml({ milestone: ms, college: "Butte", prioLabel: "Priority 1 (CR)" })).join(" ");
  check("W4e: the credit $0 panels say every 24 hours from MAP, as the top note does",
    /every 24 hours from MAP/.test(crText) && /within 24 hours/.test(crText) && !/once a day|the next day/.test(crText));
  bar.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
}
{
  // W3: one wording for NC Priority 2, with or without an attestation, and however old it is.
  const { M } = page();
  const base = { milestone: "transition", college: "Butte", prioLabel: "Priority 2 (NC)", asOf: "2026-12-17" };
  const cases = [null, "2026-12-17", "2026-12-10"].map((d) => {
    const { JSDOM: J } = require("jsdom");
    const div = new J("<div></div>").window.document.querySelector("div");
    div.innerHTML = M._whyHtml(Object.assign({}, base, d ? { attested: d } : {}));
    return { d, say: div.querySelector("p").textContent, steps: Array.from(div.querySelectorAll("p.mbar-do")).map((x) => x.textContent),
      ol: div.querySelectorAll("ol, h3").length };
  });
  const stem = (t) => t.replace(/ Butte's attestation was received [\d-]+\./, "").replace(/ \(done [\d-]+\)/, "");
  check("W3a: the same explanation and steps in every case, but for the date",
    cases.every((c) => stem(c.say) === stem(cases[0].say) && c.steps.length === 1 &&
      c.steps.every((t, i) => stem(t) === stem(cases[0].steps[i]))));
  check("W3b: step 1 attests that the college meets the commitment, and never asks it to choose one",
    /^Attest for Priority 2 on your row that the college meets the commitment/.test(cases[0].steps[0]) &&
    cases.every((c) => !/Choose|choose/.test(c.steps.join(" "))));
  check("W3c: (done <date>) and the received date show only with an attestation",
    !/done|received/.test(cases[0].steps[0] + cases[0].say) &&
    /\(done 12-17-2026\)/.test(cases[1].steps[0]) && /received 12-10-2026/.test(cases[2].say) &&
    /\(done 12-10-2026\)/.test(cases[2].steps[0]));
  const nc1 = M._whyHtml({ milestone: "exhibit", college: "Butte", prioLabel: "Priority 1 (NC)" });
  check("W3d: neither noncredit card repeats Check back the next day; NC Priority 1 names the daily update (tomorrow morning)",
    !/Check back the next day/.test(nc1 + cases.map((c) => c.steps.join(" ")).join(" ")) &&
    /daily update \(tomorrow morning\)/.test(nc1) && /Two steps/.test(nc1));
  check("W3e: NC Priority 2 counts the day it is filed: one instruction (no step heading or list), funds right away, no daily-update wait",
    cases.every((c) => /The funds show right away\./.test(c.steps[0]) && !/daily update|tomorrow/.test(c.say + c.steps[0])) &&
    cases.every((c) => c.ol === 0));
}
{
  const { window } = H.freshDom();
  const doc = H.boot(window);
  window.CPL_FUNDING_TAB.render();
  const first = doc.querySelector("#cplFundTable tr.cplfund-row");
  if (first) first.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  check("M1b: the COBI tab's detail rows carry no such link", doc.querySelectorAll(".cf-maxbtn").length === 0);
}

{
  // W3f (Sam, 2026-12-17): "add a link in the note to close the nc attestation note and open the How to meet it note".
  const { w, doc, T, M } = page();
  const real = T.maximizeInfo;
  T.maximizeInfo = (k) => Object.assign({}, real.call(T, k) || {}, { milestone: "transition", college: "Butte",
    label: "Priority 2 (NC)", prioLabel: "Priority 2 (NC)", asOf: "2026-12-17" });
  let asked = null;
  T.howToOpen = (kind, college) => { asked = kind + "|" + college; return true; };
  const why = doc.createElement("button");
  why.setAttribute("data-max-why", "1"); why.setAttribute("data-max-key", "zz");
  doc.body.appendChild(why);
  M.open("zz", why);
  const link = doc.querySelector(".mbar-body button.mbar-tohow");
  click(w, link);
  check("W3f: the noncredit attestation note's How to meet it closes the note and opens Priority 2's How to meet it",
    !!link && link.textContent === "How to meet it" && !M.isOpen() && asked === "nc_p2|Butte");
}
{
  // W5 (Sam, 2026-12-17): "on p1 and 2 how to max funding note, make the steps the same as the $0 funds note"; the
  // upload step adds "including high school articulated courses (Cx) and JSTs for all enrolled military".
  const { M } = page();
  const lis = (h) => { const d = new JSDOM("<div>" + h + "</div>").window.document; return Array.from(d.querySelectorAll("ol li")).map((li) => li.textContent); };
  ["applied", "transcribed"].forEach((ms, i) => {
    const m = { milestone: ms, college: "Butte", prioLabel: "Priority " + (i + 1) + " (CR)", maxFunds: 1000, actualFunds: 0 };
    const why = lis(M._whyHtml(m)), max = lis(M._html(m));
    check("W5" + "ab"[i] + ": credit Priority " + (i + 1) + "'s How to maximize funding lists the $0 note's steps",
      why.length === 4 && JSON.stringify(why) === JSON.stringify(max) && /Office Hours/.test(M._html(m)));
    check("W5" + "cd"[i] + ": its upload step names Credit by Exam (Cx), high school articulated courses (Cx) and JSTs for all enrolled military",
      /Credit by Exam \(Cx\) credit in the last two years, including high school articulated courses \(Cx\) and JSTs for all enrolled military\./.test(why[0]));
  });
}
{
  // W6: Butte has applied units (Priority 1 qualifies) and nothing transcribed (Priority 2 reads $0).
  const P = { Butte: { pe: 60, pe_u: 900, pa: 60, pa_u: 900, p3: 0, p3_u: 0 } };
  const { w, doc, T } = page(P);
  T._setShared({ participationDeadline: "2099-11-01", yearPriorities: { "1": {
    "0": { strategies: STRATS, metric_src: "pa_u" }, "1": { metric_src: "p3_u" } } } });
  T.render();
  click(w, rowOf(doc, "Butte").querySelector(".cplfund-caret"));
  const subs = Array.from(doc.querySelectorAll("#cplFundTable tr.cplfund-subrow")).filter((r) => {
    let q = r.previousElementSibling; while (q && !q.classList.contains("cplfund-row")) q = q.previousElementSibling;
    return q && q.querySelector(".cplfund-instname").textContent.trim() === "Butte"; });
  const p2 = subs.filter((r) => /Priority 2 \(CR\)/.test(r.textContent))[0];
  const p2Zero = !!p2 && Array.from(p2.querySelectorAll("td.c")).some((td) => /^\$0(\s|$)/.test(td.textContent.trim()));
  const p1 = subs.filter((r) => /Priority 1 \(CR\)/.test(r.textContent))[0];
  const p1Funded = !!p1 && Array.from(p1.querySelectorAll("td.c")).some((td) => /^\$[1-9]/.test(td.textContent.trim()));
  check("W6a: the fixture has Priority 1 qualified and Priority 2 at $0 (" + p1Funded + "/" + p2Zero + ")", p1Funded && p2Zero);
  check("W6b: that $0 Priority 2 row shows How to maximize funding and no Why are my qualified funds $0?",
    !!p2 && !!p2.querySelector(".cf-maxbtn") && !p2.querySelector(".cf-whybtn") && !doc.querySelector("#cplFundTable .cf-whybtn"));
}
finish();
