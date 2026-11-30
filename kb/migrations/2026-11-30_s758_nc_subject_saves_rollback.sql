-- Rollback of kb/migrations/2026-11-30_s758_nc_subject_saves.sql (S758). Per docs/reference/data_write_rollback.md, read live first and hold out any
-- row changed since the apply.
-- (1) The 375 saves: deletes only the cohort's subject_decision rows, so a row a person saved under the same key
-- (their own reviewer_email) stays.
delete from public.kb_curation where reviewer_email = 'subjects-nc-s758@bot' and course_id like 'SUBJ:%' and field = 'subject_decision';
-- (2) Cerritos AED's Short-term Vocational save back to OLAD, only where the update's note still stands; the
-- receipt's before_value is the full image to compare against.
update public.kb_curation k set value = (jsonb_set(k.value::jsonb, '{common_code}', '"OLAD"') - 'revised')::text
where k.course_id = 'SUBJ:cerritos|AED|nc:short-term-vocational' and k.field = 'subject_decision' and k.value::jsonb->>'common_code' = 'VOCE'
  and k.value::jsonb->'revised'->>'to' = 'VOCE';
