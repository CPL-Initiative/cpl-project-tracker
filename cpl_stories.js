// My CPL Stories (#cpl-stories): the team's stories manager, a working port of the mock Sam approved in S800 and asked
// for on 2026-12-12 (S801). Owner Sam; Kristen uses it most (r-my-cpl-stories-mock-owner-sam-user-kristen-2026-12-12).
// The mock: CPLBrain/04-projects/cpl-initiative/my-cpl-stories/Main.dc.html. Its function is ported here, never its
// colors: every color is a First Light token.
//
// Sam, 2026-12-12, in session: "I want to create the manager board as fully functional ... but gray out the pii
// collecting fields so we can't store data there yet (full name, email)", then "add it as a cobi view accessible from
// the side menu to team phrase on majic link only". So:
//   * The data lives in cpl_stories (kb/migrations/2026-12-12_s801_cpl_stories.sql, PR #4676). Reads and writes go
//     through PostgREST with the Library's headers: the team phrase (x-team-pass) or a reviewer sign-in. Logged out,
//     the tab shows only the shared sign-in gate. Table missing: one plain line, nothing else breaks.
//   * The full legal name, the student's email and the signed release form are drawn DISABLED with the HELD line, and
//     nothing here sends them: payload() takes only the table's own columns, and guard() refuses a body that carries a
//     held key or an email-shaped value (updated_by, a staff reviewer's sign-in address, aside).
//   * The feature rating is the numbers 1-5, team only, never stars and never public
//     (r-story-feature-rating-numbers-team-only-sam-2026-12-12).
//   * Insert and PATCH only, never DELETE: Hide sets status Hidden. updated_by is the reviewer's email, or
//     "team phrase" when the phrase was used.
//   * Photos go to the private cpl-library bucket at stories/<story_key>-<epoch>.<ext> and show through an
//     authenticated fetch to a blob URL; photo_url (a picture already public on the MAP website) shows directly.
//   * Every view has an address: #cpl-stories, #cpl-stories/cards, #cpl-stories/cards/<audience> (S839),
//     #cpl-stories/story/<story_key>. The filters (the organization and the audience too) last
//     the visit only (tabs never remember a filter).
//
// Sam, 2026-12-13 (S802), eight asks: "make the columns sortable / reformat to new style white to blue background and
// all other things like the mock showed, make all fonts on the view the same sans serif style / valencia and a few
// other photos are not showing / add an enhance photo button to deblur with a slider as to how much / upload all the
// photos from the ppt the same as if I dropped them in as additional photos ... i want to use the originals that
// weren't so zoomed in / Add a filter to select those from a certain college. list all our colleges in the filter /
// Add a checkbox to add or not the smallish college logo to the story below the text of the story / add a keyword
// search to go right to a record", and "use full width of the window like all recent views". So:
//   * The look is the mock's (the white-to-blue wash, its navies and lines, one sans-serif family), through tab-scoped
//     --cst-* tokens the way commons.js scopes its --cmn-* ones; dark maps each role onto a First Light dark token.
//     The tab drops COBI's 1400px column (commons.js's rule) and the list is a fixed-layout table across the window.
//   * Every list column but Photo and Headline sorts; College lists the 116 colleges and the 2 noncredit campuses (NOCE,
//     SDCCE); Find a story searches the words.
//     Sort, college and search last the visit only.
//   * A story with no photo shows its initials and "No photo yet"; a picture that fails shows "Photo did not load".
//   * Sharpen is an SVG unsharp filter whose strength is frame.sharpen (0-100); the stored file never changes.
//   * Additional photos live in photos (jsonb array of {path, source, added}); show_logo puts the college's logo
//     (stories/logos/<college-slug>.<ext> in the same bucket) below the story text. Both columns arrive in
//     kb/migrations/2026-12-13_s802_cpl_stories_photos_logo.sql; until it applies, the tab neither shows nor sends them.
//   * "Add stories or photos from a deck" (named "Add photos from the deck" before the v8 spec) reads the story deck (.pptx) in the browser: each slide's words name a story, and
//     each picture on it is taken as stored in the deck, before the slide's crop zoomed it.
// Tests: tests/cpl_stories_tab.test.js; the Stories sync asked for after a save, tests/cpl_stories_sync_now.test.js;
// the Organization selector and the Audience multi-select (F and G), tests/cpl_stories_org_audience.test.js.
(function () {
  "use strict";

  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  var SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
  var TABLE_URL = SUPABASE_URL + "/rest/v1/cpl_stories";
  var STORAGE = SUPABASE_URL + "/storage/v1";
  var BUCKET = "cpl-library";
  var TEAM_KEY = "cpl_team_pass";
  var WIDTH_KEY = "cplStoriesPanelW";
  var ROOT_ID = "cpl-stories-root";
  var TAB = "cpl-stories";
  var HELD = "Held: student data is not stored here yet (ruling, 2026-12-12).";
  // Never sent, whatever a control holds (r-story-permission-page-held-pii-team-library-sam-2026-12-12).
  var HELD_KEYS = ["legal", "email", "full_name", "release_file", "releaseFile", "legal_name", "phone"];
  var EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
  // The database's display_name check, in JavaScript: a full surname at the end is refused ("Matthew M." passes).
  // Mirrors #4676's check exactly: regexp_replace(display_name, ',?\s(Jr|Sr|II|III|IV)\.?$', '') !~ '\s[[:alpha:]''-]{2,}\.?$'
  // ("Mary Ann" is refused; "Mary Ann P.", "Matthew M." and "Santiago V., Jr." pass).
  var SUFFIX_RE = /,?\s(Jr|Sr|II|III|IV)\.?$/;
  var SURNAME_RE = /\s[\p{L}'-]{2,}\.?$/u;
  function fullSurname(name) { return SURNAME_RE.test(String(name || "").replace(SUFFIX_RE, "")); }
  var COLS = ["story_key", "display_name", "college", "path", "units", "units_label", "units_note", "headline", "short_story",
    "story", "full_story", "quote", "agency", "issuer", "transfer", "include_credential", "rating", "status", "status_why",
    "look", "consent", "consent_date", "release", "release_how", "photo_path", "photo_url", "original_path", "frame", "web", "source",
    "photos", "show_logo", "display_order", "organization", "audiences", "crops"];
  // S802's two columns, S809's display_order and S839's organization, audiences and crops: sent only when the loaded
  // rows carry them, so the tab can ship before the migration applies (crops: the crop controls stay hidden until then).
  var LATE_COLS = ["photos", "show_logo", "display_order", "organization", "audiences", "crops"];
  // The fields whose change makes a published story a draft again (the mock's rule): the words and the picture, not
  // the bookkeeping.
  var META = ["status", "status_why", "rating", "consent", "consent_date", "release", "release_how", "look", "source", "photos", "show_logo", "organization", "audiences", "display_order"];
  // Organization and Audience (Sam's testing on #5045, items F and G, 2026-12-18; S839). A story belongs to one
  // organization; the list opens on CPL Initiative, and a record with none reads as CPL Initiative. The five are a fixed
  // list here (Sam named them and did not ask to add more; cobi_orgs.js's sites are a different set). Audiences are a
  // list Sam grows himself: the table cpl_story_audiences (kb/migrations/2026-12-18_s839_cpl_stories_org_audience.sql)
  // seeded with these eight, which also stand in until the table answers. A story carries the slugs of its audiences,
  // and the Cards gallery shows one audience at #cpl-stories/cards/<slug>.
  var ORGS = ["CPL Initiative", "Finance", "Communications", "Academic Affairs", "Chancellor's Office"], ORG0 = ORGS[0];
  var AUD_URL = SUPABASE_URL + "/rest/v1/cpl_story_audiences";
  var AUD_RE = /^[a-z0-9][a-z0-9-]{0,59}$/;
  var AUDIENCES0 = [
    ["prospective-cpl-students", "Prospective CPL students"], ["current-cpl-students", "Current CPL students"],
    ["faculty-counselors", "Faculty and counselors"], ["college-administrators", "College administrators"],
    ["general-public", "General public"], ["adult-ed-noncredit", "Adult ed / non-credit"],
    ["apprenticeship-journeyworker", "Apprenticeship and journey worker"], ["high-school", "High school"]
  ].map(function (a, i) { return { slug: a[0], label: a[1], sort: (i + 1) * 10 }; });
  var STATUSES = ["Published", "Draft", "Needs a look", "Waiting on permission", "Hidden"];
  var CONSENTS = [["Not recorded", "Not recorded"], ["Asked", "Asked, waiting"], ["Given", "Agreed"], ["Declined", "Declined"], ["Withdrawn", "Withdrawn"]];
  var RELS = [["name", "Name as shown"], ["photo", "Photo"], ["story", "Story and words"], ["video", "Video or audio"]];
  var RELHOW = ["", "Online form", "Paper form, scanned", "The college's own release"];
  var FILTERS = [
    ["all", "All", function () { return true; }],
    ["look", "Needs a look", function (r) { return r.status === "Needs a look" || (r.look || []).length > 0; }],
    ["draft", "Drafts", function (r) { return r.status === "Draft"; }],
    ["wait", "Waiting on permission", function (r) { return r.status === "Waiting on permission"; }],
    ["published", "Published", function (r) { return r.status === "Published"; }],
    ["web", "On the MAP website", function (r) { return !!(r.web && r.web.name); }],
    ["hidden", "Hidden", function (r) { return r.status === "Hidden"; }]
  ];
  // The preview shows each real view (Sam, 2026-12-13: "revise the view options to show the actual view of each ... I
  // need to be able to preview how it will really work"). Each is the real page drawn at its own width in a frame and
  // scaled to the panel, fed the record being edited: the Team Library hero (its own rules, below), the story view
  // (library/my-cpl-story/ opened with ?preview=1, which reads previewStory() from this tab), and the Fact Sheet card
  // (fact-sheet/cpl_stories_render.js with the Fact Sheet's own stylesheet). The MAP website lives off this site, so its
  // tab compares the words; Sources and history is the record's provenance.
  // UI spec v8 (Sam, 2026-12-18): the first is the Hero header (item 5), the hero every COBI hero view shares; the
  // Sources and history view is gone (item 9), its facts stay in the Story details at the panel's foot.
  var PREVIEWS = [["hero", "Hero header"], ["story", "Story slide show"], ["fact", "Fact Sheet"], ["web", "MAP website"]];
  var PV_NAME = { hero: "Hero header", story: "Story slide show", fact: "Fact Sheet", web: "MAP website" };
  // The framing box takes the surface's photo shape: the Hero header and the slide show's shorter frames (item 5:
  // 2.5 to 1 in the sidebar; item 6: 2.7 to 1), the Fact Sheet card's photo and the MAP website card's photo column.
  var FRAME_ASPECT = { hero: "2.5/1", story: "2.7/1", fact: "4/3", web: "1/1" };
  var WIDTHS = [["desktop", "Desktop"], ["phone", "Phone"]];
  // A crop for each view (Sam, 2026-12-18, r-stories-per-view-crop-sam-2026-12-18): "i can't seem to find a position
  // and size for the photo that works on all views", "another way would be for me to be able to position the pic in
  // each preview", "could we just use a tradition crop method for each view?", and "keep the focus point so when people
  // resize their screen the image tries to keep the focal point as much as possible". Each frame shape a preview tab
  // shows has its own crop (cpl_stories.crops, keyed by view, fractions of the original photo), drawn in a crop box
  // locked to that shape. The shapes, width over height, are library/story_hero.js VIEWS (a test fails on drift):
  //   hero_desktop 1.55   the Hero header's photo box at desktop: 62% of a 2.5 to 1 header
  //   hero_phone   1.83   the Hero header's photo band on a phone: the header's width (366px at 390) by 200px
  //   story_desktop 0.9   the slide show's photo column on a 16 by 9 screen: 44vw by the hero's height
  //   story_phone  1.79   the slide show's photo on a phone: the width by 56vw
  //   fact_card    4/3    the Fact Sheet card's photo
  //   website_card 3      the MAP website card's photo band, 315 by 104
  // A view with no crop shows today's framing, so nothing public changes until a person crops that view. The focus
  // point (the lens, frame dx and dy) starts each view's crop and keeps the face in the frame on public pages whose
  // shape differs from the crop's.
  var CROP_VIEWS = { hero_desktop: 1.55, hero_phone: 1.83, story_desktop: 0.9, story_phone: 1.79, fact_card: 4 / 3, website_card: 3 };
  var CROP_NAME = { hero_desktop: "Hero header, desktop", hero_phone: "Hero header, phone", story_desktop: "Story slide show, desktop",
    story_phone: "Story slide show, phone", fact_card: "Fact Sheet card", website_card: "MAP website card" };
  var CROP_SURF = { hero_desktop: "hero", hero_phone: "hero", story_desktop: "story", story_phone: "story", fact_card: "fact", website_card: "web" };
  var CROP_MIN = 0.05, CROP_STEP = 0.01, CROP_BIG = 0.05;
  // The slide show's true proportions (decision 5): a 16 by 9 screen, drawn whole and scaled down, so the signature
  // shows where it really lands. Before the crops column, the older 1440 by 533 frame stays.
  var SLIDE_W = 1440, SLIDE_H = 810;
  var STORY_DIR = "library/my-cpl-story/";
  // The heroes' measured framing per story, copied from library.js (HERO_FRAME); a story a person framed here (version
  // 2) carries its own. tests/cpl_stories_preview.test.js fails the moment the copy differs from library.js. The Hero
  // header preview is drawn by library/story_hero.js (header, headerCss, wireHeader), the one copy every hero shares.
  var HERO_FRAME = {
    valencia: { contain: true, ds: "1.2", d0: "100% 0%", bg: "black" },
    ismael: { dy: "62%", py: "55%" }, brody: { dy: "27%", py: "29%" }, luis: { dy: "20%", py: "22%" },
    christian: { dy: "30%", py: "30%" }, randy: { dy: "22%", py: "22%" }, matthewm: { dy: "9%", py: "16%" }, april: { dy: "60%", py: "40%" },
    jorge: { dy: "70%", py: "30%" }, garet: { dy: "70%", py: "22%" }, corey: { dy: "80%", py: "32%" }, koa: { dy: "42%", py: "42%" },
    santiagojr: { dy: "30%", py: "27%", ds: "1.65", ps: "1.65", d0: "56% 38%" }, santiagosr: { dy: "30%", py: "27%", ds: "1.65", ps: "1.65", d0: "28% 38%" },
    nadine: { dy: "12%", py: "15%" }, brandon: { dy: "55%", py: "52%" }, josias: { dy: "20%", py: "22%" }, haley: { dy: "75%", py: "70%" },
    marth: { dy: "90%", py: "42%" }, matthewh: { dy: "22%", py: "16%" }, johnn: { dy: "55%", py: "55%", ds: "1.65", ps: "1.65", d0: "45% 55%" },
    kevin: { contain: true, bg: "kevin" }, eric: { dy: "80%", py: "32%" }, connor: { dy: "90%", py: "28%" },
    julio: { dy: "60%", py: "60%", ds: "1.65", ps: "1.65", d0: "50% 62%" }, david: { dy: "80%", py: "42%" }, joey: { dy: "30%", py: "12%" },
    darrell: { dy: "40%", py: "42%" }, mauricio: { dy: "40%", py: "40%" }, harold: { dy: "60%", py: "55%" }, johnr: { dy: "85%", py: "80%" },
    jason: { dy: "30%", py: "32%" }, rocio: { dy: "40%", py: "42%" }, juan: { dy: "30%", py: "30%" }, sierra: { dy: "75%", py: "70%" },
    doron: { dy: "80%", py: "32%" }, perry: { dy: "75%", py: "70%" }
  };
  var FRAME0 = { dx: 50, dy: 35, py: 35, zoom: 100, sigX: 5, sigY: 4, sharpen: 0, sx: 0, sy: 0 };
  // Framing for each preview surface (Sam's UI spec v8, 2026-12-18, item 10: the editor's position, zoom and Show the
  // whole photo on all four surfaces). The top-level frame is the Hero header's; a surface a person framed on its own
  // keeps its values under frame.s.<surface>, and one never framed takes the Hero header's. sx and sy nudge the photo
  // inside its box (percent of the box, right and down; up is negative), over a soft blurred copy of itself that fills
  // what the nudge uncovers: the left-edge safe zone (item 5) is sx 15, and a subject at the photo's bottom edge rises
  // with zoom and a negative sy, past the edge a plain pan stops at.
  var SURFACES = ["hero", "story", "fact", "web"], SURF_KEYS = { dx: 1, dy: 1, zoom: 1, fit: 1, sx: 1, sy: 1 };
  var NUDGE = { sx: [-30, 40], sy: [-40, 40] }, SAFE_SX = 15;
  // Frame version 2 (S822, Sam, 2026-12-16: "they come in zoomed with no room to crop (or zoom out)"). A frame a person
  // set with one of these controls carries v: 2 and "fit" (Show the whole photo); only such a frame reaches the public
  // pages (scripts/stories_sync.py carries it on the story's entry, and the heroes and the slide show read it there).
  // A frame without v: 2 changes nothing public: the heroes keep their own measured framing (HERO_FRAME).
  var FRAME_V = 2, FRAME_PUBLIC = { dx: 1, dy: 1, py: 1, zoom: 1, fit: 1, sx: 1, sy: 1 }, ZOOM_MAX = 300;
  var PHOTO_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
  var VIEW_MIN = 360, PANEL_MIN = 360, PANEL_STEP = 40;
  var LOGO_EXTS = ["png", "jpg", "webp", "svg"];
  // Every California community college by its display name: the 116 of entity_kind "college" in the newest identity
  // crosswalk (kb/college_identity/<date>/crosswalk.json) and its two noncredit campuses, entity_kind
  // "continuing_education" (NOCE and SDCCE; Sam, 2026-12-13: "include the noncredit campuses noce and sdcce, so 118
  // colleges"). tests/cpl_stories_tab.test.js fails when the list and the crosswalk part.
  var COLLEGES = [
    "Allan Hancock College", "American River College", "Antelope Valley College", "Bakersfield College",
    "Barstow Community College", "Berkeley City College", "Butte College", "Cabrillo College",
    "Calbright College Non-Credit", "Cañada College", "Cerritos College", "Cerro Coso Community College",
    "Chabot College", "Chaffey College", "Citrus College", "City College of San Francisco",
    "Clovis Community College", "Coalinga College", "Coastline Community College", "College of Alameda",
    "College of Marin", "College of San Mateo", "College of the Canyons", "College of the Desert",
    "College of the Redwoods", "College of the Sequoias", "College of the Siskiyous", "Columbia College",
    "Compton College", "Contra Costa College", "Copper Mountain College", "Cosumnes River College",
    "Crafton Hills College", "Cuesta College", "Cuyamaca College", "Cypress College", "De Anza College",
    "Diablo Valley College", "East Los Angeles College", "El Camino College", "Evergreen Valley College",
    "Feather River College", "Folsom Lake College", "Foothill College", "Fresno City College", "Fullerton College",
    "Gavilan College", "Glendale Community College", "Golden West College", "Grossmont College", "Hartnell College",
    "Imperial Valley College", "Irvine Valley College", "Lake Tahoe Community College", "Laney College",
    "Las Positas College", "Lassen College", "Lemoore College", "Long Beach City College",
    "Los Angeles City College", "Los Angeles Harbor College", "Los Angeles Mission College",
    "Los Angeles Pierce College", "Los Angeles Southwest College", "Los Angeles Trade Technical College",
    "Los Angeles Valley College", "Los Medanos College", "Madera College", "Mendocino College", "Merced College",
    "Merritt College", "MiraCosta College", "Mission College", "Modesto Junior College",
    "Monterey Peninsula College", "Moorpark College", "Moreno Valley College", "Mt. San Antonio College",
    "Mt. San Jacinto College", "Napa Valley College", "Norco College", "North Orange Continuing Education", "Ohlone College", "Orange Coast College",
    "Oxnard College", "Palo Verde College", "Palomar College", "Pasadena City College", "Porterville College",
    "Reedley College", "Rio Hondo College", "Riverside City College", "Sacramento City College",
    "Saddleback College", "San Bernardino Valley College", "San Diego City College", "San Diego College of Continuing Education", "San Diego Mesa College",
    "San Diego Miramar College", "San Joaquin Delta College", "San Jose City College", "Santa Ana College",
    "Santa Barbara City College", "Santa Monica College", "Santa Rosa Junior College", "Santiago Canyon College",
    "Shasta College", "Sierra College", "Skyline College", "Solano Community College", "Southwestern College",
    "Taft College", "Ventura College", "Victor Valley College", "West Los Angeles College", "West Valley College",
    "Woodland Community College", "Yuba College"
  ];
  // The sortable columns (Sam, 2026-12-13): each a key and how a row reads for it.
  var SORTS = {
    name: function (r) { return String(r.display_name || "").toLowerCase(); },
    college: function (r) { return String(r.college || "").toLowerCase(); },
    path: function (r) { return String(r.path || "").toLowerCase(); },
    units: function (r) { var n = parseFloat(r.units); return isFinite(n) ? n : null; },
    rating: function (r) { return r.rating == null ? null : Number(r.rating); },
    status: function (r) { return String(r.status || "").toLowerCase(); },
    updated: function (r) { return r.updated_at ? String(r.updated_at) : null; }
  };

  var state = {
    rows: null, loading: false, error: null, missing: false,
    view: "list", filter: "all", sel: null, draft: null, saved: null, isNew: false,
    errs: {}, msg: "", msgErr: false, busy: false, preview: "hero", mail: false, copied: "",
    pending: null, addOpen: false, arriveKey: null, photos: {}, panelW: null, lookNew: "",
    sort: null, college: "", q: "", has: { photos: false, show_logo: false }, failed: {}, sharpOpen: false, moreFrame: false, cropOpen: false, aspect: {},
    logos: {}, deck: null, pvWidth: "desktop", pub: null, pubLoading: false,
    // The Order view (Sam, 2026-12-14): the story keys in the order being set, whether it differs from the saved one,
    // and a save on its way. Null until the view opens; a visit starts it fresh.
    order: null,
    // The one line that says the Stories sync was asked for after a save (syncSoon below); a visit starts it empty.
    syncSaid: "",
    // Refresh now is waiting on its answer (or on the two-minute hold); the word is off until then.
    syncBusy: false,
    // The popup after a press of Refresh now (refreshPopDraw): the runs it follows. It outlives a visit while it runs.
    refreshJob: null,
    // Organization and Audience (F and G): the organization the list shows (CPL Initiative each visit), the audience the
    // Cards gallery shows ("" is every audience), the audience list as loaded, and the Add audience box.
    org: ORG0, aud: "", audiences: AUDIENCES0.map(function (a) { return Object.assign({}, a); }), audTable: null, audNew: ""
  };

  // ── storage + headers (library.js's pattern: the phrase when there is one, else a reviewer sign-in) ──────────────
  function teamPhrase() { try { return window.localStorage.getItem(TEAM_KEY) || ""; } catch (e) { return ""; } }
  function reviewerSession() {
    try { return (window.CPL_REVIEWER_SIGNIN && window.CPL_REVIEWER_SIGNIN.getSession()) || null; } catch (e) { return null; }
  }
  function reviewerToken() { var s = reviewerSession(); return (s && s.access_token) || ""; }
  function unlocked() { return !!(teamPhrase() || reviewerToken()); }
  function headers(extra) {
    var h = { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON };
    var p = teamPhrase();
    if (p) h["x-team-pass"] = p;
    else { var rt = reviewerToken(); if (rt) h.Authorization = "Bearer " + rt; }
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) h[k] = extra[k];
    return h;
  }
  function whoWrites() {
    if (teamPhrase()) return "team phrase";
    var s = reviewerSession();
    return String((s && (s.email || (s.user && s.user.email))) || "reviewer sign-in").slice(0, 120);
  }

  // ── small helpers ────────────────────────────────────────────────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function copy(o) { return JSON.parse(JSON.stringify(o == null ? null : o)); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function stamp(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }
  function words(t) { return String(t || "").trim().split(/\s+/).filter(Boolean).length; }
  function frameOf(r) {
    var f = (r && r.frame) || {}, o = {};
    for (var k in FRAME0) { var n = parseFloat(f[k]); o[k] = isFinite(n) ? n : FRAME0[k]; }  // the mock kept "50%"
    if (f.sigV === 2) o.sigV = 2;  // the signature was placed on the true slide (moveSig): the slide show draws it there
    if (f.v === FRAME_V) { o.fit = !!f.fit; o.v = FRAME_V; if (f.s && typeof f.s === "object") o.s = copy(f.s); return o; }
    // An older frame opens showing what the heroes draw today: the whole photo where HERO_FRAME says contain, and its
    // scale as the zoom. Reading it marks nothing; the frame becomes version 2 when a person changes a control.
    var h = HERO_FRAME[r && r.story_key] || {}, ds = Math.round(parseFloat(h.ds) * 100);
    o.fit = typeof f.fit === "boolean" ? f.fit : !!h.contain;
    if (o.zoom === FRAME0.zoom && isFinite(ds) && ds > 100) o.zoom = Math.min(ZOOM_MAX, ds);
    return o;
  }
  // The surface the framing controls set: the preview showing (the Hero header unless another is open).
  function frameTarget() { return SURFACES.indexOf(state.preview) > 0 ? state.preview : "hero"; }
  // The frame as the controls show it for one surface: the Hero header's values, with that surface's own on top.
  function frameView(r, surf) {
    var o = frameOf(r), own = surf && surf !== "hero" && o.s && o.s[surf];
    if (own) for (var k in SURF_KEYS) if (own[k] != null) o[k] = k === "fit" ? !!own[k] : (isFinite(parseFloat(own[k])) ? parseFloat(own[k]) : o[k]);
    o.own = !!own; o.surf = surf || "hero";
    return o;
  }
  // One control's value, written where the showing surface keeps it; any framing a person sets makes the frame
  // version 2. The first change on a surface other than the Hero header copies the Hero header's values there.
  function setFrame(d, k, v, surf) {
    var fr = frameOf(d);
    surf = surf || frameTarget();
    if (surf !== "hero" && SURF_KEYS[k]) {
      fr.s = fr.s || {};
      if (!fr.s[surf]) { var seed = {}; for (var j in SURF_KEYS) seed[j] = fr[j]; fr.s[surf] = seed; }
      fr.s[surf][k] = v;
    } else fr[k] = v;
    if (FRAME_PUBLIC[k]) fr.v = FRAME_V;
    d.frame = fr;
    return frameView(d, surf);
  }
  // The lens (Sam, 2026-12-18, on #5045): one focal point for every surface. Its center, in percent of the whole photo,
  // becomes the Hero header's position (desktop and the phone band alike), and each surface framed on its own drops its
  // own position so it takes this one; a surface's own Zoom, Show the whole photo and nudge stay as they were.
  function setFocus(d, x, y) {
    var fr = frameOf(d), c = function (n) { return Math.max(0, Math.min(100, Math.round(n))); };
    fr.dx = c(x); fr.dy = c(y); fr.py = c(y);
    if (fr.s) for (var k in fr.s) if (fr.s[k] && typeof fr.s[k] === "object") { delete fr.s[k].dx; delete fr.s[k].dy; }
    fr.v = FRAME_V;
    d.frame = fr;
    return fr;
  }
  // Moves the lens and everything that shows the focal point: the lens, the framing box, the sliders and the preview.
  function moveLens(x, y) {
    var d = state.draft; if (!d) return;
    var fr = setFocus(d, x, y), lens = document.getElementById("cst-lens");
    if (lens) { lens.style.left = fr.dx + "%"; lens.style.top = fr.dy + "%"; lens.setAttribute("aria-label", lensLabel(fr)); }
    ["dx", "dy", "py"].forEach(function (k) {
      var el = document.getElementById("cst-fr-" + k), lab = document.querySelector('[data-live="frame.' + k + '"]');
      if (el) el.value = fr[k];
      if (lab) lab.textContent = Math.round(fr[k]) + "%";
    });
    if (crops()) {
      var v = cropView(), R = state.aspect[cropSrc(d)];
      if (v && R && !savedCrop(d, v)) drawBox(v, defaultCrop(d, v, R));
    }
    refreshLive("frame.dx");
  }
  function lensLabel(fr) {
    return "Focal point: " + Math.round(fr.dx) + "% from the left, " + Math.round(fr.dy) + "% from the top. Drag the lens, or use the arrow keys.";
  }
  // ── the crop for each view ────────────────────────────────────────────────────────────────────────────────────────
  // The view the open preview tab shows, at the width chosen (Desktop or Phone where the tab has both).
  function cropView() {
    var ph = state.pvWidth === "phone";
    if (state.preview === "story") return ph ? "story_phone" : "story_desktop";
    if (state.preview === "fact") return "fact_card";
    if (state.preview === "web") return "website_card";
    return ph ? "hero_phone" : "hero_desktop";
  }
  function crops() { return !!state.has.crops; }
  function r4(n) { return Math.round(n * 10000) / 10000; }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  // A saved crop, or null: four fractions inside the photo (library/story_hero.js cropOf, the same limits).
  function cropOf(c) {
    if (!c || typeof c !== "object") return null;
    var x = parseFloat(c.x), y = parseFloat(c.y), w = parseFloat(c.w), h = parseFloat(c.h);
    if (![x, y, w, h].every(isFinite) || w < 0.02 || h < 0.02 || x + w > 1.0001 || y + h > 1.0001 || x < -0.0001 || y < -0.0001) return null;
    return { x: r4(clamp(x, 0, 1)), y: r4(clamp(y, 0, 1)), w: r4(clamp(w, 0, 1)), h: r4(clamp(h, 0, 1)) };
  }
  function savedCrop(d, v) { return crops() && d && d.crops && typeof d.crops === "object" ? cropOf(d.crops[v]) : null; }
  function savedCrops(d) {
    var o = {}, n = 0;
    for (var v in CROP_VIEWS) { var c = savedCrop(d, v); if (c) { o[v] = c; n++; } }
    return n ? o : null;
  }
  // The focus point as fractions of the photo: the lens (frame dx, dy), else its default (50%, 35%).
  function focusFr(d) { var fr = frameOf(d); return { x: r4(clamp(fr.dx, 0, 100) / 100), y: r4(clamp(fr.dy, 0, 100) / 100) }; }
  // The photo the views draw (the published one, else the upload, else the MAP website's): the crop is drawn on it, so
  // its fractions land on the same picture on every page.
  function cropSrc(d) { var p = previewStory() || {}; return p.photo ? absPhoto(p.photo) : photoSrc(d); }
  // Today's framing as a rectangle (decision 4): the view's object-fit cover at the frame's focal point, its zoom from
  // that point and its nudge, kept inside the photo. R is the photo's width over its height. Show the whole photo has
  // no rectangle that fills the frame, so it starts from the cover rectangle.
  function defaultCrop(d, v, R) {
    var A = CROP_VIEWS[v], fr = frameView(d, CROP_SURF[v]), h = HERO_FRAME[d && d.story_key] || {};
    var px = clamp(fr.dx, 0, 100) / 100, py = clamp(v === "hero_phone" ? fr.py : fr.dy, 0, 100) / 100, z = Math.max(1, (fr.zoom || 100) / 100);
    var ofx = px, ofy = py;  // the zoom's origin, in the frame: the focal point, or HERO_FRAME's d0 for an older frame
    if (fr.v !== FRAME_V && CROP_SURF[v] === "hero") {  // an older frame: the heroes draw HERO_FRAME's position
      var hy = parseFloat(v === "hero_phone" ? (h.py || h.dy) : h.dy), d0 = String(h.d0 || "").split(/\s+/).map(parseFloat);
      if (isFinite(hy)) py = ofy = hy / 100;
      if (d0.length === 2 && isFinite(d0[0]) && isFinite(d0[1])) {
        ofx = d0[0] / 100; ofy = d0[1] / 100;
        // S848: a contained photo (the whole picture on black, as Valencia's) is anchored at d0, so the box starts there
        // too; before this it started at mid-height and cut across her mouth while the hero showed her whole head.
        if (h.contain) { px = ofx; py = ofy; }
      }
    }
    var w0 = R > A ? A / R : 1, h0 = R > A ? 1 : R / A, x0 = (1 - w0) * px, y0 = (1 - h0) * py;
    var ox = x0 + w0 * ofx, oy = y0 + h0 * ofy, w = w0 / z, hh = h0 / z;
    var x = ox - (ox - x0) / z - w * (fr.sx || 0) / 100, y = oy - (oy - y0) / z - hh * (fr.sy || 0) / 100;
    return { x: r4(clamp(x, 0, 1 - w)), y: r4(clamp(y, 0, 1 - hh)), w: r4(w), h: r4(hh) };
  }
  function shownCrop(d, v, R) { return savedCrop(d, v) || (R ? defaultCrop(d, v, R) : null); }
  function setCrop(d, v, c) {
    var o = d.crops && typeof d.crops === "object" ? copy(d.crops) : {};
    o[v] = { x: r4(c.x), y: r4(c.y), w: r4(c.w), h: r4(c.h) };
    d.crops = o;
  }
  // A crop belongs to its picture: a new photo starts every view from its default again.
  function dropCrops(d) { if (d && d.crops && typeof d.crops === "object" && Object.keys(d.crops).length) d.crops = {}; }
  // The signature placed on the slide show preview (decision 5): percent of the photo column from its left and from
  // its foot, saved in the frame's sigX and sigY as before, with sigV 2 to say it was placed on the true slide.
  function moveSig(x, y) {
    var d = state.draft; if (!d || !crops()) return;
    var fr = frameOf(d);
    fr.sigX = Math.round(clamp(+x || 0, 0, 90) * 100) / 100; fr.sigY = Math.round(clamp(+y || 0, 0, 90) * 100) / 100; fr.sigV = 2;
    d.frame = fr;
    autosaveSoon(300);
  }
  // Move the box by dx, dy (fractions of the photo); it never leaves the photo.
  function moveCrop(c, dx, dy) { return { x: r4(clamp(c.x + dx, 0, 1 - c.w)), y: r4(clamp(c.y + dy, 0, 1 - c.h)), w: c.w, h: c.h }; }
  // Resize from a handle (n, s, e, w, ne, nw, se, sw) to the pointer at px, py (fractions of the photo). The box keeps
  // its view's shape: h = w * R / A in fractions, R the photo's shape and A the view's. A corner keeps the opposite
  // corner where it is; an edge keeps the opposite edge, and the other two edges grow evenly about the middle, shifted
  // to stay inside the photo. The box never leaves the photo and never gets smaller than CROP_MIN.
  function resizeCrop(c, hd, px, py, R, A) {
    var k = R / A, E = hd.indexOf("e") >= 0, W = hd.indexOf("w") >= 0, N = hd.indexOf("n") >= 0, S = hd.indexOf("s") >= 0;
    var minW = Math.max(CROP_MIN, CROP_MIN / k), w, h, ax, ay, maxW;
    if ((E || W) && (N || S)) {
      ax = E ? c.x : c.x + c.w; ay = S ? c.y : c.y + c.h;
      w = Math.max(Math.abs(px - ax), Math.abs(py - ay) / k);
      maxW = Math.min(E ? 1 - ax : ax, (S ? 1 - ay : ay) / k);
      w = clamp(w, Math.min(minW, maxW), maxW); h = w * k;
      return { x: r4(E ? ax : ax - w), y: r4(S ? ay : ay - h), w: r4(w), h: r4(h) };
    }
    if (E || W) {
      ax = E ? c.x : c.x + c.w;
      maxW = Math.min(E ? 1 - ax : ax, 1 / k);
      w = clamp(Math.abs(px - ax), Math.min(minW, maxW), maxW); h = w * k;
      return { x: r4(E ? ax : ax - w), y: r4(clamp(c.y + c.h / 2 - h / 2, 0, 1 - h)), w: r4(w), h: r4(h) };
    }
    ay = S ? c.y : c.y + c.h;
    var maxH = Math.min(S ? 1 - ay : ay, k);
    h = clamp(Math.abs(py - ay), Math.min(minW * k, maxH), maxH); w = h / k;
    return { x: r4(clamp(c.x + c.w / 2 - w / 2, 0, 1 - w)), y: r4(S ? ay : ay - h), w: r4(w), h: r4(h) };
  }
  // Grow or shrink about the middle by dw (a fraction of the photo's width), the keyboard's Shift and an arrow.
  function growCrop(c, dw, R, A) {
    var k = R / A, w = clamp(c.w + dw, Math.max(CROP_MIN, CROP_MIN / k), Math.min(1, 1 / k)), h = w * k;
    return { x: r4(clamp(c.x + c.w / 2 - w / 2, 0, 1 - w)), y: r4(clamp(c.y + c.h / 2 - h / 2, 0, 1 - h)), w: r4(w), h: r4(h) };
  }
  function cropLabel(v, c) {
    return "Crop for the " + CROP_NAME[v] + ": " + Math.round(c.w * 100) + "% of the photo's width, starting " + Math.round(c.x * 100) + "% from the left and " +
      Math.round(c.y * 100) + "% from the top. Drag it or use the arrow keys to move it; drag a handle or hold Shift with the arrow keys to resize it.";
  }
  function cropBoxStyle(c) { return "left:" + r4(c.x * 100) + "%;top:" + r4(c.y * 100) + "%;width:" + r4(c.w * 100) + "%;height:" + r4(c.h * 100) + "%"; }
  // The photo with the focus point, and, while a view is being cropped, its crop box: the whole photo, the box over it
  // locked to the view's shape, four corner and four edge handles, the outside dimmed.
  function lensHtml(d, src, fr, v) {
    var R = state.aspect[src], c = v && R ? shownCrop(d, v, R) : null;
    return '<div class="cst-lensbox' + (v ? " cst-cropping" : "") + '" id="cst-lensbox">' + picture(d, src, "", "", "").replace("<img", '<img id="cst-lens-img"') +
      (c ? '<div class="cst-cclip" aria-hidden="true"><div class="cst-cdim" id="cst-cdim" style="' + cropBoxStyle(c) + '"></div></div>' +
        '<div class="cst-cbox" id="cst-cbox" tabindex="0" role="group" aria-roledescription="crop box" data-view="' + v + '" aria-label="' + esc(cropLabel(v, c)) + '" style="' + cropBoxStyle(c) + '">' +
        ["nw", "n", "ne", "e", "se", "s", "sw", "w"].map(function (hd) { return '<span class="cst-ch cst-ch-' + hd + '" data-ch="' + hd + '" aria-hidden="true"></span>'; }).join("") + "</div>" : "") +
      '<button type="button" class="cst-lens" id="cst-lens" style="left:' + fr.dx + '%;top:' + fr.dy + '%" aria-label="' + esc(lensLabel(fr)) + '"></button></div>';
  }
  // The crop pane under the preview's tabs: which view, whether it is cropped yet, the box, Reset and Done.
  function cropPaneHtml(d) {
    var v = cropView(), src = cropSrc(d), mine = !!savedCrop(d, v);
    if (!src) return "";
    if (!state.pub) { loadPublished(); return '<div class="cst-crop" id="cst-crop"><p class="cst-hint">Loading the photo…</p></div>'; }
    return '<div class="cst-crop" id="cst-crop" role="region" aria-label="' + esc("Crop the " + CROP_NAME[v]) + '">' +
      '<p class="cst-hint" id="cst-crop-state">' + esc(cropStateWords(v, mine)) + "</p>" +
      (state.aspect[src] ? "" : '<p class="cst-hint">Loading the photo…</p>') +
      lensHtml(d, src, frameOf(d), v) +
      '<div class="cst-acts"><button type="button" class="cst-w" data-act="cropreset"' + (mine ? "" : " disabled") + ">Reset the crop</button></div></div>";
  }
  // S848 (Sam, 2026-12-21: "a simple ability to crop the picture in the frame"): the crop box and the focus circle sit on
  // one photo right under the preview, always open for the view the preview shows, so each move shows in the preview.
  function cropStateWords(v, mine) {
    return "Cropping the " + CROP_NAME[v] + (mine ? "." : ": today's framing.") + " Drag the box or its corners to crop; drag the circle to set the focus point.";
  }
  // The box for a view nobody has cropped follows the focus point (its default framing is drawn around it).
  function drawBox(v, c) {
    var b = document.getElementById("cst-cbox"), dim = document.getElementById("cst-cdim");
    if (b) { b.setAttribute("style", cropBoxStyle(c)); b.setAttribute("aria-label", cropLabel(v, c)); }
    if (dim) dim.setAttribute("style", cropBoxStyle(c));
  }
  // Draw the box where the crop now is and redraw the previews (theirs wait for typing to stop, as fields do).
  function showCrop(v, c) {
    var st = document.getElementById("cst-crop-state"), rs = document.querySelector('[data-act="cropreset"]');
    drawBox(v, c);
    if (st) st.textContent = cropStateWords(v, true);
    if (rs) rs.disabled = false;
    refreshPreview(true);
  }
  function webOf(r) { var w = (r && r.web) || {}; return { name: w.name || "", path: w.path || "", quote: w.quote || "", college: w.college || "" }; }
  // The card words the Fact Sheet and MAP website previews draw (Sam, 2026-12-18, on #5045: "configured from the student's
  // existing story fields"): the name as shown, the From-to path, the college, and the student's own words, else the
  // short story. The record's older web.name/path/quote/college and source stay in cpl_stories, unread here.
  function cardOf(r) {
    r = r || {};
    return { name: r.display_name || "", path: r.path || "", college: r.college || "", quote: r.quote || r.short_story || "" };
  }
  function relOf(r) { var x = (r && r.release) || {}; return { name: !!x.name, photo: !!x.photo, story: !!x.story, video: !!x.video }; }
  function consentWord(v) { var m = CONSENTS.filter(function (c) { return c[0] === v; })[0]; return m ? m[1] : (v || "Not recorded"); }
  function slugFor(name) {
    var s = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
    return (s || "story").replace(/^[^a-z0-9]+/, "");
  }
  function caption(r) {
    var lead = r.units ? r.units + " units of CPL" + (r.units_note ? " " + r.units_note : "")
      : (r.units_label && r.units_label.indexOf("TBD") < 0 ? r.units_label : "");
    return lead ? lead + (r.college ? " at " + r.college : "") : (r.college || "");
  }
  function credLine(r) {
    var n = String(r.display_name || "").split(/\s+/)[0] || "The student";
    if (r.agency && r.issuer) return n + "'s credit came from " + r.agency + " training, documented by " + r.issuer + ".";
    if (r.agency) return n + "'s credit came from " + r.agency + " training.";
    if (r.issuer) return n + "'s credit was documented by " + r.issuer + ".";
    return "";
  }
  function shortShown(r) {
    return String(r.short_story || "") + (r.include_credential && (r.issuer || r.agency) ? " Credit from " + (r.issuer || r.agency) + "." : "");
  }
  // The mock's Generate long story: the full story's sentences, course lines dropped, up to the slide's ~600 characters.
  function isCourse(p) {
    return /\(\d+(\.\d+)?( units?)?\)\s*$/i.test(p) || /^\d+ units? in /i.test(p) || /^[A-Z]{2,}[ -]?\d/.test(p) || /^[A-Z][a-z]+ \d{3}\b/.test(p) || /:$/.test(p);
  }
  function condense(r) {
    var cred = r.include_credential ? credLine(r) : "";
    var text = String(r.full_story || "").split(/\n+/).map(function (p) { return p.trim(); })
      .filter(function (p) { return p && !isCourse(p); }).join(" ").replace(/Impact( \([^)]*\))?:\s*/g, "");
    var sents = text.match(/[^.!?]+[.!?]+["”]?\s*/g) || [text];
    var room = 600 - (cred ? cred.length + 1 : 0), out = "";
    for (var i = 0; i < sents.length; i++) { if ((out + sents[i]).trim().length > room) break; out += sents[i]; }
    if (!out) out = text.slice(0, room - 1).replace(/\s+\S*$/, "") + "…";
    return (out.trim() + (cred ? " " + cred : "")).trim();
  }
  function blank() {
    return { story_key: "", display_name: "", college: "", path: "", units: null, units_label: "", units_note: "", headline: "",
      short_story: "", story: "", full_story: "", quote: "", agency: "", issuer: "", transfer: "", include_credential: false,
      rating: null, status: "Draft", status_why: "", look: [], consent: "Not recorded", consent_date: null,
      release: { name: false, photo: false, story: false, video: false }, release_how: "", photo_path: null, photo_url: null,
      original_path: null, frame: copy(FRAME0), web: {}, source: "", photos: [], show_logo: false,
      organization: state.org || ORG0, audiences: [] };
  }
  // The name's initials for the no-photo placeholder: "Valencia P." reads VP, "Santiago V., Jr." reads SV.
  function initials(name) {
    var w = String(name || "").replace(SUFFIX_RE, "").split(/[\s,]+/).filter(Boolean);
    return ((w[0] || "?").charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : "")).toUpperCase();
  }
  // Accents, case and spacing set aside, so "Canada College" finds Cañada College and a search finds "Jose" in "José".
  function fold(t) {
    var x = String(t == null ? "" : t);
    if (x.normalize) x = x.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return x.toLowerCase().replace(/\s+/g, " ").trim();
  }
  function photosOf(r) {
    var a = r && Array.isArray(r.photos) ? r.photos : [];
    return a.filter(function (p) { return p && typeof p.path === "string" && p.path; });
  }
  // Sharpen (Sam, 2026-12-13: "an enhance photo button to deblur with a slider as to how much"): an unsharp kernel
  // whose center weight grows with the amount, drawn by the browser over the picture. The file is never changed.
  function sharpAmount(r) { var n = Math.round(frameOf(r).sharpen); return Math.max(0, Math.min(100, isFinite(n) ? n : 0)); }
  function sharpFilter(n) {
    if (!n) return "";
    var id = "cst-sharp-" + n;
    if (!document.getElementById(id)) {
      var defs = document.getElementById("cst-sharp-defs");
      if (!defs) {
        defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        defs.setAttribute("id", "cst-sharp-defs"); defs.setAttribute("aria-hidden", "true"); defs.setAttribute("focusable", "false");
        defs.setAttribute("width", "0"); defs.setAttribute("height", "0");
        defs.setAttribute("style", "position:absolute;width:0;height:0;overflow:hidden");
        document.body.appendChild(defs);
      }
      var k = (n / 100) * 1.2, c = (1 + 4 * k).toFixed(3), e = (-k).toFixed(3);
      var f = document.createElementNS("http://www.w3.org/2000/svg", "filter");
      f.setAttribute("id", id); f.setAttribute("color-interpolation-filters", "sRGB");
      var m = document.createElementNS("http://www.w3.org/2000/svg", "feConvolveMatrix");
      m.setAttribute("order", "3"); m.setAttribute("preserveAlpha", "true"); m.setAttribute("edgeMode", "duplicate");
      m.setAttribute("kernelMatrix", ["0", e, "0", e, c, e, "0", e, "0"].join(" "));
      f.appendChild(m); defs.appendChild(f);
    }
    return "filter:url(#" + id + ");";
  }

  // ── what a write may carry ───────────────────────────────────────────────────────────────────────────────────────
  // payload(): the table's own columns only, so a held field can never ride along.
  function payload(d) {
    var out = {};
    COLS.forEach(function (c) {
      if (LATE_COLS.indexOf(c) >= 0 && !state.has[c]) return;  // the column is not there yet: never send it
      if (Object.prototype.hasOwnProperty.call(d, c)) out[c] = d[c];
    });
    if (out.units === "" || out.units === undefined) out.units = null;
    if (out.consent_date === "") out.consent_date = null;
    if (out.photo_url === "") out.photo_url = null;
    out.updated_by = whoWrites();
    return out;
  }
  // guard(): the last check before a body leaves the page. A held key or an email-shaped value stops the write.
  function guard(body) {
    var bad = null;
    (function walk(v, key) {
      if (bad) return;
      if (key && HELD_KEYS.indexOf(key) >= 0) { bad = key; return; }
      if (typeof v === "string") { if (key !== "updated_by" && EMAIL_RE.test(v)) bad = key || "a value"; return; }
      if (v && typeof v === "object") for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) walk(v[k], Array.isArray(v) ? key : k);
    })(body, "");
    return bad;
  }
  // The database's own rules, checked first so the reason shows beside the field before a round trip.
  var TEXT_FIELDS = ["display_name", "college", "path", "units_label", "units_note", "headline", "short_story", "story", "full_story",
    "quote", "agency", "issuer", "transfer", "status_why", "release_how", "source"];
  var EMAIL_WORDS = "An email address cannot be stored in a story. Remove it and save again. " + HELD;
  var NAME_WORDS = "The name as shown is a first name and last initial, as published (Matthew M.). A full surname, or a two-word first name with no initial, is not stored here.";
  function precheck(d) {
    var errs = {};
    if (!String(d.display_name || "").trim()) errs.display_name = "Give the name as shown, as published on the MAP website.";
    else if (fullSurname(d.display_name)) errs.display_name = NAME_WORDS;
    if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(String(d.story_key || ""))) errs.story_key = "The story key is lower-case letters, digits and dashes, up to 60.";
    if (d.units != null && d.units !== "" && !/^[0-9]{1,3}(\.[0-9]{1,2})?$/.test(String(d.units))) errs.units = "Units are a number, such as 12 or 4.5.";
    if (d.photo_url && !/^https:\/\/[A-Za-z0-9.-]+\//.test(d.photo_url)) errs.photo_url = "The picture's address starts with https://.";
    TEXT_FIELDS.forEach(function (f) { if (EMAIL_RE.test(String(d[f] || ""))) errs[f] = EMAIL_WORDS; });
    var w = d.web || {};
    ["name", "path", "quote", "college"].forEach(function (k) { if (EMAIL_RE.test(String(w[k] || ""))) errs["web." + k] = EMAIL_WORDS; });
    (d.look || []).forEach(function (n) { if (EMAIL_RE.test(String(n))) errs.look = EMAIL_WORDS; });
    return errs;
  }
  // A refusal from the database, in plain words beside the field it names.
  function refusal(status, body) {
    var j = null; try { j = JSON.parse(body); } catch (e) { /* plain text */ }
    var msg = String((j && (j.message || j.hint)) || body || ""), code = j && j.code;
    if (status === 401 || status === 403) return { field: null, words: "The team phrase or sign-in was refused. Unlock again at the top right of the page (Account on a phone) and retry." };
    if (code === "23505" || /duplicate key/.test(msg)) return { field: "story_key", words: "Another story already has this key. Choose another." };
    var m = /check constraint "cpl_stories_([a-z_]+?)(?:_check)?"/.exec(msg);
    if (m) {
      if (m[1] === "no_email") return { field: "_email", words: EMAIL_WORDS };
      if (m[1] === "display_name") return { field: "display_name", words: NAME_WORDS };
      return { field: COLS.indexOf(m[1]) >= 0 ? m[1] : null, words: "The database refused this value (" + m[1].replace(/_/g, " ") + "): " + msg.slice(0, 160) };
    }
    return { field: null, words: "The save was refused (" + status + "). " + msg.slice(0, 200) };
  }
  function isMissing(status, body) {
    return status === 404 || /PGRST205|42P01|does not exist|Could not find the table/i.test(String(body || ""));
  }

  // ── addresses ────────────────────────────────────────────────────────────────────────────────────────────────────
  function arrivalParts() {
    if (window.CPL_SESSION && typeof window.CPL_SESSION.arrival === "function") return window.CPL_SESSION.arrival(TAB);
    var h = String(window.location.hash || "").replace(/^#/, "");
    if (h.indexOf(TAB + "/") !== 0) return null;
    return h.slice(TAB.length + 1).split("/").map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
  }
  function address() {
    if (state.sel && !state.isNew) return TAB + "/story/" + encodeURIComponent(state.sel);
    if (state.view === "cards") return TAB + "/cards" + (state.aud ? "/" + encodeURIComponent(state.aud) : "");
    return state.view === "order" ? TAB + "/order" : TAB;
  }
  function writeAddress() {
    try {
      var cur = String(window.location.hash || "").replace(/^#/, "");
      if (cur !== address() && (cur === TAB || cur.indexOf(TAB + "/") === 0)) window.history.replaceState(null, "", "#" + address());
    } catch (e) { /* a sandboxed frame */ }
  }
  if (window.CPL_SESSION && typeof window.CPL_SESSION.viewAddress === "function") window.CPL_SESSION.viewAddress("cpl-stories", address);

  // ── data ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  function load() {
    if (!unlocked()) { state.rows = null; state.error = null; state.missing = false; render(); return Promise.resolve(); }
    state.loading = true; state.error = null; state.missing = false; render();
    loadAudiences();
    return window.fetch(TABLE_URL + "?select=*&order=rating.desc.nullslast,display_name.asc", { headers: headers() }).then(function (res) {
      if (res.ok) return res.json();
      return res.text().then(function (t) {
        if (isMissing(res.status, t)) { state.missing = true; return null; }
        throw new Error("cpl_stories answered " + res.status);
      });
    }).then(function (rows) {
      state.loading = false;
      state.rows = rows ? (Array.isArray(rows) ? rows : []) : null;
      // S802's columns are used only when the table already has them (the code may land before the migration).
      LATE_COLS.forEach(function (c) { state.has[c] = !!(state.rows && state.rows.length && state.rows.every(function (r) { return Object.prototype.hasOwnProperty.call(r, c); })); });
      openArrival();
      render();
    }).catch(function (e) {
      state.loading = false; state.rows = null;
      state.error = "The stories could not be read (" + (e && e.message ? e.message : "cpl_stories") + "). Nothing is shown rather than a partial list.";
      render();
    });
  }
  // The audience list (G): the table's rows in their order; the eight stand in when the table is not there or holds
  // nothing readable, so the picker and the gallery never come up empty. A failure here never stops the stories.
  function loadAudiences() {
    return window.fetch(AUD_URL + "?select=slug,label,sort&order=sort.asc,label.asc", { headers: headers() }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { state.audTable = isMissing(res.status, t) ? false : null; return null; });
      state.audTable = true;
      return res.json();
    }).then(function (rows) {
      var got = (Array.isArray(rows) ? rows : []).filter(function (a) {
        return a && AUD_RE.test(String(a.slug || "")) && typeof a.label === "string" && a.label.trim();
      }).map(function (a) { return { slug: a.slug, label: a.label.trim(), sort: Number(a.sort) || 0 }; });
      if (got.length) { state.audiences = got; render(); }
    }).catch(function () { /* the eight stand in */ });
  }
  function audLabel(slug) { var a = state.audiences.filter(function (x) { return x.slug === slug; })[0]; return a ? a.label : slug; }
  function audSlug(label) { return fold(label).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, ""); }
  // Add audience (G): Sam names a new audience; it joins the table (insert only, under the tab's own sign-in) and the
  // open story is tagged with it. A name already on the list is ticked instead of added twice.
  function addAudience() {
    var inp = document.getElementById("cst-aud-new"), label = String(inp ? inp.value : state.audNew).trim().replace(/\s+/g, " ");
    state.audNew = label;
    if (!label) { say("Type the audience's name first.", true); render(); return Promise.resolve(); }
    if (label.length > 80 || EMAIL_RE.test(label)) { say("An audience is a short name of up to 80 characters, with no email address.", true); render(); return Promise.resolve(); }
    var slug = audSlug(label), have = state.audiences.filter(function (a) { return a.slug === slug || fold(a.label) === fold(label); })[0];
    var tag = function (s) {
      var d = state.draft;
      if (d && state.has.audiences && (d.audiences || []).indexOf(s) < 0) { d.audiences = sortAud((d.audiences || []).concat([s])); autosaveSoon(300); }
    };
    if (have) { tag(have.slug); state.audNew = ""; say("“" + have.label + "” is already on the list."); render(); return Promise.resolve(); }
    if (!AUD_RE.test(slug)) { say("An audience's name needs a letter or a digit.", true); render(); return Promise.resolve(); }
    if (state.audTable === false) { say("The audience list is not set up in the database yet, so a new audience cannot be kept.", true); render(); return Promise.resolve(); }
    var sort = state.audiences.reduce(function (m, a) { return Math.max(m, a.sort || 0); }, 0) + 10;
    var body = { slug: slug, label: label, sort: sort, added_by: whoWrites() };
    return window.fetch(AUD_URL, {
      method: "POST", headers: headers({ "Content-Type": "application/json", Prefer: "return=representation" }), body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw new Error("the database answered " + res.status + " " + String(t).slice(0, 120)); });
      state.audiences = state.audiences.concat([{ slug: slug, label: label, sort: sort }]);
      tag(slug); state.audNew = "";
      say("Added the audience “" + label + "”."); render();
    }).catch(function (e) { say("The audience was not added: " + (e && e.message ? e.message : "unknown") + ".", true); render(); });
  }
  // A story's audiences in the list's order, each once.
  function sortAud(list) {
    var at = {}; state.audiences.forEach(function (a, i) { at[a.slug] = i; });
    return list.filter(function (s, i) { return AUD_RE.test(String(s)) && list.indexOf(s) === i; })
      .sort(function (a, b) { return (at[a] == null ? 1e6 : at[a]) - (at[b] == null ? 1e6 : at[b]) || String(a).localeCompare(String(b)); });
  }
  function orgOf(r) { return (r && r.organization) || ORG0; }
  function openArrival() {
    var key = state.arriveKey;
    if (!key || !state.rows) return;
    state.arriveKey = null;
    if (byKey(key)) openStory(key, true);
    else say("The link names a story that is not here now. The list shows every story.");
  }
  function byKey(k) { return (state.rows || []).filter(function (r) { return r.story_key === k; })[0] || null; }
  function say(t, err) { state.msg = t; state.msgErr = !!err; }
  // The time of day a save landed, for the note beside the buttons ("Saved 3:42 PM.").
  function clock(iso) {
    var t = new Date(iso || Date.now());
    if (isNaN(t)) t = new Date();
    return t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  function send(method, url, body) {
    var bad = guard(body);
    if (bad) return Promise.reject({ field: null, words: "Not saved: " + EMAIL_WORDS });
    return window.fetch(url, {
      method: method,
      headers: headers({ "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify(body)
    }).then(function (res) {
      if (res.ok) return res.json();
      return res.text().then(function (t) { throw refusal(res.status, t); });
    });
  }
  // Insert or PATCH only. There is no delete in this tab: Hide sets status Hidden.
  function save(extra, quiet) {
    if (!state.draft || state.busy) return Promise.resolve();
    var d = state.draft;
    if (extra) for (var k in extra) d[k] = extra[k];
    if (!state.isNew) draftRule(state.saved, d, extra);
    state.errs = precheck(d);
    if (Object.keys(state.errs).length) {
      say("Not saved: see the note beside the field.", true);
      if (!quiet) state.ack = { text: "Not saved: see the note beside the field.", err: true };
      render(); return Promise.resolve();
    }
    state.busy = true; say(quiet ? "Saving your edits…" : "Saving…");
    if (!quiet) state.ack = { text: extra && extra.status === "Published" ? "Publishing…" : "Saving…", err: false };
    render();
    var body = payload(d), sent = JSON.stringify(d);
    var req = state.isNew ? send("POST", TABLE_URL, body)
      : send("PATCH", TABLE_URL + "?id=eq." + encodeURIComponent(state.saved.id), body);
    return req.then(function (rows) {
      var row = Array.isArray(rows) ? rows[0] : rows;
      if (!row || !row.story_key) row = Object.assign({}, state.saved || {}, body);
      var list = (state.rows || []).filter(function (r) { return r.story_key !== (state.saved ? state.saved.story_key : row.story_key); });
      list.push(row);
      state.rows = list;
      // Words typed while the save was on its way stay in the draft, and the next autosave carries them.
      var typed = JSON.stringify(state.draft) !== sent ? state.draft : null;
      state.busy = false; state.isNew = false; state.sel = row.story_key; state.saved = row; state.draft = copy(row);
      if (typed) { for (var tk in typed) if (tk !== "id" && tk !== "updated_at" && tk !== "story_key") state.draft[tk] = typed[tk]; autosaveSoon(); }
      say("Saved " + stamp(row.updated_at || new Date().toISOString()) + ".");
      if (!quiet) state.ack = { text: (extra && extra.status === "Published" ? "Published " : extra && extra.status === "Hidden" ? "Hidden " : "Saved ") +
        clock(row.updated_at) + (extra && (extra.status === "Published" || extra.status === "Hidden") ? ". The public pages follow at the next Stories sync." : "."), err: false };
      syncSoon();
      writeAddress(); render();
    }).catch(function (r) {
      state.busy = false;
      var f = r && r.field;
      if (f === "_email") { state.errs = precheck(d); if (!Object.keys(state.errs).length) say(r.words, true); else say("Not saved: see the note beside the field.", true); }
      else if (f) { state.errs = {}; state.errs[f] = r.words; say("Not saved: see the note beside the field.", true); }
      else say((r && r.words) || "The save failed.", true);
      if (!quiet) state.ack = { text: "Not saved: " + (state.msg.replace(/^Not saved:\s*/, "") || "see the note above."), err: true };
      render();
    });
  }

  // Autosave (Sam, 2026-12-14: "it should really auto save on entry"): a saved story saves itself AUTOSAVE_MS after the
  // last keystroke, or at once on a list, checkbox or slider change. A new story waits for its first Save, since its
  // name and key make the row. Nothing saves while a save is on its way; the save then carries what was typed meanwhile.
  var AUTOSAVE_MS = 1500, autosaveTimer = null;
  function autosaveSoon(ms) {
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(function () {
      autosaveTimer = null;
      if (!state.draft || state.isNew || !state.saved) return;
      if (state.busy) { autosaveSoon(); return; }
      if (JSON.stringify(state.draft) === JSON.stringify(state.saved)) return;
      save(null, true);
    }, ms == null ? AUTOSAVE_MS : ms);
  }

  // The Stories sync, asked for after a save (Sam, 2026-12-15, in session: "make sure that's all wired up so when a
  // change is made on the cpl story manager, it's shown on the pages that use it"). The hourly schedule stays as the
  // backstop. SYNC_MS after the last successful save, or at once when the panel closes with a save since the last ask,
  // the page posts once to the stories-sync-now Edge Function with the write headers (the team phrase or a reviewer
  // sign-in) and no body. The function dispatches .github/workflows/stories-sync.yml; the sync's own rules
  // (scripts/stories_sync.py) decide what goes up, so the ask moves only when. A too_soon answer retries once after
  // the seconds it names. A dispatch, or a run already waiting, shows one status line; any other answer (the function
  // not deployed yet, a refusal, a network failure) shows nothing and changes nothing.
  var SYNC_URL = SUPABASE_URL + "/functions/v1/stories-sync-now";
  var SYNC_MS = 60000;
  var SYNC_SAID = "The public pages update in a few minutes.";
  var sync = { timer: null, owed: false, refresh: null, tick: null };
  function syncSoon() {
    sync.owed = true;
    if (sync.timer) clearTimeout(sync.timer);
    sync.timer = setTimeout(function () { sync.timer = null; askSync(false); }, SYNC_MS);
  }
  function syncIfOwed() {
    if (!sync.owed) return;
    if (sync.timer) { clearTimeout(sync.timer); sync.timer = null; }
    askSync(false);
  }
  function askSync(retry) {
    sync.owed = false;
    if (!unlocked()) return;
    Promise.resolve().then(function () {
      return window.fetch(SYNC_URL, { method: "POST", headers: headers() });
    }).then(function (res) {
      if (!res || (!res.ok && res.status !== 429)) return;
      return res.json().then(function (j) {
        if (res.ok && j && j.ok && j.queued) { state.syncSaid = SYNC_SAID; render(); return; }
        if (res.status === 429 && !retry && j && j.reason === "too_soon") {
          var s = Math.max(1, Math.min(600, Number(j.retry_after_s) || 120));
          if (sync.timer) clearTimeout(sync.timer);
          sync.timer = setTimeout(function () { sync.timer = null; askSync(true); }, s * 1000);
        }
      });
    }).catch(function () { /* the hourly sync still carries the save */ });
  }
  // Refresh now (Sam, 2026-12-15: "add a Manual Refresh button to the Stories page that runs the deploy"). The same ask
  // as the one after a save, started by a press and answered in words every time: stories-sync-now dispatches the
  // Stories sync, which commits what changed and starts the site's deploy itself. A press covers a save still waiting
  // on its minute, so that ask is dropped. A too_soon answer says when this one starts and starts it then, once.
  var REFRESH = "Refresh now";
  function refreshSay(text, busy) { state.syncSaid = text; state.syncBusy = !!busy; render(); }
  // The progress popup after a press (Sam, 2026-12-18: "would be better to have a progress bar like the team library
  // uses when drafting a document" and "popup progress bar that disappears when the process has completed
  // successfully"). The tracker repo is public, so the page reads the two runs from GitHub's API with no key: the
  // Stories sync started after the press, then the site deploy that sync starts. The popup closes itself once the
  // deploy succeeds, or once the sync succeeds with nothing to deploy; a failure stays up with its run's link. Between
  // reads the bar moves on time, at what a refresh measured on 2026-12-18 over a dozen runs: about two minutes for
  // the sync and three for the deploy. If GitHub cannot be read, the bar runs on time and closes at five minutes.
  var GH_RUNS = "https://api.github.com/repos/CPL-Initiative/cpl-project-tracker/actions/workflows/";
  var REFRESH_SYNC_S = 120, REFRESH_S = 300, REFRESH_POLL_MS = 20000, REFRESH_NODEPLOY_S = 90, REFRESH_GIVEUP_S = 900;
  var POP_ID = "cst-refresh-pop";
  function aboutTime(sec) {
    if (sec < 60) return "under a minute";
    var m = Math.round(sec / 60);
    return "about " + m + " minute" + (m === 1 ? "" : "s");
  }
  function ghRun(file, since) {
    return window.fetch(GH_RUNS + file + "/runs?per_page=5", { headers: { Accept: "application/vnd.github+json" } })
      .then(function (res) { if (!res.ok) throw new Error("gh " + res.status); return res.json(); })
      .then(function (j) {
        var runs = (j && j.workflow_runs) || [];
        return runs.filter(function (r) { return Date.parse(r.created_at) >= since; })
          .sort(function (x, y) { return Date.parse(y.created_at) - Date.parse(x.created_at); })[0] || null;
      });
  }
  function refreshPhase(job) {
    var t = (Date.now() - job.started) / 1000;
    if (job.phase === "failed") return { label: job.failWhat, pct: 100, note: "", fail: true };
    if (job.phase === "deploy") {
      var d = job.deployAt ? (Date.now() - job.deployAt) / 1000 : 0;
      var left = Math.max(10, REFRESH_S - REFRESH_SYNC_S - d);
      return { label: "Deploying the public pages", pct: Math.min(95, 40 + Math.round(d / (REFRESH_S - REFRESH_SYNC_S) * 55)), note: aboutTime(left) + " left" };
    }
    if (job.blind) return { label: t < REFRESH_SYNC_S ? "Running the Stories sync" : "Deploying the public pages",
      pct: Math.max(3, Math.min(99, Math.round(t / REFRESH_S * 100))), note: aboutTime(Math.max(10, REFRESH_S - t)) + " left, estimated" };
    return { label: job.syncSeen ? "Running the Stories sync" : "Starting the Stories sync",
      pct: Math.max(3, Math.min(38, Math.round(t / REFRESH_SYNC_S * 38))), note: aboutTime(Math.max(10, REFRESH_S - t)) + " left" };
  }
  function refreshPopHtml(job) {
    var ph = refreshPhase(job);
    return '<p class="cst-jobstep">' + esc(ph.label) + "</p>" +
      '<div class="cst-meter' + (ph.fail ? " fail" : "") + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + ph.pct +
      '" aria-label="Refresh, ' + esc(ph.label) + '"><span style="width:' + ph.pct + '%"></span></div>' +
      (ph.fail ? "<p>Saved changes still reach the public pages at the hourly Stories sync." +
        (job.failUrl ? ' <a href="' + esc(job.failUrl) + '" target="_blank" rel="noopener">See the run</a>' : "") + "</p>"
        : "<p>" + ph.pct + "%. " + esc(ph.note) + ". This closes when the public pages are updated.</p>") +
      '<button type="button" class="cst-w" data-pop="hide">Hide</button>';
  }
  function refreshPopDraw() {
    var job = state.refreshJob, el = document.getElementById(POP_ID);
    if (!job) { if (el) el.parentNode.removeChild(el); return; }
    if (!el) {
      el = document.createElement("div"); el.id = POP_ID; el.className = "cst-pop"; el.setAttribute("role", "status");
      el.addEventListener("click", function (e) { if (e.target.closest('[data-pop="hide"]')) refreshEnd(); });
      document.body.appendChild(el);
    }
    el.innerHTML = refreshPopHtml(job);
  }
  function refreshEnd() {
    if (sync.tick) { clearTimeout(sync.tick); sync.tick = null; }
    state.refreshJob = null; state.syncBusy = false;
    refreshPopDraw();
    var b = document.querySelector('[data-act="refresh"]'); if (b) b.disabled = false;
  }
  function refreshFail(what, url) {
    var job = state.refreshJob; if (!job) return;
    job.phase = "failed"; job.failWhat = what; job.failUrl = url || null;
    if (sync.tick) { clearTimeout(sync.tick); sync.tick = null; }
    state.syncBusy = false; refreshPopDraw();
    var b = document.querySelector('[data-act="refresh"]'); if (b) b.disabled = false;
  }
  function refreshPoll() {
    var job = state.refreshJob; if (!job || job.polling || job.phase === "failed") return;
    job.polling = true; job.lastPoll = Date.now();
    var p = job.phase === "deploy" ? ghRun("pages.yml", job.deployFrom - 30000) : ghRun("stories-sync.yml", job.started - 60000);
    p.then(function (r) {
      job.polling = false;
      if (state.refreshJob !== job) return;
      if (job.phase === "deploy") {
        if (!r) { if ((Date.now() - job.deployAt) / 1000 >= REFRESH_NODEPLOY_S && !job.deploySeen) refreshEnd(); return; }
        job.deploySeen = true;
        if (r.status !== "completed") return;
        if (r.conclusion === "success") refreshEnd(); else refreshFail("The site deploy did not finish", r.html_url);
        return;
      }
      if (!r) return;
      job.syncSeen = true;
      if (r.status !== "completed") return;
      if (r.conclusion !== "success") { refreshFail("The Stories sync did not finish", r.html_url); return; }
      // deployFrom (the sync's end, from GitHub) only picks the deploy run; deployAt (this page's clock, when the sync
      // was seen done) times the bar and the no-deploy wait, so a two-minute sync does not count against the deploy.
      job.phase = "deploy"; job.deployAt = Date.now();
      job.deployFrom = Date.parse(r.updated_at || r.run_started_at || r.created_at) || job.deployAt;
      refreshPopDraw(); refreshPoll();
    }, function () { job.polling = false; job.blind = true; });
  }
  // One tick a second redraws the popup alone, never the page, so typing and focus are left alone.
  function refreshTick() {
    sync.tick = null;
    var job = state.refreshJob; if (!job || job.phase === "failed") return;
    var t = (Date.now() - job.started) / 1000;
    if ((job.blind && t >= REFRESH_S) || t >= REFRESH_GIVEUP_S) return refreshEnd();
    if (!job.blind && Date.now() - (job.lastPoll || 0) >= REFRESH_POLL_MS) refreshPoll();
    refreshPopDraw();
    sync.tick = setTimeout(refreshTick, 1000);
  }
  function refreshStarted() {
    if (sync.tick) clearTimeout(sync.tick);
    state.refreshJob = { started: Date.now(), phase: "sync", lastPoll: Date.now() };
    state.syncSaid = ""; state.syncBusy = true;
    render(); refreshPopDraw();
    sync.tick = setTimeout(refreshTick, 1000);
  }
  function refreshNow(retry) {
    if (state.syncBusy && !retry) return;
    if (!unlocked()) { refreshSay("Refresh needs the team phrase or a reviewer sign-in. Unlock at the top right of the page (Account on a phone)."); return; }
    sync.owed = false;
    if (sync.timer) { clearTimeout(sync.timer); sync.timer = null; }
    refreshSay("Asking for a refresh of the public pages\u2026", true);
    var failed = "The refresh could not be started from here. Saved changes still reach the public pages at the hourly Stories sync.";
    Promise.resolve().then(function () {
      return window.fetch(SYNC_URL, { method: "POST", headers: headers() });
    }).then(function (res) {
      if (!res) { refreshSay(failed); return; }
      return res.json().then(function (j) { return j; }, function () { return null; }).then(function (j) {
        if (res.ok && j && j.ok && j.queued) {
          refreshStarted();
          return;
        }
        if (res.status === 429 && j && j.reason === "too_soon") {
          if (retry) { refreshSay("A refresh started a moment ago and is still running. Press " + REFRESH + " again in two minutes if a change is still missing."); return; }
          var s = Math.max(1, Math.min(600, Number(j.retry_after_s) || 120));
          refreshSay("A refresh started less than two minutes ago. This one starts in " + s + (s === 1 ? " second" : " seconds") + "; keep this tab open.", true);
          // Its own timer: a save's minute (sync.timer) must never cancel the start this line promised.
          sync.refresh = setTimeout(function () { sync.refresh = null; refreshNow(true); }, s * 1000);
          return;
        }
        if (res.status === 401) { refreshSay("Refresh needs the team phrase or a reviewer sign-in. Unlock at the top right of the page (Account on a phone)."); return; }
        refreshSay(failed);
      });
    }).catch(function () { refreshSay(failed); });
  }
  // The mock's rule: changing the words or picture of a published story makes it a draft until published again.
  // The college logo box is neither (2026-12-15: ticking it on 26 published stories set each back to Draft), so
  // show_logo sits in META and a published story keeps its status when only that box changes.
  function draftRule(saved, d, extra) {
    if (!saved || saved.status !== "Published" || d.status !== "Published" || (extra && extra.status)) return;
    var changed = COLS.filter(function (c) {
      if (META.indexOf(c) >= 0 || (LATE_COLS.indexOf(c) >= 0 && !state.has[c])) return false;
      return JSON.stringify(d[c]) !== JSON.stringify(saved[c]);
    });
    if (changed.length) { d.status = "Draft"; d.status_why = "Edited after it was published. Publish to update every view."; }
  }
  // A save outside the panel (the deck import): the same rule, precheck, payload, guard and PATCH; the list takes the
  // row the database returns, and an open panel on that story takes it too.
  function writeRow(saved, d) {
    draftRule(saved, d, null);
    var errs = precheck(d);
    if (Object.keys(errs).length) return Promise.reject({ words: errs[Object.keys(errs)[0]] });
    var body = payload(d);
    return send("PATCH", TABLE_URL + "?id=eq." + encodeURIComponent(saved.id), body).then(function (rows) {
      var row = Array.isArray(rows) ? rows[0] : rows;
      if (!row || !row.story_key) row = Object.assign({}, saved, body);
      state.rows = (state.rows || []).filter(function (r) { return r.story_key !== saved.story_key; }).concat([row]);
      if (state.sel === row.story_key && !state.isNew) { state.saved = row; state.draft = copy(row); }
      syncSoon();
      return row;
    });
  }

  // ── photos: the private bucket, read with the same headers ──────────────────────────────────────────────────────
  function photoSrc(r) {
    if (!r) return "";
    if (r.photo_path) return state.photos[r.photo_path] || (fetchPhoto(r.photo_path), "");
    return r.photo_url || "";
  }
  function fetchPhoto(path) {
    if (!path || state.photos[path] !== undefined) return;
    state.photos[path] = "";
    window.fetch(STORAGE + "/object/authenticated/" + BUCKET + "/" + encodeURI(path), { headers: headers() }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.blob();
    }).then(function (b) {
      state.photos[path] = window.URL && window.URL.createObjectURL ? window.URL.createObjectURL(b) : "";
      render();
    }).catch(function () { /* no picture rather than a broken one */ });
  }
  function choosePhoto(files) {
    files = Array.prototype.slice.call(files || []);
    if (!files.length) return;
    var bad = files.filter(function (f) { return !PHOTO_TYPES[f.type]; });
    if (bad.length) { say("A photo is a PNG, JPEG, WebP or GIF file" + (files.length > 1 ? "; " + bad.length + " of the " + files.length + " chosen are not, so none was added." : "."), true); render(); return; }
    if (files.length > 1) { addFiles(files); return; }
    var file = files[0];
    var url = window.URL && window.URL.createObjectURL ? window.URL.createObjectURL(file) : "";
    state.pending = { file: file, url: url, name: file.name };
    render();
  }
  // One upload into the private bucket, the path the story's own photo takes: stories/<story_key>-<epoch>[-<n>].<ext>.
  function uploadFile(key, blob, type, n) {
    var path = "stories/" + key + "-" + Date.now() + (n != null ? "-" + n : "") + "." + PHOTO_TYPES[type];
    return window.fetch(STORAGE + "/object/" + BUCKET + "/" + encodeURI(path), {
      method: "POST", headers: headers({ "Content-Type": type, "x-upsert": "false" }), body: blob
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw new Error("the store answered " + res.status + " " + String(t).slice(0, 120)); });
      return path;
    });
  }
  function addPhoto(d, path, source) {
    if (state.has.photos) d.photos = photosOf(d).concat([{ path: path, source: source, added: today() }]);
    if (!d.photo_path && !d.photo_url) { d.photo_path = path; if (!d.original_path) d.original_path = path; d.frame = copy(FRAME0); }
  }
  // Several pictures chosen or dropped at once: each is uploaded and added to the story's additional photos.
  function addFiles(files) {
    var d = state.draft;
    if (!d) return;
    if (!d.story_key) { state.errs = { story_key: "Give the story a key before its photos." }; render(); return; }
    if (!state.has.photos) { say("Several photos at once need the database update for additional photos; choose one photo for now.", true); render(); return; }
    state.busy = true; say("Uploading " + files.length + " photos…"); render();
    var done = 0;
    var chain = Promise.resolve();
    files.forEach(function (f, i) {
      chain = chain.then(function () {
        return uploadFile(d.story_key, f, f.type, i + 1).then(function (path) {
          if (window.URL && window.URL.createObjectURL) state.photos[path] = window.URL.createObjectURL(f);
          addPhoto(d, path, "Uploaded " + String(f.name || "").slice(0, 80));
          done++;
        });
      });
    });
    chain.then(function () {
      state.busy = false;
      say("Added " + done + " photos. Save to keep them with the story.");
      render();
    }).catch(function (e) {
      state.busy = false;
      say("Added " + done + " of " + files.length + " photos before one failed: " + e.message + ". Save to keep the ones added.", true);
      render();
    });
  }
  function usePending() {
    var p = state.pending, d = state.draft;
    if (!p || !d) return;
    if (!d.story_key) { state.errs = { story_key: "Give the story a key before its photo." }; render(); return; }
    state.busy = true; say("Uploading the photo…"); render();
    uploadFile(d.story_key, p.file, p.file.type, null).then(function (path) {
      state.busy = false;
      state.photos[path] = p.url;
      if (state.has.photos) d.photos = photosOf(d).concat([{ path: path, source: "Uploaded " + String(p.name || "").slice(0, 80), added: today() }]);
      d.photo_path = path;
      if (!d.original_path) d.original_path = path;
      d.frame = copy(FRAME0);
      dropCrops(d);
      state.pending = null;
      say("The new photo is in place. Save to keep it with the story.");
      render();
    }).catch(function (e) { state.busy = false; say("The photo was not uploaded: " + e.message + ".", true); render(); });
  }

  // ── college logos: stories/logos/<slug>.<ext> in the same bucket, one per college ─────────────────────────────────
  // logoSlug() is the file name a logo takes, so a folder of logos can be named to match: the college's name with
  // accents dropped, lower-cased, and every run of other characters a single dash ("Cañada College" reads
  // canada-college, "Mt. San Antonio College" reads mt-san-antonio-college). The tab tries .png, .jpg, .webp, .svg.
  function logoSlug(college) { return fold(college).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function logoSrc(college) {
    var slug = logoSlug(college);
    if (!slug) return null;
    var v = state.logos[slug];
    if (v === undefined) { findLogo(slug); return ""; }
    return v;
  }
  function findLogo(slug) {
    state.logos[slug] = "";
    var i = 0;
    (function next() {
      if (i >= LOGO_EXTS.length) { state.logos[slug] = null; render(); return; }
      var path = "stories/logos/" + slug + "." + LOGO_EXTS[i++];
      window.fetch(STORAGE + "/object/authenticated/" + BUCKET + "/" + encodeURI(path), { headers: headers() }).then(function (res) {
        if (!res.ok) throw new Error(String(res.status));
        return res.blob();
      }).then(function (b) {
        state.logos[slug] = window.URL && window.URL.createObjectURL ? window.URL.createObjectURL(b) : path;
        render();
      }).catch(next);
    })();
  }
  function uploadLogo(file) {
    var d = state.draft;
    if (!file || !d || !d.college) return;
    var ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[file.type];
    if (!ext) { say("A logo is a PNG, JPEG or WebP file.", true); render(); return; }
    var slug = logoSlug(d.college), path = "stories/logos/" + slug + "." + ext;
    state.busy = true; say("Uploading " + d.college + "’s logo…"); render();
    window.fetch(STORAGE + "/object/" + BUCKET + "/" + encodeURI(path), {
      method: "POST", headers: headers({ "Content-Type": file.type, "x-upsert": "false" }), body: file
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw new Error("the store answered " + res.status + " " + String(t).slice(0, 120)); });
      state.busy = false;
      state.logos[slug] = window.URL && window.URL.createObjectURL ? window.URL.createObjectURL(file) : path;
      say(d.college + "’s logo is filed for every story from the college.");
      render();
    }).catch(function (e) { state.busy = false; say("The logo was not uploaded: " + e.message + ".", true); render(); });
  }

  // ── the story deck (Sam, 2026-12-13: "upload all the photos from the ppt the same as if I dropped them in as
  //    additional photos. for some that were zoomed in for our website, i want to use the originals") ─────────────────
  // A .pptx is a zip. readZip() reads its central directory and inflates an entry with the browser's own
  // DecompressionStream (method 8) or takes it as stored (method 0): no library, nothing leaves the page.
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) + b[o + 3] * 16777216; }
  function readZip(buf) {
    var b = new Uint8Array(buf), eocd = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 22 - 65557); i--) {
      if (u32(b, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("this file is not a .pptx (no zip directory)");
    var count = u16(b, eocd + 10), off = u32(b, eocd + 16), entries = {}, dec = new TextDecoder("utf-8");
    for (var n = 0; n < count; n++) {
      if (u32(b, off) !== 0x02014b50) throw new Error("the deck's zip directory is damaged");
      var method = u16(b, off + 10), csize = u32(b, off + 20), nlen = u16(b, off + 28), xlen = u16(b, off + 30), clen = u16(b, off + 32);
      var local = u32(b, off + 42), name = dec.decode(b.subarray(off + 46, off + 46 + nlen));
      entries[name] = { method: method, csize: csize, local: local };
      off += 46 + nlen + xlen + clen;
    }
    function read(name) {
      var e = entries[name];
      if (!e) return Promise.resolve(null);
      var start = e.local + 30 + u16(b, e.local + 26) + u16(b, e.local + 28), raw = b.subarray(start, start + e.csize);
      if (e.method === 0) return Promise.resolve(raw.slice());
      if (e.method !== 8) return Promise.reject(new Error(name + " uses a zip method this page cannot read"));
      if (typeof window.DecompressionStream !== "function") return Promise.reject(new Error("this browser cannot inflate the deck; use a current Chrome, Edge, Firefox or Safari"));
      var ds = new window.DecompressionStream("deflate-raw"), w = ds.writable.getWriter();
      w.write(raw); w.close();
      return new window.Response(ds.readable).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
    }
    function text(name) { return read(name).then(function (x) { return x ? dec.decode(x) : null; }); }
    return { names: Object.keys(entries), read: read, text: text };
  }
  // A picture's size from its header, without drawing it: PNG, JPEG, GIF and WebP. Null when the header is unknown.
  function imageSize(b) {
    if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50) return { w: ((b[16] << 24) >>> 0) + (b[17] << 16) + (b[18] << 8) + b[19], h: ((b[20] << 24) >>> 0) + (b[21] << 16) + (b[22] << 8) + b[23] };
    if (b.length > 10 && b[0] === 0x47 && b[1] === 0x49) return { w: u16(b, 6), h: u16(b, 8) };
    if (b.length > 30 && b[0] === 0x52 && b[8] === 0x57 && b[12] === 0x56) {
      var kind = String.fromCharCode(b[12], b[13], b[14], b[15]);
      if (kind === "VP8 ") return { w: u16(b, 26) & 0x3fff, h: u16(b, 28) & 0x3fff };
      if (kind === "VP8L") return { w: 1 + (((b[22] & 0x3f) << 8) | b[21]), h: 1 + (((b[24] & 0x0f) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6)) };
      if (kind === "VP8X") return { w: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), h: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
    }
    if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
      var o = 2;
      while (o + 9 < b.length) {
        if (b[o] !== 0xff) { o++; continue; }
        var m = b[o + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: (b[o + 7] << 8) | b[o + 8], h: (b[o + 5] << 8) | b[o + 6] };
        if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { o += 2; continue; }
        o += 2 + ((b[o + 2] << 8) | b[o + 3]);
      }
    }
    return null;
  }
  var MEDIA_TYPES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" };
  function xmlDoc(t) { return new window.DOMParser().parseFromString(t, "application/xml"); }
  function byTag(node, tag) {
    var out = node.getElementsByTagName(tag);
    if (!out.length) out = node.getElementsByTagNameNS("*", tag.split(":").pop());
    return Array.prototype.slice.call(out);
  }
  function resolvePart(base, target) {
    if (/^\//.test(target)) return target.slice(1);
    var parts = base.split("/").slice(0, -1).concat(target.split("/")), out = [];
    parts.forEach(function (p) { if (p === "..") out.pop(); else if (p && p !== ".") out.push(p); });
    return out.join("/");
  }
  // Every slide's words and the pictures placed on it, each picture as the deck stores it (the slide's srcRect crop
  // is what zoomed it; the stored file is the original).
  function readDeck(buf) {
    var z = readZip(buf);
    var slides = z.names.filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); })
      .sort(function (a, b) { return parseInt(a.match(/(\d+)\.xml$/)[1], 10) - parseInt(b.match(/(\d+)\.xml$/)[1], 10); });
    var out = [];
    return slides.reduce(function (p, name) {
      return p.then(function () {
        var n = parseInt(name.match(/(\d+)\.xml$/)[1], 10), relName = "ppt/slides/_rels/slide" + n + ".xml.rels";
        return Promise.all([z.text(name), z.text(relName)]).then(function (two) {
          var doc = xmlDoc(two[0] || "<x/>"), rels = {};
          if (two[1]) byTag(xmlDoc(two[1]), "Relationship").forEach(function (r) { rels[r.getAttribute("Id")] = resolvePart(name, r.getAttribute("Target") || ""); });
          var text = byTag(doc, "a:t").map(function (t) { return t.textContent; }).join(" ").replace(/\s+/g, " ").trim();
          var media = [];
          byTag(doc, "p:pic").forEach(function (pic) {
            byTag(pic, "a:blip").forEach(function (bl) {
              var id = bl.getAttribute("r:embed") || bl.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "embed");
              if (id && rels[id] && media.indexOf(rels[id]) < 0) media.push(rels[id]);
            });
          });
          out.push({ n: n, text: text, media: media });
        });
      });
    }, Promise.resolve()).then(function () { return { slides: out, zip: z }; });
  }
  // A slide names a story when its words hold the full name as shown, or the first name and last initial
  // ("Valencia P"); a Jr. or Sr. story also needs its own suffix on the slide. A slide naming two stories is skipped.
  function nameTests(r) {
    var name = String(r.display_name || ""), suf = (SUFFIX_RE.exec(name) || [])[1] || "", base = name.replace(SUFFIX_RE, "").trim();
    var words0 = base.replace(/[.,]/g, " ").split(/\s+/).filter(Boolean), escRe = function (t) { return fold(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    var tests = [new RegExp("(^|[^a-z0-9])" + escRe(base) + "($|[^a-z0-9])")];
    if (words0.length > 1) tests.push(new RegExp("(^|[^a-z0-9])" + escRe(words0[0]) + " " + escRe(words0[words0.length - 1].charAt(0))));
    return { tests: tests, suffix: suf ? new RegExp("(^|[^a-z])" + suf.toLowerCase() + "($|[^a-z])") : null, other: suf };
  }
  function matchSlides(slides, rows) {
    var T = rows.map(function (r) { return { r: r, t: nameTests(r) }; }), anySuffix = /(^|[^a-z])(jr|sr)($|[^a-z])/;
    var picks = {}, ambiguous = [], unnamed = 0;
    slides.forEach(function (s) {
      var text = fold(s.text);
      var hits = T.filter(function (x) {
        if (!x.t.tests.some(function (re) { return re.test(text); })) return false;
        if (x.t.suffix) return x.t.suffix.test(text);
        return true;
      });
      // A story without a suffix loses to its Jr. or Sr. namesake on a slide that names one.
      if (hits.some(function (x) { return x.t.suffix; })) hits = hits.filter(function (x) { return x.t.suffix || !anySuffix.test(text); });
      if (!hits.length) { if (s.media.length) unnamed++; return; }
      if (hits.length > 1) { ambiguous.push({ slide: s.n, names: hits.map(function (x) { return x.r.display_name; }) }); return; }
      var k = hits[0].r.story_key;
      picks[k] = picks[k] || [];
      s.media.forEach(function (m) { if (!picks[k].some(function (p) { return p.media === m; })) picks[k].push({ media: m, slide: s.n }); });
    });
    return { picks: picks, ambiguous: ambiguous, unnamed: unnamed };
  }
  // Logos and icons repeat across slides; a picture on more than 3 slides, or under 200px on a side, is skipped.
  function deckFinds(deck, rows) {
    var seen = {};
    deck.slides.forEach(function (s) { s.media.forEach(function (m) { seen[m] = (seen[m] || 0) + 1; }); });
    var m = matchSlides(deck.slides, rows), stories = [], skipped = { repeated: 0, small: 0, kind: 0, already: 0 };
    var keys = Object.keys(m.picks);
    return keys.reduce(function (p, key) {
      return p.then(function () {
        var row = byKey(key), list = [];
        var have = photosOf(row).map(function (x) { return String(x.source || ""); });
        return m.picks[key].reduce(function (q, pk) {
          return q.then(function () {
            var ext = String(pk.media.split(".").pop() || "").toLowerCase(), type = MEDIA_TYPES[ext];
            if (!type) { skipped.kind++; return; }
            if (seen[pk.media] > 3) { skipped.repeated++; return; }
            var source = "Story deck, slide " + pk.slide + " (" + pk.media.split("/").pop() + ")";
            if (have.some(function (h) { return h.indexOf(" (" + pk.media.split("/").pop() + ")") > 0 && h.indexOf("Story deck") === 0; })) { skipped.already++; return; }
            return deck.zip.read(pk.media).then(function (bytes) {
              if (!bytes) return;
              var sz = imageSize(bytes);
              if (sz && (sz.w < 200 || sz.h < 200)) { skipped.small++; return; }
              var blob = new window.Blob([bytes], { type: type });
              list.push({ blob: blob, type: type, source: source, size: sz, on: true,
                url: window.URL && window.URL.createObjectURL ? window.URL.createObjectURL(blob) : "" });
            });
          });
        }, Promise.resolve()).then(function () { if (list.length) stories.push({ key: key, name: row.display_name, photos: list }); });
      });
    }, Promise.resolve()).then(function () {
      stories.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
      return { stories: stories, ambiguous: m.ambiguous, unnamed: m.unnamed, skipped: skipped, slides: deck.slides.length };
    });
  }
  function openDeck(file) {
    if (!file) return;
    if (!state.has.photos) { state.deck = { error: "The deck's photos go in a story's additional photos, which open once the database update for them is applied." }; render(); return; }
    state.deck = { reading: file.name }; render();
    var rd = file.arrayBuffer ? file.arrayBuffer() : new Promise(function (ok, no) {
      var f = new window.FileReader(); f.onload = function () { ok(f.result); }; f.onerror = function () { no(f.error); }; f.readAsArrayBuffer(file);
    });
    return rd.then(readDeck).then(function (deck) { return deckFinds(deck, state.rows || []); }).then(function (found0) {
      found0.name = file.name; state.deck = found0; render();
    }).catch(function (e) { state.deck = { error: "The deck could not be read: " + (e && e.message ? e.message : "unknown") + "." }; render(); });
  }
  function deckHtml() {
    var dk = state.deck, h = '<div class="cst-box cst-deck" role="region" aria-label="Photos from the deck">';
    if (dk.error) return h + '<p class="cst-msg err" role="alert">' + esc(dk.error) + '</p><button type="button" class="cst-w" data-act="deckclose">Close</button></div>';
    if (dk.reading) return h + '<p class="cst-msg" role="status">Reading ' + esc(dk.reading) + "…</p></div>";
    if (dk.report) return h + '<p class="cst-msg" role="status">' + esc(dk.report) + '</p><button type="button" class="cst-w" data-act="deckclose">Close</button></div>';
    if (!dk.stories) {
      return h + '<p class="cst-hint">Choose the College CPL Success Stories deck (.pptx). The page reads it here; nothing is uploaded until you press Upload these. Each slide that names a story offers its pictures as the deck stores them, before the slide zoomed them.</p>' +
        '<div class="cst-acts"><button type="button" class="cst-w" data-act="deckpick">Choose the deck</button><button type="button" class="cst-w" data-act="deckclose">Close</button></div></div>';
    }
    var n = dk.stories.reduce(function (a, s) { return a + s.photos.length; }, 0), sk = dk.skipped;
    h += "<p><strong>" + esc(dk.name) + "</strong>: " + dk.slides + " slides; " + n + " photos for " + dk.stories.length + " stories.</p>" +
      '<p class="cst-hint">Skipped: ' + sk.small + " under 200 pixels on a side, " + sk.repeated + " repeated on more than 3 slides, " + sk.kind + " not a web picture, " +
      sk.already + " already added from this deck; " + dk.unnamed + " slides with pictures named no story.</p>";
    if (dk.ambiguous.length) {
      h += '<p class="cst-hint">Slides that name more than one story, skipped: ' + dk.ambiguous.map(function (a) { return "slide " + a.slide + " (" + a.names.map(esc).join(", ") + ")"; }).join("; ") + ".</p>";
    }
    h += "<ul>" + dk.stories.map(function (s, i) {
      return "<li><strong>" + esc(s.name) + '</strong><ul class="cst-strip">' + s.photos.map(function (p, j) {
        var id = "cst-dk-" + i + "-" + j;
        return '<li><label for="' + id + '">' + (p.url ? '<img src="' + esc(p.url) + '" alt="">' : "") +
          '<span><input type="checkbox" id="' + id + '" data-deckpick="' + i + "|" + j + '"' + (p.on ? " checked" : "") + "> " + esc(p.source) +
          (p.size ? ", " + p.size.w + " by " + p.size.h : "") + "</span></label></li>";
      }).join("") + "</ul></li>";
    }).join("") + "</ul>";
    return h + '<div class="cst-acts"><button type="button" class="cst-w" data-act="deckupload"' + (state.busy || !n ? " disabled" : "") + ">Upload these</button>" +
      '<button type="button" class="cst-w" data-act="deckclose">Cancel</button></div></div>';
  }
  // Each picked photo uploads as a dropped one would, joins the story's additional photos, and becomes its photo when
  // it has none; each story then saves through the same payload, guard and PATCH as the panel's Save.
  function deckUpload() {
    var dk = state.deck;
    if (!dk || !dk.stories || state.busy) return Promise.resolve();
    state.busy = true; say(""); render();
    var up = 0, saved = 0, failed = [];
    return dk.stories.reduce(function (p, s) {
      return p.then(function () {
        var picked = s.photos.filter(function (x) { return x.on; }), row = byKey(s.key);
        if (!picked.length || !row) return;
        var d = copy(row), added = 0;
        return picked.reduce(function (q, ph, i) {
          return q.then(function () {
            return uploadFile(s.key, ph.blob, ph.type, i + 1).then(function (path) {
              if (ph.url) state.photos[path] = ph.url;
              addPhoto(d, path, ph.source); added++; up++;
            });
          });
        }, Promise.resolve()).then(function () {
          return writeRow(row, d).then(function () { saved++; });
        }).catch(function (e) {
          failed.push(s.name + " (" + ((e && (e.words || e.message)) || "failed") + ")");
          if (added) return writeRow(row, d).then(function () { saved++; }, function () { /* named above */ });
        });
      });
    }, Promise.resolve()).then(function () {
      state.busy = false;
      dk.report = "Uploaded " + up + " photos and saved " + saved + " stories." +
        (failed.length ? " Not finished: " + failed.join("; ") + "." : "") +
        (dk.ambiguous.length ? " Skipped " + dk.ambiguous.length + " slides that name more than one story." : "");
      render();
    });
  }

  // ── rendering ────────────────────────────────────────────────────────────────────────────────────────────────────
  // The tab's tokens: the mock's palette (Main.dc.html, the Library's and the Commons' CPL/AI look) in the light theme,
  // and in the dark theme every role mapped onto a First Light dark token, so dark invents no color (commons.js's
  // TOKENS pattern). The wash itself is the Library's three :root tokens, which carry their own dark values.
  var DARK = "--cst-ink:var(--text-body); --cst-strong:var(--text-strong); --cst-muted:var(--text-muted); --cst-title:var(--text-strong); " +
    "--cst-heading:var(--text-strong); --cst-link:var(--cobalt); --cst-link-on:var(--text-strong); --cst-accent:var(--cobalt); " +
    "--cst-line:var(--border); --cst-field:var(--border-strong); --cst-surface:var(--surface-opaque); --cst-head-bg:var(--surface-subtle); " +
    "--cst-sel:var(--surface-2); --cst-pill-bg:var(--surface-2); --cst-pill-fg:var(--text-body); --cst-ph-bg:var(--surface-2); --cst-ph-fg:var(--text-strong);";
  var TOKENS = [
    "#tab-cpl-stories { --cst-ink:#17243B; --cst-strong:#17243B; --cst-muted:#58677D; --cst-title:#072C66; --cst-heading:#082B61; " +
      "--cst-link:#0D5BC6; --cst-link-on:#082B61; --cst-accent:#1671D9; --cst-line:#D9E4EF; --cst-field:#A9C8E5; --cst-surface:#FFFFFF; " +
      "--cst-head-bg:#F5FAFF; --cst-sel:#EAF4FE; --cst-pill-bg:#EAF4FE; --cst-pill-fg:#355A80; --cst-ph-bg:#EAF4FE; --cst-ph-fg:#355A80; " +
      "--cst-sans:Inter,ui-sans-serif,system-ui,sans-serif; }",
    ":root[data-theme=\"dark\"] #tab-cpl-stories { " + DARK + " }",
    "@media (prefers-color-scheme: dark) { :root:not([data-theme=\"light\"]) #tab-cpl-stories { " + DARK + " } }"
  ].join("\n");
  var FONT_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap";
  function ensureCss() {
    if (document.getElementById("cst-css")) return;
    var tk = document.createElement("style");
    tk.id = "cst-tokens"; tk.textContent = TOKENS;
    document.head.appendChild(tk);
    if (!document.getElementById("cmn-font") && !document.getElementById("cst-font")) {
      var ln = document.createElement("link"); ln.id = "cst-font"; ln.rel = "stylesheet"; ln.href = FONT_HREF; document.head.appendChild(ln);
    }
    var st = document.createElement("style");
    st.id = "cst-css";
    st.textContent = [
      // The full width (Sam, 2026-12-13: "use full width of the window like all recent views"): the tab drops COBI's
      // 1400px main column, as commons.js and exhibits.js do, and the wash runs edge to edge.
      "#tab-cpl-stories .main-container{max-width:none;padding-left:16px;padding-right:16px;}",
      "#tab-cpl-stories{background-color:var(--lib-page);background-image:linear-gradient(90deg,var(--lib-wash-top) 0%,var(--lib-wash-top) 51%,var(--lib-page) 72%,var(--lib-hero-end) 100%);}",
      // One sans-serif family on the whole view, the panel included (Sam: "make all fonts on the view the same").
      "#" + ROOT_ID + ",#" + ROOT_ID + " *{font-family:var(--cst-sans);}",
      "#" + ROOT_ID + "{color:var(--cst-ink);font-size:15px;line-height:1.5;padding:16px 0 32px;}",
      ".cst-skip{position:absolute;left:-9999px;top:auto;display:inline-block;min-height:24px;line-height:24px;}",
      ".cst-skip:focus{left:8px;z-index:1200;background:var(--cst-surface);padding:6px 10px;}",
      ".cst-head{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:flex-end;justify-content:space-between;border-bottom:1px solid var(--cst-line);padding-bottom:16px;}",
      // The titles take the Team Library's title format, the one COBI's views now share (Sam, 2026-12-13: "match on the
      // manager page the same title font format as the team library"): Georgia, bold, the hero title's blue and tracking.
      // Everything else on the view keeps the one sans-serif family.
      "#" + ROOT_ID + " .cst-head h2{margin:4px 0 6px;font-family:Georgia,'Times New Roman',serif;font-weight:700;color:var(--lib-hero-title);" +
        "font-size:clamp(2.6rem,1.6rem + 3.4vw,4.1rem);line-height:.98;letter-spacing:-.035em;text-wrap:balance;}",
      ".cst-sub{margin:4px 0 0;color:var(--cst-muted);font-size:.9rem;max-width:var(--cpl-measure,none);}",
      ".cst-headr{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:stretch;}",
      // Add a story: the next step, the view's one filled button (Sam, 2026-12-13: typical buttons for the next step).
      ".cst-add{font:inherit;font-size:1.05rem;font-weight:700;color:var(--cst-surface);background:var(--cst-link);border:1px solid var(--cst-link);border-radius:8px;padding:0 22px;min-height:48px;cursor:pointer;align-self:center;}",
      ".cst-add:hover{background:var(--cst-link-on);border-color:var(--cst-link-on);}",
      ".cst-cards{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;}",
      ".cst-card{font:inherit;display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:88px;min-height:56px;padding:6px 10px;border:1px solid var(--cst-line);border-radius:8px;background:var(--cst-surface);color:var(--cst-muted);cursor:pointer;text-align:left;}",
      ".cst-card b{font-size:1.4rem;line-height:1.1;color:var(--cst-heading);}",
      ".cst-card span{font-size:.8rem;text-decoration:underline;text-underline-offset:3px;}",
      ".cst-card[aria-pressed='true']{border:2px solid var(--cst-link);color:var(--cst-link-on);}",
      ".cst-card[aria-pressed='true'] span{font-weight:700;}",
      "@media (max-width:560px){.cst-headr{width:100%;}.cst-add{width:100%;}.cst-card{flex:1 1 40%;}}",
      ".cst-bar{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;padding:10px 0;}",
      ".cst-find{display:flex;flex-wrap:wrap;gap:10px 24px;align-items:flex-end;padding:12px 0 6px;}",
      ".cst-find label{display:flex;flex-direction:column;gap:4px;font-size:.8rem;font-weight:600;color:var(--cst-muted);}",
      ".cst-find input,.cst-find select{min-height:36px;box-sizing:border-box;border:1px solid var(--cst-field);border-radius:6px;padding:6px 9px;font-size:.92rem;color:var(--cst-strong);background:var(--cst-surface);}",
      ".cst-find input{width:min(360px,80vw);}",
      ".cst-find select{max-width:min(360px,80vw);}",
      ".cst-lbl{font-size:.85rem;color:var(--cst-muted);}",
      ".cst-org{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin:0 0 10px;}",
      ".cst-org label{font-size:.85rem;font-weight:600;color:var(--cst-muted);}",
      ".cst-org select{min-height:36px;box-sizing:border-box;max-width:min(360px,90vw);border:1px solid var(--cst-field);border-radius:6px;padding:6px 9px;font-size:.92rem;color:var(--cst-strong);background:var(--cst-surface);}",
      ".cst-audbar{padding-top:0;}",
      ".cst-gaud{margin:6px 0 0;}",
      ".cst-auds{border:0;padding:0;margin:10px 0 0;}",
      ".cst-auds legend{font-size:.8rem;font-weight:600;color:var(--cst-muted);padding:0;}",
      ".cst-audgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(220px,100%),1fr));gap:0 16px;}",
      ".cst-w{font:inherit;font-size:.92rem;color:var(--cst-link);background:none;border:0;padding:0 2px;min-height:24px;line-height:24px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;text-align:left;}",
      ".cst-w:hover{color:var(--cst-link-on);}",
      ".cst-w[aria-pressed='true']{color:var(--cst-link-on);font-weight:700;text-decoration-thickness:2px;}",
      ".cst-w:disabled{color:var(--cst-muted);cursor:not-allowed;}",
      "#" + ROOT_ID + " :focus-visible{outline:3px solid var(--cst-accent);outline-offset:2px;}",
      ".cst-msg{margin:6px 0;font-size:.92rem;}",
      ".cst-ack{align-self:center;font-size:.92rem;font-weight:600;color:var(--cst-ink);}",
      ".cst-ack.err{color:var(--danger-text);}",
      ".cst-pop{position:fixed;right:16px;bottom:16px;z-index:60;width:min(360px,calc(100vw - 32px));box-sizing:border-box;padding:12px 14px;" +
        "font-size:.92rem;color:var(--cst-ink);background:var(--cst-surface);border:1px solid var(--cst-line);border-radius:8px;box-shadow:0 4px 16px color-mix(in srgb,var(--cst-ink) 18%,transparent);}",
      ".cst-pop p{margin:4px 0;}", ".cst-jobstep{font-weight:600;color:var(--cst-heading);}",
      ".cst-meter{height:8px;border:1px solid var(--cst-line);border-radius:4px;overflow:hidden;background:var(--cst-surface);}",
      ".cst-meter > span{display:block;height:100%;background:var(--cst-accent);transition:width .15s linear;}", ".cst-meter.fail > span{background:var(--cst-muted);}",
      ".cst-msg.err,.cst-err{color:var(--danger-text);}",
      ".cst-err{display:block;margin:3px 0 0;font-size:.85rem;}",
      ".cst-box{margin:0 0 14px;padding:14px 16px;border:1px solid var(--cst-line);border-radius:10px;background:var(--cst-surface);}",
      // The list fits whatever width it has: beside the open panel it sets the path and the date aside, then the
      // headline and the college, rather than scroll sideways (no horizontal scroll at desktop widths).
      ".cst-wrap{container-type:inline-size;}",
      "@container (max-width:900px){.cst-t .cst-k-path,.cst-t .cst-k-updated,.cst-t col.cst-c-path,.cst-t col.cst-c-updated{display:none;}}",
      "@container (max-width:640px){.cst-t .cst-k-headline,.cst-t .cst-k-college,.cst-t col.cst-c-headline,.cst-t col.cst-c-college{display:none;}}",
      ".cst-wrap{overflow-x:auto;border:1px solid var(--cst-line);border-radius:10px;background:var(--cst-surface);}",
      ".cst-t{width:100%;border-collapse:collapse;table-layout:fixed;font-size:.92rem;}",
      ".cst-t th,.cst-t td{text-align:left;vertical-align:middle;padding:8px 10px;border-bottom:1px solid var(--cst-line);overflow-wrap:break-word;hyphens:auto;}",
      // The approved table header (Sam, 2026-12-16, S823: "maybe no bold on headers"): centered, the light blue band,
      // plain dark blue words at normal weight, gentle gray lines, no gold; the sorted column shows one small arrow.
      ".cst-t th{font-size:.8rem;color:var(--cst-heading);font-weight:400;background:var(--cst-head-bg);text-align:center;" +
        "border-left:1px solid var(--cst-line);border-right:1px solid var(--cst-line);}",
      ".cst-t th:first-child{border-left:0;}.cst-t th:last-child{border-right:0;}",
      ".cst-sort{font:inherit;font-weight:400;color:inherit;background:none;border:0;padding:0;min-height:24px;text-align:center;cursor:pointer;text-decoration:none;}",
      ".cst-dir{font-size:.6rem;margin-left:5px;}",
      ".cst-t tr[aria-current='true'] td{background:var(--cst-sel);}",
      ".cst-thumb{width:44px;height:44px;border-radius:50%;object-fit:cover;background:var(--cst-ph-bg);display:block;}",
      ".cst-noimg{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:var(--cst-ph-bg);color:var(--cst-ph-fg);text-align:center;}",
      ".cst-noimg .cst-ini{font-weight:700;font-size:1rem;line-height:1;}",
      ".cst-noimg .cst-nowd{font-size:.68rem;line-height:1.1;}",
      ".cst-thumb.cst-noimg{width:48px;height:auto;min-height:48px;border-radius:8px;padding:4px 2px;box-sizing:border-box;}",
      ".cst-pill{display:inline-block;background:var(--cst-pill-bg);color:var(--cst-pill-fg);border-radius:999px;padding:2px 9px;font-size:.78rem;}",
      ".cst-dim{color:var(--cst-muted);font-size:.85rem;}",
      // The Cards gallery has its own class names: under .cst-cards and .cst-card its grid rule overrode the header's
      // summary cards and stacked them (COBIx, 2026-12-18, on PR 5045).
      ".cst-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;margin:0;padding:0;list-style:none;}",
      ".cst-gcard{border:1px solid var(--cst-line);border-radius:12px;overflow:hidden;background:var(--cst-surface);}",
      ".cst-gcard[aria-current='true']{background:var(--cst-sel);border-color:var(--cst-accent);}",
      ".cst-gcard img,.cst-gcard .cst-noimg{width:100%;height:170px;object-fit:cover;display:flex;}",
      ".cst-gcard .cst-noimg .cst-ini{font-size:2rem;}",
      ".cst-gcard .cst-noimg .cst-nowd{font-size:.85rem;}",
      ".cst-gcard>div{padding:10px 12px 12px;}",
      ".cst-main{transition:margin-right .15s ease;}",
      "@media (min-width:900px){#" + ROOT_ID + ".cst-beside .cst-main{margin-right:var(--cst-panel-w,480px);}}",
      ".cst-panel{position:fixed;right:0;bottom:0;z-index:1000;display:flex;width:min(480px,calc(100vw - 24px));background:var(--cst-surface);border-left:1px solid var(--cst-line);color:var(--cst-ink);}",
      ".cst-pgrip{flex:0 0 12px;align-self:stretch;cursor:col-resize;touch-action:none;background:transparent;}",
      ".cst-pgrip:hover,.cst-pgrip:focus-visible{background:var(--cst-line);}",
      ".cst-pin{flex:1 1 auto;min-width:0;overflow-y:auto;overscroll-behavior:contain;padding:0 18px 24px 8px;}",
      ".cst-ptop{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px 12px;padding:12px 0 10px;background:var(--cst-surface);border-bottom:1px solid var(--cst-line);}",
      ".cst-ptop .cst-acts{flex-basis:100%;margin-top:4px;align-items:center;}",
      ".cst-ptop .cst-sync{flex-basis:100%;margin:0;}",
      ".cst-go{font:inherit;font-size:.92rem;font-weight:600;color:var(--cst-surface);background:var(--cst-link);border:1px solid var(--cst-link);border-radius:6px;padding:0 16px;min-height:32px;cursor:pointer;}",
      ".cst-go:hover{background:var(--cst-link-on);border-color:var(--cst-link-on);}",
      ".cst-go:disabled{background:var(--cst-muted);border-color:var(--cst-muted);cursor:not-allowed;}",
      "#" + ROOT_ID + " .cst-ptop h3{margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:700;font-size:1.6rem;line-height:1.05;letter-spacing:-.02em;color:var(--lib-hero-title);overflow-wrap:anywhere;}",
      ".cst-sec{margin:20px 0 6px;font-size:.95rem;color:var(--cst-heading);border-top:1px solid var(--cst-line);padding-top:14px;}",
      ".cst-f{display:block;margin:10px 0 0;}",
      ".cst-f>span{display:block;font-size:.8rem;font-weight:600;color:var(--cst-muted);margin-bottom:4px;}",
      ".cst-f input[type=text],.cst-f input[type=date],.cst-f input[type=email],.cst-f input[type=url],.cst-f select,.cst-f textarea{width:100%;box-sizing:border-box;border:1px solid var(--cst-field);border-radius:6px;padding:7px 9px;font-size:.92rem;color:var(--cst-strong);background:var(--cst-surface);}",
      ".cst-f textarea{min-height:110px;resize:vertical;line-height:1.45;}",
      ".cst-f input:disabled,.cst-f textarea:disabled{background:var(--surface-2);color:var(--text-muted);cursor:not-allowed;}",
      ".cst-held{display:block;margin:3px 0 0;font-size:.82rem;color:var(--cst-muted);}",
      ".cst-chk{display:flex;gap:8px;align-items:center;margin:6px 0;font-size:.9rem;}",
      ".cst-hint{margin:4px 0 0;font-size:.82rem;color:var(--cst-muted);}",
      ".cst-rate{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;}",
      ".cst-rate button{min-width:36px;min-height:36px;font-size:.92rem;border:1px solid var(--cst-field);border-radius:6px;background:var(--cst-surface);color:var(--cst-strong);cursor:pointer;}",
      ".cst-rate button[aria-pressed='true']{background:var(--cst-link);border-color:var(--cst-link);color:var(--cst-surface);font-weight:700;}",
      ".cst-frame{position:relative;width:100%;aspect-ratio:5/3;overflow:hidden;border-radius:8px;background:var(--cst-ph-bg);margin-top:6px;}",
      ".cst-frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;}",
      // Show the whole photo: the photo whole in the frame, over a soft blurred, dimmed copy of itself (decorative).
      ".cst-frame .cst-frame-back{display:none;transform:scale(1.15);filter:blur(16px) brightness(.8);}",
      ".cst-frame.cst-fit .cst-frame-back{display:block;}",
      ".cst-frame.cst-fitc #cst-frame-img{object-fit:contain;}",
      // The lens (Sam, 2026-12-18): the whole photo with a fixed-size glass circle over the focal point. Two rings (the
      // surface color inside the strong one) keep it visible on a light or a dark photo.
      ".cst-lensbox{position:relative;width:100%;border-radius:8px;overflow:hidden;background:var(--cst-ph-bg);margin-top:6px;touch-action:none;}",
      ".cst-lensbox img{display:block;width:100%;height:auto;pointer-events:none;user-select:none;}",
      ".cst-lens{position:absolute;width:72px;height:72px;margin:-36px 0 0 -36px;padding:0;border-radius:50%;cursor:grab;touch-action:none;" +
        "border:2px solid var(--cst-surface);box-shadow:0 0 0 1px var(--cst-strong),inset 0 0 0 1px var(--cst-strong),0 2px 8px color-mix(in srgb,var(--cst-strong) 35%,transparent);" +
        "background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--cst-surface) 45%,transparent),color-mix(in srgb,var(--cst-surface) 12%,transparent) 60%);}",
      ".cst-lens:active{cursor:grabbing;}",
      ".cst-lens:focus-visible{outline:3px solid var(--cst-accent);outline-offset:3px;}",
      // The crop box (S839, decision 2): the photo outside it dimmed, a solid edge, eight handles each with a 24px target
      // (WCAG 2.2 target size), and the lens above it so the focus point still drags.
      ".cst-crop{margin:6px 0 4px;}",
      ".cst-crop .cst-lensbox.cst-cropping{width:fit-content;max-width:100%;margin:14px auto 12px;}",
      ".cst-crop .cst-lensbox img{width:auto;max-width:100%;max-height:min(360px,45vh);}",
      ".cst-lensbox.cst-cropping{overflow:visible;margin:14px 12px 12px;width:auto;}",
      ".cst-cclip{position:absolute;inset:0;overflow:hidden;border-radius:8px;pointer-events:none;}",
      ".cst-cdim{position:absolute;box-shadow:0 0 0 9999px color-mix(in srgb,var(--cst-ink) 55%,transparent);}",
      ".cst-cbox{position:absolute;box-sizing:border-box;border:2px solid var(--cst-surface);outline:1px solid var(--cst-strong);cursor:move;touch-action:none;z-index:1;}",
      ".cst-cbox:focus-visible{outline:3px solid var(--cst-accent);outline-offset:2px;}",
      ".cst-ch{position:absolute;width:24px;height:24px;margin:-12px 0 0 -12px;touch-action:none;}",
      ".cst-ch::after{content:'';position:absolute;left:6px;top:6px;width:12px;height:12px;box-sizing:border-box;background:var(--cst-surface);border:2px solid var(--cst-strong);border-radius:2px;}",
      ".cst-ch-nw{left:0;top:0;cursor:nwse-resize;}.cst-ch-n{left:50%;top:0;cursor:ns-resize;}.cst-ch-ne{left:100%;top:0;cursor:nesw-resize;}",
      ".cst-ch-e{left:100%;top:50%;cursor:ew-resize;}.cst-ch-se{left:100%;top:100%;cursor:nwse-resize;}.cst-ch-s{left:50%;top:100%;cursor:ns-resize;}",
      ".cst-ch-sw{left:0;top:100%;cursor:nesw-resize;}.cst-ch-w{left:0;top:50%;cursor:ew-resize;}",
      ".cst-cropping .cst-lens{z-index:2;}",
      ".cst-live{margin:2px 0 8px;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;font-size:.9rem;}.cst-live a{color:var(--cst-link);text-underline-offset:3px;}",
      ".cst-mapcard{width:315px;height:208px;max-width:100%;box-sizing:border-box;overflow:hidden;border:1px solid var(--cst-line);border-radius:8px;background:var(--cst-surface);display:flex;flex-direction:column;margin:6px 0;}",
      ".cst-mapph{position:relative;flex:none;height:104px;overflow:hidden;background:var(--cst-ph-bg);}",
      ".cst-mapph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}",
      ".cst-mapph .cst-mapback{transform:scale(1.15);filter:blur(16px) brightness(.8);}",
      ".cst-mapbody{padding:6px 10px;display:flex;flex-direction:column;gap:2px;min-height:0;overflow:hidden;}",
      ".cst-mapbody p{margin:0;}.cst-mapnm{font-weight:700;font-size:.95rem;color:var(--cst-heading);}.cst-mappath{font-size:.78rem;color:var(--cst-muted);}",
      ".cst-mapq{font-size:.8rem;font-style:italic;line-height:1.3;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;}.cst-mapcol{font-size:.76rem;color:var(--cst-muted);}",
      ".cst-dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 12px;margin:0;font-size:.88rem;}.cst-dl dt{font-weight:600;color:var(--cst-muted);}.cst-dl dd{margin:0;}",
      ".cst-frame .cst-noimg{position:absolute;inset:0;}",
      ".cst-frame .cst-noimg .cst-ini{font-size:2.4rem;}",
      ".cst-frame.cst-drop{outline:3px dashed var(--cst-accent);outline-offset:-3px;}",
      ".cst-sig{position:absolute;font-style:italic;font-size:.9rem;color:var(--cst-strong);background:var(--cst-surface);border:1px dashed var(--cst-strong);border-radius:999px;padding:2px 10px;}",
      ".cst-f input[type=range]{width:100%;}",
      ".cst-strip{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin:8px 0 0;padding:0;list-style:none;}",
      ".cst-strip li{border:1px solid var(--cst-line);border-radius:8px;padding:6px;background:var(--cst-surface);}",
      ".cst-strip li[aria-current='true']{border-color:var(--cst-accent);background:var(--cst-sel);}",
      ".cst-strip img,.cst-strip .cst-noimg{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:6px;display:flex;}",
      ".cst-strip .cst-w{font-size:.82rem;line-height:1.3;}",
      ".cst-prev{margin-top:8px;border:1px solid var(--cst-line);border-radius:8px;padding:12px;background:linear-gradient(90deg,var(--lib-wash-top) 0%,var(--lib-wash-top) 51%,var(--lib-page) 72%,var(--lib-hero-end) 100%);overflow-wrap:anywhere;}",
      ".cst-prev img{max-width:100%;border-radius:6px;object-fit:cover;}",
      // A real view in a frame at its own width, scaled down to the panel (fitPreviews sets the scale and the height).
      ".cst-pv{position:relative;overflow:hidden;margin:8px 0 6px;border:1px solid var(--cst-line);border-radius:6px;background:var(--cst-surface);}",
      ".cst-pvf{display:block;border:0;transform-origin:0 0;background:var(--cst-surface);}",
      ".cst-prev .cst-logo{display:block;max-height:64px;max-width:220px;width:auto;height:auto;object-fit:contain;border-radius:0;margin-top:10px;}",
      ".cst-hl{color:var(--cst-strong);}",
      ".cst-mail{white-space:pre-wrap;font-size:.9rem;line-height:1.55;border:1px solid var(--cst-line);border-radius:8px;padding:14px;background:var(--cst-head-bg);}",
      ".cst-acts{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:16px;}",
      // The Order view (S809): one row a story, its place, picture, name and the three moves; the rows wrap on a phone.
      ".cst-ord h3{margin:4px 0 6px;font-size:1.05rem;color:var(--cst-heading);}",
      ".cst-ordl{list-style:none;margin:12px 0 0;padding:0;border:1px solid var(--cst-line);border-radius:10px;background:var(--cst-surface);}",
      ".cst-ordi{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:8px 12px;border-bottom:1px solid var(--cst-line);}",
      ".cst-ordi:last-child{border-bottom:0;}",
      ".cst-ordn{min-width:2ch;text-align:right;font-weight:700;color:var(--cst-strong);font-variant-numeric:tabular-nums;}",
      ".cst-ordw{flex:1 1 14rem;min-width:0;}",
      ".cst-orda{display:flex;flex-wrap:wrap;gap:4px 14px;}",
      ".cst-orda .cst-w:disabled{color:var(--cst-muted);text-decoration:none;cursor:default;}",
      ".cst-look{margin:8px 0 0;padding:6px 10px;border-radius:6px;background:var(--cpl-warn-bg);color:var(--cpl-warn-text);font-size:.88rem;}",
      ".cst-deck ul{list-style:none;margin:8px 0 0;padding:0;}",
      ".cst-deck>ul>li{padding:10px 0;border-top:1px solid var(--cst-line);}",
      ".cst-deck .cst-strip label{display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--cst-muted);}",
      ".cst-vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}",
      "@media (max-width:899px){.cst-panel{top:0 !important;}}",
      // Below 560px the list is one column: each story a block, its sort controls a row of words above.
      "@media (max-width:560px){.cst-panel{width:100vw !important;}.cst-pgrip{display:none;}.cst-head{display:block;}" +
        ".cst-t,.cst-t tbody,.cst-t tr,.cst-t td{display:block;width:auto;}.cst-t colgroup{display:none;}" +
        ".cst-t thead,.cst-t thead tr{display:flex;flex-wrap:wrap;gap:4px 12px;}.cst-t th{display:block;border:0;padding:6px 8px;}" +
        ".cst-t tbody tr{border-bottom:1px solid var(--cst-line);padding:8px 0;}.cst-t td{border:0;padding:2px 10px;}" +
        ".cst-t th.cst-nosort{display:none;}}",
      "@media (prefers-reduced-motion:reduce){.cst-main,.cst-meter > span{transition:none;}}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function counts(rows) {
    return {
      total: rows.length,
      web: rows.filter(function (r) { return r.web && r.web.name; }).length,
      look: rows.filter(FILTERS[1][2]).length,
      draft: rows.filter(FILTERS[2][2]).length
    };
  }
  // The College filter and the search narrow every count and the list; the status buttons narrow the list.
  var SEARCH_FIELDS = ["display_name", "college", "path", "headline", "short_story", "story", "quote", "agency", "issuer", "story_key"];
  function matchesFind(r) {
    if (orgOf(r) !== (state.org || ORG0)) return false;
    if (state.college && collegeKey(r.college) !== collegeKey(state.college)) return false;
    var q = fold(state.q);
    if (!q) return true;
    var hay = fold(SEARCH_FIELDS.map(function (f) { return r[f] || ""; }).join(" "));
    return q.split(" ").every(function (w) { return hay.indexOf(w) >= 0; });
  }
  function found(rows) { return rows.filter(matchesFind); }
  // The audience gallery (G): in the Cards view, the chosen audience narrows the gallery to the stories tagged with it.
  function inAud(r) { return state.view !== "cards" || !state.aud || (r.audiences || []).indexOf(state.aud) >= 0; }
  function sortRows(list) {
    var s = state.sort;
    if (!s || !SORTS[s.key]) {
      return list.sort(function (a, b) {
        return (b.rating || 0) - (a.rating || 0) || String(a.display_name).localeCompare(String(b.display_name));
      });
    }
    var get = SORTS[s.key], dir = s.dir === "desc" ? -1 : 1;
    return list.sort(function (a, b) {
      var x = get(a), y = get(b);
      if (x === y) return String(a.display_name).localeCompare(String(b.display_name));
      if (x === null) return 1;  // a blank sorts last either way
      if (y === null) return -1;
      if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
      return String(x).localeCompare(String(y)) * dir;
    });
  }
  function shown(rows) {
    var f = FILTERS.filter(function (x) { return x[0] === state.filter; })[0] || FILTERS[0];
    return sortRows(found(rows).filter(f[2]).filter(inAud));
  }
  // A story with no picture shows its initials and the words, never a blank (Sam, 2026-12-13: "valencia and a few
  // other photos are not showing"); a picture that fails to load says so.
  function placeholder(r, cls, why) {
    return '<span class="' + (cls ? cls + " " : "") + 'cst-noimg" role="img" aria-label="' + esc((r.display_name || "This story") + ": " + why) + '">' +
      '<span class="cst-ini" aria-hidden="true">' + esc(initials(r.display_name)) + '</span><span class="cst-nowd" aria-hidden="true">' + esc(why) + "</span></span>";
  }
  function picture(r, src, cls, style, alt) {
    if (!src) return placeholder(r, cls, "No photo yet");
    if (state.failed[src]) return placeholder(r, cls, "Photo did not load");
    return '<img' + (cls ? ' class="' + cls + '"' : "") + ' src="' + esc(src) + '" alt="' + esc(alt || "") + '" data-ph="' + esc(r.story_key || "") + '" data-phcls="' + esc(cls || "") + '"' +
      (style ? ' style="' + style + '"' : "") + ">";
  }
  function thumb(r, cls) {
    var src = photoSrc(r), fr = frameOf(r);
    return picture(r, src, cls, "object-position:" + fr.dx + "% " + fr.dy + "%;" + sharpFilter(sharpAmount(r)), "");
  }
  // The header (Sam's My CPL Stories UI spec, v8, 2026-12-18, items 1 and 4): Add a story is the one filled button,
  // beside the summary cards; the cards are the filter (a figure card opens what it counts), so the separate Show row
  // and the counters above it are one pattern. A card's count follows the search and the College filter.
  function headHtml(rows) {
    var pool = rows ? found(rows) : null;
    return '<a class="cst-skip" href="#cst-list">Skip to the stories</a>' + (pool ? orgHtml() : "") +
      '<div class="cst-head"><div><h2>My CPL Stories</h2>' +
      '<p class="cst-sub">Every student story in one place: edit the words once and see the story as a reader will. Owner: CPL curator. Team only.</p></div>' +
      (pool ? '<div class="cst-headr"><button type="button" class="cst-add" data-act="add" aria-expanded="' + !!state.addOpen + '">+ Add a story</button>' +
        '<div class="cst-cards" role="group" aria-label="Show stories">' + FILTERS.map(function (f) {
          return '<button type="button" class="cst-card" data-filter="' + f[0] + '" aria-pressed="' + (state.filter === f[0]) + '"><b>' +
            pool.filter(f[2]).length + "</b><span>" + esc(f[1]) + "</span></button>";
        }).join("") + "</div></div>" : "") + "</div>";
  }
  // Choose your Organization (F), above the list as on the Team Library: CPL Initiative each visit; the counts, the
  // list and the gallery follow it.
  function orgHtml() {
    return '<div class="cst-org"><label for="cst-org">Organization</label><select id="cst-org">' + ORGS.map(function (o) {
      return '<option value="' + esc(o) + '"' + (o === state.org ? " selected" : "") + ">" + esc(o) + "</option>";
    }).join("") + "</select></div>";
  }
  // The audience gallery's picker (G), above the cards: every audience, with how many of the organization's stories
  // (after the search and the college) carry it.
  function audBarHtml(rows) {
    var pool = found(rows), n = function (slug) { return pool.filter(function (r) { return (r.audiences || []).indexOf(slug) >= 0; }).length; };
    var list = state.audiences.slice();
    if (state.aud && !list.some(function (a) { return a.slug === state.aud; })) list.push({ slug: state.aud, label: state.aud });
    return '<div class="cst-find cst-audbar"><label for="cst-aud">Audience gallery<select id="cst-aud"><option value=""' + (state.aud ? "" : " selected") + ">All audiences</option>" +
      list.map(function (a) {
        return '<option value="' + esc(a.slug) + '"' + (a.slug === state.aud ? " selected" : "") + ">" + esc(a.label) + " (" + n(a.slug) + ")</option>";
      }).join("") + '</select></label><span class="cst-dim">Shows the stories tagged for one audience. Tag a story in its Audience boxes.</span></div>';
  }
  // One key per college: a story written "Barstow College" is the crosswalk's "Barstow Community College", so the
  // filter shows it once (lane my-cpl-stories, S807). No two of the 118 names differ only by "Community".
  function collegeKey(t) {
    return fold(t).replace(/\bcommunity\b/g, " ").replace(/\s+/g, " ").trim();
  }
  // The College filter: every college, alphabetical; a college with stories shows how many. A story whose college is
  // not on the list is still offered, so no story drops out of reach.
  function collegeOptions(rows) {
    var n = {}, names = COLLEGES.slice(), known = {};
    COLLEGES.forEach(function (c) { known[collegeKey(c)] = c; });
    rows.forEach(function (r) {
      var k = collegeKey(r.college);
      if (!k) return;
      if (!known[k]) { known[k] = r.college; names.push(r.college); }
      n[k] = (n[k] || 0) + 1;
    });
    names.sort(function (a, b) { return fold(a).localeCompare(fold(b)); });
    var cur = collegeKey(state.college);
    return '<option value=""' + (cur ? "" : " selected") + ">All colleges</option>" + names.map(function (c) {
      var k = collegeKey(c);
      return '<option value="' + esc(c) + '"' + (k === cur ? " selected" : "") + ">" + esc(c) + (n[k] ? " (" + n[k] + ")" : "") + "</option>";
    }).join("");
  }
  function findHtml(rows) {
    return '<div class="cst-find" role="search" aria-label="Find stories">' +
      '<label for="cst-q">Find a story<input type="search" id="cst-q" value="' + esc(state.q) + '" autocomplete="off" aria-describedby="cst-q-hint"></label>' +
      '<label for="cst-college">College<select id="cst-college">' + collegeOptions(rows) + "</select></label>" +
      '<span class="cst-dim" id="cst-q-hint">Searches names, colleges, paths, headlines and the stories. Enter opens the first match.</span></div>';
  }
  function toolbar(rows) {
    // Item 4: View as holds List and Cards only. Items 2 and 3: the order view and the deck reader are actions of
    // their own, on the row beside the public pages' Refresh now.
    var h = findHtml(rows) + '<div class="cst-bar" role="group" aria-label="View as"><span class="cst-lbl">View as</span>' +
      '<button type="button" class="cst-w" data-view="list" aria-pressed="' + (state.view === "list") + '">List</button>' +
      '<button type="button" class="cst-w" data-view="cards" aria-pressed="' + (state.view === "cards") + '">Cards</button></div>' +
      '<div class="cst-bar" role="group" aria-label="Arrange and add"><button type="button" class="cst-w" data-view="order" aria-pressed="' + (state.view === "order") + '">Set order of appearance</button>' +
      '<button type="button" class="cst-w" data-act="deck" aria-expanded="' + !!state.deck + '">Add stories or photos from a deck</button>' +
      '<input type="file" id="cst-deck-file" hidden accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"></div>' +
      // Refresh now: the public pages take the saved stories without waiting for the minute after a save or the hour.
      '<div class="cst-bar" role="group" aria-label="Public pages"><span class="cst-lbl">Public pages</span>' +
      '<button type="button" class="cst-w" data-act="refresh" aria-describedby="cst-refresh-h"' + (state.syncBusy ? " disabled" : "") + ">" + REFRESH + "</button>" +
      '<span class="cst-hint" id="cst-refresh-h">Runs the Stories sync and the site\u2019s deploy, so every saved change shows on the public pages in a few minutes.</span></div>';
    if (state.addOpen) {
      h += '<div class="cst-box" role="region" aria-label="Add a story"><p class="cst-hint">A blank record opens beside the list as a draft. It stays a draft until it has a photo, units, a full story and the student’s permission. Spell the name as the MAP website does first, then the story deck.</p>' +
        '<div class="cst-acts"><button type="button" class="cst-w" data-act="new">Start a new story</button><button type="button" class="cst-w" data-act="add">Close</button></div></div>';
    }
    if (state.deck) h += deckHtml();
    return h;
  }
  var HEADS = [["photo", "Photo", null, "64px"], ["name", "Student", "name", "14%"], ["college", "College", "college", "13%"],
    ["path", "From and to", "path", "15%"], ["headline", "Headline", null, ""], ["units", "Units", "units", "7%"],
    ["rating", "Feature (1-5)", "rating", "8%"], ["status", "Status and permission", "status", "15%"], ["updated", "Updated", "updated", "9%"]];
  function headCell(h) {
    if (!h[2]) return '<th scope="col" class="cst-nosort cst-k-' + h[0] + '">' + esc(h[1]) + "</th>";
    var on = state.sort && state.sort.key === h[2], dir = on ? state.sort.dir : null;
    return '<th scope="col" class="cst-k-' + h[0] + '"' + (on ? ' aria-sort="' + (dir === "desc" ? "descending" : "ascending") + '"' : "") + '>' +
      '<button type="button" class="cst-sort" data-sort="' + h[2] + '">' + esc(h[1]) +
      (on ? '<span class="cst-dir" aria-hidden="true">' + (dir === "desc" ? "\u25BC" : "\u25B2") + "</span>" : "") +
      '<span class="cst-vh">' + (on ? (dir === "desc" ? ", sorted high to low; press to sort low to high" : ", sorted low to high; press to clear the sort") : ", press to sort high to low") + "</span></button></th>";
  }
  function listHtml(rows) {
    if (!rows.length) return '<p class="cst-msg" id="cst-list" tabindex="-1">No story matches this filter.</p>';
    var h = '<div class="cst-wrap" role="region" aria-label="Stories" tabindex="0" id="cst-list"><table class="cst-t"><colgroup>' +
      HEADS.map(function (x) { return '<col class="cst-c-' + x[0] + '"' + (x[3] ? ' style="width:' + x[3] + '"' : "") + ">"; }).join("") +
      "</colgroup><thead><tr>" + HEADS.map(headCell).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r) {
      h += '<tr' + (state.sel === r.story_key ? ' aria-current="true"' : "") + "><td>" + thumb(r, "cst-thumb") + "</td>" +
        '<td><button type="button" class="cst-w" data-open="' + esc(r.story_key) + '">' + esc(r.display_name) + "</button></td>" +
        '<td class="cst-k-college">' + esc(r.college) + '</td><td class="cst-k-path">' + esc(r.path) + '</td><td class="cst-hl cst-k-headline">' + esc(r.headline) + "</td><td>" + esc(r.units || "") + "</td>" +
        "<td>" + (r.rating ? esc(r.rating) : '<span class="cst-dim">Not rated</span>') + "</td>" +
        '<td><span class="cst-pill">' + esc(r.status) + '</span><br><span class="cst-dim">Permission: ' + esc(consentWord(r.consent)) + "</span></td>" +
        '<td class="cst-k-updated"><span class="cst-dim">' + esc(stamp(r.updated_at) || "Not saved") + "</span></td></tr>";
    });
    return h + "</tbody></table></div>";
  }
  function cardsHtml(rows) {
    if (!rows.length) return '<p class="cst-msg" id="cst-list" tabindex="-1">No story matches this filter.</p>';
    var h = '<ul class="cst-gallery" id="cst-list" aria-label="Stories">';
    rows.forEach(function (r) {
      h += '<li class="cst-gcard"' + (state.sel === r.story_key ? ' aria-current="true"' : "") + ">" + thumb(r, "") +
        '<div><button type="button" class="cst-w" data-open="' + esc(r.story_key) + '">' + esc(r.display_name) + '</button> <span class="cst-dim">' + esc(r.college) + "</span>" +
        '<p class="cst-hl" style="margin:6px 0">' + esc(r.headline) + '</p><span class="cst-pill">' + esc(r.status) + '</span> <span class="cst-dim">Feature ' + (r.rating ? esc(r.rating) : "not rated") + "</span>" +
        ((r.audiences || []).length ? '<p class="cst-dim cst-gaud">For: ' + r.audiences.map(function (a) { return esc(audLabel(a)); }).join(", ") + "</p>" : "") + "</div></li>";
    });
    return h + "</ul>";
  }

  // ── The Order view (Sam, 2026-12-14: "add a place i can set the order the stories appear in the various views") ──
  // Every story but a Hidden one, in the order the public views show them. The Team Library hero, the funding page's
  // hero and the My CPL Story slide show all read the one story view, so one order sets all three; Save the order
  // writes display_order (1 first) on each story whose place moved, and the Stories sync carries it to the pages
  // (scripts/stories_sync.py place_order). The order opens as it stands: the saved places first, then the public page's
  // own order, then the rest by name. Moving is Move up, Move down and Move to top, words, never arrows; nothing is
  // written until Save the order.
  function orderable(rows) { return rows.filter(function (r) { return r.status !== "Hidden" && r.story_key; }); }
  function placeOf(r) { var v = r && r.display_order; return typeof v === "number" && v > 0 && Math.floor(v) === v ? v : null; }
  function startOrder(rows) {
    var list = orderable(rows), pubKeys = Object.keys(state.pub || {}), at = {};
    pubKeys.forEach(function (k, n) { at[k] = n; });
    var rank = function (r) { var p = placeOf(r); return p != null ? [0, p] : at[r.story_key] != null ? [1, at[r.story_key]] : [2, 0]; };
    list.sort(function (a, b) {
      var x = rank(a), y = rank(b);
      return x[0] - y[0] || x[1] - y[1] || String(a.display_name).localeCompare(String(b.display_name));
    });
    return { keys: list.map(function (r) { return r.story_key; }), dirty: false, busy: false };
  }
  function orderState(rows) {
    var o = state.order;
    if (!o) o = state.order = startOrder(rows);
    // A story added or hidden since the view opened joins at the end or leaves.
    var live = {}; orderable(rows).forEach(function (r) { live[r.story_key] = true; });
    o.keys = o.keys.filter(function (k) { return live[k]; });
    Object.keys(live).forEach(function (k) { if (o.keys.indexOf(k) < 0) o.keys.push(k); });
    return o;
  }
  function orderHtml(rows) {
    var o = orderState(rows), ready = !!state.has.display_order, n = o.keys.length;
    var h = '<section class="cst-ord" id="cst-list" aria-labelledby="cst-ord-h"><h3 id="cst-ord-h">The order the stories appear in</h3>' +
      '<p class="cst-hint">The Team Library hero, the funding page hero and the My CPL Story slide show show the published stories in this order, first to last. ' +
      "A story that is not published keeps its place for when it is. The Fact Sheet picks four stories at random from the MAP website, and the MAP website keeps its own order.</p>" +
      (ready ? "" : '<p class="cst-msg" role="status">Saving an order needs the database update that adds a place to each story. It is on its way; you can arrange the list now.</p>') +
      '<ol class="cst-ordl">';
    o.keys.forEach(function (k, i) {
      var r = byKey(k) || {};
      var name = esc(r.display_name || k);
      h += '<li class="cst-ordi"><span class="cst-ordn" aria-hidden="true">' + (i + 1) + "</span>" + thumb(r, "cst-thumb") +
        '<span class="cst-ordw"><button type="button" class="cst-w" data-open="' + esc(k) + '">' + name + '</button> <span class="cst-dim">' + esc(r.college || "") + "</span>" +
        '<br><span class="cst-pill">' + esc(r.status || "") + "</span>" + (r.status === "Published" ? "" : ' <span class="cst-dim">Not on the pages until published</span>') + "</span>" +
        '<span class="cst-orda" role="group" aria-label="Move ' + name + '">' +
        '<button type="button" class="cst-w" id="cst-ord-top-' + esc(k) + '" data-ord="top" data-key="' + esc(k) + '"' + (i === 0 ? " disabled" : "") + ">Move to top<span class=\"cst-vh\"> " + name + "</span></button>" +
        '<button type="button" class="cst-w" id="cst-ord-up-' + esc(k) + '" data-ord="up" data-key="' + esc(k) + '"' + (i === 0 ? " disabled" : "") + ">Move up<span class=\"cst-vh\"> " + name + "</span></button>" +
        '<button type="button" class="cst-w" id="cst-ord-down-' + esc(k) + '" data-ord="down" data-key="' + esc(k) + '"' + (i === n - 1 ? " disabled" : "") + ">Move down<span class=\"cst-vh\"> " + name + "</span></button></span></li>";
    });
    h += "</ol>" + '<div class="cst-acts"><button type="button" class="cst-go" data-act="ordersave"' + (!ready || !o.dirty || o.busy ? " disabled" : "") + ">" + (o.busy ? "Saving the order…" : "Save the order") + "</button>" +
      (o.dirty && !o.busy ? '<button type="button" class="cst-w" data-act="orderundo">Undo the moves</button>' : "") + "</div>" +
      '<p class="cst-dim" id="cst-ord-status" role="status">' + esc(o.said || (o.dirty ? "Moved; not saved yet." : "")) + "</p></section>";
    return h;
  }
  function moveStory(key, how) {
    var o = state.order;
    if (!o || o.busy) return;
    var i = o.keys.indexOf(key);
    if (i < 0) return;
    var to = how === "top" ? 0 : how === "up" ? i - 1 : i + 1;
    if (to < 0 || to >= o.keys.length || to === i) return;
    o.keys.splice(i, 1); o.keys.splice(to, 0, key);
    o.dirty = true; o.said = "";
    render();
    // Focus stays with the story moved: on the same word if it is still usable, else Move down or Move up.
    var pick = ["cst-ord-" + how + "-" + key, "cst-ord-down-" + key, "cst-ord-up-" + key].map(function (id) { return document.getElementById(id); })
      .filter(function (b) { return b && !b.disabled; })[0];
    if (pick) pick.focus();
    var st = document.getElementById("cst-ord-status");
    if (st) st.textContent = (byKey(key) || {}).display_name + " is number " + (to + 1) + " of " + o.keys.length + ". Moved; not saved yet.";
  }
  // Save the order: a PATCH of display_order alone on each story whose place moved, through send() and its guard.
  function saveOrder() {
    var o = state.order;
    if (!o || o.busy || !o.dirty || !state.has.display_order) return Promise.resolve();
    var moves = o.keys.map(function (k, i) { return { r: byKey(k), place: i + 1 }; }).filter(function (m) { return m.r && m.r.id && placeOf(m.r) !== m.place; });
    o.busy = true; o.said = ""; render();
    var who = whoWrites(), bad = 0;
    return Promise.all(moves.map(function (m) {
      return send("PATCH", TABLE_URL + "?id=eq." + encodeURIComponent(m.r.id), { display_order: m.place, updated_by: who }).then(function (rows) {
        var row = Array.isArray(rows) ? rows[0] : rows;
        var got = row && row.story_key ? row : Object.assign({}, m.r, { display_order: m.place });
        state.rows = (state.rows || []).map(function (r) { return r.story_key === got.story_key ? got : r; });
        // The open story takes its new place too, so its next save does not write the old one back.
        if (state.saved && state.saved.story_key === got.story_key) { state.saved.display_order = got.display_order; if (state.draft) state.draft.display_order = got.display_order; }
      }, function () { bad += 1; });
    })).then(function () {
      o.busy = false;
      o.dirty = bad > 0;
      if (bad < moves.length) syncSoon();
      o.said = bad ? bad + " of " + moves.length + " stories did not save their place. Save the order again." :
        "Saved the order. The public pages take it the next time the Stories sync runs (every hour).";
      render();
    });
  }

  // The editing sidebar's fields. A held field is drawn disabled with no data-f, so no handler can read it.
  function err(f) { return state.errs[f] ? '<span class="cst-err" role="alert">' + esc(state.errs[f]) + "</span>" : ""; }
  function field(label, f, value, opts) {
    opts = opts || {};
    var id = "cst-f-" + f.replace(/\./g, "-"), v = value == null ? "" : value;
    var ctl = opts.area ? '<textarea id="' + id + '" data-f="' + f + '"' + (opts.rows ? ' style="min-height:' + opts.rows + 'px"' : "") + ">" + esc(v) + "</textarea>"
      : '<input type="' + (opts.type || "text") + '" id="' + id + '" data-f="' + f + '" value="' + esc(v) + '"' + (state.errs[f] ? ' aria-invalid="true"' : "") + ">";
    return '<label class="cst-f" for="' + id + '"><span>' + esc(label) + "</span>" + ctl + (opts.hint ? '<span class="cst-hint" data-live="' + f + '">' + opts.hint + "</span>" : "") + err(f) + "</label>";
  }
  function heldField(label, id, type) {
    return '<label class="cst-f" for="' + id + '"><span>' + esc(label) + '</span><input type="' + (type || "text") + '" id="' + id + '" disabled aria-describedby="' + id + '-held" value="">' +
      '<span class="cst-held" id="' + id + '-held">' + esc(HELD) + "</span></label>";
  }
  function select(label, f, value, opts) {
    var id = "cst-f-" + f;
    return '<label class="cst-f" for="' + id + '"><span>' + esc(label) + '</span><select id="' + id + '" data-f="' + f + '">' +
      opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : (o || "Not signed yet"); return '<option value="' + esc(v) + '"' + (v === value ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") +
      "</select>" + err(f) + "</label>";
  }
  function range(label, k, val, min, max) {
    return '<label class="cst-f" for="cst-fr-' + k + '"><span>' + esc(label) + ': <span data-live="frame.' + k + '">' + val + "%" + "</span></span>" +
      '<input type="range" id="cst-fr-' + k + '" data-f="frame.' + k + '" min="' + min + '" max="' + max + '" value="' + val + '"></label>';
  }
  // What the public pages will do with this frame, said under the framing controls.
  function framePubNote(fr) {
    return fr.v === FRAME_V ? "The story heroes and the slide show take this framing after you save and the next Stories sync runs. Each preview surface uses the position, Zoom, the nudge and Show the whole photo; the slide show draws them under its own slow zoom."
      : "The public pages keep the framing they have today until you change a control here.";
  }
  // The frame in the shape the story view carries it (scripts/stories_sync.py pub_frame): x, y, py, z, fit.
  function pubFrame(fr) {
    var n = function (v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v * 10) / 10)); };
    var top = {};
    var one = function (f, withPy, keepZero) {
      var o = { x: n(+f.dx, 0, 100), y: n(+f.dy, 0, 100) };
      if (withPy) o.py = n(+f.py, 0, 100);
      o.z = n(+f.zoom, 100, ZOOM_MAX); o.fit = !!f.fit;
      var sx = n(+f.sx || 0, NUDGE.sx[0], NUDGE.sx[1]), sy = n(+f.sy || 0, NUDGE.sy[0], NUDGE.sy[1]);
      // A surface under a nudged Hero header writes its 0 out, so the header's nudge does not leak onto it (COBIx, #5045).
      if (sx || (keepZero && "sx" in top)) o.sx = sx;
      if (sy || (keepZero && "sy" in top)) o.sy = sy;
      return o;
    };
    var out = one(fr, true);
    top = out;
    if (fr.s && typeof fr.s === "object") SURFACES.slice(1).forEach(function (k) {
      if (fr.s[k] && typeof fr.s[k] === "object") { out.s = out.s || {}; out.s[k] = one(frameView({ frame: fr, story_key: "" }, k), false, true); }
    });
    return out;
  }
  function frameStyle(fr) {
    return "object-position:" + fr.dx + "% " + fr.dy + "%;transform:scale(" + fr.zoom / 100 + ");transform-origin:" + fr.dx + "% " + fr.dy + "%;" +
      (fr.sx || fr.sy ? "translate:" + (fr.sx || 0) + "% " + (fr.sy || 0) + "%;" : "") +
      sharpFilter(Math.max(0, Math.min(100, Math.round(fr.sharpen || 0))));
  }
  // The college's logo below the story text (Sam, 2026-12-13: "a checkbox to add or not the smallish college logo").
  function logoHtml(d) {
    if (!state.has.show_logo || !d.show_logo) return "";
    var u = logoSrc(d.college);
    return u ? '<img class="cst-logo" src="' + esc(u) + '" alt="' + esc(d.college + " logo") + '">' : "";
  }
  // ── the real views ────────────────────────────────────────────────────────────────────────────────────────────────
  // The published stories (var S in the story view), read once: a published story keeps its own photo and framing in
  // the preview, as it does on the real pages.
  function loadPublished() {
    if (state.pub || state.pubLoading || !window.fetch) return;
    state.pubLoading = true;
    window.fetch(STORY_DIR + "index.html").then(function (res) { return res.ok ? res.text() : ""; }).then(function (html) {
      var at = String(html).indexOf("var S="), m = {};
      try { if (at >= 0) JSON.parse(html.slice(at + 6).split("\n")[0].replace(/;\s*$/, "")).forEach(function (p) { if (p && p.k) m[p.k] = p; }); } catch (e) { m = {}; }
      state.pub = m; state.pubLoading = false;
      // The crop box and the focus point draw on the photo the pages show, which this read names: redraw them with it.
      if (crops() && state.draft) render(); else refreshPreview();
      // The Order view opened before the page was read starts again from the page's own order, unless moved already.
      if (state.view === "order" && state.order && !state.order.dirty) { state.order = null; render(); }
    }, function () { state.pub = {}; state.pubLoading = false; if (crops() && state.draft) render(); });
  }
  // The name a public view shows: the first name, the last initial dropped (Matthew M. reads Matthew; Santiago Jr. stays).
  function shownName(n) { return String(n || "").trim().replace(/\s+[A-Z]\.$/, ""); }
  // The record being edited, in the story view's own shape (var S): what the real pages would show if it were published.
  function previewStory() {
    var d = state.draft;
    if (!d) return null;
    var base = (state.pub && state.pub[d.story_key]) || {};
    var up = d.photo_path ? (state.photos[d.photo_path] || "") : "";
    var p = { k: d.story_key || "preview", name: shownName(d.display_name) || base.name || "", college: d.college || "", path: d.path || "",
      units: d.units == null ? "" : String(d.units), unitsNote: d.units_note || "", unitsLabel: d.units_label || "", head: d.headline || "",
      story: d.story || "", quote: d.quote || "", photo: up || base.photo || d.photo_url || "" };
    if (d.show_logo && d.college) p.logo = logoSrc(d.college) || "";  // the page draws it after the college (S807)
    if (base.fit && !up) p.fit = true;
    if (base.pos && !up) p.pos = base.pos;
    // The framing a person set here (version 2) shows in the previews as the pages will draw it once synced; without
    // one, a published story keeps the frame its entry carries.
    var fr = frameOf(d);
    if (fr.v === FRAME_V) p.frame = pubFrame(fr);
    else if (base.frame && !up) p.frame = base.frame;
    // The crops a person drew here and the focus point, as the Stories sync carries them (crops, focus); the
    // signature placed on the true slide (sig), and, once the crops column is live, the slide preview's handle for it.
    if (crops()) {
      var cs = savedCrops(d);
      if (cs) { p.crops = cs; p.focus = focusFr(d); }
      if (fr.sigV === 2) p.sig = { x: Math.round(clamp(fr.sigX, 0, 90) * 100) / 100, y: Math.round(clamp(fr.sigY, 0, 90) * 100) / 100 };
      p.sigEdit = true;
    }
    Object.keys(p).forEach(function (k) { if (p[k] === "") delete p[k]; });
    return p;
  }
  function absPhoto(u) { return !u ? "" : /^(blob:|data:|https?:|\/)/.test(u) ? u : STORY_DIR + u; }
  function rootTokens(css) {
    var cs = window.getComputedStyle ? window.getComputedStyle(document.documentElement) : null, seen = {}, out = [];
    String(css).replace(/var\((--[a-z0-9-]+)/gi, function (m, n) {
      if (seen[n]) return m;
      seen[n] = 1;
      var v = cs ? String(cs.getPropertyValue(n) || "").trim() : "";
      if (v) out.push(n + ":" + v);
      return m;
    });
    return out.join(";");
  }
  function frameDoc(head, body) {
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><base href="' + esc(document.baseURI || "") + '">' + head + "</head><body>" + body + "</body></html>";
  }
  // The Hero header with this one story (UI spec v8 item 5), drawn by library/story_hero.js header() in COBI's light
  // hero tokens. A story's measured framing (HERO_FRAME) belongs to its published photo, so another photo (an upload)
  // takes the default framing; a frame set here (version 2) wins either way. ratio is the frame's shape: 2.5 to 1 in
  // the sidebar, 2.7 to 1 when the panel is as wide as a large card. The frame loads story_hero.js itself, so the name
  // opens the full story and the words settle at the foot, against the curve.
  var HERO_TOKENS = "--surface:var(--lib-wash-top);--page:var(--lib-page);--hero-end:var(--lib-hero-end);--glow:var(--lib-glow);--glow-0:var(--lib-glow-0);" +
    "--title:var(--lib-hero-title);--heading:var(--lib-sig-head);--ink:var(--lib-sig-head);--logo-plate:var(--lib-logo-plate);--logo-pad:var(--lib-logo-pad);" +
    "--ring:var(--lib-wash-top);--wash:rgba(255,255,255,.42);--wash-0:rgba(255,255,255,0);--link:var(--cobalt);--accent:var(--cobalt);";
  function heroDoc(p) {
    var SH = window.CPL_STORY_HERO;
    if (!SH || !SH.header) return frameDoc("", '<p style="font-family:sans-serif;padding:16px">Loading the Hero header…</p>');
    var q = Object.assign({}, p, { k: p.photo && /^(blob:|data:|https?:|\/)/.test(p.photo) ? "" : p.k });
    var tok = rootTokens(HERO_TOKENS);
    var page = "body{margin:0;padding:12px 12px 28px;font-family:Inter,ui-sans-serif,system-ui,sans-serif;background:var(--lib-page);}";
    var data = JSON.stringify(q).replace(/</g, "\\u003c");
    return frameDoc("<style>:root{" + tok + ";" + HERO_TOKENS + "}" + page + SH.headerCss() + "</style>",
      SH.header(q, { dir: STORY_DIR, title: "CPL Library", id: "cst-hh" }) +
      '<script src="' + SH_SRC + '"><\/script><script>(function(){var H=window.CPL_STORY_HERO;if(H)H.wireHeader(document.getElementById("cst-hh"),' + data + ',{dir:"' + STORY_DIR + '"});})();<\/script>');
  }
  // The caption the story view and the hero print under the name (library.js storyCaption).
  function storyCaption(p) {
    // The units as plain text right before the program or pathway (UI spec v8 item 11; library/story_hero.js caption).
    var path = String(p.path || "").trim(), u = p.units ? p.units + " units" : (p.unitsLabel && p.unitsLabel.indexOf("TBD") < 0 ? p.unitsLabel : "");
    if (path) return u ? u + " in " + path : path;
    var lead = p.units ? p.units + " units of CPL" + (p.unitsNote ? " " + p.unitsNote : "") : u;
    return lead ? lead + " at " + p.college : (p.college || "");
  }

  // One surface's public frame (x, y, z, fit, sx, sy): the Hero header's, with the surface's own on top (v8 item 10).
  function surfPub(fr, name) {
    if (!fr || typeof fr !== "object") return null;
    var o = {}, k, own = fr.s && fr.s[name];
    for (k in fr) if (k !== "s") o[k] = fr[k];
    if (own) for (k in own) o[k] = own[k];
    return o;
  }
  // The Fact Sheet card, drawn by the Fact Sheet's own renderer and stylesheet, at its own size. Its words come from
  // the MAP website's story cards, so the card reads the record's MAP website words first. UI spec v8 item 7: it shows
  // the story's photo (the published one, an upload, else the MAP website's), framed by the Fact Sheet's focal point
  // (frame.s.fact over the Hero header's), the units in plain words before the path, the quote and the college logo.
  function factDoc(d) {
    var w = cardOf(d), p = previewStory() || {}, ph = p.photo ? absPhoto(p.photo) : (/^https:\/\//.test(d.photo_url || "") ? d.photo_url : "");
    var card = { name: w.name, pathway: w.path, quote: w.quote, img: ph,
      units: d.units == null ? "" : String(d.units), college: d.college || "", logo: p.logo ? absPhoto(p.logo) : "", frame: surfPub(p.frame, "fact") };
    var fc = savedCrop(d, "fact_card"); if (fc) card.crop = fc;  // the Fact Sheet card's own crop (cpl_stories_render.js cropStyle)
    var data = JSON.stringify({ stories: [card] }).replace(/</g, "\\u003c");
    return frameDoc('<link rel="stylesheet" href="fact-sheet/factsheet.css"><style>body{margin:0;padding:16px;}</style>',
      '<main class="wrap"><section><div class="cpl-stories-more"><h3 class="cpl-stories-h">More stories from across the system</h3>' +
      '<div class="cpl-stories-grid" id="cpl-stories-grid" role="region" aria-label="A rotating selection of student CPL stories"></div></div></section></main>' +
      "<script>window.CPL_STORIES=" + data + ';<\/script><script src="fact-sheet/cpl_stories_render.js"><\/script>');
  }
  // A real page in a frame at its own width, scaled to fit the panel. h is the starting height; a page drawn here
  // (srcdoc) is measured once it loads and the frame takes its height.
  function framed(kind, w, h, title, attr) {
    return '<div class="cst-pv" data-pv="' + kind + '" data-w="' + w + '" data-h="' + h + '" style="height:' + h + 'px">' +
      '<iframe class="cst-pvf" title="' + esc(title) + '" width="' + w + '" height="' + h + '" ' + attr + "></iframe></div>";
  }
  function fitPreviews() {
    var boxes = document.querySelectorAll("#cst-prev .cst-pv");
    Array.prototype.forEach.call(boxes, function (b) {
      var w = +b.getAttribute("data-w"), h = +b.getAttribute("data-h"), f = b.querySelector("iframe"), avail = b.clientWidth || w;
      var k = Math.min(1, avail / w);
      if (!f) return;
      f.style.width = w + "px"; f.style.height = h + "px"; f.style.transform = "scale(" + k + ")";
      b.style.height = Math.ceil(h * k) + "px";
    });
  }
  function onFrameLoad(f) {
    var b = f.parentNode;
    // A page drawn here (srcdoc) is measured; so is the slide show once crops are live (same site), so its phone page
    // shows whole instead of cut at the frame's foot.
    if (!b || !b.getAttribute || !(f.hasAttribute("srcdoc") || (crops() && b.getAttribute("data-pv") === "story"))) { fitPreviews(); return; }
    try {
      var dd = f.contentDocument, hh = dd && Math.max(dd.documentElement.scrollHeight, dd.body ? dd.body.scrollHeight : 0);
      if (hh > 40) b.setAttribute("data-h", String(hh));
    } catch (e) { /* the frame stays at its starting height */ }
    fitPreviews();
  }
  function widthBar() {
    return '<div class="cst-bar" role="group" aria-label="Screen width">' + WIDTHS.map(function (x) {
      return '<button type="button" class="cst-w" data-pvw="' + x[0] + '" aria-pressed="' + (state.pvWidth === x[0]) + '">' + esc(x[1]) + "</button>";
    }).join("") + "</div>";
  }
  // The MAP website card (UI spec v8 item 8): the live card's narrow pre-v6 size, 315 by 208 with a 104px photo band,
  // no units chip; the units read in plain words before the path (item 11). The photo takes the MAP website surface's
  // framing (frame.s.web over the Hero header's): zoom from the focal point and a nudge, over a blurred copy of itself,
  // so the student sits in the band instead of small in a corner.
  function webCard(d) {
    var w = cardOf(d), p = previewStory() || {}, f = surfPub(p.frame, "web") || {}, ph = p.photo ? absPhoto(p.photo) : "";
    var x = f.x == null ? 50 : f.x, y = f.y == null ? 35 : f.y, z = (f.z || 100) / 100, sx = f.sx || 0, sy = f.sy || 0;
    var st = "object-position:" + x + "% " + y + "%;transform:scale(" + z + ");transform-origin:" + x + "% " + y + "%;" + (sx || sy ? "translate:" + sx + "% " + sy + "%;" : "") + (f.fit ? "object-fit:contain;" : "");
    var path = w.path, u = d.units ? d.units + " units" : "";
    // Its own crop, once drawn, fills the band (library/story_hero.js cropLayer, the focus point holding the face when
    // the panel narrows the card); without one, today's framing.
    var wc = savedCrop(d, "website_card"), SH = window.CPL_STORY_HERO, inner = "";
    if (ph && wc && SH && SH.cropLayer) { SH.cropCss(document); inner = SH.cropLayer(esc(ph), wc, focusFr(d), CROP_VIEWS.website_card, "", ""); }
    else if (ph) inner = '<img class="cst-mapback" src="' + esc(ph) + '" alt="" aria-hidden="true"><img class="cst-mapimg" src="' + esc(ph) + '" alt="" style="' + esc(st) + '">';
    return '<div class="cst-mapcard" role="img" aria-label="' + esc("The MAP website card for " + (w.name || "this story")) + '">' +
      '<div class="cst-mapph">' + inner + "</div>" +
      '<div class="cst-mapbody"><p class="cst-mapnm">' + esc(w.name) + "</p>" +
      ((u || path) ? '<p class="cst-mappath">' + esc(u ? u + (path ? " in " + path : "") : path) + "</p>" : "") +
      (w.quote ? '<p class="cst-mapq">\u201C' + esc(w.quote) + "\u201D</p>" : "") +
      '<p class="cst-mapcol">' + esc(w.college) + "</p></div></div>";
  }
  // Open live view (UI spec v8 item 13): each preview links to the page it previews, in a new tab, so nobody leaves
  // the manager to check the real page. The Hero header links the public CPL Library and the other hero views.
  var LIVE = {
    hero: [["library/", "Open live view"], ["library/adopt/", "Credential Catalog"], ["funding-model/", "Funding page"], ["#library", "Team Library"]],
    story: [["library/my-cpl-story/", "Open live view"]],
    fact: [["fact-sheet/", "Open live view"]],
    web: [["https://map.rccd.edu/cplstories", "Open live view"]]
  };
  function liveLinks(kind) {
    var l = LIVE[kind] || [];
    return '<p class="cst-live">' + l.map(function (x, n) {
      var internal = x[0].charAt(0) === "#";
      return (n === 1 ? '<span class="cst-dim">Also: </span>' : "") + '<a href="' + esc(x[0]) + '"' + (internal ? "" : ' target="_blank" rel="noopener"') + ">" + esc(x[1]) +
        (n === 0 ? ' <span aria-hidden="true">\u2197</span>' : "") + (internal ? "" : '<span class="cst-vh"> (opens in a new tab)</span>') + "</a>";
    }).join(" ") + "</p>";
  }
  function previewHtml(d) {
    var phone = state.pvWidth === "phone", p = previewStory() || {};
    loadPublished();
    switch (state.preview) {
      case "story":
        // The slide show's preview in the shorter frame (v8 item 6): the page fills its window, so a 1440 by 533 frame
        // (2.7 to 1) draws it that shape without changing the page.
        // With the crops column live, the slide at its true proportions (16 by 9), measured and scaled whole, so nothing
        // is clipped and the signature shows where it lands (decision 5); before it, the older 2.7 to 1 frame.
        return liveLinks("story") + widthBar() + framed("story", phone ? 390 : SLIDE_W, phone ? 844 : (crops() ? SLIDE_H : 533), "The story slide show with " + (p.name || "this story"),
          'src="' + STORY_DIR + "index.html?preview=1&amp;still=1" + '"');
      case "fact":
        return liveLinks("fact") + framed("fact", phone ? 390 : 1000, 460, "The Fact Sheet card for " + (p.name || "this story"), 'srcdoc="' + esc(factDoc(d)) + '"');
      case "web": return liveLinks("web") + webCard(d);
      default:
        return liveLinks("hero") + widthBar() + framed("hero", phone ? 390 : 1440, phone ? 760 : 500, "The Hero header with " + (p.name || "this story"), 'srcdoc="' + esc(heroDoc(p)) + '"');
    }
  }
  // Typing refreshes a framed view once the typing stops, so the frame is not reloaded on every key.
  var pvTimer = null;
  function refreshPreview(later) {
    if (pvTimer) { window.clearTimeout(pvTimer); pvTimer = null; }
    var go = function () { var el = document.getElementById("cst-prev"); if (el && state.draft) { el.innerHTML = previewHtml(state.draft); fitPreviews(); } };
    if (later && (state.preview === "hero" || state.preview === "story" || state.preview === "fact")) pvTimer = window.setTimeout(go, 400);
    else go();
  }
  function mailText(d) {
    var first = String(d.display_name || "").split(/\s+/)[0] || "there";
    return { subject: "May we share your CPL story?",
      body: "Dear " + first + ",\n\nThe California Community Colleges Chancellor's Office shares students' Credit for Prior Learning stories so that other students learn what their experience can earn. We would like to include yours.\n\nThis is how your story would read:\n\n" +
        d.display_name + " · " + caption(d) + "\n\n" + (d.story || d.short_story || "") +
        "\n\nIf you agree, reply to say which of these we may use: your name as shown, your photo, your story and words, and a video or audio recording. You may withdraw at any time.\n\nThank you,\nThe CPL Initiative team" };
  }
  // The Stories sync's one line: in the panel while a story is open, else above the list.
  // Organization and Audience in the story panel (F and G): shown once the table has the columns (the migration).
  function filingHtml(d) {
    if (!state.has.organization && !state.has.audiences) return "";
    var h = '<h4 class="cst-sec">Organization and audience</h4>';
    if (state.has.organization) {
      var cur = orgOf(d), opts = ORGS.indexOf(cur) >= 0 ? ORGS : ORGS.concat([cur]);
      h += select("Organization", "organization", cur, opts);
    }
    if (state.has.audiences) {
      var on = d.audiences || [];
      h += '<fieldset class="cst-f cst-auds"><legend>Audience (tick every one that fits)</legend><div class="cst-audgrid">' +
        state.audiences.map(function (a, i) {
          return '<label class="cst-chk"><input type="checkbox" id="cst-aud-' + i + '" data-aud="' + esc(a.slug) + '"' + (on.indexOf(a.slug) >= 0 ? " checked" : "") + "> " + esc(a.label) + "</label>";
        }).join("") + "</div>" +
        '<label class="cst-f" for="cst-aud-new"><span>Add audience</span><input type="text" id="cst-aud-new" maxlength="80" value="' + esc(state.audNew) + '" aria-describedby="cst-aud-new-h"></label>' +
        '<span class="cst-hint" id="cst-aud-new-h">A new audience joins the list for every story and the Cards gallery, and this story is tagged with it.</span>' +
        '<div class="cst-acts"><button type="button" class="cst-w" data-act="audadd">Add audience</button></div></fieldset>';
    }
    return h;
  }
  function syncLine() {
    return state.syncSaid ? '<p class="cst-msg" id="cst-sync-said" role="status">' + esc(state.syncSaid) + "</p>" : "";
  }
  function panelHtml() {
    var d = state.draft;
    if (!d) return "";
    var fr = frameView(d, frameTarget()), rel = relOf(d), w = webOf(d), src = photoSrc(d);
    var dirty = JSON.stringify(d) !== JSON.stringify(state.saved || blank());
    var h = '<aside class="cst-panel" id="cst-panel" aria-label="Edit story"><span class="cst-pgrip" id="cst-grip" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize the story panel"' +
      ' aria-valuemin="' + PANEL_MIN + '" aria-valuenow="' + (state.panelW || 480) + '"></span><div class="cst-pin" id="cst-pin">' +
      '<div class="cst-ptop"><h3 id="cst-ptitle" tabindex="-1">' + esc(d.display_name || "New story") + "</h3><span>" +
      (dirty ? '<button type="button" class="cst-w" data-act="undo">Undo edits</button> ' : "") +
      '<button type="button" class="cst-w" data-act="close">Close</button></span>' + actsHtml("top") +
      '<p class="cst-hint cst-sync">' + (state.isNew ? "Save once to start; after that, edits save themselves." : "Edits save themselves as you type.") +
      " Publish, Hide and edits to a story already public reach the public pages at the next Stories sync.</p></div>";
    if (state.msg) h += '<p class="cst-msg' + (state.msgErr ? " err" : "") + '" role="status">' + esc(state.msg) + "</p>";
    h += syncLine();
    h += '<p class="cst-hint">Permission: ' + esc(consentWord(d.consent)) + (d.updated_at ? ". Last saved " + esc(stamp(d.updated_at)) : ". Not saved yet") + ".</p>";

    h += '<h4 class="cst-sec">Status</h4>' + select("Status", "status", d.status, STATUSES) + field("Why it has this status", "status_why", d.status_why);
    h += '<div class="cst-f"><span id="cst-rate-l">Feature rating: ' + (d.rating ? d.rating + " of 5" : "not rated") + " (5 is featured most; team only, never shown publicly)</span>" +
      '<div class="cst-rate" role="group" aria-labelledby="cst-rate-l">' + [1, 2, 3, 4, 5].map(function (n) {
        return '<button type="button" data-rate="' + n + '" aria-pressed="' + (d.rating === n) + '" aria-label="Feature rating ' + n + ' of 5">' + n + "</button>";
      }).join("") + '</div><button type="button" class="cst-w" data-rate="0">Clear the rating</button></div>';

    h += filingHtml(d);
    h += '<h4 class="cst-sec">Student</h4>' + heldField("Full name (kept in the record, never shown)", "cst-held-legal") +
      field("Name as shown (spelled as on the MAP website first, then the story deck)", "display_name", d.display_name, { hint: "First name and last initial, as published (Matthew M.)." }) +
      (state.isNew ? field("Story key (lower-case, used in the link)", "story_key", d.story_key) : "") +
      field("College", "college", d.college) + field("Transfer institution", "transfer", d.transfer) +
      field("Training agency", "agency", d.agency) + field("Credential issuer", "issuer", d.issuer) +
      '<label class="cst-chk"><input type="checkbox" data-f="include_credential"' + (d.include_credential ? " checked" : "") + "> Mention the agency and issuer in the long and short stories</label>" +
      field("From → to", "path", d.path) +
      '<div style="display:grid;grid-template-columns:minmax(0,90px) minmax(0,1fr);gap:10px">' + field("Units", "units", d.units) + field("Units note", "units_note", d.units_note) + "</div>" +
      field("Units label (when there is no number)", "units_label", d.units_label);
    h += '<div class="cst-f"><span>Needs a look</span>' + (d.look || []).map(function (n, i) {
      return '<p class="cst-look">' + esc(n) + ' <button type="button" class="cst-w" data-unlook="' + i + '">Resolve</button></p>';
    }).join("") + '<label class="cst-f" for="cst-look-new"><span>Add a note</span><input type="text" id="cst-look-new" value="' + esc(state.lookNew) + '"></label>' +
      '<button type="button" class="cst-w" data-act="look">Add the note</button>' + err("look") + "</div>";

    h += '<h4 class="cst-sec">Story</h4>' + field("Headline (slide show and cards)", "headline", d.headline) +
      field("Short story (the hero's mini story)", "short_story", d.short_story, { area: true, rows: 64 }) +
      field("Student's own words (optional)", "quote", d.quote) +
      field("Full story (up to 250 words; the long story is condensed from it)", "full_story", d.full_story, { area: true, rows: 200,
        hint: words(d.full_story) + " of 250 words" + (words(d.full_story) > 250 ? ". Over the limit: trim it before generating." : ".") }) +
      '<button type="button" class="cst-w" data-act="generate">Generate the long story</button>' +
      field("Long story (story page and long-form slide)", "story", d.story, { area: true,
        hint: String(d.story || "").length + " characters. The slide fits about 600. A story stays as written until someone presses Generate." });

    var sharp = Math.max(0, Math.min(100, Math.round(fr.sharpen || 0)));
    var cropping = crops() && !!cropSrc(d);
    h += '<h4 class="cst-sec">Preview</h4><div class="cst-bar" role="group" aria-label="Preview as">' + PREVIEWS.map(function (p) {
      return '<button type="button" class="cst-w" data-prev="' + p[0] + '" aria-pressed="' + (state.preview === p[0]) + '">' + esc(p[1]) + "</button>";
    }).join("") + "</div>" +
      // The preview, then the photo it draws with the crop box for the open tab's view and the focus circle (S848).
      '<div class="cst-prev" id="cst-prev" aria-live="polite">' + previewHtml(d) + "</div>" +
      (cropping ? cropPaneHtml(d) : "");

    if (crops()) {
      // With a crop for each view (decision 4): the focus point stays (the lens, here or in the crop pane while a view
      // is cropped); Zoom, the nudges, the left-edge safe zone, Show the whole photo and the framing box are gone, and
      // the signature moves on the slide show preview. Each view fills its frame.
      var lsrc = cropSrc(d);
      h += '<h4 class="cst-sec">Photo</h4>' + (lsrc ? "" : placeholder(d, "", "No photo yet")) +
        '<p class="cst-hint" id="cst-frame-pub">Crop the photo and set its focus point under the preview above, one view at a time. The focus point keeps the face in view when a page is wider or narrower than its crop; the signature moves on the Story slide show preview.</p>' +
        '<div class="cst-acts"><button type="button" class="cst-w" data-act="sharpen" aria-expanded="' + !!state.sharpOpen + '" aria-controls="cst-sharp-box">Sharpen' + (sharp ? " (" + sharp + ")" : "") + "</button></div>";
    } else
    h += '<h4 class="cst-sec">Photo</h4>' +
      (src ? '<div class="cst-lensbox" id="cst-lensbox">' + picture(d, src, "", "", "").replace("<img", '<img id="cst-lens-img"') +
        '<button type="button" class="cst-lens" id="cst-lens" style="left:' + fr.dx + '%;top:' + fr.dy + '%" aria-label="' + esc(lensLabel(fr)) + '"></button></div>' : "") +
      '<div class="cst-frame' + (fr.fit || fr.sx || fr.sy ? " cst-fit" : "") + (fr.fit ? " cst-fitc" : "") + '" id="cst-frame" style="aspect-ratio:' + FRAME_ASPECT[fr.surf] + '">' +
      (src && !state.failed[src] ? '<img class="cst-frame-back" src="' + esc(src) + '" alt="" aria-hidden="true">' : "") +
      (src ? picture(d, src, "", frameStyle(fr), "").replace("<img", '<img id="cst-frame-img"') : placeholder(d, "", "No photo yet")) +
      '<span class="cst-sig" id="cst-sig" aria-hidden="true" style="left:' + fr.sigX + "%;bottom:" + fr.sigY + '%">My CPL Story</span></div>' +
      '<label class="cst-chk"><input type="checkbox" id="cst-fr-fit" data-f="frame.fit"' + (fr.fit ? " checked" : "") + "> Show the whole photo</label>" +
      '<p class="cst-hint">Nothing is cut off; the space around the photo shows a soft blurred copy of it. Zoom then crops in from the whole photo.</p>' +
      // The lens sets the position (Sam, 2026-12-18, A6: the lens replaces Left to right and both Top to bottom); Zoom stays
      // in sight, and the nudges and the safe zone sit behind More framing for a face at the photo's very edge.
      range("Zoom (crop)", "zoom", fr.zoom, 100, ZOOM_MAX) +
      '<div class="cst-acts"><button type="button" class="cst-w" data-act="moreframe" aria-expanded="' + !!state.moreFrame + '" aria-controls="cst-more-frame">More framing' + (fr.sx || fr.sy ? " (nudged)" : "") + '</button></div>' +
      (state.moreFrame ? '<div id="cst-more-frame">' +
        range("Nudge right (left is negative)", "sx", fr.sx || 0, NUDGE.sx[0], NUDGE.sx[1]) + range("Nudge down (up is negative)", "sy", fr.sy || 0, NUDGE.sy[0], NUDGE.sy[1]) +
        '<div class="cst-acts"><button type="button" class="cst-w" data-act="safezone">Left-edge safe zone: move the photo ' + SAFE_SX + '% right</button>' +
        '<button type="button" class="cst-w" data-act="nudgereset">Clear the nudge</button></div>' +
        '<p class="cst-hint">A nudge moves the photo inside its box over a soft blurred copy of it. Use the safe zone when the student sits against the photo’s left edge, so the curve does not cut off a head or an ear; pair Zoom with a negative nudge down to raise a face that sits at the bottom edge.</p>' + '</div>' : "") +
      '<p class="cst-hint" id="cst-frame-pub">' + esc(framePubNote(fr)) + "</p>" +
      range("Signature from the left", "sigX", fr.sigX, 0, 56) + range("Signature from the bottom", "sigY", fr.sigY, 0, 85) +
      '<div class="cst-acts"><button type="button" class="cst-w" data-act="sigreset">Put the signature back in the corner</button>' +
      '<button type="button" class="cst-w" data-act="sharpen" aria-expanded="' + !!state.sharpOpen + '" aria-controls="cst-sharp-box">Sharpen' + (sharp ? " (" + sharp + ")" : "") + "</button></div>";
    if (state.sharpOpen) {
      h += '<div id="cst-sharp-box"><label class="cst-f" for="cst-fr-sharpen"><span>Sharpen: <span data-live="frame.sharpen">' + sharp + "</span> of 100</span>" +
        '<input type="range" id="cst-fr-sharpen" data-f="frame.sharpen" min="0" max="100" step="1" value="' + sharp + '"></label>' +
        '<p class="cst-hint">Sharpening is drawn over the picture wherever the story shows. The stored photo never changes; 0 turns it off.</p></div>';
    }
    if (d.original_path) {
      h += '<p class="cst-hint">Original kept as uploaded: ' + esc(d.original_path) + ". " +
        (d.photo_path !== d.original_path ? '<button type="button" class="cst-w" data-act="original">Go back to the original</button>' : "Framing never changes it.") + "</p>";
    }
    // Additional photos (Sam, 2026-12-13): every picture on file for the story, the deck's included.
    if (state.has.photos) {
      var more = photosOf(d);
      h += '<h4 class="cst-sec" id="cst-more-h">Additional photos (' + more.length + ")</h4>";
      if (!more.length) h += '<p class="cst-hint">None yet. Choose or drop several pictures here, or add them from the deck.</p>';
      else {
        h += '<ul class="cst-strip" aria-labelledby="cst-more-h">' + more.map(function (p, i) {
          var u = state.photos[p.path] || (fetchPhoto(p.path), ""), cur = p.path === d.photo_path;
          return "<li" + (cur ? ' aria-current="true"' : "") + ">" + picture(d, u, "", "", "Additional photo " + (i + 1)) +
            '<span class="cst-dim">' + esc(p.source || "Uploaded") + "</span><br>" +
            (cur ? '<span class="cst-dim">The story’s photo now</span>' : '<button type="button" class="cst-w" data-usephoto="' + i + '">Use as the story’s photo</button>') +
            '<br><button type="button" class="cst-w" data-rmphoto="' + i + '">Remove from this story</button></li>';
        }).join("") + "</ul><p class=\"cst-hint\">Remove takes a picture off this story only; the stored file stays.</p>";
      }
    } else {
      h += '<p class="cst-hint">Additional photos open once the database update for them is applied.</p>';
    }
    h += '<label class="cst-f" for="cst-file"><span>Upload photos (PNG, JPEG, WebP or GIF; choose several to add them all)</span><input type="file" id="cst-file" multiple accept="image/png,image/jpeg,image/webp,image/gif"></label>';
    if (state.pending) {
      h += '<div class="cst-box"><strong>Use this new photo?</strong><p class="cst-hint">' + esc(state.pending.name) + '</p>' +
        (state.pending.url ? '<img src="' + esc(state.pending.url) + '" alt="The new photo" style="width:100%;aspect-ratio:5/3;object-fit:cover;border-radius:6px">' : "") +
        '<p class="cst-hint">Using it keeps the original, resets the framing, and saves with the story.</p><div class="cst-acts"><button type="button" class="cst-w" data-act="usephoto">Use the new photo</button>' +
        '<button type="button" class="cst-w" data-act="droppending">Keep the current one</button></div></div>';
    }
    h += field("Picture already on the MAP website (https address, shown when there is no upload)", "photo_url", d.photo_url, { type: "url" });
    h += '<h4 class="cst-sec">Closing panel</h4><label class="cst-chk"><input type="checkbox" id="cst-f-web-closing" data-f="web.closing"' +
      ((d.web || {}).closing ? " checked" : "") + "> Show this story’s photo in the closing panel (Your CPL story starts here)</label>" +
      '<p class="cst-hint">The story pages show one face there: the first published story checked here, in slide order. Check one story and clear the one before it.</p>';
    h += '<h4 class="cst-sec">College logo</h4>';
    if (state.has.show_logo) {
      var lg = logoSrc(d.college);
      h += '<label class="cst-chk"><input type="checkbox" id="cst-f-show_logo" data-f="show_logo"' + (d.show_logo ? " checked" : "") + "> Show the college logo below the story</label>";
      if (!d.college) h += '<p class="cst-hint">Give the story its college first.</p>';
      else if (lg) h += '<p class="cst-hint">' + esc(d.college) + '’s logo is on file.</p><img class="cst-logo" src="' + esc(lg) + '" alt="' + esc(d.college + " logo") + '" style="max-height:64px;max-width:220px">';
      else if (lg === "") h += '<p class="cst-hint" role="status">Looking for ' + esc(d.college) + "’s logo…</p>";
      else {
        h += '<p class="cst-hint" id="cst-nologo">No logo for this college yet.</p>' +
          '<button type="button" class="cst-w" data-act="logo" aria-describedby="cst-nologo">Add this college’s logo</button>' +
          '<input type="file" id="cst-logo-file" hidden accept="image/png,image/jpeg,image/webp">' +
          '<p class="cst-hint">PNG, JPEG or WebP, filed once for every story from ' + esc(d.college) + " as " + esc("stories/logos/" + logoSlug(d.college)) + ".</p>";
      }
    } else {
      h += '<p class="cst-hint">The logo choice opens once the database update for it is applied.</p>';
    }

    h += '<h4 class="cst-sec">Permission and media release</h4>' + select("Student agreed we may share the story", "consent", d.consent, CONSENTS) +
      field("Date", "consent_date", d.consent_date, { type: "date" }) + heldField("Student's email", "cst-held-email", "email") +
      '<fieldset class="cst-f" style="border:0;padding:0;margin:10px 0 0"><legend style="font-size:.8rem;font-weight:600;color:var(--text-muted)">The signed release allows</legend>' +
      RELS.map(function (x) { return '<label class="cst-chk"><input type="checkbox" data-f="release.' + x[0] + '"' + (rel[x[0]] ? " checked" : "") + "> " + esc(x[1]) + "</label>"; }).join("") + "</fieldset>" +
      select("How it was signed", "release_how", d.release_how || "", RELHOW) +
      heldField("Signed copy of the release form", "cst-held-release", "file") +
      '<div class="cst-acts"><button type="button" class="cst-w" data-act="mail" aria-expanded="' + state.mail + '">Draft the permission email</button></div>';
    if (state.mail) {
      var m = mailText(d);
      h += '<div class="cst-box" role="region" aria-label="Permission email draft"><p class="cst-hint">COBI drafts the email; a person sends it from their own mailbox and types the address there. Nothing here keeps the address.</p>' +
        "<p><strong>Subject:</strong> " + esc(m.subject) + '</p><div class="cst-mail" id="cst-mail">' + esc(m.body) + "</div>" +
        '<div class="cst-acts"><button type="button" class="cst-w" data-act="copymail">Copy the email</button><button type="button" class="cst-w" data-act="asked">Mark as asked</button>' +
        (state.copied ? '<span role="status">' + esc(state.copied) + "</span>" : "") + "</div></div>";
    }

    // Story details (UI spec v8 item 9): what the Sources and history view said, at the panel's foot.
    h += '<h4 class="cst-sec">Story details</h4><dl class="cst-dl" id="cst-details"><dt>Status</dt><dd>' + esc(d.status) + ": " + esc(d.status_why || "no reason given") +
      "</dd><dt>Permission</dt><dd>Permission: " + esc(consentWord(d.consent)) + (d.consent_date ? ", " + esc(d.consent_date) : "") + "</dd><dt>Last saved</dt><dd>" +
      esc(stamp(d.updated_at) || "not saved yet") + (d.updated_by ? " by " + esc(d.updated_by) : "") + ". Each save files the record as it was in the story’s history table.</dd></dl>";

    h += actsHtml("bottom") + '<p class="cst-hint">Hide keeps the story and takes it off every view; nothing here deletes a story.</p></div></aside>';
    return h;
  }
  // Save, Publish and Hide, at the top of the panel (in its frozen top row) and again at the foot (Sam, 2026-12-14: "the
  // save should be a normal button and we need another save button on top--though it should really auto save on
  // entry"). Save is the one filled button; a saved story also saves itself as it is edited (autosave below).
  // S848 (Sam, 2026-12-21: "the Save button and Publish button should both acknowledge when they are successfully
  // done"): the words of the last pressed button's result sit beside the buttons, top and foot; the top one is read out.
  function actsHtml(where) {
    var dis = state.busy ? " disabled" : "", a = state.ack;
    var ack = a ? '<span class="cst-ack' + (a.err ? " err" : "") + '"' + (where === "top" ? ' role="status"' : ' aria-hidden="true"') +
      ' data-ack="' + where + '">' + esc(a.text) + "</span>" : (where === "top" ? '<span class="cst-ack" role="status" data-ack="top"></span>' : "");
    return '<div class="cst-acts" data-acts="' + where + '"><button type="button" class="cst-go" data-act="save"' + dis + ">Save</button>" +
      '<button type="button" class="cst-w" data-act="publish"' + dis + ">Publish to every view</button>" +
      (state.isNew ? "" : '<button type="button" class="cst-w" data-act="hide"' + dis + ">Hide</button>") + ack + "</div>";
  }

  function render() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    ensureCss();
    root.style.cssText = "";
    var ae = document.activeElement, focusId = ae && root.contains(ae) ? ae.id : null, caret = null;
    try { if (focusId && (ae.type === "search" || ae.type === "text")) caret = [ae.selectionStart, ae.selectionEnd]; } catch (e) { caret = null; }
    var pin = document.getElementById("cst-pin"), scroll = pin ? pin.scrollTop : 0;
    if (!unlocked()) {
      state.sel = null; state.draft = null;
      root.innerHTML = headHtml(null);
      if (window.CPL_TEAM_PHRASE && typeof window.CPL_TEAM_PHRASE.lockedBanner === "function") {
        root.appendChild(window.CPL_TEAM_PHRASE.lockedBanner({ what: "My CPL Stories", onUnlocked: load }));
      } else {
        root.insertAdjacentHTML("beforeend", '<p class="cst-msg">My CPL Stories opens with the team phrase or a reviewer sign-in. Unlock at the top right of the page (Account on a phone).</p>');
      }
      layout(root);
      return;
    }
    if (state.missing) { root.innerHTML = headHtml(null) + '<p class="cst-msg" role="status">The stories table is not set up yet.</p>'; layout(root); return; }
    if (state.error) { root.innerHTML = headHtml(null) + '<p class="cst-msg err" role="alert">' + esc(state.error) + "</p>"; layout(root); return; }
    if (!state.rows) { root.innerHTML = headHtml(null) + '<p class="cst-msg">Loading the stories…</p>'; layout(root); return; }
    var rows = state.rows, list = shown(rows);
    root.innerHTML = '<div class="cst-main">' + headHtml(rows) + toolbar(rows) +
      (state.msg && !state.draft ? '<p class="cst-msg' + (state.msgErr ? " err" : "") + '" role="status">' + esc(state.msg) + "</p>" : "") +
      (state.draft ? "" : syncLine()) +
      (state.view === "order" ? orderHtml(rows) : state.view === "cards" ? audBarHtml(rows) + cardsHtml(list) : listHtml(list)) + "</div>" + panelHtml();
    layout(root);
    fitPreviews();
    var p2 = document.getElementById("cst-pin");
    if (p2) p2.scrollTop = scroll;
    if (focusId) {
      var again = document.getElementById(focusId);
      if (again && again.focus) { again.focus(); if (caret && again.setSelectionRange) try { again.setSelectionRange(caret[0], caret[1]); } catch (e) { /* not a text box */ } }
    }
  }

  // ── the sidebar beside the view (Sam, 2026-11-23): the view gives up the panel's width, a resize stops
  //    where VIEW_MIN of the view is left, below 900px it covers the view, its top row with Close stays frozen ─────
  function headerBottom() {
    var h = document.querySelector("body > .header") || document.querySelector(".header");
    var b = h && h.getBoundingClientRect ? h.getBoundingClientRect().bottom : 0;
    return b > 0 ? Math.round(b) : 0;
  }
  function panelMax() {
    var vw = window.innerWidth || 1280, root = document.getElementById(ROOT_ID);
    if (vw < 900) return Math.max(PANEL_MIN, vw - 24);
    var left = root && root.getBoundingClientRect ? Math.max(0, Math.round(root.getBoundingClientRect().left)) : 0;
    return Math.max(PANEL_MIN, vw - left - VIEW_MIN);
  }
  function savedWidth() {
    if (state.panelW) return state.panelW;
    try { state.panelW = parseInt(window.localStorage.getItem(WIDTH_KEY), 10) || null; } catch (e) { state.panelW = null; }
    return state.panelW;
  }
  function layout(root) {
    var panel = document.getElementById("cst-panel");
    if (!panel) { root.classList.remove("cst-beside"); root.style.removeProperty("--cst-panel-w"); return; }
    var w = Math.min(savedWidth() || 480, panelMax());
    if ((window.innerWidth || 1280) >= 900) panel.style.width = w + "px";
    panel.style.top = headerBottom() + "px";
    root.classList.add("cst-beside");
    root.style.setProperty("--cst-panel-w", w + "px");
    var g = document.getElementById("cst-grip");
    if (g) { g.setAttribute("aria-valuemax", String(panelMax())); g.setAttribute("aria-valuenow", String(w)); }
  }
  function setWidth(w) {
    w = Math.max(PANEL_MIN, Math.min(panelMax(), Math.round(w)));
    state.panelW = w;
    try { window.localStorage.setItem(WIDTH_KEY, String(w)); } catch (e) { /* a width is no filter; storage may be blocked */ }
    var root = document.getElementById(ROOT_ID);
    if (root) layout(root);
  }

  // ── actions ──────────────────────────────────────────────────────────────────────────────────────────────────────
  function openStory(key, fromAddress, keepFocus) {
    var r = byKey(key);
    if (!r) return;
    if (state.sel === key && state.draft) return;
    state.sel = key; state.saved = r; state.draft = copy(r); state.isNew = false; state.errs = {}; state.msg = ""; state.ack = null; state.syncSaid = "";
    state.mail = false; state.pending = null; state.copied = ""; state.lookNew = "";
    if (!fromAddress) writeAddress();
    render();
    var t = document.getElementById("cst-ptitle"); if (t && t.focus && !fromAddress && !keepFocus) t.focus();
  }
  // The search box: Enter opens the first match; a search down to one story opens it beside the list.
  function onFind(enter) {
    var list = state.rows ? shown(state.rows) : [];
    if (!fold(state.q)) return;
    if (enter && list.length) openStory(list[0].story_key, false, false);
    else if (list.length === 1) openStory(list[0].story_key, false, true);
  }
  function startNew() {
    state.sel = "__new"; state.saved = null; state.draft = blank(); state.isNew = true; state.errs = {}; state.msg = ""; state.ack = null; state.syncSaid = "";
    state.addOpen = false; state.mail = false; state.pending = null;
    render();
    var t = document.getElementById("cst-f-display_name"); if (t && t.focus) t.focus();
  }
  function closePanel() {
    var key = state.sel;
    state.sel = null; state.draft = null; state.saved = null; state.isNew = false; state.errs = {}; state.msg = ""; state.ack = null; state.pending = null; state.mail = false;
    writeAddress(); render();
    // A save since the last ask asks for the sync now, so closing the panel does not wait out the minute.
    syncIfOwed();
    var b = key && document.querySelector('[data-open="' + String(key).replace(/"/g, "") + '"]'); if (b && b.focus) b.focus();
  }
  function setPath(d, f, v) {
    var parts = f.split(".");
    if (parts.length === 2) {
      var o = d[parts[0]] && typeof d[parts[0]] === "object" ? copy(d[parts[0]]) : {};
      o[parts[1]] = v; d[parts[0]] = o;
    } else d[f] = v;
  }
  function onField(el, live) {
    var d = state.draft, f = el.getAttribute("data-f");
    if (!d || !f) return;
    var v = el.type === "checkbox" ? !!el.checked : el.type === "range" ? parseInt(el.value, 10) : el.value;
    if (f.indexOf("release.") === 0) { var rel = relOf(d); rel[f.slice(8)] = v; d.release = rel; }
    else if (f.indexOf("frame.") === 0) setFrame(d, f.slice(6), v);
    else setPath(d, f, v);
    if (f === "display_name" && state.isNew) {
      var auto = slugFor(v);
      if (!d._keyTyped) { d.story_key = auto; var k = document.getElementById("cst-f-story_key"); if (k) k.value = auto; }
    }
    if (f === "story_key") d._keyTyped = true;
    if (f === "consent" && v === "Given" && !d.consent_date) d.consent_date = today();
    autosaveSoon(live && el.type !== "range" ? AUTOSAVE_MS : 300);
    if (live) { refreshLive(f); return; }
    render();
  }
  function refreshLive(f) {
    var d = state.draft;
    if (f.indexOf("frame.") === 0) {
      var fr = frameView(d, frameTarget()), img = document.getElementById("cst-frame-img"), sig = document.getElementById("cst-sig"), lab = document.querySelector('[data-live="' + f + '"]');
      if (img) img.setAttribute("style", frameStyle(fr));
      var box = document.getElementById("cst-frame"); if (box) { box.classList.toggle("cst-fit", !!fr.fit || !!fr.sx || !!fr.sy); box.classList.toggle("cst-fitc", !!fr.fit); }
      if (sig) { sig.style.left = fr.sigX + "%"; sig.style.bottom = fr.sigY + "%"; }
      if (lab && f !== "frame.fit") lab.textContent = Math.round(fr[f.slice(6)]) + (f === "frame.sharpen" ? "" : "%");
      var note = document.getElementById("cst-frame-pub"); if (note) note.textContent = framePubNote(fr);
    }
    if (f === "full_story") { var h = document.querySelector('[data-live="full_story"]'); if (h) h.textContent = words(d.full_story) + " of 250 words" + (words(d.full_story) > 250 ? ". Over the limit: trim it before generating." : "."); }
    if (f === "story") { var s = document.querySelector('[data-live="story"]'); if (s) s.textContent = String(d.story || "").length + " characters. The slide fits about 600. A story stays as written until someone presses Generate."; }
    if (f === "display_name") { var t = document.getElementById("cst-ptitle"); if (t) t.textContent = d.display_name || "New story"; }
    refreshPreview(true);
  }
  function act(a, el) {
    var d = state.draft;
    switch (a) {
      case "add": state.addOpen = !state.addOpen; render(); return;
      case "refresh": refreshNow(false); return;
      case "new": startNew(); return;
      case "close": closePanel(); return;
      case "undo": state.draft = copy(state.saved || blank()); state.errs = {}; state.msg = "Edits undone."; render(); return;
      case "save": save(); return;
      case "publish": save({ status: "Published", status_why: "Published to every view on " + stamp(new Date().toISOString()) + "." }); return;
      case "hide": save({ status: "Hidden", status_why: "Hidden on " + stamp(new Date().toISOString()) + "." }); return;
      case "generate":
        if (words(d.full_story) > 250) { say("The full story is over 250 words; trim it before generating.", true); render(); return; }
        d.story = condense(d); d.status = "Draft"; d.status_why = "Long story generated from the full story on " + stamp(new Date().toISOString()) + ". Read it before publishing.";
        render(); return;
      case "sigreset": var fr = frameOf(d); fr.sigX = 5; fr.sigY = 4; d.frame = fr; render(); return;
      case "safezone": setFrame(d, "sx", SAFE_SX); autosaveSoon(300); render(); return;
      case "nudgereset": setFrame(d, "sx", 0); setFrame(d, "sy", 0); autosaveSoon(300); render(); return;
      case "original": d.photo_path = d.original_path; d.frame = copy(FRAME0); dropCrops(d); render(); return;
      case "crop": state.cropOpen = !state.cropOpen; render(); var cb = document.getElementById(state.cropOpen ? "cst-cbox" : "cst-prev"); if (!cb && !state.cropOpen) cb = document.querySelector('[data-act="crop"]'); if (cb && cb.focus) cb.focus(); return;
      case "cropreset":
        var rv = cropView();
        if (d.crops && d.crops[rv]) { var oc = copy(d.crops); delete oc[rv]; d.crops = oc; autosaveSoon(300); }
        render(); var cb2 = document.getElementById("cst-cbox"); if (cb2 && cb2.focus) cb2.focus(); return;
      case "usephoto": usePending(); return;
      case "moreframe": state.moreFrame = !state.moreFrame; render(); return;
      case "sharpen": state.sharpOpen = !state.sharpOpen; render(); var sl = document.getElementById("cst-fr-sharpen"); if (sl && state.sharpOpen) sl.focus(); return;
      case "logo": var lf = document.getElementById("cst-logo-file"); if (lf) lf.click(); return;
      case "deck": if (state.deck) { state.deck = null; render(); return; } state.deck = {}; render(); return;
      case "deckpick": var df = document.getElementById("cst-deck-file"); if (df) df.click(); return;
      case "deckclose": state.deck = null; render(); return;
      case "deckupload": deckUpload(); return;
      case "droppending": state.pending = null; render(); return;
      case "look":
        var inp = document.getElementById("cst-look-new"), n = String(inp ? inp.value : "").trim();
        if (!n) return;
        if (EMAIL_RE.test(n)) { state.errs.look = EMAIL_WORDS; render(); return; }
        d.look = (d.look || []).concat([n.slice(0, 300)]); state.lookNew = ""; delete state.errs.look; render(); return;
      case "mail": state.mail = !state.mail; state.copied = ""; render(); return;
      case "copymail":
        var m = mailText(d), text = "Subject: " + m.subject + "\n\n" + m.body;
        try { if (window.navigator.clipboard) window.navigator.clipboard.writeText(text); } catch (e) { /* the text stays on screen */ }
        state.copied = "Copied. Paste it into your email."; render(); return;
      case "ordersave": saveOrder(); return;
      case "audadd": addAudience(); return;
      case "orderundo": state.order = null; say(""); render(); return;
      case "asked":
        d.consent = "Asked"; d.consent_date = today(); d.status = "Waiting on permission";
        d.status_why = "Asked the student for permission on " + stamp(new Date().toISOString()) + ".";
        save(); return;
    }
  }

  var wired = false;
  function wire(root) {
    if (wired) return;
    wired = true;
    root.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!t || !root.contains(t) || t.disabled) return;
      if (t.hasAttribute("data-filter")) { state.filter = t.getAttribute("data-filter"); render(); return; }
      if (t.hasAttribute("data-sort")) {
        var key = t.getAttribute("data-sort"), cur = state.sort;
        // Three presses a column (Sam, 2026-12-16): high to low, low to high, then no sort (the list's own order).
        state.sort = !cur || cur.key !== key ? { key: key, dir: "desc" } : (cur.dir === "desc" ? { key: key, dir: "asc" } : null);
        render();
        var again = document.querySelector('[data-sort="' + key + '"]'); if (again && again.focus) again.focus();
        return;
      }
      if (t.hasAttribute("data-usephoto")) {
        var ph = photosOf(state.draft)[parseInt(t.getAttribute("data-usephoto"), 10)];
        if (ph) { state.draft.photo_path = ph.path; if (!state.draft.original_path) state.draft.original_path = ph.path; state.draft.frame = copy(FRAME0); dropCrops(state.draft); say("This photo is the story’s photo now. Save to keep it."); render(); }
        return;
      }
      if (t.hasAttribute("data-rmphoto")) {
        var ix = parseInt(t.getAttribute("data-rmphoto"), 10);
        state.draft.photos = photosOf(state.draft).filter(function (x, j) { return j !== ix; });
        say("Taken off this story; the stored file stays. Save to keep the change."); render();
        return;
      }
      if (t.hasAttribute("data-view")) { state.view = t.getAttribute("data-view"); if (state.view === "order") loadPublished(); writeAddress(); render(); return; }
      if (t.hasAttribute("data-ord")) { moveStory(t.getAttribute("data-key"), t.getAttribute("data-ord")); return; }
      if (t.hasAttribute("data-open")) { openStory(t.getAttribute("data-open")); return; }
      if (t.hasAttribute("data-rate")) { var n = parseInt(t.getAttribute("data-rate"), 10); state.draft.rating = n || null; autosaveSoon(300); render(); return; }
      if (t.hasAttribute("data-prev")) { state.preview = t.getAttribute("data-prev"); render(); return; }
      if (t.hasAttribute("data-pvw")) { state.pvWidth = t.getAttribute("data-pvw"); render(); return; }
      if (t.hasAttribute("data-unlook")) { var i = parseInt(t.getAttribute("data-unlook"), 10); state.draft.look = (state.draft.look || []).filter(function (x, j) { return j !== i; }); render(); return; }
      if (t.hasAttribute("data-act")) act(t.getAttribute("data-act"), t);
    });
    root.addEventListener("input", function (e) {
      var el = e.target;
      if (el && el.id === "cst-look-new") { state.lookNew = el.value; return; }
      if (el && el.id === "cst-aud-new") { state.audNew = el.value; return; }
      if (el && el.id === "cst-q") { state.q = el.value; render(); onFind(false); return; }
      if (el && el.hasAttribute && el.hasAttribute("data-f") && el.type !== "checkbox" && el.tagName !== "SELECT") onField(el, true);
    });
    root.addEventListener("change", function (e) {
      var el = e.target;
      if (!el) return;
      if (el.id === "cst-file") { choosePhoto(el.files); return; }
      if (el.id === "cst-college") { state.college = el.value; render(); return; }
      if (el.id === "cst-org") { state.org = ORGS.indexOf(el.value) >= 0 ? el.value : ORG0; render(); return; }
      if (el.id === "cst-aud") { state.aud = AUD_RE.test(el.value) ? el.value : ""; writeAddress(); render(); return; }
      if (el.hasAttribute && el.hasAttribute("data-aud") && state.draft) {
        var sl = el.getAttribute("data-aud"), cur = (state.draft.audiences || []).filter(function (x) { return x !== sl; });
        state.draft.audiences = sortAud(el.checked ? cur.concat([sl]) : cur);
        autosaveSoon(300); render(); return;
      }
      if (el.id === "cst-deck-file") { openDeck(el.files && el.files[0]); return; }
      if (el.id === "cst-logo-file") { uploadLogo(el.files && el.files[0]); return; }
      if (el.hasAttribute && el.hasAttribute("data-deckpick")) {
        var ij = el.getAttribute("data-deckpick").split("|"), dk = state.deck;
        if (dk && dk.stories && dk.stories[+ij[0]]) dk.stories[+ij[0]].photos[+ij[1]].on = !!el.checked;
        render(); return;
      }
      if (el.hasAttribute && el.hasAttribute("data-f") && (el.type === "checkbox" || el.tagName === "SELECT")) onField(el, false);
    });
    // A picture that fails to load says so instead of showing a broken image (the error event does not bubble).
    // A framed view measures its page once it loads (load does not bubble, so it is caught on the way down).
    root.addEventListener("load", function (e) {
      var f = e.target;
      if (f && f.tagName === "IFRAME" && f.classList.contains("cst-pvf")) onFrameLoad(f);
      // The photo's shape (width over height) locks each crop box to its view's shape; the box waits for it.
      if (f && f.id === "cst-lens-img" && f.naturalWidth > 0 && f.naturalHeight > 0) {
        var src = f.getAttribute("src"), had = state.aspect[src];
        state.aspect[src] = f.naturalWidth / f.naturalHeight;
        if (!had && crops()) render();
      }
    }, true);
    window.addEventListener("resize", function () { fitPreviews(); });
    root.addEventListener("error", function (e) {
      var im = e.target;
      if (!im || im.tagName !== "IMG" || !im.hasAttribute("data-ph")) return;
      var src = im.getAttribute("src");
      if (src) state.failed[src] = true;
      var r = byKey(im.getAttribute("data-ph")) || state.draft || {};
      var span = document.createElement("span");
      span.innerHTML = placeholder(r, im.getAttribute("data-phcls") || "", "Photo did not load");
      if (im.parentNode) im.parentNode.replaceChild(span.firstChild, im);
    }, true);
    // Drop one or more pictures on the panel's photo: one asks first, as Upload does; several are all added.
    root.addEventListener("dragover", function (e) {
      var fr = e.target && e.target.closest ? e.target.closest("#cst-frame,#cst-lensbox") : null;
      if (!fr) return;
      e.preventDefault(); fr.classList.add("cst-drop");
    });
    root.addEventListener("dragleave", function (e) { var fr = e.target && e.target.closest ? e.target.closest("#cst-frame,#cst-lensbox") : null; if (fr) fr.classList.remove("cst-drop"); });
    root.addEventListener("drop", function (e) {
      var fr = e.target && e.target.closest ? e.target.closest("#cst-frame,#cst-lensbox") : null;
      if (!fr) return;
      e.preventDefault(); fr.classList.remove("cst-drop");
      choosePhoto(e.dataTransfer && e.dataTransfer.files);
    });
    root.addEventListener("keydown", function (e) {
      if (e.target && e.target.id === "cst-q" && e.key === "Enter") { e.preventDefault(); onFind(true); return; }
      if (e.target && e.target.id === "cst-lens" && state.draft) {
        var lf = frameOf(state.draft), st = e.shiftKey ? 10 : 2;
        var mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
        if (!mv) return;
        e.preventDefault();
        moveLens(lf.dx + mv[0], lf.dy + mv[1]);
        autosaveSoon(AUTOSAVE_MS);
        return;
      }
      if (e.target && e.target.id === "cst-cbox" && state.draft) {
        var kv = e.target.getAttribute("data-view"), ksrc = cropSrc(state.draft), kR = state.aspect[ksrc], kc = kR && shownCrop(state.draft, kv, kR);
        var dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!dir || !kc) return;
        e.preventDefault();
        // Arrows move the box; Shift with an arrow resizes it about its middle (right or down grows, left or up shrinks).
        var nc = e.shiftKey ? growCrop(kc, (dir[0] + dir[1]) * CROP_BIG / 2, kR, CROP_VIEWS[kv]) : moveCrop(kc, dir[0] * CROP_STEP, dir[1] * CROP_STEP);
        setCrop(state.draft, kv, nc); showCrop(kv, nc); autosaveSoon(AUTOSAVE_MS);
        return;
      }
      if (e.target && e.target.id === "cst-grip") {
        var now = state.panelW || 480;
        if (e.key === "ArrowLeft") setWidth(now + PANEL_STEP);
        else if (e.key === "ArrowRight") setWidth(now - PANEL_STEP);
        else if (e.key === "Home") setWidth(480);
        else return;
        e.preventDefault();
        return;
      }
      if (e.key === "Escape" && state.draft && document.getElementById("cst-panel") && document.getElementById("cst-panel").contains(e.target)) closePanel();
    });
    root.addEventListener("pointerdown", function (e) {
      var g = e.target && e.target.id === "cst-grip" ? e.target : null;
      var lb = e.target && e.target.closest ? e.target.closest("#cst-lensbox") : null;
      var cbox = e.target && e.target.closest && e.target.id !== "cst-lens" ? e.target.closest("#cst-cbox") : null;
      // The crop box (decision 2): drag inside it to move it, drag a handle to resize it; the box keeps its view's shape
      // and never leaves the photo. Pointer events cover a mouse, a pen and a finger alike.
      if (cbox && lb && state.draft) {
        e.preventDefault();
        var cv = cbox.getAttribute("data-view"), csrc = cropSrc(state.draft), cR = state.aspect[csrc], c0 = cR && shownCrop(state.draft, cv, cR);
        if (!c0) return;
        var hd = e.target.getAttribute && e.target.getAttribute("data-ch"), x0 = e.clientX, y0 = e.clientY;
        if (cbox.focus) cbox.focus();
        var cmv = function (ev) {
          var r = lb.getBoundingClientRect(), w = r.width || 1, hh = r.height || 1;
          var nc = hd ? resizeCrop(c0, hd, (ev.clientX - r.left) / w, (ev.clientY - r.top) / hh, cR, CROP_VIEWS[cv])
            : moveCrop(c0, (ev.clientX - x0) / w, (ev.clientY - y0) / hh);
          setCrop(state.draft, cv, nc); showCrop(cv, nc);
        };
        var cup = function () { document.removeEventListener("pointermove", cmv); document.removeEventListener("pointerup", cup); document.removeEventListener("pointercancel", cup); autosaveSoon(300); };
        document.addEventListener("pointermove", cmv); document.addEventListener("pointerup", cup); document.addEventListener("pointercancel", cup);
        return;
      }
      // While a view is cropped, a press on the dimmed photo outside the box does nothing; the lens still drags.
      if (lb && state.draft && lb.classList.contains("cst-cropping") && e.target && e.target.id !== "cst-lens") return;
      // The lens: grab it (or press anywhere on the photo) and drag; its center is the focal point for every surface.
      if (lb && state.draft) {
        e.preventDefault();
        var at = function (ev) {
          var r = lb.getBoundingClientRect(), w = r.width || 1, hh = r.height || 1;
          moveLens((ev.clientX - r.left) / w * 100, (ev.clientY - r.top) / hh * 100);
        };
        var lens = document.getElementById("cst-lens"); if (lens && lens.focus) lens.focus();
        at(e);
        var lmv = function (ev) { at(ev); };
        var lup = function () { document.removeEventListener("pointermove", lmv); document.removeEventListener("pointerup", lup); autosaveSoon(300); };
        document.addEventListener("pointermove", lmv); document.addEventListener("pointerup", lup);
        return;
      }
      if (g) {
        e.preventDefault();
        var sx = e.clientX, sw = state.panelW || g.parentNode.getBoundingClientRect().width || 480;
        var move = function (ev) { setWidth(sw - (ev.clientX - sx)); };
        var up = function () { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); };
        document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
        return;
      }
    });
    window.addEventListener("resize", function () { var r = document.getElementById(ROOT_ID); if (r && state.draft) layout(r); });
  }

  // Each visit starts fresh: the filter and the open story come only from the address (tabs never remember a filter).
  function visit() {
    var a = arrivalParts() || [];
    state.filter = "all"; state.addOpen = false; state.msg = ""; state.syncSaid = "";
    state.sort = null; state.college = ""; state.q = ""; state.deck = null; state.sharpOpen = false; state.moreFrame = false; state.cropOpen = false;
    state.sel = null; state.draft = null; state.saved = null; state.isNew = false; state.pending = null; state.mail = false;
    state.view = a[0] === "cards" ? "cards" : a[0] === "order" ? "order" : "list";
    // The organization opens on CPL Initiative and the gallery on every audience, unless the address names one.
    state.org = ORG0; state.audNew = "";
    state.aud = state.view === "cards" && a[1] && AUD_RE.test(a[1]) ? a[1] : "";
    state.order = null;
    if (state.view === "order") loadPublished();
    state.arriveKey = a[0] === "story" && a[1] ? a[1] : null;
  }
  // The shared hero (library/story_hero.js): the Hero header preview, the full-story popup and the framing every
  // surface reads. Loaded once, the first time the tab opens; the preview redraws when it arrives.
  var SH_SRC = "library/story_hero.js";
  function needHero() {
    if (window.CPL_STORY_HERO || document.getElementById("cst-sh-js")) return;
    var sc = document.createElement("script");
    sc.id = "cst-sh-js"; sc.src = SH_SRC; sc.async = true;
    sc.onload = function () { if (state.draft) refreshPreview(false); };
    (document.head || document.body).appendChild(sc);
  }
  function activate() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return Promise.resolve();
    needHero();
    wire(root);
    visit();
    return load();
  }
  window.addEventListener("cpl-tab-activated", function (e) {
    if (e && e.detail && e.detail.tab === TAB && wired) activate();
  });
  function reloadIfHere() {
    var cur = window.CPL_TABS && typeof window.CPL_TABS.current === "function" ? window.CPL_TABS.current() : null;
    if (cur === TAB && wired) load();
  }
  window.addEventListener("cpl-session-changed", reloadIfHere);
  window.addEventListener("cpl-team-pass-unlocked", reloadIfHere);

  window.CPL_STORIES_TAB = {
    activate: activate, render: render, load: load, _state: state,
    _payload: payload, _guard: guard, _precheck: precheck, _fullSurname: fullSurname, _refusal: refusal, _condense: condense, _address: address, _heldKeys: HELD_KEYS,
    // logoSlug names the logo files: stories/logos/<logoSlug(college)>.png (or .jpg, .webp, .svg).
    logoSlug: logoSlug, _logoSlug: logoSlug, _colleges: COLLEGES, _collegeKey: collegeKey, _readDeck: readDeck, _matchSlides: matchSlides, _imageSize: imageSize,
    _sharpFilter: sharpFilter, _initials: initials, _syncUrl: SYNC_URL, _syncMs: SYNC_MS,
    // The story view reads the record being edited from here when it is opened as the preview (?preview=1).
    previewStory: previewStory, moveSig: moveSig, _heroDoc: heroDoc,
    _cropViews: CROP_VIEWS, _resizeCrop: resizeCrop, _moveCrop: moveCrop, _growCrop: growCrop, _defaultCrop: defaultCrop, _cropView: cropView, _webCard: webCard, _factDoc: factDoc, _heroFrame: HERO_FRAME, _shownName: shownName
  };
})();
