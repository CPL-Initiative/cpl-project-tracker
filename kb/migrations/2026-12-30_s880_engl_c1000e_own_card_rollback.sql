-- declared-rows: public.kb_curation 1
-- Rollback for 2026-12-30_s880_engl_c1000e_own_card.sql: puts back the one row it took out, reviewer and time unchanged.
-- ENGL C1000E folds into ENGL C1000 again at the next site build. A row saved there since, by a person or a procedure,
-- stays: theirs wins.
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at, validated_at, validated_by)
values ('ENGL C1000E', 'merge_into', 'ENGL C1000', 'automerge-v1@bot', '2026-06-12T22:47:01.69179+00:00', null, null)
on conflict (course_id, field) do nothing
returning course_id, field, value, reviewer_email, reviewed_at;
-- Read back: expect one row.
--   select course_id, field, value, reviewer_email, reviewed_at from public.kb_curation where course_id = 'ENGL C1000E' and field = 'merge_into';
