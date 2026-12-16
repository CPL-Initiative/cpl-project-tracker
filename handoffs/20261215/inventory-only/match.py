import json,re,csv,glob,os,collections,html
P='/workspace/programs/'; R='/workspace/lay/repo/'; O=P+'inventory_only_setaside_20261215/'
rows=json.load(open(P+'commons_card_cleanup_20261215/inv392.json'))
titles=json.load(open(O+'titles.json'))
# attach coci title/award
meta={}
for f in ['incomplete_why_20261214.csv','fixit_next_20261214.csv','fixit_round2_20261214.csv']:
    for r in csv.DictReader(open(P+f)):
        cn=r.get('control_number') or r.get('cn'); slug=r.get('slug')
        if not slug:
            continue
        meta[(slug,cn)]=dict(title=r['title'],award=r.get('award') or r.get('coci_award') or '',reason=r.get('reason',''),url=r.get('url') or r.get('catalog_url') or r.get('item1_pin_url') or '',status=r.get('status',''),twin=r.get('twin',''))
d=json.load(open(R+'kb/status/commons_data.json'))
slug_of={c['name']:c['slug'] for c in d['colleges']}
for f in ['incomplete_why_20261214.csv']:
    for r in csv.DictReader(open(P+f)):
        slug=slug_of.get(r['college']); meta.setdefault((slug,r['control_number']),dict(title=r['title'],award=r['award'],reason=r.get('reason',''),url='',status='',twin=''))
STOP=set('and of the in for to a an with'.split())
AW=set('associate arts science degree certificate achievement competency completion noncredit aa as aat ast at program programs level transfer major skills proficiency career technical cert'.split())
def toks(s):
    s=html.unescape(s).lower().replace('&',' and ').replace('–',' ').replace('—',' ')
    s=re.sub(r'\(([^)]*)\)',r' \1 ',s)
    s=re.sub(r'[^a-z0-9 ]+',' ',s)
    return [t for t in s.split() if t]
def core(s):
    t=[x for x in toks(s) if x not in STOP and x not in AW]
    t=[{'i':'1','ii':'2','iii':'3','iv':'4','v':'5','theatre':'theater'}.get(x,x) for x in t]
    return t
def aclass(s):
    s=s.lower()
    if 'noncredit' in s or 'competency' in s or 'completion' in s: return 'noncredit'
    if re.search(r'for transfer|a\.?[as]\.?-t|aa-t|as-t|\bast\b|\baat\b|transfer degree',s): return 'adt'
    if 'certificate' in s or 'cert' in s.split() or 'proficiency' in s: return 'cert'
    if re.search(r'degree|a\.a\.|a\.s\.|associate',s): return 'degree'
    return '?'
TEXT={'city_of_san_francisco':['fixit_next/pdf/ccsf.layout.txt'],'ohlone':['fixit_next/pdf/ohlone_ch7.layout.txt'],'east_los_angeles':['fixit_next/pdf/elac.layout.txt'],'los_angeles_trade_technical':['fixit_next/pdf/lattc.layout.txt'],'el_camino':['fixit_next/pdf/elcamino.layout.txt'],'west_los_angeles':['fixit_round2/pdf/wlac.txt'],'santiago_canyon':['fixit_round2/pdf/scc.txt'],'west_valley':['fixit_round2/pdf/wv.txt']}
lines={}
for s,fs in TEXT.items():
    L=[]
    for f in fs:
        for i,l in enumerate(open(P+f,errors='ignore')): 
            l=re.sub(r'\s+',' ',l).strip()
            if 4<len(l)<140: L.append((i+1,l))
    lines[s]=L
out=[]
for r in rows:
    m=meta.get((r['slug'],r['cn']),{})
    r.update(m); t=core(r['title']); r['core']=t; r['ac']=aclass(r['award']+' '+r['title'])
    cands=[]
    S=set(t)
    for e in titles.get(r['slug'],[]):
        ce=core(e['title']); 
        if not ce or not S: continue
        sc=len(S&set(ce))/len(S|set(ce))
        if sc>=0.6 or (len(S)>=2 and S<=set(ce)) or (len(ce)>=2 and set(ce)<=S and len(set(ce))>=len(S)-1):
            cands.append((round(sc,2),aclass(e['award']+' '+e['title']),e['title'][:70],e['award'][:30],e['src'][:30],e['url'][-70:]))
    cands.sort(key=lambda x:-x[0])
    r['cands']=cands[:6]
    hits=[]
    if r['slug'] in lines and t:
        phrase=' '.join(t)
        for ln,l in lines[r['slug']]:
            tl=core(l)
            if tl and (' '.join(tl)==phrase or (len(tl)<=len(t)+3 and phrase in ' '.join(tl))): hits.append((ln,l[:110]))
        # control number search
        cnh=[(ln,l[:110]) for ln,l in lines[r['slug']] if r['cn'] in l and re.search(r'(?<!\d)0?%s(?!\d)'%r['cn'],l)]
        r['cn_hits']=cnh[:3]
    r['text_hits']=hits[:5]
    out.append(r)
json.dump(out,open(O+'match_pass1.json','w'),indent=0)
c=collections.Counter()
for r in out:
    k='cand' if r['cands'] else ''; k+=('+text' if r['text_hits'] else ''); k+=('+cn' if r.get('cn_hits') else '')
    c[(r['slug'],k or 'none')]+=1
agg=collections.Counter()
for (s,k),v in c.items(): agg[k]+=v
print(agg)
for (s,k),v in sorted(c.items()): print(s,k,v)
