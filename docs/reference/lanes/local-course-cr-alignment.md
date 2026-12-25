---
title: "Local course ↔ CR alignment — lane state"
created: 2026-08-28
updated: 2026-12-25
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Local course ↔ CR alignment

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** a faculty member asks Sierra which of their own courses to articulate against a credit
recommendation, and how other colleges did it, so nobody has to guess.

**Kept elsewhere:** how Sierra routes and answers is the [Sierra retrieval lane](sierra-retrieval-corpus.md)'s. The recommendations
themselves are the [Common CR Reference](common-cr-reference.md)'s. SQL of record: `kb/supabase_alignment_routes.sql`. **History, closed:**
[`local_course_alignment_lessons`](../../local_course_alignment_lessons.md), and this lane as it stood before the sweep, in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **Live in Sierra** (route ALIGN). `credential_alignment_for_college()` returns two kinds of row in one call: what peer colleges did, and
  the college's own candidates.
- **Peers, the fact:** `chatbox_peer_articulations`, 13,292 rows, 1,988 credentials, 86 colleges (read live 2026-12-25).
- **Candidates:** `chatbox_college_courses`, 141,696 courses at 120 colleges; 16,067 carry a C-ID, at 112 colleges (same read).
- **Both load each night** (`credential-catalog-sync.yml`). `synced_at` is the day a row was first added, never the last load: read
  the workflow's runs for that. **The 141,696 is steady by design** (Sam, 2026-12-25): *"We do periodical refreshes of Coci courses and
  programs on map. That's probs why stable num."* It moves when the COCI extract is refreshed, so an unchanged count is not a fault.
- 🔨 **The set-aside C-ID claims in the course list:** #5423. The nightly load wrote both held claims back; no wrong answer was found.

## Decided (Sam)

- **C-ID first, then title, then the best aligned.** Only the best rung a college has is shown. It is a fallback, never a blend.
- **One peer college is enough** to rest a recommendation's C-ID on, guarded by the nightly claim check (2026-11-07, Sheet 164).
- **Content decides a C-ID claim, never the subject letters** (2026-11-07): title, description, SLOs, SOC and CIP. *"The weight of the
  comparison between 'HIS' and 'HES' has been vastly overweighted."*
- **A level word never makes a match alone** (2026-11-07): *advanced*, *beginning*, *basic*, *intermediate*. *Training* is dropped.
- **No note goes to Moreno Valley** about `HIST 150` (2026-11-07). The mistake was ours to find: *"it's some mistake we should track down on
  our end."*
- **A repeat is never resolved for the reader.** POST lists `AJ 110` on two lines, and both show.

## What we learned

- **Peers and titles are two signals, and neither is enough.** Santa Ana articulated two welding courses to FCAW recommendations and neither
  title says FCAW ([note](../../kb-notes/methodology-two-signals-for-a-judgment-proposal.md)).
- **A plausible wrong course costs more than a miss** ([note](../../kb-notes/methodology-a-false-positive-costs-more-than-a-miss.md)). Do not
  bring back a *closest match anyway*: it offered an automotive course for a policing recommendation.
- **Cap both kinds of row, and group on the published recommendation** ([cap](../../kb-notes/methodology-bound-both-sides-of-a-union.md),
  [key](../../kb-notes/methodology-a-grouping-key-must-come-from-the-authoritative-set.md)). An invented empty group looks like a real one.
- **Say how many there are.** `peer_total` ships with each row, so *9 of 261* never reads as all of them.
- **A C-ID match whose names differ is flagged, never hidden.** Peers MAP records for a group are named as a group, never paired to a course.
- **Candidates come from the whole catalog.** Limiting them by TOP code would make TOP a gatekeeper.
- **A correction must reach every copy.** The `HIST 150` hold reached the dashboard in November, then the statewide table, and the course
  list only in December. List the readers of the source before calling a hold done.
- **A one-course common course holds one course.** Seating a held course in one pushes its own course off the site: Marin's SPCH 155 was gone for a
  day (2026-12-25). `tests/cid_claim_audit_test.py` now fails on such a home. After a build, compare the course list with the one before it.
- **One college's C-ID entry carries every course of the same title** (Sam's single-college rule, which stands). It is right for most titles.
  4,471 courses in 1,174 groups sat somewhere on that basis alone on 2026-12-25; 184 were read (the script flags 169), and 77 (474 courses) did not match:
  *Guitar I* under private lessons, chemistry under *Finite Mathematics*. `python3 kb/_audit_group_followers.py` lists any that nobody has read,
  and `kb/reference/cid_group_followers_read.json` holds each decision and its reason. Run it after a re-mint.

## Next

1. **After the catalog load of 2026-12-25 (about 19:30Z), read both held courses back** from `chatbox_college_courses` with no C-ID. #5423 merged at
   01:11Z that day, after the last load, and at 10:40Z both still carried theirs.
2. **After the 2026-12-26 build, read back three courses** in `unified_courses_members.js`: Marin's SPCH 155 *Radio/TV Announcing* back in COMM M10AZ,
   Marin's COMM 155 in RTV M1001 *Broadcast Announcing*, and Reedley's AS 4 *Swine Production* in AGAS M1139. No course should be missing that
   the build before it had. **Read on 2026-12-25:** the other holds and the 77 titles (474 courses) of #5444 sit where they should, and Reedley's
   JOURN 19V is listed once. Moreno Valley's HES 1 reads PH 100, because its home HLTH M1148 follows that C-ID, with Norco and Riverside City.
3. **Team testing through Sierra Training;** turn the feedback into instructions.
4. **Add course SLOs, SOC and CIP to the content check.** Course SLOs are now loaded; the check does not read them yet. Marin's COMM 155 is the
   case for it: its description never says *announcing*, and its outcomes do.
5. **Marin's SPCH 155 may belong with RTV M1001 too.** Its title is *Radio/TV Announcing* and the state list holds no description. A merge goes
   through the re-mint playbook. Marin's next version of COMM 155 is FILM 155 *On-Camera Performance and Reporting for Digital Media* (Spring 2027).
