-- Library record for the 2026-11-30 partners sketch (PPM, CVC, and ASSIST chips on a
-- Bakersfield College Welding A.S. Pathways card). Source is the vault file
-- CPLBrain/04-projects/cpl-initiative/connections/20261130_partners_ppm_cvc_assist_cpl_pathways_sketch.html.
-- Built with: python3 scripts/library_page.py cpl-pathways-partners-ppm-cvc-assist <that file>
-- then python3 CPLBrain/.../public-header/apply.py --tracker-logos ../../sierra/ on the copy.
-- Draft / team only: listing it in the public library is the program lead's call.
-- ROLLBACK: delete from cpl_library where slug='cpl-pathways-partners-ppm-cvc-assist' and added_by='library-partners-20261130@bot';
insert into cpl_library (slug,title,kind,occasion,made_on,summary,file_type,status,seen_by,home,url,made_by,rebuild_from,added_by,project,sources) values
('cpl-pathways-partners-ppm-cvc-assist',
 'CPL Pathways with Program Maps, CVC and Transfer',
 'visual',
 'A sketch for ASSIST, Program Pathways Mapper, and the California Virtual Campus: partner chips on a CPL Pathways program card and its courses',
 date '2026-11-30',
 'How a CPL Pathways program card could carry a Program map chip, an Online CVC chip, and a Transfer (ASSIST) chip. The Transfer chip opens Bakersfield College''s real 2026–2027 ASSIST agreement pages (9 UC, 20 CSU, and 12 independent campuses). Online CVC sections are examples. Course-level transfer counts would need an ASSIST API key.',
 'html','draft','team','web',
 'https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-pathways-partners-ppm-cvc-assist/',
 'Claude, in session with the MAP team',
 'CPLBrain/04-projects/cpl-initiative/connections/20261130_partners_ppm_cvc_assist_cpl_pathways_sketch.html: python3 scripts/library_page.py cpl-pathways-partners-ppm-cvc-assist <that file>, then public-header/apply.py --tracker-logos ../../sierra/ on the copy.',
 'library-partners-20261130@bot','CPL Pathways',
 '[{"title":"Bakersfield College Welding program map, 2026","url":"https://programmap.bakersfieldcollege.edu/pathway/welding-to-degree/?pt=map&year=2026&t%5B%5D=1&t%5B%5D=2&t%5B%5D=3&t%5B%5D=4"},{"title":"ASSIST agreements from Bakersfield College, 2026-2027","url":"https://assist.org/transfer/results?year=77&institution=84"}]'::jsonb)
on conflict (slug) do nothing;
