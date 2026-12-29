# Course outcomes: the four biggest gaps with no reread offered (Cerritos, Santa Rosa, El Camino, San Diego City)

## Goal and why
1,850 courses of active programs at four colleges hold no student learning outcome (SLO), and the queue offers no reread for them: Cerritos College 573, El Camino College 472, Santa Rosa Junior College 471, San Diego City College 334 (read live on December 29, 2026, 12:35Z; the list by code and control number is `/tmp/claude-0/s/191517059510/scratchpad/four_slo/live_gap.json`). Find out why each college's are missing, find a public source that prints them which nobody has tried, prove it on a dozen pages, and build the read for the best one or two. Sam asked on December 26: *"I would like to make another run at the missing pieces of our college collections next. Maybe there are untried options to get the remaining catalog data and cors data needed as well as new procedures"*.

The pattern that just worked at Mt. San Antonio: the college keeps its SLOs on a site of its own, that site prints its own list of courses, and our earlier read asked under the wrong code and took the empty template for an answer. So test a "no outcomes" answer before you believe it.

## Where to work
- Worktree `/tmp/claude-0/s/191517059510/scratchpad/links` (its old branch is merged). First: `git fetch -q origin main && git checkout -q -B claude/outcomes-four-colleges-s880 origin/main`. Stay in it; use full paths. Scratch: `/tmp/claude-0/s/191517059510/scratchpad/four_slo/`.
- Read first, at these four colleges only: what the committed reads say (`kb/course_outcomes/<college>/`), the college's entry in `kb/reference/college_collection_paths.json`, its tracked rows in `kb/reference/area_hunt_seeds.json`, `python3 scripts/next_slo_colleges.py --all`, and `kb/_course_outcomes_read.py` for the route each one uses. Then `docs/reference/blocked_sources.md`: what is closed stays closed.

## The steps
1. **Say why, per college, from our own files first:** never asked for, asked for under a wrong code, answered with an empty page, an outline that prints objectives but no SLOs, or no public outline. A count for each reason. This costs no page read.
2. **Look for a source nobody has tried.** Places to look: the college's own SLO or assessment site, an outcomes PDF or spreadsheet per department, the course's page in the catalog, the program review site, the curriculum system's public report under another report number. The container reaches few hosts: read a public page with the web-fetch agent or `.github/workflows/college-page-read.yml` (a push of a `kb/college_reads/*.json` request to your own branch, one group per branch).
3. **Prove it on about 12 pages of the best source,** four of them for courses that came back empty before, before you build anything. Tell me by message what the trial showed for each college, with the number of courses you expect it to fill.
4. **Build the read for the best one or two colleges:** a route in `kb/_course_outcomes_read.py` (or the converter it already uses), a self-recall gate on courses whose outcomes we already hold (right and wrong counts), a new-only read, and a test that fails on the old code. A looser tie (another code with the same number and title) gets its own flag and a lower confidence.
5. **What has no public source is said plainly,** with the page that shows it, on the college's tracked row through `python3 kb/hunt_rows.py`, never by hand. A row's `owner`, `leaves_when` or `frees` changes only with `correct`.

## What is ruled, and the limits
Read *What is ruled* and *Limits* in `/tmp/claude-0/s/191517059510/scratchpad/briefs/missing_records_8.md` and keep to both. The ones that matter most here:
- **A refusal by a guard, a hook, a permission check, a robots.txt rule or a sign-in is reported, never got around.** Never ask someone else to do what you were refused.
- Load, do not hold: an outcome comes with its flag and confidence; nothing drops silently, so every skip is counted with its reason.
- You load nothing and apply nothing. Do not touch `kb/course_outcomes/.load` or `kb/migrations/.apply`. I start the load after the merge.
- One run at a time on a host. No college these helpers are reading: Fresno City, Butte, Gavilan, Marin, Rio Hondo, Contra Costa, Foothill, Lake Tahoe, Madera, Moorpark, Mt. San Antonio, or the 13 colleges of the Mt. San Antonio helper's part two (Santa Barbara, Cabrillo, Siskiyous, Golden West, Allan Hancock, Orange Coast, Redwoods, Diablo Valley, City College of San Francisco, Los Medanos, Victor Valley, Los Angeles Mission, Coastline). El Camino's catalog is being read by another helper: look at El Camino's outcomes last, and only on a host that helper does not use.
- No person's name or email in a file, a commit, a pull request or a log. No model name anywhere in the repository. American spelling, plain active prose.
- After a push that merges `main`, look for a run of `course-outcomes-read.yml` you did not ask for (the push can repeat `main`'s last `.run`) and cancel only your own.


## The report (at most 250 words)
For each college: the reasons with their counts, the source found or not, courses asked for, filled and still empty. The pull request number and head; three course codes with their page addresses for me to read; anything refused; what I run next and in which order.

Commit trailer: `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01Rvwe2UaMAdgvtiW7Xsxb43`. The pull request opens as a draft and its text ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)` and the session link on its own line. GitHub comments end with a blank line, `---`, then `_Generated by [Claude Code](https://claude.ai/code)_`.
