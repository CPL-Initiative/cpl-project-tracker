-- declared-rows: public.course_outcomes 3
-- Undo for 2027-01-02_s881_outcomes_nan_rows.sql: the 3 rows of College of the Siskiyous come back whole, each with its id and its load time.
-- It stands alone and runs through kb/migrations/.apply.
-- The guard: each list hashes to its fingerprint, no id is taken, and no row holds the same list at the same course, page and kind. All 3 or nothing.
-- Written from the receipt (kb/migrations/2027-01-02_s881_outcomes_nan_rows_receipt.json).

with back as (
  select * from jsonb_populate_recordset(null::public.course_outcomes, $j$[
  {"id": 243304, "college": "College of the Siskiyous", "course_code": "EDUC 670", "course_title": "CRITICAL SKILLS LAB", "heading": "Student Learning Outcomes", "lead": null, "outcomes": ["Apply reading, writing, editing, math, computer, research, or study strategies to specific course assignments."], "maps_to": null, "shape": "paragraph", "fingerprint": "20f8e83ba13e18fbc06207b885bcec26", "source_url": "https://api-prod.elumenapp.com/curriculum/api/courses/v2/4af61049-d0c7-11e9-a64b-a502d9eaab37?tenant=siskiyous.elumenapp.com", "source_kind": "course_outline", "source_system": "elumen_public_view", "read_run": 53171442589, "loaded_at": "2027-01-02T00:50:45.495236+00:00", "kind": "slo", "confidence": 30, "flags": ["missing_objectives", "control_number_unknown", "no_code_match"]},
  {"id": 243313, "college": "College of the Siskiyous", "course_code": "EMS 2949", "course_title": "Work Experience", "heading": "Student Learning Outcomes", "lead": null, "outcomes": ["NaN"], "maps_to": null, "shape": "paragraph", "fingerprint": "cdcf461b10bd13a88aeb7f03739144aa", "source_url": "https://api-prod.elumenapp.com/curriculum/api/courses/v2/1008fc59-0d27-11e8-a4ff-8b29a4e471eb?tenant=siskiyous.elumenapp.com", "source_kind": "course_outline", "source_system": "elumen_public_view", "read_run": 53171442589, "loaded_at": "2027-01-02T00:50:45.495236+00:00", "kind": "slo", "confidence": 90, "flags": ["missing_objectives", "outside_active_programs"]},
  {"id": 243516, "college": "College of the Siskiyous", "course_code": "WELD2949", "course_title": "Work Experience", "heading": "Student Learning Outcomes", "lead": null, "outcomes": ["NaN"], "maps_to": null, "shape": "paragraph", "fingerprint": "cdcf461b10bd13a88aeb7f03739144aa", "source_url": "https://api-prod.elumenapp.com/curriculum/api/courses/v2/01df5425-0910-11e8-ba06-2bc44015464e?tenant=siskiyous.elumenapp.com", "source_kind": "course_outline", "source_system": "elumen_public_view", "read_run": 53171442589, "loaded_at": "2027-01-02T00:50:45.807351+00:00", "kind": "slo", "confidence": 30, "flags": ["missing_objectives", "control_number_unknown", "no_code_match"]}
]$j$::jsonb)
), guard as (
  select n.*, n.whole = 3 and n.taken = 0 as ok
  from (select (select count(*) from back b where md5(b.outcomes::text) = b.fingerprint) as whole,
               (select count(*) from back b where exists (select 1 from public.course_outcomes o where o.id = b.id or (o.college, o.course_code, o.source_url, o.kind, o.fingerprint)
                  = (b.college, b.course_code, b.source_url, b.kind, b.fingerprint))) as taken) n
), inserted as (
  insert into public.course_outcomes (id, college, course_code, course_title, heading, lead, outcomes, maps_to, shape, fingerprint, source_url, source_kind, source_system, read_run, loaded_at, kind, confidence, flags) overriding system value
  select b.id, b.college, b.course_code, b.course_title, b.heading, b.lead, b.outcomes, b.maps_to, b.shape, b.fingerprint, b.source_url, b.source_kind, b.source_system, b.read_run, b.loaded_at, b.kind, b.confidence, b.flags from back b, guard g where g.ok returning id
)
select case when g.ok then jsonb_build_object('inserted', (select count(*) from inserted))
            else ('refused by the guard: ' || g.whole || ' of 3 lists are whole, and ' || g.taken || ' of the rows stand already')::int::text::jsonb end as result
from guard g;
