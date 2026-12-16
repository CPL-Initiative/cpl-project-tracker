import re,sys,html
sys.path.insert(0,'/workspace/programs/inventory_only_setaside_20261215/staged_matches')
import fetch
sys.path.insert(0,'/workspace/programs/fixit_next')
from stage_common import *
from smccd import text_of
CODERX=re.compile(r'^[A-Z][A-Z&/ ]{1,7} ?\d{2,4}(?:\.\d+)?[A-Z]{0,3}$')
def units_of(s):
    m=re.search(r'(\d+(?:\.\d+)?)(?:\s*(?:-|–|or)\s*(\d+(?:\.\d+)?))?',s or '')
    if not m: return None,None
    return num(m.group(1)), (num(m.group(2)) if m.group(2) else None)
def parse(url):
    s=fetch.get(url)
    i=s.find('id="MainContent"'); j=s.find('</section>',i); body=s[i:j]
    h1=re.search(r'<title>(.*?)</title>',s,re.S); heading=html.unescape(h1.group(1).strip()) if h1 else ''
    blocks=[]; notes=[]
    for tb in re.finditer(r'<table[^>]*smc-table-core-requirements[^>]*>(.*?)</table>',body,re.S):
        t=tb.group(1)
        hd=re.search(r'<thead>.*?<th[^>]*>(.*?)</th>',t,re.S); name=html.unescape(re.sub('<[^>]+>','',hd.group(1))).strip() if hd else 'Requirements'
        rule,mn=rule_of(name)
        if rule=='choose_courses':
            m4=re.search(r'(\d+(?:\.\d+)?)\s*(?:[-–]\s*(\d+(?:\.\d+)?))?\s*units',name,re.I)
            if m4 and not re.search(r'(one|two|three|\d+)\s+courses?',name,re.I): rule,mn='choose_units',num(m4.group(1))
        if rule=='all':
            m=re.match(r'^(?:Required\s+)?Selective Courses?:\s*(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s*units?',name,re.I) or re.search(r'(\d+(?:\.\d+)?)\s*units?\s+(?:selected|from|of)',name,re.I)
            if m and re.search(r'select|from|choose',name,re.I): rule,mn='choose_units',num(m.group(1))
        b=new_block(name,rule,mn)
        if rule=='choose_courses' and re.search(r'\d\s*(?:[-–]\s*\d+)?\s*units',name,re.I):
            m3=re.search(r'(\d+(?:\.\d+)?)\s*(?:[-–]\s*(\d+(?:\.\d+)?))?\s*units',name,re.I)
            if m3: rule,mn='choose_units',num(m3.group(1))
        if rule=='choose_units' and mn is not None:
            m2=re.search(r'(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*units',name)
            b['stated']={'min':mn,'max':num(m2.group(2)) if m2 else mn}
        pend=None; last=None
        for tr in re.finditer(r'<tr([^>]*)>(.*?)</tr>',t.split('</thead>')[-1],re.S):
            attrs,row=tr.group(1),tr.group(2)
            tds=[html.unescape(re.sub('<[^>]+>','',x)).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>',row,re.S)]
            if 'smc-catalog-condition' in attrs:
                cond=' '.join(tds).strip().upper()
                pend=cond; continue
            if len(tds)<2: continue
            code=re.sub(r'\s*\*+\s*$','',tds[0]).strip()
            code=re.sub(r'^([A-Z]+)\.\s',r'\1 ',code).strip()
            if not CODERX.match(code.replace('.','')) and not CODERX.match(code):
                # non-course row such as "Any language other than ENGL or SPAN" or a discipline line
                if tds[0] and tds[0] not in ('Units',):
                    notes.append('%s: non-course row "%s" (%s)'%(name[:40],tds[0][:60],tds[-1][:20]))
                    b.setdefault('_other',[]).append(tds[0])
                pend=None; continue
            u,um=units_of(tds[2] if len(tds)>2 else '')
            c={'code':code,'units':u,'units_max':um,'alternatives':[],'catalog_addition':False}
            if pend=='OR' and last is not None:
                last['alternatives'].append({'code':code,'units':u,'units_max':um}); 
                # keep last
            elif pend=='AND' and last is not None:
                # AND group: represent the pair as one option? record as alternative with a together label is complex; keep as course but note
                b['courses'].append(c); last=c
                notes.append('%s: "%s" is joined by AND to the row before it'%(name[:30],code))
            else:
                b['courses'].append(c); last=c
            pend=None
        b.pop('_other',None)
        if re.match(r'^\s*(Additional\s+)?Recommended',name,re.I): notes.append('block "%s" is recommended only; left out of the requirements'%name[:50]); continue
        blocks.append(b)
    # Movement-based area tables under one "Select N units from the following" line (Canada Kinesiology)
    txt=text_of(body)
    mm=re.search(r'Movement Based Courses:\s*Select\s+(\d+(?:\.\d+)?)\s+units from the following[^\n]*',txt)
    if mm:
        areas=[b for b in blocks if re.match(r'^Area \d',b['name'])]
        if areas:
            nb=new_block(mm.group(0).strip()[:150],'choose_units',num(mm.group(1)))
            for b in areas: nb['courses']+=b['courses']
            first=blocks.index(areas[0]); blocks=[b for b in blocks if b not in areas]; blocks.insert(first,nb)
            notes.append('movement-based courses: %d area tables merged into one "select %s units" block'%(len(areas),mm.group(1)))
    # two alternative core tables ("* For native speakers..." / "* For non-native speakers...")
    star=[b for b in blocks if b['name'].startswith('*')]
    if len(star)>=2:
        for b in star: b['option_group']='core'
        notes.append('%d starred core tables are alternatives (one is completed); marked as one option group'%len(star))
    tot=re.search(r'Total Required (?:Major )?Units:\s*([\d.]+)(?:\s*[-–]\s*([\d.]+))?',body)
    total=(num(tot.group(1)),num(tot.group(2) or tot.group(1))) if tot else None
    outs=[]
    m=re.search(r'(?is)(Program Learning Outcomes|Student Learning Outcomes|Learning Outcomes)</h\d>(.*?)(<h2|$)',body)
    if m: outs=[html.unescape(re.sub('<[^>]+>','',x)).strip() for x in re.findall(r'<li[^>]*>(.*?)</li>',m.group(2),re.S)]
    outs=[o for o in outs if o]
    dt=re.search(r'minimum\s+(\d+)\s+units required for the Associate degree',body)
    rec={'program':program(heading,total,outs,degree_total=(int(dt.group(1)),int(dt.group(1))) if dt else None),'blocks':[b for b in blocks if b['courses']]}
    if dt: rec['program']['degree_total_minimum']=True; rec['program']['electives_fill_degree']=True
    return rec,text_of(body),heading,total,notes
