---
title: "Roadmap Archive, part 12"
created: 2026-12-25
updated: 2026-12-26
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

**BUILT (S879, 2026-12-25): the nightly click-through walks College Collections** (`scripts/commons_clickthrough.js`, `.json`; it had waited for the old front page's sidebar, gone since #5496). It presses every key number and AI Assist link from a clean visit and checks that each opens what it names, on the first screen, with the count its written rule says. It found that a pressed number left its list far below the screen: the press now lands on the list's heading (`onScreen`, `goes` in `commons_canonical_lists.js`). **BUILT (S879, 2026-12-26): every key number opens what it counts** (Sam, Nov 5). One rule per filter counts the number and shows its rows (`QUEUES` and `inQueue` in `commons_canonical_lists.js`), so the two cannot disagree. Two filters read `kb/status/commons_filters.json`, which the deploy builds and nothing commits (`kb/_build_commons_filters.py`). Local subject codes with courses held are a list inside the Subjects card, `#commons/lists/held_codes`: 1,345 practicum, seminar and like courses that no code releases. One figure stays plain, the MAP wordings that differ from ACE's text, since only its count is on file. The skills goal now counts both issuer files. `tests/cc_numbers_open_what_they_count.test.js` guards all of it. No list's details print an internal name: `cleanDetail` drops it, and `tests/cc_no_internal_names.test.js` reads every row (65 subjects' notes had one). **NEXT:** a rule per kind of title (practicum, seminar, fieldwork) would release the held courses; count them by kind, then ask Sam once. The old walk's record: [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*.

## Moved from lanes/commons.md (S879, the Vision Statement)

**LIVE (#3893, S736; S746): the lightning round, `#commons/subjects/rapid`:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a session-start read of `procedure_note` rows with act true.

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
