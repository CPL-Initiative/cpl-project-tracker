-- ============================================================================
-- My CPL Stories: the eight starting audiences (S839 SkyShearwater, 2026-12-18, item G)
-- declared-rows: public.cpl_story_audiences 8
-- Applied through supabase-migrate.yml (kb/migrations/.apply) after 2026-12-18_s839_cpl_stories_org_audience.sql has
-- created the table. INSERT-only, ON CONFLICT (slug) DO NOTHING, cohort added_by 'cpl-stories-s839@bot' (Rule 10 a).
-- Rollback: delete from public.cpl_story_audiences where added_by = 'cpl-stories-s839@bot'; (removes only this cohort;
-- an audience Sam added from the tab carries his own added_by and stays).
-- Source: COBIx on #5045 (2026-12-18T13:28Z), item G's initial options, from Sam's testing.
-- ============================================================================

insert into public.cpl_story_audiences (slug, label, sort, added_by) values
  ('prospective-cpl-students', 'Prospective CPL students', 10, 'cpl-stories-s839@bot'),
  ('current-cpl-students', 'Current CPL students', 20, 'cpl-stories-s839@bot'),
  ('faculty-counselors', 'Faculty and counselors', 30, 'cpl-stories-s839@bot'),
  ('college-administrators', 'College administrators', 40, 'cpl-stories-s839@bot'),
  ('general-public', 'General public', 50, 'cpl-stories-s839@bot'),
  ('adult-ed-noncredit', 'Adult ed / non-credit', 60, 'cpl-stories-s839@bot'),
  ('apprenticeship-journeyworker', 'Apprenticeship and journey worker', 70, 'cpl-stories-s839@bot'),
  ('high-school', 'High school', 80, 'cpl-stories-s839@bot')
on conflict (slug) do nothing;
