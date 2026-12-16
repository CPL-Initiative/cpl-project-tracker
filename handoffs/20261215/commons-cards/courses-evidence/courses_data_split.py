#!/usr/bin/env python3
"""Split of the 29,185 missing-SLO Active-program courses: by hunt-row owner, by source state. Read-only."""
import csv, json, re
from collections import defaultdict, Counter
E='/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/'
rows=list(csv.DictReader(open(E+'courses_data_colleges.csv')))
for r in rows:
    for k in ('courses','slo','obj','missing_slo','missing_obj'): r[k]=int(r[k])
# 1. owner of the hunt rows, per college (a college with several rows: precedence Sam-lightning > COBI)
def owner_class(r):
    if not r['hunt_rows']: return 'no hunt row'
    ow=r['hunt_owners']
    kinds=r['hunt_rows'].split('; ')
    if "curator's lightning round" in ow or ow.startswith('CPL curator'): return 'Sam (lightning round / hunting a source)'
    return 'COBI'
oc=defaultdict(lambda:[0,0,0])
for r in rows:
    if r['missing_slo']==0: continue
    c=owner_class(r); oc[c][0]+=1; oc[c][1]+=r['missing_slo']; oc[c][2]+=r['courses']
print('== missing-SLO courses by hunt-row owner')
for k,v in oc.items(): print(k, 'colleges',v[0],'missing',v[1])
# colleges with Sam-owned rows
for r in rows:
    if owner_class(r).startswith('Sam'): print('   Sam-owned:', r['college'], r['missing_slo'], r['hunt_rows'], '|', r['hunt_owners'], '| parked', r['parked'])
# 2. by source state (group + path)
def src(r):
    g=r['group']; p=r['path']
    if g in ('on_file_gap','on_file_no_link') : 
        return 'A. loaded: college has SLOs on file; these are its remaining courses'
    if g=='on_file': return 'A0. outline prints no SLOs (on file by rule)'
    if g=='source_found': return 'B. source found, not loaded'
    if g in ('elumen_trial','elumen_possible','elumen_palo_verde'): return 'C. eLumen route (delegate ruling)'
    if g=='sam': return 'D. Sam is on these'
    if g=='blocked': return 'E. blocked (sign-in, refused, no answer)'
    if g in ('none_found','no_slos_link'): return 'F. no source found yet'
    return 'other'
sc=defaultdict(lambda:[0,0])
for r in rows:
    if r['missing_slo']==0: continue
    s=src(r); sc[s][0]+=1; sc[s][1]+=r['missing_slo']
print('== missing-SLO courses by source state')
for k in sorted(sc): print(k, 'colleges',sc[k][0],'missing',sc[k][1])
print(sum(v[1] for v in sc.values()))
# cross tab source state x parked
ct=defaultdict(lambda: defaultdict(int))
for r in rows:
    if r['missing_slo']==0: continue
    ct[src(r)][r['parked'] or 'not parked']+=r['missing_slo']
for k in sorted(ct): print(k, dict(ct[k]))
