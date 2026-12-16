import re,sys,html
sys.path.insert(0,'/workspace/programs/fixit_next'); sys.path.insert(0,'.')
from stage_common import *
from sierra import tables
def clean(x): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',x))).strip()
def sections(dept):
    h=open('/workspace/programs/inventory_only_setaside_20261215/sierra_pages/%s.html'%dept,errors='ignore').read()
    m=re.search(r'<h2[^>]*>\s*Degrees/Certificates\s*</h2>',h)
    seg=h[m.end():]; m2=re.search(r'<h2',seg); seg=seg[:m2.start()] if m2 else seg
    parts=re.split(r'(<h3[^>]*>.*?</h3>)',seg,flags=re.S)
    out=[]; title=None
    for k in range(1,len(parts),2):
        title=clean(parts[k]); body=parts[k+1]
        subs=re.split(r'(<h4[^>]*>.*?</h4>)',body,flags=re.S)
        for q in range(1,len(subs),2):
            out.append(dict(title=title,h4=clean(subs[q]),body=subs[q+1],dept=dept))
    return out
def parse(sec):
    body=sec['body']
    mr=re.search(r'Recommended Electives',body,re.I)
    if mr: body=body[:mr.start()]
    body=re.sub(r'<table class="sc_courselist"[^>]*>','<table class="sc_courselist">',body)
    heading='%s - %s'%(sec['title'],sec['h4'])
    blocks,total=tables(body,'Required Courses')
    text=heading+'\n'+clean(re.sub(r'(?i)</t[dr]>',' \n',body))
    dt=re.search(r'minimum of (\d+) degree-applicable',text)
    outs=[]
    mo=re.search(r'(?:Program|Student) Learning Outcomes(.*)',text,re.S|re.I)
    rec={'program':program(heading,total,outs,degree_total=(int(dt.group(1)),int(dt.group(1))) if dt else None),'blocks':blocks}
    if dt: rec['program']['degree_total_minimum']=True
    return rec,text,heading,total
