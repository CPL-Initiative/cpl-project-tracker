---
title: "Roadmap Archive, part 12"
created: 2026-12-25
updated: 2027-01-01
tags: [roadmap, archive]
kb-status: internal
---

# Roadmap Archive, part 12

Opened on 2026-12-25 (S878, the memory sweep) because part 11 passed the 150 KB archive budget. Text here moved
verbatim from the file it names; only its links were re-pointed to work from here.

## Moved from lanes/communications.md (S878 memory sweep)

### Letters, Memos & Reports / the communications register

**What this lane is:** one COBI tab (`#letters`, *Sierra & Team Tools*) that holds every
communication the Initiative drafts and sends, with the recipients read from MAP's roster by
role, the figures read from the daily feeds, and the words from the team, with Claude's draft
on request. Sam, 2026-10-23: *"I need to send an email to the CEOs and cc their CIO and CSSO.
Thinking you could set this up on our COBI Letter, Memos, Reports tab which I haven't used
since it was created. It was designed to support funding advocacy but thinking it should be
expanded for any type of communication I need to craft that needs to incorporate current data
and contacts for various roles in the system that we may already store (e.g., CEO name and
email and current CPL metrics)."*

#### Status

✅ **The register is built** (`comms.js`, the side session beside S457, 2026-10-23). It reads
`cpl_comms` live behind the team phrase, joined at render time to `map_college_contacts`
(the roster, gated the same way), `map_colleges` (the identity table: partners and test rows
drop out, a spelling variant resolves) and `veteran_jst.json` (the daily JST feed). Each
record carries a kind (email, letter, CO memo, MAP Team note, report, flyer, other), an
audience, a status (draft, final, tabled), the recipients as roster **roles** (To and Cc), an
optional college scope, a subject, a body with merge fields in braces, a signature block,
an occasion and a note. The register has a search box and kind, status and audience
filters. Schema `kb/supabase_cpl_comms.sql` (applied by `supabase-migrate.yml` run
39995811630; the session's `apply_migration` timed out, the known failure). Test
`tests/comms.test.js` (78 checks). Governance: `table:cpl_comms` is dismissed with its
reason in `kb/governance_surface_map.json` (the register records; the sender decides).

**A record holds roles, never addresses.** The roster is the one copy of every contact; a
stored letter never freezes a stale name, and no second table holds staff emails
([`methodology-a-letter-holds-roles-never-addresses`](kb-notes/methodology-a-letter-holds-roles-never-addresses.md)).
The open record shows a recipients table: a row per college in scope with the To and Cc
people, their JST standing (JSTs / reported veterans, the 75 percent mark) and the gaps a
To role leaves (a CEO with no address in MAP is named, never a blank letter). Per row:
Preview (the merged text), Copy, and *Open in mail* (a `mailto:` with To, Cc, subject and
body). Per record: a CSV of every recipient for a mail merge, and a Word file of the body.
**COBI sends nothing**; a human presses send.

**Claude drafts through the writer module** (S460, 2026-10-24, Sam's Sheet 118 ruling 5):
`cpl_writer.js` (`window.CPL_WRITER`, static in both HTMLs before `report_generator.js`) holds
each shared rule once as a named part (`NAMING_RULE`, `HOUSE_VOICE`, `SPELLING`,
`BUSINESS_WORDS`, `FUNDING_WORDS`, the eleven `AUDIENCES` with one line of guidance each),
the one `MODEL` (`claude-opus-5-5`, an unversioned alias, named nowhere else) and the one
proxy call, `draft(prompt, opts)` over `window.CPL_REPORT_PROXY_URL`, which resolves the text
and the served model or rejects with a sentence a tab can show. `system({ role, extra, omit })`
composes a consumer's system prompt: its role line, the voice, one Words paragraph, then its
own paragraphs. This tab is the first consumer: it keeps its role line, its facts rule, its
return format and the merge-field vocabulary, reads its audience maps from the writer's list,
and names no model. The model is told to write the fields in braces, never a literal, and no
address reaches it. The draft sits beside the body until *Use this draft*; nothing is sent.
Tests `tests/cpl_writer.test.js` (38) and `tests/comms.test.js` (79).

**Post to the Library** writes a `cpl_library` row (kind document, home web, the link
`#letters/<slug>`, seen_by from the audience) and stores its id on the record; a second
post refreshes that row. Retire sets `retired_at`; a trigger files every prior row in
`cpl_comms_history`.

**The May 2026 budget-support curator stays, folded.** The tab was an iframe to
`budget-support/web/curator.html` (the KB project's Supabase, passcode-gated; S10's
[hand-off](letter_curator_handoff.md)). It now sits under *Earlier* at the foot of the
tab and loads only when opened.

**The first record is Sam's CEO email** (receipt
`kb/receipts/cpl_comms_seed_2026-10-23.sql`, cohort `comms-seed-s457side@bot`, applied by
`supabase-migrate.yml` run 40000312732 after the session's insert was held by the Supabase
guard, which passes `cpl_memory` writes alone): his draft of 2026-10-23 with merge fields, status
draft, To the CEO, Cc the CIO and CSSO, and a JST-figures sentence from the feed. The Library's
open-asks series record moved to Sheet 118 the same way (run 40001082184; version 118, 37
versions). Its note names what he decides before it goes
([Open Asks Sheet 118](https://claude.ai/artifact/D3uYDvJ3MigHaM8CgpKWse)).

#### Measured 2026-10-23

- The roster holds **124** rows; a CEO address for **70**, a CIO (vpaa) for **95**, a CSSO
  (vpss) for **58**; all three for **33**. `count(col)` reads 124 for each because MAP syncs
  empty strings, never nulls: measure with `count(nullif(col, ''))`.
- Names are hand-typed in MAP with no title or last-name field (*Dr. Jennifer Zellet*,
  *Kevin G. Walthers*, a double space inside one). The salutation reads an honorific from
  the name, else the role's word (*President* for the CEO).
- `veteran_jst.json`: 63 colleges at the 75 percent mark, 29,272 JSTs against 33,435
  reported veterans statewide (read 2026-10-23 14:17Z).
- Twelve surfaces draft prose or call Claude, each with its own prompt rules and model
  pin: `report_generator.js`, `college_report_generator.js`, `annual_report.js`,
  `master_report.js`, `generate_reports.js` (pipeline docx), `activity_summaries.js`,
  `raci.js` (polish an update), `credential_reference.js` (two small calls), `quickstart.js`
  (routing, Haiku), the funding tab's memo, letter, brief and report builder in
  `cpl_funding.js` (saved passages, no model), the GR register's memos (`gr_memos`),
  Sierra (`cpl-chat`), and now this tab. The naming rule is copied into at least three of
  them by hand.

#### Sam's rulings ([Open Asks Sheet 118](https://claude.ai/artifact/D3uYDvJ3MigHaM8CgpKWse), 2026-10-23 18:44Z, all his own call; `cpl_memory` `sam-sheet-118-rulings-2026-10-23`)

4. **Keep the range.** The CEO email names $150,000 to $400,000 as typed. The sunshine rule
   stays as written for other outward materials; this email carries the figure on his call.
5. **One writer module** (`cpl_writer.js`): the naming rule, the house voice, the funding
   vocabulary, American spelling, the audience definitions, the model constant and the proxy
   call, consumed by every surface one PR at a time, this tab first. To build.
6. **Keep the JST-figures sentence.**
7. **President {last}** stays the salutation default for a CEO without an honorific.
8. **Keep the old curator folded** under *Earlier*; retire it and the two KB-project functions
   in one PR if nobody opens it after the Summit and the funding memo season.

#### Next

- **The writer's next consumers (ruling 5), one PR each.** `activity_summaries.js` ported (S460,
  the second consumer: its role line and facts rule compose the system prompt through
  `W.system`, the draft goes through `W.draft` at 700 tokens, the posted row's `raw.model` names
  the served model, and its own naming-rule copy and `claude-sonnet-4-5` pin are gone).
  `report_generator.js` ported (S460, the third consumer): its six audiences live in the writer as
  `REPORT_AUDIENCES` (id, label, the report title the docx renders, a guide), `buildSystem()` composes
  its system prompt through `W.system`, the narrative goes through `W.draft` at the altitude band's
  tokens, and its naming-rule copy, its `claude-sonnet-4-5` pin and the direct `api.anthropic.com`
  fallback are gone. `college_report_generator.js` ported (S461, the fourth consumer): its audiences
  are the writer's `REPORT_AUDIENCES`, `buildSystem()` carries its role line and facts rule, the
  update goes through `W.draft`, and its naming-rule line, its `claude-sonnet-4-5` pin and the direct
  `api.anthropic.com` fallback are gone (`tests/report_session97.test.js` Part C). `annual_report.js`
  ported (S461, the fifth): the AI polish's system prompt (`aiPolishSystem()`: its role line, the facts
  rule, the return format) goes through `W.system`, the call through `W.draft`, and its naming-rule
  copy, its pin and the direct fallback are gone. `raci.js` ported (S462, the sixth): the update composer's
  polish composes `updateSystem()` through `W.system` and drafts through `W.draft`; its dated
  `claude-sonnet-4-5-20250929` pin is gone, and it reads the writer at call time, so a page without it loses only
  the polish (`tests/raci_writer.test.js`). `credential_reference.js` ported (S462, the seventh): its two
  Suggest lookups draft through `lookupDraft()`, whose `W.system` keeps the spelling and naming words and omits the
  voice, the business and the funding words (a lookup answers with a name); its two `claude-sonnet-4-5` pins are gone
  (`tests/cer_issuer_lookup.test.js`). `quickstart.js` ported (S462, the eighth): the Where To? router composes
  `routingSystem()` through `W.system` (spelling and naming words, its routing table) and drafts through `W.draft`
  with its Haiku `ROUTING_MODEL` as the override, by design (`tests/quickstart_writer.test.js`). The KB portal's
  Polish ported (S463, the ninth): `kb-portal/index.html` loads `../cpl_writer.js`, `polishSystem(W)` composes the
  full house voice (its drafts reach the public KB through the curation PR) with the frontmatter contract as `extra`,
  the call goes through `W.draft` to the portal's own `PROXY_URL`, and `POLISH_MODEL`'s dated pin and the role line's
  "MAP initiative" are gone (`tests/kb_portal_composer.test.js`). The named consumers
  are all ported; a new drafting surface starts as a consumer. Each port deletes the surface's own copy of the rules and its model
  pin; `tests/cpl_writer.test.js` (6) pins that `comms.js` names no model, and each port adds
  its surface to that check.
- The email goes out from Sam's mail client by mail merge (the CSV) or one college at a time
  (the mail link); the record then takes `sent_on` and status final. Forty-five colleges have
  no CEO address in MAP; those need a directory MAP does not hold before they get the email.
- A per-college salutation override and a per-record recipient exclusion list, when a
  send shows the need.
- A send log: `sent_on` is one date per record; a per-college sent mark would need a
  child table, so wait for the first real send to see whether the CSV's record suffices.

## Moved from lanes/reviewer-session-lifetime.md (S878 memory sweep)

### Reviewer session lifetime & scope

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** What "signed in" means, how long it lasts, and which browser tab has it.

#### Status

**The sign-in code survives a failed try (SkyWren, S794, 2026-12-11; #4599 merged 16:28Z).** The box asks for the
*sign-in code*, never a digit count. The pending email and its time sit in `sessionStorage` (`cpl_rsi_code_for`, 15
minutes), so the box survives a wrong code and a re-mount, with *Use a different email* to start over. **NEXT:** (1)
Sam tests it live: request a code, type a wrong one, the box stays. (2) COBIx's follow-up: the local 15 minutes can
refuse a code Supabase still takes (GoTrue's default life is 3,600 s), so match the Auth setting or let the server
decide; the confirm page's fallback restarts the clock when the page opens. **The confirm card (#4600, merged S795):** a solid card on the `--scrim` token with a filled `--cobalt` Sign in button, Sam's deliberate exception to underlined-word controls (2026-12-11); guards `tests/signin_confirm_card.test.js`. **#4609 (merged S795, at Sam's ask):** a Close word in the card's corner, Escape and a scrim click all call `closeConfirm()`, so a failed link never traps the reader; `.cobi-rsi-confirm-go[hidden]{display:none}` hides the dead Sign in when the code fallback opens; `.cobi-rsi-code` is 13ch, so all 8 digits show. Guards `tests/signin_confirm_close.test.js` (12). Checked in Playwright at phone width: Close contrast 11.4:1 light and dark, 24px tall. **NEXT (3), optional:** COBIx's non-blocking note on #4609: the card neither traps focus nor makes the page behind it inert.

**A sign-in lasts 30 days in the browser (SkyCartwheel, S622, 2026-11-09).** Sam, in session, on the funding door:
*"how long with the reviewers access persist? hopefully for some time"*; then *"30 days sounds good"* and *"everyone if
cobix is OK with it"*. `MAX_SHARED_AGE_MS` in `cpl_session.js` is 30 days for every sign-in, emailed link or door. The cap
is the browser's: it bounds how long a closed browser comes back signed in, counted from the first sign-in
(`shared_since`, carried across renewals). A tab left open renews itself and is not bounded by it; the auth server
time-boxes no session (measured that day: 0 of 132 time-boxed, 54 past 12 hours, the longest 20 days 20 hours). What a
sign-in opens is decided in the database at each call: `allowed_reviewers`, and for a door sign-in its `funding_access`
grant (30 days, revocable). Removing an address from the list closes its sign-in at once, whatever the browser holds.
Guards `tests/cpl_session.test.js` (the cap is 30 days; the next morning; day 29; day 31). 

**A sign-in whose funding access has ended says so (S623, 2026-11-09).** A door grant lasts 30 days and can be revoked;
the browser's sign-in outlives it on a tab left open, and the workspace read as signed in with nothing opening. The CSM
Workspace asks `is_funding_reviewer()` for the session as it stands, when it loads and every ten minutes. On `false` it
draws *Your funding access has ended* in place of Access requests, names the address signed in, and offers *Ask an
approver*, which sends the door's own request for that address (`CPL_REVIEWER_SIGNIN._askAccess`); while the note
shows, the check runs every half minute, so an approval clears it. The door's later words (declined, lapsed, no
approval yet) reach the note through the `cpl-funding-door-said` event `reviewer_signin.js` sends, and the button stays. A check that fails or does not answer leaves the
screen as it was. No database change. Guards `tests/csm_workspace.test.js` 13x-a to 13x-g. The earliest real lapse is
2026-12-09; a revoked grant shows it sooner. **The funding tab says it too (S624, 2026-11-10).** For a door sign-in (a closed model), `cpl_funding.js` asks
`rpc/is_funding_reviewer` when the reviewer list answers no, every ten minutes after, and every half minute while the
note shows; each answer sets the next check (never a render: a second no draws nothing, so a check armed from the
render fired once and stopped, COBIx on #3022), so an idle tab keeps asking. A sign-in on the list is never asked,
since the function is true for it by definition. On a no, the bar
reads *Your funding access has ended* with *Ask an approver* (the door's own request, `_askAccess`), and Accept, Deny,
the CO Monitor's note, Nudge and every model control leave (`stripEndedAffordances`); what only reads stays. The door's
later words reach the note, and an approval brings the review back without a reload. Guards
`tests/cpl_funding_access_ended.test.js` (31).

**A surface that draws a sign-in once must follow the keeper's renewal (SkyBeacon, 2026-11-06, #2857).** Sam: *"we tried
to fix the lapsed token thing yesterday must not have worked for all surfaces"*. The keeper (`cpl_session.js`) renews a
token every minute's tick and on focus or a return to the tab, then announces `cpl-session-changed`. A tab that decides
"signed in?" with a strict `isFresh` at draw time, in the seconds before a renewal lands, stays signed out until a reload
unless it redraws on that event. CPL Pathways, Program Requirements and Subjects listened; the Commons, COCI Lookup
(Courses and Programs) and Funding did not, and now do. Draw gates take a renewable session (an email and either a fresh
token or a refresh token); a save still renews first and asks for a fresh one. The 2026-11-04 fix
(`tab-session-copy-goes-stale`) covered the Subjects List's writes only. A new tab that gates on a sign-in listens for
`cpl-session-changed`.


✅ **KEEPER LIVE (SkyKey, #1205); CROSS-TAB OPEN (#1207).** ⭐ **ONE DEAD TOKEN EXPLAINED THREE REPORTS IN ONE EVENING** — Admin *"save 400"*, Sierra *"says I'm not signed in"*, CR Reference *"could not read"*, all "fixed" by re-signing in, which is what hid the cause. A Supabase access token lives **~1h** and **13 of 26 modules check only the token's SHAPE**; all three of those tabs are in that half. `raci.js` has said so in a comment since June — **a lesson in one file is not a lesson in the repo**. Fixed with a **KEEPER, not a 14th copy** (`cpl_session.js` renews `cpl_sb` underneath every reader, so the 13 benefit **untouched**). ⚠️ **SHIPPING IT ALONE WOULD HAVE BEEN WORSE THAN THE BUG** — refresh tokens ROTATE, six modules renew from a **cached** session, and three of those **drop the session on any failure** = silent sign-out mid-edit; all six now re-read, with a static guard. ⚠️ **Only a definitive 400/401 may end a session** (raci dropped on ANY rejection, so offline cost you your work), and **reading must not delete**. ⭐ **`sessionStorage` IS PER BROWSER TAB** — Sam diagnosed it: the magic link opens a NEW tab, the one you were working in stays signed out, and `cpl_sb_return_tab` is powerless. #1207 makes `localStorage` canonical + mirrors it per tab; **a per-tab MARK distinguishes "fresh tab" from "signed out"**, else the sign-out button does nothing. Cap **30 days** (`MAX_SHARED_AGE_MS`). ⭐ **AND THE MAGIC LINK CAME BACK TO THE WRONG SCREEN, FOR EVERYONE** (SkyFixer, #1331). **Nine modules** stashed the return tab in `sessionStorage.cpl_sb_return_tab` — per browser tab — and the link opens a NEW tab, so the note was invisible where it is read and every sign-in from anywhere landed on the CCR. This file's own header already cited `cpl_sb_return_tab` as what "restores the right IN-APP tab" **while it could not, for exactly the reason the keeper exists**. The keeper owns it now: `localStorage` canonical, `sessionStorage` for the same-tab flow, **expires after 30 min** so an overnight note cannot hijack an unrelated sign-in, and **TAKEN not read** so one sign-in means one redirect. All nine callers route through it. ⚠️ **A single-window test fixture cannot see this defect** — the guard runs two windows sharing one `localStorage` with separate `sessionStorage`s. **NEXT: one real-browser round trip proves the lot** — sign in → the OTHER open tab signs in → drag+Save on Admin → sign out → both stay out. Story + Sam's rulings: [`docs/session_credentials_lessons.md`](session_credentials_lessons.md); durable [`methodology-a-rotating-credential-cannot-be-cached`](kb-notes/methodology-a-rotating-credential-cannot-be-cached.md).

**The magic link lands in the keeper (SkyJujube, 2026-11-04).** `cpl_session.js` `consumeAuthHash()` reads the link's fragment as the file loads, ahead of `tabs.js`, writes the session to both stores and puts the return address in the bar. It lived in `unified_courses.js`, the hidden Common Course Reference tab due to retire into COCI Lookup's Courses List, so every COBI sign-in depended on that tab. With nothing stashed the link lands home. **Back to the view, not just the tab** (asked in session, 2026-11-04: *"make sure that the sign in link from the emails takes the user back to the view they logged in from"*): the stash keeps the whole address when it sits inside the tab, and the six Commons tabs (Exhibits, CR Reference, Subjects, CPL Pathways' Program Requirements, Credential Reference, COCI Lookup) tell the keeper their view through `CPL_SESSION.viewAddress`, as the address their own `routeFromHash` opens. A typed search or an open side panel is not in an address and starts fresh. `workplan_goals.js` and `cpl_news.js` now stash through the keeper too. Guards: `tests/cpl_session_magic_link.test.js`, `tests/signin_returns_to_view.test.js`.

## Moved from lanes/commons.md (S879 checkpoint)

**NEXT, FIRST (Sam, 2026-12-25): College Collections (CC), the one Commons view.** Sam approved the mock (*"looks wonderful"*, relayed by COBIx). The
Commons and the canonical lists become one view at `#commons`, in the canonical style, with the progress bar and the priority jobs brought in. *Prompt
Courses bot* and the like replace *Open the job*, and no path leads to an old view. Sky 879 builds it from
[`college_collections_brief`](plans/college_collections_brief.md), plan first. `r-college-collections-one-view-mock-approved-sam-2026-12-25`

**College Collections (CC), one view for the Commons (Sam, 2026-12-25; [plan](plans/college_collections_plan.md),
[brief](plans/college_collections_brief.md)).** Step 1 merged (#5477): the lists page and the Courses list keep their own looks. Step 2 merged
(#5478): *Work it here* and *Prompt area bot* replace *Open the job*, a job has an address (`#commons/lists/<list>/job/<id>`) that filters its list,
every card number stays in the view, and `scripts/cc_link_map.js` proves it: 15 old addresses before, none after. `commons_jobs.js` holds each job's
list and items; `commons_addresses.js` holds each old address and its new home. *Open <area> bot* stands beside every *Copy prompt* (Sam,
2026-12-25): one press copies the prompt and opens the bot that owns the list or job, from `kb/reference/cobi_area_bots.json`. Step 3 merged (#5479): one slim
Phase 1 bar under the masthead (Sam, 2026-12-24: *"a magic progress bar at the top that showed where we've been, are going, and eta"*): done before,
done in the last 14 days, and left, with the date for Collect and for Curate; the table, the notes and two 30-day charts open in place behind
*Details*. The front page and the bar read one answer, `phaseOne` in `commons_front.js`, which `scripts/build_priority_items.js` writes into
`kb/status/priority_items.json` as `phase1`. The page is now named *College Collections*, and the Collect view's card *Collection ETA*. Step 4a merged
(#5480): the misfile and fold rulings are read in `commons_jobs.js`, one home for the front page, the Priority List build and CC. Step 4b merged
(#5482): the first job round. *Work it here* on `misfile` shows one course at a time, ten to a batch, the most
confident first, with Save, Change, Skip, Hold and Undo. A save is one `ccr_procedure_request` row; it moves no course until the next re-mint, which reads
the rulings through `kb/misfile_rulings.py`. Step 5a merged (#5481): each common subject names its courses to confirm, and `CPL_COMMONS_SAVE.add` only
adds. Step 5b merged (#5483): the `confirm` and `doubt` rounds. A *confirm* item is one common subject, first-batch
subjects first, and the list beside it shows that subject's courses. It saves one row a course, as the Courses list does (COBIx agreed), never the
statewide `_SUBJ_DISC::` row the brief names. A course that holds a saved common subject keeps it. *Change one course* moves a single course or lists it
elsewhere too. The front page's doubt count reads through the same reader. #5486 follows it: a reason typed in the form
is saved, and a part-landed save keeps its hold. **BUILT (`claude/cc-step-6-fold-rounds`, S879), step 6, first part:** the `foldlook` and `foldretire`
rounds. A `foldlook` item is one common course with the local courses the fold build held (88 for 237 courses): a later part of a sequence defaults to
*keep*, a first part to *fold*, and Honors and *With Support* have the one answer their rule gives. A `foldretire` item is one emptied M-ID (85), the surest
first; keeping one needs its reason. The page is the first writer of both fields (DR-04), and it only adds, so a saved answer always stands. Nothing read
these rulings before. Now `kb/fold_rulings.py` files the live ones, and `python3 kb/_build_cid_pattern_folds.py --refresh` carries them out: a course ruled
*fold* joins the folds, one ruled *keep* leaves the held list, and an M-ID ruled *retire* waits in `ruled_mids` for the next re-mint. The re-mint playbook
names both steps. #5488 came first: that same refresh brought the fold file through nine re-mints (66 stale folds to none, the job `foldstale`).
**BUILT (`claude/cc-step-6-nosubj-round`, S879), step 6, second part:** the `nosubj` round, one credential with no common subject at a time (22). Nothing
measured points to a subject, so there is no default and no confidence: the form shows at once, from a guess where the title's words gave one (3), and it says so.
A save adds the two rows the subject fill writes, `subj_override` and `subj_source` (DR-07); a credential that holds a subject keeps it. The job filters the
Exhibits list by title.
**BUILT (`claude/cc-step-7a-old-addresses-land`, S879), step 7, first part:** `commons_addresses.js` is the one table of old addresses, and the router
(`tabs.js`) reads it, so its five redirect functions are gone. `#coci-lookup/list/seedless` and `/doubt`, `#coci-lookup/courses`, `#unified-courses`,
`#exhibits/list/nosubj` and `#commons/card/<key>` land in CC; the local-course lookup stays at `#coci-lookup`. A row that waits says why: all of
`#commons/subjects` waits, because it is the only place to file a college's subject code under a common subject. The link map's count of old addresses
in the rest of COBI falls from 123 to 84, none of them in a view CC links to.
**BUILT (`claude/cc-step-7b-desk-holds-the-jobs`, S879), step 7, second part:** AI Assist holds what the Priority List sidebar held. A job shows
what was last done on it (*Acted on this*, then *Earlier actions*); two folded sections hold *COBI is working on* and *Settled and parked*. So
`#commons/jobs` and `#commons/needs-you` land on the desk (`#commons/lists/assist`), and `#commons/jobs/<key>` lands on that job's list. A renewed
sign-in keeps the job in hand, and a hunt reads as *COBI's hunt*, never by its internal name.
**BUILT (`claude/cc-subject-codes-round`, S879), step 7, third part:** the `codes` round on the Subjects list: one local subject code and the name a catalog
prints for it, at every college that prints it so (414 items, 5,798 credit courses on Dec 25, 2026). It replaces the round for the 415 held codes, whose held
courses all wait on a shell title. A save is one `SUBJ:` `subject_decision` row a college, never the statewide `_SUBJ_DISC::` row, because one code can mean two
things (*GSS*). *Find a local code* opens any code, so a person can correct one. `CPL_COMMONS_SAVE.fill` and `.swap` never write over a row the page did not
read. `#commons/subjects/held` and `/statewide` land here; 62 mentions of old addresses still wait.
**BUILT (`claude/cc-step-8-one-view`, S879), step 8, the switch:** `#commons` serves College Collections, and `#commons/lists` stays its alias. The Collect
bar (`#commons/bar/<tab>`) and a course's hand-over panel (`#commons/course/<key>`) open over it, drawn by `over()` in `commons_front.js` into `#cmn-over`, a box
beside the lists because the lists draw their whole box again on every press. No address opens the old front page; its tests set
`CPL_COMMONS_FRONT_PAGE` until the removal PR. **Signed out, `#commons` was open and `#commons/lists` showed only its lock,** so a signed-out visitor now gets the
name, the Phase 1 bar, the cards and AI Assist, with the lock where the list goes, and no list is read. The masthead gained *Refresh*, and each list its
card's *100% means* line. Found on the way, and fixed: signing in on an address that names a credential emptied the list (its words were encoded twice), a
side panel covered the lists instead of standing beside them, the details panel ran off a window of 901 to 1,080 pixels, and a late read dropped the
keyboard's place. `tests/cc_one_view.test.js` holds all of it, and `scripts/cc_link_map.js` now starts at `#commons` and opens the bar's six tabs.
**BUILT (`claude/cc-step-8b-removal`, S879), step 8, the removal:** the old front page's drawing is gone: its cards, their folds and checks, the Priority List
sidebar, the Phase 1 widget and its chart, the needs-you queue, `commons_curation_eta.js`, the live reads that only redrew its cards, and the test switch.
`commons_front.js` went from 6,476 lines to 2,882 and `commons.js` from 1,520 to 528. What stays in `commons_front.js`: the model, the job list as data
(`scripts/build_priority_items.js` reads both through `load()`, with nothing drawn), the Collect bar, a course's hand-over panel, and the filed rulings the
old Subjects list still marks (item 14). `kb/status/priority_items.json` came out the same but for each job's `live_overlay` line, which now names the round that
reads its saves. The bar's Outlines tab says how many colleges' catalogs were checked, a line only the old card held. The tests that drew the old page moved to
the model, the bar, the panel or the decision record, or went with the drawing: the pull request names each. `loadPage({ files })` in the build script gives a
test the finished model over the committed files with any of them replaced. **NEXT:** retirement items 12, 14 and 15 (13 is done).
**RULED (Sam, 2026-12-25, `r-skyview-stays-sam-2026-12-25`): SkyView stays,** *"just in case it comes up as a linked view"*. It is a live view, never one to retire.
**NEXT:** the removal (the old page's drawing, its switch and its tests), then retirement plan items 12 to 15.

**BUILT (`claude/term-report-box-home`, S879), step 8, a loss put right:** a term report is handed over in AI Assist's panel for its job (`handNode` in
`commons_canonical_lists.js`). The box had stood only on the old page's *Courses data* card, so from #5496 until this fix nobody could hand one over.

**BUILT (`claude/lists-debut-look-s873`, S873; Sam, 2026-12-24: *"Mocks look great!"*, then *"Yes!"* to building it): the
debut look of `#commons/lists`,** for Sam's debut to the Chancellor's Office team. A masthead with one plain line; AI Assist
the only gold; the cards one joined sheet; a muted arrow opens a card in place of the repeated word Numbers; and a line on
eight cards says how far along the list is, read from `kb/status/priority_items.json` (`PROGRESS`). A list with no measure
shows none. **NEXT:** Sam's look at the live page, the underline trial included.

**BUILT (`claude/lists-new-look-s873`, S873; Sam, 2026-12-24, in the session and relayed by COBIx on #5387): the look of
`#commons/lists`.** Fifteen cards, five across: Programs, Subjects, Courses, Exhibits, Credit Recs; Credentials, Unique
SLOs, Course SLOs, Unique PLOs, Program PLOs; Skills, PPM, Agency Issuers, Training Agencies, Connections. Numbers sit
inside each card and open cards share one height; no bold on numbers; bold column headings; white rows with a light blue
selected row and no bar; every column resizes. Links show no underline at rest, **a trial on this page only**. Connections
reads `kb/status/cdc_integrations.json`. **Credentials holds what learning partners teach** (Sam: *"Seems we should integrate
all these in credentials. I like this view though"*): each credential their programs match is a row with its programs, it
joins a catalog row only when exactly one has the same name, and the partner view stays at `#commons/lists/offerings`.
**NEXT:** Sam's word on the underline trial after a look at the live page; the broad partner names that may repeat a catalog
entry under another name need a person's match.

**BUILT (`claude/lists-row-opens-together`, S877; Sam to COBIx, 2026-12-24, 4:24 PM PT: *"if one box is expanded and all others are as a
result, their details should be readable"*): a row of cards opens and closes together.** One open card stretched its row and left four empty
boxes; two in different rows stretched all fifteen. Now every card in an open row shows its numbers, open rows share one height, and a row with
nothing open stays short. The saved arrangement keeps only the cards a person pressed, because which cards sit beside them depends on the
width (`settleRows` in `commons_canonical_lists.js`; guard `tests/canonical_lists_desk.test.js` (B)). His other two asks of that hour, a press
anywhere on a card and a light selected box, and the *Higher-priority job first?* line, came with #5420. **NEXT:** his look at the live page.

**LIVE (#5420, S876; Sam's ask, 2026-12-25): every card on `#commons/lists` shows a number**
(`r-every-list-card-has-a-number-sam-2026-12-25`), an unread list says TBA and never zero, AI Assist starts on the open card, a click
anywhere on a card selects it, and the phone layout is fixed.

**BUILT (#5387, S873; Sam's ask, 2026-12-24): AI Assist, key numbers and Arrange lists on `#commons/lists`.** Sam's ruling the same day: new Commons features go on this canonical view, and the old front page gets none (`r-commons-ai-assist-key-numbers-arrange-sam-2026-12-24`). AI Assist opens beside the page for every list or one, and for Collect, Curate or Connect. Each list expands to one to three key numbers (`KEYS` in `commons_canonical_lists.js`), read from `kb/status/priority_items.json` or the page's rows; an unread source shows TBA. The figure and its words share one small size, and the card carries nothing else (Sam: *"as clea a looks as possible"*). The Common CRs list is titled **Credit Recs** (Sam, 2026-12-24). **DECIDED (yours to revise):** the order is the Priority List's, then key numbers no open job covers, from set rules with no model call; the arrangement is kept per browser. PPM, Agency Issuers and Training Agencies have no key number yet. Guard `tests/canonical_lists_desk.test.js`; a11y targets `commons-lists-ai` and `commons-lists-arrange`, light and dark.

**LIVE (S872): item 11, the Exhibits tab's Review, is on the Commons list** (#5364, #5372, #5374, #5375). **DECIDED (yours to revise):** a rename on the list never combines two titles; that stays with the Exhibits List until item 12 (S871). Details takes the possible duplicate, the course descriptions and the MAP exhibits; Related titles and Same subject are not carried over, and side by side stays in the Exhibits List's side panel (S872). **NEXT:** open the three PRs as each one before it merges, then item 12 (`docs/session_873_handoff.md`).

**LIVE (#5317, S865; Sam's ask, 2026-12-22, 3:02 PM PT): AI Assist is a filled button at the top of the card.** `.ccol-assist` in `commons_canonical_lists.js`: the `--seal-blue` fill with white words (12.9:1), its edge and focus ring `--seal-blue-text` (5.6:1 on dark), the card's one filled next step. It leads the Details card for any uncurated row (one press opens Curate on the round) and each Curate card. Gating as before: a saving tab needs a sign-in, a read-only tab always shows it; `startAssist`, Copy prompt and the magic-link save guard unchanged. Guard `tests/canonical_lists_assist.test.js` (14), (15); a11y targets `commons-lists-assist` and `-dark` pass.

**LIVE (#4937, S821, S822): the Priority List in Commons order of operations** (stages, gates and ranking, Sam's approval of 2026-12-16): verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. The 130 held misfiled courses are its `misfile` job (#5308; state in [`common-subjects-reference`](reference/lanes/common-subjects-reference.md)).

**LIVE (#3554, `5a7a6f24`; #3533, Sam's go Nov 19): the CPL Commons front page:** verbatim in [`roadmap_archive_8`](roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** the open data questions
on the ask (the 6-college status file against 0 blocked, the kinesiology rulings, the readable-course count, a COCI-only
recount); the generators' `#commons/data` links to `#collect`. Guard `tests/commons_front.test.js`. **DECIDED** `d-commons-front-page-routes-3554`, `d-commons-front-card-layout-3554`.

**LIVE (PR "Commons page clarity", Sam's eleven asks of 2026-11-21):** verbatim in [`roadmap_archive_8`](roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a per-college credential count for the CDC card's third line; the readable-course count so SLOs and objectives join the collection date; `commons_handover_summary()` carrying the term our reader names.

**LIVE: Needs you, one path per item, a way back, live saves (#3570 `c2ef4ce1`, S687):** the paragraph as it stood, [`docs/roadmap_archive.md`](roadmap_archive.md), *Moved from lanes/commons.md (plain session, 2026-11-20)*. Guard `tests/commons_needs_you.test.js`. **DECIDED** `d-commons-needs-you-ranking-s687`.

**LIVE (#4063, #4064, S762): what Sam ruled shows, and every card reads done of total:** the paragraph and its six NEXT items, verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/commons.md (S779 checkpoint), the #4063 paragraph*; they stand there.

**LOCKED (Sam, 2026-12-19, S844, #5140; COBIx No blockers): the legacy Commons views retire into `#commons/lists`.** The plan, its dependency audit and the PR order: [`docs/reference/commons_views_retirement_plan.md`](reference/commons_views_retirement_plan.md). **DONE (S845):** P0.1 (#5143, the lists page loads course details itself), P0.2 (#5144, `commons_save.js`, the one save path: a person outranks a bot, and `sam-rulings-s<N>@bot` counts as a person), P0.2a (#5145, `cr_reference_decisions` DDL and RLS: only a signed-in reviewer saves, under their own email, and deletes only their own rows; live check posted on #5145 by S846, all three write policies as written). **DONE (S846):** P0.3 (#5147): Subjects and CRs save through `commons_save.js`, and Curate never falls back to the in-memory panel while the save tools load or fail. P0.4a (#5152): `commons_assist.js` groups like items (word overlap 0.6 or more plus a same-tab signal, seed-centered, at most 25) with the abbreviation folds in `kb/title_abbreviations.json`, shared with the CR build. **IN REVIEW:** P0.4b (#5154, COBIx No blockers on `7eda5770`): the AI Assist lightning round in the lists sidebar. **DECIDED (S846, #5154):** CRs group by topic family (`familyOf`, matching `topic_families` on 600 real keys); Subjects holds the seed alone, since the code is its only same-tab signal and every discipline with one is settled; an assisted save also files `_ASSIST::<tab>::<key>` `assist_via`, never under `_CANON_SUBJ4::`; Undo takes back only the reviewer's own `kb_curation` rows, and a CR confirm is changed with Edit, never deleted from the page. **DONE (S846, S847):** P0.4b (#5154) and its follow-ups (#5159 Accept the rest waits on its note; #5163 the match bar reads the 0-100 score). **DECIDED (S847, P0.4c, yours to revise):** the tabs with no save adapter get AI Assist too, read-only: the group, each member's match bar and Copy prompt, and no save control. Signals: Courses the M-ID's code family, Credentials the issuer, Exhibits the issuer where `kb/cer_classified.json` names exactly one for the unified title (842 of 3,193 on 2026-12-20; 31 name two or more and never group); every other tab holds the seed alone, since shared words alone never group. **DONE:** P0.4c, wave 1 (#5155, #5162) and wave 2 item 7 (#5249, merged 2026-12-21: the Common Subjects Reference is retired into `#commons/lists/subjects`), item 8 (#5263, merged 2026-12-21: the ASE page moves into `#commons/lists/credentials`) and item 9 (#5270, COBIx's by Sam's word of 2026-12-21, merged 2026-12-22 00:38Z: the Common CR Reference is retired into `#commons/lists/crs`; the one loss is the old panel's Split and pull-in controls). **DONE (S868, S869):** wave 3 item 10: the Common Course Reference tab is retired into `#coci-lookup/courses`. #5353 moved the ways in and the auditor's other eight flags (TOP mismatch left behind, Rule 7); the second PR deleted the tab, and `#unified-courses` opens the List. Its suggested-merges and stand-alone files are still written: SkyView's builds, the closest-match job and the Commons counts read them. **DONE (S870):** item 11, PR one: the Exhibits list saves titles and issuers (*Waiting for a title*, *Another look*). **NEXT:** item 11, PR two: Review and *Another look* leave the Exhibits tab.

## Moved from docs/INDEX.md, Update history (S879 checkpoint)

- 2026-12-23 (Sky 869, Sam's session, full checkpoint at WARN): #5356 (every reply opens with a plain line, still working or ending now), #5357 (the old Common Course Reference tab deleted), #5358 (the public memory digest, the last rulings without a memory row, the sweep of open rows).
- 2026-12-23 (Sky 867, Sam's session, full checkpoint at WARN): #5348 (student totals keep a row with a blank student id), #5349 (Sam's Dec 23 rulings and the documents Sky 866 owed), #5350 (the live read of five exhibit titles), #5351 (a newer approved row beats the AI-checked stamp; with COBIx), rulings on misfiled courses 105 to 109; `docs/session_868_handoff.md`.
- 2026-12-23 (Sky 866, Sam's session, PARTIAL checkpoint at WARN; its documents written by Sky 867): #5323 (dashboard cards: average units, JSTs uploaded, the Apprenticeship Sprint card), #5324 (Sam's rulings on misfiled courses 80 to 99), #5327 (star table headings in order, the trends footnote readable in dark); `docs/session_867_handoff.md`.

## Moved from lanes/commons.md (S879, item 15)

**BUILT (S879, 2026-12-25): the nightly click-through walks College Collections** (`scripts/commons_clickthrough.js`, `.json`; it had waited for the old front page's sidebar, gone since #5496). It presses every key number and AI Assist link from a clean visit and checks that each opens what it names, on the first screen, with the count its written rule says. It found that a pressed number left its list far below the screen: the press now lands on the list's heading (`onScreen`, `goes` in `commons_canonical_lists.js`). **BUILT (S879, 2026-12-26): every key number opens what it counts** (Sam, Nov 5). One rule per filter counts the number and shows its rows (`QUEUES` and `inQueue` in `commons_canonical_lists.js`), so the two cannot disagree. Two filters read `kb/status/commons_filters.json`, which the deploy builds and nothing commits (`kb/_build_commons_filters.py`). Local subject codes with courses held are a list inside the Subjects card, `#commons/lists/held_codes`: 1,345 practicum, seminar and like courses that no code releases. One figure stays plain, the MAP wordings that differ from ACE's text, since only its count is on file. The skills goal now counts both issuer files. `tests/cc_numbers_open_what_they_count.test.js` guards all of it. No list's details print an internal name: `cleanDetail` drops it, and `tests/cc_no_internal_names.test.js` reads every row (65 subjects' notes had one). **NEXT:** a rule per kind of title (practicum, seminar, fieldwork) would release the held courses; count them by kind, then ask Sam once. The old walk's record: [`roadmap_archive_8`](roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*.

## Moved from lanes/commons.md (S879, the Vision Statement)

**LIVE (#3893, S736; S746): the lightning round, `#commons/subjects/rapid`:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a session-start read of `procedure_note` rows with act true.

## Moved from lanes/disposition-grain-student-detail.md (S879, 2026-12-26: the rows stay)

each night, become counts, and should then be deleted.

- 🔨 **Summarize, then delete: three of five steps done.** Done in November: outside writes closed (#2920), two unused copies dropped
  (#2922), the sample of hashed student keys cut to one pull (#2932). Not done: step 4, delete the rows once the counts are built, and
  step 5, the guards that keep it so.

- **COBI keeps no student-level rows** (2026-11-08): *"yes the ruling is mine."* Summarize, then delete. Each step is applied on his word.

3. **Step 4b: give every other reader a stored count.** What still reads student rows outside the load:
   - `exhibit_title_students()`, for the Exhibits ranking: per-title counts built in the load;
   - the daily dashboard build, for the discipline, collaborative and Top 50 cards on CPL Analytics;
   - `cpl_funding_nc_counts()`, for exhibit IDs at three noncredit institutions, and `map_college_star_doors()`, for college IDs alone;
   - the load's own gates G3, G4 and G6, which compare a new pull with the live student rows: compare with the counts in `map_data_loads`;
   - `map_applied_zero_units`, a view no code reads: drop it.
4. **Step 4c: delete the rows,** all four tables, at the end of the load, after one cycle in which the stored counts match the live ones.
5. **Step 5: guards.** A check fails if any of the four tables holds a row outside the load.

## Moved from lanes/cer-procedures.md (S879, 2026-12-26: the AI-checked stamp in full)

**DECIDED (D13):** the nightly stamp (`kb/exhibit_ai_checked.py --apply`, in `scripts/daily_build.sh` after the fold
and the leftover-title decisions) marks every unstamped May-classified title at 0.9+ confidence that MAP still lists as
reviewed, under `exhibit-ai-checked-d13@bot` with `review_kind: ai_checked`; repo files only, a receipt per night under
`kb/receipts/exhibit_ai_checked/`. The Commons Exhibit pair counts each at the one partial-credit weight
(`kb/status/confidence_settings.json`, 0.75); `facts.stamped` still counts every stamp. 1,130 May titles at 0.9+ had no
stamp on 2026-12-17; 57 have left MAP, leaving the ruling's 1,073; 9 of those carry a person's saved assignment and are
not stamped (person-settled wins), so the first night stamps 1,064. **Override:** a person's same-title save takes the
stamp over; a different title re-points it through the fold's supersede lane; a cohort's row does too when it is newer than
the stamp (Sam, 2026-12-23: *"We shouldn't have a rule that only a person can save."*). A person's save and an earlier
cohort's save still stand.
**Undo:** `python3 kb/exhibit_ai_checked.py --undo` unstamps them all and writes `kb/exhibit_ai_checked_hold.json`,
which holds the nightly until a PR removes it. Tests: `tests/exhibit_ai_checked_test.py`.

## Moved from `docs/INDEX.md` update history (S879 checkpoint, 2026-12-26)

- 2026-12-24 (Sky 874, Sam's session, full checkpoint): #5398 and #5406 (168 MB of dated files to private storage, and the data dictionary entry it broke), #5397, #5399, #5400 and #5401 (four lanes as one note each), Sam's September memory-sheet answers carried out, #5407 (a move stops when it would take a named path, open). Handoff `session_875_handoff.md`.
- 2026-12-24 (Sky 873, Sam's session, full checkpoint near WARN): #5387 (AI Assist, key numbers and Arrange lists on the canonical lists, open). The memory sweep, Phase 2, is first in line after it. Handoff `session_874_handoff.md`.
- 2026-12-23 (Sky 871, Sam's session, full checkpoint at WARN): #5363 (`fixes-main`: the merge-rule test reads the row it means), #5364 (exhibit titles waiting for a name open on the Commons list, open), and a pushed branch that moves the renames there. Handoff `session_872_handoff.md`.

## Moved from docs/INDEX.md (2026-12-27 checkpoint)

- 2026-12-25 (Sky 875, Sam's session, light checkpoint): #5409 (two one-time Excel jobs retired), #5411 to #5417 and the checkpoint's own pull request (eight lanes as one note each), #5410 (old project notes under today's numbers, draft). Handoff `session_876_handoff.md`.

## Moved from lanes/commons.md (S880 checkpoint)

*The Credentials card line below is finished: its five pull requests (#4950, #4953, #4955, #4956, #4958) merged on December 16 and 17, 2026.*

- **BUILT (S879): retirement item 14. The old Subjects page's work is in the Subjects card, and the page is gone.** *Local subject codes* (`#commons/lists/local_codes`, 10,373 rows, one for each college and code) follow `localCodes` in `commons_jobs.js`. `/under/<COMMON>` and `/at/<college>[/<CODE>]` filter exactly, and a code's details list the courses its college files under it. The round (`#commons/lists/subjects/job/codes/<CODE>, <College>`) files a common subject, corrects a name or marks *not a subject*, all on `SUBJ:<college>|<code>|credit` rows; *not a subject* clears a saved name, which the daily build would read first. A common subject's details say what the Minimum Qualifications handbook asks (`kb/status/mq_view.json`), five filters show those subjects, and the 114 noncredit titles are `#commons/lists/noncredit_titles`.

- **Codes whose name points elsewhere** (`…/job/codenames`): a round and a filter for codes whose printed name another common subject holds at 3 times as many colleges (96 on 2026-12-26).

- **BUILT (S879): item 12, parts 1 to 3.** One editor for an exhibit title, `#commons/lists/exhibits/job/title/<title>` (`ROUNDS.title`): its name, its issuing agencies and where it is taught; a name that is a title already joins the two, inside one CPL type group. The old list's filters are here (no issuing agency, statewide, course-like, placed below 60, spacing), and `#exhibits/list/<word>` lands on them. A chip per CPL type on each title opens its filter (`path/<code>`). The CER tab is gone.

- **BUILT (S879): item 15.** *The course editor,* a round at `#commons/lists/courses/job/course/<number>` (`ROUNDS.course`): found by its number or words in its title; its common subject is kept, moved or joined by a second, an M-ID's name corrected. *The old Courses list* (`coci_lookup.js`) keeps only its local courses, with Accept, Move and Assign; its card links to the editor. *Gather* is a view of the Collect bar, `#commons/bar/more/gather?w=<words>` (`commons_gather_view.js`).

- **NEXT, in order:** the missing pieces run ([plan](plans/missing_pieces_run_plan.md)); item 12, part 4: find and replace, then the old list goes; a guard on Undo (Sam's Governance ok).

- **The words (Sam, Dec 26):** *Vision Statement* opens `VISION` (2030 first); a card's line shows on hover (`META[key].mission`): `cc_vision_and_missions.test.js`. *Procedures*: two linked drawings (`commons_how.js`). *Slide deck*: `…/slides/<word>` (`commons_deck.js`): story, then appendix. *SLOs* and *PLOs*: two tabs each (plan 9).

**Gone with the old front page (#5507, Dec 26):** the front page (#3554), its eleven clarity asks and what Sam ruled on each card (#4063), *Needs you* (#3570) and the Priority List's own sidebar (#4937). Their paragraphs, verbatim, stand in the archives these lines named, and the lines themselves, with the open data questions that outlive the page, in [`roadmap_archive_12`](roadmap_archive_12.md), *S879 checkpoint*: [`roadmap_archive_8`](roadmap_archive_8.md) (*S763*, *S755 checkpoint*), [`roadmap_archive_9`](roadmap_archive_9.md) (*S779*), [`roadmap_archive_10`](roadmap_archive_10.md) (*S865*) and [`roadmap_archive`](roadmap_archive.md) (*plain session, 2026-11-20*).

**LIVE (S879): the nightly click-through walks College Collections** (`scripts/commons_clickthrough.js`): each key number and AI Assist link must open what it names, on the first screen, with its rule's count. **Every key number opens what it counts** (Sam, Nov 5): one rule per filter counts the number and shows its rows (`QUEUES`, `inQueue` in `commons_canonical_lists.js`); two filters read `kb/status/commons_filters.json`, which the deploy builds and nothing commits (`kb/_build_commons_filters.py`). One figure stays plain, the MAP wordings that differ from ACE's text: only its count is on file. No details print an internal name (`cleanDetail`). Guards: `tests/cc_numbers_open_what_they_count.test.js`, `tests/cc_no_internal_names.test.js`. **NEXT:** `#commons/lists/held_codes` holds 1,345 practicum, seminar and like courses that no code releases; a rule per kind of title would. Count them by kind, then ask Sam once. Was: [`roadmap_archive_12`](roadmap_archive_12.md), *S879, item 15*; the old walk: [`roadmap_archive_8`](roadmap_archive_8.md), *S755 checkpoint*.

**IN FLIGHT (S823): the Credentials card's four rulings** (#4950, #4953, #4955, #4956; branch `claude/credentials-card-rulings-s823`): verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** receive the card worker, verify, open its PR.

**Pointer lines moved (S812, second checkpoint), none with an open NEXT:** verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/commons.md (S812 second checkpoint), pointer lines*.

**Moved (S821 checkpoint):** the dash paragraph (#4569, #4832, #4837, #4838), the #4834 rank-and-ratchet paragraph (with #4839, merged `9f0d0279`) and the S809/S811 public-names paragraph, verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/commons.md (S821 checkpoint)*. Their NEXTs stand there: the cards on Pages in Light and Dark, `pinned.ready_not_pinned` in the readiness file, the first rebuild's `--scrub` notices.

**Pointer lines moved (S821 checkpoint):** verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/commons.md (S821 checkpoint), pointer lines*, each with its NEXT (the 164 public outlines, the Mt. San Antonio SLOs and programs of study, the nightly auto combining).

**Moved (S822 checkpoint):** #4920's course-card rescore (85 or higher 9,204 on main; the rendered card and `npm run a11y` not verified), the Path to 2030 chart ruling and the split catalog headline ruling, verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/commons.md (S822 checkpoint)*.

**Pointer lines moved (S822 checkpoint):** COR still needed (#3981), the course-key fold (S761) and the restricted tables and data-dashboard NEXT (S660, S661), verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/commons.md (S822 checkpoint), pointer lines*.

## Moved from lanes/my-college-action-page.md (S880 checkpoint)

✅ **The CPL opportunity analysis, for any college (Ashley and Sam, 2026-10-20; #2295).** *View CPL Visual* opens the shareable page `library/cpl-opportunity/?college=<name>` (moved there 2026-10-26, Sheet 131 card 2; the old address forwards); *Download CPL Extract* builds Ashley's five-tab workbook (plus About & Sources) in the browser. Both appear on My College once one college is chosen, and beside the CPL Pathways college picker. One read-only builder, `college_cpl_workbook.js`: COCI courses, CURRENT identity from `unified_courses_members.js` (never `coci_lookup_data.js`'s identity column, which predates re-mints: 741 of American River's 2,461 differ), peer CPL from the Commons' `unified_courses_aligned.js`, programs-to-courses from the catalog harvest. AP and IB are excluded; CLEP stays. *Could Adopt - View in MAP* opens MAP's CPL Opportunities page already searched for the exhibit ID (`?Exhibit=<ID>`, Malone's change, live 2026-10-26), so its Request Quick Adopt is on screen and nothing is copied or pasted; a link is given only for IDs MAP's API lists (`kb/_verify_map_exhibit_links.py`, which since S493 checks every exhibit ID in `statewide_data.js` and keeps MAP's owner college: 6,418 of 6,418 on 2026-10-26; `--recheck` for new IDs). Beside each verified ID a chip names the college that built it (MAP's owner field, through `cplCollegeShort`) and opens MAP searched for that ID alone (Sam, 2026-10-26; S493, #2485); the row's link still opens the first ID. ⚠️ MAP's own table lists the colleges that *articulated* an exhibit, so a chip can name a college MAP's first row does not (`MAPICI-DREB1-1-001`: built by Saddleback, first row Chabot), and in 44 of the 73 multi-ID Could Adopt rows one college built two or more of the joined IDs (DLPT Spanish: six IDs, one builder), so joined IDs are often one college's versions. A chip's hidden text needs `position:relative` on the chip, or it widens the page from inside a scrolling table (EACR, 390px: +666px). First college: American River (vault `04-projects/cpl-initiative/american-river-cpl-analysis/`). Guard `tests/college_cpl_workbook.test.js`. **Twelve colleges run (Ashley, 2026-10-20 to 22):** American River, Bakersfield, Cerritos, Foothill, Moreno Valley, Norco, Rio Hondo, San Bernardino Valley, Santiago Canyon, San Joaquin Delta, Sierra, Riverside City; each has a vault folder (`CPLBrain/04-projects/cpl-initiative/<college>-cpl-analysis/`, rebuild script + inputs) and two Library records (visual `web`, listed publicly by Sam; workbook `not_filed` until SharePoint), receipts `kb/receipts/cpl_library_cpl_opportunity_*`. The builder reads catalog codes written without a space (Bakersfield `AUTOB30`), with COCI's zero-padded numbers (Foothill `ACTG 001A`) and with a hyphen (RCCD `ACC-1A`); RCCD's catalog uses four-letter subjects (HIST, MATH) where COCI has HIS, MAT, left as read (Sam, sheet card 4: leave). MAP's page reads `exhibit`, `Exhibit` or `search` and nothing that picks a tab, so a reader clicks *Non-Military Credit* for the card view (Sam, 2026-10-26: the view to use); a tab parameter is Malone's to add. Quick Adopt mints a one-time session for a signed-in MAP user. ⚠️ MAP's `api/cpl-courses?college=<id>` pages at 10 unless `&limit=` is given, and its landing page carries military articulations MAP's export lacks (Bakersfield 2,310; Norco 354; SBVC 294; RCC 205). The vault workbooks add them; the live page does not yet. Decision sheet: https://claude.ai/artifact/KqJQE89SDmSnquprEXM8bY (answered 2026-10-21: 1 draft, 2 build, 3 queue, 4 leave, 5 Sam files). **NEXT:** card 2, a nightly snapshot of each college's landing page read by the visual; rebuild Santiago Canyon and Sierra once the harvest reads their catalogs (card 3); the ARC welding/OSHA/EMT Could Adopt question (Ashley); schedule the MAP link check. Malone's tab parameter, so the link opens on *Non-Military Credit*: Sam sent him the note 2026-10-26 ~22:00Z, and MAP's page still reads only `exhibit`, `Exhibit` and `search` (its bundle, 23:10Z); add it to `mapLink()` in `college_cpl_workbook.js` and `statewide_interactive.js` when it lands. Open Asks Sheet 134, answered 00:09Z 2026-10-27, both Sam's own call: card 1 *builder* (the chip names MAP's owner, where MAP's table lists the articulating colleges: in a sample of 40 joined IDs it opens on another college for 9); card 2 *build*. Built (S493, #2488): the verify file carries `by_title` (common title to the IDs MAP lists; `kb/_verify_map_exhibit_links.py --retitle` rebuilds it from today's `statewide_data.js` with no call to MAP), and `map_links.js`, loaded by both COBI pages, draws the same chip line (one chip per builder, at most six) in CPL Pathways' adopted-elsewhere and adoption-opportunity panels, My College's register (exhibits not yet adopted) and By CPL type, and CER's Potential adopters. Guard `tests/map_links.test.js`. **Sierra carries it too (S494, #2491; deployed 01:44Z 2026-10-27, cpl-chat-deploy run 40434182175):** when a college is named, cpl-chat reads the same verify file (raw main, kept an hour per instance; `CPL_MAP_LINKS_URL` overrides) and prints, under each credential in WHAT <college> COULD ADOPT and READY TO ADOPT, one link per building college (at most six, then *and N more colleges*), with a rule to use only those URLs. The same exhibits as `map_links.js` for all 2,620 titles (`tests/sierra_map_links.test.js`); smoke mode 17 (Norco) passed on production twice. The counts (the Fact Sheet's Could adopt column, the dashboard's leverage, the ELL/IET table) take no link.

✅ **CPL Pathways in the new format (Sam, 2026-11-06: his call 2; then *"Require college first"*).** Mockup
https://claude.ai/artifact/R3knxBm8aG9D3FMryD377y (Cerritos, real rows). The College select comes first (*Choose a
college*). **Until one is chosen the tab shows every college (SkyHarbor, 2026-11-06; Sam: *"a lazy load of the whole
state when CPL Pathways opens...until you narrow down to a college"*)**: the index read carries each program's counts
(`counts:display->counts`), so the statewide cards and List need no per-college read; the List names the college. Six
figure cards (Pathways; Credentials; CPL here; Could adopt; For consideration; Confirmed; *"I don't like to use the word
carry"*), a *Programs | Credentials* switch that brings the Credential Catalog in (`library/adopt/adopt_data.json`),
and for a college its recommended credentials, four then *Show all N* in place (mock
https://claude.ai/artifact/BRUR7BRD4LxVFauQ23NahP; full width). The statewide head carries the Catalog's photo arc (SkyMeadow, 2026-11-07; Sam: yes to the hero picture), cycling only on screen, with Pause photos and a still first photo under reduced motion (`tests/cpl_pathways_hero.test.js`). A college also shows the program-data
line, one List of its pathways on `commons_list.js` (read-only; filter words Degrees, Certificates, Noncredit, Course maps,
CPL here, Could adopt, For consideration, Confirmed, Fails a check) and the My College fold. A title opens the
pathway at full width with *Back to <college>'s pathways*, which returns to the List as left. The engine's new `open(r)`
hook does that (cells are plain text when a List has no drawer). The per-record counts come from one read per college
(`readCollegeRecords`: `counts:display->counts`, `total:display->figure->total`, `checks`, `measure`), shared with the
status line; the statewide index stays light. The Pathway select, its search box, Clear and the statewide matches list are
retired; the address of a college is its List, a pathway adds its part, and a pathway named alone moves the College
select to its college. One pathway on record (test stubs only) still opens with no picker. The tab joins the Commons look
(`commons_look.js` TABS). Guards: `tests/cpl_pathways_college_selector.test.js` (rewritten), the address, ladder,
record-view and table-read tests driven through `tests/cpl_pathways_drive.js`; a11y targets `cpl-pathways-college`
(and `-dark`) seed the List, the record targets choose the college and press the title. Sam also kept the picker at the top
while a pathway is open, and accepted that the statewide search retires with *All colleges*.

✅ **Listed on CVC (Sam, 2026-12-15: *"CVC chips on CPL Pathways as a live lookup in the visitor's browser, with no harvest and nothing stored."*; #4867, S816).** Course cards and the course sidebar look a course up in the CVC course search from the visitor's browser (`GET https://search.cvc.edu/api/search.json?query=<code, no spaces>&university_id=<id>`, CORS open, no key) and show *Listed on CVC*, linking `https://search.cvc.edu/courses/<number>`. Ids: `kb/reference/cvc_college_ids.json` (115 colleges, read 2026-12-15; Calbright, North Orange Continuing Education and San Diego College of Continuing Education are not in CVC's filter). A lookup fires only on sidebar open, hover (150 ms) or focus; one request in flight, newest first; kept for the visit; 3-second limit; a match is the result code equal to the course code with spaces and punctuation removed. Nothing is harvested or stored (`r-cvc-listed-live-lookup-sam-2026-12-15`). DECIDED `cvc-card-narrow-says-cvc-s816` (the session's two calls, Sam's to revise): the words are an underlined link in the card's top row; a card under 260px inside says *CVC* (full name for a screen reader), and beside Adopt on such a card the words show in the sidebar only. Data source: [`data_sources`](reference/data_sources.md), *CVC course search*. Guard `tests/cpl_pathways_cvc.test.js` (67 checks). **Seen live (S817):** the lookup fires (HTTP 200) and HED 100 (Cerritos, Community Health Worker) shows the underlined link to `https://search.cvc.edu/courses/1049430` on the card and in the sidebar at 1360px and 380px. Beside Listed on CVC, Adopt and CPL the units text clips to *3..* (by S816's design units give way first); a possible polish, left as is (Sam's to change).

✅ **The count cards resolve (Sam's spec, in session, 2026-12-15; #4864, S816; replaces the #4402 note).** CPL here, Could adopt and For consideration say *Reading* only while a read that could fill them is in flight (`roepTable.counted`, `countsFailed`); then each shows its number, summed over the same rows as the chips, with a line *N programs not counted yet* for rows still uncounted, and TBA only when the counts read itself failed. Statewide no longer reads *Reading* forever. DECIDED `r-pathways-cards-resolve-sam-2026-12-15`. Guard `tests/cpl_pathways_table_read.test.js` (85 checks). **S817 look (cloud container, the table unreachable by design):** statewide falls back to *the 22 pilot records* with a plain notice (22 / 1,794 / 16 / 18 / 7), no *Reading*, no TBA. **NEXT:** the true statewide counts from a browser that reaches Supabase.

## Moved from lanes/program-requirements-harvest.md (S880 checkpoint)

*The last paragraph's Monterey Peninsula sentences are superseded: both runs skipped the listed host and never asked it (the lane carries the correction).*

**Course outlines and the guest road, S828 to S856:** verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S865 checkpoint)* (S856's paragraph) and *(S856 checkpoint)*. Standing: **DECIDED** `d-second-preparation-run-in-unused-full-read-slot-s828`, `d-outline-index-keeps-decimal-codes-mark-s853`, `d-outline-queue-counts-reread-files-outrank-census-s854`, `d-guest-loaded-colleges-get-no-catalog-reread-s855`; Connect item 3 is HELD ([`commons`](reference/lanes/commons.md)). **NEXT** stands there: the day's outline runs by `python3 scripts/next_slo_colleges.py --next`; College of San Mateo's 23 whole-number rows; Rio Hondo's reread; Copper Mountain (Sam) and Ohlone on their hunt rows. S866n (2026-12-23): Orange Coast's reread is live (#5333) and Palomar's fresh index adds none (#5332); Golden West is next, with `--dry` before any `cccd` load (five blocks loaded twice). S872n (2026-12-24): Golden West's reread is live (#5371: 58 asked, 10 answered, load 51527677957 inserted 50 rows) and left 24 second blocks beside older reads' rows, so no Coastline `cccd` load until the guarded delete and the loader hold land (`hunt-courses-golden-west-second-blocks-beside-older-read-s872n`, `p-load-adds-second-block-beside-another-reads-row-s872n`); City College of San Francisco's fresh index 51527791427 (#5370) keys seven two-part subjects and its new-only reread asks for 91 courses, the next full read (the harvest folder is `city_of_san_francisco`). S872n, the 08:12Z firing: the delete is not owed (the newer read's row is the current one in 24 of 24 pairs, live read about 08:20Z Dec 24; **DECIDED** `d-golden-west-24-older-rows-stay-newer-read-current-s872n`); #5377 names a block posted beside another read's row and holds an older read's block under a newer read's row, and Coastline's `cccd` load follows its merge, `--dry` first; the Commons SLO lists show both rows (`hunt-courses-commons-slo-list-shows-superseded-reads-s872n`). S878n (2026-12-25): City College of San Francisco's new-only reread is live (#5450: 91 asked, 90 print SLOs, ENGL 1B none; load 51739812474 inserted 90 first SLO rows, 1,518 live at about 06:35Z) and San Jose City's fresh index adds none (#5451: 603 of 648 record courses again; its reread asks for 1 course). S880n (2026-12-27): Crafton Hills's new-only reread is live (#5571: 76 asked, all HTTP 200, 66 print SLOs; load 52080307239 inserted 133 rows, 66 SLO and 67 objective, read live at about 08:30Z); ten pages parsed objectives and no SLO (`hunt-courses-crafton-hills-ten-outlines-no-slo-parsed-s880n`, recheck Dec 28). Clovis's fresh index 52067596634 adds none (428 of its record courses again, carried in #5571; #5572 closed with a pointer). S880n, the 11:12Z firing: three reads wait for a free full-read slot (Gavilan's eleven and the Sequoias's five common-numbered outlines after #5469, and Victor Valley's new-only reread of 41 on index 50931905814); City College of San Francisco's cut-code row is closed (0 rows under an SC code, live 11:24Z).

**NEXT, in order** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`): (0) Standing, each with its slug (never force a re-extraction blind, never rerun an unexplained read or load, read a PR's whole thread first, the conductor alone writes `.apply`, no PR commits `commons_data.json`): verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S792 checkpoint)*. (1) **Outline readers** (step 11, [`scheduled_sessions`](reference/scheduled_sessions.md)), by the M-ID cards each improves (`f-outline-ranking-s691`): the queue is empty until a census, a harvest capture or a verdict row changes; De Anza, College of Marin and Antelope Valley ride the eLumen guest road and the other new readers ([`commons`](reference/lanes/commons.md), *NEXT, course outlines (S755)*); Palo Verde waits on a reader; the standing test in `course-outcomes-load.yml`, the staff-names question and the 12 still-taught hand-ins: lessons, *Moved from the lane (S727 checkpoint)*, NEXT (1). The 30-day artifact and Golden West's 476 header rows (hunt rows, recheck 2026-12-03): verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. (2) **Merges on the check, one at a time:** #4071 merged (`a278214e`). Rule A's matcher (#4084) and the three held colleges' land (#4087) are done. Item 1's S768n paid reads: verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. **S773n's four firings** (item 1's land PRs, rule A's floor and heading tail, the passed-over pins, the lookup taking the pin as the next PR with a second reader, `hunt-programs-i1read-pins-not-tried-s773n`): verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. The next program loads follow COBIx's plan (his consolidated list of 2026-12-01; the handoffs carry its order, and no committed copy exists): PR 6 (105 found pages the finder refused; `HARD_RULES` stay Sam's list) then PR 12 (`ncl_lookup` on PDF captures, the 9 `held_for_person` records; Taft 46197 is 16725 renamed, 46319 a real program kept with a not-yet-in-catalog note), and PR 16 (the census's `COCI_ONLY` and stalled counts). Stale rereads (Mission's address) and Hartnell's short capture: verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. Keep-better before every `step=reread`. (3) **The found pages at five colleges (#4040) and the finder's state:** verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S811 checkpoint)*. (4) **The title-and-award lookup** (`kb/reference/ncl_lookup_per_college_s757.json`): done at the seven colleges of #4041 and S763 night's six (Citrus and Moreno Valley held off the land, above); remaining: the smaller on-colleges, then the 35 PDF-route colleges; Moorpark 39413 and 39414 both point at `/transfer-information/c-id/`, which looks wrong; Taft's two child pages (#4020). **Pins that would gain a record:** Santa Monica 45012 (pp. 99-100 print 12 of 13 codes), Golden West 18418 (`administration-justice-aa/`). S786n's Cuesta, Los Medanos and Imperial Valley 38186 reads (`hunt-programs-los-medanos-six-pins-not-read`, `hunt-programs-imperial-valley-38186-page-claimed`): verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S787 checkpoint)*. (5) **Cosumnes River's `set` step** and Modesto 06671's self-recall: verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *(S811 checkpoint)*. (6) **The coverage-omits records left to assign** under the reading `state_course_not_on_page`: Diablo Valley 39775; Porterville 33085 (after the 06773 guard, (9)). A later reconcile rescores coverage false on a record the reading turned true, so s748c and s750a rerun after one (s750a's reader, MINOR). (7) Los Medanos' four units gaps: *(S811 checkpoint)* in `roadmap_archive_9`. (8) **Reader changes:** Los Angeles Pierce 19181; Grossmont 21402; Mt. San Antonio 43777 and 43999 (department headings); Sierra's `or_units` step (40181, 31922, 31923). (9) **The follow-up PR** (after the waves): first the Porterville 06773 guard (`f-porterville-06773-flips-on-reconcile-s731`; no Porterville reconcile before it), then the minors, old (lessons, *Moved from the lane (S748 checkpoint)*, NEXT (6)) and S748's (lessons, *S748*, *Readers' MAJORs and MINORs*). (10) **Holds S748 did not reach** (San Jose City 18449 to Glendale 44488, then a fresh census's wave): verbatim in [`roadmap_archive_9`](roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. (11) **Older levers, the printed-course files and the older queue:** lessons, *Moved from the lane (S748 checkpoint)*, NEXT (7) to (16). **Hunt rows, owner Sam, recheck 2026-12-09** (Cerritos 02235, Madera 39810, San Jose City 22225, Allan Hancock 19928, Sierra 33639, Reedley 20762, Solano 43134, Santa Monica 43767, with their slugs): [`roadmap_archive_8`](roadmap_archive_8.md), *(S754 checkpoint)*; the older lists: lessons, *Moved from the lane (S748 checkpoint)*.

**Program reads in tail mode, S793 to S862n:** verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S865 checkpoint)* and *(S856 checkpoint)*. Standing: **RULED, tail mode** (Sam, 2026-12-13): a paid program read fires only at 25 or more ready (`python3 scripts/programs_ready_to_read.py`) or when a hunt row frees a batch; free rotation captures run on Monday's and Thursday's first firing only; no keep-better reread. A preview lists a program whose record was filed by hand, so the live row is read before any paid read (`f-capture-preview-lists-hand-filed-live-rows-s862n`). **Thursday's rotation ran (S878n, 06:12Z Dec 25; five free captures):** American River's provenance record is refiled and its capture read the catalog whole (51738937243; 42 listed, the six newly found already live, no paid read); Los Medanos's capture found its six pinned pages, read and live for $0.33 (#5452, load 51741267597); Diablo Valley's capture names its seven pins bound, read and live for $0.97 (#5452, load 51742349026; 46431 does not pass, `hunt-programs-diablo-valley-46431-uc-pattern-units-unequal-s878n`); Southwestern met the robots.txt challenge a fifth time; Merritt's capture answered 178 of 178 pages and listed one program, 33054 Psychology A.A.-T, read and live for $0.08 (#5456, load 51748932535; 82 rows; one program, under tail mode's floor of 25, sent on the rotation row's Next). **NEXT:** Diablo Valley's other 34 empty outline pages against its filed sources; Monday's rotation at 06:12Z Dec 29; the `outline_source` hunt rows; Porterville after the 06773 guard. COBIx on #5023, for the next checked pass: record 13639 names PSYC 39 as an alternative to CDEV C1000 (a cross-listing), flagged `catalog_addition`. **Monterey Peninsula's catalog is behind a challenge (S880n, 10:12Z Dec 27):** `robots.txt` at `catalog.mpc.edu` answered a challenge on Dec 25 (read 51791132899) and again on Dec 27 (free capture 52093485945, 0 pages read, its empty preview not landed); the fix of 36656 and 39344 Chemistry waits on it, and COBIx is asked for a route on #3358 (`hunt-programs-mpc-catalog-challenge-s878n`, recheck Dec 28; `f-mpc-catalog-challenge-second-read-hunt-rows-39-rechecked-s880n`).

## Moved from lanes/common-subjects-reference.md (S880 checkpoint)

**BUILT, NOT APPLIED (S879):** the Courses rulings of 2026-12-26 (316 folds, 2,604 subject confirmations): `kb/_file_courses_dec26.py`, INSERT only, waiting for Sam's yes in session. The re-mint stays on hold.

**NEXT, in order:** (a) DONE, every item is ruled; (b) the re-mint of the ruled courses under the playbook, **on hold until Sam says go (2026-12-26)**: he put *Advanced AutoCAD* (`ARCH M1009`) under Drafting/CADD and Architecture, and a course keeps only its main subject unless a certificate in the other field asks for it; first with CNMH, DSPN and UAS Technology added to `kb/reference/mq_disciplines.json` first (none is there); (c) **DONE (S860, #5267; `d-slpa-m1042-m1043-stay-s860`):** SLPA M1042/M1043 stay. Cerritos SLP 241 and 246 are speech-language pathology field experience by their own COCI descriptions and TOP 1220; the dental text was copied from DENT M1042/M1043 at the split. 41 split cards carried a parent's text, all replaced with their own members'; the three split scripts now fill a new card from its members. **Seen, not moved:** DENT M1001 and M1002 (dental, radiology and neurodiagnostic clinicals in one card) are merged into Merritt's radiology cards RADT M1087 and M1088; a split candidate for (b)'s review list.

**PLACED (COBIx on issue #3055, 2026-12-22; S864):** the 130 held courses are one Curate job on the Priority List, `misfile`, worked in lightning rounds ten at a time: the 59 both readers agree on first (57 moves and two keeps), then the 32 splits, then the 39 to look at. No view of its own (Sam, S863: *"We're doing all these rulings by lightning round now rather than curated views like this"*). Inventory `kb/reference/misfile_held.json` (`kb/_build_misfile_held.py`), each course with its members' titles and printed departments; rulings go in `kb/reference/misfile_rulings.json`, and a Courses List ruling on the same course counts too. A ruling waits for the next re-mint and moves nothing.

## Moved from INDEX.md, *Update history* (S880 checkpoint)

- 2026-12-26 (Sky 879, Sam's session, light checkpoint): #5476 to #5507 (College Collections, the one Commons view, steps 0 to 8, live at `#commons`), #5497 (the last of the 130 misfiled courses ruled), #5488 (the fold list follows the renumberings), #5508 (the Commons opens lighter, open). Skipped: `README.md`, `kb/README.md`, the Pipeline tab, a new KB note. Handoff `session_880_handoff.md`.
- 2026-12-25 (Sky 877, Sam's session, full checkpoint): #5427 (the friction step), #5426 (student counts nightly), #5431, #5435 and #5444 (courses under a C-ID they do not match), #5438 (list cards open by the row), #5441 (`main` repaired), #5440 (My CPL Stories off the visitors' menu), #5439, #5443 and #5446 (faster checks). Handoff `session_878_handoff.md`.
- 2026-12-25 (Sky 876, Sam's session, light checkpoint): #5419 (nightly refresh of Sierra's student counts, not turned on yet), #5420 (the lists page, a number on every card), #5422 (noncredit category picker), #5423 (two course claims kept out of Sierra), #5421 (two lanes as one note each). Handoff `session_877_handoff.md`.

## Moved from lanes/commons.md (S880, second checkpoint)

- **LIVE (S880, #5582): the deck joins courses to credentials,** `#commons/lists/slides/bridge`: four steps on CompTIA Linux+ and M-ID ITIS M1050, then California lighting from the 2 colleges that award the credit to all 20 that teach the course (Sam, `r-deck-bridge-ends-with-every-college-adopting-sam-2026-12-27`). The certification must be one that needs an M-ID (`r-deck-bridge-example-needs-an-mid-sam-2026-12-27`), and a test fails if a C-ID ever names it. `kb/_build_deck_bridge.py` counts every figure at publish; the picks are in `kb/reference/deck_bridge_example.json`.
- **LIVE (S880, #5589): the database schema is a slide,** `…/slides/schema` (`schemaView()` in `commons_how.js`): press a key and the tables it joins light up; each table says *Supabase* (13) or *Git* (2), seen live at 7:25 AM PT (Sam, `r-schema-is-a-slide-tables-say-where-they-live-sam-2026-12-27`). *Procedures* is now one drawing, and its old schema address opens the slide.
- **The look (Sam, Dec 26):** light from the title's corner on CO blue, a ghosted CO seal (`commons_seal.svg`), mild CO yellow on the chosen card and AI Assist. All in `LIGHT` and `SEAL` (`commons_canonical_lists.js`); `cc_one_view.test.js` (L) checks contrast.
- **The words (Sam, Dec 26):** *Vision Statement* opens `VISION` (2030 first); a card's line shows on hover (`META[key].mission`): `cc_vision_and_missions.test.js`. *Procedures*: `commons_how.js`. *Slide deck*: `…/slides/<word>` (`commons_deck.js`): story, then appendix. *SLOs* and *PLOs*: two tabs each (plan 9).

## Moved from lanes/my-college-action-page.md (S880, third checkpoint)

⭐ **THE CPL PATHWAYS RUN (S880, Dec 27; Sam: *"making sure all the different working parts are working on the CPL pathways because that's the working end of all the college collections"*, `r-cpl-pathways-clean-up-run-sam-2026-12-27`).** Four mends are merged:

- **#5585:** the bar a CPL chip opens keeps the course in sight (the page used to jump 1,377 px), and the chip's note no longer covers Adopt after Close.
- **#5586:** the address bar names the view, `#cpl-pathways/college/<College>/record/<number>[/public]`, so a pathway is shared by copying it; Back and Forward move between front page, college and program (`tests/cpl_pathways_address.test.js`).
- **#5588:** the front page opens on a list built at each publish (`kb/_build_pathways_index.py`, `kb/status/pathways_index.json` in the published site, never committed), then asks the table only for rows loaded or confirmed since (`readRoepFile`, `readRoepChanges`). In the trial: 26.8 seconds to 6.0 on a computer, 25.7 to 6.5 on a phone, 82 database reads to 10. Seen live at 7:25 AM PT: the figures stand at 3.0 seconds. With no file the page reads the table as before. A count a job recomputes shows its old value until the next publish, at most hourly and up to a day on a quiet stretch.
- **#5592:** the first press on a program counts. At Cerritos the college's records arrived while a program was being pressed and the whole List was drawn again (*Element is not attached*, trial 52123076939). A redraw now waits for the release, and the adoption file repaints only its own chips and cards (`tests/cpl_pathways_first_press.test.js`). Not yet looked at live.

**The walk** (`scripts/pathways_walk.js`, `pathways-walk.yml`; both on `claude/cpl-pathways-run-s880`, not on `main`): a browser on a GitHub runner presses the published page signed out, as a college and as a student, on the front page, at four colleges and on a phone. It stops and lists every write, and files `kb/pathways_walk/latest/` (or `try/`: a `branch:` line in `.run` tries a branch before it merges). Run 52121172716: 35 of 38 parts did their job; the misses were the covered Adopt word, now mended, and the walk's own search word at Norco.

- **Never pressed by the walk:** a course's outcomes chip (none on its three catalog records), a row on the Credentials side, a hand-mapped bachelor's degree past its opening (Cerritos, Foothill), anything on a phone past the fit of three pages, the downloads, dark, and every signed-in view. No request was ever sent, by design.
- **Seen, and unclear to a visitor:** the day's painting covers a shared pathway until it is dismissed; a mapped pathway opens under a *Discussion Draft* band with a *Status* switch; *Beta draft* stands beside *Checked record*; a record opens in the college's view with its checks on top; one journey fills three rows of the list; the units clip on a card; the Cerritos degree is 6,099 px tall on a phone.

**The mock of every view, start to end** (Sam, 6:53 and 7:05 AM PT, `r-pathways-mock-every-view-sam-2026-12-27`, `r-pathways-two-ways-in-sam-2026-12-27`): a private page, source `prototype/cpl_pathways_every_view/` on the same branch. Nine views as a student and as a college; the front page has two ways in, guided by Sierra or alone, and each page offers the other way. Every view carries the College Collections header, with no underline on a link at rest, and the front page shows the 40 public CPL stories, drawn by `library/story_hero.js` as the story manager draws them. **Since 17:01Z it also carries Credit for Being You,** the CO's student portal, as one journey: CPL Pathways shows where a credential leads, and *Get credit* hands the student to the portal, where the request is made. Cerritos's general education list is checked against its own 2026-27 catalog (ENGL C1000 in area 1A, MUS 100 in area 3).

**RULED (Sam, Dec 27, 7:58 AM PT): the live pages are built to match the mock** (`r-build-the-live-pathways-pages-sam-2026-12-27`). He then asked for two additions *"before we finalize"* (8:08 AM PT); both are on it, and he answered the pictures at 11:36 AM PT: *"all the mocks with new headers looks wonderful!"* Sky 880 reads that as his yes to the live pages following the updated mock, and to Sierra's blue header below, and said so to him so he can correct it first. Ready or under way, each its own pull request:

- **A mend that waits on nobody, in work on `claude/pathway-rule-s880`:** the live page claims more than its records prove. *Every course carries in* stays only where the degree has a place for every course; elsewhere the card says *N of M courses count* (460 of the 4,854 pairs wholly inside a degree, 592 of the 2,355 mostly inside). Rio Hondo's Corrections degree lists all four courses of its Administration of Justice certificate and takes two. *Same field*, read from the CIP code alone, becomes *In the same field* and needs a shared title word too, which drops 22 of 45 such links. The rule: `kb/_program_course_count.py`.
- **The front page and Sierra's guide, built:** `claude/pathways-live-front-s880` (`cpl_pathways_frame.js`, `cpl_pathways_front.js`, `cpl_pathways_guide.js`, two tests).
- **The other seven views, planned:** `docs/plans/cpl_pathways_live_build.md` on `claude/pathways-build-plan-s880`. First the pathway and any other program; then the course, *Get credit* and the student's list, beside search and college; *Request Adopt* last. The rule finds 3,278 pathways at 115 colleges, 35 of them reaching a bachelor's.
- **The public header is LIVE on the funding page (#5595) and 25 more public pages (#5609, seven of them opened at 18:47Z):** the CPL Library with its sixteen pieces, the Credential Catalog, CPL Opportunity Analysis, My CPL Story, the Innovation Showcase, the Fact Sheet, the knowledge base portal, the veteran map and SkyView. The standard, for every public view (`r-college-collections-header-is-the-public-standard-sam-2026-12-27`): class `cpl-band` from `library/public_band.css`, written by `scripts/build_public_band.js`. **NEXT: Sierra's page,** blue behind her greeting (`.s-hello`, `.s-frame`) on arriving only, a gold *Ask* on it, never in the side bar. It replaces his October 24 and 27 rulings for a white page with no header row, so it rests on that reading of his words. CPL Pathways takes it with its live pages. The funding memo and `privacy.html` have no header to change. Left: a photo caption on My CPL Story's closing slide reads 2.4 to 1 on a phone.
- **Links with no underline at rest** (`r-links-carry-no-underline-sam-2026-12-27`; [`reference-ui-design-system`](kb-notes/reference-ui-design-system.md)): the public pages are under way on `claude/public-links-s880`; the funding page, CPL Pathways and COBI follow, each with its own view.
- **Sierra's ridgeline mark** is LIVE on the *Ask Sierra* button every public page shares (#5597), and on the mock.

**NEXT, in order:** ① the mend's pull request; ② the front page's, with a picture, then the other views by the plan; ③ Sierra's header, and the links; ④ the parts the walk never pressed, one by one, then the walk's own pull request (`cobix-review`), after `settled()` stops waiting 45 seconds on a page with no figure cards. **Later, for Sam:** may pay from the Centers of Excellence show on pathways beyond the ironworkers'? Its reuse terms are not confirmed, so the career stop is built without pay.

## Moved from lanes/program-requirements-harvest.md (S880, third checkpoint)

**COURSE OUTLINES, the missing pieces run (S880, Dec 27; [plan](plans/missing_pieces_run_plan.md)). Eleven colleges are LIVE, 8,305 outlines (#5601, #5602, then five loaded one at a time):**

| College | Outlines | With outcomes | Where it stands (20:21Z) |
|---|---|---|---|
| Mendocino, Barstow, Woodland, Palo Verde (eLumen's guest view) | 991, 460, 320, 414 | all but 10, at Mendocino | LIVE, 4,362 rows; Woodland's read also carried one Yuba course |
| Imperial Valley, Madera | 537, 459 | every one | LIVE, 1,963 rows; 430 of Madera's 459 print objectives |
| Yuba (#5608) | 801 | 800 | LIVE at 19:37Z, 1,598 rows (run 52160477823) |
| College of the Canyons (#5608) | 1,960 | 1,956 | LIVE at 19:56Z, 3,914 rows (run 52162667387); two outlines print nothing |
| Ventura, Moorpark (the district's own search, #5603) | 870, 853 | 867, 849 | LIVE at 20:06Z and 20:10Z, 1,734 and 1,697 rows (runs 52163877306, 52164393383); three outlines at each print nothing |
| Oxnard (the same search) | 640 | 633 | LIVE at 20:17Z, 1,263 rows (run 52165238617) |

- **San Diego Continuing Education prints no course outcomes.** Its 198 outlines are live with their objectives. Its **program** outcomes stand at `https://slo.sdcce.edu/`, 35 of them under ten departments (run 52151792359, `claude/sdcce-outcomes-read-s880`), for the 100 program records that hold none.
- **PROGRAM OUTCOMES, found at 22 of the 25 colleges that lack the most** (S880; address, heading and a sample line for each in `kb/program_outcomes_leads.json` on `claude/program-outcomes-s880`). They cover 2,606 of the 2,826 active program records there that hold none. At 15 colleges the record's own page prints them (1,446 records, De Anza 225 and Reedley 192 first): the reader kept the text nearest the course list, or opened one tab of two. At 7 they stand on another page (1,160): Rio Hondo 295, Santiago Canyon 253, Victor Valley 185, El Camino 162, Mt. San Jacinto 114, San Diego Continuing Education 100, Cañada 51. None at Mt. San Antonio (125); Southwestern (51) and Clovis (44) refuse the read, and nobody asks again. A set that belongs to a whole department (685 records) carries `outcomes_set_by_the_department` at 50. North Orange's 81 stay Sam's. **NEXT:** the first three colleges up to the load, a second reader, then the load. An outcome is added, never rewritten.

## Moved from lanes/common-subjects-reference.md (S880, third checkpoint)

**LIVE (#4010, #4030, S759): Sam's 377 noncredit saves** (373 rows under `subjects-nc-s758@bot`; undo `kb/migrations/2026-11-30_s758_nc_subject_saves_rollback.sql`): verbatim in [`docs/common_subject_code_tab_lessons.md`](common_subject_code_tab_lessons.md), *Moved from the lane (S761)*.

**LIVE (#4008, S760): the four rule families** (`cpr-nc-voce`, `art-family`, `film-studies-ftve`, `nc-clear-cut-mq`; score 90, source `family_rule`; the four `r-subject-family-*-sam-2026-11-30` rows live): verbatim in [`docs/common_subject_code_tab_lessons.md`](common_subject_code_tab_lessons.md), *Moved from the lane (S764)*. **NEXT:** `commons_subjects.js` has no label for `family_rule` yet.

**LIVE (#4057, PR S, S762): Sam's 148 Subjects college saves** (`subjects-s761@bot`, run 46786135819; the #4063 ruled markers): verbatim in [`docs/common_subject_code_tab_lessons.md`](common_subject_code_tab_lessons.md), *Moved from the lane (S764)*.

**The re-mint for the new joins** (`r-full-remint-for-new-joins-sam-2026-11-28`; the dry run #3955 moved 346 M-IDs, the apply #3958 merged 2026-11-28): verbatim in [`docs/common_subject_code_tab_lessons.md`](common_subject_code_tab_lessons.md), *Moved from the lane (S761)*.

**LIVE (#3976, S755): the held ask counts what a decision frees** (57 held courses under 23 codes, not 1,394): verbatim in [`docs/common_subject_code_tab_lessons.md`](common_subject_code_tab_lessons.md), *Moved from the lane (S756)*.

**LIVE: the Courses rulings (Sam's typed yes, 8:21 AM PT, Dec 27: *"yes on the courses"*, `r-write-the-courses-rulings-sam-2026-12-27`).** 3,674 rulings, of which he had saved 451 himself in the Commons that morning, between 5:30 and 5:38; those stand as he saved them, and #5600 took them out of both files. **(1) LIVE:** December 26, 2,685 rows (316 folds, 2,369 subject confirmations), #5598, read back at 17:49Z: 50,651 rows in the table, 47,966 before. **(2) LIVE:** December 27, 499 rows for the last 21 subjects of *Disciplines to confirm* (`r-courses-rulings-batches-6-7-sam-2026-12-27`), #5606, run 52160237932 at 19:34Z: 51,150 rows in the table. **(3) LIVE:** the 40 courses where his first ruling and his later save disagree moved to the subject he first ruled (Sam, 9:11 AM PT: *"Move the 40 courses"*): 39 rows added, BUSI M1434 from Business to Accounting under a guard, BUSI M1365 left in Interdisciplinary Studies (#5607, then #5612, run 52164246807). Read back at 20:16Z: 51,189 rows. #5616 puts that read on the receipt and closes `hunt-courses-rulings-confirmed-since-s880`. **NEXT:** `kb/fold_rulings.py`, then `kb/_build_cid_pattern_folds.py --refresh`. The 83 retirements wait with the re-mint.

## Moved from lanes/commons.md (S880, third checkpoint)

- **LIVE, standing in [`roadmap_archive_8`](roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its NEXT:** the pile mint (`LSKL M9004`, S694 #3621, S695 #3626; four NEXT items). The two others there, Subjects by confidence and the Subjects card's design on every card, went with the old front page and Subjects page.
- **LIVE (S880, #5583): exhibit names pass on three more kinds of evidence** (`kb/exhibit_name_check.py`): the title less its agency, short forms written out, the issuer's own name. The check reads 683 names that hold a MAP title nobody has looked at; 79 pass, and 68 titles take the stamp tonight. **NEXT:** after the nightly that filter should read about 207, down from 235; tell Sam then. Then, in the check: a reordered name, and a bare program name from a high or adult school, wait for a person; the dry run lists new passes by kind.
- **LIVE: all of Sam's Courses rulings,** on his typed yes of December 27: 2,685 at 17:49Z (#5598, filed again by #5600), 499 at 19:34Z (#5606) and his 40 moves at 20:07Z (#5607, #5612); the table holds 51,189 rows. The 451 he saved himself that morning stand. **On hold:** the 83 retirements and the re-mint of the 130. Detail: [common-subjects-reference](reference/lanes/common-subjects-reference.md).
- **LIVE (S880, #5604): the slides make room for credit from another college,** `…/slides/review` and `…/slides/doors`: one shared course list under every credit decision, on C-ID MUS 100, Music Appreciation (132 local courses at 110 colleges, 123 on the C-ID's approved list). **Reworded in #5611 and #5613** (#5611 seen live at 20:20Z): a course with an approved C-ID counts with no new review, and an evaluator weighs the evidence only for a course with no C-ID (`r-a-c-id-needs-no-second-approval-sam-2026-12-27`), approved CPL first, at 4 of 20 colleges for ITIS M1050 (`r-mid-evidence-approved-cpl-sam-2026-12-27`). All of it reads *Planned*, and the slides alone name the planned partner (Sam, 8:20 AM PT, [`sam_rulings`](reference/sam_rulings.md)). **NEXT:** #5614, the slide Sam asked for on the life of an M-ID: how it takes shape, how it is used, and one day the model curriculum for a new C-IDx application, marked *Envisioned* until the Academic Senate agrees. Then one shared example in `a11y.config.js`, and *Planned* as the only status word on the doors, partners and schema slides.
**The common courses' descriptions (missing pieces, step 4).** The official text comes first (the DECIDED line above; #5605, merged 19:47Z). SkyView and Gather show it once the site publishes, and the course list at the next daily build: 457 of the 539 change.
- **Tested, not on a page:** 20 drafts beside the official text, shown to Sam at 16:48Z (`claude/synth-descriptions-s880`: `kb/_synth_descriptions.py`, `kb/synth_descriptions/`). 1,926 of their 2,061 citations stand by their words, and a second reader upheld 130 of the 134 it read. Seven are weaker than the official text, Introduction to Logic (PHIL 110) most.
- **NEXT:** the writer calls `official()` first and skips those courses. Then a cheaper way: at about 220,000 tokens a course, the 2,511 common courses with five or more college texts pass the standing cost limit, which is Sam's to lift. A draft says what most colleges teach, labeled as written (`sam-reverses-chosen-not-written-description-ruling-2026-09-10`), completed from outcomes where no text is reliable (`sam-cor-description-from-slos-2026-11-13`). Until then nearly every other common course shows one college's own text, called *synthesized* (`ensureCourseNarrative`).

## Moved from INDEX.md, *Update history* (S880, third checkpoint)

- 2026-12-26 (Sky 879, Sam's session, light checkpoint, the second of the day): #5510 to #5516 and #5518 (key numbers that open what they count, story photos, the Subjects page's work moved into the Subjects card, a repaired `main`), #5519 (the old Subjects page goes, open). Handoff `session_880_handoff.md`.

## Moved from lanes/commons.md (S880, fourth checkpoint)

- **LIVE (S880, #5583): exhibit names pass on three more kinds of evidence** (`kb/exhibit_name_check.py`): the title less its agency, short forms written out, the issuer's own name. Three narrow holds stand beside them ([#5618](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5618)): a level word a slash leaves on the wrong half, a colon that became *and*, and a bare one- or two-word program name left when a school's name comes off. Of 683 names that hold a MAP title nobody has looked at, 73 pass; six more wait for a person. **NEXT:** the nightly stamps them, and *Not curated* should then read 207 to 213, down from 235; tell Sam the number it reads.

- **LIVE and filed: Sam's Courses rulings** (#5598, #5606, #5607, #5612; [#5625](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5625) takes them off the job lists). The five courses still open, the 83 retirements and the re-mint of the 130, both on hold: [common-subjects-reference](reference/lanes/common-subjects-reference.md).

- **MERGED (S880, #5630, Sam: *"Take the old list off"*): the old Exhibits list is gone** (item 12, part 4). `#exhibits` opens on *Rules*.

**The common courses' descriptions (missing pieces, step 4).** The official text comes first (the DECIDED line above; #5605): SkyView and Gather show it, and the course list follows at the next daily build (457 courses). Open: seven common course number titles differ from the official list, and three carry a broken dash (BIOL C1000H, MATH C2210E, MATH C2211E).

- **RULED (Sam, about 3:41 PM PT, Dec 27): *"Write the 2,514 drafts"*** (`r-write-drafts-for-m-ids-with-five-texts-sam-2026-12-27`): a drafted description for every M-ID with catalog texts from five or more colleges, 2,513 once counted again. A topic stands when a third of the texts name it, no longer most of them (`sam-reverses-chosen-not-written-description-ruling-2026-09-10`). A course with a C-ID or a common course number never takes one, and a description a person saves always wins. **NEXT, being written on `claude/lean-descriptions-s880`, nothing live:** each labeled *Draft from N college catalog texts, for faculty to revise*; COBIx reviews the batch first ([the plan](plans/missing_pieces_run_plan.md), Step 4; the first test, [`roadmap_archive_12`](roadmap_archive_12.md), *S880, third checkpoint*). M-IDs with fewer texts wait for outcomes (`sam-cor-description-from-slos-2026-11-13`) and keep one college's text (`ensureCourseNarrative`).
- **In work on `claude/description-text-clean-s880`:** 7,087 of 46,853 live descriptions carry raw codes and 1,629 open on a prerequisite, mended at the source.

## Moved from lanes/common-subjects-reference.md (S880, fourth checkpoint)

**LIVE: Sam's Courses rulings (his typed yes, 8:21 AM PT, Dec 27: *"yes on the courses"*, `r-write-the-courses-rulings-sam-2026-12-27`), and filed (#5625).** 3,674 rulings: 2,685 rows of December 26 (#5598), 499 of December 27 (#5606), the 451 he had saved himself that morning, which stand, and his 40 moves (#5607, #5612; *"Move the 40 courses"*). The table read 51,189 rows at 20:16Z. How each went in: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, third checkpoint*. **FILED ([#5625](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5625), merged 2:38 PM PT), so the job lists stop showing them:** of the 232 courses that look like a C-ID course, 58 more are folded into it (825 in all) and 174 stay; of 84 M-IDs, 83 are ruled to retire and one stays. They wait in `ruled_mids` of `kb/reference/cid_pattern_folds.json`; nothing is retired and no M-ID moved. **NEXT:** a person rules on the five courses still open (Santa Rosa EMC 162, Palomar WTE 272, San Bernardino WST 62, Reedley MUS 21, Copper Mountain CS 086A) and two emptied M-IDs (ARTS M1265, MUSI M1326); three folded courses stand under two control numbers each and take one (Glendale CSIS 194, Los Angeles Trade-Tech OPMA AP704, San Bernardino SOC 141H). **A group to split:** PHIL M1056, *Great Religions of the Eastern World*, joins eleven courses, four on Eastern religions, six on Western ones and one on the world's (found by the description test, December 27).

## Moved from lanes/program-requirements-harvest.md (S880, fourth checkpoint)

- **The last five loads' receipts are filed (#5616),** with their live counts (Yuba 799 courses, Canyons 1,950, Ventura 867, Moorpark 850, Oxnard 633); `hunt-courses-canyons-outlines-emailed` is closed. The loads met the Courses goal that the second mapped re-mint waited on ([`common-subjects-reference`](reference/lanes/common-subjects-reference.md)). **NEXT:** count the missing pieces again. Left as it is, `kb/course_outcomes/vcccd_course_search.run` starts nothing; whoever changes it next replaces its two `--full` lines, or Moorpark and Oxnard are read a second time.
- **How they are matched:** an active course outside every active program is matched by its own state course number (#5590), and a rule per college says how its outlines name their headings (`TEMPLATE_BY_HOST`, #5591). The Ventura rows carry `source_vcccd_course_search` at confidence 85. Madera's outlines name their authors, so its page files stay off. **Owed:** eLumen colleges loaded before December 27 may hold rows at 30 that this rule lifts to 90, a guarded update with its own receipt.

- **PROGRAM OUTCOMES are LIVE on 788 more program records, 2,451 outcomes** ([#5621](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5621) the files, #5626 and #5627 the applies, each read back as declared, 22:24Z and 22:40Z): De Anza 225 records and 759 outcomes, Rio Hondo 212 and 932, Santiago Canyon 251 and 438, San Diego College of Continuing Education 100 and 322. Add-only: a round writes nothing if one of its records already holds an outcome, and each has its `_rollback.sql`. San Diego prints one list a department, so its 100 carry `outcomes_set_by_the_department` (96 at confidence 50, four at 30) and the pages say *Set by the department for all its programs.* Where a page serves several certificates, the college's public eLumen view decides, by control number.
- **The rest of the 25 colleges that lack the most hold 2,038 records with none** (`kb/program_outcomes_leads.json`). **NEXT, in work on `claude/program-outcomes-2-s880`: thirteen colleges, 1,148 records.** Five need no new read (Glendale 191, Merced 174, Antelope Valley 65, Contra Costa 57, San Francisco 48); eight take one read each (Reedley 192, Hartnell 92, Merritt 70, Santa Ana 69, Cuesta 54, Irvine Valley 49, Feather River 44, Foothill 43). The same branch writes the live counts of the first two rounds into `kb/_program_outcomes_add.py` (`LIVE_RESULT`). Then five colleges that print a set a department, 585 records: Victor Valley 185, El Camino 162, Mt. San Jacinto 114, Sierra 73, Cañada 51. None found at Mt. San Antonio (125); Southwestern (51) and Clovis (44) refuse the read, and nobody asks again; 85 at Rio Hondo and Santiago Canyon matched nothing printed. North Orange's 81 stay Sam's.

**Monterey Peninsula's catalog, corrected (COBIx on #3358, comment 8122228028, Dec 27):** the runs of Dec 25 and 27 (51791132899, 52093485945) never asked `catalog.mpc.edu`. They skipped it, because `kb/reference/blocked_hosts.json` has listed it since Dec 8, and the log still said that robots.txt answered a challenge. Asked by hand with the agent that names the CPL Initiative, its robots.txt, its sitemap and both chemistry pages answered for 2026-2027 (36656 at `chemistry-as`, 39344 at `chemistry-as-uc-t`). The reader's user agent does not change. **NEXT:** Sam or COBIx says whether the host may leave the list, then one free capture mends both records (`hunt-programs-mpc-catalog-challenge-s878n`, recheck Dec 28).

**S858 and S859 (Hartnell's 578 outlines live; De Anza's double load undone, #5257; Bakersfield, San Jose City):** verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S865 checkpoint)*. Open: `hunt-courses-hartnell-handover-lacks-thirteen-subjects-s859`.

## Moved from lanes/my-college-action-page.md (S880, fourth checkpoint)

**LIVE: a card says how many of a certificate's courses count ([#5622](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5622), 1:49 PM PT).** *Every course carries in* stays where both records prove it. 979 of 7,209 pairs now print *N of M courses count* (427 of the 4,854 pairs wholly inside a degree, 552 of the 2,355 mostly inside), and 208 read *listed*, because the records do not show how many count. Rio Hondo's Corrections degree lists all four courses of a certificate and takes two. A bachelor's reads *In the same field* and needs a shared title word, so 22 of 45 such links are gone; a true neighbor the rule drops comes back by a hand entry (`CURATED`). `kb/_build_program_ladders.py` finds 3,345 pathways at 115 colleges, 41 of them reaching a bachelor's and 110 starting before college. The count's rule: `kb/_program_course_count.py`.

**NEXT, in order:** ① The pathway page, and any other program, in work on `claude/pathways-live-pathway-s880` (the plan's first pull request), with five mends: 192 pairs missed because the page compares codes as filed (`ELTE 105`, `ELTE105`); cards past the fourth that are marked hidden and still show; 17 of the 41 pathways to a bachelor's whose degree page does not show the link; the walk's address, now `/programs`; column headings that sit under their resize handles on a phone. It also settles what the walk found unclear on today's program page: a *Discussion Draft* band with a *Status* switch, *Beta draft* beside *Checked record*, a record that opens on its checks, one journey in three rows of the list, units that clip on a card. ② The course, *Get credit* and the student's list, beside search and college; *Request Adopt* last. ③ The parts the walk never pressed (a course's outcomes chip, a row under Credentials, a hand-mapped bachelor's degree past its opening, the downloads, dark, a phone past three pages, the signed-in views), one by one; then the walk's own pull request (`scripts/pathways_walk.js`, `pathways-walk.yml`, `cobix-review`), once `settled()` stops waiting 45 seconds on a page with no figure cards. **Later, for Sam:** may pay from the Centers of Excellence show on pathways beyond the ironworkers'? Its reuse terms are not confirmed, so the career stop is built without pay.

## Moved from INDEX.md, *Update history* (S880, fourth checkpoint)

- 2026-12-26 (Sky 879, Sam's session, light checkpoint, the third of the day): #5519 (the old Subjects page goes), #5521 and #5524 (a round for codes whose own name points elsewhere), #5522 (a course's details list its local courses), #5523, #5525 and #5526 (one course editor, the old Courses list keeps its local courses, Gather in the Collect bar). Handoff `session_880_handoff.md`.

## Moved from lanes/my-college-action-page.md (S880, fifth checkpoint)

**NEXT, in order:** ① Search and the college view (the third pull request of [the plan](plans/cpl_pathways_live_build.md)), in work on `claude/pathways-search-college-s880`, with units that never clip on a card; the 57 general education pattern certificates leave the program list and count there (Sam, Nov 28; `hunt-programs-ge-patterns-in-the-program-count-s880`). ② *Request Adopt* (its fourth), last. ③ The parts the walk never pressed (a course's outcomes chip, a row under Credentials, a hand-mapped bachelor's degree past its opening, the downloads, dark, a phone past three pages, the signed-in views), one by one; then the walk's own pull request (`scripts/pathways_walk.js`, which must open `/programs`; `pathways-walk.yml`; label `cobix-review`), once `settled()` stops waiting 45 seconds on a page with no figure cards. **Later, for Sam:** may pay from the Centers of Excellence show on pathways beyond the ironworkers'? Its reuse terms are not confirmed, so the career stop is built without pay.

✅ **CPL Pathways in the new format (Sam, 2026-11-06: *"Require college first"*, then *"a lazy load of the whole state when CPL Pathways opens...until you narrow down to a college"*).** The College select comes first; until a college is chosen the tab shows every college. Figure cards (Pathways, Credentials, CPL here, Could adopt, For consideration, Confirmed), a *Programs | Credentials* switch, one List of pathways on `commons_list.js`, and for a college its recommended credentials, the program-data line and the My College fold. A title opens the pathway at full width with *Back to <college>'s pathways*, which returns to the List as left. Guards: `tests/cpl_pathways_college_selector.test.js` and the files driven through `tests/cpl_pathways_drive.js`. The build in full, with its two mocks: [`roadmap_archive_12`](roadmap_archive_12.md), *S880 checkpoint*.

✅ **The count cards resolve (Sam's spec, in session, 2026-12-15; #4864, S816; replaces the #4402 note).** CPL here, Could adopt and For consideration say *Reading* only while a read that could fill them is in flight (`roepTable.counted`, `countsFailed`); then each shows its number, summed over the same rows as the chips, with a line *N programs not counted yet* for rows still uncounted, and TBA only when the counts read itself failed. Statewide no longer reads *Reading* forever. DECIDED `r-pathways-cards-resolve-sam-2026-12-15`. Guard `tests/cpl_pathways_table_read.test.js` (85 checks). **Read live (S880, Dec 27, 14:16Z):** 20,041 pathways, 2,508 credentials, 5,499 with CPL here, 15,114 could adopt, 2,457 for consideration.

## Moved from lanes/program-requirements-harvest.md (S880, fifth checkpoint)

- **Counted again (live, 10:03Z, Dec 28, `kb/status/commons_data.json`):** program outcomes on 17,003 of 20,282 active programs, from 15,317; course outcomes on 70,079 of 88,735 courses, from 56,686 when the run began; catalog records on 18,450 programs, before the eight below. Fifteen colleges hold no course outcomes, from 26. By college: the plan.

- **PROGRAM OUTCOMES, four rounds, are LIVE: 1,888 records and 6,822 outcomes at 17 colleges** (files #5621 and [#5633](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5633); applies #5626, #5627, #5637, #5648; read back 09:47Z, Dec 28, #5658). Santiago Canyon 251, De Anza 225, Rio Hondo 212, Glendale 186, Reedley 184, Merced 162, San Diego College of Continuing Education 100, Hartnell 92, Merritt 70, Santa Ana 69, Antelope Valley 65, Contra Costa 56, Cuesta 54, San Francisco 46, Foothill 43, Feather River 42, Irvine Valley 31. Of the last 1,100, 942 stand at confidence 90 or 95 and the rest at 50 to 85 with a flag. A round only adds, and its `_rollback.sql` takes it back. San Diego's 100 say *Set by the department for all its programs* (`outcomes_set_by_the_department`).

- **NEXT, program outcomes:** five colleges that print one set for a department, 585 records: Victor Valley 185, El Camino 162, Mt. San Jacinto 114, Sierra 73, Cañada 51. The 133 records whose college prints none of their own wait in `rechecks` (`kb/program_outcomes_leads.json`) for the 2027-28 catalogs. None found at Mt. San Antonio (125); Southwestern (51) and Clovis (44) refuse the read, and nobody asks again; North Orange's 81 stay Sam's.

- **EIGHT CATALOG RECORDS ([#5651](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5651), merged 2:02 AM PT, Dec 28).** All eight are live, and read back at 2:27 AM (#5658; 20,049 records in the table): San Francisco's four (31602, 36964, 42318, 45768; load 52271903577) and Skyline's four (31587, 07692, 05821, 22988; load 52275508554), Skyline's at confidence 60 to 75 with `close_match_verify`; each receipt holds its rollback. **NEXT:** 45768 (Cal-GETC) and 56 more general education patterns leave the program count (`hunt-programs-ge-patterns-in-the-program-count-s880`), with the college view of [CPL Pathways](reference/lanes/my-college-action-page.md). All 142 programs with no record at the two colleges have a verdict (`kb/reference/programs/catalog_check_round_s880_2026-12-28.json`): 129 are not in the current catalog, 3 print under a number that holds a record, and 10 print, these eight and the two Sam keeps out (09178, 17952).

## Moved from lanes/common-subjects-reference.md (S880, fifth checkpoint)

- **WAITS ON SAM: 301 titles** (asked twice). 379 M-IDs carry a title that is not the one most of their courses use (`claude/m-id-titles-s880`, `kb/mid_titles_out/2026-12-28/plan.json`); at 301 of them half or more of the courses use the new title, and 78 wait for their outlines. No title changes before his typed yes.

## Moved from INDEX.md, *Update history* (S880, fifth checkpoint)

- **2026-12-26, S879 (Sky 879), fifth checkpoint, light:** the student rows stay and the daily counts already exist (Sam); item 12, parts 1 to 3; the Vision Statement and the two linked drawings are live. Handoff: `session_880_handoff.md`.

## Moved from lanes/my-college-action-page.md (S880, sixth checkpoint)

**NEXT, in order:** ① *Request Adopt* on its own page, the last of the four in [the plan](plans/cpl_pathways_live_build.md). ② The title rule learns *UC 7 Course Pattern*, so College of the Desert 44854 and Diablo Valley 46431 leave the count too, to 19,992 ([#5675](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5675), with COBIx; high risk, because a database workflow runs that file). ③ The parts the walk never pressed (a course's outcomes chip, a row under Credentials, a hand-mapped bachelor's degree past its opening, the downloads, dark, a phone past three pages, the signed-in views), one by one; then the walk's own pull request (`scripts/pathways_walk.js`, which must open `/programs`; `pathways-walk.yml`; label `cobix-review`), once `settled()` stops waiting 45 seconds on a page with no figure cards. **Later, for Sam:** may pay from the Centers of Excellence show on pathways beyond the ironworkers'? Its reuse terms are not confirmed, so the career stop is built without pay.

On the front page, Moreno Valley's Emergency Management now stands in place of Santa Ana's Occupational Therapy Assistant.

## Moved from lanes/program-requirements-harvest.md (S880, sixth checkpoint)

- **ROUND 5 IS A DRAFT ([#5674](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5674)), nothing applied:** 549 of the 585 records at the five colleges that set one list for a department (Victor Valley, El Camino, Mt. San Jacinto, Sierra, Cañada), 2,666 outcomes, most at confidence 50 or 75. **NEXT:** two older tests that pin whole record files, COBIx's review, then its apply in a pull request of its own (`kb/migrations/2026-12-27_s880_plo_round_5.sql`). Its other 36 wait in `rechecks` (`kb/program_outcomes_leads.json`) with the 133 whose college prints none of their own, for the 2027-28 catalogs. None found at Mt. San Antonio (125); Southwestern (51) and Clovis (44) refuse the read, and nobody asks again; North Orange's 81 stay Sam's.

## Moved from lanes/skyview-ccr-interface.md (S880, sixth checkpoint)

⚠️ Session-by-session narrative for all of the above lives in
[`docs/ccr_atlas_lessons.md`](ccr_atlas_lessons.md) — this file states
current truth, so do not re-inflate it with a log.

## Moved from INDEX.md, *Update history* (S880, sixth checkpoint)

- **2026-12-26, S879 (Sky 879), sixth checkpoint, light:** the slide deck and its Cerritos ironworker pathway, the seal, the CPL type chips, 62 clearer labels and students per credential saved nightly are live; a nightly database check is in review. Handoff: `session_880_handoff.md`.

## Moved from lanes/my-college-action-page.md (S880, seventh checkpoint)

✅ **Folding My College into CPL Pathways, done S448** (Sam, 2026-10-21). The paragraph as it stood: `docs/cpl_pathways_lessons.md`, *Moved from the lane (S667 checkpoint)*.

✅ **#3412 on CPL Pathways (S669, 2026-11-16; `d-3412-built-s669`).** #3415: a chip beside a course's outcomes word opens the text on the card (the word still opens the panel). #3424: one Request Adopt chip per catalog-record course card (*Norco College and 4 more give CPL for this course*, region first) opening a multi-select panel that sends one request; `adopt_panel.js` is shared with `library/cpl-opportunity/`; "Create My College CPL Plan" replaces "View CPL Visual". **NEXT:** check that catalog records carry every could-adopt credential (#3424 merged Nov 17 and lifted the limit of four; the display build and apply were its next step).

✅ **The MAP Team Queue's exhibits with no credit recommendation, statewide (Sam, 2026-11-22, S705: *"yes, add the MAP team worklist for flagged exhibits"*; S708, #3695).** `kb/_build_exhibits_review.py` writes `no_cr` into `kb/exhibits_review.json`: every exhibit in `statewide_data.js` with no credit recommendation, one row per MAP id, with MAP's owner college from the verify file. Item `exhibits-no-cr` lists the colleges, most first, each opening its list in place, each id linking to MAP; the held cards are the fallback until the nightly rebuild writes the field. 71 ids on 68 of 3,085 exhibits at 19 colleges, two with no owner in the 2026-10-26 read (2026-11-22). DECIDED `d-exhibits-no-cr-statewide-s708`: every exhibit in MAP's statewide data, the MAP id the unit. Guards in `tests/exhibits_review_build_test.py` and `tests/map_team_queue.test.js`. **NEXT:** read the live count after the rebuild; `kb/_verify_map_exhibit_links.py --recheck` for the two ids with no owner.

**NEXT, My College:** ⓪ ✅ **Two figures, two names (Sam, sheet 6 card 5, 2026-09-30):** *Start here* reads *units not yet acted on* (`dormant_credits`, the MEASURES headline); *units waiting* stays with the articulated units in *Where you stand* (`articulated_waiting`). Guard: `tests/my_college_units_labels.test.js`.

*From the paragraph of 2026-08-25:* The lead figure is **ONE decision, not 300** — 98.8% of the 64,074 waiting units is Credit for Basic Military Service. […] ⚠️ `npm run a11y` passes this tab but loads static files with no Supabase, so it never paints either new row — the new markup adds no class, color or hex and inherits its neighbours, which is reuse rather than a measurement.

## Moved from lanes/skyview-ccr-interface.md (S880, seventh checkpoint)

**The header is being rebuilt (Sam, Dec 28: *"new mock of skyview looks lovely!"*, `r-skyview-header-one-look-night-and-day-sam-2026-12-28`):** one blue look by night and by day, white words, no boxes, a gold line under what is on, light menus, one row (`claude/skyview-header-s880`; no pull request yet).

**DONE (#5354, 2026-12-23):** SkyView opens on Pan; Move is one click; Esc lets go of a carried course; Undo (Ctrl+Z)
takes unsaved drops back one at a time; the closest zoom is four times closer.

**Citrus / College of the Desert shared control numbers (COBIx, 2026-12-02; S767).** The COCI list export files 110
College of the Desert courses under both colleges' names; live COCI lists Desert alone (12 of 12 sampled), and MIS CB
fall 2025 places 103 of the 110 at Desert alone. **The drop is pinned** to the 110 in
`kb/reference/coci_false_college_rows.json`, each with its evidence (COBIx's review of #4108). The ingest
(`drop_false_college_rows` in `excel_to_dashboard.py`) drops only listed numbers, takes live COCI's title for the five
stale Desert titles, and writes `kb/coci_false_college_rows_dropped.json`, the undo record. A Citrus + Desert number
off the list keeps both rows and becomes a hunt row through that file's `unlisted_pairs`. SkyView reads the same list
(`build_ccr_atlas.py` embeds it; `falseCollegeCns` in `prototype/ccr_universe.js`). The members and layout payloads
were not rebuilt; the next `kb/_build_ccr_universe.py` run after the daily regen carries the drop.

## Moved from INDEX.md, *Update history* (S880, seventh checkpoint)

- **2026-12-27 (Sky 879, a light saving checkpoint):** one SLOs card and one PLOs card, the Credit Recs share, the nightly database check, the Exhibits tab without its Queue and Progress pages, the December 26 Courses rulings as a file that waits for approval, and `main` mended after a missed test count ([handoff](session_880_handoff.md)).

## Moved from lanes/my-college-action-page.md (S880, eighth checkpoint)

**RULED (Sam, Dec 27, 7:58 AM PT): the live pages are built to match the mock** (`r-build-the-live-pathways-pages-sam-2026-12-27`), and at 11:36 AM PT, on the updated pictures: *"all the mocks with new headers looks wonderful!"* The mock's source, every view as a student and as a college: `prototype/cpl_pathways_every_view/` on `claude/cpl-pathways-run-s880`. It carries **Credit for Being You**, the CO's student portal, as one journey: CPL Pathways shows where a credential leads, and *Get credit* hands the student to the portal, where the request is made. The plan for the views after the front page: [`cpl_pathways_live_build`](plans/cpl_pathways_live_build.md) (#5660).

*The first item of its NEXT, before #5706:* Certification chips on a program's header and its course cards, approved ones and good candidates, with the certifications to request (`r-certification-chips-on-program-header-and-course-cards-sam-2026-12-28`): `library/adopt/adopt_more.json` holds 7,292 not yet evaluated, `adopt_ai.json` 63 that CPL-AI rated. Pictures go to Sam before a pull request.

**LIVE: a pathway opens on one page, drawn from start to end ([#5650](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5650), 1:39 AM PT, Dec 28; looked at live seven minutes later, wide and on a phone).** *Before college* comes first, then the apprenticeship, certificates, the associate degree, the bachelor's degree and the career. Each stop says what a student earns there and what carries on to the next, and none carries a number. The next step stands beside the drawing, with the credit the student's own training can earn and what to bring to the college. Any other program opens on the same page, with its courses, the credentials that count in them, and local general education under its own heading. Detail opens in a sidebar or a bottom bar, and each stop has its own link. **A course, *Get credit* and the list to take along are live too ([#5665](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5665), 5:14 AM PT, Dec 28; all three opened live three minutes later):** what the course teaches, the credentials that earn it and where else it is taught; what to bring and the last steps, Credit for Being You among them; one page to print for a counselor. With the live record out of reach a page says it shows a saved copy. Pay shows only on the ironworkers' page; a program nobody counted says so. Files: `cpl_pathways_way.js`, `cpl_pathways_course.js`, `cpl_pathways_list.js`, `kb/_build_program_ladders.py`; guards `tests/cpl_pathways_way.test.js`, `tests/program_ladders_test.py`.

## Moved from lanes/program-requirements-harvest.md (S880, eighth checkpoint)

- **Counted again (live, 19:05Z, Dec 28, `kb/status/commons_data.json`), before round 5:** program outcomes on 17,011 of 20,282 active programs, from 15,317; course outcomes on 70,079 of 88,735 courses, from 56,686 when the run began; catalog records on 18,458 programs. With round 5, 18,975 of the table's 20,049 records hold outcomes (19:28Z). Fifteen colleges hold no course outcomes, from 26. By college: the plan.
- **EIGHT CATALOG RECORDS are LIVE ([#5651](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5651); read back at 2:27 AM PT, Dec 28, #5658):** four at San Francisco and four at Skyline. San Francisco's 45768 (Cal-GETC) left the program count with 54 more general education patterns (#5670, [CPL Pathways](reference/lanes/my-college-action-page.md)). All 142 programs with no record there have a verdict (`kb/reference/programs/catalog_check_round_s880_2026-12-28.json`): 129 are not in the current catalog. **NEXT:** the same check at Ohlone (48) and Mt. San Antonio (45).

## Moved from lanes/common-subjects-reference.md (S880, eighth checkpoint): the statewide MUSC, VNRS and ACCT moves

**OPEN (S793): Sam's statewide MUSC, VNRS and ACCT moves, one PR per subject in that order** (Sam in session, 2026-12-11, confirming the Dec 10 list, `APPROVED_MOVES.md`, and, directly for the first time, the unfold rule that had only been relayed; `kb/reference/subjects_statewide_acct_vnrs_musc_2026-12-10.csv`). Scope: every CLEAR row except Citrus MUS, plus only the 16 MIXED rows named; never file by local code alone; the plain-"Music" MUSC colleges stay out; unfold and await the re-mint, exempting the top 500, the pinned-ready and C-ID/CCN members; net out the Nov 28 re-mint; check WEXP members against the WEXP holds; never change a local subject code; COBIx reviews each PR.
- **MUSC:** the 16 college decisions and the unfold are live (#4578, #4581, S795): verbatim in [`common_subject_code_tab_lessons`](common_subject_code_tab_lessons.md), *Moved from the lane (S850)*; its second apply is NEXT (2) below.
- **VNRS:** #4579 merged (`5b709ab9`; 25 decision rows, md5 `b76d5b8d196c584a226da3cbea803470`; `kb/migrations/2026-12-11_s793_subjects_vnrs_moves.sql`, not yet applied). #4594's dry run: 70 to unfold, 0 held, 55 exempt (125 courses sit in other-discipline folds because `merge_into` is followed to the root).
- **ACCT:** last; #4594 (merged 2026-12-11) carries the full 567-id top-500 union and its dry run, 191 to unfold, 46 held, 249 exempt; its 31 WEXP members are checked against `kb/subject_title_hunt/20261207_common_picks_sam_rulings_wexp.csv` (it carries out the Dec 1 Accounting ruling, S744 item 3 below).
**NEXT, one `.apply` file at a time:** (1) done: `daily-dashboard` run 48855776356 passed, and all 54 Commercial Music M-IDs read MUSC, so `_build_disc_to_modal_subj4` omits the discipline (one code, no collision) and the test's `in (None, "MUSC")` stays as written; (2) a second MUSC apply for the 5 new unfolds #4594 found, on a fresh live read, with a hunt row carrying a recheck date; (3) VNRS's `.apply`, then its unfold per #4594; (4) ACCT's PR. The VNRS header on Crafton Hills VNUR/N is in (#4608, from `kb/_subject_unfold.py`); ACCT's PR rebuilds its stale outputs.

## Moved from lanes/cobi-dark-mode.md (S880, eighth checkpoint)

**S507 swept all 131 targets on main 157c3b39 (2026-10-28): 125 pass.** The six that failed shared one node, the funding tab's priorities title holding its statute link inside its `<summary>`; the link moved to the section's first line (Sheet 139 card 1).

## Moved from lanes/map-custom-reports.md (S880, eighth checkpoint): the August 2026 drop as it stood

**The August 2026 drop is one college (S651, plan v2 Q3 on #3111, comment 6875161191; `august-2026-transcribed-drop-pierce-s651`).** Statewide transcribed units fell on Aug 6 and Aug 7, 2026 (102,591, 93,289, 76,262 in `live_metrics.json` at `484e3242`, `2eb8a5e2`, `9ca3d9af`). Los Angeles Pierce College alone accounts for it (about 27,700, 17,943, about 1,400 transcribed units; students 1,787 to 332; apprentice students 163 to 0; loss 26,555 against a statewide net of 26,330); Workforce and Other and Apprentice fell, Military held flat. Our code and API parameters did not change. **NEXT:** the MAP team or Pierce can say whether it was a re-upload, a deduplication or a correction.

## Moved from INDEX.md, *Update history* (S880, eighth checkpoint)

- **2026-12-27 (S879, close):** the plan for the missing pieces run (catalogs, course outlines, written descriptions) and the closing handoff for Sky 880.

## Moved from lanes/my-college-action-page.md (S880, ninth checkpoint)

From *LIVE, AND VERIFIED BY SAM IN A BROWSER (2026-08-25)*. The first is superseded: since October 21 a pick lasts the visit and nothing is stored.

- ⭐ **A remembered choice is a NAMED SHORTCUT, never a destination** — true of the COLLEGE and of the ROLE, whose localStorage key is SHARED with the public page and the Fact Sheet drawer, so one pick steered every answer. Remembered, but CONFIRMED per browser-tab session.
- *The host owns the questions, the anchor and the thread* — owning only the questions is what made Sierra answer an LACCD page about RCCD: `convo` is module-level by design and `finish()` wipes the visible log, so the reader saw a clean conversation while eight stale turns still shipped.

## Moved from lanes/program-requirements-harvest.md (S880, ninth checkpoint)

From the catalog records of rounds one and two (San Francisco, Skyline, Mt. San Antonio, Ohlone): All 235 programs with no record at the four have a verdict (`kb/reference/programs/catalog_check_round_s880*_2026-12-28.json`): 199 are not in the current catalog. The three Cal-GETC certificates are general education patterns, outside the program count (#5670).

## Moved from lanes/library.md (S880, ninth checkpoint)

**S848 (2026-12-21): the public Library hero follows the photo's curve (#5192 merged).** The Library's story had no hug, so its lines ended at one straight edge, 7 to 122px off the curve; it now uses the shared hug in `library/story_hero.js` (36 to 40px at 950 to 2000px), and the white ring and edge fade left the Library and the Credential Catalog to match the funding hero (Sam: *"Match funding on all"*, the hero header type only). #5190 (S847, the hero's units follow Sierra's bar) merged in S850 after a one-line regex update in `tests/cpl_stories_frame_fit.test.js`; it keeps the shared hug and no ring.

## Moved from INDEX.md, *Update history* (S880, ninth checkpoint)

- **2026-12-27 (Sky 880, a full checkpoint that saves):** the missing pieces run is under way (outlines read, or being read, at eleven more colleges, none loaded yet), CPL Pathways is walked part by part and four breaks are mended, the deck gains its bridge and an interactive schema, 754 more Courses rulings wait for approval, and eight of Sam's rulings are filed ([handoff](session_881_handoff.md)).

## Moved from lanes/program-requirements-harvest.md (S880, tenth checkpoint)

- **PROGRAM OUTCOMES, four rounds, are LIVE: 1,888 records and 6,822 outcomes at 17 colleges** (files #5621, #5633; applies #5626, #5627, #5637, #5648; by college: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880, fifth checkpoint*). A round only adds, and its `_rollback.sql` takes it back. San Diego's 100 say *Set by the department for all its programs* (`outcomes_set_by_the_department`).
- **ROUND 5 IS LIVE (#5686, read back 19:28Z, Dec 28; files #5674, #5683):** 549 of the 585 records at the five colleges that set one list for a department (Victor Valley, El Camino, Mt. San Jacinto, Sierra, Cañada), 2,666 outcomes, most at confidence 50 or 75. Undo: `kb/migrations/2026-12-27_s880_plo_round_5_rollback.sql`. Its other 36 wait in `rechecks` (`kb/program_outcomes_leads.json`) with the 133 whose college prints none of their own, for the 2027-28 catalogs. None found at Mt. San Antonio (125); Southwestern (51) and Clovis (44) refuse the read, and nobody asks again; North Orange's 81 stay Sam's.
- **SIXTY CATALOG RECORDS are LIVE, in three rounds:** eight at San Francisco and Skyline (#5651, #5658), then seven at Mt. San Antonio and one at Ohlone ([#5700](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5700); undo in `kb/program_requirements_college/hand_filed_20261228_missing_2.json`). Every program there with no record has a verdict (`kb/reference/programs/catalog_check_round_s880*`). **Round three ([#5716](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5716), read back 04:39Z, Dec 29):** 5 at Golden West, 39 at Los Angeles Southwest (undo in `hand_filed_20261229_missing_3.json`); Glendale has none to load. **NEXT:** [#5722](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5722), a draft: San Diego College of Continuing Education's 13, then their load and one rebuild of the program pages for the 57; Ohlone's catalog prints outcomes for the nine records there that hold none.

## Moved from lanes/my-college-action-page.md (S880, tenth checkpoint)

⑤ The parts the walk never pressed (a course's outcomes chip, a row under Credentials, a hand-mapped bachelor's degree past its opening, the downloads, dark, a phone past three pages, the signed-in views), one by one;

## Moved from INDEX.md, *Update history* (S880, tenth checkpoint)

- **2026-12-27 (Sky 880, a second full checkpoint that saves):** all of Sam's Courses rulings are live (3,184, then his 40 moves), course outlines are live at eleven more colleges (8,305 outlines), 22 colleges' program outcomes are found, the College Collections header is on 26 public pages, and his rulings on official course text, C-ID approval and the evidence for an M-ID are filed ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, eleventh checkpoint)

- **2026-12-27 (Sky 880, a third full checkpoint that saves):** program outcomes are live on 788 more records at four colleges, CPL Pathways opens on its new front page and says how many of a certificate's courses count, Sierra's page carries the public blue header, links on the public pages rest with no underline, and Sam's Courses rulings are filed ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, twelfth checkpoint)

- **2026-12-28 (Sky 880, a fourth full checkpoint that saves):** program outcomes are live on 1,100 more records, 1,888 at 17 colleges in all; 2,510 drafted descriptions are live; a program in CPL Pathways opens on one page drawn from start to end; Sam's rulings on whole subjects count, so 76% of the M-ID courses score 85 or better; and the old Exhibits list is off its tab ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, thirteenth checkpoint)

- **2026-12-28 (Sky 880, a fifth checkpoint, light, that saves):** CPL Pathways has a search and a page for each college, and general education patterns are out of its program count (19,994 programs); an exhibit keeps its common name when MAP corrects its spacing; Sam reads the 301 M-ID titles 30 at a time, 114 approved, and fire and adaptive titles stay as they are ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, fourteenth checkpoint)

- **2026-12-28 (Sky 880, a sixth checkpoint, light, that saves):** Sam has answered all 301 M-ID titles, and 287 common courses take the title most of their courses use; the credit facts of 20,023 programs are built again, the 220 filed by hand among them; *Request Adopt*, the last of CPL Pathways' four parts, is live; round 5 of program outcomes is merged and waits for its load; and COBI's new front end is being built from the mock, on Sam's go ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, fifteenth checkpoint)

- **2026-12-28 (Sky 880, a seventh checkpoint, light, that saves):** CPL Pathways' full program list shows a low record's confidence and names the programs that earn no credit yet (14,088 of 19,992); round 5 of program outcomes is live on 549 programs; SkyView has one blue header by night and by day, and its map carries the day's titles; Sam defines CPL Pathways as all of the colleges' pathways, each course card with what is approved, what could be adopted and what could be requested; CVC and *Adopt* chips show at rest; and the newest asks lead the queue ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, sixteenth checkpoint)

- **2026-12-29 (Sky 880, an eighth checkpoint, light, that saves):** COBI's new front page is on for everyone, and the old one stays at `?front=old` until January 4, 2027 at least; CPL Pathways names the certifications that earn credit in a program, those a college could adopt and those it could be asked to evaluate; 278 courses left cards that held two courses, on Sam's three answers, with an undo beside the write; eight more catalog records are live at Mt. San Antonio and Ohlone; and the accessibility check measures every word where it stands ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, seventeenth checkpoint)

- **2026-12-29 (Sky 880, a ninth checkpoint, full, that saves):** 44 catalog records are live at Golden West and Los Angeles Southwest, and Glendale and San Diego College of Continuing Education are read; a certification that needs a graduate degree first is off *Request* in CPL Pathways and says so in the Credential Catalog; SkyView's map holds the 278 moved courses, and the 291 surest groups left are read by hand, 277 of them ready for Sam's yes; closing a course's details keeps the reader's place; and two checks run on every pull request where the short run had skipped them ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, eighteenth checkpoint)

- **2026-12-29 (Sky 880, a tenth checkpoint, full, that saves):** printed headings left the outcome lists of 700 course outlines at 13 colleges and 41 courses have their own list back; San Diego College of Continuing Education's 13 catalog records are live and all 57 of the night's show on the program pages; 78 drafted descriptions follow the moved courses; and five small faults in CPL Pathways are mended ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, nineteenth checkpoint)

- **2026-12-29 (Sky 880, an eleventh checkpoint, full, that saves):** 113 catalog records at eight colleges are live with their program pages, so 20,227 programs hold one; page words such as *Toggle* and *N/A* left the outcome lists of 859 course outlines at 14 colleges; program titles read in title case on every view of CPL Pathways, and the Credential Catalog's list reads whole at every width; and a branch that merges `main` no longer asks a college's site for pages already read ([handoff](session_881_handoff.md)).

## Moved from INDEX.md, *Update history* (S880, twentieth checkpoint)

- **2026-12-29 (Sky 880, a twelfth checkpoint, full, that saves):** 31 more catalog records and 38 mended ones are live, so 18,668 of 20,282 active programs hold one; 1,555 outcome lists at Foothill, Lake Tahoe and Madera read clean; 400 courses' outcomes read in November and held back by a one-kind load are live, so 70,329 of 88,735 courses show outcomes; and where a college prints none, a sister college's stand ready to show, labeled, on Sam's yes ([note](kb-notes/methodology-measure-agreement-before-a-sister-record-stands-in.md)).

## Moved from INDEX.md, *Update history* (S880, twenty-first checkpoint)

- **2026-12-29 (Sky 880, a thirteenth checkpoint, full, that saves):** outcomes stand on 71,607 of 88,735 courses after loads at thirteen more colleges, Santa Rosa and Cerritos last; 56 more catalog records are live, so 18,724 of 20,282 active programs hold one; 132 courses show the labeled outcomes of a college in their district; and the Exhibits list takes Sam's six changes, with past names that read as a record.

## S881, first checkpoint: moved from lanes/program-requirements-harvest.md

Four lines of the lane, as they stood on December 30, 2026:

- **Counted again (live, Dec 29):** program outcomes on 17,548 of 20,282 active programs at the last split, from 15,317; course outcomes on 71,907 of 88,735 courses; catalog records on 18,826 programs (20:24Z). Fifteen colleges hold no course outcomes, from 26. By college: the plan.

- **OUTCOME LISTS, CLEANED (Dec 29):** printed headings (700 outlines; #5732, #5735), a page's own words (859; #5739, #5741), and Foothill's run-on descriptions, Lake Tahoe's area lists and Madera's form words (1,555; [#5750](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5750), applied by #5751) no longer stand as outcomes. One rule for every reader and the load: `heading_only()` and `PAGE_BUTTON`. Lake Tahoe was read again (236 courses; #5753), and 400 courses a one-kind load had held back are live (#5756). Thirteen more colleges are loaded, Santa Rosa and Cerritos last (#5760, #5763, #5772). **NEXT:** the label before an outcome (*SLO1 -*) leaves about 3,400 lists (`kb/_outcome_labels_fix.py`); El Camino.

**curriQunet capture-only waves (S812, S813, read by S821n):** the paragraph as it stood, verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S821 checkpoint)*. Landing the four wave branches moves no count (`hunt-programs-capture-waves-unlanded-s821n`, recheck Dec 18). **NEXT:** a paid read only under tail mode (25 or more ready, or a hunt row frees a batch); Bakersfield 09247's pin waits on a person's confirm; Hancock 45970 Barbering stays blocked.

**Not complete yet, unblocked (S811, S812):** **DECIDED** `d-hand-read-batch-public-line-s811`; 102 hand-read records LIVE: verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S856 checkpoint)*.

## Moved from INDEX.md, *Update history* (S881, first checkpoint)

- **2026-12-29 (Sky 880, a fourteenth checkpoint, full, that saves):** the microcopy standard and its skill; CPL Pathways from a student's side; 3,352 outcome lists at 27 colleges without their own label; El Camino's outcomes; 41 more catalog records. The handoff is [`session_881_handoff.md`](session_881_handoff.md).

## Moved from INDEX.md, *Update history* (S881, fourth checkpoint)

- **2026-12-29 (Sky 880, a fifteenth checkpoint, full, that saves):** a program page says what a credential earns; the Credential Catalog, the front page and the sign-in boxes in fewer words; 61 more catalog records; El Camino's 81 rows put right. The handoff is [`session_881_handoff.md`](session_881_handoff.md).

## Moved from INDEX.md, *Update history* (S881, fifth checkpoint)

- **2026-12-29 (Sky 880, a sixteenth checkpoint, full, that saves):** College Collections and CPL Pathways in fewer words; letters a page broke made whole in 83 outcome lists; 59 records that look like another program's page found and in hand. The handoff is [`session_881_handoff.md`](session_881_handoff.md).

## Moved from INDEX.md, *Update history* (S881, ninth checkpoint)

- **2026-12-29 (Sky 880, a seventeenth checkpoint, full, that saves):** one answer on a credential from the page and from Sierra; no page waits without end; a refresh that stopped the database, and the rule it leaves; rounds 12, 13 and 15 of the missing catalog records. The handoff is [`session_881_handoff.md`](session_881_handoff.md).

## Moved from INDEX.md, *Update history* (S881, twelfth checkpoint)

- **2026-12-30 UTC (Sky 880, an eighteenth checkpoint, full, that saves):** the refresh that writes only what changed, proven on every college; 102 catalog records at 13 colleges and 47 read again; Sierra's exhibit search in 76 ms. The handoff is [`session_881_handoff.md`](session_881_handoff.md).

## Moved from INDEX.md, *Update history* (S881, thirteenth checkpoint)

- **2026-12-30 UTC (Sky 880, a nineteenth checkpoint, full, that saves):** 57 catalog records at eight colleges, 81 records checked against their pages, no program above its own total, Sierra's program search in 16 ms, a recount at a third of its cost. The handoff is [`session_881_handoff.md`](session_881_handoff.md).

## Moved from INDEX.md, *Update history* (S881, fourteenth checkpoint)

- **2026-12-30 UTC (Sky 880, a twentieth checkpoint, full, that saves):** 61 catalog records at 14 colleges, Sierra's count of colleges worked out in code, and 1,540 courses that programs name and our course list lacks. The handoff is [`session_881_handoff.md`](session_881_handoff.md).

## Moved from INDEX.md, *Update history* (S881, fifteenth checkpoint)

- **2026-12-30 UTC (Sky 880, a twenty-first checkpoint, full, that closes):** a printed common course number finds its card at every college, Sierra names the credit already on record, 44 more catalog records, the missing courses plan past its second step, and Sam's words on the SLO and PLO lists. The handoff is [`session_881_handoff.md`](session_881_handoff.md).

## Moved from INDEX.md, *Update history* (S881, sixteenth checkpoint)

- **2026-12-30 UTC (Sky 881, a first checkpoint, full, that saves):** CPL Pathways as one pathway for every view, with a page for each credential and its evidence; 165 programs that show the state's course list where the catalog record held none; the Adult Ed page that follows MAP each night; each unique learning outcome once, on its way. The handoff is [`session_882_handoff.md`](session_882_handoff.md).

## Moved from INDEX.md, *Update history* (S881, seventeenth checkpoint)

- **2026-12-31 UTC (Sky 881, a fourth checkpoint, full, that saves):** a program with no catalog record shows the state's course list; the statewide outline's objectives on 898 common courses at 72 colleges; outcomes for 128 programs at 28 colleges; 43 more catalog records; 125 records read from another program's page, one verdict each. The handoff is [`session_882_handoff.md`](session_882_handoff.md).

## Moved from INDEX.md, *Update history* (S881, eighteenth checkpoint)

- **2026-12-31 UTC (Sky 881, a fifth checkpoint, light, that saves):** CPL Pathways under its own header, with a path back to COBI; the Credential Catalog's open figures that filter; the 58 re-reads done and shown; 507 added courses on the College Courses list; course objectives and SLOs named the next Collect push. The handoff is [`session_882_handoff.md`](session_882_handoff.md).

## Moved from INDEX.md, *Update history* (S881, nineteenth checkpoint)

- **2026-12-31 (Sky 881, a ninth checkpoint, that saves):** course objectives and SLOs of eleven colleges live; Sam's ten local subject codes and four subject decisions; complete pathways on CPL Pathways' front page; COBI's blue masthead on the Library's pieces, the Fact Sheet and the Adult Ed page; 103 program outcome lists on `main`, next to go live. The handoff is [`session_882_handoff.md`](session_882_handoff.md).

## Moved from the handoff (S881, nineteenth checkpoint)

- **In no lane yet.** A page names the code an outline carries where it is another (#6095), and the program page, syllabus or SLO list where a course's outcomes were printed (#6041, #6082). Program pages drop a note that the full outcome list has answered (#6078). The Priority List counts what each college holds and what COBI holds in one job, with a *Waits on* filter (#6085). From COBIx: each stage of a complete pathway with a source for each gap (#5977), and the C-ID fold list refreshed every night (#5976). The chat's own course table (`chatbox_college_courses`) keeps College of the Desert's 110 rows under Citrus until its next refresh.
- **Decided:** the eight subject rows of December 16 are not filed. Sam's *"d1 yes"* names none of their four codes, and each code already shows the agreed subject.
