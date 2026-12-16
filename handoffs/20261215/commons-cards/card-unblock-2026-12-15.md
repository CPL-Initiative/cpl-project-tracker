# Exhibits card unblock report, Dec 15, 2026 (3:55 PM PT)

Read only. Every number below was read from public main at commit 856f3618367b172189e70c61f3ff78c159f27b3d (Dec 15, 2026, 3:35 PM PT) using raw files and public GitHub reads. Nothing was written to GitHub or Supabase, and /workspace/lay/repo was not touched. Scratch copies of the files I read are in /workspace/commons-bots/exhibits/raw/.

## 1. What I cleared or measured

### Packages: which have landed on main

| Package | Landed? | Evidence | What is left |
|---|---|---|---|
| nosubj-29-2026-12-13 | Yes | #4718, 1f25376, Dec 13 9:39 AM PT; load receipts e413f2b and 1e520e1 | Nothing. Only the card's "Acted on" text is stale (section 3). |
| held-titles-2026-12-14 (103 rulings) | Yes | #4794, 39dd1ce, Dec 14 10:21 AM PT (add-only load, receipt kb/migrations/2026-12-14_s808_held_titles_103_receipt.json) | Held list went 103 (Dec 13) to 4 today (kb/exhibits_review.json, written Dec 15 7:58 AM PT). |
| held-titles fixes F1 to F6 | Yes | #4795, cd0e27d, Dec 14 10:35 AM PT | Nothing. |
| nosubj-8-2026-12-14 (LATTC ST MAIN, CNST) | Yes | #4807, 438a783, Dec 14 3:12 PM PT; receipts cf2331f and 995d6a7 | Nothing. The 11 more ST MAIN credentials got CNST from the nightly fill: none is in the live 16. |
| another-look-2026-12-10 | No load commit found, but the queue is empty | kb/exhibits_sweep.json (Dec 15 7:58 AM PT) holds 0 cards, all six rules at 0 | I cannot read kb_curation from here, so I cannot confirm the six rows were saved. The queue itself is clear, so no card line waits on it. |
| production-2026-12-07 (CIP/TOP v4) | No | The only CIP load on main is the Dec 5 two-digit run (kb/exhibit_cip_out/saved/saved_2026-12-05T22-24-41Z.json); kb/_exhibit_cip_fill.py writes two-digit sectors only. | 1,699 rows to load (CIP 54 filled + 149 replaced = 203; TOP 1,398 filled + 98 replaced = 1,496; 54 kept rows are no-ops). It waits on the 6-digit loader, not on Sam. |
| Keep all 374 old titles | Yes, rows applied | #4848, 2a02794, Dec 15 8:52 AM PT; second apply #4858 (6b1e3da) and live check #4870 (6f78331) | The card still reads 374 because kb/left_map_decisions.json does not exist on main yet (404 at 856f361). The nightly writes it. See section 3, item G. |

Correction to what I told Sam earlier today: I said the count would wait on Sky's load. For the 8 ST MAIN credentials that was already out of date. #4807 had loaded them on Dec 14 at 3:12 PM PT, and the nightly worklist of Dec 15 4:08 AM PT no longer lists them. The 16 credentials on the card now are different ones.

### The pair re-point claims from COBIx

