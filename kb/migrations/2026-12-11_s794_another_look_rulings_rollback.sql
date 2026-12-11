-- declared-rows: public.kb_curation 12
-- Rollback of kb/migrations/2026-12-11_s794_another_look_rulings.sql (S794, #4516). Per docs/reference/data_write_rollback.md,
-- read live first and hold out any row changed since the apply: each statement touches a row only while it still holds
-- exactly what the forward file wrote (value, slee@cccco.edu and its reviewed_at). The 6 updated rows return to the
-- before-values of the conductor's pre-read (also the apply's backup table, public.kb_curation_backup_m<version>,
-- which the apply receipt names); the 6 inserted rows are deleted. The count is 12; when the live read finds a row
-- changed since, set the header to the rows still as written. Then revert the PR's kb/credentials.json record.
with before (course_id, field, value, reviewer_email, reviewed_at, written_at) as (values
    ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'unified_title_assignment', 'Accelerated Academic English for Nonnative Speakers III', 'cer-procedure-course-identity@bot', '2026-12-08 19:51:55.387707+00', '2026-12-10T15:17:00Z'),
    ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'issuing_agency_assignment', 'California Community Colleges', 'cer-procedure-course-identity@bot', '2026-12-08 19:51:55.387707+00', '2026-12-10T15:17:00Z'),
    ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'unified_title_assignment', 'Agriculture Safety', 'cer-procedure-course-identity@bot', '2026-10-18 17:37:29.85451+00', '2026-12-10T15:17:00Z'),
    ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'issuing_agency_assignment', 'California Community Colleges', 'cer-procedure-course-identity@bot', '2026-10-18 17:37:29.85451+00', '2026-12-10T15:17:00Z'),
    ('_UNCLASSIFIED::ESLN 309A', 'unified_title_assignment', 'ESL - Foundations', 'cer-procedure-course-identity@bot', '2026-11-21 15:42:56.294188+00', '2026-12-10T15:18:00Z'),
    ('_UNCLASSIFIED::Completion of ESLN 310C', 'unified_title_assignment', 'ESL - Foundations', 'slee@cccco.edu', '2026-11-22 15:18:06.616606+00', '2026-12-10T15:18:00Z')
)
update public.kb_curation k
   set value = b.value, reviewer_email = b.reviewer_email, reviewed_at = b.reviewed_at::timestamptz
  from before b
 where k.course_id = b.course_id and k.field = b.field
   and k.reviewer_email = 'slee@cccco.edu' and k.reviewed_at::timestamptz = b.written_at::timestamptz;

delete from public.kb_curation k
 using (values
    ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'unified_title_supersedes'),
    ('_UNCLASSIFIED::AI-1 and AI-3 Portfolio Review KG 11/23/26', 'title_sweep_kept'),
    ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'unified_title_supersedes'),
    ('_UNCLASSIFIED::Creating Accessible Documents', 'title_sweep_kept'),
    ('_UNCLASSIFIED::Creating Accessible Media', 'title_sweep_kept'),
    ('_UNCLASSIFIED::ESLN 309A', 'title_sweep_kept')
 ) d(course_id, field)
 where k.course_id = d.course_id and k.field = d.field
   and k.reviewer_email = 'slee@cccco.edu' and k.reviewed_at::timestamptz = '2026-12-10T15:17:00Z'::timestamptz;
