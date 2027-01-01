# KB — Knowledge Base

This directory stores the synthetic-identity layers that sit above
MAP's `View_ArticulatedMAPExhibits` / `View_CollegeCourses` data. It is
the cached output of the **exhibit-canonicalization** skill (see
`.claude/skills/exhibit-canonicalization/SKILL.md`) and the design
doc that motivates it (`docs/exhibit_unification_vision.md`).

There are **two** layers:

- **Credential identity** — canonicalizes freehand exhibit *titles*
  into unified credential names plus issuing/training agencies.
  Files: `unified_titles.json`, `credentials.json`.
- **Course identity (common-course crosswalk)** — assigns each college
  course its best available common-course identifier so the same course
  taught at many colleges resolves to one identity. Files:
  `common_courses.json`, `course_crosswalk.json`. Seeded first from
  **Cx** (Credit-by-Exam) exhibits.

| File | Layer | Purpose | Keyed by |
|---|---|---|---|
| `unified_titles.json` | Credential | Map every distinct **raw** MAP exhibit title to its **unified** canonical name. Many-to-one. | `raw_title` |
| `credentials.json` | Credential | Per-credential issuer/trainer metadata. Composite key — same unified title can have multiple issuers (e.g. ICC vs NFPA Fire Inspector I). | `unified_title` → list of records keyed implicitly on `issuing_agency` |
| `common_courses.json` | Course | Catalog of common courses (identifier + title + official MQ discipline). | `course_id` (a CCN-ID, C-ID, or M-ID) |
| `course_crosswalk.json` | Course | Map each local college course → a `course_id`. Many-to-one. | `"<college> :: <course_code> :: <local_title>"` |
| `reference/cid_descriptors.json` | Reference | Official C-ID approved course descriptors (495). Read-only authority. | — |
| `reference/ccn_courses.json` | Reference | Approved AB 1111 Common Course Numbers (58 so far), from COCI, each with its official description from the Chancellor's Office template (`_read_ccn_templates.py`). Read-only authority. A C-ID or CCN course shows the official text everywhere: `official_descriptions.py`. | — |
| `reference/mq_disciplines.json` | Reference | Official CCC discipline titles (19th Ed. Minimum Qualifications Disciplines Index) — **248 titles** (re-validated 2026-07-11 by a positional PDF re-parse; the prior text parse had dropped 8, incl. Accounting; #746). Controlled vocabulary for the `discipline` field + the CCR fire-gate. Companion `reference/mq_sections.json` carries per-discipline `mq_list` (masters / not_masters / both_lists / noncredit_53412) — the faculty-qualification signal the CSR renders as 🎓/🔧 chips and the CCR scanner feeds adjudicators. | — |
| `reference/subject_discipline_map.json` | Reference | Subject-code → MQ discipline lookup used by the M-ID consolidation generator (STAGING draft; 309 unambiguous codes mapped, ambiguous/bucket codes deliberately left null). Built by `_seed_subject_discipline_map.py`. | normalized subject code |
| `status/<project>.json` | Commons | One Progress-view status file per common reference, what no anon read can know (the last run, the next step, the calls waiting on Sam, what changed, the headline history, the whole measure), written at every checkpoint by `scripts/queue_status.py --project <id>` (S419; `program-requirements.json` first, formerly `kb/queue_status.json`). Read by the shared `commons_progress.js`. | `project` |
| `reference/coci_course_list.xlsx` | Reference | Raw per-college COCI course list (~24MB, 141,738 rows): College, CourseControlNumber, Subject, Course_Number, CourseTitle, UnitValue, CreditType, Non_Credit_Category, TopCode, **CIDNumber**, **CatalogDescription**, **CommonCourseNumber**. Read-only build input — `excel_to_dashboard.py` streams it (openpyxl read-only; **never cat it**) for the member-college rows + description fallbacks. | — |
| `college_short_names.json` | Reference | College full-name → short-name map (118 colleges) for compact chips and the builders' joins. `_meta` + `colleges[]` of `{canonical, short (Title Case), short_caps (ALL CAPS), aliases[]}`. **Since S545 the source is the Supabase table `public.college_short_names`**, edited in the College Identity tab's Short name column; `_apply_college_short_names.py` writes this file and the root `college_short_names.js` (`window.cplCollegeShort`, `cplCollegeShortRecord`) in the daily run's curation sync. A changed short keeps the old one as an alias. See [`docs/kb-notes/reference-college-short-names.md`](../docs/kb-notes/reference-college-short-names.md). | `canonical` college name |
| `_seed_college_short_names.py` | Reference | **Provenance and the shared template since S545; refuses to run without `--force-reseed`.** Its embedded curator table seeded `public.college_short_names`; `_apply_college_short_names.py` imports its `normalize()` and `JS_TEMPLATE`. Re-running it would put back its shorts over every edit made in the table. | — |
| `_apply_college_short_names.py` | Reference | **Daily, in the curation sync before every builder (S545).** Folds `public.college_short_names` into `college_short_names.json` + `college_short_names.js`: carries forward any spelling the committed file reached a college by, refuses a collision, a missing college or an empty short (files kept, `::warning::`), writes nothing when nothing changed. `--rows FILE` offline, `--check`. Guard: `tests/college_short_names_apply_test.py`. | — |
| `discipline_inference.json` | Course | Authored, editable lexicon for filling blank disciplines: `subject_map` (subject → discipline; entries may be **college-scoped** `{discipline, colleges}` for homonym subjects — Session 45) + `title_keyword` fallback. Applied by `_infer_disciplines.py`; validated by `_audit_subject_map.py` (curator clearances persist in `_subject_map_notes.audit_cleared`). | — |
| `coci_curation.json` | Course | Human curation overlay synced from Supabase `kb_curation` by `_apply_curation.py`; each entry carries curated fields (`discipline`, `merge_into`, `unified_title`, `description`) + `reviewed_by` + `reviewed_at`. Applied on top of the AI drafts by `excel_to_dashboard.py` (regen-safe). | `course_id` |
| `curator_label.py` | All | **The plain curator label (S880).** A served file names a person as `a curator`, one label for every person, and a job by its own account (`<lane>-s<N>@bot`); `kb_curation` keeps the account. `label()` and `mend()` at each write, `is_person()` for a reader that must tell a person's save from a job's. The daily build closes its curation sync with `--apply`. | — |
| `_infer_disciplines.py` | Course | **Re-runnable** discipline inference: applies `discipline_inference.json` to the minted/cluster/singleton staging files. Validates targets against `mq_disciplines.json`; skips reviewed/curated; stamps `discipline_source`/`_confidence`/`_inferred_at` (`subject_map`\|`title_keyword`). Re-derives + **RETRACTS its own prior fills** when the lexicon changes (Session 45 — removals propagate; the later passes re-fill from per-row evidence); other passes' fills untouched. College-scoped entries fire only when every college behind the row is allowlisted. | — |
| `_infer_disciplines_from_desc.py` | Course | **Re-runnable** description-aware discipline inference (complement to the above): scores the course *description* against a safe, high-precision phrase set (plurality, unique-winner). Descriptions from in-file `description`/`synthesized_description` (parents) + generated `unified_courses_details.js` (singletons; skipped if absent). Stamps `discipline_source="description"` at confidence 0.5. Skips reviewed/curated; fills blanks only. | — |
| `_infer_disciplines_from_top.py` | Course | **Re-runnable** TOP-aware discipline inference (highest-yield): maps each blank course's `top_code` → MQ discipline via `top_discipline_map.json`. Stamps `discipline_source="top_code"` at confidence 0.5. Skips reviewed/curated + the coarse catch-all TOP codes (omitted from the map); fills blanks only. | — |
| `top_discipline_map.json` | Course | Authored TOP code → MQ discipline map for the pass above. Only codes whose TOP program title maps cleanly to ONE MQ discipline (a low-confidence, blanks-only *suggestion* — TOP is a last-in-line signal, not authoritative); coarse `4930.xx` / `*99 Other` / `* General` buckets deliberately omitted. Validated against `mq_disciplines.json`. | TOP code |
| `_infer_disciplines_from_top_division.py` | Course | **Re-runnable, COARSEST tier (Session 37, 2026-06-09).** Fills the orphan tail the precise passes leave blank (catch-all 6-digit codes) with the broad umbrella discipline of their **2-digit TOP division** via `top_division_discipline_map.json`. Stamps `discipline_source="top_division"` at confidence **0.4** (`⚙ TOP-div` badge + "by TOP division" filter). A deliberate, reversible relaxation of the "leave catch-alls blank" guardrail so ~5.9k orphan singletons stop being invisible to the CSR. **Filled 6,590** (blanks ~7,193→~580). Run, then re-seed the CSR (`_seed_canonical_subj4.py`). Validates targets against MQ; skips reviewed/curated; fills blanks only. Tested by `_verify_top_division_inference.py`. | — |
| `_audit_subject_map.py` | Course | **Re-runnable homonym auditor (Session 45 — the CRIM M1003 case).** Validates every `subject_map` entry statewide: per-college TOP-division votes (internal-consistency gated) + minority-title evidence grading (`foreign`/`mixed`/`consistent`; curator clearances suppress re-flags). Receipt `subject_map_audit.json`. Run after every lexicon edit; repair = scope/remove the entry, then re-run the inference chain. See `docs/kb-notes/methodology-college-homonym-subject-codes.md`. | — |
| `_desc_consolidation_dryrun.py` | Course | **Re-runnable description-similarity consolidator for DARK M-IDs** (no C-ID/CCN claim, no c-id.net coverage, no promotions, no curation — 13.9k of 16.1k post-#379). TF-IDF cosine over catalog descriptions; gates = cosine ≥0.60 + credit + units(±0.5) + not-the-title-lane's + the shared `_consolidation_guards.py` title-safety suite. Receipt `desc_consolidation_out/candidates.json` (416 groups post-twin-merge; 121 cross-college) — **committed input** the generator joins into the worklist as `desc_groups`; re-run termly like the c-id.net refresh + after any twin-merge apply. Never auto-applies. | — |
| `_consolidation_guards.py` | Course | **Shared title-safety guard suite (Session 46)** imported by BOTH consolidation receipt builders so they can't drift: **two-axis level marks** (word-levels vs digit-levels — kills the "Elementary X 2" / "Intermediate X 1" flat-set collision; digits, romans, **cardinal word-numbers**, A/B + context-marked session letters), **strict-equality variant-type marks** (refresher/update/supplemental/instructor/supervisor/module/bridge/honors — a variant never pairs with its base), **year edition marks** (15xx–20xx), gender + sport marks. `docs/kb-notes/methodology-title-similarity-merge-guards.md`. | — |
| `_title_consolidation_dryrun.py` | Course | **Re-runnable title-similarity consolidator (Session 46 — the AUTO/smog over-mint case)** over dark M-IDs **+ Stand-Alone singletons** (66.9k titles — the desc lane can't see singletons, and 42 of the 52 smog fragments were singletons). IDF-weighted title-token cosine ≥0.62; gates = credit + discipline-OR-TOP-division corroboration + ≥2 shared content tokens + the shared guard suite; **NO units gate** (licensure-spec courses pack 1–7u by college — spread is reported, not gated); **clique-consistent components** (unmarked titles can't chain Level 1 + Level 2). Receipt `title_consolidation_out/candidates.json` (5,584 groups post-twin-merge; 4,358 cross-college; 2,215 mixed) — **committed input** joined as `title_groups` (🏷, the 6th worklist section; mixed groups merge into the M-ID, all-singleton groups mint new). Re-run termly + after any twin-merge apply. Never auto-applies. | — |
| `common_courses.json` → `legacy_groups` | Course | **Curated-anchor duplicates lane (Session 226, #1465).** The 218 May 2026 curated common-course anchors (M ids since the Z-band retirement, `_zband_retired_from` stamps) render as locked rows; the ones whose title and discipline exactly match a catalog identity (130 at the land, the retirement's `zband_retire_out/2026-09-03/duplicates.json`) are recomputed EVERY build by `legacy_anchor_duplicate_groups()` in `excel_to_dashboard.py` and emitted as the worklist's `legacy_groups` — the live twin first, the anchor last, so the tab's survivor rule folds the anchor into the catalog course (a Stand-Alone-only twin leaves the anchor as survivor). Strict title key, the displayed discipline, `discipline_aliases.json`, the flattened merge map. Never auto-applied; guard `tests/legacy_anchor_duplicates_test.py`. | — |
| `_uc_cur_promote.py` | Course | **UC-CUR placeholder promotion (Session 226).** A client mint (`doConsolidate`) or the auto-merge bot writes a transient `UC-CUR-*` target into kb_curation; this promotes each to a REAL M-ID record the way the Z-band retirement materialized a machine cluster: the discipline's canonical SUBJ4 (an umbrella keeps the members' split code), band 9 noncredit / 1 credit, the lowest free number with every id ever minted reserved (courses ∪ singletons ∪ curation ∪ identities ∪ common ∪ every ALIAS_MAPS id ∪ the CCN/C-ID reservations), continuation band when full (Sam, 2026-09-03, card 11); origin `curator mint` or `machine cluster`, `_promoted_from`, no membership entry of its own. HELD, never guessed: one pointer, no discipline, no code, no band. Dry run by default → receipt `uc_cur_promote_out/<date>/`; `--apply --receipt … --fresh-read …` under P0 · P1 · P3 · G1-G8; then register in `_rekey_promotions.py` ALIAS_MAPS, `supabase-rekey.yml`, the chain. 0 placeholders on 2026-09-04. Guard `tests/uc_cur_promote_test.py`. | — |
| `_identities_rekey_dryrun.py` | Course | **Articulation identities map re-key (Session 226).** `coci_articulations.json`'s `identities` side table carried 1,597 of 2,346 keys on ids no longer in the catalog (the S110 class the applies never re-keyed). Resolves each ghost through the full ALIAS_MAPS chain (`_rekey_promotions.resolve`): 1,369 re-key onto a live id with no entry, 44 drop because the live id already carries an entry, 9 lose a convergence (title agreement, then colleges, then alphabetical), 175 are dead. Dry run by default → receipt `identities_rekey_out/<date>/` (its report carries the five-item sheet for Sam); `--apply --receipt … --ruling "…"` under P0 · P1 · G1-G5. NOT an ALIAS_MAPS receipt (a side table, nothing minted). Guard `tests/identities_rekey_test.py`. | — |
| `_similar_family_dryrun.py` | Course | **Measure-first dry-run for the consolidation loosening (Session 57).** Groups minted M-IDs + Stand-Alone singletons by a **level-COLLAPSING same-subject** signature (folds the level axis — level words, roman/word/digit ordinals, a–h section letters — mirroring `_consolidation_guards`); reports family yield + quality (units spread, cross-college, discipline agreement). It MEASURED the level-collapse before Sam's call to make it the worklist default: 7,849 raw families / 24,060 ids, 99% discipline-unanimous. The decision shipped by making `excel_to_dashboard.py`'s `_sug_sig` level-collapsing (#442) so the worklist itself merges across levels (suggestions-only / curator-confirmed). Receipt `similar_family_out/candidates.json` is **gitignored** (regenerable; not consumed — unlike the title/desc receipts). Scope: `docs/similar_course_family_scope.md`; ADR: `docs/kb-notes/adr-level-collapsing-consolidation.md`. | — |
| `_sug_segment_dryrun.py` | Course | **Measure-first dry-run for the worklist signature (`_sug_sig`) — Session 58.** Replicates the generator's signature (segment-fold + synonym-map) over minted M-IDs + singletons and prints regrouping impact + a biggest-group over-merge guard. Loads **`synonym_map.json`** (curated abbreviation↔expansion — ESL≡English as a Second Language, ASL/PE/Math/AJ — because a similarity threshold can't bridge a zero-overlap synonym; add a pair only after grepping the bare canonical token for collisions) plus the `_SUG_SEGMENT` divider words (part/semester/module/half/level). Measurement-only; the worklist is suggestions-only / curator-confirmed. KB note: `docs/kb-notes/methodology-synonym-map-vs-similarity-threshold.md`. | — |
| `_synonym_candidate_dryrun.py` | Course | **Re-runnable synonym-candidate validator (Session 62).** Automates the Session-58 rule *grep the bare canonical token for collisions before adding a `synonym_map.json` pair*: scans the title corpus for each candidate's standalone abbreviation and reports whether every hit is genuinely that subject. Cleared ECE/EMT/CNA/HVAC/LVN (#461); **rejected** `cis`/`cd`/`ma` (ambiguous). Measurement-only; the worklist stays suggestions-only / curator-confirmed. | — |
| `_morphological_variant_dryrun.py` | Course | **Measure-first dry-run for the morphological fold (Session 70).** Replicates `_sug_sig` exactly, then adds a conservative suffix-stripping stemmer (conversation/conversational→conv, assisting/assistant→assist, welding/welds→weld) and compares current vs stemmed grouping over the full data.js + standalone.js identity pool. Sized the apply (#509): **+866** identities into merge groups via 572 new unions (326 clean / 246 cross-discipline). Receipt `morph_variant_out/<date>/{report.md,dryrun.json}`. The stemmer is byte-identical to the one now in `excel_to_dashboard.py`'s `_sug_sig`; cross-discipline unions surface in the worklist with a "⚠ Spans N disciplines" flag (not withheld — suggestions-only). Measurement-only. | — |
| `_apply_twin_merge_statewide.py` | Course | **STATEWIDE strict twin-merge (Session 46 — Sam: "consolidations that should happen")**, the Session-39 KINE/FLSP pass unscoped + hardened. Twin key `(subj4, discipline, band, strict_fam, credit_status, typical_units)` **+ the `_consolidation_guards.py` clique gate** (the ordinal-rule fam key drops "1", so "X Level 1 & 2" fam-equals "X Level 2" — level marks catch it; any conflicting pair sends the whole group to the worklist). Winner = existing curator merge-target > corroboration > lowest M-number. First apply 2026-06-12: **589 losers absorbed** (16,143→15,554), 107 articulations re-pointed, 65 groups guard-skipped, V-gates G1–G6 + Supabase mirror + promotions re-key (registered in `_rekey_promotions.py` ALIAS_MAPS). Receipts `twin_merge_out/2026-06-12/`. Dry-run default; `--apply` mutates. | — |
| `top_division_discipline_map.json` | Course | Authored 2-digit TOP **division** → MQ-verified umbrella discipline (19 mapped: `49`→Interdisciplinary Studies, `12`→Health, `09`→Industrial Technology, …; 5 skipped — Media/Fine-Arts/Commercial/2-untitled — no honest umbrella → stay blank). Division titles from `TOP_Code_Lookup.xlsx`. The pass aborts if any target isn't in `mq_disciplines.json`. | TOP division |
| `_apply_curation.py` | Course | Sync Supabase `kb_curation` → `coci_curation.json` (needs `SUPABASE_SERVICE_KEY`). Run in the daily workflow; safe to run manually. | — |
| `misfile_rulings.py` | Course | The standing rulings on common courses that may sit under the wrong common subject, read as one list for the next re-mint: the live `kb_curation` `ccr_procedure_request` rows laid over `reference/misfile_rulings.json`. The newest stands and a person outranks a bot. Read-only unless `--write`. | — |
| `fold_rulings.py` | Course | The live rulings on folded course names: `kb_curation` `cid_pattern_fold_look` (a held course joins the fold or stays out) and `cid_pattern_fold_retire` (an emptied M-ID retires at the next re-mint or stays). `_build_cid_pattern_folds.py --refresh` carries them out and brings the fold file through every re-mint since it was built. | — |
| `_rekey_promotions.py` | Course | **Re-runnable, idempotent — MANDATORY after every re-mint (Rule 7 checklist / fan-in guard 7).** Re-keys `promotions.json` (the Phase A/B official-ID fold evidence) through every applied alias map; folds converged keys (witnesses sum, colleges union); V1–V4 conservation gates; receipts `promotions_rekey_out/<date>/`. Added 2026-06-11 after four re-mints skipped the manifest and silently severed 53% of the fold evidence (`docs/official_id_fold_scope.md`). Dry-run default; `--apply` writes. | — |
| `_rekey_crnc_mirrors.py` | Course | **Re-keys `crnc_mirrors.json` through the applied alias chain** (the 6th id-keyed artifact class, read by the dashboard's D-3 mirror suppression). A re-key, never a regeneration: the file carries the eleven curated cross-college mirrors of 2026-07-12. Same semantics as `_rekey_promotions.py` (one lookup per map, chronological, `_rekeyed_through` era list; `--baseline-through` on a first run); V1 count conserved, V2 every key live in memberships, V3 idempotent. Step `crnc-mirrors` of `_post_apply_chain.py` since 2026-09-04, when the 2026-09-03 recode was found to have left 398 of its 2,836 keys on retired ids. Receipt `crnc_rekey_out/<date>/rekey_receipt.json`. | `tests/rekey_crnc_mirrors_test.py` |
| `_analyze_official_fold_evidence.py` | Course | **Read-only drift detector** for the promotions evidence: resolves keys through the alias chain, reports severance counts, R2 evidence tiers, the Spanish-family table, and validation against existing curator merges. Its re-keyed-resolvable count should stay ~0 while the Rule-7 checklist is honored. | — |
| `_analyze_witness_kinship.py` | Course | **Read-only measure-first analyzer for the WITNESS-KINSHIP gate** (Session 41): per promotions record, resolves each witness's claimant course from the raw list and scores title kinship vs the remnant (and vs the official catalog title). The gate it models is live in `_official_match()`/`_row_official()` (excel_to_dashboard.py): a witness only drives an auto-fold if kin-valid — receipts describe the FAMILY THAT EXISTED AT THE RE-MINT, and ids that survive a later split keep receipts that no longer describe them (no re-key can fix that; 781/1,635 edges were stale, incl. one with 40 unanimous stale witnesses). Also the recovery path for the 340 blocked singleton receipts R4 left un-laned. `docs/kb-notes/methodology-witness-kinship-gate.md`. | — |
| `discipline_canonical_subj4.json` | Course | **Phase 1e** — curator-confirmed canonical 4-letter SUBJ4 per M-ID discipline + per-discipline TOP/CTE/CIP + `local_subject_variants` (raw college subject codes joined from memberships, added in PR #109). Consumed by the SUBJ4-canonicalization re-mint to fold same-discipline SUBJ4 variants (e.g. ASL/AMSL/DEAF/SIGN/… → one canonical). Edited via the dashboard's **Common Subject Code** tab (writes to Supabase `kb_curation` with synthesized `_CANON_SUBJ4::<discipline>` namespace). | discipline |
| `_seed_canonical_subj4.py` | Course | **Re-runnable, regen-safe.** Generates `discipline_canonical_subj4.json` by counting SUBJ4 variants per discipline across both `coci_minted_courses.json` + `coci_minted_singletons.json`, plus joining `coci_minted_memberships.json` for raw local college subject codes (`local_subject_variants` field). Also aggregates TOP code modal + 4-digit category + CTE share + flag. Preserves curator-reviewed/validated entries on re-run; only the data-driven fields refresh. **TOP-gate (2026-07-16, #800):** rows whose discipline is TOP-sourced (`top_code`/`top_division`) are excluded from the canonical-SUBJ4 vote via `_top_gate.discipline_is_corroborated`; disciplines are still enumerated over all rows, so a discipline resting entirely on TOP appears with a blank canonical + `top_only`/`corroborated_voters` flags. | — |
| `_top_gate.py` | Course | **The shared TOP identity-gating predicate (2026-07-16, #800).** `discipline_is_corroborated(rec)` — a row may participate in an identity decision (SUBJ4 vote/fold) iff its discipline is present AND not `top_code`/`top_division`-sourced. The one contract the seed + every future fold/apply consult ("gate identity, keep display"). Doctrine: `docs/kb-notes/methodology-top-is-a-last-in-line-signal.md`. | — |
| `_top_fold_gate_dryrun.py` | Course | **READ-ONLY** impact measurement for the TOP identity gate — never writes the curated identity map. Reports rows held from the vote (17,059), disciplines with a corroborated anchor (130) vs entirely-TOP (16). Receipt → `kb/top_gate_out/<date>/impact.json`. | — |
| `_assign_from_panel_dryrun.py` | Course | **READ-ONLY** measure of the build change behind Assign from the panel (S694, #3618): runs the build's placement unchanged and changed and reports the pile courses listing under their targets (70 of 82 to 82 of 82) and a minted course's fields filled (0 of 12 to 12 of 12). Receipts `kb/assign_dryrun_out/<date>/{before,after}_the_change.json`. Guard `tests/assign_from_panel_build_test.py`. | — |
| `_pile_mint_dryrun.py` | Course | **READ-ONLY** plan for minting the Needs an M-ID pile (S694, #3621): the wave, the catalog and stand-alone records it would mint, and the courses held (no SUBJ4 route; duplicates for Assign). Writes `kb/pile_mint_out/<date>/plan.json`; applies nothing, and the apply needs a second read of the plan first. Guard `tests/pile_mint_dryrun_test.py`. | — |
| `_apply_canonical_subj4.py` | Course | Sync Supabase `_CANON_SUBJ4::*` rows → `discipline_canonical_subj4.json`. Mirrors `_apply_curation.py` pattern; runs in the daily workflow after the main curation sync. Validates 4-letter SUBJ4 before applying. | — |
| `csr_procedures.json` | Course | **The Common Subjects Reference's procedures (S425, 2026-10-19).** One per card of the tab's Progress view: a rule in plain words with its steps, reads, owner, cadence and Sam's words. Drawn under the cards by `canonical_subj4.js`; its names read by `_build_commons_status.py` for the Commons row. Guard `tests/csr_procedures_test.py`. | — |
| `_csr_trail.py` / `csr_out/latest.json` | Course | **The daily scan (S425).** `--latest` runs from the daily workflow after the picks sync and writes `csr_out/latest.json`: the canon rules (CS1 to CS9) and every minted identity's code against the registry (`_mid_codes`: canonical, umbrella, strays). A session's run without the flag writes the dated receipt under `csr_out/<date>/` too. A recorded note settles a CS4 divergence. Guard `tests/csr_trail_rules_test.py`. | — |
| `_apply_unclassified_triage.py` | Exhibit | **CER unclassified-triage PR-2.** Sync Supabase `_UNCLASSIFIED::<raw_title>` rows (the CER worklist's raw-title→unified-title assignments) → `unclassified_assignments.json`. Mirrors `_apply_credential_review.py`; idempotent (no rewrite when unchanged → no empty-overlay daily churn). Records only — the fold into `unified_titles.json`/`credentials.json` is the dry-run-first PR-3. | — |
| `cer_procedures.json` | Exhibit | **The CER's procedures** (Sam, 2026-10-18): each a rule in plain words with who set it, when, and their words. Seven `rule` procedures settle a title by code (the pre-seed lanes + the course-identity lookup); five `guidance` procedures go to the classifier with the exhibit-canonicalization skill. Lane: `docs/reference/lanes/cer-procedures.md`. | `id` |
| `_cer_procedures.py` | Exhibit | **The CER's nightly procedures run** (`cer-procedures.yml`, 07:47 UTC). Applies the rule procedures to the unclassified queue, asks the `cer-classify` Edge Function about the rest (cached in `cer_classified.json`), writes the tab's pre-fills (`unclassified_preseed.json`) and the report (`cer_procedures_out/latest.json`: tallies and the Needs-you list, the fold's `held` included). **`--save on`** (nightly default since Sam's ruling of 2026-10-18, Sheet 94 card 2): every pre-fill no reason holds is saved to `kb_curation` as the tab's Save would, under the cohort `cer-procedure-<id>@bot` of the procedure that decided it — fresh Range-paginated read, INSERT-only ignoring duplicates, receipt in `cer_procedures_out/saved/` before the write; **`--undo <id>`** deletes a procedure's rows in one call. Guard: `tests/cer_procedures_test.py`. | — |
| `retired_titles.py` · `_retire_stale_titles_4519.py` | Exhibit | **Retired raw titles (#4519, S791).** The one-time retire dropped 156 stray-space duplicates and 254 titles nothing points at from `unified_titles.json` and folded 32 cut-off forms Sam ruled on; every removed entry is kept in `stale_title_retires/receipt_2026-12-10.json`. `retired_titles.py` reads that receipt so `_fold_unclassified.py` never adds a retired title back. Guard: `tests/retire_stale_titles_test.py`. | `raw_title` |
| `unclassified_assignments.json` | Exhibit | Git-canonical overlay of CER unclassified-triage assignments: `raw_title → {unified_title, issuing_agency, reviewed_by, reviewed_at}`. Synced daily by `_apply_unclassified_triage.py`. Durable record + the input `_fold_unclassified.py` consumes. | `raw_title` |
| `_fold_unclassified.py` | Exhibit | **CER unclassified-triage PR-3 — the FOLD (in the daily cron since 2026-07-07 as `--apply-if-safe`).** Dry-run-first (`--apply`). Reads `unclassified_assignments.json` → ADDs `raw_title → {unified_title, confidence 1.0, classified_by curator}` to `unified_titles.json` (+ `credentials.json` if the title has no record) + PRUNES the folded raws from `exhibit_audit/latest.json` (minified, matching the auditor). Buckets: already-classified→SKIP; **SUPERSEDE** (2026-07-07) — a curator assignment beats an UNREVIEWED MACHINE draft across whitespace-twin spellings, re-points those raws' `coci_articulations.json` rows in-apply, prunes orphaned machine credential records, fills a null issuer on an unreviewed target record; **STALE** — overlay older than a curator KB decision (report-only, no gate); **HELD** (since 2026-10-18, Sam, Open Asks Sheet 94 card 1) — a human-reviewed disagreement, or a clean raw whose articulation rows carry another title, holds only itself and is listed in the report's `held` with the standing title; the rest fold. `_cer_procedures.py` carries `held` to the tab's Needs you. Receipt → `unclassified_fold/<date>/`. Guard: `tests/fold_unclassified_test.py`. | — |
| `_apply_credential_review.py` | Exhibit | Sync Supabase `_CREDENTIAL_REVIEW::<unified_title>` overrides → `credential_review_overlay.json`, then PROMOTE canonically into `credentials.json`: **Mode A2** issuer fill-or-append (BOTH `issuing_agency_override` and, since Session 106, `issuing_agency_additional_override` — Rule 4 multi-issuer; never overwrites) + **Mode A3** trainer fill-when-null (a training sites list from College Collections' title editor, `training_sites_override`, fills with its first site; the resolved list is written to the overlay as `training_sites`, which the bake emits as `trainers`). Title renames recorded-not-applied (Mode B → the PR-5b re-key). Daily cron. | — |
| `_preseed_unclassified.py` | Exhibit | **STAGED pre-seed for the CER unclassified worklist** (Rule 5e — prefill-only, the curator's Save writes): brand families (Rule 5d), CSLB, statewide catalog, CPL-type router. Verified by `_verify_preseed_rules.py` (100 checks). Regenerate only against a FRESH bake. | — |
| `_preseed_null_issuers.py` | Exhibit | **STAGED pre-seed for the CER issuer lane** (`issuer_preseed.json`, plan schema v2: `title`/`trainer`/`issuer:null`/`resurface`). Lanes: statewide · statewide-agency (blank statewide issuer → curated agency, e.g. AWS welding) · family · **cert-family** (FAA aviation) · apprenticeship (Norco/Santiago DIR-DAS sponsors) · cx→CCC · course-as-exhibit ("" verdict) · Rule-5f local-trainer · Rule-5c course-title · Rule-5g title-style. Every staged title styled per Rule 5g (level word → end, "Intro" → "Introduction"). **Session 108 (#707): Rule 5c resolves code-shaped titles** — tight-hyphen parse ("CD-005"), decoration-immune sanity guard, college-scoped subject-PREFIX hop ("Cinema 24" → CCSF CINE 24), and a staged title that is still a bare code gets UPGRADED to the resolved CCN > C-ID > COCI title (receipted). **Sam's HS rule (#710):** fused `**HS` tokens (BIRMINGHAM CCHS), dotted "H.S.", all-caps/display-title HS signals, and multi-school rows → the "Local High School" placeholder; bare `HS ###` before digits is a SUBJECT code, never a school. Verified by `_verify_issuer_preseed.py` (63 checks, queue-anchored spots presence-conditional). Regenerate AFTER the cron publishes a fresh bake. | — |
| `_detect_cpl_type_dupes.py` | Exhibit | **READ-ONLY CPL-type-duplicate detector** feeding `credential_merges.json`. Signal A = normalized-title collisions (&/and/punctuation — prints ready-to-paste snippets, high precision). Signal B = same `course_id`+local-course, different `unified_title` (manual review), gated by full-title Jaccard ≥0.5 + a level-safe guard + (2026-06-09, Session 37) an **elective-bucket** gate that suppresses pairs sharing ONLY a generic dumping-ground course (mirrors the CER R1 ≥0.8-elective / ≥5-credential / ≤3-college rule; e.g. COMM M1038). On current data: Signal B 162→77 after the gate. | — |
| `_merge_credentials.py` | Exhibit | **CER credential MERGE (existing→existing).** Sibling of `_fold_unclassified.py` (which is unclassified→existing). Dry-run-first (`--apply`), V-gates V1–V4. Folds a `loser` unified_title into a `winner`: re-points the loser's raws in `unified_titles.json`, DROPs the orphan loser record in `credentials.json` (winner authoritative; MOVEs it if the winner has none), and re-points the loser's records in `coci_articulations.json`. For near-duplicate AI titles of the **same exhibit** (e.g. one exhibit entered under two CPL types → two titles — the 10-Key case). Idempotent: loser already gone → SKIP. Receipt → `credential_merges_out/<date>/`. (Session 32, #285) | — |
| `_sync_cos_certifications.py` | Exhibit | **CareerOneStop authority sync (runner-only).** Pulls the national Certification Finder registry (bulk flat file, API fallback) into `reference/cos_certifications.json` via `.github/workflows/cos-authority-sync.yml` (dispatch `mode=probe` first; monthly cron). Sandbox cannot reach careeronestop.org. Display requires USDOL ETA / MN DEED attribution. | — |
| `_verify_cos_sync_lanes.py` | Exhibit | **No-network verify harness for the COS sync lanes** (23 checks, mocked `api_get`): acronym-suffix split edge cases (level tokens exempt), both lanes' record shape, pagination scenarios (sub-limit page caps, ignored-startRecord bail, empty-keyword full-pass skip, fail-soft keyword). Run after ANY `_sync_cos_certifications.py` edit. (Session 101, #676) | — |
| `_sync_moc_crosswalk.py` | Exhibit | **Military COOL/MOC crosswalk sync (runner-only).** Pulls the O*NET MOC→O*NET-SOC crosswalk (milx bulk zip; numbered ONET1..4 columns, '-' sentinel, change-history rows aggregated per (branch, code)) into `reference/moc_crosswalk.json` (33,874 MOCs, 52% mapped) via `moc-crosswalk-sync.yml` (probe-first; monthly cron day-5; same COS secrets). The veteran-pathway bridge's first leg — the cert finder accepts a dotted O*NET code as KEYWORD (probe-proven), so MOC → ONET → COS certs → CER anchors. Registry tracker-internal (pages.yml prune). (Session 101, #679–#681) | — |
| `_match_cos_authority.py` | Exhibit | **COS authority match ladder.** exact → acronym → token-subset contains (level guard: Firefighter I ≠ II; `+`-folding: CompTIA A+ ≠ Network+) → org-fuzzy, over every unified title. Writes `cos_matches.json` (derived overlay → the CER ✓/≈ COS chips) + receipts `cos_match_out/<date>/`; ambiguous matches skipped + reported. `--apply-issuers` (null-issuer, unreviewed records, T1/T2 only) is a deliberate manual step. | `unified_title` |
| `_suggest_unclassified.py` | Exhibit | **Rule-5c identity suggestions** for the CER triage worklist (daily cron, after the exhibit auditor). Parses local course codes from unclassified raw titles → COCI (SUBJ,NUM) join (unanimous-identity + remainder-title-overlap guards; AP/IB/CLEP excluded) → suggests CCN > C-ID > COS-authority > modal-course titles as `unclassified_suggestions.json` (the worklist's 💡 fill chips; curator confirms). M-ID tier gated behind `--with-mids` until Sam declares the layer stable. Also writes `aligned`: each title's aligned course from its exhibit's credit recommendation (CCN > C-ID > M-ID > the college's title; a shared-word guard), which the `high-school-rop` procedure settles on (Sheet 147 card 2, 2026-10-31). | `raw_title` |
| `_build_exhibits_review.py` | Exhibit | **The titles waiting for a person (Sheet 147 card 1, 2026-10-31), read by College Collections' *Waiting for a title*.** Joins the procedures run's held titles to their aligned course, their exhibits (`statewide_data.js`) and the colleges holding a course of the same identity (`unified_courses_members.js`); writes `exhibits_review.json` (one title a line) and `exhibits_review_courses.json` (a could-adopt college's courses; no page reads it since the Exhibits tab's own queue left), and `exhibits_adoption.json`, Exhibit Adoption's per-credential view, read by the ASE page and other builders (Sheet 147 step 3: each college's credit lines and units, the courses each could-adopt college already teaches from `statewide_prescriptive.js`, the exhibits, the CIP sector, the peer median). Could adopt never reads `potential_names` (the TOP and C-ID overlap, off every screen since 2026-09-24; Rule 7). Nightly after `cer-procedures.yml`'s run and daily. A card's training sites come from the overlay's resolved `training_sites` when a curator set them in the title editor, else the reference's records. No student figure: those come from the reviewer-only `exhibit_title_students()`, which no page calls now. Guard `tests/exhibits_review_build_test.py`. | `raw_title` |
| `_build_exhibits_ai_sort.py` | Exhibit | **Credentials grouped like with like (Sam, 2026-11-01), built for the old Exhibits List's AI sort.** That List left on 2026-12-27; `_build_exhibit_slo_neighbors.py` alone reads the file now. Groups every credential by the subject words its title shares once level words are set aside (TF-IDF; discipline and issuer lighter; a center check and a 60 cap keep weak chains short), names each group, runs the groups A to Z, and marks spelling twins inside a group with a suggested fold (Arabic numerals, then "and"). Writes `exhibits_ai_sort.json`; daily after the credential reference. `--check` for staleness. | `ut` |
| `_build_exhibit_cert_links.py` | Exhibit | **The exhibit-to-cert link (Sam, 2026-11-01).** The many-to-many between canonical titles and the certs in `it_ai_credential_catalog.json` (the cert table, by its ids): a title holds the tests it names (all, or any one) or a course is aligned to one; names no catalog row claims stay unresolved. ASE first, its test names imported from `_sweep_exhibit_titles.py`. Writes `exhibit_cert_links.json`; daily, and nightly by the CPL queue's step 10 after the catalog. `--check` for staleness. | `ut`, catalog `id` |
| `_build_cpl_ai.py` | CPL-AI | The CPL-AI matching (Activity 1.1.1) as the dated snapshot `cpl_ai/pairs.json` (tiers 1 and 2, the page's credit and caveat), read by the Program Requirements dialog. `--fetch` by hand; `--check` validates. | `college`, course code |
| `_harvest_cpl_ai_reports.py` | CPL-AI | Reads the CPL-AI catalog and every per-pair report once (six at a time, resumable) into a raw read kept out of git. Frozen source: run by hand. | report `id` |
| `_build_cpl_ai_hosted.py` | CPL-AI | The whole dataset hosted: `cpl_ai/hosted/index.json` and one gzipped shard per certification, every field, all three tiers; read by the Exhibits tab's CPL-AI view. `--check` validates. | certification code |
| `_build_cpl_ai_join.py` | CPL-AI | The 115 certifications joined to common exhibits by hand, a reason each, written to `cpl_ai/exhibit_join.json` with `by_exhibit` for the ASE page and the Credential Catalog. `--check` fails on a re-titled exhibit. | certification code, `unified_title` |
| `credential_merges.json` | Exhibit | Curator-confirmed merge decisions consumed by `_merge_credentials.py`: `merges: [{loser, winner, reviewed_by, reviewed_at, reason}]`. Add a one-line entry per merge; re-run the tool. | — |
| `_subj4_dryrun.py` | Course | **Phase 1e measure-first dry-run.** Re-runnable. Reads the curator-confirmed canonical map, classifies every M-ID's fate, reallocates new course_ids deterministically by `(normalized_title, old_id)`, validates **5 gates** (including V4 `new_id_disjoint_from_untouched`, added 2026-05-23 after a 386-row silent-overwrite bug), surfaces curated-collision decision points, counts downstream apply scope, reserves CCN/C-ID sequence numbers + untouched-row suffixes. Writes `kb/subj4_dryrun/{report.md, alias_map.json, blocked.json, collisions.json}`. | — |
| `_subj4_apply.py` | Course | **Phase 1e atomic apply — REBUILT 2026-06-12 (Session 50, the canonical fold).** No longer consumes the frozen plan verbatim: calls `_subj4_dryrun.compute_plan()` (apply == spec by construction; `docs/kb-notes/methodology-apply-equals-spec-via-shared-allocator.md`) with gates **P1** recomputed-plan == frozen reviewed plan (byte), **P2** apply-readiness, **P3** `--curation-export` fresh-read rebuilds the committed overlay, **G1–G8** post-mutation conservation. Mutates minted/singletons/memberships/articulations/curation in place (per-row `_subj4_fold_from` stamps; `merge_into` values re-pointed; record order kept for diff hygiene), emits the exact Supabase `kb_curation` ops (`supabase_ops.json` — executed via the MCP `execute_sql` lane in the same cron window after a PK-order simulation), restamps the consumed dry-run's `_status`. Receipts: `kb/subj4_fold_out/<date>/`. ⚠ The 2026-05-23 receipts in `kb/subj4_apply/` are REGISTERED HISTORY (`_rekey_promotions.py` ALIAS_MAPS) — never overwrite that dir. | — |
| `_post_apply_chain.py` | Course | **Rule-7 post-apply chain driver (Session 50).** Runs the none-skippable downstream chain after a re-mint apply + ALIAS_MAPS registration, fail-fast with `--from` resume: promotions re-key → CSR re-seed → row audit → desc receipt → title receipt → fold-verify dry-run (redirected via `SUBJ4_DRYRUN_OUT` so the frozen receipts aren't churned). Prints the before/after `subject_collision_signal` receipt. | — |
| `foreign_language_subj4.json` | Course | **Umbrella-discipline map (Session 37).** Per-language SUBJ4 for the "Foreign Languages" MQ umbrella — `FL` + 2-letter (FLSP/FLFR/FLCH/…); classifier uses the self-describing TOP-11xx language taxonomy (a rare exception where the TOP title names the language) *corroborated by* title + member-subject — not TOP alone. NOT a cron artifact. See `docs/fl_subj4_remint_scope.md`. | language |
| `_fl_subj4_dryrun.py` | Course | **READ-ONLY measure-first dry-run** for the FL SUBJ4 split. Classifies 409 FLNG M-IDs + 1,045 singletons → per-language SUBJ4 (99.5%, via the self-describing CCC TOP-11xx taxonomy); manifest at `kb/fl_subj4_dryrun/manifest.json`. | — |
| `_apply_fl_subj4_remint.py` | Course | **FL SUBJ4 re-mint apply (Rule 7).** Re-prefixes `FLNG M#### → FL** M####` (keeps the unique number → collision-free, no re-sequence); re-keys courses/singletons/memberships/articulations/curation + the `discipline_canonical_subj4` "Foreign Languages" umbrella entry. **Discipline stays "Foreign Languages."** Dry-run + `--apply`, V1–V4; receipt `kb/fl_subj4_out/<date>/alias_map.json`. (Session 37, #328) | — |
| `discipline_aliases.json` | Course | **Fan-in alias map (Session 38).** Canonical discipline → its **alternate names** ("Kinesiology" ← "Physical Education"; "Drama/Theater Arts" ← "Theater Arts"). The inverse of the umbrella split: two MQ names for one converging field fold to a canonical; the alternate stays in the MQ vocab (never deleted) + surfaces as an "also:" chip. See `docs/kin_pe_convergence_scope.md`. | canonical discipline |
| `_apply_kin_pe_convergence.py` | Course | **KIN/PE fan-in convergence apply (Rule 7, Session 38, #334).** Discipline-scoped (NEVER `subject_4letter` — `PHYS` was overloaded with Physics): "Physical Education" → Kinesiology, carve-outs adapted→`PEDS` (new MQ "Physical Education Disabled Students") + intercollegiate→`ATHL`; the 88 level-safe (band,`_fam_key`+roman-strict) duplicates MERGE into their KINE twin (band-cap fit), orphans re-sequence. Dry-run + `--apply`, V-gates; receipt `kb/kin_pe_out/<date>/alias_map.json`. | — |
| `_apply_drama_theater_convergence.py` | Course | **Drama/Theater fan-in apply (Rule 7, Session 38, #335).** "Theater Arts" → canonical "Drama/Theater Arts" (MQ slash form), SUBJ4 `THEA`; 4 merges + 50 re-sequences + 266 discipline flips. Asserts no SUBJ4 overload before touching anything. Receipt `kb/drama_theater_out/<date>/alias_map.json`. | — |
| `_apply_convergence_singletons.py` | Course | **Singleton-layer convergence extension (Session 38, #335).** The parent applies left ~56k stand-alones on the old names; same rules, NO merging at this layer (the worklist's job): 2,929 ids re-keyed collision-aware in the stand-alone `M<band><d><LL>` space + 1,187 discipline flips. Receipt `kb/convergence_singletons_out/<date>/alias_map.json`. | — |
| `_apply_kine_flsp_twin_merge.py` | Course | **KINE/FLSP strict twin-merge (Rule 7, Session 39, Sam-authorized).** Merges ONLY the strictest twin class the convergences exposed — same discipline + band + STRICT level-safe fam (roman-fixed) + `credit_status` + `typical_units`; winner = most corroborated; merge-only (no re-numbering). 70 groups / 74 losers (16,217 → 16,143). Prints any curation rows needing the **Supabase `kb_curation` mirror** (fan-in guard 6 — the local overlay is a rebuild target). ⚠ Do NOT extend to `CISC` without the single-letter guard (`R Programming` ≠ `C# Programming` — `docs/cis_cs_convergence_scope.md` §3). Receipt `kb/twin_merge_out/<date>/alias_map.json`. | — |
| `_subj4_apply_supabase.py` | Course | **Phase 1e Supabase row renames.** Pre-fetches the curated `course_id` set (so we only PATCH the ~7 aliases with live rows instead of fanning out 13k network calls — caught 2026-05-23). Best-effort per record with verbose log at `kb/subj4_apply/supabase_log.json`. | — |
| `_uc_cur_zscheme_dryrun.py` | Unified | **UC-CUR → Z-scheme re-mint dry-run (Rule 7, Session 56).** Re-keys the synthetic `UC-CUR-AUTO*` unified-course ids → `SUBJ Z<band><seq:03d>` (e.g. `BIOL Z9001`). SUBJ4 = canonical of members' modal discipline **+ umbrella exception** (FL/KIN keep splits); band 9/1 from credit_status; seq by title-sort. `compute_plan()` is the shared allocator (apply == spec). 7 validation gates; emits `kb/uc_cur_zscheme_out/<date>/{alias_map.json, zseq_seed.json, collisions.json, supabase_apply.sql, report.md}`. Re-runnable, deterministic. | — |
| `_seed_authority_codes.py` | CSR | **Item 19 of the 2026-09-03 rulings — the C-ID / CCN chip data.** Attributes every authority subject code to a discipline from `promotions.json` evidence plus the rulings (ruled > canonical > majority above item 17's floor > name home) and writes `ccn_subject_code`, `cid_subject_codes`, `canonical_source`, `authority_chips`, `authority_flag` into `discipline_canonical_subj4.json`; receipt `reference/authority_subject_codes.json`. Re-run after any fold (`_post_apply_chain.py` step `authority`). `--check` writes nothing. | `tests/authority_codes_seed_test.py` |
| `_authority_recode_dryrun.py` | Course | **Authority recode dry run (items 7–16 of the rulings, Rule 7).** A keep-number prefix re-key for the ruled Common SUBJ changes, the per-language codes and the agriculture families (two signals agree, TOP never alone); Z ids move with their namespace; two-pass allocation (no cascade); identities-map ghosts reported, not counted. `compute_plan()` is the shared allocator. Receipts `authority_recode_out/<date>/{alias_map, collisions, fl_classification, ag_classification, seed_edits}.json + supabase_ops.sql + report.md`. | `tests/authority_recode_dryrun_test.py` |
| `_authority_recode_apply.py` | Course | **Authority recode APPLY (items 7, 9, 10, 11, 12, 13, 14, 16; readings ruled yes to all 2026-09-03).** Recomputes the dry run's plan (apply == spec), gates it against the frozen receipt (P1) and a fresh read of `kb_curation` at write-time (P3), then re-keys the catalog, memberships, articulations + identities, curation keys + pointers, the zseq counters, the seed (ruled codes, umbrella flags, the FTVE fan-in pair) and `foreign_language_subj4.json`; `_authority_recode_from` stamps. Receipt restamped APPLIED + `supabase_ops.json` (the re-key workflow + the `_CANON_SUBJ4::` pick updates). | `tests/authority_recode_apply_test.py` |
| `_zband_retire_apply.py` | Unified | **Z-band retirement APPLY (items 20-21; readings cards 11-13).** Same gate pattern; re-keys the overlay's Z self-rows and pointers, MATERIALIZES every retired identity as an M-ID record (`origin: machine cluster`, the members' aggregate, no membership entry of its own), folds the legacy anchors in `common_courses.json` (+ `origin`) and the crosswalk, and retires `uc_cur_zseq.json`. Receipt restamped APPLIED + `materialized.json`. | `tests/zband_retire_apply_test.py` |
| `_zband_retire_dryrun.py` | Unified | **Z-band retirement dry run (items 20–21, Rule 7).** Every `SUBJ Z<band><seq>` takes the lowest free M number in its bucket in Z-sequence order (the band digit stays); the legacy `M-ID SUBJ ###` anchors in `common_courses.json` fold by member count; `--after-recode <dir>` composes with the recode receipt. Reports capacity per bucket (Kinesiology credit: 996 of 999). Receipts `zband_retire_out/<date>/{alias_map, capacity, duplicates}.json + supabase_ops.sql + report.md`. | `tests/zband_retire_dryrun_test.py` |
| `_prefix_fold_dryrun.py` | Course | **Prefix fold dry run (the worklist the 2026-09-03 land surfaced, Rule 7).** A keep-number prefix re-key for every row fold-verify wants to re-key — the materialized machine clusters minted in June under a prefix their members' discipline does not own, and the legacy strays the July cohorts re-disciplined without the prefix following. Reuses the recode's allocator (two passes, continuation bands, CCN / C-ID reservations, overlay keys on the collision surface); a row whose discipline rests on TOP alone, or on nothing, is HELD; umbrella spans (KINE/ATHL, the languages, agriculture) never move; V8 proves parity with fold-verify's `re_key` set; `--scope materialized|legacy` cuts a receipt per verdict. Receipts `prefix_fold_out/<date>/{alias_map, collisions, held}.json + supabase_ops.sql + report.md`. | `tests/prefix_fold_dryrun_test.py` |
| `_prefix_fold_apply.py` | Course | **Prefix fold APPLY (the receipted half of the dry run; Rule 7).** Recomputes the plan through the dry run's `compute_plan` (apply == spec) under the receipt's own flags (`--scope`, `--ruled-held`) and refuses a receipt cut under others (P1), gates it against the frozen alias map (P1) and a fresh read of `kb_curation` at write-time (P3), refuses a second run of the same receipt (P0: the receipt's stamp + the docs' `_prefix_fold_applied` era list), then re-keys the catalog, memberships, articulations + identities (a moved entry wins its key; a stale entry on a landing key is dropped), the overlay's keys + pointers, and the materialized records' `_machine_cluster_members` lists; `_prefix_fold_from` stamps beside the earlier ones. Thirteen conservation gates; `--apply` needs `--ruling`. Receipt restamped APPLIED + `supabase_ops.json` (the re-key workflow; no picks — a fold changes no canonical code) + `validation.md`, which states the `re_key` count fold-verify must read after the land (the held rows + the rows outside the scope). | `tests/prefix_fold_apply_test.py` |
| `_uc_cur_zscheme_apply.py` | Unified | **UC-CUR → Z-scheme apply (Rule 7, Session 56).** Imports `compute_plan`, asserts the alias == the dry-run receipt, re-keys `kb/coci_curation.json` in place (0 UC-CUR left), writes `kb/uc_cur_zseq.json` (option B persisted counter), restamps the receipt → APPLIED, V-validates. The Supabase half runs via `_rekey_kb_curation_supabase.py`. | — |
| `_rekey_kb_curation_supabase.py` | — | **Reusable Supabase `kb_curation` re-key (Session 56).** Reads a committed `alias_map.json` and PATCHes `course_id` + `merge_into` value via PostgREST with `SUPABASE_SERVICE_KEY`; idempotent (clean bijection), retried, self-verifies 0 old keys remain. Run via `.github/workflows/supabase-rekey.yml` (the only place the service key lives). For EVERY future re-mint's Supabase half (the alias map is too large to hand-pass as SQL). `docs/kb-notes/playbook-rekey-shared-db-from-alias-map.md`. | — |
| `_overmerge_dryrun.py` | Course | **Over-merge re-mint dry-run (Session 18).** Reads the auditor's `member_top_divergence`-flagged M-IDs (1,299) and plans a 1:N **split** into discipline-pure pieces. Pass-1 split brain is title/subject/description-aware (first-match-wins): review-hold → title→discipline keep-whole (`overmerge_title_discipline.json`) → container-by-subject → member-discipline cascade (SUBJ4→subject_map→TOP→description, raw-subject fallback). Collapses members sharing a CourseControlNumber into atomic units (cross-listed = one course). V1–V4 gates; writes `kb/overmerge_out/<date>/{report.md, alias_map.json, review_hold.json, collisions.json}`. Re-runnable. | discipline |
| `_overmerge_apply.py` | Course | **Over-merge re-mint apply (STAGED, dispatch-only).** Consumes `kb/overmerge_out/<date>/alias_map.json`; constructs corroborated + singleton piece records from each piece's members; mutates the 5 `coci_*.json` + curation in place. FRESH-READ + partial-apply abort + V1–V4 (V2 member-conservation, V4 article-cardinality via disjoint-partition) + stamp-based idempotency. Default DRY; `--commit` writes. Sibling `_overmerge_apply_supabase.py` + `.github/workflows/overmerge-apply.yml` (`workflow_dispatch`, concurrency `daily-dashboard`). | — |
| `overmerge_title_discipline.json` | Course | **Curator title→discipline keep-whole map** for the over-merge re-mint (data, not a generator). Seeded from Sam's dry-run review notes (Social Media→Multimedia, Death & Dying→Gerontology, …). A flagged M-ID whose title matches is kept WHOLE at the mapped discipline (single course whose TOP/subject varies by college). Grows as curation continues. | discipline |
| `_build_aligned_exhibits.py` | Course | **Re-runnable, deterministic.** Standalone generator for `unified_courses_aligned.js` (`window.CPL_UC_ALIGNED`) — the **CCR inverse view** (one row per course → the aligned exhibits/credentials that articulate to it; mirror of the EACR). Pivots `coci_articulations.json` by `course_id`; imports `excel_to_dashboard._write_aligned_exhibits_js` so the committed file is byte-identical to the daily regen. No timestamp → no-op daily diff. (Session 29, #259) | — |
| `_build_cpl_by_discipline.py` | Course | **Re-runnable, deterministic.** Standalone generator for `kb/discipline_cpl_rollup.json` — the **CSR rollup** (one row per discipline → how many exhibits/credentials articulate to its courses, across how many colleges). Rolls `coci_articulations.json` up by discipline (discipline sourced from the minted catalogs). Imports `excel_to_dashboard._write_cpl_by_discipline_json`. Sorted keys, no timestamp. (Session 29, #260) | — |
| `_audit_cid_claims.py` | Course | **C-ID claims a course's own content calls a mis-entry.** Read-only, in the daily build. Writes `kb/cid_claim_audit.json`: claims with no ASCCC approval whose title and description match no other course in the group. |
| `_apply_cid_claim_holds.py` | Course | **Moves the credit records of the claims set aside** in `kb/reference/cid_claim_holds.json`. Dry run first (`--apply`). A move also needs `kb/_build_ccr_cpl.py` in the same pull request (#5441). |
| `_audit_group_followers.py` | Course | **Same-titled groups that sit under a C-ID they do not match.** Read-only, about 9 seconds; run it after a re-mint. Decisions and reasons: `kb/reference/cid_group_followers_read.json`. `--validate` scores the signal on approved courses. |
| `_build_dependency_map.py` | — | **Re-runnable, deterministic (Session 209, #1396 — Sam's remediation A).** Derives the dataset → consumers dependency map FROM THE CODE: Supabase tables/RPCs/edge functions across all three PostgREST base conventions, helper call-site harvesting (verb-first args included), URL-const direction followed to the fetch sites, runtime `fetch()` of files, loadScript/global chains, Node fs helpers, Python literal paths, workflow run/git-add/push-shape parsing, and anchor-verified seeds for dynamic reads (a rotted anchor drops its edges WITH a warning). Emits `dependency_map.json` + `docs/reference/dependency_map.md`; `--check` runs in CI (js-tests). Content guards: `tests/dependency_map_test.py`, each perturbation-tested. **Projected by** `_build_governance_candidates.py` (#1397) and `_build_cobi_admin_surface.py` (#1398) — one derivation, many projections. | dataset id |
| `dependency_map.json` | — | **GENERATED by `_build_dependency_map.py` — do not hand-edit.** Full edge list with file:line evidence: every dataset's consumers (with tab/page attribution + read/write direction), producers, main-committing workflows, stale-copy risks, and the unmeasured tail. The machine-readable half of `docs/reference/dependency_map.md`; the two are written together and drift-checked together. | dataset id |
| `_seed_top50.py` | Credential | One-shot generator for the Phase 2 hand-curated credential seed. **Do not re-run** — would overwrite human edits. Kept for provenance. | — |
| `_seed_cx_common_courses.py` | Course | One-shot generator for the Phase 2 Cx seed (AI-assisted draft). **Do not re-run** — would overwrite human edits. Kept for provenance. | — |
| `_seed_coci_unified_courses.py` | Course | One-shot generator for the `coci_unified_courses.json` variant-unification clusters (`UC-XXXXX`). **Output DISSOLVED 2026-05-30** — the token-sorted title key collapsed distinct course levels (e.g. "Algebra 1: Part 2" == "Algebra 2: Part 1"), the clusters were never curator-reviewed, double-emitted their members as Stand-Alone rows, and carried zero articulations. The curator-confirmed **Suggested-merges worklist** supersedes it (itself level-COLLAPSING since Session 57 — but every merge is human-confirmed, the safety the auto-applied clusters lacked). `clusters` dict now empty (archived at `archive/coci_unified_courses_clusters_2026-05-30_pre-dissolution.json`). The `id_system: Cluster` category was then **retired entirely**: curator `merge_into` targets keep their native identity (M-ID/C-ID/CCN) or, when synthetic (`UC-CUR-*`), get the new `id_system: Unified`. **Do not re-run.** | — |
| `_apply_crossdisc_remint.py` | Course | **Cross-disciplinary re-mint apply (Rule 7, Session 36, #315).** Idempotent. Mints/relabels the **cross-listed shell-course** identities — courses sharing ONE Course Outline of Record across many subject codes so students earn credit in their own degree's discipline: `RSCH M1001` "Undergraduate Research Experience" (folds `MATH M1262` + 17 singletons) + `WKEX M1001` "Work Experience Education" (net-new; 2,190 members, 105 disciplines). Sets `cross_disciplinary: true` + `discipline: "Interdisciplinary Studies"`, writes `cross_listed_disciplines` onto the **minted record** (cron-safe — `coci_curation.json` is rebuilt from Supabase), parses the member TOP `"0401.00: Title"` → bare code via `split(":")` for the discipline union, and CANON-guards a self-alias. Alias receipt `kb/crossdisc_out/alias_map.json`. The auditor EXEMPTS `cross_disciplinary` rows (`kb/_row_audit.py` early-return). | discipline |
| `_discover_map_datasets.py` | Pipeline | **One-click MAP-dataset grain + skill-level analyzer (Session 36, #316/#317).** Read-only probe behind `.github/workflows/discover-map-datasets.yml` (`workflow_dispatch`, no secrets, no commit) — the "cron-as-window" mechanism (a Claude session can't reach the MAP hosts; a runner can, and Claude reads the run log). Column-oriented parse (`columnValue`), PII-safe (`<5` mask, no identity cols). Confirmed the Exhibit CRs Catalog grain + the ACE skill-level structure. | — |
| `_probe_new_custom_reports.py` | Pipeline | **Candidate-name sweep for an unknown MAP viewName (Session 170, #1246).** Same cron-as-window mechanism. ⚠️ Its 2026-08-19 run reported "NONE exposed" and was WRONG: `columnName: []` had silently stopped enumerating (it now 500s on known-good views), so the success condition could not fire for ANY view. Now runs a POSITIVE CONTROL first and stamps a warning over its own verdict if that fails, and collects 5xx responses separately — on that run 500 meant *real* and the single 500 was the one real view, printed as ✗. Kept for the next unknown view; off by default. | — |
| `_probe_new_custom_reports_followup.py` | Pipeline | **The control that caught the above (Session 170).** Asks a known-good view the same question in the same run, and repeats the odd-one-out 5xx to tell a fault attached to the NAME from one attached to the moment. Off by default; its questions are answered. | — |
| `_probe_confirmed_custom_reports.py` | Pipeline | **Serve-check for the three CONFIRMED reports (Session 170, #1246/#1247).** A header pasted from the report BUILDER proves the report exists in the builder, not that the API serves it — and only the API makes it self-refreshing on the cron. Confirmed all three (dataCount matching the builder exactly) and reconciles each against what Supabase holds. Profiles a view only after its schema passes a PII denylist, printing what was withheld. | — |
| `_probe_lifecycle_checks.py` | Pipeline | **Runner-side schema probe for the student views (Session 222, #1437).** Same cron-as-window mechanism, first step of `discover-map-datasets.yml`: a positive control, then enumeration by `["*"]` (`columnName: []` answers 500 on every view now), a diff against the daily fetch's request plus a WATCH list (a wired column would otherwise silence the diff), a bisect fallback, and a PII-denylisted profile of new columns — types, fill, values on ≥25 rows, within-student constancy, pairwise overlap, and the applied-without-eligible count by college. Found the six CPL lifecycle booleans and confirmed `CollegeID2` absent. `tests/probe_lifecycle_checks_test.py` (76 checks). | — |
| `_verify_exhibit_cr_eligible.py` | Pipeline | **Synthetic-payload test (Session 36, #318–#320)** for `excel_to_dashboard._rollup_exhibit_cr_catalog` — the egress wall blocks the real catalog, so this guards the rollup LOGIC (Title→unified_title bridge, MAX-per-(exhibit,skill,CR) de-dupe, credit-UNIT sum, MAX-per-exhibit-then-sum student headcount, military-title exclusion). 10 checks. Run `python3 kb/_verify_exhibit_cr_eligible.py`. | — |

## Course identifiers — precedence CCN-ID > C-ID > M-ID

Every common course gets the **best available** identifier, recorded in
`id_system`:

1. **CCN-ID** — an AB 1111 **Common Course Number** (e.g. `ANTH C1000`),
   the statewide, student-facing common-course identity. Format: 4-letter
   subject + `C` + 4-digit number (+ optional `H`/`E`/`L`). The
   purpose-built system for cross-college course identity, so it wins when
   present. Source: `reference/ccn_courses.json`. (Only 58 courses are
   CCN-numbered so far — Phase II rollout.)
2. **C-ID** — a **Course Identification Numbering System** descriptor
   (e.g. `ACCT 110`). The established articulation/transfer descriptor.
   Source: `reference/cid_descriptors.json`.
3. **M-ID** — a synthetic **MAP-originated** descriptor in CCN-shaped
   4-character form: corroborated (≥2 colleges) gets an all-digit
   `SUBJ M####` (band digit + 3-digit sequence, e.g. `AUTO M1001`);
   stand-alone (1 college) gets `SUBJ M####` where the trailing 2 chars
   are letters (band + 1 digit + 2 letters, e.g. `AUTO M10AA`). The
   leading `M` sits where CCN puts `C`, so the key is unmistakably
   ours — never read as an official CCN/C-ID. Minted **only** when no
   CCN or C-ID aligns. Re-mint 2026-05-22 (PR #84); the prior format
   `M-ID SUBJ NNN` is dead — `kb/remint_out/alias_map.json` is the
   authoritative old→new. Full decisions / validation / lessons:
   [`docs/coursecontrolnumber_remint.md`](../docs/coursecontrolnumber_remint.md).

Why M-ID exists: only **~11%** of CCC courses carry a C-ID, and most carry
no CCN either. Without a shared key, an articulation a college earns
(e.g. "AUTO A5 Brakes → ASE A5") cannot propagate to the other colleges
teaching the same course, because `(discipline code + number + title +
units)` never matches across colleges. The identifier — CCN-ID, C-ID, or
M-ID — is the shared key that makes an articulation **systemically
adoptable** from one college to many. When a course later earns a CCN or
C-ID, re-key it from its M-ID and set `id_system` accordingly.

## COCI Lookup tab data (added Session 110)

`kb/_build_coci_lookup.py` builds the **COCI Lookup** tab's files from
`kb/reference/coci_course_list.xlsx` and the courses programs name that it lacks
(`kb/course_list.py`), each with the common course the site shows
(`unified_courses_members.js`; a course that file leaves out takes its minted
M-ID): root `coci_lookup_data.js` (compact row array, ~17 MB, lazy on first tab
open) + 25 `coci_lookup_desc_<A-Z>.js` description shards (fetched per expanded
row) + `cpl_coci_course_keys.js`. The daily build runs it right after the
pipeline (S881) and it writes only the files whose rows changed, so a pull
request leaves them out. The tab renderer is root `coci_lookup.js`.
Since S744 (#3908) the build folds Cerro Coso's and Porterville's glued campus
letter (`PHEDC 103` to `PHED C103`) from the explicit lists in
`kb/coci_campus_letter.py`, dropping the twins the fold exposes.
Since S745 (#3918) its `GLUED` map folds 25 explicit Chabot codes glued to a
number (`ATHL7`, `PEAC11`) the same way.

`kb/_build_program_certs.py` (S745, #3920) writes `kb/status/program_certs/`,
the *Industry certs* chip on a CPL Pathways program card: the industry-cert
exhibits articulated to a program's courses (*earns CPL here*) and the certs its
catalog text names (*prepares for*); the matcher's measure is
`kb/status/program_certs/_measure.md`.
Since S746 (#3925) it also writes a `trained_by` group, the *Trained by* line:
training committees and JATCs only, because `training_agency` in
`kb/credentials.json` often names the one site that filed a widely articulated
credential (`d-trained-by-committees-only-s746`).

`kb/_build_roep_display.py` reads, since S746 (#3927), `kb/exhibits_adoption.json`
(MAP's live articulated-exhibit view) as a third CPL-here source
(`adoption_index`), adding a credential to a course only where MAP's CR read and
the dated feed do not already name it. Since S881 ([#5889](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5889))
a record that holds no course carries the state's own course list, marked as not
matched with the catalog. It claims no rule, because the state names a program's
courses and never which of them are required.

`kb/_build_adult_ed_could_adopt.py` writes the Adult Ed page's credit lists each
night, in `cer-procedures.yml`: the colleges that could adopt a credential, and
since S881 the colleges that give credit
([#5888](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5888))
and MAP's exhibits to adopt
([#5891](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5891)).
A run that would take away more than one pairing in ten writes nothing and exits
3, since a short MAP export is the likelier cause.

`kb/_program_records_read_again.py` files a new read over a program record that
cited the wrong page, and keeps the old file's hash for the undo
([playbook](../docs/kb-notes/playbook-put-right-a-record-read-from-the-wrong-page.md)).

`kb/_request_evidence_scores.py`
([#5897](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5897))
scores each row of the evidence a credit request carries, on GitHub's runner, and
stops at $3.50 over all its runs.

`kb/_build_state_list_programs.py`
([#5937](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5937))
writes `kb/status/state_list_programs/`: every active program with no catalog
record of its own, from the state's course file, with each course's credit. It
runs in the nightly build (`scripts/daily_build.sh`). CPL Pathways reads the
files, marks each card as not matched with the catalog yet, and skips a program
whose record was filed since, so a pull request that files records does not
rebuild them.

`kb/_statewide_objectives.py`
([#5941](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5941))
writes the migration of `add_statewide_objectives()`, which gives a common course
with no objectives on file the words of the statewide course outline
(`source_system = 'ccn_template'`, flag `statewide_template`), and takes them away
again where the college's own list stands.

`kb/_sister_outcomes.py --live` rebuilds `kb/sister_outcomes.json` each night in
`cer-procedures.yml`
([#5939](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5939)): for a
course with no outcomes on file, the college of the same district whose outcomes
the page may show, labeled as that college's.

## Governance register (added Session 120, 2026-08-05)

`kb/governance_register.json` backs the team-gated **⚖️ Governance** tab
(root `governance.js`). It holds the parts that are true because a human decided
them — **decision rights** (who decides each data element, and what we do when
it's empty), **acceptance standards** (how far each input is trusted; generalises
the TOP "corroborate, don't gate" doctrine to every other source), **cadences**,
and the **open questions**.

Deliberately absent from the file: anything measurable. Every fact the page could
be *wrong* about — completeness counts, when a cadence last ran — is computed at
render time from the gated MAP contact tables, because a stored fact is one that
can quietly go stale. Rule of thumb when editing: *could this be false without
anyone editing the file?* If yes, it does not belong here. Every `owner` field is
intentionally `null` and renders as a visible gap; filling them is the review, not
a defect. Story: [`docs/governance_lessons.md`](../docs/governance_lessons.md).

## Status

**Phase 2 seed — hand-curated, 50 raw titles** (credential layer) plus
the Cx-seeded course-identity layer (244 common courses). This is the
quality anchor against which the Phase 3 full first-pass classification
(~3,200 distinct raw titles) will be evaluated. Not yet wired into
the daily pipeline; `excel_to_dashboard.py` does not consult these
files. Pipeline integration is Phase 4.

**Curation pass 1 (2026-05-20, `kb/_curation_01.py`)** — human review of
the course-identity layer: cleared all 38 flagged entries (4 fuzzy C-ID
matches confirmed/split, 16 approximate disciplines + 18 single-source
entries resolved), split the Spanish level ladder (SPAN 100/110/200/210),
and introduced the `cross_listing_group` field with two seeded groups
(CAD drafting `XL-0001`, photojournalism `XL-0002`). 246 common courses;
49 carry `reviewed_at`/`reviewed_by`.

**Course descriptions (2026-05-20, `kb/_add_descriptions.py`)** — added
`description`/`description_source` fields. Populated the 22 C-ID entries
with authoritative C-ID descriptor text (now carried in
`reference/cid_descriptors.json`); cross-listed M-ID mirrors inherit their
C-ID sibling's description (23 total). Synthetic M-ID descriptions are
deferred to the Phase 3 classification pass.

**Backlog — crosswalk Phase C is PARKED (2026-05-22):** splitting the
`cid_conflict` rows can't be done at the generator level because the
`(subject, number)` membership key is lossy (same key = different course across
colleges; ~32% of conflict member-pairs map to >1 C-ID). The real fix is a
`CourseControlNumber`-grained re-mint of memberships (its own project — scope
before build). Conflicts stay safely surfaced via the "C-ID conflict" badge;
Phase B clean consolidation is the automatic stopping point. See CLAUDE.md
"Crosswalk re-key initiative" for the full diagnosis.

**Memory-table auditor (2026-09-05, `kb/_memory_audit.py`)** — the third
lint, over the shared team memory `cpl_memory`. `_row_audit.py` keeps the DATA
honest and `_docs_audit.py` the PROSE; governance row DR-19 had recorded that
"the memory table has no lint". Same shape as the other two: READ-ONLY, never
writes to the database, dated JSON + markdown receipts under `kb/memory_audit/`.
It reads an EXPORT (the sandbox cannot reach Supabase — `--from-json` on the
`json_agg` result of the query in its docstring, or `--fetch` where
`SUPABASE_SERVICE_KEY` exists). Twelve rules, the structural half of "is this
row still true": `dead_path` (a cited file that no longer exists in any of the
three repos), `dangling_related` (a `related` slug naming no row; KB-note and
lane-file names are recognized as a convention, not a typo), `related_to_retired`,
`stale_stamp` (a stale row still wearing `verified_by`), `unattributed_verified`,
`pr_not_on_main` / `pr_reverted` (against `git log`), `near_duplicate` (a pure-
Python port of pg_trgm similarity at Session 190's 0.55 cut), `snapshot_claim`
(a count-carried fact with no date — memory should hold the ruling, not the
value), `null_slug`, `author_alias`, `proposed_with_human_verifier` (real
attribution, never swept — Sam's to promote), `question_resolved`. The
SEMANTIC half — a claim overturned by a later ruling — is still a read against
`docs/reference/lanes/`, done by a session under a receipt
(`kb/memory_audit/2026-09-05-receipt.json` is the worked example: 527 proposed
rows tested, every write logged to `cpl_memory_log` with its before-image).
First run: 3 dead paths in 653 citations and 1 near-duplicate pair — structural
rot is rare; the staleness is semantic. Guarded by `tests/memory_audit_test.py`
(47 checks, each rule both ways). Run: `python3 kb/_memory_audit.py --from-json <export>`.

**cpl_memory markdown digest (`kb/_build_cpl_memory_doc.py`)** — renders the
compact Obsidian mirror `docs/memory/cpl_memory.md` from a JSON snapshot
(`--from-json`). `--check` fails when a rebuild would change the output.
CI uses fixture data (`tests/cpl_memory_doc_build_test.py`); it never needs
live database credentials. The repo is public, so it lists only verified decisions
and pitfalls whose slug another committed file already names, by date, slug and
title; rulings stay on `docs/reference/sam_rulings.md`.

**sam_rulings parity checker (`kb/_check_sam_rulings_parity.py`)** — read-only
comparison of dated rows on `docs/reference/sam_rulings.md` against a
`cpl_memory` snapshot. Reports matched-by-slug, matched-by-text-missing-slug,
missing slugs, drifted slugs, and unbacked rulings. It does not write the
rulings page. Guard: `tests/sam_rulings_parity_test.py`.

**Decision-sheet replies (2026-09-05, `kb/_decision_sheet_replies.py`)** — the
reply controls every decision sheet carries: a verdict chip per item (Yes takes
the recommendation), a *Follow up* toggle, a note; saved to the artifact's own
store (published with `capabilities: {db: {}}`, read back with the Artifact
tool's `read_db`, collection `replies`) or, off the artifact, kept in the
browser with a *Copy replies* line. `--inject <sheet.html>` adds them to a
finished sheet idempotently (marker-guarded); `replies_block()` is for a builder
that wants them at source. Playbook:
`docs/kb-notes/playbook-decision-sheet-replies.md`.

**Docs-corpus auditor (2026-08-09, `kb/_docs_audit.py`)** — the PROSE
counterpart to `_row_audit.py`, and deliberately the same shape: READ-ONLY by
default, dated JSON + markdown receipts under `kb/docs_audit/`, one narrowly
scoped mutation behind `--apply`. `_row_audit.py` keeps the DATA honest;
nothing kept the docs honest, and the docs corpus is the larger of the two.
Wired as **step 0 of `/checkpoint`** so its findings shape what the checkpoint
writes rather than arriving after.

Eleven rules: `superseded_handoff` (FIXABLE — stamps `superseded: true` on every
`session_<N>_handoff.md` below the highest, so search can filter them),
`oversized_doc` (per-LANE budgets — an always-loaded file, a KB note and a
lessons doc have different economics), `stacked_roadmap_cell` (a §11 cell that
has become an append-only log), `kb_note_frontmatter`, `kb_note_dialect`
(informational — the corpus stated a note's type three ways and its date two;
**normalized to one dialect 2026-08-28, so this now reads 0**),
`american_spelling`, `frontmatter_log_chain` (a frontmatter field being used as
a changelog), `unindexed_kb_note` (satisfied by `docs/INDEX.md` **or any
`docs/catalog/*.md` INDEX links to** — reachability is the invariant, not a
filename), and `vault_heavy_path` (emits a paste-able Obsidian
`userIgnoreFilters` block from what is actually on disk).

⚠️ **Two rules added 2026-08-28 (Session 206), both guarding a RELOCATION.**
Moving content is only half a move; the other half is the pointer left behind,
and a missing pointer is silent by construction — the offloaded file is fine, the
always-loaded file is fine, and only the LINK between them is gone.

- **`unreferenced_offload`** — an offload under `docs/reference/` that
  `CLAUDE.md` never names. It exists because the consolidation itself got this
  wrong: Rule 9's checkpoint list still named only the three 2026-07-10
  pare-downs after 30 lane files had moved. **Reachability is the invariant, not
  a direct mention** — one hop through a doc `CLAUDE.md` points at counts, the
  same standard `unindexed_kb_note` applies. ⚠️ It matches the PATH, never the
  bare directory name: the first cut tested for `lanes` and passed on a
  deliberately broken file, because `CLAUDE.md` says *"Three doc lanes in this
  repo"* for an unrelated reason.
- **`presentation_doctrine`** — a rule governing what a human LOOKS AT that has
  left the always-loaded file. *"PLAIN WORDS, NO GLYPHS"* has now been lost twice
  the same way: recorded in `cpl_memory` on 2026-08-14 while the Admin tab
  shipped covered in emoji that week, then carried out of `CLAUDE.md` entirely
  when a §11 row was relocated. ⚠️ It reads the rule BULLETS only — searching the
  whole file was satisfied by the section's own *post-mortem naming the lost
  rule*. ⚠️ Patterns anchor on directive-only phrasing (`AA 4.5`, `focus-visible`,
  `single column below`), never on words a neighbouring rule might quote: bare
  `accessib` and `mobile-friendly` were satisfied by Sam's QUOTE inside the First
  Light bullet, so either rule could have been deleted in full. The suite runs
  the check against the REAL `CLAUDE.md`, deleting each live bullet in turn and
  asserting exactly one topic is reported.

⚠️ **THE MASK ITSELF WENT BLIND, 2026-09-09 (Session 245).** `prose_only()` —
which every prose rule (`american_spelling`, `house_voice`,
`self_corrected_word_pair`) masks through — built its mask by looping patterns
and calling `re.finditer(pat, text, re.S | re.M)`: **DOTALL for every pattern**,
including the line-anchored indented-code rule `^\s{4,}\S.*$`. Under DOTALL that
`.*` runs past the newline and masks **to end of file**, so ONE four-space block
exempted the whole remainder of a doc. Measured on
`docs/reference/lanes/cobi-dark-mode.md`: last unmasked character **byte 1,996 of
11,749**, and twelve British spellings below it went unreported. The loop was
already computing a per-pattern `flags` on the line above and ignoring it; now
only the fenced-block rule spans lines. Corpus went `american_spelling` 0 → 1,
`house_voice` 21 → 23. ⚠️ **Found only by writing the error the rule exists to
catch** — the word table's FIRST pair is `("colour", "color")` and it said
nothing. This is the second unfailable check this file has shipped (2026-08-21:
a rule reading `entry["text"]` when no such key existed). **A rule sitting at
zero is unverified, not passing** — see
[`methodology-a-check-that-cannot-fail-reads-as-a-clean-result`](../docs/kb-notes/methodology-a-check-that-cannot-fail-reads-as-a-clean-result.md).

**Glyph sweep (2026-09-09, `kb/_glyph_sweep.py`)** — the plain-words rule, swept.
Reports every RENDERED glyph in three classes: **control** (inside a button /
link / summary label or an `aria-label`; `--apply` strips a leading mark and its
space, the only mechanical class), **status** and **decoration** (reported only —
removing one needs a reworded sentence or a judgment about a legend). A comment
line is never a finding: this repo's ⚠️/⭐ comment style renders to nobody.
`--check` exits 1 on any control-class glyph and is deliberately NOT yet a CI
gate — red on day one trains everyone to ignore it.

Three corrections it needed, all the same shape as the mask bug above:

- ⚠️ **A count that mixes OWNERS overstates the work.** `--apply` already refused
  any site inside a section `excel_to_dashboard.py` rewrites (Rule 1) — but the
  REPORT counted them, so after the generator was fixed the control class read
  **401 when 348 were stale HTML the next cron clears**. Findings carry
  `generator_owned` now, the report counts the two apart, and `--check` gates
  only on what a session can actually fix.
- ⚠️ **A generated data payload is not a surface.** `tmc_college_courses.js` and
  `unified_courses_suggestions.js` are single lines of JSON where any `title` key
  trips `CONTROL_HINT`; eight arrows **inside course titles** were being reported
  as controls to fix, and rewriting them corrupts data. `classify()` treats a
  large data assignment as decoration.
- ⚠️ **A JS unicode escape renders as an emoji and reads as ASCII.**
  `"\u{1F512}"` is a padlock on screen and seven plain characters to a scanner,
  so the sweep saw **none of the thirteen** stale lock references telling readers
  to click a header button moved into the About pane months earlier — found by
  chasing a CONTRAST finding, not a glyph one. It decodes `\u{...}` and surrogate
  pairs now, which is why the corpus total ROSE: it sees more than it did.

⚠️ **`stacked_roadmap_cell` guards TWO surfaces since 2026-08-28** — §11's
pointer table in `CLAUDE.md` *and* every lane file under
`docs/reference/lanes/`, which is where the detail moved (Session 206, #1381).
It had hard-coded `rel == "CLAUDE.md"`, so it would have gone silently green
over an unguarded corpus the moment the cells moved. It also split rows on a
bare `|` and skipped anything with fewer than four, which **silently exempted
the two largest cells in the live table** — one row was missing its trailing
pipe, the other carried `` `1|2,3|4` `` inside a code span. Rows are now split
code-span-aware (`split_table_row`), and **a row the rule cannot parse is a
finding, not an exemption**. The lane files carry their own `roadmap_lane`
budget (12,000 B) so they cannot grow unwatched.

⚠️ **`citation_drift` added 2026-08-30 (Session 210, remediation F).** A living
doc citing a Critical Rule by a number it no longer has — the S208 ablation
found Supabase safety cited as both Rule 9 and Rule 10, and the drift turned
out to be one systematic shift from a pre-split numbering (checkpoints 8→9,
Supabase 9→10), live in current code. Deliberately NARROW (two measured
patterns + one sentence-scoped vocabulary test); dated capsules — handoffs,
lessons, archives — keep their era's numbering verbatim and are excluded.
Scans the BODY only (a frontmatter title is a name, not a citation), and
"Rule 9 checkpoint(s)" is exempt as the correct post-split form. Its first
corpus run found 4 drifted files the hand-inventory had missed.

Zero third-party dependencies — no PyYAML anywhere in `kb/*.py`, so the
frontmatter reader is a minimal hand-roll. Receipts are date-only (no wall-clock
stamp) and the scan excludes its own output directory, so two runs on the same
day are byte-identical and never dirty the tree. Guarded by
`tests/docs_audit_test.py` (132 checks). Run: `python3 kb/_docs_audit.py`.

⚠️ `prose_only()` lives here and defines what counts as PROSE — code spans,
markdown link targets, wikilinks, `*.md` filenames and QUOTED spans are masked.
`american_spelling` and its fixer BOTH read it, so the rule can never report a
hit the fixer refuses to touch. Quoted spans are excluded on Sam's ruling
(2026-08-28): *"No need to fix any spellings we import…like COCI catalog or MAP
Custom Reports data"* — a quotation is someone else's text, including a person's
own words.

**Three consumers of the auditor (2026-08-28, Session 204)** — the lint had
reported this debt for weeks and nothing applied it. All dry-run by default:

- **`kb/_normalize_kb_note_frontmatter.py`** — canonicalizes KB-note frontmatter
  to `created:` + a type tag in `tags:`. Imports `KB_TYPE_TAGS`/`kb_type_of`
  from the auditor rather than re-declaring them. Also folds a REDUNDANT
  `type:`/`kb-type:` the linter structurally cannot see (`kb_type_of` returns
  the tag and stops), resolving conflicts with the filename as an independent
  third signal. `--apply` to write.
- **`kb/_build_docs_index.py`** — generates `docs/INDEX.md`'s marker block and
  the per-lane catalogs under `docs/catalog/` from each doc's own frontmatter.
  Hand prose outside `<!-- generated:corpus -->` survives byte-for-byte.
  `--check` exits 1 when a rebuild would change anything and runs in CI.
  ⚠️ **Six lanes since 2026-08-28** — a recursive `Reference (pull-side)` lane
  was added over `docs/reference/**` because every other lane globs `docs/*.md`,
  which is **flat**: the pare-down files `CLAUDE.md` tells sessions to read had
  **never once appeared in the corpus index** (0 → 37 docs). Recurse; do not add
  a second flat glob.
- **`kb/_fix_american_spelling.py`** — applies `american_spelling` over prose
  only. Never renames a FILE (a filename is an identifier referenced from
  `CLAUDE.md`, `related:` wikilinks and `cpl_memory`); it lists those and stops.
  `--skip <relpath>` leaves another live session's lane alone.

Guarded by `tests/docs_index_build_test.py` (25) and
`tests/american_spelling_test.py` (32); both, plus the auditor's own suite and
`_build_docs_index.py --check`, run in `.github/workflows/js-tests.yml`.

**Row Trust-Card auditor (2026-05-23, `kb/_row_audit.py`)** — read-only
auditor over every M-ID + Cluster, producing per-row Trust Cards with two
scores: `faculty_trust_score` (today's cross-college articulation adoption
bar) and `mc_ready_score` (the ASCCC Model Curriculum submission destination
— see CLAUDE.md §11 for the lifecycle + MC-vs-TMC framing). Outputs
`kb/row_audit/latest.json` (~2 MB, committed) + `<date>.md` (human report,
committed until stored: `kb/_row_audit_prune.py` in the daily run stores each,
the day's own included (the newest 14 stayed until S695), in the private bucket `cpl-receipts` under
`row_audit/` with an index entry in `kb/receipts/index/`, S680 #3498) +
`<date>.full.json` (~12 MB, gitignored). Re-runnable,
never mutates; suggested-fix payloads on aggregable Cluster fields are
shaped for `_apply_curation.py` to consume in Phase 1b. Run from repo root:
`python3 kb/_row_audit.py`.

**Active rule set (Phase 1a + 1c, 13 rules):** `seed_untouched_discipline`,
`blank_discipline`, `blank_description`, `subject_spread_high_low_confidence`,
`mid_id_off_scheme`, `discipline_title_mismatch`,
`generic_title_concrete_discipline`, `top_discipline_disagreement` (with
SISTER_PAIRS suppression for synonymous-discipline pairs),
`description_discipline_disagreement`, **`subject_collision_signal`** (Phase 1e
diagnostic — fires when an M-ID's SUBJ4 ≠ the modal SUBJ4 for its discipline;
7,203 flags pre-re-mint, target 0 post-re-mint), `unit_anomaly`, `merge_into_orphan`,
**`member_top_divergence`** (Session 18 — the cross-discipline over-merge detector;
M-ID members span ≥2 two-digit TOP divisions with ≥30% minority share; 1,299 flags,
736 invisible to prior rules; drives the over-merge re-mint),
**`subject_discipline_outlier`** (Session 113 — the mis-mint detector; a row's
assigned discipline is a small minority of its LOCAL subject-code cohort AND the
TOP code OR curated lexicon corroborates the SAME correction (two-signals-agree);
**covers singletons** the corroboration-gated rules skip; ~302 flags, each with a
`suggested_fix`; penalty 0.20), `cluster_blanks_when_aggregatable`,
`cluster_id_off_scheme`, `uc_cur_ripe_for_promotion`. The score incorporates
per-tag penalties (`TAG_PENALTY_ON_DISCIPLINE`) on discipline-related tags so
multi-signal misassignments score lower than single-signal ones.

**Important:** we say **MC** (Model Curriculum), not **TMC** (Transfer Model
Curriculum) — M-IDs do NOT claim transferability, which keeps the bar lower
and avoids the UC-defaults trap; see CLAUDE.md §11 for why this matters.

**Surfaces in the UCL:** per-row "⚠ N · 0.XX" chip in the Flags column (tag
count + faculty_trust_score), color-graded by severity (red <0.40 / amber
0.40-0.65 / gray ≥0.65). Toolbar `Triage:` dropdown with 8 modes carves the
cleanup queue, plus a live "⚠ N rows flagged (audit YYYY-MM-DD)" status
indicator. Hover the chip for the tag-derived score breakdown. The daily
GitHub Actions cron re-runs the auditor and commits the refreshed
`kb/row_audit/latest.json` so the UCL stays current.

**Full decisions / calibration / lessons-learned**:
[`docs/unified_courses_audit_lessons.md`](../docs/unified_courses_audit_lessons.md).

**Credential-layer auditor (2026-05-24, `kb/_audit_exhibits.py`)** — sister
read-only auditor over `kb/unified_titles.json` + `kb/credentials.json` (the
credential-identity layer). Walks every raw_title + credential record,
fires confidence-band tags + drift signals (`unclassified_in_map`,
`stale_kb_entry`) + an `agency_name_collision_signal` rule (issuer names
whose token sets are proper subsets of another). Outputs to
`kb/exhibit_audit/{latest.json, <date>.md, <date>.full.json}` (full
breakdown gitignored, same pattern). Baseline run 2026-05-24: 3,217 raw →
1,969 unified (61.2% compression), 0 titles reviewed, 194 unclassified-in-MAP
backlog, 211 agency-collision candidates, 200 `suspect_course_as_exhibit`.
Full decisions / lessons:
[`docs/exhibit_canonicalization_lessons.md`](../docs/exhibit_canonicalization_lessons.md).

**SUBJ4-canonicalization re-mint (Phase 1e, COMPLETE 2026-05-23)** — first
re-mint under the revised Rule 7 staging-phase framing. Folded same-discipline
SUBJ4 variants (the 2026-05-22 re-mint synthesized SUBJ4 from each M-ID's
modal local college subject code; the same discipline could therefore spread
across many SUBJ4 codes — canonical example: 92 "Sign Language, American"
M-IDs across 10 variants → 1 canonical). Sessions 5a (PR #89), 5b (PR #90),
5c (PR #93 + #94 + #95; apply commit `5406055`) all shipped. Cleanup-receipt
invariant: `subject_collision_signal` auditor rule fires **0 times** post-apply
(down from 7,203 pre-apply). 14,971 minted + 50,182 singleton M-IDs re-keyed;
all downstream references (memberships, articulations, clusters, curation
overlay, live Supabase) updated in lockstep. Full decisions / bugs caught /
lessons: [`docs/subj4_canonicalization_remint_lessons.md`](../docs/subj4_canonicalization_remint_lessons.md).

## Statewide exhibit program-area categories (2026-06-11)

`statewide_exhibit_categories.json` maps each statewide (CCC Collaborative)
exhibit title to the program-area categories on
<https://map.rccd.edu/statewidecpl/> (12 areas + an `Other Statewide` review
bucket + the in-progress HVAC workgroup line). Consumed daily by
`excel_to_dashboard.py` (`_load_statewide_categories()`) for the Statewide
Exhibits KPI card's per-area rollup; **the JSON is the editable source of
truth** — reassign a title by editing it, no code change. Seeded by
`_seed_statewide_categories.py` (merge-preserving: re-runs keep existing
assignments and only classify new titles; the ordered `^`-anchorable keyword
patterns double as the generator's runtime fallback for future titles).
Review queue = the `Other Statewide` titles (currently "California State Bar
Membership" + "HRCM 001").

## Schemas

### `unified_titles.json`

Top-level object keyed by exact `raw_title` (whitespace and tabs
preserved — they're how MAP serves the data). Per entry:

```json
{
  "<raw_title>": {
    "unified_title": "<canonical name>",
    "confidence_title": 0.97,
    "classified_at": "YYYY-MM-DD",
    "classified_by": "<source — model id, 'hand-curated seed', reviewer name, …>",
    "reviewed_at": null,
    "reviewed_by": null,
    "source_exhibit_ids": ["MAPSAS-…"],
    "quality_flag": null,
    "_notes": "Optional. Mandatory when confidence_title < 0.85."
  }
}
```

- `quality_flag` is a triage signal (`null` normally). Currently the only
  value is `"suspect_course_as_exhibit"` — set by `_flag_hinky_exhibits.py`
  on the ~200 exhibits typed "Industry Certification" that resolved to **no
  identifiable issuing agency** (the title is a course, not a credential; a
  data-entry pattern concentrated at a few colleges, ~half Modesto Junior
  College). It's a heuristic for later cleanup, not a verdict — a few may be
  genuine certs we couldn't pin down.

### `credentials.json`

Top-level object keyed by `unified_title`. Each value is a **list**
of issuer records (composite key: `(unified_title, issuing_agency)`).
Most unified titles have exactly one issuer record; credentials like
Fire Inspector I — issued by ICC, NFPA, SFT, and Cal-JAC — get one
record per issuer.

```json
{
  "<unified_title>": [
    {
      "issuing_agency": "<canonical name>" | null,
      "training_agency": "<canonical name>" | null | "varies by academy",
      "confidence_issuer": 0.95,
      "confidence_trainer": 1.0,
      "classified_at": "YYYY-MM-DD",
      "classified_by": "<source>",
      "reviewed_at": null,
      "reviewed_by": null,
      "_notes": "Optional. Mandatory when either confidence < 0.85."
    }
  ]
}
```

A record may also carry **`family`** (since 2026-11-11, S638 and S639): the
credential family its title belongs to, declared in
`reference/credential_families.json` and carried from the `credential_family`
field in `kb_curation` by `_apply_credential_review.py` (Mode A4), which also
takes it off when the row is gone. A family is a field, never a fold: the
title keeps its own records. Ruled renames live as plans in
`cred_rename_plans/` (read by `ruled_renames.py`); each rename apply's receipt
and undo land in `cred_rename_out/<date>/`.

**Lookup semantics for the pipeline:**

1. Resolve a raw title → unified title via
   `unified_titles.json[raw_title].unified_title`.
2. Pull all issuer records via `credentials.json[unified_title]`.
3. If multiple issuer records exist, pick by row context
   (Articulation College, course code, etc.) — fall back to the
   highest `confidence_issuer` when there's no signal.
4. EACR grouping key once issuer-level grouping ships:
   `(unified_title, issuing_agency, CPL Type, Collaborative Type)`.

### `common_courses.json`

Top-level object keyed by `course_id` (a CCN-ID, C-ID, or M-ID — see
precedence above). Each value describes one common course:

```json
{
  "ACCT 110": {
    "common_title": "Financial Accounting",
    "description": "This is the study of accounting as an information system …",
    "description_source": "C-ID",
    "id_system": "C-ID",
    "ccn_id": null,
    "c_id": "ACCT 110",
    "cross_listing_group": null,
    "subject": "ACCT",
    "discipline": "Business",
    "discipline_provisional": "Accounting",
    "typical_units": 5.0,
    "confidence": 0.95,
    "source_college_count": 2,
    "classified_at": "YYYY-MM-DD",
    "classified_by": "<source>",
    "reviewed_at": null,
    "reviewed_by": null,
    "_notes": "MQ discipline approximate: 'Accounting' has no exact MQ match; mapped to 'Business' — verify."
  },
  "AUTO M1001": {
    "common_title": "Engine Repair",
    "id_system": "M-ID",
    "ccn_id": null,
    "c_id": null,
    "subject": "AUTO",
    "discipline": "Automotive Technology",
    "discipline_provisional": "Automotive Technology",
    "typical_units": 4.0,
    "confidence": 0.88,
    "source_college_count": 2,
    "...": "..."
  }
}
```

- `description` is the consolidated course description; `description_source`
  is its provenance (`"C-ID"`, `"C-ID (cross-listed <id>)"`, or `null`).
  Populated from the official C-ID descriptor text; cross-listed M-ID
  mirrors inherit their C-ID sibling's description. CCN and synthetic M-ID
  descriptions are `null` for now — M-ID synthesis is deferred to Phase 3.
  What a page shows for a C-ID or CCN is chosen by `official_descriptions.py`,
  from the two reference files, never from this field. An M-ID with catalog texts
  from five or more colleges shows a labeled draft from `drafted_descriptions.json`
  (`draft_descriptions.py`), unless a person saved a description. After courses move,
  `draft_descriptions.py stale` names the drafts to write again. A college's text
  shows without its raw codes and the opening lines that are not the course
  (`description_text.py`); this field keeps them.
- `id_system` ∈ `{"CCN-ID", "C-ID", "M-ID"}`; `ccn_id` / `c_id` hold the
  official descriptor when matched, else `null`. For an `M-ID` entry both
  are `null` and the key carries the synthetic descriptor.
- `cross_listing_group` links **cross-listed** courses — the same course
  offered under two department subjects (e.g. a CAD course listed as both
  `ARCH 50` and `DR 50`). Each discipline mirror keeps its own
  `course_id`/discipline but shares a group id (`"XL-NNNN"`), so an
  articulation to one applies to all. `null` when not cross-listed. See
  "Cross-listed courses" below.
- `discipline` is the official **MQ Disciplines List** title
  (`reference/mq_disciplines.json`); `discipline_provisional` keeps the
  pre-MQ label for traceability. When no exact MQ discipline exists, the
  nearest is used and `_notes` flags it (`mq_approx`).
- `subject` is the C-ID-style subject prefix (e.g. `SPAN`, `ECE`, `AUTO`).
- `source_college_count` ≥ 2 means the course was corroborated across
  colleges — the high-value crosswalk matches.
- M-ID numbers are stable synthetic identifiers; they are **not**
  semantically meaningful beyond grouping (no implied level/sequence).
  Don't renumber existing M-IDs — local courses point at them. When a
  course later earns a CCN or C-ID, re-key it and set `id_system`.

### `course_crosswalk.json`

Top-level object keyed by `"<college> :: <course_code> :: <local_title>"`.
Each value points one local college course at a `course_id`:

```json
{
  "San Diego City College :: CHIL 291A :: Child Development Center Practicum": {
    "college": "San Diego City College",
    "local_course_code": "CHIL 291A",
    "local_course_title": "Child Development Center Practicum",
    "units": 1.0,
    "top_code": "106",
    "course_id": "ECE M1001",
    "id_system": "M-ID",
    "source": "Cx exhibit",
    "source_exhibit_titles": ["Credit By Exam San Diego City College"],
    "source_exhibit_ids": ["MAPCBES-CBES-1-001"],
    "classified_at": "YYYY-MM-DD",
    "classified_by": "<source>",
    "reviewed_at": null,
    "reviewed_by": null
  }
}
```

The crosswalk is the many-to-one mapping; the catalog
(`common_courses.json`) holds the one-per-`course_id` canonical details,
so discipline/title metadata is never duplicated across the many local
courses that share an identifier. (Same split rationale as
`unified_titles.json` vs `credentials.json`.)

**Lookup semantics for the pipeline:** resolve a local course →
`course_crosswalk.json[key].course_id`, then read
`common_courses.json[course_id]` for the canonical title / discipline /
`id_system`. Group cross-college articulations by `course_id`.

### Cross-listed courses

Some courses are offered under two department subjects at the same college
(common in Drafting/Architecture, Electricity/Electronics, Journalism/
Photography). MAP records both local codes (e.g. `ARCH 50` *and* `DR 50`
for one CAD course). Rather than collapse them, each discipline keeps its
own `course_id` and the entries share a `cross_listing_group` id
(`"XL-NNNN"`):

- Each local code routes to its discipline's mirror in
  `course_crosswalk.json` (e.g. `ARCH 50 → ARCH M1004`,
  `DR 50 → DRFT M1008`).
- Both catalog entries carry the same `cross_listing_group`, so the
  pipeline can union them — an articulation earned on one mirror applies
  to the whole group.
- A mirror can be a C-ID/CCN on one side and an M-ID on the other (e.g.
  Introduction to Photojournalism: `JOUR 160` (C-ID, Journalism) ↔
  `PHOT M1006` (Photography), group `XL-0002`).

Curation pass 1 seeded two groups (`XL-0001` CAD drafting, `XL-0002`
photojournalism). Phase 3 should auto-detect candidates: same college +
same normalized title + same units under different subject prefixes.

### Relationship to the Cx generic-bucket entries

The three generic Cx buckets in `unified_titles.json`
(`Generic Credit by Exam — <College>`) describe the *exhibit* as a
whole. The course-identity layer operates one level *below*, on the
individual courses inside those buckets. The two coexist today; the
forward direction (design doc §10) is for the EACR table to explode a Cx
bucket into its constituent common courses rather than showing a single
opaque "Generic Credit by Exam" card.

### Canonical sentinel values

| Value | Meaning |
|---|---|
| `training_agency = "varies by academy"` | Pipeline badges the card with a "Multiple training providers" indicator (e.g. POST Basic Academy). Lowercase, no brackets — see SKILL.md Rule 7. |
| `issuing_agency = null` | Locally-issued / not a credential / generic bucket. `_notes` should explain. |

## Confidence rubric (per SKILL.md Rule 8)

| Score | Meaning |
|---|---|
| 0.95 – 1.00 | Title clearly matches a well-known credential. |
| 0.80 – 0.94 | Matches a known credential with some noise to interpret. |
| 0.60 – 0.79 | Educated guess; multiple plausible canonical names. |
| 0.40 – 0.59 | Generic bucket or weak signal. |
| < 0.40 | Uninterpretable; needs external context. |

Confidence is **per-field**. A title can be 0.98 confident while its
training agency is 0.60 confident — keep them separate.

## Curation workflow

1. **Edit the JSON directly** in this directory — these are the
   source of truth.
2. When marking an entry as human-reviewed, set `reviewed_at` to the
   date (YYYY-MM-DD) and `reviewed_by` to `a curator`, the one label
   a served file carries for every person (`curator_label.py`).
3. For low-confidence entries, write the reasoning into `_notes` so
   the next reviewer (human or model) can pick up where you left off.
4. After bulk re-classification by the LLM, hand-reviewed entries
   are recognizable by `reviewed_at != null`; future re-runs should
   **never** overwrite them. (Phase 3 will encode this guard in the
   classification driver.)
5. Keep diffs small — sort top-level keys when adding entries
   programmatically so review is easy.

## What this directory does **not** hold

- TOP code → Career Cluster mapping. Lives in
  `TOP_Code_Lookup.xlsx`.
- Per-college metadata (tier, contacts, …). Lives in the Excel
  workbook and live metrics.
- Anything from the daily KPI snapshot. Lives in
  `kpi_history.json`.

## Auto-merge pass 1 (Session 53, 2026-06-12)

`kb/_auto_merge_worklist.py` — DRY-RUN planner for bulk-applying the
dependable suggested-merge lanes (anchored same-title + cross-college
singleton mints; band-purity/same-college/dismissal/contested gates; titles
picked by `kb/common_title.py`, the title most of the merged card's courses
print; write shape mirrors the CCR Confirm button, never a discipline
row). Receipts + the applied plan + audit trail: `kb/automerge_out/<date>/`
(plan.json `_status` restamped APPLIED; apply_log.json). Cohort marker
`reviewer_email='automerge-v1@bot'` — the second-look / bulk-revert handle.
Pattern doc: `docs/kb-notes/playbook-gated-bulk-autocuration.md`.

**An M-ID carries the title most of its colleges use (2026-12-28).** Until that
day this planner took the longest member title, so EMST M1058 read "Emergency
Medical Technician (Santa Clara County EMS Approved)" over 53 courses of 58
titled "Emergency Medical Technician". `kb/_mid_titles.py` judged 15,436 M-IDs
and wrote its plan to `kb/mid_titles_out/2026-12-28/plan.json`: 379 titles
change, 1,258 wait with a reason, and each row holds the share of courses and a
0 to 100 confidence. C-ID and CCN titles, and every title a person saved, stay
as they are. A title sits in two places, and the plan names which: the live
`kb_curation` row (`unified_title`, changed by the migration) and
`kb/coci_minted_courses.json` (`common_title`, changed by `--apply`). The
decision of 2026-12-24 to build no daily rule (`cluster_title_drift`,
`d-cluster-title-drift-not-built-s875`) stands: it measured titles that share no
word with their members, 28 of 7,995. This was one pass over a different fault,
a title that adds a word few member courses use.

**Courses move off a card that holds two different courses (2026-12-28).** The
same passes joined some cards on a shared word, so one card can hold two
courses. They were read one by one, and the moves are approved in session by
number. `kb/_two_course_moves.py` copies the approved numbers from that list,
plans one `kb_curation` row for each earlier card or course, and writes the
SQL, its undo and its receipt (`kb/migrations/<day>_s880_two_course_moves*`)
beside `kb/two_course_moves_out/<day>/` (`approved.json`, `plan.json`, and
`dry_run.json`, the course pages built before and after). A course that carries
a C-ID, one a person placed, and one whose home needs a new id stay where they
are, each with its reason. The receipt names the steps before the apply and
what goes stale after it. Guards: `tests/two_course_moves_test.py` and
`tests/two_course_moves_sql_proof.py`.

`kb/coci_title_corrections.json` — the COCI source-correction queue: raw
college course titles carrying encoding artifacts (mojibake), repaired for
display by `excel_to_dashboard.py _fix_text_encoding()` (member rows flag
`e:1` → the CCR "⚠ fix in COCI" chip). Regenerated each daily run;
deterministic; rows leave as colleges fix their source records.

## CCR Convergence — the Merge/Mint Doctrine layer (2026-07-03)

The doctrine-driven campaign to converge the suggested-merge worklist into a
≤2,500-course CPL-facing crosswalk (strategy of record:
`docs/ccr_convergence_strategy.md`). Files in this directory:

- `merge_doctrine.md` — the written merge/mint decision policy (ESTABLISHED /
  PROPOSED / OPEN rules, ids D-* / P-* / Q-*). Versioned; batch passes cite
  rule ids in receipts. THE mind-meld artifact — edited at checkpoints from
  Sam's captured reasoning.
- `doctrine_questions.json` — the contextual question bank the CCR worklist's
  🧠 Mind-meld panel surfaces per group (triggers → Q-* ids). Keep triggers in
  sync with `doctrineFeatures()` in `unified_courses.js` AND `features()` in
  the sampler below.
- `supabase_merge_doctrine.sql` — schema of record for `merge_doctrine_notes`
  (voice/text reasoning notes; reviewer-gated writes, no delete; applied live
  2026-07-03).
- `supabase_budget_structure.sql` — **receipt of record for the Budget-tab
  rework** (SkyReconcile, 2026-07-30; migration `budget_funding_structure` +
  the seed, applied live the same day). Turns `budget_funding` from a flat
  funding-source list into the whole CPL ledger: `description` · `archived`
  (the 2025-26 cutoff) · `parent_id` (collapsible detail) · `section`
  (`source_one_time|source_ongoing|use_35m|use_15m|use_ongoing|pool|history`) ·
  `sort_order` · `window_label`. 45 rows; nothing deleted (the two existing
  $6M rows are the natural parents of the seven $6M allocations). Idempotent —
  every INSERT is guarded on a natural key. Carries the post-apply verification
  block, and the two rules any consumer must honour: **totals sum PARENT rows
  only** (children are detail, never addends) and **archived rows are excluded
  from every total**. See `docs/kb-notes/methodology-parent-child-ledger-totals.md`.
- `_doctrine_calibration_sample.py` — re-runnable, read-only stratified
  sampler over `unified_courses_suggestions.js` (13 doctrine-trigger strata,
  seeded). Outputs to `doctrine_out/<date>/`.
- `doctrine_out/<date>/` — calibration receipts: `calibration_sample.json`,
  `calibration_decisions.json` (AI pre-decisions: call / survivor /
  exclusions / rationale / doctrine_cited / confidence / open_question — the
  same schema the future batch pass 2 plans in), `calibration_review.md`
  (the human review doc Sam reacts to).

## SkyView universe payloads (2026-08-24, Session 189 · orbits and shards 2026-09-03, Session 223)

Since #1460 (Session 224, Sam's eight drive notes) the view reads the members payload on the canvas too: a
selected or hovered identity (all of them past 4.2×) **opens**, ringing the college courses it carries as
squares on spokes, each named by code and college, hover for the title and units, drag one for the same
`CN:` move the panel writes. Controls sit above the canvas, the legend and hint below, the details panel
docked beside it; labels sit on leader lines and lead with the title and units; Pan and Move are chips;
the zoom buttons zoom about the searched subject. `prototype/skyview.html` is rebuilt by
`python3 prototype/build_ccr_atlas.py` — the daily run does not rebuild it.

The graph view (`prototype/skyview.html`, assembled by `prototype/build_ccr_atlas.py` from
`prototype/ccr_atlas_v1.html` + `prototype/ccr_universe.js`) is fed by two committed payloads and
one set of shards that is published rather than committed. They are separate on purpose: the
layout is what every reader needs, the members are what only the drag needs, and the descriptions
are what only an opened identity needs.

| File | What |
|---|---|
| `kb/_build_ccr_universe.py` | READ-ONLY, ~20 s. Emits the layout, the members and the description shards from `unified_courses_data.js` + `unified_courses_standalone.js` + `unified_courses_members.js` + `unified_courses_member_desc.js`. `--shards-only` rewrites only the shards (what the publisher runs). |
| `prototype/ccr_universe.json` | Precomputed island layout — 16,482 identities + 33,423 stand-alone courses in 159 discipline islands, ~6.7 MB. **Every stand-alone is a hollow point in orbit around the identity it is most aligned to** (`o` parent · `q` score · `w` why-bits; a point with `a` and no `o` sits on the island's rim). Coordinates only; the browser draws, it does not solve a layout. |
| `prototype/ccr_universe_members.json` | The **draggable** member college courses — 134,483 over 49,650 identities, ~3.8 MB. Record is `[control_number, course code, college index]`. |
| `prototype/ccr_desc/<subject>.json` | **Gitignored; published to the PUBLIC Supabase Storage bucket `ccr-desc`** by `scripts/publish_skyview_desc_shards.sh` (`.github/workflows/skyview-desc-shards.yml`, and the daily run's Step 4d when the unified-courses artifacts changed). `{ "<cn digits>": [description, title, units] }` — 159 shards, 50 MB. Schema of record: `kb/supabase_ccr_desc_bucket.sql`. |
| `tests/ccr_universe_members_test.py` · `tests/ccr_universe_orbits_test.py` | Payload invariants, and the orbit layout (alignment floor, both weight directions, ring geometry, shard keying, the committed payload); both wired into `js-tests.yml`. |
| `kb/_build_ccr_cpl.py` → `prototype/ccr_cpl.json` | READ-ONLY, ~5 s (Session 238). The CPL face and the articulations light: for every identity on the map, the MAP exhibits that reach it through the receiving college course — the articulation crosswalk's join (the same one the `ar` badge counts) with the curated issuer and trainer from `credential_reference_data.js` and the articulated-exhibit universe from `statewide_data.js`. Fetched on demand, ~0.5 MB, structural counts only. Rebuilt every daily run (Step 4d3); `--check` compares a fresh build to the committed file. |
| `kb/_build_ccr_cpl_universe.py` → `prototype/ccr_cpl_universe.json` | READ-ONLY, ~2 s (Session 252). SkyView's **CPL universe** — the second universe Sam ruled on 2026-09-10, where the entities are EXHIBITS rather than courses. Reads ONE file, `credential_reference_data.js`: each curated unified title is an identity, its `raw_variants` are the local MAP exhibits it folds in, `disc_modal` is its island, `n_articulation_lines` is the ring, and `issuer`/`issuers`/`trainer` are its agencies. ⚠️ Agencies come from the CER and NEVER from `kb/coci_articulations.json`, whose inlined `issuing_agency` is a 2026-05-21 snapshot wrong on 1,743 of 4,592 records — asserted at runtime by recording what the build opens. The layout (`layout_island`/`build_islands`) is IMPORTED from `kb/_build_ccr_universe.py` via its `point_fn` hook, never copied. 0.36 MB; 1,987 identities / 3,813 members / 97 islands. Rebuilt every daily run (Step 4d3b); `--check` compares a fresh build to the committed file and `tests/ccr_cpl_universe_test.py` fails CI on a stale one. |
| `kb/_build_ccr_cpl_universe_members.py` → `prototype/ccr_cpl_universe_members.json` | READ-ONLY, ~2 s (Session 252). The ROWS behind the CPL universe's counts, fetched beside it the way `ccr_universe_members.json` sits beside the course layout: per credential identity, `m` lists the local MAP exhibits folded in (`raw_variants` as `[title, confidence, quality flag]`, best confidence first) and `courses` lists the course identities articulated to it (`articulations` as `[course id, id system, title, discipline, [[code, title, [colleges]]]]`, most-local first) — the same join as the point's `ar` ring, so the card and the ring agree. Imports `ident_id` from the universe builder rather than restating it (a members file keyed one character differently is a universe with no members, silently). 0.99 MB; 3,813 exhibits under 1,987 identities, 3,419 articulated course identities under 1,603. Rebuilt every daily run beside Step 4d3b; `--check` compares a fresh build and `tests/ccr_cpl_universe_members_test.py` fails CI on a stale one or a key the universe does not carry. |
| `kb/_build_ccr_sky.py` → `prototype/ccr_sky.json` | READ-ONLY (Session 239). SkyView's sphere placement: each of the 159 discipline islands' center on the sphere three ways (committed · spread · by kind, as longitude/latitude) with the CTE share per discipline and its base — TOP's one sanctioned use, the manual's CTE flag via each identity's TOP code, as a display arrangement never a classification. ~34 KB; points are placed in the browser from their island's center. The relaxation is ~90 s of pure Python, so the builder fingerprints its inputs and rebuilds only on a change; `--check` and `tests/ccr_sky_payload_test.py` run in half a second (Step 4d4). A discipline's side is held across 0.6/0.4 by a 0.05 margin. `prototype/globe/globe_layout.py` imports the relaxation from here. |
| `kb/ccr_cpl_funnel.json` | A dated, hand-refreshed read of MAP's credit funnel (`public.map_college_cr_unit`) through the Supabase MCP — rows, exhibits, colleges, and how many of the map's exhibits the funnel holds (570 of 1,924). For the record, never the coverage line's denominator. |
| `tests/ccr_cpl_payload_test.py` | The join reaches exactly the points carrying `ar`; the coverage line's two numbers share one universe; no student-grain figure; the trainer only where it differs from the issuer; the committed payload is a fresh build. In `js-tests.yml`. |
| `tests/ccr_skyview_universe.test.js` | jsdom over the REAL template + client with a six-point fixture (66 checks). Under `npm test`. |
| `prototype/check_ccr_atlas.js` | Chromium behavior harness (on demand, **not** `npm test`) — a drag needs a layout engine. |

⭐ **An orbit is a placement suggestion, never a curation decision.** The alignment scores a
shared local subject code (1.5), title words in common (8 × Dice over stemmed tokens) and — only
after one of those fired — TOP (0.5), units (0.15) and credit type (0.05): Rule 7's two-signals
gate, made numeric. Floor: Dice ≥ 0.25, or a shared local subject with any title overlap. A
stand-alone that clears no floor sits on the rim, individually. **Orbits may cross disciplines** (Sam,
2026-09-03): a course filed under a grab bag (`GRAB_BAG` = Vocational, the no-discipline pile) is
scored against the whole reference with a bonus for staying home (`HOME_BONUS`); any other course
crosses only when nothing at home fits and the title match is strong (`CROSS_MIN_DICE`); such a
point carries `h`, the discipline it is filed under. Nothing is written from the page.

⚠️ **No title is carried on a member record** (measured: 9.9 MB as full dicts · 5.5 MB with the
title · 2.5 MB without). Titles and units travel in the description shards instead, keyed by
control number, so they appear once an identity's shard loads.

⚠️ **A member with no usable control number is DROPPED and counted** (2 today). The write key is
`CN:<control_number>`; coercing a blank to zero would ship a course that writes against
`CCC000000000`. Keying the shards by control number is what keeps that drop from shifting every
later description onto the wrong course.

⚠️ **1,165 control numbers sit under more than one identity** — the forward join surfaces an
over-merged course on every card claiming it. The write is one row per control number, so a
re-home is a **global** statement and the course must leave every card it was showing on. A
further 1,761 keys name more than one COURSE (3,634 draggable rows); those moves are refused.

⚠️ `unified_courses_data.js` carries two identity ids twice (`ENGL 100`, `ITIS 160`); the builder
keeps the first and names the duplicates in its log.

Merge chains need no handling here: `unified_courses_members.js` is built after
`flatten_merge_chains()` and honors `CN:`, so a merged-away identity's members already sit on
its survivor.

## ESL packaging + fold spot-check (2026-08-24, Sessions 187–188)

The first **packaging** pass — deciding what the catalog should *contain*, then mapping into
it, rather than merging what already exists. ESL went **2,300 identities → 27**.

| File | What |
|---|---|
| `kb/_esl_package_dryrun.py` | Classifies the ESL identity space by level/carve-out from the TITLE. Emits `kb/esl_package_out/2026-07-15/esl_package_plan.json`. |
| `kb/_esl_package_actionable.py` | Subtracts rows curation already spoke for; what an apply would really write. |
| `kb/_esl_package_apply.py` | The gated apply. Receipt: `kb/esl_package_out/2026-08-24/esl_apply_plan.json` (restamped DRY-RUN → APPLIED), cohort `package-esl-s187@bot`. |
| `kb/_build_esl_fold_spotcheck.py` | **READ-ONLY.** Re-checks every landed fold against the member courses' `CatalogDescription`, and CALIBRATES each fold signal by how often it disagrees. Writes `kb/esl_fold_spotcheck/<date>/{worklist.json,report.md}`. `--scope all\|default-beginning`. |
| `tests/esl_fold_spotcheck_test.py` | 40 checks, wired into `js-tests.yml` (non-required). |

**Seven survivors** — Beginning `ESOL M9168` · Intermediate `ESOL M9256` · Advanced
`ESOL M1141` · Vocational `ESOL M9023` · Civic `ESOL M9177` · Enrichment `ESOL M1152` ·
Vocational—Healthcare `ESOL M91IL`. **Survivors, not new ids**: `merge_into_orphan` self-trusts
only `UC-CUR-*` and Session 56 re-minted all of those away, so a Z-scheme target would flag as
an orphan forever.

⭐ **The spot-check's finding governs the next discipline too.** The classifier read only the
modal TITLE; the COCI export describes 96% of member courses in prose. Wrong rates over rows a
description can CHECK: `default-beginning/medium` **76.7%** · `numeric/medium` **49.2%** ·
`combo/high` 12.5% · `word/high` **6.2%**. **Calibrate before ranking a queue** —
[`calibrate-a-signal-before-you-rank-the-queue`](../docs/kb-notes/methodology-calibrate-a-signal-before-you-rank-the-queue.md).

⚠️ **The denominator is rows the source can DECIDE.** 1,217 folds assert nothing either way and
are excluded, never counted as agreement.
⚠️ **A local course NUMBER is not a level ordinal** — a calibrated ladder was built and
rejected; colleges run parallel numbering schemes (credit 300s / noncredit 700s), so
nearest-anchor would have proposed 325 re-levels on an ordinal that does not exist.
⚠️ **A purpose bucket is not a level bucket** — Enrichment/Civic/Vocational are carve-outs by
purpose; re-pointing one at a level survivor strips the carve-out.

**Open:** 222 re-level proposals staged, **nothing written to Supabase**; the 9 over-claims and
the fate of the numeric pinning are Sam's calls. 67 Z-scheme `ESOL Z####` rows were never in
the fold's candidate set.

## Noncredit & Learning Partners register (2026-08-05, SkyPartner)

Two files here back the **🤝 Noncredit & Learning Partners** tab:

| File | What |
|---|---|
| `nc_learning_partners.json` | The curated **register** — 6 modes, 12 use cases, 9 opportunities, 10 questions. The *structured, actionable* half of `docs/noncredit_cpl_thinking.md`; the prose reasoning stays in the doc so the two can't drift. Derived college lists carry a `_derived_at` stamp + the query that produced them. |
| `supabase_sierra_feedback_ci_status.sql` | **Applied 2026-08-09** to `hvuwhnbuahrtptokpqfh`. Keeps the CI smoke test's rows out of the human feedback queue by fixing it at the WRITE path, not at display time: widens the `status` CHECK to allow `'ci'` and has `sierra_feedback_upsert` stamp it when `page='smoke'` (43 rows backfilled). `ON CONFLICT` still never touches `status`, so a human's triage survives a visitor re-rating. The predicate was measured before it was encoded — `page='smoke'` ⟺ `session_id LIKE 'smoke%'` on 43/43 rows, and no real row carries either marker. Header states the residual risk: `page` is caller-supplied, so it is a LABEL, never an authorisation. |
| `map_team_tracked.json` | The 📥 MAP Team Queue's **hand-tracked lane** — the only items on that tab not measured live, kept deliberately small and rendered WITH their staleness (`last_confirmed`) so an unconfirmed item looks unreliable rather than authoritative. **Add here only after confirming no live source could answer it; delete the item the day it becomes measurable.** The list should shrink over time — if it grows, the discipline has inverted. |
| `supabase_alignment_routes.sql` | **Applied 2026-08-13** to `hvuwhnbuahrtptokpqfh` (Session 148). Receipt of record for route **ALIGN** — `credential_alignment_for_college(credential, college, per_rec)` returns BOTH signals in one round trip, discriminated by `row_kind`: `peer` (FACT — a named college really articulated that course against that rec, from `chatbox_peer_articulations`) and `candidate` (PROPOSAL — the college's own courses ranked by title match, from `chatbox_college_courses`). **Neither is sufficient alone**: Santa Ana articulated `WELD 240 Structural Welding SMAW` against an **FCAW** rec, so title similarity is structurally blind to the broader-course pattern. ⚠️ **The content-token gate was earned by a failing result** — plain overlap ranked `ART 100 Introduction To World Art` third for the FCAW rec on "introduction"+"to"; `cx_align_tokens()` drops structural words and the scorer requires ≥1 content token. `advanced`/`beginning`/`basic` deliberately NOT stopped (they separate the Intro rec from the Advanced one). ⚠️ Candidates come from the college's WHOLE catalogue — scoping by TOP would gate on TOP (Rule 7). Builders: `_build_peer_articulations.py`, `_build_college_courses.py`; syncs ride `credential-catalog-sync.yml`. |
- `_text_repair.py` — the one mojibake repair (`fix_moji`) both COCI loaders import and apply to the course TITLE: cp1252 with a C1 passthrough, latin-1 fallback, up to three passes; repair runs before `clean()` (S274, 2026-09-18).
| `supabase_credential_recs_routes.sql` | **Applied 2026-08-13** to `hvuwhnbuahrtptokpqfh` (Session 148). The CONSUMER half of `chatbox_credential_recs`: `credential_recs_for_titles(titles)` batches the full credit-recommendation set for titles a route has ALREADY matched — deliberately not a second search function, because a second matcher over the same vocabulary would drift from the first and attach recommendations to a credential Sierra never named. Also widens `search_statewide_recommendations`' gate from `ccc_rec is not null` to `ccc_rec OR a published statewide rec set`: **`ccc_rec` is derived from ADOPTIONS, so the clause silently meant "has any college already adopted this?" and excluded 38 never-adopted statewide credentials, 36 of them carrying 75 published rec lines.** And splits `college_adoption_opportunities` into two labelled bands (`peer_leverage` / `ready_to_adopt`) with reserved slots rather than one popularity-sorted list — merging them would let Sierra claim "N peers already articulate it" about a zero-adopter credential. |
| `supabase_nc_partner_notes.sql` | Schema of record for the **write layer** (`public.nc_partner_notes`), **applied 2026-08-05** to `hvuwhnbuahrtptokpqfh`. Keyed by item ID so one ✎ affordance covers every section. Enforces two rulings structurally: a revision **supersedes** (there is **no DELETE policy** — answering never closes), and notes sit **alongside** the register, reaching it only via an explicit promotion packet. |

⚠ The **dormant-statewide-exhibit worklist is NOT stored here** — it is computed live
from `credential_reference_data.js` at render time, so it can't go stale the way a
hand-copied list would. See
[`docs/kb-notes/methodology-dormant-asset-worklist.md`](../docs/kb-notes/methodology-dormant-asset-worklist.md).

## Futuro Health HTH → CCC CNA crosswalk (2026-08-12, Session 144)

Ashley's second partner deliverable, and deliberately **NOT** the partner engine
above. That engine reconciles a partner's **occupation vocabulary** against MAP's
**credential vocabulary** (many-to-many, judgment-heavy). This asks **one known
course × one known program type** across every college — no vocabulary to
reconcile — so it gets its own simple generator. *Match the instrument to the
question's shape, not to the word "crosswalk".*

| File | What |
|---|---|
| `_build_futuro_hth_crosswalk.py` | The matcher. Universe = colleges teaching a CNA course (MIS `cb_course_basic_fall2025.csv`, TOP 1230.30); award level from the COCI program export; receiving-course candidates gated on **two signals** (HTH-module title lens AND a related TOP family) then ranked by `fit_of()`. Emits `futuro_hth_out/crosswalk.json`. **The join asserts BOTH sides through `norm()` and exits on any miss.** |
| `_write_futuro_hth_workbook.py` | The 5-sheet workbook (Read me · College crosswalk · Receiving course detail · HTH course profile · Statewide summary). Consumes `crosswalk.json`. The `.xlsx` is **gitignored as regenerable**, matching the partner-crosswalk precedent. |
| `futuro_hth_map_reference.json` | MAP snapshot for the 61 colleges — exhibits, credit recs, contacts, landing pages, region/county — synced from Supabase 2026-08-12. Also records that **Futuro Health is MAP entity 133 with a live landing page and ZERO exhibits**. |

⚠ **`fit_of()` exists because tier alone ranks badly.** The health TOP family
covers *every* allied-health occupation, so *Funeral Service Law and Ethics* and
*RDA Law and Ethics* out-ranked the canonical *Interpersonal Communication*. Those
teach another occupation's scope of practice; they are scored down, as are
placements (internship/practicum).

⚠ **The MIS course file ABBREVIATES titles** — `INTERCULTURAL COMM`,
`Interpersonal Commun`, `BIO-ETHICS`. Matching full words produced **six false
"none found"** rows. Titles pass through `tidy_title()` and the patterns match the
`comm` stem — **in the fit regexes as well as the module patterns**, since fixing
only the latter reproduces the identical symptom. See
`docs/kb-notes/methodology-a-source-file-that-abbreviates-titles-fakes-an-absence.md`.

⚠ **Course-level MIS finds 61 colleges; program-level COCI finds 32.** Many
colleges run CNA as a noncredit course with no award record. For "which colleges
offer X", start at the course file and use COCI only for the award level —
`docs/kb-notes/reference-course-level-mis-beats-program-level-coci.md`.

## Partner occupation → CPL crosswalk (2026-08-05, SkyWalker)

## Sierra's credit-recommendation layer (added 2026-08-13, Session 147)

Sierra could say *that* a credential is articulated and by whom, but not **what
credit it earns**: `chatbox_credentials.ccc_rec` is a SINGLE string, so asked what
Cerritos might adopt for POST she named one course where there are ten. The other
nine were never missing — they sit in `statewide_data.js` and are already rendered
on the public CPL Fact Sheet — they had just never reached Supabase, the only place
Sierra reads.

| File | What |
|---|---|
| `_build_credential_recs.py` | Builds one recommendation SET per credential into `kb/credential_recs.json` (gitignored, ~1.2MB, rebuilt each run). **Sam's rule, 2026-08-13:** a statewide exhibit exists → emit its `authoritative_recs` and **largely ignore the local versions**; no statewide → the **most common** local `credit_recs` with the DISTINCT-college count behind each, capped at 8. Never both. Delegates the statewide half to `fact-sheet/_build_statewide_recs.py` — **imported, not reimplemented**, because Sierra quoting different credit from the published Fact Sheet is a credibility failure and two copies of the parsing rules would drift into exactly that. Emits BOTH C-ID counts (`n_cid_recs` distinct, `n_cid_lines`) plus `cid_repeats`, because POST carries `AJ 110` on two lines and whether that is an error or a C-ID legitimately backing an elective is a curator's call. |
| `_sync_map_custom_reports.py` | **The nightly MAP Custom Report load (runner-only).** Reads `CustomReport_latest.json`, fills `stg_map_college_cr_unit` (211,005) + `stg_map_student_credit` (591,820), then calls the gated `map_promote_custom_reports()` RPC which swaps both into live **in one transaction** and rebuilds `map_college_goal2`, `map_college_credit_summary` (each figure suppressed on its own students, 2026-09-30) with `map_college_credit_statewide`, the credit sources `map_college_credit_bucket` and `map_college_exhibit_credit` (`kb/supabase_map_college_credit_sources.sql`, each raising on a subtraction check), `map_cleanup_worklist` and `map_transcribed_gap` alongside them. The ACE title tables carry MAP's `cpl_type_code`. Runs on `map-custom-report-load.yml` (13:40 UTC daily; `dry-run` / `staging-only` / `apply` modes). ⚠️ **Minimization happens twice** — the payload decides what we ASK, this decides what we KEEP: 12 student attributes with no consumer are dropped and *listed* in `HELD_COLUMNS`, and `StudentMAPID` derives a dense surrogate and is discarded. ⚠️ **Blank handling is PER TABLE** (`CR_UNIT_ZERO_FILL` / `STUDENT_ZERO_FILL`) because the two live tables disagree, and text `''` is stored verbatim — a load must reproduce its source, not improve it. Guarded by `tests/map_custom_report_sync_test.py`; schema of record `kb/supabase_map_promote_custom_reports.sql`, runbook `docs/map_custom_report_load.md`. | — |
| `_sync_credential_recs.py` | Publishes the built rows to Supabase `chatbox_credential_recs` (public-read, no write policy). Runs on `credential-catalog-sync.yml` straight after the catalog step — the two tables join on `unified_title` and must not drift apart in time. `normalize_keys()` expands every row to the union of keys before sending: PostgREST rejects a bulk payload whose objects differ in shape (`PGRST102`), and that fails POSITIONALLY, so one odd row in 2,205 left the table two-thirds loaded and looking populated. Refuses to publish if the statewide sets ever come back empty. |

Current: **2,205 rows — 134 statewide (351 lines) · 2,071 local (3,357)**.

Three files back the reusable **"which of the occupations we train for can our
students already get college credit for, and where?"** instrument:

| File | What |
|---|---|
| `_build_partner_crosswalk.py` | The engine. Reads any partner list (`.xlsx/.csv/.tsv/.txt`), joins the adoption view + the Common Exhibit Reference, emits a distributable workbook + `summary.json` + `unmapped.json`. `--region-preset` adds the Partner Region + Regional Capacity sheets. The **Flat Extract** sheet (added 2026-08-06) is the joinable one — occupation × credit recommendation × college × course, plus MAP exhibit IDs attributed to the exhibit GROUP each college adopted (`statewide_data.js` groups by `unified_title × cpl_type`, each group carrying its own adopter list). |
| `occupation_credential_map.json` | The **shared, growable rulings** — occupation→credential is subject-matter JUDGMENT, so it accumulates here across engagements instead of being recomputed. Keyed by a normalized occupation string so `Plumber`/`PLUMBER` share one ruling. Seeded from the SJCOE list: 139 occupations, 406 credential rulings, 35 curated "no CPL exists" findings. |
| `partner_crosswalk_regions.json` | Named college regions for `--region-preset`. College names must match MAP adopter names EXACTLY — a typo yields an empty region silently, which `tests/partner_crosswalk_test.py` guards. |

⚠ **Statewide comes from the ADOPTION file.** `statewide_data.js`
(`collaborative_type == "CCC Collaborative"`) carries **138** statewide titles;
`credential_reference_data.js` (`statewide: true`) flags only **84**, a strict
SUBSET. The 54-title delta is the newer CSLB-contractor-licence / Carpenters
Apprenticeship / NCCER cohort — precisely the rows a trades-heavy partner list
matches. The test asserts the subset relationship so an upstream change fails
loudly instead of under-counting.

⚠ **`adopters` is a UNION** across every exhibit record sharing a unified title
(statewide adoptions AND local articulations), because the partner's question is
"where can my student get credit?". Counts here can legally exceed the Statewide
Exhibits tab, which counts the CCC-Collaborative record alone.

⚠ **Do not reach for `kb/coci_articulations.json` for exhibit→college questions.** It
has exactly the right shape (`exhibit_id`, `exhibit_title`, `earned_by_colleges`,
`local_courses`) but its `_status` is **PREVIEW**, last re-keyed 2026-05-23: measured
against the live index it misses **21% of the credentials** a partner list touches and
disagrees on the college set for 18 more. Attribution comes from `statewide_data.js`
instead — see the KB note.

Outputs land in `kb/partner_crosswalk_out/<date>-<slug>/`. The workbook is a
regenerable artifact and is **not committed**; `summary.json` / `unmapped.json`
are the run receipt, and `unmapped.json` **is the curator worklist**. Method:
[`docs/kb-notes/methodology-partner-occupation-crosswalk.md`](../docs/kb-notes/methodology-partner-occupation-crosswalk.md).

## `college_cr_evidence/` — a CR for a course a college already approved (2026-08-27)

A college names courses it will award for a CPL type but holds no credit recommendation, and
MAP needs one before an articulation can exist. Jessica: *"This is a common problem we have
with colleges."*

- **`_match_courses_to_ace_recs.py`** — matches a college's course list to the ACE credit
  recommendation vocabulary in `map_college_cr_unit`. Two signals kept separate: the
  recommendation EXISTS (a proposal) vs a named peer college USED it (a fact). Reuses the
  Supabase `cx_align_tokens()` stopword list, adds a WEAK set (generic nouns may contribute
  to a score but never carry a match alone) and a domain gate.
- **`college_cr_evidence/<college>_<lane>_<date>.{json,html}`** — the payload and the
  rendered worklist. First run: LATTC military CPL, 139 courses → 87 peer-backed /
  46 recommendation-only / 6 needing a faculty call.
- Guard: `tests/lattc_worklist_page_test.py` (browser, 51 checks; needs Chromium, skips
  cleanly without it — it is NOT part of `npm test`).

⚠️ **The unit rule (Jessica, 2026-08-27):** recommendation hours more than **1 unit** from
the course are not listed; exactly one apart stay at a lower score. Applied **only** where
COCI supplied units — a course with no units is never filtered, because an absent
measurement must not read as a failed one.

## `receipts/` — committed receipts for data writes (2026-09-20, Session 280)

Every bulk write to a shared Supabase table leaves two files here, named for
the table, the date and the session: a JSON receipt (what was decided, by whom,
from which source, with the rows as written and the verification result) and
the SQL beside it. The receipt is what makes the write reversible (Rule 10(a2)):
an INSERT-only batch carries one `updated_by` or `reviewer_email` value, and
rollback is one delete on it. First entry:
`cr_reference_decisions_2026-09-20_s280.{json,sql}`, Sam Lee's 51 verdicts from
the Jev decision sheet, 30 rows, verified member-by-member against the live table.

**Program display receipts are not committed (S680, #3495, #3498).** Git ignores
`program_requirement_records_display_*`; the runner builds each one at
`step=display`, stores it in the private Supabase Storage bucket `cpl-receipts`
(`display/`) with `kb/_receipt_store.py`, and commits only a small index entry,
one file an entry, under `receipts/index/`. The 141 committed before S680 moved
to the bucket. Re-apply, fetch and the size limits:
[`docs/reference/lanes/repo-size.md`](../docs/reference/lanes/repo-size.md).

**Dated run output leaves too (S874, #5398).** `kb/_dated_output_prune.py` stores older fold reports
(`unclassified_fold/<date>/report.json`, the newest 3 stay, every day) and regional crosswalks
(`regional_cpl_out/<run>/crosswalk.json`, on a `receipt-slim.yml` run) in the same bucket.

## Course flags, the confidence apply and the exhibits blocker list (2026-11-18, S683 daytime)

- `_flags.py`: the one reader of the course flags (merged, retired, inactive, not applicable): `load_flags()` and
  `hidden_card_ids()`, each file stamped `_ids_current_through`. Built by `_build_retired_cards.py`,
  `_build_inactive_cards.py` and `_build_not_applicable.py` (#3519). A flagged card keeps its record and leaves the counts.
- `_ccr_confidence_apply.py`: rules G and M from `_ccr_confidence_score.py`, a dry run by default; `--apply --expect`
  stamps `coci_minted_courses.json` with before-values in `ccr_confidence_out/<date>/receipt.json`; `--undo --rule G|M`;
  `--worklist` lists the moves that wait on a re-mint (#3513).
- `exhibit_blocker_rules.py` writes `exhibit_blocker_rules_list.json`, the pair rows `_cred_rename_apply.py --pairs`
  takes; the apply refuses a stale list (#3515).
