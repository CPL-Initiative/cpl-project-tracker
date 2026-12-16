#!/usr/bin/env python3
"""COBIx read-only: per-M-ID sampling of descriptions, SLOs and objectives (Dec 15, 2026). Run from a tracker worktree root."""
import json, os, sys, re, importlib.util
from collections import defaultdict, Counter
ROOT=os.getcwd(); sys.path.insert(0, os.path.join(ROOT,'kb'))
spec=importlib.util.spec_from_file_location('mmr', os.path.join(ROOT,'kb','_mid_mapped_readiness.py')); mmr=importlib.util.module_from_spec(spec); spec.loader.exec_module(mmr)
cmp=mmr._compare_module()
members, at = cmp.load_members(ROOT)
districts,_=cmp.load_districts(ROOT); voice=cmp.voice_of(districts)
rows,_h=cmp.outcome_rows_from_files(ROOT)
courses,_=cmp.build_courses(rows); del rows
elig=mmr.load_eligibility(cmp, ROOT)
top=json.load(open('kb/reference/top_categories.json'))['codes']
def is_cte(code):
    c=top.get(code) or top.get(str(code).replace('.','')) or {}
    if isinstance(c,dict): return c.get('cte') if 'cte' in c else c.get('cte_designated')
    return None
rd=json.load(open('kb/status/mapped_remint_readiness.json'))
state={}
for m in rd['ready_ids']: state[m]='ready'
for h,ids in rd['held_ids'].items():
    for m in ids: state[m]='held:'+h
pinned={m['id'] for m in json.load(open('kb/reference/mapped_mids.json'))['mids']}
LEG=re.compile(r'no public (catalog )?description|legacy', re.I)
out=[]
for mid,rs in members.items():
    if not mmr.is_mid(mid): continue
    e=mmr.eligible_rows(rs, elig, cmp.course_key)
    if not e: continue
    cols=set(); dists=set(); n=len(e); D=S=O=ALL=ENOUGH=0; tops=Counter(); oc=set(); od=set()
    for m in e:
        col=cmp.norm_college(m['college']); cols.add(col); dists.add(voice(m['college']))
        k=cmp.course_key(m['college'], m['code']); c=courses.get(k) if k else None
        d=len((m.get('desc') or '').strip())>=60 and not LEG.search(m.get('desc') or '')
        kinds=c['kinds'] if c and c['lines'] else set()
        s='slo' in kinds; o='objective' in kinds
        en=bool(c) and len(c['lines'])>=cmp.MIN_LINES and len(c['stems'])>=cmp.MIN_LEX
        D+=d; S+=s; O+=o; ALL+=(d and s and o); ENOUGH+=en
        if en: oc.add(col); od.add(voice(m['college']))
        if m.get('top'): tops[str(m['top'])]+=1
    t=tops.most_common(1)[0][0] if tops else ''
    out.append(dict(mid=mid,n=n,cols=sorted(cols),colleges=len(cols),districts=len(dists),desc=D,slo=S,obj=O,all3=ALL,enough=ENOUGH,
        enough_colleges=len(oc),enough_districts=len(od),top=t,cte=is_cte(t),state=state.get(mid,'not_scored' if len(cols)>=5 else 'below_pool'),pinned=mid in pinned,all_members=len(rs)))
json.dump(dict(members_at=at,rows=out),open(sys.argv[1],'w'))
print(len(out), 'mids; members_at', at)
