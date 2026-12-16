import sys,json,re
sys.path.insert(0,'/workspace/programs/incomplete_why_20261214')
from el_fetch import text
from el_extract import parse
def get():
    b=open('/workspace/programs/fixit_round2/marin_cache/program,a-s-in-nursing-registered-occupational-or-transfer-fall-2026-credit-noncredit.json').read()
    h=json.loads(b).get('html','')
    h=re.sub(r'(?is)<(style|script)[^>]*>.*?</\1>','',h)
    t=text(h)
    k=t.rfind('\nLoading\n'); t=t[k+9:]
    L=[re.sub(r'^(\d+(?:\.\d+)?)(?:\s*-\s*\d+(?:\.\d+)?)?\s+(?:Units?|Credits?|Hours?)\)$',r'\1)',x) for x in t.split('\n')]
    if 'Program Learning Outcomes' in L:
        i=L.index('Program Learning Outcomes')+1; n=1
        while i<len(L) and L[i] not in ('Toggle','Admissions •') and not L[i].startswith('Admissions'):
            if L[i].strip() and not re.match(r'^\d+\.\s',L[i]): L[i]='%d. %s'%(n,L[i].strip()); n+=1
            i+=1
    t='\n'.join(L)
    rec,iss=parse(t,t.split('\n')[0])
    for bl in rec['blocks']:
        if bl['name'].startswith('Choose one') and len(bl['courses'])==2:
            a,c2=bl['courses']
            a['alternatives']=[{'code':c2['code'],'units':c2['units'],'units_max':c2.get('units_max')}]
            bl['courses']=[a]; bl['rule']='choose_courses'; bl['minimum']=1
    return rec,t,iss
