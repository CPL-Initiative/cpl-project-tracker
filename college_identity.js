/* College & District Identity — the lookup FIRST, the lint under it.
 * ==================================================================
 * Sam, 2026-08-21: "Maybe it's time to add a new COBI tab to visually show the
 * key source lookup tables we rely upon, particularly the college/district
 * table that should list loc IDs and all variations of the names found in the
 * DB."
 *
 * ⚠ THIS FILE'S HEADER READ "a LINT SURFACE, not a lookup" UNTIL 2026-09-11,
 * AND THAT FRAMING HAD DRIFTED FROM THE ASK ABOVE — which is a lookup, in his
 * own words, and was answered by the roster table this file has always built.
 * Nobody could tell, because `authHeaders()` sent no apikey, map_colleges came
 * back 401, and the roster is drawn under `if (live)`. The lint rendered; the
 * lookup did not; the header then described what was on the screen.
 *
 * Sam re-asked for it on 2026-09-11 — "a COBI tab that shows the college and
 * district taxonomy, including CollegeIDs and all the college name variations
 * in a single tabular view" — read the tab, and ruled the order: "Yes, above
 * the findings. Better yet, show the full table and just give a link to the
 * discrepancies." So the roster leads, and the findings sit below it behind a
 * jump link. Both still render; only the order changed.
 *
 * ⭐ THE LINT'S VALUE IS STILL SHOWING WHAT IS EMPTY OR DISAGREEING, not
 * mirroring what SQL would show. `map_colleges.variants` existed from the day the column shipped
 * and was empty on all 128 rows for months; the documented Obsidian exclusions
 * were documented and never applied. Both hid the same way — nobody could SEE
 * the absence. A page that renders "0 of 128" makes that impossible.
 *
 * ── What is live and what is a snapshot, and why ──────────────────────────
 * LIVE: map_colleges. Its policy is `map_colleges_select … using (true)` for
 *       {authenticated, anon}, so any visitor's browser can read it.
 * LIVE: map_college_contacts, WHEN SIGNED IN. Its policy is
 *       `is_allowed_reviewer() OR team_pass_ok()`, which this tab's audience
 *       has. This is where the trailing-space defect lives, so reading it live
 *       matters more than any other half of the lint.
 * SNAPSHOT: everything that depends on chatbox_college_profiles. That table
 *       carries exactly ONE policy — `service_full_access` for service_role —
 *       so a browser gets nothing, ever. Sierra reads it through the Edge
 *       Function's service key. Those findings come from
 *       college_identity_data.js and the date is PRINTED.
 *
 * ⚠ AND THE TAB CHECKS ITS OWN SNAPSHOT. It re-derives the counts it can read
 * live and compares them to the generated file. A snapshot that no longer
 * matches the database is itself a finding — the only honest way to ship dated
 * data on a page whose entire job is spotting stale data.
 *
 * ⚠ A FAILED READ IS `unknown`, NEVER 0. Rendering a zero for a read that did
 * not happen is the exact failure this tab exists to catch (see the RLS-filtered
 * read that made 109 colleges look empty, docs/kb-notes/methodology-an-rls-
 * filtered-read-is-not-an-error.md).
 */
