
import json, os, re, glob, gzip, pickle, collections, sys
R='/workspace/lay/repo/'
roots=[R+'kb/course_outcomes', R+'kb/hand_filed_catalogs', R+'kb/program_requirements_college', R+'kb/college_reads', R+'kb/program_requirements_handover', R+'kb/course_outline_index', '/workspace/commons-bots']
DESC=re.compile(r'desc', re.I)
recs=[]
def norm(s): return re.sub(r'[^A-Z0-9]','',str(s or '').upper())
def walk(o, ctx, path):
    if isinstance(o, dict):
        c2=dict(ctx)
        for k in ('college','college_name','host','tenant','college_from_file'):
            if isinstance(o.get(k),str) and o.get(k): c2['college']=o[k]
        dk=[k for k,v in o.items() if DESC.search(k) and isinstance(v,str) and len(v.strip())>=40 and not k.lower().startswith(('description_source','desc_source'))]
        if dk:
            code=o.get('code') or o.get('course') or o.get('code_printed') or ((str(o.get('subject') or o.get('subj') or '')+' '+str(o.get('number') or o.get('num') or '')).strip())
            ctrl=None
            for k in ('control_number','ctrl','course_control_number','cn','course_id','CourseControlNumber'):
                v=o.get(k)
                if isinstance(v,str) and re.match(r'^CCC\d{6,}$',v.strip()): ctrl=v.strip()
            recs.append(dict(desc=o[dk[0]].strip(), key=dk[0], code=str(code or ''), ncode=norm(code), ctrl=ctrl, college=c2.get('college',''), title=str(o.get('title') or ''), path=path))
        for k,v in o.items():
            if isinstance(v,(dict,list)): walk(v,c2,path)
    elif isinstance(o,list):
        for v in o:
            if isinstance(v,(dict,list)): walk(v,ctx,path)
n=0
for root in roots:
    for dp,dn,fn in os.walk(root):
        dn[:]=[d for d in dn if d not in ('.git','priority-list-drop-work','nc_mirror_review_work','blank_descriptions_2026-12-14','repo')]
        for f in fn:
            p=os.path.join(dp,f)
            try:
                if f.endswith('.json') and os.path.getsize(p)<200e6:
                    o=json.load(open(p,encoding='utf-8')); n+=1
                elif f.endswith('.json.gz'):
                    o=json.load(gzip.open(p,'rt',encoding='utf-8')); n+=1
                else: continue
            except Exception as e: continue
            top={}
            if isinstance(o,dict):
                for k in ('college','host'):
                    if isinstance(o.get(k),str): top['college']=o[k]
            walk(o, top, p)
print('files',n,'desc recs',len(recs))
c=collections.Counter(os.path.relpath(r['path'],'/workspace').split('/')[:4].__str__() for r in recs)
for k,v in c.most_common(60): print(v,k)
pickle.dump(recs,open('/tmp/bd_recs.pkl','wb'))
