# COBI dash: CPL Analytics tables and Path to 2030 chart (mock handoff)

Status: mock only. Nothing has been pushed, merged or opened as a pull request. This is for review by COBIx and Sky.

Files: `t7-before.html` shows the live dash as of Dec 10, 2026. `t7-after.html` is the proposed design. The screenshots are named `t7-{before|after}-{collab,type,mode,disc,college,top50,unified,charts}-{1440|390}.jpg`. The combined chart is in `t7-after-charts-combined-1440.jpg`, `-390.jpg` and `-stretch-1440.jpg`. Sam approved the mock at 5:42 PM PT on Dec 10, 2026 and asked for the two charts to be combined.

## What changes in every table

- The columns are grouped under three headings: Applied (Students, Units, Per student), Transcribed (Students, Units, Per student), and Articulations (the existing columns).
- A total row counts each student once.
- Headers can be sorted, every column can be resized, and the first column stays fixed while the rest scrolls on phone.
- A "Calculation and source" button opens on click, so nothing depends on hover.
- The style uses CO blue #002F6D, a white-to-light-blue wash, small footnotes with thin line icons, and no emojis. Footnotes name no college.
- No KPI card numbers change, because the KPI hold still applies.

## The seven tables

1. **CCC Collaborative vs. Local Exhibits.** The student columns are "Not on file yet". The total row is real: 51,186 students with 314,793 applied units, and 20,653 with 119,785 transcribed units. The articulation columns are unchanged: Local 15,947 recs, CCC Collaborative 1,521, Industry/Other 346.
2. **Credit Recommendations by CPL Type.** The student columns are real. The six types are joined by two extra rows, "More than one type" and "Not recorded", so each student sits in one row and the rows add to the total. Students are placed by the CPL type on their own record. Credit recs are placed by the exhibit's type.
3. **Credit Recommendations by Mode of Learning.** The student columns are real. The dash's ten modes are kept, plus "More than one mode" and "Not recorded". No student record has justice-involved learning, so that row shows 0. One record with volunteer and civic service sits in "More than one mode". The fact-sheet combined row is a ruling for the fact sheet only and is not used here.
4. **Credit Recommendations by CCC Discipline.** The student columns are "Not on file yet". The total row is real. The articulation columns are unchanged, for example a total of 17,814 recs and 7,910 exhibits.
5. **Credit Recommendations by College.** The student columns are real for all 103 colleges, matched by name. The total row also counts students at the 13 colleges in the dash feed that have no articulations, so the rows add to less than the total. The footnote says this without giving the size of the gap.
6. **Top 50 Most-Articulated Exhibits.** The student columns are "Not on file yet". There is no total row, because students overlap across exhibits and a count across the top 50 is not on file.
7. **Articulations by Unified Course.** The student columns are "Not on file yet". There is no total row, for the same reason. Adoption leverage is kept, and the over-merged identities show "Withheld".

## Data sources

- **Students and units:** `map_student_aggregated_values`, the MAP load of Dec 10, 2026. It is limited to colleges in the dash feed and excludes test students. This table holds one row per student, so each student is counted once. The rule from COBIx (Dec 7) applies: never build numbers on `map_student_credit` sums or `map_college_exhibit_credit`, because they double-count.
- **Articulations:** the live dash figures from `View_ArticulatedMAPExhibits`, as of Dec 10, 2026. The unified course table uses `kb/coci_articulations.json`.
- **Charts:** the live dash workplan series in the page script (actual for 2024 to 2026, projected for 2027 to 2030).

## Real versus "Not on file yet"

- **Real:** the student and unit columns for CPL type, mode and college, and every total row.
- **"Not on file yet":** the student and unit columns for collaborative type, discipline, exhibit and unified course. The student record has no exhibit ID, collaborative type, discipline or course field.
- **What would fill them:** a per-student MAP report that carries the exhibit ID, collaborative type, discipline and unified course behind each unit, with applied and transcribed units counted once per student rather than once per credit rec.

## Suppression

A group with 1 to 9 students shows "<10", and its units and per-student figures show a dash. If only one cell in a column is that small, one more cell is hidden with a dash so the small group cannot be worked out from the total. In the mock this happens once: the Proprietary transcribed cell in the Mode table.

## Totals and the date gap

- The total rows read 51,186 students with 314,792.70 applied units (6.1 per student), and 20,653 students with 119,785.15 transcribed units (5.8 per student), out of 62,842 students.
- These do not tie to the Dec 7 figures of 61,695 students, 295,093 applied units and 88,942 transcribed units, for two reasons:
  - The data has moved since Dec 7. The dash feed for Dec 9 reads 62,820 students, 314,717 applied units and 119,763 transcribed units. Transcribed units rose by about 30,500 between Dec 7 and Dec 8.
  - The student table keeps only its newest load, so the Dec 7 split into students with applied units and students with transcribed units cannot be rebuilt.
- The Dec 10 load is also 22 students, 76 applied units and 22 transcribed units above the Dec 9 feed.
- Per student is units divided by the students who have units of that kind.

## The Path to 2030 chart

The two charts (Goal 250K and Stretch 500K) are combined into one plot:

- The shared actual history for 2024 to 2026 is a thick CO blue line with points.
- From the Today marker, two dashed projected Total paths run to 2030. They are labeled "Goal path 230K" and "Stretch path 460K", and a faint band sits between them.
- Two dashed goal lines are labeled "Goal 250K" and "Stretch 500K".
- A two-button toggle, "Goal plan / Stretch plan", switches which plan's Workforce, Military and Apprentice track lines are shown, in muted blues. The buttons set `aria-pressed` and work without hover. Both Total paths stay visible whichever plan is selected.
- The header shows 62,820 students today, +24,820 since 2025 (deep green #095A26), 46,795 needed each year for the goal, and 109,295 needed each year for the stretch.
- The legend chips switch individual lines on and off. "Show the numbers" opens a year-by-year table that lists both Total paths, with the track rows following the selected plan. "Calculation and source" is kept, along with the shading on the projected years and the footnotes.

## Problems in the live data

- **College table:** the rows add to 17,695 credit recs, which is 119 short of the 17,814 statewide figure used for Share. The published data does not say where the 119 sit.
- **Chart targets:** the source sets the goal at 492,006 and the stretch at 1,066,006 (the sum of the track targets), which do not match the 250K and 500K in the titles. The mock keeps 250K and 500K and says so in a footnote.
- **Apprentice projection:** it drops from 970 today to 6 for 2027 to 2030.
- **Military 2027:** in the goal plan, Military is 32,948 in 2027, below 34,061 in 2026.
- **Discipline note:** the live note says about 31% of credit recs are "Not Mapped", but the table shows 41.4%.

## Open choices

- **Data date:** use the Dec 10 load (my pick), since the Dec 7 split no longer exists.
- **Per student:** divide by students with units of that kind (my pick), or by all students in the row.
- **Modes:** keep the ten modes plus two extra rows (my pick).
- **Goal lines:** label them 250K and 500K (my pick), or show the source targets of 492K and 1,066K.
- **Excel buttons:** they are shown but do nothing in the mock.
