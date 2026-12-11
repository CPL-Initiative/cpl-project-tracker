# CPL Analytics: student-first tables and one combined Path to 2030 chart (t7)

Sam approved the mock on Dec 10, 2026 (5:42 PM PT: "looks nice") and approved sending it to Sky (6:03 PM PT). This patch is meant to be folded into Sky's PR that fixes the Path to 2030 generator. It has not been pushed or merged, and no PR has been opened.

Base: `origin/main` 1e9b4d78e (Dec 10, 2026, 5:33 PM PT). Local branch: `clarity/dash-t7-2026-12-10`, two commits: 09dab81b0 (the change) and 64831a89c (the Pages publish list).

## What changes

All seven CPL Analytics cards now lead with students:

- **Applied:** Students, Units, Per student.
- **Transcribed:** Students, Units, Per student.
- **Articulations:** the existing columns, under a grouped header.

Other changes on these cards:

- Every column header sorts its column. The sort control is a real button, and the header carries `aria-sort`.
- Every column resizes from a grip, by dragging or with the arrow keys. The tables fit the card at desktop widths and scroll inside the card on a phone.
- The algorithm panel's summary reads "Calculation and source" and opens on click, as before.
- Each card has short footnotes. No footnote names a college.
- The "%" column is now "Share", without the gold bar.
- The total row is opaque, so rows no longer show through it when it sticks to the bottom of the card.
- No emojis or glyphs are added. The CSS uses tokens only and is injected from the JS, so both HTML pages get it.

| Card | Student columns | Notes |
|---|---|---|
| CCC Collaborative vs. Local Exhibits | Not on file yet | The total row is real. |
| Credit Recommendations by CPL Type | Real | Adds "More than one type" and "Not recorded" rows so the rows add to the total. |
| Credit Recommendations by Mode of Learning | Real | Keeps the dash's ten modes. Adds "More than one mode" and "Not recorded". A mode no student carries shows 0. |
| Credit Recommendations by CCC Discipline | Not on file yet | The total row is real. |
| Credit Recommendations by College | Real | Joined by college name. If the rows don't add to the statewide figure, a footnote says the source does not say where the difference sits. |
| Top 50 Most-Articulated Exhibits | Not on file yet | No total row, because students overlap across exhibits. |
| Articulations by Unified Course | Not on file yet | No total row, for the same reason. |

**Why "Not on file yet":** the student view has no exhibit, collaborative type, discipline or course field. Those columns could be filled by a per-student MAP report that carries the exhibit ID, collaborative type, discipline and unified course behind each unit, with applied and transcribed units counted once per student rather than once per credit recommendation.

`View_StudentDetailsCredits_APIDataset` already has an ExhibitID on every row, but it is at credit-recommendation grain. Using it would need a reviewed dedupe step before it could feed these cards, so this patch does not use it.

### The Path to 2030 chart

The two canvases are replaced by one SVG chart drawn by `path_chart.js`:

