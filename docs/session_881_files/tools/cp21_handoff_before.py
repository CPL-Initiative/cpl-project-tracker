# The closing handoff's text. Used by cp21.py: text(A, pr, n_) returns everything from the title to the last standing section.
def text(A, pr, n_):
    L = 'reference/lanes/'
    return f"""# Session 881 handoff (from Sky 880, 2026-12-30 UTC)

Spend: not available; 2026-12-27T12:54Z to 2026-12-30T{A['hh']}Z.

You are Sky 881. **Sky 880 has closed** (about {A['pt']} PT, December 30). This is its twenty-first checkpoint and the closing one. In its last stretch two of its own fixes needed a second fix, and Rule 9a closes a session on two: Sierra's nursing assistant answer ({pr(5866)}, then {pr(5867)}) and the card of a printed common course number ({pr(5861)}, then {pr(5870)}). Its own checks found both, and nothing was harmed. Nothing of Sky 880's still runs. What it left open comes first below, under *In flight*.

**Read in order:** this file · [the missing courses plan](plans/missing_courses_plan.md) · [`program-requirements-harvest`]({L}program-requirements-harvest.md) and [the missing pieces plan](plans/missing_pieces_run_plan.md) · [`sierra-false-absences`]({L}sierra-false-absences.md) · [`my-college-action-page`]({L}my-college-action-page.md) (CPL Pathways) · [`common-subjects-reference`]({L}common-subjects-reference.md) (the moves, titles and M-ID cards) · [`eacr-exhibit-cr-adoption`]({L}eacr-exhibit-cr-adoption.md) (the Exhibits tab) · the December 27 to 29 rows of [`sam_rulings`](reference/sam_rulings.md), which hold every word Sam typed to Sky 880 · COBIx's newest comments on the open pull requests and [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole, and make a small work copy (`--no-checkout`, then sparse).
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. COBIx reads a draft too, and a head it clears merges as it stands. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Collection comes first (`r-collection-first-sam-2026-11-20`), ranked by the M-ID cards it unblocks (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **State at the close:** ({A['pt']} PT) Open: {', '.join(pr(n) for n in A['open']) or 'none'}. **Merge order:** {A['order']}
5. **The display step** writes only what changed. Start it after a merge that lands records or changes the page file, one heavy job at a time, never in minutes 08 to 20 of a night hour: `gh api -X POST repos/cpl-initiative/cpl-project-tracker/actions/workflows/program-requirements-college.yml/dispatches -f ref=main -f "inputs[step]=display" -f "inputs[extract]=0"`. A good log ends *written N of N*, errors 0, not confirmed 0. It refuses when the page file is a build behind, as after each nightly site build: rebuild `cpl_pathways_roep_data.js` with `python3 kb/_build_roep_display.py` in a small pull request.
6. **Sierra's service** runs from `main` with {pr(5867)}, deployed 6:40 AM PT, December 30. Sam gave Sky 880 the deploy command for that session only, so the next deploy asks Sam again. The database runs on Supabase's Micro size.

## In flight, in this order
{A['flight']}
**Briefs, lists and small tools for all of them** stand on the branch `claude/s881-notes`, in `docs/session_881_files/` (the tools in `tools/`; they expect a scratch folder `$S`, so read one before running it). The running notes of the whole session are `docs/session_881_handoff.md` on that same branch.

## What shipped since the last save (3:52 AM PT, December 30)
- **21 more catalog records, live with their credit,** and two of Las Positas's lists mended (round 21, {pr(5858)}). Read live at 6:48 AM PT: {n_(A['records'])} records; {n_(A['held'])} of 20,282 active programs hold one and {n_(A['without'])} do not. {n_(A['passing'])} pass every check at 118 colleges, {n_(A['gaps'])} more carry named gaps.
- **A printed common course number finds its card at every college** ({pr(5861)}): 3,319 more *Adopt* chips on 1,729 program pages at 100 colleges, 55 of them their first. No page lost one and no credit figure moved. Written 1,802 of 1,802 and read live at San Diego Mesa's 05304.
- **Sierra.** Her program search reads up to 1,000 rows, so *How many colleges have a paramedic program?* answers 33, where it said *at least 29* ({pr(5860)}). Asked about a nursing assistant's credit toward an LVN program in Orange County, she now names the approval that stands on record, Chaffey's NURVN 414 for *Acute Care Nursing Assistant* ({pr(5867)}). Both answers were read whole on the live site. {A['smoke']}
- **The missing courses, step 1 of 3:** a plan COBIx cleared ({pr(5856)}), one reader for the course list ({pr(5862)}), and ENGL C1000E as a common course of its own ({pr(5863)}, {pr(5865)}).
- **The rate limit check** measures a fault as five fresh tries let through, in two rounds ({pr(5864)}).

## Next, in order
1. **The 277 groups, on Sam's yes to (2)** ([`common-subjects-reference`]({L}common-subjects-reference.md), *Cards that hold two courses*). `kb/_two_course_moves.py` makes the plan for exactly the numbers under `ok` in the saved list, then its pull request with the undo (COBIx reviews it), the write, a site build, a live compare, the program pages and SkyView's map again. The list of 1,926 groups goes to `main` with that pull request.
2. **A request that carries its evidence, on Sam's yes to (1)** (`claude/request-evidence-s880`, pushed, no pull request; [`my-college-action-page`]({L}my-college-action-page.md)): each skill of the certification beside the outline's own words, a bar and a reason for each, one score for the whole. First the pull request, then about 60 pairs scored and read by hand with the right and wrong counts, then the 10,877 strong pairs (about $3). A request sends the college nothing today; three ways to change that are in the lane.
3. **Adult ed and noncredit credentials on the pathways' Credentials table, on Sam's yes to (1)** (`claude/pathways-adult-ed-noncredit-s880`, pushed, no pull request; [`nc-learning-partners`]({L}nc-learning-partners.md), *Next*). Built, and Sam has the pictures. Bring it onto today's `main`, give it the words pass, run every test, open the pull request. Item 2 takes the same words pass.
4. **COBI's old front page leaves** in a pull request of its own, not before January 4, 2027 ([plan](plans/cobi_front_end_live_build.md)).
5. **Records that cite a namesake's page.** 123 records share a page with a program of the same award whose exact title is the page's heading (`records_on_a_namesakes_page_20261230.txt` in the session files). Most are an older transfer degree on its *2.0* page; others need a look (Bakersfield 40359; Cerritos 09907, 42020; Taft 02099, whose own page is already read). This is the third wrong-page round.
6. **Outcomes that catalogs print and our records lack.** 922 active programs hold a course list and no outcomes. The rounds named catalogs that print them, by college, in the lane and the running notes.
7. **The rest of the two-course list,** thirty at a time for Sam, each read by hand first: about 1,544 groups after the 277. Of the 14 that wait, six hold a course a person placed, and that save stands. **Ready to ask after the open question: 18 course titles that no longer say what their courses teach** (`titles_after_moves_20261229.json` in the session files); nothing changes before a yes.
8. **Course outcomes.** Gaps left: Mt. San Antonio 293, San Diego City about 282 (its outlines print none), Fresno City 237, Santa Ana 218, Cerritos 194, El Camino 156. The statewide templates of 58 common course numbers (`kb/reference/ccn_courses.json`, key `template`) are an untried source.
9. **A sister college's outcomes in two more places** ([`my-college-action-page`]({L}my-college-action-page.md)): the College Courses list and Program Requirements, each a small pull request. Rebuild `kb/sister_outcomes.json` after the newest loads (`python3 kb/_sister_outcomes.py --sql`, then `--build`).
10. **1,821 courses that catalogs print and no list of ours holds** (4,592 places): a later step of the missing courses plan.
11. **Exhibits** ([`eacr-exhibit-cr-adoption`]({L}eacr-exhibit-cr-adoption.md)): the same drop-downs for the other College Collections lists; twelve spellings that lead to two credentials, a person picks; a value saved under a title's old spelling still has to reach its new one (12 titles; `resolve()` in `map_links.js`).
12. **Courses for a person to decide, one by one** ([`common-subjects-reference`]({L}common-subjects-reference.md), *NEXT, for a person*), with ARCH M1005, which has the title of DRAF M10LR, and two adapted courses among KINE M1213's 28.
13. **CPL Pathways: dark and the signed-in views,** then the walk's own pull request, its link moved to `/programs`; one live look at a CVC chip at rest, which this container cannot reach ([Cerritos College's Community Health Worker](https://cpl-initiative.github.io/cpl-project-tracker/#cpl-pathways/college/Cerritos%20College/record/41982), course HED 110); a live look at the words a silent database gets ({pr(5823)}).
14. **The slides:** the drawing on the life of an M-ID stops at about 60 dots; one shared example in `a11y.config.js`; *Planned* as the only status word on the doors, partners and schema slides.
15. **Seen on the way:** 49 active programs hold a record with no course; West Valley 35588's link breaks; San Francisco TRST 3533, *Civics*, stands in ESOL M9168; Los Medanos prints POLS and PSYC where the state writes POLSC and PSYCH, so nine records read short; COBIx's small ideas on #5854, #5855, #5858 and #5867, each marked not blocking; SkyView's own sign-in line still waits for the words pass.

## Waiting on Sam
- **37 course subjects, asked at 8:50 PM PT, December 29:** *Should I save the 37 course subjects you approved in your other chat?* COBIx passed them on ([its comment](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358#issuecomment-8205860948)). {pr(5837)}, a draft, holds the add-only file, its undo, its receipt and a test. **Nothing is written before Sam's own yes in a session.** Then a fresh live read of the 37 (expect 0 rows), ready, COBIx, the `.apply`, the live read on the receipt, one line to Sam.
- **A fresh course list from MAP, asked at 3:11 AM PT, December 30:** *Can you or someone on the MAP team export a fresh course list from MAP?* It takes the 12 columns of `kb/reference/coci_course_list.xlsx`. Nothing waits on it: the plan uses the state's July file.
- **One question in two parts,** asked December 28 with pictures and a page of the 277 groups, and again December 29: *Should I put the new pages live on CPL Pathways and spend about $3 on the scoring (1), and move the 277 groups of courses (2)?* Sam said *no rush*; do not press.
- **Settled, never asked again:** the written name stays COBI until Sam says otherwise; the 17 ASE certification names stay as kept on November 11; the passwords stay as they are (*"No, leave the pws for now"*).
- **Later, one at a time:** old run logs of the page reader; Laney's *Executive Vice President, Office of Instruction*; an *Introduction to* title for ITIS M1050; may Monterey Peninsula's catalog leave our list of blocked hosts; may pay show beyond the ironworkers' pathway; the West Valley catalog PDF a person sent on December 1; a teammate's spot-check of the adult ed matches.
- **To tell Sam, one line each when it is true:** #5869's gain once it shows; ENGL C1000E's card; the records whose low score is mended (#5868); each catalog round; program outcomes, round 6. Madera, San Jose City and Las Positas print their own CPL standing beside each course.
- **On hold until Sam says go:** the 83 retirements and the re-mint of the 130.

## Carried over, untouched
Two Library pages that did not pass the check of December 28 (My CPL Story: *Previous story* and *Next story* measure 1 by 1 pixel; the Innovation Showcase: its event line and QR code hide at 768 pixels and under, so a change to it could unlist it) · the funding page's Priority 2 view in Light and Dark, from a browser that reaches the database ([`implementation-funding`]({L}implementation-funding.md); its Scenario 4 names December 31 as the confirmation date) · the deck's two figures to square · 47 training modules known only by a number · six titles that lose *(Industry Certification)*: read `sam-another-look-six-2026-12-22` first · the unique outcome lists, plan first · the fold list's nightly refresh · a guard on Undo · 22 lane files to sweep · the stopped display run's long record, to the private bucket with `receipt-slim.yml`. Each as it stood: [`session_880_handoff`](session_880_handoff.md). **Closed without a card:** the 1,345 courses on codes with no title stay held (`r-d2-hold-shell-title-courses-sam-2026-12-16`). The Library's own list: [`library`]({L}library.md). Lanes that wait: `common-cr-reference`, `org-phrase-scope-auth`, `cer-procedures`, `sierra-false-absences`, `map-users-student-contact`.

## What worked, what to keep safe
- **Count what a change takes as well as what it gives.** The 507 courses gave 110 programs a chip on the first count and would have taken one from 148. Build every page with and without the change, and compare each one ([note](kb-notes/methodology-count-what-a-change-takes-as-well-as-what-it-gives.md)).
- **A fact in Sierra's instructions has one place, with its sentence beside the question.** A line placed last was passed over, two live answers of two, while another block also spoke of precedents. Ask the live site and read the whole answer.
- **A pull request can show no failing check because no test ran.** GitHub dropped the events of one that was opened and labeled in the same second. Look for `test` by name; start it with `js-tests.yml` on the branch.
- **A rehearsed build writes into the tree** (`kb/coci_duplicate_control_numbers.json`). Look at `git status` before `git add`.
- **A count against a list names the list,** and two exports of one system carry two dates ([note](kb-notes/methodology-ask-whether-the-list-can-contain-what-you-are-counting.md)).
- **Count live before telling a number a helper gives,** and find the record before saying who approved something.
- **A paged read that asks for an exact count pays that count on every page** ([note](kb-notes/methodology-a-paged-read-pays-its-count-on-every-page.md)). A refresh writes only what changed.
- **Many small runs starve a longer one.** Run loads in one stretch, then one recount.
- **A site update stuck in GitHub's checkout holds every later one.** Read the run's step before asking anyone to refresh; cancel it on a person's word.
- **Before rulings or loads reach a build, rehearse that build in a scratch copy** and run the tests that read it.
- **A push can be refused in silence.** Compare `git rev-parse HEAD` with `git ls-remote` after every push.
- **A check says what it could not measure.** Run the accessibility check in parts: it outlasts one run's time limit.
- **A refusal, a robots.txt rule or a sign-in is never routed around,** and a permission check's denial is recorded, not worked past.

## Let go at the close
{A['letgo']}
"""
