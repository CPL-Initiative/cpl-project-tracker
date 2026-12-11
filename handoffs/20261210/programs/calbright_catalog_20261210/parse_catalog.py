import re, json, glob, os
D='/workspace/programs/calbright_catalog_20261210'
files=sorted(glob.glob(D+'/pages/p*.txt'))
lines=[]  # (pdf_page, text)
for f in files:
    p=int(os.path.basename(f)[1:4])
    for l in open(f,encoding='utf-8').read().split('\f'):
        for x in l.split('\n'):
            lines.append((p,x.replace('\u200b','').rstrip()))
def clean(s): return re.sub(r'\s+',' ',s).strip()
def is_footer(s): return 'Calbright College Academic Catalog' in s and 'calbright.edu' in s

# program sections between PROGRAMS OFFERED and COUNSELING
start=next(i for i,(p,s) in enumerate(lines) if clean(s)=='PROGRAMS OFFERED')
end=next(i for i,(p,s) in enumerate(lines) if i>start and clean(s)=='COUNSELING AND CAREER SERVICES')
seg=lines[start+1:end]
heads=[]
for i,(p,s) in enumerate(seg):
    c=clean(s)
    nxt=[clean(x[1]) for x in seg[i+1:i+4] if clean(x[1])]
    if re.match(r'^.+ Program$',c) and nxt and re.match(r'^\(\d+ clock hours\)$',nxt[0]):
        heads.append(i)
    elif c=='Career Readiness':
        heads.append(i)
progs=[]
CODE=re.compile(r'^\s*([A-Z]{2,4}\d{3})\s{2,}(.*)$')
for hi,h in enumerate(heads):
    nxt=heads[hi+1] if hi+1<len(heads) else len(seg)
    body=seg[h:nxt]
    title=clean(body[0][1]); page=body[0][0]
    hours=None
    if hi+0 and False: pass
    nb=[clean(x[1]) for x in body[1:4] if clean(x[1])]
    m=re.match(r'^\((\d+) clock hours\)$',nb[0]) if nb else None
    if m: hours=int(m.group(1))
    # outcomes
    outs=[]; ino=False; cur=None; lead=None
    courses=[]; inC=False; cc=None
    desc=[]; indesc=False
    entry=None; prereq=[]
    i=1
    mode=None
    while i<len(body):
        p,s=body[i]; c=clean(s)
        if is_footer(s) or not c:
            i+=1; continue
        if c=='Program-Level Student Learning Outcomes' or c=='Learning Outcomes':
            mode='out'; i+=1; continue
        if c.startswith('Core Course') or c.startswith('Core Courses'):
            mode='courses'; i+=1; continue
        if c.startswith('Entry into this program requires'):
            mode='entry'; i+=1; continue
        if mode=='out':
            if c.startswith('Upon successful mastery'):
                lead=c; i+=1; continue
            if s.strip().startswith('●'):
                outs.append({'text':clean(s.strip()[1:]),'page':p}); i+=1; continue
            if outs:
                outs[-1]['text']+=' '+c
            i+=1; continue
        if mode=='entry':
            prereq.append(c); i+=1; continue
        if mode=='courses':
            mm=CODE.match(s.replace('\u200b',''))
            if mm:
                cc={'code':mm.group(1),'text':clean(mm.group(2)),'page':p,'desc':[]}; courses.append(cc)
            elif cc is not None:
                if c.startswith('*Please note'):
                    mode='note'
                else:
                    cc['text_more']=cc.get('text_more',[])+[c]
            i+=1; continue
        else:
            desc.append(c)
        i+=1
    # split course title/hours and description
    for cc in courses:
        allt=[cc['text']]+cc.get('text_more',[])
        joined=' '.join(allt)
        hm=re.search(r'\((\d+)\s*clock hours\)',joined,re.I)
        cc['clock_hours']=int(hm.group(1)) if hm else None
        # title = text before hours parenthesis
        before=joined[:hm.start()] if hm else joined
        after=joined[hm.end():] if hm else ''
        cc['title']=clean(before); cc['description']=clean(after)
        cc.pop('text_more',None); cc.pop('text')
    progs.append({'title_printed':title,'pdf_page':page,'printed_page':page-1,'clock_hours':hours,
                  'outcomes_lead':lead,'outcomes':outs,'courses':courses,'entry_requirements':prereq,
                  'description':' '.join(desc)})
json.dump(progs,open(D+'/parsed.json','w'),indent=1,ensure_ascii=False)
for p in progs:
    print(p['title_printed'],'| pdf',p['pdf_page'],'| hrs',p['clock_hours'],'| outcomes',len(p['outcomes']),'| courses',[(c['code'],c['clock_hours']) for c in p['courses']], '| lead',p['outcomes_lead'], '| entry', len(p['entry_requirements']))
