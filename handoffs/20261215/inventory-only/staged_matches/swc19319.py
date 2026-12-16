import sys,re,html
sys.path.insert(0,'/workspace/programs/fixit_round2'); sys.path.insert(0,'/workspace/programs/fixit_next'); sys.path.insert(0,'.')
import fetch
from stage_common import *
def clean(x): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',x))).strip()
URL='https://catalog.swccd.edu/associate-degree-certificate-programs/liberal-arts-areas-emphasis/liberal-arts-emphasis-social-behavioral-sciences-aa/'
CODE=re.compile(r'^([A-Z]{2,5}(?:/[A-Z]{2,5})?)\s+([A-Z]?\d{1,4}[A-Z]{0,3})\b')
def parse():
    s=fetch.get(URL)
    body=s[s.find('<main'):]
    tbs=re.findall(r'<table class="sc_courselist[^"]*">(.*?)</table>',body,re.S)
    tb=tbs[-1]
    blk=new_block('Social & Behavioral Science Emphasis: select a minimum of 18 units of the following courses','choose_units',18)
    notes=[]; started=False
    for tr in re.finditer(r'<tr class="([^"]*)"[^>]*>(.*?)</tr>',tb,re.S):
        cls,row=tr.group(1),tr.group(2); txt=clean(row)
        if 'Select a minimum of 18 units' in txt: started=True; continue
        if not started or 'listsum' in cls: continue
        codes=re.findall(r'class="bubblelink code"[^>]*>([^<]+)</a>',row)
        codes=[clean(c).replace('\xa0',' ') for c in codes]
        if not codes:
            m=CODE.match(txt)
            if m: codes=[m.group(1)+' '+m.group(2)]
            else: continue
        hrs=re.search(r'<td class="hourscol">(.*?)</td>',row,re.S); hrs=clean(hrs.group(1)) if hrs else ''
        mm=re.search(r'(\d+(?:\.\d+)?)',hrs)
        if 'orclass' in cls and blk['courses']:
            blk['courses'][-1]['alternatives'].append(codes[0]); continue
        blk['courses'].append({'code':codes[0],'units':num(mm.group(1)) if mm else None,'units_max':None,'alternatives':codes[1:],'catalog_addition':False})
    text=clean(re.sub(r'(?i)</t[dr]>|</p>|</li>',' \n',body))
    outs=[]
    rec={'program':program('Liberal Arts: Emphasis in Social and Behavioral Sciences',(18,18),outs ),'blocks':[blk]}
    notes.append('the emphasis list prints no units per course; the block asks for a minimum of 18 units')
    notes.append('the page also prints Option 1 (local GE, 21 units plus 3) and Option 2 (Cal-GETC, 34 units); these are general education options, not major courses')
    return rec,text,'Liberal Arts: Emphasis in Social and Behavioral Sciences',(18,18),notes
