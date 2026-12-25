---
title: "CTDL and the partner exchange — lane state"
created: 2026-10-20
updated: 2026-12-25
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[program-requirements]]"
  - "[[partner-crosswalks]]"
  - "[[governance-team-enablement]]"
  - "[[docs/kb-notes/reference-ctdl-classes-for-cobi-records]]"
---

# CTDL and the partner exchange

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** COBI's programs, courses and credentials carry the numbers other systems use, so
Credential Engine (the Credential Registry) and WestEd can exchange records with COBI, and COBI stays the record for what it decides.

**Kept elsewhere:** which CTDL class fits each COBI record is
[`reference-ctdl-classes-for-cobi-records`](../../kb-notes/reference-ctdl-classes-for-cobi-records.md). The strategy is a doc Sam edits:
[CTDL Partner Strategy](https://claude.ai/artifact/MYxdr83s2HjDQbKTXaGr6C). The credential list is
[`credential_watch_agent`](../credential_watch_agent.md)'s. Occupation crosswalks are [`partner-crosswalks`](partner-crosswalks.md)'s, which is why
this lane's table is named `identifier_crosswalk`. **History, closed:**
[`ctdl_partner_exchange_lessons`](../../ctdl_partner_exchange_lessons.md), and this lane as it stood before the sweep, in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- 🔨 **The exchange waits on Malone.** Its starting files are ready in [`partners/ctdl-exchange/`](../../../partners/ctdl-exchange/README.md),
  with the message that creates it. Checked 2026-12-25: no such repository exists yet.
- **Not built:** the table that ties a COBI record to outside numbers (`identifier_crosswalk`), and the Linked step in the CPL Commons.
- **Three decision rights are recorded:** partner intake is Malone's (DR-27). Match confirmation (DR-28) and publishing (DR-29) are Sam's.
- **Credential Engine IDs we hold:** 51 of the 7,522 rows in the industry catalog, 22 of them in MAP, and none of the 3,183 titles on the CPL
  list (built 2026-12-24). The Credentials card counts them as its *Stable id* line.
- **Our side at Credential Engine's ten colleges** (read live 2026-12-25): 2,039 programs with their requirements, and course outcomes or
  objectives at every one but Fullerton and Taft. Statewide, 20,027 programs at 118 colleges.

## Decided (Sam)

- **The direction** (2026-10-19): *"A key in all this is to code instructional data with CTDL so it is portable and interchangeable with other
  systems--increasing visibility and portability and interconnectivity, setting us up for national scaling."*
- **COBI stays the record** (same day): *"Let's keep COBI authoritative in all this and plug in where it makes sense."* Malone is integral:
  *"he's our tech lead and is involved on all fronts."*
- **Six answers** ([Sheet 102](https://claude.ai/artifact/4VKzfjdbAUTmUqPfNaNoD4), 2026-10-20):
  1. A private exchange repository under CPL-Initiative, run by Malone.
  2. Credential Engine's ten ready colleges at once, keyed on the state's control numbers.
  3. A Linked step at the end of each Commons reference, after Complete.
  4. The common courses stay out of the Registry until the M-ID layer is declared faculty-published.
  5. WestEd's reviewers propose on COBI's pages, and a COBI curator confirms. M-IDs are minted here only.
  6. The three decision rights above.
- **What the pilot is for** (2026-10-20): *"the real benefit will be dragging in their CtdL and any missing data they have compared to ours."*
  Their rows are a second reading, and replace nothing of ours.
- **The credential list takes any field** (2026-10-30), with a CIP sector or *Not yet assigned*.
- **Training locations wait for the Registry feed** (2026-12-16). Neither credential list holds a location.

## What we learned

- **A CTID names one version for good.** A wrong confirmed match would travel to a national registry, so a session only proposes one. M-IDs,
  recommendation groups and exhibit keys stay out of the exchange for the same reason.
- **Credential Engine's extracts are four separate lists** (courses, programs, credentials, competencies). Nothing links them, they hold no state
  control number or CIP code, and they skip program requirements. Those are exactly what ours hold.
- **Only their course key survives a second export.** A credential gets a new random number each time, so join on college and course code.
- **A second reading pays.** Before publishing, ours caught Antelope Valley's credential addresses one row off (184 of 185), Taft's 237
  credential numbers equal to its own competency numbers, course codes masked at Norco (112) and Moreno Valley (75), 96 of Mt. San Antonio's
  140 course rows with no course code, one Coastline framework holding 4,604 competencies, and two links that open another college's file.
- **Count from the exported file, never the connector's text.** The Drive connector shows 14 rows of a large sheet, and a first draft named
  2 ready colleges where there are 10.
- **The industry catalog's *not in MAP* mark is a lead.** A hand check found 11 of the top-50 credentials in MAP that it had marked absent.
- **`credreg.net` is blocked here.** Read CTDL's terms from the `CredentialEngine/Schema-Development` repository.

## Next

1. **Malone creates the exchange** with the message in [`partners/ctdl-exchange/README.md`](../../../partners/ctdl-exchange/README.md), which Sam
   hands over. The pull request that records its address here also deletes `partners/ctdl-exchange/`, so the contract has one home.
2. **Then the pilot:** match Credential Engine's ten colleges to the state's numbers and our records, report how often the two agree at each
   college, make three sample Pathways, and send Credential Engine what the second reading caught.
3. **Then the Linked step** in `commons_progress.js`, Program Requirements first.
4. **Two questions for Credential Engine,** for Sam or Malone to ask: does a second upload match on External Identifier, and how will they link
   programs to courses?
