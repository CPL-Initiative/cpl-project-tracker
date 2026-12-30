"""The curriQunet answers a reader's log prints whole, put together again."""
import json,re,sys,os,html
sys.path.insert(0,'/tmp/claude-0/s/191517059510/scratchpad/elumen2/kb')
W='/tmp/claude-0/s/191517059510/scratchpad/missing23/'
def answer(d):
    """The JSON a page's lines print, whether whole on one line or in parts."""
    L=d['lines']; i=next(k for k,x in enumerate(L) if x.startswith("--- the capture's text"))
    t=[x for x in L[i+1:] if x.strip()]
    parts=[re.match(r'^\(part (\d+) of (\d+)\) (.*)$',x,re.S) for x in t]
    if t and parts[0]:
        n=int(parts[0].group(2)); got={int(m.group(1)):m.group(3) for m in parts if m}
        assert sorted(got)==list(range(1,n+1)),(d['url'],sorted(got),n)
        return ''.join(got[k] for k in range(1,n+1))
    return t[0]
def load(run,name):
    return json.load(open(W+'reads/%s/%s.json'%(run,name)))
if __name__=='__main__':
    d=load(sys.argv[1],sys.argv[2]); s=answer(d)
    try: j=json.loads(s)
    except Exception as e: print('not whole',len(s),e); print(s[:300]); print(s[-300:]); sys.exit()
    print(d['url'],len(s),type(j).__name__)
    import _program_requirements_college as C
    if isinstance(j,dict) and 'page' in j:
        title,text=C.cq_page_text(j); print('TITLE',title); print('lists',C.cq_lists(j)); print(text)
    else: print(json.dumps(j,indent=1)[:6000])
