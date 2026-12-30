"""For each program of a college with a state course list: the college's records that print the most of its courses.
usage: near.py SLUG [CN...]"""
import csv, gzip, io, json, os, re, sys, glob
R='/tmp/claude-0/s/191517059510/scratchpad/elumen2/'
sys.path.insert(0, R+'kb')
import _program_requirements_reconcile as REC
slug=sys.argv[1]; want=set(sys.argv[2:])
T={t['cn']:t for t in json.load(open('/tmp/claude-0/s/191517059510/scratchpad/missing23/work/table.json')) if t['slug']==slug}
def norm(c): return re.sub(r'[^A-Z0-9]','',c.upper())
def norm0(c):
    m=re.match(r'([A-Z]+)0*(\d.*)$',norm(c)); return m.group(1)+m.group(2) if m else norm(c)
recs={}
for f in glob.glob(R+'kb/program_requirements_college/%s/records/*.json'%slug):
    d=json.load(open(f)); r=d.get('record')
    if not r: continue
    cs=set()
    for b in r['blocks']:
        for c in b['courses']:
            cs.add(norm0(c['code']))
            for a in c.get('alternatives') or []: cs.add(norm0(a['code']))
    recs[d['control_number']]=(d['title'],d['award'] or '',cs)
for cn,t in T.items():
    if want and cn not in want: continue
    codes=[(norm0(c[0]),c[1],c[2]) for c in t['courses']]
    if not codes: print(cn,t['title'],'| no state list'); continue
    S={c[0] for c in codes}
    rank=sorted(((len(S&v[2]),k,v[0],v[1][:28],sorted(S&v[2])) for k,v in recs.items()),key=lambda x:(-x[0],x[1]))[:4]
    print(cn,t['title'],'|',(t['award'] or '')[:30],'| n',len(S),'active',sum(1 for c in codes if c[1]=='Active'))
    for r in rank:
        if r[0]: print('      ',r[0],r[1],r[2],'|',r[3],'|',r[4] if len(r[4])<12 else len(r[4]))
