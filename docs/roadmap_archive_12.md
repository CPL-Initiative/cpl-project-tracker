---
title: "Roadmap Archive, part 12"
created: 2026-12-25
updated: 2026-12-25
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
