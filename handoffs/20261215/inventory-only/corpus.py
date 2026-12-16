import json,glob,os,re,csv,collections,html
P='/workspace/programs/'; R='/workspace/lay/repo/'
d=json.load(open(R+'kb/status/commons_data.json'))
slug_of={c['name']:c['slug'] for c in d['colleges']}
def jl(f):
    try: return json.load(open(f))
    except Exception: return None
titles=collections.defaultdict(list)   # slug -> [dict(title,award,url,src)]
def add(slug,title,award,url,src):
    if title: titles[slug].append(dict(title=html.unescape(str(title)),award=html.unescape(str(award or '')),url=url or '',src=src))
# indexes
for slug,f in [('mt_san_antonio','fixit_round2/mtsac_ix.json'),('pasadena_city','fixit_next/pcc_ix.json'),('southwestern','fixit_next/swc_ix.json'),('ca_ada','fixit_next/canadacollege_ix.json'),('skyline','fixit_next/skylinecollege_ix.json'),('college_of_marin','fixit_round2/marin_ix.json'),('college_of_san_mateo','fixit_round2/csm_ix.json'),('foothill','fixit_round2/foot_ix.json'),('mira_costa','fixit_round2/mira_ix.json'),('miracosta','fixit_round2/mira_ix.json')]:
    x=jl(P+f)
    if isinstance(x,list):
        for e in x: add(slug,e.get('full_title') if slug in('mt_san_antonio',) and False else e.get('title'),e.get('award'),e.get('url'),'index:'+f)
        if slug=='pasadena_city':
            for e in x: add(slug,e.get('full_title'),e.get('award'),e.get('url'),'index:full')
        if slug=='mt_san_antonio':
            pass
x=jl(P+'fixit_round2/grossmont_ix.json')
for e in x or []:
    if '/grossmont/' in e['url']: add('grossmont',e.get('title'),e.get('award'),e['url'],'index:grossmont_ix')
# Crafton
cp=jl(P+'fixit_round2/crafton_progs.json') or {}
for k,v in cp.items(): add('crafton_hills',(v.get('title') if isinstance(v,dict) else str(v)),'',k,'index:crafton_progs')
# hancock
for e in jl(P+'incomplete_why_20261214/hancock_entries.json') or []: add('allan_hancock',e.get('text'),'','', 'index:hancock_entries')
# repo records on main + staged records
for slug in {c['slug'] for c in d['colleges']}:
    for f in glob.glob(R+'kb/program_requirements_college/%s/records/*.json'%slug):
        r=jl(f); 
        if r: add(slug,r.get('title'),r.get('award'),r.get('source_url'),'main_record:'+os.path.basename(f)[:-5])
    for f in glob.glob(P+'incomplete_why_20261214/staged/%s/records/*.json'%slug)+glob.glob(P+'*/staged*/%s/records/*.json'%slug):
        r=jl(f)
        if r: add(slug,r.get('title'),r.get('award'),r.get('source_url'),'staged:'+os.path.basename(f)[:-5])
    c=jl(R+'kb/program_requirements_college/%s/capture.json'%slug) or {}

# Sierra department pages (cached live pages)
import html as _h
for f in glob.glob(P+'fixit_next/cache/*'):
    t=open(f,errors='ignore').read()
    m=re.search(r'<title>([^<]{0,160})',t,re.S)
    if not m or 'Sierra College Catalog' not in m.group(1): continue
    i=t.find('divsub-larger">Degrees/Certificates'); j=t.find('>Courses<',i)
    seg=t[i:j if j>i else i+200000]
    cur=None
    for tag,body in re.findall(r'<(h[34])[^>]*>(.*?)</\1>',seg,re.S):
        tx=_h.unescape(re.sub(r'<[^>]+>','',body)).strip()
        if tag=='h3': cur=tx
        elif cur:
            add('sierra',cur,tx,'https://catalog.sierracollege.edu/'+re.sub(r'[^a-z]+','-',m.group(1).split('|')[0].strip().lower()).strip('-')+'/','index:sierra_dept:'+m.group(1).split('|')[0].strip())

json.dump(titles,open(P+'inventory_only_setaside_20261215/titles.json','w'))
print({k:len(v) for k,v in titles.items() if k in ('sierra','skyline','ca_ada','allan_hancock','crafton_hills','city_of_san_francisco','ohlone','el_camino','mt_san_antonio')})
