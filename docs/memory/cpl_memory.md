---
title: CPL unified memory — the cross-repo memory table (Obsidian mirror)
created: 2026-07-24
updated: 2026-12-23
tags: [memory, obsidian-target, index]
kb-status: internal
obsidian-folder: cpl-project-tracker/memory
related:
  - "[[docs/kb-notes/adr-unified-memory-table]]"
  - "[[CLAUDE]]"
artifacts:
  - kb/supabase_cpl_memory.sql
  - kb/_build_cpl_memory_doc.py
---

# CPL unified memory — the cross-repo memory table

An index of the verified decisions and pitfalls in the live `cpl_memory` table, newest first. The table is the
authority; look a slug up there for the full entry. Sam's rulings have their own page,
[`sam_rulings`](../reference/sam_rulings.md), and are left out here. Design:
[[docs/kb-notes/adr-unified-memory-table]].

**What may appear (2026-12-23).** This repo is public and every row in the table is internal, so a row is
listed only when it is verified, is a decision or a pitfall, and its slug is already in another committed file.
Only the date, slug and title are shown. A title holding an email address or a phone number is left out.

Listed: **734**, as of 2026-12-23.

## Pitfalls

| Date | Slug | Title |
|---|---|---|
| 2026-12-21 | `p-alias-receipt-misses-home-rekeys-s850` | A re-mint receipt built group by group can miss a re-key the plan makes outside a group |
| 2026-12-21 | `p-checkout-without-paths-detaches-head-s850` | git checkout origin/main -- with no paths moves the working tree to main, so a local test then passes against main |
| 2026-12-21 | `p-stamped-library-page-edit-needs-a11y-rerun-s849` | Editing a Library page that carries an accessibility line turns main red until its check is rerun |
| 2026-12-19 | `p-ledger-floors-node20-no-siblings-s846` | Record check floors under Node 20 with the sibling repos hidden |
| 2026-12-16 | `p-cer-apply-that-empties-a-title-must-retire-it-s820` | An apply that empties a title must retire it |
| 2026-11-28 | `f-saves-on-a-folded-code-go-unseen-s746` | A person's subject save keyed to a code that a later fold renames no longer attaches to any row |
| 2026-11-27 | `f-trainer-field-names-one-site-s746` | kb/credentials.json training_agency names one college's site on widely articulated credentials |
| 2026-11-26 | `p-setinterval-keeps-jsdom-test-shard-alive-s736` | A live setInterval in a tab module keeps a jsdom test shard from exiting (S736) |
| 2026-11-02 | `laccd-refuses-plain-http-contacts-read-2026-11-02` | LACCD colleges refuse the contacts harvest's plain read |
| 2026-11-02 | `library-finish-remediation-2026-11-02` | A Library remediation left mid-way has no file to resume from |
| 2026-10-22 | `map-landing-api-pages-at-ten-2026-10-21` | MAP's landing-page API returns 10 courses unless asked for more, and carries military CPL its export lacks |
| 2026-10-11 | `roep-delete-via-mcp-times-out-2026-10-11` | A DELETE through apply_migration timed out twice at 60 s and never reached the database (Riverside City 39120) |
| 2026-10-10 | `a11y-engine-dedupes-contrast-by-tag-and-color-2026-10-10` | npm run a11y skips a contrast check it has seen by tag and color, even on a different background |
| 2026-10-10 | `roep-curriqunet-subject-number-lists-2026-10-10` | RCCD's Liberal Arts emphasis pages list each subject once and then bare course numbers; the college read now reads them |
| 2026-10-10 | `roep-summary-cost-is-cumulative-2026-10-10` | A college read's summary.json cost is the running total over every filed record, not this run's spend |
| 2026-10-07 | `sierra-alias-substring-and-initialism-2026-10-07` | Sierra's college aliases matched inside words, and NOCE had none, so a NOCE question read no NOCE data |
| 2026-10-01 | `sierra-ccsf-split-wrong-v76-2026-10-01` | Sierra (v76) says she lacks City College of San Francisco's own split; the rows exist |
| 2026-09-27 | `a-ruled-card-stays-on-the-sheet-until-its-lane-marker-goes` | A ruled card stays on the standing sheet until its lane's marker goes |
| 2026-09-27 | `a-workflow-that-rewrites-an-input-rebuilds-its-readers` | A workflow that rewrites an input must rebuild what reads it |
| 2026-09-27 | `supabase-guard-denies-bare-replace-in-a-read` | The Supabase guard denies a bare replace() call, even in a read |
| 2026-09-26 | `count-a-sheet-item-after-the-items-that-outrank-it-2026-09-26` | Count a sheet item after the items that outrank it |
| 2026-09-24 | `a-grid-past-a-few-hundred-thousand-cells-needs-a-window` | A 316,000-cell table needs a window, not chunks |
| 2026-09-20 | `execute-sql-prompts-by-the-connectors-own-mark-no-local-setting-reaches-it-2026-09-20` | execute_sql prompts by the connector's mark |
| 2026-09-19 | `explain-analyze-timing-inflates-a-wide-seq-scan-2026-09-19` | EXPLAIN (ANALYZE, TIMING ON) reported 4,809 ms for a query that runs in 115 ms - the per-row clock calls on a 141,696-row scan were the cost |
| 2026-09-18 | `a-guard-pinned-to-a-quotation-is-not-a-guard-2026-09-18` | Smoke mode 7s passed against unfixed production: its ban listed the previous version's exact phrasings, and asking for a college NAME lets the model answer from its own knowledge |
| 2026-09-18 | `a-sorted-grouping-key-broke-the-consumer-that-read-it-2026-09-18` | I wrote "nothing renders norm, so an unreadable key costs nothing" into the file as justification, without grepping the four files that call the RPC - one reads it as a string |
| 2026-09-18 | `a-sub-region-is-a-place-too-2026-09-18` | A sub-regional place name anchored nothing, so Sierra sent a CNA holder 346 miles for a course five colleges within 12 miles teach |
| 2026-09-18 | `one-course-said-seven-ways-is-not-seven-courses-2026-09-18` | cpl_course_title_norm never expanded "CNA" and kept word order significant, so one acute-care course reached Sierra comparison table as seven |
| 2026-09-09 | `a-token-with-two-jobs-cannot-be-themed` | A design token used as both text and fill has no dark value that works - count its uses by ROLE before theming it |
| 2026-09-07 | `a-coverage-line-takes-both-numbers-from-one-universe` | A coverage line takes both numbers from one universe — the ruled "1,490 of 6,388 exhibits" paired an identity count with the credit funnel's exhibit count |
| 2026-09-07 | `a-display-payload-is-not-the-root-of-the-data` | Source the root, not the config |
| 2026-09-07 | `a-fake-canvas-needs-every-method-the-draw-path-calls` | A fake canvas context needs every method the draw path calls — a missing one reads as a state bug |
| 2026-09-07 | `a-gitignored-directory-can-hold-files-main-keeps` | A gitignored directory can still hold files main deliberately keeps — check what main has before removing a path |
| 2026-09-07 | `a-snapshot-cannot-be-the-authority-on-intent` | A snapshot cannot be the authority on intent: deriving removals by subtraction made Enter destroy a pick nobody unticked |
| 2026-09-07 | `an-inherited-handoff-names-a-hypothesis-not-a-finding` | An inherited handoff names a hypothesis, not a finding — both named causes were disprovable in one command |
| 2026-09-07 | `the-docked-panel-narrows-the-canvas-measure-after-the-open` | SkyView: opening an identity docks the panel and narrows the canvas, so a screen position computed before the open is stale after it |
| 2026-09-06 | `a-figure-is-only-wrong-relative-to-the-payload-it-names` | A figure is only wrong relative to the payload it names — three identity counts on one page, each correct |
| 2026-09-06 | `a-test-that-only-fails-under-load-is-racing-a-timer` | A test that only fails under load is racing a timer the product owns — reproduce with concurrency, not a re-run |
| 2026-09-06 | `an-undefined-css-token-fails-to-an-invisible-state` | An undefined CSS custom property fails to an invisible state, and no jsdom test can see it |
| 2026-09-04 | `a-leftover-sweep-must-exclude-chained-keys` | Leftover sweeps and chained keys |
| 2026-09-01 | `counselor-step-is-an-attestation-not-batch-proof` | Sam: the counselor step CAN be batch-loaded - it is a policy attestation, not a technical guarantee |
| 2026-08-30 | `a-harness-must-verify-its-own-healthy-fixture` | Fixture drift repaints scoreboards green |
| 2026-08-29 | `sam-runs-powershell-5-1-and-agents-cannot-execute-it` | Sam runs Windows PowerShell 5.1 — and PowerShell cannot be run in the agent sandbox |
| 2026-08-25 | `sierra-the-assistant-is-not-sierra-college` | Sierra is the assistant AND a real California community college — never let one stand for the other |
| 2026-08-23 | `a-cache-breakpoint-must-lead-the-prompt` | Prompt caching constrains prompt ORDER, and a breakpoint on "mostly stable" material is a surcharge not a saving |
| 2026-08-22 | `a-conversation-is-scoped-state` | Sierra answered an LACCD page about RCCD: the thread outlived its subject and the transcript did not |
| 2026-08-22 | `a-guidance-rule-must-name-the-fact-it-depends-on` | An instruction that depends on something Sierra never receives is an instruction to guess |
| 2026-08-21 | `regenerating-an-artifact-without-its-input-empties-the-finding` | Running the identity builder without --observed-json took the lint from 13 findings to 0, and the diff looked like cleanup |
| 2026-08-20 | `a-test-file-is-a-memory-budget` | A test file is a memory budget |
| 2026-08-17 | `an-opportunity-figure-must-be-what-peers-achieved` | An opportunity figure must be what peers ACHIEVED, not the maximum the record allows |
| 2026-08-17 | `college-geo-region-is-a-proximity-map-not-swp-or-asccc` | Our regional grouping of colleges is not the Strong Workforce or Academic Senate one - do not label it as either |
| 2026-08-17 | `prescriptive-layer-never-got-the-roster-rules` | Two files list college names and only one had the name clean-up applied |
| 2026-08-14 | `an-author-display-rule-defeats-the-hidden-attribute` | An author `display` rule silently defeats [hidden] — the element never hides and the bug looks like missing code |
| 2026-08-12 | `normalise-both-sides-of-a-join` | Five colleges were unfunded because only one side of a name join was normalized |
| 2026-08-10 | `flattened-diagram-clips-its-own-table` | A flattened diagram can clip its own data |
| 2026-08-09 | `k-anonymity-is-not-a-type-filter` | k-anonymity is not a type filter |
| 2026-08-09 | `verify-the-last-hop-of-a-resolution-chain` | Never document a config hop as "empty" |
| 2026-08-08 | `kb-curation-is-world-readable` | One table is readable by the public on purpose - never copy its protection for student data |
| 2026-08-08 | `supabase-csv-importer-duplicates-silently` | The database's own import tool duplicated 2,058 rows and reported success |
| 2026-08-06 | `coci-articulations-is-a-stale-preview` | That file is a PREVIEW, not the source |
| 2026-08-05 | `split-college-cpl-academic-vs-career` | A raw credential count hides who it serves |
| 2026-07-31 | `test-the-relationship-not-each-side` | When two quantities must reconcile, test the RELATIONSHIP, not each side |
| 2026-07-27 | `de-hardcode-join-key-pitfall` | A de-hardcode that reads the right source but joins on the wrong KEY is silently dead |
| 2026-07-27 | `workplan-rekey-872-incomplete` | When activity numbers change, every table storing those numbers has to change too |
| 2026-07-26 | `p8` | Letting the team edit needs the edit permission too, not just read and add |
| 2026-07-24 | `p1` | No gaps in KPI history |
| 2026-07-24 | `p2` | Never force-push main |
| 2026-07-24 | `p3` | Don't gate on TOP |
| 2026-07-24 | `p4` | Paginate big reads |
| 2026-07-24 | `p5` | Hidden sections in Word export |
| 2026-07-24 | `p6` | Expired-but-valid tokens |
| 2026-07-24 | `p7` | Re-key every ID map |

## Decisions

