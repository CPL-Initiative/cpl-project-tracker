import sys,json
sys.path.insert(0,'.')
import smc2, smc_try_urls
sys.path.insert(0,'/workspace/programs/fixit_next')
from stage_common import closed
import _program_requirements_score as S
out={}
for cn,u in smc_try_urls.urls.items():
    rec,text,heading,total,notes=smc2.parse(u)
    sc=S.score(rec,closed(cn),text,'A.A. Degree')
    out[cn]=dict(rec=rec,text=text,heading=heading,total=total,notes=notes,url=u)
    print(cn,'arith',sc['arithmetic'].get('status'),sc['arithmetic'].get('computed'),sc['arithmetic'].get('stated'),'| blocks',[(b['name'][:30],b['rule'],b['minimum']) for b in rec['blocks']],'| outs',len(rec['program']['outcomes']))
    for n in notes: print('     note:',n)
json.dump(out,open('smc2_parsed.json','w'))
