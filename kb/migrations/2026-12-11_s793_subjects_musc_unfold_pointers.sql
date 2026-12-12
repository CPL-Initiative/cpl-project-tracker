-- declared-rows: public.kb_curation 3
-- The MUSC unfold (S793): remove the three merge pointers a bot saved, so three courses leave the Music folds they
-- were merged into and move whole under MUSC (Commercial Music). Sam, in session S793, 2026-12-11, confirmed the
-- statewide MUSC move and the unfold rule (r-unfold-awaiting-remint-sam-2026-12-11); dry run #4572,
-- kb/subject_unfold_out/2026-12-11/musc/. The precedent is S777's WEXP A2 unmerge (2026-12-07_s777_wexp_a2_unmerge.sql).
-- The rows, read live 2026-12-11 (kb/subject_unfold_out/2026-12-11/musc/live.json):
--   (MUSI M10QL, merge_into, MUSI M1590)  automerge-titlelane-v1@bot  Diablo Valley College MUSX 221 (CCC000589690)
--   (MUSI M11MU, merge_into, MUSI M1620)  automerge-titlelane-v1@bot  Antelope Valley College MUSC 150C (CCC000641010)
--   (MUSI M12GY, merge_into, MUSI M1435)  automerge-v1@bot            Rio Hondo College MUST 142 (CCC000591523)
-- Untouched: MUSI M10QH, M10QN, M10QO into MUSI M1590 and MUSI M11YX into MUSI M1620 (their courses stay in Music);
-- MUSI M10FZ, M10GA, M10GE into MUSI M1576 (the fold moves whole; supabase-rekey.yml re-keys both ends).
-- ORDER: this file applies BEFORE supabase-rekey.yml runs the MUSC receipt, which would otherwise carry these three
-- rows onto their MUSC ids. One plain statement: the delete runs only when the guard holds; a failed guard raises.
-- The guard: exactly these three rows at their keys, with this value and reviewer, never validated by a person; and no
-- row by a reviewer outside @bot, in merge_into, unified_title_merge_confirm or merge_dismissed, whose course_id or
-- value names any of the six ids. RETURNING puts each deleted row (to_jsonb) into the runner's receipt, and the
-- runner backs the rows up first (kb_curation_backup_m<version>).
-- Privacy (Rule 10 a3): course ids and identity pointers only; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-11_s793_subjects_musc_unfold_pointers_receipt.json
-- ROLLBACK: kb/migrations/2026-12-11_s793_subjects_musc_unfold_pointers_rollback.sql

with target as (
  select k.* from public.kb_curation k
  where k.field = 'merge_into' and k.course_id in ('MUSI M10QL', 'MUSI M11MU', 'MUSI M12GY')
),
person as (
  select count(*) as n from public.kb_curation p
  where p.reviewer_email not like '%@bot'
    and p.field in ('merge_into', 'unified_title_merge_confirm', 'merge_dismissed')
    and (p.course_id in ('MUSI M10QL', 'MUSI M1590', 'MUSI M11MU', 'MUSI M1620', 'MUSI M12GY', 'MUSI M1435')
         or p.value like '%MUSI M10QL%' or p.value like '%MUSI M1590%'
         or p.value like '%MUSI M11MU%' or p.value like '%MUSI M1620%'
         or p.value like '%MUSI M12GY%' or p.value like '%MUSI M1435%')
),
guard as (
  select (select count(*) from target) = 3
     and (select count(*) from target t
          where ((t.course_id = 'MUSI M10QL' and t.value = 'MUSI M1590'
                  and t.reviewer_email = 'automerge-titlelane-v1@bot')
              or (t.course_id = 'MUSI M11MU' and t.value = 'MUSI M1620'
                  and t.reviewer_email = 'automerge-titlelane-v1@bot')
              or (t.course_id = 'MUSI M12GY' and t.value = 'MUSI M1435'
                  and t.reviewer_email = 'automerge-v1@bot'))
            and t.validated_at is null
            and t.validated_by is null) = 3
     and (select n from person) = 0 as ok,
     (select count(*) from target) as target_rows,
     (select n from person) as person_rows
),
gone as (
  delete from public.kb_curation k
  using guard g
  where g.ok and k.field = 'merge_into' and k.course_id in ('MUSI M10QL', 'MUSI M11MU', 'MUSI M12GY')
  returning to_jsonb(k) as image
)
select case when g.ok and (select count(*) from gone) = 3
            then (select jsonb_agg(image) from gone)
            else ('refused by the guard: target rows ' || g.target_rows || ', person rows ' || g.person_rows
                  || ', or a row differs from the plan')::int::text::jsonb
       end as deleted
from guard g;

-- Read back: expect 0.
--   select count(*) from public.kb_curation where field = 'merge_into'
--   and course_id in ('MUSI M10QL', 'MUSI M11MU', 'MUSI M12GY');
