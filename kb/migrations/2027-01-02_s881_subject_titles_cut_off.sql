-- declared-rows: public.kb_curation 5
-- Five saved local subject titles get back the words they lost (S881). Only the title changes: each row keeps its common subject.
-- Sam's yes: __SAMS_YES__
-- APPLY AFTER THE 551 COURSE MOVES: kb/migrations/2027-01-02_s881_move_551_courses.sql, then supabase-rekey.yml. The file refuses while no row
-- of that first file stands (course-subject-moves@bot). The re-key leaves no mark here to read, so its turn is the applier's to keep.
-- It also refuses, with nothing written, while the yes is not filled in. The same words go into the rollback and the receipt; they sit
-- inside JSON, so a quotation mark is written \", and an apostrophe in the two SQL files ''.
--   college, local subject code, common subject, and the title before and after:
--   college_of_the_desert        DSPS     DSPS  "Disabled Students" to "Disabled Students Programs & Services"
--   los_angeles_trade_technical  ELECL    ELEC  "Power Line Mech Trne" to "Powerline Mechanic Trainee"
--   los_angeles_trade_technical  SWM      ENVS  "Solid Waste Management" to "Solid Waste Management Technology"
--   los_angeles_valley           ASIAN    ASAM  "Studies" to "Asian American Studies"
--   los_angeles_valley           ENVSTDS  BIOL  "Studies" to "Environmental Studies"
-- Where each title is printed: the row's source says it, and the receipt quotes the lines, the page and the run that read them.
-- The five were filed on January 1, 2027 (kb/migrations/2027-01-02_s881_subject_codes_job8_b5_rest.sql, run 53249941574). Of the 760 saved
-- subject titles, 604 have a printed heading on file to compare with, and no other one is short of it. Left alone: COLLEGE at East Los
-- Angeles and Los Angeles Southwest, whose catalogs print "College (COLLEGE)".
-- GUARD: one row that is not exactly as filed (a person saved it since) refuses the whole file and is named; take it out, here and in the
-- rollback, and lower the counts. A row that would change anything beside its title and its source refuses the file too.
-- Each row keeps its reviewer and its date, so no page reads it as saved again. The runner copies the old rows to a backup table first.
-- Privacy (Rule 10 a3): a subject code and a title per row; no student or staff detail. kb/governance_surface_map.json maps the field to DR-25.
-- RECEIPT: kb/migrations/2027-01-02_s881_subject_titles_cut_off_receipt.json
-- ROLLBACK: kb/migrations/2027-01-02_s881_subject_titles_cut_off_rollback.sql
-- It comes before any rollback of the file of January 1: that one's exact count of 391 rows as filed stops it while these five read otherwise.

do $do$
declare v_bad text; n integer;
begin
  create temp table _cut_titles on commit drop as
    select * from (values
      ('SUBJ:college_of_the_desert|DSPS|credit', 'subjects-lr-job8-rest-20270101@bot',
       '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disabled Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}',
       '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disabled Students Programs & Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the College of the Desert catalog 2026-2027, the list of subjects: \"Disabled Students Programs & Services (DSPS)\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"DSPS","common_source":"subject_map"}}'),
      ('SUBJ:los_angeles_trade_technical|ELECL|credit', 'subjects-lr-job8-b15-20270101@bot',
       '{"common_code":"ELEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Power Line Mech Trne","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELEC","common_source":"cobi"}}',
       '{"common_code":"ELEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Powerline Mechanic Trainee","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the Los Angeles Trade-Technical College catalog 2026-2027, PDF page 327, above ELECL 102: \"POWERLINE MECHANIC TRAINEE\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"ELEC","common_source":"cobi"}}'),
      ('SUBJ:los_angeles_trade_technical|SWM|credit', 'subjects-lr-job8-b10-20270101@bot',
       '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Solid Waste Management","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}',
       '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Solid Waste Management Technology","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the Los Angeles Trade-Technical College catalog 2026-2027, PDF page 336, above SWM TEK 101: \"SOLID WASTE MANAGEMENT / TECHNOLOGY\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}'),
      ('SUBJ:los_angeles_valley|ASIAN|credit', 'subjects-lr-job8-rest-20270101@bot',
       '{"common_code":"ASAM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HIST","common_source":"cobi"}}',
       '{"common_code":"ASAM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Asian American Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the Los Angeles Valley College catalog 2026-2027, PDF page 175: \"ASIAN AMERICAN / STUDIES (ASIAN)\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"HIST","common_source":"cobi"}}'),
      ('SUBJ:los_angeles_valley|ENVSTDS|credit', 'subjects-lr-job8-rest-20270101@bot',
       '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}',
       '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Environmental Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the Los Angeles Valley College catalog 2026-2027, PDF page 206: \"ENVIRONMENTAL / STUDIES (ENVSTDS)\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}')
    ) t(course_id, saved_by, old_value, new_value);

  if exists (select 1 from _cut_titles where new_value like '%SAMS_YES%') then
    raise exception 'cut-off titles refused, nothing written: the yes is not filled in';
  end if;
  if not exists (select 1 from public.kb_curation where reviewer_email = 'course-subject-moves@bot') then
    raise exception 'cut-off titles refused, nothing written: the 551 course moves have not landed';
  end if;
  select string_agg(course_id, ', ' order by course_id) into v_bad from _cut_titles
   where (new_value::jsonb - 'local_title' - 'source') is distinct from (old_value::jsonb - 'local_title' - 'source');
  if v_bad is not null then
    raise exception 'cut-off titles refused, nothing written: more than the title would change: %', v_bad;
  end if;
  select string_agg(t.course_id, ', ' order by t.course_id) into v_bad
    from _cut_titles t
    left join public.kb_curation k on k.course_id = t.course_id and k.field = 'subject_decision'
   where k.value is distinct from t.old_value or k.reviewer_email is distinct from t.saved_by;
  if v_bad is not null then
    raise exception 'cut-off titles refused, nothing written: not as filed on January 1: %', v_bad;
  end if;

  update public.kb_curation k set value = t.new_value
    from _cut_titles t
   where k.course_id = t.course_id and k.field = 'subject_decision' and k.value = t.old_value and k.reviewer_email = t.saved_by;
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'cut-off titles refused, nothing written: % rows updated, 5 expected', n; end if;
end
$do$;

-- Read back (expect mended 5, yes_not_filled_in 0, and each key with the common subject and the title of the list above).
select json_build_object('mended', count(*) filter (where value::json->>'source' like '%title mended January 2, 2027%'), 'yes_not_filled_in', count(*) filter (where value like '%SAMS_YES%'), 'titles', json_object_agg(course_id, (value::json->>'common_code') || ', ' || (value::json->>'local_title') order by course_id))
  from public.kb_curation
 where field = 'subject_decision' and course_id in ('SUBJ:college_of_the_desert|DSPS|credit', 'SUBJ:los_angeles_trade_technical|ELECL|credit', 'SUBJ:los_angeles_trade_technical|SWM|credit', 'SUBJ:los_angeles_valley|ASIAN|credit', 'SUBJ:los_angeles_valley|ENVSTDS|credit');
