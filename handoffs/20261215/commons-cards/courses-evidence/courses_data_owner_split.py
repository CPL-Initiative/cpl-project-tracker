#!/usr/bin/env python3
"""Row-level split of the 134 outline hunt rows by owner; missing-SLO courses attributed once per college. Read-only."""
import csv, json, unicodedata, re
from collections import defaultdict, Counter
E='/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/'
R='/workspace/lay/repo/kb/'
def norm(s):
    s=unicodedata.normalize('NFKD',str(s or '')).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]','',s)
hunts=[r for r in json.load(open(R+'status/collect_hunts.json'))['rows'] if str(r.get('kind','')).startswith('outline')]
def own(o):
    o=str(o)
    if o.startswith('CPL curator') or o.startswith("The CPL curator"): return 'Sam (the curator)'
    return 'COBI'
agg=defaultdict(lambda:[0,0])
for h in hunts:
    k=(own(h['owner']),h['kind']); agg[k][0]+=1; agg[k][1]+=(h.get('frees') or {}).get('n') or 0
print('== outline hunt rows by owner and kind (rows, frees)')
for k in sorted(agg): print(k, agg[k])
o2=defaultdict(lambda:[0,0])
for h in hunts:
    k=own(h['owner']); o2[k][0]+=1; o2[k][1]+=(h.get('frees') or {}).get('n') or 0
print(dict(o2), sum(v[1] for v in o2.values()), len(hunts))
# per college attribution of missing-SLO courses
rows=list(csv.DictReader(open(E+'courses_data_colleges.csv')))
for r in rows:
    for k in ('courses','slo','obj','missing_slo','missing_obj'): r[k]=int(r[k])
bycollege=defaultdict(list)
for h in hunts:
    if h.get('college')!='Statewide': bycollege[norm(h['college']) if norm(h['college'])!='calbrightcollege' else 'calbrightcredit'].append(h)
att=defaultdict(int); det=[]
for r in rows:
    m=r['missing_slo']
    if m==0: continue
    hs=bycollege.get(norm(r['college']),[])
    if not hs:
        # retry name without "credit"
        att['no hunt row']+=m; continue
    bh=[h for h in hs if h['kind']=='outline_by_hand']
    sam=[h for h in hs if own(h['owner']).startswith('Sam') and h['kind']!='outline_by_hand']
    cobi=[h for h in hs if own(h['owner'])=='COBI']
    bhn=sum((h.get('frees') or {}).get('n') or 0 for h in bh)
    if sam:
        att['Sam: college row owned by the curator']+=m
        if bhn: att['(inside) by-hand courses']+=min(bhn,m)
    else:
        b=min(bhn,m)
        if b: att['Sam: by-hand outlines at colleges COBI otherwise owns']+=b
        rest=m-b
        if cobi: att['COBI']+=rest
        elif b==0: att['only by-hand? check']+=rest
        else: pass
    det.append((r['college'],m,len(hs),bhn,bool(sam),bool(cobi)))
print('== attribution of missing-SLO courses')
for k,v in att.items(): print(k,v)
print(sum(v for k,v in att.items() if not k.startswith('(')))
# blocked_site rows are COBI-owned in text ('COBI (a public route first...)'); recount owner by who acts
import collections
print([ (h['college'],h['kind'],h['owner']) for h in hunts if h['kind']=='outline_blocked_site'])
json.dump({'attribution':att,'rows_by_owner':{str(k):v for k,v in o2.items()},'rows_by_owner_kind':{str(k):v for k,v in agg.items()}},open(E+'courses_data_owner_split.json','w'),indent=1,ensure_ascii=False)

# check SDCCE name
print([r['college'] for r in rows if 'Continuing' in r['college']])
