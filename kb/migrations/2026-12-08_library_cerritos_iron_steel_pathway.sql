-- declared-rows: public.cpl_library 1 max
-- 2026-12-08: the Cerritos College Iron and Steel (Field Ironworkers) pathway as a team-only COBI Library view, for Sam's
-- demo at the CCCCO Innovation Showcase (Dec 8, 2026). Sam, Dec 7, 2026, 5:27 PM PT: get the Cerritos iron and steel path
-- "at least to the library as a view". Points at Clarity's static showcase copy (library/cpl-innovation-showcase/
-- cerritos-iron-steel/, CPL Pathways mock rev 49, no ASSIST data); the live CPL Pathways view stays as Version 1.
-- INSERT only; cohort library-cerritos-pathway@bot.
-- ROLLBACK: kb/migrations/2026-12-08_library_cerritos_iron_steel_pathway_rollback.sql
insert into public.cpl_library (slug, title, kind, occasion, made_on, version, summary, extent, file_type, status, seen_by,
  home, url, made_by, rebuild_from, versions, added_by, updated_by, public_listed, knowledge)
values
('cpl-pathways-cerritos-iron-and-steel', 'CPL Pathways: Cerritos College Iron and Steel', 'visual',
  'CCCCO Innovation Showcase, December 8, 2026', '2026-12-08', '2',
  'The Cerritos College Field Ironworker Supervisor pathway in CPL Pathways, from high school and pre-apprenticeship through the apprenticeship, certificates, the associate degree and the bachelor''s degree, with the CPL at each step, local general education areas, transfer marks and CVC links.',
  'One pathway', 'html', 'draft', 'team', 'web',
  'https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-innovation-showcase/cerritos-iron-steel/',
  'Clarity (CPL Pathways mock revision 49) and Claude (CPL Pathways)',
  'library/cpl-innovation-showcase/cerritos-iron-steel/ is a static esbuild copy of Clarity''s CPL Pathways mock (revision 49, Dec 7, 2026); the live view is cpl_pathways_data.js (pathway cerritos-ironworker-ladder) and cpl_pathways.js.',
  '[{"url": "https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-innovation-showcase/cerritos-iron-steel/", "date": "2026-12-08", "label": "Version 2", "status": "Current: Clarity''s showcase copy, revision 49."}, {"url": "https://cpl-initiative.github.io/cpl-project-tracker/#cpl-pathways/college/Cerritos%20College/pathway/cerritos-ironworker-ladder", "date": "2026-12-08", "label": "Version 1", "status": "The live CPL Pathways view."}]'::jsonb,
  'library-cerritos-pathway@bot', 'library-cerritos-pathway@bot', false, false)
on conflict (slug) do nothing;

select count(*) as library_rows from public.cpl_library where added_by = 'library-cerritos-pathway@bot';
