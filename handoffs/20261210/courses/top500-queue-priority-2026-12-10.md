# Top 500 M-IDs: which colleges to read first to fill SLOs and objectives (queue priority, Dec 10, 2026)

Prepared by the Courses bot for Sam, Dec 10, 2026, about 6 PM PT. Read-only analysis: nothing pushed, nobody at a college contacted, no eLumen guest sign-in, no curricunet.com. Evidence folder: /workspace/commons-bots/courses/evidence/top500_queue_2026-12-10/ (per-college table: top500_union_by_college.csv).

## 1. Answer

**Yes, prioritize the queue, and the main change is to bring the group M colleges (source found, not loaded) to the front.** They are not in the nightly queue today: the queue script marks each one skip (the census found no course outline system there), so the nightly read never picks them up even though a source has been found. Six of them (Sierra, Ventura, Oxnard, Cuyamaca, College of San Mateo, Moorpark) head the list of colleges we can read now, each with 95 to 143 top-500 member courses that have no SLOs and no objectives.

Per Sam's 5:31 PM correction, weak agreement is not a hold for this purpose and crossing the 3-district and 25% bar is not the goal. The goal is to fill in SLOs and objectives for member courses of the top 500 M-IDs so the remint has stronger data to re-match with. So the measure below is member courses filled per college read.

## 2. The numbers (top 500 = union of the score set and the value set)

