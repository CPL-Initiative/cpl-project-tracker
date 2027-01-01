-- declared-rows: public.kb_curation 4
-- Two College of the Canyons exhibits take the titles of the courses they credit (S881). Sam's yes is given: Sam, January 1, 2027, 6:28 AM PT, in session: "Renewed, all three".
--   MAPCXN-CNAC1-1-001  Completed NC.MEA-108  "Medical Assisting" to "Scriptwriting Fundamentals"  (credits "3 hours in Scriptwriting Fundamentals")
--   MAPCXN-CNAC2-1-001  Completed NC.MEA-208  "Medical Assisting" to "Advanced Screenwriting"      (credits "3 hours in Advanced Screenwriting")
-- A person saved both titles on October 31, 2026. A person's save changes only on Sam's own yes, with its before-values kept.
-- Four rows, two for each exhibit:
--   UPDATE  unified_title_assignment   the new title, and the time of the change; the reviewer stays as saved
--   INSERT  unified_title_supersedes   "Medical Assisting", the title it replaces. The nightly build (kb/_fold_unclassified.py, its revise lane)
--                                      moves a title a person placed only when a newer save names the title it replaces; without this row it
--                                      holds the new title and no page shows it. The row carries the reviewer of the title it stands beside.
-- Left alone: the two issuer rows (California Community Colleges) and the college's own exhibit titles.
-- GUARD: one statement refuses the whole file when a title, its reviewer's kind or its time is no longer as read live at 2027-01-01T12:03:13Z,
-- or when a unified_title_supersedes row already stands under either key.
-- The runner's BEFORE UPDATE trigger copies the 2 old rows to public.kb_curation_backup_m<version>.
-- Privacy (Rule 10 a3): an exhibit title and a common title per row; no student or staff detail.
-- RECEIPT: kb/migrations/2027-01-01_s881_two_screenwriting_exhibits_receipt.json
-- ROLLBACK: kb/migrations/2027-01-01_s881_two_screenwriting_exhibits_rollback.sql

do $do$
declare v_bad text; n integer;
begin
  create temp table _two_exhibits on commit drop as
    select * from (values
      ('_UNCLASSIFIED::Completed NC.MEA-108 at College of the Canyons', 'Scriptwriting Fundamentals', '2026-10-31T16:29:30.441732+00:00'::timestamptz),
      ('_UNCLASSIFIED::Completed NC.MEA-208 at College of the Canyons', 'Advanced Screenwriting', '2026-10-31T16:29:36.745561+00:00'::timestamptz)
    ) e(course_id, new_title, was_at);

  select string_agg(why, '; ') into v_bad from (
    select e.course_id || ': the title has changed since the read' as why
      from _two_exhibits e
      left join public.kb_curation k on k.course_id = e.course_id and k.field = 'unified_title_assignment'
     where k.course_id is null or k.value is distinct from 'Medical Assisting'
        or k.reviewed_at is distinct from e.was_at or k.reviewer_email like '%@bot'
    union all
    select e.course_id || ': a unified_title_supersedes row stands already'
      from _two_exhibits e
      join public.kb_curation k on k.course_id = e.course_id and k.field = 'unified_title_supersedes'
  ) x;
  if v_bad is not null then
    raise exception 'two screenwriting exhibits refused, nothing written: %', v_bad;
  end if;

  update public.kb_curation k set value = e.new_title, reviewed_at = now()
    from _two_exhibits e
   where k.course_id = e.course_id and k.field = 'unified_title_assignment' and k.value = 'Medical Assisting';
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'two screenwriting exhibits refused: % titles updated, 2 expected', n; end if;

  insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at)
    select k.course_id, 'unified_title_supersedes', 'Medical Assisting', k.reviewer_email, k.reviewed_at
      from public.kb_curation k join _two_exhibits e on e.course_id = k.course_id
     where k.field = 'unified_title_assignment';
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'two screenwriting exhibits refused: % rows inserted, 2 expected', n; end if;
end
$do$;
