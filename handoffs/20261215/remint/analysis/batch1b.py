import json,gzip,re,sys
from collections import Counter
sys.path.insert(0,'kb')
import importlib.util
spec=importlib.util.spec_from_file_location('c','kb/_mid_outcomes_compare.py'); c=importlib.util.module_from_spec(spec); spec.loader.exec_module(c)
m=c.load_js('unified_courses_members.js')['members']
t=json.load(open('/workspace/cobix/remint-analysis/tiers_pool.json'))
cmpd=json.load(gzip.open('kb/status/mid_outcomes_compare_2026-12-12.json.gz','rt'))['mids']
def subj(code): x=re.match(r'^[A-Z&/]+',(code or '').upper().replace(' ','')); return x.group(0) if x else ''
S=[r for r in t if r['tier']=='1 Strong']
off=[r for r in S if r['mid'].startswith('DANC ') or r['top'] in ('1001.00','1008.00')]
pend=[r for r in S if r not in off and any(subj(x.get('n')) in ('KIN','ART','CHICANO') for x in m.get(r['mid'],[]))]
B=[r for r in S if r not in off and r not in pend]
cols=set()
d=json.load(open('/workspace/cobix/remint-analysis/by_mid.json'))['rows']; cm={r['mid']:r['cols'] for r in d}
for r in B: cols.update(cm[r['mid']])
print('off',len(off),sum(r['n'] for r in off),'pend',len(pend),sum(r['n'] for r in pend))
print('batch1 groups',len(B),'courses',sum(r['n'] for r in B),'colleges',len(cols),'CTE',sum(r['cte'] is True for r in B),'nonCTE',sum(r['cte'] is False for r in B),'noTOP',sum(r['cte'] is None for r in B))
act=Counter()
for r in B:
    x=cmpd.get(r['mid']) or {}; cls=x.get('cls'); lv=x.get('level')
    if r['state']=='ready' and cls=='Confirmed': a='A confirm'
    elif r['state']=='ready': a='B ready, split-read'
    elif cls=='Split' and lv in ('strong','partial'): a='C split proposal'
    elif cls=='Split': a='D limited split'
    else: a='E held confirm'
    act[a]+=1
print(sorted(act.items()), 'pinned', sum(r['pinned'] for r in B))
B.sort(key=lambda r:(-r['n'],-r['enough']))
rows=[]
for r in B[:20]:
    x=cmpd.get(r['mid']) or {}
    rows.append([r['mid'], x.get('title',''), r['n'], r['colleges'], r['enough_districts'], round(100*r['enough']/r['n']), round(100*r['all3']/r['n']), r['top'], 'CTE' if r['cte'] else ('non-CTE' if r['cte'] is False else 'TOP n/a'), r['state'], (x.get('cls') or '')+' '+(x.get('level') or ''), 'yes' if r['pinned'] else 'no'])
for z in rows: print(' | '.join(map(str,z)))
json.dump(dict(batch1=[r['mid'] for r in B], off=[r['mid'] for r in off], pend=[r['mid'] for r in pend], top20=rows), open('/workspace/cobix/remint-analysis/batch1.json','w'), indent=1)
