-- cpl_memory rows for S758, the seven lookup falses (Sam approved the note 2026-11-30 08:45 PT; COBIx checked the
-- pages live against origin/main b6061f79f). Drafted by the worker on claude/s758-seven-falses; the conductor applies
-- them. Not yet applied. Three decisions and one open question for Sam (status stays 'proposed'; the 'open' tag marks
-- the question). INSERT ... ON CONFLICT (slug) DO NOTHING, status proposed, author 'S758 (seven falses)'; each summary
-- is 400 characters or fewer. Apply the UPDATE (the clear of d-chabot-load-held-s757n) only after Chabot's load runs.
-- ROLLBACK (removes the rows and their log rows, and restores the held row as it was before the UPDATE):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S758 (seven falses)' and slug in ('d-seven-falses-retargets-s758','d-orange-coast-32235-held-s758','d-chabot-load-cleared-s758','q-orange-coast-46863-s758'));
--   delete from public.cpl_memory where author = 'S758 (seven falses)' and slug in ('d-seven-falses-retargets-s758','d-orange-coast-32235-held-s758','d-chabot-load-cleared-s758','q-orange-coast-46863-s758');
--   update public.cpl_memory set status = 'proposed', superseded_by = null
--   where slug = 'd-chabot-load-held-s757n' and superseded_by = 'd-chabot-load-cleared-s758';
--   (before-values of the UPDATE: status 'proposed', superseded_by null, as kb/receipts/cpl_memory_s757n_rows_2026-11-30.sql
--   inserted it; the UPDATE is guarded on exactly those values, so a row that moved since is left alone.)

insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date) values
('d-seven-falses-retargets-s758','decision','Six lookup falses were the oracle''s page: retargeted and pinned','S758 decided, on COBIx''s live check and Sam''s approved note (2026-11-30): Chabot 01080, 13596, 40799, 41087 move from the misprinted 6084 copies to 4082/4080 pages, Crafton Hills 11766 to the Teacher page and 41675 to Social Justice Studies. Sources, records (page_moved_from) and site_pages pins agree. Crafton''s two are reread. Reversible.',array['program-requirements','lookup','decision'],'proposed','docs/reference/lanes/program-requirements-harvest.md',null,null,'S758 (seven falses)','2026-11-30'),
('d-orange-coast-32235-held-s758','decision','Orange Coast 32235 is held out of the lookup''s self-test as successor_printed','S758 decided: Orange Coast 32235 Mathematics A.S.-T has no page; its only transfer page prints 46863, Mathematics 2.0, with a calculus core (MATH A180/A185/A280/A285). The self-test skips a successor_printed named gap (ncl_held_out, counted held_out), so Orange Coast reads false 0. 32235 is not extracted from that page. Reversible.',array['program-requirements','lookup','named-gaps','decision'],'proposed','docs/reference/lanes/program-requirements-harvest.md',null,null,'S758 (seven falses)','2026-11-30'),
('d-chabot-load-cleared-s758','decision','Chabot''s three found pages load: its four falses were the oracle''s','S758 decided, on Sam''s approved note (2026-11-30): Chabot''s four falses were the misprinted 6084 copies filed as the programs'' own pages, so with the retargets its self-test reads false 0 and the three found pages (20652, 37699, 42129; read 46377927773, $0.17) load with no new paid read. Supersedes d-chabot-load-held-s757n. Reversible.',array['program-requirements','found-pages','decision'],'proposed','docs/reference/lanes/program-requirements-harvest.md',null,null,'S758 (seven falses)','2026-11-30'),
('q-orange-coast-46863-s758','question','Open: Orange Coast Mathematics 2.0 (46863), add it, retire 32235, or both?','Open for Sam (S758): Orange Coast''s catalog prints only Mathematics 2.0 (46863) and no page for Mathematics A.S.-T 32235. Default: add 46863 to the harvest list and keep 32235 as a named gap until the state file retires it. Meanwhile 32235 stays held and 46863 is not harvested.',array['program-requirements','named-gaps','question','open'],'proposed','docs/reference/lanes/program-requirements-harvest.md',null,null,'S758 (seven falses)','2026-11-30')
on conflict (slug) do nothing;

insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'S758 (seven falses)', 'create', 'S758, the seven lookup falses (2026-11-30)', to_jsonb(m)
from public.cpl_memory m where m.slug in ('d-seven-falses-retargets-s758','d-orange-coast-32235-held-s758','d-chabot-load-cleared-s758','q-orange-coast-46863-s758')
  and m.author = 'S758 (seven falses)'
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');

-- After Chabot's load: the held row is superseded (guarded on its before-values).
update public.cpl_memory set status = 'superseded', superseded_by = 'd-chabot-load-cleared-s758'
where slug = 'd-chabot-load-held-s757n' and author = 'S757 night (the routine)'
  and status = 'proposed' and superseded_by is null;

select json_agg(json_build_object('slug', slug, 'kind', kind, 'status', status, 'superseded_by', superseded_by,
                                  'summary_len', length(summary)) order by slug)
from public.cpl_memory
where slug in ('d-seven-falses-retargets-s758','d-orange-coast-32235-held-s758','d-chabot-load-cleared-s758',
               'q-orange-coast-46863-s758','d-chabot-load-held-s757n');
