-- declared-rows: public.kb_curation 4
-- Two general credit-by-exam exhibits take a general name (S876). Sam, 2026-12-25, "1,2,3 Yes", to the question whether
-- "Credit By Exam San Diego City College" and "Credit By Exam at Mesa" become "Generic Credit by Exam" plus the college
-- name, as Miramar's is. They cover 18 and 30 courses; his saves of 2026-11-09 filed each under one course.
-- 4 UPDATEs, 0 INSERTs, each a person's save (reviewer_email slee@cccco.edu), as in 2026-12-11_s794_another_look_rulings.sql:
-- the fold's revise lane moves a person's title only on a person's newer save that names the title it replaces, and
-- holds a @bot cohort. The issuer rows are right and stay as they are.
--   San Diego City  "Basic Refrigeration & AC Lab" to "Generic Credit by Exam: San Diego City College"
--   San Diego Mesa  "Basic Computer Keyboarding"   to "Generic Credit by Exam: San Diego Mesa College"
-- unified_title_supersedes names each title as kb/unified_titles.json holds it today ("... and AC Lab").
-- GUARD: refused when any row no longer holds its pre-read value, reviewer and time (live read, 2026-12-25 01:15Z).
-- The runner's BEFORE UPDATE trigger copies the 4 old rows to public.kb_curation_backup_m<version>.
-- RECEIPT: kb/migrations/2026-12-25_s876_two_general_exhibits_receipt.json
-- ROLLBACK: kb/migrations/2026-12-25_s876_two_general_exhibits_rollback.sql

do $$
declare v_bad text;
begin
  with expected (course_id, field, value, reviewed_at) as (values
      ('_UNCLASSIFIED::Credit By Exam San Diego City College', 'unified_title_assignment', 'Basic Refrigeration & AC Lab', '2026-11-09T12:01:59.127+00:00'),
      ('_UNCLASSIFIED::Credit By Exam San Diego City College', 'unified_title_supersedes', 'Credit by Exam', '2026-11-09T12:01:59.127+00:00'),
      ('_UNCLASSIFIED::Credit By Exam at Mesa', 'unified_title_assignment', 'Basic Computer Keyboarding', '2026-11-09T12:01:48.824+00:00'),
      ('_UNCLASSIFIED::Credit By Exam at Mesa', 'unified_title_supersedes', 'Credit by Exam', '2026-11-09T12:01:48.824+00:00')
  )
  select string_agg(e.course_id || ' / ' || e.field, '; ') into v_bad
    from expected e
    left join public.kb_curation k on k.course_id = e.course_id and k.field = e.field
   where k.course_id is null or k.value is distinct from e.value
      or k.reviewer_email is distinct from 'slee@cccco.edu'
      or k.reviewed_at::timestamptz is distinct from e.reviewed_at::timestamptz;
  if v_bad is not null then
    raise exception 'S876 two general exhibits refused, changed since the pre-read: %', v_bad;
  end if;
end $$;

update public.kb_curation k
   set value = n.value, reviewed_at = '2026-12-25T01:08:00Z'
  from (values
      ('_UNCLASSIFIED::Credit By Exam San Diego City College', 'unified_title_assignment', 'Generic Credit by Exam: San Diego City College'),
      ('_UNCLASSIFIED::Credit By Exam San Diego City College', 'unified_title_supersedes', 'Basic Refrigeration and AC Lab'),
      ('_UNCLASSIFIED::Credit By Exam at Mesa', 'unified_title_assignment', 'Generic Credit by Exam: San Diego Mesa College'),
      ('_UNCLASSIFIED::Credit By Exam at Mesa', 'unified_title_supersedes', 'Basic Computer Keyboarding')
  ) n(course_id, field, value)
 where k.course_id = n.course_id and k.field = n.field and k.reviewer_email = 'slee@cccco.edu';
