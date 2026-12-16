import json,sys
from collections import Counter, defaultdict
d=json.load(open('/workspace/cobix/remint-analysis/by_mid.json'))['rows']
def tier(r, sd=5, ss=0.5):
    bar = r['enough_districts']>=3 and r['enough']>=0.25*r['n']
    if r['colleges']>=5:
        if r['enough_districts']>=sd and r['enough']>=ss*r['n'] and r['desc']>=0.8*r['n']: return '1 Strong'
        if bar: return '2 Good'
        return '3 Thin'
    if r['colleges']>=3: return '4 Small (3-4 colleges)'
    return '5 Too few (1-2 colleges)'
import itertools
for sd,ss in [(4,.5),(5,.5),(5,.6),(6,.5),(5,.4)]:
    c=Counter(tier(r,sd,ss) for r in d); print(sd,ss,c['1 Strong'],c['2 Good'])
T=defaultdict(lambda: dict(g=0,c=0,cols=set(),cte=0,ge=0,unk=0,all3=0,enough=0,st=Counter(),pinned=0))
for r in d:
    t=tier(r); x=T[t]; x['g']+=1; x['c']+=r['n']; x['cols'].update(r['cols']); x['all3']+=r['all3']; x['enough']+=r['enough']
    x['cte' if r['cte'] is True else 'ge' if r['cte'] is False else 'unk']+=1; x['st'][r['state']]+=1; x['pinned']+=r['pinned']
for t in sorted(T):
    x=T[t]; print(t, 'groups',x['g'],'courses',x['c'],'colleges',len(x['cols']),'CTE',x['cte'],'nonCTE',x['ge'],'noTOP',x['unk'],'outline',x['enough'],'all3',x['all3'],'pinned',x['pinned'],dict(x['st']))
S=[r for r in d if tier(r)=='1 Strong']
S.sort(key=lambda r:(-r['n'], -r['enough']))
print('top20')
for r in S[:20]: print(r['mid'],r['n'],r['colleges'],r['enough_districts'],r['enough'],r['all3'],r['desc'],r['top'],r['cte'],r['state'],r['pinned'])
json.dump([dict((k,v) for k,v in r.items() if k!='cols') | {'tier':tier(r)} for r in d if tier(r)<'4'], open('/workspace/cobix/remint-analysis/tiers_pool.json','w'))
