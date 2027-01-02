---
title: CourseControlNumber Re-mint — Decisions & Lessons
date: 2026-05-22
prs: [83, 84, 85]
tags: [remint, decisions, knowledge-base, m-id, c-id, ccn, curation, supabase, over-merge, atomic-land]
artifacts:
  - kb/remint_out/alias_map.json
  - kb/remint_out/VALIDATION_1c.md
  - kb/remint_out/promotions.json
  - kb/promotions.json
  - kb/_remint_apply.py
  - kb/_remint_apply_articulations.py
  - kb/_remint_apply_clusters.py
  - kb/_remint_dryrun.py
  - kb/remint_dryrun/report.md
---

# CourseControlNumber Re-mint — Decisions & Lessons

A reference write-up of what we did on 2026-05-22 to re-key the entire minted
identity layer, why each decision came out the way it did, the validation
methodology, and what to reuse next time. Pairs with [`CLAUDE.md`](../CLAUDE.md)
(the operational rules — see Rule 7 and §10) and [`kb/README.md`](../kb/README.md)
(the schema).

## TL;DR

- We re-keyed all **72,481** old `M-ID SUBJ NNN` ids into CCN-shaped 4-character
  surrogates (corroborated `SUBJ M####` all-digit, e.g. `ELET M1001`; stand-alone
  `SUBJ M####` with band+digit+2 letters, e.g. `ABDY M10AA`).
- We rebuilt memberships at **College + CourseControlNumber** granularity so each
  member carries its own official `C-ID/CCN`. The lossy `(subject, number)` +
  title-Jaccard join is gone.
- We captured the 2,083 over-merge splits in a new `kb/promotions.json` so Phase
  A/B in `export_unified_courses()` consolidates **exactly**, not by scanning
  member CIDs (the new memberships are remnant-only and carry none).
- We landed producer (kb) and consumer (`export_unified_courses`) in **one
  commit**. Coupling is real: new consumer + old kb collapses Phase B to 0 and
  member rows to 76 (verified).
- The "Articulations by Unified Course" card now leads with C-ID identities;
  total adoption leverage dropped 64,732 → 47,994 — that's **over-merge
  double-count removal**, not signal loss (`POLS 110` lev 72 unchanged; the
  duplicate over-merged M-ID for the same exhibit collapsed away).
- M-IDs are now **stable identifiers**. No more bulk renumbers (CLAUDE.md
  Rule 7). Old → new alias preserved in `kb/remint_out/alias_map.json` for
  rollback and provenance.

## The problem we were fixing

Before the re-mint, an M-ID's membership was a list of `(subject, course_number)`
pairs. That key is **globally ambiguous**: "MATH 31" is Plane Trig at one
college, Pre-calc at another, "Undergraduate Research Experience" at a third.
Two bugs flowed from that:

1. **Lossy member-join.** When `export_unified_courses()` showed an identity's
   member college courses, it fetched every raw row with that `(subject,
   number)` and re-applied a title-Jaccard ≥ 0.5 filter to discard obvious
   mismatches. The filter caught the worst cases but lost precision at the
   borderline.
2. **Over-merge inflation in adoption leverage.** A given M-ID's
   `colleges_offering` was the union of colleges teaching ANY same-(subject,
   number) course passing the loose title filter. For common titles like
   "American Government and Politics" — which most colleges teach with C-ID
   `POLS 110` — the M-ID then double-counted the C-ID colleges, **inflating
   adoption leverage on the M-ID** even though those colleges already
   officially taught the C-ID version.

The visible symptom was that the headline "Articulations by Unified Course"
card's top-50 was led by **over-merged M-IDs** (`POLS 188` lev 110, `ECON 146`
lev 98, etc.) — duplicates of the real, authoritative C-ID identity rows
sitting further down the same list.

## The fix in three layers

1. **Identity keys** — rename old `M-ID SUBJ NNN` to CCN-shaped surrogates so
   the key family is honest and won't collide with official C-IDs/CCNs.
2. **Memberships** — rebuild at College + `CourseControlNumber` granularity,
   each member carrying its own `(college, control_number, subject,
   course_number, units, credit_status, top_code, official_C-ID/CCN)`. The
   member-join becomes exact.
3. **Promotions manifest** — for each title that has both a minted remnant
   (rows without an official id) AND official-bearing members (rows carrying
   `C-ID:ACCT 110`, `CCN:ANTH C1000`, …), emit a `promotions[new_id]` entry
   recording the remnant + the per-target official members. Phase A/B
   consolidation reads this directly, no member-CID scan.

