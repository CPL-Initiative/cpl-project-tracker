-- ============================================================================
-- Rollback of kb/migrations/2026-12-14_s809_strip_name_attributions.sql (S809): puts each row's before-value back from
-- the backup tables that file filled. Only a row whose text still stands as the forward file left it (the backup value
-- with the string removed) is restored; a row written since is left alone. Per docs/reference/data_write_rollback.md,
-- read live first and set the declared counts to the rows still as written (65 / 3638 if none changed since).
-- declared-rows: public.program_source_registry 65
-- declared-rows: public.program_source_registry_history 65
-- declared-rows: public.program_requirement_records 3638
-- declared-rows: public.item_updates 2
-- declared-rows: public.kb_curation 11
-- declared-rows: public.cpl_library 1
-- declared-rows: public.cpl_library_history 1
-- Parts B-D undo the three folded neutral-wording parts, each guarded on the forward file's exact result.
-- ============================================================================

-- A.
update public.program_source_registry r
   set sequence_note = b.sequence_note
  from public.s809_name_attr_backup_registry b
 where r.college = b.college
   and r.sequence_note = replace(replace(b.sequence_note, ' (Sam, open-asks sheet 29 card 3, 2026-10-04)', ''), ' (supplied by Sam, 2026-10-21; recorded by S444 SkyBlueOak)', '');

update public.program_requirement_records r
   set display = jsonb_set(r.display, '{map,text}', to_jsonb(b.map_text))
  from public.s809_name_attr_backup_records b
 where r.college = b.college and r.control_number = b.control_number
   and r.display -> 'map' ->> 'text' = replace(b.map_text, ' (Sam, open-asks sheet 29 card 3, 2026-10-04)', '');

-- B. item_updates
update public.item_updates
   set body = $b$Sam is developing a CPL Knowledge base using Claude Code with six strategic projects in progress: a KPI Dashboard aligned with the CPL Workplan and Vision 2030, a Common Course Reference for local course alignment, Common Subject codes following C-ID/CCN standards, a Vision 2030/Annual Target matrix, a TMC/ADT Builder and Review tool to streamline curriculum submissions, and a Common Exhibit Reference to simplify CPL search and adoption.$b$, edited_at = null
 where id = 1 and item_type = 'activity' and item_id = '1'
   and body = $b$The CPL Initiative is developing a CPL Knowledge base using Claude Code with six strategic projects in progress: a KPI Dashboard aligned with the CPL Workplan and Vision 2030, a Common Course Reference for local course alignment, Common Subject codes following C-ID/CCN standards, a Vision 2030/Annual Target matrix, a TMC/ADT Builder and Review tool to streamline curriculum submissions, and a Common Exhibit Reference to simplify CPL search and adoption.$b$;

