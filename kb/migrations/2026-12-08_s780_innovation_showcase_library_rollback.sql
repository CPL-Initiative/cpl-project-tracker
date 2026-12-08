-- Rollback for 2026-12-08_s780_innovation_showcase_library.sql: remove the two records and the memory rows, if untouched.
delete from public.cpl_library where slug in ('cpl-innovation-showcase', 'my-cpl-story')
  and added_by = 'library-showcase-s780@bot' and updated_by = 'library-showcase-s780@bot';
delete from public.cpl_memory where author = 'Claude (S780 SkyMarten)' and slug in (
  'd-showcase-pages-keep-their-own-header-2026-12-08', 'd-showcase-figures-built-from-repo-2026-12-08');
