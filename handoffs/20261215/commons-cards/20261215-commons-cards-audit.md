# CPL Commons cards audit: hidden blockers, unmeasured lines, stale dates (Dec 15, 2026)

Prepared by COBIx on Tue Dec 15, 2026, about 4:30 PM PT. Read-only: nothing pushed, posted or loaded.

**Sources**
- Sam's saved page: the MHTML of `https://cpl-initiative.github.io/cpl-project-tracker/#commons`, "Last rebuilt Dec 15, 3:24 PM PT". The HTML part was pulled out with Python's `email` module and turned into text (`/workspace/cobix/commons-audit/page.txt`). It holds 10 cards: Colleges and catalogs, Programs, Courses data, Subjects, Courses and M-IDs, Exhibit titles, Credentials, Credit Recommendations, Interconnectivity, Plan. It also holds the Priority List sidebar.
- Repo: `origin/main` at `ec21225e31` (the 3:24 PM PT rebuild). Files read: `commons_front.js`, `commons_subjects.js`, `commons.js`, `scripts/build_priority_items.js`, `kb/reference/commons_card_goals.json`, `kb/status/priority_items.json` (generated 7:08 AM PT), `kb/status/commons_data.json`, `kb/status/commons.json`, `kb/status/statewide_subject_codes.json`, `kb/status/subject_decisions.json`, `kb/status/local_subject_titles.json`, `kb/status/collect_hunts.json`, `kb/status/harvest_gap_census.json`, `kb/status/program-requirements.json`, `kb/reference/rulings_waiting.json`, `kb/credentials.json`, `credential_reference_data.js`, `kb/exhibits_review.json`, `kb/exhibit_left_map.json`, `kb/cr_reference_worklist.json`, `kb/status/cdc_integrations.json`, and `tests/commons_card_format.test.js`.
- Domain-bot findings reused, not redone: Courses (`/workspace/commons-bots/courses/courses-mids-card-unblock-2026-12-15.md`), Connect (`/workspace/connect-notes/20261215-connect-stuck-lines.md`), and the Subjects reply relayed to COBIx (read at 856f3618).
- The Programs, Exhibits, Credentials and Common CRs bots had not written findings files when I checked (about 4:00 PM PT). I audited those cards myself.

## 1. Why cards hide blockers (the code path)

1. **The card marks come only from Priority List jobs.** `drawMarks()` (`commons_front.js` ~3906) calls `cardMarks(JOBS.all)` (~3842). `cardMarks` maps each open job to a card through `JOB_CARD` (~3834). If no open job maps to a card, line ~3916 writes **"Nothing waits on you"**. So the text means "no open job is mapped to this card". It does not mean "no decision waits on the owner".
2. **The jobs list leaves out whole decision classes.** A class that was never made a job, or whose job left the list, never reaches a card. Examples:
   - The statewide common-code confirm classes (`confirm`, `draft_differs`, `draft_broad`, `peers` in `kb/status/statewide_subject_codes.json`). No job reads them. The Subjects subline `subjectsParts()` (~3726) prints `HC.decidableCodes` from `heldNow()` (`commons_subjects.js` 623). That counts only held courses whose reason is not a shell title. All 1,337 held courses are shell titles, so it prints **"0 codes need you"**.
   - CR wordings: 1,853 wordings that no rule places and no curator has decided (`kb/status/commons.json` rows[cr].facts.unsettled). There is no CR job, and `card_items` for `cr` has `jobs: []`.
   - Connect decisions (the ASSIST key request, the PPM note, CVC status). Only the `signin` job maps to `interconnect`.
