# Count labels audit: "Active" programs and courses on the Commons (COBIx, Dec 15, 2026, about 4:30 PM PT)

Read-only. Sources:
- Repo `CPL-Initiative/cpl-project-tracker`, origin/main `dcfc7d193f`.
- The owner's saved Commons page (MHTML, "Last rebuilt Dec 15, 3:24 PM PT").
- The live status files on GitHub Pages, which match main.
- Programs bot working files on the box, used only to recompute its 392.

The owner's ask (4:03 PM PT): program counts are confusingly labeled, with about 19k "Active" programs in some places and about 22k in others. Tell apart programs and courses that are active in COCI (the state inventory) from those found in the college's current catalog, meaning actually offered. Factor in the flag for items active in COCI but not found in the catalog.

## 1. Why the page shows two program totals, and what "22k" most likely is

The saved page shows **18,187** and **20,282**, both labeled "Active programs".
- **20,282** is every program whose COCI status is exactly `Active`. It is `census_live.programs` and `harvest_gap_census.universe`.
- **18,187** is 20,282 minus two groups:
  - the **158** set aside, college to confirm (letters A and D, Dec 9 ruling);
  - the **1,937** "tail", the gap census's still-to-pass programs, which the Dec 13 ruling set aside from the target.
  - Check: 20,282 − 158 − 1,937 = 18,187.
  - 18,187 = 15,804 complete + 2,383 collected with a gap noted.
- So the two numbers differ by **what has been set aside**, not by catalog presence. The card's own "Finished when" line says this, but both numbers carry the same words "Active programs".

Neither number is 22k. The only statewide program total near 22k in the data is **22,335**: `commons_data.json` `statewide.programs` and `census_check.universe`. It is the captures' list of Active + Approved + Teachout programs: 20,282 + 1,423 Approved + 630 "Active - Teachout Only". If the owner saw about 22k, this is the likely figure. It may be on a page the saved MHTML does not include, such as College Data Collection in another state. The saved page's only other statewide base is 20,352 on the dashboard's CPL-by-program note ("COCI programs with Active or Approved status that the program-course file lists").

Courses:
- **88,736** "courses in Active programs" is the distinct course keys on each college's COCI-Active programs, counting only courses whose own COCI status is Active or Approved. The Nov 10 program-course file gives 88,713 on the same rule. Counting every course listed on Active programs gives about 99,000, because 9,748 of them are Inactive in COCI.
- **92,019** "program courses" was **not found** in the saved page, in main's status files, or in the live status files. The owner may have seen it on a view or date not saved here. The nearest figures are 94,774 (distinct course ids on Active programs in the Nov 10 file) and 99,006 (distinct course control numbers).

## 2. Inventory: where a program or course count carries "Active" or a similar word

Bucket key:
- **COCI-Active**: active in COCI, catalog presence not tested.
- **Target**: COCI-Active minus set-aside groups.
- **Courses-in-Active**: courses on COCI-Active programs.
- Line numbers are from main `dcfc7d193f`.

