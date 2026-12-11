-- Rollback for 2026-12-11_s793_subjects_musc_unfold_pointers.sql: puts back exactly the three rows it deleted, their
-- reviewer and reviewed_at unchanged. The reviewed_at values are the committed overlay's (kb/coci_curation.json on main
-- at 3cb91775); the forward run's receipt (`response`) and the runner's backup table (kb_curation_backup_m<version>)
-- hold each whole row as read, and win where they differ. If either shows a column this list does not name, add it.
-- Run it only after reverting the MUSC re-key (supabase-rekey.yml with the inverse map), or the rows land on old ids
-- beside their MUSC successors. Skipped (nothing written) where the slot is taken again: that row wins.
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at, validated_at, validated_by)
values ('MUSI M10QL', 'merge_into', 'MUSI M1590', 'automerge-titlelane-v1@bot',
        '2026-06-13T17:47:56.243497+00:00', NULL, NULL),
       ('MUSI M11MU', 'merge_into', 'MUSI M1620', 'automerge-titlelane-v1@bot',
        '2026-06-13T17:47:56.243497+00:00', NULL, NULL),
       ('MUSI M12GY', 'merge_into', 'MUSI M1435', 'automerge-v1@bot',
        '2026-06-12T22:47:01.69179+00:00', NULL, NULL)
on conflict (course_id, field) do nothing
returning course_id, field, value, reviewer_email, reviewed_at;
-- Read back: expect three rows.
--   select course_id, field, value, reviewer_email from public.kb_curation
--   where field = 'merge_into' and course_id in ('MUSI M10QL', 'MUSI M11MU', 'MUSI M12GY');
