/* College Collections procedures and database schema: the tools and the steps, on one line from the sources to the live page (Sam, 2026-12-26:
   "a visual schematic ... showing the tech stack and procedures we are using for College Collections. Should look high tech, minimalistic, and
   use semi non-technical lingo"). Loaded on the press; drawn as a dialog over the page. The words keep his style of the same day: direct,
   descriptive statements, with none that opens on How, What or Where (tests/cc_how_it_works.test.js reads every line). */
(function () {
  "use strict";
  var STAGES = [
    { id: "sources", name: "Sources", who: "Colleges and partners", line: "Original records kept by colleges and state systems",
      tools: ["COCI", "Catalogs", "Course outlines", "MAP", "C-ID", "ACE"],
      steps: [["Faculty authorship", "Courses and programs written by college faculty and approved by local curriculum committees"],
        ["Statewide inventory", "Approved courses and programs recorded in COCI, the Chancellor\u2019s Office Curriculum Inventory"],
        ["Authoritative originals", "College records always preserved as authoritative, with a link back to each original"],
        ["Partner records", "Adult schools, the California Virtual Campus, the Program Pathways Mapper and state agencies, each with a part of the whole"]] },
    /* Sam, 2026-12-26: "add in the connections step. this will be a big one later as we can move from manual collections to api integrations" */
    { id: "connect", name: "Connect", who: "Partner systems", line: "Partner systems linked one by one",
      tools: ["Public pages", "Shared files", "APIs, growing"],
      steps: [["Current connections", "Most sources read from public pages and shared files, with MAP and CareerOneStop already connected by API"],
        ["Direct connections", "APIs for system-to-system exchange, so each change arrives by itself with no copying by hand"],
        ["Upcoming connections", "The California Virtual Campus (CVC), the Program Pathways Mapper and ASSIST"],
        ["Time returned to people", "Hours spent gathering records shifted to aligning courses and awarding credit"]] },
    { id: "collect", name: "Collect", who: "Automation", line: "New and changed records read on a nightly schedule",
      tools: ["GitHub Actions", "Python", "Cloudflare Worker"],
      steps: [["Scheduled reading", "Public catalogs, course outlines and state files read by automated jobs"],
        ["Evidence preserved", "Original words, source link and date saved with every record"],
        ["Confidence scoring", "Every record scored from 0 to 100, with low scores kept in view"],
        ["Gap reporting", "Skipped records counted and named"]] },
    { id: "store", name: "Store", who: "Database", line: "One shared database with every version kept",
      tools: ["Supabase", "Postgres", "Git"],
      steps: [["Shared database", "Collected records and curated decisions held in one Postgres database, hosted on Supabase"],
        ["Row-level security", "Public records open to all, with sign-in required to save"],
        ["Version history", "Every version of the code and data files kept in Git"],
        ["Reversible changes", "Prior values saved before a bulk change, for a full undo"]] },
    { id: "align", name: "Align", who: "Rules and AI", line: "Equivalent courses matched across colleges",
      tools: ["Python rules", "Claude", "M-IDs"],
      steps: [["Side-by-side comparison", "Titles, descriptions and learning outcomes compared course by course"],
        ["State numbering first", "C-ID and common course numbers used as the reference, with an M-ID assigned where none exists"],
        ["AI recommendations", "Proposed matches presented with their evidence and a confidence score"],
        ["Connected pathways", "Courses linked to programs, credentials, exhibits and credit recommendations"]] },
    { id: "curate", name: "Curate", who: "People", line: "Uncertain matches decided by people",
      tools: ["AI Assist", "Sign-in", "Undo"],
      steps: [["Prioritized work", "Most useful decisions placed first by AI Assist"],
        ["Rounds of ten", "Short rounds of ten decisions, each with its evidence"],
        ["Human authority", "A person\u2019s decision always ranked above the machine\u2019s"],
        ["Reversible saves", "Every save open to undo, with its reviewer, date and prior value on record"]] },
    { id: "publish", name: "Publish", who: "Tests and review", line: "Tested changes published with no web server to run",
      tools: ["GitHub Pages", "JavaScript"],
      steps: [["Open proposals", "Every code change posted as a pull request, open for anyone to read"],
        ["Automated testing", "Data, pages and accessibility covered by automated tests"],
        ["Independent review", "Higher-risk changes reviewed by Grok Bot before they merge"],
        ["Nightly monitoring", "Live pages clicked through every night, with anything broken reported"]] }
  ];
  /* Sam, 2026-12-26: "add in what we are doing for security, privacy, and accessibility". Each line was checked on the live system that day. */
  var SUPPORTS = [
    { id: "security", name: "Security",
      steps: [["Row-level security", "Access rules enforced on every table in the database"],
        ["Reviewer sign-in", "Decisions saved only by approved, signed-in reviewers"],
        ["Protected keys", "Passwords and keys stored outside the code, with every change scanned for an exposed one"],
        ["Vulnerability monitoring", "Code and the tools it depends on scanned, with alerts for weak spots"]] },
    { id: "privacy", name: "Privacy",
      steps: [["Course records only", "Courses, programs and credentials listed on these pages, and never a student\u2019s record"],
        ["Student totals", "Students counted as totals elsewhere in COBI, with small groups shown only as fewer than ten"],
        ["Private contact details", "Curator email addresses kept out of public view"],
        ["Published sources", "Most records drawn from pages and files already published by colleges and the state"]] },
    { id: "accessibility", name: "Accessibility",
      steps: [["Measured standard", "Every view measured against WCAG 2.2 AA for contrast, size, focus and labels"],
        ["Keyboard and screen reader access", "Every control reachable by keyboard and named for screen readers"],
        ["Meaning beyond color", "Meaning carried by words and supported by color"],
        ["Adaptable display", "Light, dark and phone layouts checked, with motion reduced on request"]] }
  ];
  /* The database view. Tables, keys and access as read on the live database, 2026-12-26. A key: its column in each table, and the table it is home to. */
  var KEYS = [
    { id: "code", name: "course_code", home: "chatbox_college_courses", says: "Local course naming: the subject and number assigned by each college." },
    { id: "course", name: "course_control_number", home: "chatbox_college_courses", says: "State course numbering: one number for each course at each college." },
    { id: "program", name: "program_control_number", home: "coci_college_programs", says: "State program numbering: one number for each program at each college." },
    { id: "mid", name: "M-ID", home: "unified_courses", says: "Common course numbering: one number shared by equivalent local courses." },
    { id: "exhibit", name: "exhibit_id", home: "map_ace_exhibit_titles", says: "MAP exhibit numbering: one number for each exhibit." },
    { id: "credential", name: "unified_title", home: "chatbox_credentials", says: "Common credential naming: one title across every college\u2019s local wording." },
    { id: "college", name: "college", home: "program_source_registry", says: "College of record: the college that keeps the original." }
  ];
  var PUB = "public read", REV = "reviewers save", JOB = "jobs only", GIT = "file in Git";
  var GROUPS = [
    { name: "Programs", tables: [
      { t: "program_source_registry", who: PUB, pk: ["college"], on: { college: "college" }, more: "catalog_url, catalog_year" },
      { t: "coci_college_programs", who: PUB, pk: ["id"], on: { program: "control_number", college: "college" }, more: "award, cip_code, status" },
      { t: "program_requirement_records", who: PUB, pk: ["college", "control_number"], on: { program: "control_number", college: "college" }, more: "record jsonb, checks jsonb" }] },
    { name: "Courses", tables: [
      { t: "coci_program_courses", who: PUB, pk: ["college", "program_control_number", "course_control_number"], on: { program: "program_control_number", code: "course_code", course: "course_control_number", college: "college" }, more: "units, cid" },
      { t: "chatbox_college_courses", who: PUB, pk: ["id"], on: { code: "subject + course_number", course: "control_number", college: "college" }, more: "course_title, units, credit_type" },
      { t: "course_outcomes", who: PUB, pk: ["id"], on: { code: "course_code", college: "college" }, more: "outcomes jsonb, source_url" }] },
    { name: "Common courses", tables: [
      { t: "unified_courses", who: GIT, pk: ["mid"], on: { mid: "mid", code: "members[].code", college: "members[].college" }, more: "title, units" },
      { t: "receipts", who: GIT, pk: ["file name"], on: {}, more: "rows added, prior values, undo step" }] },
    { name: "Decisions", tables: [
      { t: "kb_curation", who: REV, pk: ["course_id", "field"], on: { mid: "course_id", credential: "course_id" }, more: "value, reviewed_at, validated_at" },
      { t: "cr_reference_decisions", who: REV, pk: ["group_key"], on: {}, more: "decision, canonical, members jsonb" }] },
    { name: "Credentials", tables: [
      { t: "chatbox_credentials", who: PUB, pk: ["unified_title"], on: { credential: "unified_title" }, more: "issuer, cpl_types[]" },
      { t: "chatbox_credential_recs", who: PUB, pk: ["unified_title"], on: { credential: "unified_title" }, more: "recs jsonb" },
      { t: "chatbox_exhibits", who: JOB, pk: ["id"], on: { exhibit: "exhibit_id", college: "college" }, more: "exhibit_title, courses[]" },
      { t: "map_ace_exhibit_titles", who: PUB, pk: ["exhibit_id"], on: { exhibit: "exhibit_id" }, more: "title, cpl_type_code" },
      { t: "map_ace_catalog_cr", who: PUB, pk: ["exhibit_id", "cr_md5"], on: { exhibit: "exhibit_id" }, more: "first_seen, last_seen" }] }
  ];
  /* The register's own principle comes first: colleges are locally governed. The register is a draft, and the page says so. */
  var GOVERN = [
    ["College authority", "College records always preserved as authoritative, with local decisions referenced and never replaced"],
    ["Decision register", "Each decision, its decision maker and its effects listed in a register, now in draft"],
    ["Source lineage", "Source, link and date kept with every collected record"],
    ["Data quality", "A confidence score from 0 to 100 and a plain flag on each record, with skipped records counted"],
    ["Change control", "A plan and an undo receipt required for every bulk change, with table changes reviewed before they are applied"],
    ["Access levels", "Public reading, reviewer saving and automated loading, each with its own permission"]
  ];
  /* Sam, 2026-12-26: "note in the dba schema how you and cobix collaborate and interact through the procedures". Internal names stay off the page. */
  var CHANGE = [
    ["Human direction", "Each ruling recorded in the person\u2019s own words, with its date, before work begins"],
    ["Claude Code development", "Shared memory read, plan posted on an open thread, and work completed on a separate copy"],
    ["Automated testing", "Every related test run before a review is requested"],
    ["Grok Bot review", "Independent run of the exact version submitted, with a clear verdict or a list of fixes"],
    ["Automated merging", "Merges by workflow after tests and any required review, never by the AI that wrote the change"],
    ["Live verification", "Live table or page checked after release, with each finding carried into the next change"]
  ];
  /* Sam, 2026-12-26: "add a ... section that spells out any gaps we need to fill. if there are any ongoing security and privacy check procedures we
     use or should use, note them"; then "good call on the security vulnerabilities out of public eye!" The page opens for anyone, so the gaps here are
     general ones. A security or privacy weakness goes to a person in private and never here. */
  var CHECKS = [
    ["Every change", "Secret scan, access-rule tests and privacy tests run before a merge"],
    ["Every merge", "Code scanned for known weak patterns"],
    ["Every four hours", "Live data checked against its own rules"],
    ["Every night", "Live pages clicked through by an automated browser"],
    ["Every week", "Outside software checked for security updates"],
    ["To add", "Quarterly access review, yearly restore drill and yearly outside security review"]
  ];
  var GAPS = [
    ["Decision owners", "Register still in draft, with most owners yet to be named"],
    ["Direct connections", "Most sources still read from public pages, so a redesigned page can interrupt a collection"],
    ["Learning outcomes", "Outcomes still to collect for part of the statewide course list"],
    ["Faculty adoption", "M-IDs still in staging, with faculty workgroup review ahead"],
    ["Human review", "Proposed matches still waiting for a person\u2019s decision"],
    ["Accessibility testing", "Full measurement still started by hand before each release"]
  ];
  /* Sam, 2026-12-26: "don't forget the cloudflair role and any other dependent services". Each role as the code uses it. */
  var SERVICES = [
    ["GitHub", "Code and data files, scheduled jobs and page hosting"],
    ["Supabase", "Postgres database, sign-in and small server functions"],
    ["Cloudflare", "One Worker for MAP dashboard figures, reviewer-requested rebuilds and AI key protection"],
    ["AI models", "Claude for reading and comparison, with Grok as an independent second reader of program pages"],
    ["Partner APIs", "Exhibits and credit records from MAP, and certifications from CareerOneStop"],
    ["Service interruptions", "Last good build kept online, with an alert for every failed job"]
  ];
  var BANDS = [{ id: "governance", name: "Data governance", steps: GOVERN }, { id: "change", name: "Change procedures", steps: CHANGE }, { id: "checks", name: "Security and privacy checks", steps: CHECKS }, { id: "gaps", name: "Gaps to fill", steps: GAPS }, { id: "services", name: "Supporting services", steps: SERVICES }];
  var MIX = function (n) { return "color-mix(in srgb,var(--on-seal-blue) " + n + "%,var(--seal-blue))"; }, SUN = "var(--cmn-sun-beam,var(--cmn-sun))";
  function css() {
    if (document.getElementById("commons-how-css")) return;
    var s = document.createElement("style"); s.id = "commons-how-css";
    s.textContent = [
      ".how{box-sizing:border-box;width:min(1260px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:hidden;margin:auto;padding:0;border:0;border-radius:12px;background-color:var(--seal-blue);color:var(--on-seal-blue);box-shadow:0 28px 80px color-mix(in srgb,var(--seal-blue) 60%,transparent);}",
      ".how::backdrop{background:color-mix(in srgb,var(--seal-blue) 45%,transparent);}",
      ".how-in{position:relative;display:flex;flex-direction:column;box-sizing:border-box;max-height:calc(100dvh - 32px);}",
      ".how-grid{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(" + MIX(22) + " 1px,transparent 1.4px);background-size:24px 24px;-webkit-mask-image:linear-gradient(200deg,#000,transparent 62%);mask-image:linear-gradient(200deg,#000,transparent 62%);}",
      ".how-top{position:relative;display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:32px 44px 0;}.how h3{margin:0;font-family:'Playfair Display',Georgia,serif;font-size:34px;line-height:42px;font-weight:700;color:var(--on-seal-blue);}",
      ".how-close{background:none;border:0;padding:4px 0;min-height:24px;font:inherit;font-size:14px;color:var(--on-seal-blue);text-decoration:underline;text-underline-offset:3px;cursor:pointer;}",
      ".how-sub{position:relative;margin:4px 44px 0;font-size:16px;line-height:24px;color:" + MIX(86) + ";}",
      ".how-body{position:relative;overflow:auto;min-height:0;padding:38px 44px 32px;}",
      ".how-flow{position:relative;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));}.how-stage{display:contents;}.how-stage>h4{margin:0;grid-row:1;font:inherit;}",
      ".how-track{position:absolute;left:0;right:0;top:37px;height:1px;background:linear-gradient(90deg," + SUN + "," + MIX(46) + " 12%," + MIX(46) + " 88%," + SUN + ");overflow:hidden;}",
      ".how-track::after{content:\"\";position:absolute;top:0;left:0;width:16%;height:1px;background:linear-gradient(90deg,transparent," + SUN + ");box-shadow:0 0 10px 1px " + SUN + ";animation:how-run 7s linear infinite;}@keyframes how-run{from{transform:translateX(-100%)}to{transform:translateX(725%)}}",
      ".how-b{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;box-sizing:border-box;width:100%;height:100%;padding:0 16px 24px 0;background:none;border:0;border-radius:6px;font:inherit;text-align:left;color:inherit;cursor:pointer;}",
      ".how-who{display:block;font-size:13px;line-height:18px;color:" + MIX(78) + ";}",
      ".how-dot{display:block;box-sizing:border-box;width:15px;height:15px;margin:11px 0 16px;border:1.5px solid " + SUN + ";border-radius:50%;background:var(--seal-blue);}",
      ".how-name{display:block;font-size:23px;line-height:29px;font-weight:600;text-decoration:underline;text-decoration-thickness:1px;text-decoration-color:" + MIX(50) + ";text-underline-offset:5px;}",
      ".how-line{display:block;margin-top:8px;font-size:15px;line-height:22px;color:" + MIX(90) + ";}",
      ".how-tools{display:block;margin-top:10px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:20px;color:" + SUN + ";}.how-tools span{display:block;}",
      ".how-b[aria-expanded=true] .how-dot{background:" + SUN + ";box-shadow:0 0 0 6px color-mix(in srgb," + SUN + " 20%,transparent),0 0 26px 4px color-mix(in srgb," + SUN + " 45%,transparent);}.how-b[aria-expanded=true] .how-name{text-decoration-color:" + SUN + ";text-decoration-thickness:2px;}",
      ".how-b[aria-expanded=true]::after{content:\"\";position:absolute;left:0;bottom:-1px;width:calc(100% - 28px);height:2px;background:" + SUN + ";}",
      ".how-b:hover .how-name{text-decoration-color:" + SUN + ";}.how button:focus-visible{outline:2px solid " + SUN + ";outline-offset:4px;}",
      ".how-panel{grid-row:3;grid-column:1/-1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:28px;padding:24px 0 4px;border-top:1px solid " + MIX(30) + ";}.how-panel[hidden]{display:none;}",
      ".how-step h5{margin:0;font-size:16px;line-height:22px;font-weight:600;color:var(--on-seal-blue);}.how-step p{margin:5px 0 0;font-size:15px;line-height:22px;color:" + MIX(88) + ";}",
      ".how-foot{margin:26px 0 0;font-size:15px;line-height:22px;color:" + MIX(86) + ";}",
      "@media (max-width:1000px){.how-top{padding:22px 20px 0;}.how-sub{margin:4px 20px 0;}.how h3{font-size:27px;line-height:34px;}.how-body{padding:24px 20px 24px;}.how-flow{display:block;padding-left:30px;}.how-track{display:none;}.how-stage>*{position:relative;}.how-stage>*::before{content:\"\";position:absolute;left:-23px;top:0;bottom:0;width:1px;background:" + MIX(46) + ";}.how-track+.how-stage>h4::before{top:8px;}.how-b{height:auto;padding:0 0 18px;}.how-b[aria-expanded=true]::after{display:none;}.how-dot{position:absolute;left:-30px;top:6px;margin:0;}.how-tools span{display:inline;}.how-tools span+span::before{content:\" \\00b7\\00a0\";}.how-panel{grid-template-columns:minmax(0,1fr);gap:14px;padding:2px 0 24px;border-top:0;}}",
      ".how-acts{display:flex;gap:22px;align-items:baseline;flex:none;}",
      ".how-flow>.how-panel,.how-stage>.how-panel{border-top:0;padding-top:4px;}.how-base{grid-row:2;grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 34px;padding:13px 0 15px;border-top:1px solid " + MIX(30) + ";}.how-base p{margin:0;font-size:13px;line-height:22px;color:" + MIX(78) + ";}.how-base h4{margin:0;font:inherit;}",
      ".how-sup{padding:2px 0;min-height:26px;background:none;border:0;font:inherit;font-size:17px;line-height:22px;font-weight:600;color:inherit;cursor:pointer;text-decoration:underline;text-decoration-thickness:1px;text-decoration-color:" + MIX(50) + ";text-underline-offset:5px;}.how-sup:hover{text-decoration-color:" + SUN + ";}.how-sup[aria-expanded=true]{color:" + SUN + ";text-decoration-color:" + SUN + ";text-decoration-thickness:2px;}",
      ".how-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;}.how-view[hidden]{display:none;}",
      ".how-keys{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 26px;margin:0 0 6px;}.how-keys p{margin:0;font-size:13px;line-height:24px;color:" + MIX(78) + ";}.how-key{padding:2px 0;min-height:26px;background:none;border:0;font-size:13.5px;line-height:22px;color:var(--on-seal-blue);cursor:pointer;text-decoration:underline;text-decoration-color:" + MIX(50) + ";text-underline-offset:5px;}.how-key[aria-pressed=true]{font-weight:700;text-decoration-color:" + SUN + ";text-decoration-thickness:2px;}",
      ".how-says{margin:0 0 12px;font-size:15px;line-height:22px;min-height:22px;color:" + MIX(90) + ";}",
      ".how-db{position:relative;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0 28px;}.how h3:focus{outline:none;}.how-says .how-code{font-size:12.5px;}#how-v-database{margin-top:-18px;}.how-db h4{margin:0 0 7px;font-size:16px;line-height:22px;font-weight:600;}.how-wires{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;}.how-wires path{fill:none;stroke:" + MIX(28) + ";stroke-width:1;}.how-wires path.on{stroke:" + SUN + ";stroke-width:1.6;}",
      ".how-t{position:relative;box-sizing:border-box;margin:0 0 7px;padding:5px 9px 6px;border:1px solid " + MIX(34) + ";border-radius:5px;background:color-mix(in srgb,var(--on-seal-blue) 6%,var(--seal-blue));font-size:11.5px;line-height:16px;overflow-wrap:anywhere;}.how-t[data-on]{border-color:" + SUN + ";box-shadow:0 0 18px color-mix(in srgb," + SUN + " 22%,transparent);}",
      ".how-t h5{margin:0;font:inherit;font-weight:600;color:var(--on-seal-blue);}.how-t p{margin:0;color:" + MIX(80) + ";}.how-t b{font-weight:400;color:" + SUN + ";}.how-t .how-acc{font-family:'Source Sans 3','Source Sans Pro',system-ui,sans-serif;font-size:12px;color:" + MIX(80) + ";}",
".how-six.how-nums .how-step h5{font-size:25px;line-height:30px;font-variant-numeric:tabular-nums;}.how-when{grid-column:1/-1;margin:-6px 0 0;font-size:13px;line-height:18px;color:" + MIX(78) + ";}",
      ".how-bands{margin-top:6px;padding:9px 0 9px;}.how-six{grid-template-columns:repeat(6,minmax(0,1fr));gap:18px 24px;padding:0;border-top:0;}.how-six .how-step h5{font-size:15px;line-height:20px;}.how-six .how-step p{margin-top:3px;font-size:13.5px;line-height:19px;}",
      "@media (max-width:1000px){.how-top{flex-wrap:wrap;}.how-base{margin-left:-30px;}.how-flow>.how-panel{margin-left:-30px;}.how-db,.how-six{grid-template-columns:minmax(0,1fr);}.how-bands{margin-left:0;}.how-db h4{margin-top:12px;}.how-wires{display:none;}.how-t{font-size:12.5px;line-height:19px;}}",
      "@media (prefers-reduced-motion:reduce){.how-track::after{animation:none;display:none;}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") n.textContent = attrs[k]; else if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { n.appendChild(k); });
    return n;
  }
  function panel(x) {
    return el("div", { class: "how-panel", id: "how-p-" + x.id, role: "region", "aria-labelledby": "how-b-" + x.id, hidden: "" },
      x.steps.map(function (y) { return el("div", { class: "how-step" }, [el("h5", { text: y[0] }), el("p", { text: y[1] })]); }));
  }
  /* The first drawing: seven steps on one line, three supports under them, and one procedure open at a time. */
  function flowView(first) {
    var all = STAGES.concat(SUPPORTS), v;
    function pick(id) {
      all.forEach(function (s) {
        var on = s.id === id;
        v.querySelector("#how-b-" + s.id).setAttribute("aria-expanded", on ? "true" : "false");
        v.querySelector("#how-p-" + s.id).hidden = !on;
      });
    }
    function word(s, cls, kids) {
      var b = el("button", { type: "button", class: cls, id: "how-b-" + s.id, "aria-expanded": "false", "aria-controls": "how-p-" + s.id }, kids);
      b.addEventListener("click", function () { pick(s.id); });
      return el("h4", {}, [b]);
    }
    v = el("div", { class: "how-view", id: "how-v-flow" }, [el("div", { class: "how-flow" }, [el("div", { class: "how-track", "aria-hidden": "true" })].concat(STAGES.map(function (s) {
      return el("div", { class: "how-stage" }, [word(s, "how-b", [
        el("span", { class: "how-who", text: s.who }), el("span", { class: "how-dot", "aria-hidden": "true" }), el("span", { class: "how-name", text: s.name }),
        el("span", { class: "how-line", text: s.line }), el("span", { class: "how-tools" }, s.tools.map(function (t) { return el("span", { text: t }); }))]), panel(s)]);
    }), [el("div", { class: "how-base" }, [el("p", { text: "Built into every step" })].concat(SUPPORTS.map(function (s) { return word(s, "how-sup", [el("span", { text: s.name })]); })))], SUPPORTS.map(panel))),
      el("p", { class: "how-foot", text: "Every decision carried into the next nightly build, for a collection that improves daily" })]);
    pick(first || "sources");
    return v;
  }
  /* The second drawing: the tables, the keys that join them, and how the data is governed. A key lights every table it joins. */
  function dbView() {
    var key = KEYS[0], bands = BANDS, tables = [].concat.apply([], GROUPS.map(function (g) { return g.tables; })), wires = document.createElementNS("http://www.w3.org/2000/svg", "svg"), v;
    wires.setAttribute("class", "how-wires"); wires.setAttribute("aria-hidden", "true");
    function card(name) { return v.querySelector('[data-t="' + name + '"]'); }
    function draw() {
      var box = wires.getBoundingClientRect(); while (wires.firstChild) wires.removeChild(wires.firstChild);
      if (!box.width) return;
      KEYS.slice().sort(function (a, b) { return (a === key) - (b === key); }).forEach(function (k) {
        if (k.id === "college" && k !== key) return;   /* nearly every table names its college; its lines show when it is chosen */
        var h = card(k.home).getBoundingClientRect();
        tables.forEach(function (t) {
          if (!t.on[k.id] || t.t === k.home) return;
          var c = card(t.t).getBoundingClientRect(), right = c.left > h.right, same = Math.abs(c.left - h.left) < 4;
          var x1 = (right ? h.right : h.left) - box.left, y1 = h.top + h.height / 2 - box.top, x2 = (same || right ? c.left : c.right) - box.left, y2 = c.top + c.height / 2 - box.top;
          var bend = same ? -20 : (x2 - x1) / 2, p = document.createElementNS("http://www.w3.org/2000/svg", "path");
          p.setAttribute("d", "M" + x1 + " " + y1 + "C" + (x1 + bend) + " " + y1 + " " + (same ? x2 - 20 : x2 - bend) + " " + y2 + " " + x2 + " " + y2);
          if (k === key) p.setAttribute("class", "on");
          wires.appendChild(p);
        });
      });
    }
    /* Sam, 2026-12-26: "add in any metrics to dba view ... how many sessions we've run". Counted at each publish (kb/_build_how_numbers.py). */
    function numbers(d) {
      var rows = ((d && d.rows) || []).filter(function (r) { return typeof r.n === "number" && r.says; });
      if (!rows.length || !d.counted_at || bands.length > BANDS.length) return;
      var x = { id: "numbers", name: "Key figures", steps: rows.map(function (r) { return [r.n.toLocaleString("en-US"), r.says]; }) }, p = panel(x), when = new Date(d.counted_at);
      p.className = "how-panel how-six how-nums";
      p.appendChild(el("p", { class: "how-when", text: "Counted at last publication, " + when.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" }) }));
      bands = bands.concat([x]); v.querySelector(".how-bands").appendChild(bandWord(x)); v.appendChild(p);
    }
    function bandWord(x) {
      var b = el("button", { type: "button", class: "how-sup", id: "how-b-" + x.id, "aria-expanded": "false", "aria-controls": "how-p-" + x.id }, [el("span", { text: x.name })]);
      b.addEventListener("click", function () { band(x.id); }); return el("h4", {}, [b]);
    }
    function band(id) {
      bands.forEach(function (x) { var on = x.id === id; v.querySelector("#how-b-" + x.id).setAttribute("aria-expanded", on ? "true" : "false"); v.querySelector("#how-p-" + x.id).hidden = !on; });
    }
    function choose(k) {
      key = k;
      var on = tables.filter(function (t) { return t.on[k.id]; });
      tables.forEach(function (t) { if (t.on[k.id]) card(t.t).setAttribute("data-on", ""); else card(t.t).removeAttribute("data-on"); });
      KEYS.forEach(function (x) { v.querySelector("#how-k-" + x.id).setAttribute("aria-pressed", x === k ? "true" : "false"); });
      var says = v.querySelector(".how-says"); says.textContent = k.says + " Tables joined: ";
      on.forEach(function (t, i) { says.appendChild(el("span", { class: "how-code", text: t.t })); says.appendChild(document.createTextNode(i === on.length - 1 ? "." : i === on.length - 2 ? " and " : ", ")); });
      draw();
    }
    v = el("div", { class: "how-view", id: "how-v-database", hidden: "" }, [
      el("div", { class: "how-keys", role: "group", "aria-label": "Keys" }, [el("p", { text: "Keys" })].concat(KEYS.map(function (k) {
        var b = el("button", { type: "button", class: "how-key how-code", id: "how-k-" + k.id, "aria-pressed": "false", text: k.name });
        b.addEventListener("click", function () { choose(k); }); return b;
      }))), el("p", { class: "how-says", role: "status" }),
      el("div", { class: "how-db" }, [wires].concat(GROUPS.map(function (g) {
        return el("div", {}, [el("h4", { text: g.name })].concat(g.tables.map(function (t) {
          var joins = Object.keys(t.on).map(function (k) { return t.on[k]; }).filter(function (c, i, a) { return t.pk.indexOf(c) < 0 && a.indexOf(c) === i; });
          return el("div", { class: "how-t how-code", "data-t": t.t }, [el("h5", { text: t.t }), el("p", { class: "how-acc", text: t.who }),
            el("p", {}, [el("b", { text: "PK " }), document.createTextNode(t.pk.join(", "))])].concat(joins.length ? [el("p", {}, [el("b", { text: "join " }), document.createTextNode(joins.join(", "))])] : [], [el("p", { text: t.more })]));
        })));
      }))),
      el("div", { class: "how-base how-bands" }, BANDS.map(bandWord))].concat(BANDS.map(function (x) { var p = panel(x); p.className = "how-panel how-six"; return p; })));
    band(BANDS[0].id);
    choose(key);
    if (window.fetch) Promise.resolve().then(function () { return fetch("kb/status/how_numbers.json"); }).then(function (r) { return r && r.ok ? r.json() : null; }).then(numbers).catch(function () {});   /* no file, no band */
    v.redraw = draw;
    return v;
  }
  var STORED = "Postgres on Supabase, with common courses versioned in Git.";   /* the slide deck says it too */
  var VIEWS = {
    flow: { title: "College Collections procedures", sub: "College records collected, aligned and published as one shared statewide collection. Select a step for its procedures.", to: "database", word: "Database schema" },
    database: { title: "College Collections database schema", sub: STORED + " Select a key for the tables it joins.", to: "flow", word: "Procedures" }
  };
  var live = null;   /* the drawing that is open, if one is */
  function open(opts) {
    opts = opts || {}; css();
    if (live) live.away(true);
    var d = el("dialog", { class: "how", id: "commons-how", "aria-labelledby": "commons-how-h" }), flow = flowView(opts.stage), db = dbView(), at = "flow";
    function again() { if (at === "database") db.redraw(); }
    function done(left) {
      if (!d.parentNode) return;
      window.removeEventListener("resize", again); window.removeEventListener("hashchange", moved);
      d.parentNode.removeChild(d); live = null; if (opts.closed) opts.closed(left === true);
    }
    function moved() { if (!/^#commons(\/|$)/.test(location.hash)) done(true); }   /* another tab puts it away */
    function shut() { if (typeof d.close === "function" && d.open) d.close(); else done(); }
    var title = el("h3", { id: "commons-how-h", tabindex: "-1" }), sub = el("p", { class: "how-sub" }), body;
    var close = el("button", { type: "button", class: "how-close", text: "Close" }), turn = el("button", { type: "button", class: "how-close", id: "how-turn" });
    var deck = opts.deck ? el("button", { type: "button", class: "how-close", id: "how-deck", "aria-haspopup": "dialog", text: "Slide deck" }) : null;
    if (deck) deck.addEventListener("click", function () { done(true); opts.deck(); });
    function show(view) {
      at = VIEWS[view] ? view : "flow";
      title.textContent = VIEWS[at].title; sub.textContent = VIEWS[at].sub; turn.textContent = VIEWS[at].word;
      flow.hidden = at !== "flow"; db.hidden = at !== "database"; body.scrollTop = 0; again();
    }
    close.addEventListener("click", shut);
    function to(view) { if (at !== view) { show(view); title.focus(); } if (opts.turned) opts.turned(at); }
    turn.addEventListener("click", function () { to(VIEWS[at].to); });
    body = el("div", { class: "how-body", role: "region", tabindex: "0", "aria-labelledby": "commons-how-h" }, [flow, db]);
    var box = el("div", { class: "how-in" }, [el("div", { class: "how-grid", "aria-hidden": "true" }), el("div", { class: "how-top" }, [title, el("div", { class: "how-acts" }, deck ? [turn, deck, close] : [turn, close])]), sub, body]);
    if (opts.light) box.style.backgroundImage = opts.light;
    d.appendChild(box);
    d.addEventListener("close", done);
    d.addEventListener("click", function (e) { if (e.target === d) shut(); });
    (opts.host || document.body).appendChild(d);
    show(opts.view);
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    window.addEventListener("resize", again); window.addEventListener("hashchange", moved); again();
    live = { turn: to, away: done };
    return d;
  }
  function turnTo(view) { if (live) live.turn(VIEWS[view] ? view : "flow"); }
  function away() { if (live) live.away(true); }
  window.CPL_COMMONS_HOW = { open: open, turn: turnTo, away: away, STAGES: STAGES, SUPPORTS: SUPPORTS, KEYS: KEYS, GROUPS: GROUPS, BANDS: BANDS, STORED: STORED };
})();