- The score set (Dec 2 ranking score, recomputed the Dec 8 way) has 500 M-IDs and the value set (student value only) has 500; they share 433, so the **union is 567 M-IDs**. (Adding the Dec 10 recomputed sets would make it 585; I kept the fixed Dec 8 sets.)
- Those 567 M-IDs have **16,285 member courses** (credit-only, non-C-ID, COCI credit type C, in M-IDs with at least five colleges; the same pool as the Dec 8 readiness work).
- With every read file committed in the repo today (including the nine merged in #4530 and #4534 that the live table has not loaded yet): **7,884 member courses lack SLOs (48%), 9,861 lack objectives (61%), and 7,492 lack both (46%)**. Only 6,032 (37%) have both kinds.
- Against the live table as it stands (before the nine merged reads load): 8,965 lack SLOs, 10,151 lack objectives, 8,578 lack both. Loading those nine reads therefore fills 1,081 SLO slots and 290 objective slots in the top 500 and is worth doing first (item 0 below).
- Counting method: a course "has SLOs" or "has objectives" when a committed read file holds at least one non-empty statement of that kind for the course key. Courses that exist only in the live table (195 top-500 courses at Citrus and De Anza) are counted as objectives for Citrus and SLOs for De Anza, because the live compare does not say which kind; De Anza objectives may be undercounted by up to 86.

## 3. Colleges ranked by member courses filled per read

Method: for each college, count the top-500 member courses lacking SLOs plus those lacking objectives (call each one a slot). One read collects both kinds in the same pass. Expected filled per read is slots times a read yield: 0.58 for a college with nothing loaded (the median share of pool courses a first read has covered) and 0.30 for a loaded college whose remaining courses are the hard leftovers. The tiebreak is value-weighted slots (each course carries its M-ID's student value divided by that M-ID's member count). The yields are assumptions; they are uniform multipliers inside each of the two groups, so 0.40 or 0.80 would not reorder colleges within a group.

### 3a. Top 10 colleges by courses to fill, whatever their status

| # | College | Top-500 member courses | Lack SLOs | Lack objectives | Lack both | Expected slots filled per read | Queue status |
|---|---|---|---|---|---|---|---|
| 1 | Victor Valley College | 263 | 263 | 263 | 263 | 305 | group J: source known, no reader or no SLOs printed |
| 2 | Fullerton College | 211 | 211 | 211 | 211 | 245 | group G: Sam is trying it himself |
| 3 | College of the Canyons | 193 | 193 | 193 | 193 | 224 | group I: no source found yet |
| 4 | Pasadena City College | 186 | 186 | 186 | 186 | 216 | group H: blocked (sign-in or refused) [awaiting a Sam-requested export] |
| 5 | Cypress College | 175 | 175 | 175 | 175 | 203 | group G: Sam is trying it himself |
| 6 | Glendale Community College | 166 | 166 | 166 | 166 | 193 | group C: eLumen/other route untried |
| 7 | Santa Monica College | 156 | 156 | 156 | 156 | 181 | group I: no source found yet |
| 8 | Ohlone College | 153 | 153 | 153 | 153 | 178 | group H: blocked (sign-in or refused) [awaiting a Sam-requested export] |
| 9 | Sierra College | 143 | 143 | 143 | 143 | 166 | group M: source found, not loaded, not in the nightly queue (html reader found) |
| 10 | Ventura College | 138 | 138 | 138 | 138 | 160 | group M: source found, not loaded, not in the nightly queue (API reader found) |

Only Sierra and Ventura in this top 10 can be read today. (Chaffey, 188 courses with objectives only, would rank next if its objectives-only read is accepted.) The other eight need a source, an export or a decision from Sam first. Victor Valley is in group J, where the census saw no SLO heading on its public view; I did not test whether it prints objectives.

### 3b. Proposed queue order: colleges we can read, top 15

Nothing is dropped: every other college keeps its place after these. Confidence is my 0 to 100 confidence that a read fills about the expected number (reader maturity, and whether the source prints both kinds).

| Order | College | Lack SLOs | Lack objectives | Expected slots filled | Value-weighted | Confidence | Status today and the change |
|---|---|---|---|---|---|---|---|
| 1 | Sierra College | 143 | 143 | 166 | 223 | 60 | group M: source found, not loaded, not in the nightly queue (html reader found). move to the front (a hand-run wave like w2a/w2b) |
| 2 | Ventura College | 138 | 138 | 160 | 189 | 70 | group M: source found, not loaded, not in the nightly queue (API reader found). move to the front (a hand-run wave like w2a/w2b) |
| 3 | Oxnard College | 128 | 128 | 148 | 179 | 70 | group M: source found, not loaded, not in the nightly queue (API reader found). move to the front (a hand-run wave like w2a/w2b) |
| 4 | Cuyamaca College | 119 | 119 | 138 | 164 | 55 | group M: source found, not loaded, not in the nightly queue (PDF parse found). move to the front (a hand-run wave like w2a/w2b) |
| 5 | College of San Mateo | 114 | 114 | 132 | 171 | 55 | group M: source found, not loaded, not in the nightly queue (PDF parse found). move to the front (a hand-run wave like w2a/w2b) |
| 6 | Moorpark College | 95 | 95 | 110 | 149 | 70 | group M: source found, not loaded, not in the nightly queue (API reader found). move to the front (a hand-run wave like w2a/w2b) |
| 7 | Chaffey College | 188 | 188 | 109 | 142 | 50 | group M: source found, not loaded, not in the nightly queue (html reader found) [objectives only: needs Sam to accept objectives-only, as he did for Butte and Sequoias]. front, once Sam accepts objectives-only |
| 8 | City College of San Francisco | 99 | 250 | 105 | 130 | 75 | in nightly queue, position 1 of 29 runnable. already queued; keep |
| 9 | Imperial Valley College | 76 | 76 | 88 | 123 | 35 | group M: source found, not loaded, not in the nightly queue (syllabus found). front, but its curriqunet view prints no SLO heading (census); syllabus route only |
| 10 | Diablo Valley College | 71 | 207 | 83 | 90 | 75 | in nightly queue, position 2 of 29 runnable. already queued; keep |
| 11 | De Anza College | 85 | 171 | 77 | 86 | 70 | in nightly queue, position 9 of 29 runnable. already queued; keep |
| 12 | Cabrillo College | 37 | 177 | 64 | 80 | 70 | in nightly queue, position 12 of 29 runnable. already queued; keep |
| 13 | Lake Tahoe Community College | 67 | 130 | 59 | 56 | 65 | in nightly queue, position 22 of 29 runnable. already queued; keep |
| 14 | Mission College | 33 | 127 | 48 | 61 | 65 | in nightly queue, position 25 of 29 runnable. already queued; keep |
| 15 | Los Medanos College | 45 | 114 | 48 | 46 | 65 | in nightly queue, position 16 of 29 runnable. already queued; keep |

Item 0, before any of the above: load the nine merged reads (San Bernardino Valley, Southwestern, American River, Sacramento City, Cosumnes River, Folsom Lake, Santa Rosa Junior, Grossmont, El Camino) into the live table. That is 1,081 SLO slots and 290 objective slots in the top 500 for no new reading.

Objective gaps at colleges that already have SLOs: City College of San Francisco has 250 top-500 courses with no objectives (99 also lack SLOs), Diablo Valley 207 (71), Cabrillo 177 (37), Los Medanos, Modesto and Contra Costa are similar. They are already in the queue; a reread is what fills them.

### 3c. Not readable today: what each would be worth

| College | Lack SLOs | Lack objectives | Expected slots if read | Why not now |
|---|---|---|---|---|
| Victor Valley College | 263 | 263 | 305 | group J: source known, no reader or no SLOs printed |
| Fullerton College | 211 | 211 | 245 | group G: Sam is trying it himself |
| College of the Canyons | 193 | 193 | 224 | group I: no source found yet |
| Pasadena City College | 186 | 186 | 216 | group H: blocked (sign-in or refused) [awaiting a Sam-requested export] |
| Cypress College | 175 | 175 | 203 | group G: Sam is trying it himself |
| Glendale Community College | 166 | 166 | 193 | group C: eLumen/other route untried |
| Santa Monica College | 156 | 156 | 181 | group I: no source found yet |
| Ohlone College | 153 | 153 | 178 | group H: blocked (sign-in or refused) [awaiting a Sam-requested export] |
| Merced College | 123 | 123 | 143 | group C: eLumen/other route untried |
| MiraCosta College | 111 | 111 | 129 | group I: no source found yet [awaiting a Sam-requested export] |
| Skyline College | 110 | 110 | 128 | group I: no source found yet [awaiting a Sam-requested export] |
| Compton College | 109 | 109 | 126 | group C: eLumen/other route untried |
| Cañada College | 107 | 107 | 124 | group I: no source found yet [awaiting a Sam-requested export] |
| Southwestern College | 142 | 257 | 120 | merged in repo (w2a/w2b), not yet in the live table |
| American River College | 91 | 285 | 113 | merged in repo (w2a/w2b), not yet in the live table |
| Hartnell College | 95 | 95 | 110 | group J: source known, no reader or no SLOs printed [awaiting a Sam-requested export] |

Colleges awaiting an export Sam asked for (Pasadena City, Ohlone, MiraCosta, Skyline, Cañada, Hartnell) have 762 top-500 courses missing both kinds between them; Taft is undecided and Copper Mountain is robots-blocked. If an export arrives, slot that college into 3b by its expected-slots figure.

## 4. Secondary: the bar and weak-hold figures (not the goal, kept for the record)

- Pool-wide, ready under the adopted bar (3 districts and 25% of members, with the agreement check, art released): Dec 8 563 (529 with art held; the earlier "664" was withdrawn). Dec 10 live table 646. After the nine merged reads load 702.
- Top-500 score set: ready 229 on Dec 8, 243 on the live table, 234 after the nine reads load. Short of the text bar: 39, 17 and 12; of the 17, 7 need one more outline, 4 need two, 6 need three or more. The rest (240 and 254) pass the text bar and are held (weak agreement 222 and 238, over-merge 8, split 7 and 5, rulings 3).
- Value set: ready 193, 210, 211; short of the text bar 75, 43, 29.
- Adding outlines tends to raise weak-agreement holds (about 60% of M-IDs that newly crossed the text bar between Dec 8 and Dec 10 were held for weak agreement), which fits Sam's point that the top 500 will disagree. 86 of the 238 weak holds in the score set look structurally clean (title agreement at least 90%, same TOP code share at least 80%).
- If the bar were still the goal, the routable colleges that move the most top-500 M-IDs over it are Chaffey, Sierra, Ventura, College of San Mateo and Oxnard, the same group the ranking above puts first.

## 5. Overlap and cautions

- **Programs bot:** the nightly queue and the Commons counts use the same "SLOs on Active-program courses" figure, so reordering the queue changes Programs-facing counts for the colleges involved. Bringing a group M college forward moves it from group M to group L in the Commons counts (the Dec 9 counts-freshness spec defines both groups).
- **Common CRs and Exhibits:** no overlap.
- Queue positions are reconstructed from kb/status/commons_data.json (written Dec 10, 3:58 PM PT): runnable gap colleges by courses left, largest first; 29 are runnable and 72 have a gap. I did not run the queue script on today's repo.
- Not touched: the nightly queue file, any workflow, any college.
