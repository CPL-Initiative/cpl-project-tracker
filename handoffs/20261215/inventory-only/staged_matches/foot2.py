import sys,json,copy
sys.path.insert(0,'/workspace/programs/fixit_round2'); sys.path.insert(0,'/workspace/programs/fixit_next'); sys.path.insert(0,'.')
import foothill as F
from stage_common import *
_IX=None
def ix():
    global _IX
    if _IX is None: _IX=F.index()
    return _IX
def find(title,kind):
    c=[e for e in ix() if e['title'].strip().lower()==title.lower()]
    if kind=='D': return [e for e in c if 'Transfer' not in e['award'] and 'egree' in e['award']][0]
    return None
def parse_degree(title):
    e=find(title,'D')
    rec,text,heading,total=F.parse(e)
    notes=[]
    if title=='Art History':
        lists=[b for b in rec['blocks'] if b['name'].strip() in ('List 1','List 2','List 3')]
        if lists:
            nb=new_block('Support Courses: select one course each from List 1, List 2, and List 3 (12.5-14.5 units)','choose_units',12.5)
            nb['stated']={'min':12.5,'max':14.5}
            for b in lists:
                for c in b['courses']:
                    c=dict(c); c['list']=b['name'].strip(); nb['courses'].append(c)
            i=rec['blocks'].index(lists[0])
            rec['blocks']=[b for b in rec['blocks'] if b not in lists]; rec['blocks'].insert(i,nb)
            notes.append('the three support lists ask for one course each, 12.5-14.5 units in all; the list rows print no units, so they are one choose-units block of 12.5-14.5 with the list name kept on each course')
    if title=='Spanish':
        sup=[b for b in rec['blocks'] if b['name'].startswith('Support')]
        for b in sup:
            b['rule']='choose_units'; b['minimum']=0
            b['name']='Support Courses: for students waived out of SPAN 1, SPAN 2, SPAN 3, select units from the following'
        notes.append('support courses apply only to students waived out of SPAN 1-3, so they add no required units')
    return rec,text,heading,total,e['url'],notes
def parse_cert_art_history():
    rec,text,heading,total,url,notes=parse_degree('Art History')
    rec=copy.deepcopy(rec)
    rec['program']['section_heading']='Certificate of Achievement in Art History'
    rec['program']['degree_total']={'min':None,'max':None}
    rec['program'].pop('degree_total_minimum',None); rec['program']['electives_fill_degree']=False
    notes=notes+['the certificate page says it is awarded on completion of the core and support courses, the same list as the A.A.; general education is not required']
    return rec,text,'Certificate of Achievement in Art History',total,url,notes