update public.item_updates
   set body = $b$Since May 1st, 2026, CCCCO Veteran Sprint Updates – Goal 1: 5, 768 new Joint Services Transcripts were uploaded in MAP platform. Last Thursday (MAP CPL Statewide Workgroup (October 15th, 2026), Calvin Gloria and Malone Dunlavy announced MAP Dashboard updates in updating 2024/2025 MIS numbers to 2025/2026 MIS numbers effective November 1st, 2026). The MAP team will close the remaining JST upload gap by providing individualized support to colleges still in progress, expanding bulk-order training through the JST Portal, and implementing a CCCCO bulk-order process through CCCApply OPT-IN. In partnership with the Department of War, the CCCCO is close to finalizing a statewide solution that will allow JSTs to be ordered on students' behalf for all 115 California Community Colleges, reducing the administrative burden on colleges and making JST collection a centralized, system-wide service (awaiting CCCCO GC). To date (October 19th, 2026), there are 29,162 JSTs uploaded into the MAP platform. Goal 2: Support the remaining colleges in replacing waive, clear, or satisfy designations with actual Health and Kinesiology course credit for basic military training. Provide the Statewide CPL Basic Military Training Exhibit and work with Health and Kinesiology faculty to approve and implement course credit. To date (October 19th, 2026), there are 20+ CCCs offering course credit and documented publicly in MAP CPL Landing Pages. Many colleges via course catalogs offer this credit in forms of waive, clear, or satisfy currently only - shifting to course credit is a massive lift but will be focusing on this in Fall/Spring semester (all documented in MAP Platform Module). Some colleges refuse to comply with Goal 2 (e.g., LACCD). Goal 3: 21 colleges in total created 127 unique college courses implemented, 243 unique CRs implemented, and 225 All CRs implemented. The MAP team will provide demonstrations, professional development, and one-on-one implementation support to help colleges award military Credit for Prior Learning.$b$, edited_at = null
 where id = 102 and item_type = 'project' and item_id = '3.1.2'
   and body = $b$Since May 1st, 2026, CCCCO Veteran Sprint Updates – Goal 1: 5, 768 new Joint Services Transcripts were uploaded in MAP platform. Last Thursday (MAP CPL Statewide Workgroup (October 15th, 2026), the MAP team announced MAP Dashboard updates in updating 2024/2025 MIS numbers to 2025/2026 MIS numbers effective November 1st, 2026). The MAP team will close the remaining JST upload gap by providing individualized support to colleges still in progress, expanding bulk-order training through the JST Portal, and implementing a CCCCO bulk-order process through CCCApply OPT-IN. In partnership with the Department of War, the CCCCO is close to finalizing a statewide solution that will allow JSTs to be ordered on students' behalf for all 115 California Community Colleges, reducing the administrative burden on colleges and making JST collection a centralized, system-wide service (awaiting CCCCO GC). To date (October 19th, 2026), there are 29,162 JSTs uploaded into the MAP platform. Goal 2: Support the remaining colleges in replacing waive, clear, or satisfy designations with actual Health and Kinesiology course credit for basic military training. Provide the Statewide CPL Basic Military Training Exhibit and work with Health and Kinesiology faculty to approve and implement course credit. To date (October 19th, 2026), there are 20+ CCCs offering course credit and documented publicly in MAP CPL Landing Pages. Many colleges via course catalogs offer this credit in forms of waive, clear, or satisfy currently only - shifting to course credit is a massive lift but will be focusing on this in Fall/Spring semester (all documented in MAP Platform Module). Some colleges refuse to comply with Goal 2 (e.g., LACCD). Goal 3: 21 colleges in total created 127 unique college courses implemented, 243 unique CRs implemented, and 225 All CRs implemented. The MAP team will provide demonstrations, professional development, and one-on-one implementation support to help colleges award military Credit for Prior Learning.$b$;

-- C. kb_curation
update public.kb_curation
   set value = $b$AGAB: Sam, Open Asks Sheet 99 card 3 (2026-10-19, agab): Agricultural Business and Related Services takes AGAB, the C-ID family code AG-AB; its identity AUTB M1006 Supervision and Management in Agriculture re-keyed to AGAB M1006 (kb/agab_remint_out/2026-10-19/). AUTB M1071 Import Body Customizing returned to Auto Body Technology on his Open Asks Sheet 101 card 1 (2026-10-19 22:38Z, autobody): one discipline field, no re-key (kb/receipts/csr_m1071_autobody_2026-10-19_s427.sql).$b$
 where course_id = $b$_CANON_SUBJ4::Agricultural Business and Related Services$b$ and field = 'canonical_subj4_notes'
   and value = $b$AGAB: Open Asks Sheet 99 card 3 (2026-10-19, agab): Agricultural Business and Related Services takes AGAB, the C-ID family code AG-AB; its identity AUTB M1006 Supervision and Management in Agriculture re-keyed to AGAB M1006 (kb/agab_remint_out/2026-10-19/). AUTB M1071 Import Body Customizing returned to Auto Body Technology on Open Asks Sheet 101 card 1 (2026-10-19 22:38Z, autobody): one discipline field, no re-key (kb/receipts/csr_m1071_autobody_2026-10-19_s427.sql).$b$;

