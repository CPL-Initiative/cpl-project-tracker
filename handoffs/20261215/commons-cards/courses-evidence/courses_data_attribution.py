#!/usr/bin/env python3
"""Attribute each of the 29,185 Active-program courses with no SLOs to a hunt-row owner (Sam, COBI, none). Read-only."""
import csv, json, unicodedata, re
from collections import defaultdict
E='/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/'
def norm(s):
    s=unicodedata.normalize('NFKD',str(s or '')).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]','',s)
def own(o):
    o=str(o)
    return 'Sam' if (o.startswith('CPL curator') or o.startswith('The CPL curator')) else 'COBI'
hunts=[r for r in json.load(open('/workspace/lay/repo/kb/status/collect_hunts.json'))['rows'] if str(r.get('kind','')).startswith('outline')]
bc=defaultdict(list)
for h in hunts:
    if h['college']!='Statewide': bc[norm(h['college'])].append(h)
rows=list(csv.DictReader(open(E+'courses_data_colleges.csv')))
att=defaultdict(int); out=[]
for r in rows:
    m=int(r['missing_slo'])
    if not m: continue
    hs=bc.get(norm(r['college']),[])
    if not hs:
        att['no hunt row']+=m; out.append((r['college'],m,'no hunt row')); continue
    bh=sum((h.get('frees') or {}).get('n') or 0 for h in hs if h['kind']=='outline_by_hand')
    sam_college=any(own(h['owner'])=='Sam' and h['kind']!='outline_by_hand' for h in hs)
    if sam_college:
        att['Sam: college-level row owned by the curator']+=m; out.append((r['college'],m,'Sam college'))
    else:
        b=min(bh,m)
        if b: att['Sam: by-hand outlines']+=b
        att['COBI']+=m-b; out.append((r['college'],m,'COBI' + (' + %d by-hand Sam'%b if b else '')))
for k,v in att.items(): print(k,v)
print('sum',sum(att.values()))
json.dump({'attribution':att,'colleges':out},open(E+'courses_data_missing_slo_attribution.json','w'),indent=1,ensure_ascii=False)
