-- cpl_memory rows for S769 (SkyKowari, Sam's conductor session) at its checkpoint, 2026-12-03.
-- 4 rows: one milestone, one decision, one pitfall, one question. INSERT ... ON CONFLICT (slug) DO NOTHING, status
-- 'proposed', author 'SkyKowari (S769)'; every summary is 400 characters or fewer. Already live and NOT repeated here:
-- r-sbbar-views-sam-2026-12-03, r-kine-doubt-job7-sam-2026-12-03, r-kine-m9026-lifeguard-move-sam-2026-12-03.
-- DRAFTED by the checkpoint worker; the conductor applies it through execute_sql and records the read-back here.
-- ROLLBACK:
--   delete from public.cpl_memory_log where actor = 'SkyKowari (S769)' and memory_id in (select id from public.cpl_memory where author = 'SkyKowari (S769)' and slug in ('m-s769-checkpoint','d-acted-marker-reads-durable-records-s769','p-hunt-seed-fold-pulled-recheck-back-s769','q-cdc-into-commons-cards-sam-2026-12-03'));
--   delete from public.cpl_memory where author = 'SkyKowari (S769)' and slug in ('m-s769-checkpoint','d-acted-marker-reads-durable-records-s769','p-hunt-seed-fold-pulled-recheck-back-s769','q-cdc-into-commons-cards-sam-2026-12-03');

with ins as (
insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date,related) values
('m-s769-checkpoint','milestone','S769: the acted marker, Collect keeps its cards, Kinesiology job 7 ruled','2026-12-03, S769 (SkyKowari): merged #4124 (hunt seed fold, main green), #4123 ("Sam acted on this M-D-YY" from durable records), #4126 (Collect keeps its cards; detail opens in a bottom bar). Open: #4127 (Sam''s 14 Kinesiology doubt rulings plus two M9026 course moves, 30 kb_curation rows live, cohort sam-rulings-s769@bot) and #4128 (the bar''s links).','{commons,collect,kinesiology,doubt,milestone}','proposed','docs/session_770_handoff.md',null,null,'SkyKowari (S769)','2026-12-03','{r-sbbar-views-sam-2026-12-03,r-kine-doubt-job7-sam-2026-12-03}'),
('d-acted-marker-reads-durable-records-s769','decision','"Sam acted on this" is drawn from committed records, never session state','2026-12-03, #4123: the Priority List and Commons cards show "Sam acted on this M-D-YY" from kb/ccr_doubt.json settled entries (doubt acts), the statewide rulings (Subjects card) and exhibit saves (jobActs), so the mark survives rebuilds and re-ids. Guard tests/commons_acted_durable.test.js.','{commons,priority-list,decision}','proposed','#4123',null,null,'SkyKowari (S769)','2026-12-03','{r-priority-list-marks-sam-2026-12-02}'),
('p-hunt-seed-fold-pulled-recheck-back-s769','pitfall','A seed fold that overwrites a date can move a hunt recheck backward','2026-12-03, #4124: kb/_collect_hunts.py folded an area seed''s older recheck_on over the built row''s later one, so a recheck fell back to a passed date and main''s commons_hunts test went red. The fold now only lowers recheck_on when it is past recheck_was. A merge of seed and built rows moves a date one way only.','{collect,hunt-rows,pitfall}','proposed','#4124',null,null,'SkyKowari (S769)','2026-12-03','{d-hunt-passed-recheck-cause-and-floor-s766}'),
('q-cdc-into-commons-cards-sam-2026-12-03','question','College Data Collection folds into the Commons cards (relayed, words not yet seen)','Sam, 2026-12-03 7:05 AM PT, relayed by COBIx; his words not yet seen verbatim: CDC''s best metric cards fold into the Commons cards per each card''s mission, CDC college list rows show in the Commons bottom bar, the ETA widgets stay but start collapsed when the bar opens. Open until the words are read and a PR builds it.','{commons,cdc,collect,sidebars}','proposed','relayed by COBIx in session S769',null,null,'SkyKowari (S769)','2026-12-03','{r-sbbar-views-sam-2026-12-03}')
on conflict (slug) do nothing
returning id, slug
)
insert into public.cpl_memory_log (memory_id, at, actor, action, note, before, after)
select id, now(), 'SkyKowari (S769)', 'create', 'S769 checkpoint receipt kb/receipts/cpl_memory_s769_checkpoint_rows_2026-12-03.sql', null,
  jsonb_build_object('slug', slug, 'status', 'proposed') from ins;

-- VERIFY:
select m.slug, m.status, m.author, (select count(*) from public.cpl_memory_log l where l.memory_id = m.id and l.actor = 'SkyKowari (S769)') as log_rows
from public.cpl_memory m where m.slug in ('m-s769-checkpoint','d-acted-marker-reads-durable-records-s769','p-hunt-seed-fold-pulled-recheck-back-s769','q-cdc-into-commons-cards-sam-2026-12-03');
