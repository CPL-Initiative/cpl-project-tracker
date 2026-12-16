# Priority List fixes, S821 worker state (2026-12-16)

Branch `claude/priority-list-order-actions-s821`, no PR opened. For Session 822 (SkyDunlin). The work is finished and
pushed; what is left is opening the PR and the calls listed under *Next steps*.

## What is done

**1. Order: the order of operations (Sam, 2026-12-16).** `kb/reference/commons_card_goals.json` now gives every card
`stage`, `depends_on`, `unblocks`, `gate` and `hopper` (plus `hopper_items`, and an `order_of_operations` block naming
the six stages). A gate holds `metric`, `measure` (share or count), `direction`, `threshold`, `counts_manual_grabs` and
`jobs` (the Priority List jobs that move it). The file holds no count of today's. `commons_front.js` computes each gate
(`GATE_METRICS`, `gateOf`), places each job (`jobOrder`) and sorts (`orderJobs`): jobs that move an unmet gate first,
the gate furthest upstream first, a curator's jobs ahead of COBI's on the same gate; then each card's remaining work,
upstream stage first; then the hopper. Inside each group the Dec 15 rank (what a job frees times its readiness) stands.
`scripts/build_priority_items.js` writes `order_of_operations` (each gate as computed) and each item's `order`, and
refuses to build over a faulty file (cycle, unknown card, a stage that runs backward, an unknown metric) or a list
that breaks the order (`orderViolations`).

Sam's list with today's files: confirm, remint, skills, stuck, terms, titles, foldlook, foldretire, foldstale, nosubj,
exhibit, hunts, signin. Under COBI is working on: subjrule, topfix, programs, catalogdata, cor. Disciplines to confirm
is job 1 and the second mapped remint follows it, by the rule, with nothing forced.

**2. Acted-on lines.** Cause: a row drew every act of its Commons card (`cardActs`), so the doubt job's Dec 3 KINE M1108
ruling showed on every Courses-card row and the cor job's Dec 12 Copper Mountain ruling on every Colleges-card row. A
row now draws its own job's acts (`rowActs`), and none older than its current state (`it.since`; set for the remint,
whose state began the day its list was pinned). The built file's `sam_acted` and the prompts read the same list. The
Commons cards keep their own markers.

**3. Layout.** Cause: the triangle was a flex item in a wrapping row, so a title too long to fit beside it dropped to
the next line. The triangle now sits at the start of the first line, out of the wrapping row (`.cmf-job-name` CSS in
`commons_front.js`). Measured in Chromium, all 13 rows: before, 2 titles wrapped at 1400px and 9 at 390px; after, 0 and
0, with no sideways scroll.

**4. Credentials double count.** `kb/_build_it_ai_credential_catalog.py` counted skill entries, and two pairs of entries
land on one catalog row each: Cisco "CCNA" and "CCNA Certification" (row ITC0867), EC-Council "Certified Ethical Hacker"
and "Certified Ethical Hacker (CEH)" (row ITC1671). It now counts rows: 221. It also writes `in_map_with_issuer_skills`
(36 of 220 on a local run), which `kb/_build_commons_status.py` carries to the page for the Credentials gate.

## Each gate, as computed from the committed files

| Card (stage) | Metric | Figure | Threshold | Met |
|---|---|---|---|---|
| colleges (1 Sources) | `catalogs_collected` | 118 of 118 | at least 100% | yes |
| subjects (2 Disciplines) | `disciplines_batch1_to_confirm` (`to_confirm.batch1` in `kb/status/commons.json`) | 132 | at most 0 | no |
| courses (3) | `remint_pool_below_text_bar` (`needs_text` of `pool` in `kb/status/mapped_remint_readiness.json`) | 980 of 2,622, 37.4% | at most 20% | no |
| programs (4) | `programs_collected` | 18,674 of 19,803, 94.3% | at least 95% | no |
| cr (5 Connect) | `cr_rows_settled` (rows under the wordings) | 6,143 of 9,377, 65.5% | at least 80% | no |
| credentials (6) | `map_credentials_with_issuer_skills` | not measured until main rebuilds the catalog and `commons.json` (then 36 of 220, 16.4%) | at least 50% | no |

No gate: courses-data, exhibit, plan (Sam named none), interconnect (a hopper card).

## Tests

- `tests/priority_order_of_operations.test.js` (new): 37 of 37. Sam's two conditions on the built list, each caught on
  a list with a deliberate break, the cycle and other file faults, job 1 and job 2 today.
- `tests/priority_row_acts.test.js` (new): 23 of 23. No act on two rows, the two named cases, the since rule, the CSS.
- Updated to the new order or the own-acts rule, all passing: `priority_items` 65, `commons_sidebar_acted` 24,
  `commons_acted_durable` 11, `commons_cor_source_rulings` 65, `commons_needs_you_queue` 51, `commons_page_clarity` 73.
- All 57 jsdom tests that load the page code ran: one fails, `commons_card_format` (F6), and it fails the same way on
  `main` without this branch.
- Python: `commons_status_build_test` 190, `commons_data_main_built_test` 77, the two credential catalog tests and
  `check_generated_covers_status_test` pass. `scripts/check_generated.sh`: all generated files current.
- Floors for the two new tests are in `tests/check_floor.json`. No built status file is committed.

## Calls made, yours to revise

- **"Above a card" is read as above the jobs that move that card's gate.** Read as every job on the card, Subject
  titles to check (a Subjects job that is not on the gate) would sit between Disciplines to confirm and the remint.
- **Disciplines to confirm counts toward the Subjects gate** though it is drawn on the Courses card.
- **Today's words replace two dated rulings in part:** the Dec 3 rule that a row draws its card's acts (rows only), and
  the Dec 15 rule that the rank alone orders the list (it now orders each group).
- **Earlier actions stays** under a row's latest act, holding only that job's own acts.
- **The since rule covers the remint only;** no other job's data carries a date its current state began.
- **Ad hoc job-to-job edges were dropped** when the order of operations arrived; the card edges replace them.
- `counts_manual_grabs` is recorded on the Sources gate; whether `catalogs_collected` already counts a hand grab was
  not checked.
- The two checks compare inside each list. A COBI job a curator's job waits on (subjrule, for 729 cards to confirm)
  is drawn in its own section below.

## Next steps

1. Open the PR from this branch. It touches `kb/_build_it_ai_credential_catalog.py` and `kb/_build_commons_status.py`;
   check whether `HIGH_RISK_PATHS` in `scripts/cobix_merge.py` makes it a COBIx review.
2. After the merge, confirm main's rebuild shows 221 credentials with issuer skills and the Credentials gate at 36 of
   220.
3. Add a DECIDED line to `docs/reference/lanes/commons.md` and a `cpl_memory` row for the order of operations.
4. Not done, by the brief: the pair reads for the 237 M-IDs (it is the Courses gate's `first_step` in the data), and
   ruling the four flagged M-IDs.
5. `commons_card_format` (F6) is red on `main`; it is not from this branch.
