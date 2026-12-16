-- declared-rows: public.kb_curation 33
-- STAGED undo of refile.sql. Read live first and hold out any row changed since the apply (docs/reference/data_write_rollback.md).
-- Every staged row is a new college-level decision: none of these keys holds a college save today, so deleting the cohort's rows restores the prior values
-- (the statewide filing for PE, PLS and PLSC; no common code for Antelope Valley CA). Deletes only this cohort's rows; a row a person saved under the same key stays.
delete from public.kb_curation where reviewer_email = 'subjects-refile-20261215@bot'
  and field = 'subject_decision' and course_id in (
    'SUBJ:allan_hancock|PE|credit',
    'SUBJ:antelope_valley|CA|credit',
    'SUBJ:ca_ada|P.E.|credit',
    'SUBJ:city_of_san_francisco|PE|credit',
    'SUBJ:clovis_community|PE|credit',
    'SUBJ:coalinga|PE|credit',
    'SUBJ:coastline_community|PE|credit',
    'SUBJ:college_of_marin|PE|credit',
    'SUBJ:college_of_san_mateo|P.E.|credit',
    'SUBJ:college_of_the_redwoods|PE|credit',
    'SUBJ:compton|PE|credit',
    'SUBJ:contra_costa|PE|credit',
    'SUBJ:copper_mountain|PE|credit',
    'SUBJ:de_anza|PE|credit',
    'SUBJ:el_camino|PE|credit',
    'SUBJ:fresno_city|PE|credit',
    'SUBJ:fullerton|PE|credit',
    'SUBJ:glendale_community|PE|credit',
    'SUBJ:golden_west|PE|credit',
    'SUBJ:grossmont|PE|credit',
    'SUBJ:lassen|PE|credit',
    'SUBJ:lemoore|PE|credit',
    'SUBJ:madera|PE|credit',
    'SUBJ:madera|PLS|credit',
    'SUBJ:modesto_junior|PLSC|credit',
    'SUBJ:mt_san_jacinto|PE|credit',
    'SUBJ:ohlone|PE|credit',
    'SUBJ:oxnard|PE|credit',
    'SUBJ:reedley|PE|credit',
    'SUBJ:santa_barbara_city|PE|credit',
    'SUBJ:shasta|PE|credit',
    'SUBJ:skyline|P.E.|credit',
    'SUBJ:woodland_community|PE|credit'
  );
