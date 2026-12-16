#!/usr/bin/env python3
"""Proxy for 'Every program course under an M-ID': course codes listed in collected program records
(kb/program_requirements_college/*/records/*.json, blocks[].courses) matched to the college's COCI local courses
(coci_lookup_data.js) by college and normalized code, then to identity (M-ID/C-ID/CCN). Aggregates only.
Records are not filtered to Active status (the Active filter lives in the live coci_programs table), so this is a proxy."""
import sys, os, json, glob, importlib.util, re
from collections import Counter, defaultdict
ROOT='/workspace/lay/repo'; os.chdir(ROOT); sys.path.insert(0,ROOT+'/kb')
spec=importlib.util.spec_from_file_location('mo', ROOT+'/kb/_mid_outcomes_compare.py'); mo=importlib.util.module_from_spec(spec); spec.loader.exec_module(mo)
M=mo.load_js(ROOT+'/unified_courses_members.js'); D=mo.load_js(ROOT+'/coci_lookup_data.js')
names=[c.strip() for c in M['colleges']]; cols=[c.strip() for c in D['colleges']]
byKey=set(); byCn=set()
for mid,lst in M['members'].items():
    for m in lst:
        if m.get('cn'): byKey.add(names[m['c']]+'|'+m['cn']); byCn.add(m['cn'])
def nk(s): return re.sub(r'[\s\-]+','',str(s or '')).upper()
idx=defaultdict(list)   # (college, key) -> has identity
for r in D['rows']:
    college=cols[r[0]]; ctrl=str(r[1] or '')
    has=(college+'|'+ctrl in byKey) or (ctrl in byCn) or bool(r[8]) or bool(r[9])
    idx[(college.lower(), nk(str(r[2])+str(r[3])))].append(has)
def norm_college(c): return str(c or '').strip().lower()
seen=set(); tot=Counter(); recs=0
for f in glob.glob('kb/program_requirements_college/*/records/*.json'):
    try: d=json.load(open(f))
    except Exception: continue
    recs+=1
    col=norm_college(d.get('college'))
    for b in (d.get('record') or {}).get('blocks') or []:
        for c in b.get('courses') or []:
            code = c.get('code') if isinstance(c,dict) else c
            k=(col, nk(code))
            if not k[1] or k in seen: continue
            seen.add(k)
    # no per-record status filter
res=Counter()
for k in seen:
    hits=idx.get(k)
    if not hits:
        # try college name variants
        alt=[v for (cc,kk),v in idx.items() if kk==k[1] and (cc.startswith(k[0]) or k[0].startswith(cc))] if False else None
        res['no COCI row matched']+=1
    elif any(hits): res['has identity']+=1
    else: res['COCI row, no identity']+=1
print('records',recs,'distinct college+code',len(seen),dict(res))
out={'records_read':recs,'distinct_college_code':len(seen),**dict(res)}
json.dump(out,open('/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/program_courses_identity_proxy.json','w'),indent=1)
