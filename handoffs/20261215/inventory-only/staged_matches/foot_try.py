import sys,json
sys.path.insert(0,'/workspace/programs/fixit_round2'); sys.path.insert(0,'/workspace/programs/fixit_next'); sys.path.insert(0,'.')
import foothill as F
from stage_common import closed
import _program_requirements_score as S
ix=F.index()
print('index',len(ix))
want={'06044':('Art History','D'),'06057':('Spanish','D'),'06086':('Physics','D'),'06097':('History','D'),'06099':('Political Science','D'),'06100':('Sociology','D'),'19484':('Art History','C')}
out={}
for cn,(t,k) in want.items():
    c=[e for e in ix if e['title'].strip().lower()==t.lower()]
    print('==',cn,t,[(e['award'][:40],e['key'][-50:]) for e in c])
    pick=[e for e in c if ('Transfer' not in e['award'] and 'egree' in e['award'])] if k=='D' else [e for e in c if 'ertificate' in e['award']]
    if not pick: print('  no pick'); continue
    e=pick[0]
    rec,text,heading,total=F.parse(e)
    sc=S.score(rec,closed(cn),text,'A.A. Degree' if k=='D' else 'Certificate of Achievement')
    out[cn]=dict(rec=rec,text=text,heading=heading,total=total,url=e['url'],award=e['award'],key=e['key'])
    print('  ',heading,'| total',total,'| arith',sc['arithmetic'].get('status'),sc['arithmetic'].get('computed'),sc['arithmetic'].get('stated'),'| outs',len(rec['program']['outcomes']),'| blocks',[(b['name'][:30],b['rule'],b['minimum'],len(b['courses'])) for b in rec['blocks']])
json.dump(out,open('foot_parsed.json','w'))