- **History:** the shared actual years appear as one thick line.
- **Projections:** from the Today marker, the Goal path and the Stretch path run dashed, each labeled at its end.
- **Goal lines:** one dashed line per plan, at `D.goal.target` and `D.stretch.target`.
- **Plan toggle:** two buttons, "Goal plan" and "Stretch plan", with `aria-pressed`, pick which plan's Workforce, Military and Apprentice lines show. Both Total paths always stay visible.
- **Header figures:** students today, the change since last year, and the number needed each year for each plan. They are computed from the series only: (target minus today's count) divided by the years left.
- **Controls:** "Show the numbers" opens a year-by-year table that shows both plans, and "Calculation and source" opens the method note. Both open on click. The legend buttons switch individual lines on and off.
- **Footnotes:** only the generic note about the current-year point. The "looks like an error" footnotes from the mock are dropped, because Sky's fix corrects the series.

If JavaScript or the series is missing, the two canvases stay as they are today.

## Data sources

- **Student columns:** `View_StudentAggregatedValues_APIDataset`, the view the generator already reads, aggregated in Python.
  - It has one row per student and college, so a student is counted once per college, the same way the dash feed counts.
  - Test students and test colleges are left out. Potential students stay in, because the feed counts them.
  - Columns are read by name only. If the view appears twice in the payload, or lacks a column we need, nothing is read and the cards render exactly as they do today.
  - No `map_student_credit` sum is used anywhere.
- **Articulation columns:** unchanged (`View_ArticulatedMAPExhibits`).
- **Chart:** the existing `D` series from `render_workplan_charts_html`, unchanged.

## Suppression (k=10)

Suppression happens in Python before any HTML or Excel output is written, so a small count never reaches the public page:

- A cell with 1 to 9 students reads "<10", and its units and per-student figures read a dash.
- When only one cell in a column is that small, the next smallest cell is hidden too, so the small one cannot be worked out from the total.
- The Excel exports carry the same suppressed values.

## Functions touched, for Sky's rebase

All in `excel_to_dashboard.py`:

- **`render_workplan_charts_html`:** one added line, directly after `var D = {data_json};` inside the inline script: `window.CPL_PATH_D = D;`. Nothing else in the function changed. That includes `get_wg`, `build_trajectory`, `merge_series`, the targets (`goal_total` / `stretch_total`), `chart_data` and the canvas markup. The old `drawChart` still runs and is then replaced on the page.
- **`ALGO_DESCRIPTIONS`:** the `source` strings of the seven analytics cards now name the student view too. The discipline caveat no longer states "~31%", because the table shows 41.4% today.
- **`render_algo_details`:** a new optional `summary=` argument. The default is unchanged ("How this is calculated").
- **New, placed right before `build_exhibit_analysis_tables`:** `STUDENT_*` constants, `_student_yes`, `_student_float`, `_student_split`, `_mode_code`, `_student_agg`, `_student_add`, `_build_student_breakdowns`, `_suppress_student_rows`, `_student_cells` and `_student_xlsx`.
- **`build_exhibit_analysis_tables`:** five lines before the final print, which set `tables["students"]`.
- **`render_exhibit_analysis_html`:**
  - new student helpers above `table_card`;
  - `table_card` gets an optional `student=` argument, which adds the grouped header, the student cells, the footnotes, the Excel columns and the `exhibit-card-t7` class;
  - each of the seven card calls passes `student=` and uses "Share";
  - two `<script>` tags are added after the section: `cpl_analytics_tables.js` and `path_chart.js`.

New files: `cpl_analytics_tables.js`, `path_chart.js`, `tests/cpl_analytics_t7_test.py` and `tests/cpl_analytics_t7.test.js`.

**`.github/pages_allowlist.txt`:** adds `publish cpl_analytics_tables.js` and `publish path_chart.js`. Without these lines, the Pages deploy would not serve the two scripts, and `pages_allowlist.test.js` fails on any new tracked file that has no publish or withhold line. This was the one failure in the full suite, and it is fixed. The deploy's `stamp_asset_versions.py` gives both script tags a content hash (`?v=...`).

Not touched:
- the generated `CPL_Dashboard.html` and `index.html`;
- `college_activity.js` and the College Activity card, so #4524 (default credit), already merged as 0782fd8e4, is unaffected;
- the KPI cards and their numbers (the KPI hold still applies).

**Conflict risk:** low.
- The only line inside the chart function sits next to `var D = ...`. If Sky's fix rewrites that inline script, keep `window.CPL_PATH_D = D;` immediately after `D` is defined.
- `path_chart.js` reads `goal.total`, `stretch.total`, `goal.target`, `stretch.target`, `currentYear`, and `military`, `workforce` and `apprentice` for each plan, all as `[year, value]` pairs. If Sky keeps that shape, the new 2030 values and the 250K / 500K targets will show with no change to this file.

## Tests

- New: `tests/cpl_analytics_t7_test.py` (48 checks) and `tests/cpl_analytics_t7.test.js` (34 assertions).
- Ran and passing:
  - `tests/dashboard_ui_pass.test.js` (44 checks)
  - `tests/college_activity_default_credit.test.js` (40 assertions)
  - `tests/ccc_metric_test.py`
  - `tests/workplan_charts_zero_ladder_test.py`
  - `tests/glyph_sweep_test.py`
  - `tests/american_spelling_test.py`
  - `tests/asset_versions.test.js`
  - `tests/cpl_theme.test.js`
  - `tests/every_view_has_an_address.test.js`
  - `tests/served_out_files.test.js`
  - `tests/shared_imports_named.test.js`
  - `tests/cobi_prose_measure.test.js`
  - all 26 Python tests that import `excel_to_dashboard`
- The full `npm test` suite ran on the branch, over 789 files. One file failed: `pages_allowlist.test.js`. Its only failing check was that the two new scripts had no line in `.github/pages_allowlist.txt`, which is the patch's fault. After the two `publish` lines were added it passes (33/33), as do `served_out_files.test.js` and the new tests. The whole suite has not been rerun since that fix.
- Not run: `npm run a11y`, which is for the browser. Run it before merging.

## Screenshots

These are in `pr-ready/screenshots/`. They were taken from a page built by the patched `render_exhibit_analysis_html` and `render_workplan_charts_html`:

- **Articulation figures:** the live dash as of Dec 10, 2026.
- **Student figures:** MAP's Dec 10 student load.
- **Chart series:** today's live series, so the goal lines read 492K and 1,066K until Sky's target fix lands.

Files:
- `t7p-mode-1440.jpg` and `t7p-mode-390.jpg`: the Mode of Learning card.
- `t7p-college-1440.jpg` and `t7p-college-390.jpg`: the College card.
- `t7p-chart-1440.jpg`, `t7p-chart-390.jpg` and `t7p-chart-stretch-1440.jpg`: the chart, the last with the Stretch plan toggled.
