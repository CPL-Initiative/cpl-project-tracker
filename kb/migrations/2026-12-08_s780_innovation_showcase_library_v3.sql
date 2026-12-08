-- declared-rows: public.cpl_library 2 max
-- declared-rows: public.cpl_memory 2 max
-- 2026-12-08, S780 (SkyMarten): the two Innovation Showcase pages (CCCCO Innovation Showcase, Tue Dec 8, 2026) go into
-- the public Library. Sam approved both mocks; COBIx relayed the publish note on Dec 7 ("Sam needs these live for Dec 8").
-- Built by scripts/innovation_showcase/build.py (PR "Innovation Showcase pages"). INSERT only; cohort
-- library-showcase-s780@bot on the records, author 'Claude (S780 SkyMarten)' on the memory rows.
-- v2: the first file failed on cpl_memory_summary_check (a summary is one sentence, at most 400 characters) and,
-- one transaction, wrote nothing (receipt kb/receipts/migration_s780_innovation_showcase_library_47957509497.json).
-- Same records; the two memory summaries are short, their long text moves to detail.
-- v3: v2 rolled back on the runner's safety nets (no declared-rows header; receipt from run 47962473493). Same
-- rows; the header declares at most 2 in each table, an add-only load.
-- ROLLBACK: kb/migrations/2026-12-08_s780_innovation_showcase_library_rollback.sql (unchanged: same slugs and cohorts)
insert into public.cpl_library (slug, title, kind, occasion, made_on, version, summary, extent, file_type, status, seen_by,
  home, url, made_by, rebuild_from, versions, added_by, updated_by, public_listed, public_summary, public_topics,
  listed_at, listed_by, knowledge)
values
('cpl-innovation-showcase', 'CPL Innovation Showcase', 'visual', 'CCCCO Innovation Showcase, December 8, 2026', '2026-12-08', '1',
  'One laptop screen for the Chancellor''s Office tables: students earning credit in MAP, the Veteran Sprint, apprenticeship CPL on the way to 30+ credits, the one-place data project (collect, curate, connect), and thanks for the $15M and $42M investments. Links to MAP, the CPL Fact Sheet, Ask Sierra and CreditforBeingYou.org.',
  'One screen', 'html', 'approved', 'public', 'web',
  'https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-innovation-showcase/',
  'COBIx (mock) and Claude (S780 SkyMarten, polish and publish)',
  'scripts/innovation_showcase/build.py in cpl-project-tracker reads every figure from the repo at build time (showcase_template.html; showcase_inputs.json holds the few not on main yet, each with its source). Rerun after a scrape.',
  '[{"url": "https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-innovation-showcase/", "date": "2026-12-08", "label": "Version 1", "status": "Current: figures from the Dec 7 scrape; checked with npm run a11y at nine widths."}]'::jsonb,
  'library-showcase-s780@bot', 'library-showcase-s780@bot', true,
  'The CPL Initiative on one screen: students earning credit, the Veteran Sprint, apprenticeship CPL and the one-place data project.',
  array['CPL Initiative', 'MAP platform', 'Veteran Sprint', 'apprenticeship'], now(), 'Sam', false),
('my-cpl-story', 'My CPL Story', 'visual', 'CCCCO Innovation Showcase, December 8, 2026', '2026-12-08', '1',
  'A slideshow of 37 California community college students, each with the credit for prior learning they earned and their story in brief, Valencia (Chaffey College) first. Only the stories on map.rccd.edu/cplstories, each shared with a release. The closing slide invites visitors to Ask Sierra or go to CreditforBeingYou.org.',
  '37 stories', 'html', 'approved', 'public', 'web',
  'https://cpl-initiative.github.io/cpl-project-tracker/library/my-cpl-story/',
  'COBIx (mock) and Claude (S780 SkyMarten, polish and publish)',
  'scripts/innovation_showcase/build.py in cpl-project-tracker: stories_template.html plus stories.json; a new story adds its entry to stories.json and its photo at library/my-cpl-story/photos/<k>.jpg, then a rerun.',
  '[{"url": "https://cpl-initiative.github.io/cpl-project-tracker/library/my-cpl-story/", "date": "2026-12-08", "label": "Version 1", "status": "Current: 37 stories; checked with npm run a11y at nine widths, a story and the closing slide."}]'::jsonb,
  'library-showcase-s780@bot', 'library-showcase-s780@bot', true,
  'Students tell how the learning they already had became college credit at a California community college.',
  array['CPL stories', 'students', 'veterans', 'CPL Initiative'], now(), 'Sam', false)
on conflict (slug) do nothing;

insert into public.cpl_memory (slug,kind,title,summary,detail,tags,status,source,verified_by,verified_at,author,event_date) values
('d-showcase-pages-keep-their-own-header-2026-12-08','decision','The two Innovation Showcase pages keep their approved header, not the public Library header','The Innovation Showcase pages (cpl-innovation-showcase, my-cpl-story) keep the header Sam approved on the mocks and carry Ask Sierra as a link instead of the public header and corner chip, since one is a single laptop screen and the other a full-window slideshow.','S780, 2026-12-08. tests/library_pages.test.js lists both as live pages; tests/innovation_showcase_pages.test.js guards them; their header class is sc-head so public_library.test.js does not read them as the public header. Reverse by adding the header and chip in scripts/innovation_showcase/*_template.html.',array['library','public','innovation-showcase'],'proposed','Session S780, 2026-12-08','Claude (S780 SkyMarten)',null,'Claude (S780 SkyMarten)',date '2026-12-08'),
('d-showcase-figures-built-from-repo-2026-12-08','decision','The Innovation Showcase figures are read from the repo at build time','scripts/innovation_showcase/build.py reads every showcase figure from the repo at build time, and the few not yet on main come from showcase_inputs.json with their source and date, so the page says as of for them and no figure is typed into the HTML.','S780, 2026-12-08. Sources: live_metrics.json, kpi_history.json, veteran_jst.json, fact_sheet_metrics.json, kb/status/commons_data.json. The Aug 8 JST baseline is kpi_history students_military (26,689). build.py --check and tests/innovation_showcase_pages.test.js fail on a hand edit.',array['library','innovation-showcase','metrics'],'proposed','Session S780, 2026-12-08','Claude (S780 SkyMarten)',null,'Claude (S780 SkyMarten)',date '2026-12-08')
on conflict (slug) do nothing;

select (select count(*) from public.cpl_library where added_by='library-showcase-s780@bot') as library_rows,
       (select count(*) from public.cpl_memory where author='Claude (S780 SkyMarten)' and slug like 'd-showcase-%') as memory_rows;