| # | Where (file:line) | Current label | Number on saved page | What it counts (source and filter) | Bucket |
|---|---|---|---|---|---|
| 1 | `commons_front.js:777` (ETA line) | "18,187 of 20,282 Active programs collected (89.7%) ... the tail of 1,937 is set aside" | 18,187 / 20,282 | Numerator: complete + gaps noted (`catalog_coverage.statewide.fields.programs`). Denominator: COCI-Active (`census_live.programs`) | Numerator: collected (in catalog) programs. Denominator: COCI-Active |
| 2 | `commons_front.js:4243` Programs card headline | "Active programs collected (100%)" | 18,187 of 18,187 | Target = COCI-Active − 158 set aside − 1,937 tail (`kb/_catalog_coverage.py`, `commons_program_records.js`) | Target; reads as 100% because the 1,937 still to pass are outside it |
| 3 | `commons_front.js:4244` | "0 of 18,187 Active programs are not collected yet" | 0 | Target minus collected | Target |
| 4 | `commons_front.js:4130-4131`, goals `commons_card_goals.json:21-22` | "Active programs in current catalogs" | 18,187 of 18,187; 0 of 18,187 | Same target. The words say "in current catalogs", but the 1,937 left out include programs that are in the catalog and not yet read | Target (label claims catalog presence it does not test) |
| 5 | `commons_front.js:4247` "Finished when" | "every Active program in its college's current catalog has a complete record: 18,187, the 20,282 Active programs minus the 158 set aside ... and the tail of 1,937" | 18,187 / 20,282 | As above | Target vs COCI-Active |
| 6 | `commons_front.js:4248` "Scale" | "20,282 Active programs at 118 colleges" | 20,282 | COCI status Active | COCI-Active |
| 7 | `commons_front.js:4219`, `:4228`, `:4032` | "About 0 Active programs still to finish"; "About 0 Active programs" (Plan, Left) | 0 | Target minus collected | Target |
| 8 | Programs card "Programs still to pass" | "Programs still to pass: 1,937" | 1,937 | `census_live.gap` | Mix: offered but unread, plus not-in-catalog (392 checked) |
| 9 | `commons_front.js:3998`, `:4125`; `priority_items.json` card_items[0] | "Colleges with every Active program collected" | 6 of 118 | Colleges whose census gap is 0 | Colleges, by the gap |
| 10 | `commons_front.js:4265`, `:4270`, `:4133-4134` Courses data card | "courses in Active programs" | 59,551 of 88,736; 47,074 of 88,736; 88,736 | `live.program_courses.active_courses`: distinct course keys on COCI-Active programs (`kb/_commons_data_live.py`) | Courses-in-Active |
| 11 | `commons_front.js:1793`; sidebar `stuck` | "no SLOs and no objectives on any Active-program course" | 31 colleges | Same course base | Courses-in-Active |
| 12 | `commons_front.js:3740`, `:3785` Subjects scale | "141,688 active and approved COCI courses" | 141,688 | State course list `coci_lookup_data.js` rows | COCI courses (all, not only program courses) |
| 13 | `commons_front.js:4666` | Column "Active programs complete, live read" | per college | Live passing count | COCI-Active |
| 14 | `commons_data.js:362-368` College Data Collection tile | "Active programs complete" | 15,804 of 20,282 | `records.active_passing` of `programs.active` | COCI-Active |
| 15 | `commons_data.js:726`, `:749-751` | "Active programs (gap census database count)"; "Active programs"; "Courses on Active programs" | per college | Live read | COCI-Active; Courses-in-Active |
| 16 | `commons_data.js:778`, `:793`, `:1393-1394`, `:1419`, `:1469`, `:1777-1786` | "courses on Active programs"; "Active courses with SLOs"; "Active courses with objectives"; "On Active programs" | per college | Live read | Courses-in-Active |
| 17 | `commons_data_cards.js:119-121`, `:147` | "Against Active programs" | per college | Live Active programs | COCI-Active |
| 18 | `commons_eta_clock.js:102`, `:512-519`, `:532`, `:778-779`, `:931`, `:944`, `:983-984` | "courses in Active programs"; "active programs are done"; "Course SLOs on Active programs" | varies | Same bases | COCI-Active; Courses-in-Active |
| 19 | `program_requirements.js:2809-2821`, `:2952` Program Requirements tab | "Every active program in the state"; "active programs at 118 colleges"; "of N active programs complete"; "active programs in COCI" | 20,282 base | COCI status Active | COCI-Active |
| 20 | `cpl_pathways.js:4733`, `:4736` college pages | "N of M active programs"; "No active programs in COCI" | per college | COCI status Active | COCI-Active |
| 21 | `college_cpl_workbook.js:554`, `:562`, `:920`, `:1017` | "1 Active Programs (COCI)"; "2 Active Courses (COCI)"; "Active programs" | per college | COCI | COCI-Active |
| 22 | `index.html:5410-5411` dashboard note | "20,352 COCI programs with Active or Approved status" | 20,352 | Program-course file, Active or Approved | COCI Active or Approved (a third base) |

Catalog coverage also uses **20,124** as the program-outcomes denominator: 20,282 − 158 set aside. It keeps the 1,937 tail, so it is a fourth base.

## 3. The four buckets, statewide

### Programs

Sources:
- COCI status: live `coci_college_programs`, through `census_live`.
- Set-aside: `harvest_gap_census.set_aside` (158).
- The 392: recomputed from the Programs bot's Dec 14 CSVs (`incomplete_why`, `fixit_next`, `fixit_round2`; buckets `a` and `a2` still in the gap), the same way as its `sim.py`. Result: 305 + 87 = **392**.

