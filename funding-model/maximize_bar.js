/*
 * funding-model/maximize_bar.js — HOW TO MAXIMIZE FUNDING, a panel beside the institution table on the public funding
 * page (Sam, 2026-11-25). The team heard that newcomers to CPL "wanted to know what is moving and could move their
 * Funds Qualified so far"; Sam approved the mock ("sidebar looks great!") with the link on the priority's own line,
 * named "How to maximize funding", and a Get Help in Office Hours link to MAP's Get Involved page.
 *
 * A credit priority row in an institution's detail carries the link (cpl_funding.js maximizeBtnHtml, .cf-maxbtn,
 * data-max-key). The panel reads that row's figures from the model (CPL_FUNDING_TAB.maximizeInfo) and shows:
 *   Where you stand     a 0–100 bar (one bar, its number beside it: Sam, 2026-11-24), qualified of max, remaining.
 *   What the model counts  the priority's measure in the scenario's words, the institution's units, and roughly how
 *                       many more units reach the max where the units-to-FTES ratio is known.
 *   Next steps          the priority's recommended strategies. A strategy about the CPL landing page moves to
 *                       Already in place when the institution's landing page is on file; the rest stay as steps.
 *   Links               Get Help in Office Hours (MAP's Get Involved page) and Priority N Strategies (the Priority
 *                       Outcomes & Strategies section, #outcomes); minimum conditions links #requirements.
 *
 * The house sidebar rules (Sam, 2026-11-22 and 11-23): it opens beside the view, never over it (the page gives up its
 * width; below 900px it covers), resizes from its inner edge (drag, or the arrow keys on the grip) and stops where
 * 360px of the view is left, and its top row (the title and Close) stays put while its body scrolls. Inside COBI's
 * frame it sits in the visible part of the frame, as funding-model/college_bar.js does. Escape closes it and focus
 * returns to the link. Nothing is remembered across visits.
 */
