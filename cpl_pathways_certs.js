// cpl_pathways_certs.js: the certifications on a program's page (Sam, 2026-12-28: "it would be cool to have chips for all
// the certs that have been approved or might be good candidates on the course cards or on the header area for the
// program", and "an opportunity for everyone to see what's already approved and what could be adopted or requested").
//
// Three kinds, each told by a mark or a word and never by color alone (Sam, 2026-12-28: "Could Adopt should be "Adopt"",
// "could Request="Request"", "Approved label is not needed if we use a green checkmark or some other icon"):
//   a green check   approved: it earns credit in the program at this college, by the record's own credentials.
//   Adopt           another college credits it on the same course, or a statewide recommendation names the course; or
//                   another college credits it, CPL-AI's strong evidence names the course, and the course's title agrees.
//   Request         no California community college credits it: the certifications in the program's field, in the
//                   program's own words (library/adopt/fields/, kb/_cert_fields.py). On a course, those CPL-AI rated.
// The two words are pressed: under the title each opens its own group of the list, and on a card its own section of the
// course's details. A card that has the word Adopt already (roepAdoptWord in cpl_pathways.js) lends it to its chips, so it
// says Adopt once.
// One that some college credits is never a request (Security+ is credited at 25). Where a course does not teach it, it is no
// chip, and the course's details still list CPL-AI's rating under Certifications to adopt.
// A certification, a license or an apprenticeship is a chip. Exams, portfolios, military training and a college's own
// class keep their lists beside the courses.
//   header(t, box)      the chips under the program's title             list(t, box)       the whole list, below its courses
//   card(t, li, code)   the chips on a course's card                    course(t, code)    the third group in a course's panel
// t is what the page hands over (kit in cpl_pathways_way.js). Each may be called again when a file lands late, and a page
// whose files never come keeps what its record alone says.
//
// A request opens the Credential Catalog's own form in the bar below the page (library/adopt/?credential=...). Nothing
// here is stored or sent, and nothing here asks the database.
//
// THE MATCH is kb/_cert_fields.py's, with its word lists read from the index. Only stem() is written in both, and
// tests/cpl_pathways_certs_match.test.js puts the two to the same pairs. The rest: tests/cpl_pathways_certs.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_CERTS) return;

  var DIR = "library/adopt/fields/", CATALOG = "library/adopt/";
  var WIDE = 6, PHONE = 3, ON_CARD = 2, FEW = 5, NAMES = 8;
  var LEAD = { approved: "Approved", adopt: "Adopt", request: "Request" }, KINDS = ["approved", "adopt", "request"];
  var GOOD = { same: { all: true, most: true }, near: { all: true } };   // fits strong enough for a chip; the rest stay in the list, last
  var TIER = { 1: "Strong evidence", 2: "Faculty interpretation" };      // the Credential Catalog's words for CPL-AI's levels

  var IN = "#tab-cpl-pathways .cplpy", CARD = IN + " .cplpw-rtile";
  var CSS = [
    IN + " .cplpyq { margin:14px 0 4px; }",
    IN + " .cplpyq[hidden], " + CARD + " .cplpyq[hidden], " + IN + " .cplpyq-list[hidden], " + IN + " .cplpyq-chip[hidden], " + IN + " .cplpyq-rows > li[hidden] { display:none; }",
    IN + " .cplpyq-ask { margin:0 0 6px; font-weight:600; color:var(--text-strong); }",
    IN + " .cplpyq-row, " + IN + " .cplpyq-names { display:flex; flex-wrap:wrap; gap:7px 8px; align-items:center; }",
    /* Each kind starts a line; its chips, and the word that opens the list, run on along it. */
    IN + " .cplpyq-kind { display:contents; }",
    IN + " .cplpyq-kind + .cplpyq-kind::before { content:\"\"; flex-basis:100%; }",
    IN + " .cplpyq-lead { font-size:.94rem; font-weight:600; }",
    IN + " .cplpyq .cplpf-word, " + IN + " .cplpyq .cplpyq-lead { line-height:24px; }",   // level with the chips' own words
    IN + " .cplpyq-chip { box-sizing:border-box; min-width:24px; min-height:28px; max-width:100%; margin:0; padding:2px 12px; border:1px solid var(--cobalt); border-radius:14px; background:var(--surface-opaque); font:inherit; font-size:.94rem; line-height:1.4; color:var(--link-text); text-align:left; overflow-wrap:anywhere; cursor:pointer; }",
    /* The check stands ahead of the name, whose further lines keep the first one's edge. */
    IN + " .cplpyq-chip.approved { padding-left:30px; text-indent:-18px; background:color-mix(in srgb, var(--cobalt-on-dark) 18%, var(--surface-opaque)); color:var(--seal-blue-text); }",
    IN + " .cplpyq-chip.request { border-style:dashed; }",
    IN + " .cplpyq-check { width:12px; height:10px; margin-right:6px; fill:none; stroke:var(--green-progress); stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }",
    IN + " .cplpyq-chip:hover { box-shadow:0 0 0 1px var(--seal-blue-text); border-color:var(--seal-blue-text); }",
    /* On a course's card, under its title and the marks it carries. */
    CARD + " .cplpyq { margin:6px 0 0; display:flex; flex-wrap:wrap; gap:4px 6px; align-items:center; }",
    CARD + " .cplpyq-chip.approved { padding-left:27px; }",
    CARD + " .cplpyq .cplpyq-lead { font-size:.9rem; }",
    CARD + ".certs .ttl { min-height:2.6em; }",   // so the chips of a row of cards start level, as the marks do
    CARD + " .cplpyq-chip { min-height:24px; padding:1px 9px; font-size:.88rem; line-height:1.35; }",
    CARD + " .cplpyq .cplpf-word { font-size:.9rem; }",
    /* The list below the courses. */
    IN + " .cplpyq-list { margin-top:26px; }",
    IN + " .cplpyq-list h4 { margin:0; font-family:inherit; font-size:1.02rem; font-weight:700; line-height:1.5; color:var(--text-strong); }",
    IN + " .cplpyq-list h4, " + IN + " .cplpyq-list h5 { scroll-margin:120px; }",
    IN + " .cplpyq-list h4:focus, " + IN + " .cplpyq-list h5:focus, " + IN + " .cplpyc-side h4:focus { outline:none; }",
    IN + " .cplpyq-list h5 { margin:14px 0 6px; font-family:inherit; font-size:1rem; font-weight:600; color:var(--text-strong); }",
    IN + " .cplpyq-rows { list-style:none; margin:0; padding:0; }",
    IN + " .cplpyq-rows > li { position:relative; isolation:isolate; display:grid; grid-template-columns:minmax(0, 1fr) auto auto; gap:2px 24px; align-items:center; padding:9px 0; border-top:1px solid var(--border); scroll-margin:120px; }",
    IN + " .cplpyq-rows > li.at::before { content:\"\"; position:absolute; z-index:-1; inset:0 -12px; border-left:3px solid var(--seal-blue-text); background:color-mix(in srgb, var(--cobalt-on-dark) 14%, var(--surface-opaque)); }",
    IN + " .cplpyq-rows b { display:block; font-weight:600; color:var(--text-strong); overflow-wrap:anywhere; }",
    IN + " .cplpyq-rows .by { display:block; font-size:.94rem; color:var(--text-muted); overflow-wrap:anywhere; }",
    IN + " .cplpyq-rows .by .cplpf-word { font-weight:400; }",
    IN + " .cplpyq-rows .cplpw-conf { display:inline-flex; gap:6px; align-items:center; white-space:nowrap; font-size:.92rem; color:var(--text-muted); }",
    IN + " .cplpyq-rows .go { font-weight:700; }",
    /* A certification in the panel beside the page: one that stands for several names each. */
    IN + " .cplpyq-one + .cplpyq-one { margin-top:18px; padding-top:14px; border-top:1px solid var(--border); }",
    IN + " .cplpyq-door { margin:16px 0 0; } " + IN + " .cplpyq-both { display:flex; flex-wrap:wrap; gap:0 18px; align-items:baseline; }",
    "@container cplpf (max-width:560px) { " + [
      IN + " .cplpyq .far { display:none; }",
      CARD + " .cplpyq { grid-column:1 / -1; }",
      CARD + ".certs .ttl { min-height:0; }",
      IN + " .cplpyq-rows > li { grid-template-columns:minmax(0, 1fr) auto; }",
      IN + " .cplpyq-rows .n { grid-column:1 / -1; }"
    ].join(" ") + " }",
    /* On paper the words stay as the chips' labels, the card's own Adopt too, which its page leaves off (cpl_pathways_way.js). */
    "@media print { " + IN + " .cplpyq .cplpf-word:not(.cplpyq-lead), " + IN + " .cplpyq-list .go { display:none !important; } " + IN + " .cplpyq-kind .cplpw-rcadopt.cplpyq-lead { display:inline-block !important; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("cplpyq-css")) return;
    var s = document.createElement("style");
    s.id = "cplpyq-css"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ── The files ──
     The index once a visit, when the first pathway opens; then the certifications of the program's own field, for a
     program that has some. One that fails is kept as none: the page says what its record says. */
  var index, indexing = null, fields = {}, asked = {}, R = null;
  function get(name) {
    return new Promise(function (done) { done(typeof window.fetch === "function" ? window.fetch(DIR + name, { cache: "no-cache" }) : null); })
      .then(function (r) { return r && r.ok ? r.json() : null; }).then(function (d) { return d && d.schema === 1 ? d : null; }).catch(function () { return null; });
  }
  function set(s) { var o = Object.create(null); String(s || "").split(" ").forEach(function (w) { if (w) o[w] = true; }); return o; }
  function take(d) {
    if (!d || !d.rule || !d.confidence) return (index = null);
    R = { stop: set(d.rule.stop), plain: set(d.rule.plain), soft: set(d.rule.soft), ends: String(d.rule.ends || "").split(" ") };
    d.codeOf = Object.create(null); d.names = Object.create(null);
    Object.keys(d.held || {}).forEach(function (n) { d.names[known(n).full] = true; });
    Object.keys(d.programs || {}).forEach(function (c) { String(d.programs[c]).split(" ").forEach(function (n) { d.codeOf[n] = c; }); });
    return (index = d);
  }
  function codeOf(control) { return (index && index.codeOf[String(control || "").replace(/^0+/, "")]) || ""; }
  function read(control) {
    if (!indexing) indexing = get("index.json").then(take);
    return indexing.then(function () {
      var two = codeOf(control).slice(0, 2);
      if (!two) return null;
      return asked[two] || (asked[two] = get(two + ".json").then(function (d) { return (fields[two] = d && d.fields ? d : null); }));
    });
  }
  function landed(control) { var two = codeOf(control).slice(0, 2); return index !== undefined && (!two || fields[two] !== undefined); }

  /* ── The match ── */
  function stem(w) {
    w = w.replace(/ies$/, "y");
    if (/eer(s|ing)?$/.test(w)) return w.replace(/(s|ing)$/, "");
    function ends(e) { return w.length - e.length >= 4 && w.slice(-e.length) === e; }
    for (var i = 0, e; i < 2 && (e = R.ends.filter(ends)[0]); i++) w = w.slice(0, -e.length);
    return w.length > 4 && /[ey]$/.test(w) ? w.slice(0, -1) : w;
  }
  function telling(t) {
    return (String(t || "").toLowerCase().replace(/&[a-z]+;/g, " ").replace(/['’]/g, "").match(/[a-z0-9]+/g) || []).filter(function (w) { return w.length > 1 && !R.stop[w]; });
  }
  function words(t) { return set(telling(t).map(stem).join(" ")); }
  var SAID_AGAIN = /\s*\([A-Z0-9][A-Za-z0-9\/+&-]{1,9}\)/g;   // "(CCMA)" says the name again
  // A certification's own words: the ones every certification carries (certified, technician, level) are none of them.
  function own(name) { return Object.keys(set(telling(String(name || "").replace(SAID_AGAIN, " ")).filter(function (w) { return !R.plain[w] && !/^\d+$/.test(w); }).map(stem).join(" "))); }
  // What it is read against: the program's title, and each course's title read with it.
  function titlesOf(title, courses) {
    var p = words(title);
    return [p].concat(courses.map(function (c) { var o = words(c); Object.keys(p).forEach(function (w) { o[w] = true; }); return o; }));
  }
  // [kind, share]: how many of its own words one title holds. Soft words alone (system, management) count for nothing.
  function fits(mine, titles) {
    var m = 0, n = mine.length;
    titles.forEach(function (t) {
      var both = mine.filter(function (w) { return t[w]; });
      if (both.length > m && both.some(function (w) { return !R.soft[w]; })) m = both.length;
    });
    return !m ? ["", 0] : [m === n ? "all" : m > 1 && m * 2 >= n ? "most" : m > 1 || n === 2 ? "part" : "one", m / n];
  }

  /* ── One certification under two names ── */
  var CALLED = set("certified certification certifications certificate certificates credential credentials license licensed level the of in and for to on");
  var GRADE = /^(\d{1,2}|i{1,3}|iv|v|associate|professional|expert|specialist|advanced|master|senior|basic|entry|intermediate|core|foundations?|fundamentals?|essentials?|introduct(ion|ory)|administrator|comprehensive)$/;
  var LITTLE = /^(of|and|for|the|in|on|to|at|a|an)$/i;
  function low(t) { return String(t || "").toLowerCase().match(/[a-z0-9]+/g) || []; }
  function initials(issuer) {
    var out = (issuer.match(/\b[A-Z][A-Z&]{1,7}\b/g) || []).map(function (x) { return x.toLowerCase(); });
    issuer.replace(/\([^)]*\)/g, "").split(/[\/;(]/).forEach(function (part) {
      var w = (part.match(/[A-Za-z]+/g) || []).filter(function (x) { return !LITTLE.test(x); });
      if (w.length > 1) out.push(w.map(function (x) { return x.charAt(0); }).join("").toLowerCase());
    });
    return out;
  }
  function known(name, issuer, letters) {
    var bare = String(name || "").replace(SAID_AGAIN, " "), all = low(bare);
    return { key: all.join(""), own: R ? own(name).sort().join(" ") : "", full: all.filter(function (w) { return !CALLED[w]; }).sort().join(" "), grade: all.filter(function (w) { return GRADE.test(w); }).sort().join(" "),
      letters: (String(name || "").match(/\(([A-Z]{2,8})\)/g) || []).map(function (x) { return x.slice(1, -1); }).concat(letters || []), by: issuer ? initials(issuer) : null };
  }
  function meet(a, b) { return a.some(function (x) { return b.indexOf(x) >= 0; }); }
  // RMA and CMA stay two, and so do two grades of one; the same name is one, whoever each list says issues it.
  function same(a, b) {
    var by = a.by && b.by ? meet(a.by, b.by) : null;    // null: one list does not say who issues it
    if (a.key && a.key === b.key) return true;
    if (meet(a.letters, b.letters)) return by !== false;
    if (by === null) return !!a.full && a.full === b.full;
    return by && !!a.own && a.own === b.own && a.grade === b.grade;
  }

  /* ── What each kind holds ── */
  function comma(s) { return String(s || "").replace(/\s*[—:]\s+/g, ", "); }   // a page says each name once, with a comma
  function heldBy(names) { var i = index && index.held ? names.map(function (n) { return index.held[n]; }).filter(function (x) { return x != null; })[0] : null; return i == null ? "" : index.issuers[i]; }
  // An outside body issues it, or its own name says license, certification, card or apprenticeship. MAP's own type is no
  // guide: it files many a class (Introduction to Business) as an industry certification.
  function certified(t, c) {
    return !c.ace && !/^(military|score)$/.test(t.evidence(c.name, c.type || "")) && (!!heldBy([c.name]) || /^(card|apprenticeship)$/.test(t.evidence(c.name, "")));
  }
  function approved(t, code) {
    return t.creds.groups.filter(function (g) { return (!code || g.codes.indexOf(code) >= 0) && g.of.some(function (c) { return certified(t, c); }); }).map(function (g) {
      return { kind: "approved", name: comma(g.name), issuer: heldBy(g.of.map(function (c) { return c.name; })), codes: g.codes, of: g.of };
    });
  }
  // What other colleges credit on these courses: the most colleges first, and one the program's own title names counts for
  // three. One that only CPL-AI ties to these courses counts for half, which is how often that has been right
  // (tests/cert_fields_build_test.py). On one course it is that course's title, and CPL-AI's follow, the strongest first.
  function adoptable(t, code) {
    var by = {}, out = [], had = {}, title = R && [words(code ? t.title(code) : t.rec.title)];
    approved(t, code).forEach(function (a) { had[low(a.name).join("")] = true; });
    function put(name, c, colleges, rating) {
      if (!rating && !certified(t, { name: name })) return;
      var shown = comma(t.bare(name)), k = low(shown).join(""), it = by[k];
      if (had[k]) return;
      if (!it) out.push(it = by[k] = { kind: "adopt", name: shown, issuer: heldBy([name]) || (rating || {}).issuer || "", names: [], codes: [], colleges: [], rated: {}, n: out.length, fit: title ? fits(own(name), title)[1] : 0 });
      if (it.codes.indexOf(c) < 0) it.codes.push(c);
      it.names.push(name, (rating || {}).card || name);
      if (rating) it.rated[c] = rating;
      colleges.forEach(function (x) { if (it.colleges.indexOf(x) < 0) it.colleges.push(x); });
    }
    (code ? [code] : t.listed).forEach(function (c) {
      var i = t.info(c);
      ((i.adopt || {}).credentials || []).forEach(function (x) { put(x.credential, c, x.colleges || []); });
      (i.consider || []).forEach(function (x) { put(x.credential, c, []); });
      rated(t, c).forEach(function (x) { if (x.taught) put(x.name, c, x.colleges, x); });
    });
    function worth(it) { return it.colleges.length * (1 + 2 * it.fit) * (Object.keys(it.rated).length < it.codes.length ? 1 : .5); }
    function later(it) { return code && it.rated[code] ? 1 + it.n : 0; }
    return out.sort(function (a, b) { return later(a) - later(b) || worth(b) - worth(a) || b.fit - a.fit || b.codes.length - a.codes.length; });
  }
  // The names the page shows already: what earns credit, what could be adopted, and what the catalog says it prepares for.
  function shown(t, code) {
    var out = t.creds.list.filter(function (c) { return !c.ace && (!code || c.codes.indexOf(code) >= 0); }).map(function (c) { return known(c.name, heldBy([c.name])); });
    (code ? [code] : t.listed).forEach(function (c) {
      var i = t.info(c);
      ((i.adopt || {}).credentials || []).concat(i.consider || []).forEach(function (x) { out.push(known(x.credential, heldBy([x.credential]))); });
    });
    return code ? out : out.concat(t.P.prepares(t.rec).map(function (p) { return known(p.name, p.issuer); }));
  }
  function requestable(t) {
    var code = codeOf(t.rec.control_number), d = code && fields[code.slice(0, 2)], out = [], had, titles;
    if (!d) return out;
    titles = titlesOf(t.rec.title, t.listed.map(function (c) { return t.info(c).title || ""; }).filter(Boolean));
    had = shown(t);
    Object.keys(d.fields).forEach(function (f) {
      var where = f === code ? "same" : f.slice(0, 5) === code.slice(0, 5) ? "near" : "";
      if (!where) return;
      d.fields[f].forEach(function (x) {
        // The builder leaves out a certification that needs a graduate degree first. The files it wrote before December 29,
        // 2026 still hold the doctors' boards, each with a third mark.
        var by = d.issuers[x[1]] || [];
        if (by[2]) return;
        var fit = fits(own(x[0]), titles), kind = fit[0], bar = index.confidence[where][kind], twin = index.names[known(x[0]).full] === true, it;
        if (!bar || had.some(function (h) { return same(known(x[0], by[0] || "", x[2] ? [x[2]] : []), h); })) return;
        // MAP holds another issuer's of the same name: RDA is also the Dental Board's license, which a college credits. The
        // chip says whose this one is, or it waits in the list, where its issuer stands under its name.
        it = { kind: "request", name: x[0], issuer: by[0] || "", by: by[1] || "", short: !twin && LETTERS.test(f) ? x[2] || "" : "", twin: twin, link: x[3] || "", card: x[4] || x[0], bar: bar, near: where === "near", share: fit[1], good: !!GOOD[where][kind] && (!twin || !!by[1]), n: out.length };
        it.told = !!(it.by || it.short || label(it) !== it.name || /\b(certified|registered|licensed)\b/i.test(it.name));
        out.push(it);
      });
    });
    // Best fit first; among equals, one whose chip says that it is a certification, or whose it is.
    return out.sort(function (a, b) { return b.bar - a.bar || a.near - b.near || b.share - a.share || b.told - a.told || a.n - b.n; });
  }
  // The certifications CPL-AI rated against the college's own course, less what the course shows already. One that some
  // college credits is one to adopt; taught says the course teaches it, so it is a chip too.
  function rated(t, code) {
    var at = index && index.rated && (index.rated.colleges[t.rec.college] || {})[String(code).replace(/\s+/g, "").toUpperCase().replace(/([A-Z&\/])0+(?=\d)/g, "$1")], had;
    if (!at) return [];
    had = shown(t, code);
    return at.split(" ").map(function (x) {
      var n = x.split("."), c = index.rated.names[n[0]], who = c[5] || [];
      return { kind: who.length ? "adopt" : "request", name: c[0], issuer: c[1] || "", by: c[2] || "", card: c[3] || c[0], see: c[4] === "see", colleges: who, tier: Number(n[1]), hit: Number(n[2]), areas: Number(n[3]), taught: n[4] === "1", course: code };
    }).filter(function (c) { var me = known(c.name, c.issuer); return !had.some(function (h) { return same(me, h); }); });
  }

  /* ── A chip ──
     Its words: the short form people know (OSHA 30, CCMA, CCST Networking), else the name less the word certification. One
     nobody has evaluated and whose name is a job's (Medical Assistant) takes its issuer's short name first. A trade's codes
     (H07/H47/H75/H77) stay in the panel the chip opens. */
  // Letters alone are what people in health and computing call theirs (CCMA, SSCP). In another field the name says it: CFA is
  // a Certified Food Associate there, and CPL a logistician.
  var LETTERS = /^(11|51)\./;
  var CODES = /,\s*[A-Z]{0,3}\d[\w.]*(\s*[\/&+]\s*[A-Z]{0,3}\d[\w.]*)*$/;
  function lettered(n) {
    var m = /^(.+?)\s*\(([A-Z]{3,6})\)\s*(.*)$/.exec(n), w = m ? m[1].split(/\s+/) : [], i = w.length, k = m ? m[2].length : 0;
    if (!m) return "";
    for (; i > 0 && k > 0; i--) if (!LITTLE.test(w[i - 1])) { if (w[i - 1].charAt(0).toUpperCase() !== m[2].charAt(k - 1)) return ""; k--; }
    return k ? "" : w.slice(0, i).concat(m[2], m[3] || []).join(" ").replace(/\s+,/g, ",").replace(/\s+(certification|certificate|credential|license)$/i, "");
  }
  function label(it) {
    var n = comma(it.name).replace(CODES, ""), o = /\bOSHA\s*-?(10|30)\b/i.exec(n), s = it.twin ? "" : it.short || lettered(n), first = (it.by || "").toLowerCase().split(/\s/)[0];
    if (o) return "OSHA " + o[1];
    if (s) return s;
    s = n.replace(/\s*\([^()]*\)\s*$/, "").replace(/\s+(certification|certificate|credential)s?$/i, "");
    if (!/\s/.test(s)) s = n;
    return it.kind === "request" && first && n.toLowerCase().indexOf(first) < 0 ? it.by + " " + s : s;
  }
  function several(n, one) { return n + " " + one + (n === 1 ? "" : "s"); }
  function each(it) { return [it].concat(it.also || []); }
  // Its accessible name: the words on the chip, the full name, who issues it, and what is so.
  function full(it) { return each(it).map(function (x) { return x.name; }).join("; ") + (it.issuer && it.name.indexOf(it.issuer) < 0 ? ", " + it.issuer : ""); }
  function said(t, it) {
    var f = full(it), l = label(it), of = it.colleges || [];
    return (f.indexOf(l) < 0 ? l + ": " : "") + f + ". " + (it.kind === "approved" ? "Approved at " + t.rec.college + " for " + (it.codes.length === 1 ? it.codes[0] : several(it.codes.length, "course"))
      : it.kind === "adopt" ? "Could be adopted" + (of.length ? ", " + (of.length === 1 ? of[0] + " gives" : several(of.length, "college") + " give") + " CPL for it" : ", a statewide recommendation names it") : "Could be requested");
  }
  // Drawn, and unseen by a reader's software, which hears "Approved at" in the chip's name.
  function check() {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("class", "cplpyq-check"); s.setAttribute("viewBox", "0 0 12 10"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    p.setAttribute("d", "M1.3 5.4 4.4 8.5 10.7 1.5");
    s.appendChild(p);
    return s;
  }
  function chip(t, it, long, open) {
    var ok = it.kind === "approved", b = t.el("button", "cplpyq-chip " + it.kind, (ok ? [check()] : []).concat(t.F.slashed(long ? it.name : label(it))));
    b.type = "button"; b.title = full(it) + (ok ? ". Approved at " + t.rec.college : "");
    b.setAttribute("aria-label", said(t, long ? { kind: it.kind, name: it.name, issuer: it.issuer, codes: it.codes, colleges: it.colleges } : it));
    b.addEventListener("click", function () { open(it, b); });
    return b;
  }
  // CPL-AI's levels against what colleges credit (tests/cert_fields_build_test.py): on 2026-12-28 strong evidence named the
  // credited course 40 times in 100 and faculty interpretation 15. So the first is a chip on a card, and the second waits
  // in the course's details.
  function strong(it) { return it.kind === "request" && it.tier === 1; }
  // CPL-AI drew the skill areas from the course's outline and looked for each in the certification: the count is the course's.
  function evidence(it) {
    return TIER[it.tier] + ": " + (it.hit === it.areas && it.areas > 1 ? "all " + it.areas + " of the course’s skill areas" : it.hit + " of the course’s " + several(it.areas, "skill area")) + " matched";
  }
  // How many of each kind n chips hold: every kind there is has one while there is room, and the first kinds take what is left.
  function deal(sizes, n) {
    var on = sizes.filter(Boolean).length, one = on ? Math.max(1, Math.floor(n / on)) : 0, left = n;
    function take(most) { return function (x) { x = Math.min(x, most, left); left -= x; return x; }; }
    var out = sizes.map(take(one));
    return sizes.map(function (s, i) { return s - out[i]; }).map(take(n)).map(function (x, i) { return x + out[i]; });
  }
  // One chip for one set of words: Iron Workers Apprenticeship, H36 and H07/H47 is one, and its panel names both.
  function once(list) {
    var by = {}, out = [];
    list.forEach(function (it) {
      var k = label(it).toLowerCase(), was = by[k], o = {}, x;
      if (was) { was.also.push(it); return; }
      for (x in it) o[x] = it[x];
      o.also = []; o.it = it;
      out.push(by[k] = o);
    });
    return out;
  }
  // The word that leads a kind: it says where it goes to a reader who hears it.
  function led(t, k, b, says) { b.className += " cplpyq-lead"; return t.named(b, LEAD[k] + ": " + says); }
  function rows(t, kinds, wide, phone, open, lead) {
    var sizes = KINDS.map(function (k) { return kinds[k].length; }), all = deal(sizes, wide), few = phone ? deal(sizes, phone) : all;
    return KINDS.map(function (k, i) {
      if (!all[i]) return null;
      var box = t.el("span", "cplpyq-kind", [k === "approved" ? null : lead(k)].concat(kinds[k].slice(0, all[i]).map(function (it, j) { var b = chip(t, it, false, open); if (j >= few[i]) b.className += " far"; return b; })));
      box.setAttribute("role", "group"); box.setAttribute("aria-label", LEAD[k]);
      return box;
    });
  }
  function fill(t, box, kids) { t.F.clear(box); kids.forEach(function (n) { if (n) box.appendChild(n); }); box.hidden = !box.firstChild; return box; }

  /* ── The program: its chips and its list ── */
  var last = null;    // the program on screen: its three kinds, and what of its list is open
  function program(t) {
    var id = t.rec.college + "|" + t.rec.control_number, sum = [!!index, !!fields[codeOf(t.rec.control_number).slice(0, 2)], t.P.prepares(t.rec).length].join();
    if (last && last.rec === t.rec && last.sum === sum) return last;
    last = { rec: t.rec, id: id, sum: sum, all: last && last.id === id ? last.all : {}, box: null, rows: [], approved: approved(t), adopt: adoptable(t), request: requestable(t) };
    return last;
  }
  function header(t, box) {
    ensureCss();
    var is = program(t), n = is.approved.length + is.adopt.length + is.request.length, see;
    if (!n) return fill(t, box, []);
    see = t.F.word("See all " + n, function () { is.all.approved = is.all.adopt = is.all.request = true; paint(t, is); arrive(is.box.querySelector("h4")); });
    t.named(see, "See all " + n + " certifications, below the courses");
    function lead(k) {
      return led(t, k, t.F.word(LEAD[k], function () { is.all[k] = true; paint(t, is); arrive(is.box.querySelector("h5." + k)); }), several(is[k].length, "certification") + " to " + k + ", below the courses");
    }
    var line = t.el("div", "cplpyq-row", rows(t, { approved: once(is.approved), adopt: once(is.adopt), request: once(is.request.filter(function (c) { return c.good; })) }, WIDE, PHONE, function (it, b) { open(t, is, it, b); }, lead).concat(see));
    return fill(t, box, [t.el("p", "cplpyq-ask", t.k.student ? "Do you have any of these certifications?" : "Certifications"), line]);
  }
  function arrive(n) { if (!n) return; n.tabIndex = -1; try { n.focus({ preventScroll: true }); if (n.scrollIntoView) n.scrollIntoView({ block: n.tagName === "LI" ? "center" : "start" }); } catch (e) { /* a page with no layout */ } }
  // A chip opens its certification's place: one nobody has evaluated, its row in the list; the others, a panel beside the page.
  function open(t, is, it, b) {
    if (it.kind !== "request") { place(t, it, b); return; }
    is.all.request = true; paint(t, is);
    is.rows.forEach(function (r) { r.li.classList.toggle("at", r.it === it.it); if (r.it === it.it) arrive(r.li); });
  }
  function list(t, box) { ensureCss(); var is = program(t); is.box = box; paint(t, is); return box; }
  function paint(t, is) {
    var kids = [];
    function group(kind, head) {
      var all = is[kind];
      if (!all.length) return;
      kids.push(t.el("h5", kind, head), t.el("div", "cplpyq-names", all.slice(0, is.all[kind] ? all.length : NAMES).map(function (it) { return chip(t, it, true, function (x, b) { place(t, x, b); }); })),
        all.length > NAMES ? t.words([turn(kind, all.length, NAMES)]) : null);
    }
    function turn(kind, n, first) {
      var b = t.F.word(is.all[kind] ? "Show the first " + first : "See all " + n, function () { is.all[kind] = !is.all[kind]; paint(t, is); var again = is.box.querySelector("[data-turn=" + kind + "]"); if (again) again.focus(); });
      b.setAttribute("data-turn", kind); b.setAttribute("aria-expanded", is.all[kind] ? "true" : "false");
      return b;
    }
    is.rows = [];
    group("approved", "Approved at " + t.plain.short);
    group("adopt", LEAD.adopt);
    if (is.request.length) {
      is.rows = is.request.map(function (it, i) { var li = row(t, it); li.hidden = !is.all.request && i >= FEW; return { it: it, li: li }; });
      kids.push(t.el("h5", "request", LEAD.request), t.quiet("Faculty decide."),
        t.el("ul", "cplpyq-rows", is.rows.map(function (r) { return r.li; })), is.request.length > FEW ? t.words([turn("request", is.request.length, FEW)]) : null);
    }
    if (kids.length) kids.unshift(t.el("h4", null, "Certifications"));
    fill(t, is.box, kids);
  }
  function row(t, it) {
    var bar = t.P.confidence(it.bar), go = t.opens(t.F.word("Request", function () { ask(t, it, go); }), true), by = it.link ? t.out(it.link, it.issuer || "The issuer’s page") : it.issuer;
    go.className += " go";
    if (bar) bar.title = "Of 100 matches like this one, this many were right for certifications colleges already give CPL for";
    t.named(go, "Request: " + it.name + ", in the bar below");
    return t.el("li", null, [t.el("div", "n", [t.el("b", null, t.F.slashed(it.name)), by ? t.el("span", "by", by) : null]), bar, go]);
  }

  /* ── Its place ── */
  // The Credential Catalog's own request, in the bar below the page, for the course where a course asks: its form shows the
  // college that course's evidence. A card already being reviewed takes none, so it opens.
  function query(pairs) { return pairs.filter(function (x) { return x[1]; }).map(function (x) { return x[0] + "=" + encodeURIComponent(x[1]); }).join("&"); }
  function ask(t, it, opener) {
    var q = query([["credential", it.card], ["issuer", it.issuer], ["college", t.rec.college], ["course", it.course]]);
    t.P.bar({ college: t.rec.college, what: it.name, exhibits: [], opener: opener, url: CATALOG + "?" + q, heading: it.see ? "In the Credential Catalog" : it.kind === "adopt" ? "Request Adopt" : "Request",
      via: it.see ? "Under review." : "Faculty decide.", frameTitle: "The Credential Catalog on " + it.name });
  }
  // The word that opens it: a college asked to adopt what others credit, or to evaluate what none has.
  function asks(t, it) {
    var says = it.see ? "See its review" : it.kind === "adopt" ? "Request Adopt" : "Request", go = t.opens(t.F.word(says, function () { ask(t, it, go); }), true);
    return t.named(go, says + ": " + it.name + (it.kind === "adopt" ? " for " + it.course : "") + ", in the bar below");
  }
  function both(t, a, b) { return b ? t.el("div", "cplpyq-both", [a, b]) : a; }
  // What stands behind the rating, for the college alone: each skill beside the course outcome that asks for it.
  function proof(t, it) {
    if (t.k.student) return null;
    var college = t.rec.college, go = t.opens(t.F.word("Evidence", function () {
      t.P.bar({ college: college, what: it.name, exhibits: [], opener: go, heading: "Evidence", via: it.course + " at " + college, frameTitle: "Evidence for " + it.name,
        url: CATALOG + "evidence/?" + query([["credential", it.card], ["issuer", it.issuer], ["college", college], ["course", it.course]]) });
    }), true);
    return t.named(go, "Evidence: " + it.name + " for " + it.course + ", in the bar below");
  }
  // The certification's own page (cpl_pathways_credential.js): every college that gives credit for it, the classes that lead
  // to it and the programs it counts in. The Catalog's file says whether it has one, so the word comes when that lands.
  function door(t, it) {
    var at = t.el("p", "cplpyq-door"), names = each(it).reduce(function (all, x) { return all.concat((x.of || []).map(function (c) { return c.name; }), x.names || []); }, []);
    at.hidden = true;
    if (t.k.toCredential) t.k.toCredential(names).then(function (go) {
      if (!go) return;
      at.appendChild(t.named(t.F.word("Colleges and classes", go), "Colleges and classes for " + it.name));
      at.hidden = false;
    });
    return at;
  }
  function place(t, it, opener) {
    var body = t.el("div", "cplpw-cside-body cplpw-rhere"), at = t.rec.college, all = each(it);
    all.forEach(function (x) {
      var one = t.el("section", "cplpyq-one"), of = x.colleges || [];
      if (all.length > 1) one.appendChild(t.h3(x.name));
      if (x.kind === "approved") { one.appendChild(t.quiet("Approved at " + at + ".")); one.appendChild(t.credentials(x.of)); }
      else {
        var ai = x.codes.filter(function (code) { return (x.rated || {})[code]; });
        one.appendChild(t.quiet((of.length ? t.plain.said(of.slice(0, 3).concat(of.length > 3 ? [t.plain.many(of.length - 3, "more college")] : [])) + (of.length === 1 ? " gives CPL for it." : " give CPL for it.") : "A statewide recommendation names it.")));
        if (ai.length) one.appendChild(t.quiet("CPL-AI rated it by the skill areas it shares with " + (ai.length < x.codes.length ? t.plain.said(ai) : ai.length > 1 ? "these courses" : "this course") + ". Faculty decide."));
        one.appendChild(t.el("ul", null, x.codes.map(function (code) {
          var r = (x.rated || {})[code], go = r ? asks(t, r) : t.opens(t.F.word("Request Adopt", function () { t.k.openPart({ course: code, adopt: true, card: true }, go); }));
          return t.el("li", null, [t.el("span", "t", [code, t.title(code)].filter(Boolean).join(", ")), r ? t.el("span", "k", evidence(r)) : null, r ? both(t, go, proof(t, r)) : t.named(go, "Request Adopt: " + x.name + " for " + code)]);
        })));
      }
      body.appendChild(one);
    });
    body.appendChild(door(t, it));
    t.P.side(t.rec, all.length > 1 ? label(it) : it.name, "Resize the certification", body, opener, { sub: it.issuer || "" });
  }

  /* ── A course ── */
  // Its details beside the page, at one kind's own section when that kind's word asks (k). The parts around the section land
  // over the next moments, so its title is held at the panel's top until they have, or until the reader moves.
  function details(t, code, opener, k) {
    t.k.openPart({ course: code }, opener);
    var side = document.getElementById("cplpw-cside"), sec = k && side && (side.querySelector("section." + k) || side.querySelector("section.could")), h = sec && sec.querySelector("h4"), body, see;
    if (!h) return;
    body = sec.parentNode;
    function put() { body.scrollTop += h.getBoundingClientRect().top - body.getBoundingClientRect().top - 12; }
    function stop() { see.disconnect(); }
    h.tabIndex = -1; h.focus({ preventScroll: true });
    put();
    if (typeof window.ResizeObserver !== "function") return;
    see = new window.ResizeObserver(put);
    Array.prototype.forEach.call(body.children, function (n) { see.observe(n); });
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (e) { body.addEventListener(e, stop, { once: true, passive: true }); });
    setTimeout(stop, 5000);
  }
  function card(t, li, code) {
    ensureCss();
    var box = li.querySelector(".cplpyq"), all = rated(t, code), kinds = { approved: once(approved(t, code)), adopt: once(adoptable(t, code)), request: once(all.filter(strong)) };
    var n = kinds.approved.length + kinds.adopt.length + kinds.request.length, rest = all.filter(function (x) { return !x.taught && !strong(x); }), left = n + rest.length - Math.min(ON_CARD, n), more = null;
    var marks = li.querySelector(".cplpw-rchips"), word = li.querySelector(".cplpw-rcadopt"), had = document.activeElement, leads = kinds.adopt.length > 0;
    // The card's own word Adopt leads the chips there are to adopt, and stands among the marks where there is none.
    if (word) {
      word.classList.toggle("cplpyq-lead", leads);
      if (!leads && word.parentNode !== marks) marks.appendChild(word);
      li.classList.toggle("chips", !leads || !!marks.querySelector(".cplpw-rcpl"));
      marks.hidden = !li.classList.contains("chips") && !li.classList.contains("yours");
    }
    li.classList.toggle("certs", n > 0);
    if (!n) { if (box) li.removeChild(box); return; }
    if (!box) { box = t.el("div", "cplpyq"); li.insertBefore(box, marks ? marks.nextSibling : null); }
    function lead(k) {
      if (k === "adopt" && word) return word;
      var b = t.opens(t.F.word(LEAD[k], function () { details(t, code, b, k); }));
      return led(t, k, b, "certifications to " + k + " for " + code + ", in the course details");
    }
    if (left) more = t.opens(t.named(t.F.word("and " + left + " more", function () { details(t, code, more); }), "and " + several(left, "more certification") + " for " + code + ", in the course details"));
    fill(t, box, rows(t, kinds, ON_CARD, 0, function (it, b) { if (it.kind === "request") details(t, code, b); else place(t, it, b); }, lead).concat(more));
    if (word && had === word) word.focus({ preventScroll: true });
  }
  // What CPL-AI rated, in the course's details: what other colleges credit first, the ones the course teaches ahead of the rest.
  function course(t, code) {
    var all = rated(t, code), out = document.createDocumentFragment();
    if (!all.length) return null;
    ensureCss();
    function group(kind, head, some) {
      if (!some.length) return;
      var says = t.quiet("Rated by CPL-AI. Faculty decide.");
      says.title = "CPL-AI compares the certification’s skill areas with this course’s outline.";
      var sec = t.el("section", kind, [t.h3(head), says]), ul = t.el("ul", "cplpyc-rows", some.map(function (it) {
        return t.el("li", null, [t.el("b", null, t.F.slashed(comma(it.name))), t.el("span", null, (it.colleges.length ? "Credited at " + several(it.colleges.length, "college") + ". " : "") + evidence(it)), both(t, asks(t, it), proof(t, it))]);
      })), word = t.some(ul, FEW, "See all " + some.length + " certifications", "Show the first " + FEW);
      sec.appendChild(ul);
      if (word) sec.appendChild(t.words([word]));
      out.appendChild(sec);
    }
    function of(kind, taught) { return all.filter(function (x) { return x.kind === kind && x.taught === taught; }); }
    group("adopt", "Certifications to adopt", of("adopt", true).concat(of("adopt", false)));
    group("request", "Certifications to request", of("request", false));
    return out;
  }

  window.CPL_PATHWAYS_CERTS = { read: read, landed: landed, header: header, list: list, card: card, course: course,
    // For tests: the match, given the index's word lists; what a program's page holds; and a chip's words.
    match: { take: take, own: own, fits: fits, titles: titlesOf }, of: program, label: label };
})();
