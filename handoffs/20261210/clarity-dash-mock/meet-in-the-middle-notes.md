# Dash mock: meet in the middle (Dec 5, 2026)

Page: https://cursor.com/canvas/store-da258ae9-34c5-456f-96c1-3097eba40cd2/aeb9a19c-2f8b-4558-a7be-0cc8d55bff8d
(same Page as before, edited in place). Direction from Sam via COBIx, 5:13 PM PT: use clarity's slim cards, keep our student-first tables, prefer ours where they differ.
Local source: dash-mock/dash-tables-mock.tsx (identical to the published Page). Previous version kept as dash-tables-mock.v2-backup.tsx.

## What came from COBIx's mock (and why)
- Slim KPI tiles for CPL students, applied units and transcribed units: 1px card border, no thick navy top bar, big figure, one delta line, population rows underneath. Sam asked for slim tiles; our old full-width cards were the "bulky" part.
- Deltas read "since Aug 8". Window is Aug 8 to Dec 4, 2026, after the Pierce duplicate cleanup. Same values as the spec: 61,694 / 295,088 / 88,941 and population rows 33,270 / 28,540 / 967 students, units by population today only (change shown as a dash, since kpi_history does not store them).
- Per-student rows on the unit tiles (4.35 to 4.78, +9.9%; 1.53 to 1.44, -6.1%).
- Trend panel: three series only (students, applied units, transcribed units), daily Aug 8 to Dec 4, every axis from zero, month ticks, dashed mark on Aug 28 with no cause given (not tied to Pierce, not called lost credit), same "30.1% of applied today, 35.2% on Aug 8" line.
- Section titles in CO dark blue #002F6D (Playfair), title band with the Credential Catalog hero wash (library/adopt/index.html: radial glow at 60% 55% over a white-to-#EAF4FB sweep), same source line, same Pierce sentence, same overlap note (Military + Workforce = 61,810 vs 61,694; 116 in both).
- Type and mode figures (62,465 students, 438,113 applied, 123,366 transcribed; per-type and per-mode rows) now use the dashboard rule from the spec (any status with applied credit above 0). They sit in Tables 4 and 5 instead of extra tile rows.

## What came from ours (and why)
- All nine tables, student data first on each (students, then units, then articulation counts in their own group). Sam: student data on every table.
- One shared table component with: frozen first column (solid edge, no bleed-through), sticky header, one-line headers, centered number columns, left-aligned text columns, blue clickable sort headers, yellow tabs, no page jump on tab change, full width, one body size.
- Header fix for Table 8 clipping: two-level headers (group names Applied, Transcribed, Exhibit, Articulations over short names like Students, Units, Per student) plus a thin rule between groups. Table 8 now fits its 1,366px box at 1440px with no clipped cell. Same short headers on every table, so no table scrolls sideways on PC.
- Privacy rule kept: small counts show <10 with complementary dash, zeros shown as 0, Not on file yet for figures not read.
- Plain-words caveats, one per table, each with its source line.
- Table 1 now compares Since Aug 8 (replaces Since Apr 14) so it matches the cards.

## What we dropped or changed
- Dropped COBIx's type and mode tile rows: Tables 4 and 5 already carry the same numbers with more columns, and Sam wanted one place per figure.
- Dropped our old full-width KPI cards and the old Since Apr 14 column.
- Sparklines and trend lines use #002F6D instead of gold, so gold stays for the tabs only.

## Differences you should look at
1. Two student counts. The spec's type and mode figures use the dashboard rule (62,465). Tables 3, 6 and 8 only have plan-only values (48,825; the 13,640 gap is mostly military basic service credit marked Needs Action). Each table now names its rule in its source line, and Tables 3, 6 and 8 carry a caveat saying not to set them beside Tables 4 and 5. Fix: re-run those three on the dashboard rule.
2. Dashboard feed 61,694 vs student records 62,465: within about 1% statewide; college-level counts still differ (caveat under Tables 1, 2, 4, 5 and 7).
3. Playfair titles and the large headline figures are a deliberate exception to "one body size"; every table, label and note uses the body size.
4. Tables 4 and 5 show whole-number units (spec: 171,604 not 171,603.5), so they differ by up to half a unit from Tables 3 and 6, which keep the decimals in the data where they exist.
5. Per-student values in Tables 4 and 5 are computed from unrounded units.

