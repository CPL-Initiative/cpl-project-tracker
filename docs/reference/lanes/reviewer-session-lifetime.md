---
title: "Reviewer session lifetime & scope — lane state"
created: 2026-08-28
updated: 2026-12-25
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Reviewer session lifetime & scope

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** what "signed in" means, how long it lasts, and which browser tab has it.

**Kept elsewhere:** who may sign in and what the team phrase opens are in [`org-phrase-scope-auth`](org-phrase-scope-auth.md). The
story is in [`session_credentials_lessons`](../../session_credentials_lessons.md). **History:** this lane as it stood before the sweep,
in [`roadmap_archive_12`](../../roadmap_archive_12.md).

## Status

- ✅ **One keeper, `cpl_session.js`,** renews the sign-in for every tab and announces `cpl-session-changed`. Since #4192 it is the only
  refresher; the other modules ask it.
- ✅ **A sign-in lasts 30 days in the browser,** counted from the first sign-in (`MAX_SHARED_AGE_MS`). A tab left open renews itself
  past that. What a sign-in opens is decided in the database at each call, so removing an address closes it at once.
- ✅ **One sign-in covers every open tab.** `localStorage` holds the shared copy and each tab keeps a mirror. A mark on each tab tells
  a new tab from a signed-out one.
- ✅ **The emailed link returns to the view it was asked from,** in another browser too (#2779, #3890). A typed search or an open side panel starts fresh.
- ✅ **Opening the link spends nothing** (#4198). The page `#signin-confirm` shows the email and one Sign in button, and the click does the one check.
- ✅ **The code box survives a wrong code and a redraw** (#4599), for 15 minutes, with *Use a different email* to start over.
- ✅ **A funding sign-in whose access has ended says so,** in the CSM Workspace and on the funding tab, and offers *Ask an approver*. An
  approval clears the note without a reload.

## Decided (Sam)

- **30 days, for everyone** (2026-11-09): *"30 days sounds good."* `sam-sign-in-30-days-2026-11-09`
- **The confirm page is a solid card with a filled Sign in button,** an exception to underlined-word controls (2026-12-11).
  `r-signin-confirm-filled-card-sam-2026-12-11`
- **The card never traps a reader:** Close, Escape and a click outside all leave it (2026-12-11).
  `r-signin-confirm-never-traps-sam-2026-12-11`
- **The link returns to the view, not only the tab** (2026-11-04).

## What we learned

- **A tab that gates on a sign-in listens for `cpl-session-changed`.** One that decides once, when it draws, stays signed out until a reload.
- **Read the session when you write, never from a copy made at load** ([note](../../kb-notes/methodology-a-rotating-credential-cannot-be-cached.md)).
  One dead token explained three separate reports in one evening.
- **Only a definite 400 or 401 ends a session.** A failed connection must not cost a person their work, and reading must not delete.
- **`sessionStorage` belongs to one browser tab,** and the emailed link opens a new one. A test with a single window cannot see this fault;
  `tests/cpl_session_return_tab.test.js` runs two.
- **Set a repeating check from its answer, never from the redraw.** A second identical answer redraws nothing, so the check stops.

## Next

1. **Sam's live test:** ask for a code, type a wrong one, and see that the box stays. No result is recorded.
2. **The code box gives up after 15 minutes** (`PENDING_TTL_MS`), and the server may still take the code. Match the server's setting or
   let the server decide (COBIx, #4599).
3. **One round trip in a real browser:** sign in, see the other tab sign in, save on Admin, sign out, and see both stay out.
4. Optional: keep keyboard focus inside the confirm card (COBIx, #4609).

**Tests:** `tests/cpl_session*.test.js`, `tests/reviewer_signin*.test.js`, `tests/signin_*.test.js`, `tests/session_one_refresher.test.js`,
`tests/cpl_funding_access_ended.test.js`.