(function () {
  "use strict";

  var REST = (window.CPL_SUPABASE_URL || "https://hvuwhnbuahrtptokpqfh.supabase.co") + "/rest/v1";
  var state = { live: null, contacts: null, error: null, loading: false, expanded: {}, q: "",
    // The short-name editor (S545): the live table public.college_short_names, keyed by its canonical name.
    shorts: null, shortsError: null, shortEdit: null, shortDraft: "", shortBusy: false, shortNote: "",
    fig: null };   // the figure whose entities alone are listed: a key of HAS
  var HAS = {
    variants: function (c) { return (c.variants || []).length > 0; },
    district: function (c) { return !!c.district; }
  };

  function snap() { return window.CPL_COLLEGE_IDENTITY || null; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(n) { return (n == null || !isFinite(n)) ? "unknown" : Number(n).toLocaleString("en-US"); }

  /* Auth headers: the anon key alone reads map_colleges; the contacts read needs
   * a reviewer session or the team phrase. The contact half is OPTIONAL — the
   * tab degrades to the public half and SAYS which half it lost, rather than
   * rendering a confident, wrong zero.
   *
   * ⚠ THIS SENT NO HEADERS AT ALL UNTIL 2026-09-11, SO THE TAB'S MAIN TABLE HAD
   * NEVER RENDERED FOR ANYONE. The old body read:
   *
   *     if (window.CPL_TEAM_PHRASE && window.CPL_TEAM_PHRASE.headers) {
   *       h = window.CPL_TEAM_PHRASE.headers() || {};
   *     }
   *
   * `CPL_TEAM_PHRASE` exposes `decorateHeaders`, never `headers` — so the guard
   * was ALWAYS false, `h` stayed `{}`, and every fetch went out with no apikey.
   * PostgREST answered 401, `state.live` stayed null, and the roster is drawn
   * under `if (live)`. Sam saw a page of findings and asked where the table was
   * (2026-09-11): "This tab only shows the colleges with problems that need to
   * be fixed. The main view should be a complete table of all MAP locations."
   * It was built all along; nothing could read the rows to draw it.
   *
   * ⭐ THE BUG SHAPE IS THE LESSON: a feature-test on a method that does not
   * exist reads as "not mounted" and fails silent. tests/college_identity_auth
   * .test.js now checks every CPL_TEAM_PHRASE member this file names against
   * team_phrase.js's own api object, so the next typo fails in CI, not in a
   * browser nobody was watching.
   *
   * Session shape mirrors cr_reference.js: the magic-link JWT in sessionStorage
   * `cpl_sb`, the phrase in localStorage `cpl_team_pass`. */
  var SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";

  function isValidJwt(t) { return typeof t === "string" && t.split(".").length === 3 && t.length > 40; }
  function getSession() {
    try {
      var s = JSON.parse(sessionStorage.getItem("cpl_sb") || "null");
      if (s && isValidJwt(s.access_token)) return { access_token: s.access_token };
    } catch (e) {}
    return null;
  }
  function authHeaders() {
    var s = getSession();
    var token = (s && s.access_token) || SUPABASE_ANON;
    /* The apikey is NEVER conditional — it is what makes the public half public. */
    var h = { apikey: SUPABASE_ANON, Authorization: "Bearer " + token };
    try {
      if (window.CPL_TEAM_PHRASE && window.CPL_TEAM_PHRASE.decorateHeaders) {
        h = window.CPL_TEAM_PHRASE.decorateHeaders(h, null) || h;
      }
    } catch (e) { /* not mounted — the public half still reads */ }
    return h;
  }

  function jget(url) {
    return fetch(url, { headers: authHeaders() }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    });
  }

  /* ── The live lint ───────────────────────────────────────────────────────
   * PURE. Given the live roster and the live contact names, return the findings
   * this browser could establish for itself. Deliberately the SAME shape as the
   * snapshot's findings so one renderer draws both. */
  function liveFindings(colleges, contactNames) {
    if (!colleges || !contactNames) return null;
    var canon = {}, byVariant = {};
    colleges.forEach(function (c) { canon[c.college_name] = true; });
    /* A variant must never claim a name some college already owns — AND a
     * variant two colleges both claim must resolve to neither. The second half
     * was "first writer wins" until 2026-08-21; harmless while every variant was
     * district-qualified and unique, live the moment campus short names exist
     * (five colleges reduce to "City College"). Reporting such a name as
     * "resolves to X" would be a confident wrong answer on a LINT surface, whose
     * whole job is to be trusted about what resolves. Counted first: one pass
     * cannot know a later college is about to claim the same variant. */
    var claims = {};
    colleges.forEach(function (c) {
      (c.variants || []).forEach(function (v) {
        if (v && !canon[v]) claims[v] = (claims[v] || 0) + 1;
      });
    });
    colleges.forEach(function (c) {
      (c.variants || []).forEach(function (v) {
        if (v && !canon[v] && claims[v] === 1 && !(v in byVariant)) byVariant[v] = c.college_name;
      });
    });
    var out = [];
    contactNames.forEach(function (nm) {
      if (canon[nm]) return;
      var via = byVariant[nm];
      if (via) {
        out.push({
          name: nm, cls: nm.trim() !== nm ? "whitespace" : "spelling", resolves_to: via, live: true,
          why: nm.trim() !== nm
            ? "Stored with leading/trailing whitespace. It resolves only because "
              + "map_colleges.variants carries this exact spelling — an exact-match "
              + "join on the display name still misses it."
            : "A different spelling that variants resolves."
        });
      } else {
        out.push({ name: nm, cls: "unknown", resolves_to: null, live: true,
                   why: "In map_college_contacts and claimed by no identity in map_colleges." });
      }
    });
    return out;
  }

  // ── CSS, injected from the tab's JS so both HTMLs are covered (no Rule-4 mirror) ──
  function ensureCss() {
    if (document.getElementById("cid-css")) return;
    var css = [
      "#college-identity-root { text-align:left; }",
      ".cid-h { font-size:1.05rem; margin:0 0 4px; color:var(--text-body, #1c2433); }",
      ".cid-sub { font-size:.86rem; color:var(--text-muted, #5a6478); max-width:var(--cpl-measure,none); margin:0 0 14px; }",
      ".cid-note { font-size:.82rem; color:var(--text-muted, #5a6478); margin:8px 0; max-width:var(--cpl-measure,none); }",
      ".cid-flag { border-left:3px solid var(--crimson, #920000); padding:8px 11px; margin:10px 0; background:var(--surface-subtle, #f2f6fb); font-size:.85rem; }",
      ".cid-sec { margin:20px 0 0; }",
      ".cid-find { border:1px solid var(--border, #d8dde6); border-radius:10px; padding:10px 12px; margin:8px 0; background:var(--surface-opaque, #fff); }",
      ".cid-find .nm { font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:.84rem; word-break:break-all; }",
      ".cid-tag { display:inline-block; font-size:.7rem; font-weight:700; letter-spacing:.03em; text-transform:uppercase; border:1px solid var(--border-strong, #cdd6e3); border-radius:999px; padding:1px 8px; margin-right:6px; color:var(--text-muted, #5a6478); }",
      ".cid-tag.whitespace, .cid-tag.unknown { border-color:var(--crimson, #920000); color:var(--crimson, #920000); }",
      ".cid-tag.awaiting_map_id, .cid-tag.non_ccc { border-color:var(--cobalt, #0047AB); color:var(--cobalt, #0047AB); }",
      /* Suppressed rows. --mustard-text is the palette's documented "caution
       * TEXT grade on light surfaces" — an EXISTING token, not an invented one
       * (the first draft reached for `--amber`, which does not exist; inventing
       * a palette entry is what reference-ui-design-system forbids). Measured
       * 5.15:1 on white and 4.73:1 on the zebra row, both AA for text.
       * The chip ALWAYS carries the word "suppressed": color is never the only
       * signal, and the no-cheesy-glyphs rule means a word, not an icon. */
      ".cid-tag.suppressed { border-color:var(--mustard-text, #8B6800); color:var(--mustard-text, #8B6800); }",
      ".cid-t tr.cid-supp td { background:var(--surface-subtle, #F7F5F1); color:var(--text-muted, #5C5C55); }",
      ".cid-t tr.cid-supp td:first-child { box-shadow:inset 3px 0 0 var(--mustard-text, #8B6800); }",
      ".cid-why { font-size:.8rem; color:var(--text-muted, #5a6478); margin-top:4px; max-width:var(--cpl-measure,none); }",
      ".cid-wrap { overflow-x:auto; }",
      ".cid-t { width:100%; table-layout:fixed; border-collapse:collapse; font-size:.82rem; }",
      ".cid-t th, .cid-t td { text-align:left; padding:5px 7px; border-bottom:1px solid var(--border, #d8dde6); vertical-align:top; }",
      ".cid-t th { font-size:.74rem; text-transform:uppercase; letter-spacing:.03em; color:var(--text-muted, #5a6478); }",
      ".cid-t tbody tr:nth-child(even) { background:var(--surface-subtle, #f2f6fb); }",
      ".cid-t td.n { font-variant-numeric:tabular-nums; }",
      ".cid-var { font-size:.76rem; color:var(--text-muted, #5a6478); }",
      /* The short-name editor (S545): controls are underlined words (Sam, 2026-10-09), tokens only. */
      ".cid-w { background:none; border:0; padding:0 2px; font:inherit; font-size:.8rem; color:var(--accent-link); text-decoration:underline; text-underline-offset:2px; min-height:24px; cursor:pointer; }",
      ".cid-w:focus-visible, .cid-sin:focus-visible { outline:2px solid var(--accent-link); outline-offset:2px; }",
      ".cid-w[aria-disabled=true] { cursor:default; color:var(--text-muted); }",
      ".cid-sin { width:100%; box-sizing:border-box; padding:3px 6px; font:inherit; font-size:.82rem; border:1px solid var(--border-strong); border-radius:6px; background:var(--surface-opaque); color:var(--text-body); }",
      ".cid-short, .cid-wait { display:block; }",
      ".cid-status { font-size:.82rem; color:var(--text-body); margin:6px 0; min-height:1.2em; max-width:var(--cpl-measure,none); }",
      ".cid-search { width:100%; max-width:340px; padding:6px 10px; font-size:.85rem; border:1px solid var(--border-strong, #cdd6e3); border-radius:8px; margin:0 0 10px; }",
      /* A path in a note is one unbroken word; at 320px it ran 49px past the
       * viewport and the page scrolled sideways (S371 UI pass). */
      ".cid-flag code, .cid-note code { overflow-wrap:anywhere; }",
      /* ⚠ SIX COLUMNS DO NOT FIT A PHONE (S371 UI pass). At 390px the ID ran
       * into Kind ("119continuing education") and variants wrapped a word a
       * line. Below 560px each entity is a block of labeled lines, the
       * program_requirements.js pattern; the header row stays for a screen
       * reader, out of sight. */
      "@media (max-width:560px) {"
        + " .cid-t thead { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); }"
        + " .cid-t, .cid-t tbody, .cid-t tr { display:block; width:100%; }"
        + " .cid-t tbody tr { border-bottom:1px solid var(--border, #d8dde6); padding:4px 0; }"
        + " .cid-t tbody td { display:grid; grid-template-columns:5.5rem minmax(0,1fr); gap:8px; border:0; padding:2px 7px; }"
        + " .cid-t tbody td::before { content:attr(data-label); font-size:.74rem; text-transform:uppercase; letter-spacing:.03em; color:var(--text-muted, #5a6478); }"
        + " .cid-t tbody tr:has(+ tr > td.cid-why) { border-bottom:0; }"
        + " .cid-t tbody td.cid-why { display:block; }"
        + " .cid-t tbody td.cid-why::before { content:none; } }",
    ].join("\n");
    var el = document.createElement("style");
    el.id = "cid-css"; el.textContent = css;
    document.head.appendChild(el);
  }

  /* ⚠ THE PANE SHIPS AN INLINE text-align:center FOR ITS LOADING PLACEHOLDER,
   * and inline out-ranks the CSS this module injects — every capped paragraph
   * would render centerd inside a left-anchored box. Cleared at render.
   * (#1274; docs/kb-notes/methodology-an-inline-placeholder-style-outranks-
   * the-css-you-inject.md.) */
  function shedPlaceholder(root) {
    if (!root || !root.style) return;
    ["textAlign", "border", "padding", "background", "borderRadius", "color"].forEach(function (k) {
      try { root.style[k] = ""; } catch (e) { /* jsdom edge */ }
    });
  }

  /* An open figure (cpl-figs, the look every COBI view shares, commons_look.js): "118 of 128" filters the roster to those
   * 118 and lets go on a second press. A whole count, or none, is text. */
  function stat(n, of, label, key) {
    var on = key && n > 0 && n < of, tag = on ? "button" : "div";
    return "<" + tag + (on ? ' type="button" data-fig="' + key + '" aria-pressed="' + (state.fig === key) + '"' : "") + "><b>" + num(n)
      + (key ? " <small>of " + num(of) + "</small>" : "") + "</b> <span>" + esc(label) + "</span></" + tag + ">";
  }

  function render(root) {
    if (!root) return;
    ensureCss();
    shedPlaceholder(root);
    var s = snap();
    var live = state.live;
    /* ⚠ h2, NOT h3 — `npm run a11y` reported "headings skips: h1 -> h3" on this
     * view and nothing else (2026-09-11). The COBI shell owns the h1, and every
     * sibling tab opens at h2 (cr_reference, governance, map_users all do); this
     * file alone opened at h3, so its sections then sat at h4 and the whole
     * outline was one level adrift. Section headings move to h3 to match. */
    var h = '<h2 class="cid-h">College &amp; District Identity</h2>'
      + '<p class="cid-sub">Every entity MAP knows — colleges, continuing-education arms and partner '
      + 'agencies alike — with its MAP college ID, its district, the CCCCO MIS codes behind it, and every '
      + 'spelling any of our systems uses.</p>';

    if (state.loading) h += '<p class="cid-note">Reading map_colleges&hellip;</p>';

    if (live) {
      var withVar = live.filter(HAS.variants).length;
      var withDist = live.filter(HAS.district).length;
      var dists = {};
      live.forEach(function (c) { if (c.district) dists[c.district] = 1; });
      h += '<div class="cpl-figs">'
        + stat(live.length, 0, "entities in map_colleges")
        + stat(withVar, live.length, "carry name variants", "variants")
        + stat(withDist, live.length, "carry a district", "district")
        + stat(Object.keys(dists).length, 0, "distinct districts")
        + "</div>";

      // ⭐ The tab checks its own snapshot.
      if (s && s.counts && s.counts.entities != null) {
        var drift = [];
        if (s.counts.with_variants !== withVar) drift.push("variants " + s.counts.with_variants + " vs " + withVar);
        if (s.counts.with_district !== withDist) drift.push("district " + s.counts.with_district + " vs " + withDist);
        if (drift.length) {
          h += '<div class="cid-flag"><b>The snapshot below is out of date.</b> Generated '
            + esc(s.generated) + ", and it disagrees with the live table on: " + esc(drift.join("; "))
            + ". Re-run <code>kb/_build_college_identity_crosswalk.py</code>. "
            + "The live figures above are the ones to trust.</div>";
        }
      }
    } else if (state.error) {
      h += '<div class="cid-flag"><b>Could not read map_colleges: ' + esc(state.error)
        + '.</b> Every figure below is <b>unknown</b>, not zero — a failed read must never render as an empty table.</div>';
    }

    // ── Findings ──
    var findings = [];
    if (state.contacts) findings = findings.concat(liveFindings(live, state.contacts) || []);
    // A RULING OUTRANKS THE LIVE READ. The live lint knows only map_colleges, so a name a person has ruled on
    // (a separate MAP org awaiting its id, an institution outside the system) would read "unknown" the moment
    // the contacts loaded. The snapshot's ruled finding for the same name supplies the class and the reason.
    if (s && s.findings) {
      var ruled = {};
      s.findings.forEach(function (f) { if (f.decided_by) ruled[f.name] = f; });
      findings.forEach(function (f) {
        var r = f.cls === "unknown" ? ruled[f.name] : null;
        if (!r) return;
        f.cls = r["class"]; f.why = r.why; f.sibling = r.sibling; f.decided_by = r.decided_by; f.decided_on = r.decided_on;
      });
    }
    if (s && s.findings) {
      var seen = {};
      findings.forEach(function (f) { seen[f.name] = 1; });
      s.findings.forEach(function (f) {
        if (seen[f.name]) return;
        findings.push({ name: f.name, cls: f["class"], resolves_to: f.resolves_to, sibling: f.sibling,
                        why: f.why, decided_by: f.decided_by, decided_on: f.decided_on, live: false });
      });
    }
    /* ⭐ THE TABLE LEADS; THE DISCREPANCIES ARE A LINK (Sam, 2026-09-11).
     * "Yes, above the findings. Better yet, show the full table and just give a
     * link to the discrepancies." He said it after opening the tab and seeing
     * only findings — which was the 401 hiding the roster, but the ordering was
     * his call either way, and it reverses this file's original framing (a LINT
     * SURFACE, not a lookup). The lint still runs and still renders; it simply
     * stops being the first thing on the page.
     *
     * ⚠ A LINK, NOT A DISCLOSURE. The findings stay in the DOM and in the
     * document order below the table, so Ctrl-F, a screen reader's heading list
     * and a deep link all still reach them. A collapsed section would hide them
     * from all three to save a scroll. */
    var fh = "";
    if (findings.length) {
      h += '<p class="cid-sub"><a href="#cid-findings">'
        + findings.length + (findings.length === 1 ? " name resolves" : " names resolve")
        + ' to no identity</a> — the detail is below the table.</p>';
    } else if (s && s.linted === false) {
      h += '<p class="cid-sub"><a href="#cid-findings">Sierra\u2019s corpus was not checked</a>'
        + ' — that is not \u201cnothing outstanding\u201d.</p>';
    } else {
      h += '<p class="cid-sub">No names resolve to no identity'
        + (s && s.observed_names ? " — " + s.observed_names + " checked against the roster." : ".")
        + "</p>";
    }


    fh += '<div class="cid-sec" id="cid-findings" tabindex="-1"><h3 class="cid-h">Names that resolve to no identity ('
      + (findings.length ? findings.length : "0") + ")</h3>";
    fh += '<p class="cid-note">'
      + (state.contacts
          ? "Contact names checked <b>live</b>. "
          : "<b>Contact names not read</b> — map_college_contacts is gated on a reviewer sign-in or the team phrase, "
            + "so the live half of this lint is missing. ")
      + (s ? "Names seen only in Sierra's corpus come from the snapshot generated <b>" + esc(s.generated)
             + "</b>: chatbox_college_profiles is service-role only, so no browser can read it." : "")
      + "</p>";
    /* ⭐ AND OFFER THE WAY IN, don't just name the obstacle.
     *
     * tests/team_phrase_affordance.test.js failed this tab on exactly this:
     * "every phrase-gated tab offers an input or names the header — MISSING:
     * college-identity". The rule is the repo's own `hiding-a-control-also-
     * hides-the-way-in` — a page that reads a gated table and reports the gate
     * in prose has told the visitor what is wrong and not how to fix it. The
     * READ-gated case is the severe one: without the phrase this half is not
     * read-only, it is EMPTY.
     *
     * The SHARED unlockRow, never a hand-rolled input: its default onUnlocked
     * re-dispatches cpl-tab-activated for the live tab, which this module
     * already listens for, so unlocking re-renders in place. A banner that
     * unlocks and leaves the page looking locked reads as a rejected phrase.
     *
     * ⚠ Inline, NOT lockedBanner(). This tab is not locked — map_colleges is
     * public-read and the roster below renders for anyone. Only the contact
     * lint is missing, so the unlock belongs beside the gap it fills. */
    if (!state.contacts) h += '<p id="cid-unlock" class="cid-note"></p>';
    if (!findings.length) {
      /* ⚠️ "No findings" and "not checked" are DIFFERENT ANSWERS, and only one of
       * them is good news. The snapshot's lint input (--observed-json) is
       * optional in the builder, and on 2026-08-21 a rebuild ran without it:
       * findings went 13 -> 0 and this line printed "Nothing outstanding" for
       * four merges while two live join defects sat in the contacts table. The
       * builder now refuses to publish an unlinted artifact over a linted one
       * AND stamps `linted`; this reads it, because a tab whose whole job is
       * making absence visible must not present its own absence as health. */
      if (s && s.linted === false) {
        fh += '<div class="cid-flag"><b>The snapshot was generated without its lint '
          + 'input, so Sierra\u2019s corpus was NOT checked.</b> This is not '
          + '\u201cnothing outstanding\u201d \u2014 it is \u201cnot looked at\u201d. '
          + 'Re-run the builder with <code>--observed-json</code>.</div>';
      } else {
        fh += '<p class="cid-note">Nothing outstanding'
          + (s && s.observed_names
              ? ' \u2014 ' + s.observed_names + ' names checked against the roster.'
              : ".")
          + "</p>";
      }
    }
    findings.forEach(function (f) {
      fh += '<div class="cid-find"><span class="cid-tag ' + esc(f.cls) + '">' + esc(String(f.cls).replace(/_/g, " ")) + "</span>"
        + '<span class="nm">' + esc(JSON.stringify(f.name)) + "</span>"
        + (f.resolves_to ? ' <span class="cid-var">resolves to ' + esc(f.resolves_to) + "</span>" : "")
        + (f.sibling ? ' <span class="cid-var">sibling of ' + esc(f.sibling) + "</span>" : "")
        + (f.live ? ' <span class="cid-var">(live)</span>' : "")
        + '<div class="cid-why">' + esc(f.why || "")
        + (f.decided_by ? " — ruled by " + esc(f.decided_by) + ", " + esc(f.decided_on) : "")
        + "</div></div>";
    });
    fh += "</div>";

    // ── The roster ──
    if (live) {
      var q = (state.q || "").toLowerCase();
      var rows = live.filter(function (c) {
        if (state.fig && !HAS[state.fig](c)) return false;
        if (!q) return true;
        if (String(c.college_name).toLowerCase().indexOf(q) >= 0) return true;
        if (String(c.district || "").toLowerCase().indexOf(q) >= 0) return true;
        return (c.variants || []).some(function (v) { return String(v).toLowerCase().indexOf(q) >= 0; });
      });
      // The count belongs in the heading for the same reason the chip belongs on
      // the row: 8 of these 128 entities are thrown away by every consumer, and
      // until now nothing on any surface said so.
      var suppCount = live.filter(function (c) {
        return String(c.entity_kind || "") === "test" || c.is_test === true;
      }).length;
      h += '<div class="cid-sec"><h3 class="cid-h">Every entity (' + rows.length + " of " + live.length
        + (suppCount ? " · " + suppCount + " suppressed" : "") + ")</h3>"
        + '<label class="cid-note" for="cid-q">Filter by name, district or variant</label><br>'
        + '<input id="cid-q" class="cid-search" type="search" value="' + esc(state.q) + '" placeholder="e.g. Mt. San Antonio, or 740">'
        + shortIntro()
        + '<div class="cid-wrap" tabindex="0" role="region" aria-label="College and district identity table">'
        + '<table class="cid-t"><colgroup><col style="width:21%"><col style="width:16%"><col style="width:5%"><col style="width:11%"><col style="width:21%"><col style="width:8%"><col style="width:18%"></colgroup>'
        + "<thead><tr><th scope=\"col\">Name</th><th scope=\"col\">Short name</th><th scope=\"col\">ID</th><th scope=\"col\">Kind</th>"
        + "<th scope=\"col\">District</th><th scope=\"col\">MIS</th><th scope=\"col\">Variants</th></tr></thead><tbody>";
      rows.forEach(function (c) {
        var vs = c.variants || [];
        var mis = (c.mis_district_code || "—") + " / " + (c.mis_college_code || "—");
        /* ⭐ CHIP THE SUPPRESSED ROWS. Sam, 2026-08-21: "The college/district tab
         * should probably have a chip on rows that are suppressed (e.g., CA MAP
         * Initiative) — which is our sandbox and had slipped into the daily
         * report from MAP."
         *
         * ⚠ THE NAME IS NOT THE TELL. Four of the eight sandbox rows announce
         * themselves ("Testing College", "CabTest College"), but
         * "NORCO College - Syllabus Manager" and "CA MAP INITIATIVE COLLEGE"
         * read like real entities — so a reader scanning this roster has no way
         * to know which rows every consumer throws away. That is the same
         * absence-is-invisible argument the whole tab exists for.
         *
         * ⚠ AND THE CHIP SAYS WHY, NOT WHAT (methodology-a-provenance-label-
         * must-say-why-not-what). "test" is what the column holds; what the
         * reader needs is that no report, briefing or Sierra answer will ever
         * include it.
         *
         * Both fields are consulted rather than one: consumers filter on
         * `entity_kind=neq.test` while the table also carries `is_test`. They
         * agree on all 8 rows today (measured 2026-08-21), so the OR changes
         * nothing now — it exists so that a future disagreement surfaces as a
         * flagged row instead of a row that half the pipeline hides. */
        var suppressed = String(c.entity_kind || "") === "test" || c.is_test === true;
        var split = (String(c.entity_kind || "") === "test") !== (c.is_test === true);
        // One span, so the stacked layout's grid keeps the chip beside the name.
        h += "<tr" + (suppressed ? ' class="cid-supp"' : "") + '><td data-label="Name"><span>' + esc(c.college_name)
          + (suppressed
              ? ' <span class="cid-tag suppressed">suppressed</span>'
              : "")
          + "</span></td>"
          + shortCell(c)
          + '<td class="n" data-label="ID">' + esc(c.college_id) + "</td>"
          + '<td data-label="Kind">' + esc(String(c.entity_kind || "college").replace(/_/g, " ")) + "</td>"
          + '<td data-label="District">' + esc(c.district || "—") + "</td>"
          + '<td class="n" data-label="MIS">' + esc(mis) + "</td>"
          + '<td class="cid-var" data-label="Variants">' + (vs.length ? esc(vs.join(" · ")) : "none") + "</td></tr>";
        if (suppressed) {
          h += '<tr><td colspan="7" class="cid-why">'
            + "Suppressed everywhere — a MAP sandbox organization, not a real institution. "
            + "It is excluded from Custom Reports, college briefings and Sierra, so no figure "
            + "on any other tab counts it."
            + (split
                ? " <b>⚠ entity_kind and is_test DISAGREE on this row</b>, so a consumer "
                  + "filtering on one of them will include it."
                : "")
            + "</td></tr>";
        }
        /* ⚠ A ROW WITH A CODE AND A REASON HOLDS A PLACEHOLDER (S371). Calbright
         * (X00 / X02) and Madera (570 / X01) carry Sam's 2026-08-12 placeholders,
         * non-numeric by design, and the line under them read "No MIS code"
         * beside the code. Say which the code is. */
        if (c.mis_absent_why) {
          var placeholder = !!(c.mis_district_code || c.mis_college_code);
          h += '<tr><td colspan="7" class="cid-why">'
            + (placeholder ? "Placeholder code, not an MIS code — " : "No MIS code — ")
            + esc(c.mis_absent_why) + "</td></tr>";
        }
      });
      h += "</tbody></table></div></div>";
    }

    /* The lint, below the table it qualifies. */
    h += fh;

    root.innerHTML = h;

    /* ⚠ COBI ROUTES ON THE ADDRESS'S #, so a plain #cid-findings link left the tab for
     * the COBI dashboard (Sam, 2026-10-29: "the link ... (11 names resolve to no
     * identity) takes me to the COBI dashboard"). The link scrolls to the findings in
     * place and moves focus there, leaving the address alone; the href stays for a
     * reader who opens it in a new tab. */
    Array.prototype.forEach.call(root.querySelectorAll('a[href="#cid-findings"]'), function (a) {
      a.addEventListener("click", function (e) {
        var t = root.querySelector("#cid-findings");
        if (!t) return;
        e.preventDefault();
        if (t.scrollIntoView) t.scrollIntoView({ block: "start" });
        if (t.focus) t.focus({ preventScroll: true });
      });
    });

    var slot = root.querySelector("#cid-unlock");
    if (slot && window.CPL_TEAM_PHRASE && typeof window.CPL_TEAM_PHRASE.unlockRow === "function") {
      try {
        slot.appendChild(window.CPL_TEAM_PHRASE.unlockRow({
          blurb: "Team phrase to check contact names live:",
          label: "Unlock",
        }));
      } catch (e) {
        // ⚠ Fall back to POINTING at the control rather than losing it. A
        // throw here would leave the visitor with the obstacle and no route.
        slot.textContent = "The team phrase box at the top right of the page (Account on a phone) does the same thing, from any view.";
      }
    } else if (slot) {
      slot.textContent = "The team phrase box at the top right of the page (Account on a phone) does the same thing, from any view.";
    }

    wireShorts(root);

    Array.prototype.forEach.call(root.querySelectorAll("[data-fig]"), function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-fig");
        state.fig = state.fig === k ? null : k;
        render(root);
        root.querySelector('[data-fig="' + k + '"]').focus({ preventScroll: true });
      });
    });

    var qEl = root.querySelector("#cid-q");
    if (qEl) {
      qEl.addEventListener("input", function () {
        state.q = qEl.value;
        var at = qEl.selectionStart;
        render(root);
        var again = root.querySelector("#cid-q");
        if (again) { again.focus(); try { again.setSelectionRange(at, at); } catch (e) { /* search input */ } }
      });
    }
  }

  /* ── The short-name editor (S545; college-district-identity lane) ──────────
   * Sam: "I think that's what's held me up previously" and "I can make those corrections in the table so the
   * exceptions don't need to be coded". The column reads public.college_short_names live; a signed-in reviewer edits
   * one row with one Save. The table's trigger keeps the old short as an alias (a name a join keys on is a key, S544),
   * refuses a short another college answers to, and logs who and when; the daily run's kb/_apply_college_short_names.py
   * puts the new short on every page and into every builder. The team phrase alone cannot write (DR-30). */
  function shortRecord(c) {
    var f = window.cplCollegeShortRecord;
    return typeof f === "function" ? f(c.college_name) : null;
  }
  function shortIntro() {
    var h = "";
    if (state.shorts == null) {
      h += '<p class="cid-flag"><b>The short names could not be read' + (state.shortsError ? " (" + esc(state.shortsError) + ")" : "")
        + ".</b> The Short name column shows the names the pages use today, and none can be edited until the table reads. "
        + "This is a failed read, not an empty table.</p>";
    } else if (!getSession()) {
      h += '<p class="cid-note">Short name is what every page and chip shows for a college. Sign in with a reviewer link to edit one; '
        + "the team phrase reads it but cannot change it.</p>";
    } else {
      h += '<p class="cid-note">Short name is what every page and chip shows for a college. Edit one and Save: the pages show it after '
        + "the daily run (06:17 UTC), and the old short stays as an alias, so every join still reaches the college.</p>";
    }
    h += '<p id="cid-status" class="cid-status" role="status" aria-live="polite">' + esc(state.shortNote || "") + "</p>";
    return h;
  }
  function shortCell(c) {
    var rec = shortRecord(c);
    if (!rec) return '<td class="cid-var" data-label="Short name">none</td>';
    var live = state.shorts && state.shorts[rec.canonical];
    var shown = live ? live.short : rec.short, key = rec.canonical;
    if (state.shortEdit === key) {
      var busy = state.shortBusy;
      return '<td data-label="Short name"><input id="cid-sin" class="cid-sin" type="text" value="' + esc(state.shortDraft) + '"'
        + ' aria-label="Short name of ' + esc(c.college_name) + '"' + (busy ? " disabled" : "") + ">"
        + '<button type="button" class="cid-w" data-short-save="' + esc(key) + '"' + (busy ? ' aria-disabled="true"' : "") + ">"
        + (busy ? "Saving…" : "Save") + "</button>"
        + '<button type="button" class="cid-w" data-short-cancel="' + esc(key) + '">Cancel</button></td>';
    }
    var waiting = live && live.short !== rec.short;
    return '<td data-label="Short name"><span class="cid-short">' + esc(shown) + "</span>"
      + (waiting ? '<span class="cid-var cid-wait">on the pages after the daily run; they show ' + esc(rec.short) + " until then</span>" : "")
      + (state.shorts && live && getSession()
          ? '<button type="button" class="cid-w" data-short-edit="' + esc(key) + '" aria-label="Edit the short name of ' + esc(c.college_name) + '">Edit</button>'
          : "")
      + "</td>";
  }
  function shortSave(root, key) {
    var live = state.shorts && state.shorts[key];
    var value = String(state.shortDraft || "").replace(/\s+/g, " ").trim();
    if (!live) return;
    if (!value) { state.shortNote = "A short name cannot be empty; " + live.short + " stays."; render(root); focusShortInput(root); return; }
    if (value === live.short) { state.shortEdit = null; state.shortNote = "Nothing changed: " + key + " reads " + live.short + "."; render(root); focusShortEdit(root, key); return; }
    state.shortBusy = true; state.shortNote = "Saving the short name of " + key + "…"; render(root);
    var headers = authHeaders();
    headers["Content-Type"] = "application/json";
    headers.Prefer = "return=representation";
    return fetch(REST + "/college_short_names?canonical=eq." + encodeURIComponent(key), {
      method: "PATCH", headers: headers, body: JSON.stringify({ short: value })
    }).then(function (r) {
      return r.text().then(function (t) {
        var body = null;
        try { body = t ? JSON.parse(t) : null; } catch (e) { body = null; }
        if (!r.ok) throw new Error((body && body.message) || ("HTTP " + r.status));
        if (!body || !body.length) throw new Error("signin");
        return body[0];
      });
    }).then(function (row) {
      var before = live.short;
      state.shorts[key] = row;
      state.shortBusy = false; state.shortEdit = null;
      state.shortNote = "Saved: " + key + " reads " + row.short + ". The pages show it after the daily run (06:17 UTC); \u201c"
        + before + "\u201d stays an alias, so every join still reaches the college.";
      render(root); focusShortEdit(root, key);
    }).catch(function (e) {
      state.shortBusy = false;
      var m = String(e && e.message || e);
      state.shortNote = m === "signin"
        ? "It did not save: sign in with a reviewer link to edit a short name. Nothing changed."
        : "It did not save (" + m + "). Nothing changed.";
      render(root); focusShortInput(root);
    });
  }
  function focusShortInput(root) {
    var i = root.querySelector("#cid-sin");
    if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) { /* jsdom */ } }
  }
  function focusShortEdit(root, key) {
    var b = Array.prototype.filter.call(root.querySelectorAll("[data-short-edit]"), function (x) { return x.getAttribute("data-short-edit") === key; })[0];
    if (b) b.focus();
  }
  function wireShorts(root) {
    Array.prototype.forEach.call(root.querySelectorAll("[data-short-edit]"), function (b) {
      b.addEventListener("click", function () {
        var key = b.getAttribute("data-short-edit"), live = state.shorts && state.shorts[key];
        if (!live) return;
        state.shortEdit = key; state.shortDraft = live.short; state.shortNote = "";
        render(root); focusShortInput(root);
      });
    });
    var inp = root.querySelector("#cid-sin");
    if (inp) {
      inp.addEventListener("input", function () { state.shortDraft = inp.value; });
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); state.shortDraft = inp.value; shortSave(root, state.shortEdit); }
        else if (e.key === "Escape") { var k = state.shortEdit; state.shortEdit = null; state.shortNote = ""; render(root); focusShortEdit(root, k); }
      });
    }
    Array.prototype.forEach.call(root.querySelectorAll("[data-short-save]"), function (b) {
      b.addEventListener("click", function () { if (state.shortBusy) return; var i = root.querySelector("#cid-sin"); if (i) state.shortDraft = i.value; shortSave(root, b.getAttribute("data-short-save")); });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-short-cancel]"), function (b) {
      b.addEventListener("click", function () { var k = b.getAttribute("data-short-cancel"); state.shortEdit = null; state.shortNote = ""; render(root); focusShortEdit(root, k); });
    });
  }

  function load(root) {
    state.loading = true; render(root);
    // ⚠ The two reads are INDEPENDENT: contacts is gated and may legitimately
    // fail. Losing it must cost the live contact lint and NOTHING else, so it
    // is caught separately rather than sharing a Promise.all rejection.
    var a = jget(REST + "/map_colleges?select=college_id,college_name,entity_kind,is_test,variants,district,mis_district_code,mis_college_code,mis_absent_why&order=college_name")
      .then(function (d) { state.live = d || []; })
      .catch(function (e) { state.error = String(e && e.message || e); state.live = null; });
    var b = jget(REST + "/map_college_contacts?select=college")
      .then(function (d) { state.contacts = (d || []).map(function (r) { return r.college; }); })
      .catch(function () { state.contacts = null; });   // gated read — not an error
    // The short names (S545): public read, so it reads for anyone; a failure costs the column's live values only.
    var c = jget(REST + "/college_short_names?select=canonical,short,short_caps,aliases,updated_by,updated_at&order=canonical")
      .then(function (d) { state.shorts = {}; (d || []).forEach(function (r) { state.shorts[r.canonical] = r; }); state.shortsError = null; })
      .catch(function (e) { state.shorts = null; state.shortsError = String(e && e.message || e); });
    return Promise.all([a, b, c]).then(function () {
      state.loading = false; render(root);
    });
  }

  function activate(root) {
    root = root || document.getElementById("college-identity-root");
    if (!root) return;
    if (state.live || state.error) { render(root); return; }
    load(root);
  }

  window.CPL_COLLEGE_IDENTITY_TAB = {
    activate: activate,
    _render: render,
    _liveFindings: liveFindings,      // pure — the lint, testable without a DOM
    _authHeaders: authHeaders,        // exposed 2026-09-11: the 401 that hid the roster
    _state: state,
    _shedPlaceholder: shedPlaceholder,
  };

  /* ⚠ WINDOW, not document — `cpl-tab-activated` is dispatched on window
   * (admin.js, cobi_orgs.js, card_raci.js all listen there). A document
   * listener never fires and the tab would render only via the boot block's
   * explicit activate(), which works right up until someone removes it. */
  window.addEventListener("cpl-tab-activated", function (e) {
    if (e && e.detail && e.detail.tab === "college-identity") activate(); else state.fig = null;
  });
})();