| Bucket | Count | Basis |
|---|---|---|
| Active in COCI | **20,282** | COCI status exactly Active |
| Not in catalog, checked and flagged | **550** = 158 set aside (A 27 + D 131) + 392 checked by the Programs bot | The 392 sit inside the 1,937 still to pass. 4 more set-aside programs were later found printed (`set_aside_catalog_prints_s811.json`) |
| Not in catalog, possible, not confirmed | up to **262** more | Letters B and C from the Nov 28 not-in-catalog rounds, still in the 1,937 and not among the 392. B means "not in the current catalog, but still advertised or newly approved", so not necessarily inactive. C means "unclear" |
| **Offered** (Active in COCI and in the catalog) | **19,732** confirmed basis (20,282 − 550); **19,470** if the 262 are also not in catalog | 18,187 collected + 1,545 still to pass that are not flagged (1,937 − 392) |
| Catalog only (in the catalog, not Active in COCI) | **not computable statewide** | No committed file lists catalog programs that have no COCI Active control number. The captures record only COCI programs and whether each was found |
| Outside Active, for reference | Approved 1,423; Teachout only 630 | `outside_universe` |

Of the Offered 19,732:
- collected: 18,187 (15,804 complete + 2,383 with a gap noted);
- still to collect: 1,545 = 446 staged + 40 blocked + 54 need a person + about 1,005 untouched.

### Courses

| Bucket | Count | Basis |
|---|---|---|
| Courses on Active programs, course Active or Approved in COCI | **88,736** | Live count |
| **Offered**, where testable | **13,011** of 14,983 in the 19 colleges with a filed catalog course list | `kb/status/subject_courses/<slug>.json` `listed` = Both |
| **Not in catalog**, where testable | **1,364** of 14,983 (9.1% of the 14,375 matched) | `listed` = COCI. Los Angeles Pierce alone is 651, which suggests a partial catalog read there |
| Unmatched | 605 (+3 listed as Catalog) | Could not be joined on control number or subject and number |
| Statewide Offered / Not in catalog | **not computable** | Catalog course lists are filed for only **19 of 118** colleges (`kb/hand_filed_catalogs/courses/index.json`). Missing: catalog course lists for the other 99 |
| Catalog only | **1,873** in the same 19 colleges | `listed` = Catalog. All courses, not only program courses |

## 4. Proposed vocabulary (refined)

The proposed "Approved in COCI" collides with COCI's own status **Approved**, which is a different status from Active (1,423 programs). Use **"Active in COCI"** instead.

| Label | Definition | Programs now |
|---|---|---|
| **Active in COCI** | On the state inventory with status Active | 20,282 |
| **Offered** | Active in COCI and found in the college's current catalog | 19,732 confirmed basis |
| **Not in catalog** | Active in COCI but not found in the current catalog; flagged, probably inactive at the college | 550 (158 + 392); up to 262 more unconfirmed |
| **Catalog only** | In the current catalog but not Active in COCI; flagged | Not computable for programs; 1,873 courses in 19 colleges |
| **Catalog not checked** (added) | Active in COCI, and no catalog check on file yet | Courses: 99 colleges |

Rules:
- Never print the bare word "Active" next to a program or course count.
- Every count names its bucket.
- Progress denominators are **Offered**.
- **Not in catalog** shows beside the bar as a flagged count and is never in a denominator.

## 5. Replacement labels and metric changes

| # | Location | Proposed label |
|---|---|---|
| 1 | ETA line | "Programs: 18,187 of 19,732 offered programs collected (92.2%). Not in catalog: 550 flagged. Active in COCI: 20,282." |
| 2 | Programs headline | "18,187 of 19,732 offered programs collected (92%)" |
| 3 | Programs "not collected yet" | "1,545 of 19,732 offered programs not collected yet" |
| 4 | Goal lines | "Offered programs collected: 18,187 of 19,732"; "Not collected yet: 1,545 of 19,732 offered programs"; plus "Not in catalog: 550 flagged (probably inactive at the college)" |
| 5 | Finished when | "every offered program has a complete record: 19,732, the 20,282 active in COCI minus 550 not found in the current catalog" |
| 6 | Scale | "20,282 programs active in COCI at 118 colleges; 19,732 offered" |
| 7 | Left / still to finish | "1,545 offered programs" |
| 8 | Still to pass | "Still to pass: 1,937 = 1,545 offered + 392 not in catalog (flagged)" |
| 9 | Colleges line | "Colleges with every offered program collected" (6 of 118 now; the 392 stay in the gap until call 10) |
| 10 | Courses data card | "courses on programs active in COCI" until catalog checks cover all colleges; add "Catalog checked: 19 of 118 colleges" |
| 11 | Sidebar stuck | "... on any course on a program active in COCI" |
| 12 | Subjects scale | "141,688 COCI courses (active or approved in COCI)" |
| 14-21 | College Data Collection, ETA clock, Program Requirements, Pathways, workbook | "Active in COCI" for COCI-status counts; "courses on programs active in COCI" for course counts; "Active courses with SLOs" becomes "Courses with SLOs" |
| 22 | Dashboard note | "20,352 COCI programs (active or approved in COCI)" |
| PLO line | Catalog coverage | "Program outcomes: 14,942 of 19,732 offered programs" |