3. **Jobs with no `x` stay on "Your priority list" even when COBI owns them.** `awaitingSam()` (~1627) returns true when `it.x == null`. So `hunts`, `skills` and `stuck` sit on the owner's list with "Owner: COBI". The marks then read "needs action" with no owner. "Needs action" therefore does not say who acts.
4. **"Acted on" reads a short list of feeds.** `cardActs()` (~3372) collects `jobActs()` for the jobs mapped to the card. `jobActs()` (~3341) reads `kb/reference/rulings_waiting.json` (nothing after Dec 1 except `cor` on Dec 12, `signin`/`nosubj` on Dec 7 and `programs`/`topfix` on Dec 2). It adds live reads only for `cor`, `foldlook`, `doubt`, `nosubj`, `exhibit` and `foldretire`. It never reads `kb/status/subject_decisions.json` (16 MUSC saves on Dec 11), the exhibit subject receipts (Dec 14 ST MAIN→CNST, #4807), or the mapped-remint rulings (Dec 8).
5. **An existing test locks the bug in.** `tests/commons_card_format.test.js` (F6) asserts that "a card with no open job reads Nothing waits on you", and that Subjects reads it "with every held code ruled and no title to check".
6. **"Not measured yet" is a flag in the goals file, not a data check.** `kb/reference/commons_card_goals.json` marks 23 lines `"not_measured": true`. Several of those measures can be computed from committed files today (section 2).

## 2. Per-card table

"Owner" below means the CPL curator, the person the page addresses as "you".

| Card | Issue | Evidence | Proposed wording (no names) |
|---|---|---|---|
| **Colleges and catalogs** | Headline does not match "100% means". The headline is 33,129 of 38,311 catalog items (86%). "100% means" asks for catalogs, addendums, unblocked reads, a refresh schedule, connection improvements and a known outline source. | Card lines: "Colleges with every Active program collected: 6 of 118"; "Course outline source known: 111 of 118". | Keep the headline, and add under it: "Catalog part: programs and program outcomes. Colleges with every Active program collected: 6 of 118." |
| | 3 × "not measured yet" | **Addendums:** computable. `kb/status/program-requirements.json` notes.addenda: "The eight addenda … were read on Oct 14 … The other 71 listed addenda wait"; hunt `programs_addenda_unread` frees 71. **Refresh procedure:** partly computable from workflow schedules: `commons-data-main.yml` daily, `course-outline-census.yml` Sun/Mon/Tue, `program-source-census.yml` Sun. No catalog re-harvest schedule exists. **Connection improvements:** no source; drop the line or give it to Connect. | "Addendums collected: 8 of 79 read (71 wait for the reader)." · "Refresh: Commons data rebuilds daily; outline census 3 times a week; program-source census weekly. No catalog re-read schedule yet." · Drop "Recommended connection improvements" until Connect defines it. |
| | Chip "Collect: needs action" with no owner | Jobs on this card: `hunts` (COBI), `stuck` ("4 await your call", Owner: COBI), `cor` (in the COBI section). | "Collect: COBI is working on 3 jobs · Needs you: 4 colleges await your call" |
| | Sidebar "4 await your call" may be wrong | Connect found 3 of the 5 group-H "blocked" colleges have public outlines (Victor Valley 842, Napa Valley 445, Copper Mountain 192 courses). Copper Mountain is also on the "export request went out" park list. | "Colleges with no outlines loaded: N still need a call. 3 have public outlines COBI can read (Victor Valley, Napa Valley, Copper Mountain)." |
| | Acted on Dec 12 | Latest real action: the Dec 12 Copper Mountain export decision (rulings_waiting `cor`, Dec 12). Outline loads since then are COBI work. | Keep Dec 12; add "Last data load: <date>" if wanted. |
| **Programs** | "Nothing waits on you", and the headline says 100% | Headline "18,187 of 18,187 Active programs collected (100%)", but "15,804 of 18,187 complete", bar aria-label 87%, "Programs still to pass: 1,937" (the tail set aside Dec 13). The 158 set aside are "college to confirm". | Headline: "15,804 of 18,187 complete (87%); 2,383 collected with a named gap". Add: "Tail set aside Dec 13: 1,937. Set aside, college to confirm: 158." Marks: "Nothing waits on you" only if no owner class is open (true today, as far as I found). |
| | 2 × "not measured yet" | **Confidence score:** computable. `kb/_program_confidence_bar.py` gives every program a 0–100 bar. `kb/status/harvest_gap_census.json` `triage` lists 2,383 programs with `bar` (52 at 80 or better). **Connection improvements:** no source. | "Confidence bar on programs collected with a gap: 2,383 carry one; 52 score 80 or better." · Drop connection improvements. |
| | Acted on Dec 2 | Programs rulings stop at Dec 2 in rulings_waiting. Program-record loads ran Dec 14 evening PT (receipts for Skyline, Cañada, Barstow and others). | "Last ruling Dec 2. Last program records loaded Dec 14." |
| **Courses data** | "Nothing waits on you" | The `terms` job left the list. But 39 outline hunt rows (3,295 courses) name the curator as owner in `kb/status/collect_hunts.json`: 29 `outline_by_hand` rows for "The CPL curator's lightning round", 3 `outline_source` rows for North Orange colleges with `path_state: sam_hunting`, and blocked-site rows that fall back to the curator's lightning round. No card reads hunt-row owners. | "Needs you: 29 hand-fetch rows (about 50 courses) and 3 North Orange colleges you are working on. COBI: 95 rows." (counts from the file; recompute in code) |
| | "29,185 courses have none yet" next to "134 rows, covering 29,992 courses" | The goal says every course has SLOs "or a visible hunt row". The card never says how many of the 29,185 have a hunt row. | "29,185 courses have no SLOs yet; 134 hunt rows name the reason, owner and recheck date for 29,992 courses." |
| | "Finished when … the count of those readable courses is TBA" | No committed Active-only readable count. | Drop "TBA": "…every course whose outline can be read automatically." |
| | No Acted on line | The card has no acted line at all. | Show the latest outline load or ruling from receipts. |
| **Subjects** (from the Subjects bot) | "Pick a common subject code: 0 codes need you" and "Nothing waits on you" | 87 codes and 9,131 courses wait on an owner confirm: KIN 45 pairs / 2,247 courses; draft_differs 2 / 124; draft_broad 15 / 5,744; peers 69 / 1,016. `heldNow()` counts only non-shell holds. The committed statewide file, before live saves, has 92 codes / 9,941 courses in those classes. | "Common subject codes awaiting your ruling: 87 codes, 9,131 courses. The largest is KIN (2,247 courses)." Show "Nothing waits on you" only when this is 0. (Avoid "confirm" in the subline: test F5 forbids "confirm" in a headline or subline.) |
| | Acted on Dec 2 | `kb/status/subject_decisions.json` decisions: 16 saves on Dec 11 (MUSC). | "Acted on this Dec 11, 2026: 16 local music codes at 16 colleges file under MUSC." |
| | Under-90 split; held line | 450 pairs wait on a confirm; 1,760 are COBI work. 655 of the 1,337 held courses have outlines collected. | "Under 90: 2,139 pairs. 450 wait on your ruling. 1,760 are COBI's work." · "Courses held for want of a title: 1,337. 655 have outlines collected." |
| | Hidden COBI gap | 71 saved noncredit subject decisions are "not applied", mostly "waiting on the per-course reader" (`local_subject_titles.json` decisions.not_applied). | "71 saved noncredit decisions wait on the per-course reader (COBI)." |
| **Courses and M-IDs** (from the Courses bot) | Headline 85 vs "Finished when" 90; "count at 90 is TBA" | 4,322 at 85 or better; 2,352 at 90 or better. | Use 85 everywhere; "2,352 cards also clear 90". |
| | 5 × "not measured yet" | SLOs 10,466 of 15,880 cards; objectives 9,415; credit mode 13,052 of 15,689 one mode; CIP 361 of 15,689 map to one CIP; skills: no source. | Wire the four; drop Skills (Sam's yes/no). |
| | "4,044 cards missing from the M-ID membership list" | All are Sept 3 machine clusters. 3,955 reach local courses; 50 reach none. The link opens "Needs an M-ID", a different list. | "Cards with no local course found behind them: 50." |
| | "Curate: needs action" | Jobs: second mapped remint (636 ready vs trigger 300), 238 fold-or-keep, 85 emptied M-IDs, 3 stale folds (Citrus, held). The first three are owner rulings; the stale folds are COBI's. | "Needs you: 3 rulings (remint trigger, 238 folds, 85 M-IDs). COBI: 3 stale folds." |
| | Acted on Dec 3 | Last owner ruling Dec 8 (mapped remint, applied Dec 9). Last data change Dec 14 (#4816). | "Last ruled Dec 8. Last data change Dec 14." |
| **Exhibit titles** | "Curate: needs action" with no owner | Sidebar: "16 credentials: 16 await your ruling" (`nosubj`) and "4 titles to name" (`exhibit`). Both are owner rulings. | "Needs you: 16 credentials with no common subject, 4 held titles." |
| | 4 × "not measured yet" | **Issuing agency:** computable, `credential_reference_data.js` `issuer` set on 3,009 of 3,130 (kb/credentials.json 2,965). **Training locations:** partial, `trainer` on 351. **Skills:** `kb/reference/industry_credential_skills.json` covers industry credentials (223 of 7,495), not exhibit credentials. **CIP/SOC:** TOP modal on 1,427; no CIP field. | "Issuing agency: 3,009 of 3,130." · "Training provider: 351 of 3,130." · Skills and CIP/SOC: "not built yet" with the owner bot, or drop. |
| | Acted on Dec 7 | Dec 14, 3:17 PM PT: ST MAIN batch → CNST (#4807, receipt `production/saved_2026-12-14T23-17-56Z.json`). Dec 14, 8:08 PM PT: nightly fill saved. Dec 15: #4848 kept all 374 leftover titles. The ST MAIN ruling files under `nosubj` but is missing from rulings_waiting. | "Acted on this Dec 14, 2026: 8 Street Maintenance credentials take CNST." |
| | "374 old titles" link | #4848 (Dec 15) kept all 374 under their canonical titles. The card still says "Every old title retired". | "374 old titles kept under their canonical titles (Dec 15)." |
| **Credentials** | Headline does not match "100% means" | Headline "1,576 of 3,130 credentials with at least one college giving credit". The goal is counted once, stable id, credit status, skills. Pill reads **"Design"**. | Headline: "1,576 of 3,130 credentials have credit at one or more colleges". Pill: "In progress". |
| | 5 lines + subline "not measured yet" | **Credit status:** derivable. 1,576 articulated; 1,554 have no articulation, recommendation or potential college in `credential_reference_data.js`. **Issuing agency:** 3,009 of 3,130. **Training:** 351. **Stable id:** no credential-id field found; the title is the key. | "Credit status: 1,576 articulated; 1,554 with no credit recorded yet." · "Issuing agency: 3,009 of 3,130." · Stable id: "every credential is keyed by its unified title (3,130)" or drop. |
| | "Curate: needs action" | The only job is `skills`, 7,272 industry credentials, **Owner: COBI**. It sits on the owner's list because it has no `x`. | "Curate: COBI is collecting issuer-published skills (7,272 left)." |
| | No Acted on line | No acted feed maps to this card. The credential watch ran Dec 15 (#4829). | Show the latest credential data change. |
| **Credit Recommendations** | "Nothing waits on you" | `kb/status/commons.json` cr facts: **1,853 wordings** "no rule places and no curator has decided", owner "a curator"; `awaiting_look` 135; `names_to_check` 1. The card has no job (`jobs: []`). | "Needs you: 1,853 wordings need a curator's decision (135 await a look; 1 name check)." |
| | Subline and goal line name a table | "The full inventory's settled rows wait on the cr_inventory table"; "Rows of the full CR inventory settled (the cr_inventory table): not measured yet". No `cr_inventory` migration exists on main. The box inventory CSV has 31,055 rows. | "Full inventory: 31,055 rows (Nov 19 count); settled rows not counted yet." Measure from the inventory once it is loaded; until then say "not counted yet", not a table name. |
| | Stale ACE line (folded Curate/Connect) | "MAP already sends ACE's recommendation text nightly; we do not save it yet." Connect: `map_ace_catalog_cr` holds 105,412 rows, saved since Nov 18. | "MAP sends ACE's recommendation text nightly and we save it (since Nov 18); matching it to the rows is the work." |
| | No Acted on line | Curator decisions counted through Nov 19. | Show the last decision date. |
| **Interconnectivity** (from Connect) | "Connect: needs action" | `signin` job: 2 colleges, but only Pasadena is a real sign-in. Victor Valley's public reports answer without a sign-in. | "1 curriculum system behind a sign-in: Pasadena City College." |
| | 2 × "not measured yet" | **Ruled not needed:** 0 by construction (no such status). **Blocked:** the card's BLOCKED list, 3 today, 2 after the stale ACE line goes. | "Ruled not needed: 0." · "Blocked: 2." |
| | Stale registry | CVC still "proposed", but #4867 made "Listed on CVC" live Dec 15. Registry updated Dec 2. | CVC live if the owner agrees (Connect decision 1). |
| | Owner decisions not on the card | Connect lists 8 owner yes/no items (CVC count, VV/Napa/Copper Mountain reads, ASSIST key request, PPM note, weekly Program Course File, "not needed" status). None is a job. | Add a "Needs you: N connection decisions" line fed by the registry. |
| | Acted on Dec 7 | Latest real action: CVC went live Dec 15 (COBI work). | "Last ruling Dec 7. Last connection live Dec 15 (CVC)." |
| | Names in public text | "ask Malone", "Malone's new MAP exhibit module" (Connect, commons_front.js 4375, 4473). | "ask the MAP team". |
| **Plan** | "About 0 Active programs" left; "Need TBA"; "TBA: credit-recommendation wordings curated nothing" | Tail set aside, so 0 left against the re-based target, while 1,937 remain in the tail. | "Active programs: target met; 1,937 in the tail set aside." Replace "TBA" with "no date set". |
| **Progress bars** | Bars have no visible label | 6 `.cmf-meter` bars (Colleges ×2, Programs, Courses data, Courses, Exhibits). Each has an `aria-label` but no visible caption. The Subjects stacked bar draws only the first 3 of 4 bands. Its band names appear only in the folded line below. The Programs bar shows 87% under a 100% headline. | Put a visible caption on every bar ("Complete: 87%"), and label each stack segment or show a legend. |
| **Acted-on wording** | "… himself", "the curator's export request" | 21 "himself" on the page, quoting the owner's words in the third person. | Neutral: "will ask Copper Mountain College for an export of its course outlines". |

## 3. Root fix: one "needs you" count per card, built from every owner-waiting class

**Spec**
1. **Decision-class registry.** Add `kb/reference/commons_owner_classes.json`. Each entry names one decision class:
   `{ id, card, source: "<file>#<selector>", owner: "curator" | "cobi" | "outside", unit, sidebar_job: <job key or null> }`.
   Start with these classes:
   - Subjects: `subject_confirm` (statewide classes confirm, draft_differs, draft_broad, peers; not filed or saved), `held_decidable`, `titles_to_check`.
   - Courses: `remint_trigger`, `foldlook`, `foldretire`, `in_doubt`.
   - Exhibits: `nosubj`, `held_titles`.
   - CR: `cr_unsettled_curator` (commons.json cr facts.unsettled / awaiting_look / names_to_check).
   - Colleges: `stuck_await_call`, `cor_await_ruling`, plus paid extracts.
   - Courses data: `outline_hunt_curator_owned` (hunt rows whose owner names the curator or lightning round), `terms`.
   - Connect: `signin_real`, plus the Connect decision list.
   - Programs: `programs_college_confirm` (158 set aside), if it is the owner's call. Otherwise mark it outside.
   - Any open `decision-*` call from `commons.js decisions()`.
2. **Compute once.** Add `ownerWaits(M)` in `commons_front.js`, or a builder step in `scripts/build_priority_items.js`. It returns, per card, `{ needs_you: [{class, n, unit, href}], cobi: [...], outside: [...] }`, and writes it to `kb/status/priority_items.json` `card_items[].needs_you`. Because the Refresh everything procedure rebuilds this file, the counts stay wired into refresh.
3. **Card marks.** `drawMarks()` reads `needs_you` instead of "has an open job":
   - If any owner class has n > 0, show **"Needs you: N <unit>"** with the classes listed, for example "Needs you: 87 subject codes, 9,131 courses".
   - Otherwise show "Nothing waits on you" plus "COBI is working on N jobs" when COBI classes are open.
   - Pillar chips add the owner: "Curate: needs your ruling" or "Collect: COBI is working on it".
4. **Sidebar.** Every owner class with n > 0 must appear on "Your priority list", either as its `sidebar_job` or as a generated row. Every COBI class goes under "COBI is working on". Jobs with no `x` and Owner COBI (`hunts`, `skills`) move to the COBI section.
5. **Acted on.** `cardActs()` also reads each card's decision and receipt files: `subject_decisions.json` `at`, exhibit subject receipts, mapped-remint rulings, load receipts. Show "Last ruling" and "Last data change" separately.
6. **Not measured.** A goals line may say "not measured yet" only if no committed source can compute it. Otherwise it shows the measure, or is dropped.

**CI test:** `tests/commons_owner_waits.test.js` (runs in `npm test` / the CI `test` job).
- It loads the page in jsdom the way `tests/commons_card_format.test.js` does.
- It recomputes each class **independently from the source files** named in the registry, not from `priority_items.json`, so a shared bug cannot hide.
- Assertions:
  1. For every card, the card's marks text contains "Needs you" with the summed owner count whenever any owner class for that card has n > 0. It reads "Nothing waits on you" only when every owner class for that card is 0.
  2. For every owner class with n > 0, the sidebar's `#cmf-jobs-list` holds a row whose `data-job` is that class's `sidebar_job` or `class-<id>`, and the row is not inside `#cmf-cobi-list`.
  3. Every open job on "Your priority list" has `owner` naming the curator, or a positive `x`. A COBI-owned job with no `x` fails.
  4. Every card's "Acted on" date is at least the newest date in that card's registered decision files.
  5. Every card goal line marked `not_measured` names no source in a small allowlist of computable metrics.
- Fixture check: with today's data the test must fail on Subjects (87), CR (1,853) and Courses data (curator hunt rows). It passes once the fix lands.
- Update `tests/commons_card_format.test.js` (F6), which today asserts the Subjects "Nothing waits on you". Keep F5: do not use "confirm" in headlines or sublines.

## 4. Hidden blockers, ranked

1. **Subjects: 87 codes, 9,131 courses** wait on the owner's ruling. The card says "0 codes need you" and "Nothing waits on you". KIN→KINE alone is 2,247 courses, and the recommender wrongly picks PEDS.
2. **Credit Recommendations: 1,853 wordings** need a curator's decision (135 await a look). The card says "Nothing waits on you", and its full-inventory line waits on a table that does not exist on main.
3. **Courses and M-IDs: 3 owner rulings** sit on the sidebar but not in words on the card: the second mapped remint trigger (636 ready vs 300), 238 fold-or-keep courses, and 85 emptied M-IDs. The card's "Acted on" is stale (Dec 3 vs Dec 8).
4. **Colleges: "4 await your call"** on outlines. Three of the five "blocked" colleges have public outlines, and Copper Mountain has an export request out for outlines that are public. The owner line says COBI.
5. **Courses data: 39 curator-owned outline hunt rows** (3,295 courses), while the card says "Nothing waits on you".
6. **Exhibit titles: 16 credentials with no subject and 4 held titles** await the owner. The chip says "needs action" without saying who. "Acted on" shows Dec 7, but the last ruling was Dec 14.
7. **Connect: up to 8 owner yes/no decisions** are not on the card. The card lists Victor Valley as behind a sign-in, and CVC shows as proposed although it is live.
8. **Programs: the 100% headline** hides 1,937 tail programs and 2,383 collected with a gap. The 158 "college to confirm" programs are not explained.
9. **Credentials:** "Curate: needs action" is COBI's skills collection. The pill says "Design".
10. **Subjects: 71 saved noncredit decisions** are not applied (COBI reader gap).
