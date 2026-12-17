-- declared-rows: public.kb_curation 70
-- Rollback of kb/migrations/2026-12-17_subjects_dec16_rulings.sql. Per docs/reference/data_write_rollback.md, read live first and hold out any row changed
-- since the apply, then set the count to the rows this will touch. It strips local_title and title_added from
-- the 3 saves the forward file titled (where the title is still the one it added) and puts back each save's
-- Dec 3 title_generated, read live on 2026-12-17; the runner's backup table, named in the apply receipt, holds
-- the byte-exact text. It deletes the cohort's 67 inserts (9 saves, 58 statewide filings); a row a person
-- saved under the same key stays.
update public.kb_curation k
   set value = (case when v.prior_gen is null
                     then k.value::jsonb - 'local_title' - 'title_generated' - 'title_added'
                     else (k.value::jsonb - 'local_title' - 'title_added')
                          || jsonb_build_object('title_generated', v.prior_gen::jsonb) end)::text
  from (values
    ('SUBJ:allan_hancock|GEOGR|credit', 'Geography', 'false'),
    ('SUBJ:allan_hancock|HUMAN|credit', 'Human Services', 'false'),
    ('SUBJ:college_of_marin|H ED|credit', 'Health Education', 'false')
  ) as v(course_id, title, prior_gen)
 where k.field = 'subject_decision' and k.course_id = v.course_id
   and k.value::jsonb->'title_added'->>'by' = 'subjects-dec16@bot' and k.value::jsonb->>'local_title' = v.title;
delete from public.kb_curation where reviewer_email = 'subjects-dec16@bot'
  and field in ('subject_decision', 'subject_discipline_confirm');
