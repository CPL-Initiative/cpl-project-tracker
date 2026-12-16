# Courses and M-IDs card: every "needs action", "not measured yet", "TBA" and unclear line (Dec 15, 2026)

Drafted by the Courses bot on Tuesday, December 15, 2026, about 4:30 PM Pacific Time (PT), for COBIx, relaying Sam's ask of 3:39 PM PT. Read-only. Nothing was pushed, posted, emailed or loaded; no college was contacted; no student data was used (aggregates only). Nothing here is a ruling: each proposal is mine, and the card changes go to COBIx, then to Commons Clarity for a plain-words check, then to Sky.

Sources read: the tracker at commit 856f361 (main, December 15, 2026, 3:35 PM PT), `commons_front.js`, `kb/reference/commons_card_goals.json`, `kb/status/commons.json`, `kb/status/course.json`, `kb/status/priority_items.json`, the auditor's `kb/row_audit/latest.json` (built Dec 15, 7:57 AM PT), `kb/coci_minted_courses.json`, `kb/coci_minted_memberships.json`, `kb/coci_minted_singletons.json`, `unified_courses_members.js` (Dec 15, 7:53 AM PT), the committed outline reads under `kb/course_outcomes/`, and `cip_crosswalk_data.js`. Scripts and outputs are in `evidence/courses_mids_card_2026-12-15/` (list at the end).

## Words used here

- **Card**: one common course on the Courses page, named by its M-ID (the shared course ID, for example SPAN M1051). A card also covers a C-ID or CCN group.
- **Auditor**: the automatic check, `kb/_row_audit.py`. It scores each card 0 to 100 from its stored fields.
- **SLO**: a student learning outcome. **Objective**: a course objective. Both come from a college's course outline of record (COR).
- **TOP / CIP**: two code systems that classify a course by field. TOP is the state's older code; CIP is the federal one that replaces it (the TOP-to-CIP transition is fall 2026).
- **Machine-cluster card**: a card made on Sept 3, 2026 by `kb/_zband_retire_apply.py` when the Z-band IDs were retired; its local courses are listed in its `_machine_cluster_members` field instead of in the membership list.
- **Confidence**: 0 to 100, my own confidence that the figure is right.

---

## (1) What was cleared or measured, with numbers

### 1a. The 85 versus 90 threshold: measured, and I recommend 85 everywhere (confidence 90)

