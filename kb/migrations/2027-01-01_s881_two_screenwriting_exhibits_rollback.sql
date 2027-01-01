-- declared-rows: public.kb_curation 4
-- Rollback of kb/migrations/2027-01-01_s881_two_screenwriting_exhibits.sql: both titles return to "Medical Assisting" with their times of
-- October 31, 2026, and the two unified_title_supersedes rows go. It refuses whole, with nothing written, unless all four rows still stand as
-- that file wrote them: the new title, and the supersedes row of the same reviewer and time beside it.
-- Once a nightly build has carried the new titles into kb/unified_titles.json, this file alone does not turn the pages back: a save older than
-- the title the build holds is read as stale. The two entries there then return by `git revert` of the build's change, or by hand.

do $do$
declare n integer;
begin
  create temp table _two_exhibits_undo on commit drop as
    select e.* from (values
      ('_UNCLASSIFIED::Completed NC.MEA-108 at College of the Canyons', 'Scriptwriting Fundamentals', '2026-10-31T16:29:30.441732+00:00'::timestamptz),
      ('_UNCLASSIFIED::Completed NC.MEA-208 at College of the Canyons', 'Advanced Screenwriting', '2026-10-31T16:29:36.745561+00:00'::timestamptz)
    ) e(course_id, new_title, was_at)
    join public.kb_curation k on k.course_id = e.course_id and k.field = 'unified_title_assignment' and k.value = e.new_title
    join public.kb_curation s on s.course_id = e.course_id and s.field = 'unified_title_supersedes' and s.value = 'Medical Assisting'
     and s.reviewer_email = k.reviewer_email and s.reviewed_at = k.reviewed_at;
  select count(*) into n from _two_exhibits_undo;
  if n <> 2 then
    raise exception 'two screenwriting exhibits: % of 2 exhibits stand as the forward file wrote them, nothing undone', n;
  end if;

  delete from public.kb_curation k using _two_exhibits_undo e
   where k.course_id = e.course_id and k.field = 'unified_title_supersedes' and k.value = 'Medical Assisting';
  update public.kb_curation k set value = 'Medical Assisting', reviewed_at = e.was_at
    from _two_exhibits_undo e
   where k.course_id = e.course_id and k.field = 'unified_title_assignment' and k.value = e.new_title;
end
$do$;
