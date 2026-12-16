import json,sys
from collections import Counter
d=json.load(open('/workspace/cobix/remint-analysis/by_mid.json'))['rows']
tot=lambda k: sum(r[k] for r in d)
print('mids',len(d),'eligible courses',tot('n'),'desc',tot('desc'),'slo',tot('slo'),'obj',tot('obj'),'all3',tot('all3'),'enough',tot('enough'))
print('cte', Counter(r['cte'] for r in d))
for lo in (2,3,5,8,10,15,20):
    g=[r for r in d if r['colleges']>=lo]; print('>=%d colleges: %d mids, %d courses'%(lo,len(g),sum(r['n'] for r in g)))
g=[r for r in d if r['colleges']>=3]
import statistics
for k in ('desc','slo','obj','all3','enough'):
    sh=[r[k]/r['n'] for r in g]
    qs=statistics.quantiles(sh,n=10)
    print(k,'deciles',[round(q,2) for q in qs], 'share>=.8',sum(s>=.8 for s in sh),'>=.5',sum(s>=.5 for s in sh),'>=.25',sum(s>=.25 for s in sh))
print('enough_districts dist (>=3 col)',sorted(Counter(min(r['enough_districts'],12) for r in g).items()))
print(Counter(r['state'] for r in d))
