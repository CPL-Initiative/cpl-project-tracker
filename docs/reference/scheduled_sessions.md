---
title: Scheduled sessions — what a session started by Sam's routine does
date: 2026-10-04
updated: 2026-11-21
tags: [reference, scheduled-sessions, checkpoint, governance-team-enablement]
---

# Scheduled sessions

**What it is.** Sam keeps the queue moving without pasting each opening line: a
routine he created in his claude.ai Routines list starts a fresh session on a
schedule. Each firing reads the latest handoff and works the queue. A firing that holds the number checkpoints and
writes the next handoff, which the next firing reads. A night run while a session holds the number runs as `S<N>n`,
appends `## Night run (S<N>n), <date>` to the newest handoff, claims no moniker and writes no
`docs/session_<N+1>_handoff.md`. When the newest handoff is over 50,000 bytes, the night run writes
`docs/session_<N>n_<YYYY-MM-DD>.md` and puts one pointer line in the handoff; it never appends past 60,000 bytes
(COBIx, issue #4310, 2026-12-07). A session reads the handoff's first 150 lines and the newest night section at start; while the holder is live, the firing ends in one line (*At the start*).
**Night-section PRs (COBIx, issue #3055 items 4 and 18, 2026-12-18):** checkpoint and night-section PRs were 13 of 49 merges in 24 hours (27%), and S836n opened seven standalone night-section PRs, two for the 11:12Z firing (#5068, #5069). A night run folds its night-section update into its real PRs, or batches it into at most one night-section PR per night run, and never opens two for the same firing.
**No session starts another session.** The schedule is Sam's; to stop the run he
pauses the routine.

**Overnight, hourly (Sam, 2026-12-02, 6:48 AM PT, relayed by COBIx).** The routine fires hourly from 10:12 PM to
6:12 AM Pacific (`CRON_TZ=America/Los_Angeles 12 22,23,0,1,2,3,4,5,6 * * *`) on Fable 5.2 at medium effort. It
replaces the once-nightly schedule of 2026-11-28 and restores the hourly ladder Sam first set on 2026-10-14 (S393:
"set it"). Sam updated the routine's prompt and setup script himself; the prompt's committed copy is
[`docs/routines/cpl_queue_prompt.md`](../routines/cpl_queue_prompt.md), and the setup script is in
[`ROUTINE_SETUP_GUIDE.md`](../../ROUTINE_SETUP_GUIDE.md). A firing that finds a queue session still working ends in
one line (*At the start*, step 1), so the sessions run one after another with at most an hour between them. Once a day, a session that signed off at midnight left the queue
idle until morning (S388, 2026-10-14). Sam edits the schedule himself: the
platform refuses an agent's edit to a routine made in the Routines form
(`https://claude.ai/code/routines/trig_01L8K64ZKYb5eALdT4HW6NAV`). A session Sam
opened by hand that is still working at a firing makes that firing stand down;
the next hour's firing tries again.

**Sam's terms (2026-10-04, S329, his words):** *"be more aggressive and go with
your recommendations more often--I'm guessing that about 80% of the time I go
with your recommendation--and very rarely would your recommendations have led to
a grave error. 2. Go for up to 6 sessions, which is less than I run on a regular
day. 3. Decide on the fly the effort to set and feel free to add Fable as an
advisor when needed."* He chose to create the schedule himself after the
session's permission check held a session-started relay twice (S329: "Create
Unsafe Agents").

**Tail mode (Sam, 2026-12-13, relayed in session; [source](../rulings_sources/2026-12-13-collect-replan.md)).** It is
newer than the routine prompt of 2026-12-02 and wins where they differ, until Sam pastes the revised prompt
([`cpl_queue_prompt`](../routines/cpl_queue_prompt.md), *Proposed revision*).
- **A paid program read fires on an event, never on the clock.** `python3 scripts/programs_ready_to_read.py` reads
  `kb/status/harvest_gap_census.json` and prints the programs ready to read (the census's `paid_read` lever: a page a
  capture already found that no extraction has read). At 25 or more, the firing reads them, by college, under the $40
  limit. The other event is a hunt row that frees a batch: a merged reader fix that names its programs, a current
  catalog link, a pin, a reply. Below 25 and with no freed batch, no capture and no paid read is sent, and the night
  section says so in one line with the count.
  **A preview's list is not the count (S862n, 2026-12-22).** A capture preview compares with the page reads filed in
  the college's `sources.json`, so it lists a program whose record was filed by hand and is already live (College of
  San Mateo 41970, 42023 and 42137, live since Dec 16 from the staged batch). Before a paid read of a listed program,
  read its live row; the census's count decides the read.
- **Free rotation captures run twice a week,** on the first firing of Monday and Thursday (Pacific), five colleges
  each, oldest capture first; no other firing sends one. A capture that lists a program whose page was not found
  before adds it to the next census, which is the event above.
- **No keep-better reread.** `step=reread` is not dispatched, and `kb/_program_reread_keep_better.py` runs only to
  sort a read of new programs (it holds an empty read for a person). A row already live stays as it is; a wrong live
  row is a hunt row.
- **The outline lane runs first** (step 11): Sam's Dec 10 reader hold is lifted for it, since a read costs runner
  minutes only. Sierra and College of San Mateo first, then the `outline_source` hunt rows.
- **No outreach to a college without Sam's explicit OK.**

**Pick the mode at the start (Sam, 2026-12-02, 6:37 AM PT, relayed by COBIx).** The run counts the work due when it
starts: the programs due for a read or reread, the found pages to read, the title-and-award lookup candidates, the
outline hosts and pages due, and the open hunt rows the night can work. It runs in [conductor mode](conductor_mode.md)
only when the queue is full, and as one session with no worker agents otherwise. The handoff (or the night section)
names the mode, the counts and why in one line. Either way the run keeps collaborating with COBIx (Sam, 2026-11-15:
*"i still want opus to collaborate with cobix"*): the PR review loop in [`cobix_pr_loop`](cobix_pr_loop.md), reading
COBIx's threads and every PR comment to the last page at the start and before each merge, verifying each finding and
answering on the thread. COBIx's nightly brief is the latest comment on issue #3358: a firing reads it first. The $40
limits stay (*Extraction cost* below).

**The cutoff, proposed for Sam (S763, 2026-12-02).** Conductor mode when at least two lanes each have 25 or more
programs due, or one outline host has 400 or more pages due; one session otherwise. This is COBIx's provisional
cutoff, and the last three nights support it. On 2026-11-30 (S757 night) six lanes over 17 colleges collected 101 new
records and 39 rereads for $8.72, about 17 records a lane. On 2026-12-01 (S759) four workers over 17 colleges collected
127 new programs (131 rows, 16 replaced by reread) for about $7.60, about 32 a worker. On 2026-12-02 (S763 night) the
run landed seven colleges' reads in one PR (#4071). A lane moves about 25 programs a night, so a lane with fewer due
fills less than one worker's night; 400 pages is one outline read slice (about 40 minutes, step 11). None of the three
handoffs recorded the work due at the start, so the cutoff stays a proposal until Sam rules, and the next three
handoffs that record the counts test it.

**Single-session nights run steps 6 to 10 after collection.** When the run is one session and collection is done, it
takes the waiting Library briefs, Exhibits-tab rules, re-analysis requests, contacts harvest and credential harvest
(steps 6 to 10), oldest first.

**Step 10 runs every UTC day, conductor nights included (Sam, 2026-12-16: *"Restart the nightly credential harvest
(stalled since Nov 15)"*).** Why it stalled: every conductor run from 2026-11-17 held it and kept to collection
(`d-credential-watch-held-in-conductor-runs-s721`), and no rule sent it anywhere else, so nothing landed between #3353
(Nov 15) and #4703 (Dec 13). On a conductor night the conductor gives step 10 to one worker once collection is under
way (web reads and three local builds, no Supabase); the conductor opens its PR and files any `cpl_memory` row. A run
that cannot run it says why in the handoff and on the hunt row `hunt-credentials-watch-not-run-since-nov-15`; it is
never skipped without a line.

**COBIx reviews on every push (Sam, 2026-12-03, 5:23 AM PT).** The run marks a land PR ready as soon as `test` is
green and acts as soon as a COBIx comment lands on the exact head or a valid carry-over: it merges a cleared PR at once,
as it stands, in arrival order, and never waits for a later 1 AM or 5 AM firing. A land PR still open at the end of
the run is named in its handoff or night section. A load PR is reviewed once and loads after its merge
([`branch_policy`](branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).

**eLumen's guest sign-in (Sam, 2026-11-29, relayed by COBIx).** Sky may use eLumen's built-in guest sign-in as Sam's
delegate, which replaces the no-guest rule of 2026-11-28 for Sky
([source](../rulings_sources/2026-11-29-elumen-guest.md)). The email to eLumen stays unsent.

## You are a scheduled session when

Your opening message says Sam's routine started you. A session Sam opens by hand
follows CLAUDE.md as always; this page's first rule (go with the recommendation)
is his standing preference there too.

## A daytime code session takes the night's number (S683, 2026-11-18)

A code session Sam opens by day, while the newest handoff already names the night's run, takes that next number with a
*daytime* label (S683 daytime, SkyDipper) and adds a dated section, `## Daytime session, <moniker> (S<N> daytime),
<date>`, to the end of the newest handoff instead of writing a new numbered one. The file's opening, its moniker and
its opening line stay the night's; the section carries what shipped, the NEXT lines for the night, what to pick up and
skip, the standing block, and ends with its own `Spend:` line and counts line. **DECIDED**
`d-daytime-session-appends-handoff-s683` (the S683 conductor, at Sam's word to leave tonight's name for tonight).
The same size rule holds: over 50,000 bytes the section goes in its own dated file
(`docs/session_<N>d_<YYYY-MM-DD>.md`) with one pointer line in the handoff, never appended past 60,000 bytes (COBIx,
#4310, 2026-12-07).

## At the start

**Step 0, before anything else: one queue run at a time (COBIx relay, 2026-12-05).** The 1:12 AM PT run was still
working (waiting on an approval prompt) when the 2:12 AM PT run started on the same PRs. So a firing first runs
`python3 scripts/queue_lock.py acquire "<lock name>"`, where the lock name is one string per firing, the session
name and the firing's start time (`"S683n 2026-12-05T08:12Z"`): night runs share a session name, so the name alone
would let a stuck run free the lock of the run that took it over. Exit 3 means another queue run is active (its lock is
younger than 90 minutes): post nothing, change nothing, and end with the line it prints; a run that got exit 3 never runs
release, since the lock is not its own. A lock older than 90
minutes is stale; the script takes it over and prints so, and the run says so in its first message. A run that took
the lock ends, on every path (an early end or a failure included), with `python3 scripts/queue_lock.py release "<lock name>"`,
the same string it acquired with; release frees only a lock that name holds. A run that got exit 3 never runs release. Exit 2 means the command was malformed (a word other than acquire or release, or no lock name): nothing was taken, so the run fixes the command and runs it again rather than carrying on without the lock (S789, #4498).
**A run never waits on an approval prompt:** a step that needs Sam's approval (a SQL query, for one) is skipped, its
exact command goes in the handoff for Sam's morning, and the run files or updates a hunt row in
`kb/reference/area_hunt_seeds.json` with that exact command, owner Sam and a recheck date of the next day; then it
finishes the rest so the lock is released. The lock is
the branch `claude/queue-lock`, moved and never deleted.

**A night run never takes the next number while a session holds the current one (Sam, 2026-12-02, 5:44 AM PT,
relayed by COBIx).** Read what a firing can see: the open PRs, `main`'s commits since the newest handoff, and the
`claude/s<N>-*` branches pushed since it (a firing has no `list_sessions`). Two cases:
(a) the session holding the newest handoff's number is **live** by step 1's tests (a PR updated in the last half hour,
a run in flight): end in one line, as step 1 says; (b) it **worked since that handoff but is no longer live**: run as
`S<N>n` (night), claim no moniker, and at the end add a dated section, `## Night run (S<N>n), <date>`, to the end of
the newest handoff instead of writing `docs/session_<N+1>_handoff.md`; receipts and `cpl_memory` slugs carry `s<N>n`. When that handoff is over 50,000 bytes, the section goes in `docs/session_<N>n_<YYYY-MM-DD>.md` with one pointer line in the handoff, and nothing is appended past 60,000 bytes (COBIx, #4310, 2026-12-07).
That session writes the next numbered handoff and names the next moniker. Why: on 2026-12-02 the 06:12Z run claimed
S763 SkyNoddy beside the day session of that name and wrote `session_764_handoff.md` (#4070, SkyPrion) while S763 was
still working. The mirror of `d-daytime-session-appends-handoff-s683`.

**Clone light, always (Sam, 2026-11-19).** *"every session and worker clones cpl-project-tracker with git clone
--filter=blob:none (or --depth=1 when history isn't needed), never a full clone."* This holds for the session, its
workers and any helper that clones. A full clone downloads every version of every file (about 2 GB); a blob:none
clone fetches file contents only as a command reads them. `scripts/repo_size_guard.py` measures a partial clone with
one batched fetch (#3543), so the size check needs nothing more.

0. **The dashboard run, first, on the night's first firing** (Sam, 2026-10-30, S527: "go on 1"). GitHub
   creates this repo's scheduled runs 5 to 7 hours late (every day since at least 2026-09-20, before the
   routine existed), so the first firing of the night (10:12 PM Pacific: 06:12 UTC in standard time, 05:12 UTC in
   daylight time) dispatches `daily-dashboard.yml` on `main` (`actions_run_trigger`, `run_workflow`) unless `list_workflow_runs` shows a successful run
   created that UTC day. It does this before step 1, even when it then stands down for another session.
   The workflow's `gate` job makes each cron stand down once the day has a good run, so the crons are
   backstops. The run skips nothing else and needs no reply. **It takes about 30 minutes, and no load and no merge
   belongs in them:** its push rebuilds once after a conflict and gives up at the second, as on December 28, 29 and
   31 (Pacific time; S881). A build that failed this way is started again once nothing else lands, and the day's
   figures go under the day they were scraped (#6119).
1. **One writer per queue.** `list_sessions` (claude-code-remote, `mine: true`),
   and read the newest few. An older session on this queue that is still working
   (`status_bucket` `working`) **or idle but still holding wakes** (a PR
   subscription, a check-in, an artifact watch) gets one `send_message` before you
   write anything, and the two agree on one writer. Idle is not inert: on
   2026-10-05 an idle S335 woke on CI and on Sam's sheet replies and acted on the
   same sheet as the S336 Sam had just opened (section *A signed-off session lets
   go*). A scheduled session that finds another one working ends its turn in one
   line instead: the next firing tries again.
   **`list_sessions` never lists a routine-fired run, so read the routine too**
   (S466, 2026-10-24: Sam opened a session at 12:21Z while the 12:12Z firing was
   working, and both ran as S466 on the same queue item). `get_trigger`
   `trig_01L8K64ZKYb5eALdT4HW6NAV` gives `last_run` (`fired_at`, `finished_at`,
   `session_id`). A run with no `finished_at` is live: `get_session` on its id
   with `cse_` read as `session_`, and agree one writer before you write. A run
   that finished after the handoff you read may have merged since: fetch `main`
   and read the newest handoff again. This check is for a session Sam opens by hand.
   **When `list_sessions` is not among your tools, read the open PRs** (newest
   updated first, with their comments) and the commits on `main` since the
   handoff. On 2026-10-17 the 05:12Z and 06:12Z firings both lacked it, both ran
   as S403, and each wrote a PDF reader; the 08:12Z firing found the two PRs, read
   the writer note in their comments, and merged the work (#2192). A PR updated in
   the last half hour is a live session: end in one line, as a live holder of the number does under the night-run
   rule above. (S681, 2026-11-18: the 10:12Z firing found S680's own
   checkpoint #3487 at its last step, read handoff 681 from the PR's head with `get_file_contents` at
   `refs/pull/3487/head`, and took the queue when it merged two minutes later. A session Sam runs by hand may checkpoint
   and keep working, so the rule stays as written until Sam or COBIx rules on a routine firing's checkpoint.)
   **Except a declared side session** (Sam, 2026-11-05, S583: *"go"*): when that PR's body declares a scope
   (*Library side session (<moniker>): <files> and <tables>*), the firing proceeds, stays off every file, table and
   routine step the scope names (a Library scope takes step 6 with it), and says so in its handoff. A PR with no
   declared scope, or one whose scope names this firing's queue item, still ends the firing.
   **Read the open PRs even with `list_sessions` in hand, and an old one closely:**
   a side session's PR left open is work Sam approved that main never received.
   #2323 (the narrated funding film in Sam's own script, 2026-10-21) waited a week
   while main re-voiced the October 2 script, until Sam asked where his script had
   gone (S504, 2026-10-28). Its handoff was a side file the PR body named, never the
   numbered line: read any handoff an open PR names, then merge it, port it, or close it.
   **Every open PR leaves the start with a disposition: merge it, port it, or close it with a pointer** (S505,
   2026-10-28). Four drafts sat 2 to 9 days while handoffs 462 to 476 listed them as open: S450's #2379 (its data
   write had run, its code never merged), the credential watch's #2257 and #2468 (that routine opens a PR and cannot
   merge it) and #2469 (a side session that stopped before its checks). A fetch of another session's branch stalls
   here; read the PR's diff through the GitHub tools, take its files from raw.githubusercontent.com at the head and
   base shas, and `git merge-file` each onto main.
   **So a session Sam opens by hand inside the routine's hours opens a draft PR
   in its first minutes**, before any diagnosis, and pushes to it at least every
   half hour while it works. A firing has no `list_sessions`, so an open PR is the
   only sign it can read. On 2026-10-25 Sam opened S477 by hand at 11:54Z; it
   diagnosed the noncredit RPC for 40 minutes with no PR, the 12:14Z firing saw
   none, and both shipped the same retry (#2443 merged, #2444 closed).
   **A session that stopped without a handoff** (S641, 2026-11-12). The 06:12Z firing merged four PRs as S641, the
   last at 09:15Z, and wrote no handoff. The 10:12Z firing found no open PR updated since 07:55Z, no run in flight
   and no new `cpl_memory` row, watched `git ls-remote` for 23 more minutes (never a full `git fetch` here: the
   clone is shallow and 302 branches cost over a gigabyte), then took the queue under the same number at 10:42Z.
   A firing in that position reads `main` since the handoff as the stopped session's record, opens its draft PR
   before any other write, and writes the next handoff for both.
   It happened again in S647 (2026-11-13): the 08:55Z session stopped at about 10:12Z with no handoff, and the 11:12Z
   firing, finding a green PR with COBIx's check left unmerged for an hour, declared with draft #3221 at 11:17Z and
   took the queue under the same number, refreshing that PR within each half hour, since the next firing reads an
   older PR as a stopped session.
2. **Paused?** If the latest handoff carries a line `Scheduled run: paused —
   <reason>`, and nothing on the standing sheet has been answered since, end in
   one line. Sam lifts a pause by answering the sheet or by saying so.
3. **The repos.** The usual three-repo check. A missing repo stops the session:
   write the reason as the pause line in a handoff commit if you can, and end.
4. **Tag yourself** `cpl-scheduled` (`set_session_tags`), so Sam can find the run.
5. Then the ordinary start: the handoff, Rule 8's memory read, and the standing
   decision sheet's replies (Sam may have answered between sessions).
   **Then the to-dos Sam marked done** (Sam, 2026-10-30, S527: *"When I complete a to do on the
   commons, it should alert the cpl queue schedule task."*). A call in `kb/status/<project>.json` that
   carries a `todo_id` shows **Mark done** on its Progress card; the mark is a row in `queue_todo_done`.
   Read the rows since the handoff's date:

   ```sql
   select project, todo_id, note, reopen, by_email, at from queue_todo_done
   where at >= '<the handoff's date>' order by id;
   ```

   The newest row per to-do wins. A done row is the session's **first** queue item, ahead of the
   handoff's: do what its note makes possible (a parked college restarts; a file he attached is read),
   then at the checkpoint write the call's `answer` ({by, at, words}: his note) into the status file.
   The schedule is the alert: a mark made in the day waits for the night's first firing.
6. **Requested briefs from the Library wait for the person's *Make the draft*** (Sam, 2026-12-23, 7:37 AM PT).
   Anyone on the team can start a piece from the Library tab (*Create or Remediate a Document*, which saves the
   brief). Since 2026-12-15 starting only files the record, and the person's *Make the draft* in its sidebar drafts
   it. So a row that reads `requested` is not a queue item: no session drafts it, and an old one is not a hunt row.
   To see what waits:

   ```sql
   select slug, title, kind, occasion, seen_by, brief, created_at from cpl_library
   where status = 'requested' and retired_at is null order by created_at;
   ```

   A session drafts one only when Sam or the requester asks for it by name. It then hands the draft to Sam for the
   Drafts folder of the Library's SharePoint folder (Open Asks Sheet 49, 2026-10-08) and files its link with
   **File it** ([`lanes/library.md`](lanes/library.md)).

   **Revise and remediate requests** on a piece that already has a draft or a link are queue items (Sam, 2026-10-26, S490, as
   Regenerate; moved into the one box 2026-10-29). Anyone picks a piece in the tab's
   *Create, Revise or Remediate a Document* box, or presses *Revise and remediate* on its
   card: it saves what to change (`refresh_note`; instructions past its 600 characters go
   whole into `sources` as *Instructions from …*), the documents to work from (`sources`,
   each a link or a file's words read in the browser) and the request (`regen`). A note
   left by the older box, with no `regen`, is still a request.

   ```sql
   select slug, title, kind, for_kind, for_name, url, public_listed, rebuild_from, refresh_note,
          sources, regen, updated_by, updated_at from cpl_library
   where (regen is not null or refresh_note is not null) and retired_at is null
     and status is distinct from 'requested'
   order by coalesce(regen->>'approved_at', regen->>'requested_at', updated_at::text);
   ```

   The tab's *Copy the request* gives the same paste. Read every source: a link with a
   web fetch, pasted text from the row. A SharePoint link stays unreadable until RCCD
   approves the Microsoft 365 connector (Sam, 2026-10-26); say so on the card's request
   rather than guessing at the file. Then, by the piece:

   - **An agency visual** (`rebuild_from` names `agency-visual/build.py`): change the
     piece's `make_brief.py`, rebuild, and publish the draft as a Claude page.
   - **A college's CPL Opportunity visual:** the page is one template, so write what the
     note or document asks for to `library/cpl-opportunity/notes/<slug>.json` (the slug is the
     Library's `collegeSlug`; the format is in `college_cpl_workbook.js`, `notesHtml`). A
     change every college needs goes to the template instead, and says so.
   - **Anything else:** rebuild from `rebuild_from`, keeping its link.

   **Remediate before you hand it over** (Sam, 2026-10-29: *"Maybe make Revise 'Revise and
   Remediate'"*). A page goes through `npm run a11y` against its target (add one in
   `a11y.config.js` when it has none); a deck, document, workbook or PDF through
   `library_remediate.js`'s `inspect` and `finish`, required in Node as `tests/library.test.js`
   does. Answer what it lists, and say in the version you add what it fixed.

   **Publishing.** A piece off the public library republishes at its own link and is done.
   A piece on the public library with `regen.publish` = `show` gets its draft at a separate
   link: write `regen.ready_at` and `regen.draft_url`, and the card offers *Replace the
   public copy*. Once `regen.approved_at` is set, or `publish` is `replace`, rerun
   `scripts/library_page.py`. A college's draft is `notes/<slug>.draft.json`, read at
   `library/cpl-opportunity/?college=<name>&draft=1` (its `draft_url`); on approval it becomes
   `<slug>.json` and the draft file goes. **Done:** add the version, empty `refresh_note` and set
   `regen` to null. Every write goes through a receipt with the row's before-values (Rule 10).

7. **Rules sent from the Exhibits tab** (Sam, Open Asks Sheet 149 card 2, 2026-10-31, *routine*). Teach a rule's
   *Send to the routine* writes a request row; the tab's Rules view shows each with its state. Read them:

   ```sql
   select r.course_id, r.value as ask, r.reviewer_email as sent_by, r.reviewed_at as sent_at,
          b.value as built, s.value as switch, s.reviewer_email as switch_by, s.reviewed_at as switch_at
   from kb_curation r
   left join kb_curation b on b.course_id = r.course_id and b.field = 'cer_procedure_built'
   left join kb_curation s on s.course_id = r.course_id and s.field = 'cer_procedure_switch'
   where r.course_id like '\_CER\_PROCEDURE\_REQUEST::%' and r.field = 'cer_procedure_request'
   order by r.reviewed_at;
   ```

   Each open row is a queue item after the handoff's first. Compare it with `kb/cer_procedures.json`, where a
   procedure's `request` names its row:

   - **No `built` row and no procedure: build it.** The ask (JSON) holds the rule's `words` and an example: the
     local title `raw`, the `title` it should read and its `issuer`. Add the procedure with `"on": false`, its
     `request`, and a `source` naming the sender (`sent_by`), the date and the words. A rule that settles a title
     by code gets its lane in `kb/_preseed_unclassified.py` and a test; one the classifier can apply from words is
     `guidance`. Run `python3 kb/_cer_procedures.py --try <id>` (it writes nothing), merge on a passing `test`, and
     write its JSON with `"pr": <number>` as the `cer_procedure_built` row. A rule that cannot be built (its words
     name nothing a rule can test) gets `{"could_not": "<one sentence>"}` instead.
   - **`switch` is `on` and the procedure is off:** set `"on": true`, add an `amended` entry (who: `switch_by`, the
     date, words *Turned on from the Exhibits tab*) and merge. That night's procedures run applies it and saves
     under `cer-procedure-<id>@bot`; `--undo <id>` takes its saves back.
   - **`switch` is `discard` and the procedure is in the store:** remove it and its lane, and merge. The request's
     rows stay as the record.
   - **On, or discarded and gone:** nothing to do.

   Turn on is the person's word: never set `on` without a switch row. The `built` row is INSERT-only under the
   run's cohort `cer-routine-s<N>@bot`, with its receipt (`kb/cer_procedures_out/routine/<date>.json`) in the same
   pull request (Rule 10); a request row is never deleted.

8. **The college contacts harvest** (Sam, 2026-10-31: *"harvest the contacts when it sends runners out to collect
   our catalog data ... it might be better in the daily for a while until we get a good dataset"*).
   **Armed: yes** (Sam, 2026-10-31, on these instructions: *"go"*). Nightly until the first full pass (done 2026-11-02, S550), now weekly.
   Spec, positions and title variants: `docs/reference/lanes/map-users-student-contact.md` (*The weekly contacts
   harvest*). Sessions cannot reach college sites, so a GitHub runner reads them, as the catalog sweep's do.

   **While its pieces are missing, building the next one is this step's queue item, in this order**, one PR each,
   merged on a passing `test`:

   1. **Governance.** Map `table:college_contacts_harvest` and `workflow:college-contacts-harvest.yml` in
      `kb/governance_surface_map.json` with the reason (staff names, titles and work addresses a college
      publishes on its own site; reviewer-only read; one writer, the apply function under the service role; MAP's
      own contacts never overwritten). It holds no student detail.
   2. **The table** (`kb/migrations/`, with its rollback): `college_contacts_harvest`, one row a person a position a
      college: `college`, `position` (Sam's list, one word each: `district_ceo`, `college_ceo`, `vice_chancellor`,
      `assoc_vice_chancellor`, `vpaa`, `vpss`, `vpbs`, `assoc_vp`, `dean_cte`, `dean_instruction`, `dean_ar`,
      `vrc`, `articulation_officer`), `title_as_printed`, `name`, `email`, `source_url`, `seen_run`, `first_seen`,
      `last_seen`, `gone_since`. RLS: SELECT for `is_allowed_reviewer() or team_pass_ok()`, as
      `map_college_contacts`; no anon, no client write. One write path: `college_contacts_harvest_apply(jsonb)`,
      service role only, revoked from public, anon and authenticated (Rule 10 b2). It upserts on (college, position,
      email), moves `last_seen`, and sets `gone_since` on a row a later read no longer finds; it never deletes.
   3. **The runner** (`.github/workflows/college-contacts-harvest.yml` + `kb/_college_contacts_harvest.py`), on the
      census's terms: the user agent that names the CPL Initiative, robots.txt, 4 s between loads, no page behind a
      sign-in. From each college's and district's homepage it follows the links whose words name leadership
      (*Administration, Leadership, President's Office, Cabinet, Chancellor, Directory, Admissions and Records,
      Veterans, Articulation*), at most 12 pages a site, and commits each page's text near a title from Sam's
      variants to `kb/contacts_harvest/<run>/<college>.json` on the branch. Dispatch inputs: `colleges` (a list) or
      `batch` (the next N by `last_seen`, oldest first). Guard: a test over saved pages.
   4. **The read.** The session reads that night's committed excerpts and writes one record a person found:
      position (from the variants, never guessed from a title that matches none: those are listed for Sam),
      name, the email only when the page prints it, the source URL. The apply job posts them with the service key
      and commits its receipt (`kb/receipts/college_contacts_harvest_<run>.json`), which is how the load rolls back.

   **Weekly, on Sundays (the census's day), since the first full pass** (S550, 2026-11-02: all 118 sites read across
   nine reads, so this line moved the cadence as written; Sam may keep it daily by saying so). The first firing of a
   UTC Sunday that reaches this step dispatches the runner for the **15 colleges read longest ago**, reads, applies,
   and notes in the handoff how many positions filled and how many people changed (a new name where another stood, a
   `gone_since`). Other nights skip the read, except a college whose leader changed in the last month, which is read
   each night until two reads agree.

   What it never does: write `map_college_contacts` or MAP (read-only for us), email anyone, or fill a role from a
   search result. Its consumers read the table beside MAP's contacts: Nudge's *Deans and directors* role, and the
   Letters, Memos, Reports tab.

9. **Exhibit re-analysis requests** (Sam, 2026-11-01: *"a button that fired an re-analysis routine that you and JEV work
   together on, looking at any changes I make and thinking of how that affects the canonical exhibits"*; Fable advised
   the scope). The Exhibits tab's old List wrote one row a press, with Sam's comments. The List
   and its button left on 2026-12-27 (S880), so no new row comes; one sent before then is still worked:

   ```sql
   select course_id, reviewer_email as sent_by, reviewed_at as sent_at, value from kb_curation
   where course_id like '\_EXHIBIT\_REANALYSIS::%' and field = 'exhibit_reanalysis_request' order by reviewed_at;
   ```

   A row with no `exhibit_reanalysis_done` row beside it (same `course_id`) is a queue item after the handoff's first.
   Read its `comments` first: they are the reason for the pass. The changes are every `_CREDENTIAL_REVIEW::` row the
   sender saved since the last done row (and the request's `changed` list). **Code checks, no model:** a rename whose
   target is an existing key (`kb/cred_rename_dryrun/collisions.json`), the same issuer spelled two ways, an issuer that
   differs from siblings sharing a title stem, a credential with no CPL type, two credentials now sharing an M-ID.
   **Jev, on a runner, two questions only:** the same credential under two names (the checks'
   `shared_mid_same_issuer` pairs), and an issuer that is really a training site. No gate: 0.85 was measured on the
   CCRR's question (`kb/_jev_adjudicate.py` GATES), so each answer is Jev's probability for Sam's word. Never units, TOP, discipline or "is this a
   good title". Write the findings to `kb/exhibits_reanalysis/<date>.json` and copy it to `latest.json` beside it (`tests/exhibit_reanalysis_jev_test.py` fails a stale copy), answer each comment in it, put anything
   that needs Sam on the standing sheet, and write the `exhibit_reanalysis_done` row (INSERT-only, cohort
   `exhibit-reanalysis-s<N>@bot`, receipt in the PR). **The Jev runner is built (S633):**
   once the dated findings file is pushed to `main`, dispatch `typesafe-smoke.yml` with `reanalysis=<that path>`
   (`kb/_exhibit_reanalysis_jev.py`, guard `tests/exhibit_reanalysis_jev_test.py`); the run's second job files the
   answers under `jev` in the findings file and `latest.json` and commits both to `main` (S841n, 2026-12-19: a
   session cannot download an artifact, and run 49744211263's answers sat unfiled for three days; `reanalysis_from_run`
   files an earlier run's artifact with no new call). The next firing reads them on `main` and puts any item Sam must
   judge on the sheet. The code checks are
   `kb/_exhibit_reanalysis_checks.py SAVES.json` (the sender's saves as JSON; first run S626, 2026-11-10).

10. **The industry credential harvest** (Sam, 2026-11-01: *"should we add this cert catalog harvest to our Cpl queue
   workload and retire the weekly job. Thinking this should be daily until we get a good catalog established. I don't
   want our nightly jobs to collide"*; then *"Go"*). **Armed: yes.** It replaces the Monday routine
   `trig_019tTcardPfntFz6ctWU9Jg1`, disabled 2026-11-01 with its history kept, which ran as a second session inside
   this window. Step 1's one-writer check now covers it. The catalog is the cert table the exhibit-to-cert link points
   at (`kb/exhibit_cert_links.json`, #2652).

   **Once a UTC day**, by the first firing that reaches this step and finds no `claude/credential-watch-<date>` PR for
   that day, after steps 6 to 9 and in about 30 minutes: run `docs/reference/credential_watch_agent.md` (*One run, in
   order*), with these changes for the nightly cadence.
   - **A slice of issuers:** the 7 in `_issuers_watched` whose `_issuers_read` date is oldest or missing (a full pass in
     three nights); set each one's date as it is read. Steps 3 and 4 keep their caps (15 unverified rows, 25 skills).
   - **The slice always moves (2026-12-16).** A night with no change still lands the watch file's `_issuers_read`
     dates in the day's `claude/credential-watch-<date>` PR (the instruction's step 6), so the next night reads the
     next seven and a later firing of the same day finds the PR and does not read them again. Before this a no-change
     read left no date, and Dec 12 to 14 re-derived the slice from the hunt row's note.
   - **An issuer that does not answer** (a 403, a page cut short, a host the session cannot reach) is not routed
     around: the run writes it under `_issuers_unread` in the watch file (`{"on": <date>, "reason": <what answered>}`),
     leaves its `_issuers_read` date, and takes the next issuer in line so the slice still holds seven read issuers
     when seven can be read. An issuer under `_issuers_unread` is tried again after 7 days, and its entry is removed
     when it is read.
   - **Rebuild the link too:** after the catalog, `python3 kb/_build_exhibit_cert_links.py`.
   - **This session merges the PR** on a passing `test`, and files the `cpl_memory` row for a material event itself
     (tag `credential-registry`); the queue holds the Supabase connector the routine lacked.
   - **The count:** the handoff names the report's new and changed credentials for the night.

   **Stopping rule:** when 14 nights in a row each add or change fewer than 25 credentials, change the cadence to
   weekly (the night before Monday) with this line, unless Sam keeps it daily. A night with no change ends at the
   instruction's step 6: the read dates alone, in a small PR. It never writes MAP, the CER's files or curation rows,
   or a schedule.

11. **The course SLO and objectives read** (Sam, 2026-11-01: *"yes to SLO hints and the nightly harvest"*; `cpl_memory`
   `sam-slo-hints-and-nightly-harvest-2026-11-01`). **Armed: yes.** **Objectives are collected with every SLO read**
   (Sam, 2026-11-02 and 2026-11-13: *"add objectives to the collection list of data from cors. they should be collected
   when slos are collected"*): the reader files both in one pass, `kind` `slo` and `objective`, and records per outline
   system whether its page prints objectives (`OBJECTIVES_BY_SYSTEM`; eLumen's catalog pages mostly print none). The
   colleges read before the reader took objectives are read once more, in the order of
   [`objectives_reread_plan.json`](../../kb/course_outcomes/objectives_reread_plan.json), counted as this step's full read
   for the day, loaded with `kind=objective`. Each course's student learning outcomes and course objectives, as its
   course outline of record (COR) or catalog page prints them, go into `course_outcomes`,
   the colleges that articulate the most exhibits first. The step drives the existing push-started workflows
   (`course-outline-index.yml`, `course-outcomes-read.yml`, `course-outcomes-load.yml`); none gains a schedule.
   **It costs runner minutes only:** the read loads pages and calls no model, so the $40 extraction go (the program
   requirements extraction) never applies; a change that would add a model call is a card.

   **Every firing that reaches this step, after steps 6 to 10, in about ten minutes.** Never wait on a run: the next
   firing reads it.
   - **First, what is in flight.** Read the open `claude/slo-<slug>` PRs and their runs (`actions_list`
     `list_workflow_runs` on the three workflows, by branch). On each branch, after a pull of what the runner committed
     back, run `python3 scripts/next_slo_colleges.py --all` and act on the college's state.
     **load** (every slice filed complete): first run `python3 tests/course_outcomes_objectives_standing_test.py` on
     the branch, and push no `.load` while a check fails for that college (S681: Chabot's load posted 1,013 objectives
     as SLOs past red checks 8 and 9, then was rolled back). Then write `kb/course_outcomes/.load` as printed
     (`host=<folder>`; an objectives reread adds `kind=objective`) and push.
     The load inserts only blocks the table lacks, in about two minutes, and commits
     `kb/receipts/course_outcomes_<host>_<run>.json`: every inserted id and the delete that rolls them back (Rule 10).
     Merge on a passing `test` once the receipt is on the branch. **reading**: a slice is running or failed; one that
     failed or timed out (240 minutes) reads again when one line of `.run` changes. **A trial** that parsed half or
     more of the pages that answered moves the college to *read*. One that parsed none: open a filed page's text
     (`kb/course_outcomes/trial_<run>/<code>.txt`). No outcomes printed: add a `none` row to
     `kb/course_outcomes/queue.json` (state, on, by `S<N>`, why, source, and a recheck date). A trial with verdict
     `none` whose pages mostly answered other than HTTP 200 is a hunt row instead (the run, the status counts, recheck
     the next night), never a `queue.json` verdict. Outcomes the reader missed: a `parser` row with a recheck date,
     and the fix is a lane item, tested on the filed pages (`--reparse`). A curriQunet host whose index read another
     report while it lists *All Fields*, and marks it public, gets one more index run with `report=^All Fields$` first
     (SDCCD printed its SLOs only there). Only a report the host's own list marks public is ever asked for (S881,
     `kb/public_outline_reports.py`): where none is, the queue's row waits on the college. A read takes only the rows the
     list names for its college (S881, `kb/outline_colleges.py`): where an index does not say whose a row is, the queue
     offers a fresh index first.
   - **Then the next, once a UTC day: at most one full read and one preparation run** (a trial or an index), on two
     hosts, never two runs on one host. On a funded night (S680, 2026-11-18, the conductor's decision under Sam's
     *"my priority is completion"*) the limit is one full read per host instead of one a UTC day, since a read costs
     runner minutes only; the one-run-per-host rule stands, and the reads share the runner pool with the night's CI.
     `python3 scripts/next_slo_colleges.py --next --skip <slugs with an open PR>`
     names the college and the trigger file; the plain listing names the first trial or index below it, and `--college <slug>` prints that
     one's file. On a new branch `claude/slo-<slug>` off `main`, write the file with every line it prints (`run=`
     takes the date), commit with a message that does not start with *Merge*, push, and open a draft PR. A workflow
     runs only when the pushed file differs from `main`'s. **read**: `.run` names `catalog=<slug>` (an eLumen catalog,
     or the Coast district's outlines) or `index=<file>` with `slugs=` (a curriQunet host; the line names every college
     one read serves, so a district's colleges share a read, and a list that names two colleges apart takes a read each,
     S881), and `parts=` (about 400
     course pages a slice, about 40 minutes each, one at a time). **trial**: the same with `trial=12`, where no load
     has proved the host (each eLumen college prints its own template). **index**, **reindex**:
     `kb/course_outline_index/.run`, for a curriQunet host with no index naming the college, or one that read another
     report than the one the census found SLOs on.

   **The order** is the helper's: the canonical credentials each college articulates (`kb/exhibits_adoption.json`),
   most first, skipping the colleges a load receipt names, the verdicts in `queue.json` until their recheck dates, and
   the hosts the census
   (`kb/course_outline_census/`) found printing none: no outline system, a sign-in, a refusal, or, at a college with
   nothing loaded, a curriQunet outline with no SLO heading (Cerritos, Long Beach City and Mt. San Antonio's CourseLeaf
   entries print none). At a loaded college with courses left that one page closes nothing (S881): the queue offers an
   index of the host, a trial of 12 pages, then the new-only reread.
   First five on 2026-11-01: Santa Ana 216 (index), Las Positas 177 (index), Columbia 113 (trial), Golden West 87
   (read), Lake Tahoe 85 (trial). The Coast district files every college under `cccd`, so a later college's load
   re-posts an earlier one's slices when their part counts differ; they come back `kept`, never twice.
   **The count:** the handoff names the college read or loaded, the receipt's inserted rows, and any verdict written.
   **Stopping rule:** when `--next` says the queue is empty, the step ends in one line and the handoff says so; it
   opens again when a census, a harvest capture, a verdict row or a recheck date changes. A college whose full read
   parses outcomes on fewer than half the pages that answered shows a reader bug: the college stays in line at a lower
   rank and a reader fix opens as a build item. No college leaves the hunt for course outlines (Sam, 2026-12-02,
   4:34 AM PT, relayed by COBIx: the back-of-the-line ranking of #4072, with no wait). It
   never writes MAP or a curation row, opens a page behind a sign-in (eLumen's guest sign-in aside, above), or puts two
   readers on one host.

12. **The catalog sweep (the program requirements harvest itself)** (Sam's aim of 2026-10-14: *every catalog, then
   curated audit sweeps*; the $40 go and the stopping rule below). **Armed: yes**, and until S583 carried only by the
   handoff, so five firings (S579 to S583) skipped it once a handoff dropped it. **Every firing that reaches this step,
   after step 11, while time remains:** read the lane's catalog sweep and its colleges' NEXT lines
   ([`program-requirements-harvest`](lanes/program-requirements-harvest.md)) and work the first college that is neither
   parked nor waiting on a run: its reconcile steps, a read or an extraction under the $40 go, the load, then the display
   build (`kb/_build_roep_display.py` on the wave branch, commit the page alone since its receipt is gitignored (S680), then `step=display`). One branch per college, never two on one
   host; dispatch with `college=`. At the checkpoint, count what moved to passing against the stopping rule and park a
   college when it says so. When every college is loaded, parked or waiting, the step ends in one line naming the next
   one due and when. It never writes MAP or hand-edits a record (a misread is a reading-procedure fix).
   **A refused read, here or at step 11, follows [`blocked_sources`](blocked_sources.md) before it becomes a hunt
   row:** the college's other hosts, the publisher's copy, an archive copy, then a comment that mentions `cobi-cto`
   (Sam, 2026-11-10). What is still refused becomes a hunt row (*Nothing goes quiet*, below), never routed around.
   **The unblocker step, before a document becomes a hunt row** (Sam, 2026-11-18 about 10:43 AM PT, relayed
   by COBIx on #3510, comment 6988133754): try the college's other public routes first: its HTML catalog index pages,
   and a plain browser-like page read when the curl reader is blocked (Southwestern and NOCE first). Mark a college read
   that way *Sky can read 2026-27 HTML* in the harvest lane. Never script around a WAF or a bot check, and never ignore
   robots.txt; what is still refused after this step follows the order above.

**The handoff's open work is built from the lanes, not copied from the last handoff** (S583, 2026-11-05). Each lane a
session worked in the past week that still carries a NEXT goes on the list, or the handoff says by slug why it waits.
`handoff_drops_active_lane` in `kb/_docs_audit.py` (the checkpoint's step 0) names any it leaves out.

## The daytime Library run (Sam, Open Asks Sheet 131 card 1, 2026-10-26)

**Not created; the overnight queue works the Library** (Sam, Open Asks Sheet 153 card 1, *overnight*, 2026-11-01). Requests ran
about one a week, so step 6 of each overnight firing covers them. The prompt below stays for when requests pick up.

Sam ruled *two-hours*: a run every two hours on weekdays, 7 a.m. to 5 p.m. Pacific, working only the Library's
requests (step 6's revise query; a requested row waits for the person's Make the draft). It needs the three repos and the Supabase connector, which a session's
`create_trigger` cannot attach here (S490), so Sam creates it on claude.ai's routines page: the same repos and
connectors as the CPL queue routine, the schedule `CRON_TZ=America/Los_Angeles 34 6,8,10,12,14,16 * * 1-5`, a fresh
session each time, and this prompt:

> You are a scheduled CPL Initiative session, started by Sam's daytime Library routine (Open Asks Sheet 131 card 1),
> not by Sam. Work from the cpl-project-tracker repository, with CPLBrain and cpl-knowledge-base beside it. Your one job
> is the CPL Library's open requests. The overnight CPL queue routine owns everything else: take nothing from the
> session handoff, write no handoff, claim no moniker. 1. One session at a time: step 1 of
> docs/reference/scheduled_sessions.md; if another session is working the Library queue, end. 2. Read the open requests
> with step 6's queries through the Supabase connector. If none is open, end at once: no commits, no checkpoint, no
> message. 3. Otherwise work them oldest first, as many as fit in about an hour, as step 6 says for each kind of piece;
> one branch and one pull request, merged on a passing test check. 4. Record the work in the library lane and
> docs/library_lessons.md, and run python3 kb/_docs_audit.py before the last commit; no full checkpoint. 5. Drop any PR
> subscription or check-in you made.

## The UI pass: one view a night

Sam's Sheet 109 card 2 (2026-10-21) moved the UI pass out of `/checkpoint` (his 2026-10-08 ruling put one view in
every checkpoint; nine of twelve skipped it for want of room). **The first scheduled session of each UTC day takes
it as a queue item**, after the item the handoff names first, when `python3 scripts/ui_pass.py --next` names a view
and the ledger records no pass dated today. Audit that view with `/a11y-pass`, with its two pass checks: **wiring**
(`ui_pass.py --wiring <id>`: open each view sharing a dataset and confirm the shared figures agree on screen) and
**First Light** (tokens only, no raw hex, the theme's type, light and dark). A small fix ships in its own PR; a
larger one becomes a lane item or a sheet card. Then `ui_pass.py --record <id> "<what it found and fixed>"` and
commit the ledger with the fix. A session that cannot finish leaves the view due; the ledger carries it to the
next night. CI's `--check` fails when a tab joins the nav and the ledger lacks it (`--sync` adds it).

## The stopping rule: park a college when its catalog stops paying (Sam, 2026-10-30)

Sam, S527, after five sessions on Glendale's catalog: *"I want to automate everything but not at all
costs..."* and, on the rule the session proposed, *"good to go with 3."* A college is **parked** once
two sessions in a row each move fewer than **3%** of its loaded programs to passing (the session
proposed 1%, which would not have parked Glendale at 5 of 226 a session; it set 3% on his intent and
says so on the call; reply to reverse). Parking writes one call into the project's status file with a
`todo_id`, its part, and the plain steps that would turn the college back on (a structured export, a
curriculum contact, or a new catalog year). The queue moves to the college with the next largest gap.
A parked college restarts when Sam marks its to-do done, when a new catalog year loads, or when he
says so. Worked example: `glendale-parked-2026-10-30`.

**A park holds spending only (Sam, 2026-12-02, 3:31 AM PT, relayed by COBIx: nothing goes silent).** It stops paid
reads at the college and nothing else: free reads, loads and hunt rows go on. Each park carries the date it was set
and a recheck date, and the college's row shows both.

## While working: go with the recommendation

**When a call has a clear recommendation and can be undone, act on it.**
Reversible means `git revert` undoes it, or its Rule 10 receipt does. Put a card
on the standing sheet that says *Proceeded on the recommendation (S<N>, <date>);
reply to reverse*, so Sam's reading is a review, never a gate.

**Hold for Sam, still:** only what the ask test in `CLAUDE.md` names (Sam, 2026-11-16, relayed by COBIx on issue #3358), which covers a session Sam opens by hand too. A held item becomes a hunt row (*Nothing goes quiet*, below) on the chosen default; move on to the next queue item.

**Extraction cost: a standing go up to $40 a college (Sam, 2026-10-14, S393,
his words: *"limit is $40 per college"*; `cpl_memory`
`sam-extraction-standing-go-40-per-college-2026-10-14`).** A college's
program-requirements extraction whose estimate is $40 or less runs without a
card; record its actual cost in the lane. Above $40 it is a card. It holds for a
session Sam opens by hand too. **A separate $40 per college covers SLOs, PLOs and
course objectives.** Each limit is per run, on the estimate, and never a remaining
pot (relayed by COBIx on #3111, comment 6808460886; kept by Sam's 2026-11-15 cost
rules on issue #3358). With no conductor, the session that dispatches a paid run
checks its estimate against the limit itself; the code gates of #3351
(`kb/_spend_meter.py`, [`model_spend`](model_spend.md)) stay.

**The fixed cost lines (the routine's prompt, rev. 2026-12-02; Sam's cost rules of 2026-11-17 and 11-25).** About $750
a day for everything; $10k and $30k are running totals for the whole job, never daily limits. A run stops when the day
passes $300 with fewer than 40 new programs, when a new program costs over $12 or an outline row over $0.50, when a
rollback undoes over 1% of the day's rows, or at the $10k checkpoint. Its closing line reports the cost as
`Cost: ~$<model estimate> + $<paid reads>; <start>-<end> UTC`.

**Nothing goes quiet (Sam, 2026-12-02, 3:31, 4:37 and 4:38 AM PT, relayed by COBIx).** Any wait has a visible reason
and a recheck date. A refused read, a held item, a permission-check denial, a block, a pause line, or anything else
the run cannot reach, read, land or finish becomes a hunt row in Collect hunts: the source, what is unreachable, the
reason, 2 or 3 examples, the date found, the owner and the recheck date
([`collection_rules`](collection_rules.md#hunt-rows-sam-2026-12-02)). The rows show in the Commons sidebar and rank as
Collect items in Sam's lightning round. A run never routes around a block. Until `kb/_collect_hunts.py` (#4077) is
on `main`, the handoff or night section carries a *Hunt rows* table with the same fields. Never "run it again" in
prose, never "for a person" with no owner and date, and never a branch left unlanded without a row or a pointer.

**A hunt row on `main` is never rewritten (Sam, 2026-12-16; COBIx's post-merge reviews on #4593, #4645, #4704, #4707,
#4709 and #4714).** A row records what a wait was waiting for, so its `leaves_when`, `frees` and `owner` stay as
filed. Write the file with `kb/hunt_rows.py`, never by hand for those three fields:

- the exit test, the scope or the owner changed: `python3 kb/hunt_rows.py add ROW.json --replaces OLD_ID --reason "..."
  --by "<run>"` adds the later state as its own row and leaves the old row as it was;
- two rows wait on the same thing: `python3 kb/hunt_rows.py fold OLD_ID --into ID --reason "..." --by "<run>"`; the
  row leaves and `_row_edits` keeps what it was waiting for;
- a real correction (a miscount, a typo): `python3 kb/hunt_rows.py correct ID --field frees --value '{...}' --reason
  "..." --by "<run>"`, which records the value before;
- a recheck: `python3 kb/hunt_rows.py recheck ID --on YYYY-MM-DD --note "..."`. Recheck dates, notes and every other
  field change freely.

`tests/hunt_rows_no_rewrite_test.py` compares the file with `main` on every pull request and fails on a guarded
change with no `_row_edits` entry. A wait that moves to Sam is a new row owned by Sam, never an owner edit.

- **A permission-check denial** is a hunt row with what was asked and why; the run finishes what does not depend on
  it. A Supabase write the connector holds for a person's confirmation names its receipt on the row.
- **A failed or timed-out read** (`ETIMEDOUT`, a slice past 240 minutes) is a hunt row owned by the queue, rechecked
  the next night.
- **A college held under a test floor** is a hunt row owned by Sky with a recheck date, until the reader or matcher
  fix lands. The floor is never lowered.
- **A block is a block** (Sam, 2026-11-21, relayed by COBIx on #3358, comment 7064588752;
  `r-a-block-is-a-block-sam-2026-11-21`): *"a block is a block regardless of whose it is to clear."* The session's own
  blocks are hunt rows too, with who clears it and since when.

**Effort and Fable.** Call your own effort per piece of work (CLAUDE.md, Call the
effort level). For a judgment with nothing to score against (a definition, a
naming call, a design choice, a doctrine reading), ask Fable once through the
Agent tool (`model: "fable"`), record the advice in the lane or the lessons doc,
and decide. Fable advises; a call that is Sam's stays Sam's.

**Tool trials.** A repo, library or service tried for the stack gets one line in
[`reference/stack_scouting`](stack_scouting.md) (candidate, measured cost,
result, kept or dropped); COBIx scans every other Monday (#3306).

## At the end

A run that holds the number runs `/checkpoint` as always: the handoff names the next moniker, and the next firing
claims it. A night run (`S<N>n`) runs a light checkpoint, ends its `## Night run (S<N>n), <date>` section in the
newest handoff with the routine's closing line (mode and counts, serving model, cost, rows collected, PRs merged,
waiting on COBIx, hunt rows added), claims no moniker, writes no `docs/session_<N+1>_handoff.md` and writes no vault session note (memory Phase 1, S844): the night section is the record, and the session that holds the number links it from its one vault note. Sign off with the
opening line as CLAUDE.md asks, so Sam can also paste it by hand.

**A vault PR auto-merges (Sam, 2026-12-03: "change the vault rule to auto merge";
`r-vault-prs-auto-merge-sam-2026-12-03`, replacing `r-vault-notes-merge-on-checks-sam-2026-11-21`).**
The session that opens a PR in `samueltlee/CPLBrain` (the checkpoint's vault note in step 11, a wiki
touch, a braindump) squash-merges it right after the push, once any checks on it pass; it waits on no
review and no go. The rule also lives in the vault's own `CLAUDE.md`, *Session Memory*.
Bring Sam a vault note only when it changes or adds one of his rulings, and say so in
one line; the morning brief does not list routine vault merges as his decisions.

## A signed-off session lets go (Sam, 2026-10-05)

*"Looks like we have 2 sessions working on same thing—sorry—thought I closed one
and started next. Please coordinate—probably due to my new routine that started
this morning. I need to stay out of the way of the automation"* (Sam, about 21:17Z,
in S335; vault braindump `braindump-2026-10-05-2117-two-sessions-one-queue.md`).

What happened: S335 gave its sign-off line at 20:23Z and went idle on CI with a PR
subscription, a check-in and two decision-sheet watches. Sam opened S336 from his
phone at 20:25Z (the routine did not start it). When he pressed Complete on sheet
42 at 20:59Z, the watch woke S335 and the comment reached S336 too; both acted on
the same three cards until a message between them settled one writer at 21:12Z.
The guarded receipts kept the duplicate write a no-op.

So Sam never closes a session for the queue to stay safe. The session lets go:

- **In the turn that gives the sign-off line,** unsubscribe every PR
  (`unsubscribe_pr_activity`), delete every pending check-in (`delete_trigger` on
  each `send_later`), and stop every artifact watch (`ArtifactComments`, `watch`
  with `on: false`). The handoff names each item it let go: the open PRs with their
  state, the sheet and its link, any deploy or run still in flight.
- **After the line, no queue work.** A wake that still reaches the session (a
  comment sent to Claude, a late event) goes to the newer session by
  `send_message`, if one is running, and to Sam in one line otherwise.
- **The next session picks the wakes up:** it subscribes to the PRs the handoff
  names and watches the current sheet, so nothing waits unwatched between them.

## Pause rules

Write `Scheduled run: paused — <reason>` near the top of the handoff you write,
send Sam a push notification (`PushNotification`, if the session has it), and say
the reason in chat, when any of these holds:

- Five or more held hunt rows block the queue's remaining work, or nothing is left
  in the queue that is not held.
- CI stays red on a session's PR after one fix attempt on the same failure, and
  there is no other work.
- A repo cannot be attached.

A pause line gets its own hunt row (owner Sam, recheck the next night), and each firing rechecks it: later firings
see the pause line and end in one line until Sam answers or the recheck finds the reason gone.

## Why this shape

One session at a time because two sessions on one queue raced on 2026-10-04: the
same Sierra deploy ran twice and both sessions read the same smoke run. A pause
line in the handoff because it needs no shared state beyond the file every
session already reads first. Sam's schedule rather than a session-started chain
because the permission check holds a session that starts sessions on its own,
and a schedule a person creates keeps that decision with a person.