| Score line | Cards at or above it | Share of 15,885 |
|---|---|---|
| 80 | 7,708 | 48.5% |
| **85 (the auditor's own "ready" tier; the headline)** | **4,322** | **27.2%** |
| **90 (what "Finished when" says; the "count at 90 is TBA")** | **2,352** | **14.8%** |
| 95 | 481 | 3.0% |

The 85 figure reproduces the card exactly (4,322 of 15,885). The 90 figure is now measured: **2,352 cards**, so 1,970 cards sit between 85 and 89. I rebuilt the count the way the auditor does (a merge target writes a Course row and a Unified row and counts once at the better score; flagged cards are kept for the record and not counted). The rebuilt total is 15,880; the audit counts 5 more cards a person kept in the counts, and all 5 are "needs review", so no ready count changes.

Why 85: the auditor's tiers are fixed in code at 85 / 65 / 40 (`READINESS_TIERS`), and every other surface reads that "ready" tier (the Courses List chips, SkyView, the goal line, the sidebar). The 90 comes from the Subjects card, whose 0-100 score is a different scale (common-code confidence per college-and-code pair); I found no ruling from Sam that sets 90 for Courses. Moving to 90 would need a code change and would cut the headline from 4,322 to 2,352. One number, 85, removes the mismatch with no code change.

### 1b. "11,047 need review, 516 need repair": explained, with the breakdown (confidence 90)

Source: `kb/row_audit/latest.json`, tiers `[0.85 ready, 0.65 needs_review, 0.40 needs_repair, 0.00 not_ready]`; `kb/status/course.json` copies the counts; `commons_front.js` (`Cd.review`, `Cd.repair`) prints them; the auditor reruns every 24 hours. The score is a weighted sum of six stored fields: discipline 30%, credit status 20%, typical units 20%, description 15%, TOP code 10%, confidence 5%. A field a person or a rule confirmed scores 1.0; a field only the original seed pass set scores 0.3; a missing or conflicting field scores 0.

In plain words:
- **Needs review (score 65 to 84)** means the card is usable but something on it is unconfirmed. **11,047 cards.**
- **Needs repair (score 40 to 64)** means a field is missing or contradicts the rest. **516 cards.**
- Not ready (below 40): 0.

| Tier | Cards | Main cause (each card counted once, first cause in this order) | Cards |
|---|---|---|---|
| Needs review | 11,042 (plus 5 kept by a person = 11,047) | Discipline never confirmed (set by the seed pass, so the score is capped at 79) | 9,043 |
| | | Units look off (unit anomaly) | 683 |
| | | No tag, fields just score 65 to 84 | 334 |
| | | Colleges' TOP codes span several fields (possible over-merge) | 300 |
| | | Blank description marked "no public description" | 203 |
| | | TOP disagrees with the discipline / title disagrees with the discipline | 144 / 135 |
| | | Other (empty cluster, no member course, blank discipline, outlier, others) | 200 |
| Needs repair | 516 | Discipline never confirmed and another weak field | 340 |
| | | A local subject code disagrees with the card's discipline | 154 |
| | | Blank discipline / blank description | 17 / 5 |

So **82% of "needs review" (9,043 of 11,047) is one thing: the discipline was never confirmed.** That is the "seedless" pile (9,720 cards carry the tag; 336 of them still reach ready through their Unified row). The fix is the existing seed-confirm path and the remint, not more collection. Evidence: `threshold_and_review_repair.json`.

### 1c. "4,044 cards missing from the M-ID membership list": cause found; it is a counting gap, not 4,044 lost cards (confidence 95 on the cause, 85 on the resolution counts)

- Where it comes from: `kb/_build_commons_status.py`, `membership_gap()`, counts the cards in `kb/coci_minted_courses.json` (19,581) that have no entry in `kb/coci_minted_memberships.json` (15,537 entries). 19,581 minus 15,537 is 4,044, an exact match.
- Cause: **all 4,044 are machine-cluster cards**, made Sept 3, 2026 by `kb/_zband_retire_apply.py`. That script wrote, on purpose, "this record carries the aggregate and has no membership entry of its own"; the local courses stay in `_machine_cluster_members` (10,682 member IDs across the 4,044 cards) and in `kb/coci_minted_singletons.json`.
- It is not the null-description pile and not seedless cards as such: only 106 of the 4,044 have a null description in the file (the same Sept 3 script also made the 3,924 blank-description cards that #4816 has since filled, so the two problems share a parent, not a cause). 3,897 of the counted ones also carry the seedless tag, because machine clusters have no confirmed discipline.
- Resolved, by following the members into the singleton file: **3,955 of the 4,044 cards reach at least one local course** (10,260 local courses at 120 college names). **89 reach none**: 39 of those recover through `kb/mid_forwarding.csv` or the fold pointers, leaving **50 cards with no local course found** (113 member IDs that no later remint kept).
- 115 of the 4,044 are flagged merged, 4 inactive and 6 not applicable, so 3,919 are counted cards.
- The metric's link is wrong as well: it opens `#coci-lookup/list/nomid`, the "Needs an M-ID" list, which counts local courses with no identity (8,164 of 141,688 COCI courses before the page's kept notes), a different object from cards.

### 1d. The five "not measured yet" lines: four now have a real measure, one has no source

All from committed files on main; denominator 15,880 counted cards unless stated (confidence 80 for the outcome lines, 85 or better for the rest).

| Line | Measure I computed | Share |
|---|---|---|
| **SLOs** | **10,466** cards have a student learning outcome on file for at least one local course | 65.9% of 15,880 |
| **Objectives** | **9,415** cards have course objectives on file for at least one local course (9,124 have both; 10,757 have either) | 59.3% |
| **Credit mode** | **13,052 of 15,689** M-ID cards carry one credit mode their local courses agree on (Credit 13,391, Noncredit 1,295, Noncredit Enhanced 1,003 across all 15,689); **2,637 are mixed** (local courses disagree) | 83.2% settled |
| **CIP** | **0** cards store a chosen CIP code (the card has no CIP field). Every card's TOP code maps to CIP candidates in the official crosswalk, but only **361 of 15,689** map to exactly one CIP code | 2.3% unambiguous |
| **Skills** | no course-skills dataset exists (see section 2) | not measurable |

How the outcome measure works: it reuses the repo's own loader rules (`kb/_mid_outcomes_compare.py`, 125,279 filed rows, 69,638 courses, 71 hosts) and joins each card's member courses by college and normalized course code. 236 counted cards are absent from the members file and count as "none". The live table can differ by a few hundred rows from the committed reads. Evidence: `outcomes_per_card.json`. For comparison, the same table on December 12 gave 10,996 of 15,880 cards (69%) with outcome text of either kind.

### 1e. Other lines checked

- **"Every program course under an M-ID" (figure TBA).** Now has a proxy: of 92,019 distinct college-and-code pairs listed in the 19,590 collected program records, **75,965 (82.6%) have an M-ID, C-ID or CCN**, **1,498 (1.6%) are COCI courses with none**, and **14,556 (15.8%) match no COCI row** (a code spelled differently, or a code not in COCI). This is not filtered to Active programs, so confidence is **50**. The exact figure needs the live table (section 2).
- **Description (537 cards).** Reconciled with the Dec 14 blank-descriptions report: #4816 (merged Dec 14, 7:23 PM PT) filled **5,301** cards (4,666 from member COCI text, 98 from collected text, plus 537 marked "no public catalog description found"). The 537 are not blank by neglect: no public text exists in anything we hold. My Dec 14 report found 86 of the formerly blank cards had a public source not yet read, so about 86 of the 537 can still drop out.
- **Units or unit range (3,195 cards).** The rule (`_classify_unit_anomaly`) fires when the card's single typical-units value is held by fewer than half of its local courses. Sam's rule says an identity keeps its unit range, so "units look wrong" overstates it; it means "colleges disagree".
- **The Curate pillar's "needs action"** comes from four open jobs: the second mapped remint (636 M-IDs ready against a trigger of 300; 213 are not on the Dec 9 pinned list and 141 of the 564 pinned no longer pass), 238 courses to fold or keep, 85 emptied M-IDs to retire, and 3 stale folds. The 3 stale folds are Citrus College courses (COMM 5, MATH 955, GEOG 10), and Citrus is held, so that job belongs on the settled-and-parked card, not in the active list (Sam's Dec 12 norm).
- **"Acted on" Dec 3**: see 1f.

