-- ============================================================================
-- CPL Pathways: a name attribution leaves two public text columns (S809, 2026-12-14)
-- declared-rows: public.program_source_registry 65
-- declared-rows: public.program_source_registry_history 65
-- declared-rows: public.program_requirement_records 3638
-- declared-rows: public.item_updates 2
-- declared-rows: public.kb_curation 11
-- declared-rows: public.cpl_library 1
-- declared-rows: public.cpl_library_history 1
-- Applied through supabase-migrate.yml (kb/migrations/.apply), from main only, after the PR merges.
-- ROLLBACK: kb/migrations/2026-12-14_s809_strip_name_attributions_rollback.sql
-- ONE FILE, FOUR PARTS (S809): the .apply trigger runs one file, so the three neutral-wording migrations written
--   beside this one are folded in below as parts B-D, each with its own guard and verbatim before-values (in the
--   rollback). Part A is the CPL Pathways attribution strip. cpl_library's AFTER UPDATE trigger files one
--   cpl_library_history row for part D, declared above; item_updates and kb_curation carry no user triggers.
--   Before-values of B-D re-verified live 2026-12-14 (md5 of each row's current text equals the guard's value, 14/14).
--
-- WHY: public pages show no person's name in an internal note or attribution (the user's rule, 2026-12-14). CPL
--   Pathways and Sierra show program_source_registry.sequence_note and program_requirement_records.display -> map ->
--   text, and both end "... (Sam, open-asks sheet 29 card 3, 2026-10-04)." The ruling stands; only its byline leaves.
--   37 of the registry notes (the S444 Program Pathways Mapper hosts) also carry
--   " (supplied by Sam, 2026-10-21; recorded by S444 SkyBlueOak)".
-- WHAT: those two exact strings (leading space included) are removed, so each sentence ends at the word before it.
--   Nothing else in either column changes.
-- LIVE READ (S809, 2026-12-14, Supabase, read-only): 65 registry rows (65 colleges) and 3,638 record rows (24
--   colleges) hold the first string, each exactly once; 37 registry rows, all among the 65, hold the second, and no
--   record row's display carries it. No other row in either table names "sheet 29", "supplied by Sam" or SkyBlueOak. The registry's
--   BEFORE UPDATE history trigger files one program_source_registry_history row per registry update (65), declared
--   above. The records' follow_verdict trigger keys on `record`, which this file leaves alone.
-- GUARD (Rule 10): only a row whose text still holds the exact string; at most the declared counts (a DO block
--   refuses more). Registry rows touched stay 65: the 37 are among them. Re-runnable: a row already stripped no longer matches.
-- BACKUP (Rule 10 a2): before the UPDATE, each affected row's key and before-value is copied into
--   public.s809_name_attr_backup_registry and public.s809_name_attr_backup_records; the rollback restores from them.
--   The runner's own <table>_backup_m<version> copies are a second net.
-- PRIVACY / GOVERNANCE: wording only; the same columns and writer class; no student or staff detail.
-- ============================================================================

-- A. CPL Pathways: program_source_registry.sequence_note and program_requirement_records.display.map.text

do $$
declare a int; b int;
begin
  select count(*) into a from public.program_source_registry
   where sequence_note like '% (Sam, open-asks sheet 29 card 3, 2026-10-04)%' or sequence_note like '% (supplied by Sam, 2026-10-21; recorded by S444 SkyBlueOak)%';
  select count(*) into b from public.program_requirement_records
   where display -> 'map' ->> 'text' like '% (Sam, open-asks sheet 29 card 3, 2026-10-04)%';
  if a > 65 or b > 3638 then
    raise exception 'REFUSING: % registry and % record rows match, more than the 65 and 3638 declared', a, b;
  end if;
end $$;

create table if not exists public.s809_name_attr_backup_registry (
  college text primary key,
  sequence_note text,
  saved_at timestamptz not null default now()
);
create table if not exists public.s809_name_attr_backup_records (
  college text not null,
  control_number text not null,
  map_text text,
  saved_at timestamptz not null default now(),
  primary key (college, control_number)
);
alter table public.s809_name_attr_backup_registry enable row level security;
alter table public.s809_name_attr_backup_records enable row level security;
revoke all on public.s809_name_attr_backup_registry, public.s809_name_attr_backup_records from public, anon, authenticated;
grant select on public.s809_name_attr_backup_registry to service_role;
grant select on public.s809_name_attr_backup_records to service_role;

