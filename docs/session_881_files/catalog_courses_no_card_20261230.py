import json,csv,gzip,re,collections,glob,os
S='/tmp/claude-0/s/191517059510/scratchpad'; T=S+'/plan/'
def ck(c):
    c=str(c); m=re.match(r'^.*\(([^)]+)\)\s*(\S+)$',c)
    if m: c=m.group(1)+m.group(2)
    return re.sub(r'(?<![\d.])0+(?=\d)','',re.sub(r'[\s\-/]','',c.upper()))
def norm(c): return re.sub(r'[^a-z]','',c.lower())
C=json.load(open(S+'/twocourse/work/courses.json')); card=collections.defaultdict(dict); ids=set()
for r in C.values(): card[norm(r['college'])][ck(r['code'])]=r['card']; ids.add(r['card'])
sheet=json.load(open(S+'/nocard/sheet.json')); L=collections.defaultdict(set)
for r in sheet.values(): L[norm(str(r[0]))].add(ck(r[1]))
prog=collections.defaultdict(set); pcol=collections.defaultdict(set)
for r in csv.DictReader(gzip.open(T+'kb/reference/coci_program_course_file.csv.gz','rt',encoding='utf-8',errors='replace')):
    prog[r['ProgramControlNumber'].strip().zfill(5)].add(ck(r['CrsId'].strip()))
act={ (norm(x[0]) if isinstance(x,list) else norm(x.get('college',''))) for x in []}
used=collections.Counter(); progs=collections.defaultdict(set); have=0; tot=0
for f in glob.glob(T+'kb/program_requirements_college/*/records/*.json'):
    d=json.load(open(f)); c=norm(d.get('college') or ''); n=os.path.basename(f)[:-5]
    for b in d['record'].get('blocks') or []:
        for x in b.get('courses') or []:
            for y in [x]+[a for a in x.get('alternatives') or [] if isinstance(a,dict)]:
                k=y.get('code')
                if not k: continue
                k=ck(k); tot+=1
                if k in card[c]: have+=1; continue
                used[(c,k)]+=1; progs[(c,k)].add(n)
print('places',tot,'on a card',have,'left',sum(used.values()),'distinct',len(used))
CCN=re.compile(r'^[A-Z]{3,5}C[12]\d{3}[HEL]?$')
g=collections.Counter(); pl=collections.Counter(); P=collections.defaultdict(set); by=collections.defaultdict(collections.Counter); ex=collections.defaultdict(list)
for (c,k),v in used.items():
    base=re.sub(r'[HEL]$','',k); sp=re.sub(r'^([A-Z]+?)(C[12]\d{3})',r'\1 \2',base)
    if CCN.match(k): w='common number, card' if (sp in ids or re.sub(r'^([A-Z]+?)(C[12]\d{3}.?)$',r'\1 \2',k) in ids) else 'common number, no card'
    elif k in L[c]: w='in our list, no card'
    else: w='state lists it under this program' if any(k in prog[n] for n in progs[(c,k)]) else 'not in our list'
    g[w]+=1; pl[w]+=v; P[w]|={(c,n) for n in progs[(c,k)]}; by[w][c]+=1; ex[w].append(k+'@'+c[:12])
for w in g: print(w,'| courses',g[w],'places',pl[w],'programs',len(P[w]),by[w].most_common(5),ex[w][::max(1,len(ex[w])//6)][:6])
json.dump([[c,k,v,sorted(progs[(c,k)])] for (c,k),v in used.items()],open(S+'/nocard2.json','w'))