(function () {
  "use strict";
  var doc = document;
  var MIN_W = 320, VIEW_LEFT = 360, NARROW = 900;
  var OFFICE_HOURS = "https://map.rccd.edu/get-involved/";
  // Sam, 2026-12-17: "for all cards, enlarge and bold the Get Help in Office Hours button and add a label to introduce
  // it, 'The easiest step: ' and add this below the button, 'The CPL Team can do most of the work for you:)'".
  function helpHtml() {
    return '<span class="mbar-help"><span class="mbar-help-lead">The easiest step: </span>' +
      '<a class="mbar-help-link" href="' + OFFICE_HOURS + '" target="_blank" rel="noopener">Get Help in Office Hours</a>' +
      '<span class="mbar-help-note">The CPL Team can do most of the work for you:)</span></span>';
  }
  // Sierra's mark, Mt Whitney's east-face ridge (sierra/whitney-mark.svg), as a blue ridgeline on the white panel
  // (Sam, 2026-11-25: "use the sierra logo with white background and blue ridgeline"). The white snow patch of her
  // navy version has nothing to show against white, so the line stands alone. A static string, never input.
  var SIERRA_RIDGE = '<svg viewBox="0 0 120 34" aria-hidden="true" focusable="false"><path d="M2 30 L12 25 21 17 29 9 ' +
    '35 4 40 1 43 6 46 4 49 9 52 7 55 11 59 15 63 19 66 22 70 18 73 20 76 15 79 13 82 16 85 20 90 24 97 27 105 29 118 30" ' +
    'fill="none" stroke="var(--heading, #082B61)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  var panel = null, body = null, title = null, opener = null, w = 460, curKey = null, curInfo = null;

  function outer() {
    try {
      var fe = window.frameElement;
      if (fe && window.parent && window.parent !== window && window.parent.document) return { fe: fe, win: window.parent };
    } catch (e) { /* another origin */ }
    return null;
  }
  function view() {
    var o = outer(), sy = window.scrollY || window.pageYOffset || 0;
    if (!o) return { framed: false, top: sy, height: window.innerHeight || 900 };
    var r = o.fe.getBoundingClientRect(), pvh = o.win.innerHeight || 900;
    var visTop = Math.max(0, -r.top), visBottom = Math.min(r.height, pvh - r.top);
    return { framed: true, top: sy + visTop, height: Math.max(200, visBottom - visTop) };
  }
  function vw() { return doc.documentElement.clientWidth || window.innerWidth || 1280; }
  function narrow() { return vw() < NARROW; }
  function clampW(v) { return Math.max(MIN_W, Math.min(Math.max(MIN_W, vw() - VIEW_LEFT), Math.round(v))); }

  function ensureCss() {
    if (doc.getElementById("mbar-css")) return;
    var st = doc.createElement("style");
    st.id = "mbar-css";
    st.textContent = [
      ".mbar{position:fixed; top:0; right:0; bottom:0; z-index:61; display:flex; background:var(--surface-opaque);",
      "  border-left:1px solid var(--border-strong); box-shadow:-6px 0 18px color-mix(in srgb, var(--text-strong) 12%, transparent)}",
      ".mbar[hidden]{display:none}",
      ".mbar-grip{flex:none; width:12px; padding:0; border:0; border-right:1px solid var(--border); background:var(--tint-cobalt);",
      "  cursor:col-resize; display:flex; align-items:center; justify-content:center; touch-action:none}",
      ".mbar-grip::before{content:''; height:44px; border-left:2px dotted var(--text-muted)}",
      ".mbar-in{flex:1; min-width:0; display:flex; flex-direction:column}",
      ".mbar-top{flex:none; display:flex; align-items:center; gap:12px; padding:10px 16px; border-bottom:1px solid var(--border)}",
      ".mbar-title{flex:1; min-width:0; margin:0; font-family:var(--serif); font-size:1.1rem; color:var(--heading, var(--text-strong))}",
      ".mbar-close{font:inherit; color:var(--cobalt); background:none; border:0; padding:0 2px; min-height:24px;",
      "  text-decoration:none; text-underline-offset:3px; cursor:pointer}",
      ":is(.mbar-close,.mbar-sierra,.mbar-tohow):is(:hover,:focus-visible){text-decoration:underline 2px}",
      ".mbar-body{flex:1; min-height:0; overflow:auto; padding:16px 20px 28px; font-size:.97rem; line-height:1.5; color:var(--text-body)}",
      ".mbar-body h3{margin:18px 0 6px; font-size:1rem; color:var(--heading, var(--text-strong))}",
      ".mbar-body h3:first-child{margin-top:0}",
      ".mbar-body p{margin:6px 0 0}",
      ".mbar-body ol, .mbar-body ul{margin:4px 0 0; padding-left:22px}",
      ".mbar-body li{margin:0 0 8px}",
      ".mbar-done{color:var(--text-muted)}",
      ".mbar-bar{display:flex; align-items:center; gap:10px}",
      ".mbar-track{flex:1; height:10px; border-radius:5px; background:var(--tint-cobalt); border:1px solid var(--border-strong); overflow:hidden}",
      ".mbar-fill{height:100%; background:var(--cobalt)}",
      ".mbar-pct{font-weight:700; font-variant-numeric:tabular-nums}",
      ".mbar-note{color:var(--text-muted)}",
      ".mbar-links{display:flex; flex-wrap:wrap; align-items:center; gap:6px 18px; margin-top:22px}",
      ".mbar-help{flex:1 0 100%; display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 8px}",
      ".mbar-help-lead{font-weight:700}.mbar-do{font-weight:700}",
      ".mbar-help-link{font-size:1.25em; font-weight:700}",
      ".mbar-help-note{flex:1 0 100%}",
      ".mbar-sierra{display:inline-flex; align-items:center; gap:6px; font:inherit; color:var(--cobalt); background:none; border:0;",
      "  padding:0 2px; min-height:24px; text-decoration:none; text-underline-offset:3px; cursor:pointer}",
      ".mbar-tohow{font:inherit; color:var(--cobalt); background:none; border:0; padding:0 2px; min-height:24px;",
      "  text-decoration:none; text-underline-offset:3px; cursor:pointer}",
      ".mbar-tohow:focus-visible{outline:3px solid var(--focus-ring); outline-offset:-2px}",
      ".mbar-sierra svg{flex:none; width:40px; height:12px; overflow:visible}",
      ".mbar-grip:focus-visible, .mbar-close:focus-visible, .mbar-links a:focus-visible, .mbar-sierra:focus-visible{outline:3px solid var(--focus-ring); outline-offset:-2px}",
      "body.mbar-on{padding-right:var(--mbar-w, 0px)}",
      "body.mbar-drag, body.mbar-drag *{cursor:col-resize !important; user-select:none}",
      "body.mbar-drag iframe{pointer-events:none}",
      "@media (max-width:899px){ body.mbar-on{padding-right:0} .mbar{left:0; width:auto !important} .mbar-grip{display:none} }",
      "@media print{ .mbar{display:none !important} body.mbar-on{padding-right:0} }"
    ].join("\n");
    doc.head.appendChild(st);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(v) { return "$" + Math.round(v || 0).toLocaleString("en-US"); }
  function num1(v) { return (Math.round((v || 0) * 10) / 10).toLocaleString("en-US"); }

  // The panel's words, from the row's figures alone.
  function html(m) {
    var pct = m.maxFunds > 0 ? Math.max(0, Math.min(100, Math.round(100 * m.actualFunds / m.maxFunds))) : 0;
    var out = [];
    out.push("<h3>Where you stand</h3>");
    if (m.maxFunds > 0) {
      out.push('<div class="mbar-bar"><div class="mbar-track" role="img" aria-label="' + pct + ' percent of the max">' +
        '<div class="mbar-fill" style="width:' + pct + '%"></div></div><span class="mbar-pct">' + pct + "%</span></div>");
      out.push("<p>" + esc(money(m.actualFunds) + " qualified of a " + money(m.maxFunds) + " max. " +
        money(Math.max(0, m.maxFunds - m.actualFunds)) + " remaining." +
        (m.withNc ? " Both include the noncredit share." : "")) + "</p>");
    } else {
      out.push("<p>This priority carries no funding for " + esc(m.college) + " in the published scenario.</p>");
    }
    if (m.gated) out.push('<p class="mbar-note">The figures show in gray until ' + esc(m.college) + " meets its " +
      (doc.getElementById("requirements") ? '<a href="#requirements" class="mbar-req">minimum conditions</a>' : "minimum conditions") +
      "; meeting them comes first.</p>");
    out.push("<h3>What the model counts</h3>");
    var counts = m.counts || m.measure;
    if (counts) out.push("<p>" + esc(counts) + (m.measure && m.measure !== counts ? " (MAP measure: " + esc(m.measure) + ")" : "") + ".</p>");
    if (m.none) out.push("<p>No units of this measure are in MAP for " + esc(m.college) + " yet, so it qualifies for none of this priority's funding.</p>");
    else if (m.units) out.push("<p>" + esc(m.units) + "</p>");
    if (m.actCount != null && m.maxCount > 0) {
      var gap = Math.max(0, m.maxCount - m.actCount), line;
      if (gap <= 0) line = "The max is reached: this priority counts up to 100%.";
      else if (m.inFtes) {
        line = num1(m.actCount) + " of the " + num1(m.maxCount) + " Max FTES.";
        if (m.unitsPerFtes) line += " About " + Math.ceil(gap * m.unitsPerFtes).toLocaleString("en-US") +
          " more units in MAP reach the max.";
      } else {
        line = Math.round(m.actCount).toLocaleString("en-US") + " of the " + Math.round(m.maxCount).toLocaleString("en-US") +
          " " + (m.countWord || "students") + " the max counts. About " + Math.ceil(gap).toLocaleString("en-US") + " more reach it.";
      }
      out.push('<p class="mbar-note">' + esc(line) + "</p>");
    }
    // Sam, 2026-12-17: "on p1 and 2 how to max funding note, make the steps the same as the $0 funds note--which are
    // simpler and less intimidating". Credit Priorities 1 and 2 list the $0 note's steps in place of the strategies.
    if (m.milestone === "applied" || m.milestone === "transcribed") {
      out.push(stepsHtml(whyParts(m).steps));
      return out.concat([linksHtml(m)]).join("");
    }
    var next = [], done = [];
    (m.strategies || []).forEach(function (s) {
      if (m.landingPage && /landing page/i.test(s) && /configure/i.test(s)) done.push(s); else next.push(s);
    });
    if (next.length) {
      out.push("<h3>Next steps for " + esc(m.college) + "</h3><ol>" +
        next.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>");
    }
    if (done.length) {
      out.push("<h3>Already in place</h3><ul class=\"mbar-done\">" +
        done.map(function (s) { return "<li>" + esc(s) + " (on file in MAP)</li>"; }).join("") + "</ul>");
    }
    // The priority's strategies on the page (Sam, 2026-11-25: "change the label to 'Priority 1 Strategies'").
    // Ask Sierra, with her mark (Sam, 2026-11-25: "add the sierra logo to the ask sierra link"), where the page carries
    // her side bar (../sierra/sidebar.js). She answers from the knowledge base, not the funding figures, so the
    // question is about the priority's work, not the college's numbers.
    out.push(linksHtml(m));
    return out.join("");
  }
  function linksHtml(m) {
    var stratLabel = (String(m.prioLabel || "").replace(/\s*\(.*$/, "") || "Priority") + " Strategies";
    var sierra = window.CPL_SIERRA_BAR && typeof window.CPL_SIERRA_BAR.ask === "function";
    return '<div class="mbar-links">' + helpHtml() +
      (doc.getElementById("outcomes") ? '<a href="#outcomes" class="mbar-strat">' + esc(stratLabel) + "</a>" : "") +
      (sierra ? '<button type="button" class="mbar-sierra">' + SIERRA_RIDGE +
        "Ask Sierra about this priority</button>" : "") + "</div>";
  }

  function build() {
    ensureCss();
    panel = doc.createElement("aside");
    panel.className = "mbar";
    panel.id = "maximizeBar";
    panel.hidden = true;
    panel.setAttribute("aria-labelledby", "mbarTitle");
    panel.innerHTML =
      '<button type="button" class="mbar-grip" role="separator" aria-orientation="vertical" aria-valuemin="' + MIN_W +
        '" aria-label="Resize the panel. Left and Right make it wider or narrower."></button>' +
      '<div class="mbar-in"><div class="mbar-top"><h2 class="mbar-title" id="mbarTitle" tabindex="-1"></h2>' +
      '<button type="button" class="mbar-close">Close</button></div><div class="mbar-body"></div></div>';
    doc.body.appendChild(panel);
    body = panel.querySelector(".mbar-body");
    title = panel.querySelector(".mbar-title");
    panel.querySelector(".mbar-close").addEventListener("click", close);
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape" || e.key === "Esc") close(); });
    body.addEventListener("click", function (e) {
      // Sam, 2026-12-17: "add a link in the note to close the nc attestation note and open the How to meet it note".
      var th = e.target && e.target.closest ? e.target.closest(".mbar-tohow") : null;
      if (th && curInfo) {
        var T2 = window.CPL_FUNDING_TAB, col = curInfo.college, back = opener;
        close();
        if (T2 && typeof T2.howToOpen === "function") T2.howToOpen("nc_p2", col, { surface: "funding", opener: back });
        return;
      }
      var sb = e.target && e.target.closest ? e.target.closest(".mbar-sierra") : null;
      if (sb && curInfo) {
        var q = "What can " + curInfo.college + " do to raise its CPL outcomes for " +
          String(curInfo.label || "").replace(/^Priority \d+ \(CR\):?\s*/, "") + "?";
        close();
        window.CPL_SIERRA_BAR.ask(q, sb);
        return;
      }
      var a = e.target && e.target.closest ? e.target.closest(".mbar-strat, .mbar-req") : null;
      if (!a) return;
      var sec = doc.getElementById(a.classList.contains("mbar-strat") ? "outcomes" : "requirements");
      var d = sec && sec.querySelector("details.fold");
      if (d && !d.open) d.open = true;
    });
    var grip = panel.querySelector(".mbar-grip");
    grip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); setW(w + 40); }
      else if (e.key === "ArrowRight") { e.preventDefault(); setW(w - 40); }
    });
    grip.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      var x0 = e.clientX, w0 = w;
      doc.body.classList.add("mbar-drag");
      function mv(ev) { setW(w0 + (x0 - ev.clientX)); }
      function up() {
        doc.body.classList.remove("mbar-drag");
        window.removeEventListener("pointermove", mv);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
      }
      window.addEventListener("pointermove", mv);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    });
    window.addEventListener("resize", function () { if (isOpen()) setW(w); });
    var o = outer();
    if (o) {
      o.win.addEventListener("scroll", place, true);
      o.win.addEventListener("resize", function () { if (isOpen()) setW(w); });
    }
  }

  // The landing-page bar along the bottom (college_bar.js) keeps its own room: the panel stops above it.
  function barRoom() {
    var B = window.CPL_COLLEGE_BAR;
    return (B && typeof B.isOpen === "function" && B.isOpen() && typeof B.height === "function") ? (B.height() || 0) : 0;
  }
  function place() {
    if (!panel || panel.hidden) return;
    var v = view(), room = barRoom();
    if (v.framed) {
      panel.style.position = "absolute";
      panel.style.top = Math.round(v.top) + "px";
      panel.style.bottom = "auto";
      panel.style.height = Math.max(200, v.height - room) + "px";
    } else {
      panel.style.position = "";
      panel.style.top = "";
      panel.style.height = "";
      panel.style.bottom = room ? room + "px" : "";
    }
  }
  function setW(v) {
    w = clampW(v);
    if (!panel) return;
    panel.style.width = w + "px";
    doc.body.style.setProperty("--mbar-w", (narrow() ? 0 : w) + "px");
    var g = panel.querySelector(".mbar-grip");
    if (g) g.setAttribute("aria-valuenow", String(w));
    place();
  }
  // WHY ARE MY QUALIFIED FUNDS $0? (Sam, 2026-12-17: "a very simple explanation and 3 steps to fix it"). One short
  // explanation and three steps for the priority's measure, read from the row's own figures. MAP's page updates
  // this figure every 24 hours, so every list ends on checking back after the next update.
  function usDate(iso) {
    var d = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    return d ? d[2] + "-" + d[3] + "-" + d[1] : "";
  }
  function whyParts(m) {
    var who = esc(m.college), pr = esc(String(m.prioLabel || "This priority").replace(/\s*\(.*$/, ""));
    // One timing wording with the page's top note (S835): every 24 hours from MAP.
    var next = "Check back after the next update. This page updates every 24 hours from MAP.";
    // Sam, 2026-12-17: "For cr priorities 1 and 2, make step 1. Upload the last two years the students who have been
    // awarded AP, IB, CLEP, and Credit by Exam credit. This will immediately improve priority 1 and 2 funding and will
    // establish a baseline for your college to build upon."
    // Sam, 2026-12-17: add after Credit by Exam (Cx) "including high school articulated courses (Cx) and JSTs for all
    // enrolled military".
    var UPLOAD_AWARDED = "Upload to MAP the students the college awarded AP, IB, CLEP and Credit by Exam (Cx) credit in the last two years, " +
      "including high school articulated courses (Cx) and JSTs for all enrolled military. " +
      "This will immediately improve Priority 1 and 2 funding and will establish a baseline for your college to build upon.";
    var say, steps;
    if (m.milestone === "applied") {
      // Sam, 2026-12-17: define applied credit ("basically approved articulated credit") and name the credit waiting
      // in MAP by MAP's own status, Needs Action (cpl_status_plan; MAP's others: In Process, Applied to CPL Plan, Not
      // Applicable). Most of a $0 college's eligible credit reads Needs Action; some colleges also hold In Process.
      say = pr + " counts applied credit (CPL the college has approved and added to a student's CPL Plan in MAP). " +
        "Applying credit does not transcribe it; it shows the credit the student could accept, if appropriate. " +
        "MAP shows no applied credit for " + who + " yet." + (m.eligible > 0 ? " It lists " +
        m.eligible.toLocaleString("en-US") + (m.eligible === 1 ? " student" : " students") +
        (m.eligibleUnits > 0 ? " with " + Math.round(m.eligibleUnits).toLocaleString("en-US") + " units of potential credit" : " with eligible CPL") +
        ", most of it marked Needs Action in MAP: waiting for the college's decision." : "");
      // Sam, 2026-12-17, on Feather River: "an easy step for them would be to set up their basic training default
      // credit and any easy (common crs) their jst holders have". Most eligible CPL waiting in MAP is military.
      // Sam, 2026-12-17: the steps are general advice, so each reads "If the college has not yet ..., then ...".
      // Sam, 2026-12-17: "the first recommendation should be to take Action on all articulated opportunities on all
      // student records in MAP (e.g., click Need Action on each credit recommendation and take Action".
      steps = [UPLOAD_AWARDED, "In MAP, open each credit recommendation marked Needs Action on your students' records and take action on it. " +
          "Credit you apply to a student's CPL Plan counts here after the next update, within 24 hours.",
        "If the college has not yet set up default credit for basic military training, set it up in MAP.",
        // Sam, 2026-12-17: "should not just focus on JST recs but all crs. MAP student intake shows a list of the most
        // common crs that students at the college hold. these are the ones they should consider articulating." Worded "consider articulating" (Sam, 2026-12-17).
        "If the college has not yet articulated the credit recommendations its students hold most often, consider articulating them. " +
          "MAP's Student Intake lists them, from every source, not only JSTs."];
    } else if (m.milestone === "transcribed") {
      say = pr + " counts the CPL units posted to students' transcripts. MAP shows no transcribed units for " + who + " yet.";
      steps = [UPLOAD_AWARDED, "Apply CPL units to students' records in MAP (Priority 1 counts these).",
        "Post the units to each student's transcript and mark them transcribed in MAP.", next];
    } else if (m.milestone === "exhibit") {
      // Sam, 2026-12-17: "take off redundant step 3 on nc $0 cards and just add in parens after daily update (tomorrow
      // morning)". Both noncredit cards end on the daily update, not on a separate check-back step.
      say = pr + " counts the exhibits in MAP built or adopted for " + who + "'s noncredit program. MAP shows none yet.";
      steps = ["In MAP, build an exhibit for a noncredit course, or adopt a statewide exhibit.",
        "Set the exhibit's mode of learning to Noncredit, or name the noncredit course it credits. " +
          "It counts after the next daily update (tomorrow morning)."];
    } else if (m.milestone === "transition") {
      // Sam, 2026-12-17: "use just card 2 for all instances by only showing the date done when there is one. on card 1
      // the step 1 is not correct--they don't choose one of the options, they just attest that they meet the commitment."
      say = pr + " counts a noncredit to credit transition commitment that the college attests to on this page." +
        (m.attested ? " " + who + "'s attestation was received " + esc(usDate(m.attested)) + "." : "");
      // Sam, 2026-12-17: "we only need 1 step for the nc attestation note and we don't need to call it a step, we
      // just instruct them to do the attestation". One instruction, no heading, no numbered list.
      steps = ["Attest for Priority 2 on your row that the college meets the commitment" +
          (m.attested ? " (done " + usDate(m.attested) + ")" : "") + ". The funds show right away."];
    } else {
      say = pr + " counts " + esc(m.counts || m.measure || "an outcome recorded in MAP") + ". MAP shows none for " + who + " yet.";
      steps = ["Read How to maximize funding for this priority's strategies.", "Record the outcome in MAP.", next];
    }
    return { say: say, steps: steps };
  }
  function stepsHtml(steps) {
    return "<h3>" + (["One step", "Two steps", "Three steps", "Four steps", "Five steps"][steps.length - 1] || "Steps") + "</h3><ol>" +
      steps.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>";
  }
  function whyHtml(m) {
    var who = esc(m.college), wp = whyParts(m), say = wp.say, steps = wp.steps;
    var out = ["<p>" + say + "</p>"];
    if (m.gated) out.push('<p class="mbar-note">' + who + " also has minimum conditions to meet before its funds count.</p>");
    if (m.milestone === "transition") {
      out.push('<p class="mbar-do">' + esc(steps[0]) + "</p>");
      out.push('<p><button type="button" class="mbar-tohow" aria-haspopup="dialog">How to meet it</button></p>');
    }
    else out.push(stepsHtml(steps));
    out.push('<div class="mbar-links">' + helpHtml() + "</div>");
    return out.join("");
  }

  function isOpen() { return !!panel && !panel.hidden; }

  function open(key, from) {
    var T = window.CPL_FUNDING_TAB;
    var m = T && typeof T.maximizeInfo === "function" ? T.maximizeInfo(key) : null;
    if (!m) return false;
    if (!panel) build();
    opener = from || null;
    curKey = key;
    curInfo = m;
    var why = !!(from && from.getAttribute && from.getAttribute("data-max-why"));
    title.textContent = why ? "Why are my qualified funds $0? · " + m.label : m.college + " · " + m.label;
    body.innerHTML = why ? whyHtml(m) : html(m);
    body.scrollTop = 0;
    panel.hidden = false;
    doc.body.classList.add("mbar-on");
    setW(w);
    try { title.focus({ preventScroll: true }); } catch (e) { title.focus(); }
    return true;
  }
  function close() {
    if (!isOpen()) return;
    panel.hidden = true;
    curKey = null;
    doc.body.classList.remove("mbar-on");
    var back = opener;
    opener = null;
    if (back && !doc.body.contains(back)) {
      // The table redrew: the same priority's link in the open detail, found by its label.
      var lab = back.getAttribute("data-max-label");
      back = null;
      Array.prototype.some.call(doc.querySelectorAll(".cf-maxbtn[data-max-label]"), function (b) {
        if (b.getAttribute("data-max-label") === lab && b.offsetParent !== null) { back = b; return true; }
        return false;
      });
    }
    if (back && typeof back.focus === "function") back.focus();
  }

  // One listener for every row's link. The row's own click (open or close the detail) does not fire for it.
  doc.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest(".cf-maxbtn[data-max-key]") : null;
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    open(b.getAttribute("data-max-key"), b);
  }, true);

  window.CPL_MAXIMIZE_BAR = {
    open: open, close: close, isOpen: isOpen,
    width: function () { return w; }, setWidth: setW,
    key: function () { return curKey; },
    _whyHtml: whyHtml,
    _html: html
  };
})();
