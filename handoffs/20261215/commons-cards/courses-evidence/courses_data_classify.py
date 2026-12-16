#!/usr/bin/env python3
"""Classify the 29,185 Active-program courses with no SLOs by college. Read-only."""
import csv, json
from collections import defaultdict, Counter
E='/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/'
rows=list(csv.DictReader(open(E+'courses_data_colleges.csv')))
for r in rows:
    for k in ('courses','slo','obj','missing_slo','missing_obj'): r[k]=int(r[k])
# owner-status of each college for its missing-SLO courses
def status(r):
    p=r['parked'].split(' / ')[0] if r['parked'] else ''
    if p=='yours': return 'parked: you are on these with the college'
    if p=='export': return 'parked: export or access request went out; waiting on the college'
    if p=='elumen': return 'parked: covered by the eLumen delegate ruling (COBI reads)'
    if p=='load': return 'parked: read on file, queued on COBI to load'
    if p=='hunt': return 'parked: COBI keeps hunting by ruling'
    return 'not parked'
tot=defaultdict(lambda:[0,0])
for r in rows:
    s=status(r); tot[s][0]+=1; tot[s][1]+=r['missing_slo']
print('== by parked status (all colleges), colleges, missing-SLO courses')
for k,v in sorted(tot.items(), key=lambda kv:-kv[1][1]): print(k, v)
# groups
g=defaultdict(lambda:[0,0])
for r in rows: g[r['group']][0]+=1; g[r['group']][1]+=r['missing_slo']
print('== by COR group')
for k,v in g.items(): print(k,v)
# hunt-row coverage of missing-SLO courses
has=[r for r in rows if r['missing_slo']>0 and r['hunt_rows']]
non=[r for r in rows if r['missing_slo']>0 and not r['hunt_rows']]
print('colleges with missing SLOs', len(has)+len(non))
print('missing at colleges WITH an outline hunt row', len(has), sum(r['missing_slo'] for r in has))
print('missing at colleges with NO outline hunt row', len(non), sum(r['missing_slo'] for r in non))
for r in non: print('   none:', r['college'], r['group'], r['missing_slo'], r['path'])
# by-hand-only
bh=[r for r in has if all(x.startswith('outline_by_hand') for x in r['hunt_rows'].split('; '))]
print('missing at colleges whose only hunt row is by-hand', len(bh), sum(r['missing_slo'] for r in bh), [r['college'] for r in bh])
# objectives
mo=sum(r['missing_obj'] for r in rows); print('courses missing objectives', 88736-47074, mo)
json.dump({'by_parked':tot,'by_group':g},open('/dev/null','w'))
