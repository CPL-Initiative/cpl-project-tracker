#!/usr/bin/env python3
"""Courses data card: the 29,185 Active-program courses with no SLOs, split by hunt row and owner; and the readable-count
measure. Read-only; aggregates only. Inputs (main, Dec 15 2026): kb/status/commons_data.json (cor_needed groups, live),
kb/status/collect_hunts.json, kb/reference/college_collection_paths.json, kb/status/priority_items.json (stuck parked)."""
import json, unicodedata, re, csv
from collections import Counter, defaultdict
R='/workspace/lay/repo/kb/'
E='/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/'
def norm(s):
    s=unicodedata.normalize('NFKD',str(s or '')).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]','',s)
cd=json.load(open(R+'status/commons_data.json'))
col={}   # norm name -> dict
slug2name={}
for g in cd['cor_needed']['groups']:
    for c in g['colleges']:
        col[norm(c['college'])]=dict(college=c['college'],slug=c['slug'],group=g['id'],courses=c['courses'],slo=c['slo'] or 0,obj=c['obj'] or 0)
        slug2name[c['slug']]=norm(c['college'])
hunts=[r for r in json.load(open(R+'status/collect_hunts.json'))['rows'] if str(r.get('kind','')).startswith('outline')]
paths={x['slug']:x for x in json.load(open(R+'reference/college_collection_paths.json'))['records'] if x['data_type']=='course SLOs'}
# status of each college (settled/parked from stuck job; and from rulings)
pi=json.load(open(R+'status/priority_items.json'))
parked={}
for it in pi['items']:
    if it['id']=='stuck':
        for p in it['parked']:
            for n in p.get('names',[]): parked[norm(n)]=(p['k'],p['status'],p['reason'])
rul={}
latest={}
for x in json.load(open(R+'reference/cor_source_rulings.json'))['rulings']:
    latest[norm(x['college'])]=x
rw=json.load(open(R+'reference/rulings_waiting.json'))['rulings']
cor_ruled={}
for e in rw:
    if e.get('job')=='cor': cor_ruled[norm(e.get('college'))]=(e.get('date'),e.get('what'))
for k in col:
    col[k]['parked']=parked.get(k)
    col[k]['ruling']=(latest.get(k) or {}).get('ruling')
    col[k]['cor_ruled']=cor_ruled.get(k)
    col[k]['path']=paths.get(col[k]['slug'],{}).get('path_state')
    col[k]['auto']=paths.get(col[k]['slug'],{}).get('automation_level')
    col[k]['method']=paths.get(col[k]['slug'],{}).get('method')
    col[k]['rows']=[]
statewide=[]
unmatched=[]
for r in hunts:
    k=norm(r.get('college'))
    if r.get('college')=='Statewide': statewide.append(r); continue
    if k not in col:
        # try aliases
        alt={'calbrightcollege':'calbrightcredit'}.get(k)
        if alt and alt in col: k=alt
        else: unmatched.append(r.get('college')); continue
    col[k]['rows'].append(r)
print('unmatched hunt colleges',unmatched, 'statewide rows',len(statewide))
json.dump({'statewide':statewide},open(E+'statewide_outline_rows.json','w'),indent=1,ensure_ascii=False)
rows_out=[]
for k,c in sorted(col.items(), key=lambda kv:-kv[1]['courses']):
    rows_out.append({**{x:c[x] for x in ('college','slug','group','courses','slo','obj','path','auto','method','ruling')},
      'parked':' / '.join(c['parked']) if c['parked'] else '', 'cor_ruled':' / '.join(str(v) for v in c['cor_ruled']) if c['cor_ruled'] else '',
      'missing_slo':c['courses']-c['slo'],'missing_obj':c['courses']-c['obj'],
      'hunt_rows':'; '.join('%s(%s)'%(r['kind'],(r.get('frees') or {}).get('n')) for r in c['rows']),
      'hunt_owners':'; '.join(sorted(set(str(r.get('owner')) for r in c['rows'])))})
with open(E+'courses_data_colleges.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(rows_out[0].keys())); w.writeheader(); w.writerows(rows_out)
# print summary
tot_missing=sum(c['courses']-c['slo'] for c in col.values()); print('missing SLOs',tot_missing,'total active',sum(c['courses'] for c in col.values()))
for k,c in sorted(col.items(), key=lambda kv:(kv[1]['group'],kv[0])):
    if c['courses']-c['slo']>0 or c['rows']:
        print(c['college'][:34],'|',c['group'],'| miss',c['courses']-c['slo'],'| path',c['path'],'| parked',(c['parked'] or ('',''))[0],'| rul',c['ruling'],'| rows', '; '.join('%s(%s)'%(r['kind'],(r.get('frees') or {}).get('n')) for r in c['rows']))