## Decisions, with the reasoning that locked them

### Numbering format

- **Corroborated** (≥2 colleges sharing the title) → all-digit `SUBJ M####`.
  Mirrors CCN's `SUBJ C####`: leading digit is the band (`9` noncredit /
  `1` credit), next 3 are the within-(subject, band) sequence. Max
  corroborated bucket is **496** (well under 1,000), so 3 sequence digits fit
  with comfortable headroom.
- **Stand-alone** (1 college) → `SUBJ M####` where the trailing 2 characters
  are **letters**. The 1,432 max stand-alone-per-bucket overflows 1,000, so we
  needed more than 3 digits OR a different encoding within the same 4-char
  width. Sam's `99AA` idea (band + 1 sequence digit + 2 letters) gives
  10×26×26 = **6,760** combos per (subject, band) — ~4.7× headroom — while
  keeping the code 4 characters. Bonus: the trailing letters are the visual
  tell that distinguishes stand-alones from corroborated codes.
- **The leading `M`** sits where CCN puts its `C` (Course Type Identifier).
  That collision-safety is the entire point: an M-code must **never** be read
  as an official CCN. We considered `Ms` (minted-singleton) for stand-alones
  but rejected it in favor of the cleaner 4-char family where letters carry
  the singleton signal.

### Banding strategy

- We band by **`credit_status` only**: `9` = noncredit / noncredit-enhanced,
  `1` = credit. We do NOT use the full CCN band semantics (`0`
  non-transferable, `1`/`2` lower-division, `3`/`4` upper-division, `9`
  noncredit) because we don't reliably have transferability /
  degree-applicability data for every course. Honesty over false precision.
- The `1` is non-semantic for now (no transferability claim). The `M` prefix
  itself already disclaims CCN equivalence.

### Synthetic 4-letter subject (SUBJ4)