insert into public.s809_name_attr_backup_registry (college, sequence_note)
select college, sequence_note from public.program_source_registry
 where sequence_note like '% (Sam, open-asks sheet 29 card 3, 2026-10-04)%' or sequence_note like '% (supplied by Sam, 2026-10-21; recorded by S444 SkyBlueOak)%'
on conflict (college) do nothing;

insert into public.s809_name_attr_backup_records (college, control_number, map_text)
select college, control_number, display -> 'map' ->> 'text' from public.program_requirement_records
 where display -> 'map' ->> 'text' like '% (Sam, open-asks sheet 29 card 3, 2026-10-04)%'
on conflict (college, control_number) do nothing;

update public.program_source_registry
   set sequence_note = replace(replace(sequence_note, ' (Sam, open-asks sheet 29 card 3, 2026-10-04)', ''), ' (supplied by Sam, 2026-10-21; recorded by S444 SkyBlueOak)', '')
 where sequence_note like '% (Sam, open-asks sheet 29 card 3, 2026-10-04)%' or sequence_note like '% (supplied by Sam, 2026-10-21; recorded by S444 SkyBlueOak)%';

update public.program_requirement_records
   set display = jsonb_set(display, '{map,text}',
                           to_jsonb(replace(display -> 'map' ->> 'text', ' (Sam, open-asks sheet 29 card 3, 2026-10-04)', '')))
 where display -> 'map' ->> 'text' like '% (Sam, open-asks sheet 29 card 3, 2026-10-04)%';

-- B. item_updates (folded from 2026-12-14_s809_activity_updates_neutral.sql)
-- S809 (2026-12-14): no person's name in an internal note on a public page (Sam's rule). Two item_updates bodies
-- render on the public Activities & Projects cards and in CPL_Data.js (folded by excel_to_dashboard.py):
--   id 1   activity:1   opens "Sam is developing ..."   -> "The CPL Initiative is developing ..."
--   id 102 project:3.1.2 "Calvin Gloria and Malone Dunlavy announced ..."   -> "the MAP team announced ..."
-- Same meaning, neutral wording; nothing else in either body changes.
-- Guarded UPDATE: each row changes only while its body still equals the before-value read live 2026-12-14 (a curator's
-- later edit wins; the runner's count net then rolls the whole file back, so re-read and re-plan). edited_at is set so
-- the card shows the update as edited. The runner backs up each old row to item_updates_backup_m<version> first.
-- Privacy (Rule 10 a3): an existing curator table and its existing write path; this removes staff names, adds none.

update public.item_updates
   set body = replace(body, $b$Sam is developing$b$, $b$The CPL Initiative is developing$b$), edited_at = now()
 where id = 1 and item_type = 'activity' and item_id = '1'
   and body = $b$Sam is developing a CPL Knowledge base using Claude Code with six strategic projects in progress: a KPI Dashboard aligned with the CPL Workplan and Vision 2030, a Common Course Reference for local course alignment, Common Subject codes following C-ID/CCN standards, a Vision 2030/Annual Target matrix, a TMC/ADT Builder and Review tool to streamline curriculum submissions, and a Common Exhibit Reference to simplify CPL search and adoption.$b$;

update public.item_updates
   set body = replace(body, $b$Calvin Gloria and Malone Dunlavy announced$b$, $b$the MAP team announced$b$), edited_at = now()
 where id = 102 and item_type = 'project' and item_id = '3.1.2'
   and body = $b$Since May 1st, 2026, CCCCO Veteran Sprint Updates – Goal 1: 5, 768 new Joint Services Transcripts were uploaded in MAP platform. Last Thursday (MAP CPL Statewide Workgroup (October 15th, 2026), Calvin Gloria and Malone Dunlavy announced MAP Dashboard updates in updating 2024/2025 MIS numbers to 2025/2026 MIS numbers effective November 1st, 2026). The MAP team will close the remaining JST upload gap by providing individualized support to colleges still in progress, expanding bulk-order training through the JST Portal, and implementing a CCCCO bulk-order process through CCCApply OPT-IN. In partnership with the Department of War, the CCCCO is close to finalizing a statewide solution that will allow JSTs to be ordered on students' behalf for all 115 California Community Colleges, reducing the administrative burden on colleges and making JST collection a centralized, system-wide service (awaiting CCCCO GC). To date (October 19th, 2026), there are 29,162 JSTs uploaded into the MAP platform. Goal 2: Support the remaining colleges in replacing waive, clear, or satisfy designations with actual Health and Kinesiology course credit for basic military training. Provide the Statewide CPL Basic Military Training Exhibit and work with Health and Kinesiology faculty to approve and implement course credit. To date (October 19th, 2026), there are 20+ CCCs offering course credit and documented publicly in MAP CPL Landing Pages. Many colleges via course catalogs offer this credit in forms of waive, clear, or satisfy currently only - shifting to course credit is a massive lift but will be focusing on this in Fall/Spring semester (all documented in MAP Platform Module). Some colleges refuse to comply with Goal 2 (e.g., LACCD). Goal 3: 21 colleges in total created 127 unique college courses implemented, 243 unique CRs implemented, and 225 All CRs implemented. The MAP team will provide demonstrations, professional development, and one-on-one implementation support to help colleges award military Credit for Prior Learning.$b$;

-- C. kb_curation (folded from 2026-12-14_s809_canon_subj4_notes_neutral.sql)
-- S809 (2026-12-14): no person's name in an internal note on a public page (Sam's rule). Eleven Common Subjects
-- Reference notes (kb_curation, field canonical_subj4_notes) name the curator; the Commons renders them and the
-- nightly sync (kb/_apply_canonical_subj4.py) copies them into kb/discipline_canonical_subj4.json. Each note reads
-- the same with the name taken out: "(Sam, <date>" -> "(ruling, <date>", "(Sam, <date> rulings" -> "(<date> rulings",
-- "Sam, Open Asks Sheet" -> "Open Asks Sheet", "on his Open Asks Sheet" -> "on Open Asks Sheet" (neutral_note's rules).
-- Guarded UPDATE: each row changes only while its value still equals the before-value read live 2026-12-14; a
-- curator's later edit wins. reviewer_email and reviewed_at are untouched (the note's provenance stays). The runner
-- backs up each old row to kb_curation_backup_m<version> first.
-- Privacy (Rule 10 a3): an existing curator table and its existing write path; this removes a staff name, adds none.

