import os,hashlib,time,subprocess,re,urllib.parse
UA='Mozilla/5.0 (COBI Programs research; plain request)'
D='/workspace/programs/inventory_only_setaside_20261215/staged_matches/pages_cache/'
os.makedirs(D,exist_ok=True)
_rules={}
def _load(base):
    out=subprocess.run(['curl','-sSL','-m','20','-A',UA,base+'/robots.txt'],capture_output=True,text=True).stdout
    if '<html' in out.lower(): out=''
    rules=[]; active=False; seen_ua=False
    for line in out.splitlines():
        line=line.split('#')[0].strip()
        if not line or ':' not in line: continue
        k,v=[x.strip() for x in line.split(':',1)]; k=k.lower()
        if k=='user-agent':
            if seen_ua and rules_started: active=False
            active = active or v=='*'; seen_ua=True; rules_started=False
        elif k in('allow','disallow') and active:
            rules_started=True
            if v: rules.append((k,v))
        else:
            rules_started=locals().get('rules_started',False)
    return rules
def _match(pat,path):
    rx='^'+re.escape(pat).replace(r'\*','.*')
    if rx.endswith(r'\$'): rx=rx[:-2]+'$'
    return re.match(rx,path) is not None
def allowed(url):
    p=urllib.parse.urlparse(url); base=p.scheme+'://'+p.netloc
    if base not in _rules:
        rules_started=False
        try: _rules[base]=_load(base)
        except Exception: _rules[base]=[]
    path=p.path+('?'+p.query if p.query else '')
    best=None
    for k,v in _rules[base]:
        if _match(v,path) and (best is None or len(v)>len(best[1]) or (len(v)==len(best[1]) and k=='allow')): best=(k,v)
    return best is None or best[0]=='allow'
def get(url,binary=False,delay=0.4):
    f=D+hashlib.md5(url.encode()).hexdigest()
    if os.path.exists(f): return open(f,'rb').read() if binary else open(f,encoding='utf-8',errors='replace').read()
    if not allowed(url): raise PermissionError('robots.txt disallows '+url)
    time.sleep(delay)
    r=subprocess.run(['curl','-sSL','-m','60','-A',UA,'-o',f,'-w','%{http_code}',url],capture_output=True,text=True)
    code=r.stdout.strip()
    if code!='200':
        if os.path.exists(f): os.remove(f)
        raise IOError('HTTP %s %s'%(code,url))
    return open(f,'rb').read() if binary else open(f,encoding='utf-8',errors='replace').read()
