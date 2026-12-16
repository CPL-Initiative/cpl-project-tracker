#!/usr/bin/env python3
"""Courses and M-IDs card, 'Every program course under an M-ID' proxy: local COCI courses with no M-ID, C-ID or CCN
(the Courses List 'Needs an M-ID' filter, rebuilt from the same files; the page's own 'kept' notes are not applied,
so this is an upper bound). Read-only. Aggregates only."""
import sys, os, json, importlib.util
from collections import Counter
ROOT='/workspace/lay/repo'; os.chdir(ROOT); sys.path.insert(0,ROOT+'/kb')
spec=importlib.util.spec_from_file_location('mo', ROOT+'/kb/_mid_outcomes_compare.py'); mo=importlib.util.module_from_spec(spec); spec.loader.exec_module(mo)
M=mo.load_js(ROOT+'/unified_courses_members.js'); D=mo.load_js(ROOT+'/coci_lookup_data.js')
names=[c.strip() for c in M['colleges']]; cols=[c.strip() for c in D['colleges']]
byKey=set(); byCn=set()
for mid,lst in M['members'].items():
    for m in lst:
        if m.get('cn'): byKey.add(names[m['c']]+'|'+m['cn']); byCn.add(m['cn'])
rows=D['rows']; n=len(rows); nomid=0; with_cid_ccn=0; cred=Counter(); nocred=Counter()
for r in rows:
    ctrl=str(r[1] or ''); college=cols[r[0]]
    has=(college+'|'+ctrl in byKey) or (ctrl in byCn)
    cid=str(r[8] or ''); ccn=str(r[9] or '')
    if has or cid or ccn: continue
    nomid+=1; cred[r[6]]+=1
print('COCI local courses',n,'with M-ID, C-ID or CCN',n-nomid,'with none',nomid, dict(cred))
json.dump({'coci_local_courses':n,'with_identity':n-nomid,'no_identity_upper_bound':nomid,'by_credit_code':dict(cred),'members_file_generated':M.get('generated_at'),'coci_lookup_built':D.get('_built_at')}, open('/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/no_identity_local_courses.json','w'), indent=1)