## Checks (headless Chromium, 1440px and 390px)
- No page overflow at either width, no console errors.
- PC: no table scrolls sideways (Table 8 included), no clipped cells, every header one line.
- Phone: tables scroll inside their own box, first column stays frozen, tiles and trend panels stack, trend axes resize to the box.
- Screenshots in dash-mock/: mid-top-tiles-1440.png, mid-top-and-trend-1440.png, mid-table-4-1440.png, mid-table-2-1440.png, mid-table-8-1440.png, mid-phone-top-390.png, mid-phone-top-trend-390.png, mid-phone-table-4-390.png, mid-phone-table-4-scrolled-390.png.
- Not checked: dark mode (the shim only renders light); the title text switches to the theme's primary ink in dark.

---

# Update, 6:35 PM PT ruling (Dec 5, 2026)

Sam: re-run Tables 3, 6 and 8 on the dashboard rule (any status with applied_credits > 0), so the statewide total is 62,465, same as Tables 4 and 5. Keep trend lines #002F6D.

Recomputed as aggregates only from `map_student_credit` (no student-level rows left the query), joined to `chatbox_exhibits` and `map_ace_exhibit_titles`. Statewide check: 62,465 students, 438,112.50 applied units, 22,049 transcribed students, 123,365.75 transcribed units — the same figures as Tables 4 and 5. Plan-only still reads 48,825 / 347,383.40, so the source has not moved since the earlier Dec 5 read.

The plan-only / do-not-compare notes are gone. All three tables now use the same source line as Tables 4 and 5. Trend lines were already CO blue #002F6D (NAVY) and were left as they are.

## New key numbers

Table 3 (students / applied units / transcribed students / transcribed units):
- Local 27,626 / 252,212 / 17,614 / 96,718 (student counts unchanged; applied units 252,197 → 252,212 because some already-counted students have more applied credit under the wider rule)
- Industry 325 / 3,355 / 298 / 2,806 (unchanged after rounding)
- CCC Collaborative 82 / 1,366 / 57 / 1,068 (applied units 1,352 → 1,366)
- Other 355 / 1,461 / 65 / 276
- Not matched 34,505 / 179,720 / 4,344 / 22,498 (was 20,851 / 89,020; this row now matches Table 5 Unmatched)
- Total, counted once: 62,465 / 438,113 / 22,049 / 123,366

Table 6: same total. Discipline is known for 25.3% of applied units (110,885 of 438,113), down from 32% under the plan-only denominator, because almost all of the added credit is unmatched. Coverage of the rest: 41.0% unmatched, 29.8% no discipline, 3.8% more than one discipline. Units across the rows add to the statewide total (aside from whole-number rounding). Student counts do not, because a student can hold more than one discipline.

Largest Table 6 rows: Not matched 34,505 / 179,720; Not mapped 10,014 / 130,775 (students were previously not on file); Engineering 2,403 / 25,008; More than one discipline 4,062 / 16,733 (students were previously not on file).

Table 8:
- New first row: No exhibit recorded 23,351 students, 89,133 applied units, 886 transcribed students, 3,884 transcribed units, 4.38 per student, 72 colleges. This is credit with a blank exhibit id, nearly all status Needs Action, and is a different group from Default credit. 7,736 students appear in both rows, so the two rows do not add.
- Default credit unchanged: 16,320 / 50,121 / 2,302 / 11,182, 32 colleges.
- The five AP rows are unchanged.

## k=10

No new row was suppressed. Education (15 applied students) and Commercial Services (42) now show their applied figures, which had been "Not on file yet"; their transcribed cells stay under 10 and still show <10, with transcribed units as a dash. Every other previously missing student or unit cell in Table 6 is now filled, and all of those applied student counts are 10 or more (Law 45 is the smallest of that group after Education).

## Not recomputed

- Articulation-supply columns (credit recs, exhibits, courses, colleges on the supply side) stay the current dashboard counts, as in Tables 4 and 5. They are not student-credit figures.
- Table 8 discipline, credit recs and courses still read Not on file yet: those titles still do not match the dashboard articulation list.
- Table 9 student columns remain not on file (course-parser work, unchanged).

Screenshots: dash-mock/r635-top-tiles-trend-1440.png, r635-table-3-1440.png, r635-table-6-1440.png, r635-table-8-1440.png, r635-phone-table-3-390.png, r635-phone-table-8-390.png. Prior source kept as dash-tables-mock.v3-backup.tsx.

---

# Update, Dec 6 6:39 AM PT (Sam: resizable columns, Table 1 number changes, reconcile or explain)

Backup before the change: dash-tables-mock.v7-backup.tsx. Published to the same Page via EditCanvas; ReadCanvas matches dash-tables-mock.tsx.