update public.kb_curation
   set value = $b$AGAB: Open Asks Sheet 99 card 3 (2026-10-19, agab): Agricultural Business and Related Services takes AGAB, the C-ID family code AG-AB; its identity AUTB M1006 Supervision and Management in Agriculture re-keyed to AGAB M1006 (kb/agab_remint_out/2026-10-19/). AUTB M1071 Import Body Customizing returned to Auto Body Technology on Open Asks Sheet 101 card 1 (2026-10-19 22:38Z, autobody): one discipline field, no re-key (kb/receipts/csr_m1071_autobody_2026-10-19_s427.sql).$b$
 where course_id = $b$_CANON_SUBJ4::Agricultural Business and Related Services$b$ and field = 'canonical_subj4_notes'
   and value = $b$AGAB: Sam, Open Asks Sheet 99 card 3 (2026-10-19, agab): Agricultural Business and Related Services takes AGAB, the C-ID family code AG-AB; its identity AUTB M1006 Supervision and Management in Agriculture re-keyed to AGAB M1006 (kb/agab_remint_out/2026-10-19/). AUTB M1071 Import Body Customizing returned to Auto Body Technology on his Open Asks Sheet 101 card 1 (2026-10-19 22:38Z, autobody): one discipline field, no re-key (kb/receipts/csr_m1071_autobody_2026-10-19_s427.sql).$b$;

