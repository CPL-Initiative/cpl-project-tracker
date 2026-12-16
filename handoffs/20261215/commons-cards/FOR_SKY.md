# FOR SKY: Commons cards, one ordered spec (COBIx, Dec 15, 2026)

Why: the owner wants to rely on the Commons priority cards, but blockers are hidden in them. Subjects said "0 codes need you" while 87 codes and 9,131 courses waited on a ruling. Courses data and Credit Recommendations say "Nothing waits on you" while owner items are open. Work the steps in order. Steps (a) to (d) need no owner ruling. Step (e) lists what waits on the owner.

Rules for this work:
- Public wording is neutral: no person's name in notes or attributions, and "the MAP team" in place of a name.
- Counts are computed from files, never typed in.
- Review by risk applies as usual. Anything that touches the database or migrations, such as `cr_inventory`, still needs COBIx's verdict.

## (a) Root fix: each card's "needs you" count comes from every owner-waiting decision class

Today `drawMarks()` (`commons_front.js` ~3906) reads `cardMarks(JOBS.all)`, which maps open Priority List jobs to cards through `JOB_CARD` (~3834). With no mapped job it prints "Nothing waits on you" (~3916). A class that was never a job, or whose job left the list, never reaches the card or the sidebar.

1. **Registry.** Add `kb/reference/commons_owner_classes.json`. Each entry is `{ id, card, source, owner: "curator" | "cobi" | "outside", unit, sidebar_job }`. Start with:
   - Subjects: `subject_confirm`: statewide classes `confirm`, `draft_differs`, `draft_broad` and `peers` in `kb/status/statewide_subject_codes.json`, not filed or saved and under 90. Also `held_decidable` and `titles_to_check`.
   - Courses: `remint_trigger`, `foldlook`, `foldretire`, `in_doubt`.
   - Exhibits: `nosubj`, `held_titles`.
   - Credit Recommendations: `cr_unsettled_curator`, from `kb/status/commons.json` rows[cr].facts (`unsettled`, `awaiting_look`, `names_to_check`).
   - Colleges: `stuck_await_call`, `cor_await_ruling`, and paid extracts.
   - Courses data: `outline_by_hand`, the 29 `outline_by_hand` hunt rows in `kb/status/collect_hunts.json` owned by the curator's lightning round (50 courses). Also `terms`.
   - Connect: `signin_real`, plus the open Connect decision list once the owner has ruled on it.
   - Any open `decision-*` call from `commons.js decisions()`.
2. **Compute once, in the rebuild.** Add `ownerWaits(M)`, either in `commons_front.js` or as a step in `scripts/build_priority_items.js`. It writes `card_items[].needs_you = { needs_you: [{class, n, unit, href}], cobi: [...], outside: [...] }` into `kb/status/priority_items.json`. `.github/workflows/commons-data-main.yml` already runs that builder (around line 245), so the counts stay wired into Refresh everything. If you add a new generated file, add it to that workflow's commit step too.
3. **Card marks.** `drawMarks()` reads `needs_you`:
   - If any owner class for the card is above 0, show **"Needs you: N <unit>"**, with the classes named.
   - Otherwise show "Nothing waits on you", plus "COBI is working on N jobs" when COBI classes are open.
   - Pillar chips name who acts: "Curate: needs your ruling" or "Collect: COBI is working on it".