- There is no public authoritative CCN 4-letter subject-abbreviation list (as
  of 2026-05). So we **synthesize** SUBJ4 deterministically from the modal
  local subject code among a title cluster's members (`re.sub("[^A-Z]","",
  upper)[:4]`, with a `MISC` fallback). Document loudly that this is **our**
  surrogate map, not a CCN claim.
- The synthesis canonicalizes local variants: `MTH`/`MAT`/`Mathematics
  (MATH)` all collapse to `MATH`; `MEDS`/`ALH`/`MA` collapse to `NURS`. That's
  the intended cross-college consolidation. A few looser folds (e.g. `PSYC`
  into `CHDEV` for some clusters) are the **pre-existing** title-grouping
  over-merge — already flagged via `subject_spread` / `over_merged` on the
  identity. The re-mint neither introduces nor worsens it.

### File the live rulings first (S879)

A press on a job round (College Collections) is a live `kb_curation` row that names today's M-IDs, so a re-mint strands
it unless it is filed first. Each reader below names the rows to read; run it with `--live rows.json --write`:

- `kb/misfile_rulings.py`: the common courses to move, split, keep, or list under another subject too.
- `kb/fold_rulings.py`: the held C-ID pattern folds to fold or keep, and the emptied M-IDs to retire or keep.

Then run `python3 kb/_build_cid_pattern_folds.py --refresh`. It carries the fold rulings out, and the M-IDs ruled *retire*
stand in the fold file's `ruled_mids`, for this re-mint to retire.

### Atomic land (producer + consumer in ONE commit)

- The kb re-key (producer) and the `export_unified_courses()` rewrite
  (consumer) are coupled by the data model. **Either alone is broken:**
  - **New export + OLD kb** → memberships have no `control_number`, no
    `promotions.json`, so Phase B collapses to 0 and member rows collapse to
    76 (verified in the validation harness).
  - **Old export + NEW kb** → Phase A's member-CID scan finds nothing (new
    memberships are remnant-only), so consolidation silently stops.
- Therefore the land is **one git commit** on the branch (`6555918`),
  followed within the same window by the gated Supabase re-key. The window
  must close before the next daily cron (10:17 UTC), since the workflow runs
  `_apply_curation.py` BEFORE export — a cron firing mid-window would pull
  old-keyed Supabase rows back over the re-keyed git overlay.

### Register the alias map before the post-apply chain

- A re-mint adds its alias map to `ALIAS_MAPS` in `kb/alias_chain.py` (the one
  declaration of the chain) **before** `kb/_post_apply_chain.py` runs, and in
  the same commit as the re-keyed files. The chain's re-key steps resolve ids
  through `ALIAS_MAPS`, and `kb/_flags.py` `load_flags()` compares each course
  flag file's `_ids_current_through` stamp with the last map there: a file
  stamped before it is set aside until the daily build rebuilds it (COBIx on
  #3519). A map registered late leaves the old flag files in force over the
  re-keyed ids, and a re-mint reuses slots, so a flag would hide a live card.
- **Rebuild the era-keyed flag files in the apply PR (COBIx on #4404, S784, 2026-12-08).** Do not leave them to the
  daily build: rerun `kb/_build_not_applicable.py`, `kb/_build_inactive_cards.py`, `kb/_build_retired_cards.py` and
  `kb/_build_noncredit_mirror_pairs.py` after registering the map, and commit their output with the re-keyed files
  (WEXP A1 #4320 and A2 #4404 both did). `kb/_wexp_remint.py`'s "Next:" message names them (`FLAG_BUILDERS`, S785); another
  re-mint script's may not.
- **The daily build's own files hold the old ids until its next run (S862, 2026-12-22).** `unified_courses_members.js` and
  `credential_reference_data.js` carry no era key, and a freed id may already be another card's (22 of 235). Read them
  through `alias_chain.catch_up` (or `lagging`), as the flag builders, the side by side and the confidence scorer do.

**Then refresh the C-ID pattern folds (S879):** `python3 kb/_build_cid_pattern_folds.py --refresh`, once the members file
carries the new numbers. `kb/reference/cid_pattern_folds.json` names M-IDs, so each re-mint leaves some of its rows on a
number that is gone; nine re-mints passed before anyone ran it, and 66 folds stopped counting. The refresh follows the
alias maps and writes down which folds have landed. Until it runs, the Priority List's job *C-ID pattern folds not applied*
counts the rows that wait for it.

### Curation: alias, do NOT regenerate

- The 6 curated `M-ID` keys (plus the curated `UC-CUR-…` cluster) are the
  human-reviewed quality anchor. They are aliased through the same
  `kb/remint_out/alias_map.json` (old key → new key). We did NOT regenerate
  curation — that would lose human work.
- `merge_into` values were inspected — all pointed at the `UC-CUR-MPG029OM`
  cluster (not an M-ID), so no value rewrites were needed. The transform was
  purely a **key rewrite** in both the git overlay (`kb/coci_curation.json`)
  and the live Supabase `kb_curation` table.
- We required the abort condition: if any curated M-ID's new key were in
  `promotions.json` (i.e. the title was a split), we'd stop and ask. All 6
  were clean renames.

### Phase A/B sourced from `promotions.json` (not member-CID scan)

- The OLD model: an M-ID's members carried both CID-bearing and non-CID rows;
  Phase A scanned them, found one C-ID, Phase B folded the M-ID into that
  C-ID anchor (or synthesized an official row when ≥2 M-IDs agreed).
- The NEW model: memberships are **remnant-only** (CID-bearing rows are
  split out into the promotions manifest), so the member-CID scan finds
  nothing. Instead, `_row_official(r)` aggregates `promotions[i].official_targets`
  across the row's constituent leaf ids. Same downstream semantics (single
  agreed → `{cid: …}`; >1 → `{cid_conflict: […]}`; never consolidates
  conflicts), exact source.

### `UC_KB_DIR` / `UC_OUT_DIR` test seam

- We added two env-var overrides to `export_unified_courses()` so the
  validation harness could run it against the **preview** kb files and capture
  outputs in a temp dir, without disturbing live tracked files. Defaults
  preserve production behavior; they're unset in the daily cron.

## Validation methodology

The pattern we used and intend to reuse for large data re-shapes:

### 1. Measure-first dry-run

`kb/_remint_dryrun.py` measured the *distribution* of fates (rename / vanish /
split / orphan) before any apply work. It produced
`kb/remint_dryrun/{report.md, alias_map.json}` — a 9MB committed artifact that
let us answer "what changes?" without changing anything. Output:
**70,398 rename / 0 vanish / 2,083 split / 0 orphan**, with the 6 curation
entries all classified as clean renames.

### 2. Go/no-go output diff before land

`kb/remint_out/VALIDATION_1c.md` documents a side-by-side comparison of
`export_unified_courses()` outputs run against the **preview kb** vs the
**committed production baseline**. The criteria the user set:

- Phase B consolidation **must be ≥ old** (else the wiring is broken).
- Row counts and kind distribution explained.
- Members.js identities + member-row counts diffed.
- Spot-checks: a known anchor fold (`ACCT 110` ← N M-IDs); a remnant
  (`ACC M1004`); a synthesized official row; an exact member-join
  faithfulness sample.
- Headline re-rank confirmed as expected, not a surprise.

Result: Phase B 209 → **288** (up), 896 → **1,323** M-IDs consumed (up). 297/300
sample identities had member-row counts matching their `coci_minted_memberships`
entries to the row; 3 off-by-one from raw `CourseControlNumber` duplicates +
the intentional `(college, code, title)` dedup. Verdict: GO.

### 3. Fresh-read safeguard for shared systems

Before the Supabase re-key we did a **fresh** `SELECT` and counted rows. That
caught a 6 → 7 drift: `map@rccd.edu` had added an `M-ID AELE 100`/discipline
curation entry **after** the morning `_apply_curation.py` sync but before our
write. We synced git from Supabase, re-ran the dry-run to confirm the new
entry was a clean rename (`AELE 100 → ELET M1001`), then proceeded.

Generalize: **never write to a shared system from a stale snapshot.** Always
read fresh at write-time, alias every old key in the read, abort if anything
maps to a class we said we'd halt on.

### 4. The C-ID extractor `MUST-FIX`

While preparing the dry-run, the user spotted doubled-number C-ID targets
(`AG-PS 104 104`, `AG-EH 108 108 L`) from the raw `CIDNumber` column. Pulling
on that thread surfaced three distinct defects in the column:

| defect | example | repair |
|---|---|---|
| doubled course-number token | `AG-PS 104 104` → `AG-PS 104` | collapse consecutive dup tokens |
| multiple C-IDs in one comma cell | `ENGL 110, ENGL 120` → 2 atomic targets | split on `,` |
| `000` placeholder number | `MUS 171 000` → `MUS 171` | drop `000` tokens |

`parse_cids()` in the dry-run + apply generator now validates every emitted
target against `CID_RE = r"^[A-Z]+(?:-[A-Z]+)? \d{2,4}[A-Z]?(?: [A-Z]{1,2})*$"`.
Legit variant suffixes (`L`, `X`, `S`, attached letters like `120A`) are
preserved. **Malformed targets remaining: 0.**

## The headline effect (case study)

Before the re-mint, the "Articulations by Unified Course" card's top entry for
AP US Gov was an **over-merged M-ID** (`POLS 188`, adoption leverage 110) — a duplicate
of the authoritative C-ID `POLS 110` (adoption leverage 72) sitting 5 rows below. The
M-ID's 110 came from counting the C-ID colleges via the lossy (subject,
number) union. The user might have read the card as "AP US Gov has 110 + 72 =
182 adoption opportunities" when the real number is closer to 72.

After the re-mint:
- `POLS 110` (C-ID) keeps adoption leverage **72**. The authoritative signal is untouched.
- The minted remnant for "American Government and Politics" — only the
  1 college teaching it without C-ID alignment — becomes `POLS M10AA` with
  adoption leverage **1**.
- The duplicate row vanishes from the top-50.

Total adoption leverage 64,732 → **47,994** (deflation **16,738**). Every bit
of that deflation is double-count removal traced to real over-merged identities;
C-ID adoption leverage on every credential we sampled is unchanged.

**Watch out** when communicating this externally: people who saw the OLD
top-50 may notice the headline number "drop." It's a correction, not a
regression. Lead with the C-ID rows that now correctly anchor the table.

## Files & artifacts (where everything lives)

| What | Path |
|---|---|
| Authoritative old → new alias | `kb/remint_out/alias_map.json` |
| Split manifest (Phase A/B input) | `kb/promotions.json` (and copy at `kb/remint_out/promotions.json`) |
| Split-manifest re-key (run after EVERY later re-mint) | `kb/_rekey_promotions.py` — `kb/promotions.json` is id-keyed and Phase A/B looks ids up exactly, so any re-key that skips it silently severs the official-ID fold evidence (Session-40 root cause, `docs/official_id_fold_scope.md`; receipts under `kb/promotions_rekey_out/`). The id-keyed artifact classes that must move together at every re-key: memberships · articulations · curation + its Supabase mirror · **promotions** · **CR/NC mirrors** (`kb/_rekey_crnc_mirrors.py`, step `crnc-mirrors` of `kb/_post_apply_chain.py` since 2026-09-04 — the class the chain was missing when the 2026-09-03 recode left 398 of its keys on retired ids) |
| UC-CUR placeholder promotion (run when a client or auto-merge mint leaves a `UC-CUR-*` target; 0 on 2026-09-04) | `kb/_uc_cur_promote.py` — dry run by default (receipt `kb/uc_cur_promote_out/<date>/`), `--apply --receipt … --fresh-read …` under P0 · P1 · P3 · G1-G8. Promotes each placeholder to a REAL M-ID record the way the Z-band retirement materialized a machine cluster (Sam, 2026-09-03, card 12): the discipline's canonical SUBJ4 (an umbrella keeps the members' split code), band 9 noncredit / 1 credit, the lowest free number with every id ever minted reserved, continuation band when full (card 11); origin `curator mint` / `machine cluster`, `_promoted_from`, no membership entry of its own. HELD, never guessed: one pointer, no discipline, no code, no band. Then register in ALIAS_MAPS, `supabase-rekey.yml`, the chain. Guard `tests/uc_cur_promote_test.py`. |
| Identities map re-key (the S110 side-table class; 1,597 ghost keys measured 2026-09-04) | `kb/_identities_rekey_dryrun.py` — dry run + receipt `kb/identities_rekey_out/<date>/`; `--apply --receipt … --ruling "…"` under P0 · P1 · G1-G5 after Sam replies to the five-item sheet in its report. Resolves each ghost through the full ALIAS_MAPS chain; the live entry wins a collision; the title-agreeing ghost wins a convergence; dead keys drop. NOT registered in ALIAS_MAPS (it re-keys a side table, it mints nothing). Guard `tests/identities_rekey_test.py`. |
| ETHS re-mint (2026-09-28; the 31 physical-activity ids, Sam's 2026-09-22 ruling) | `kb/_eths_remint.py` — dry run by default, `--scope` per class, `--apply --receipt … --fresh-read … --ruling …` under V0–V5 · P0 · P1 · P3, then `--rekey-skyview`; receipt `kb/eths_remint_out/2026-09-28/ruled/`; guard `tests/eths_remint_test.py` |
| Stray-code re-mint (2026-11-25; S733, r-no-mid-on-a-stray-code-sam-2026-11-25, confidence 90 or more) | `kb/_stray_code_remint.py` — the first re-mint that RETIRES ids (no successor, no map) rather than re-keying them: 60 retire, 20 merged shells take an alias to their merge target (the one map in ALIAS_MAPS; each shell's course joins the target's memberships), 32 plus 3 held because their local subject carries only a proposal. `--apply --receipt … --fresh-read …` under V0–V3 · P0 · P1 · P3 (no person's row) · G1–G6; `--rollback` restores the four documents byte for byte from `applied/retire_applied.json`; `--supabase-plan` writes the bot-row delete and its INSERT restore from the live read (`fresh_read.sql`); guard `tests/stray_code_remint_test.py` |
| Common-subject alignment re-mint, DRY RUN (2026-11-28; S749, r-full-remint-for-new-joins-sam-2026-11-28) | `kb/_alignment_remint_dryrun.py` (`--check`) — every M-ID whose common code or discipline join #3952's alignment changes: NUTR folds into FDNT, AERO (Fresno's Air Force ROTC) to MILS while Aeronautics takes AERN, PHTC to PHOT, PUBR to PREL, TOUR to TRVL, keep-number then gap-fill. Report `kb/remint_dryrun/s749_report.md` (the yes/no list of person-settled conflicts, the fresh-read SQL), plan `kb/remint_dryrun/s749_plan.json`, DRAFT ledger `kb/mid_forwarding.csv` (old_mid,new_mid,reason,date), which the apply writes as its alias_map.json receipt and registers in ALIAS_MAPS. V0 fails a change no scope carries; person rows hold; Sam's noncredit codes stay; Sam approved the yes/no list 2026-11-28 (r-remint-dryrun-defaults-sam-2026-11-28), and V8 fails a conflict left unanswered. Guard `tests/alignment_remint_dryrun_test.py` |
| Common-subject alignment re-mint, APPLY (2026-11-28; S749, r-remint-dryrun-defaults-sam-2026-11-28) | `kb/_alignment_remint_apply.py` (`--apply`, `--rollback`, `--rekey-skyview --rekey-generated`) — reproduces the dry run row for row (P1), re-keys the five identity files through `kb/_eths_remint.py` `apply_plan` in place (stamp `_alignment_remint_from`), folds Dietetics/Nutritional Science into Nutritional Science/Dietetics (out of the seed, into `kb/discipline_aliases.json`), reruns `kb/_apply_minted_codes_s749.py` for Aeronautics AERN with its own receipt (P3: nothing else changes; PREL, TRVL and FLTR are its RULED codes), moves the Fresno AEROST pick to MILS on its own line, and refuses a person-curated change outside Sam's five (P4). Receipt `kb/alignment_remint_out/2026-11-28/` (alias_map.json in ALIAS_MAPS, rollback.json, kb_curation_rows.json); kb_curation through `kb/migrations/2026-11-28_s749_remint_kb_curation_{preread,apply,rollback}.sql` (guarded UPDATEs on @bot rows; not in `.apply`). A filing under a folded discipline follows `kb/discipline_aliases.json` (`kb/subject_decisions.py`). Guard `tests/alignment_remint_apply_test.py` |
| Misfiled-subject re-mint, DRY RUN (2026-12-19; S842, Sam typed in session: "Build the fix and the renumbering plan") | `kb/_misfile_remint_dryrun.py` (`--check`) — the May 20 first mint keyed each M-ID by its members' modal local code (`M-ID DA 104`) and the June 12 fold read that code by its statewide majority meaning, with no college and no title check, so a code that names another subject at one college (DA: Dance there, Dental Assisting at most) filed that college's courses under the majority subject (`DENT M1009` Advanced Tap Dance). The S842 sweep read all 14,960 corroborated M-IDs by title and description (`kb/remint_dryrun/s842_misfile_sweep.json`, 538 flags); the plan takes the 172 at 85 or higher: 144 planned (keep the number, else gap-fill), 26 held on an umbrella target (Kinesiology, Agricultural Production, Foreign Languages: a split code is a person's pick), 2 held on a person's row. Report `kb/remint_dryrun/s842_misfile_report.md`, plan `kb/remint_dryrun/s842_misfile_plan.json`. The fix at the source: `kb/_pile_mint_dryrun.py` leaves a flagged M-ID's courses out of every route's vote (`misfiled_mids`), since a misfiled holder graded itself right. Guard `tests/misfile_remint_dryrun_test.py` |
| Misfiled-subject re-mint, APPLIED (2026-12-19; S843, Sam typed in session: "Build with the check") | `kb/_misfile_remint_apply.py` — the member check first: `kb/remint_dryrun/s843_member_check.json` reads every member course (code, title, TOP) of the 144 planned moves, and the dry run keeps a move only when all of them fit its target (123; 19 mixed groups and 2 wrong targets hold on their ids for a split, so their slots stay taken). Then P1 (the plan equals the committed dry run), P3 (the live kb_curation read, md5 beside it, matches the overlay), `apply_plan` under `_misfile_remint_from`, the one bot discipline row on a moving id set to its target (guarded UPDATE on the old or new key in `kb/migrations/2026-12-19_s843_misfile_remint_discipline.sql`). A chained map (a new id another move vacates, `ELEC M9001 -> ENGL M9049` while `ENGL M9049 -> ESLN M9049`) passes the nothing-left gate only when the slot holds the record that moved in, by its stamp. Receipt `kb/misfile_remint_out/2026-12-19/apply/` (alias_map, rollback, forwarding, report). Guard `tests/misfile_remint_apply_test.py` |
| Validation diff report | `kb/remint_out/VALIDATION_1c.md` |
| Patch artifact (1c-ii export change) | `kb/remint_out/export_1cii.patch` |
| Re-mint generator (minted + memberships + singletons + alias + promotions) | `kb/_remint_apply.py` |
| Re-mint generator (articulations re-key + adoption-leverage recompute) | `kb/_remint_apply_articulations.py` |
| Re-mint generator (cluster member re-key) | `kb/_remint_apply_clusters.py` |
| Dry-run script | `kb/_remint_dryrun.py` |
| Dry-run report + alias | `kb/remint_dryrun/{report.md, alias_map.json}` |
| Curation sync (Supabase → git, used daily) | `kb/_apply_curation.py` |

PRs:
- **#83** — dry-run + decisions, no machine-layer or Supabase writes.
- **#84** — atomic land: producer (kb files re-keyed) + consumer (export
  rewrite) + curation overlay re-keyed. Supabase `kb_curation` re-keyed live
  in the same session.
- **#85** — dashboard HTML regen so the Articulations card was current on
  Pages before the next cron, plus M-ID format updates in `kb/README.md` and
  `docs/exhibit_unification_vision.md`.

## What's deferred (open follow-ups)

1. **EACR interactive re-pivot (Approach B).** The "Exhibit Adoption & Credit
   Recommendations" interactive table is still grouped by
   `(Unified Title, CPL Type, Collaborative Type)` — credential-driven. The
   re-mint enables a Unified-Course-identity grouping (mirror what
   `_build_articulations_by_course()` does, but interactive + filterable).
   Architecturally significant; over-merge would directly affect headline
   adoption numbers there too. CLAUDE.md §9 has the design notes.
2. **Singleton-only worklist refinements.** Consider a `same_college` / blank-
   discipline filter on the worklist; extend the V2 grouping with a
   description tie-breaker for borderline cross-college pairs.
3. **Description-similarity tie-breaker (member-join Phase C candidate).** The
   exact `control_number` member-join handles the precise cases; for the
   ambiguous middle band (titles that differ but might still be the same
   course), TF-IDF/cosine on `CatalogDescription` could help. Prototype +
   *measure* before committing — descriptions share boilerplate that can
   inflate naive similarity.
4. **Description-aware discipline inference passes 6+.** ~7,193 disciplines
   are still blank, mostly in the `4930.xx` academic-catch-all TOP buckets
   deliberately omitted from the TOP-map. Best closed by curator review now
   that the tab is well-tooled (verify-N-filtered, suggested-merges worklist).

## Lessons / patterns to reuse

- **A re-mint's second half is every surface that copies ids, and the land
  names them** (2026-09-28, the ETHS re-mint). Beyond the chain's classes,
  SkyView's hand-built layout (`prototype/ccr_universe*.json`, never rebuilt
  nightly by Sam's 2026-09-06 ruling) keeps its ids until `--rekey-skyview`
  rewrites them token for token; the CER-derived payloads follow their own
  builders and the nightly CER. A fresh read (P3) compares only what the write
  touches: every field of a moved id, and a pointer's `merge_into` alone (it
  first blocked on a pointer child's own title the read rightly skipped). And a
  test that checks an older receipt's ids must resolve them through the maps
  dated after it, never the whole chain. The first continuation-band ids
  (`KINE M2001`–`M2022`) landed here; every parser takes any band digit.

- **The verdicts are the dry run's flags; a fold's proof is its held count; a
  leftover sweep must know a chained key** (2026-09-04). A decision sheet's
  per-item verdicts map onto the planner's own flags (`--scope` for "hold this
  cohort", `--ruled-held` for "fold them anyway, on my ruling"), so a per-verdict
  receipt is one re-run and the apply refuses a receipt cut under other flags
  (`kb/_prefix_fold_apply.py`, P1). After a fold lands, fold-verify reads the
  rows the receipt HELD, not 0 — a row held on TOP alone stays counted until a
  second signal or a ruling arrives — so the apply prints the number the chain
  must match. A key vacated and refilled in one plan is live afterward by
  design, so the "no old id left" sweep excludes chained keys and leaves them
  to the permutation gates. And every id-keyed artifact class belongs in the
  post-apply chain: `kb/crnc_mirrors.json` was not, and the recode left 398 of
  its 2,836 keys on retired ids until the next session measured it.
- **A code change is a prefix re-key that keeps the number** (2026-09-03). The
  June fold allocator (`kb/_subj4_dryrun.py`) numbers every bucket by title and
  would renumber the whole catalog for a rename; a canonical-code change uses
  the keep-number pattern (`kb/_pols_remint.py`, `kb/_authority_recode_dryrun.py`),
  in two passes so one taken key cannot cascade. See
  `docs/kb-notes/methodology-a-code-change-is-a-prefix-rekey-not-a-resequence.md`.
- **Rehearse the apply on a scratch copy of `kb/`, and count freshness on the
  sync's own fields** (2026-09-03). The 2026-09-03 land ran end to end on a copy
  first (it showed the retirement only verifies after the recode is applied) and
  its P3 fresh read uses the seven fields of `kb/_apply_curation.py` — a
  five-field count reads `merge_dismissed`-only entries as drift. Read the
  post-land fold-verify and audit deltas as worklists:
  `docs/kb-notes/methodology-land-a-re-mint-by-rehearsal-and-a-fresh-read.md`.
- **Measure first, change second.** A dry-run that maps the *distribution* of
  outcomes before you build the apply step is cheap, reviewable, and
  decouples the data question ("what changes?") from the implementation
  question ("how do we change it?"). The 9MB alias map committed as an
  artifact is the receipt.
- **Atomic land for coupled producer/consumer.** When the data model changes,
  schemas need to land in lock-step with the code that consumes them.
  Verifying the broken-half states (new code + old data, old code + new
  data) is the cleanest justification.
- **Fresh reads before writes to shared systems.** The 6 → 7 Supabase drift
  caught by the count-check is the lesson. Generalize: the snapshot you
  computed against is stale by the time you write; re-read at write-time and
  alias everything you find.
- **Bidirectional aliases for rollback.** Keep the old → new alias committed
  and treat the rollback (new → old) as derivable from it. Don't make
  rollback depend on memory.
- **Honest banding / honest claims.** When the data doesn't support a
  semantic, say so. We band by `credit_status` only (not transferability)
  because that's all we know. The `M` prefix is loud enough to disclaim CCN
  equivalence.
- **A split or a moved articulation rebuilds SkyView in the same PR** (2026-12-09, S786, the mapped re-mint).
  #4445 moved Pierce's two articulations and split DENT M1105 and COMP M1038 without rebuilding the SkyView
  payloads, and `main` stayed red for about two hours until #4454. A re-mint apply that moves articulations or
  adds an island rebuilds, in the same PR, `prototype/ccr_cpl.json`, `ccr_universe.json`, `ccr_universe_cid.json`,
  `ccr_universe_members.json`, `ccr_sky.json` (`kb/_build_ccr_sky.py`) and the side-by-side files
  (`kb/_build_side_by_side.py`), then runs every `tests/ccr_*` test, JS and Python, before it lands. And CI's
  runner fails a test whose check count falls: never make a check skip when its data moves; give it a synthetic
  case (#4454 runs the shared-key check on a synthetic Citrus and Desert key).
- **After the build, SkyView's points move to their new subjects and the program pages take the new numbers**
  (2027-01-02). The apply re-keys a point where it stands, so a course that changed subject keeps its old island until
  `python3 kb/_skyview_place_new_ids.py --write` runs on the built course pages; a subject with no island yet needs
  `--new-islands`, which moves no other island. `cpl_pathways_roep_data.js` names courses by number, so
  `python3 kb/_build_roep_display.py` runs on them too, and then the display job. List both after-steps in the
  apply's report, with who runs each and its undo.
- **Cron-window discipline.** The daily cron is itself a write to shared
  state. If your land touches files the cron also touches, do it within one
  cron-cycle window (here: 10:17 UTC fire-to-fire) and verify the intervening
  sync direction is friendly.
- **Validate UI-impacting changes by output diff** when a browser test isn't
  available. Pipe both branches through the production generator with an env
  override, diff the generated artifacts, and treat the diff as a
  reviewable go/no-go artifact.
- **Defer scope-creep gracefully.** EACR Approach B was tempting to bundle —
  it would have made this PR architecturally significant in a different
  dimension and shipped during a brittle window. Saying "next session" was
  cheap and preserves momentum without locking in semantics on the back of a
  re-key.

## How to roll back (if it ever comes to that)

The land is reversible, but **only inside the cron window**:

1. **Git revert** the land commit on `main`:
   `git revert 6555918` (or whatever the merge SHA was). This restores the
   old kb files and the old export. `kb/coci_curation.json` reverts to the
   old keys too.
2. **Supabase rollback.** Read fresh, alias every new key back to old:
   `UPDATE public.kb_curation SET course_id = '<old>' WHERE course_id = '<new>';`
   for each row. The inverse mapping is `kb/remint_out/alias_map.json` read
   right-to-left (it's authoritative); restrict to the rows that actually
   have new keys.
3. **Cron-window** — same constraint as the land. The 10:17 UTC cron runs
   `_apply_curation.py` before export, so any half-rolled-back state mid-
   cron will get re-synced. Close the window before the cron fires.

If you need to revert AFTER the cron has run new-key state into more daily
commits, the kb files on `main` will be the regenerated new-key versions and
a `git revert` would conflict. At that point a fresh "un-mint" generator is
cleaner than a revert — but you almost certainly don't want to be there.
