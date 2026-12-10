# Why the Commons counts go stale, and a fix spec (Dec 9, 2026)

Prepared by Courses on Wednesday, Dec 9, 2026 (America/Los_Angeles, about 8:30 AM PT), at Sam's request: "I wish we could get a handle on refreshing the numbers on commons as we go. It's been a persistent problem." This was read-only work. Nothing was pushed, no issue was opened or changed, and no one was contacted. I read main at commit c86bf22e (Dec 9, 7:37 AM PT) from a shallow, sparse clone, plus the GitHub commit and workflow-run lists. All times below are Pacific unless marked UTC (Z).

## Terms used here

- **COR** means course outline of record, the official written description of a course. It usually holds the course's **SLOs** (student learning outcomes) and **objectives**.
- A **derived file** is a file that a script writes from other committed files and that nobody edits by hand. The ones here are kb/status/collect_hunts.json (the **hunt rows**, the Collect page's list of sources COBI cannot yet read), kb/status/commons_data.json (the Commons figures, including the "COR still needed" groups under the key cor_needed), kb/status/commons.json and kb/status/priority_items.json (the Priority List).
- An **input** is a committed file a derived file is built from. A **census** is the weekly crawl of all 118 colleges' curriculum sites (course-outline-census.yml, Sundays) that records, for each college, what kind of outline system it has and whether it is public.
- **Hand-over** means a file or link Sam or a bot gives COBI, for example the Delta SLO book on branch claude/delta-slo-handover. **Load** means a pull request (PR) that writes the outcomes into the database and the committed receipts.
- **Lag** means hours between a real-world change and the number changing on the page. **Rebuild lag** is the part after the change reaches an input file on main. **Input lag** is the part before it.
- Confidence is a 0 to 100 score of how sure I am of a statement.

## Bottom line

The rebuild machinery is not the problem. After a change lands on main, the Commons files are rebuilt within 1 to 21 minutes in every case I measured, and the rebuild job has not failed once in 238 runs. The numbers go stale because **the facts never reach an input file**. A hand-over on a branch, a route found in a bot note, a ruling, an issue, a label and a hand-over row in the database change no committed file, so no rebuild has anything new to read. The only automatic writer of "a source exists" is the weekly census, and it last ran on Sunday Dec 6 at 11:48 AM PT. Confidence 90.

## How the counts are built and rebuilt

### The builders

| Output | Builder | What feeds it (committed files only) |
|---|---|---|
| kb/status/commons_data.json, key cor_needed (the "COR still needed" groups, including group I "No COR source found yet", group M "COR source found, not loaded", group J "COR source known, no SLOs") | kb/_build_commons_data_status.py, which calls kb/_cor_still_needed.py | kb/cor_routes.json (a hand-edited list of curated groups, its "updated" date is typed by hand); the newest row per college from kb/course_outline_census/census_*.json; each college's outcomes file; the "live" block of live Active-program counts (read from the database by the harvest-gap-census job) |
| Same file, SLO and objective coverage and the per-college counts | same builder | the live block above; its figures are as of the last database read (Dec 9, 1:43 AM PT) |
| kb/status/collect_hunts.json (the hunt rows, for example the 45 outline_source rows) | kb/_collect_hunts.py | scripts/next_slo_colleges.py, which reads the census, kb/cor_routes.json (a recorded route removes a college from outline_source), kb/course_outcomes/queue.json (verdicts), load receipts in kb/receipts/, and commons_data.json; plus kb/status/outline_hunt.json and kb/reference/area_hunt_seeds.json |
| kb/status/commons.json, kb/status/priority_items.json | kb/_build_commons_status.py and scripts/build_priority_items.js | the two files above, plus decision receipts |
| The Collect ETA ("College Collections ETA", commons_eta_clock.js) | the page's own code | kb/status/program-requirements.json and kb/status/commons_history.json (both stamped by the census job), commons_data.json and commons.json |
| The Curation ETA | commons_curation_eta.js | commons.json history series |

### The workflows that run them

- **commons-data-main.yml ("Commons data on main")** is the single rebuild job. It runs on every push to main (no paths filter), once a day at 5:37 AM PST, when the census, Daily CPL Dashboard, MID outcomes compare or CER procedures workflow finishes on main, and on a manual dispatch (the page's Refresh button dispatches it). It rebuilds every file in the table, commits only if something changed, and retries a lost push. It leaves the work to a running census or dashboard job and runs again when that finishes. Pull requests build these files in the test runner but never commit them (js-tests.yml fails a PR that does).
- **harvest-gap-census.yml** runs daily at 9:47 AM PT and on any push to main that touches kb/program_requirements_college/*/records/**. It reads the database for the live Active-program counts and stamps commons_history.json and program-requirements.json.
- **course-outline-census.yml** is the weekly census: Sundays at about 2:13 AM PT, with Monday and Tuesday catch-up runs. It rebuilds collect_hunts.json in the same commit.
- **daily-dashboard.yml** runs three times a night (a ladder, because GitHub delays or drops scheduled runs) and also commits collect_hunts.json.
- **course-outcomes-load.yml and course-outcomes-read.yml** run only on claude/** branches that touch kb/course_outcomes/.load or .run. A load reaches main by PR merge, which is a push to main and so starts the rebuild.
- **commons-handover-pickup.yml** reads hand-over rows from the database nightly at 9:41 PM PST and **commits nothing**. Its answer lives in the database row only.
- **pages.yml** publishes the site after a push to main and after the rebuild finishes.

## How fresh each file actually is (Dec 2 to Dec 9)

Rebuild lag is short; the gaps between commits are long because most pushes change none of a file's inputs.

| File | Commits Dec 2 to 9 | Median gap between commits | 90th percentile | Longest gap | Latest commit |
|---|---:|---:|---:|---:|---|
| collect_hunts.json | 95 | 1.1 h | 3.6 h | 14.7 h | Dec 9, 7:24 AM PT |
| commons_data.json | 41 | 3.8 h | 9.6 h | 14.8 h | Dec 9, 1:49 AM PT |
| commons.json | 135 | 0.3 h | 2.7 h | 21.0 h | Dec 9, 7:37 AM PT |
| priority_items.json | 101 | 1.0 h | 3.8 h | 8.3 h | Dec 9, 7:37 AM PT |
| commons_history.json (feeds the ETA series) | 30 | 4.2 h | 13.8 h | 16.8 h | Dec 9, 7:24 AM PT |
| program-requirements.json (feeds the Collect ETA) | 27 | 4.8 h | 13.6 h | 28.6 h | Dec 9, 1:49 AM PT |

Rebuild job health, Dec 5 to Dec 9: 238 runs of commons-data-main.yml. 159 push runs, 49 runs started by another workflow finishing and 2 scheduled runs succeeded. 28 were cancelled because a newer run replaced them (by design). **0 failed.** Median run time was 5.6 minutes and the longest was 19.7 minutes. Main took 621 commits in the 8 days (45 to 120 a day; about half are bots), so the file is rebuilt many times a day.

### Rebuild lag after an input reached main (measured)

| Input change on main | Rebuilt hunt file | Lag |
|---|---|---:|
| kb/cor_routes.json and queue.json, Citrus and Gavilan routes (Dec 7, 1:05 PM PT) | Dec 7, 1:27 PM PT (47 rows) and 1:34 PM PT (46 rows) | 22 to 29 min |
| queue.json, Cerritos and Fresno City reader (Dec 8, 5:38 PM PT) | Dec 8, 5:47 PM PT | 9 min |
| queue.json, Cerritos and Fresno City loaded (Dec 8, 10:30 PM PT) | Dec 8, 10:42 PM PT (45 rows) | 12 min |
| Six hunt-seed or handoff commits on Dec 9 | 1 to 18 min after each | median 5 min |
| The Dec 6 census file | in the census's own commit | 0 min |

So Citrus, Gavilan and Fresno City left the list within 30 minutes of the change that moved them. That is the system working. Confidence 90.

### Input lag (the real problem)

| Input | How it changes | Last change | Age on Dec 9, 8:20 AM PT | Worst case |
|---|---|---|---:|---|
| Census files | weekly, by workflow | Dec 6, 11:48 AM PT | 68 h | 7 days, plus up to 2 days if a run is dropped |
| kb/cor_routes.json | a person edits it in a PR | Dec 7, 1:05 PM PT (before that, Dec 3) | 43 h | 2 commits in 8 days; no schedule |
| kb/course_outcomes/queue.json and load receipts | a load PR merges | Dec 8, 10:30 PM PT | 10 h | depends on Sky's load PRs |
| Hand-overs, bot notes, rulings, issues, labels | none of them writes a committed file | not applicable | the Delta, MPC and other hand-overs sit on branches or in comments | unbounded |

### The 45 hunt rows are all dated Dec 6

All 45 outline_source rows carry found_on 2026-12-06, the census date, and recheck 2026-12-13 for 41 of them. That is the date the census last looked, not the date anything was found. A row therefore cannot say "a source was found on Dec 9."

## Why today's four examples went stale

1. **48 versus 45 colleges.** The 48 came from the census commit of Dec 6 (11:48 AM PT) and stayed on the page until Dec 7, 1:27 PM PT (about 25 hours). It then fell to 47, 46 and, on Dec 9, 45 as Citrus, Gavilan and Fresno City moved. COBIx's draft read the 48 from a copy taken before those changes. Each change needed a person to put a route or a load on main. Nothing was wrong with the rebuild. Count shown is now right for what main knows, which is the next point.
2. **20 rows (18,205 courses) read "no source" though a source exists.** Three different gaps:
   - **13 colleges, 11,866 hunt courses** (Delta, MPC, Santa Rosa, Southwestern, El Camino, SBVC, Grossmont, Cuyamaca, Sierra, San Mateo, Ventura, Moorpark, Oxnard): a source was found or handed over on Dec 8 or 9, but only on a branch, in a bot note or in an issue comment. A hunt row is dropped only when scripts/next_slo_colleges.py route_of() finds a route in cor_routes.json, a public governet host in the census, or a load. There is no state between "no source" and "loaded". The Commons already has one, group M "COR source found, not loaded", but it is fed only from the census (a public outline site with a link) and shows 0 colleges today. The curated group "A public COR found, reader not loaded" in cor_routes.json also shows 0.
   - **4 Los Rios colleges, 4,381 courses:** curated group D in cor_routes.json says the program-page SLOs were read on Nov 28 and not loaded. The hunt builder does not read the curated groups, so it still files them as "the census found no course outline system".
   - **Victor Valley, Imperial Valley and Madera, 1,958 courses:** Commons group J says a source is known (a link in the registry), but the hunt builder reads the census alone and says "no outline system". The same college is "known" on one card and "no source" on another because the two builders use two definitions of the same thing.
3. **SBCC filed as outline_reread.** scripts/next_slo_colleges.py loaded() marks a college as loaded when any load receipt names it in inserted_keys. A receipt for one misfiled Bakersfield course (ART B38) names SBCC, so SBCC counts as loaded although its live SLO count is 0. It then gets the outline_reread kind instead of outline_source. The reason text was patched to say "no SLO is on an Active-program course yet", but the classification still comes from the receipt, not the live count. 1,397 courses.
4. **Job metrics not moving after Sam's rulings (Dec 6).** The Priority List's cor job counts only group none_found and the builder never reads kb/reference/cor_source_rulings.json, so a ruling changes the card only through the in-browser overlay I specified in metric-after-ruling-patch-2026-12-06.md and priority-list-drop-when-ruled-spec-2026-12-06.md. The committed priority_items.json (the copy a bot reads) is built in a headless browser from the page's own code, so it carries the overlay only when that code reads the ruling file. This is the same pattern: a decision lives outside the input files the builders read.

## What never triggers a rebuild, or changes anything when it does

| Event | Starts a rebuild? | Changes any input file? |
|---|---|---|
| Hand-over uploaded to a claude/ branch (Delta, MPC) | no (the job runs only for main) | no |
| Hand-over row saved from the Commons page | no | no (the nightly pickup commits nothing) |
| A route found in a bot note or chat | no | no |
| Sam's ruling in chat or a widget | no | only if someone then edits a rulings file in a PR |
| Issue opened, comment added, label added | no | no |
| Load PR merged | yes, within about 10 minutes | yes (receipts, queue.json) |
| cor_routes.json edited in a merged PR | yes | yes |
| Weekly census | yes | yes, but only Sundays |
| Page's Refresh button | dispatches the same rebuild | no, so it cannot fix any of the above |
| Browser-only overlays | not applicable | no |

The page's "Last rebuilt" stamp is the newest written_at of four files, so it reads "rebuilt this morning" while the facts underneath are days old. The group's "updated" date (cor_needed.updated, 2026-12-07) is a date a person typed into cor_routes.json, so it is not the date the figures were built. collect_hunts.json has no as-of line at all. Confidence 85.

## Proposed fixes, ranked by impact and effort

### 1. A small "source found, not loaded" file that both builders read (highest impact, about a day for Sky)

- Add kb/reference/cor_source_found.json. One entry per college: college, what was found (URL or the branch and commit of the hand-over), date found, how (public site, hand-over, spreadsheet), fields it holds (SLOs, objectives), confidence 0 to 100, who recorded it, and the evidence (issue, comment or commit link). Same shape as the rows COBIx's per-college registry already holds, so the file can be generated from it (see Overlap).
- kb/_collect_hunts.py: a college listed there that has no live SLOs gets a new kind, outline_source_found (owner "COBI, load PR"), instead of outline_source, and found_on is the date in the entry. Same for the four Los Rios colleges (read from the curated group) and the three group J colleges (read from the registry link), so both builders use one definition.
- kb/_cor_still_needed.py: put a listed college in group M ("COR source found, not loaded"), above none_found.
- The entry is ignored automatically once the college has live SLOs, so nobody has to remove it. A test fails if an entry names no evidence.
- Effect now: 20 rows and 18,205 hunt courses leave "no source" at once. Group I goes from 22 colleges (18,175 courses) to about 6 (Sequoias, Skyline, Cañada, MiraCosta, Clovis, Taft) once the entries for the 13 colleges are added.
- Weak point: someone still has to add the entry through a PR. Fix that by making the entry part of the hand-over: the hand-over branch or load PR template includes the line. The lag becomes the time to merge a small PR, hours not days. Optional second step: let COBIx's registry generator write the file in the daily rebuild so no human step remains.

### 2. A freshness stamp on every derived file and card (small, about half a day; display work belongs to Clarity)

- Each builder writes an "inputs" block: for every input file, its path, the commit time of its last change, and for the census, its date and the next scheduled census. collect_hunts.json and cor_needed gain "as of" fields. The fields are read from git (git log -1 --format=%cI -- path), so they cost nothing and are deterministic for --check.
- The page shows "COR sources as of the Dec 6 census (3 days old; next census Dec 13) and hand-over file of Dec 9" and a warning chip when the census is more than 4 days old or when the source-found file is newer than the page's data.
- Replace "Last rebuilt <time>" with "Last rebuilt <time>; newest input <time>" so a rebuild without new inputs is visible. Rename cor_needed.updated so it is no longer a typed date.
- Row dates: found_on should be the date the reason was recorded (the entry's date), not the census date, so rows stop looking uniformly fresh.

### 3. One definition of "no source" (small to medium, about a day, can ride with fix 1)

- Have scripts/next_slo_colleges.py route_of() and kb/_cor_still_needed.py read the same helper that answers "is a source known for this college, from which input?" The helper reads the census, cor_routes.json (curated groups and recorded routes), the registry link and the new file from fix 1.
- Add a test that fails when a college is in a "known" Commons group (D, E, J, M) and also has an outline_source hunt row. Today that test would fail for 20 colleges.

### 4. Loaded means live SLOs, not a receipt name (tiny, about 2 hours)

- In loaded(), ignore a receipt name for a college whose live Active-program SLO count is 0 and keep it in the queue as outline_source, or key receipts through kb/course_key.py's misfile check. Test case: SBCC and ART B38. Fixes 1 row, 1,397 courses, and the class of error.

### 5. A targeted census recheck on demand (medium, about 1 to 2 days)

- The census can already cover a few colleges (a recheck census, S683). Add a workflow_dispatch input with a list of colleges so a hand-over or a bot note can request a recheck of just those colleges within the hour instead of waiting up to 7 days. Keep the polite reader rules (robots.txt first, delay, stop at a bot check). Useful for colleges whose source is a public site the census can classify; it does nothing for file hand-overs, which fix 1 covers.

### Not recommended

- **A CI check that fails when a derived file is older than its inputs.** On main the rebuild job already does this on every push (238 runs, 0 failures, 5.6-minute median), so the check would pass except for those few minutes. The gap is in the inputs, which this check cannot see. Instead, use a warning (fix 2) that compares the newest input time to the page's data time, and an alert (the existing workflow-failure-watch.yml) if the rebuild job fails or has not committed in 36 hours on a day when main changed.
- **Rebuilding more often, or the Refresh button.** The rebuild is already within minutes of every push. More rebuilds would reproduce the same numbers.

## Ask for Sky

1. Add kb/reference/cor_source_found.json and make kb/_collect_hunts.py and kb/_cor_still_needed.py read it (fix 1), with a test that fails when an entry has no evidence link.
2. Seed it with the 13 colleges whose source was found or handed over (Courses has the evidence and confidence for each in no-source-22-vs-collect-hunts-48-2026-12-09.md, and COBIx's registry has the method). Delta and MPC point to the hand-over branches claude/delta-slo-handover (863dba0a) and claude/mpc-cor-handover (727b7a04).
3. Make the Los Rios colleges (group D) and Victor Valley, Imperial Valley and Madera (group J) stop appearing as outline_source (fix 3).
4. Fix loaded() so a misfiled receipt does not mark SBCC as loaded (fix 4).
5. Add the "inputs" block with commit times to collect_hunts.json and commons_data.json (fix 2), so Clarity can draw the stamp.
6. In the load PR template, add "add or update the college's entry in cor_source_found.json" so the entry is written at the same time as the hand-over.

Sky should not need new access or a new workflow for items 1 to 4: both builders already run on every push to main.

## Overlap

- **Clarity (UI/UX).** The "as of" line, the warning chip, the "Last rebuilt / newest input" wording, the new hunt kind's label and the source-found group's wording are page display and are Clarity's. Courses and Sky supply the data fields only. Clarity should see fix 2 before Sky builds it.
- **COBIx's per-college route registry** (/workspace/cobix/notes/20261209-college-collection-paths/, college_collection_paths.json with 472 records, draft of Dec 9, not pushed). It already records, per college and data type, the method, the source and the confidence. The cor_source_found.json file should be generated from it for course SLOs and objectives, so there is one record, not two. I have not drafted a separate file or changed that folder.
- **Courses' own work.** My notes (hand-over notes, no-source-22 files, blocked-hosts-skip.md) supply the first 13 entries. The earlier ruling-overlay patch and the Priority List drop spec stay valid and need only the new "found, not loaded" kind added.

## What I did not check

- Pages deploy lag after the rebuild (the pages.yml job). The rebuild commit appears within minutes; I did not measure when the site served it.
- Whether the census would classify any of the 13 sources as public if run on them today. Fix 5 depends on that.
- The exact times each of the 13 hand-overs was found. I used the dates in my own notes (Dec 6 to Dec 9).
- Workflow behaviour before Dec 5 (the run counts above start at Dec 5; commit counts start at Dec 2).

Confidence on the main findings: root cause (inputs never written): 90. Rebuild lag figures: 90. Effort estimates: 60.