update public.kb_curation
   set value = $b$Recoded ECED -> CDEV (2026-09-03 rulings, item 9; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Child Development/Early Childhood Education$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded ECED -> CDEV (Sam, 2026-09-03 rulings, item 9; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$CS4 divergence recorded (ruling, 2026-07-10): anchor-official prefix CMUS has zero COCI adoption; MUSC is the established canonical. Revisit if CCN CMUS lands. Ref: CSR0013 sibling.$b$
 where course_id = $b$_CANON_SUBJ4::Commercial Music$b$ and field = 'canonical_subj4_notes'
   and value = $b$CS4 divergence recorded (Sam, 2026-07-10): anchor-official prefix CMUS has zero COCI adoption; MUSC is the established canonical. Revisit if CCN CMUS lands. Ref: CSR0013 sibling.$b$;

update public.kb_curation
   set value = $b$Recoded CSIS -> ITIS (2026-09-03 rulings, item 11; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Computer Information Systems$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded CSIS -> ITIS (Sam, 2026-09-03 rulings, item 11; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$Recoded CISC -> COMP (2026-09-03 rulings, item 16; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Computer Science$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded CISC -> COMP (Sam, 2026-09-03 rulings, item 16; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$Recoded THEA -> THTR (2026-09-03 rulings, item 7; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Drama/Theater Arts$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded THEA -> THTR (Sam, 2026-09-03 rulings, item 7; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$Recoded FIMS -> FTVE (2026-09-03 rulings, item 13; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Film and Media Studies$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded FIMS -> FTVE (Sam, 2026-09-03 rulings, item 13; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$CS4 divergence recorded (ruling, 2026-07-10): official prefix HIT is 3 letters — CS1-invalid as a canonical; HEIT is the CS1-valid canonical. Permanent divergence unless CCN publishes a 4-letter form. Ref: CSR0013 sibling.$b$
 where course_id = $b$_CANON_SUBJ4::Health Information Technology$b$ and field = 'canonical_subj4_notes'
   and value = $b$CS4 divergence recorded (Sam, 2026-07-10): official prefix HIT is 3 letters — CS1-invalid as a canonical; HEIT is the CS1-valid canonical. Permanent divergence unless CCN publishes a 4-letter form. Ref: CSR0013 sibling.$b$;

update public.kb_curation
   set value = $b$Changed to better align with disciplines. Previously Recoded FIMP -> FTVE (2026-09-03 rulings, item 13; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Media Production$b$ and field = 'canonical_subj4_notes'
   and value = $b$Changed to better align with disciplines. Previously Recoded FIMP -> FTVE (Sam, 2026-09-03 rulings, item 13; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$Recoded OTEC -> BSOT (2026-09-03 rulings, item 12; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Office Technologies$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded OTEC -> BSOT (Sam, 2026-09-03 rulings, item 12; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$CS4 convergence applied (ruling, 2026-07-10): POSC -> POLS. Official CCN prefix POLS (144 official rows) + field modal; no rationale was on record for POSC. Re-mint receipt: kb/pols_remint_out/2026-07-10/ (293 ids: 86 M + 197 singletons + 10 Z; 3 stale pre-fold identity ghosts healed). Ref: kb/csr_out/2026-07-10 CSR0006.$b$
 where course_id = $b$_CANON_SUBJ4::Political Science$b$ and field = 'canonical_subj4_notes'
   and value = $b$CS4 convergence applied (Sam, 2026-07-10): POSC -> POLS. Official CCN prefix POLS (144 official rows) + field modal; no rationale was on record for POSC. Re-mint receipt: kb/pols_remint_out/2026-07-10/ (293 ids: 86 M + 197 singletons + 10 Z; 3 stale pre-fold identity ghosts healed). Ref: kb/csr_out/2026-07-10 CSR0006.$b$;

-- D. cpl_library (folded from 2026-12-14_s809_library_occasion_neutral.sql)
-- S809 (2026-12-14): no person's name on a public page (Sam's rule). The Library record adult-ed-cpl-starting-points
-- names a staff member in its occasion, which the public Library page renders. Neutral wording, same meaning.
-- Guarded UPDATE: changes only while the occasion still equals the before-value read live 2026-12-14. The runner backs
-- up the old row to cpl_library_backup_m<version> first.
-- Privacy (Rule 10 a3): an existing table and its existing write path; this removes a staff name, adds none.

update public.cpl_library
   set occasion = $b$Meeting with the CDE Adult Education Office and LWDA on CPL for adult education training$b$
 where slug = 'adult-ed-cpl-starting-points'
   and occasion = $b$Sam's meeting with the CDE Adult Education Office and LWDA on CPL for adult education training$b$;
