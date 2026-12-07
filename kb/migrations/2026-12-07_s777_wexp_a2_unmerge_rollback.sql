-- Rollback for 2026-12-07_s777_wexp_a2_unmerge.sql: puts back exactly the two rows it deleted, their reviewer and
-- reviewed_at unchanged. The forward run's receipt (`response`) holds each whole row as read, and the runner's backup
-- table (kb_curation_backup_m<version>) holds them too; if either shows a column this list does not name, add it first.
-- Skipped (nothing written) where the slot is taken again, by a person or a procedure: their row wins.
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at, validated_at, validated_by)
values ('WEXP M10CZ', 'merge_into', 'HORT M1106', 'automerge-titlelane-v1@bot',
        '2026-06-13T17:47:56.243497+00:00', NULL, NULL),
       ('CRIM M10HY', 'merge_into', 'CRIM M1330', 'automerge-titlelane-v1@bot',
        '2026-06-13T17:47:56.243497+00:00', NULL, NULL)
on conflict (course_id, field) do nothing
returning course_id, field, value, reviewer_email, reviewed_at;
-- Read back: expect two rows.
--   select course_id, field, value, reviewer_email from public.kb_curation
--   where field = 'merge_into' and course_id in ('WEXP M10CZ', 'CRIM M10HY');