### Metrics, before and after

| Metric | Before | After (Offered denominator) |
|---|---|---|
| Programs headline | 18,187 of 18,187 (100%) | 18,187 of 19,732 (**92.2%**); 93.4% if the 262 B/C are also not in catalog |
| Programs complete only | 15,804 of 18,187 (86.9%) | 15,804 of 19,732 (80.1%) |
| ETA line | 18,187 of 20,282 (89.7%) | 18,187 of 19,732 (92.2%) |
| Program outcomes | 14,942 of 20,124 (74.2%) | 14,942 of 19,732 (75.7%) |
| Course SLOs | 59,551 of 88,736 (67.1%) | Unchanged until catalog course lists cover all colleges; show "catalog not checked" |
| Course objectives | 47,074 of 88,736 (53.0%) | Unchanged, same reason |
| Colleges with every program collected | 6 of 118 | 6 of 118 until call 10; 23 if the 392 leave the gap |

The Programs headline falls from 100% to 92.2%. The cause is **not** the not-in-catalog programs. It is that the Dec 13 ruling took the whole 1,937 tail out of the target, and 1,545 of that tail are offered programs still to collect. Putting Offered in as the denominator reverses that part of the Dec 13 set-aside. That is the owner's call. Until it is made, Sky can land the labels and show the flagged count, and keep today's denominator.

## 6. One shared definition and a CI test

- Add `kb/reference/count_labels.json`:

```json
{
  "labels": {
    "coci_active": "Active in COCI",
    "offered": "Offered",
    "not_in_catalog": "Not in catalog",
    "catalog_only": "Catalog only",
    "catalog_unchecked": "Catalog not checked"
  },
  "definitions": {
    "coci_active": "on the state inventory (COCI) with status Active",
    "offered": "Active in COCI and found in the college's current catalog",
    "not_in_catalog": "Active in COCI but not found in the current catalog; flagged, probably inactive at the college",
    "catalog_only": "in the current catalog but not Active in COCI; flagged",
    "catalog_unchecked": "Active in COCI; no catalog check on file yet"
  },
  "progress_denominator": "offered"
}
```

- The page reads labels only through one helper, for example `COUNT_LABELS` loaded from that file, or constants in `commons_front.js` generated from it.
- Each progress metric in `catalog_coverage` and the cards carries `denominator_bucket`, plus `flagged: { not_in_catalog: n }`.
- Add `tests/count_labels.test.js`. It fails when:
  1. A rendered count label on the Commons cards, the sidebar, College Data Collection, the Program Requirements tab or the college pages matches `/\b[Aa]ctive\b/` next to "program" or "course" without one of the defined labels. Render in jsdom as `commons_card_format.test.js` does, and scan the generated `priority_items.json` strings too.
  2. A progress metric's `denominator_bucket` is not `offered`, unless it is marked `catalog_unchecked` with the count of colleges checked.
  3. A denominator includes programs flagged not in catalog. Recount: denominator + flagged not-in-catalog + other named exclusions = Active in COCI.
  4. The labels file and the helper disagree.

## 7. Waiting on the owner

- **Call 10:** extend the inventory-only rule (Crafton: a program active in COCI but missing from the current catalog is not a gap) to all 392. Until then, do not move the 392 to set-aside.
- **Denominator:** whether Offered replaces today's target, which brings the 1,545 offered tail programs back into the denominator and moves the Programs headline from 100% to 92.2%.
- **Letters B and C:** whether the 262 still in the gap count as Not in catalog.
