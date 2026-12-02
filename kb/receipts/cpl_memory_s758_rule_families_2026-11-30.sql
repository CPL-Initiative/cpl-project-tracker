-- cpl_memory rows for S758, Part A of Sam's Sky note of 2026-11-30: the four Subjects rule families.
-- Drafted by the rule-families worker. Applied 2026-12-01 by S761 (conductor): 4 rows live, each with a create log row.
-- One decision row per family, Sam's words verbatim from the note; status proposed until he merges the PR.
-- INSERT ... ON CONFLICT (slug) DO NOTHING, author 'S758 (rule families)'; each summary is 400 characters or fewer.
-- ROLLBACK (removes the rows and their log rows):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S758 (rule families)' and slug in ('r-subject-family-cpr-nc-voce-sam-2026-11-30','r-subject-family-art-sam-2026-11-30','r-subject-family-film-studies-ftve-sam-2026-11-30','r-subject-family-nc-clear-cut-mq-sam-2026-11-30'));
--   delete from public.cpl_memory where author = 'S758 (rule families)' and slug in ('r-subject-family-cpr-nc-voce-sam-2026-11-30','r-subject-family-art-sam-2026-11-30','r-subject-family-film-studies-ftve-sam-2026-11-30','r-subject-family-nc-clear-cut-mq-sam-2026-11-30');

insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date) values
('r-subject-family-cpr-nc-voce-sam-2026-11-30','decision','Rule family cpr-nc-voce: noncredit CPR courses go to VOCE at course level','Sam, 2026-11-30: "noncredit CPR courses go to VOCE, not HLSN". A noncredit course titled CPR, BLS, ACLS or PALS goes to VOCE at course level (score 90, family_rule) where its code is mixed, plus Victor Valley EMC, Sequoias HLTH and LATTC VOC ED. Credit CPR is never moved; no card is reminted; Courses is flagged.',array['subjects','rule-families','noncredit','cpr','decision'],'proposed','kb/reference/subject_rule_families.json',null,null,'S758 (rule families)','2026-11-30'),
('r-subject-family-art-sam-2026-11-30','decision','Rule family art-family: Digital Arts MULT, Graphic Design GFCD, gallery ARTS','Sam, 2026-11-30: "In practice: Digital Arts and New Media subjects are MULT, Graphic Design and Visual Comm subjects are GFCD, and gallery and illustration studio subjects are ARTS". Matched on the printed title, Graphic Design first, at score 90 (family_rule), above a COBI pick and a statewide filing. No card is reminted; Courses is flagged.',array['subjects','rule-families','art','decision'],'proposed','kb/reference/subject_rule_families.json',null,null,'S758 (rule families)','2026-11-30'),
('r-subject-family-film-studies-ftve-sam-2026-11-30','decision','Rule family film-studies-ftve: film studies titles are FTVE','Sam, 2026-11-30: "Film studies titles are FTVE, even in programs whose minted cards lean BRDC". A film or cinema studies subject title is FTVE at score 90; a film-studies course votes FTVE under a BRDC M-ID and is flagged for Courses, never reminted. FST and FS stay unmapped (_deliberately_unmapped beats the rule).',array['subjects','rule-families','film','decision'],'proposed','kb/reference/subject_rule_families.json',null,null,'S758 (rule families)','2026-11-30'),
('r-subject-family-nc-clear-cut-mq-sam-2026-11-30','decision','Rule family nc-clear-cut-mq: a clear-cut noncredit code takes its one MQ','Sam, 2026-11-30: "Decide the clear-cut noncredit codes now, where the COCI category maps to exactly one noncredit MQ. Hold only the borderline ones until the statewide noncredit title list exists." No credit course, one named category with an MQ code: score 90, family_rule. Borderline codes stay held.',array['subjects','rule-families','noncredit','decision'],'proposed','kb/reference/subject_rule_families.json',null,null,'S758 (rule families)','2026-11-30')
on conflict (slug) do nothing;

insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'S758 (rule families)', 'create', 'S758 rule families (2026-11-30)', to_jsonb(m)
from public.cpl_memory m where m.slug in ('r-subject-family-cpr-nc-voce-sam-2026-11-30','r-subject-family-art-sam-2026-11-30','r-subject-family-film-studies-ftve-sam-2026-11-30','r-subject-family-nc-clear-cut-mq-sam-2026-11-30')
  and m.author = 'S758 (rule families)'
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');

select slug, kind, status, length(summary) as summary_len from public.cpl_memory
where slug in ('r-subject-family-cpr-nc-voce-sam-2026-11-30','r-subject-family-art-sam-2026-11-30','r-subject-family-film-studies-ftve-sam-2026-11-30','r-subject-family-nc-clear-cut-mq-sam-2026-11-30')
  and author = 'S758 (rule families)'
order by slug;
