// cpl_pathways_say.js: a sentence typed to Sierra, read into a page of CPL Pathways (Sam, 2026-12-29: "If you can allow the
// user to add a note or questions for Sierra at each step ... sth like, I have a post cert and want to go to chaffey
// college ... just like normal Sierra interaction but in this case you gets you to the curated view in pathways").
//
// read(text, know) is the whole of it, and it changes nothing:
//   know.colleges   the College select's names
//   know.finds      finds(words, college), how many programs and credentials carry the words there; may be missing
// It answers { said, college, have, want }: the college named, as the select spells it; the words of what the reader has
// already (a certificate, a license, a class, service); and the words of where they are headed (a career, a program).
// Any of the three may be empty. Two marks go with them: search, a few words and no sentence or question (typed holds
// them); and bare, a search whose every word names something here, so the page that opens is its whole answer.
// The page opens on `have` first, since what a reader holds is what earns credit.
//
// It reads words, not meaning: Sierra answers the sentence itself, beside the page. A word that names nothing here is left
// for her, so a page never opens on a guess.
// Test: tests/cpl_pathways_say.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_SAY) return;

  function plain(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\u2018\u2019]/g, "'")
      .replace(/\b(security|network|server|linux|cloud|a) plus\b/g, "$1+").replace(/\bmount\b/g, "mt").replace(/[^a-z0-9+/' ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  // Whole words only. "+" ends a word too, so A+ is found and "a" is not.
  function at(text, words) { var m = new RegExp("(^| )" + esc(words) + "(?= |$)").exec(text); return m ? m.index + m[1].length : -1; }

  /* The names a reader uses for a college. Sierra is this assistant and Mission, Columbia, Skyline and Coastline are
     everyday words, so those count only with the word College after them. */
  var ALONE_NO = /^(sierra|mission|columbia|skyline|coastline|evergreen|desert|west|city|canyons|redwoods|sequoias|siskiyous|foothill)$/;
  var ALSO = {
    "mt san antonio college": ["mt sac", "mtsac", "sac mt"], "mt san jacinto college": ["msjc", "mt san jacinto"], "city college of san francisco": ["ccsf", "san francisco city college", "city college of sf"],
    "los angeles trade technical college": ["lattc", "la trade tech", "trade tech"], "los angeles city college": ["lacc", "la city college"], "los angeles mission college": ["la mission"], "los angeles pierce college": ["pierce"],
    "los angeles valley college": ["la valley", "lavc"], "los angeles harbor college": ["la harbor"], "los angeles southwest college": ["la southwest"], "east los angeles college": ["elac", "east la college", "east la"],
    "west los angeles college": ["wlac", "west la college", "west la"], "long beach city college": ["lbcc", "long beach"], "pasadena city college": ["pcc", "pasadena"], "riverside city college": ["rcc", "riverside"],
    "orange coast college": ["occ"], "santa monica college": ["smc"], "santa rosa junior college": ["srjc", "santa rosa"], "modesto junior college": ["mjc", "modesto"], "american river college": ["arc"],
    "sacramento city college": ["sac city", "sacramento city"], "fresno city college": ["fresno city", "fresno"], "san diego mesa college": ["mesa college"], "san diego miramar college": ["miramar"], "college of the canyons": ["coc", "canyons college"],
    "college of the desert": ["cod"], "college of the sequoias": ["cos"], "allan hancock college": ["hancock"], "san bernardino valley college": ["san bernardino", "sbvc", "valley college san bernardino"], "san joaquin delta college": ["delta college", "san joaquin delta"],
    "diablo valley college": ["dvc"], "san diego city college": ["san diego city"], "santa barbara city college": ["sbcc", "santa barbara"], "berkeley city college": ["berkeley city"], "san jose city college": ["san jose city"], "monterey peninsula college": ["mpc", "monterey"]
  };
  function namesOf(college) {
    var full = plain(college), out = [full].concat(ALSO[full] || []), short = full.replace(/ (community |junior |city |technical )?college( district)?$/, "").replace(/^college of (the )?/, "");
    if (short && short !== full && !/ city college$/.test(full)) { out.push(short + " college"); if (!ALONE_NO.test(short)) out.push(short); }   // "Coastline College", with no Community
    return out;
  }
  function collegeIn(text, colleges) {
    var best = null;
    (colleges || []).forEach(function (c) {
      namesOf(c).forEach(function (n) {
        var i = at(text, n);
        if (i >= 0 && (!best || n.length > best.n.length)) best = { college: c, n: n, i: i };
      });
    });
    return best;
  }

  // The words that say where the reader is headed. What stands before the first of them is what the reader has.
  var HEADED = /(^| )(?:(?:i|and|but|so|we|he|she|they)(?:'d|'m| am| would)? )?(?:want|wants|wanting|would like|like to|hope|hoping|plan|planning|looking|trying|going|need|interested|thinking|become|becoming|study|studying|transfer|transferring|enroll|enrolling|go to|get into|work as|be an?)(?= |$)/;
  // "I also have firefighter 1A" (Sam, 2026-12-30) says what they hold, as "I have" does.
  var HAS = /(^| )(?:i (?:also |already |now |just |still |recently )?(?:have(?! to )|got|hold|earned|took|finished|completed|passed|served|worked|work|was)|i've|i am (?:also )?an?|i'm (?:also )?an?|my|with an?|have an?|has an?|holds?|already have|from my)(?= |$)/;
  var FILLER = ("toward towards many much unit units bring brings brought long cost costs a an the and or but so to at in on of for from with my your our their his her me i i'm i've i'd im ive am is are was were be been do does did can could will would should how what where when which who why if it its this that there here some any " +
    "have has had got get gets getting hold holds earned earn took take taking finished finish completed complete passed pass served serve worked work working want wants wanting like hope hoping plan planning looking look trying try going go goes stay stays staying remain also already now just still recently need needs interested thinking think become becoming study studying transfer transferring enroll enrolling start starting use count counts apply help please hi hello hey sierra thanks thank " +
    "college colleges community school credit credits cpl prior learning class classes course courses program programs degree degrees major career job jobs field pathway pathways certificate certificates cert certs certification certifications certified license licenses licensed licence card cards training trained experience years year ago last already now also about into as well just really currently new old high next near nearby closest years' " +
    "campus university universities online evening evenings weekend weekends night nights spring summer fall winter semester student students people person anyone veteran veterans you we they he she them being give gives given accept accepts accepted earns worth waived exam exams test tests good best better great right easy hard fast short free available live lives living " +
    "one two three four five six seven eight nine ten s t re ve ll d m").split(" ");
  var DROP = Object.create(null);   // a plain object answers to "constructor", a word a reader may type
  FILLER.forEach(function (w) { DROP[w] = true; });
  /* "Credit for my EMT for a paramedic program" (Sam, 2026-12-29): with no word such as want or going, what follows the last
     "for", "into" or "to" and names a program, or any "toward", is where the reader is headed, and what stands before it is
     what they have. "Credit for my welding certificate" is one thing, since nothing they have stands before it. */
  var GOAL = /(^| )(?:(?:for|into|to|in) (?:(?:an?|the|my|your|their|our|his|her) )?(?=[^|]*?(?:^| )(?:programs?|degrees?|majors?|pathways?|academy|academies)(?= |$))|towards? )/g;
  function goalAt(text) {
    var m, at = -1;
    GOAL.lastIndex = 0;
    while ((m = GOAL.exec(text))) { if (keep(text.slice(0, m.index)).length) at = m.index; GOAL.lastIndex = m.index + 1; }
    return at;
  }
  // A number stays with the word it numbers (Firefighter 1), and a word said twice counts once.
  function keep(text) {
    var out = [], held = false;
    text.split(" ").forEach(function (w) {
      var number = /^\d{1,2}[a-z]?$/.test(w), stays = w && !DROP[w] && (!number || held);
      if (stays) { var i = number ? -1 : out.indexOf(w); if (i >= 0) out.splice(i, 1); out.push(w); }
      held = !!stays && !number;
    });
    return out;
  }
  /* The longest run of the words that names something: the whole phrase first, then shorter runs, the later one first,
     since English puts the thing itself last ("journeyman electrician", "Navy corpsman"). */
  function best(words, college, finds, full) {
    if (!words.length || typeof finds !== "function") return words.join(" ");
    for (var n = Math.min(words.length, 6); n > 0; n--) for (var i = words.length - n; i >= 0; i--) {
      var run = words.slice(i, i + n).join(" ");
      if ((n > 1 || run.length > 1) && finds(run, college, !!full) > 0) return run;
    }
    return "";
  }

  var QUESTION = /^(how|what|when|where|which|who|why|can|could|do|does|did|is|are|was|will|would|should) /;
  /* A plain question is Sierra's to answer: "Is this program online?", "Do I need a high school diploma?", "How do I send my
     transcript?" Its words name something here only where the question asks for it: what the reader holds beside a word such
     as credit or count ("Does EMT count here?"), or a program beside the word program ("Is there a welding program?") or
     after a college that has or offers it. Asked on three live pages on 2026-12-29, 20 of 37 such questions had drawn the
     offer of a search for "online", "diploma", "aid", "pay" or "time". */
  var CREDIT = /(^| )(?:credits?|counts?|accept(?:s|ed)?|earns?|worth|waived?|gets? for)(?= |$)/;   // "What can I get for a food handler card?"
  var TOWARD = /(?:^| )(?:counts? (?:for|to|in|into)|(?:counts?|credits?|units?) towards?)(?= )/;   // "what counts for nursing"
  var PROGRAM = /^(?:programs?|degrees?|majors?|certificates?|pathways?|academy|academies|apprenticeships?)$/, INTO = /^(?:in|for|of|as)$/;
  var OFFERS = /(?:^| )(?:colleges?|schools?|where|who|\|) (?:[a-z]+ ){0,3}?(?:have|has|offers?|teach|teaches|learn) ([^|]+)/;
  function beside(t) {   // the words that stand beside the word program
    var w = t.split(" "), out = [];
    w.forEach(function (x, i) {
      if (out.length || !PROGRAM.test(x)) return;
      for (var j = i - 1; j >= 0 && w[j] !== "|" && !DROP[w[j]]; j--) out.unshift(w[j]);
      if (out.length || /^(?:this|that|the|your|my|our)$/.test(w[i - 1] || "")) return;   // "this program" is the one on screen
      for (j = i + 1; j < w.length && DROP[w[j]] && !INTO.test(w[j]); j++);               // "programs do you have in nursing"
      if (INTO.test(w[j] || "")) for (j++; j < w.length && w[j] !== "|" && !(DROP[w[j]] && out.length); j++) if (!DROP[w[j]]) out.push(w[j]);
    });
    return out;
  }
  function read(text, know) {
    know = know || {};
    var said = String(text || "").replace(/\s+/g, " ").trim(), t = plain(said), c = collegeIn(t, know.colleges), rest = c ? (t.slice(0, c.i) + " | " + t.slice(c.i + c.n.length)).replace(/\s+/g, " ").trim() : t;
    var h = HEADED.exec(rest), has = HAS.exec(rest), head = rest, tail = "", question = /\?$/.test(said) || QUESTION.test(t);
    if (question && h && /needs?$/.test(h[0])) {                                             // "Do I need math?" asks; "What do I need to become a nurse?" is headed there
      var on = h.index + h[0].length; h = HEADED.exec(rest.slice(on)); if (h) h.index += on;
    }
    if (question && has && /^ ?(?:have|has) an?$/.test(has[0])) has = null;                                                // "Which colleges have a welding program?"
    if (question && !h && has && /^ ?my$/.test(has[0]) && !CREDIT.test(rest) && !(goalAt(rest) > has.index)) has = null;   // "How do I send my transcript?"
    if (h && (!has || has.index < h.index)) { head = rest.slice(0, h.index); tail = rest.slice(h.index); }
    else if (h && has) { tail = rest.slice(0, has.index); head = rest.slice(has.index); }   // "I want nursing and I have an LVN license"
    else if (has) { var g = goalAt(rest); if (g > has.index) { head = rest.slice(0, g); tail = rest.slice(g); } }
    head = head.replace(/\|/g, " "); tail = tail.replace(/\|/g, " ");
    var college = c ? c.college : "", have = keep(head), want = keep(tail);
    var asks = !has && !h && question && have.length < t.split(" ").length;                  // "How many units can I bring?" is hers to answer
    if (asks && CREDIT.test(rest)) {
      var m = TOWARD.exec(rest); want = m ? keep(rest.slice(m.index + m[0].length)) : [];
      if (m) have = keep(rest.slice(0, m.index));
      if (know.finds && !(have.length && know.finds(have.join(" "), college, true))) have = [];   // "Do you accept the Cal Grant?" names no credential
    }
    else if (asks) { have = []; want = /(^| )(this|these)( |$)/.test(rest) ? [] : beside(rest); if (!want.length && (OFFERS.exec(rest) || 0)) want = keep(OFFERS.exec(rest)[1]); }
    else if (!has && !h) { want = have; have = []; }                                         // bare words, "welding Cerritos", are a search
    else if (question && !has) have = [];                                                    // "Can students enroll?"
    var typed = keep(rest.replace(/\|/g, " ")), R = { said: said, college: college, have: best(have, college, know.finds, question), want: best(want, college, know.finds, asks), asks: asks };
    R.typed = typed.join(" "); R.search = !has && !h && !question && !!(typed.length || college); R.bare = R.search && R.typed === R.want;
    return R;
  }
  window.CPL_PATHWAYS_SAY = { read: read, plain: plain, collegeIn: function (t, list) { var c = collegeIn(plain(t), list); return c ? c.college : ""; } };
})();