- Resizable columns: every column of every table (all 11 tables, including the new About tables) has a thin grip on its header's right edge, always visible, 14 px wide for touch, pointer events with touch-action none. Drag to resize (minimum 48 px), double-click resets the table. First column stays frozen; the table scrolls inside its own box, the page never overflows. Verified by mouse at 1440 and by touch (CDP touch events) at 390: widths change, scrollY unchanged.
- Table 1: every percent now reads "+12.4% (+1,203)". Percent and number both come from kpi_history.json, same two snapshots; all 50 percents recomputed and asserted equal to the old strings before the number was added. Per-student rows show two decimals, savings show $M. Count rows (colleges, titles) have no percent so they keep the number change only.
- Table 5, 3, 6: JST credit (blank-exhibit area and elective plus exhibit id Default Credit) and credit on ACE military exhibit ids are counted as Military. Table 5 Military training 16 -> 33,166 students (171,633 units); Unmatched 34,505 -> 1,355 students (8,234 units). Tables 3 and 6 split the old not matched row the same way. Dec 5 basis: a Dec 6 re-read had 1 more student and 5 more units (a Default Credit row), so figures were corrected back by that one student and 5 units (confirmed: the type-rule Military count then equals Table 4 exactly, 33,164 / 171,604).
- About these numbers: comparison table (Custom Report vs MAP dashboard, Dec 4) and a 27-line list of every place numbers may look inconsistent, each marked Reconciled, Explained or Gap.
- Screenshots: r0639-table-1-1440.png, r0639-table-8-mid-resize-1440.png, r0639-about-these-numbers-1440.png, r0639-about-top-1440.png, r0639-phone-table-1-390.png, r0639-phone-table-1-scrolled-390.png. Check script: r0639-check.js.

## Turn 9 (Dec 6, 7:09 AM PT): MAP applied-unit rule check
- Articulated rule tested with articulated_credits (CR units matched to a local course and approved). On rows with applied_credits > 0, applied_credits equals articulated_credits exactly, so the mock already uses MAP's rule. Rule does not close the dashboard gaps; tables NOT republished with a rule change.
- Applied units 438,117.5 (both). Students 62,466 (applied>0) vs 62,550 (articulated>0). With all articulated rows (incl. In Process): 452,796.5 units.
- Pierce + Chaffey = 85% of applied-unit gap; Chaffey = 92% of transcribed gap (non-military transcribed minus Chaffey 71,595 vs dashboard 71,849).
- Not yet acted on (JST CR, Needs Action, articulated 0): military 1,353,965 potential units, 566,589 CR rows, 33,351 students; nonmilitary 40,207. Military set N/A: 150,709.
- Only change published: rename Unmatched / not matched rows to "Not linked to an articulated exhibit". Backup: dash-tables-mock.v8-backup.tsx.

## Turn 10 (Dec 6, 7:24 AM PT): duplicate hunt and note
- Added the applied-unit definition sentence and the JST "not yet acted on" figure (1,353,965 units, 566,589 CRs, 33,351 students; up to ~81,000 may be repeated CR text across exhibits) at the top of About these numbers.
- Duplicates found (Custom Report, Dec 6 read): 6,975 rows, 7,846 applied units, 3,118 transcribed units (exact repeats 6,965 rows; same exam under two exhibit versions 10 rows). After removal: applied 430,272 vs dashboard 295,088 (+135,184); transcribed 120,248 vs 88,941 (+31,307); students unchanged 62,466 vs 61,694.
- Pierce clean (7,716 students, 26,735 distinct exam rows, one catalog year each). No upload-date column exists on student rows.
- Not republished with dedupe; remaining differences marked "Defect still to find". Backup: dash-tables-mock.v9-backup.tsx.
- Colors: up #095A26, down #9C1219 (light theme only; dark keeps theme colors). Table 1 deltas were never colored.

## Turn 11 (Dec 6, 7:35–7:39 AM PT): card colors, generic notes, 12px footnotes
- KPI TILES data and Tile component are unchanged from v10 (numbers, labels, captions). Only deeper colors were already in v10: up #095A26, down #9C1219.
- Difference columns in About comparison and Duplicate check now use the same colors. Table 1 deltas stay plain.
- College names removed from notes, caveats, About, duplicate check and comparison text (0 hits in those strings). Left in Table 2, Table 7 and the district list.
- Footnotes, source lines, calc text, About intro, Band lede and trend notes are 12px. Contrast at least 6.74:1. Calculation and source stays cobalt #0047AB at body size. Backup: dash-tables-mock.v10-backup.tsx.
