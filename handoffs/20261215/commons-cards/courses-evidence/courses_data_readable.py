#!/usr/bin/env python3
"""Readable-course measure for the Courses data card. Read-only."""
import csv, json
from collections import defaultdict
E='/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/'
rows=list(csv.DictReader(open(E+'courses_data_colleges.csv')))
for r in rows:
    for k in ('courses','slo','obj','missing_slo','missing_obj'): r[k]=int(r[k])
def bucket(r):
    g=r['group']; p=r['parked'].split(' / ')[0] if r['parked'] else ''
    if g in ('on_file_gap','on_file_no_link','on_file'): return '1 readable: loaded'
    if g=='source_found' or p=='load': return '2 readable: source found, not loaded'
    if g in ('elumen_trial','elumen_possible','elumen_palo_verde'): return '3 eLumen route, delegate reads (sign-in by guest)'
    if p=='export': return '4 needs an export or outside reply'
    if g=='sam': return '5 curator is on these'
    if g=='blocked': return '6 blocked, no ruling yet'
    return '7 no source found'
b=defaultdict(lambda:[0,0,0,0,0])
det=defaultdict(list)
for r in rows:
    k=bucket(r); x=b[k]; x[0]+=1; x[1]+=r['courses']; x[2]+=r['slo']; x[3]+=r['obj']; x[4]+=r['missing_slo']
    det[k].append(r['college'])
tot=[0,0,0]
for k in sorted(b):
    x=b[k]; print(k,'| colleges',x[0],'| active courses',x[1],'| with SLOs',x[2],'| with objectives',x[3],'| missing SLOs',x[4]); print('     ',det[k])
print('totals active',sum(r['courses'] for r in rows),'slo',sum(r['slo'] for r in rows),'obj',sum(r['obj'] for r in rows))
# path_state cross
ps=defaultdict(lambda:[0,0])
for r in rows: ps[r['path']][0]+=r['courses']; ps[r['path']][1]+=r['slo']
print('== path_state: active courses, with SLOs'); [print(' ',k,v) for k,v in ps.items()]
json.dump({'buckets':b,'detail':det,'path_state':ps},open(E+'courses_data_readable.json','w'),indent=1,ensure_ascii=False)