### 1f. "Acted on" still shows Dec 3: found, and it is a feed gap (confidence 90)

- What feeds it: `cardActs("courses")` in `commons_front.js` gathers acts from only the jobs mapped to the card (`JOB_CARD`: doubt, owed, foldretire, foldlook, foldstale, remint). Today those yield only the **25 settled rulings in `kb/ccr_doubt.json`** (the newest five dated Dec 3), plus live doubt rulings. `kb/reference/foldlook_rulings.json` and `foldretire_rulings.json` hold **0 rulings**, `kb/reference/rulings_waiting.json` holds **no entry with job "remint"**, and the in-doubt queue is empty (0 cards), so nothing newer can appear.
- What actually happened on Courses since Dec 3 (times in PT):
  - Dec 8, 4:12 to 5:25 PM: Sam ruled the five mapped-remint calls (bar, Art umbrella, EMT/EMST, DENT M1105 split, COMP M1038 split). Applied Dec 9 (#4445, merged Dec 9). This is the newest Courses ruling by Sam, and it is not in the feed.
  - Dec 9: second mapped-remint readiness card built (#4444).
  - Dec 10, 1:48 AM: Sequoias outline load (#4488); Dec 11, 4:47 PM: Chaffey (#4593); Dec 12, 7:06 AM: Cuyamaca (#4657); Dec 13, 11:06 AM: Sierra (#4731); Dec 13, 12:11 PM: College of San Mateo (#4730); Dec 14, 2:38 AM: Shasta (#4772); Dec 14, 7:41 AM: Hancock (#4781). These feed the SLO and objective lines.
  - **Dec 14, 7:23 PM: #4816, 5,301 blank card descriptions filled.** This is the newest change to Courses data.
- Correct date: **Dec 8, 2026 for Sam's last ruling on this card; Dec 14, 2026 for the last change to its data.** The card should show both.

---

## (2) What is still stuck, with side-by-side evidence

### S1. Course skills: no source exists (angles tried: 5; confidence 90)

| Angle | What it showed |
|---|---|
| Repo search for a course-level skills file (`course_skills`, `skills_for_course`, card fields) | None. The card record (`coci_minted_courses.json`) has 40 fields and no skills field. |
| Side by side: credentials vs courses | Credentials have a skills file (`kb/reference/industry_credential_skills.json`; 223 credentials with issuer-published skills). Courses have none. |
| The nearest thing, `library/adopt/adopt_align.json` | It aligns credential skill areas to course outcomes by word overlap, labeled "illustrative"; it covers credentials, not cards. |
| Check the assumption "skills can be derived from SLOs" | Sam's Dec 2 direction builds skills from what each issuing agency says holders can do, on the federal Advanced CTE framework, credential-first; nothing derives course skills. |
| Change one input: search the Commons card goals for a Courses skills line elsewhere | The only skills line on any card is Credentials'. |

Still stuck because there is nothing to count. This is the one "not measured" line I recommend dropping from "100% means" (section 3). It overlaps the Credentials bot's skills work.

### S2. CIP: chosen-CIP roll-up does not exist (angles: 4; confidence 85)

| Angle | What it showed |
|---|---|
| Card field check | No CIP field on any of the 19,581 cards. |
| TOP-to-CIP crosswalk side by side with the cards | 15,689 of 15,689 TOP codes map to official CIP candidates; 15,328 map to several (one-to-many). |
| The college-side CIP fit-check (`cip_status_counts.json`) | It works on local courses: 131,715 local courses, 62,555 ready, 66,589 review, 2,399 suggest, 172 manual. It is not rolled up to cards. |
| Check the assumption "TOP is enough" | Not so: the landscape file says TOP is being demoted; the ESS 26-06 transition makes CIP the field. |

What is stuck: a card-level CIP pick (or a roll-up of the 62,555 local-course CIP matches). Needs a builder from Sky; the measure in 1d works meanwhile.

### S3. 50 cards with no local course found (angles: 4)

Side by side, a resolved card (AFXX M1001: 2 cluster members, both found in singletons) against an unresolved one (DIES M1030: members AUTD M10AD, AUTD M10AY): the unresolved members were retired IDs with no later record and no forwarding row. 41 member IDs resolve through `mid_forwarding.csv`, and 39 of the 89 zero cards recover that way. List: `membership_gap_breakdown.json` (key still_unresolved). I cannot clear the last 50 without a rebuild of their members from COCI; they are cluster cards and per the Sept 3 ruling stay as aggregates.

### S4. Exact count of program courses with no M-ID (angles: 4; proxy confidence 50)

| Angle | What it showed |
|---|---|
| Courses List "Needs an M-ID" filter | 8,164 local courses of 141,688, but all programs, not only Active programs. |
| Program-record proxy | 1,498 with no identity, 14,556 unmatched, of 92,019. |
| Commons live job (`kb/_commons_data_live.py`) | Reads `coci_program_courses` (distinct codes on Active programs) from the live table, but that figure is not joined to identity. |
| Committed files | The Active-status program-course list is not committed. |

The exact number needs one added step in the live-counts job: join Active program courses to M-ID, C-ID or CCN. That is a Sky change.

### S5. The "Acted on" feed gap needs a code or data change (angles: 3)

Cannot be cleared by me. Two ways to clear it: (a) file Sam's five Dec 8 mapped-remint rulings in `rulings_waiting.json` under job `remint`. Caution for Sky: that file's own rule says a job ruling "takes the job off his list while every current item has one", so use item keys that name each ruling, not the open trigger. (b) Let the card's acted line also read the data-change date from the newest merged PR that touched `kb/coci_minted_courses.json` (`git log` already shows it, Dec 15, 3:23 AM UTC, which is Dec 14, 7:23 PM PT).

---

## (3) Exact wording to add, change or drop (no names; "COBI" bots only)

### On the card (`commons_front.js`, `checksCard` key "courses")

| Place | Current text | Proposed text |
|---|---|---|
| Finished when | "every card scores 90 or better on the automatic check, and every course in an Active program sits under an M-ID." | "every card scores 85 or better on the automatic check, and every course in an Active program sits under an M-ID." |
| Settled | "90 or better on the automatic check’s 0-100 score, from the data or from a person’s confirm. The count at 90 is TBA; the headline counts 85 or better." | "85 or better on the automatic check’s 0-100 score, from the data or from a person’s confirm. That is the check’s own ready line; 2,352 cards also clear 90." (the 2,352 is computed in code from the auditor file, never typed) |
| Sub-headline | "11,047 need review, 516 need repair" | "11,047 need review (usually an unconfirmed discipline), 516 need repair (a field is missing or conflicts)" |
| Ready line | "11,047 need review and 516 need repair." | "11,047 need review: usable, but something is unconfirmed, and for 9,043 it is only the discipline. 516 need repair: a field is missing or conflicts." |
| Method paragraph | "…The M-ID gap is a placeholder; it is not the older 2,362 of 8,912 figure, which this page does not show." | Drop the sentence (a builder's note, not a reader's). Add: "A score of 65 to 84 needs review; 40 to 64 needs repair." |
| Next line (ready) | "Jev as a second stage, a same-course yes or no on the top candidates; then SLOs and objectives in the score where the outcomes are on file." | "Next: a second check that answers yes or no on whether two courses are the same course; then SLOs and objectives count toward the score where the outcomes are on file." (Jev is an insider tool name) |
| Connect line | "A once-through count of program courses with no shared course ID is not counted yet; … One known cause: 4,044 cards are missing from the published list of which local courses belong to each shared course (a membership fix)." | "About 1,500 program-record courses sit in COCI with no shared course ID (a first count from the collected program records; the Active-only figure is not built). 4,044 cards made on Sept 3 list their local courses under their cluster members, not in the published membership list; 3,955 of them reach 10,260 local courses, and 50 reach none." |
| Connect fig | "TBA" | the first-count figure above, labeled "first count" |

### Goal sentence and the ten measure lines (the "100% means" block and the sidebar)

Current goal: "Every M-ID has a consolidated or recommended description, SLOs, objectives, units or a unit range, CIP and skills, and is assigned credit, noncredit-enhanced or noncredit; every card sits under an M-ID, scores ready, has a confidence score, and every in-doubt card is ruled."

Proposed goal: "Every M-ID has a consolidated or recommended description, SLOs, objectives, units or a unit range, a CIP code, and a credit mode (credit, noncredit-enhanced or noncredit); every card sits under an M-ID, scores 85 or better, and every in-doubt card is ruled." (Drops "skills" and "has a confidence score", which every card already has.)

| # | Current line (card and priority sidebar) | Proposed line | Measure to wire |
|---|---|---|---|
| 1 | "Cards that score ready: 4,322 of 15,885 cards" | "Cards scoring 85 or better: 4,322 of 15,885 cards" | unchanged (`cards_ready`) |
| 2 | "In-doubt cards to rule on: 0 cards" | unchanged | unchanged |
| 3 | "Cards missing from the M-ID membership list: 4,044 cards" | "Cards with no local course found behind them: 89 now, 50 after relinking" | new metric: cards with no membership entry and no resolvable cluster member; link to the Courses List, not to Needs an M-ID |
| 4 | "Description: 537 cards with a blank catalog description" | "Description: 537 cards with no public catalog description found (marked)" | unchanged data, new wording |
| 5 | "SLOs: not measured yet" | "SLOs: 10,466 of 15,880 cards have outcomes on file for at least one local course" | new `cards_with_slo` from the members file and the loaded outcomes |
| 6 | "Objectives: not measured yet" | "Objectives: 9,415 of 15,880 cards have course objectives on file for at least one local course" | new `cards_with_objective`, same source |
| 7 | "Units or unit range: 3,195 cards whose units look wrong" | "Units or unit range: 3,195 cards whose colleges disagree on units (the card keeps the range; a curator confirms)" | unchanged data, new wording |
| 8 | "CIP: not measured yet" | "CIP: 361 of 15,689 cards map to exactly one official CIP code; none has a chosen CIP yet" | new `cards_one_cip` from the TOP-to-CIP crosswalk |
| 9 | "Skills: not measured yet" | **Drop** from the list and from the goal sentence until a course-skills source exists | none |
| 10 | "Credit, noncredit-enhanced or noncredit: not measured yet" | "Credit mode: 13,052 of 15,689 cards have one credit mode; 2,637 are mixed" | new `cards_credit_one` from the card's credit status and its mixed flag |

Priority sidebar: the card entry reads the same lines from `kb/status/priority_items.json` (`card_items`, card "courses"), so the same wording applies; its "open" list drops "Skills" and gains nothing else. Move "foldstale: 3 folds whose course left its M-ID" (Citrus, held) to the Settled-and-parked card.

"Acted on" line, current: "Acted on this Dec 3, 2026: ruled …" Proposed: two lines, "Last ruled on Dec 8, 2026: the five mapped-remint calls (applied Dec 9)" and "Last data change Dec 14, 2026: 5,301 blank card descriptions filled". Do not add the college-outline loads here; they belong on the colleges card and the SLO line.

---

## (4) Decisions only Sam can make

1. **Skills on the Courses card: drop it from "100% means", or keep it as a goal with a line that reads "0, no course-skills source yet".** I recommend dropping it until the skills effort produces a course source. Everything else above is my call (85 as the one threshold; the new lines; the Acted-on pair).

Already on Sam's list and unchanged: the second mapped remint trigger (636 ready against 300), 238 fold-or-keep courses, 85 emptied M-IDs to retire. No new ask.

---

## Evidence files (`evidence/courses_mids_card_2026-12-15/`)

- `courses_mids_card_threshold.py`, `threshold_and_review_repair.json`: 85 versus 90, review and repair breakdown.
- `membership_gap_breakdown.json`: the 4,044 cards, resolution counts, the 50 unresolved IDs.
- `courses_mids_card_outcomes.py`, `outcomes_per_card.json`: SLO and objective measure.
- `courses_mids_card_no_mid.py`, `no_identity_local_courses.json`: the Needs an M-ID count (8,164).
- `courses_mids_card_program_courses_proxy.py`, `program_courses_identity_proxy.json`: the program-course proxy.


---

# Second card: "Courses data" (follow-up from COBIx, Dec 15, 2026, about 3:51 PM PT)

Read-only. Sources: main at 4935a1a (Dec 15, 3:51 PM PT); `kb/status/commons_data.json` (written Dec 15, 5:38 AM PT; live read 5:30 AM PT), `kb/status/collect_hunts.json` (319 rows), `kb/reference/college_collection_paths.json`, `kb/reference/cor_source_rulings.json`, `kb/reference/rulings_waiting.json`, `kb/status/priority_items.json` (built Dec 15, 7:08 AM PT), and `commons_front.js`. Per-college table: `evidence/courses_mids_card_2026-12-15/courses_data_colleges.csv`. Scripts and outputs are listed at the end of this section.

Words used here: an **Active-program course** is a course listed in a program the state marks Active. A **hunt row** is one line in `collect_hunts.json` for a source COBI cannot reach, with its reason, owner and recheck date. **Missing SLOs** means Active-program courses with no student learning outcome loaded: 88,736 minus 59,551 = **29,185**. **Parked** means the item is settled, ruled, or waiting on someone outside, so it belongs on the separate settled-and-parked card.

## Check of the headline numbers

The 118 colleges in the "COR still needed" groups hold 88,736 Active-program courses, and their courses-minus-SLOs add to exactly 29,185. Objectives: 47,074 loaded, so 41,662 Active-program courses have no objectives. The card's progress bar (about 67%) is 59,551 of 88,736.

## (a) Owner-waiting items, and why the card says "Nothing waits on you"

**Why it reads zero.** The card's status line is drawn by `drawMarks()` in `commons_front.js` (about line 3916). It prints "Nothing waits on you" when `cardMarks(JOBS.all)` has no entry for the card. `cardMarks` only collects open Priority List jobs, and it maps a job to a card through `jobCard`. The only jobs mapped to "courses-data" are `terms` (term reports) and `hunt` (the November 20 outline hand-hunt, which is closed). The jobs that hold the outline work, "Course outlines (COR): no source found yet" (`cor`), "Colleges with no course outlines loaded" (`stuck`) and "Sources COBI cannot read" (`hunts`), are mapped to the **Colleges** card (`JOB_CARD`: cor, stuck and hunts are "colleges"). So the Courses data card never sees the outline items. The committed priority file still lists `terms` as open on Sam's list (3 terms wanted). If the live page shows "Nothing waits on you", the live hand-over read has cleared the term reports; I could not see the live page. Either way, the status line counts jobs, not hunt rows, and it does not count the 29 by-hand rows whose owner is the curator's lightning round.

**The 134 outline hunt rows by owner** (frees are the row's own count):

| Owner on the row | Rows | Frees (courses) |
|---|---|---|
| COBI (source hunt, load, reader fix, nightly read, delegate) | 102 | 27,072 |
| The curator's lightning round or "CPL curator (hunting a source)" | 32 | 2,920 |
| Total | 134 | 29,992 |

The 32 curator rows are: 29 `outline_by_hand` rows (50 courses; actions "Paste a URL", "Name a contact", "Needs a sign-in", "No source") and 3 `outline_source` rows for Fullerton (1,457), Cypress (1,142) and North Orange Continuing Education (271).

**Items that wait on the curator (Sam) now, not parked:**

| Item | Rows | Courses freed (row frees) | Why it waits on him |
|---|---|---|---|
| Outlines to find by hand (`outline_by_hand`) | 29 | 50 | Each row asks him to paste a URL, name a contact, say it needs a sign-in, or say there is no source. Found Dec 12; recheck Dec 19. I found no filed ruling on them. |

That is the only open owner-waiting item I can find (confidence 75: the by-hand rows could have been answered in a chat that is not filed).

**Items that are settled, parked, or waiting on someone else (they go on the settled-and-parked card, not the active count):**

| Item | Colleges | Active-program courses with no SLOs | State |
|---|---|---|---|
| Export request sent by the curator, waiting on the college | MiraCosta 528, Ohlone 739, Hartnell 533, Cañada 425, Skyline 266 (the San Mateo district, SMCCCD), Pasadena 1,318 | 3,809 | Filed Dec 9 in `rulings_waiting.json`; parked as "export went out" |
| Copper Mountain | 1 | 192 | Filed Dec 12 as "will ask ... himself"; the parked list says the request went out. If it has not gone out, it still waits on him |
| Pasadena access request | (same college as above) | (same) | Sent Dec 7; waiting on an outside reply |
| Curator is on these with the college | Fullerton 1,409, Cypress 1,070, North Orange Continuing Education 309 | 2,788 | Parked "you are already on these" |
| eLumen delegate ruling | 8 colleges | 2,658 | Parked "covered by the eLumen delegate ruling" |
| Read on file, queued on COBI | Clovis 437, Glendale 1,004, Merced 618 | 2,059 | Parked "queued on COBI" |
| COBI keeps hunting, by ruling | Santa Monica 1,343, Canyons 1,188, Taft 356, Ventura 867, Moorpark 845, Oxnard 510 | 5,109 | Parked |
| Victor Valley, Madera, Napa Valley | 3 | 1,758 | Covered by the Dec 2 "Keep: COBI reads and hunts" and the load-now rule (Courses unblock pass, Dec 12) |
| Citrus | 1 | 1,007 | Held; its outlines print no SLOs and its SLOs are on hold (Dec 7) |
| MAP CR ID column | not this card | none | Belongs to Common CRs and Exhibits |

So the card should count **1 owner-waiting item set: the 29 by-hand rows, 50 courses**. If Copper Mountain's request has not gone out, add it (192 courses). Everything else is parked or on COBI.

## (b) The TBA readable count

Definition used: an Active-program course is **readable** when its college has a known outline source that COBI can read by machine, either already loaded or found and not yet loaded. Counted by college from the "COR still needed" groups, checked against `path_state` in `college_collection_paths.json`.

| Group | Colleges | Active-program courses | With SLOs | Missing SLOs |
|---|---|---|---|---|
| Loaded: the college has SLOs on file | 87 | 69,803 | 59,551 | 10,252 |
| Source found, not loaded (Ventura, Moorpark, Oxnard, Imperial Valley, plus Clovis, Glendale, Merced queued to load) | 7 | 4,841 | 0 | 4,841 |
| **Readable total** | **94** | **74,644 (84.1% of 88,736)** | 59,551 | 15,093 |
| eLumen route, read by the delegate with the guest sign-in | 8 | 2,658 | 0 | 2,658 |
| Needs an export or an outside reply | 7 | 4,001 | 0 | 4,001 |
| Curator is on these | 3 | 2,788 | 0 | 2,788 |
| Blocked, no ruling (Victor Valley, Napa Valley; both have public sources found Dec 12) | 2 | 1,287 | 0 | 1,287 |
| No source found (Santa Monica, Canyons, Madera, Taft) | 4 | 3,358 | 0 | 3,358 |
| **Not readable by machine today** | 24 | **14,092** | 0 | 14,092 |

74,644 plus 14,092 is 88,736. Confidence **70**: the count is by college, so it treats every course at a loaded college as readable, although 10,252 courses at those colleges still lack SLOs (some outlines may not exist or may print none). Adding the two blocked colleges whose public sources were found raises the readable total to 75,931 (confidence 60). The objectives side is lower: 47,074 loaded.

## (c) One clear line for the 29,185

Each missing-SLO course is counted once, at its college, and given to the owner of the hunt row that covers it.

| Part | Active-program courses with no SLOs | Share |
|---|---|---|
| Hunt row owned by COBI | 25,655 | 87.9% |
| Hunt row owned by the curator: 2,788 at Fullerton, Cypress and North Orange (parked, he is on them) plus 50 by-hand outlines | 2,838 | 9.7% |
| Hunt row owned by a college | 0 | 0% |
| No hunt row at all (15 colleges: 14 with SLOs loaded and a small remainder, plus San Diego College of Continuing Education, 267) | 692 | 2.4% |
| **Total** | **29,185** | 100% |

Of the 25,655 under COBI, **2,782 are at 4 colleges whose source is found but not loaded** (Ventura 867, Moorpark 845, Imperial Valley 560, Oxnard 510). The rest are re-reads, reader faults and source hunts.

**Why 29,992 and 29,185 differ.** The 29,992 is the sum of the frees on the 134 rows. It is not a count of missing courses. It includes 1,020 frees on 3 statewide rows (699, 184 and 137) that name no college, it counts all local courses rather than Active-program courses at colleges with no SLOs (for example Skyline: row frees 563, missing 266; Merced 819 against 618; Pasadena 1,444 against 1,318), and it double counts colleges that have more than one row. Across colleges the rows over-count by 2,147 and under-count by 1,115 against the missing-SLO counts. So the two numbers should not be compared directly; the split above uses the 29,185.

**Fix for the link line.** Today: "29,185 courses have none yet; 47,074 have objectives. Next: Course outlines (COR): no source found yet". Proposed, SLOs only: "29,185 courses have no SLOs yet: 25,655 on hunt rows owned by COBI, 2,838 on rows owned by the curator, 692 with no hunt row. Next: Course outlines (COR): no source found yet". Objectives get their own line: "41,662 courses have no objectives yet (47,074 of 88,736 have them)."

## Exact wording: current versus proposed

| Place | Current text | Proposed text |
|---|---|---|
| Card status | "Nothing waits on you" | "1 item waits on you: 29 outlines to find by hand (50 courses)." Show "Nothing waits on you" only when that count is 0. The count comes from hunt rows whose owner is the curator's lightning round and that are not parked. |
| Link line | "29,185 courses have none yet; 47,074 have objectives. Next: Course outlines (COR): no source found yet" | "29,185 courses have no SLOs yet: 25,655 on hunt rows owned by COBI, 2,838 on rows owned by the curator, 692 with no hunt row. Next: Course outlines (COR): no source found yet" |
| New line under it | none | "41,662 courses have no objectives yet (47,074 of 88,736 have them)." |
| Hunt bullet | "Hunt rows for course outlines: 134 rows, covering 29,992 courses" | "Hunt rows for course outlines: 134 rows (102 owned by COBI, 32 owned by the curator). Their counts overlap, so they are not a count of courses without SLOs." |
| Finished when | "SLOs and objectives sit on every course in Active programs that can be read automatically; the count of those readable courses is TBA." | "SLOs and objectives sit on every course in Active programs that can be read automatically: 74,644 of 88,736 courses are at colleges with a readable outline source (69,803 loaded, 4,841 found but not loaded). The other 14,092 are at colleges with no source, an eLumen route, an export request or a hold." |
| Method paragraph | "...that readable-course count is not computed yet." | "...the readable-course count is 74,644 of 88,736, counted by college." |
| Priority sidebar, card "courses-data" | jobs: ["terms"]; the goals lines as on the card | Same goal-line wording as the card. Add the owner-waiting count (29 rows, 50 courses) as the card's waiting figure. Keep the parked outline colleges on the settled-and-parked card. |

## Decisions only the curator can make

None new. The 29 by-hand rows are answered one at a time in the lightning round (paste a URL, name a contact, needs a sign-in, or no source). One check: whether the Copper Mountain export request has gone out.

## Evidence files added (`evidence/courses_mids_card_2026-12-15/`)

- `courses_data_colleges.py` and `courses_data_colleges.csv`: one row per college, with group, courses, SLOs, objectives, path state, parked state, ruling and hunt rows.
- `courses_data_classify.py`: parked-state and group totals, and the 15 colleges with no hunt row.
- `courses_data_split.py`: missing-SLO courses by hunt-row owner and by source state.
- `courses_data_owner_split.py`, `courses_data_owner_split.json`: the 134 rows by owner and kind.
- `courses_data_attribution.py`, `courses_data_missing_slo_attribution.json`: the 29,185 split.
- `courses_data_readable.py`, `courses_data_readable.json`: the readable count.
- `statewide_outline_rows.json`: the 3 statewide rows.
