import json,os,re,sys,csv,gzip,datetime
sys.path.insert(0,'/workspace/programs/tracker-main/kb')
import _program_requirements_score as S
import _program_confidence_bar as B
OUT='/workspace/programs/inventory_only_setaside_20261215/staged_matches/'
_CF=None
def closed(cn):
    global _CF
    if _CF is None:
        _CF={}
        for x in csv.DictReader(gzip.open('/workspace/programs/tracker-main/kb/reference/coci_program_course_file.csv.gz','rt',encoding='utf-8-sig',errors='replace')):
            if x['ProgramStatus']=='Active' and x['CourseStatus']=='Active':
                _CF.setdefault(x['ProgramControlNumber'],{})[x['CrsId']]={'code':x['CrsId'],'units':None}
    return list(_CF.get(cn,{}).values())
def num(x):
    f=float(x); return int(f) if f==int(f) else f
def new_block(name,rule='all',minimum=None):
    return {'name':name,'rule':rule,'minimum':minimum,'option_group':None,'stated':{'min':minimum,'max':minimum} if minimum is not None else {'min':None,'max':None},'courses':[]}
def rule_of(h):
    low=h.lower()
    m=re.search(r'(?:minimum of|at least|select|choose|complete)\s+(\d+(?:\.\d+)?)\s*(?:-\s*\d+(?:\.\d+)?\s*)?units?',low)
    if m: return 'choose_units',num(m.group(1))
    words={'one':1,'two':2,'three':3,'four':4,'five':5,'six':6}
    m=re.search(r'(?:select|choose|complete)\s+(?:a minimum of\s+|at least\s+)?(one|two|three|four|five|six|\d+)\s+(?:of the following\s+)?courses?',low)
    if m: return 'choose_courses',words.get(m.group(1)) or int(m.group(1))
    if re.search(r'\bselect\b|\bchoose\b|\belective',low): return 'choose_courses',1
    return 'all',None
def program(heading,total,outs,careers=None,measure='units',ge=None,degree_total=None):
    return {'section_heading':heading,'measure':measure,'total_units':{'min':total[0],'max':total[1]} if total else {'min':None,'max':None},'open_elective_units':None,'degree_elective_units':{'min':None,'max':None},'ge_pattern':ge,'degree_total':{'min':degree_total[0],'max':degree_total[1]} if degree_total else {'min':None,'max':None},'ge_units':{'min':None,'max':None},'electives_fill_degree':False,'outcomes':outs or [],'careers':careers or []}
def stage(college,slug,cn,title,award,url,rec,text,match_conf,why,model_note,year='2026-2027',extra_flags=()):
    cl=closed(cn)
    rec.setdefault('course_outcomes',[]); rec.setdefault('missing_explained',[]); rec.setdefault('notes',[])
    sc=S.score(rec,cl,text,award)
    shape='degree' if re.search(r'degree|a\.a|a\.s',award or '',re.I) else 'certificate'
    filed={'college':college,'control_number':cn,'shape':shape,'title':title,'award':award,'source_url':url,'record_shape':6,'model':model_note,'error':None,'score':sc,'record':rec,'extracted_run':None,'catalog_year':year}
    try:
        a=B.assess(filed,{'method':'web_page','source':{'url':url,'title':rec['program']['section_heading']}},method='web_page')
        bar=a[B.BAR]['value'] if a.get(B.BAR) else 0
        flags=[x.get('code') if isinstance(x,dict) else x for x in a.get(B.FLAGS,[])]
    except Exception as e:
        bar=0; flags=['bar_error:'+str(e)[:60]]
    flags+=list(extra_flags)
    ar=sc['arithmetic'].get('status'); cv=sc['coverage']
    # my confidence: start from the match confidence, cap by checks
    conf=match_conf
    if not cl: conf=min(conf,85)          # no state list: coverage cannot be checked
    if ar not in ('equal','unstated'): conf=min(conf,60)
    if cl and not cv.get('pass'): conf=min(conf,50)
    if not cl and match_conf>=90 and ar in ('equal','unstated'): conf=min(match_conf,85)
    if cl and not sc['invented'].get('pass',True): conf=min(conf,50)
    if not any(b['courses'] for b in rec['blocks']): conf=min(conf,30)
    filed['staging']={'confidence':conf,'machine_bar':bar,'match_confidence':match_conf,'match_why':why,'source_url':url,'retrieved':datetime.datetime.now().strftime('%Y-%m-%d %H:%M PT'),'flags':flags,'closed_list':'from kb/reference/coci_program_course_file.csv.gz (codes only)' if cl else 'none: the state Program Course File lists no course for this program','for':'Sky: load as a hand-filed read; not loaded, not on any branch'}
    os.makedirs(OUT+slug+'/records',exist_ok=True)
    json.dump(filed,open(OUT+slug+'/records/%s.json'%cn,'w'),indent=1)
    return dict(cn=cn,conf=conf,bar=bar,arith=ar,computed=sc['arithmetic'].get('computed'),stated=sc['arithmetic'].get('stated'),cov=(cv.get('placed'),cv.get('listed'),cv.get('pass')),plo=len(rec['program']['outcomes']),courses=sum(len(b['courses']) for b in rec['blocks']),url=url,flags=flags)
def norm(t): 
    t=(t or '').lower().replace('&',' and ')
    t=re.sub(r'\b2\.0\b',' ',t).replace('theatre','theater')
    t=re.sub(r'\b(certificate of (achievement|specialization|completion|competency|proficiency|accomplishment)|associate (in|of) (arts|science)( degree)?( for transfer)?|a\.?a\.?-?t?|a\.?s\.?-?t?|degree|certificate|program|for transfer|emphasis|option|in)\b',' ',t)
    return re.sub(r'[^a-z0-9]+',' ',t).strip()
def tier(a):
    a=(a or '').lower()
    if re.search(r'-\s*t\b|for transfer|\bt degree|\badt\b',a): return 'T'
    if 'bachelor' in a: return 'B'
    if 'degree' in a or re.match(r'^(aa|as|a\.a|a\.s)\b',a): return 'D'
    if 'noncredit' in a or 'completion' in a or 'competency' in a: return 'N'
    if 'specialization' in a or 'skills' in a or 'proficiency' in a or 'accomplishment' in a: return 'L'
    return 'C'