4. **Sidebar.** Every owner class above 0 gets a row on "Your priority list", as its `sidebar_job` or a generated `class-<id>` row. Subjects: add a confirm row linking `#commons/subjects/statewide`, and add its key to `JOB_CARD` as `"subjects"`.
5. **COBI-owned jobs with no `x`.** `awaitingSam()` (~1627) returns true when `it.x == null`, so `hunts`, `skills` and `stuck` sit on the owner's list with Owner COBI. Move a job whose owner is COBI and that has no `x` to "COBI is working on". `skills` is collection work; see the Credentials report (b).
6. **Acted on.** `cardActs()` (~3372) reads `jobActs()` (~3341), which reads `kb/reference/rulings_waiting.json` plus a few live feeds. Also read each card's decision and receipt files:
   - `kb/status/subject_decisions.json` `at` (latest Dec 11, MUSC);
   - exhibit subject receipts, such as `kb/exhibit_subject_out/production/saved_2026-12-14T23-17-56Z.json` (ST MAIN to CNST, #4807);
   - the Dec 8 mapped-remint rulings;
   - load receipts.

   Show "Last ruling" and "Last data change" apart where both exist.
7. **Test.** Add `tests/commons_owner_waits.test.js`, run in `npm test`. It loads the page in jsdom as `tests/commons_card_format.test.js` does, and recounts each class **from the source files** named in the registry, not from `priority_items.json`. It asserts:
   - (1) A card's marks contain "Needs you" with the summed owner count whenever an owner class for that card is above 0. They read "Nothing waits on you" only when every owner class for the card is 0.
   - (2) Every owner class above 0 has a row on `#cmf-jobs-list`, and that row is not inside `#cmf-cobi-list`.
   - (3) Every job on "Your priority list" has a curator owner or a positive `x`.
   - (4) Each card's "Acted on" date is at least the newest date in that card's registered decision files.
   - (5) A goal line marked `not_measured` has no known source in an allowlist of computable metrics.

   Before the fix, the test must fail on Subjects, Credit Recommendations and Courses data.
8. **Update F6** in `tests/commons_card_format.test.js`, which today asserts that a card with no open job, and Subjects with held codes ruled, read "Nothing waits on you". Keep F5: no "confirm" in a headline or subline, so use "awaiting your ruling".

## (b) #4232: the nightly "Credential catalog sync (Sierra)" has failed since Dec 5

- `kb/_build_peer_articulations.py:192` hard-codes the acceptance title `"ASME BPVC Section IX — FCAW Welder Qualification"`. The Dec 4 rename apply (`6611823ffa`, 7:18 PM PT) renamed it to `"ASME BPVC Section IX Welder Qualification: FCAW"`. The probe finds 0 rows and exits 1, so step 6 "Sync peer articulations" fails. The build itself is healthy.
- Fix: change `TITLE` to the new name. Then make the check rename-proof in one of two ways:
  - look the title up by cid instead of by title text. The FCAW credential's articulations carry WELD M1038, M10AN, M10GI and M10YH, so pick the cid that identifies it and resolve the current title from the data; or
  - when the probe title has 0 rows, print a warning and do not exit 1, while still failing if the whole build has 0 rows.
- Add a test that fails when the probe title is not among the titles in `credential_reference_data.js`.
- Source: `12_card_cleanup.md` (c).

## (b2) Loader for the six-digit CIP/TOP v4 rows (1,699 rows), with no ruling needed

- The Exhibits report calls this the single biggest unlock. The package `production-2026-12-07` (CIP/TOP v4) has not landed. The only CIP load on main is the Dec 5 two-digit run (`kb/exhibit_cip_out/saved/saved_2026-12-05T22-24-41Z.json`), and `kb/_exhibit_cip_fill.py` writes two-digit sectors only.
- 1,699 rows are waiting: CIP 54 filled and 149 replaced (203); TOP 1,398 filled and 98 replaced (1,496); 54 kept rows are no-ops.
- The work has no owner, hunt row or recheck date in `kb/status/collect_hunts.json`, and it has waited since Dec 7. It needs no owner ruling.
- For Sky's loader:
  - Write a six-digit CIP and TOP loader, or extend the fill, as a dataset PR with a dry run first. This touches the database, so it needs COBIx's verdict under review by risk.
  - Add a hunt row for it in `collect_hunts.json`, with owner COBI and a recheck date, so it is tracked.
  - Load only the v4 values as prepared. Do not change any subject or review stamp.

## (c) Subjects recommender

- In `kb/_statewide_subject_codes.py`, around lines 374–376, the recommendation `rc` is the top of the posterior. When the draft and at least 75% of peer votes agree (`agree`, line 378; `AGREE = 0.75`), the title model can still outvote them. KIN's draft is KINE and 81% of 495 peer votes say KINE, yet the recommendation is PEDS.
- Fix: after `rc, conf = ranked[0]`, when `draft and agree and p["lead"] == draft`, set `rc = draft`, with confidence from the draft and peer agreement. This changes only the recommendation, never a filing.
- The same flaw hits 13 of 71 `peers` codes and 11 of 18 `draft_broad` codes. Add a test: KIN recommends KINE.
- Source: the Subjects findings, summarized in the audit.

## (d) Per-card wording that needs no owner ruling

Apply the exact current-to-proposed tables in the reports. Summary:

- **Subjects:**
  - Subline: "Common subject codes awaiting your ruling: 87 codes, 9,131 courses. The largest covers 2,247."
  - "Under 90: 2,139 pairs. 450 wait on your ruling. 1,760 are COBI's work."
  - Held line: "Courses held for want of a title: 1,337. 655 have outlines collected."
  - Acted on: read the Dec 11 MUSC saves.
- **Courses and M-IDs:**
  - Use **85 everywhere**: "Finished when" and "Settled" say 85, and the count at 90 (2,352) is computed.
  - Replace the five "not measured yet" lines: SLOs 10,466 of 15,880 cards; objectives 9,415; credit mode 13,052 of 15,689; CIP 361 of 15,689 map to one CIP. Leave Skills as it is until the owner answers (e).
  - "4,044 cards missing from the M-ID membership list" becomes "Cards with no local course found behind them: 50", with the right link.
  - Explain "11,047 need review, 516 need repair".
  - Acted on: "Last ruled Dec 8. Last data change Dec 14."
- **Courses data:**
  - Status: "1 item waits on you: 29 outlines to find by hand (50 courses)."
  - Split the 29,185 by hunt-row owner, and give objectives their own line.
  - Replace the readable-count TBA with 74,644 of 88,736.
- **Credit Recommendations** (report rows 2, 6, 7, 9–11, 13, 14):
  - Say the stored inventory is not built yet, without making the table name the headline.
  - ACE text: saved since Nov 18, 105,412 lines.
  - The 36 groups were ruled yes on Nov 19; 1 group is held for a check.
  - Hunt rows: owner "the MAP team"; recheck Dec 22.
  - Do **not** change the headline or the 100% bullets to the live pair-match measure. That is CR decision 8.
- **Credentials** (report section 3):
  - Measured lines: stable id (CTID) industry 51 of 7,495, CPL-face 0 of 3,130; credit status beyond potential 1,636 of 3,130 (1,576 articulated, 60 recommendation only, 1,494 potential); issuing agency 3,009 of 3,130; CIP industry 4,949 of 7,495; SOC 0.
  - Skills count: 221, not 223.
  - Pill "Design" becomes "In progress".
  - `skills` job: pillar Collect.
  - "ask <name>" becomes "the MAP team".
  - Do not drop Training locations, and do not change the goal's two lists, until the owner answers (e).
- **Exhibit titles** (Exhibits report `card-unblock-2026-12-15.md`, section 3; every item here needs no ruling):
  - **No-subject line (A).** Today: "16 ... 149 on 25 hunt rows, and 0 waiting on the nightly fill". Replace it with "16 credentials, all waiting on a ruling: 9 from local high schools, 3 from community college courses, 4 with no issuer named." Drop the `huntRows` tail (`commons_front.js` ~4154-4157) and split the count by the issuer field in `kb/exhibit_subject_out/worklist.json`. The 149 adds up unlike units (credentials, exhibit groups, exhibits, titles), so the "0 waiting" it produces is wrong.
  - **Stale hunt rows.** The 25 `exhibit_*` rows in `kb/status/collect_hunts.json` are all past their recheck dates (Dec 10 to 12). None of them touches a credential on today's list of 16. Close or recheck them, and keep a row only when its credential is on the live worklist.
  - **Measured goal lines (B).**
    - Issuing agency: "Issuing agency: 3,009 of 3,130 credentials name one."
    - Training locations: relabel it as "Training provider named: 351 of 3,130 credentials" (`unified_titles[].trainer`), because no location field exists. That is a label fix only; dropping the goal line is Credentials decision 1.
    - CIP: "CIP sector: 2,846 of 3,130 credentials" (`kb/exhibits_adoption.json` credentials[].s). Keep SOC on the line as "no source yet" until Exhibits decision 1 is ruled.
    - Skills: keep the line as it is until Exhibits decision 4 is ruled.
  - **Titles reviewed and filed (C).** "3,419 of 6,259 local titles carry a review stamp. 2,487 were classified in May 2026 and not yet stamped, and 349 are old titles kept as they are." Do not count the kept titles as filed, which would give 3,768; that is Exhibits decision 2. Do not stamp the May titles; that is decision 3.
  - **Card and sidebar wording (D, E).**
    - "Curate: the CPL curator rules on 16 subject codes and 4 titles. Connect: waits on those rulings."
    - The nosubj metric becomes "16 credentials await a subject-code ruling; each ruling clears a row at the next nightly load."
    - The exhibit next need becomes "Curate: the CPL curator names 4 held titles (3 where the classifier is unsure, 1 with a course code left in). Connect: waits on Curate."
    - "Start with" lists the first held titles by name.
  - **Acted on (F).** Lead with "Acted on this Dec 15, 2026: kept all 374 old titles under their canonical credential titles." Then list the earlier actions: the Dec 14 ruling on all 103 held titles (#4794), the Dec 14 CNST ruling for the 8 Street Maintenance credentials (#4807), and the Dec 13 ruling on 29 credentials (#4718).
    - The draft entries are in `card-unblock-2026-12-15-rulings-entries.json`. Append the Dec 13 and Dec 14 subject rulings to `kb/reference/nosubj_subject_rulings.json`, which today stops at Dec 7, and add the four entries to `kb/reference/rulings_waiting.json`. Check the `who` field against the neutral-wording rule before rendering: the card shows no names.
    - These are data edits in the repo files that feed the card. If either file is loaded into the database, it needs COBIx's verdict.
  - **Footer (G).** The link reads "374 old titles, all kept" (use the decided count `left_map_decided`), so it does not turn into "0 old titles" once the nightly writes `kb/left_map_decisions.json`. Rename the stage "Every old title retired" to "Every old title kept or retired".
  - **Scale (H).** After the pair re-point, the card reads "6,259 local titles under about 3,198 credential names". This is computed from `E.names`, so it updates by itself.
- **Colleges and catalogs:**
  - "Addendums collected: 8 of 79 read (71 wait for the reader)."
  - Refresh: name the schedules that exist (Commons data daily, outline census 3 times a week, program-source census weekly).
  - Say "Colleges with every Active program collected: 6 of 118" under the headline.
- **Programs:**
  - Headline: "15,804 of 18,187 complete (87%); 2,383 collected with a named gap".
  - Name the tail (1,937) and the 158 set aside, college to confirm.
  - Confidence bar: 2,383 programs collected with a gap carry one; 52 score 80 or better.
- **Interconnectivity** (Connect report section 3):
  - Stale CVC, ACE and MAP CR ID lines.
  - "ask Malone" becomes "ask the MAP team".
  - "Ruled not needed: 0"; "Blocked" counts the BLOCKED list.
  - Do not mark CVC live until the owner answers Connect decision 1.
- **All cards:** give every progress bar a visible caption. Replace "himself" in Acted-on lines with neutral wording.

## (e) Do NOT do these until the owner rules

Do not apply, load or word any item below as decided. Building the root fix may *show* these items as "Needs you", but it must not settle them.

**Subjects (5)**
1. File KIN (45 colleges, 2,247 courses) under KINE.
2. File ART (105 colleges, 4,491 courses) under ARTS, keeping photography and work-experience courses on their own M-IDs.
3. File CHICANO (9 colleges, 101 courses) under ETHN.
4. File the 27 peer-agreed codes (468 courses) at their peer code.
5. Name the 1,337 held courses from outcomes where collected (655), with a stopgap name for the other 682.

Also still open: VNRS and ACCT have dry runs only (#4579, #4594).

**Connect (8)**
1. Count CVC as live (6 of 16).
2. Read Victor Valley, Napa Valley and Copper Mountain outlines from their public sources.
3. Stop waiting on the Copper Mountain export request.
4. Send the ASSIST key request.
5. Whether the Check ASSIST link-out is within ASSIST's terms.
6. The Oct 17 PPM access note: sent, or send it?
7. Turn on the weekly Program Course File fetch.
8. Allow a registry dataset to be ruled "not needed".

Connect's own "For Sky" list also says the Victor Valley, Napa and Copper Mountain loads wait on the owner's go.

**Courses (1)**
1. Drop Skills from the Courses card's "100% means", or keep it as "0, no course-skills source yet".

Also still on the owner's list: the second mapped remint trigger, 238 fold-or-keep courses, and 85 emptied M-IDs.

**Common CRs (9)**
1. Keep ACE's original text and title-case the lowercase military-style lines in the recommended column only.
2. Use a unit range when at least half of a wording's exhibits give different hours.
3. Leave the subject blank and flagged "check" at confidence 65 for a generic title in an odd subject.
4. Keep the "X" suffix on C-ID numbers.
5. Use "and" instead of "&" even where the C-ID title prints "&".
6. Accept the Review sheet's 580 folds, 243 format fixes and 14 spelling fixes.
7. Ask the MAP team whether COBI's stored ACE text is covered by MAP's data exchange with ACE. This is outreach, so it waits on the owner.
8. Replace the three 100% bullets with the live pair-match measure.
9. Resume human curation of the 1,853 open wordings (the bot recommends no).

The `cr_inventory` table itself is not on this list. Build it as a dataset PR with the `cr_light_fix` flag and a confidence per row, under the Dec 1 "load with a flag" rule. It touches the database, so it needs COBIx's verdict. Do not bake decisions 1–6 into its cleaned wording before they are ruled; load them as flagged proposals.

**Credentials (4)**
1. Drop "Training locations" from the card's "100% means" until the Credential Registry feed is live.
2. Let the goal count two lists (3,130 and 7,495) until they are merged.
3. Add a nightly link-check job.
4. Hold the skills sidebar preview until it is rebuilt on issuer-plus-name keys (Dec 18).

**Exhibits (4)**, each recommended yes by the Exhibits bot
1. Drop SOC from the Exhibits card goal until a source exists, and measure CIP sector alone.
2. Count a kept old title as reviewed and filed, which moves the card from 3,419 to 3,768 of 6,259.
3. Let the nightly stamp May-classified titles at 0.9 or higher confidence as reviewed (1,073 titles), with any person's stamp overriding and an undo.
4. Move the Skills line from the Exhibits card to the Credentials card.

The Exhibits bot also proposes subject calls for the 16 credentials with no subject (Hyundai and Kia to AUTO; Series 63 to FINA; Small Wind to ENVS; the rest need a web check). Those are rulings for the CPL curator's lightning round, not Sky's to apply.

## Done when

- `tests/commons_owner_waits.test.js` passes, and F6 is updated.
- No card says "Nothing waits on you" while an owner class for it is above 0.
- The nightly credential catalog sync passes.
- KIN recommends KINE.
- The six-digit CIP/TOP v4 rows (1,699) are loaded, or proposed in a dataset PR with a dry run, and have a hunt row.
- The (d) wording is live, with no person's names.
- Nothing in (e) has been applied.

## Addendum (Programs, 4:02 PM)
See programs-colleges-card.md. Treat as decided: its section (3) wording (headline, both 100% means lines, bar captions, the "Catalog needs a hand: 4" badge plus "Catalog read missing: 0", stale rule = catalog file newer than our read or the read URL names an older year, addendums 8 of 79, refresh line, drop connection improvements and link the catalog-reader fix item, Copper Mountain line). Land the 446 staged records (COBIx verdict on the load). Hold the setting-aside of the 392 inventory-only programs until the owner rules.

## (f) Count labels: Active in COCI vs found in the catalog (owner ask, Dec 15, 4:03 PM PT)

Full audit: `count-labels-audit.md` in this folder. It has the inventory with file and line, the bucket computation, and the before and after metrics.

**Why the page shows two program totals.** The page shows 18,187 and 20,282, both labeled "Active programs".
- 20,282 is every program with COCI status Active.
- 18,187 = 20,282 − 158 set aside (college to confirm) − 1,937 tail (still to pass, set aside from the target on Dec 13).
- The difference is what was set aside, not catalog presence.
- The only statewide total near 22k is 22,335: Active + Approved (1,423) + Teachout only (630).
- 92,019 "program courses" was not found in the repo or on the saved page. 88,736 is the distinct Active or Approved courses on COCI-Active programs.

**Vocabulary.** Use these labels. Do not use "Approved in COCI": COCI has its own status named Approved, which is not Active.
- **Active in COCI**: status Active in COCI.
- **Offered**: Active in COCI and found in the college's current catalog.
- **Not in catalog**: Active in COCI but not found in the current catalog; flagged, probably inactive at the college.
- **Catalog only**: in the catalog but not Active in COCI; flagged.
- **Catalog not checked**: Active in COCI, with no catalog check on file.

**Buckets now.**
- Programs:
  - Active in COCI: 20,282.
  - Not in catalog: 550 = 158 set aside + 392 checked by the Programs bot. Up to 262 more (letters B and C) are unconfirmed.
  - Offered: 19,732 (18,187 collected + 1,545 still to collect).
  - Catalog only: not computable.
- Courses:
  - 88,736 on programs active in COCI.
  - Catalog course lists exist for only 19 of 118 colleges. In those 19: Offered 13,011, Not in catalog 1,364, unmatched 605, Catalog only 1,873.
  - A statewide course split is not possible until the other 99 colleges have catalog course lists.

**Do now (no ruling needed):**
1. Add `kb/reference/count_labels.json` with the five labels and definitions, and `progress_denominator: "offered"`. Read labels only through one helper.
2. Replace every bare "Active programs" or "courses in Active programs" label in the audit's inventory (items 1-22) with the proposed label. Never print a bare "Active" beside a program or course count.
3. Show "Not in catalog: 550 flagged" beside the Programs bar, and "Still to pass: 1,937 = 1,545 offered + 392 not in catalog (flagged)". On Courses data, show "Catalog checked: 19 of 118 colleges".
4. Add `tests/count_labels.test.js`. It fails when:
   - a rendered count uses bare "Active" next to program or course without a defined label;
   - a progress metric's denominator includes programs or courses flagged not in catalog. Recount: denominator + flagged not-in-catalog + other named exclusions = Active in COCI.
   - Once the owner rules on the Offered denominator: a progress denominator whose `denominator_bucket` is not `offered`, unless it is marked `catalog_unchecked`. Leave this check off until that ruling.

**Do NOT do until the owner rules:**
- Extending the inventory-only rule to all 392 waits on the owner (**call 10**). Do not move the 392 to set-aside until then. This matches the Programs addendum above.
- Changing the Programs denominator from today's target (18,187) to Offered (19,732). That brings the 1,545 offered tail programs back into the count and moves the headline from 100% to 92.2%. It partly reverses the Dec 13 tail set-aside, so it waits on the owner. Until then, land the labels and the flagged count, and keep today's denominator.
- Counting the 262 B/C programs as Not in catalog.
