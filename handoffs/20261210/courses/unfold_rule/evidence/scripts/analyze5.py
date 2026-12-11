import json,csv,collections
rank=list(csv.DictReader(open('/workspace/cobix/cte-remint/mapped_remint_rank_20261202_pool.csv')))
rb={r['mid']:r for r in rank}
def rn(r): return int(r['rank'].replace('pool ',''))
top=set(r['mid'] for r in rank if rn(r)<=500)
D=json.load(open('courses_with_mid.json'))
CIT={'SOC':'SOCI','CS':'COMP','MTRK':'DIES','ACCT':'ACCT','UAS':'UASY','VNRS':'VNRS','LIBT':'LIBT','EOPS':'EOPS','MUSC':'MUSC'}
cit=[d for d in D if d['slug']=='citrus' and d['code'] in CIT and d['prefix']!=CIT[d['code']] and d['mid'] in top]
print('CITRUS in top500')
for d in cit: print(' ',d['mid'],rb[d['mid']]['rank'],rb[d['mid']]['title'][:40],'|',d['code'],d['number'],'->',CIT[d['code']],'| members',d['members'],'| status',rb[d['mid']]['status'])
W=list(csv.DictReader(open('kb/subject_title_hunt/20261207_common_picks_sam_rulings_wexp.csv')))
nc={(r['college'],r['local_subject_code']):r['common_code'] for r in W if 'cleanup B' in r['basis']}
print('WEXP B in top500')
for d in D:
    k=(d['college'],d['code'])
    if k in nc and d['prefix']!=nc[k] and d['mid'] in top: print(' ',d['mid'],rb[d['mid']]['rank'],rb[d['mid']]['title'][:40],'|',d['college'],d['code'],d['number'],'->',nc[k],'| members',d['members'],rb[d['mid']]['status'])
# WEXP M1001 mega
print('WEXP M1001',rb['WEXP M1001']['rank'],rb['WEXP M1001']['status'],rb['WEXP M1001']['members'])
# status breakdown of the 12 + G2b + G2 in top500
from collections import Counter
g2=[d for d in D if d['common'] and d['was'] and d['was']!=d['common'] and d['prefix']==d['was'] and d['mid'] in top]
print('G2 in top500 mids',len(set(d['mid'] for d in g2)),'courses',len(g2))
for d in g2: print('  ',d['mid'],rb[d['mid']]['rank'],rb[d['mid']]['title'][:36],'|',d['college'],d['code'],'was',d['was'],'->',d['common'],d['dec_at'],'members',d['members'],rb[d['mid']]['status'])
print(Counter(rb[m]['status'] for m in set(d['mid'] for d in g2)))