| Date | Slug | Title |
|---|---|---|
| 2026-12-23 | `r-commons-retirement-wave-3-item-10-go-sam-2026-12-23` | Go: retire the old Common Course Reference tab |
| 2026-12-23 | `r-no-person-only-save-rule-sam-2026-12-23` | High confidence is enough; no person-only save |
| 2026-12-22 | `d-apprenticeship-card-goal-10000-and-goal2-count-s866` | Apprenticeship Sprint card: 10,000 apprentices, transcribed units in the headline, Goal 2 by title |
| 2026-12-22 | `d-misfile-held-is-one-priority-job-s864` | The 130 held misfiled courses are one Curate job on the Priority List |
| 2026-12-22 | `sam-adult-ed-opportunities-show-all-2026-12-22` | Adult ed opportunities: no filter on load, all credentials in the list, a Show all button |
| 2026-12-22 | `sam-misfile-likely-59-ruled-2026-12-22` | Misfiled courses: the 59 agreed rows are ruled; the 32 splits wait for a close look |
| 2026-12-21 | `d-could-adopt-reads-articulated-identities-s857` | Could adopt reads the articulated courses' own identities (S857) |
| 2026-12-21 | `r-funding-hero-is-the-model-once-then-preview-first-sam-2026-12-21` | The funding hero is the model for the preview this once; after that the preview leads |
| 2026-12-21 | `r-match-funding-hero-header-type-only-sam-2026-12-21` | Match funding on all means every Hero header view, not the other preview types |
| 2026-12-21 | `r-preview-is-what-prod-delivers-sam-2026-12-21` | The My CPL Stories preview is what every live hero view shows |
| 2026-12-21 | `r-stories-crop-in-frame-and-save-ack-sam-2026-12-21` | Stories editor: the crop sits in the frame under the preview; Save and Publish say when they are done |
| 2026-12-21 | `r-story-text-hugs-photo-curve-sam-2026-12-21` | A story hero's words end each line one gap short of the photo's curve |
| 2026-12-20 | `d-assist-round-decisions-s846` | AI Assist lightning round: five design calls (P0.4b, #5154) |
| 2026-12-20 | `r-funding-hero-height-restored-sam-2026-12-20` | The funding hero returns to its earlier height |
| 2026-12-19 | `d-commons-retirement-plan-locked-sam-2026-12-19` | Commons views retirement plan locked (Sam, S844) |
| 2026-12-19 | `d-commons-save-one-writer-s845` | commons_save.js is the one save path for #commons/lists |
| 2026-12-19 | `r-canonical-tabs-get-synthesized-drafts-sam-2026-12-19` | Every canonical tab gets drafted descriptions, PLOs and skills |
| 2026-12-19 | `r-cobi-sends-no-email-on-its-own-sam-2026-12-19` | COBI sends no email on its own |
| 2026-12-19 | `r-curated-means-reviewed-batch-sam-2026-12-19` | A reviewed batch is curated |
| 2026-12-19 | `r-memory-verification-is-a-qualifier-sam-2026-12-19` | Memory verification is a qualifier, not a gate |
| 2026-12-19 | `r-no-cobi-nudge-team-sends-sam-2026-12-19` | COBI does not send the funding Nudge; the team does |
| 2026-12-19 | `r-public-hero-shorter-and-full-story-popup-sam-2026-12-19` | Shorter public hero and a full-story popup |
| 2026-12-19 | `r-remint-moves-only-agreeing-groups-sam-2026-12-19` | Re-mint moves only agreeing groups |
| 2026-12-16 | `r-default-credit-by-map-title-sam-2026-12-16` | Default military credit by MAP title |
| 2026-12-16 | `r-hunt-rows-add-or-fold-never-rewrite-sam-2026-12-16` | Hunt rows are added or folded |
| 2026-12-16 | `r-priority-list-prerequisites-first-sam-2026-12-16` | Priority List: prerequisites first |
| 2026-12-16 | `r-staged-446-ccsf-four-glendale-hunt-sierra-seven-hidden-until-subject-sam-2026-12-16` | Staged-446 leftovers: CCSF four and Glendale stay on hunt rows; Sierra seven stay hidden until the subject is fixed (Sam, 2026-12-16) |
| 2026-12-16 | `r-stars-cut-scores-team-only-sam-2026-12-16` | Stars three, four and five: cut scores with floors, team table only |
| 2026-12-16 | `r-status-says-what-each-pr-does-sam-2026-12-16` | A status says what each PR does |
| 2026-12-15 | `r-cer-pair-apply-go-digest-e0149e7c-and-three-issuers-sam-2026-12-15` | Pair re-point: Sam's go on digest e0149e7c, and three issuers to keep |
| 2026-12-15 | `r-cer-pair-repoint-report-then-digest-and-no-course-names-out-sam-2026-12-15` | Pair re-point: report first, Sam answers with the digest |
| 2026-12-15 | `r-dash-refresh-wire-and-blue-sam-2026-12-15` | Finish the dash refresh: wire the student columns and replace the gold with blue |
| 2026-12-15 | `r-keep-load-row-label-neutral-language-sam-2026-12-15` | The keep load's row label uses neutral language: the decision and its date, no person's name |
| 2026-12-15 | `r-left-map-keep-all-374-sam-2026-12-15` | Every title on the left-MAP list is kept: none disregarded or relabeled |
| 2026-12-15 | `r-library-based-on-templates-first-sam-2026-12-15` | A Library draft can be Based on a chosen piece, templates first |
| 2026-12-15 | `r-library-edit-text-approved-sam-2026-12-15` | Edit text: type corrections straight into a Library draft (approved, not started) |
| 2026-12-15 | `r-library-edit-this-page-revise-the-draft-sam-2026-12-15` | A published Library piece shows Edit this page; a revision shows Revise the draft |
| 2026-12-15 | `r-library-quiz-three-way-sam-2026-12-15` | A Library draft's quiz: keep the document's own, a new one, or none |
| 2026-12-15 | `r-library-revise-must-draft-on-page-and-export-sam-2026-12-15` | Library: Revise drafts on the page, never a session; the export buttons he asked for did not appear |
| 2026-12-15 | `r-library-sidebar-holds-drafting-choices-sam-2026-12-15` | Every Library drafting choice lives in the new piece's sidebar |
| 2026-12-15 | `r-library-sidebar-status-and-revise-sam-2026-12-15` | Library sidebar: one Status line, labeled kicker, and Revise in place of a new button |
| 2026-12-15 | `r-library-sort-focus-close-sidebar-mock-sam-2026-12-15` | Library: newest first, the clicked row keeps focus, a Close button, and a sidebar mock to work on together |
| 2026-12-15 | `r-library-start-drafts-nothing-sam-2026-12-15` | Library Start files the record and opens the sidebar; it drafts nothing |
| 2026-12-15 | `r-library-tag-add-word-sam-2026-12-15` | The Library tag box gets an Add word |
| 2026-12-15 | `r-library-whole-draft-fewer-scroll-bars-sam-2026-12-15` | Library: whole draft, fewer scroll bars |
| 2026-12-15 | `r-story-heroes-on-all-public-views-sam-2026-12-15` | Every public view with a hero shows the stories, not static pictures |
| 2026-12-14 | `r-library-contents-list-main-headings-sam-2026-12-14` | A long Library piece's contents list: main headings, two columns, no numbers, built by COBI |
| 2026-12-14 | `r-library-last-edited-sort-sam-2026-12-14` | The Team Library list sorts by Last edited, newest first on the first press |
| 2026-12-14 | `r-names-check-scrubs-rebuild-sam-2026-12-14` | A name in a rebuilt file never stops the Commons rebuild or Refresh everything |
| 2026-12-14 | `r-stories-closing-panel-rocio-sam-2026-12-14` | The stories' closing panel shows Rocio, chosen in the CPL Story manager |
| 2026-12-14 | `r-story-manager-save-top-autosave-sam-2026-12-14` | The story manager: a filled Save at top and bottom, and autosave |
| 2026-12-14 | `r-story-order-in-manager-sam-2026-12-14` | The story manager sets the order the stories appear in |
| 2026-12-13 | `r-exhibits-nosubj-29-subjects-sam-2026-12-13` | Sam's Common SUBJ for the 29 credentials with none: CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1 |
| 2026-12-13 | `r-library-a11y-line-on-all-materials-sam-2026-12-13` | Accessibility certification on every Library material |
| 2026-12-13 | `r-library-choose-organization-sam-2026-12-13` | Library: Choose your Organization |
| 2026-12-13 | `r-library-details-form-labels-tags-sam-2026-12-13` | Library Details form labels and tags |
| 2026-12-13 | `r-library-human-a11y-review-sam-2026-12-13` | Library human accessibility review |
| 2026-12-13 | `r-story-preview-real-views-sam-2026-12-13` | The story manager previews each real view, not a mock of it |
| 2026-12-12 | `d-library-picture-width-column-sam-2026-12-12` | Library draft picture resize: a nullable width column on cpl_library_pictures |
| 2026-12-12 | `r-story-feature-rating-numbers-team-only-sam-2026-12-12` | My CPL Story feature rating: numbers 1 to 5, never shown publicly |
| 2026-12-12 | `r-story-permission-page-held-pii-team-library-sam-2026-12-12` | The public story permission page is held; the mock stays in the team Library |
| 2026-12-12 | `r-student-story-name-spelling-map-website-first-sam-2026-12-12` | Student story names: the MAP website spelling wins, then the story deck |
| 2026-12-11 | `r-calbright-it-support-pairs-38573-sam-2026-12-11` | Calbright 2026-27 catalog: the noncredit IT Support Program pairs with Active 38573 |
| 2026-12-11 | `r-chaffey-outline-reader-exception-sam-2026-12-11` | Build the Chaffey outline reader: a Chaffey-only exception to the Dec 10 reader hold |
| 2026-12-11 | `r-path-to-2030-in-dash-redesign-pr-sam-2026-12-11` | Path to 2030 chart: rows by activity_id 3.1.1 to 3.1.3, 2030 values as targets, in the dash redesign PR |
| 2026-12-11 | `r-signin-confirm-filled-card-sam-2026-12-11` | Sign-in confirm page: a solid card with a filled Sign in button |
| 2026-12-11 | `r-signin-confirm-never-traps-sam-2026-12-11` | The sign-in confirm card always has a way out: Close, Escape and a scrim click |
| 2026-12-11 | `r-statewide-musc-vnrs-acct-moves-sam-2026-12-11` | The statewide MUSC, VNRS and ACCT common-code moves, one PR per subject, with the unfold rule confirmed directly |
| 2026-12-10 | `d-funding-confirmation-sentence-sam-2026-12-10` | The funding page's confirmation answer, in Sam's words |
| 2026-12-10 | `d-funding-p2-phrase-opens-review-sam-2026-12-10` | The team phrase opens the P2 transition-support review, as it opens the attestation review |
| 2026-12-10 | `r-commons-dash-clarity-redesign-sam-2026-12-10` | Clarity's Commons dash redesign is approved as one PR, after its figures are fixed |
| 2026-12-10 | `r-db-writes-through-migrations-only-sam-2026-12-10` | Database writes go only through kb/migrations and the .apply runner |
| 2026-12-10 | `r-funding-p2-gated-on-published-measure-sam-2026-12-10` | New P2 funding pieces wait on the published nc_transition measure; early wording moves to PR 4 |
| 2026-12-10 | `r-skip-superseded-main-js-runs-sam-2026-12-10` | A newer main push cancels a waiting JS-tests run; main-green readers skip cancelled runs |
| 2026-12-10 | `r-withhold-unlinked-video-drafts-sam-2026-12-10` | Withhold the seven unlinked video drafts from the Pages site |
| 2026-12-08 | `d-web-session-main-s782` | The web session is the main S782; the phone session hands over |
| 2026-12-07 | `d-citrus-common-subjects-sam-2026-12-07` | Citrus College common subjects (Sam, Dec 7) |
| 2026-12-07 | `d-dash-white-background-kept-sam-2026-12-07` | The dash keeps its literal white background |
| 2026-12-07 | `d-priority-list-drops-job-when-nothing-awaits-sam-s776` | A job leaves Sam's Priority List when nothing awaits his ruling |
| 2026-12-07 | `d-priority-list-ruled-job-waits-on-pr-s777` | A ruled job leaves Sam's Priority List while its work waits on a PR |
| 2026-12-07 | `r-exhibit-corrections-all-yes-sam-2026-12-07` | Sam approves the Dec 7 exhibit subject filing: "all yes on 25-row" |
| 2026-12-07 | `r-exhibit-emergency-smpl-file-both-sam-2026-12-07` | Sam: "yes, file both" for the emergency prep and sheet metal and plumbing exhibit subject filings |
| 2026-12-07 | `r-wexp-cleanup-holds-kept-sam-2026-12-07` | Sam's WEXP cleanup (Dec 7, 5:52 AM PT), holds kept |
| 2026-12-06 | `r-prompt-bot-link-blue-stays-sam-2026-12-06` | Prompt Bot on COBI rows stays link blue |
| 2026-12-04 | `d-history-rewrite-go-sam-2026-12-04` | Repo-size Part 5 history rewrite has its go |
| 2026-12-04 | `d-huma-counseling-move-sam-2026-12-04` | HUMA job 6 moves to Counseling, true Humanities kept |
| 2026-12-04 | `d-noncredit-exam-credit-counts-teachout-courses-s772` | Adult Ed page: a Teachout Only course still carries exam credit |
| 2026-12-04 | `d-subject-fill-nightly-on-sam-2026-12-04` | The exhibit subject fill runs nightly by default |
| 2026-12-03 | `d-subjects-job6-approved-sam-2026-12-03` | Subjects job 6 approved: all 130 disagree codes |
| 2026-12-03 | `r-cobix-workflow-merges-sessions-do-not-2026-12-03` | The COBIx merge workflow merges; sessions do not |
| 2026-12-03 | `r-migration-prs-merge-on-cobix-no-blockers-sam-2026-12-03` | Migration PRs merge on COBIx's No blockers, by the workflow |
| 2026-12-03 | `r-noncredit-chip-prs-a-b-c-in-order-sam-2026-12-03` | The noncredit CPL chip ships as PRs A, B, C in order |
| 2026-12-03 | `r-pre-push-fast-job-tests-2026-12-03` | Before a push to a PR: run the fast job's selected tests locally |
| 2026-12-03 | `r-subjects-generated-title-leaves-queue-sam-2026-12-03` | A code with no printed heading gets a generated title, chip Generated |
| 2026-12-03 | `r-subjects-job6-held-codes-sam-2026-12-03` | Job 6's three held codes approved; CCSF LIS keeps BSKL; not-read codes stay counted |
| 2026-12-02 | `r-sierra-ghost-delete-89-sam-2026-12-02` | Sam: the Sheet 183 delete ruling covers Sierra's 89 ghost rows |
| 2026-12-01 | `r-only-funding-waits-for-sam-sam-2026-12-01` | Only funding figures for colleges wait for Sam; migrations and deletes merge on the check behind safety nets |
| 2026-11-29 | `i-cte-remint-three-intents-sam-2026-11-29` | CTE remint intents: FCSH M1020 to CDEV, BIOL M1022 to DENT, HLTH M1157 to NRSR |
| 2026-11-29 | `r-commons-jobs-sidebar-one-name-one-click-sam-2026-11-29` | Commons: a ranked Jobs sidebar replaces Needs you; one name, one click |
| 2026-11-29 | `r-cor-wording-and-cor-still-needed-sam-2026-11-29` | Say "course outline of record (COR)"; rebuild the outlines view as COR still needed |
| 2026-11-29 | `r-cte-remint-both-needs-vocational-top-sam-2026-11-29` | CTE remint: Both counts as CTE only on a vocational TOP |
| 2026-11-29 | `r-cte-remint-nc-leaves-credit-mid-sam-2026-11-29` | CTE remint: N and E courses leave the credit M-ID; pairs stay links |
| 2026-11-29 | `r-delta-unlock-sendable-joins-sam-2026-11-29` | A bound catalog-check pin is sendable; Delta joins by alias and renumber, never a guessed map |
| 2026-11-29 | `r-round-pins-bind-low-coverage-sam-2026-11-29` | Catalog-check pins bind on a thin course match, with a flag |
| 2026-11-28 | `r-catalog-speedup-recs-sam-2026-11-28` | Catalog collection speed-up: page-finding, not platforms; stale-17 reread first |
| 2026-11-28 | `r-ccr-procedures-firstaid-sport-pe-recr-sam-2026-11-28` | CCR procedures: First Aid/CPR to HLTH; sport-themed KIN stays KINE; disability fitness to PEDS; sport/rec management to RECR |
| 2026-11-28 | `r-clarity-recs-after-remint-sam-2026-11-28` | Commons Clarity recs, after the re-mint: one rebuild, saves visible same day, Needs-you to queues, Exhibits 0 of 0 |
| 2026-11-28 | `r-cobi-coci-titles-file-and-sam-names-win-sam-2026-11-28` | COBI's COCI-read subject titles file; a title Sam named replaces a filed heading |
| 2026-11-28 | `r-common-subject-alignment-rulings-sam-2026-11-28` | Sam's common-subject alignment rulings, 2026-11-28 lightning round (relayed by COBIx) |
| 2026-11-28 | `r-cor-lightning-calls-sam-2026-11-28` | COR SLO lightning round: Sam's 10 calls |
| 2026-11-28 | `r-eta-gaps-noted-count-collected-sam-2026-11-28` | The Collections ETA counts collected-with-gaps as collected |
| 2026-11-28 | `r-folds-take-the-colleges-own-codes-sam-2026-11-28` | A subject fold targets the code the college itself uses, never a spaced or invented form |
| 2026-11-28 | `r-found-pages-oracle-error-not-counted-sam-2026-11-28` | A confirmed oracle error does not count against the page finder |
| 2026-11-28 | `r-full-remint-for-new-joins-sam-2026-11-28` | Full M-ID re-mint where the Nov 28 joins change a code or discipline, in one pass |
| 2026-11-28 | `r-ge-patterns-off-program-count-sam-2026-11-28` | GE patterns leave the program count; not-in-catalog shows publicly |
| 2026-11-28 | `r-jev-oracle-verdict-counts-confirmed-sam-2026-11-28` | A Jev oracle-error verdict counts as confirmed |
| 2026-11-28 | `r-laccd-outlines-public-elumen-library-sam-2026-11-28` | LACCD outlines: no district request; the public eLumen outline library |
| 2026-11-28 | `r-no-hard-gates-confidence-bars-sam-2026-11-28` | No hard gates keep data out of collection |
| 2026-11-28 | `r-not-in-catalog-abc-sam-2026-11-28` | Not-in-catalog programs: A likely discontinued, B real, C verify |
| 2026-11-28 | `r-page-not-found-fixes-sam-2026-11-28` | Page-not-found programs: pin the live pages, flag close matches |
| 2026-11-28 | `r-remint-dryrun-defaults-sam-2026-11-28` | Re-mint dry run: Sam takes all five defaults |
| 2026-11-28 | `r-request-adopt-one-form-sam-2026-11-28` | Request Adopt is one form on every CPL Pathways view: one chip, one sidebar, one nearest-exhibit link |
| 2026-11-28 | `r-slo-gates-to-bars-restart-nightly-sam-2026-11-28` | SLO pipeline: gates become 0-100 bars; restart the nightly read |
| 2026-11-28 | `r-unpark-los-medanos-sam-2026-11-28` | Los Medanos, LA Valley and Monterey Peninsula are unparked |
| 2026-11-27 | `d-trained-by-committees-only-s746` | Trained by on CPL Pathways names training committees only |
| 2026-11-27 | `r-all-lp-links-open-bottom-bar-sam-2026-11-27` | Every link to a college landing page opens a bottom bar framing it |
| 2026-11-27 | `r-co-owned-no-vendor-lockin-sam-2026-11-27` | Connections are a CO-owned endeavor, built so no vendor IP locks us in |
| 2026-11-27 | `r-compact-course-cards-sam-2026-11-27` | CPL Pathways course cards: one size, two rows, the CPL control on the title row |
| 2026-11-27 | `r-cpl-chip-white-tile-sam-2026-11-27` | The CPL chip: a white tile, no underline, the MAP pointer at 30 degrees on the baseline just off the L |
| 2026-11-27 | `r-cpl-glyph-map-pointer-sam-2026-11-27` | The CPL mark: the MAP pointer beside the word CPL, a ruled exception to the glyph rule |
| 2026-11-27 | `r-get-credit-on-pathways-cards-sam-2026-11-27` | CPL Pathways cards carry Get credit to the college landing page |
| 2026-11-27 | `r-partner-chips-like-cpl-sam-2026-11-27` | PPM, CVC and ASSIST each get a chip like the CPL chip on CPL Pathways cards, and are priorities on the Connections card |
| 2026-11-27 | `r-stackable-programs-top-row-sam-2026-11-27` | Stackable programs: a compact row of cards at the top of a pathway view, computed from data |
| 2026-11-27 | `v-grand-consolidation-sam-2026-11-27` | The grand consolidation: CPL Commons, PPM and CVC combine datasets and procedures |
| 2026-11-26 | `d-lightning-round-not-a-subject-and-skip-s736` | Lightning round: Not a subject saves a decision; Skip sets aside for the visit (S736) |
| 2026-11-26 | `r-dept-and-program-titles-pose-as-subject-titles-sam-2026-11-26` | Department and program titles often pose as subject titles |
| 2026-11-26 | `r-schedule-tool-first-for-subject-titles-sam-2026-11-26` | Read each college's class schedule search for subject titles before guessing (Sam, 2026-11-26) |
| 2026-11-25 | `r-collect-curate-connect-grow-automatic-sam-2026-11-25` | Collect, curate and connect procedures grow more automatic as we learn |
| 2026-11-25 | `r-confidence-0-100-in-all-commons-procedures-sam-2026-11-25` | Confidence is a 0-100 number in every Commons procedure (Sam, 2026-11-25) |
| 2026-11-25 | `r-get-credit-at-sam-2026-11-25` | Colleges that already credit a credential are labeled Get credit at |
| 2026-11-25 | `r-library-publish-prefills-public-summary-sam-2026-11-25` | Publishing a Library piece always carries an editable public summary |
| 2026-11-25 | `r-library-sidebar-matches-list-sam-2026-11-25` | The Library's side panel matches the list beside it in height and type |
| 2026-11-25 | `r-no-mid-on-a-stray-code-sam-2026-11-25` | A course with no common subject waits in the holding pen; no M-ID is minted on a local code |
| 2026-11-25 | `r-public-tools-take-the-catalog-look-sam-2026-11-25` | Public tools take the Credential Catalog's look |
| 2026-11-24 | `d-first-condition-requires-cpl-assistant-email-2026-11-24` | The first condition requires the CPL Assistant Email |
| 2026-11-24 | `d-public-dollars-exact-2026-11-24` | Public funding dollars are exact, in whole dollars |
| 2026-11-24 | `d-whole-dollar-totals-2026-11-24` | Every funding award is whole dollars at its source |
| 2026-11-24 | `r-bottom-bar-tabs-act-and-inform-sam-2026-11-24` | Every bottom-bar tab both informs and acts |
| 2026-11-24 | `r-cobix-never-rendered-sam-2026-11-24` | COBIx is an internal name, never rendered |
| 2026-11-24 | `r-confidence-is-a-0-100-bar-sam-2026-11-24` | Confidence is one 0-100 bar |
| 2026-11-24 | `r-label-common-vs-local-subject-sam-2026-11-24` | Label common subject and local subject on every surface |
| 2026-11-24 | `r-lists-sort-resize-filter-act-on-row-sam-2026-11-24` | Every list sorts, resizes and filters; act on the row; every change reaches its dependents at once |
| 2026-11-24 | `r-sidebar-narrow-bottom-bar-wide-sam-2026-11-24` | Sidebar for narrow work, bottom bar for wide work, one anchor page per Commons card |
| 2026-11-24 | `r-sidebar-resize-leaves-the-view-sam-2026-11-24` | A resized sidebar leaves the view |
| 2026-11-24 | `r-sky-never-rendered-sam-2026-11-24` | Sky is never rendered |
| 2026-11-24 | `r-sky-titles-stand-flag-below-80-sam-2026-11-24` | Derived titles stand at 80+ |
| 2026-11-24 | `r-subjects-card-design-to-every-card-sam-2026-11-24` | Finish the Subjects work and carry the Subjects card's design to the other Commons cards |
| 2026-11-24 | `v-mid-decisions-automatic-and-fluid-sam-2026-11-24` | M-ID decisions grow automatic as outcomes data fills in; keep consolidation low impact and fluid |
| 2026-11-23 | `d-next-cip-for-mq-type-sam-2026-11-23` | Next session: test CIP in place of TOP for a course's MQ type |
| 2026-11-23 | `r-confidence-not-person-settled-sam-2026-11-23` | Settled means confident enough; a person is one way to raise confidence, never the milestone |
| 2026-11-23 | `r-csr-codes-settled-on-list-confidence-not-confirmation-sam-2026-11-23` | Every MQ discipline gets a Common SUBJ without waiting for a course; a code on the list is settled; confidence informs; a person may edit with a note |
| 2026-11-23 | `r-fix-twelve-then-one-remint-sam-2026-11-23` | Sam moves the twelve AED titles first, then one re-mint |
| 2026-11-23 | `r-mq-view-more-than-codes-sam-2026-11-23` | A Common SUBJ needs more than a four-letter code: an MQ view joining disciplines, codes and decisions |
| 2026-11-23 | `r-sidebar-beside-view-sam-2026-11-23` | A sidebar opens beside the view, never over it |
| 2026-11-23 | `r-sidebar-tables-sort-resize-and-stack-sam-2026-11-23` | A sidebar's tables sort and resize like the main table, and a count in one opens a second sidebar |
| 2026-11-23 | `r-statewide-codes-every-college-sam-2026-11-23` | One statewide list of local subject codes, every college, a call and a confidence for each |
| 2026-11-23 | `r-subjects-card-quick-links-sections-folded-sam-2026-11-23` | The Commons Subjects card carries quick links under its headline and opens with its sections folded |
| 2026-11-23 | `r-subjects-needs-attention-and-act-now-sam-2026-11-23` | The Subjects college table counts the codes that need attention; the sidebar leads with ways to act |
| 2026-11-23 | `r-subjects-try-web-search-sam-2026-11-23` | Subjects needs a try-web-search step, as the credential catalog has, and the procedures should find codes like Cerritos INST |
| 2026-11-23 | `r-top-vocational-flag-sets-mq-type-sam-2026-11-23` | The TOP code's vocational asterisk reliably marks a course's MQ type, though never its discipline |
| 2026-11-22 | `d-coord-and-keep-going-sam-2026-11-22` | Sam: /coord and keep the queue going beside his new session |
| 2026-11-22 | `r-athletics-under-kine-sam-2026-11-22` | Athletics codes file under KINE; ATHL is not a separate common code |
| 2026-11-22 | `r-college-department-list-is-a-title-source-sam-2026-11-22` | A college's department list titles its local subject codes (Cerritos) |
| 2026-11-22 | `r-exhibits-card-shows-articulated-course-cr-sam-2026-11-22` | A Review card shows its college course and credit recommendation; none is flagged |
| 2026-11-22 | `r-exhibits-look-in-another-subject-sam-2026-11-22` | Course details can look in another subject |
| 2026-11-22 | `r-exhibits-review-edit-sites-in-place-sam-2026-11-22` | Review cards edit issuer and training sites in place, in a sidebar |
| 2026-11-22 | `r-exhibits-review-nav-undo-apart-sam-2026-11-22` | Review cards: Previous and Next move without saving; Undo is its own word |
| 2026-11-22 | `r-exhibits-review-say-what-change-saves-sam-2026-11-22` | Review cards say which title Change saves |
| 2026-11-22 | `r-exhibits-review-session-changes-list-sam-2026-11-22` | Review shows this visit's before and after changes, for consistency |
| 2026-11-22 | `r-map-team-worklist-for-no-cr-exhibits-sam-2026-11-22` | Exhibits with no credit recommendation go on the MAP team worklist |
| 2026-11-22 | `r-mid-prefix-is-not-the-local-subject-sam-2026-11-22` | An M-ID's prefix must never read as the course's local subject |
| 2026-11-22 | `r-noncredit-four-mq-codes-sam-2026-11-22` | The four noncredit MQ disciplines get common codes: CTZN, HLSN, HMEN, DSPN |
| 2026-11-22 | `r-noncredit-is-a-view-inside-subjects-sam-2026-11-22` | Noncredit subjects are a view inside the Subjects surface, and every subject shows on one list |
| 2026-11-22 | `r-noncredit-title-list-go-sam-2026-11-22` | The draft noncredit subject title list stands; Sam reverses or changes what looks wrong |
| 2026-11-22 | `r-plain-session-short-and-queue-keeps-running-sam-2026-11-22` | A plain session stays short and never stands the queue down |
| 2026-11-22 | `r-sidebars-resize-and-frozen-top-sam-2026-11-22` | Every sidebar resizes and keeps its top row frozen |
| 2026-11-22 | `r-subject-save-path-kb-curation-sam-2026-11-22` | Subjects saves go to kb_curation, one inserted row per decision keyed by college, local code and band |
| 2026-11-22 | `r-subject-title-source-link-sam-2026-11-22` | A subject decision carries the link it came from, testable before Save |
| 2026-11-22 | `r-subjects-before-remint-sam-2026-11-22` | Finish common subjects and local subject titles before re-minting M-IDs |
| 2026-11-22 | `r-subjects-columns-sort-resize-sam-2026-11-22` | Subjects columns sort and resize, as the Commons views do |
| 2026-11-22 | `r-subjects-edit-counts-full-width-sam-2026-11-22` | Subjects: edit from every surface, clickable counts, full width |
| 2026-11-22 | `r-subjects-move-courses-sam-2026-11-22` | Move one course or a group to another common subject code from the Subjects panel |
| 2026-11-21 | `d-exhibits-review-card-build-2026-11-21` | How the Review card's two panels were built |
| 2026-11-21 | `d-possible-duplicate-flag-only-2026-11-21` | Possible duplicate: two known names of one agency, a flag that never merges |
| 2026-11-21 | `r-back-to-commons-cdc-collapse-sam-2026-11-21` | A way back to the Commons from every surface, and a collapse control on College Data Collection |
| 2026-11-21 | `r-cobix-review-never-gates-merge-sam-2026-11-21` | A COBIx review no longer gates a merge |
| 2026-11-21 | `r-commons-cdc-card-sam-2026-11-21` | A College Data Collection card under Collect on the Commons front |
| 2026-11-21 | `r-commons-page-clarity-sam-2026-11-21` | The Commons front page: ranked Needs you, Handed over chips, two ETAs, a Plan card, a line chart |
| 2026-11-21 | `r-dept-labels-help-edge-recommendations-sam-2026-11-21` | A department or program label counts as evidence for a subject recommendation |
| 2026-11-21 | `r-exhibits-review-card-sam-2026-11-21` | The Exhibits Review card: chips, two panels together, details in place |
| 2026-11-21 | `r-noncredit-disciplines-separate-in-mqs-sam-2026-11-21` | Noncredit and credit disciplines are separate in the MQs, the basis of the common subject codes |
| 2026-11-21 | `r-noncredit-hold-sam-2026-11-21` | Noncredit subject titles and common codes wait on the large noncredit catalogs |
| 2026-11-21 | `r-page-session-prs-ready-for-cobix-sam-2026-11-21` | A page-only session opens its PRs ready for COBIx review and never merges |
| 2026-11-21 | `r-plain-noun-labels-no-coder-words-sam-2026-11-21` | Labels are plain nouns, with no coder words |
| 2026-11-21 | `r-program-titles-inform-subject-recommendation-sam-2026-11-21` | Program titles inform a recommended subject title; the rule stands |
| 2026-11-21 | `r-subject-row-chip-sam-2026-11-21` | A Subjects row with no title carries a chip saying why |
| 2026-11-21 | `r-subject-titles-title-case-sam-2026-11-21` | Local subject titles are saved in Title Case, never all capitals |
| 2026-11-21 | `r-subject-web-search-and-go-sam-2026-11-21` | A web search checks every Not in catalog subject recommendation; Sam's go on the #3655 plan |
| 2026-11-20 | `r-curation-order-adds-crs-sam-2026-11-20` | Credit recommendations join the curation order |
| 2026-11-20 | `r-sql-needs-no-ask-sam-2026-11-20` | Sam: session SQL is authorized, no ask before it |
| 2026-11-15 | `d-both-versions-by-catalog-year-sam-2026-11-15` | A program and its Cal-GETC 2.0 version are both kept, each with its catalog year |
| 2026-11-15 | `d-college-collections-plan-sam-s661` | Sam: the #3111 plan is drawn as the College Collections Plan in the Library |
| 2026-11-15 | `d-eta-date-controls-are-chips-sam-s661` | The ETA clock's date-moving controls are chips (Sam) |
| 2026-11-15 | `d-eta-widgets-placement-sam-s661` | Sam: the College Collections ETA tops CDC, a card opens the full ETA in the side panel, the Curation ETA tops CPL Commons |
| 2026-11-14 | `sam-catalog-first-collection-2026-11-14` | Sam: catalog-first collection; nothing stops the collection bus |
| 2026-11-14 | `sam-ccn-structures-gold-standard-2026-11-14` | Sam: CCN structures are our gold standard |
| 2026-11-14 | `sam-cobix-3310-review-and-ping-2026-11-14` | Sam: review COBIx's #3310 comments, decide and tell him |
| 2026-11-14 | `sam-fact-sheet-controls-into-header-2026-11-14` | Sam: the Fact Sheet's controls move into the top bar; the title stands alone |
| 2026-11-14 | `sam-fact-sheet-no-header-logo-2026-11-14` | Sam: the Fact Sheet keeps the CPL Initiative logo; the CCC-only logo goes; guide me when the service key goes |
| 2026-11-14 | `sam-identities-apply-and-drop-2026-11-14` | Sam: apply the identities rebuild and drop the 625 held entries |
| 2026-11-14 | `sam-mid-care-goes-into-the-rewiring-2026-11-14` | Sam: an M-ID change is low stakes if its rewiring is done correctly |
| 2026-11-14 | `sam-sheet-195-answers-2026-11-14` | Sam answered Open Asks Sheet 195: re-clustering as recommended, remove the BUSI bot row, fix the CVMA rows, close #3250 |
| 2026-11-14 | `sam-sheet-197-answers-2026-11-14` | Sam's Sheet 197 answers: Honors delete and design, slice B go |
| 2026-11-14 | `sam-sheet-198-answers-2026-11-14` | Sam's answers on Open Asks Sheet 198 |
| 2026-11-13 | `sam-college-collection-not-in-cobi-2026-11-13` | Sam: the College Data Collection changes had not reached COBI |
| 2026-11-13 | `sam-commons-data-front-porch-2026-11-13` | Sam: the Commons data mock to Sky, in prod on the front porch by morning |
| 2026-11-13 | `sam-complete-data-dash-2026-11-13` | Sam: complete the college data collection dashboard |
| 2026-11-13 | `sam-cor-description-from-slos-2026-11-13` | Sam: complete course descriptions from SLOs and objectives in the COR queue |
| 2026-11-13 | `sam-data-element-dictionary-2026-11-13` | Sam: a data element dictionary for each dataset in the plan |
| 2026-11-13 | `sam-headline-counts-own-list-2026-11-13` | Sam: the headline counts a program checked against its college's own course list, with a chip and a note |
| 2026-11-13 | `sam-honors-own-mid-2026-11-13` | Sam: an Honors course gets its own M-ID, with a declared equivalence to its base course |
| 2026-11-13 | `sam-live-counts-environment-2026-11-13` | Sam: created the live-counts environment; the repository secret still exists |
| 2026-11-13 | `sam-noncredit-total-hours-2026-11-13` | Sam: the checker reads Total Hours for noncredit wherever the page prints it |
| 2026-11-13 | `sam-sheet-186-actions-may-open-prs-2026-11-13` | Sam: GitHub Actions may open pull requests in the tracker |
| 2026-11-13 | `sam-sheet-186-deploy-both-2026-11-13` | Sam: deploy docket-process and library-publish-now |
| 2026-11-13 | `sam-sheet-186-six-cases-as-recommended-2026-11-13` | Sam: all six re-clustering cases as recommended |
| 2026-11-13 | `sam-sheet-187-calgetc-34-statewide-2026-11-13` | Sam: use the statewide Cal-GETC figure of 34 units |
| 2026-11-13 | `sam-sheet-187-display-go-stands-2026-11-13` | Sam: the October 10 go for a display after a load stands, for every college |
| 2026-11-13 | `sam-sheet-188-apply-carry-basis-2026-11-13` | Sam: apply the carry-basis migration the permission check refused |
| 2026-11-13 | `sam-sheet-190-deploy-503-answer-2026-11-13` | Sam: deploy the extraction function's 503 answer |
| 2026-11-13 | `sam-three-colleges-rules-first-2026-11-13` | Sam: work the rules at Los Medanos, Monterey Peninsula and LA Valley as a priority |
| 2026-11-13 | `sam-upfocus-confidence-completeness-2026-11-13` | Sam: downfocus whether a person reviewed it; upfocus confidence and completeness; no double work for colleges |
| 2026-11-12 | `d-sheet-183-replies-2026-11-12` | Open Asks Sheet 183 answered: five fine as proposed; Sam's go to delete Sierra's ghost rows |
| 2026-11-12 | `d-sierra-ghost-rows-deleted-s642` | Sierra's ghost rows deleted: 230 rows of chatbox_credentials |
| 2026-11-12 | `nc-exhibit-count-reads-map-mode-of-learning-2026-11-12` | NC-1 counts an exhibit MAP lists with the Noncredit mode of learning (channel 5) |
| 2026-11-12 | `sam-banner-pilot-citrus-2026-11-12` | Sam: the Banner pilot is Citrus College; the three SIS pilots are final |
| 2026-11-12 | `sam-cert-title-official-name-not-mid-2026-11-12` | An M-ID title fits a credit-by-exam exhibit; an industry certification takes its official name |
| 2026-11-12 | `sam-classifier-suggests-title-in-use-2026-11-12` | The classifier should suggest the canonical title already in use |
| 2026-11-12 | `sam-district-profiles-vision-2026-11-12` | Sam: a bot per CCC district that learns its SIS, CMS and CPL coding |
| 2026-11-12 | `sam-first-display-run-go-2026-11-12` | Sam: go for the first live run of the #3190 display apply |
| 2026-11-12 | `sam-glendale-unpark-2026-11-12` | Sam: unpark Glendale and read its 2026-27 Coursedog catalog |
| 2026-11-12 | `sam-harvest-throughput-2026-11-12` | Sam: increase the harvest's throughput |
| 2026-11-12 | `sam-malone-rolls-with-funding-calls-2026-11-12` | Sam: Malone rolls with the noncredit exhibit count changes (2026-11-12) |
| 2026-11-12 | `sam-mid-reclustering-step-1-go-2026-11-12` | Go on Step 1 of the MID re-clustering test (#2962), a no-write comparison |
| 2026-11-12 | `sam-outcomes-first-mid-clustering-in-plan-2026-11-12` | Outcomes-first MID clustering goes in the moonshot plan, properly prioritized |
| 2026-11-12 | `sam-side-panel-change-related-titles-2026-11-12` | Change related titles to the statewide title from the side panel |
| 2026-11-12 | `sam-sierra-no-images-for-now-2026-11-12` | Sierra shows no images for now |
| 2026-11-11 | `d-sheet-181-replies-2026-11-11` | Open Asks Sheet 181: Sam's go on the ASE student-facing slice; nine cards as decided |
| 2026-11-11 | `sam-ase-mil-certs-and-cx-to-standards-2026-11-11` | ASE MIL1–MIL8 are ASE certifications; credit-by-exam exhibits under a cert title move to the standards title |
| 2026-11-11 | `sam-bundle-family-is-a-field-2026-11-11` | A bundle family is a field on each bundle title, not a fold |
| 2026-11-11 | `sam-cert-name-first-2026-11-11` | An exhibit based on a certification is named by the certification |
| 2026-11-11 | `sam-complete-ecosystem-crash-through-action-2026-11-11` | A complete canonical ecosystem is a good one, even if imperfect: crash through action |
| 2026-11-11 | `sam-emptied-titles-settle-without-him-2026-11-11` | Sky and COBIx settle Sam's saved rows on emptied titles without bringing them back |
| 2026-11-11 | `sam-harvest-next-steps-tonight-2026-11-11` | The queue takes the harvest side session's Next 1 to 4 tonight |
| 2026-11-11 | `sam-ic-exhibits-go-to-cert-title-2026-11-11` | Industry-certification exhibits under a "standards" title go to the cert title |
| 2026-11-11 | `sam-pierce-drop-was-its-own-cleanup-2026-11-11` | The Pierce transcribed-units drop was the college cleaning up its own batch upload; no note to ITPI |
| 2026-11-11 | `sam-the-only-failure-is-not-moving-forward-2026-11-11` | The only failure is not moving forward |
| 2026-11-11 | `sam-web-search-on-anomalies-2026-11-11` | When an anomaly or unknown turns up, search the web before asking a person |
| 2026-11-08 | `sam-sheet-171-rulings-2026-11-08` | Sheet 171: the ranking lag accepted, the key sketch merged, the anchor re-key as proposed |
| 2026-11-08 | `sam-sheet-173-descriptions-2026-11-08` | Sam: confirm the CCR seed disciplines with course descriptions, SLOs and objectives, TOP alongside |
| 2026-11-07 | `d-nc-cip-category-table` | A confirmed noncredit CIP category is saved in a gated table |
| 2026-11-07 | `d-security-step3-applied` | Security step 3 applied: a TMC draft can be changed only from the browser that saved it |
| 2026-11-03 | `sam-the-list-is-the-commons-workspace-2026-11-03` | The List becomes each common reference's one workspace: action cards above it, folded with a one-line of counts, a side panel per row; the original views retire |
| 2026-11-02 | `sam-catalog-commons-mock-and-naming-2026-11-02` | Sam: the Catalog Commons mock, a Skills register, course objectives, and an open title |
| 2026-11-02 | `sam-ccc-commons-working-name-2026-11-02` | The Catalog Commons is the CPL Commons, for now; each card is a Common reference; the design is locked |
| 2026-11-02 | `sam-coord-command-2026-11-02` | Sam: a /coord command tells live sessions this one is running |
| 2026-11-02 | `sam-csm-workspace-every-activity-2026-11-02` | Sam: a CSM workspace for funding comms, to extend to MAP onboarding and the activity cards |
| 2026-11-02 | `sam-library-full-remediation-no-confirmation-2026-11-02` | Sam: remediate any file type, fully, without confirming each element; then show what was remediated for edits |
| 2026-11-02 | `sam-sheet-154-rulings-2026-11-02` | Sheet 154: deploy Sierra's statewide JST answer; count 152 statewide credentials for ESS outcome 2 |
| 2026-11-02 | `sam-sheet-155-rulings-2026-11-02` | Sam's Sheet 155 ruling: restore CCSF and College of the Desert to the funding join |
| 2026-11-02 | `sam-sheet-156-try-alternate-routes-2026-11-02` | Sam on Sheet 156: try the catalog, schedule and directory before his upload |
| 2026-11-02 | `sam-sheet-158-rulings-2026-11-02` | Sheet 158: map, malone, rename (the refused colleges stay with MAP; the CPL Commons ports in Malone's look; the side menu reads CPL Commons) |
| 2026-11-01 | `sam-courses-list-in-coci-lookup-2026-11-01` | The Courses List lives in COCI Lookup |
| 2026-11-01 | `sam-exhibits-list-kept-groups-2026-11-01` | Exhibits List: groups a reviewer keeps, titles moved between them |
| 2026-11-01 | `sam-lists-full-width-scroll-when-needed-2026-11-01` | Every List view spans the window; the table scrolls sideways only when needed |
| 2026-11-01 | `sam-sheet-151-vpbs-2026-11-01` | VP Administrative Services counts as VPBS in the contacts harvest |
| 2026-11-01 | `sam-slo-hints-and-nightly-harvest-2026-11-01` | Yes to SLO hints in the Exhibits List and the SLO read nightly |
| 2026-10-31 | `sam-exhibits-review-back-accept-all-2026-10-31` | Sam: the Exhibits review card needs Back, Accept all proposed titles, Change to Proposed Title first, the local title in bold |
| 2026-10-31 | `sam-funding-requester-context-and-email-2026-10-31` | Sam: requester MAP role, a title lookup for Other, the landing-page listing; one response email from the CPL Initiative team with the logo |
| 2026-10-31 | `sam-sheet-147-rulings-2026-10-31` | Sam's Open Asks Sheet 147 rulings on the CER redesign |
| 2026-10-31 | `sam-sheet-148-rulings-2026-10-31` | Sheet 148: the Credential Catalog, linked; CER and EACR retired |
| 2026-10-31 | `sam-sheet-149-rulings-2026-10-31` | Sheet 149: the AP fold, and a routine runs the rules added in the Exhibits tab |
| 2026-10-30 | `sam-cer-aligned-course-names-the-exhibit-2026-10-30` | CER: an aligned M-ID (or C-ID, CCN) names a held course exhibit |
| 2026-10-30 | `sam-cer-issuer-and-training-sites-2026-10-30` | CER: one issuer, many training sites, both set from the credential |
| 2026-10-30 | `sam-chancellor-address-gentle-high-end-2026-10-30` | The Chancellor's address takes the gentle high-end treatment |
| 2026-10-30 | `sam-funding-row-submitted-chip-accept-2026-10-30` | Sam: a submitted chip on college rows, and Accept there, for participation and the NC Lead attestation |
| 2026-10-30 | `sam-sheet-142-rulings-2026-10-30` | Sam's Open Asks Sheet 142 rulings |
| 2026-10-30 | `sam-sheet-146-rulings-2026-10-30` | Sam's Sheet 146 rulings: the address is his and Malone's, the floor update pasted, Accept's email through Microsoft 365 |
| 2026-10-29 | `sam-college-names-editor-map-team-2026-10-29` | Sam: build the college short-name editor in the College Identity tab, MAP team only |
| 2026-10-29 | `sam-expend-deadline-dec-2028-and-eight-faqs-2026-10-29` | Sam: the deadline to expend funding is December 2028, and eight new funding FAQs |
| 2026-10-29 | `sam-funding-faq-groups-and-sierra-2026-10-29` | The funding FAQ in six groups, and Sierra answers from it |
| 2026-10-29 | `sam-funding-phone-asks-2026-10-29` | Sam's phone asks for the funding page: one narrated video opened filling the window, its way back to the public page |
| 2026-10-29 | `sam-library-file-from-the-start-2026-10-29` | A file is in the Library from the start |
| 2026-10-29 | `sam-library-remediation-drafts-by-default-2026-10-29` | Remediation drafts every picture first |
| 2026-10-29 | `sam-library-screenshots-alt-text-by-claude-2026-10-29` | Sam: the Library's remediation reads screenshots and drafts alt text |
| 2026-10-29 | `sam-map-load-10pm-pacific-2026-10-29` | Sam: the MAP Custom Report load runs at 10 PM Pacific |
| 2026-10-29 | `sam-remediation-removes-empty-boxes-2026-10-29` | Remediation removes empty boxes and keeps the title box, drafted and off the slide |
| 2026-10-29 | `sam-remediation-slides-beside-items-2026-10-29` | Remediation draws the slides beside every item that names one |
| 2026-10-29 | `sam-remediation-title-boxes-and-notes-2026-10-29` | Remediation adds a title box to every slide that has none, and asks what to do with a deck's notes |
| 2026-10-29 | `sam-remediation-toward-co-certification-2026-10-29` | Remediation counts down to the CO review |
| 2026-10-29 | `sam-share-menu-public-funding-2026-10-29` | Public funding page in Share |
| 2026-10-29 | `sam-sheet-140-rulings-2026-10-29` | Sam's Sheet 140 rulings: NOVA reporting is the 2025-2026 funding's; the new funding reports on the Dashboard; Unit sources stays internal |
| 2026-10-28 | `sam-apportionment-in-funding-faq-2026-10-28` | Sam: the FAQ names the apportionment procedure, because funding through it can get buried at colleges |
| 2026-10-28 | `sam-funding-awaiting-cpl-initiative-confirmation-2026-10-28` | Sam: a waiting funding request reads Awaiting CPL Initiative Confirmation |
| 2026-10-28 | `sam-funding-film-his-script-draft-6-2026-10-27` | Sam: the narrated funding film speaks his own script (Draft 6), with the period and the Noncredit CPL Lead |
| 2026-10-28 | `sam-funding-nc-portion-reason-2026-10-28` | Sam: why noncredit's portion of the funding is 15 percent |
| 2026-10-28 | `sam-funding-noce-district-domain-2026-10-28` | Sam: NOCE staff may confirm and attest from the district's nocccd.edu |
| 2026-10-28 | `sam-funding-procedure-not-proposed-2026-10-28` | Sam: the FAQ says the funding procedure, never proposed |
| 2026-10-28 | `sam-funding-tab-asks-s506-2026-10-28` | Sam's funding-tab asks of 2026-10-28: attest word placement, gray boxes, Confirm size, memo TBA, the version's place, one text section |
| 2026-10-28 | `sam-map-links-open-non-military-card-2026-10-28` | MAP links open the exhibit's own Non-Military card (View=Non-Military) |
| 2026-10-28 | `sam-request-adopt-label-2026-10-28` | The adopt link reads Request Adopt |
| 2026-10-28 | `sam-sheet-138-faq-rulings-2026-10-28` | Sam's Sheet 138 rulings: the funding FAQ, his words on seven cards, card 8 left out |
| 2026-10-28 | `sam-statute-link-leaves-section-title-2026-10-28` | Sam: the priorities title's statute link moves to the section's first line |
| 2026-10-27 | `sam-film-recorded-piano-approved-2026-10-27` | Sam approves the recorded piano for the funding film; tempo up a bit |
| 2026-10-27 | `sam-funding-hide-my-institution-ruled-2026-10-27` | Sam: hide the public funding page's My Institution view and keep its code; a college-row link to My College or CPL Pathways comes later |
| 2026-10-27 | `sam-funding-public-domain-check-csm-accept-2026-10-27` | Sam proposes: a college/district domain check at submit, then a MAP team CSM accepts or denies, and acceptance confirms and sends the confirmation email |
| 2026-10-27 | `sam-funding-public-review-magic-link-2026-10-27` | Sam: the public funding requests are accepted or denied by a magic-link reviewer, in place of the team phrase |
| 2026-10-27 | `sam-funding-public-review-rulings-2026-10-27` | Sam: anyone with the team phrase accepts or denies public funding requests; build it before Friday's Summit |
| 2026-10-27 | `sam-sheet-134-rulings-2026-10-27` | Sam's Sheet 134 rulings: the Could Adopt chip names MAP's builder; build the MAP link on CPL Pathways, My College and CER, Sierra next |
| 2026-10-27 | `sam-sheet-136-rulings-2026-10-27` | Sam's Sheet 136 rulings: re-read scenes 5 to 7; Sierra reads the asker from the question; Ask stays |
| 2026-10-27 | `sam-sierra-tweaks-2026-10-27` | Sam's Sierra tweaks: no header row, advise on the Ask button, test whether the audience pick changes her, links on every reference, full links in Suggest wording |
| 2026-10-26 | `sam-commons-figures-match-todo-2026-10-26` | Sam, to do later: every tab's figures on the Commons must match the Commons summaries |
| 2026-10-26 | `sam-funding-nc-attestation-form-asks-2026-10-26` | Sam's funding-tab asks: the noncredit attestation in his words, the Lead's type, assignment and meetings, aligned conditions, (CR) credit rows |
| 2026-10-26 | `sam-funding-public-header-asks-2026-10-26` | Sam's public funding page asks: one Resource Links drop-down, the controls in the header, Edit off the public view, the Sierra chip, the Library off |
| 2026-10-26 | `sam-hold-m365-connector-rccd-approval-2026-10-26` | Sam: hold the Microsoft 365 connector until RCCD's admin approves it |
| 2026-10-26 | `sam-library-regenerate-and-consolidate-ask-2026-10-26` | Sam: Regenerate a visual when he adds a document or a note, generate a new one from an uploaded document, and consolidate the Library and CPL Opportunity procedures and sites |
| 2026-10-26 | `sam-s482-film-asks-2026-10-26` | Sam's S482 film asks: a softer Summit greeting, "for" two outcomes, the NC Lead in the funding film, centered numbers, the DSP redo |
| 2026-10-26 | `sam-s482-frame-what-is-possible-2026-10-26` | Sam: frame a field-facing visual around what is possible, never what is missing |
| 2026-10-26 | `sam-s483-visual-links-sierra-contacts-2026-10-26` | Sam: visuals get a Links menu with plain descriptions, the Ask Sierra chip, and named contacts on both sides (public, with emails) |
| 2026-10-26 | `sam-sheet-129-rulings-2026-10-26` | Sam's Sheet 129 rulings: the proposed memo opening (his paste); ELL IET and DSP Version 2 become the public copies |
| 2026-10-26 | `sam-sheet-131-rulings-2026-10-26` | Sam's Sheet 131 rulings: a daytime Library run every two hours; the college visuals move under library/; S486's and S489's harvest readings stand |
| 2026-10-26 | `sam-sheet-132-rulings-2026-10-26` | Sam's Sheet 132 rulings: build Suggest wording, move the naming rule into Sierra's built-in instructions, keep the four corrections |
| 2026-10-26 | `sam-sheet-133-rulings-2026-10-26` | Sam's Sheet 133 replies: keep Step 1's words; find the narration the funding film already had |
| 2026-10-26 | `sam-sierra-instruction-wording-help-ask-2026-10-26` | Sam asks for a way to analyze an instruction he adds to Sierra Training and suggest better wording |
| 2026-10-26 | `sam-sierra-no-internal-tool-names-2026-10-26` | Sam: Sierra uses what the internal tools hold but never names them or sends a reader to a page the reader cannot open |
| 2026-10-26 | `sam-summit-accessibility-ask-2026-10-26` | Sam: the public funding page and every view it links to fully accessible and mobile friendly before the 7th Annual CPL Summit (Fri 2026-10-30) |
| 2026-10-25 | `sam-funding-page-library-look-sierra-light-2026-10-25` | Sam: the public funding page takes the public library's look with a tighter, editable Contents; Sierra's side bar opens Light without About Sierra |
| 2026-10-25 | `sam-funding-page-light-only-2026-10-25` | Sam: the public funding page stays Light only; no dark palette and no Light/Dark words in its header |
| 2026-10-25 | `sam-funding-table-two-columns-2026-10-25` | Sam: the College table keeps two funding columns, Max Funds and Curr Funds; Base/Cap chips left of the amounts; Confirm links right-aligned |
| 2026-10-25 | `sam-noncredit-cpl-lead-strike-team-retired-2026-10-25` | Sam: the noncredit condition names the Noncredit CPL Lead; the strike-team checkbox goes |
| 2026-10-25 | `sam-public-pieces-on-github-pages-2026-10-25` | Sam: public library pieces that open at claude.ai move to GitHub Pages under the tracker's library/ |
| 2026-10-25 | `sam-report-fold-timeline-order-2026-10-25` | Sam: the Reporting box folds behind a Report link naming the nearest unsubmitted deadline; the timeline reads in date order |
| 2026-10-25 | `sam-s480-funding-chips-library-requests-2026-10-25` | Sam's S480 asks: NC label, outcome chips, Serves on P3 and P4, the guide and change requests in the Library |
| 2026-10-25 | `sam-sheet-127-twelve-2026-10-25` | Sam confirmed twelve of the thirteen NC-1 credential pairs; ServSafe stays proposed (Sheet 127, twelve) |
| 2026-10-25 | `sam-supabase-no-constant-approvals-2026-10-25` | Sam: sessions hold full Supabase permissions and should work without constant approvals (2026-10-25) |
| 2026-10-24 | `sam-ask-sierra-chip-sidebar-2026-10-24` | Sam asks for an Ask Sierra chip that opens a Sierra side bar when clicked; next session builds it |
| 2026-10-24 | `sam-ask-sierra-cobi-library-tab-too-2026-10-24` | Sam: the Ask Sierra chip goes on COBI's Library tab too, and above all on the public library site |
| 2026-10-24 | `sam-ask-sierra-library-first-bottom-right-2026-10-24` | Sam: the Ask Sierra chip and side bar go on the public library first, as one script any page can load, the chip in the bottom-right corner |
| 2026-10-24 | `sam-nc-cards-cabrillo-map-roles-2026-10-24` | Sam's four noncredit asks: editable NC cards, Cabrillo measured rather than attested, a Noncredit CPL Lead MAP role, MAP roles for CPL Coordinator and NC CPL Lead |
| 2026-10-24 | `sam-public-urls-cplinitiative-alias-2026-10-24` | Sam asks for a cplinitiative alias in place of claude.ai/artifact links on every public surface |
| 2026-10-24 | `sam-sheet-124-rulings-2026-10-24` | Sam's Sheet 124 rulings: he attaches the toolkit photos himself; the IT and AI credentials deck comes off the public library |
| 2026-10-24 | `sam-sheet-125-rulings-2026-10-24` | Sam's Sheet 125 rulings: NC-2 counts from COCI once the guidance names the course, attested until then; he takes the MAP roles request himself |
| 2026-10-24 | `sam-sheet-126-rulings-2026-10-24` | Sam's Sheet 126 rulings: the Fact Sheet and the funding page move onto the Ask Sierra side bar; the public pages that follow the device open Light |
| 2026-10-24 | `sam-sierra-library-look-no-paintings-2026-10-24` | Sam: Sierra beside the new library look is incongruous; he is thinking of no paintings and a simpler look so she works as a side bar, and asks to align her with the library while preserving her basics |
| 2026-10-24 | `sam-sierra-sidebar-asks-resize-library-prompt-2026-10-24` | Sam: resizable side bar; Sierra must read the public library's visuals; her footer gets the CPL Initiative logo; prompt for the audience only after Ask |
| 2026-10-23 | `sam-letters-tab-becomes-communications-register-2026-10-23` | Sam: the Letters tab becomes the register for every communication, with contacts by role and current figures |
| 2026-10-23 | `sam-library-kind-visual-beside-document-2026-10-23` | Sam: the Library gains a Kind visual (a page opened in a browser) beside document (Word, PDF) |
| 2026-10-23 | `sam-library-public-listing-with-team-phrase-2026-10-23` | Sam: the team phrase may list a Library piece publicly, not only a reviewer sign-in |
| 2026-10-23 | `sam-sheet-115-rulings-2026-10-23` | Sam's Sheet 115 rulings: remove the 25 older-build program records and Victor Valley's two; keep Scenario 4's noncredit gate and the standalone condition list as built |
| 2026-10-23 | `sam-sheet-118-rulings-2026-10-23` | Sam, Open Asks Sheet 118: standing, keep, keep, keep the range, writer, keep the JST sentence, President, fold |
| 2026-10-23 | `sam-sheet-118-rulings-harvest-cards-2026-10-23` | Sam's Sheet 118 rulings: older-build program records leave at each wave with a receipt (standing); Hartnell's Local GE 23 and Cal-GETC 34 kept |
| 2026-10-23 | `sam-sheet-120-rulings-2026-10-23` | Sam, Open Asks Sheet 120: narrow; library; five types with an Other choice; show; onestep; template; backfill |
| 2026-10-23 | `sam-sheet-121-rulings-2026-10-23` | Sam, Open Asks Sheet 121: fold the Knowledge Base tab into the Library with the KB-note rule; the Coordinator Guide files attached next session; the ELL IET notice text sent |
| 2026-10-23 | `scenario-4-published-by-sam-2026-10-23` | Sam published Scenario 4 on the Implementation Funding tab, 2026-10-23 22:06Z |
| 2026-10-22 | `map-no-card-link-copy-id-2026-10-21` | Could Adopt copies the exhibit ID; Sam asked Malone for a search link |
| 2026-10-22 | `sam-build-scenario-4-go-2026-10-22` | Sam: "go ahead and build Scenario 4" (the noncredit outcomes lane, from the Sheet 113 and 114 rulings) |
| 2026-10-22 | `sam-cpl-pathways-search-and-alpha-2026-10-22` | Sam: a search box after the college on CPL Pathways, and the Pathway list in alphabetical order |
| 2026-10-22 | `sam-fold-step2-go-2026-10-22` | Sam: go on step 2 of folding My College into CPL Pathways |
| 2026-10-22 | `sam-fold-step3-menu-2026-10-22` | Sam: go on step 3; My College is off the side menu |
| 2026-10-22 | `sam-noncredit-funding-outcomes-2026-10-22` | Sam: the noncredit share keeps its FTES sizing and releases on outcomes a noncredit program controls, since the LocID2 origination flag is not coming for a while |
| 2026-10-22 | `sam-sheet-112-program-mapper-later-2026-10-22` | Open Asks Sheet 112 answered: the Program Mapper vendor ask waits (later) |
| 2026-10-22 | `sam-sheet-113-rulings-2026-10-22` | Sam's Sheet 113 rulings: the exhibits target floor 2 / 5% of CDCP / cap 10; no small-program threshold; COBI takes the attestation before MAP carries the role; cards 1 and 3 wait on more analysis |
| 2026-10-22 | `sam-sheet-114-rulings-2026-10-22` | Sam's Sheet 114 rulings: exhibits and the CPL portfolio course are the two funded noncredit outcomes, students reported; four counting channels; the course chaptered by end of Year 1; the CCCID path held as a long-term CCCApply integration request |
| 2026-10-21 | `sam-pdf-wait-40-minutes-2026-10-21` | Sam: a whole-catalog PDF may wait 40 minutes |
| 2026-10-20 | `sam-annual-goals-no-total-fold-gray-2026-10-20` | Annual Goals: no Total, folded |
| 2026-10-20 | `sam-claude-artifacts-go-in-library-2026-10-20` | Sam: shareable Claude artifacts get a Library record, routinely |
| 2026-10-20 | `sam-decision-sheets-auto-mark-2026-10-20` | Auto-mark the recommendation |
| 2026-10-20 | `sam-funding-page-jst-help-video-2026-10-20` | Funding page: JST counts, help, two-priority film |
| 2026-10-20 | `sam-funding-view-first-my-institution-2026-10-20` | Sam: the funding page asks for the view first (All Institutions / My Institution), then the institution; the outcome cards follow it |
| 2026-10-20 | `sam-pilot-benefit-is-their-ctdl-2026-10-20` | Sam: our pulls beat CE's; the pilot's benefit is their CTDL and the data they hold that we lack |
| 2026-10-20 | `sam-sheet-102-rulings-2026-10-20` | Sam's Sheet 102 rulings: a private exchange Malone runs, CE's ten at once, a Linked step, the CCR held, WestEd as reviewers, three decision rights |
| 2026-10-20 | `sam-sheet-103-ruling-2026-10-20` | Sam's Sheet 103 ruling: confirm the 44 AGRI identities Jev placed in a C-ID family twice over |
| 2026-10-20 | `sam-sheet-104-rulings-2026-10-20` | Sam's Sheet 104 rulings: the ten forestry courses move to Forestry/Natural Resources, the four wine courses to Agricultural Production |
| 2026-10-20 | `sam-sheet-108-rulings-2026-10-20` | Sheet 108: all five as recommended |
| 2026-10-19 | `sam-ctdl-partners-cobi-authoritative-2026-10-19` | Sam: code instructional data in CTDL with Credential Engine and WestEd, and keep COBI authoritative |
| 2026-10-19 | `sam-funding-interface-five-asks-2026-10-19` | Sam: the memo leads with SB 135 and is editable; the film follows live figures; Step 2 view in the Step 1 box; two reset controls retired; Scenario beside Project |
| 2026-10-19 | `sam-sheet-100-dedupe-pasted-2026-10-19` | Sam (Open Asks Sheet 100): the duplicate ladder rows removed, the unique index in place |
| 2026-10-19 | `sam-sheet-101-ruling-2026-10-19` | Sam (Open Asks Sheet 101): AUTB M1071 Import Body Customizing returns to Auto Body Technology, one discipline field, no re-key |
| 2026-10-19 | `sam-sheet-97-second-reader-grok-2026-10-19` | Sam's Sheet 97 ruling: build a second reader with xAI's Grok over the harvest records that fail a machine check |
| 2026-10-19 | `sam-sheet-98-rulings-2026-10-19` | Open Asks Sheet 98 answered: remove Taft's 38661 row; the second reader on ice |
| 2026-10-19 | `sam-sheet-99-rulings-2026-10-19` | Sam's Sheet 99 rulings: the CSR pair reads settled; the cohort confirm on; AUTB takes AGAB; the agriculture sitting; hide the validate stage; rename the Title 5 names |
| 2026-10-18 | `rule-settlement-saves-at-the-rules-word-2026-10-18` | A rule's settlement saves at the rule's word |
| 2026-10-18 | `sam-approves-commons-mockup-collapse-2026-10-18` | Sam approved the Commons mock-up and asked for per-row collapse and a Collapse all control |
| 2026-10-18 | `sam-cer-procedures-automate-curation-2026-10-18` | Sam: run the CER on procedures he adds; make the tab as simple as possible |
| 2026-10-18 | `sam-commons-dash-one-tracking-system-2026-10-18` | Sam: one tracking system for every common project, gathered in a Commons dash |
| 2026-10-18 | `sam-sheet-94-rulings-2026-10-18` | Sam's Sheet 94 rulings |
| 2026-10-18 | `sam-sheet-95-rulings-2026-10-18` | Sam's Sheet 95 rulings: build the Commons in order, with Common Subjects; Sierra quotes complete records |
| 2026-10-18 | `sam-sheet-96-rulings-2026-10-18` | Sam's Sheet 96 ruling: a rule procedure's settlement saves at the rule's word, the course-identity rule's 0.8 included |
| 2026-10-17 | `sam-catalog-files-release-de-anza-2025-26-2026-10-17` | catalog-files release made; De Anza filed as 2025-26 PDF with its spring 2026 addendum |
| 2026-10-17 | `sam-my-college-sierra-public-style-2026-10-17` | My College's Sierra and Sierra AI take the public Sierra page's style |
| 2026-10-17 | `sam-sheet-29-revised-refusal-workarounds-2026-10-17` | Sheet 29 revised: a person may fetch a refused catalog by hand, and the CO may ask for access |
| 2026-10-17 | `sam-trust-procedures-no-per-item-approval-2026-10-17` | Harvest calls proceed on their procedures; held writes go through supabase-migrate, not to Sam as pastes |
| 2026-10-16 | `sam-my-college-sierra-ai-format-2026-10-16` | Sam: My College's Sierra in Sierra AI's format |
| 2026-10-16 | `sam-sheet-85-rulings-2026-10-16` | Sam's Sheet 85 rulings |
| 2026-10-16 | `sam-sierra-one-assistant-2026-10-16` | One Sierra: retire the old assistant into Sierra AI, losing nothing |
| 2026-10-15 | `sam-my-college-funding-view-asks-2026-10-15` | Sam: the My College view of funding drops the project dashboard, edits like the explainer, and leads with the college |
| 2026-10-15 | `sam-one-public-funding-view-ask-2026-10-15` | Sam: consolidate the Public, Explainer and My College views into one Public view |
| 2026-10-15 | `sam-one-public-page-calls-2026-10-15` | Sam's eight calls on the one public funding page |
| 2026-10-14 | `sam-confirms-find-procedure-gaps-2026-10-14` | Sam: the confirm step finds procedure gaps, then retires |
| 2026-10-14 | `sam-funding-noncredit-portion-and-boxes-2026-10-14` | Sam: a noncredit percentage dial, and the explainer's three boxes on one row with a credit/noncredit split and editable words |
| 2026-10-14 | `sam-nc-portion-15-on-scenario-3-copy-2026-10-14` | Sam tries 15% noncredit on a copy |
| 2026-10-14 | `sam-prh-filters-progress-first-no-sierra-2026-10-14` | Sam: the Program requirements tab opens on Progress, loses its Sierra window, and filters Records with dropdowns |
| 2026-10-14 | `sam-pvc-19-reread-now-2026-10-14` | Sam: re-read Palo Verde's 19 now |
| 2026-10-14 | `sam-reconcile-pass-after-harvest-2026-10-14` | Sam: a reconcile pass searches the catalog text after the harvest |
| 2026-10-14 | `sam-sheet-81-rulings-2026-10-14` | Open Asks Sheet 81 answered: count, adt, extract, public, extract |
| 2026-10-14 | `sam-sheet-82-rulings-2026-10-14` | Open Asks Sheet 82 answered |
| 2026-10-14 | `sam-slo-links-on-course-listings-2026-10-14` | Sam: the harvested SLOs get a link on each course listing |
| 2026-10-13 | `sam-coci-mismatch-flags-for-colleges-2026-10-13` | Sam: list the catalog as printed, flag COCI mismatches with details; the larger flag boxes are for colleges to correct |
| 2026-10-13 | `sam-records-load-by-college-filter-2026-10-13` | Load records by a college/district filter; attention links must work without it |
| 2026-10-13 | `sam-sheet-72-card-1-paste-2026-10-13` | Sam (Open Asks Sheet 72 card 1): he pastes the course_outcomes table himself |
| 2026-10-13 | `sam-sheet-72-card-4-team-phrase-too-2026-10-13` | Sam: Move opens to the team phrase too (Sheet 72 card 4) |
| 2026-10-13 | `sam-sheet-72-rulings-2026-10-13` | Sam: Sheet 72, the recommendations stand |
| 2026-10-13 | `sam-sheet-73-card-1-keep-reviewer-only-2026-10-13` | Sam (Open Asks Sheet 73 card 1): keep Move reviewer-only |
| 2026-10-13 | `sam-sheet-75-annual-goals-rulings-2026-10-13` | Sam (Open Asks Sheet 75): drop 4.7's Activity 1 link; show adds at once and queue the rebuild; official rows removable by a reviewer |
| 2026-10-13 | `sam-sheet-77-rulings-2026-10-13` | Open Asks Sheet 77 answered |
| 2026-10-13 | `sam-whole-harvest-measure-and-optional-college-confirm-2026-10-13` | Sam: one overall measure of the whole harvest; the confirm step becomes an optional college confirm later |
| 2026-10-12 | `sam-annual-goals-rulings-2026-10-12` | Sam: Annual Goals rulings — add 3.9, move 1.1.2 to 4.2.1, Refresh drafts he approves, counting notes wired everywhere |
| 2026-10-12 | `sam-build-painting-gallery-2026-10-12` | Sam: build the painting gallery, and add more California plein air paintings |
| 2026-10-12 | `sam-capture-cor-system-link-2026-10-12` | Sam: the harvest procedures also capture each college's course outline of record (COR) system link, for SLOs |
| 2026-10-12 | `sam-deploy-7c-fix-when-ab-clean-2026-10-12` | Sam: fix Sierra 7c, deploy when the A/B is clean |
| 2026-10-12 | `sam-go-miramar-mesa-extraction-2026-10-12` | Sam: extract San Diego Miramar and San Diego Mesa |
| 2026-10-12 | `sam-next-colleges-sdcity-chaffey-2026-10-12` | Sam: the harvest reads San Diego City and Chaffey next, both captured now |
| 2026-10-12 | `sam-sheet-67-card-1-every-record-from-table-2026-10-12` | Sam (Sheet 67 card 1): every program record is public, read from the table, each unchecked one marked |
| 2026-10-12 | `sam-sheet-68-card-2-remove-lbcc-38542-2026-10-12` | Sam (Sheet 68 card 2): remove Long Beach City 38542 |
| 2026-10-12 | `sam-sheet-70-rulings-2026-10-12` | Sam (Open Asks Sheet 70): course outline fields by migration; sign-in recorded, look for other outcome sources; every course in the loaded records |
| 2026-10-11 | `sam-full-lbcc-read-after-trial-2026-10-11` | Sam: read all of Long Beach City after the 12-program trial |
| 2026-10-11 | `sam-full-lbcc-read-if-trial-2-passes-2026-10-11` | Sam: read all of Long Beach City if the second 12-program trial passes |
| 2026-10-11 | `sam-lbcc-74-first-2026-10-11` | Sam: take Long Beach City's 74 first: fix page matching, a sitemap-only read, then the 11 |
| 2026-10-11 | `sam-lbcc-raise-timeout-rerun-2026-10-11` | Sam: raise the college read's timeout and re-run Long Beach City if the full read runs out of time |
| 2026-10-11 | `sam-load-display-lbcc-after-full-read-2026-10-11` | Sam: load and display Long Beach City when the full read lands |
| 2026-10-11 | `sam-mtsac-sample-reading-rules-2026-10-11` | Sam read the ten Mt. San Antonio records: four confirmed, six need a fix, and five rules for every future program |
| 2026-10-11 | `sam-nc-equivalent-units-lecture-rate-2026-10-11` | Sam: estimated equivalent units for noncredit hours use the lecture rate (16-18 hours a unit), for estimating only |
| 2026-10-11 | `sam-no-sierra-equivalent-units-2026-10-11` | Sam: Sierra never cites equivalent units for noncredit hours |
| 2026-10-11 | `sam-noncredit-hours-equivalent-units-2026-10-11` | Sam: show noncredit hours as equivalent units (Carnegie conversion), noted as equivalent, not awarded |
| 2026-10-11 | `sam-records-review-flow-split-auto-advance-2026-10-11` | Sam: open Side by side on click-in, close and go to the next record after Confirm or Save note, and drop the COBI tab flash |
| 2026-10-11 | `sam-retired-version-pointer-not-a-flag-2026-10-11` | Sam: a program pointing at a retired version of a course the college still offers is on the list, not a flag |
| 2026-10-11 | `sam-sheet-61-rulings-lbcc-rules-remove-39120-2026-10-11` | Sam (Sheet 61): Long Beach City reads once the extraction carries rules 4 and 5; Riverside City 39120 is removed |
| 2026-10-11 | `sam-sheet-62-remove-wrong-page-rows-2026-10-11` | Sam (Sheet 62 card 1): remove the 18 live records that read another program's page |
| 2026-10-11 | `sam-sheet-63-keep-hours-16-2026-10-11` | Sam (Sheet 63 card 1): keep hours / 16 to the half unit for noncredit equivalent units |
| 2026-10-11 | `sam-sheet-65-card-2-every-record-marked-2026-10-11` | Sam (Sheet 65 card 2, on the sheet): every program record shows, marked not yet confirmed; differs from his chat answer |
| 2026-10-11 | `sam-sheet-65-card-2-read-from-table-2026-10-11` | Sam (Sheet 65 card 2): CPL Pathways reads a program's record from the table when opened |
| 2026-10-11 | `sam-sheet-66-card-1-v2030-one-set-2026-10-11` | Sam (Sheet 66 card 1): one set of Vision 2030 goal figures for the tab and the annual report |
| 2026-10-11 | `sam-split-long-program-into-two-calls-2026-10-11` | A program too long for one extraction call is read in two calls |
| 2026-10-10 | `sam-cerritos-sample-confirmed-reading-room-2026-10-10` | Sam confirmed the Cerritos sample; asks: a check on finished calls, side by side by default, and a catalog window nothing covers |
| 2026-10-10 | `sam-display-5be5-go-and-approved-programs-2026-10-10` | Sam: apply display build 5be53871ebf4, and read Approved programs too |
| 2026-10-10 | `sam-rccd-go-sheet-59-card-1-2026-10-10` | Sam: RCCD's three colleges read next (Open Asks Sheet 59 card 1, as proposed) |
| 2026-10-10 | `sam-remove-eight-dropped-rows-sheet-60-2026-10-10` | Sam: remove the eight program records the Approved re-reads no longer carry (Sheet 60 card 1) |
| 2026-10-10 | `sam-standing-go-display-builds-2026-10-10` | Sam: a standing go for each display build that follows a college load |
| 2026-10-09 | `sam-answer-calls-on-the-card-2026-10-09` | Sam: a call on the Progress view should take his answer on the card itself |
| 2026-10-09 | `sam-explainer-sections-editable-2026-10-09` | Sam: make the funding explainer's typed sections editable from the tab |
| 2026-10-09 | `sam-fact-sheet-first-light-looks-great-2026-10-09` | Sam: the Fact Sheet on First Light "looks great" (the port goes ahead) |
| 2026-10-09 | `sam-mock-up-fact-sheet-first-light-2026-10-09` | Sam: mock up the Fact Sheet on First Light |
| 2026-10-09 | `sam-port-veteran-map-2026-10-09` | Sam: port the veteran map |
| 2026-10-09 | `sam-records-find-a-record-2026-10-09` | Sam: the Records view gets a search, a Waiting on your reading filter, and each card's course count |
| 2026-10-09 | `sam-roep-phase2-cerritos-first-2026-10-09` | Sam: Phase 2 of the Catalog ROEP harvest starts with every Cerritos program |
| 2026-10-09 | `sam-todo-button-and-side-by-side-2026-10-09` | Sam: a button to his to-dos at the front of Program Requirements, and the side by side view |
| 2026-10-08 | `sam-calls-link-from-the-tab-2026-10-08` | Sam: a call on the Progress view links where he answers it and where he sees the item |
| 2026-10-08 | `sam-cpl-pathways-college-selector-2026-10-08` | Sam: CPL Pathways needs a college selector ahead of the pathway selector |
| 2026-10-08 | `sam-cpllibrary-sharepoint-folder-2026-10-08` | Sam made the CPLLibrary folder in the MAP team's SharePoint site |
| 2026-10-08 | `sam-roep-headline-for-chancellor-2026-10-08` | Sam: a two-number ROEP headline for the Chancellor |
| 2026-10-08 | `sam-sheet50-rulings-2026-10-08` | Sam's Open Asks Sheet 50: flag mismatches and confirm from the tab; accept a mostly-listed map; settle refused maps |
| 2026-10-07 | `sam-roep-progress-view-2026-10-07` | Sam: a workflow dashboard to monitor the catalog ROEP harvest, run by the CPL Queue routine |
| 2026-10-07 | `sam-sheet47-rulings-2026-10-07` | Sam, open-asks sheet 47: routine fixed, load both, the map's least counts, one Library record per series |
| 2026-10-06 | `sam-calbright-one-of-116-2026-10-06` | Sam: Calbright counts among the 116; the $50,000 grants card keeps its three noncredit programs |
| 2026-10-06 | `sam-industry-cert-credit-is-for-the-cert-2026-10-06` | Sam: credit colleges award CPL for the industry certification a noncredit learner earns, never for the noncredit instruction |
| 2026-10-06 | `sam-summit-drop-noce-claim-2026-10-06` | Sam: drop the NOCE claim from the Summit deck |
| 2026-10-06 | `sam-summit-film-greeting-and-celebration-2026-10-06` | Sam: the Noncredit Summit film opens on his greeting and a celebratory line leads the funding |
| 2026-10-06 | `sam-summit-film-narrator-unnamed-2026-10-06` | Sam: the Noncredit Summit film's narrator goes unnamed |
| 2026-10-06 | `sam-summit-film-new-voice-2026-10-06` | Sam: change the Noncredit Summit film's narrator voice and make a small edit, in a new session |
| 2026-10-06 | `sam-summit-film-ongoing-7m-2026-10-06` | Sam: the Noncredit Summit film says $7 million ongoing |
| 2026-10-06 | `sam-summit-film-voice-sarah-explains-2026-10-06` | Sam: the Noncredit Summit film's v2 narrator is the ElevenLabs voice Sarah Explains |
| 2026-10-06 | `sam-summit-mtsac-plans-to-2026-10-06` | Sam: the Summit deck says Mt. San Antonio College plans to document its health ladder in MAP |
| 2026-10-05 | `sam-apply-migration-allow-listed-2026-10-05` | Sam: apply_migration joins the allow list; the decision sheet and the receipt are the whole gate on a session's database write |
| 2026-10-05 | `sam-drive-is-home-for-approved-files-2026-10-05` | Sam: approved decks and films live in the team Drive folder; the repo keeps the source that rebuilds them |
| 2026-10-05 | `sam-ladypatty1-narrates-noncredit-film-2026-10-05` | Sam: ladypatty1 narrates the Noncredit Summit film |
| 2026-10-05 | `sam-library-auto-filer-versions-sheets-2026-10-05` | Sam: auto-file every piece to Drive as it is made; each edit a new _vN file; decision sheets listed in the Library, sources out of the public repo |
| 2026-10-05 | `sam-library-start-a-piece-go-2026-10-05` | Sam: build Start a piece in the Library tab, as the mockup shows it |
| 2026-10-05 | `sam-library-tab-build-2026-10-05` | Sam: build the COBI Library tab, a register of links to every deck, film and document |
| 2026-10-05 | `sam-move-existing-deliverables-to-drive-2026-10-05` | Sam: move the deliverable files already in the repos to Drive, the public tracker first, then the vault |
| 2026-10-05 | `sam-no-drafts-in-the-public-repo-2026-10-05` | Sam: stop committing draft decks and films to the public tracker repo, and take the existing drafts off main |
| 2026-10-05 | `sam-osha-issues-the-card-not-the-teaching-college-2026-10-05` | Sam: a college that teaches OSHA 30 inside its course is not the issuing agency; OSHA is |
| 2026-10-05 | `sam-sheet37-hold-cerritos-request-2026-10-05` | Sam, sheet 37: hold the request for Cerritos's high school list while he investigates |
| 2026-10-05 | `sam-sheet38-rulings-2026-10-05` | Sam, sheet 38: the held writes go, IWAP 41.09 later, Ext & Review renamed, the two Fire Inspector 1C titles kept, Sierra docked in the harvest tab |
| 2026-10-05 | `sam-sheet39-rulings-2026-10-05` | Sam, sheet 39: the display build goes, and OSHA takes one name as issuer with CTCNC its trainer |
| 2026-10-05 | `sam-sheet42-rulings-2026-10-05` | Sam, sheet 42: outcomes go, display build go, drafts on My College now |
| 2026-10-05 | `sam-sierra-at-top-program-requirements-2026-10-05` | Sam: Sierra sits at the top of the Program Requirements tab, as on My College |
| 2026-10-05 | `sam-sierra-names-every-cpl-narrator-2026-10-05` | Sam: keep the name Sierra for the Noncredit Summit film's narrator |
| 2026-10-04 | `sam-apply-procedure-record-2026-10-04` | Sam: apply the procedure record (Cerritos first) |
| 2026-10-04 | `sam-datasets-not-scrape-2026-10-04` | Sam: call MAP's counts its datasets, not the scrape |
| 2026-10-04 | `sam-harvest-outcomes-for-alignment-2026-10-04` | Sam: the ROEP harvest also grabs published course and program outcomes, and a process compares credential skills with course outcomes |
| 2026-10-04 | `sam-ironworker-film-excellent-2026-10-04` | Sam: the Ironworker pathway film draft v1 is excellent; kept as is |
| 2026-10-04 | `sam-ironworker-proof-of-concept-full-pathway-2026-10-04` | Sam: prove the model on one pathway, Cerritos Ironworker, from high school to career |
| 2026-10-04 | `sam-keep-csu-la-in-the-mix-2026-10-04` | Sam: California State University Los Angeles stays counted on MAP; its harvest procedure is still to be worked out |
| 2026-10-04 | `sam-roep-procedures-not-curation-2026-10-04` | Sam: the harvest tab runs the reading, CPL Pathways shows the ROEP record, and a misread changes the college's procedure |
| 2026-10-04 | `sam-s325-program-requirements-tab-calls-2026-10-04` | Sam's S325 calls: no Governance pass for the harvest tab (beta draft), Sierra in the tab, addenda in the schema |
| 2026-10-04 | `sam-scheduled-sessions-terms-2026-10-04` | Sam: a routine starts sessions on a schedule; go with the recommendation more often, up to 6 sessions, Fable as advisor |
| 2026-10-04 | `sam-sheet29-rulings-2026-10-04` | Sam's rulings on open-asks sheet 29 (all five cards, his own calls) |
| 2026-10-04 | `sam-sheet32-rulings-cpl-in-three-kinds-2026-10-04` | Sam, sheet 32: a program shows the most CPL a learner could apply, with CPL in three kinds per course |
| 2026-10-04 | `sam-sheet33-rulings-2026-10-04` | Sam's rulings on open-asks sheet 33: CSU LA, funding, outcomes, and per-college agents |
| 2026-10-04 | `sam-sheet34-rulings-2026-10-04` | Sam's rulings on open-asks sheet 34: the statement of who CPL serves, and one procedure record per college |
| 2026-10-04 | `sam-sheet36-other-routes-and-write-function-2026-10-04` | Sam: find Cerritos's high school list another way; go on the procedure record write function |
| 2026-10-03 | `sam-deploy-go-timing-log-and-jev-2026-10-03` | Sam: deploy the course lists once the A/B is clean; add the timing log; find how best to use Jev |
| 2026-10-03 | `sam-program-requirements-harvest-2026-10-03` | Sam: harvest each program's required, list-choice and elective courses from local catalogs, our own best version first |
| 2026-10-03 | `sam-registry-go-and-weekly-apply-2026-10-03` | Sam: "Go" on the program source registry, and "Approved" on the push that adds its weekly apply |
| 2026-10-03 | `sam-sheet23-harvest-calls-as-proposed-2026-10-03` | Sam approved the program requirements harvest plan's eight calls as proposed |
| 2026-10-02 | `sam-ftes-reimbursement-rate-term-2026-10-02` | Sam: the per-FTES figure is the "FTES reimbursement rate" |
| 2026-10-02 | `sam-no-price-on-funding-surfaces-2026-10-02` | Sam: stay away from commercial terms like "price" on funding surfaces |
| 2026-10-02 | `sam-sheet16-rulings-2026-10-02` | Sam's verdicts on open-asks sheet 16 |
| 2026-10-02 | `sam-sheet17-rulings-2026-10-02` | Sam's rulings on open-asks sheet 17 (both cards) |
| 2026-10-02 | `sam-sheet19-rulings-2026-10-02` | Sam's rulings on open-asks sheet 19 (both cards) |
| 2026-10-02 | `sam-sheet21-rulings-2026-10-02` | Sam's rulings on open-asks sheet 21 |
| 2026-10-02 | `sam-sierra-narration-approved-2026-10-02` | Sam: Sierra's Scenario 2 narration sounds good to start with; ElevenLabs on a paid plan |
| 2026-10-02 | `sam-sierra-program-course-lists-2026-10-02` | Sam: Sierra should list the courses in a program at a given college |
| 2026-10-01 | `sam-explainer-fact-sheet-layout-2026-10-01` | Sam: the funding explainer takes the Fact Sheet's layout, and shows the average |
| 2026-10-01 | `sam-sheet14-rulings-2026-10-01` | Sam's rulings on open-asks sheet 14 (all six cards) |
| 2026-09-30 | `sam-cccco-style-guide-governs-writing-2026-09-30` | Sam: the CO style guide governs our writing and CO colors and identity |
| 2026-09-30 | `sam-college-staff-see-reports-map-contacts-2026-09-30` | Sam: college staff see their reports through MAP's two contacts |
| 2026-09-30 | `sam-exam-cpl-applied-units-valid-2026-09-30` | Sam: exam CPL is a valid use of applied units |
| 2026-09-30 | `sam-p1-on-pa-u-2026-09-30` | Sam moved P1 (Access) to pa_u |
| 2026-09-30 | `sam-public-view-text-tweaks-2026-09-30` | Sam: the Public view reads as plain text |
| 2026-09-30 | `sam-sierra-real-totals-lt10-no-governance-gate-2026-09-30` | Sam: Sierra totals for everyone with real numbers, shows "<10" wherever a total at any level is below 10, and needs no Governance gate |
| 2026-09-30 | `sam-stored-title-norm-go-2026-09-30` | Sam: store the course title normal form |
| 2026-09-30 | `sam-stored-vectors-go-2026-09-30` | Sam: store the program search vectors |
| 2026-09-30 | `sam-two-chains-one-session-2026-09-30` | Sam: one session carries the funding and Sierra chains |
| 2026-09-29 | `sam-first-condition-three-parts-2026-09-29` | Sam: the first minimum condition has three parts, and the drill-in names them |
| 2026-09-29 | `sam-open-asks-4-rulings-2026-09-29` | Sam's rulings on open-asks sheet 4 (all nine cards) |
| 2026-09-28 | `sam-approves-sierra-training-mockup-round-1-2026-09-28` | Sam approved the Sierra Training mockup, round 1 |
| 2026-09-28 | `sam-college-dashboard-redesign-2026-09-28` | Sam's College Dashboard redesign, locked 2026-09-28 |
| 2026-09-28 | `sam-drop-the-guard-check-from-the-opening-line-2026-09-28` | Sam: drop the guard-check sentence from the opening line |
| 2026-09-28 | `sam-enable-sql-without-approvals-test-in-a-new-session-2026-09-28` | Sam: enable SQL without approvals, proven by three calls in a new session |
| 2026-09-28 | `sam-three-minimum-conditions-gate-funding-2026-09-28` | Sam: funding waits on all three minimum conditions; the Veteran Star restates the third |
| 2026-09-27 | `narrated-draft-cue-reveals-first-2026-09-27` | Sam: cue the narrated video's reveals to their words before it is linked |
| 2026-09-27 | `open-asks-2026-09-27-rulings` | Sam's rulings on the 2026-09-27 open-asks sheet (all eight cards) |
| 2026-09-27 | `sam-esl-followup-verdicts-2026-09-27` | Sam: optical courses to Vocational ESL; M9309 apart |
| 2026-09-27 | `sam-no-one-off-sql-procedures-2026-09-27` | Sam: sessions run the writes, not him |
| 2026-09-27 | `units-never-split-an-identity` | Units never split an identity; the identity shows the unit range it joins |
| 2026-09-26 | `sam-esl-merging-sheet-verdicts-2026-09-26` | Sam: the ESL merging sheet, all nine as proposed |
| 2026-09-26 | `sam-funding-video-is-an-introduction-barriers-building-score-2026-09-26` | Sam: the funding video is an introduction, not a guide; the arrow shoots down barriers to CPL; the score builds; fill the screen; full window and download |
| 2026-09-25 | `eacr-cip-sector-is-a-filter-aid-sam-2026-09-25` | Sam: the EACR's CIP sector is a filter aid; sector it from your own analysis |
| 2026-09-24 | `asccc-provisional-map-accepted-sam-2026-09-24` | Use the provisional ASCCC area map; the MAP report comes later |
| 2026-09-24 | `decision-sheets-revise-text-in-place-the-edits-layer` | Decision sheets: revise text in place |
| 2026-09-24 | `drill-in-columns-outcomes-max-actual-difference-one-table-per-lane` | Drill-in columns and one table per lane |
| 2026-09-24 | `eacr-ten-tweaks-sam-2026-09-24` | Sam's ten EACR tweaks, 2026-09-24 |
| 2026-09-24 | `house-table-format-first-column-left-the-rest-centered` | House table format: first column left, rest centered |
| 2026-09-24 | `map-partner-agencies-are-outside-the-ccc-funding-model` | MAP partner agencies are outside the funding model |
| 2026-09-22 | `asccc-areas-come-from-map-sam-2026-09-22` | ASCCC areas: MAP carries them, Pedro can export them |
| 2026-09-22 | `open-asks-2026-09-22-rulings` | Sam's rulings on the 2026-09-22 open-asks sheet (through card 18) |
| 2026-09-21 | `sam-ccr-next-sitting-and-the-six-rung-ladder-2026-09-21` | Sam: the CCR gets the next sitting of verdicts, at 40-60 findings, on a six-rung ladder |
| 2026-09-20 | `sam-team-guide-says-allow-all-sql-requests-2026-09-20` | Team guide: Allow all SQL requests |
| 2026-09-19 | `the-premise-was-wrong-and-the-ruling-was-right-2026-09-19` | Sam corrected himself: his "flat wrong" call on the Orange County LVN absence rested on a false premise, and the doctrine it produced is right anyway - NOCROP is why |
| 2026-09-18 | `sam-cna-question-is-what-might-qualify-not-who-articulated-2026-09-18` | Sam: the CNA-to-LVN question asks what MIGHT qualify for credit at a college that has not granted it, never which exhibits already do |
| 2026-09-18 | `sam-navigation-to-non-public-pages-needs-a-rung-2026-09-18` | Sam: the links OUT of a shared page need a rung — "Team code or magic should be able to navigate to all links" |
| 2026-09-18 | `sam-never-say-coci-say-catalog-data-2026-09-18` | Sam: Sierra never uses the inside term COCI — she says "catalog data" |
| 2026-09-18 | `sam-quick-list-and-flyer-a-counselor-at-her-fingertips-2026-09-18` | Sam: near the start of her detailed answer, Sierra gives a quick list of the typical CNA courses beside the typical LVN courses (generalized: the visitor did not say where they trained), and the answer reads like a flyer of the programs a CNA can ask for credit toward |
| 2026-09-18 | `sam-skyview-curation-ladder-three-rungs-2026-09-18` | Sam: SkyView has three rungs — view on the link, STAGE on the team phrase, EXECUTE on a magic link |
| 2026-09-18 | `sam-v69-orange-county-answer-three-misses-2026-09-18` | Sam: v69's Orange County answer misses three ways — a catalog absence stated as a fact about the county, the exhibit answer ahead of the direct one, and a "Great question" opener |
| 2026-09-18 | `sam-yes-skyview-saves-a-merge-2026-09-18` | Sam: YES — SkyView should save a merge itself |
| 2026-09-17 | `cip-load-do-not-gate` | CIP is worth loading and is not yet worth gating on |
| 2026-09-17 | `my-college-public-two-objects` | My College opened to the public through published mirrors, not an RLS switch |
| 2026-09-17 | `sam-authorized-apply-and-deploy-program-search-2026-09-17` | Sam: apply the one-pass program search and deploy cpl-chat, accepting a few anomalies to hone as we go |
| 2026-09-10 | `sam-cpl-mode-is-an-exhibit-universe-2026-09-10` | Sam: CPL mode should be a parallel universe of EXHIBITS, not courses colored by CPL type |
| 2026-09-09 | `sam-eleven-rulings-2026-09-09-decision-sheet` | Sam's eleven rulings of 2026-09-09: run the glyph clean-up, the three approved emoji exceptions go, and four carried items closed |
| 2026-09-07 | `sam-eight-rulings-2026-09-07-cpl-views-and-curate` | Sam's eight rulings, 2026-09-07 |
| 2026-09-07 | `sam-ruled-the-eight-sky-calls-2026-09-07` | Sam ruled all eight sky calls "yes" (2026-09-07): the Sky opens, the Map stays, Night by default, first-touch stop, drag on a curve, By kind, the controls as tabled, silver M-IDs on every dark canvas |
| 2026-09-07 | `sam-ruled-the-globe-direction-2026-09-07` | Sam's globe verdicts, 2026-09-07: keep exploring — by kind, a window sky, silver stars, Day and Night, no Wrapped |
| 2026-09-07 | `sam-three-skyview-defects-2026-09-07` | Sam's three SkyView reports, 2026-09-07 |
| 2026-09-06 | `sam-eight-rulings-2026-09-06-outline-sheet` | Sam's eight rulings of 2026-09-06: the skill-source precedence order, and seven calls on SkyView and the repo |
| 2026-09-06 | `sam-ticking-collects-enter-applies-2026-09-06` | Sam: ticking a search row must not commit — wait for Enter, and Enter dismisses the box |
| 2026-09-05 | `skyview-items-6-9-subject-is-subj4` | Sam's SkyView items 6-9: one tab, and his "subject" is the SUBJ4 grain |
| 2026-09-04 | `sam-wants-a-standing-a11y-check-because-doctrine-does-not-fire` | Sam: CLAUDE.md and memory do not reliably enforce accessibility day to day, so build a check |
| 2026-09-04 | `sam-yes-to-all-the-prefix-fold-sheet-2026-09-04` | Sam: fold sheet, yes to all |
| 2026-09-03 | `health-shows-c-id-ph-the-item-17-dismissal-is-reversed-for-one-pair` | Health shows C-ID PH: the item-17 dismissal is reversed for that one pair |
| 2026-09-03 | `m-numbers-continue-into-the-next-band-digit-when-a-bucket-fills` | M numbers continue into the next band digit when a bucket fills |
| 2026-09-03 | `remint-series-fourteen-readings-ruled-yes-to-all-2026-09-03` | Sam ruled yes to all fourteen re-mint series readings (2026-09-03) |
| 2026-09-03 | `sam-public-view-masks-under-10-but-funding-computes-on-true-numbers` | Sam: the public view masks student counts under 10; the FTES total and funding still compute on the true numbers |
| 2026-09-03 | `sam-skyview-five-goals-2026-09-03` | Sam: SkyView's five goals — the whole universe, keyword jump to anything, details on hover/click with descriptions, stand-alones in orbit, full screen |
| 2026-09-03 | `the-retired-z-identities-are-materialized-into-the-minted-catalog` | The retired Z identities are materialized into the minted catalog |
| 2026-09-02 | `sam-calm-is-the-funding-tabs-design-brief` | Sam: the funding tab must feel calm — no glyphs, no visual noise |
| 2026-09-02 | `sam-confirmed-counselor-verified-is-the-funding-attestation` | Sam: the funding measure reads Counselor_Verified — the student met with a counselor and discussed their options |
| 2026-09-02 | `sam-counselor-stage-means-met-and-accepted` | Sam: the Counselor stage signifies the student met with a counselor and accepted their CPL |
| 2026-09-02 | `sam-explainer-prose-names-its-instruments` | Sam: the explainer reads formally and names its instruments, never conversationally |
| 2026-09-02 | `sam-seven-asks-lead-with-the-table` | Sam: the funding table leads, folds close on open, the explainer is the public view |
| 2026-09-01 | `sam-ruled-both-funding-tab-consolidations` | Sam ruled both funding-tab consolidations, and named the condition on the ledger |
| 2026-09-01 | `sam-ruled-three-bands-and-the-accepted-dials` | Sam: fold the four statutory outcomes into three bands, and set Accepted at 25% / factor 1.0 |
| 2026-09-01 | `sam-the-drill-in-carries-this-colleges-own-figures` | Sam: a drill-in carries this college's figures, not a second printing of the rule |
| 2026-08-31 | `current-total-total-possible-labels` | The funding detail labels are Current Total and Total Possible |
| 2026-08-31 | `f1-resolved-and-never-design-for-missing-feeds` | F1 resolved: NC shares list with $0s — and never design interim policy for a missing feed |
| 2026-08-31 | `one-pool-model-adopted` | The one-pool funding model is adopted |
| 2026-08-31 | `one-pool-nc-only-rulings` | The noncredit-only campuses in the one-pool model: N1a, N2b, N3a |
| 2026-08-30 | `co-guidance-sequencing-doctrine` | CO guidance memos issue on regulation, not bare Ed Code (Sam, 2026-08-30) |
| 2026-08-30 | `governance-and-admin-tabs-project-from-dependency-map` | Both COBI scanners now project from the dependency map; both had measurable gaps it closed |
| 2026-08-30 | `sam-ruled-75013-seat-with-gr-fin-dof` | §75013 workgroup: pursue the seat with CO GR, Fin, DoF |
| 2026-08-30 | `sam-ruled-decisions-arrive-as-decision-sheets` | Decisions arrive as sheets |
| 2026-08-30 | `sam-ruled-goal-c-demonstrated-equity-in-3yr-reports` | Goals: career attainment demonstrated; equity in the 3-year reports |
| 2026-08-30 | `sam-ruled-memory-scope-two-values-migrated` | Memory scope: two values, migrated |
| 2026-08-30 | `sam-ruled-story-intake-question` | Story intake asks: work or career path |
| 2026-08-29 | `sam-approved-five-doctrine-remediations-2026-08-29` | Sam approved A, B, C, D and F of the matched-pair remediations; E held pending advice |
| 2026-08-29 | `sam-cut-rule-9-and-rule-7-to-their-push-halves` | Sam ruled the CLAUDE.md budget: cut Rule 9 and Rule 7 |
| 2026-08-29 | `sam-formatting-rules-must-be-preserved-and-prioritized` | Sam: the formatting preferences must be preserved and properly prioritized |
| 2026-08-27 | `sam-potential-student-is-the-temporary-origin-filter` | Sam: Potential Student = Yes is the temporary origin flag; Origin + LocID2 replace it |
| 2026-08-25 | `sam-accepts-the-haiku-caveat-gap` | Sam: the Haiku Not-Applicable caveat gap is ACCEPTED for now — do not fix it unprompted |
| 2026-08-25 | `sam-authorized-the-v58-cpl-chat-deploy` | Sam authorized the cpl-chat v58 production deploy — three held changes shipped together |
| 2026-08-24 | `sam-ccr-target-2000-2500-nationwide` | Sam: the CCR target is 2,000-2,500 common courses, and the CCC result is the proof for a national rollout |
| 2026-08-24 | `sam-do-not-roll-back-the-32-esl-relevels` | Sam: do NOT roll back the 32 applied ESL re-levels |
| 2026-08-24 | `sam-drag-rehomes-membership-remints-stay-batched` | Sam approved: drag re-homes membership only, SUBJ4 breakage QUEUES, re-mints stay batched |
| 2026-08-24 | `sam-esl-over-claims-standard-wins` | Sam: leave the ESL over-claims — the statewide standard wins over local catalog wording |
| 2026-08-24 | `sam-esl-per-ladder-level-sets` | Sam authored PER-LADDER ESL level sets, superseding his own absolute bands the same day |
| 2026-08-24 | `sam-leans-skyview-desc-shards-to-supabase` | Sam leans toward keeping SkyView's course descriptions in the shared database |
| 2026-08-23 | `sam-keep-nc-carveout-at-1m-parity-later` | Sam: keep the noncredit carve-out at $1M, raise toward parity later |
| 2026-08-22 | `sam-authorized-the-sierra-guidance-audit` | Sam: check Sierra's standing instructions for ones she cannot possibly follow |
| 2026-08-22 | `sam-full-width-prose-throughout-cobi` | Sam: prose runs the FULL width of whatever sits beside it, throughout COBI — or use two columns |
| 2026-08-21 | `sam-credit-noncredit-entity-ruling` | Sam: Calbright and LAUNCH are two entities each; San Diego and North Orange are one |
| 2026-08-20 | `ace-deferrals-are-credit-by-exam-opportunities` | ACE deferrals are Credit by Exam offers |
| 2026-08-19 | `ashley-scoped-the-crosswalk-to-one-college` | Ashley scoped the SJCOE follow-up to one college, three alignment tiers, and a meeting-ready shortlist |
| 2026-08-19 | `the-repo-concern-is-ip-proliferation-not-privacy` | Sam: the worry about our code being public is others copying the approach, not privacy |
| 2026-08-19 | `transcribed-means-units-not-the-tick` | RULING: transcribed is counted from UNITS only. The plan tick is student-level context and is ignored for counting |
| 2026-08-19 | `we-already-pull-from-map-do-not-accept-a-push` | ITPI does not need to send us data - our nightly job already fetches it from MAP |
| 2026-08-17 | `sam-eacr-college-axis-fold-and-sandbox` | Sam's ruling: the Continuing-Ed twins fold to one column each, and the MAP sandbox is excluded |
| 2026-08-17 | `sam-eacr-matrix-design-rulings` | Sam's four design rulings for the CER Adoption Matrix sub-tab |
| 2026-08-17 | `sam-my-college-briefing-must-be-docx` | Sam: the My College briefing is a Word document, not print-to-PDF |
| 2026-08-16 | `sam-eacr-defaults-and-a11y-standing` | Sam's EACR rulings: two sub-tabs, open on Adopted, and accessibility is a standing expectation |
| 2026-08-13 | `alignment-ladder-cid-first` | Alignment ladder: C-ID first, then title, then best-aligned (Sam) |
| 2026-08-13 | `ccr-course-identity-is-a-gated-cr-reference-factor` | CCR course identity IS a Common CR Reference matching factor, gated as rung 3 (Sam) |
| 2026-08-13 | `ccrr-naming-cascade-ccn-cid-mid` | The CCRR name comes from a cascade: CCN > C-ID > M-ID > published line > modal wording (Sam) |
| 2026-08-13 | `common-cr-reference-is-multi-factor-not-cid-keyed` | A Common CR Reference matches on many factors — C-ID is only one of them (Sam) |
| 2026-08-13 | `cr-reference-scope-is-global-with-split` | The Common CR Reference is GLOBAL, with a split affordance (Sam) |
| 2026-08-13 | `map-roster-sync-is-daily-not-monthly` | The MAP roster sync runs daily, because Sierra now reads contacts live (Sam) |
| 2026-08-13 | `unadopted-exhibits-are-deliberate-and-must-stay-prominent` | An exhibit with zero adopters is a product decision, not dead data |
| 2026-08-12 | `allow-either-on-shared-tabs` | Sam ruling: shared tabs allow either phrase; only exclusive tabs scope |
| 2026-08-12 | `contacts-and-staff-are-not-pii` | MAP college staff contacts are directory information, not PII (Sam, 2026-08-12) |
| 2026-08-12 | `partner-engagement-is-not-an-engine-run` | Match the instrument to the question shape, not to the word "crosswalk" |
| 2026-08-11 | `map-deep-link-urls-from-malone-and-pedro` | The direct links into MAP have to come from Malone and Pedro - never guess them |
| 2026-08-11 | `p3-portal-routing-is-standard-practice` | Routing your own students through the public CPL pages is the standard process, not a loophole |
| 2026-08-09 | `funding-years-are-mirrored-two-year-project` | Year 1 and Year 2 are deliberately identical |
| 2026-07-27 | `annual-goals-path-a-entity-overlay` | Annual Goals is built from the project list, with the goal ladders laid over it |
| 2026-07-24 | `d-mem-corroboration-gate` | The corroboration gate |
| 2026-07-24 | `d-mem-per-org-rls` | Per-org isolation first |
| 2026-07-24 | `d-mem-retrieval-first` | Retrieval-first, kept lean |
| 2026-07-22 | `d3` | Four Activities |
| 2026-07-16 | `d2` | TOP dethroned |
| 2026-07-03 | `d1` | Naming: CPL Initiative |
| 2026-06-11 | `d4` | Sessions merge their own finished work once the checks pass |

*Generated by `kb/_build_cpl_memory_doc.py`; edit the live table, then rebuild from a fresh snapshot.*
