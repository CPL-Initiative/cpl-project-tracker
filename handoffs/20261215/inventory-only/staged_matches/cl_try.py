import sys,json
sys.path.insert(0,'/workspace/programs/fixit_round2'); sys.path.insert(0,'/workspace/programs/fixit_next'); sys.path.insert(0,'.')
import courseleaf as C
from stage_common import closed
import _program_requirements_score as S
import csv
out={}
for r in csv.DictReader(open('../inventory_only_matches_to_stage_20261215.csv')):
    if r['college'].split()[0] not in ('Pasadena','Southwestern'): continue
    cn=r['COCI control number']; u=r['catalog URL checked']
    try:
        rec,text,heading,total=C.parse(u,r['award'])
    except Exception as e:
        print(cn,'ERR',e); continue
    sc=S.score(rec,closed(cn),text,r['award'])
    out[cn]=dict(rec=rec,text=text,heading=heading,total=total,url=u)
    print(cn,heading[:60],'| total',total,'| arith',sc['arithmetic'].get('status'),sc['arithmetic'].get('computed'),sc['arithmetic'].get('stated'),'| outs',len(rec['program']['outcomes']),'| blocks',[(b['name'][:30],b['rule'],b['minimum'],len(b['courses'])) for b in rec['blocks']])
json.dump(out,open('cl_parsed.json','w'))