- "66 new canonical names": the repo says something slightly different. .github/workflows/cred-pairs-apply.yml line 27 says the Dec 15 rebuild creates 68 titles, and 66 of them carry a credited course, so they read a subject from it. The other 2 will land on the nosubj list. So 68 are new and 66 have a subject; the card's "3,130 credential names" becomes about 3,198.
- Digest e0149e7c75046f47: I cannot verify it from public reads. The digest is printed in the workflow run's log and artifact, which need a sign-in. Four runs of "Cred-Ref: Pair Re-point Apply" finished green between 2:15 PM and 3:48 PM PT today (run ids 49661077416, 49670695927, 49676282602, 49677358037). The public API does not show whether any of them used mode apply or dry-run.
- "All 374 left-MAP titles kept": confirmed. The migration is kb/migrations/2026-12-15_s814_left_map_keep_374.sql with 374 rows and titles_sha256 649308533edd...; the live check after the second apply read 374 rows (#4870).

### The card lines, measured

Source of the card text: commons_front.js, checksCard key "exhibit" (lines 4322 to 4348), goal lines from kb/reference/commons_card_goals.json (cards.exhibit.lines), figures from GOAL_METRICS (commons_front.js lines 4121 to 4175).

| Card line | Today | What it really counts |
|---|---|---|
| Local titles reviewed and filed | 3,419 of 6,259 | 1,568 stamped by a person and 1,851 by a rule. Of the 2,840 without a stamp: 2,487 were classified in May 2026 by the batch classifier and never stamped (1,073 at 0.9 or higher, 608 at 0.8 to 0.9, 605 at 0.6 to 0.8, 201 below 0.6); 349 are old titles Sam kept (25 of the 374 already carry a stamp); 4 are titles MAP carries with no entry yet. Only 64 are in tonight's classifier queue (kb/cer_procedures_out/latest.json). |
| Credentials with no common subject code | 16, "149 on 25 hunt rows, and 0 waiting on the nightly fill" | See below. |
| Skills, Training locations, Issuing agency, CIP and SOC sectors | "not measured yet" ×4 | Measures in section 3. |

The "16 ... 149 ... 25" line. I checked each number against kb/status/collect_hunts.json and kb/exhibit_subject_out/worklist.json:
- 16 is correct: credentials with no subject right now (18 exhibits). By issuer: 9 Local High School, 3 California Community Colleges, 4 with no issuer named.
- 25 is the count of hunt rows whose kind starts with "exhibit_" (22 exhibit_no_signal, 1 exhibit_subject_held_dec4_filing, 1 exhibit_no_articulated_course, 1 exhibit_subject_skipped_on_load).
- 149 adds the "frees" figure of those 25 rows, and the rows count different things: 123 credentials, 20 exhibit groups, 5 exhibits and 1 title. It is a sum of unlike units, so it can never be compared with 16. The code then prints max(0, 16 − 149) = 0 "waiting on the nightly fill", which is wrong: all 16 wait on a person.
- Side by side, the working case and the stuck case: the 16 live credentials (for example Hyundai Express Technician, Kia Elite Certification: Maintenance Technician, Steam Plant Operation 1) and the examples named on the 25 hunt rows overlap on 0 of 18 exhibit ids. Every one of the 25 rows is past its recheck date (the 22 no-signal rows and the Dec 4 filing row on Dec 12, the Cabrillo row on Dec 11, the g1346 row on Dec 10) with no outcome recorded. The rows describe the Dec 1 worklist of 600, not today's 16.

Why the 16 are new: the credentials card went to 0 on Dec 7 and to 8 on Dec 13. Today's 16 appeared in the Dec 15 4:08 AM PT nightly. Two of them (Hyundai and Kia) exist because of the Dec 14 title rulings that renamed them, so a title ruling can create a no-subject credential.

My calls for the 16, to bring to Sam as one lightning round: Hyundai and Kia go to AUTO (the model courses are AUTO M1293 and AUTO M1301); Series 63 goes to FINA, as Sam put Series 6 and SIE there on Dec 7; Small Wind Energy Systems Principles and Practices goes to ENVS, as Sam put Introduction to Renewable Energy there. The 9 local high school health and computer titles and the 2 Steam Plant titles need a web check before I put a call on them.

### Quiet blockers for COBIx (standing duty)

1. 25 exhibit hunt rows in kb/status/collect_hunts.json, all past their recheck date (Dec 10 to 12) with no outcome recorded. Examples: hunt-exhibits-nosig-issuer-missing-las-positas (frees 27 credentials, recheck Dec 12, its own note of Dec 9 says the worklist already reads 0), hunt-exhibits-nosig-ccc-foothill-college (11, Dec 12), hunt-exhibits-g1346-subject-skip (1, Dec 10). None of the 25 touches a credential on today's list.
2. CIP/TOP v4 (production-2026-12-07, 1,699 rows) has no hunt row, owner or recheck date in collect_hunts.json. The four exhibit hunt kinds do not mention CIP or TOP. It has waited since Dec 7.
3. kb/left_map_decisions.json is missing, so the "374 old titles" figure cannot clear until the nightly writes it.

## 2. What is still stuck, with side-by-side evidence

| Item | Stuck case | Working case | Difference | Held by |
|---|---|---|---|---|
| "Acted on this Dec 7" | The card reads the Dec 7 entry | The nosubj job from Dec 13 and Dec 14 is loaded and live (#4718, #4807) | kb/reference/nosubj_subject_rulings.json holds 391 rulings dated Dec 4, 5 and 7 only (0 for Dec 13 or 14), and kb/reference/rulings_waiting.json holds one nosubj entry (Dec 7) and none for job "exhibit". The card only shows what those two files list. | COBI (a data edit) |
| "374 old titles" | Reads 374 | The 374 rows are applied | kb/left_map_decisions.json is absent; kb/_build_commons_status.py left_map_counts reads it to take decided titles out of "open" | COBI, clears itself at the next nightly (cron 06:17 UTC, 10:17 PM PT tonight) |
| CIP and SOC sectors | not measured | CIP sector is derivable for 2,846 of 3,130 credentials (kb/exhibits_adoption.json, field s) | There is no SOC field in credential_reference_data.js, kb/exhibits_adoption.json or any kb file name on main. SOC has no source. | Outside (a source has to be found) |
| Skills on each credential | not measured | Credentials card measures 223 of 7,495 industry credentials (kb/reference/industry_credential_skills.json) | On the 3,130 exhibit credentials only 19 match a skills-file name exactly, so a measure here would be a poor copy of the Credentials card's | Credentials bot (owns it) |
| CIP/TOP v4 | not loaded | Dec 5 two-digit CIP load worked (receipt kb/exhibit_cip_out/saved/saved_2026-12-05T22-24-41Z.json) | v4 needs six-digit CIP and TOP, which kb/_exhibit_cip_fill.py cannot write | COBI / Sky (a loader) |
| Pair re-point | workflow on main (#4874, afe84a8) | 4 green runs today | digest and mode not readable without a sign-in | COBIx |

## 3. Exact wording, and where each line is rendered

A. "Credentials with no common subject code" line (kb/reference/commons_card_goals.json line "credentials_no_subject"; text built at commons_front.js lines 4153 to 4158 from huntRows(M, "exhibit_")).
- Replace with: "16 credentials, all waiting on a ruling: 9 from local high schools, 3 from community college courses, 4 with no issuer named."
- Code change: drop the huntRows tail (commons_front.js lines 4154 to 4157) and split by the issuer field of kb/exhibit_subject_out/worklist.json items.
- Hunt rows: close or recheck the 25 exhibit_* rows in kb/status/collect_hunts.json (built by kb/_collect_hunts.py) and keep a row only when its credential is on the live worklist.

B. The four "not measured yet" lines (kb/reference/commons_card_goals.json, cards.exhibit.lines, each now {"label": ..., "not_measured": true}; the page draws them in goalSub, commons_front.js line 4128 onward, which prints "not measured yet" for any line marked not_measured).
- Issuing agency: change to a metric. Wording: "Issuing agency: 3,009 of 3,130 credentials name one." Source: unified_titles[].issuer in credential_reference_data.js (121 are blank). Add GOAL_METRICS.credentials_issuer beside credentials_with_credit (commons_front.js line 4156) and an issuer count in credential_list (kb/_build_commons_status.py line 779).
- Training locations: rename to "Training provider named" because no location field exists. Wording: "Training provider named: 351 of 3,130 credentials." Source: unified_titles[].trainer. If Sam wants true locations, that needs a source and a hunt row.
- CIP and SOC sectors: split. Wording: "CIP sector: 2,846 of 3,130 credentials." Source: kb/exhibits_adoption.json credentials[].s (202 credentials are not in that file). Drop SOC from this card until a source exists (decision 1).
- Skills on each credential: drop the line and keep the words in "100% means". Replace with a pointer: "Skills: counted on the Credentials card (223 of 7,495 industry credentials)." The Credentials card shows the same four "not measured yet" lines, so I recommend the Credentials bot (193e1ce6) does the same there.

C. "Local titles reviewed and filed" (GOAL_METRICS.titles_filed, commons_front.js line 4152; E.stamped from kb/_build_commons_status.py row_exhibit).
- Replace with: "3,419 of 6,259 local titles carry a review stamp. 2,487 were classified in May 2026 and not yet stamped, and 349 are old titles kept as they are."
- If a kept old title counts as reviewed and filed: 3,768 of 6,259 (60.2 percent).

D. "Curate: needs action" on the card (pillarMarks, commons_front.js lines 3889 to 3893, drawn by drawMarks lines 3906 to 3918 from cardStates). Replace with: "Curate: the CPL curator rules on 16 subject codes and 4 titles. Connect: waits on those rulings." For any job, the wording is state, then owner, then count and unit; the owner label already exists as "owner" in kb/status/priority_items.json.

E. Priority sidebar (kb/status/priority_items.json, built by scripts/build_priority_items.js; next_need comes from nextNeed, commons_front.js lines 3896 to 3899).
- nosubj next need: "Curate: the CPL curator rules a subject code for 16 credentials. Connect: waits on Curate."
- nosubj metric: replace "16 credentials: 16 await your ruling; a loaded subject clears a row" (built in commons_front.js near line 3525) with "16 credentials await a subject-code ruling; each ruling clears a row at the next nightly load."
- exhibit next need: "Curate: the CPL curator names 4 held titles (3 where the classifier is unsure, 1 with a course code left in). Connect: waits on Curate."
- exhibit "Start with: The first title on the view" becomes: "Start with: “Industry Training Evidence for CNT 8001”; “Portfolio - Materials Of Construction”; “Portfolio - O.S.H.A. Based Safety Standards: Construction & Industry”."

F. "Acted on" (rendered by actedLine, commons_front.js lines 2133 to 2140, called from drawMarks line 3914 with cardActs("exhibit"), line 3372, which collects jobActs, line 3341: nosubjActs line 3528 reading kb/reference/nosubj_subject_rulings.json, entries of kb/reference/rulings_waiting.json by job, and exhibitActs line 3364).
- New lead line: "Acted on this Dec 15, 2026: kept all 374 old titles under their canonical credential titles."
- Earlier actions, newest first: "Dec 14, 2026: ruled on all 103 held titles: 97 kept in one batch and 6 decided one at a time, done in #4794." "Dec 14, 2026: assigned CNST to the 8 Street Maintenance credentials from Los Angeles Trade-Technical College, done in #4807." "Dec 13, 2026: assigned a subject to 29 credentials (CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1), done in #4718." The Dec 7 line stays.
- Data edit: append the 8 and 29 rulings to kb/reference/nosubj_subject_rulings.json (from kb/reference/exhibits_production_2026-12-13/nosubj_rulings.csv and kb/reference/exhibits_production_2026-12-14/nosubj_rulings.csv), and add four job_ruling entries to kb/reference/rulings_waiting.json. The draft entries are in /workspace/commons-bots/exhibits/card-unblock-2026-12-15-rulings-entries.json. No person is named in any of the wording.

G. "374 old titles" footer link (commons_front.js line 4348; row built by kb/_build_commons_status.py lines 191 to 224). It should read as kept, not as open: after the next nightly writes kb/left_map_decisions.json, E.left becomes 0 and the link would read "0 old titles", which hides the work. Replace with: "374 old titles, all kept" (add the decided count, left_map_decided, to the link text) and change the "Every old title retired" stage name (line 4338) to "Every old title kept or retired".

H. "Scale" definition (the defs list of the exhibit card in commons_front.js, line 4318 onward): after the pair re-point it reads "6,259 local titles under about 3,198 credential names". It is computed from E.names, so it updates by itself.

## 4. Decisions only Sam can make

1. Drop SOC from the Exhibits card goal until a source exists, and measure CIP sector alone? My call: yes.
2. Count an old title Sam kept as reviewed and filed, which moves the card from 3,419 to 3,768? My call: yes.
3. Let the nightly stamp May-classified titles at 0.9 or higher confidence as reviewed (1,073 titles), with any person's stamp overriding and an undo? My call: yes.
4. Move the Skills line off the Exhibits card to the Credentials card? My call: yes.

## Three numbers

1. What is left, in total: 2,880 items across the Exhibits card and lists. That is 2,840 local titles without a review stamp (6,259 minus 3,419), plus 16 credentials with no subject, 4 held titles, and 20 renamed titles on the review list (5 brought back, 13 dead ends, 2 dead retires). Of the 2,840, 349 are old titles Sam already kept, so 2,531 are truly open. Only 20 await Sam's ruling (16 subject codes and 4 titles). Also outstanding: 1,699 CIP/TOP rows waiting on a loader, 68 new canonical titles waiting on the pair re-point apply, 25 stale hunt rows.
2. New scope since Dec 1 not counted before: 168 items, plus 68 canonical titles. Held titles went from 0 (Dec 1) to 14 (Dec 7) to 103 (Dec 13) and 4 more today, 107 in all. The no-subject list went from 0 (Dec 7) to 29, then 8 (the LATTC Street Maintenance batch), then 16 today, 53 in all; another 11 Street Maintenance credentials never reached the list because the prefix fix landed first. The renamed-title list grew from 12 to 20, 8 more. The 68 new canonical titles come from the pair re-point. The earlier 600 no-subject credentials of Dec 1 were cleared by Dec 7.
3. The single move that unlocks the most: load the six-digit CIP and TOP rows of production-2026-12-07 v4, 1,699 rows, held by COBI (Sky writes the loader); it needs no review from Sam. Runner-up: Sam's yes on decision 3 would stamp 1,073 titles and take the headline from 3,419 to 4,492 of 6,259 (71.8 percent).
