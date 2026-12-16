import sys,re,html
sys.path.insert(0,'/workspace/programs/fixit_round2'); sys.path.insert(0,'/workspace/programs/fixit_next'); sys.path.insert(0,'.')
import fetch
from stage_common import *
import miracosta as M
def clean(x): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',x))).strip()
URL='https://catalog.miracosta.edu/disciplines/biotechnology/'
def parse():
    s=fetch.get(URL)
    body=s[s.find('<main'):]
    i=body.find("Bachelor of Science Degree</h"); j=body.find('Associate Degrees</h',i)
    seg=body[i:j]
    k=seg.find('Course Requirements')
    seg=re.sub(r'<table class="sc_courselist"[^>]*>','<table class="sc_courselist">',seg)
    blocks,total=M.tables(seg[k:],'Required Courses')
    notes=[]
    for b in blocks:
        if b['name'].startswith('Remaining required'):
            notes.append('block "%s" lists general education and elective units, not courses'%b['name'][:60])
    m=re.search(r'Program Student Learning Outcomes.*?</h\d>(.*?)<h\d',seg,re.S)
    outs=[clean(x).replace('\u200b','') for x in re.findall(r'<li[^>]*>(.*?)</li>',m.group(1),re.S)] if m else []
    text='Bachelor of Science Degree Biomanufacturing\n'+clean(re.sub(r'(?i)</t[dr]>|</p>|</li>',' \n',seg))
    rec={'program':program('Biomanufacturing - Bachelor of Science Degree',total,outs),'blocks':blocks}
    m=re.search(r'General education requirements remaining\s*(\d+)',clean(seg)); m2=re.search(r'Electives\s+(\d+)',clean(seg))
    if m and m2:
        rec['program']['open_elective_units']=int(m.group(1))+int(m2.group(1))
        notes.append('the table ends with "General education requirements remaining %s" and "Electives %s"; recorded as open elective units so the 120-unit total can be checked'%(m.group(1),m2.group(1)))
    return rec,text,'Biomanufacturing - Bachelor of Science Degree',total,notes
