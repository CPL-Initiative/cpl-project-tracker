import json,gzip,re,sys,os
from collections import Counter
sys.path.insert(0,'kb')
import importlib.util
spec=importlib.util.spec_from_file_location('c','kb/_mid_outcomes_compare.py'); c=importlib.util.module_from_spec(spec); spec.loader.exec_module(c)
m=c.load_js('unified_courses_members.js')['members']
t=json.load(open('/workspace/cobix/remint-analysis/tiers_pool.json'))
cmpd=json.load(gzip.open('kb/status/mid_outcomes_compare_2026-12-12.json.gz','rt'))['mids']
S=[r for r in t if r['tier']=='1 Strong']
def subj(code): x=re.match(r'^[A-Z&/]+', (code or '').upper().replace(' ','')); return x.group(0) if x else ''
pend={'KIN':0,'ART':0,'CHICANO':0}; pendc={'KIN':0,'ART':0,'CHICANO':0}; anyp=set()
for r in S:
    subs=Counter(subj(x.get('n')) for x in m.get(r['mid'],[]))
    for k in pend:
        if subs.get(k): pend[k]+=1; pendc[k]+=subs[k]; anyp.add(r['mid'])
print('strong groups with pending-subject members', pend, 'courses', pendc, 'distinct groups', len(anyp))
print('strong SUBJ4', Counter(r['mid'].split()[0] for r in S).most_common(15))
act=Counter()
for r in S:
    x=cmpd.get(r['mid']) or {}; cls=x.get('cls'); lv=x.get('level')
    if r['state']=='ready' and cls=='Confirmed': a='A confirm+pin (ready, outcomes confirm)'
    elif r['state']=='ready': a='B ready but compare reads Split (%s)'%lv
    elif cls=='Split' and lv in ('strong','partial'): a='C split proposal (%s), held %s'%(lv, r['state'])
    elif cls=='Split': a='D limited split (outcomes only), held %s'%r['state']
    else: a='E held, outcomes confirm (%s)'%r['state']
    act[a]+=1
for k,v in sorted(act.items()): print(v,k)
print('strong pinned',sum(r['pinned'] for r in S),'ready not pinned',sum(1 for r in S if r['state']=='ready' and not r['pinned']))
print('strong courses',sum(r['n'] for r in S),'outline',sum(r['enough'] for r in S),'all3',sum(r['all3'] for r in S),'desc',sum(r['desc'] for r in S),'slo',sum(r['slo'] for r in S),'obj',sum(r['obj'] for r in S))
cte=[r for r in S if r['cte'] is True]; print('strong CTE groups',len(cte),'courses',sum(r['n'] for r in cte))
