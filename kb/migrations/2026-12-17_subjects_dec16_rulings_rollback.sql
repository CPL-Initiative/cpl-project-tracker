-- declared-rows: public.kb_curation 70
-- Rollback of kb/migrations/2026-12-17_subjects_dec16_rulings.sql. Per docs/reference/data_write_rollback.md, read live first and hold out any row changed
-- since the apply, then set the count to the rows this will touch. It strips the three keys the forward file
-- added from the 3 saves it titled (where the title is still the one it added), which gives back each save's
-- Dec 3 value; the runner's backup table, named in the apply receipt, holds the byte-exact text. It deletes the
-- cohort's 67 inserts (9 saves, 58 statewide filings); a row a person saved under the same key stays.
update public.kb_curation k
   set value = (k.value::jsonb - 'local_title' - 'title_generated' - 'title_added')::text
  from (values
    ('SUBJ:allan_hancock|GEOGR|credit', 'Geography'),
    ('SUBJ:allan_hancock|HUMAN|credit', 'Human Services'),
    ('SUBJ:college_of_marin|H ED|credit', 'Health Education')
  ) as v(course_id, title)
 where k.field = 'subject_decision' and k.course_id = v.course_id
   and k.value::jsonb->'title_added'->>'by' = 'subjects-dec16@bot' and k.value::jsonb->>'local_title' = v.title;
delete from public.kb_curation where reviewer_email = 'subjects-dec16@bot'
  and field in ('subject_decision', 'subject_discipline_confirm');
