-- declared-rows: public.kb_curation 5
-- Rollback of kb/migrations/2027-01-02_s881_subject_titles_cut_off.sql: the five titles return to what was filed on January 1, 2027.
-- It refuses whole, with nothing written, unless all five rows still stand as that file wrote them, so a title a person saved since stays.
-- The yes is filled in here with the same words as in the forward file.
-- Run this one before any rollback of kb/migrations/2027-01-02_s881_subject_codes_job8_b5_rest.sql.

do $do$
declare v_bad text; n integer;
begin
  create temp table _cut_titles_undo on commit drop as
    select * from (values
      ('SUBJ:college_of_the_desert|DSPS|credit', 'subjects-lr-job8-rest-20270101@bot',
       '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disabled Students Programs & Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the College of the Desert catalog 2026-2027, the list of subjects: \"Disabled Students Programs & Services (DSPS)\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"DSPS","common_source":"subject_map"}}',
       '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disabled Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}'),
      ('SUBJ:los_angeles_trade_technical|ELECL|credit', 'subjects-lr-job8-b15-20270101@bot',
       '{"common_code":"ELEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Powerline Mechanic Trainee","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the Los Angeles Trade-Technical College catalog 2026-2027, PDF page 327, above ELECL 102: \"POWERLINE MECHANIC TRAINEE\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"ELEC","common_source":"cobi"}}',
       '{"common_code":"ELEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Power Line Mech Trne","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELEC","common_source":"cobi"}}'),
      ('SUBJ:los_angeles_trade_technical|SWM|credit', 'subjects-lr-job8-b10-20270101@bot',
       '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Solid Waste Management Technology","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the Los Angeles Trade-Technical College catalog 2026-2027, PDF page 336, above SWM TEK 101: \"SOLID WASTE MANAGEMENT / TECHNOLOGY\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}',
       '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Solid Waste Management","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}'),
      ('SUBJ:los_angeles_valley|ASIAN|credit', 'subjects-lr-job8-rest-20270101@bot',
       '{"common_code":"ASAM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Asian American Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the Los Angeles Valley College catalog 2026-2027, PDF page 175: \"ASIAN AMERICAN / STUDIES (ASIAN)\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"HIST","common_source":"cobi"}}',
       '{"common_code":"ASAM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HIST","common_source":"cobi"}}'),
      ('SUBJ:los_angeles_valley|ENVSTDS|credit', 'subjects-lr-job8-rest-20270101@bot',
       '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Environmental Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"; title mended January 2, 2027, from the Los Angeles Valley College catalog 2026-2027, PDF page 206: \"ENVIRONMENTAL / STUDIES (ENVSTDS)\"; owner ruling on the title: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}',
       '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}')
    ) t(course_id, saved_by, new_value, old_value);

  select string_agg(t.course_id, ', ' order by t.course_id) into v_bad
    from _cut_titles_undo t
    left join public.kb_curation k on k.course_id = t.course_id and k.field = 'subject_decision'
   where k.value is distinct from t.new_value or k.reviewer_email is distinct from t.saved_by;
  if v_bad is not null then
    raise exception 'cut-off titles: nothing undone, not as the forward file wrote them: %', v_bad;
  end if;

  update public.kb_curation k set value = t.old_value
    from _cut_titles_undo t
   where k.course_id = t.course_id and k.field = 'subject_decision' and k.value = t.new_value and k.reviewer_email = t.saved_by;
  get diagnostics n = row_count;
  if n <> 5 then raise exception 'cut-off titles: nothing undone, % rows updated, 5 expected', n; end if;
end
$do$;
