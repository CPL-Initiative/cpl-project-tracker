# Course outcomes: Mt. San Antonio College's own SLO pages (544 courses), then the small rereads

## Goal and why
70,094 of the 88,735 courses in active programs hold student learning outcomes (SLOs). At Mt. San Antonio College 544 do not, and the college prints SLOs on public pages, one per course: `https://www.mtsac.edu/slo/index.html?course=<CODE>`.
The read of November 20 (`kb/course_outcomes/mtsac/read_44710704435_p*of5.json`, 1,703 courses) built each address from the course code in the program records. 1,073 pages held SLOs. **630 came back with none, and every one of those pages is 1,624 characters long, the empty template.** Many were asked for under a code that had lost its prefix: `TV 10` for `R-TV 10`; `EL 10`, `ASC 16`, `FSH 17`, `BM 52`, `CC 2`, `AGR 02` for `VOC EL10`, `VOC ASC16` and so on.
The college's own list of 2,123 official outlines (`kb/reference/mtsac/MtSACOfficialCORs.json.gz`) names each page by its right code in `_SLOLink`. **709 of those outlines were never asked for** (490 noncredit, 218 credit, 1 with no credit type). The hunt row `hunt-courses-mtsac-slo-fetch` asks for this fetch and is overdue.

## Where to work
- Worktree `/tmp/claude-0/s/191517059510/scratchpad/elumen2` (its old branch is merged). First: `git fetch -q origin main && git checkout -q -B claude/outcomes-mtsac-s880 origin/main`. Stay in it; use full paths. Scratch: `/tmp/claude-0/s/191517059510/scratchpad/mtsac_slo/`.
- Read first: `kb/_course_outcomes_read.py` around lines 660 to 700 and 3540 to 3560 (the Mt. San Antonio route and its self-recall gate), `kb/_mtsac_webcms_convert.py` (its rules, `report_of()`, the row code), `.github/workflows/course-outcomes-read.yml`, `docs/reference/lanes/program-requirements-harvest.md` line 28, and `python3 kb/ask_doctrine.py <file>` if it exists for a file you change.

## What is ruled, and the limits
Read *What is ruled* and *Limits* in `/tmp/claude-0/s/191517059510/scratchpad/briefs/missing_records_8.md` and keep to both. The ones that matter most here:
- **A refusal by a guard, a hook, a permission check, a robots.txt rule or a sign-in is reported, never got around.** Never ask someone else to do what you were refused.
- Load, do not hold: an outcome comes with its flag and confidence; nothing drops silently, so every skip is counted with its reason.
- You load nothing and apply nothing. Do not touch `kb/course_outcomes/.load` or `kb/migrations/.apply`. I start the load after the merge.
- One run at a time on a host. No college these helpers are reading: Fresno City, Butte, Gavilan, El Camino, Marin, Rio Hondo, Contra Costa, Foothill, Lake Tahoe, Madera, Moorpark.
- No person's name or email in a file, a commit, a pull request or a log. No model name anywhere in the repository. American spelling, plain active prose.
- After a push that merges `main`, look for a run of `course-outcomes-read.yml` you did not ask for (the push can repeat `main`'s last `.run`) and cancel only your own.

## What to build, part one (one pull request)
1. **A trial of about 12 pages first,** from a runner, by the right codes: a few R-TV, a few VOC, and four that came back empty under a code that was already right (AGOR 24, ANTH 16, MUS 2, PHOT 10). It answers two questions: do the right codes hold SLOs, and is an empty page truly empty? Read three pages' text yourself before going on.
2. **The route takes its addresses from the college's list:** for Mt. San Antonio, a new-only read asks for every outline in the extract that no filed read holds SLOs for, by its `_SLOLink` (fragment cut, trimmed, as `report_of()` does). The row's code is `<_Subject> <_CourseNumber>`, spelled as the loaded objective rows spell it, and it carries the outline's control number if the read format has a place for it. An empty template page files as read with none, with that reason.
3. **The full new-only read,** one run, at the reader's own delay. File it as the reader files its reads.
4. **Prove the gain before the pull request:** how many of the 544 it fills, by code and by control number. For the live list ask me for the SELECT's result by message, or take the active-program codes from `kb/reference/coci_program_course_file.csv.gz`. Name the codes that still have none and why (empty page, no outline in the college's list, a spelling such as `RTV06`).
5. Bring the hunt row and the Mt. San Antonio lines of `kb/reference/college_collection_paths.json` up to date (`python3 kb/hunt_rows.py`, never by hand; a row's `owner`, `leaves_when` or `frees` changes only through `correct`).

**Tests that guard it:** the address comes from the college's list and not from a shortened code (R-TV and VOC cases); a page with only the empty template files as none with its reason; the 1,073 rows already loaded are not asked for again. Each must fail on the old code.

## Part two (a second pull request, after the first is open)
`/tmp/claude-0/s/191517059510/scratchpad/slo_queue.txt` lists 34 colleges where a *new-only reread asks for* a few courses each. `scripts/next_slo_colleges.py` prints each one's trigger lines. Run them one after another, most courses first, skipping the colleges named above: Santa Barbara 77, Cabrillo 68, Siskiyous 68, Golden West 65, Allan Hancock 61, Orange Coast 61, Redwoods 52, Diablo Valley 50, City College of San Francisco 46, Los Medanos 42, Victor Valley 41, Mission 38, Coastline 35. After the first three, tell me how many courses each gave: if they give under one in ten, stop and say so.

## The report (at most 250 words)
Pull request number and head; courses asked for, filled and still empty with reasons; what the trial showed; three course codes with their page addresses for me to read; anything refused; what I run next and in which order.

Commit trailer: `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01Rvwe2UaMAdgvtiW7Xsxb43`. The pull request opens as a draft and its text ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)` and the session link on its own line. GitHub comments end with a blank line, `---`, then `_Generated by [Claude Code](https://claude.ai/code)_`.
