#!/usr/bin/env python3
"""Courses and M-IDs card, SLO and objective measure per card (Courses bot, 2026-12-15). Read-only.
Reuses kb/_mid_outcomes_compare.py (rows from the committed reads, one copy of the load rules) and the
members file. A card has SLOs when at least one member course has a filed slo row; same for objectives."""
import sys, json, importlib.util, os
from collections import Counter
ROOT='/workspace/lay/repo'
sys.path.insert(0, ROOT+'/kb'); os.chdir(ROOT)
spec=importlib.util.spec_from_file_location('mo', ROOT+'/kb/_mid_outcomes_compare.py'); mo=importlib.util.module_from_spec(spec); spec.loader.exec_module(mo)
rows,hosts=mo.outcome_rows_from_files()
kinds={}
for r in rows:
    k=mo.course_key(r.get('college'), r.get('course_code'))
    if not k: continue
    kinds.setdefault(k,set()).add(r.get('kind') or 'slo')
print('outcome rows',len(rows),'courses keyed',len(kinds),'hosts',len(hosts))
print('courses with slo',sum(1 for v in kinds.values() if 'slo' in v),'with objective',sum(1 for v in kinds.values() if 'objective' in v))
members,gen=mo.load_members()
print('members file',gen,'cards',len(members))
a=json.load(open('kb/row_audit/latest.json'))
fl={}
for r in a['rows']: fl.setdefault(r['id'],r.get('fl'))
counted=[i for i in fl if not fl[i]]
def key(m): return mo.course_key(m['college'], m['code'])
res={}
for i in counted:
    ms=members.get(i)
    if ms is None: res[i]=None; continue
    ks=[key(m) for m in ms]
    res[i]={'members':len(ms),'slo':any('slo' in kinds.get(k,()) for k in ks if k),'obj':any('objective' in kinds.get(k,()) for k in ks if k),'mem_slo':sum(1 for k in ks if k and 'slo' in kinds.get(k,())),'mem_obj':sum(1 for k in ks if k and 'objective' in kinds.get(k,()))}
nm=[i for i,v in res.items() if v is None]
have=[v for v in res.values() if v]
print('counted cards',len(counted),'in members file',len(have),'not in members file',len(nm))
print('cards with SLO',sum(v['slo'] for v in have),'with objective',sum(v['obj'] for v in have),'with both',sum(v['slo'] and v['obj'] for v in have),'with either',sum(v['slo'] or v['obj'] for v in have))
print('cards with >=2 members',sum(1 for v in have if v['members']>=2))
out={'generated_by':'courses_mids_card_outcomes.py','members_file_generated':gen,'outcome_rows':len(rows),'counted_cards':len(counted),'cards_in_members_file':len(have),'cards_not_in_members_file':len(nm),
 'cards_with_slo':sum(v['slo'] for v in have),'cards_with_objective':sum(v['obj'] for v in have),'cards_with_both':sum(v['slo'] and v['obj'] for v in have),'cards_with_either':sum(v['slo'] or v['obj'] for v in have),
 'not_in_members_examples':nm[:20]}
json.dump(out,open('/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/outcomes_per_card.json','w'),indent=1)
