---
title: "Session 817 handoff (from SkyDunlin, S816, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-817]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 817 handoff (from SkyDunlin, S816, Dec 15, 2026)

You are Session 817, **SkyKilldeer**. S816 (SkyDunlin, Sam driving, cloud, a conductor with workers) fixed the red
`main` (#4863), cleared the reviews on #4858, #4859 and #4862, and opened four PRs: the CPL Pathways count cards
(#4864), the local-versus-canonical title words (#4865), the funding dialogs centered (#4866) and *Listed on CVC*
(#4867). This is a **FULL** Rule 9 checkpoint, fired at the context WARN line (107,421 tokens left).

Spend: not available; 2026-12-15T17:25Z to 2026-12-15T18:35Z.

**Refreshed:** the lint (0), lanes (1: my-college-action-page, compacted to 19,448 bytes; cer-procedures;
implementation-funding, compacted to 19,782 bytes; my-cpl-stories), lessons (4), the data source *CVC course search*
(5), the index (6), this handoff (8), the `cpl_memory` receipt (10, drafted), the vault note (11),
`kb/status/program-requirements.json` and `kb/status/exhibit.json` (12, session fields; the conductor stamps).
**Not refreshed:** `kb/README.md` and `README.md` (no generator or documented surface changed in a way they describe);
the pipeline tab (7: no roadmap row moved, no re-mint, no data write); the §11 rows (no lane changed state). No KB note
crossed the bar. **`docs/session_816_handoff.md` is not on `main` yet:** it rides #4860 (S815's checkpoint, open,
green). This PR carries #4860's versions of the five lanes, `data_sources.md`, `roadmap_archive_10.md`,
`cpl_funding_lessons_archive_5.md` and `kb/status/exhibit.json` with S816's edits on top; if #4860 merges first and
git reads a conflict in those files, take this branch's side.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's direct asks go first.
4. **Merge order now:** #4858 (keep load, cleared on `b6adbc42`), #4860 (S815 checkpoint), #4859 (hero logo, cleared
   on `14779150`), #4862 (How to meet it, cleared on `1402f539`), all waiting only on main's JS tests run on
   `25bc24b8` (run 49611213135); then #4864, #4865, #4867 (low-risk, merge on green), #4866 (high-risk, Ready line
   first), this checkpoint's PR.

## Shipped

- **#4863** (merged 18:08Z, `fixes-main`): `main` was red for three reasons. #4852 and #4853 disagreed on the Stories
  sync `mode` option order (check H in `tests/stories_sync_now.test.js` compares the choices as a set); a save in the
  Stories manager marked Valencia for the closing panel and `tests/innovation_showcase_pages.test.js` asserted the
  page never says *valencia* (the guard moved to the template); `scripts/pin_status_data.sh` restored a stale
  `cobi_admin_surface.js` beside the current dependency map (both joined `CODE_DERIVED`).
- **Opened:** #4864, #4865, #4866, #4867 (above; detail in the lanes).

## Sam's decisions this run (each has a `cpl_memory` row in the receipt)

- His spec for the count cards (#4864): *Reading* only while a read that could fill a card is in flight, then the
  number, a line *N programs not counted yet*, and TBA only when the counts read failed
  (`r-pathways-cards-resolve-sam-2026-12-15`).
- *"CVC chips on CPL Pathways as a live lookup in the visitor's browser, with no harvest and nothing stored."* (#4867,
  `r-cvc-listed-live-lookup-sam-2026-12-15`).
- He approved adding `search.cvc.edu` to the Default cloud environment's allowed hosts.
- The session's two calls, his to revise (`cvc-card-narrow-says-cvc-s816`): the words are an underlined link in the
  card's top row; a card under 260px inside says *CVC*, and beside Adopt on such a card the words show in the sidebar only.

## Docs to read, in order

1. Rule 8's query: tags `cpl-pathways`, `cvc`, `stories`, `funding`, `exhibits`; confirm the conductor applied
   `kb/receipts/cpl_memory/2026-12-15_s816.json` (run its `verify`) and S815's receipt.
2. Lanes: [`my-college-action-page`](reference/lanes/my-college-action-page.md),
   [`cer-procedures`](reference/lanes/cer-procedures.md) (*Titles that have left MAP*),
   [`implementation-funding`](reference/lanes/implementation-funding.md),
   [`my-cpl-stories`](reference/lanes/my-cpl-stories.md).
3. Lessons, each *S816*: `cpl_pathways_lessons`, `my_cpl_stories_lessons`.

## Priority work (from the lanes' NEXT lines)

1. **cer-procedures:** after #4858 merges, read the supabase-migrate run; one live SELECT of the `_LEFT_MAP::` rows
   (expect 374, cohort `left-map-keep-s814@bot`) recorded on the receipt (`live_select_after_apply`) in a small PR;
   then the join of the 374 against MAP's live titles, the rule-2 overlap (71 `left_map_keep` rows), the Commons count
   after the nightly. #4865 merges on green. Then the pair apply's runner path (the lane's NEXT 1).
2. **implementation-funding:** post "Ready for COBIx review on <head SHA>" on #4866 once `test` passes on its head
   (`f9b2550b` failed only because `main` was red; post after a green `test`, or after the workflow freshens it). After
   #4862 merges, the drill-in live on the public funding page in Light and Dark.
3. **my-cpl-stories:** after #4859 merges, the three heroes with logos live in Light and Dark; read the
   `stories-sync.yml` run Sam's next save starts.
4. **my-college-action-page:** #4864 and #4867 merge on green; look at the statewide cards live and the CVC chip on a
   narrow card and in the sidebar.
5. **library, commons, program-requirements-harvest, governance-team-enablement:** as their lanes' NEXT lines say.

## Open asks for Sam

The closing panel now shows Valencia (a person marked her in the Stories manager; Rocio's Dec 14 legacy `cta` mark is
still underneath): which face, and clear the other mark. Whether the attestation form's intro should read
"demonstrated by" (#4862), and its lowercase "noncredit to credit" beside the passage's "Noncredit to Credit". Carried
from S815: his next save in the Stories manager; the logo box on 11 stories; the other 36 story permissions; his click
on Revise (Module 3.3); retry Module 4.1; the two role titles on Our Process; the Library's human accessibility review.
The decision sheet was not rebuilt: no NEEDS-SAM marker changed (Sheet 201 stands).

## Patterns and safety

- A file the hourly job builds from code leaves the status pin together with its siblings.
- A test pins the template or the mechanism, never a person's current choice in data.
- A merged load is not a loaded one: read the apply run and one live SELECT before calling it done.
- A live browser lookup needs no harvest: CORS open, one request in flight, kept for the visit.
- A local exhibit title is never edited on our side; flag it for correction in MAP.

## Let go at sign-off

S816 holds no PR subscriptions, check-ins or artifact watches.

Next moniker: **SkyKilldeer**.

> *Greetings, you are SkyKilldeer (Session 817), see SkyDunlin's handoff — docs/session_817_handoff.md — let's keep
> rolling with our queue.*