update public.kb_curation
   set value = $b$Recoded ECED -> CDEV (Sam, 2026-09-03 rulings, item 9; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Child Development/Early Childhood Education$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded ECED -> CDEV (2026-09-03 rulings, item 9; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$CS4 divergence recorded (Sam, 2026-07-10): anchor-official prefix CMUS has zero COCI adoption; MUSC is the established canonical. Revisit if CCN CMUS lands. Ref: CSR0013 sibling.$b$
 where course_id = $b$_CANON_SUBJ4::Commercial Music$b$ and field = 'canonical_subj4_notes'
   and value = $b$CS4 divergence recorded (ruling, 2026-07-10): anchor-official prefix CMUS has zero COCI adoption; MUSC is the established canonical. Revisit if CCN CMUS lands. Ref: CSR0013 sibling.$b$;

update public.kb_curation
   set value = $b$Recoded CSIS -> ITIS (Sam, 2026-09-03 rulings, item 11; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Computer Information Systems$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded CSIS -> ITIS (2026-09-03 rulings, item 11; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$Recoded CISC -> COMP (Sam, 2026-09-03 rulings, item 16; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Computer Science$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded CISC -> COMP (2026-09-03 rulings, item 16; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$Recoded THEA -> THTR (Sam, 2026-09-03 rulings, item 7; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Drama/Theater Arts$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded THEA -> THTR (2026-09-03 rulings, item 7; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$Recoded FIMS -> FTVE (Sam, 2026-09-03 rulings, item 13; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Film and Media Studies$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded FIMS -> FTVE (2026-09-03 rulings, item 13; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$CS4 divergence recorded (Sam, 2026-07-10): official prefix HIT is 3 letters — CS1-invalid as a canonical; HEIT is the CS1-valid canonical. Permanent divergence unless CCN publishes a 4-letter form. Ref: CSR0013 sibling.$b$
 where course_id = $b$_CANON_SUBJ4::Health Information Technology$b$ and field = 'canonical_subj4_notes'
   and value = $b$CS4 divergence recorded (ruling, 2026-07-10): official prefix HIT is 3 letters — CS1-invalid as a canonical; HEIT is the CS1-valid canonical. Permanent divergence unless CCN publishes a 4-letter form. Ref: CSR0013 sibling.$b$;

update public.kb_curation
   set value = $b$Changed to better align with disciplines. Previously Recoded FIMP -> FTVE (Sam, 2026-09-03 rulings, item 13; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Media Production$b$ and field = 'canonical_subj4_notes'
   and value = $b$Changed to better align with disciplines. Previously Recoded FIMP -> FTVE (2026-09-03 rulings, item 13; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$Recoded OTEC -> BSOT (Sam, 2026-09-03 rulings, item 12; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$
 where course_id = $b$_CANON_SUBJ4::Office Technologies$b$ and field = 'canonical_subj4_notes'
   and value = $b$Recoded OTEC -> BSOT (2026-09-03 rulings, item 12; the fourteen readings ruled yes to all the same day). Applied 2026-09-03 by kb/_authority_recode_apply.py; receipt kb/authority_recode_out/2026-09-03.$b$;

update public.kb_curation
   set value = $b$CS4 convergence applied (Sam, 2026-07-10): POSC -> POLS. Official CCN prefix POLS (144 official rows) + field modal; no rationale was on record for POSC. Re-mint receipt: kb/pols_remint_out/2026-07-10/ (293 ids: 86 M + 197 singletons + 10 Z; 3 stale pre-fold identity ghosts healed). Ref: kb/csr_out/2026-07-10 CSR0006.$b$
 where course_id = $b$_CANON_SUBJ4::Political Science$b$ and field = 'canonical_subj4_notes'
   and value = $b$CS4 convergence applied (ruling, 2026-07-10): POSC -> POLS. Official CCN prefix POLS (144 official rows) + field modal; no rationale was on record for POSC. Re-mint receipt: kb/pols_remint_out/2026-07-10/ (293 ids: 86 M + 197 singletons + 10 Z; 3 stale pre-fold identity ghosts healed). Ref: kb/csr_out/2026-07-10 CSR0006.$b$;

-- D. cpl_library
update public.cpl_library
   set occasion = $b$Sam's meeting with the CDE Adult Education Office and LWDA on CPL for adult education training$b$
 where slug = 'adult-ed-cpl-starting-points'
   and occasion = $b$Meeting with the CDE Adult Education Office and LWDA on CPL for adult education training$b$;
