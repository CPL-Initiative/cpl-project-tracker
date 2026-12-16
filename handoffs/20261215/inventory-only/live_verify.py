import json,re,sys,time,subprocess,html
sys.path.insert(0,'/workspace/programs/fixit_round2')
from fetch import allowed,UA
dec=json.load(open('/workspace/programs/inventory_only_setaside_20261215/decide.json'))
todo=[d for d in dec if d['cat'] in('MATCH_NEW','MATCH_COMBINED','LISTED_TWICE','LISTED_TWICE_NOENTRY') and d['entries']]
cache={}
out={}
for d in todo:
    u=d['entries'][0][2].split('#')[0]
    if not u.startswith('http'): continue
    if u not in cache:
        if not allowed(u): cache[u]=('robots',''); 
        else:
            time.sleep(1.3)
            p=subprocess.run(['curl','-sSL','-m','40','-A',UA,'-w','\n%{http_code}',u],capture_output=True,text=True).stdout
            b,code=p.rsplit('\n',1); cache[u]=(code,b)
    code,b=cache[u]
    x=html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',re.sub(r'(?is)<(script|style).*?</\1>','',b))))
    t=re.search(r'<title>([^<]*)',b); 
    core=d['title'].split(':')[0].lower()
    i=x.lower().find(core)
    units=re.findall(r'(?:Total|Required)[^.]{0,40}?(\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)\s*units?',x,re.I)[:2]
    out[d['slug']+'|'+d['cn']]=dict(url=u,status=code,title=(t.group(1).strip()[:90] if t else ''),has_title=i>=0,words=len(x.split()),has_assoc=bool(re.search(r'associate|certificate|degree',x,re.I)),units=units)
json.dump(out,open('/workspace/programs/inventory_only_setaside_20261215/live_verify.json','w'),indent=0)
for k,v in out.items(): print(k,v['status'],v['has_title'],v['words'],v['units'],'|',v['title'][:60])
