import sys,json
sys.path.insert(0,'.')
sys.path.insert(0,'/workspace/programs/fixit_next')
from stage_common import stage, closed
j=json.load(open('smc_parsed.json'))
for cn,v in j.items():
    rec=v['rec']
    cl=closed(cn)
    import _program_requirements_score as S
    sc=S.score(rec,cl,v['text'],'A.A. Degree')
    print(cn,'closed',len(cl),'arith',sc['arithmetic'].get('status'),sc['arithmetic'].get('computed'),sc['arithmetic'].get('stated'),'| cov',sc['coverage'].get('placed'),sc['coverage'].get('listed'),'| invented',sc['invented'].get('count'),sc['invented'].get('pass'))
